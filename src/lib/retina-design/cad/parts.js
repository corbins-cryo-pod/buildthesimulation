// Orthographic implant model. Units are micrometres. Layout X,Y,Z ↦ Three X,Z,-Y.
// Contact faces, pitch, photodiode stop, INL and return heights share the model spec.
// Thin-film details, dopant profiles and the cells are engineering illustrations.
import * as THREE from 'three'

const RT=Math.sqrt(3), PI=Math.PI
export const film={cap:.43,pt:.15,field:.28,box:.5,mirror:.2,cut:1.7}
export const front=film.cap+film.pt+film.field
export const bottom=s=>-front-s.thickness-film.box-film.mirror
export const tissueBands=[
  ['Inner nuclear',59.1,0x204559], ['Inner plexiform',35.2,0x284854],
  ['Ganglion cell',56.7,0x243e55], ['Nerve fibers',11.1,0x3b5657]
]

export function sites(s,d,cluster=false){
  const p=d.pitch, lim=s.width/2-s.edge, out=[]
  const n=cluster?3:Math.ceil(2*lim/(p*RT))
  for(let j=-n;j<=n;j++){
    const y=j*p*RT/2
    for(let i=-n;i<=n;i++){
      const x=(i+.5*Math.abs(j%2))*p
      if(cluster ? Math.abs(j)<=2&&Math.abs(x)<=p*(2-Math.abs(j)/2)+1e-8 :
        Math.abs(x)+p/2<=lim+1e-8&&Math.abs(y)+p/RT<=lim+1e-8) out.push([x,y])
    }
  }
  return out
}

const P={
  // sRGB, finish, legend index
  active:[0x565968,1,1], activeRim:[0xdfc687,2,1], ring:[0x748089,1,2],
  ringRim:[0xaed4de,2,2], gold:[0xecad4f,3,4],core:[0xffbf52,4,4],oxide:[0xb7edda,5,4],
  opening:[0x21788e,6,3], field:[0x27576a,7,5],line:[0xa5ddd7,5,5],
  collar:[0x233b4f,2,5],si:[0x294c65,4,6],siCut:[0x38617b,4,6],
  doped:[0xe18459,4,6],pwell:[0x69c6ac,4,6],
  trench:[0x375266,4,5],pt:[0xabbcc5,2,6], oxideSilicon:[0x77c4ce,2,5],
  mirror:[0xbacecc,2,6],body:[0x132f40,4,6],
}
class Solid{
  xyz=[]; norm=[]; colors=[]; gloss=[]; parts=[]; triangles=[]
  vert(pt,n,m){
    this.xyz.push(pt[0],pt[2],-pt[1]);this.norm.push(n[0],n[2],-n[1])
    this.colors.push((m[0]>>16)&255,(m[0]>>8)&255,m[0]&255)
    this.gloss.push(m[1]);this.parts.push(m[2])
    return this.gloss.length-1
  }
  face(v,n,m){
    const a=this.gloss.length
    for(const x of v)this.vert(x,n,m)
    for(let i=1;i<v.length-1;i++)this.triangles.push(a,a+i,a+i+1)
  }
  revolve(path,finish,steps=96,split=false){
    const phase=split?PI:2*PI
    const unit=Array.from({length:steps+1},(_,i)=>[Math.cos(phase*i/steps),Math.sin(phase*i/steps)])
    // Profile ordered counterclockwise in the radial plane.
    for(let k=0;k<path.length;k++){
      const [r0,z0]=path[k], [r1,z1]=path[(k+1)%path.length]
      if(r0===0&&r1===0)continue
      const dz=z1-z0,dr=r1-r0, len=Math.hypot(dz,dr)
      if(len<1e-8)continue
      const mat=typeof finish==='function'?finish(k):finish
      for(let j=0;j<=steps;j++){
        const [x,y]=unit[j],norm=[x*dz/len,y*dz/len,-dr/len]
        const i=this.vert([x*r0,y*r0,z0],norm,mat)
        this.vert([x*r1,y*r1,z1],norm,mat)
        if(j&&r0>0)this.triangles.push(i-2,i,i-1)
        if(j&&r1>0)this.triangles.push(i,i+1,i-1)
      }
    }
    if(split){
      // Fill the cut faces without exposing hollow barrels in section.
      const faces=THREE.ShapeUtils.triangulateShape(path.map(p=>new THREE.Vector2(...p)),[])
      for(const sign of [-1,1])for(const face of faces){
        this.face(face.map(i=>[path[i][0]*sign,0,path[i][1]]),[0,-1,0],typeof finish==='function'?finish(-1):finish)
      }
    }
  }
  ring(ri,ro,z0,z1,m,n,split){
    if(ri>=ro||z0>=z1)return
    this.revolve([[ri,z0],[ro,z0],[ro,z1],[ri,z1]],m,n,split)
  }
  extrude(pts,z0,z1,main,side=main,roof=true,low=pts){
    if(roof)this.face(pts.map(x=>[...x,z1]),[0,0,1],main)
    this.face(low.map(x=>[...x,z0]),[0,0,-1],side)
    for(let i=0;i<pts.length;i++){
      const j=(i+1)%pts.length
      const [x0,y0]=pts[i],[x1,y1]=pts[j],dx=x1-x0,dy=y1-y0
      const [x2,y2]=low[i],[x3,y3]=low[j]
      const dz=(dy*(x2-x0)-dx*(y2-y0))/(z1-z0),w=Math.hypot(dx,dy,dz)
      this.face([[x2,y2,z0],[x3,y3,z0],[x1,y1,z1],[x0,y0,z1]],[dy/w,-dx/w,dz/w],side)
    }
  }
  outline(w,split){
    const a=w/2,b=w/RT
    return split?[[a,0],[a,b/2],[0,b],[-a,b/2],[-a,0]]:[[a,-b/2],[a,b/2],[0,b],[-a,b/2],[-a,-b/2],[0,-b]]
  }
  slab(w,z0,z1,mat,split=false,side=mat,roof=true,base=w){
    this.extrude(this.outline(w,split),z0,z1,mat,side,roof,this.outline(base,split))
  }
  hexRing(w,win,z0,z1,mat,split,b=w,bin=win){
    const outer=this.outline(w,split),inner=this.outline(win,split)
    const low=this.outline(b,split),lowIn=this.outline(bin,split)
    for(let i=0;i<outer.length-(split?1:0);i++){
      const j=(i+1)%outer.length
      this.extrude([outer[i],outer[j],inner[j],inner[i]],z0,z1,mat,mat,true,
        [low[i],low[j],lowIn[j],lowIn[i]])
    }
  }
  box(x0,x1,y0,y1,z0,z1,mat){
    this.extrude([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,mat)
  }
  finish(){
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3))
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.norm,3))
    g.setAttribute('alloy',new THREE.Uint8BufferAttribute(this.colors,3,true))
    g.setAttribute('finish',new THREE.Uint8BufferAttribute(this.gloss,1))
    g.setAttribute('part',new THREE.Uint8BufferAttribute(this.parts,1))
    g.setIndex(this.triangles)
    return g
  }
}

function detailed(s,d,opt){
  const {pitch:p,r,h,inner,outer}=d
  const split=opt==='section'||opt==='retina'||opt==='exploded'
  const cut=opt==='section'||opt==='exploded'
  const n=cut?96:opt==='retina'?48:72
  const k=opt==='exploded'?Math.max(4,p*.1):0
  const g=new Solid(),m=P, moat=p-film.cut
  const bottomSi=-front-s.thickness
  const f=-film.cap-film.pt
  // Section drawing places the front dielectric over the active junction.
  if(opt!=='tile'){
    g.slab(p,bottom(s)-k*2,bottomSi-film.box-k*2,m.mirror,split)
    g.slab(p,bottomSi-film.box-k,bottomSi-k,m.oxideSilicon,split)
    // The trench tapers from 1.7 µm at the front to 1.2 µm at the buried oxide.
    const lower=p-1.2, joint=moat+(lower-moat)*(1-.85/s.thickness)
    g.slab(joint,bottomSi,bottomSi+.85,m.doped,split,m.doped,true,lower)
    g.slab(moat,bottomSi+.85,-front,m.si,split,m.siCut,true,joint)
    g.hexRing(p,moat+.2,bottomSi,-front,m.trench,split,p,lower+.2)
    g.hexRing(moat+.2,moat,bottomSi,-front,m.line,split,lower+.2,lower)

    if(split){
      // Schematic p+ well and n+ peripheral pickup. Offset by 15–18 nm for clarity.
      g.box(-r,r,-.015,0,-front-.77,-front,m.pwell)
      for(const side of [-1,1]){
        const a=side*moat/2,b=side*joint/2,k=side*.65
        g.face([[a,-.015,-front],[a-k,-.015,-front],[b-k,-.015,bottomSi+.85],
          [b,-.015,bottomSi+.85]],[0,-1,0],m.doped)
      }
      g.box(inner,moat/2,-.018,0,-front-.6,-front,m.doped)
      g.box(-moat/2,-inner,-.018,0,-front-.6,-front,m.doped)
    }
  }
  g.slab(moat,-front+k,f+k,m.field,split,m.field,false)
  g.hexRing(p,moat,-front+k,f+k,m.trench,split)
  g.hexRing(moat+.12,moat,f+k,f+k+.012,m.line,split)
  // Highlight the projection window only, without inventing a second p–n junction.
  const aperture1=r+s.guard, aperture2=inner-s.guard
  // Tessellate the optical window into the front surface, rather than
  // overlapping nearly coplanar triangles at steep viewing angles.
  const top=f+k,step=(split?PI:2*PI)/n
  const ray=(j,radius)=>{
    const a=j*step
    if(radius==null)radius=.5*moat/Math.cos(a-Math.round(3*a/PI)*PI/3)
    return [Math.cos(a)*radius,Math.sin(a)*radius,top]
  }
  const ringBands=[[r,aperture1,m.collar],[aperture1,aperture2,m.opening],
    [aperture2,inner,m.collar],[inner,null,m.field]]
  for(let j=0;j<n;j++){
    const normal=[0,0,1]
    g.face([[0,0,top],ray(j,r),ray(j+1,r)],normal,m.field)
    for(const [a,b,color] of ringBands){
      g.face([ray(j,a),ray(j,b),ray(j+1,b),ray(j+1,a)],normal,color)
    }
  }
  const coat=.105
  function pad(a,b,top,what,edge){
    const base=top-film.cap
    // Face radii are exact. The underside carries a small illustrative bevel.
    const outline=[[a?a+coat:0,base],[b-coat,base],[b,base+coat],[b,top],[a,top]]
    if(a)outline.push([a,base+coat])
    g.revolve(outline,i=>(i===1||i===5)?edge:what,n,split)
  }
  for(const [a,b,metal] of [[inner,outer,m.ringRim],[0,r,m.activeRim]]){
    g.ring(a,b,f+2*k,-film.cap+2*k,metal,n,split)
  }
  pad(inner,outer,3*k,m.ring,m.ringRim)
  if(h){
    const a=-film.cap+3*k, b=h-film.cap-film.pt+3*k
    // The Au core is visible through a stylized insulating side barrier.
    g.revolve([[0,a],[r-.1,a],[r-.1,b],[0,b]],i=>i<0?m.core:m.gold,n,split)
    g.revolve([[r-.1,a],[r,a],[r,b],[r-.1,b]],i=>i===1?m.gold:m.oxide,n,split)
    g.ring(0,r,b+k,b+k+film.pt,m.activeRim,n,split)
  }
  pad(0,r,h+(h?5:3)*k,m.active,m.activeRim)
  return g.finish()
}

function overview(s,d,n){
  // Same contact faces and pitch. Individual thin films are subpixel here.
  const {r,inner,outer,h}=d,g=new Solid()
  const step=PI*2/n
  const pt=(r,i,z)=>[r*Math.cos(i*step),r*Math.sin(i*step),z]
  for(let i=0;i<n;i++){
    const j=i+1
    g.face([[0,0,h],pt(r,i,h),pt(r,j,h)],[0,0,1],P.active)
    if(h)g.face([pt(r,i,-.58),pt(r,j,-.58),pt(r,j,h),pt(r,i,h)],pt(1,i+.5,0),P.gold)
    g.face([pt(inner,i,0),pt(outer,i,0),pt(outer,j,0),pt(inner,j,0)],[0,0,1],P.ring)
    g.face([pt(r+s.guard,i,-.54),pt(inner-s.guard,i,-.54),pt(inner-s.guard,j,-.54),pt(r+s.guard,j,-.54)],[0,0,1],P.opening)
  }
  return g.finish()
}

// A calibrated layer envelope with illustrated cells. No morphometric claim for the drawings.
function anatomy(d,D,count,short){
  const g=new Solid(),p=d.pitch,w=p*count,top=D+(short?12:162.1),back=p*.55
  const tint=(col)=>[col,8,7]
  let z=D
  const walls=[]
  for(const [name,thick,c] of tissueBands){
    if(z>=top)break
    const z1=Math.min(z+thick,top)
    walls.push([name,z,z1])
    g.box(-w/2,w/2,1,back,z,z1,tint(c))
    g.box(-w/2,w/2,0,back,z,z+.22,tint(z===D?0x57ddca:0x6494a3))
    z=z1
  }
  // Reproducible schematic bipolar, amacrine and ganglion silhouettes in section.
  let seed=282
  const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  function oval(x,z,rad,elong,depth,ink){
    const k=14
    for(let i=0;i<k;i++){
      const [a,b]=[i*2*PI/k,(i+1)*2*PI/k]
      const at=t=>[x+rad*Math.cos(t),depth,z+elong*rad*Math.sin(t)]
      const nd=t=>[Math.cos(t),-.45,Math.sin(t)]
      const c=g.vert([x,depth-.16,z],[0,-1,0],ink)
      g.vert(at(a),nd(a),ink)
      g.vert(at(b),nd(b),ink)
      g.triangles.push(c,c+1,c+2)
    }
  }
  function line(xa,za,xb,zb,r,ink,depth=.55){
    const x=xb-xa,z=zb-za,l=Math.hypot(x,z)||1
    const a=r*z/l,b=-r*x/l
    g.face([[xa-a,depth,za-b],[xa+a,depth,za+b],[xb+a,depth,zb+b],[xb-a,depth,zb-b]],[0,-1,0],ink)
  }
  const ink=tint(0x68c6c0)
  for(let x=-w/2+5;x<w/2-4;x+=9+rnd()*2){
    const z=D+2+rnd()*2
    for(let j=-1;j<2;j++){
      line(x,z+3,x+3*j,D+1,.25,ink)
      oval(x+3*j,D+1.3,.46,1.4,.3,ink)
    }
    if(!short){
      const dx=x+3*rnd()-1.5,zz=D+24+17*rnd()
      line(x,z+3,dx,zz,.46,ink)
      const end=D+62+rnd()*26
      line(dx,zz,x,end,.4,ink)
      for(let j=-2;j<3;j++){
        const a=x+j*2.5,b=end+rnd()*5
        line(x,end,a,b,.23,ink)
        oval(a,b,.65,1,.25,ink)
      }
      oval(dx,zz,2.9+rnd(),1.45,.24,ink)
      oval(dx,zz,1.45,1.15,.01,tint(0x336879))
    }else{
      line(x,z+3,x+1,top,.4,ink)
    }
  }
  if(!short){
    const gold=tint(0xe1ae74)
    for(let x=-w/2+15;x<w/2-12;x+=19+3*rnd()){
      const zz=D+109+rnd()*25
      line(x,zz,x+6,D+154,.67,gold)
      line(x+6,D+154,Math.min(w/2,x+25),D+155,.44,gold)
      const stem=D+75+rnd()*14
      line(x,zz,x,stem+7,.58,gold)
      for(let j=-3;j<=3;j++){
        const xx=x+j*4
        line(x,stem+7,xx,stem+rnd()*7,.32,gold)
      }
      oval(x,zz,5+rnd()*2,1.12,.22,gold)
      oval(x,zz,2.65,1,.01,tint(0x99684c))
    }
  }
  return [g.finish(),walls]
}

const vertexShader=`
attribute vec3 alloy;
attribute float finish,part;
varying vec3 pigment,xyz,local,N;
varying float coat,key;
void main(){
  vec4 pos=vec4(position,1.);
  #ifdef USE_INSTANCING
    pos=instanceMatrix*pos;
  #endif
  xyz=pos.xyz;local=position;
  N=normal;coat=finish;key=part;pigment=alloy;
  gl_Position=projectionMatrix*modelViewMatrix*pos;
}`

const fragmentShader=`
varying vec3 pigment,xyz,local,N;
varying float coat,key;
uniform vec3 look;
uniform vec3 dims;
uniform float selected;
uniform float ppu;
float hash(vec2 p){
  vec3 p3  = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float stripe(float f,float center,float width){return exp(-pow(abs((f-center)/width),2.));}
void main(){
  vec3 v=normalize(look);
  vec3 n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec3 light=normalize(vec3(-.59,.9,.37));
  vec3 rim=normalize(vec3(.72,.67,-.8));
  vec3 R=reflect(-v,n);
  float nl=max(0.,dot(n,light));
  float nr=max(0.,dot(n,rim));
  float edge=pow(1.-abs(dot(n,v)),4.);
  float rough=hash(floor((xyz.xz+vec2(.21,1.)*xyz.y)*max(1.,min(ppu,13.))))-.5;
  float wide=stripe(dot(R,normalize(vec3(.69,.05,-.53))),-.29,.29);
  float hard=stripe(dot(R,normalize(vec3(.91,.23,-.57))),.13,.12);
  float band=stripe(R.x-.32*R.z,.58,.16);
  float keyL=.52+.46*nl+.16*nr;
  vec3 col=pigment*keyL;
  vec3 cyan=vec3(.56,.96,1.);
  vec3 warm=vec3(1.,.89,.68);
  float sheen=.48+.4*wide+.6*hard;
  float k=floor(coat+.5);
  if(k==1.){
    col=pigment*(.68+.25*wide+.24*nl+.27*nr+rough*.32)+.15*cyan*band;
  }else if(k==2.){
    col=pigment*(.53+.27*nl+sheen*.57+rough*.11)+edge*.21*cyan;
  }else if(k==3.){
    float glow=stripe(R.x+R.z*.25,-.55,.12);
    float brush=hash(vec2(floor(atan(local.x,local.z)*870.),floor(xyz.y*1.22)))-.5;
    float ao=.62+.38*smoothstep(0.,dims.y*.26,xyz.y);
    col=pigment*(.34+.24*nl+.43*wide+.47*hard+.22*nr+.08*brush+.04*rough);
    col+=warm*(.34*band+.47*glow)+cyan*(.6*edge+.24*hard+.22*nr);
    col*=ao;
  }else if(k==4.){
    float grain=hash(vec2(floor(xyz.x*12.+xyz.z*7.5),0.))-.5;
    col=pigment*(.68+.27*nl+.17*nr+.12*grain+.05*rough)+edge*cyan*.17;
  }else if(k==5.){
    col=pigment*(.6+.22*nl+.31*nr+.54*wide)+cyan*.32*edge;
  }else if(k==6.){
    float radial=clamp((length(local.xz)-dims.z)/dims.x,0.,.5);
    float shift=1.-abs(dot(v,n));
    col=pigment*(.65+.12*nl+.3*wide+.21*band+rough*.055);
    col+=vec3(.17,.21,.22)*smoothstep(.07,.44,radial);
    col+=vec3(.04,-.06,.012)*sin(shift*12.+radial*9.);
    col+=vec3(.04,.04,.13)*edge;
  }else if(k==8.){
    col=pigment*(.80+.28*nl+.14*nr+.035*rough);
  }else{
    col=pigment*(.62+.11*nl+.1*nr+.1*wide+.04*rough);
  }
  if(key<6.5&&k!=3.&&xyz.y>=-.62&&xyz.y<dims.y-.045&&dims.y>0.&&n.y>.1){
    vec2 d=local.xz;
    vec2 l=vec2(.59,-.37);
    float q=clamp(dot(d,l)/dot(l,l),0.,dims.y);
    float shadow=1.-smoothstep(dims.z*.5,dims.z*1.5+q*.09,length(d-l*q));
    float hole=1.-smoothstep(.9*dims.z,dims.z*1.65,length(d));
    col*=1.-shadow*.44-hole*.16;
  }
  if(selected>.4){
    if(abs(key-selected)>.35) col*=.30;
    else col=col*1.12+.065*cyan;
  }
  gl_FragColor=vec4(col,1.);
}`

export function construct(s,d,mode,D,opened){
  const scene=new THREE.Scene()
  const uniforms={look:{value:new THREE.Vector3()},selected:{value:0},
    ppu:{value:2},dims:{value:new THREE.Vector3(d.pitch,d.h,d.r)}}
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:THREE.DoubleSide})
  const hull=[], objects=[],cache={}
  const p=d.pitch, half=s.width/2
  const exploded=mode==='section'&&opened
  const short=mode==='retina'&&opened
  const k=exploded?Math.max(4,p*.1):0
  const pts=sites(s,d)
  const count=mode==='retina'?2*Math.floor((short?73:126)/p)+1:1
  const region=mode==='die'?pts:
    (mode==='pixels'||mode==='plan')?sites(s,d,true):
    Array.from({length:count},(_,i)=>[p*(i-Math.floor(count/2)),0])
  let levels, bands=[],tiles
  function add(geo,repeated){
    const obj=repeated?new THREE.InstancedMesh(geo,material,region.length):new THREE.Mesh(geo,material)
    if(repeated){
      const m=new THREE.Matrix4()
      for(let i=0;i<region.length;i++){
        const [x,y]=region[i]
        obj.setMatrixAt(i,m.makeTranslation(x,0,-y))
      }
      obj.frustumCulled=false
    }
    scene.add(obj)
    objects.push(obj)
    return obj
  }
  if(mode==='die'){
    const g=new Solid()
    g.box(-half,half,-half,half,bottom(s),-.62,P.si)
    add(g.finish(),false)
    cache.low=overview(s,d,12)
    tiles=add(cache.low,true)
    levels='low'
    for(const x of [-half,half])for(const y of [-half,half])for(const z of [d.h,bottom(s)])hull.push([x,y,z])
  }else{
    tiles=add(detailed(s,d,exploded?'exploded':mode),true)
    const zmin=bottom(s)-2*k,zmax=d.h+(d.h?5:3)*k
    for(const [x,y] of region)for(let i=0;i<6;i++){
      const a=(i+.5)*PI/3
      const u=p/RT*Math.cos(a),v=p/RT*Math.sin(a)
      if((mode==='retina'||mode==='section')&&v<0)continue
      hull.push([x+u,y+v,zmin],[x+u,y+v,0],[x+d.r*Math.cos(a),y+d.r*Math.sin(a),zmax])
    }
    if(mode==='retina'){
      const [t,b]=anatomy(d,D,count,short)
      bands=b;add(t,false)
      for(const x of [-count*p/2,count*p/2])for(const y of [0,p*.55])hull.push([x,y,b.at(-1)[2]])
    }
  }
  function detail(ppu,camera,w,h){
    if(mode!=='die')return
    // Reject entire tiles only when even their outermost corners are outside
    // the orthographic viewport. Bound the tessellation cost at grazing angles.
    const e=camera.matrixWorldInverse.elements, z=d.h*.5
    const hx=w*.5/ppu+p/RT+Math.abs(e[4])*(z+1)
    const hy=h*.5/ppu+p/RT+Math.abs(e[5])*(z+1)
    const tx=e[12]+z*e[4],ty=e[13]+z*e[5]
    const m=new THREE.Matrix4()
    let n=0
    for(const [x,y] of region){
      if(Math.abs(x*e[0]-y*e[8]+tx)>hx||Math.abs(x*e[1]-y*e[9]+ty)>hy)continue
      tiles.setMatrixAt(n++,m.makeTranslation(x,0,-y))
    }
    tiles.count=n
    tiles.instanceMatrix.needsUpdate=true
    tiles.boundingSphere=null
    const need=n<124&&p*ppu>78?'tip':p*ppu>39?'near':p*ppu>15?'mid':'low'
    if(need===levels)return
    cache[need]??=need==='tip'?detailed(s,d,'tile'):overview(s,d,need==='mid'?24:48)
    tiles.geometry=cache[need]
    levels=need
  }
  return {scene,objects,uniforms,hull,bands,region,count,k,detail,
    dispose(){
      const used=new Set(Object.values(cache))
      for(const obj of objects){
        used.add(obj.geometry)
        if(obj.isInstancedMesh)obj.dispose()
      }
      for(const g of used)g.dispose()
      scene.clear()
      material.dispose()
    }}
}
