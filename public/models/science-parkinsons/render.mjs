// Orthographic view of the indexed meshes, shared with the GLB export.
export function renderer(canvas,parts){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return null;
  function compile(type,src){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const prog=gl.createProgram();
  gl.attachShader(prog,compile(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 norm;
    uniform vec2 scale;
    uniform vec3 rot;
    out vec3 n;
    out vec3 p;
    vec3 turn(vec3 v){
      vec3 c=cos(rot),s=sin(rot);
      v.yz=mat2(c.x,s.x,-s.x,c.x)*v.yz;
      v.xz=mat2(c.y,s.y,-s.y,c.y)*v.xz;
      v.xy=mat2(c.z,s.z,-s.z,c.z)*v.xy;return v;
    }
    void main(){
      p=pos;
      vec3 r=turn(pos-vec3(.105,0.,0.));
      gl_Position=vec4(r.xy*scale,-r.z*.44,1.);
      n=turn(norm);
    }`));
  gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 n;
    in vec3 p;
    uniform vec4 tint;
    uniform float lit;
    uniform float cut;
    out vec4 frag;
    void main(){
      if(cut>0. && p.x>-.85 && p.x<.48 && p.z>-.005)discard;
      vec3 N=normalize(n);
      if(N.z<0.)N=-N;
      vec3 L=normalize(vec3(-.45,.76,.73));
      float diffuse=max(0.,dot(N,L));
      float glint=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),24.);
      float rim=pow(1.-N.z,3.);
      vec3 rgb=tint.rgb*(.56+.57*diffuse-.2*rim)+vec3(.29*glint);
      rgb+=lit*vec3(.54,.44,.38);
      float alpha=tint.a;
      if(alpha<1.)alpha+=rim*.27;
      frag=vec4(rgb,alpha);
    }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const loc=Object.fromEntries(['rot','scale','tint','lit','cut'].map(k=>[k,gl.getUniformLocation(prog,k)]));
  const buffers=parts.map((p,i)=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    [p.pos,p.norm,p.ix].forEach((a,j)=>{
      const target=j===2?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
      gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,a,gl.STATIC_DRAW);
      if(j!==2){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,0,0);}
    });
    return {...p,i,vao};
  }).sort((a,b)=>b.alpha-a.alpha);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return (w,h,{yaw,pitch,zoom,light,release,cut,poster=false})=>{
    const scale=Math.min(w/3.04,h/1.88)*zoom*(poster?1.03:1);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(loc.rot,yaw,pitch-.39,poster?.435:(w<480?.66:.33));
    gl.uniform2f(loc.scale,2*scale/w,2*scale/h);
    for(const b of buffers){
      gl.bindVertexArray(b.vao);gl.depthMask(b.alpha===1);
      gl.uniform1f(loc.lit,b.i===4?light:b.i===6?.23*release:0);
      gl.uniform1f(loc.cut,cut&&b.i<=5?1:0);
      gl.uniform4f(loc.tint,...b.color,b.alpha);
      gl.drawElements(gl.TRIANGLES,b.ix.length,gl.UNSIGNED_INT,0);
    }
    return scale;
  };
}

export function drawMap(ctx,w,h,{yaw,pitch,zoom,release,light,radius,spacing,band}){
  const s=Math.min(w/20,h/17.8)*zoom;
  const roll=.32+yaw,tilt=.18+pitch;
  function point(x,y,z){
    const d=z*Math.cos(roll)-x*Math.sin(roll);
    return [w*.48+s*(x*Math.cos(roll)+z*Math.sin(roll)),h*.51+s*(y*Math.cos(tilt)-d*Math.sin(tilt)),y*Math.sin(tilt)+d*Math.cos(tilt)];
  }
  const line=(a,b,color,weight=1)=>{
    ctx.beginPath();ctx.moveTo(...a.slice(0,2));ctx.lineTo(...b.slice(0,2));ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  };
  const tracks=[-3.5,0,3.5], sites=[];
  for(const x of tracks){
    line(point(x,-7,0),point(x,6.6,0),'#515d5b',s*.5);
    line(point(x-.09,-7,0),point(x-.09,6.6,0),'#b9b0a1',s*.19);
    for(let i=0;i<3;i++)sites.push({p:point(x,(i-1)*spacing,0),i});
  }
  for(const {p:[x,y],i} of sites.sort((a,b)=>a.p[2]-b.p[2])){
    const active=i===band, r=radius*s;
    const grad=ctx.createRadialGradient(x-.23*r,y-.32*r,0,x,y,r);
    grad.addColorStop(0,active?'rgba(197,99,36,'+(.27+.42*release)+')':'#b1c8c269');
    grad.addColorStop(.84,active?'rgba(217,124,52,'+(.11+.29*release)+')':'#98b9b12f');
    grad.addColorStop(1,active?'#ae591b6b':'#4b6f696b');
    ctx.fillStyle=grad;ctx.strokeStyle=active?'#a64f1d':'#64827b';ctx.lineWidth=active?1.4:.8;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle=active?'#a14c23':'#6d9187';ctx.lineWidth=.85;
    ctx.beginPath();ctx.ellipse(x,y,r,r*Math.max(.06,Math.abs(Math.sin(tilt))),0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,s*.28+1,0,Math.PI*2);ctx.fillStyle=active&&light?'#00cbc2':active?'#ac4816':'#384a4b';ctx.fill();
    ctx.strokeStyle='#fff';ctx.stroke();
  }
  ctx.font='italic '+(w<435?12:15)+'px Georgia';
  ['Leg','Arm','Face'].forEach((label,i)=>{
    const p=point(0,(i-1)*spacing,0);
    if(Math.abs(Math.cos(tilt))<.38)return;
    const a=point(Math.cos(roll)>0?3.5:-3.5,(i-1)*spacing,0);
    const x=w-(w<435?37:64);
    line([Math.min(a[0]+s*radius*.69,x-12),a[1]],[x-6,p[1]],'#635b51');
    ctx.fillStyle=band===i?'#964116':'#384843';ctx.fillText(label,x,p[1]+4);
  });
  return s;
}
