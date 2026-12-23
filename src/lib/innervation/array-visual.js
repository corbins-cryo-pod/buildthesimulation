import {collectorX,collectorDepth,endFace,location,emitterPoint,facePoint,collector,segments,outlet} from './array-taper.js'
import * as T from 'three'
import {columns,layers,pitchY,pitchZ,railSize,coord,world,layerOf,route,unit} from './array-geometry.js'
import {through,mix,dist,plus} from './growth.js'
import {reconstruct} from './array-cell.js'
import {pads,soma} from './array-signal.js'
import {MOTOR_COUNT} from './array-host.js'
import {tip} from './array-run.js'

export const palette=['#4b6264','#7adfc8','#84c7ff','#ffe57c','#ff995e','#ffa3cd','#ffffff']
const gold='#eac06a',mint='#65efbc',hostColor='#ff9950',light='#ffe4b0',ice='#82cde8',pale='#b5ebe1'
const colorCache=new Map()
function tint(c){
 if(!colorCache.has(c))colorCache.set(c,new T.Color(c))
 return colorCache.get(c)
}
function field(group,n,alpha,dots=false){
 const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*3),3),color=new T.BufferAttribute(new Float32Array(n*3),3)
 geometry.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('color',color.setUsage(T.DynamicDrawUsage))
 const opt={transparent:true,opacity:alpha,vertexColors:true,depthWrite:false}
 const mat=dots?new T.PointsMaterial({...opt,size:2,sizeAttenuation:false}):new T.LineBasicMaterial(opt)
 if(dots)mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','if(distance(gl_PointCoord,vec2(.5))>.5)discard;\n#include <opaque_fragment>')
 }
 const obj=dots?new T.Points(geometry,mat):new T.LineSegments(geometry,mat)
 obj.frustumCulled=false;obj.renderOrder=group.children.length+4
 group.add(obj)
 let count=0
 function point(p,c){
  const col=tint(c)
  pos.setXYZ(count,...p);color.setXYZ(count,col.r,col.g,col.b)
  count++
 }
 return {obj,mat,pos,point,line(a,b,c){point(a,c);point(b,c)},get count(){return count},
  begin(){count=0},end(){
   if(count>n)throw Error('Array view exceeded the vertex budget')
   geometry.setDrawRange(0,count)
   for(const attr of [pos,color]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,count*3);attr.needsUpdate=true
   }
  }}
}
function polyline(batch,points,col){
 for(let j=1;j<points.length;j++)batch.line(points[j-1],points[j],col)
}
function outline(batch,x1,x2,y1,y2,z,col){
 const p=[[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]]
 polyline(batch,[...p,p[0]],col)
}
function scaffold(v,nerve,A,offset,tissue,cfg){
 const b=v.bg
 b.begin()
 const [x,y,z]=endFace(cfg,offset),far=x+(A?2400:-2400)
 if(tissue){
  for(const [i,poly] of [nerve.outer,...nerve.fascicles.map(f=>f.points)].entries()){
   const p=poly.map(([u,w])=>[y+u,z+w]),q=p.filter((_,k)=>k%4===0)
   b.contour(p,x,far,i?'#d4a283':'#d59371',i?.075:.05)
   for(const a of [x,far])b.path([...q,q[0]].map(r=>[a,...r]),i?5:10,i?'#e4a072':'#ffe3b8',.82)
   for(let k=0;k<q.length;k+=i?18:9)b.rod([x,...q[k]],[far,...q[k]],i?2:4,'#dba783',.5)
  }
 }
 b.label([far,y,z+800],'Median nerve',A?38:28,-65,light)
 if(A){
  b.label([0,-2050,cfg.compact?1810:3250],columns(cfg)+' wells per layer',-55,-24,ice)
  b.label(cfg.taper?[x,-830,-900]:[480,-2380,-2450],cfg.taper?'Matched outlets':'Axon outlets',45,25,mint)
 }else{
  b.label([1700,105,2350],'16 layers',-35,-74,ice)
  b.label([-collectorDepth(cfg)*.51,410,320],'160 guides',-18,56,pale)
 }
 if(!tissue)b.labels.shift()
 b.flush()
}
function position(cfg,layer){
 return cfg.out?[0,0,(layer-(layers(cfg)-1)/2)*pitchZ(cfg)]:[1500,1200,layer*160]
}
function building(batch,A,layer,roof,cfg){
 batch.begin()
 const lines=A?layers(cfg):16,depth=collectorDepth(cfg),n=columns(cfg),dy=pitchY(cfg),rail=railSize(cfg)
 for(let l=0;l<lines;l++){
  if(layer>=0&&layer!==l)continue
  if(layer>=0){
   const span=A?n:640
   for(let i=span*l;i<span*(l+1);i++){
    const p=(x,y,z)=>world(cfg,i,[x,y,z])
    const arc=Array.from({length:15},(_,j)=>p(20*Math.cos(j*Math.PI/7),20*Math.sin(j*Math.PI/7),0))
    polyline(batch,arc,'#72989e')
    if(A){
     for(const side of [-1,1]){
      const tail=cfg.taper?Array.from({length:segments},(_,k)=>{
       const [x,y,z]=emitterPoint(cfg,i,(k+1)/segments)
       return [x,y+5*side,z-1.5]
      }):[p(495,5*side,0)]
      polyline(batch,[p(5,19*side,0),p(78,5*side,0),...tail],'#60929b')
     }
    }else batch.line(p(19,0,0),p(40,0,0),ice)
   }
  }
  const z=position(cfg,l)[2],c=layer>=0||l%5===0?'#b4e3ed':'#6e979e'
  if(A){
   outline(batch,-105,cfg.taper?78:495,-2400,2400,z,c)
   for(let u=0;u<n;u++){
    const y=(u-(n-1)/2)*dy
    if(layer<0){
     if(cfg.taper){
      const i=l*n+u
      // Subsample only the background walls. Each terminal remains visible.
      if(i%7===0)polyline(batch,Array.from({length:13},(_,k)=>emitterPoint(cfg,i,k/12)),'#78a999')
      const q=emitterPoint(cfg,i,1)
      batch.line(plus(q,[0,-5,0]),plus(q,[0,5,0]),'#8ff1c8')
     }else batch.line([52,y,z],[495,y,z],'#789da4')
    }
    if(roof&&u%rail===0)outline(batch,-105,35,y-dy/2+2,y+(rail-.5)*dy-2,z+(cfg.compact?31:37.5),'#8abeff')
   }
  }else{
   outline(batch,0,3000,0,2400,z,c)
   for(let u=0;u<10;u++){
    const g=10*l+u
    for(const a of [-50,50])for(const b of [-50,50]){
     const pts=Array.from({length:25},(_,k)=>collector(g,collectorX(depth,k),a,b,cfg.taper,depth))
     polyline(batch,pts,c)
     batch.line(pts[24],route(g,3000,a,b),c)
    }
    for(const x of [-depth,0,3000]){
     const p=[[-50,-50],[50,-50],[50,50],[-50,50],[-50,-50]]
     polyline(batch,p.map(([a,b])=>collector(g,x,a,b,cfg.taper,depth)),c)
    }
    if(roof)for(const y of [30,210])outline(batch,220,2780,u*240+y-24,u*240+y+24,z+55,'#8abeff')
   }
  }
 }
 batch.end()
}
function hostRays(batch,r,t,layer){
 batch.begin()
 // Keep every motor shaft and every shaft in a selected layer. Subsample
 // other overview shafts only when the population exceeds the line budget.
 const depth=collectorDepth(r.cfg)
 const stride=layer>=0?1:Math.max(1,Math.ceil(r.host.admitted.length/6000))
 let index=0
 for(const s of r.host.admitted){
  if(s.j>=MOTOR_COUNT&&index++%stride)continue
  if(t<s.start||layer>=0&&Math.floor(s.g/10)!==layer)continue
  let p=collector(s.g,-depth,s.dy,s.dz,r.cfg.taper,depth)
  let left=(t-s.start)*s.speed
  for(let k=1;k<=segments;k++){
   const q=collector(s.g,collectorX(depth,k),s.dy,s.dz,r.cfg.taper,depth)
   const length=dist(p,q)
   batch.line(p,left<length?mix(p,q,left/length):q,s.j<MOTOR_COUNT?light:hostColor)
   if(left<length)break
   left-=length;p=q
  }
  if(t>s.entered)batch.line(p,route(s.g,Math.min(3000,(t-s.entered)*s.speed),s.dy,s.dz),hostColor)
 }
 for(const rays of r.host.attempts)for(const a of rays){
  if(a.split>t||layer>=0&&layerOf(false,a.i)!==layer)continue
  polyline(batch,rayPoints(a,t),light)
 }
 batch.end()
}
function rayPoints(a,t){
 if(t<a.split)return []
 const x=world(false,a.i,a.trunk),m=world(false,a.i,a.mouth),e=world(false,a.i,a.end)
 const u=unit((t-a.split)/(a.arrived-a.split)),s=dist(x,m)/(dist(x,m)+dist(m,e)||1)
 return u<=s?[x,mix(x,m,u/(s||1))]:[x,m,mix(m,e,(u-s)/(1-s))]
}
// Close views are re-integrated from the stored daily growth drive. Chamber
// walls are cut away above the neuron to expose primary and axonal processes.
function chamber(f,r,i,roof){
 const A=r.cfg.out,{w,h,r:H,t,port}=r.cfg
 const p=(x,y,z)=>location(r.cfg,i,[x,y,z]),origin=p(0,0,0)
 const box=(x,y,z,a,b,c,col,alpha)=>f.box(p(x,y,z),A?[a,b,c]:[b,a,c],col,alpha)
 const disk=(x,radius)=>f.rod(p(x,0,-.3),p(x,0,.06),radius,gold)
 const tall=A?10:16
 box(A?r.cfg.taper?26:235:10,0,-1,A?r.cfg.taper?104:520:62,A?pitchY(r.cfg)-1:78,1.5,'#42636b',.6)
 f.rod(p(0,0,-.28),origin,20,'#467878',.68)
 const a=A?.28:Math.asin(t/40)
 for(const z of [0,tall]){
  const pts=Array.from({length:45},(_,j)=>{
   const q=a+(Math.PI-a)*2*j/44
   return p(20*Math.cos(q),20*Math.sin(q),z)
  })
  f.path(pts,.38,ice,.72)
 }
 for(let j=1;j<18;j++){
  const q=a+(Math.PI-a)*2*j/18,x=20*Math.cos(q),y=20*Math.sin(q)
  f.rod(p(x,y,0),p(x,y,tall),.18,ice,.58)
 }
 const [source,ret]=pads(r.cfg)
 disk(...source)
 if(r.cfg.centered)disk(...ret)
 if(A){
  if(!r.cfg.centered)box(13,0,-.1,4,6,.32,gold,1)
  for(const m of [120,420])if(m<outlet(r.cfg,i)-5)box(m,0,-.1,10,9,.32,gold,1)
  for(const k of [-1,1]){
   for(const z of [0,2]){
    const tail=r.cfg.taper?Array.from({length:segments},(_,j)=>{
     const [x,y,h]=emitterPoint(r.cfg,i,(j+1)/segments)
     return [x,y+5*k,h+(z?1.5:-1.5)]
    }):[p(495,k*5,z?3:0)]
    f.path([p(5,k*19,z),p(45,k*11.33,z),p(78,k*5,z?3:0),...tail],.36,ice,.72)
   }
   if(!r.cfg.taper)
   box(286.5,5.6*k,1.5,417,1.2,3,ice,.19)
  }
 }else{
  if(!r.cfg.centered)disk(...ret)
  for(const k of [-1,1]){
   for(const z of [0,1])f.path([p(12,k*t/2,z*H),r.cfg.recess?p(24,k*w/2,z*h):p(28,k*t/2,z*H),p(40,k*w/2,z*h)],.36,ice,.72)
   f.rod(p(40,k*w/2,0),p(40,k*w/2,h),.34,ice)
  }
  for(const x of [40,140])for(const z of [0,100])f.rod(p(x,-1450,z),p(x,1450,z),.35,ice,.52)
 }
 if(roof){
  const bottom=A?r.cfg.compact?18:20:36
  const rail=railSize(r.cfg),dy=pitchY(r.cfg),height=A?r.cfg.compact?16:25:34
  f.rod(p(0,0,tall),p(0,0,bottom),port/2,'#719dfd',.17)
  f.ring(p(0,0,bottom),port/2,.46,ice)
  const u=A?((rail-1)/2-i%rail)*dy:1240-80*((i>>1)%32)
  box(A?-35:0,u,bottom+2.5,A?140:48,A?rail*dy:2560,5,ice,.15)
  box(A?-35:0,u,bottom+5+height/2,A?140:48,A?rail*dy:2560,height,'#689cf4',.13)
  f.label(p(0,0,bottom),'Support membrane',46,-30,ice)
 }
}
function detailedCell(f,r,i,t,c,focus,tissue){
 const A=r.cfg.out,died=t>=r.death[i],center=soma(r,i)
 const cyan=focus?mint:'#90ccb6'
 if(!died){
  const {radius:R,rz:Z}=c
  f.ball(center,[R,R,Z],cyan,.78)
  f.ball(plus(center,[0,0,Z*.18]),[R*.57,R*.57,Z*.6],'#246067',.98)
  f.ball(plus(center,[R*.14,-R*.13,Z*.48]),R*.13,pale)
  for(let j=0;j<c.processes.length;j++){
   const b=c.processes[j],path=through(b.points,t).map(q=>location(r.cfg,i,q))
   if(!path.length)continue
   const ax=j===c.winner&&t>c.polar-1
   const w=ax?.46:.29,color=ax?'#ffe67e':cyan
   f.path(path,w,color,focus?1:.35,true)
   if(focus&&path.length>1&&!f.fallback&&!A&&path.length<120){for(let k=1;k<path.length-1;k++)f.ball(path[k],w,color,1,true)}
   f.ball(path.at(-1),w*1.48,color,1,true)
  }
 }else f.ring(coord(r.cfg,i),6,.48,'#7f9491')
 if(!A&&focus&&tissue){
  for(const a of r.host.attempts[i]){
   const pts=rayPoints(a,t)
   if(pts.length){
    f.path(pts,.58,hostColor,1,true);f.ball(pts.at(-1),.97,hostColor)
   }
  }
 }
}

export function makeArrayView(s,onSelect){
 const {out:A,panel}=s,v=s.scene.viewport,{camera,control,base,hooks}=v
 const group=new T.Group(),N=A?10000:10240
 const nerve=field(group,53800,.055),guides=field(group,86000,.37)
 // One physical cylindrical seat per address. Instance matrices are shared by
 // the device and layer views, without one scene object per cell.
 const shell=new T.CylinderGeometry(20,20,A?10:16,12,1,true)
 shell.rotateX(Math.PI/2);shell.translate(0,0,A?5:8)
 const sockets=new T.InstancedMesh(shell,new T.MeshPhongMaterial({color:'#b7edf6',transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide}),N)
 sockets.frustumCulled=false
 group.add(sockets)
 function seats(layer){
  const m=new T.Matrix4(),n=layer<0?N:A?columns(cfg):640
  sockets.count=n;sockets.material.opacity=layer<0?.092:.42
  for(let j=0;j<n;j++)sockets.setMatrixAt(j,m.makeTranslation(...coord(cfg,j+(layer<0?0:layer*n))))
  sockets.instanceMatrix.needsUpdate=true
 }
 const growing=field(group,A?2:400000,.22),axons=field(group,N*24,.51)
 const lost=field(group,N,.62,true),cells=field(group,N,.95,true),tips=field(group,N,.94,true)
 const cache=new Map()
 const index=Array.from({length:N},(_,i)=>i)
 let run,cfg={out:A},active=false,time=0,mode='device',selected=0,status='state',changed=true
 let drawnLayer=-2,choice=null,stored='',cellsAt=[],edges=[],center=[],prevPointer
 const pointFor=i=>run?soma(run,i):coord(cfg,i)
 const getCell=i=>{
  if(cache.has(i))return cache.get(i)
  if(cache.size>=32)cache.delete(cache.keys().next().value)
  const c=reconstruct(run,i);cache.set(i,c);return c
 }
 function pick(e){
  if(!active||!run||!prevPointer||e.button!==0||Math.hypot(e.clientX-prevPointer[0],e.clientY-prevPointer[1])>5)return
  const bounds=base.getBoundingClientRect(),x=e.clientX-bounds.left,y=e.clientY-bounds.top
  let best=-1,score=15
  if(mode==='face'){
   for(let j=0;j<run.profiles.length;j++){
    const [a,b]=v.project([endFace(cfg)[0],...facePoint(cfg,j)]),l=Math.hypot(x-a,y-b)
    if(l<score){best=A?j:64*j+selected%64;score=l}
   }
   if(best>=0)onSelect(best,null)
   return
  }
  for(const i of cellsAt){
   const [a,b]=v.project(center[i]),l=Math.hypot(x-a,y-b)
   if(l<score){best=i;score=l}
  }
  if(best>=0)onSelect(best,e.detail>1?'well':null)
 }
 base.addEventListener('pointerdown',e=>{prevPointer=[e.clientX,e.clientY]})
 base.addEventListener('click',pick)
 function focus(m,animate=true){
  if(mode==='contact'&&m!=='contact')updateChoice()
  mode=m;control.enableRotate=m!=='face'
  const l=layerOf(cfg,selected)
  let dir=A?cfg.compact?[-.52,-1,.25]:cfg.taper?[-.31,-1,.16]:[-.645,-1,.28]:[.26,-1,.63],p=A?[850,0,0]:[-1050,1200,1270]
  const h=A?cfg.compact?6450:10100:5650,w=A?cfg.compact?7100:8600:cfg.compact?9100:10300
  if(m==='device'){
   if(!animate||!base.clientWidth)v.frame(p,w,h,dir)
   else{
    const ratio=base.clientWidth/base.clientHeight
    v.fly(p,Math.min(1,1/ratio)*Math.max(w,h*ratio),dir)
   }
  }else{
   const a=pointFor(selected)
   if(m==='face'){
    const c=endFace(cfg,0)
    c[1]+=.5*run.opt.offset
    const span=Math.max(A&&!cfg.taper?9400:4070,3850+Math.abs(run.opt.offset))
    v.fly(c,span,[1,0,.0001])
   }else if(m==='layer'){
    const aspect=base.clientWidth/base.clientHeight||1
    v.fly(A?[700,0,position(cfg,l)[2]]:[0,1200,position(cfg,l)[2]],Math.max(3050,(A?5750:7150)/Math.max(1,aspect)),A?[-.47,-.001,1]:[.001,-.39,1])
   }
   else if(m==='well')v.fly(a,A?100:122,A?[.15,-.58,1]:[.43,-.37,1])
   else if(m==='path'){
    const b=run?tip(run,selected,Math.min(time,run.death[selected]-1)):a
    const q=A?location(cfg,selected,[outlet(cfg,selected)+10,0,1.5]):world(cfg,selected,[129,0,0])
    const end=dist(a,b)>dist(a,q)?b:q
    v.fly(mix(a,end,.5),Math.max(A?370:230,dist(a,end)*(A&&cfg.taper?1.27:.90)),A&&cfg.taper?[.12,-1,.24]:A?[.05,-.5,1]:[.38,-.51,1])
   }else if(m==='contact'){
    const b=choice?mix(choice.a,choice.b,.5):run?tip(run,selected,Math.min(time,run.death[selected]-1)):a
    v.fly(b,choice?31:58,A?[.1,-.65,1]:[.48,-.2,1])
   }
  }
  panel.querySelectorAll('[data-focus]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.focus===m))
  changed=true;v.render()
 }
 function setStatic(){
  const offset=run?.opt.offset??s.arrayOffset??0
  scaffold(v,s.data.nerve,A,offset,s.tissue,cfg)
  nerve.begin()
  if(run&&s.tissue){
   const [x,y,z]=endFace(cfg,offset),a=run.host.values
   // At overview scale draw one in twelve shaft lines inside the traced
   // surface. All admitted fibers and full-resolution sites are kept separately.
   for(let j=0;j<a.length;j+=24){
    const p=[x,y+a[j],z+a[j+1]]
    nerve.line(p,[x+(A?2400:-2400),p[1],p[2]],j<2*MOTOR_COUNT?light:'#dca077')
   }
  }
  nerve.end();drawnLayer=-2;changed=true;v.render()
 }
 function updateChoice(){
  const list=edges[selected]||[],d=Math.floor(time)
  choice=list.find(e=>e.assigned&&e.ready<=d)||list.find(e=>e.assigned&&e.ready<run.death[selected]&&e.day<=d)||list[0]
 }
 function assign(r,i){
  run=r;cfg=r?.cfg||{out:A,taper:s.arrayTaper,span:s.arraySpan,compact:s.arrayCompact};selected=i;cache.clear();edges=Array.from({length:N},()=>[])
  if(r)for(const e of r.host.contacts)edges[e.i].push(e)
  center=index.map(pointFor);updateChoice()
  if(active){setStatic();focus('device',false)}
 }
 function paint(layer,close){
  const D=Math.floor(time),zs=A?columns(cfg):640
  for(const b of [cells,axons,lost,tips])b.begin()
  cellsAt=layer<0?index:index.slice(layer*zs,(layer+1)*zs)
  for(const i of cellsAt){
   const k=91*i+D,st=run?run.state[k]:1,pt=center[i]
   if(!st){lost.point(pt,palette[0]);continue}
   const col=!run?'#7ca6a2':status==='pulse'?run.pulse[k]?'#fff1a1':'#5fa29e':
    status==='support'?run.energy[k]<163?'#e7896d':run.energy[k]<200?'#e9c069':mint:palette[st]
   cells.point(pt,col)
   if(!run||i===selected||time<run.polar[i]-1||close&&Math.abs(i-selected)<2)continue
   const end=tip(run,i,time)
   let prev=pt
   // Limit the display chord count. The exact selected path is rendered separately.
   const step=layer>=0?9:18
   for(let j=step;j<time;j+=step){
    const q=tip(run,i,j);axons.line(prev,q,col);prev=q
   }
   axons.line(prev,end,col);tips.point(end,st>=3?palette[st]:'#aadecf')
  }
  for(const b of [cells,axons,lost,tips])b.end()
  if(run&&!A&&s.tissue)hostRays(growing,run,time,layer)
  else{growing.begin();growing.end()}
 }
 function drawDetail(close,unitPx){
  const f=v.fg,i=selected
  f.begin()
  if(!run){f.flush();return}
  const c=getCell(i),alive=time<run.death[i]
  if(close){
   chamber(f,run,i,s.roof)
   detailedCell(f,run,i,time,c,true,s.tissue)
   if(unitPx>.8&&unitPx<10){
    for(const j of A?[i-2,i-1,i+1,i+2]:[i-2,i+2,i^1]){
     if(j<0||j>=N||layerOf(cfg,j)!==layerOf(cfg,i)||!A&&j>>6!==i>>6)continue
     if(dist(center[j],center[i])>185)continue
     if(dist(control.target.toArray(),center[j])>420)continue
     chamber(f,run,j,false);detailedCell(f,run,j,time,getCell(j),false)
    }
   }
   if(alive)f.label(center[i],'#'+(i+1)+' · soma',-44,-46,mint)
   if(unitPx>2)f.label(world(cfg,i,[pads(cfg)[0][0],0,0]),'Stimulus',-38,58,gold)
   const point=world(cfg,i,[A?78:40,0,2])
   f.label(point,A?'10 µm channel':'Side window',30,-46,ice)
  }
  if(alive&&c.winner>=0&&time>c.polar-1){
   const path=through(c.processes[c.winner].points,time).map(q=>location(run.cfg,i,q))
   if(unitPx<1.7)f.trace(path,'#fff59b')
   if(path.length&&mode==='path')f.label(path.at(-1),A&&run.exit[i]<=time&&!run.bundle[i]?'Stopped tip':'Axon tip',22,42,'#fff59b')
  }
  if(s.tissue&&run){
   // Nearby host cylinders are sampled from the very same host coordinates.
   const p=control.target.toArray()
   if(close&&A&&(p[0]>250||mode==='path')){
    const [x,y,z]=endFace(cfg,run.opt.offset),a=run.host.values
    for(let j=0;j<a.length;j+=2){
     const Y=y+a[j],Z=z+a[j+1]
     const near=alive&&choice?.j===j/2&&choice.day<=time
     if(!near&&((Y-p[1])**2+(Z-p[2])**2>34*34||mode==='path'))continue
     f.rod([x,Y,Z],[x+2400,Y,Z],near?.75:.55,near?hostColor:'#d69368',near?1:.19)
    }
   }
   if(close&&!A){
    for(const a of run.host.admitted){
     if(a.g!==i>>6||time<a.entered)continue
     const x=Math.min(3000,(time-a.entered)*a.speed)
     const chosen=alive&&choice?.j===a.j
     f.rod(route(a.g,0,a.dy,a.dz),route(a.g,x,a.dy,a.dz),chosen?.79:.46,hostColor,chosen?1:.19)
    }
   }
   if(!A&&unitPx<1.7)for(const a of run.host.attempts[i])f.trace(rayPoints(a,time),hostColor)
   if(choice&&alive&&time>=choice.day){
    const {a,b,day}=choice
    if(close){
     f.rod(a,b,.095,'#fff4dc',.9,true)
     f.ball(a,.61,mint,1,true);f.ball(b,.81,hostColor,1,true)
     f.label(a,'Day '+day+' · '+dist(a,b).toFixed(2)+' µm',22,-54,'#fff5bf')
     f.label(b,'Host #'+(choice.j+1),-26,60,light)
    }
   }
  }
  f.flush()
 }
 function before(unitPx,w,h){
  group.visible=mode!=='face'
  if(mode==='face'&&run){
   hooks.hideScaffold=true
   for(const g of v.bg.groups.values())if(g.mesh)g.mesh.visible=false
   for(const mesh of v.bg.custom)mesh.visible=false
   v.fg.begin();v.fg.flush();return
  }
  const close=unitPx>.47||mode==='contact'||mode==='well'||mode==='path'
  const layer=close||mode==='layer'?layerOf(cfg,selected):-1
  const grade=unitPx>10?4:unitPx>2?3:unitPx>1.7?2:unitPx>.8?1:0
  const key=[close,grade,Math.floor(control.target.x/130),Math.floor(control.target.y/18),Math.floor(control.target.z/18)].join()
  if(layer!==drawnLayer){
   building(guides,A,layer,s.roof,cfg);seats(layer);drawnLayer=layer;changed=true
  }
  if(changed)paint(layer,close)
  if(changed||key!==stored)drawDetail(close,unitPx)
  stored=key;changed=false
  cells.mat.size=Math.min(14,Math.max(2.05,unitPx*13))
  lost.mat.size=Math.max(1.5,cells.mat.size*.72);tips.mat.size=Math.min(4,Math.max(1.25,unitPx*3))
  sockets.visible=!close
  nerve.obj.visible=layer<0
  hooks.hideScaffold=layer>=0
  nerve.mat.opacity=.045
  growing.mat.opacity=layer<0?.035:.14;growing.obj.visible=!close
  guides.mat.opacity=close?.075:layer<0?.245:.78
  for(const g of v.bg.groups.values())if(g.mesh)g.mesh.visible=layer<0
  for(const mesh of v.bg.custom)mesh.visible=layer<0
 }
 function overlay(ctx,project,unitPx,w,h){
  if(!run||!center[selected])return
  if(mode==='face'){
   const [x,y,z]=endFace(cfg,run.opt.offset)
   ctx.save()
   for(const [index,poly] of [s.data.nerve.outer,...s.data.nerve.fascicles.map(f=>f.points)].entries()){
    ctx.beginPath()
    for(const [a,b] of poly)ctx.lineTo(...project([x,y+a,z+b]))
    ctx.closePath();ctx.fillStyle=index?'#814c36':'#423a32';ctx.fill()
    ctx.strokeStyle=index?'#e1a577':'#fce5be';ctx.stroke()
   }
   const width=A?Math.max(1.25,10*unitPx):100*unitPx
   for(let j=0;j<run.profiles.length;j++){
    const [a,b]=project([x,...facePoint(cfg,j)])
    const arrived=A?run.exit[j]<=time&&run.death[j]>time:run.host.admitted.some(p=>p.g===j&&p.entered<=time)
    ctx.fillStyle=!run.profiles[j]?'#e97166':arrived?'#fff3ae':mint
    ctx.fillRect(a-width/2,b-(A?Math.max(.6,unitPx*1.5):width/2),width,A?Math.max(1.2,unitPx*3):width)
   }
   const j=A?selected:selected>>6
   ctx.beginPath();ctx.arc(...project([x,...facePoint(cfg,j)]),Math.max(7,width*.86),0,Math.PI*2)
   ctx.lineWidth=1.6;ctx.strokeStyle='white';ctx.stroke();ctx.restore()
   return
  }
  const [x,y]=project(center[selected])
  if(x<0||y<0||x>w||y>h)return
  ctx.save();ctx.beginPath();ctx.arc(x,y,Math.max(7,unitPx*(run.somas[4*selected+2]+2)),0,Math.PI*2)
  ctx.strokeStyle='#f6e4b5';ctx.lineWidth=1.3;ctx.stroke();ctx.restore()
 }
 function flat(ctx,project,px,w,h){
  if(mode==='face')return
  const p=project([0,0,0]),trans=[[1,0,0],[0,1,0],[0,0,1]].map(u=>project(u).map((v,k)=>v-p[k]))
  function xy(a,j,k){return p[k]+trans[0][k]*a[j]+trans[1][k]*a[j+1]+trans[2][k]*a[j+2]}
  ctx.save()
  for(const [batch,col,step] of [[nerve,'#df9969',2],[guides,'#9fdae9',1],[growing,hostColor,4],[axons,mint,1]]){
   if(!batch.obj.visible)continue
   const a=batch.pos.array
   ctx.globalAlpha=Math.min(.65,batch.mat.opacity*(step>1?3:.8));ctx.strokeStyle=col;ctx.lineWidth=.68;ctx.beginPath()
   for(let j=0;j<batch.count*3;j+=6*step){
    ctx.moveTo(xy(a,j,0),xy(a,j,1));ctx.lineTo(xy(a,j+3,0),xy(a,j+3,1))
   }
   ctx.stroke()
  }
  for(const batch of [lost,cells,tips]){
   const a=batch.pos.array,colors=batch.obj.geometry.getAttribute('color'),size=batch.mat.size,rgb=new T.Color()
   ctx.globalAlpha=batch.mat.opacity
   const seen=new Map()
   for(let j=0;j<batch.count;j++){
    const x=xy(a,j*3,0),y=xy(a,j*3,1)
    if(x<0||x>w||y<0||y>h)continue
    const key=colors.getX(j)*77+colors.getY(j)
    if(!seen.has(key))seen.set(key,rgb.fromBufferAttribute(colors,j).getStyle())
    ctx.fillStyle=seen.get(key);ctx.fillRect(x-size/2,y-size/2,size,size)
   }
  }
  ctx.restore()
 }
 return {
  assign,focus,
  get choice(){return choice},
  get mode(){return mode},
  select(i,m){selected=i;updateChoice();changed=true;if(m)focus(m);else v.render()},
  color(k){status=k;changed=true;v.render()},
  enter(reset=true){
   active=true;v.scene.add(group);control.maxZoom=2500
   Object.assign(hooks,{before,overlay,flat,command(cmd){
    if(cmd==='home'){focus('device');return true}
    if(cmd==='top'){control.enableRotate=true;changed=true;mode='device';panel.querySelectorAll('[data-focus]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.focus==='device'))}
   }})
   setStatic()
   if(reset)focus('device',false)
  },
  leave(){
   active=false;control.enableRotate=true;panel.querySelector('.ib-layer-nav').hidden=true;v.cancel();v.scene.remove(group);control.maxZoom=60
   for(const k of ['before','flat','overlay','command','hideScaffold'])delete hooks[k]
   for(const g of v.bg.groups.values())if(g.mesh)g.mesh.visible=true
  },
  update(t){
   if(t!==time){time=t;changed=true;if(mode!=='contact')updateChoice()}
   if(changed)v.render()
  }
 }
}

