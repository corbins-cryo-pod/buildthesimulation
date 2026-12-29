// Disposable diagnostic only: one real existing Palace draw with a detached
// metric camera, immediate native canvas PNG, then next natural normal draw.
// No operational callback, input dispatch, visibility/geometry edit or update.
import {SOURCE_FRAME} from './review.mjs';
export const MACRO=Object.freeze({eye:Object.freeze([.015,.170,.190]),target:Object.freeze([0,.155,.164]),width:.004,height:.003,near:.001,far:12});
export const MACRO_KINDS=Object.freeze(['held120','blocked120','held160','parked160']);
export function heldMacroURL(url){
 try{
  const u=new URL(url),q={wedgeQA:'1',wedgeHeldMacroQA:'1',route:'bond',stop:'4',wedgePlacement:'installed',graphics:'fast'};
  return u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)&&!u.username&&!u.password&&
   u.pathname==='/simulations/crystal-palace/'&&[...u.searchParams.keys()].length===Object.keys(q).length&&
   Object.entries(q).every(([k,v])=>u.searchParams.getAll(k).length===1&&u.searchParams.get(k)===v);
 }catch{return false;}
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b[i])&&Math.abs(x-b[i])<1e-9);
const mat=m=>m.elements.slice();
const raw=()=>[localStorage.getItem('bts.instrument.08-02.session.v2'),localStorage.getItem('palace.foundry.1')];
const req=(v,r)=>{if(!v)throw Error(r);};
const cameraRecord=c=>({world:mat(c.matrixWorld),projection:mat(c.projectionMatrix),position:c.position.toArray(),quaternion:c.quaternion.toArray()});
const sameCamera=(a,b)=>a&&b&&near(a.world,b.world)&&near(a.projection,b.projection);
function rect(canvas,g){
 const r=canvas.getBoundingClientRect(),hits=[.05,.5,.95].flatMap(x=>[.05,.5,.95].map(y=>document.elementFromPoint(r.left+x*r.width,r.top+y*r.height)===canvas));
 return {rect:[r.left,r.top,r.width,r.height],css:[canvas.clientWidth,canvas.clientHeight],bitmap:[canvas.width,canvas.height],buffer:[g.drawingBufferWidth,g.drawingBufferHeight],view:[innerWidth,innerHeight],dpr:devicePixelRatio,hits};
}
const exactLayout=r=>eq(r.rect,[100,100,1600,1200])&&eq(r.css,[1600,1200])&&eq(r.css,r.bitmap)&&eq(r.css,r.buffer)&&eq(r.view,[2200,1600])&&r.dpr===1&&r.hits.every(Boolean);
export function exactSourceFrame(o){
 if(!o||o.source!==SOURCE_FRAME.source||!eq(o.placement,SOURCE_FRAME.placement)||!near(o.matrix,SOURCE_FRAME.matrix)||!near(mat(o.group.matrixWorld),o.matrix))return false;
 const m=o.matrix,a=m.slice(0,3),b=m.slice(4,7),c=m.slice(8,11),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0);
 return near([m[3],m[7],m[11],m[15]],[0,0,0,1])&&near([dot(a,a),dot(b,b),dot(c,c),dot(a,b),dot(a,c),dot(b,c),dot([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],c)],SOURCE_FRAME.gram);
}
const publicOwner=o=>({source:o.source,placement:o.placement,matrix:o.matrix,group:o.group.uuid,anchor:o.anchor.uuid,installed:o.installed.uuid,hold:o.holdState,contact:o.contact,state:o.state,tipMarker:o.tipMarker.uuid,padMesh:o.pad.uuid,toolMesh:o.tool.uuid});
const sameOwner=(a,b)=>a&&b&&['owner','claim','session','lease','journal','installed','group','anchor','hold','pad','tool','tipMarker'].every(k=>a[k]===b[k])&&
 eq(a.state,b.state)&&eq(a.holdState,b.holdState)&&near(a.matrix,b.matrix)&&eq(a.placement,b.placement)&&a.source===b.source;
function sameContact(a,b){
 return a&&b&&a.padId===b.padId&&near(a.tipWorld,b.tipWorld)&&near(a.padWorld,b.padWorld)&&near(a.residualUm,b.residualUm)&&Math.abs(a.actualHeadUm-b.actualHeadUm)<1e-3;
}
function opaque(mesh){
 const m=Array.isArray(mesh.material)?mesh.material:[mesh.material];
 // A transparent or nonvisible material in a multi-material mesh cannot
 // certify an unobstructed opaque target. Raycaster still sees all opaque
 // competitors through their unchanged scene objects.
 return !!mesh.isMesh&&m.length>0&&m.every(x=>x&&x.visible!==false&&x.transparent!==true&&x.opacity===1);
}
// Disposable read-only supplemental source silhouette. The fixed actual
// camera and original triangles define the pixel footprint; source-only
// ray intersection merely locates a candidate. Every visibility decision
// still uses the exact original full-scene nearest rendered intersection.
function padSilhouettePixels(T,camera,mesh){
 const W=1600,H=1200,LIMIT=65536,p=mesh.geometry?.attributes?.position,index=mesh.geometry?.index;
 const fail=reason=>({reason,footprintPixels:0,pixels:[]});
 if(!p||p.itemSize!==3)return fail('missing actual source pad triangles');
 const count=index?index.count:p.count;if(count%3||count>4096)return fail('unexpected pad triangle count');
 const triangles=[],v=new T.Vector3();let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 function screen(i){
  v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld).project(camera);
  if(![v.x,v.y,v.z].every(Number.isFinite)||Math.abs(v.x)>=1||Math.abs(v.y)>=1||Math.abs(v.z)>=1)return null;
  const x=(v.x+1)*W/2,y=(1-v.y)*H/2;
  minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);return [x,y];
 }
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 for(let i=0;i<count;i+=3){const a=screen(i),b=screen(i+1),c=screen(i+2);
  if(!a||!b||!c)return fail('source pad projection is clipped or nonfinite');
  if(cross(a,b,c)!==0)triangles.push([a,b,c]);
 }
 const x0=Math.ceil(minX-.5),y0=Math.ceil(minY-.5),x1=Math.floor(maxX-.5),y1=Math.floor(maxY-.5);
 const bounds=[minX,minY,maxX,maxY],area=(x1-x0+1)*(y1-y0+1);
 if(!triangles.length||!Number.isSafeInteger(area)||area<=0||area>LIMIT)return {...fail('invalid or oversized fixed pad projection'),bounds};
 const inside=(tri,p)=>{const [a,b,c]=tri,s=[cross(a,b,p),cross(b,c,p),cross(c,a,p)];return !(s.some(x=>x<0)&&s.some(x=>x>0));};
 const footprint=new Set();
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(triangles.some(t=>inside(t,[x+.5,y+.5])))footprint.add(y*W+x);
 if(!footprint.size)return {...fail('no actual projected pad pixel centers'),bounds};
 // Three inward four-neighbor rings sample the whole perimeter, plus a
 // fixed 8px lattice across the remaining actual silhouette. No per-object
 // fit, selected-color test, or camera shift. Maximum 416 actual scene rays.
 const remaining=new Set(footprint),pixels=[],ringCounts=[],ringSampleCounts=[];
 const choose=(list,max)=>list.length<=max?list:Array.from({length:max},(_,i)=>list[Math.floor(i*list.length/max)]);
 function select(list,max,kind){const picked=choose(list,max);for(const q of picked)pixels.push({pixel:[q%W,Math.floor(q/W)],kind});return picked.length;}
 for(let k=0;k<3;k++){
  const ring=[...remaining].filter(q=>{const x=q%W;return x===0||x===W-1||!remaining.has(q-1)||!remaining.has(q+1)||!remaining.has(q-W)||!remaining.has(q+W);});
  ringCounts.push(ring.length);ringSampleCounts.push(select(ring,96,'rim'+k));for(const q of ring)remaining.delete(q);
 }
 const grid=[...remaining].filter(q=>(q%W-x0)%8===0&&(Math.floor(q/W)-y0)%8===0);
 const gridSamples=select(grid,128,'interior');
 return {reason:null,bounds,pixelBounds:[x0,y0,x1,y1],footprintPixels:footprint.size,triangleCount:triangles.length,ringCounts,ringSampleCounts,gridStride:8,gridCount:grid.length,gridSamples,pixels};
}
function candidateRays(T,scene,camera,mesh,nearWorld,sourceMatrix,padSupplement=false){
 const p=mesh.geometry?.attributes?.position,index=mesh.geometry?.index;
 if(!p||p.itemSize!==3||!opaque(mesh))return {attempts:[],visible:[]};
 const count=index?index.count:p.count,out=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 function vertex(i,x){const j=index?index.getX(i):i;return x.fromBufferAttribute(p,j);}
 for(let i=0;i+2<count;i+=3){
  vertex(i,a);vertex(i+1,b);vertex(i+2,c);
  // Original triangle centroid and three interior points; no geometry edits,
  // no per-object fitting. Require candidate in the fixed macro projection.
  for(const u of [[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]){
   v.set(0,0,0).addScaledVector(a,u[0]).addScaledVector(b,u[1]).addScaledVector(c,u[2]).applyMatrix4(mesh.matrixWorld);
   const ndc=v.clone().project(camera);
   if(Math.abs(ndc.x)<.998&&Math.abs(ndc.y)<.998&&Math.abs(ndc.z)<1)out.push({world:v.toArray(),ndc:ndc.toArray(),dist:v.distanceTo(nearWorld)});
  }
 }
 out.sort((x,y)=>x.dist-y.dist);
 // Conservatively count all positive-opacity visible source/room material
 // as possible foreground obstruction; ignore only nonrendering material.
 const rendered=m=>m&&m.visible!==false&&m.colorWrite!==false&&m.opacity>0;
 const casters=[];scene.traverseVisible(n=>{if(n.isMesh&&(Array.isArray(n.material)?n.material:[n.material]).some(rendered))casters.push(n);});
 const ray=new T.Raycaster(),point=new T.Vector2(),attempts=[],inverse=new T.Matrix4().fromArray(sourceMatrix).invert();
 function cast(q){
  ray.setFromCamera(point.set(q.ndc[0],q.ndc[1]),camera);
  const hits=ray.intersectObjects(casters,false).filter(x=>x.distance>=camera.near&&x.distance<=camera.far&&rendered(Array.isArray(x.object.material)?x.object.material[x.face?.materialIndex]:x.object.material));
  const hit=hits[0],localRay=ray.ray.clone().applyMatrix4(inverse);
  return {world:q.world,localTarget:new T.Vector3().fromArray(q.world).applyMatrix4(inverse).toArray(),localRay:{origin:localRay.origin.toArray(),direction:localRay.direction.toArray()},ndc:q.ndc,pixel:[Math.floor((q.ndc[0]+1)*800),Math.floor((1-q.ndc[1])*600)],first:hit?{uuid:hit.object.uuid,name:hit.object.userData?.name??hit.object.name,distance:hit.distance,point:hit.point.toArray(),localPoint:hit.point.clone().applyMatrix4(inverse).toArray()}:null,target:hit?.object===mesh};
 }
 for(const q of out.slice(0,12))attempts.push(cast(q));
 const centerVisible=attempts.filter(x=>x.target);
 if(!padSupplement)return {attempts,visible:centerVisible};
 if(centerVisible.length)return {attempts,visible:centerVisible,centerVisible,supplement:{reason:'original center rays certify a real pad',attempts:[],visible:[]}};
 const geo=padSilhouettePixels(T,camera,mesh),supplement={...geo,attempts:[],visible:[],targetCandidateMisses:[]};
 // Pixel centers are exact native DPR1 raster sample coordinates, not
 // guessed visible colors or a source-only visibility override.
 for(const q of geo.pixels){
  const [x,y]=q.pixel,nx=(x+.5)/800-1,ny=1-(y+.5)/600;
  ray.setFromCamera(point.set(nx,ny),camera);
  const candidate=ray.intersectObject(mesh,false).find(h=>h.distance>=camera.near&&h.distance<=camera.far&&rendered(Array.isArray(mesh.material)?mesh.material[h.face?.materialIndex]:mesh.material));
  if(!candidate){supplement.targetCandidateMisses.push(q);continue;}
  const projected=candidate.point.clone().project(camera),a=cast({world:candidate.point.toArray(),ndc:[nx,ny,projected.z]});
  // Must still come from the full scene and this exact pixel-center.
  if(!eq(a.pixel,q.pixel))throw Error('supplemental source pixel center mismatch');
  a.sample=q.kind;supplement.attempts.push(a);if(a.target)supplement.visible.push(a);
 }
 return {attempts,visible:[...centerVisible,...supplement.visible],centerVisible,supplement};
}
const inputTypes=['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','touchstart','touchend','touchmove','touchcancel','wheel','keydown','keyup','click','dblclick','contextmenu','blur','focusout','visibilitychange','pagehide','pointerlockchange','webglcontextlost'];
export function createHeldMacroReview({T,renderer,scene,canvas,enabled,owner,eligible,mouseState}){
 if(!enabled)return null;
 const gl=renderer.getContext();let status='idle',pending=null,receipt=null,lastNormal=null,serial=0,events=[],used=new Set(),normalCount=0,macroCount=0,reason=null;
 const healthy=kind=>!document.hidden&&renderer.getContext()===gl&&!gl.isContextLost()&&renderer.domElement===canvas&&eligible(kind);
 function fail(r){reason=String(r);pending=null;status='failed';}
 const observe=(kind)=>{
  try{
   if(!healthy(kind))return null;const o=owner(kind);if(!exactSourceFrame(o))return null;
   const m=mouseState(kind);if(!m||m.valid!==true||kind.startsWith('held')&&(!m.held||!Number.isInteger(m.pointerId)||!canvas.hasPointerCapture(m.pointerId)))return null;return {o,mouse:{...m,pointerCapture:m.held?canvas.hasPointerCapture(m.pointerId):false},raw:raw(),layout:rect(canvas,gl)};
  }catch{return null;}
 };
 const stable=(a,b)=>a&&b&&sameOwner(a.o,b.o)&&eq(a.mouse,b.mouse)&&eq(a.raw,b.raw)&&eq(a.layout,b.layout);
 const onEvent=e=>{
  if(status==='armed'||status==='restoring'){
   // No preventDefault, no propagation change, no pointer capture or
   // dispatcher mutation. The genuine event must still reach its owner.
   events.push({type:e.type,trusted:e.isTrusted,pointerId:e.pointerId??null});
   fail('Real input/visibility changed before macro normal restoration');
  }
 };
 for(const t of inputTypes)window.addEventListener(t,onEvent,{capture:true,passive:true});
 function request(kind){
  if(!MACRO_KINDS.includes(kind)||used.has(kind)||!['idle','complete'].includes(status)||!lastNormal)return false;
  const s=observe(kind);if(!s||!exactLayout(s.layout)||!sameCamera(lastNormal.camera,lastNormal.camera))return false;
  // A held request requires the same actual raw, sole pointer and native
  // owner that the next existing natural draw will independently reobserve.
  pending={id:++serial,kind,s,normal:lastNormal};receipt=null;reason=null;events=[];used.add(kind);status='armed';return true;
 }
 function recordNormal(normal){
  normalCount++;lastNormal={frame:renderer.info.render.frame,camera:cameraRecord(normal),layout:rect(canvas,gl)};
 }
 function draw(normal,render){
  if(status!=='armed'){
   render(normal);recordNormal(normal);
   if(status==='restoring'){
    try{const p=pending,q=observe(p.kind);
     req(stable(p.s,q)&&sameCamera(lastNormal.camera,p.normal.camera)&&lastNormal.frame>receipt.frame&&events.length===0,'ordinary restoration owner/raw/camera/input changed');
     receipt.restored={normal:lastNormal,owner:publicOwner(q.o),raw:q.raw,mouse:q.mouse,macroCount,normalCount};
     pending=null;status='complete';
    }catch(e){fail(e.message);}
   }
   return;
  }
  const p=pending;let before=null,metric=null,undos=[],submitted=[],can=false;
  try{
   before=observe(p.kind);
   req(stable(p.s,before)&&sameCamera(cameraRecord(normal),p.normal.camera)&&exactLayout(before.layout)&&events.length===0,'armed source/normal basis changed');
   const M=new T.Matrix4().fromArray(before.o.matrix);
   metric=new T.OrthographicCamera(-MACRO.width/2,MACRO.width/2,MACRO.height/2,-MACRO.height/2,MACRO.near,MACRO.far);
   metric.position.fromArray(MACRO.eye).applyMatrix4(M);metric.up.set(0,1,0).transformDirection(M);
   metric.lookAt(new T.Vector3().fromArray(MACRO.target).applyMatrix4(M));metric.updateProjectionMatrix();metric.updateMatrixWorld(true);
   for(const n of [before.o.pad,before.o.tool]){
    const desc=Object.getOwnPropertyDescriptor(n,'onAfterRender'),old=n.onAfterRender;
    req(typeof old==='function'&&(!desc||desc.writable===true),'unrestorable actual source draw callback');
    undos.push(()=>{if(desc)Object.defineProperty(n,'onAfterRender',desc);else delete n.onAfterRender;});
    n.onAfterRender=function(r,s,c,...args){
     try{return old.call(this,r,s,c,...args);}finally{if(r===renderer&&s===scene&&c===metric)submitted.push({uuid:n.uuid,geometry:n.geometry?.uuid??null});}
    };
   }
   can=true;
  }catch(e){fail(e.message);}
  if(!can){for(const undo of undos.reverse())undo();render(normal);recordNormal(normal);return;}
  // Exactly ONE original renderer invocation in this frame. Read actual
  // native pixels synchronously before the next natural render can replace
  // this canvas. Never issue renderer.render a second time.
  try{
   render(metric);macroCount++;
   const frame=renderer.info.render.frame,png=canvas.toDataURL('image/png');
   // Retain the actual raster immediately, even on any later failed state
   // or visibility observation. This is the same natural draw's canvas.
   receipt={id:p.id,kind:p.kind,frame,normal:p.normal,metricCamera:cameraRecord(metric),localEye:MACRO.eye,localTarget:MACRO.target,width:MACRO.width,height:MACRO.height,
    beforeOwner:publicOwner(before.o),beforeRaw:before.raw,beforeMouse:before.mouse,submitted,png,macroCount,normalCount};
   const after=observe(p.kind);
   req(stable(before,after)&&sameContact(before.o.contact,after.o.contact)&&sameCamera(cameraRecord(normal),p.normal.camera)&&frame>p.normal.frame&&events.length===0,'actual macro frame source changed');
   Object.assign(receipt,{layout:after.layout,owner:publicOwner(after.o),raw:after.raw,mouse:after.mouse});
   const padRays=candidateRays(T,scene,metric,after.o.pad,new T.Vector3().fromArray(after.o.contact.padWorld),after.o.matrix,true);
   const toolRays=candidateRays(T,scene,metric,after.o.tool,new T.Vector3().fromArray(after.o.contact.tipWorld),after.o.matrix);
   Object.assign(receipt,{padRays,toolRays});
   req(/^data:image\/png;base64,/.test(png)&&png.length>100&&submitted.some(x=>x.uuid===after.o.pad.uuid&&x.geometry)&&padRays.visible.length>0,'actual pad visibility or rendered PNG missing');
   if(p.kind.startsWith('held'))req(submitted.some(x=>x.uuid===after.o.tool.uuid&&x.geometry)&&toolRays.visible.length>0,'held actual tool visibility missing');
   status='restoring';
  }catch(e){fail(e.message);}
  finally{for(const undo of undos.reverse())undo();}
 }
 function read(){return {status,reason,events:events.slice(),receipt,lastNormal,normalCount,macroCount,used:[...used]};}
 function dispose(){for(const t of inputTypes)window.removeEventListener(t,onEvent,{capture:true});pending=null;status='failed';}
 return Object.freeze({request,read,draw,dispose});
}
