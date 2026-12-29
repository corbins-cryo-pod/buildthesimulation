// Bounded native-host mount: injected Three namespace, parent group, storage,
// locks and graphics predicate. No renderer creation, no new instrument reducer.
import {createMeterController} from './meter-controller.mjs';
import {createLedController} from './led-controller.mjs';
import {loadMeterRig,meterProjection,meterHit,meterSource,loadLedRig,ledHit,ledSource} from './source-rigs.mjs';
import {createReceiptHandoff} from './handoff.mjs';

export async function createOpticalPairMount({T,parent,observationScene=parent?.isScene?parent:null,storage,locks,graphicsAvailable,onChange=()=>{},onStatus=()=>{},onTransfer=()=>{},fetchAsset=fetch,signal}){
 if(!parent?.isObject3D||!observationScene?.isScene||!T?.Group||typeof graphicsAvailable!=='function')throw Error('Require a host Three parent, actual observation scene and graphics authority.');
 const ensure=()=>{if(signal?.aborted||!graphicsAvailable())throw Error('Source load cancelled or graphics unavailable.')};
 ensure();
 let ledRig,meterRig;
 const disposeRoot=r=>r?.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{m?.map?.dispose();m?.dispose()})}});
 try{
  ledRig=await loadLedRig(T,fetchAsset);ensure();
  meterRig=await loadMeterRig(T,fetchAsset);ensure();
 }catch(e){disposeRoot(ledRig?.root);disposeRoot(meterRig?.root);throw e}
 const root=new T.Group();root.name='Optical pair · authored source rigs · integration bench';
 let disposed=false,started=false,rendered=false,localProjectionFault={led:false,meter:false};
 let source,meter,handoff;
 const sourceChanged=v=>{if(!disposed&&!localProjectionFault.led){
  try{ledRig.update(v.engine.snapshot)}catch(e){localProjectionFault.led=true;source.fail('Source projection failed: '+e.message)}
 }onChange()};
 const meterChanged=v=>{if(!disposed&&!localProjectionFault.meter){
  try{meterProjection(meterRig,v.session.state)}catch(e){localProjectionFault.meter=true;meter.fail('Receiver projection failed: '+e.message)}
 }onChange()};
 const member=node=>{
  const seen=new Set();
  for(let n=node;n;n=n.parent){
   if(seen.has(n)||!n.isObject3D||!n.visible||!n.matrixAutoUpdate||n.scale.x!==1||n.scale.y!==1||n.scale.z!==1)return false;
   seen.add(n);if(n===observationScene)return n.parent===null;
   if(!n.parent?.children.includes(n))return false
  }
  return false
 };
 const mounted=()=>!disposed&&root.parent===parent&&parent.children.includes(root)&&ledRig.root.parent===root&&meterRig.root.parent===root&&root.children.includes(ledRig.root)&&root.children.includes(meterRig.root)&&
  member(ledRig.root)&&member(meterRig.root);
 const currentGraphics=()=>mounted()&&graphicsAvailable()&&!signal?.aborted;
 source=createLedController({storage,locks,contextAvailable:currentGraphics,onChange:sourceChanged,onStatus:(m,error)=>onStatus('led',m,error)});
 meter=createMeterController({storage,locks,contextAvailable:currentGraphics,onChange:meterChanged,onStatus:(m,ok)=>onStatus('meter',m,!ok)});
 // Root source is full-scale; this is an authored placement on the research
 // bench, never measured installation clearance or physical patch placement.
 const seat=(rig,x)=>{rig.root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(rig.root,true);rig.root.position.x+=x-(b.min.x+b.max.x)/2;rig.root.position.y-=b.min.y;rig.root.position.z-=(b.min.z+b.max.z)/2;root.add(rig.root)};
 sourceChanged(source.view());meterChanged(meter.view());
 seat(ledRig,-.29);seat(meterRig,.29);parent.add(root);root.updateMatrixWorld(true);
 handoff=createReceiptHandoff({source,meter,onChange:onTransfer});
 function activateAfterHostDraw(){
  if(!currentGraphics()||localProjectionFault.led||localProjectionFault.meter)return false;
  rendered=true;
  if(!started){started=true;source.start();meter.start()}
  source.setHealthy();meter.setHealthy();return true
 }
 function onGraphicsLost(){handoff.cancel();source.loss();meter.loss();rendered=false}
 function onGraphicsRestoredAfterDraw(){
  if(!currentGraphics())return false;rendered=true;const a=source.restoreGraphics(),b=meter.setHealthy();if(b)onStatus('meter','Graphics restored; original meter journal retained.',false);return a&&b
 }
 function pointerTicket(){return Object.freeze({source:source.guard(),meter:meter.guard()})}
 function pick(ray,ticket,sceneRoots=[root]){
  if(!rendered||!currentGraphics()||!ticket)return null;
  // Scope to host roots, respect visible nearest actual mesh; do not pick
  // through another source or opaque host object.
  const hit=ray.intersectObjects(sceneRoots,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});
  if(!hit)return null;
  let belongs=null;for(let n=hit.object;n;n=n.parent){if(n===ledRig.root){belongs='led';break}if(n===meterRig.root){belongs='meter';break}}
  if(belongs==='led'){
   const a=ledHit(ledRig,ray,source.view().engine.snapshot);
   return {station:'11-07',node:hit.object.name,action:a?.action??null,accepted:!!a&&!!ticket.source&&source.dispatch(a.action,a.value,ticket.source)}
  }
  if(belongs==='meter'){
   const a=meterHit(meterRig,ray);
   return {station:'11-05',node:hit.object.name,action:a?.action??null,accepted:!!a?.action&&!!ticket.meter&&meter.act(a.action,{},ticket.meter)}
  }
  return {station:null,node:hit.object.name,action:null,accepted:false}
 }
 function dispose(){if(disposed)return;handoff.cancel();disposed=true;source.close();meter.close();root.removeFromParent();disposeRoot(ledRig.root);disposeRoot(meterRig.root)}
 signal?.addEventListener('abort',dispose,{once:true});
 function storageChanged(e){source.onStorage(e);meter.onStorage(e)}
 return Object.freeze({root,ledRig,meterRig,source,meter,handoff,activateAfterHostDraw,onGraphicsLost,onGraphicsRestoredAfterDraw,pointerTicket,pick,storageChanged,dispose,
  evidence:()=>Object.freeze({kind:'bounded source-host optical bench',nativePalaceIntegrated:false,physicalHeadsetTested:false,measuredOptics:false,
   sourceHashes:{led:ledSource,meter:meterSource},rootCount:root.children.length,mounted:mounted(),rendered,sourceScale:ledRig.root.scale.toArray(),meterScale:meterRig.root.scale.toArray()})})
}
