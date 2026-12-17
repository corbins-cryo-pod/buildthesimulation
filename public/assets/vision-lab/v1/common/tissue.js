// Physical orthographic projection. Data coordinates and radii in micrometres.
export const Tissue=(()=>{
const vs=`#version 300 es
precision highp float;
precision highp int;
uniform highp usampler2D geometry;
uniform mat3 view;
uniform vec3 target;
uniform vec2 screen;
uniform float scale;

flat out vec4 A,B;
flat out float part;
flat out float cell;
flat out int shape;
flat out vec3 invR;
const vec2 q[6]=vec2[6](vec2(0.,0.),vec2(0.,1.),vec2(1.,0.),vec2(1.,0.),vec2(0.,1.),vec2(1.,1.));
vec3 xyz(vec3 v){return v*.01-vec3(152.,240.,42.);}
void main(){
 int idx=gl_VertexID/6;
 ivec2 addr=ivec2((idx%682)*3,idx/682);
 vec2 label=vec2(texelFetch(geometry,addr,0).xy);
 vec4 base=vec4(texelFetch(geometry,addr+ivec2(1,0),0));
 vec4 tip=vec4(texelFetch(geometry,addr+ivec2(2,0),0));
 shape=int(label.y>=32.); part=label.y-float(shape)*32.;cell=label.x;

 A=vec4((view*(xyz(base.xyz)-target))*scale,max(.48,base.w*.001*scale));
 invR=vec3(1000.)/max(vec3(1.),tip.xyz*scale);
 B=(shape==1)?A:vec4((view*(xyz(tip.xyz)-target))*scale,max(.48,tip.w*.001*scale));
 vec2 diff=B.xy-A.xy;
 float l=length(diff);
 vec2 d=(l>.0001)?diff/l:vec2(1.,0.);
 vec2 uv=q[gl_VertexID%6];
 float r=max(A.w,B.w)+.4;
 vec2 point=A.xy+d*(uv.x*(l+2.*r)-r)+vec2(-d.y,d.x)*(2.*uv.y-1.)*r;
 gl_Position=vec4(point*vec2(2.,-2.)/screen,0.,1.);
}`
const fs=`#version 300 es
precision highp float;
precision highp int;
uniform mat3 view;
uniform vec2 screen;
uniform float scale;
flat in vec4 A,B;
flat in float part;
flat in float cell;
flat in int shape;
flat in vec3 invR;
layout(location=0) out vec4 color;
layout(location=1) out vec4 id;
void main(){
 vec2 p=(gl_FragCoord.xy-screen*.5)*vec2(1.,-1.);
 vec3 n; float z;
 if(shape==1 && A.w>.69){
    mat3 M=transpose(view);
    vec3 a=(M*vec3(p-A.xy,0.))*invR;
    vec3 d=M[2]*invR;
    float f=dot(d,d),k=dot(a,d),s=k*k-f*(dot(a,a)-1.);
    if(s<0.)discard;
    float t=(-k+sqrt(s))/f;
    n=normalize(view*((a+d*t)*invR));z=A.z+t;
 }else{
    vec3 ab=B.xyz-A.xyz;
    float ab2=dot(ab.xy,ab.xy);
    float b=dot(p-A.xy,ab.xy)/max(.00001,ab2);
    float t=clamp(b,0.,1.);
    float r=mix(A.w,B.w,t);
    vec2 x=(p-A.xy-ab.xy*t)/r;
    float s=1.-dot(x,x);
    if(s<0.)discard;
    float u=sqrt(s);
    vec3 d=ab*inversesqrt(max(.00001,dot(ab,ab)));
    if(b>0. && b<1. && ab2>.01){
       vec2 g=normalize(ab.xy);
       n=vec3(x-g*(d.z*u),length(d.xy)*u);
       z=A.z+t*ab.z+r*u/max(.16,length(d.xy));
       z=min(z,max(A.z,B.z)+r);
    }else {n=vec3(x,u);z=A.z+t*ab.z+r*u;}
 }
 gl_FragDepth=clamp(.5-z/(scale*2400.),.00001,.99999);

 float variance=fract(sin(cell*13.93+18.)*137.213);
 float k=part==1.?.68:part==5.?1.32:part==9.?.8:part==8.?.92:part==13.?.54:part==7.?1.14:1.;

 vec3 sun=normalize(vec3(-.52,-.77,.66));
 float lambert=max(.0,dot(n,sun));
 float rim=pow(max(0.,1.-n.z),2.5);
 vec3 h=normalize(sun+vec3(0.,0.,1.));
 float gloss=pow(max(.0,dot(n,h)),27.);
 float bounce=max(.0,dot(n,vec3(.29,.75,.21)));

 // Cache the per-fragment shading separately from the cell color and emission.
 // Voltage updates reuse depth, visible surface IDs, geometry and lighting.
 float dShade=clamp(1.+z/(scale*830.),.65,1.13);
 float lum=k*(.49+.55*lambert+.22*bounce+.1*variance)*dShade;
 vec3 spec=(vec3(.3,.37,.4)*rim+vec3(.39,.37,.29)*gloss)*dShade;
 color=vec4(lum*.5,spec);
 id=vec4(mod(cell+1.,256.)/255.,floor((cell+1.)/256.)/255.,part/255.,1.);
}`
const postV=`#version 300 es
precision highp float;
out vec2 uv;
void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`
const postF=`#version 300 es
precision highp float;
in vec2 uv;
uniform highp sampler2D albedo,dist,ids,pigments;
uniform vec2 screen;
uniform float scale;
out vec4 outColor;
vec4 surface(vec2 p){
 vec3 id=round(texture(ids,p).xyz*255.);
 int index=int(id.x)+int(id.y)*256-1;
 if(index<0)return vec4(0.);
 vec4 pigment=texelFetch(pigments,ivec2(index%128,index/128),0);
 if(id.z==5.)pigment.rgb=mix(pigment.rgb,vec3(1.,.89,.52),.53);
 vec4 lighting=texture(albedo,p);
 return vec4(clamp(pigment.rgb*(2.*lighting.r)+lighting.gba,0.,1.),pigment.a);
}
void main(){
 vec4 c=surface(uv);
 vec2 delta=uv-vec2(.52,.54);
 vec3 bg=mix(vec3(.061,.136,.158),vec3(.016,.046,.065),min(1.,dot(delta,delta)*2.2));
 float d=texture(dist,uv).r;
 float occ=0.; vec3 glow=vec3(.0);
 vec2 rot=vec2(1.,0.);
 for(int i=0;i<12;i++){
   float r=1.+float(i)*.8;
   vec2 q=uv+rot*r/screen;
   float z=(d-texture(dist,q).r)*2400.*scale;
   occ+=smoothstep(.2,2.5,z)*exp(-abs(z)*.022);
   vec4 b=surface(q);
   glow+=b.rgb*b.a;
   rot=mat2(-.737,.676,-.676,-.737)*rot;
 }
 vec3 col=(d>=.99999)?bg:c.rgb*(1.-occ*.054);
 col+=glow*.052+c.a*c.rgb*.26;
 outColor=vec4(col,1.);
}`
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
class Scope{
 constructor(canvas,raw,cells){
  this.canvas=canvas;this.cells=cells;this.raw=raw
  this.starts=new Int32Array(cells.length+1)
  for(let j=0;j<raw.length;j+=10)this.starts[raw[j]+1]+=10
  for(let j=1;j<this.starts.length;j++)this.starts[j]+=this.starts[j-1]
  this.buf=new Uint16Array(0)
  this.inks=new Uint8Array(128*128*4)
  this.reset()
  this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true})
  if(!this.gl){this.ctx=canvas.getContext('2d',{willReadFrequently:true});return}
  const g=this.gl
  const program=(v,f)=>{
    let p=g.createProgram()
    for(let s of [v,f]){
      let a=g.createShader(s===v?g.VERTEX_SHADER:g.FRAGMENT_SHADER)
      g.shaderSource(a,s);g.compileShader(a)
      if(!g.getShaderParameter(a,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(a))
      g.attachShader(p,a)
    }
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p
  }
  this.a=program(vs,fs);this.b=program(postV,postF)
  this.upload=new Uint16Array(0)
  this.fbo=g.createFramebuffer()
  this.tex=Array.from({length:5},()=>{
     const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t)
     for(let p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.NEAREST)
     for(let p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)
     return t
  })
 }
 reset(){this.yaw=.23;this.pitch=.19;this.center=[155,0,165];this.span=675;this.minHeight=417}
 frame(ctr,span,h,yaw=0,pitch=0){Object.assign(this,{center:ctr,span,minHeight:h,yaw,pitch})}
 setup(){
  const {sin,cos}=Math,x=this.yaw,y=this.pitch
  this.axes=[[cos(x),-sin(x),0],[sin(x)*sin(y),cos(x)*sin(y),cos(y)],[sin(x)*cos(y),cos(x)*cos(y),-sin(y)]]
  this.w=this.canvas.width;this.h=this.canvas.height;this.scale=Math.min(this.w/this.span,this.h/this.minHeight)
 }
 zoom(f,dx=0,dy=0){
   const k=Math.max(5/this.span,Math.min(2300/this.span,f))
   this.pan(dx*(k-1),dy*(k-1));this.span*=k;this.minHeight*=k
 }
 pan(dx,dy){this.center=this.center.map((c,i)=>c-(this.axes[0][i]*dx+this.axes[1][i]*dy)/this.scale)}
 project(pt){
    const v=pt.map((c,i)=>c-this.center[i])
    return [this.w/2+this.scale*dot(v,this.axes[0]),this.h/2+this.scale*dot(v,this.axes[1]),dot(v,this.axes[2])]
 }
 filter(ids,level=0){
   // Coarsest view suppresses enclosed organelles and subpixel ribbon details.
   this.key=null
   const required=ids.reduce((count,id)=>count+this.starts[id+1]-this.starts[id],0)
   if(required>this.buf.length)this.buf=new Uint16Array(required)
   this.ids=ids;const a=this.buf,d=this.raw,h=this.starts
   let p=0
   for(let i of ids){
      let start=h[i],end=h[i+1]
      if(level===2){a.set(d.subarray(start,end),p);p+=end-start;continue}
      for(let j=start;j<end;j+=10){
         let part=d[j+1]%32
         if(part===16||part===1||(!level&&(part===9||part===5||part===13)))continue
         for(let k=0;k<10;k++)a[p++]=d[j+k]
      }
   }
   this.size=p/10
   if(!this.gl)return
   const g=this.gl,rows=Math.max(1,Math.ceil(this.size/682))
   if(this.upload.length<rows*682*12)this.upload=new Uint16Array(rows*682*12)
   const upload=this.upload
   for(let j=0,z=0;j<p;j+=10,z+=12){
     upload[z]=a[j];upload[z+1]=a[j+1]
     for(let a1=2;a1<10;a1++)upload[z+2+a1]=a[j+a1]
   }
   g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.tex[4])
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA16UI,2046,rows,0,g.RGBA_INTEGER,g.UNSIGNED_SHORT,upload.subarray(0,rows*682*12))
 }
 draw(){
   this.setup()
   if(!this.gl)return this.cpu()
   const g=this.gl,{w,h,scale:s}=this
   const bind=(i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,this.tex[i])}
   g.viewport(0,0,w,h);g.bindFramebuffer(g.FRAMEBUFFER,this.fbo)
   if(this.dims!==w+'x'+h){
     this.dims=w+'x'+h
     for(let i=0;i<3;i++){
       bind(i);let z=i===2
       g.texImage2D(g.TEXTURE_2D,0,z?g.DEPTH_COMPONENT24:g.RGBA8,w,h,0,z?g.DEPTH_COMPONENT:g.RGBA,z?g.UNSIGNED_INT:g.UNSIGNED_BYTE,null)
       g.framebufferTexture2D(g.FRAMEBUFFER,z?g.DEPTH_ATTACHMENT:g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,this.tex[i],0)
     }
     g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
     if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete.')
   }
   let p=this.a
   const loc=k=>g.getUniformLocation(p,k)
   const use=()=>{g.useProgram(p);g.uniform2f(loc('screen'),w,h);g.uniform1f(loc('scale'),s)}
   const camera=[w,h,this.span,this.minHeight,this.yaw,this.pitch,...this.center].join(',')
   if(this.key!==camera){
   this.key=camera
   g.disable(g.BLEND);g.disable(g.DITHER);g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT)
   use()
   g.uniformMatrix3fv(loc('view'),false,[0,1,2].flatMap(i=>this.axes.map(a=>a[i])))
   g.uniform3fv(loc('target'),this.center)
   bind(4);g.uniform1i(loc('geometry'),4);g.drawArrays(g.TRIANGLES,0,6*this.size)
   }
   bind(3);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,128,128,0,g.RGBA,g.UNSIGNED_BYTE,this.inks)
   g.bindVertexArray(null);g.bindFramebuffer(g.FRAMEBUFFER,null)
   p=this.b;use();g.disable(g.DEPTH_TEST);bind(0);bind(1);bind(2)
   g.uniform1i(loc('ids'),1);g.uniform1i(loc('pigments'),3)
   g.uniform1i(loc('albedo'),0);g.uniform1i(loc('dist'),2);g.drawArrays(g.TRIANGLES,0,3)
 }
 pick(x,y){
   const g=this.gl
   if(!g){
     let n=-1,best=1e6
     for(let i of this.ids){const c=this.cells[i],v=this.project([c.sx??c.x,c.sy??c.y,c.z]),r=Math.hypot(x-v[0],y-v[1]);if(r<best){best=r;n=i}}
     return best<Math.max(14,9*this.scale)?n:-1
   }
   let a=new Uint8Array(4)
   g.bindFramebuffer(g.FRAMEBUFFER,this.fbo);g.readBuffer(g.COLOR_ATTACHMENT1)
   g.readPixels(Math.floor(x),this.h-1-Math.floor(y),1,1,g.RGBA,g.UNSIGNED_BYTE,a);g.bindFramebuffer(g.FRAMEBUFFER,null)
   return a[0]+a[1]*256-1
 }
 cpu(){
   let c=this.ctx,a=this.buf,w=this.w,h=this.h,s=this.scale
   c.clearRect(0,0,w,h);c.lineCap='round'
   for(let j=0;j<this.size*10;j+=10){
     let id=a[j],p=a[j+1],v=this.project([a[j+2]/100-152,a[j+3]/100-240,a[j+4]/100-42])
     if(v[0]<-110*s||v[0]>w+110*s||v[1]<-110*s||v[1]>h+110*s)continue
     c.fillStyle=c.strokeStyle='rgb('+this.inks.subarray(id*4,id*4+3).join(',')+')';c.beginPath()
     if(p>=32){c.ellipse(v[0],v[1],a[j+6]*s/1000,a[j+8]*s/1000,0,0,7);c.fill()}
     else{let b=this.project([a[j+6]/100-152,a[j+7]/100-240,a[j+8]/100-42]);c.moveTo(...v);c.lineTo(...b);c.lineWidth=Math.max(.55,a[j+5]*s/500);c.stroke()}
   }
 }
}
return Scope
})()
