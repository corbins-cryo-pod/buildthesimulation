import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {dist,mix,plus} from './growth.js'

const V=(p)=>new T.Vector3(...p),Y=new T.Vector3(0,1,0)
const geometries={
 rod:new T.CylinderGeometry(1,1,1,8,1,false),
 ball:new T.SphereGeometry(1,20,12),
 box:new T.BoxGeometry(1,1,1)
}
const I=new T.Quaternion()
const styles=new Map()
function material(alpha,bright){
 const id=alpha+'-'+bright
 if(!styles.has(id)){
  const m=bright?new T.MeshBasicMaterial():new T.MeshPhongMaterial({shininess:25,specular:0x29322e})
  m.transparent=alpha<1;m.opacity=alpha;m.depthWrite=alpha>=1
  styles.set(id,m)
 }
 return styles.get(id)
}
function canvas(){
 const c=document.createElement('canvas')
 c.setAttribute('data-bts-preserve-backdrop','true')
 return c
}
class Layer{
 constructor(scene,fallback){this.scene=scene;this.groups=new Map();this.fallback=fallback;this.reset()}
 reset(){for(const g of this.groups.values())g.n=0;this.labels=[];this.lines=[];this.flat=[];this.custom=[]}
 put(kind,pos,size,col,alpha,rot=I,bright=false){
  if(this.fallback)return
  const id=kind+alpha+bright
  if(!this.groups.has(id))this.groups.set(id,{kind,alpha,bright,n:0,mat:[],colors:[]})
  const g=this.groups.get(id),i=g.n++
  if(!g.mat[i])g.mat[i]=new T.Matrix4()
  g.mat[i].compose(V(pos),rot,V(size));g.colors[i]=col
 }
 box(p,s,col,a=1){this.put('box',p,s,col,a);if(this.fallback)this.flat.push([p,s,col,a,'box'])}
 ball(p,s,col,a=1,luminous=false){if(!Array.isArray(s))s=[s,s,s];this.put('ball',p,s,col,a,I,luminous);if(this.fallback)this.flat.push([p,s,col,a,'ball'])}
 rod(p,q,r,col,a=1,bright=false){
  const l=dist(p,q)
  if(!(l>1e-5))return
  if(this.fallback){this.flat.push([p,q,col,a,r]);return}
  const rot=new T.Quaternion().setFromUnitVectors(Y,V(q).sub(V(p)).normalize())
  this.put('rod',mix(p,q,.5),[r,l,r],col,a,rot,bright)

 }
 path(pts,r,c,a=1,bright=false){for(let i=1;i<pts.length;i++)this.rod(pts[i-1],pts[i],r,c,a,bright)}
 trace(pts,c){if(pts.length>1)this.lines.push([pts,c])}
 label(p,str,x,y,col='#fff1d5'){this.labels.push([p,str,x,y,col])}
 ring(p,r,w,c,alpha=1,axis=2,n=44,start=0,end=Math.PI*2){
  const pts=[]
  for(let i=0;i<=n;i++){
   const t=start+(end-start)*i/n,q=[Math.cos(t)*r,Math.sin(t)*r]
   q.splice(axis,0,0);pts.push(plus(p,q))
  }
  this.path(pts,w,c,alpha)
 }
 // A real contour, with the section plane normal along X. No rescaling of the source trace.
 contour(poly,start,end,color,a){
  if(this.fallback){this.flat.push([poly,[start,end],color,a,'poly']);return}
  const shape=new T.Shape(poly.map(([y,z])=>new T.Vector2(y,z)))
  const geo=new T.ExtrudeGeometry(shape,{depth:Math.abs(end-start),bevelEnabled:false})
  geo.applyMatrix4(new T.Matrix4().makeBasis(V([0,1,0]),V([0,0,1]),V([1,0,0])))
  geo.translate(Math.min(start,end),0,0)
  const mat=new T.MeshPhongMaterial({color,transparent:true,opacity:a,depthWrite:false,side:T.DoubleSide})
  const m=new T.Mesh(geo,mat)
  this.scene.add(m);this.custom.push(m)
 }
 begin(){for(const m of this.custom){this.scene.remove(m);m.geometry.dispose();m.material.dispose()}this.reset()}
 flush(){
  if(this.fallback)return
  const color=new T.Color()
  for(const g of this.groups.values()){
   if(!g.mesh||g.n>g.mesh.instanceMatrix.count){
    if(g.mesh){this.scene.remove(g.mesh);g.mesh.dispose()}
    g.mesh=new T.InstancedMesh(geometries[g.kind],material(g.alpha,g.bright),Math.ceil(g.n*1.15)+8)
    g.mesh.frustumCulled=false
    g.mesh.renderOrder=g.alpha===1?0:Math.floor((1-g.alpha)*30)
    this.scene.add(g.mesh)
   }
   const m=g.mesh;m.count=g.n
   for(let i=0;i<g.n;i++){m.setMatrixAt(i,g.mat[i]);m.setColorAt(i,color.set(g.colors[i]))}
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
export function viewport(panel){
 const holder=panel.querySelector('.ib-surface'),base=canvas(),hud=canvas()
 hud.style.pointerEvents='none'
 holder.append(base,hud)
 let ctx=hud.getContext('2d'),flatCache=null,flatView='',flatItems=null
 let renderer
 try{
  const gl=base.getContext('webgl2',{antialias:true,alpha:true})
  if(gl){
   renderer=new T.WebGLRenderer({canvas:base,context:gl,alpha:true,antialias:true})
   renderer.setClearColor(0x112123,0)
  }
 }catch(e){console.warn('Using projected anatomy',e)}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-100,100,100,-100,.01,120000)
 const bg=new Layer(scene,!renderer),fg=new Layer(scene,!renderer)
 const sun=new T.DirectionalLight(0xfff1df,2.1);sun.position.set(-2,-4,6)
 const back=new T.DirectionalLight(0xa4d9e7,1.3);back.position.set(3,4,2)
 scene.add(sun,back,new T.HemisphereLight(0xf2fcff,0xa9c7cd,1.55))
 camera.up.set(0,0,1);camera.position.set(0,-1000,2000)
 const control=new OrbitControls(camera,base)
 control.enableDamping=false;control.screenSpacePanning=true;control.minZoom=.4;control.maxZoom=60
 control.enableZoom=false
 base.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')control.enableZoom=true},true)
 base.addEventListener('wheel',e=>{control.enableZoom=e.ctrlKey||e.metaKey},{capture:true,passive:true})
 const hooks={}
 let pending=0,flight=0
 function schedule(){if(!pending)pending=requestAnimationFrame(()=>{pending=0;render()})}
 let target=[0,0,0],dir=[-.2,-.65,1],width=500,height=280,w=0,h=0,dpr=1,showLabels=true
 const px=()=>w*camera.zoom/(camera.right-camera.left)
 function project(p){const pt=V(p).project(camera);return [(pt.x+1)*w/2,(1-pt.y)*h/2]}
 function flatDraw(item){
  const [p,q,c,alpha,mode]=item
  ctx.beginPath();ctx.strokeStyle=c;ctx.fillStyle=c;ctx.globalAlpha=alpha
  if(mode==='poly'){
   for(const u of p)ctx.lineTo(...project([q[0],...u]));ctx.closePath();ctx.fill();ctx.stroke()
  }else if(mode==='box'){
   for(const [x,y] of [[-1,-1],[-1,1],[1,1],[1,-1]])ctx.lineTo(...project(plus(p,[q[0]*x/2,q[1]*y/2,0])))
   ctx.closePath();ctx.fill()
  }else if(mode==='ball'){
   ctx.ellipse(...project(p),q[0]*px(),q[1]*px(),0,0,Math.PI*2);ctx.fill()
  }else{
   ctx.lineCap='round';ctx.lineWidth=Math.max(.5,2*mode*px());ctx.moveTo(...project(p));ctx.lineTo(...project(q));ctx.stroke()
  }
  ctx.globalAlpha=1
 }
 function render(){
  if(!w||!h||!holder.offsetWidth)return
  camera.updateMatrixWorld()
  hooks.before?.(px(),w,h,dpr)
  if(renderer)renderer.render(scene,camera)
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
  if(!renderer){
   const key=[w,h,dpr,camera.zoom,...camera.position.toArray(),...camera.quaternion.toArray(),camera.right].join('/')
   if(flatView!==key||flatItems!==bg.flat){
    flatCache??=canvas();flatCache.width=hud.width;flatCache.height=hud.height
    const screen=ctx;ctx=flatCache.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0)
    for(const item of bg.flat)flatDraw(item)
    ctx=screen;flatItems=bg.flat;flatView=key
   }
   if(!hooks.hideScaffold)ctx.drawImage(flatCache,0,0,w,h)
   hooks.flat?.(ctx,project,px(),w,h)
   for(const item of fg.flat)flatDraw(item)
  }
  hooks.overlay?.(ctx,project,px(),w,h)
  const unit=px()
  const L=[.1,.2,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,10000].filter(l=>l*unit<=w*.2).at(-1)||.1
  panel.querySelector('.ib-scale span').textContent=(L>=1000?L/1000+' mm':L+' µm')+(renderer?'':' · 2D')
  panel.querySelector('.ib-scale i').style.width=L*unit+'px'
  for(const [pts,col] of fg.lines){
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath()
   ctx.moveTo(...project(pts[0]));for(const q of pts.slice(1))ctx.lineTo(...project(q))
   ctx.strokeStyle='#122123bf';ctx.lineWidth=4.8;ctx.stroke()
   ctx.strokeStyle=col;ctx.lineWidth=2.3;ctx.stroke()
   ctx.beginPath();ctx.arc(...project(pts.at(-1)),3.4,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.restore()
  }
  if(!showLabels)return
  ctx.font='13px "Twentieth Century", sans-serif';ctx.textBaseline='middle'
  ctx.lineWidth=1
  const rects=[]
  for(const [p,s,x,y,c] of [...(hooks.hideScaffold?[]:bg.labels),...fg.labels]){
   const [a,b]=project(p)
   if(a<0||b<0||a>w||b>h)continue
   const tw=ctx.measureText(s).width+12
   const tx=Math.max(6,Math.min(w-tw-8,a+x*(w<400?.65:1)-(x<0?tw:0)))
   const ty=Math.max(46,Math.min(h-60,b+y))
   if((tx+tw>w-48&&ty<168)||rects.some(([l,t,r])=>tx+tw>l-4&&tx<r+4&&Math.abs(t-ty)<23))continue
   rects.push([tx,ty,tx+tw])
   ctx.fillStyle=c;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(a,b,2,0,Math.PI*2);ctx.fill()
   ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(tx+tw/2,ty);ctx.stroke();ctx.globalAlpha=1
   ctx.fillStyle='#0c1b1df0';ctx.fillRect(tx,ty-10,tw,20);ctx.fillStyle=c;ctx.fillText(s,tx+6,ty+1)
  }
 }
 function resize(){
  w=holder.clientWidth;h=holder.clientHeight
  if(!w||!h)return
  dpr=Math.min(devicePixelRatio,1.8)
  if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)}
  hud.width=w*dpr;hud.height=h*dpr
  const span=Math.max(width,height*w/h)
  camera.left=-span/2;camera.right=span/2;camera.top=span*h/w/2;camera.bottom=-camera.top
  camera.updateProjectionMatrix();schedule()
 }
 function cancel(){cancelAnimationFrame(flight);flight=0}
 function fly(p,span,orientation){
  cancel()
  const start=performance.now(),z0=camera.zoom,from=control.target.clone()
  const u=camera.position.clone().sub(from).normalize(),d=orientation?V(orientation).normalize():u
  const z=Math.max(.4,Math.min(control.maxZoom,Math.min(camera.right-camera.left,camera.top-camera.bottom)/span))
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:750
  function step(t){
   const t0=duration?Math.min(1,(t-start)/duration):1
   const a=t0*t0*(3-2*t0)
   camera.zoom=z0*(z/z0)**a
   // Pan early on a dive and late on the return so the target stays in view.
   const pan=Math.abs(z0-z)<.001?a:(1/z0-1/camera.zoom)/(1/z0-1/z)
   control.target.lerpVectors(from,V(p),pan)
   camera.position.lerpVectors(u,d,a).normalize().multiplyScalar(25000).add(control.target)
   camera.updateProjectionMatrix();control.update();schedule()
   flight=t0<1?requestAnimationFrame(step):0
  }
  flight=requestAnimationFrame(step)
 }
 control.addEventListener('start',cancel)
 function home(top=false){
  cancel()
  camera.position.copy(V(target)).add(V(top?[0,-.0001,1]:dir).normalize().multiplyScalar(25000))
  control.target.copy(V(target));camera.zoom=1;camera.updateProjectionMatrix();control.update();schedule()
 }
 panel.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{
  cancel()
  const cmd=b.dataset.cmd
  if(hooks.command?.(cmd))return
  if(cmd==='top'||cmd==='home')home(cmd==='top')
  else{camera.zoom=Math.max(.4,Math.min(control.maxZoom,camera.zoom*(cmd==='plus'?1.4:1/1.4)));camera.updateProjectionMatrix();schedule()}
 })
 control.addEventListener('change',schedule)
 new ResizeObserver(resize).observe(holder)
 return {bg,fg,render:schedule,resize,scene,camera,control,base,project,px,hooks,fly,cancel,home,
  labels(v){showLabels=v;schedule()},
  frame(t,W,H,d){target=t;width=W;height=H;dir=d;resize();home()},
  focus(p,factor=3){control.target.copy(V(p));camera.position.copy(V(p)).add(V(dir).normalize().multiplyScalar(25000));camera.zoom=factor;camera.updateProjectionMatrix();control.update();schedule()}
 }
}
