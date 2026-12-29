import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,createDetailedStockLoader,isVerifiedDetailedModelRoot,isVerifiedManualCap} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {createSessionStore,acquireEditorLease,applyDurably,STORAGE_KEY,snapshotSession,restoreSession} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {createDirectManualFixture,HAND_JOINTS} from '../public/equipment-prototypes/08-02/current/direct-manual-hand.mjs';
const stock=JSON.parse(readFileSync(new URL('./fixtures/4523d-iwer-stock-hand-pose.json',import.meta.url)));
const thumbPoint=new T.Vector3(.16933027292146485,.1068629486197087,.22756779563263244);
const normal=new T.Vector3(-.25845349051449906,.966023702214843,0);
const qs={right:[-.26539858441751135,-.778678551576848,-.5027791722939051,.2653985844175113],left:[-.5448951067758185,-.16221167441072887,-.1083863756623696,.8154931568489171]};
async function fixture(t){
 const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
 const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
 let root;
 try{
  root=await detailedModel(await createDetailedStockLoader(),{fetchAsset:async()=>new Response(readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8'))});
 }finally{hooks.deregister();}
 assert.ok(isVerifiedDetailedModelRoot(root));assert.equal(isVerifiedDetailedModelRoot(root.clone()),false);
 const scene=new T.Scene();scene.add(root);root.position.y=.9;
 // Actual same standalone fixture geometry dimensions; no renderer or
 // texture/pixel claim. Board is visible in the standalone VR visit.
 const m=new T.MeshStandardMaterial(),mesh=(w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;};
 const bench=mesh(1.45,.06,.97,0,.87,0);bench.name='Standalone source bench';
 for(const x of [-.65,.65])for(const z of [-.36,.36])mesh(.05,.86,.05,x,.43,z);
 mesh(12,.04,12,0,-.022,0);
 const board=new T.Group();board.position.set(-.55,1.38,.12);board.rotation.y=.20;scene.add(board);
 const plate=(w,h,x,y)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,0);board.add(o);};
 plate(.39,.042,0,.19);plate(.39,.074,0,.12);plate(.38,.132,0,-.26);
 for(let i=0;i<9;i++)plate(.187,.046,i%2?.097:-.097,.04-.05*Math.floor(i/2));
 const lease=await acquireEditorLease(navigator.locks,STORAGE_KEY);assert.ok(lease.held());t.after(()=>lease.release());
 const competing=await acquireEditorLease(navigator.locks,STORAGE_KEY);assert.equal(competing.held(),false);
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),get length(){return memory.size;},key:i=>[...memory.keys()][i]??null};
 const journal=createSessionStore(storage,STORAGE_KEY,lease.held);let run=journal.initial,time=0;
 const rig=createNativeRig(T,root);rig.restoreParkedPose(run.device,time);scene.updateMatrixWorld(true);
 t.after(()=>{rig.dispose();m.dispose();});
 const slider=root.getObjectByName('Black_thumb_slider'),arr=slider.geometry.attributes.position.array,before=arr[0];arr[0]+=.001;assert.equal(rig.manualHandSource(),null);arr[0]=before;assert.ok(rig.manualHandSource());
 const reference={},session={visibilityState:'visible',inputSources:[]},rigWorld=new T.Matrix4();let owner={};
 const admission=()=>({xrSession:session,reference,owner,lease,graphicsHealthy:true,active:true,rigWorld,run,journal});
 const gate=createDirectManualFixture(T,{rig,scene,admission});
 function settle(dt=1800){time+=dt;rig.advance(run.device,time);scene.updateMatrixWorld(true);}
 function go(type,extra={},ok=true){
  time+=1000;rig.advance(run.device,time);
  const poseReady=type==='manualContact'?rig.manualContactReady(run.device):type==='manualStart'?rig.cyclePoseReady(run.device):type==='manualMove'?rig.stagePoseReady(run.device):type==='aim'?rig.headMotionReady(run.device):undefined;
  const r=applyDurably(run,{type,...extra,now:time,poseReady,...(type==='manualContact'?{recordProgram:true}:{})},journal);
  assert.equal(r.ok,ok,r.notice);run=r.session;rig.advance(run.device,time);scene.updateMatrixWorld(true);assert.ok(journal.matchesCurrent(run));return r;
 }
 const neutralCap=root.worldToLocal(slider.getWorldPosition(new T.Vector3())),thumbOffset=thumbPoint.clone().sub(neutralCap);
 const currentThumb=()=>root.worldToLocal(slider.getWorldPosition(new T.Vector3())).add(thumbOffset);
 function hand(side){
  const joints=new Map(HAND_JOINTS.map(name=>[name,{jointName:name}]));return {hand:joints,handedness:side,targetRayMode:'tracked-pointer',get gamepad(){throw Error('Direct hand pressure may never read gamepad');}};
 }
 const hands={left:hand('left'),right:hand('right')};
 session.inputSources=Object.values(hands);
 function frame(source,pinch,thumb=thumbPoint,quaternion=qs[source.handedness]){
  const p=stock.poses[source.handedness][String(pinch)],rot=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion(...quaternion).normalize());
  const from=new T.Vector3().fromArray(p['thumb-tip'].matrix,12).applyMatrix4(rot),translation=thumb.clone().sub(from);
  const matrix=new T.Matrix4().makeTranslation(...translation.toArray()).multiply(rot).premultiply(root.matrixWorld);
  return {session,getJointPose(j,r){assert.equal(r,reference);const v=p[j.jointName];return {transform:{matrix:new T.Matrix4().fromArray(v.matrix).premultiply(matrix).elements},radius:v.radius};}};
 }
 return {scene,rig,root,bench,board,gate,hands,session,reference,frame,lease,journal,storage,go,settle,currentThumb,admission,replaceOwner:()=>{owner={};},get run(){return run;}};
}
test('exact current source and real stock IWER pose generator fixture, synthetic joint-frame protocol only',async t=>{
 const f=await fixture(t);
 for(const side of ['right','left'])for(const pinch of [1,.95,.9,.85,.7]){
  const source=f.hands[side],r=f.gate.observe(f.frame(source,pinch),source);
  assert.equal(r.ok,pinch===1,JSON.stringify(r));if(r.ok){assert.equal(r.contact,true);assert.equal(r.physicalFitVerified,false);}else assert.match(r.reason,/fixture-sweep-obstructed/);
 }
});

test('stock generated closure sampled at conservative continuous proxy intervals (no browser)',async t=>{
 const f=await fixture(t);
 for(const side of ['right','left']){
  f.gate.cancel();const source=f.hands[side];
  for(const [pinch,gap] of [[.7,.03],[.75,.025],[.8,.020],[.85,.015],[.9,.010],[.95,.005],[1,0]]){
   const frame=f.frame(source,pinch,thumbPoint.clone().addScaledVector(normal,gap));
   if(pinch===.9)assert.equal(f.gate.arm(frame,source).state,'armed-only');
   const r=f.gate.acquire(frame,source);assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.state,pinch===.7?'open':pinch===1?'acquired':'closing');
  }
 }
});

function acquireStock(f,side,point=f.currentThumb()){
 const source=f.hands[side];
 for(const [pinch,gap] of [[.7,.03],[.75,.025],[.8,.020],[.85,.015],[.9,.010],[.95,.005],[1,0]]){
  const frame=f.frame(source,pinch,point.clone().addScaledVector(normal,gap));
  if(pinch===.9){const raw=f.storage.getItem(STORAGE_KEY);assert.equal(f.gate.arm(frame,source).state,'armed-only');assert.equal(f.storage.getItem(STORAGE_KEY),raw);}
  const r=f.gate.acquire(frame,source);assert.equal(r.ok,true,JSON.stringify(r));
  assert.equal(r.state,pinch===.7?'open':pinch===1?'acquired':'closing');
  assert.equal(r.demand,0);
 }
 return point;
}
function pressure(f,side,point,demand){
 const source=f.hands[side],frame=f.frame(source,1,point.clone().add(new T.Vector3(.0028*demand,0,0)));
 const r=f.gate.proposed(frame,source);assert.equal(r.ok,true,JSON.stringify(r));assert.ok(Math.abs(r.demand-demand)<1e-7);
 if(f.run.device.manualDemand!==r.demand)f.go('manualMove',{value:r.demand});
 const actual=f.gate.confirm(frame,source);assert.equal(actual.ok,true,JSON.stringify(actual));
 assert.ok(f.currentThumb().distanceTo(point.clone().add(new T.Vector3(.0028*demand,0,0)))<1e-7);
 return frame;
}
function openStock(f,side,point){
 const source=f.hands[side],raw=f.frame(source,.95,point.clone().addScaledVector(normal,.005));
 assert.equal(f.gate.rawRelease(source,raw,true).state,'release-pending-joints');
 for(const [pinch,gap] of [[.95,.005],[.9,.010],[.85,.015],[.8,.020],[.75,.025],[.7,.03]]){
  const frame=f.frame(source,pinch,point.clone().addScaledVector(normal,gap)),r=f.gate.release(frame,source);
  assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.state,pinch===.7?'released':'opening');
 }
 f.go('manualRelease');f.settle();
}
for(const side of ['right','left'])test('actual source-local '+side+' same hand continuous cap proxy and actual durable two-contact reducer (synthetic XR-frame protocol)',async t=>{
 const f=await fixture(t),source=f.hands[side];
 f.go('power');f.go('mount');f.go('manualMode');f.go('aim',{index:0});f.settle();
 const bank=JSON.stringify(f.journal.programBank());
 for(const index of [0,1]){
  if(index){f.go('aim',{index:1});f.settle();}
  const start=acquireStock(f,side);
  f.go('manualStart');
  pressure(f,side,start,.5);f.settle();
  const frame=pressure(f,side,start,1);assert.equal(f.gate.currentContact(frame,source),true);
  assert.equal(f.rig.manualContactReady(f.run.device),false);
  f.settle();
  const ready=pressure(f,side,start,1);assert.equal(f.rig.manualContactReady(f.run.device),true);
  assert.equal(f.gate.currentContact(ready,source),true);
  const tip=f.rig.parts.tip.getWorldPosition(new T.Vector3()),cap=f.rig.parts.manual.getWorldPosition(new T.Vector3()),oldPayload=f.rig.payload.children.slice();
  f.go('manualContact');
  assert.ok(oldPayload.every(o=>o.parent===null));assert.ok(f.rig.payload.children.length>0);
  console.log('actual settled virtual pose',side,index,'tip',tip.toArray(),'cap',cap.toArray(),'headM',f.rig.mechanism.actualH,'payload old/new',oldPayload.length,f.rig.payload.children.length);
  const observed=f.gate.afterAcceptedContact(ready,source);assert.equal(observed.ok,true,JSON.stringify(observed));
  assert.equal(f.run.device.assembly.revision,index);
  pressure(f,side,start,.5);pressure(f,side,start,0);
  openStock(f,side,start);
  assert.equal(f.run.device.phase,index?'reset':'loop');
 }
 const state=f.run;assert.equal(state.device.assembly.revision,1);assert.equal(state.device.assembly.bonds.length,1);
 assert.equal(JSON.stringify(f.journal.programBank()),bank);
 const restored=restoreSession(JSON.parse(f.storage.getItem(STORAGE_KEY)));
 assert.deepEqual(snapshotSession(restored),snapshotSession(state));
 assert.ok(state.events.filter(e=>e.action==='manualContact'&&e.ok).every(e=>e.payload.recordProgram===true&&e.payload.poseReady===true));
 const proof=snapshotSession(state).programWitnesses;assert.equal(proof.length,1);assert.ok(proof[0].first&&proof[0].second);assert.equal(proof[0].bondId,state.device.assembly.bonds[0].bondId);console.log('actual typed per-contact witness',side,JSON.stringify(proof));
 console.log('actual canonical local fixture',side,state.device.assembly.revision,state.events.filter(e=>e.action==='manualContact').map(e=>({index:e.index,phaseBefore:e.phaseBefore,phaseAfter:e.phaseAfter,revisionBefore:e.revisionBefore,revisionAfter:e.revisionAfter,payload:e.payload})),bank);
});

function prepare(f){f.go('power');f.go('mount');f.go('manualMode');f.go('aim',{index:0});f.settle();}
function firstContact(f,side){
 const source=f.hands[side],start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,1);f.settle();
 const ready=pressure(f,side,start,1);assert.equal(f.rig.manualContactReady(f.run.device),true);assert.equal(f.gate.currentContact(ready,source),true);f.go('manualContact');
 const r=f.gate.afterAcceptedContact(ready,source);assert.equal(r.ok,true,JSON.stringify(r));assert.equal(f.run.device.assembly.revision,0);
 pressure(f,side,start,0);openStock(f,side,start);assert.equal(f.run.device.phase,'loop');
}
test('actual current source geometry rejects unsafe center, actual source obstruction and stale missing pose',async t=>{
 const f=await fixture(t),source=f.hands.right;
 const unsafe=new T.Vector3(.1612311815842986,.0949999988079071,.21800000965595245);
 const bad=f.gate.observe(f.frame(source,1,unsafe),source);assert.equal(bad.ok,false);assert.equal(bad.reason,'fixture-sweep-obstructed:Black_thumb_slider:index-finger-phalanx-distal→index-finger-tip'); // whole hand fails even before thumb-only enamel check
 const added=new T.Mesh(new T.BoxGeometry(.006,.006,.006),new T.MeshStandardMaterial());
 added.name='Actual fixture blockage';added.position.copy(thumbPoint).applyMatrix4(f.root.matrixWorld);f.scene.add(added);f.scene.updateMatrixWorld(true);
 const denied=f.gate.observe(f.frame(source,1),source);assert.equal(denied.ok,false);assert.match(denied.reason,/fixture-sweep-obstructed/);
 f.scene.remove(added);added.geometry.dispose();added.material.dispose();
 assert.equal(f.gate.observe(f.frame(source,1),source).ok,true);
 const foreignSession=f.frame(source,1);foreignSession.session={visibilityState:'visible',inputSources:[source]};assert.equal(f.gate.observe(foreignSession,source).ok,false);
 const raw=f.frame(source,1),get=raw.getJointPose;raw.getJointPose=(j,r)=>j.jointName==='thumb-tip'?null:get(j,r);
 assert.equal(f.gate.observe(raw,source).ok,false);
 // Actual geometry moved/mutated after source authentication cannot be
 // silently admitted; restored genuine source qualifies again.
 const slider=f.rig.manualHandSource().slider,a=slider.geometry.attributes.position.array,v=a[0];a[0]+=.002;assert.equal(f.gate.observe(f.frame(source,1),source).ok,false);a[0]=v;
 assert.equal(f.gate.observe(f.frame(source,1),source).ok,true);
 slider.visible=false;assert.equal(f.gate.observe(f.frame(source,1),source).ok,false);slider.visible=true;
 const parent=slider.parent;slider.removeFromParent();assert.equal(f.gate.observe(f.frame(source,1),source).ok,false);parent.add(slider);assert.equal(f.gate.observe(f.frame(source,1),source).ok,true);
 // Rigid common installed-frame transform, never a fit or scale.
 f.scene.position.set(2,0,-1);f.scene.rotation.y=.53;f.scene.updateMatrixWorld(true);
 assert.equal(f.gate.observe(f.frame(source,1),source).ok,true);
});
test('foreign source cannot steal held input or pending loop; current-frame backoff prevents contact, real lost second source cancels r0',async t=>{
 const f=await fixture(t),side='right',source=f.hands[side],foreign=f.hands.left;
 prepare(f);firstContact(f,side);
 const raw=f.storage.getItem(STORAGE_KEY);
 assert.equal(f.gate.acquire(f.frame(foreign,.7,f.currentThumb().clone().addScaledVector(normal,.03)),foreign).ok,false);
 assert.equal(f.storage.getItem(STORAGE_KEY),raw);
 f.go('aim',{index:1});f.settle();
 const start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,1);f.settle();
 const ready=pressure(f,side,start,1);assert.equal(f.rig.manualContactReady(f.run.device),true);
 const untouched=f.storage.getItem(STORAGE_KEY);
 assert.equal(f.gate.proposed(f.frame(foreign,1,start.clone().add(new T.Vector3(.0028,0,0))),foreign).ok,false);
 assert.equal(f.storage.getItem(STORAGE_KEY),untouched);assert.equal(f.gate.currentContact(ready,source),true);
 const back=pressure(f,side,start,.5);assert.equal(f.gate.currentContact(back,source),false);
 pressure(f,side,start,1);f.settle();const full=pressure(f,side,start,1);assert.equal(f.rig.manualContactReady(f.run.device),true);
 f.session.inputSources=[foreign];const stale=f.gate.proposed(f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),source);
 assert.equal(stale.ok,false);assert.equal(stale.localCancellationRequired,true);assert.equal(f.gate.currentContact(full,source),false);
 f.go('cancel');assert.equal(f.run.device.phase,'reset');assert.equal(f.run.device.assembly.revision,0);assert.equal(f.run.device.assembly.pending,null);
});
test('observed visibility loss and stale frame retire same source; end-only release cannot commit',async t=>{
 const f=await fixture(t),side='left',source=f.hands[side];prepare(f);
 for(const scenario of ['visibility','stale-frame','missing-joint','end-only']){
  const start=acquireStock(f,side);f.go('manualStart');const partial=pressure(f,side,start,.5);
  let r;
  if(scenario==='visibility'){f.session.visibilityState='visible-blurred';r=f.gate.proposed(f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),source);f.session.visibilityState='visible';}
  if(scenario==='stale-frame')r=f.gate.proposed(partial,source);
  if(scenario==='missing-joint'){const frame=f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),get=frame.getJointPose;frame.getJointPose=(j,ref)=>j.jointName==='thumb-tip'?null:get(j,ref);r=f.gate.proposed(frame,source);}
  if(scenario==='end-only')r=f.gate.rawRelease(source,partial,false);
  assert.equal(r.ok,false,scenario);assert.equal(r.localCancellationRequired,true,scenario);
  assert.equal(f.gate.currentContact(partial,source),false);f.go('cancel');f.settle();assert.equal(f.run.device.assembly.revision,0);
 }
});
test('observed real local lease loss refuses further writes or pressure, raw remains exact',async t=>{
 const f=await fixture(t),side='right',source=f.hands[side];prepare(f);const start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,.5);
 const raw=f.storage.getItem(STORAGE_KEY);f.lease.release();assert.equal(f.lease.held(),false);
 const denied=f.gate.proposed(f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),source);
 assert.equal(denied.ok,false);assert.equal(denied.localCancellationRequired,true);assert.equal(f.storage.getItem(STORAGE_KEY),raw);
 const rejected=applyDurably(f.run,{type:'manualContact',now:1e6,poseReady:true,recordProgram:true},f.journal);assert.equal(rejected.ok,false);
 assert.equal(f.storage.getItem(STORAGE_KEY),raw);assert.equal(f.run.device.assembly.revision,0);
});

test('lost same hand after actual second contact r1 preserves accepted bond and typed programme witness',async t=>{
 const f=await fixture(t),side='left',source=f.hands[side];prepare(f);firstContact(f,side);f.go('aim',{index:1});f.settle();
 const start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,1);f.settle();const frame=pressure(f,side,start,1);
 assert.ok(f.rig.manualContactReady(f.run.device));assert.ok(f.gate.currentContact(frame,source));f.go('manualContact');
 assert.equal(f.gate.afterAcceptedContact(frame,source).ok,true);assert.equal(f.run.device.assembly.revision,1);
 const accepted=JSON.stringify(f.run.device.assembly.bonds),witness=JSON.stringify(snapshotSession(f.run).programWitnesses),bank=JSON.stringify(f.journal.programBank());
 f.session.visibilityState='hidden';const lost=f.gate.proposed(f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),source);
 assert.equal(lost.ok,false);assert.equal(lost.localCancellationRequired,true);f.go('cancel');f.session.visibilityState='visible';
 assert.equal(f.run.device.phase,'reset');assert.equal(f.run.device.assembly.revision,1);assert.equal(JSON.stringify(f.run.device.assembly.bonds),accepted);assert.equal(JSON.stringify(snapshotSession(f.run).programWitnesses),witness);assert.equal(JSON.stringify(f.journal.programBank()),bank);
 assert.equal(f.gate.currentContact(frame,source),false);
});

test('stale local source claim retires without asking cancellation of a successor',async t=>{
 const f=await fixture(t),side='right',source=f.hands[side];prepare(f);const start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,.5);
 const raw=f.storage.getItem(STORAGE_KEY);f.replaceOwner();const refused=f.gate.proposed(f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),source);
 assert.equal(refused.ok,false);assert.equal(refused.localCancellationRequired,false);assert.equal(f.storage.getItem(STORAGE_KEY),raw);
 // The local fixture is separately responsible for parking the still-held
 // canonical device; the stale helper has issued no action.
 f.go('cancel');assert.equal(f.run.device.assembly.revision,0);
});

test('checksum bytes alone do not certify ordinary custom parser; private stock constructor and restored callbacks qualify',async()=>{
 const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
 const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
 const fetchAsset=async()=>new Response(readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8'));
 try{
  const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
  const plain=await detailedModel(new GLTFLoader(),{fetchAsset});
  assert.equal(isVerifiedDetailedModelRoot(plain),false);
  const plainRig=createNativeRig(T,plain);assert.equal(plainRig.manualHandSource(),null);plainRig.dispose();
  const stock=await createDetailedStockLoader();let calls=0,before,after;
  const plugin=()=>({name:'local-actual-source-mutation-review',afterRoot(gltf){
   calls++;const cap=gltf.scene.getObjectByName('Black_thumb_slider'),a=cap.geometry.attributes.position.array;
   before=a[0];a[0]+=.001;after=a[0];
  }});
  stock.register(plugin);
  const changed=await detailedModel(stock,{fetchAsset}),changedCap=changed.getObjectByName('Black_thumb_slider');
  assert.equal(calls,1);assert.ok(Math.abs(after-before-.001)<1e-8);assert.equal(changedCap.geometry.attributes.position.array[0],after);
  assert.equal(isVerifiedDetailedModelRoot(changed),false);assert.equal(isVerifiedManualCap(changed,changedCap.parent,changedCap),false);
  const changedRig=createNativeRig(T,changed);assert.equal(changedRig.manualHandSource(),null);changedRig.dispose();
  stock.unregister(plugin);
  const restored=await detailedModel(stock,{fetchAsset}),restoredCap=restored.getObjectByName('Black_thumb_slider');
  assert.equal(calls,1);assert.equal(restoredCap.geometry.attributes.position.array[0],before);assert.equal(isVerifiedDetailedModelRoot(restored),true);
  const restoredRig=createNativeRig(T,restored);assert.ok(restoredRig.manualHandSource());restoredRig.dispose();
  stock.setCrossOrigin('use-credentials');
  const optionChanged=await detailedModel(stock,{fetchAsset});assert.equal(isVerifiedDetailedModelRoot(optionChanged),false);
  assert.equal(optionChanged.getObjectByName('Black_thumb_slider').geometry.attributes.position.array[0],before);
  stock.setCrossOrigin('anonymous');
  const optionRestored=await detailedModel(stock,{fetchAsset});assert.equal(isVerifiedDetailedModelRoot(optionRestored),true);
 }finally{hooks.deregister();}
});
test('actual local owner changes inside raw joint callback cannot admit a pressure proposal or touch successor',async t=>{
 const f=await fixture(t),side='right',source=f.hands[side];prepare(f);const start=acquireStock(f,side);f.go('manualStart');pressure(f,side,start,.5);
 const raw=f.storage.getItem(STORAGE_KEY),frame=f.frame(source,1,start.clone().add(new T.Vector3(.0028,0,0))),get=frame.getJointPose;let changed=0;
 frame.getJointPose=(joint,ref)=>{if(changed===0){changed++;f.replaceOwner();}return get(joint,ref);};
 const refused=f.gate.proposed(frame,source);
 assert.equal(changed,1);assert.equal(refused.ok,false);assert.equal(refused.localCancellationRequired,false);assert.equal(f.storage.getItem(STORAGE_KEY),raw);
 f.go('cancel');assert.equal(f.run.device.assembly.revision,0);
 const fresh=acquireStock(f,side);f.go('manualStart');assert.ok(pressure(f,side,fresh,.5));f.gate.cancel();f.go('cancel');
});
test('ordinary normalized Int16 actual Three fixture at the stock wrist fails closed before raw integer coordinates can mislead the source proxy',async t=>{
 const f=await fixture(t),source=f.hands.right,frame=f.frame(source,1);
 const wrist=new T.Vector3().fromArray(frame.getJointPose(source.hand.get('wrist'),f.reference).transform.matrix,12);
 const g=new T.BoxGeometry(.006,.006,.006),p=g.attributes.position;
 g.setAttribute('position',new T.Int16BufferAttribute(Array.from(p.array,v=>Math.round((v+.2)*32767)),3,true));
 const m=new T.Mesh(g,new T.MeshStandardMaterial());m.name='Actual normalized source blocker';
 m.position.copy(wrist).addScalar(-.2);f.scene.add(m);f.scene.updateMatrixWorld(true);
 assert.ok(new T.Box3().setFromObject(m).containsPoint(wrist));
 const refused=f.gate.observe(frame,source);assert.equal(refused.ok,false);assert.equal(refused.reason,'current-source-or-frame-unavailable');
 f.scene.remove(m);g.dispose();m.material.dispose();assert.equal(f.gate.observe(f.frame(source,1),source).ok,true);
});

test('actual vendor parser replaced before the optional stock factory cannot brand changed original cap data, path, kind, pose or raycast',async()=>{
 const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
 const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
 const fetchAsset=async()=>new Response(readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8'));
 try{
  const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
  const descriptor=Object.getOwnPropertyDescriptor(GLTFLoader.prototype,'parseAsync'),parse=descriptor.value;
  const modes=['after-position','before-position','after-index','after-path','after-kind','after-local-pose','after-raycast'];
  for(const mode of modes){
   let parses=0,actualChanged=false;
   const changedParser=async function(bytes,...args){
    parses++;
    if(mode==='before-position'){
     const v=new DataView(bytes),offset=28+v.getUint32(12,true)+1145588,prior=v.getFloat32(offset,true);
     v.setFloat32(offset,prior+.001,true);actualChanged=Math.abs(v.getFloat32(offset,true)-prior-.001)<1e-8;
    }
    const gltf=await parse.call(this,bytes,...args),cap=gltf.scene.getObjectByName('Black_thumb_slider');
    const p=cap.geometry.attributes.position,i=cap.geometry.index;
    if(mode==='after-position'){const prior=p.array[0];p.array[0]+=.001;actualChanged=Math.abs(p.array[0]-prior-.001)<1e-8;}
    if(mode==='after-index'){const prior=i.array[0];i.array[0]=(prior+1)%p.count;actualChanged=i.array[0]!==prior;}
    if(mode==='after-path'){gltf.scene.add(cap);actualChanged=cap.parent===gltf.scene;}
    if(mode==='after-kind'){Object.setPrototypeOf(cap,T.InstancedMesh.prototype);actualChanged=Object.getPrototypeOf(cap)===T.InstancedMesh.prototype;}
    if(mode==='after-local-pose'){cap.position.y+=.05;actualChanged=cap.position.y===.05;}
    if(mode==='after-raycast'){cap.raycast=()=>{throw Error('unexpected modified cap raycast');};actualChanged=Object.hasOwn(cap,'raycast');}
    return gltf;
   };
   Object.defineProperty(GLTFLoader.prototype,'parseAsync',{...descriptor,value:changedParser});
   try{
    // The factory observes this already-replaced method. A dynamic
    // captured loader baseline alone is therefore insufficient.
    const loader=await createDetailedStockLoader(),root=await detailedModel(loader,{fetchAsset}),cap=root.getObjectByName('Black_thumb_slider');
    assert.equal(parses,1,mode);assert.equal(actualChanged,true,mode);
    assert.equal(isVerifiedDetailedModelRoot(root),false,mode);
    assert.equal(isVerifiedManualCap(root,root.getObjectByName('Manual_Z_Trigger'),cap),false,mode);
    if(['after-position','before-position','after-index','after-local-pose'].includes(mode)){
     const rig=createNativeRig(T,root);try{assert.equal(rig.manualHandSource(),null,mode);}finally{rig.dispose();}
    }
   }finally{Object.defineProperty(GLTFLoader.prototype,'parseAsync',descriptor);}
  }
  const ordinary=await detailedModel(new GLTFLoader(),{fetchAsset});
  assert.equal(isVerifiedDetailedModelRoot(ordinary),false);
  const root=await detailedModel(await createDetailedStockLoader(),{fetchAsset}),cap=root.getObjectByName('Black_thumb_slider');
  assert.equal(isVerifiedDetailedModelRoot(root),true);assert.equal(isVerifiedManualCap(root,cap.parent,cap),true);
  const rig=createNativeRig(T,root);try{assert.ok(rig.manualHandSource());}finally{rig.dispose();}
 }finally{hooks.deregister();}
});
