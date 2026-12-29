export const pigments=['#ddc9ed','#83c7d7','#6bb4cb','#efb475','#81cab5','#979fda'];
const colors=pigments.map(h=>h.slice(1).match(/../g).map(p=>parseInt(p,16)/255));
const vertex = `#version 300 es
layout(location=0) in vec4 soma;
layout(location=1) in vec4 tint;
layout(location=2) in float last;
uniform vec3 u,v,center;
uniform vec2 viewport;
uniform float scale,clock,clip,dim;
out vec3 pigment;
out float pulse,opacity,kind;
void main() {
  vec3 d=soma.xyz-center;
  float z=dot(d,cross(u,v));
  float depth=clamp(.56+z*.00062,.18,1.);
  gl_Position=vec4(2.*dot(u,d)*scale/viewport.x,-2.*dot(v,d)*scale/viewport.y,0.,1.);
  if(abs(soma.z-center.z)>clip) gl_Position.x=4.;
  pulse=exp(-max(0.,clock-last)/13.)*dim*(.41+.52*depth);
  float px=soma.w*scale;
  gl_PointSize=clamp(px*(1.0+.62*pulse),1.2,170.);
  opacity=(.023+depth*depth*.099)*dim*mix(1.,1.65,smoothstep(8.,30.,px));
  pigment=tint.rgb;
  kind=tint.w;
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 pigment;
in float pulse,opacity,kind;
out vec4 color;
void main(){
  vec2 p=(gl_PointCoord-.5)*2.;
  if(kind<.5) p.x*=1.16+.28*(-p.y);
  float r2=dot(p,p);
  if(r2>1.)discard;
  float r=sqrt(r2);
  float light=.64+.4*sqrt(1.-r2)-.25*p.y-.25*p.x;
  float nucleus=smoothstep(.23,.33,length(p-vec2(.03,.08)));
  float rim=.27*smoothstep(.67,.95,r);
  vec3 a=pigment*(light*(.65+.35*nucleus)+rim)*opacity;
  vec3 b=mix(vec3(.99,.84,.53),vec3(.97,1.,.94),kind);
  color=vec4((a+b*pulse*(1.35-r))*(1.-smoothstep(.77,1.,r)),1.);
}`;

export function particles(canvas,pop) {
  // Use the same graphite display surface as the cortical workspace.
  const hex=getComputedStyle(canvas).getPropertyValue('--scene-bg').trim();
  const bg=(/^#[a-f0-9]{6}$/i.test(hex)?hex:'#302f2d').slice(1).match(/../g).map(v=>parseInt(v,16));
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,failIfMajorPerformanceCaveat:true});
  if (!gl) return cpu(canvas,pop,bg);
  const program=gl.createProgram();
  for (const [source,type] of [[vertex,gl.VERTEX_SHADER],[fragment,gl.FRAGMENT_SHADER]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=k=>gl.getUniformLocation(program,k);
  const soma=new Float32Array(pop.count*4),pigment=new Float32Array(pop.count*4);
  for(let i=0;i<pop.count;i++) {
    const j=4*i, tint=colors[pop.layer[i]];
    soma[j]=pop.x[i];soma[j+1]=pop.y[i];soma[j+2]=pop.z[i];soma[j+3]=pop.diameter[i];
    pigment[j]=tint[0];pigment[j+1]=tint[1];pigment[j+2]=tint[2];pigment[j+3]=pop.inhibitory[i];
  }
  function bind(attr,values,size) {
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,values,attr===2?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    gl.vertexAttribPointer(attr,size,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(attr);
    return b;
  }
  bind(0,soma,4);bind(1,pigment,4);
  const buffer=bind(2,pop.last,1);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.clearColor(bg[0]/255,bg[1]/255,bg[2]/255,1);
  return ({u,v,center,scale,dpr,clip,dim})=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform('viewport'),canvas.width,canvas.height);
    gl.uniform3fv(uniform('u'),u);gl.uniform3fv(uniform('v'),v);
    gl.uniform3fv(uniform('center'),center);
    gl.uniform1f(uniform('clock'),pop.time);gl.uniform1f(uniform('scale'),scale*dpr);
    gl.uniform1f(uniform('clip'),clip);gl.uniform1f(uniform('dim'),dim);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,pop.last);
    gl.drawArrays(gl.POINTS,0,pop.count);
  };
}

// Cached 3D projection when WebGL2 is unavailable. All cells keep firing.
function cpu(canvas,pop,bg) {
  const c=canvas.getContext('2d',{alpha:false});
  let base,img;
  const xx=new Float32Array(pop.count),yy=new Float32Array(pop.count);
  const spark=[1,.87,.62],bright=[.96,1,.96];
  function sprite(buffer,x,y,r,pigment,power,round) {
    const w=canvas.width,h=canvas.height;
    const start=Math.max(0,Math.ceil(x-r)),stop=Math.min(w-1,Math.floor(x+r));
    const bottom=Math.min(h-1,Math.floor(y+r));
    for(let j=Math.max(0,Math.ceil(y-r));j<=bottom;j++) {
      const dy=(j-y)/r,s=round?1:1.16-.28*dy;
      let k=4*(j*w+start);
      for(let i=start;i<=stop;i++,k+=4) {
        const dx=(i-x)*s/r, q=dx*dx+dy*dy;
        if(q>1)continue;
        const v=power*Math.min(1,(1-q)*3)*(1.05-.4*q-.22*dy-.22*dx)*(q<.09?.73:1);
        buffer[k]+=v*pigment[0];buffer[k+1]+=v*pigment[1];buffer[k+2]+=v*pigment[2];
      }
    }
  }
  return ({changed,dpr,w,h,project,clip,center,scale,dim})=>{
    if(changed||!base) {
      img=c.createImageData(canvas.width,canvas.height);
      base=new Uint8ClampedArray(img.data.length);
      for(let k=0;k<base.length;k+=4){base[k]=bg[0];base[k+1]=bg[1];base[k+2]=bg[2];base[k+3]=255;}
      for(let i=0;i<pop.count;i++) {
        if(Math.abs(pop.z[i]-center[2])>clip) {xx[i]=-1000;continue;}
        const [x,y,z]=project(pop.x[i],pop.y[i],pop.z[i]);
        xx[i]=x*dpr;yy[i]=y*dpr;
        const r=pop.diameter[i]*scale*dpr*.5;
        if(xx[i]<-r || xx[i]>w*dpr+r || yy[i]<-r || yy[i]>h*dpr+r)continue;
        const depth=Math.max(.18,Math.min(1,.56+z*.00062));
        sprite(base,xx[i],yy[i],Math.max(.7,r),colors[pop.layer[i]],
          dim*(6+25*depth**2)*Math.min(1.65,Math.max(1,r/5)),pop.inhibitory[i]);
      }
    }
    img.data.set(base);
    for(let i=0;i<pop.count;i++) {
      const age=pop.time-pop.last[i];
      if(age>48 || xx[i]<-80 || xx[i]>canvas.width+80 || yy[i]<-80 || yy[i]>canvas.height+80) continue;
      const power=Math.exp(-age/13),r=pop.diameter[i]*scale*dpr*(.5+.23*power);
      sprite(img.data,xx[i],yy[i],Math.max(.9,r),pop.inhibitory[i]?bright:spark,192*power*dim,pop.inhibitory[i]);
    }
    c.putImageData(img,0,0);
  };
}
