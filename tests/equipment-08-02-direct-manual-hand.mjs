import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {planDirectHandPose} from '../scripts/equipment-models/08-02/direct-manual-hand-pose-plan.mjs';
import {registerHooks} from 'node:module';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,createDetailedStockLoader,isVerifiedDetailedModelRoot,isVerifiedManualCap} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {createSessionStore,acquireEditorLease,applyDurably,STORAGE_KEY,snapshotSession,restoreSession} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {createDirectManualFixture,HAND_JOINTS} from '../public/equipment-prototypes/08-02/current/direct-manual-hand.mjs';
import {createDirectHandXRQA,DIRECT_HAND_NEUTRAL_CAP_MAX_M,directHandEvidenceURL,createDirectHandEntryGuard,currentDirectHandSession} from '../public/equipment-prototypes/08-02/current/direct-manual-xr-qa.mjs';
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
 function dispatchOne(a){
  const poseReady=a.type==='manualContact'?rig.manualContactReady(run.device):a.type==='manualStart'?rig.cyclePoseReady(run.device):a.type==='manualMove'?rig.stagePoseReady(run.device):undefined;
  const r=applyDurably(run,{...a,now:time,poseReady,...(a.type==='manualContact'?{recordProgram:true}:{})},journal);
  run=r.session;return r.ok;
 }
 function qaFrame(qa,frame,raw=[],dt=1000){
  // Synthetic protocol only: one ordinary source advance per modeled callback.
  // Never claim a real draw occurred in this Node source fixture.
  time+=dt;if(!frame.getPose)frame.getPose=()=>null;
  for(const [kind,source] of raw)qa.raw(kind,{inputSource:source,frame,isTrusted:false});
  qa.prepare(frame,time);rig.advance(run.device,time);scene.updateMatrixWorld(true);qa.afterAdvance(frame);qa.afterDraw(frame,false,run.device);
 }
 return {scene,rig,root,bench,board,gate,hands,session,reference,frame,lease,journal,storage,go,settle,currentThumb,admission,dispatchOne,qaFrame,clock:()=>time,replaceOwner:()=>{owner={};},get run(){return run;}};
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


test('isolated standalone hand evidence flag is exact and never admits ordinary or ambiguous URLs',()=>{
 const base='http://127.0.0.1:4321/equipment-prototypes/08-02/current/';
 assert.equal(directHandEvidenceURL(base+'?directManualHandQA=1'),true);
 for(const host of ['localhost','[::1]'])assert.equal(directHandEvidenceURL(base.replace('127.0.0.1',host)+'?directManualHandQA=1'),true);
 for(const u of [base.replace('127.0.0.1','buildthesimulation.com')+'?directManualHandQA=1',base.replace('http:','https:')+'?directManualHandQA=1',base.replace('127.0.0.1','user@127.0.0.1')+'?directManualHandQA=1',base,base+'?directManualHandQA=0',base+'?directManualHandQA=1&directManualHandQA=1',base+'?directManualHandQA=1&other=1',base.replace('current/','')+'?directManualHandQA=1',base.replace('current/','current/index.html')+'?directManualHandQA=1'])assert.equal(directHandEvidenceURL(u),false,u);
});
function qaAdapter(f,side){
 f.session.inputSources=[f.hands[side]];
 return createDirectHandXRQA(T,{machine:f.rig,scene:f.scene,admission:f.admission,get:()=>f.run.device,dispatch:f.dispatchOne,now:f.clock});
}
function qaClose(f,qa,side,point=f.currentThumb()){
 const source=f.hands[side],before=f.run.events.length;
 for(const [p,d] of [[.7,.03],[.75,.025],[.8,.020],[.85,.015],[.9,.010],[.95,.005],[1,0]]){
  f.qaFrame(qa,f.frame(source,p,point.clone().addScaledVector(normal,d)),p===.9?[['selectstart',source]]:[]);
  assert.equal(f.run.events.length,before+(p===1?1:0),'raw edge and geometric partial closing may not drive the reducer');
 }
 assert.ok(f.run.device.phase.startsWith('manualApproach'));return point;
}
function qaDemand(f,qa,side,point,v){
 f.qaFrame(qa,f.frame(f.hands[side],1,point.clone().add(new T.Vector3(.0028*v,0,0))));
 assert.ok(Math.abs(f.run.device.manualDemand-v)<1e-7);
}
function qaOpen(f,qa,side,point){
 const source=f.hands[side],before=f.storage.getItem(STORAGE_KEY);
 for(const [p,d] of [[.95,.005],[.9,.010],[.85,.015],[.8,.020],[.75,.025],[.7,.030]]){
  f.qaFrame(qa,f.frame(source,p,point.clone().addScaledVector(normal,d)),p===.7?[['select',source],['selectend',source]]:[]);
  if(p!==.7)assert.equal(f.storage.getItem(STORAGE_KEY),before,'actual geometric opening preview may not persist a release');
 }
 assert.ok(['reset','loop'].includes(f.run.device.phase));
}
for(const side of ['right','left'])test('actual stock edge order '+side+', one natural model advance, two-contact same source and neutral opening preview (synthetic XR-frame protocol, no rendered claim)',async t=>{
 const f=await fixture(t);prepare(f);const qa=qaAdapter(f,side);
 const bank=JSON.stringify(f.journal.programBank());
 for(const index of [0,1]){
  if(index){
   const source=f.hands[side];f.qaFrame(qa,f.frame(source,.7,f.currentThumb().addScaledVector(normal,.03)));
   assert.equal(f.run.device.phase,'loop');f.go('aim',{index:1});f.settle();
  }
  const point=qaClose(f,qa,side);
  qaDemand(f,qa,side,point,.5);qaDemand(f,qa,side,point,1);
  f.qaFrame(qa,f.frame(f.hands[side],1,point.clone().add(new T.Vector3(.0028,0,0))));
  f.qaFrame(qa,f.frame(f.hands[side],1,point.clone().add(new T.Vector3(.0028,0,0))));
  assert.equal(f.run.device.phase,'manualContact'+(index+1));
  assert.equal(f.run.device.assembly.revision,index);
  qaDemand(f,qa,side,point,.5);qaDemand(f,qa,side,point,0);qaOpen(f,qa,side,point);
  assert.equal(f.run.device.phase,index?'reset':'loop');
 }
 const q=qa.audit(true);assert.equal(q.overflow,false);assert.equal(q.frames.every(x=>x.drawn===false),true);
 assert.deepEqual(q.edges.map(e=>e.type),['selectstart','select','selectend','selectstart','select','selectend']);
 assert.equal(q.edges.every(e=>e.accepted),true);
 assert.equal(q.frames.filter(x=>x.contactReobserved?.ok).length,2);
 assert.equal(q.frames.filter(x=>x.gate?.state==='opening-preview').length,10);
 assert.equal(f.run.device.assembly.bonds.length,1);
 assert.equal(JSON.stringify(f.journal.programBank()),bank);
});
test('actual source opening preview does not release without paired raw success and cancellation preserves accepted source bytes',async t=>{
 const f=await fixture(t);prepare(f);const qa=qaAdapter(f,'right'),source=f.hands.right,point=qaClose(f,qa,'right');
 qaDemand(f,qa,'right',point,.5);qaDemand(f,qa,'right',point,0);
 const before=f.storage.getItem(STORAGE_KEY);
 f.qaFrame(qa,f.frame(source,.95,point.clone().addScaledVector(normal,.005)));
 assert.equal(f.storage.getItem(STORAGE_KEY),before);
 f.session.inputSources=[source,f.hands.left];const foreign=f.frame(f.hands.left,1,point);
 qa.raw('selectstart',{inputSource:f.hands.left,frame:foreign,isTrusted:false});
 qa.raw('selectend',{inputSource:f.hands.left,frame:foreign,isTrusted:false});
 assert.equal(f.storage.getItem(STORAGE_KEY),before);
 f.qaFrame(qa,f.frame(source,.9,point.clone().addScaledVector(normal,.01)),[['selectend',source]]);
 assert.equal(f.run.device.phase,'reset');assert.equal(f.run.device.assembly.revision,0);
 assert.equal(f.run.events.at(-1).action,'cancel');assert.equal(f.run.events.filter(x=>x.action==='manualContact').length,0);
});

test('neutral stock geometry can open completely without any raw success; no durable release or contact, reversed preview and end-only cancel safely',async t=>{
 const f=await fixture(t);prepare(f);const qa=qaAdapter(f,'right'),source=f.hands.right,point=qaClose(f,qa,'right');
 qaDemand(f,qa,'right',point,.5);qaDemand(f,qa,'right',point,0);
 const before=f.storage.getItem(STORAGE_KEY);
 for(const [p,d] of [[.95,.005],[.9,.010],[.85,.015],[.8,.020],[.75,.025],[.7,.030]]){
  f.qaFrame(qa,f.frame(source,p,point.clone().addScaledVector(normal,d)));
  assert.equal(f.storage.getItem(STORAGE_KEY),before);
  assert.equal(qa.audit().frames.at(-1).gate.state,'opening-preview');
 }
 assert.equal(f.run.device.phase,'manualApproach1');
 f.qaFrame(qa,f.frame(source,.75,point.clone().addScaledVector(normal,.025)));
 assert.equal(f.run.events.at(-1).action,'cancel');assert.equal(f.run.device.phase,'reset');
 assert.equal(f.run.device.assembly.revision,0);assert.equal(f.run.events.some(e=>e.action==='manualContact'),false);
});

test('bounded explicit Float32 planning is pure and rejects foreign reference or malformed source input',()=>{
 const eye=new T.Matrix4().toArray(),right=stock.poses.right['1'];
 const q={targetRay:eye,rigWorld:new T.Matrix4().makeTranslation(0,0,1.02).toArray(),machineWorld:new T.Matrix4().makeTranslation(0,.9,0).toArray(),
  handPosition:[0,0,0],handQuaternion:[0,0,0,1],thumb:thumbPoint.toArray(),quat:qs.right,stockThumb:right['thumb-tip'].matrix.slice(12,15),
  normal:normal.toArray(),objective:'outward-tangent'};
 const raw=JSON.stringify(q),p=planDirectHandPose(T,q);
 assert.equal(p.examined,125);assert.ok(p.legal>0);assert.equal(p.inputAuthority,false);assert.equal(p.physicalFitVerified,false);
 assert.ok(p.errorM<=1e-7&&p.normalOffsetM>=0&&p.normalOffsetM<=1e-7);assert.equal(JSON.stringify(q),raw);
 assert.deepEqual(planDirectHandPose(T,q),p);
 for(const bad of [{...q,targetRay:new T.Matrix4().makeTranslation(.1,0,0).toArray()},{...q,handPosition:[.1,0,0]},
  {...q,rigWorld:new T.Matrix4().makeScale(2,1,1).toArray()},{...q,objective:'force'},{...q,normal:[1,1,1]},
  {...q,stockThumb:[NaN,0,0]},{...q,thumb:[1e25,1e25,1e25]}])assert.throws(()=>planDirectHandPose(T,bad));
});

// This optional exact pinned IWER Node protocol uses the *real* stock
// library XRFrame.getJointPose / onFrameStart / raw edge implementation,
// on a synthetic session/reference and simple Node DOMPoint data shim.
// Neither a browser nor actual GPU/physical input is represented. The same
// imported pure planner is injected verbatim into the actual QA command.
const bundlePath=process.env.IWER_BUNDLE;
async function iwerProtocol(t,side,legacy=false){
 const bytes=readFileSync(bundlePath);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'47bbda94175f349b93453777358001a2355da98e6d2eaa37ee5b109b2246c5c0');
 const oldPoint=globalThis.DOMPointReadOnly,oldIwer=globalThis.IWER;
 if(!oldPoint)globalThis.DOMPointReadOnly=class {constructor(x=0,y=0,z=0,w=1){Object.assign(this,{x,y,z,w});Object.freeze(this);}};
 eval(bytes.toString());
 const lib=globalThis.IWER;assert.ok(lib.XRFrame&&lib.P_SESSION);
 t.after(()=>{if(oldPoint)globalThis.DOMPointReadOnly=oldPoint;else delete globalThis.DOMPointReadOnly;if(oldIwer)globalThis.IWER=oldIwer;else delete globalThis.IWER;});
 const device=new lib.XRDevice(lib.metaQuest3,{stereoEnabled:true,canvasContainer:{dataset:{},style:{}}});
 const f=await fixture(t);prepare(f);
 const ref=new lib.XRSpace(undefined),rigWorld=new T.Matrix4().makeTranslation(0,0,1.02),h=device.hands[side],source=h.inputSource;
 h.poseId='default';f.session[lib.P_SESSION]={};
 const et=new EventTarget();f.session.dispatchEvent=e=>et.dispatchEvent(e);f.session.inputSources=[source];
 const qa=createDirectHandXRQA(T,{machine:f.rig,scene:f.scene,admission:()=>({...f.admission(),reference:ref,rigWorld}),get:()=>f.run.device,dispatch:f.dispatchOne,now:f.clock});
 for(const kind of ['selectstart','select','selectend'])et.addEventListener(kind,e=>qa.raw(kind,e));
 let n=0,calls=0,maxPredictionResidualM=0;const frame=()=>new lib.XRFrame(f.session,++n,true,true,f.clock());
 h.onFrameStart(frame());
 function sample(){
  const fr=frame();
  return {R:Array.from(fr.getPose(source.targetRaySpace,ref).transform.matrix),
   thumb:new T.Vector3().fromArray(fr.getJointPose(source.hand.get('thumb-tip'),ref).transform.matrix,12).applyMatrix4(rigWorld).applyMatrix4(f.root.matrixWorld.clone().invert())};
 }
 function command(target,pinch,objective='nearest'){
  const s=sample(),p=h.position,k=h.quaternion,stockThumb=stock.poses[side][String(pinch)]['thumb-tip'].matrix.slice(12,15);
  let plan;
  if(legacy){
   // The retained original one-command arithmetic, prior to bounded pure
   // representability planning. This is a local negative repro only.
   const m=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion(k.x,k.y,k.z,k.w),new T.Vector3(1,1,1));
   const GM=m.multiply(new T.Matrix4().fromArray(s.R).invert()).multiply(rigWorld.clone().invert()).multiply(f.root.matrixWorld);
   const r=new T.Quaternion().setFromRotationMatrix(GM).multiply(new T.Quaternion(...qs[side]).normalize()).normalize();
   plan={quaternion:r.toArray(),position:target.clone().applyMatrix4(GM).sub(new T.Vector3(...stockThumb).applyQuaternion(r)).toArray()};
  }else{
   plan=planDirectHandPose(T,{targetRay:s.R,rigWorld:rigWorld.toArray(),machineWorld:f.root.matrixWorld.toArray(),
    handPosition:[p.x,p.y,p.z],handQuaternion:[k.x,k.y,k.z,k.w],thumb:target.toArray(),quat:qs[side],stockThumb,normal:normal.toArray(),objective});
   assert.equal(plan.examined,125);assert.ok(plan.legal>0);
  }
  calls++;h.quaternion.set(...plan.quaternion);h.position.set(...plan.position);h.updatePinchValue(pinch);
  const fr=frame();h.onFrameStart(fr);f.qaFrame(qa,fr);
  const actual=sample().thumb;
  if(!legacy){const residual=actual.distanceTo(new T.Vector3(...plan.predictedLocal));maxPredictionResidualM=Math.max(maxPredictionResidualM,residual);assert.ok(residual<=1e-12);}
  return actual;
 }
 if(legacy){
  const start=f.currentThumb();let actual;
  for(const [p,d] of [[.7,.03],[.75,.025],[.8,.02],[.85,.015],[.9,.01],[.95,.005],[1,0]])actual=command(start.clone().addScaledVector(normal,d),p);
  if(side==='left'){
   assert.equal(f.run.device.phase,'reset');
   assert.match(qa.audit().frames.at(-1).gate.reason,/fixture-sweep-obstructed:Black_thumb_slider:thumb-tip/);
   assert.ok(normal.dot(actual.clone().sub(start))< -1e-8);
  }else{
   assert.equal(f.run.device.phase,'manualApproach1');
   command(actual.clone().add(new T.Vector3(.0014,0,0)),1);
   const full=command(actual.clone().add(new T.Vector3(.0028,0,0)),1);
   assert.equal(full.x-actual.x,.00279998779296875);
   assert.equal(f.run.device.manualDemand,.9999956403459822);
  }
  assert.equal(f.run.device.assembly.revision,0);assert.equal(f.run.events.some(e=>e.action==='manualContact'),false);
  return;
 }
 const bank=JSON.stringify(f.journal.programBank());
 for(const index of [0,1]){
  if(index){f.go('aim',{index:1});f.settle();}
  const start=f.currentThumb();let actual;
  for(const [p,d] of [[.7,.03],[.75,.025],[.8,.02],[.85,.015],[.9,.01],[.95,.005],[1,0]])actual=command(start.clone().addScaledVector(normal,d),p,p===1?'outward-tangent':'nearest');
  assert.equal(f.run.device.phase,'manualApproach'+(index+1));
  command(actual.clone().add(new T.Vector3(.0014,0,0)),1);
  command(actual.clone().add(new T.Vector3(.0028,0,0)),1,'full-travel');
  assert.equal(f.run.device.manualDemand,1);
  // One naturally advancing local modeled callback, no additional input.
  const fr=frame();h.onFrameStart(fr);f.qaFrame(qa,fr);
  assert.equal(f.run.device.phase,'manualContact'+(index+1));assert.equal(f.run.device.assembly.revision,index);
  command(actual.clone().add(new T.Vector3(.0014,0,0)),1);
  command(actual,1,'neutral');assert.equal(f.run.device.manualDemand,0);
  for(const [p,d] of [[.95,.005],[.9,.01],[.85,.015],[.8,.02],[.75,.025],[.7,.03]])command(actual.clone().addScaledVector(normal,d),p);
  assert.equal(f.run.device.phase,index?'reset':'loop');
 }
 const witness=qa.audit(true),contacts=f.run.events.filter(e=>e.action==='manualContact');
 assert.equal(calls,34);assert.equal(witness.frames.every(f=>f.drawn===false),true);
 assert.equal(witness.frames.filter(f=>f.contactReobserved?.ok).length,2);
 assert.deepEqual(witness.edges.map(e=>e.type),['selectstart','select','selectend','selectstart','select','selectend']);
 assert.equal(witness.edges.every(e=>e.accepted),true);
 assert.deepEqual(contacts.map(e=>[e.revisionBefore,e.revisionAfter]),[[0,0],[0,1]]);
 assert.equal(contacts.every(e=>e.payload.poseReady===true&&e.payload.recordProgram===true),true);
 assert.equal(f.run.device.assembly.revision,1);assert.equal(f.run.device.assembly.bonds.length,1);
 assert.equal(JSON.stringify(f.journal.programBank()),bank);
 assert.deepEqual(snapshotSession(restoreSession(JSON.parse(f.storage.getItem(STORAGE_KEY)))),snapshotSession(f.run));
 console.log('Exact pinned IWER actual stock raw/Float32 synthetic-session source proof (no browser)',side,{calls,maxPredictionResidualM,contacts});
}
for(const side of ['right','left']){
 test('pinned IWER Float32 actual raw '+side+' retained naïve position refusal (synthetic Node session, no browser)',{skip:!bundlePath},async t=>iwerProtocol(t,side,true));
 test('pinned IWER Float32 actual raw '+side+' two contacts with 34 one-command bounded pure plans (synthetic Node session, no browser)',{skip:!bundlePath},async t=>iwerProtocol(t,side));
}

test('actual parked source asynchronous QA-only entry retains exact lease/run/source, refuses alternate holds and never cancels ordinary approach (source fixture, no browser)',async t=>{
 const f=await fixture(t);prepare(f);
 const flags={graphicsHealthy:true,inputClear:true};
 const guard=createDirectHandEntryGuard(()=>{
  f.scene.updateMatrixWorld(true);
  return {admission:{...f.admission(),editable:true},root:f.root,source:f.rig.manualHandSource(),
    rootWorld:f.root.matrixWorld.toArray(),parked:f.rig.cyclePoseReady(f.run.device),...flags};
 });
 const raw=()=>f.storage.getItem(STORAGE_KEY),unchanged=raw();
 const first=guard.begin();assert.ok(first&&Object.isFrozen(first)&&Object.isFrozen(first.rootWorld));
 assert.equal(guard.hasPending(),true);assert.equal(guard.begin(),null);
 assert.equal(guard.current(first),true);assert.equal(guard.current(first),true);assert.equal(raw(),unchanged);
 guard.finish(first);assert.equal(guard.hasPending(),false);assert.equal(guard.current(first),false);
 // Real current canonical run is changed by an existing ordinary aim
 // between a modeled async request and its completion. The guard itself
 // neither dispatches nor cancels; only that deliberate ordinary aim exists.
 let complete;const request=new Promise(resolve=>{complete=resolve;});
 const ticket=guard.begin();assert.ok(ticket);
 const finished=request.then(()=>{const accepted=guard.current(ticket);guard.finish(ticket);return accepted;});
 f.go('aim',{index:1});f.settle();const afterAim=raw();assert.notEqual(afterAim,unchanged);complete();
 assert.equal(await finished,false);assert.equal(raw(),afterAim);assert.equal(f.run.events.at(-1).action,'aim');
 const next=guard.begin();assert.ok(next);guard.finish(ticket);assert.equal(guard.hasPending(),true);assert.equal(guard.current(next),true);
 // The second real session-admission boundary sees any changed owner,
 // even if the actual canonical bytes and geometry are otherwise exact.
 f.replaceOwner();assert.equal(guard.current(next),false);assert.equal(raw(),afterAim);assert.equal(guard.begin(),null);guard.finish(next);
 const live=guard.begin();assert.ok(live);guard.finish(live);
 // No observed graphics/input/source/root change can authorize this same
 // old pending request again, even after restoring its old values.
 for(const scenario of ['graphics','input','source','root']){
  const before=raw(),ticket=guard.begin();assert.ok(ticket);
  const slider=f.root.getObjectByName('Black_thumb_slider'),arr=slider.geometry.attributes.position.array,original=arr[0],z=f.root.position.z;
  if(scenario==='graphics')flags.graphicsHealthy=false;
  if(scenario==='input')flags.inputClear=false;
  if(scenario==='source')arr[0]+=.001;
  if(scenario==='root')f.root.position.z+=.01;
  assert.equal(guard.current(ticket),false);assert.equal(raw(),before);
  flags.graphicsHealthy=flags.inputClear=true;arr[0]=original;f.root.position.z=z;f.scene.updateMatrixWorld(true);
  assert.equal(guard.current(ticket),false);assert.equal(guard.begin(),null);guard.finish(ticket);
  const fresh=guard.begin();assert.ok(fresh);guard.finish(fresh);
 }
 // Existing accessible/physical approach is real canonical locally
 // accepted work. The QA entry refuses it without auto-canceling.
 f.go('manualStart');const held=raw();flags.inputClear=false;assert.equal(guard.begin(),null);assert.equal(raw(),held);
 assert.equal(f.run.device.phase,'manualApproach1');assert.equal(f.run.events.at(-1).action,'manualStart');
 // Normal operator cancellation remains an independent, explicit action.
 f.go('cancel');f.settle();flags.inputClear=true;
 const loss=guard.begin();assert.ok(loss);const beforeLease=raw();f.lease.release();
 assert.equal(guard.current(loss),false);assert.equal(raw(),beforeLease);guard.finish(loss);assert.equal(guard.begin(),null);
});
test('the exact standalone opt-in entry checks both asynchronous boundaries, while old controller request options remain unchanged',()=>{
 const scene=readFileSync(new URL('../public/equipment-prototypes/08-02/current/scene.mjs',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/equipment-prototypes/08-02/current/app.mjs',import.meta.url),'utf8');
 const enter=scene.slice(scene.indexOf(' async function enter(){'),scene.indexOf(" if(!checkGraphicsAvailable())throw Error('Graphics context lost during detailed instrument startup."));
 const before=enter.indexOf('handEntry.begin()'),request=enter.indexOf("await navigator.xr.requestSession('immersive-vr'"),first=enter.indexOf('handEntry.current(handReceipt)'),setting=enter.indexOf('await renderer.xr.setSession(session)'),second=enter.indexOf('handEntry.current(handReceipt)',first+1),admit=enter.indexOf('activeSession=session'),finish=enter.indexOf('handEntry.finish(handReceipt)');
 assert.ok(before>=0&&before<request&&request<first&&first<setting&&setting<second&&second<admit&&admit<finish);
 assert.match(enter,/currentDirectHandSession\(renderer.xr,session,admittedHandReference\)/);
 assert.match(scene,/active:currentDirectHandSession\(renderer.xr,activeSession,lastRef\)/);
 assert.match(enter,/requiredFeatures:\['local-floor','hand-tracking'\]/);
 assert.match(enter,/requiredFeatures:\['local-floor'\],optionalFeatures:\['hand-tracking'\]/);
 assert.match(scene,/handEntry.hasPending\(\)\|\|renderer.xr.isPresenting\|\|handQA.active\(\)/);
 assert.match(scene,/function getDesktopAction\(e\)\{\s+if\([^;]*handEntry\?\.hasPending\(\)\)return null;/);
 assert.match(app,/g.directHandSessionActive\(\)&&\(a.type==='cancel'\|\|a.type==='aim'/);
});

test('exact actual session-manager predicate rejects stale, hidden and ended asynchronous admission without a successor dispatch (synthetic XR session/manager)',async()=>{
 const session={visibilityState:'visible'},foreign={visibilityState:'visible'},reference={},otherRef={};
 let current=session,ref=reference;
 const xr={isPresenting:true,getSession:()=>current,getReferenceSpace:()=>ref};
 assert.equal(currentDirectHandSession(xr,session,reference),true);
 for(const change of [()=>{current=foreign;},()=>{ref=otherRef;},()=>{session.visibilityState='hidden';},()=>{xr.isPresenting=false;},()=>{current=null;},()=>{ref=null;}]){
  current=session;ref=reference;session.visibilityState='visible';xr.isPresenting=true;
  let done;const waiting=new Promise(resolve=>{done=resolve;});
  const pending=waiting.then(()=>currentDirectHandSession(xr,session,reference));
  change();done();assert.equal(await pending,false);
 }
});
test('actual held source retires on current renderer session/reference/visibility loss with no accepted contact (synthetic XR manager, actual model/reducer)',async t=>{
 const f=await fixture(t);prepare(f);const side='right',source=f.hands[side];f.session.inputSources=[source];
 let current=f.session,ref=f.reference;
 const manager={isPresenting:true,getSession:()=>current,getReferenceSpace:()=>ref};
 const qa=createDirectHandXRQA(T,{machine:f.rig,scene:f.scene,
  admission:()=>({...f.admission(),active:currentDirectHandSession(manager,f.session,f.reference)}),get:()=>f.run.device,dispatch:f.dispatchOne,now:f.clock});
 for(const loss of ['session','reference','visibility']){
  const point=qaClose(f,qa,side);qaDemand(f,qa,side,point,.5);
  const prior=f.run.events.length;
  if(loss==='session')current={visibilityState:'visible'};
  if(loss==='reference')ref={};
  if(loss==='visibility')f.session.visibilityState='hidden';
  f.qaFrame(qa,f.frame(source,1,point.clone().add(new T.Vector3(.0014,0,0))));
  assert.equal(f.run.device.phase,'reset');assert.equal(f.run.device.assembly.revision,0);
  assert.equal(f.run.events.length,prior+1);assert.equal(f.run.events.at(-1).action,'cancel');
  assert.equal(f.run.events.some(e=>e.action==='manualContact'),false);
  current=f.session;ref=f.reference;f.session.visibilityState='visible';f.settle();
 }
});

// Exact actual 2448 right frames79–82 and left82–85 had these measured
// natural dt intervals. Replay their genuine modeled source stage motion
// on the same checksum donor/reducer, with synthetic stock joint-frame
// protocol only. No special advance/snap, no physical hand fit claim.
for(const [side,firstDt,nextDt,finalDt,expectedBefore,expectedAfter] of [
 ['right',553.6000000000058,583.3999999999942,593.4000000000015,.21949998665813214,.21950000965585886],
 ['left',646.4000000000233,10.899999999965075,1420.5,.21950000646304685,.21950000712393486]
])test('archive '+side+' natural cap-settle race is bounded before fresh same-source second acquisition, actual donor/reducer synthetic frame protocol',async t=>{
 const f=await fixture(t);prepare(f);const source=f.hands[side],guides=[];
 f.session.inputSources=[source];
 const qa=createDirectHandXRQA(T,{machine:f.rig,scene:f.scene,admission:f.admission,get:()=>f.run.device,dispatch:f.dispatchOne,now:f.clock,guide:x=>guides.push(x)});
 const first=qaClose(f,qa,side);
 qaDemand(f,qa,side,first,.5);qaDemand(f,qa,side,first,1);
 f.qaFrame(qa,f.frame(source,1,first.clone().add(new T.Vector3(.0028,0,0))));
 f.qaFrame(qa,f.frame(source,1,first.clone().add(new T.Vector3(.0028,0,0))));
 assert.equal(f.run.device.phase,'manualContact1');
 qaDemand(f,qa,side,first,.5);qaDemand(f,qa,side,first,0);qaOpen(f,qa,side,first);
 assert.equal(f.run.device.phase,'loop');
 f.go('aim',{index:1});const aimed=f.storage.getItem(STORAGE_KEY),events=f.run.events.length;
 const open=()=>f.frame(source,.7,f.currentThumb().addScaledVector(normal,.03));
 // Before the first natural settle callback, no baseline may be acquired.
 f.qaFrame(qa,open(),[],firstDt);
 let frame=qa.audit(true).frames.at(-1);
 assert.equal(frame.neutralCapReady,false);assert.equal(frame.gate,undefined);assert.equal(f.storage.getItem(STORAGE_KEY),aimed);
 assert.ok(Math.abs(frame.capLocal[2]-expectedBefore)<=1e-12,JSON.stringify(frame.capLocal));
 const before=frame.neutralCapResidualAfterM;
 assert.ok(side==='right'?before>1e-8:before<=DIRECT_HAND_NEUTRAL_CAP_MAX_M,JSON.stringify({before,side}));
 // Right actually tried to sample while another 22.9977 nm remained;
 // now it waits with same loop and refuses an early raw arm. Left can
 // begin on its naturally settled model without any changed tolerance.
 f.qaFrame(qa,open(),side==='right'?[['selectstart',source]]:[],nextDt);
 frame=qa.audit(true).frames.at(-1);
 assert.equal(f.storage.getItem(STORAGE_KEY),aimed);assert.equal(f.run.events.length,events);
 assert.ok(Math.abs(frame.capLocal[2]-expectedAfter)<=1e-12,JSON.stringify(frame.capLocal));
 assert.equal(frame.neutralCapReady,side==='left');
 if(side==='right'){
  assert.equal(frame.gate,undefined);assert.equal(qa.audit(true).edges.at(-1).reason,'wait-for-neutral-cap-settle');
  assert.ok(frame.neutralCapResidualM>1e-8&&frame.neutralCapResidualAfterM<=DIRECT_HAND_NEUTRAL_CAP_MAX_M);
 }else assert.equal(frame.gate.state,'open');
 f.qaFrame(qa,open(),[],finalDt);
 frame=qa.audit(true).frames.at(-1);
 assert.equal(frame.phaseAfter,'loop');assert.equal(frame.neutralCapReady,true);assert.equal(frame.gate.state,'open');
 assert.ok(frame.neutralCapResidualM<=DIRECT_HAND_NEUTRAL_CAP_MAX_M);
 assert.equal(f.storage.getItem(STORAGE_KEY),aimed);
 assert.ok(guides.includes('Hand open · wait for cap')&&guides.includes('Cap steady · fresh pinch'));
 const second=qaClose(f,qa,side);assert.equal(f.run.device.phase,'manualApproach2');
 qaDemand(f,qa,side,second,.5);qaDemand(f,qa,side,second,1);
 f.qaFrame(qa,f.frame(source,1,second.clone().add(new T.Vector3(.0028,0,0))));
 f.qaFrame(qa,f.frame(source,1,second.clone().add(new T.Vector3(.0028,0,0))));
 assert.equal(f.run.device.phase,'manualContact2');assert.equal(f.run.device.assembly.revision,1);
 qaDemand(f,qa,side,second,.5);qaDemand(f,qa,side,second,0);qaOpen(f,qa,side,second);
 assert.equal(f.run.device.phase,'reset');assert.equal(f.run.device.assembly.bonds.length,1);
 assert.ok(!f.run.events.some(e=>e.action==='cancel'));
 assert.equal(qa.audit(true).held,false);assert.equal(qa.audit(true).rawReleasePending,false);
 console.log('actual source archived cap-settle regression (synthetic frame)',side,before,frame.neutralCapResidualM);
});
