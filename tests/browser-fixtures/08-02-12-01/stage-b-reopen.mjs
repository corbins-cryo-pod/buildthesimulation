// Separate actual isolated fresh-page rehydration. No native source or
// receiver writer, seed, remount, physical placement, or optical authority.
import * as T from 'three';
import {STORAGE_KEY,acquireEditorLease} from '../../../public/equipment-prototypes/08-02/current/session.mjs';
import {openLiveCustodyEnvelope} from '../../../public/equipment-prototypes/08-02/current/station-custody-live-codec.mjs';
import {exactRawSha256} from '../../../public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';
import {acceptedRecipeFromInspectionPlan} from '../../../public/equipment-prototypes/08-02/current/workpiece-inspection-visual.mjs';
import {createAcceptedWorkpieceMaterials,createAcceptedWorkpieceMeshes} from '../../../public/equipment-prototypes/08-02/current/workpiece-geometry.mjs';
const PATH='/__qa-handoff__/reopen.html',need=(p,m)=>{if(!p)throw Error(m);},byId=id=>document.getElementById(id);
const stage=byId('stage'),openButton=byId('open-record'),closeButton=byId('close-record');
const rect=o=>{const r=o.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
const method=(o,k)=>{for(let q=o;q;q=Object.getPrototypeOf(q)){const d=Object.getOwnPropertyDescriptor(q,k);if(d)return Object.hasOwn(d,'value')?d.value:null;}return null;};
const stock=()=>window.top===window&&window.isSecureContext&&location.protocol==='http:'&&location.hostname==='127.0.0.1'&&/^[0-9]+$/.test(location.port)&&location.pathname===PATH&&
 !location.search&&!location.hash&&document.querySelector('meta[name="bts-stage-b-reopen"]')?.content==='read-only'&&document.querySelectorAll('iframe').length===0&&document.visibilityState==='visible';
const trusted=(e,o)=>e instanceof MouseEvent&&e.type==='click'&&e.isTrusted===true&&e.currentTarget===o&&!o.disabled&&o.isConnected&&(e.target===o||o.contains(e.target));
let storage,get,manager,request,actualLock=null,lease=null,raw=null,record=null,busy=false,opened=false,closed=false,refused=null,closeReason=null;
let scene=null,body=null,meshes=[],meshRows=[],canvas=null,renderer=null,gl=null,camera=null,environment=null,frame=0,raf=0,latest=null,fingerprint=null,closeReceipt=null,errors=[];
let originalDirect=null,originalDraw=null,glOwn=null,drawObservation=null,draws=[];
const ownedGeometries=new Set(),ownedMaterials=new Set(),ownedResources=new Map(),attempted=new Set();
const track=(o,kind)=>{const r={uuid:o.uuid,kind,count:0};ownedResources.set(o,r);o.addEventListener('dispose',()=>r.count++);return o;};
const read=()=>{need(storage instanceof Storage&&method(storage,'getItem')===get,'Actual native read-only Storage changed.');return Reflect.apply(get,storage,[STORAGE_KEY]);};
function leaseCurrent(){try{return !closed&&stock()&&lease?.held()===true&&actualLock?.name===STORAGE_KEY&&actualLock?.mode==='exclusive'&&method(manager,'request')===request&&read()===raw;}catch{return false;}}
function current(){try{return leaseCurrent()&&opened&&canvas?.isConnected&&stage.firstElementChild===canvas&&stage.children.length===1&&renderer.domElement===canvas&&renderer.getContext()===gl&&gl.isContextLost()===false&&scene.children.length===1&&scene.children[0]===body&&body.parent===scene&&body.children.length===7&&meshRows.length===7&&meshRows.every(([m,g,a],i)=>body.children[i]===m&&m.parent===body&&m.geometry===g&&m.material===a);}catch{return false;}}
async function sha(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');}
async function markBody(){const rows=[];for(const n of meshes){const g=n.geometry,m=n.material,attrs=[];for(const [name,a] of Object.entries(g.attributes)){need(ArrayBuffer.isView(a.array),'Invalid retained attribute.');attrs.push([name,a.count,a.itemSize,await sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))]);}
 const a=g.index.array;rows.push({mesh:n.uuid,geometry:g.uuid,material:m.uuid,name:n.name,position:n.position.toArray(),quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),
 attrs,index:await sha(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)),appearance:[m.color.getHexString(),m.roughness,m.metalness,m.side,m.transparent,m.opacity,m.depthWrite]});}return rows;}
function makeEnvironment(){
 const w=128,h=64,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.round(95+135*Math.sin(Math.PI*(y+.5)/h)+20*Math.cos(2*Math.PI*x/w));data.set([v,Math.min(255,v+3),Math.min(255,v+7),255],(y*w+x)*4);}
 const t=track(new T.DataTexture(data,w,h,T.RGBAFormat),'neutral-illumination');t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;
}
function fitCamera(){
 const r=rect(stage),w=Math.round(r[2]),h=Math.round(r[3]);need(w>0&&h>0,'Actual read-only canvas bounds unavailable.');
 if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
 const b=new T.Box3().setFromObject(body,true),target=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()).length();need(Number.isFinite(size)&&size>0,'Exact retained body bounds unavailable.');
 camera=new T.PerspectiveCamera(42,w/h,.0001,1);camera.position.copy(target).addScaledVector(new T.Vector3(.65,1.2,.85).normalize(),size*2);camera.lookAt(target);camera.updateMatrixWorld(true);
 // A neutral read-only macro, fitted to the actual seven-mesh bounds,
 // not an extra model or a substitute pixel/render. Keep all corners.
 const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),back=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,2),
  p=camera.projectionMatrix.elements,margin=.82,corners=[];let distance=0;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
  const corner=new T.Vector3(x,y,z),rel=corner.clone().sub(target),depth=back.dot(rel);corners.push(corner);
  distance=Math.max(distance,depth+Math.abs(right.dot(rel))*p[0]/margin,depth+Math.abs(up.dot(rel))*p[5]/margin,depth+2*camera.near);
 }
 need(Number.isFinite(distance)&&distance>0,'Actual read-only macro fit unavailable.');
 camera.position.copy(target).addScaledVector(back,distance);camera.lookAt(target);camera.updateMatrixWorld(true);
 need(corners.every(v=>{const q=v.clone().project(camera);return [q.x,q.y,q.z].every(Number.isFinite)&&Math.abs(q.x)<=margin+1e-9&&Math.abs(q.y)<=margin+1e-9&&q.z>=-1&&q.z<=1;}),'Actual read-only body is not completely framed.');
}
function observeDraw(){
 originalDraw=gl.drawElements;glOwn=Object.getOwnPropertyDescriptor(gl,'drawElements');originalDirect=renderer.renderBufferDirect;
 Object.defineProperty(gl,'drawElements',{configurable:true,writable:true,value:function(...args){const r=Reflect.apply(originalDraw,this,args);if(drawObservation&&this===gl&&renderer.getRenderTarget()===null)drawObservation.push(args[1]);return r;}});
 renderer.renderBufferDirect=function(c,s,g,m,o,group){const prior=drawObservation,eligible=meshes.includes(o)&&o.geometry===g&&o.material===m&&s===scene&&c===camera&&renderer.getRenderTarget()===null;
  const before=renderer.info.render.calls,w=eligible?[]:null;drawObservation=w;
  try{const result=Reflect.apply(originalDirect,this,arguments);if(w?.length&&w.every(x=>Number.isInteger(x)&&x>0)&&renderer.info.render.calls>before&&!gl.isContextLost())draws.push({mesh:o.uuid,geometry:g.uuid,material:m.uuid,count:w.length,indices:w});return result;}
  finally{drawObservation=prior;}};
}
function bounds(){if(!canvas?.isConnected)return null;const r=rect(canvas),points=[];
 for(let y=0;y<16;y++)for(let x=0;x<24;x++){const px=Math.floor(r[0]+(x+.5)*r[2]/24),py=Math.floor(r[1]+(y+.5)*r[3]/16);if(px>=0&&py>=0&&px<innerWidth&&py<innerHeight&&document.elementFromPoint(px+.5,py+.5)===canvas)points.push([px,py]);}
 return {canvas:r,stage:rect(stage),root:rect(stage),scroll:[scrollX,scrollY],points,attached:true};}
function publish(){openButton.disabled=busy||opened||closed;closeButton.disabled=closed||!opened;byId('status').textContent=closed?'Closed read-only view.':refused?'Retained record refused.':opened?'Logical record · '+record.seat+' · read-only geometry':busy?'Verifying exact retained local record…':'No record opened.';
 byId('state').textContent=record?JSON.stringify({seat:record.seat,owner:record.owner,sequence:record.sequence,bodyMeshes:meshes.length,sourceRawSha256:record.source.sourceRawSha256,geometrySha256:record.source.geometrySha256,actualPhysicalPlacement:false,opticalMeasurement:false},null,1):'';}
function audit(){let observed=null;try{if(storage)observed=read();}catch{}
 return {ready:opened&&!closed,busy,opened,closed,refused,closeReason,errors:errors.slice(),raw:observed,rawSha256:record?.rawSha256??null,sourceRawSha256:record?.source.sourceRawSha256??null,geometrySha256:record?.source.geometrySha256??null,
 sequence:record?.sequence??null,seat:record?.seat??null,owner:record?.owner??null,readOnly:true,logicalRecordOnly:true,actualPhysicalPlacement:false,actualSceneSeatVerified:false,operationQualified:false,
 actualLock:actualLock&&{name:actualLock.name,mode:actualLock.mode},leaseObservedActive:leaseCurrent(),sameCanvas:!!canvas&&renderer?.domElement===canvas,sameContext:!!gl&&renderer?.getContext()===gl,contextHealthy:!!gl&&!gl.isContextLost(),
 canvasCount:document.querySelectorAll('canvas').length,iframeCount:document.querySelectorAll('iframe').length,canvas:canvas?[canvas.width,canvas.height]:null,viewport:[innerWidth,innerHeight],visible:document.visibilityState==='visible',captureBounds:bounds(),
 sceneChildren:scene?.children.length??0,bodyChildren:body?.children.length??0,bodyUuid:body?.uuid??null,fingerprint,frame,latest,closeReceipt};}
Object.defineProperty(window,'stageBReopenQA',{value:Object.freeze({audit}),writable:false,configurable:false});
function cleanup(reason,original=null){
 if(closed)return false;closed=true;closeReason=reason;cancelAnimationFrame(raf);
 const failures=[],attempt=(key,fn)=>{if(attempted.has(key))return;attempted.add(key);try{fn();}catch(e){failures.push(e);}};
 const detach=(o,parent)=>{if(o.parent===null)return;if(o.parent!==parent)throw Error('Foreign read-only visual parent.');Reflect.apply(T.Object3D.prototype.remove,parent,[o]);if(o.parent!==null)throw Error('Owned read-only node did not detach.');};
 if(body)attempt(body,()=>detach(body,scene));for(const m of meshes)attempt(m,()=>detach(m,body));
 for(const g of ownedGeometries)attempt(g,()=>Reflect.apply(T.BufferGeometry.prototype.dispose,g,[]));for(const m of ownedMaterials)attempt(m,()=>Reflect.apply(T.Material.prototype.dispose,m,[]));
 if(renderer)attempt('restore-draw',()=>{if(originalDirect)renderer.renderBufferDirect=originalDirect;if(gl&&originalDraw){if(glOwn)Object.defineProperty(gl,'drawElements',glOwn);else delete gl.drawElements;}});
 if(environment)attempt(environment,()=>environment.dispose());if(renderer)attempt(renderer,()=>renderer.dispose());if(canvas)attempt(canvas,()=>{if(canvas.parentNode===stage)canvas.remove();else if(canvas.parentNode!==null)throw Error('Foreign canvas parent.');});
 if(lease)attempt(lease,()=>lease.release());
 closeReceipt={reason,bodyDetached:!body||body.parent===null,meshesDetached:meshes.every(m=>m.parent===null),canvasDetached:!canvas||!canvas.isConnected,sceneChildren:scene?.children.length??0,resources:[...ownedResources.values()].map(x=>({...x})),errors:failures.map(e=>String(e?.message??e))};
 if(failures.length){const e=new AggregateError(original?[original,...failures]:failures,'Read-only Stage B cleanup failed.',{cause:original??failures[0]});errors.push(String(e.stack??e));console.error(e);}
 publish();return true;
}
function tick(t){if(closed)return;try{
 if(!current()){cleanup('actual-current-owner-or-storage-lost');return;}
 fitCamera();scene.updateMatrixWorld(true);draws=[];renderer.render(scene,camera);need(!gl.isContextLost(),'Actual read-only context lost.');
 frame++;latest={serial:frame,rafTime:t,bodyDraws:draws,totalCalls:renderer.info.render.calls,totalTriangles:renderer.info.render.triangles,cameraMatrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray()};
 raf=requestAnimationFrame(tick);
 }catch(e){errors.push(String(e.stack??e));cleanup('render-refused',e);}}
openButton.addEventListener('click',async e=>{
 if(!trusted(e,openButton)||busy||opened||closed||!stock())return;busy=true;publish();
 try{
  storage=window.localStorage;manager=navigator.locks;get=Storage.prototype.getItem;request=LockManager.prototype.request;
  need(storage instanceof Storage&&manager instanceof LockManager&&method(storage,'getItem')===get&&method(manager,'request')===request&&storage.length===1&&sessionStorage.length===0,'Require exact retained native local Storage.');
  const locks=Object.freeze({request(name,options,callback){need(name===STORAGE_KEY&&options.mode==='exclusive'&&options.ifAvailable===true&&stock()&&!closed,'Invalid read-only lock request.');
   return Reflect.apply(request,manager,[name,options,async lock=>{if(!lock)return callback(null);actualLock=lock;try{return await callback(lock);}finally{actualLock=null;}}]);}});
  lease=await acquireEditorLease(locks,STORAGE_KEY);
  if(closed){lease.release();return;}
  need(!closed&&stock()&&lease.held()&&actualLock?.name===STORAGE_KEY&&actualLock?.mode==='exclusive','Actual read-only native lock unavailable.');
  raw=read();need(typeof raw==='string','No retained custody record.');
  const sha0=await exactRawSha256(raw);record=await openLiveCustodyEnvelope(raw,sha0);
  need(leaseCurrent()&&raw===JSON.stringify(record.data)&&record.sequence>=1&&record.sequence<=2,'Retained custody is not exact canonical Stage B dispatch/seat.');
  const plan=acceptedRecipeFromInspectionPlan(record.source);need(leaseCurrent(),'Retained source changed during replay.');
  const materials=createAcceptedWorkpieceMaterials(T);for(const m of Object.values(materials)){ownedMaterials.add(m);track(m,'accepted-body-material');}
  meshes=createAcceptedWorkpieceMeshes(T,plan.recipe,materials);meshRows=meshes.map(m=>[m,m.geometry,m.material]);for(const m of meshes){ownedGeometries.add(m.geometry);track(m.geometry,'accepted-body-geometry');}
  need(meshes.length===7&&leaseCurrent(),'Exact retained seven-mesh body unavailable.');
  body=new T.Group();body.name='Read-only logical custody body';body.add(...meshes);scene=new T.Scene();scene.add(body);scene.background=new T.Color(0xcbd2d2);environment=makeEnvironment();scene.environment=environment;scene.environmentIntensity=1.5;
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;canvas=renderer.domElement;stage.append(canvas);gl=renderer.getContext();need(gl instanceof WebGL2RenderingContext&&!gl.isContextLost(),'Actual read-only WebGL2 unavailable.');
  canvas.addEventListener('webglcontextlost',()=>cleanup('actual-read-only-graphics-lost'));
  observeDraw();fingerprint=await markBody();need(leaseCurrent(),'Retained source changed while hashing exact body.');
  opened=true;need(current(),'Read-only actual source/context not current.');raf=requestAnimationFrame(tick);
 }catch(e){refused=String(e?.message??e);record=null;cleanup('record-refused',e);}
 finally{busy=false;publish();}
});
closeButton.addEventListener('click',e=>{if(trusted(e,closeButton))cleanup('trusted-explicit-close');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(opened||busy))cleanup('document-hidden');});window.addEventListener('pagehide',()=>{if(opened||busy)cleanup('pagehide');});
publish();
