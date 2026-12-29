import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as THost from '../public/vendor/three/three.module.js';
const {Group,Matrix4,Vector3}=THost;
import {createNativeRig,validateMetricRoot} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {lcdRows,LCD_COLUMNS,LCD_ROWS} from '../public/equipment-prototypes/08-02/current/lcd.mjs';
import {bindMechanism,RESET_M,LOOP_CLEARANCE_UM} from '../public/equipment-prototypes/08-02/current/mechanism.mjs';
import {createSession,advanceSession,snapshotSession,restoreSession,assemblyReceipt,createSessionStore,STORAGE_KEY,MAX_EVENTS,applyDurably,acquireEditorLease} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {createExample,STOCKS} from '../public/equipment-prototypes/08-02/current/engine.mjs';
import {run,state,panelOf,searchHeight,resetHeight,manualHeight,projected,grossOffsetOf,feedError,GROSS_SUPPORT_RADIUS_UM,MAX_REARWARD_OFFSET_UM} from '../public/equipment-prototypes/08-02/current/device.mjs';
import {RIGHT_PANEL_ROLES} from '../public/equipment-prototypes/08-02/current/right-panel.mjs';
import {encodeRawRecovery} from '../public/equipment-prototypes/08-02/current/raw-recovery.mjs';
import {sweptPivotObstruction,pivotForwardUm,pointEnvelope,extendEnvelope,totalOffset} from '../public/equipment-prototypes/08-02/current/pivot-clearance.mjs';
import {grossSweep,TABLE_SCREW_CENTERS,TABLE_SCREW_EXCLUSION_UM} from '../public/equipment-prototypes/08-02/current/fixture-clearance.mjs';
import {assess64D} from '../public/equipment-prototypes/08-02/current/compatibility.mjs';
import {embeddedModel,detailedModel,requiredSourceNode,MODEL_SHA256,MODEL_BYTES,REQUIRED_NODES} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';

function control(s){let now=0;return (type,extra={},ok=true,dt=1000)=>{
 const r=advanceSession(s.current,{type,...extra,now:now+=dt});s.current=r.session;
 assert.equal(r.ok,ok,r.notice);return r;};}
function cycle(s,go,height,ok){go('height',{value:height});go('aim',{index:0});go('press');go('release');
 assert.equal(s.current.device.assembly.pending!==null,true);go('aim',{index:1});go('press');go('release',{},ok);}
function completed(){
 const s={current:createSession()},go=control(s);go('power');go('mount');
 cycle(s,go,120,false);assert.equal(s.current.device.assembly.revision,0);
 cycle(s,go,160,true);return s.current;
}
function mem(){
 const values=new Map();
 return {get length(){return values.size;},key:i=>[...values.keys()][i]??null,
  getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),values};
}

test('frozen detailed asset preserves exact bytes and mechanic landmarks',()=>{
 const html=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
 const bytes=embeddedModel(html);
 assert.equal(bytes.length,MODEL_BYTES);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),MODEL_SHA256);
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 assert.equal(v.getUint32(0,true),0x46546c67);assert.equal(v.getUint32(8,true),MODEL_BYTES);
 const gltf=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+v.getUint32(12,true))));
 const names=new Set(gltf.nodes.map(n=>n.name));for(const name of REQUIRED_NODES)assert.ok(names.has(name),name);
 assert.equal(gltf.nodes.length,151);
 let tris=0,n=0;for(const mesh of gltf.meshes)for(const primitive of mesh.primitives){
  n++;assert.equal(primitive.mode??4,4);tris+=gltf.accessors[primitive.indices??primitive.attributes.POSITION].count/3;
 }
 assert.equal(n,107);assert.equal(tris,48749);
});

test('blocked 120 µm and valid 160 µm pair, ordered revision and exact run recovery',()=>{
 const original=completed(),receipt=assemblyReceipt(original);
 assert.equal(receipt.revision,1);assert.equal(receipt.bonds.length,1);
 assert.equal(receipt.connectivity.measuredElectricalContinuity,false);
 assert.ok(Math.abs(receipt.bonds[0].gapUm-26.10)<1e-8);
 assert.ok(Math.abs(receipt.bonds[0].lengthUm-602.27747)<1e-4);
 const rejected=original.events.find(e=>e.assessment?.issues.includes('COLLISION'));
 assert.ok(rejected);assert.ok(Math.abs(rejected.assessment.gapUm+12.30)<1e-8);
 const recovered=restoreSession(JSON.parse(JSON.stringify(snapshotSession(original))));
 assert.deepEqual(assemblyReceipt(recovered),receipt);
 assert.deepEqual(snapshotSession(recovered),snapshotSession(original));
});

test('interrupted cycle is canceled on reload without fabricated bond',()=>{
 const s={current:createSession()},go=control(s);go('power');go('mount');go('aim',{index:0});go('press');go('release');
 assert.equal(s.current.device.phase,'loop');
 const restored=restoreSession(snapshotSession(s.current));
 assert.equal(restored.device.phase,'reset');assert.equal(restored.device.assembly.pending,null);
 assert.equal(restored.device.assembly.revision,0);assert.equal(restored.events.at(-1).action,'recovery-cancel');
 assert.equal(restored.events.at(-1).revisionAfter,0);
});

test('corrupted operations cannot gain fake connectivity or alias identity',()=>{
 const a=snapshotSession(completed());
 const bad=fn=>{const q=JSON.parse(JSON.stringify(a));fn(q);assert.throws(()=>restoreSession(q));};
 bad(q=>q.sampleId='unrelated');
 bad(q=>q.revision=0);
 bad(q=>q.operations[0].loopHeightUm=120);
 bad(q=>q.orientationWitnesses[0].holderAngleDeg=0);
 bad(q=>q.events.pop());
 bad(q=>q.setup.offset=[null,0]);
 bad(q=>q.events[0].revisionAfter=1);
 const tampered={...a,connectivity:{edges:[{fromPadId:'fake',toPadId:'false'}]}};
 assert.equal(assemblyReceipt(restoreSession(tampered)).connectivity.edges.length,1);
});

test('invalid fine jog/time/index inputs never corrupt stage offset',()=>{
 const s0=state(),s1=run(s0,{type:'power',now:0}).state,s=run(s1,{type:'mount',now:1000}).state;
 for(const a of [{type:'jog',step:[NaN,0]},{type:'jog',step:[0,Infinity]},{type:'aim',index:4},{type:'aim',index:0,now:NaN}]){
  const r=run(s,a);assert.equal(r.ok,false);assert.deepEqual(r.state.offset,s.offset);
 }
});

test('storage failure or stale concurrent write cannot silently replace sample',()=>{
 const storage=mem(),store=createSessionStore(storage),s=completed();
 assert.equal(store.write(s).ok,true);
 const newer=createSession({...createExample(),sampleId:'new-article'});
 assert.equal(store.replace(s,newer).ok,false,'seat remains occupied');
 const current={current:s};control(current)('mount',{},true,100000);
 assert.equal(store.write(current.current).ok,true);
 const old=storage.getItem(STORAGE_KEY),write=storage.setItem;
 storage.setItem=(k,v)=>{if(k.includes('.archive.'))throw Error('archive quota');write(k,v);};
 assert.equal(store.replace(current.current,newer).ok,false);assert.equal(storage.getItem(STORAGE_KEY),old);
 storage.setItem=write;
 assert.equal(store.replace(current.current,newer).ok,true);
 assert.equal(store.archives().length,1);
 assert.deepEqual(assemblyReceipt(restoreSession(store.archive(store.archives()[0].id))),assemblyReceipt(current.current));
 const nextWriter=createSessionStore(storage);assert.equal(nextWriter.write(newer).ok,false,'An older in-memory epoch is not the recovered current run.');assert.equal(nextWriter.write(nextWriter.initial).ok,true);
 storage.setItem(STORAGE_KEY,'corrupt-or-stale');
 assert.equal(nextWriter.write(nextWriter.initial).ok,false);assert.equal(storage.getItem(STORAGE_KEY),'corrupt-or-stale');
});

test('older revision of the same identity is refused even after removing coupon',()=>{
 const storage=mem(),journal=createSessionStore(storage),s={current:completed()};
 control(s)('mount',{},true,100000);assert.equal(journal.write(s.current).ok,true);
 assert.equal(journal.replace(s.current,createSession()).ok,false);
 assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).revision,1);
});

test('all 64 source reticle pad openings reject teaching ribbon, both connector faces',()=>{
 for(const face of ['top','bottom'])for(let channel=1;channel<=64;channel++){
  const r=assess64D(channel,face);assert.equal(r.channel,channel);assert.equal(r.face,face);
  assert.ok(Math.abs(r.openingUm[0]-169.340)<1e-6);assert.ok(Math.abs(r.openingUm[1]-60.963)<1e-6);
  assert.deepEqual(r.footprintUm,[150,127]);assert.equal(r.orientationIndependentFailure,true);
  assert.equal(r.operationQualified,false);assert.equal(r.boardOpeningVerified,false);
  assert.equal(r.allowed,'dry registration only');assert.ok(Number.isInteger(r.connectorPin));
 }
 assert.throws(()=>assess64D(65));assert.throws(()=>assess64D(1,'back'));
});
test('actual GLB hierarchy binds metric stage, specimen, mouse and rotary head without renderer',()=>{
 const html=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
 const bytes=embeddedModel(html),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const doc=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+v.getUint32(12,true))));
 const nodes=doc.nodes.map(n=>{
  const o=new Group();o.name=n.name??'';
  if(n.matrix){new Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);}
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
  return o;
 });
 doc.nodes.forEach((n,i)=>{for(const j of n.children??[])nodes[i].add(nodes[j]);});
 const root=new Group();for(const j of doc.scenes[doc.scene??0].nodes)root.add(nodes[j]);
 const mechanism=bindMechanism(root),parts=mechanism.parts;
 const world=n=>n.getWorldPosition(new Vector3());
 const initial=state(),advance=(s,t)=>{mechanism.advance(s,t);root.updateMatrixWorld(true);};
 advance(initial,0);
 assert.equal(mechanism.actualH,RESET_M);
 const a=world(parts.origin),b=world(parts.tip),m=world(parts.mouse);
 advance({...initial,offset:[7000,-7000]},10000);
 const da=world(parts.origin).sub(a),db=world(parts.tip).sub(b),dm=world(parts.mouse).sub(m);
 assert.ok(Math.abs(da.length()-Math.hypot(.007,.007))<1e-7);
 assert.ok(db.length()<1e-9,'stage motion must not translate the bond head');
 assert.ok(Math.abs(dm.length()/da.length()-6)<1e-6,'modeled nominal Multi Mouse reduction');
 const before=world(parts.origin);
 const searching={...initial,offset:[7000,-7000],phase:'search1'};
 advance(searching,10020);assert.equal(mechanism.motionReady(searching),false);
 advance(searching,12000);assert.equal(mechanism.motionReady(searching),true);
 assert.ok(world(parts.origin).distanceTo(before)<1e-9,'rocking head must not move specimen');
 assert.ok(Math.abs(mechanism.actualH-.00009)<1e-10);
 advance({...searching,phase:'loop',apex:70},14000);assert.ok(Math.abs(mechanism.actualH-(70+LOOP_CLEARANCE_UM)*1e-6)<1e-10);
 advance({...searching,phase:'loop',apex:400},16000);assert.ok(Math.abs(mechanism.actualH-(400+LOOP_CLEARANCE_UM)*1e-6)<1e-10);
});

test('forged phase transition, altered operation, setup and audit result are replay-rejected',()=>{
 const saved=snapshotSession(completed());
 const bad=fn=>{const q=JSON.parse(JSON.stringify(saved));fn(q);assert.throws(()=>restoreSession(q));};
 bad(q=>{q.events[0].phaseAfter='search2';q.events.splice(1,q.events.length-2);q.events[1].index=2;});
 bad(q=>{q.operations[0].loopHeightUm=200;});
 bad(q=>{q.setup.mounted=false;});
 bad(q=>{q.events.find(e=>e.action==='release'&&e.revisionAfter===1).assessment.issues=['COLLISION'];});
 bad(q=>{q.events.find(e=>e.action==='aim').payload.index=1;});
});

test('reserved log capacity allows recovery, cancellation and unmount at limit',()=>{
 const s={current:createSession()},go=control(s);
 for(let i=0;i<MAX_EVENTS-8;i++)go('press',{},false);
 go('power');go('mount');go('aim',{index:0});go('press');
 assert.equal(s.current.device.phase,'search1');assert.equal(s.current.events.length,MAX_EVENTS-4);
 const interrupted=snapshotSession(s.current);
 go('release',{},false);assert.equal(s.current.device.assembly.revision,0);
 go('cancel');go('mount');assert.equal(s.current.device.mounted,false);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(s.current)));
 const recovered={current:restoreSession(interrupted)};
 assert.equal(recovered.current.device.phase,'reset');assert.equal(recovered.current.events.length,MAX_EVENTS-3);
 control(recovered)('mount',{},true,1_000_000);
 assert.equal(recovered.current.device.mounted,false);
});

test('same identity equal/higher raw pad-map fork cannot replace accepted path',()=>{
 const storage=mem(),store=createSessionStore(storage),s={current:completed()};
 control(s)('mount',{},true,100000);assert.equal(store.write(s.current).ok,true);
 for(const revision of [1,2]){
  const fork=createSession({...createExample(),revision,marginUm:10});
  assert.equal(store.replace(s.current,fork).ok,false);
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).revision,1);
 }
 // Exact descendant remains portable and retains the same actual edge.
 const copy=restoreSession(snapshotSession(s.current));assert.equal(store.replace(s.current,copy).ok,true);
 assert.equal(assemblyReceipt(copy).bonds.length,1);
});

test('write refusal does not expose a new accepted bond; active head safely parks',()=>{
 const s={current:createSession()},go=control(s);go('power');go('mount');go('aim',{index:0});go('press');go('release');go('aim',{index:1});go('press');
 assert.equal(s.current.device.phase,'search2');assert.equal(s.current.device.assembly.revision,0);
 let attempted;
 const fake={write:next=>{attempted=next;return {ok:false,notice:'Concurrent write conflict'};}};
 const r=applyDurably(s.current,{type:'release',now:100000,poseReady:true},fake);
 assert.equal(attempted.device.assembly.revision,1,'proposal was computed but not adopted');
 assert.equal(r.ok,false);assert.equal(r.blocked,true);
 assert.equal(r.session.device.assembly.revision,0);assert.equal(r.session.device.phase,'reset');
 assert.equal(r.session.events.at(-1).action,'cancel');
 assert.doesNotThrow(()=>restoreSession(snapshotSession(r.session)));
});

test('a safe epoch after reload continues action replay with reset local clock',()=>{
 const s={current:createSession()},g=control(s);g('power');g('mount');
 const resumed={current:restoreSession(snapshotSession(s.current))};const p=control(resumed);
 p('aim',{index:0},true,10);p('press',{},true,1000);p('release',{},true,1000);
 assert.equal(resumed.current.device.phase,'loop');
 const r=restoreSession(snapshotSession(resumed.current));assert.equal(r.device.phase,'reset');
 assert.equal(r.device.assembly.revision,0);
});

test('a rejected null clock cannot conceal the last finite timestamp',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');
 const a=advanceSession(q.current,{type:'height',value:200,now:NaN});
 assert.equal(a.ok,false);assert.equal(a.session.events.at(-1).payload.now,null);
 const b=advanceSession(a.session,{type:'height',value:200,now:100});
 assert.equal(b.ok,false);assert.equal(b.session,a.session);
 const c=advanceSession(a.session,{type:'height',value:200,now:3000});
 assert.equal(c.ok,true);assert.doesNotThrow(()=>restoreSession(snapshotSession(c.session)));
 // Safe abort after a rejected time retains the actual latest timestamp.
 const u={current:createSession()},g=control(u);g('power');g('mount');g('aim',{index:0});g('press');
 const bad=advanceSession(u.current,{type:'height',value:200,now:NaN});
 const r=applyDurably(bad.session,{type:'release',now:6000},{write:()=>({ok:false,notice:'test write fault'})});
 assert.equal(r.session.device.phase,'reset');
 assert.doesNotThrow(()=>restoreSession(snapshotSession(r.session)));
});

test('replay rejects fabricated events that would consume the parking reserve',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');
 for(let i=0;i<MAX_EVENTS-6;i++)go('trial');
 assert.equal(q.current.events.length,MAX_EVENTS-4);
 const valid=snapshotSession(q.current);
 assert.doesNotThrow(()=>restoreSession(valid));
 const extra=JSON.parse(JSON.stringify(valid.events.at(-1)));
 extra.index++;extra.payload.now+=1000;
 const forged={...valid,events:[...valid.events,extra]};
 assert.throws(()=>restoreSession(forged),/parking reserve/);
 const beyond={...valid,events:[...valid.events,...Array.from({length:4},(_,i)=>({...extra,index:extra.index+i,payload:{...extra.payload,now:extra.payload.now+1000*i}}))]};
 assert.throws(()=>restoreSession(beyond),/parking reserve/);
 go('mount');assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
});

test('station lease permits one cooperating writer, then explicit transfer',async()=>{
 let held=false;
 const locks={request(key,opts,fn){
  assert.equal(key,STORAGE_KEY);assert.deepEqual(opts,{mode:'exclusive',ifAvailable:true});
  if(held)return Promise.resolve(fn(null));
  held=true;return Promise.resolve(fn({name:key})).finally(()=>{held=false;});
 }};
 const no=await acquireEditorLease(undefined);assert.equal(no.held(),false);assert.match(no.notice,/Inspection and export/);
 const unavailable=await acquireEditorLease({request:()=>{throw Error('service not available');}});
 assert.equal(unavailable.held(),false);
 const owner=await acquireEditorLease(locks),other=await acquireEditorLease(locks);
 assert.equal(owner.held(),true);assert.equal(other.held(),false);
 const storage=mem(),s=completed();
 const writer=createSessionStore(storage,STORAGE_KEY,owner.held),reader=createSessionStore(storage,STORAGE_KEY,other.held);
 assert.equal(reader.write(s).ok,false);assert.equal(storage.getItem(STORAGE_KEY),null);
 assert.equal(writer.write(s).ok,true);
 const won=storage.getItem(STORAGE_KEY);
 owner.release();assert.equal(owner.held(),false);await new Promise(r=>setTimeout(r,0));
 assert.equal(writer.write(s).ok,false);
 const successor=await acquireEditorLease(locks);assert.equal(successor.held(),true);
 const journal=createSessionStore(storage,STORAGE_KEY,successor.held);
 assert.equal(journal.initial.device.assembly.revision,1);
 assert.equal(journal.write(journal.initial).ok,true);
 assert.equal(storage.getItem(STORAGE_KEY),won);
 successor.release();
});

test('injected rig shares host primitives, metric drag in rotated parent frame, and owned-only cleanup',async()=>{
 const html=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
 const bytes=embeddedModel(html),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const doc=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+v.getUint32(12,true))));
 const nodes=doc.nodes.map(n=>{
  const o=new Group();o.name=n.name??'';
  if(n.matrix){new Matrix4().fromArray(n.matrix).decompose(o.position,o.quaternion,o.scale);}
  else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
  return o;
 });
 doc.nodes.forEach((n,i)=>{for(const j of n.children??[])nodes[i].add(nodes[j]);});
 const root=new Group();for(const j of doc.scenes[doc.scene??0].nodes)root.add(nodes[j]);

 const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
 const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
 try{
  const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
  const source=await detailedModel(new GLTFLoader(),{fetchAsset:async()=>({ok:true,text:async()=>html})});
  // The inventory print now requires the exact original enclosure material
  // and two packed source triangles, so inject its full real subtree.
  // Temperature_Panel is already its child; do not create a duplicate.
  for(const name of ['Optics_Cluster','Enclosure','Keypad']){const fake=root.getObjectByName(name),parent=fake.parent;fake.removeFromParent();parent.add(requiredSourceNode(source,name));}
 }finally{hooks.deregister();}
 const {Scene,Raycaster,Mesh,BoxGeometry,MeshBasicMaterial}=THost;
 const world=new Scene(),desk=new Group();world.add(desk);desk.add(root);
 desk.position.set(4.1,.9,-5.6);desk.rotation.y=Math.PI/3;root.rotation.y=-Math.PI/9;
 world.updateMatrixWorld(true);
 const native=createNativeRig(THost,root);
 assert.throws(()=>createNativeRig(THost,root),/already has an active/);
 assert.equal(native.root,root);
 assert.ok(native.payload instanceof THost.Group);
 const mm=native.parts.mouse;
 root.updateWorldMatrix(true,true);
 const m=root.worldToLocal(mm.getWorldPosition(new Vector3()));
 // The input rays travel vertically in local instrument coordinates. Host
 // supports desk translation and independent anchor yaw. Both paths must
 // yield identical stage-micrometer deltas and 6:1 modeled reduction.
 const rayAt=(dx,dz)=>{
  const x=m.clone().add(new Vector3(dx,.07,dz)),end=x.clone().add(new Vector3(0,-1,0));
  const start=root.localToWorld(x),direction=root.localToWorld(end).sub(start).normalize();
  return new Raycaster(start,direction);
 };
 const drag=native.beginMouseDrag(rayAt(0,0),[0,0]);assert.ok(drag);
 const button=root.worldToLocal(native.physicalControl('manualZ').getWorldPosition(new Vector3()));
 const thumbRay=dx=>{const v=button.clone().add(new Vector3(dx,.04,0)),end=v.clone().add(new Vector3(0,-1,0));const begin=root.localToWorld(v);return new Raycaster(begin,root.localToWorld(end).sub(begin).normalize());};
 const thumb=native.beginManualDrag(thumbRay(0));assert.ok(thumb);
 assert.equal(native.manualDragDemand(thumbRay(.0144),thumb),.8);assert.equal(native.manualDragDemand(thumbRay(.018),thumb),1);
 assert.equal(native.manualDragDemand(thumbRay(-.01),thumb),0);
 // Independent machine-local coarse drag (1:1) and physical rotary collar
 // plane under nonzero parent/model yaw. Fine mouse must not move.
 const center=root.worldToLocal(native.parts.holder.getWorldPosition(new Vector3()));
 const fixtureRay=(dx,dz,h=.10)=>{const v=center.clone().add(new Vector3(dx,h,dz)),end=v.clone().add(new Vector3(0,-1,0));const begin=root.localToWorld(v);return new Raycaster(begin,root.localToWorld(end).sub(begin).normalize());};
 const coarseStart=native.beginGrossDrag(fixtureRay(.060,0),[0,0]);assert.ok(coarseStart);
 assert.deepEqual(native.grossDragStep(fixtureRay(.070,.005),coarseStart,[0,0]),[10000,-5000]);
 const stopGross=native.grossDragStep(fixtureRay(.14,.08),coarseStart,[0,0]);assert.ok(Math.abs(Math.hypot(...stopGross)-60000)<1e-6);
 const rearStop=native.grossDragStep(fixtureRay(.060,-.060),coarseStart,[0,0],[0,7000]);
 assert.equal(rearStop[1],MAX_REARWARD_OFFSET_UM-7000);
 const turnStart=native.beginRotateDrag(fixtureRay(.057,0),90);assert.ok(turnStart);
 assert.equal(native.rotateDragValue(fixtureRay(0,-.057),turnStart),180);
 assert.equal(native.rotateDragValue(fixtureRay(.057,0),turnStart),90);
 const delta=native.mouseDragStep(rayAt(.0006,-.0012),drag,[0,0]);assert.deepEqual(delta,[100,200]);
 const s0=state(),s1={...s0,offset:delta};native.advance(s0,0);root.updateWorldMatrix(true,true);
 const o0=root.worldToLocal(native.parts.origin.getWorldPosition(new Vector3())),m0=root.worldToLocal(mm.getWorldPosition(new Vector3()));
 native.advance(s1,10000);root.updateWorldMatrix(true,true);
 const o1=root.worldToLocal(native.parts.origin.getWorldPosition(new Vector3())),m1=root.worldToLocal(mm.getWorldPosition(new Vector3()));
 assert.ok(Math.abs((o1.x-o0.x)*1e6-100)<1e-7);
 assert.ok(Math.abs((o1.z-o0.z)*1e6+200)<1e-7);
 assert.ok(Math.abs(m1.distanceTo(m0)/o1.distanceTo(o0)-6)<1e-7);
 const parked=native.beginMouseDrag(rayAt(0,0),[6998.9,-6998.9]);
 const stop=native.mouseDragStep(rayAt(.01,.01),parked,[6998.9,-6998.9]);
 assert.equal(6998.9+stop[0],7000);assert.equal(-6998.9+stop[1],-7000);
 assert.equal(native.mouseDragStep(rayAt(0,0),drag,[NaN,0]),null);
 // Actual analytical accepted payload rendered at physical scale inside
 // the instrument source-node hierarchy without renderer/canvas.
 const c=completed().device;
 native.advance(c,20000);assert.equal(native.payload.parent,native.parts.origin);
 assert.equal(native.lcd.rows().length,LCD_ROWS);assert.ok(native.lcd.rows().every(r=>r.length===LCD_COLUMNS));
 assert.equal(native.lcd.mesh.parent.name,'Digital_Control');
 assert.ok(native.lcd.rows()[2].includes('160'));
 assert.deepEqual(RIGHT_PANEL_ROLES.map(r=>r.type),['unsupported','unsupported','panelReset','areaLight','loadClamp','resetHeight']);
 assert.equal(native.physicalControl('highReset').parent.name,'Temperature_Panel');
 const hi={...c,panel:{...panelOf(c),resetHigh:true,light:true,clampOpen:true,mode:'manual'}};
 native.advance(hi,21000);native.advance(hi,23000);
 assert.ok(Math.abs(native.mechanism.actualH-.0127)<1e-9);
 assert.equal(native.lamp.visible,true);assert.equal(native.lamp.parent.name,'Spotlight');
 assert.equal(native.lamp.target.parent,root,'Optical aim remains fixed to machine, not moving stage');
 assert.match(native.lcd.rows()[0],/MANUAL Z/);assert.match(native.lcd.rows()[3],/HIGH/);
 const low={...c,panel:{...panelOf(c),resetHigh:false,light:false,clampOpen:false,mode:'semi'}};
 native.advance(low,25000);native.advance(low,27000);
 assert.ok(Math.abs(native.mechanism.actualH-.0066)<1e-9);assert.equal(native.lamp.visible,false);
 const key=native.physicalControl('loopPlus'),ky=key.position.y;
 native.pulseSurface({type:'loopDelta',surface:key.name},27010);native.advance(c,27020);
 assert.ok(Math.abs(key.position.y-(ky-.0013))<1e-10);
 native.advance(c,27200);assert.equal(key.position.y,ky);
 assert.equal(native.payload.children.filter(n=>n.material?.metalness===.42).length,5);
 const bounds=new THost.Box3().setFromObject(native.payload);
 assert.ok(bounds.getSize(new Vector3()).length()<.008,'Never magnify physical payload to match old 50× teaching model');
 // Borrowed asset material/geometry stay owned by host; test occlusion
 // using a controlled pair of simple surfaces, separate from actual GLB
 // browser geometry/ray coverage.
 const donor=new Mesh(new BoxGeometry(.03,.02,.03),new MeshBasicMaterial());
 native.parts.power.add(donor);world.updateMatrixWorld(true);
 const p0=donor.getWorldPosition(new Vector3()),cam=p0.clone().add(new Vector3(0,1,0));
 const rr=new Raycaster(cam,p0.clone().sub(cam).normalize());
 assert.equal(native.pick(rr)?.surface,'Power_Rocker');
 const block=new Mesh(new BoxGeometry(.06,.02,.06),new MeshBasicMaterial());block.position.copy(p0).add(new Vector3(0,.15,0));world.add(block);world.updateMatrixWorld(true);
 assert.equal(native.pick(rr,[block]),null);
 // Capture a genuinely non-neutral posed rig before disposal. Rebind the
 // exact same root, not a newly-loaded clone; head/stage/mouse must not
 // accumulate neutral offsets or retain extra payloads/helpers/LCDs.
 const moved={...c,offset:[-345,456],phase:'search1',lastContact:false};
 const pose=rig=>{
  root.updateWorldMatrix(true,true);
  return ['origin','tip','mouse','semi','jaw','spool','power'].map(name=>({
   p:root.worldToLocal(rig.parts[name].getWorldPosition(new Vector3())).toArray(),q:rig.parts[name].quaternion.toArray()}));
 };
 native.advance(moved,29000);native.advance(moved,31000);const wanted=pose(native);
 let disposed=false;donor.geometry.addEventListener('dispose',()=>disposed=true);
 native.dispose();assert.equal(disposed,false);assert.equal(native.payload.parent,null);assert.equal(native.lcd.mesh.parent,null);
 assert.equal(native.pick(rr),null);native.dispose();
 const next=createNativeRig(THost,root);next.advance(moved,0);next.advance(moved,2000);
 const replay=pose(next);
 for(let k=0;k<wanted.length;k++)for(const field of ['p','q'])for(let j=0;j<wanted[k][field].length;j++)
  assert.ok(Math.abs(replay[k][field][j]-wanted[k][field][j])<1e-9,'rebind rig drift '+k+field+j);
 assert.equal(root.getObjectsByProperty('name','08-02 · physical workpiece').length,1);
 assert.equal(root.getObjectsByProperty('name','08-02 · Semi Auto hit tolerance').length,1);
 assert.equal(root.getObjectsByProperty('name','20 × 4 virtual LCD active pixels').length,1);
 assert.throws(()=>createNativeRig(THost,root),/already has an active/);
 desk.scale.x=1.02;assert.throws(()=>validateMetricRoot(root),/unit-scale/);
 assert.throws(()=>next.advance(moved,3000),/unit-scale/);
 desk.scale.x=1;assert.equal(validateMetricRoot(root),true);next.dispose();
 desk.scale.set(-1,1,1);assert.throws(()=>createNativeRig(THost,root),/unit-scale/);
});

test('physical loop keys use their own bounded replayable action, off and in-cycle refused',()=>{
 const q={current:createSession()},go=control(q);
 go('loopDelta',{deltaUm:10},false);assert.equal(q.current.device.apex,160);
 go('power');go('loopDelta',{deltaUm:-10});assert.equal(q.current.device.apex,150);
 go('loopDelta',{deltaUm:10});assert.equal(q.current.device.apex,160);
 go('loopDelta',{deltaUm:100},false);assert.equal(q.current.device.apex,160);
 go('height',{value:70});go('loopDelta',{deltaUm:-10},false);assert.equal(q.current.device.apex,70);
 go('height',{value:400});go('loopDelta',{deltaUm:10},false);assert.equal(q.current.device.apex,400);
 go('height',{value:160});go('mount');go('aim',{index:0});go('press');go('release');
 assert.equal(q.current.device.phase,'loop');const pending=q.current.device.assembly.pending;
 go('loopDelta',{deltaUm:10},false);
 assert.equal(q.current.device.apex,160);assert.equal(q.current.device.assembly.pending,pending);
 const old=go('height',{value:200},false);assert.equal(old.notice,'Finish or cancel the cycle before changing the loop.');
 go('aim',{index:1});go('press');go('release');
 const saved=snapshotSession(q.current),restored=restoreSession(saved);
 assert.equal(assemblyReceipt(restored).bonds[0].loopHeightUm,160);
 assert.deepEqual(assemblyReceipt(restored),assemblyReceipt(q.current));
 assert.ok(saved.events.some(e=>e.action==='loopDelta'&&e.ok&&e.payload.deltaUm===10));
 const bad=JSON.parse(JSON.stringify(saved));bad.events.find(e=>e.action==='loopDelta'&&e.ok).payload.deltaUm=100;
 assert.throws(()=>restoreSession(bad));
});
test('LCD summary has exactly 20 × 4 characters and no invented power/time/force calibration',()=>{
 const s=state();assert.deepEqual(lcdRows(s),Array.from({length:4},()=>Array(21).join(' ')));
 const powered=run(s,{type:'power'}).state,rows=lcdRows(powered);
 assert.equal(rows.length,4);assert.ok(rows.every(r=>r.length===20));assert.match(rows[0],/SIM/);
 assert.match(rows[1],/90 UM/);assert.match(rows[2],/160 UM/);assert.match(rows[3],/RESET/);
 assert.match(lcdRows({...powered,phase:'search2',apex:170})[0],/B2/);
 assert.match(lcdRows({...powered,phase:'search2',apex:170})[2],/170 UM/);
});

test('per-channel Search keys, actual settle guard, and replay without changing pending physical route',()=>{
 const q={current:createSession()},go=control(q);go('power');
 go('channelStep',{delta:1});go('searchDelta',{deltaUm:-5});go('searchDelta',{deltaUm:-5});
 assert.deepEqual(panelOf(q.current.device).searchUm,[90,80]);
 go('channelStep',{delta:-1});go('searchDelta',{deltaUm:5});
 assert.deepEqual(panelOf(q.current.device).searchUm,[95,80]);
 go('mount');go('aim',{index:0});go('press');
 assert.equal(searchHeight(q.current.device),95);
 go('searchDelta',{deltaUm:-5});assert.equal(searchHeight(q.current.device),90);
 go('release',{},false,1);assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.pending,null);
 go('press');go('release');assert.equal(q.current.device.phase,'loop');
 const pending=q.current.device.assembly.pending;
 assert.equal(searchHeight(q.current.device),80);
 go('aim',{index:1});go('press');go('searchDelta',{deltaUm:-5});
 assert.equal(searchHeight(q.current.device),75);assert.equal(q.current.device.assembly.pending,pending);
 go('release');assert.equal(q.current.device.assembly.revision,1);
 assert.equal(assemblyReceipt(q.current).bonds[0].loopHeightUm,160);
 const saved=snapshotSession(q.current),restored=restoreSession(saved);
 assert.deepEqual(panelOf(restored.device).searchUm,[90,75]);
 assert.deepEqual(assemblyReceipt(restored),assemblyReceipt(q.current));
 const bad=JSON.parse(JSON.stringify(saved));bad.setup.panel.searchUm=[100,75];
 assert.throws(()=>restoreSession(bad),/setup does not follow/);
});
test('held search cannot be lowered into an authored nearby keepout',()=>{
 const input={...createExample(),sampleId:'search-height-guard',keepouts:[{id:'close-block',minUm:[40,-20],maxUm:[60,20],topUm:65}]};
 const q={current:createSession(input)},go=control(q);go('power');go('mount');go('aim',{index:0});go('press');
 assert.equal(searchHeight(q.current.device),90);
 go('searchDelta',{deltaUm:-5},false);assert.equal(searchHeight(q.current.device),90);assert.equal(q.current.device.phase,'search1');
 go('cancel');assert.equal(q.current.device.assembly.revision,0);
});
test('Manual selection and wire-loading clamp cannot alias Semi Auto; reset/lighting settings persist',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');go('aim',{index:0});
 go('manualMode');assert.equal(panelOf(q.current.device).mode,'manual');
 assert.equal(go('press',{},false).notice,'Manual Z mode is selected. Use the progressive Manual Z control, not Semi Auto.');
 assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.pending,null);
 go('manualMode');go('loadClamp');assert.equal(panelOf(q.current.device).clampOpen,true);
 go('press',{},false);assert.equal(q.current.device.phase,'reset');go('loadClamp');
 go('resetHeight');assert.equal(resetHeight(q.current.device),12700);
 go('areaLight');assert.equal(panelOf(q.current.device).light,true);
 go('press');go('resetHeight',{},false);assert.equal(resetHeight(q.current.device),12700);
 go('panelReset');assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.revision,0);
 const restored=restoreSession(snapshotSession(q.current));
 assert.equal(resetHeight(restored.device),12700);assert.equal(panelOf(restored.device).light,true);
 assert.equal(panelOf(restored.device).mode,'semi');
});
test('older v2 snapshots without panel survive exact replay, including interrupted second channel',()=>{
 const a=completed(),saved=snapshotSession(a);delete saved.setup.panel;
 assert.deepEqual(assemblyReceipt(restoreSession(saved)),assemblyReceipt(a));
 const q={current:createSession()},go=control(q);go('power');go('mount');go('aim',{index:0});go('press');go('release');go('aim',{index:1});go('press');
 const mid=snapshotSession(q.current);delete mid.setup.panel;
 const recovered=restoreSession(mid);
 assert.equal(recovered.device.phase,'reset');assert.equal(panelOf(recovered.device).channel,0);
 assert.equal(recovered.device.assembly.revision,0);assert.equal(recovered.events.at(-1).action,'recovery-cancel');
});

test('production GLTFLoader validates exact authored LCD name after sanitization',async()=>{
 const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
 // Mirror the browser's absolute vendor module URL while importing the
 // production loader itself, not a substitute loader or parsed-only nodes.
 const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
 try{
  const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
  const html=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
  const scene=await detailedModel(new GLTFLoader(),{fetchAsset:async path=>{
   assert.equal(path,'/equipment-prototypes/08-02/');
   return new Response(html,{status:200});
  }});
  const lcd=requiredSourceNode(scene,'20 x 4 LCD glass');
  assert.equal(lcd.name,'20_x_4_LCD_glass');assert.equal(lcd.userData.name,'20 x 4 LCD glass');
  const native=createNativeRig(THost,scene);const manualNeutral=native.parts.manual.position.x;
  const q={current:createSession()},go=control(q);go('power');go('mount');go('aim',{index:0});go('manualMode');go('manualStart');go('manualMove',{value:1});
  assert.equal(native.manualContactReady(q.current.device),false);
  const bad={...q.current.device,offset:[q.current.device.offset[0]+80,q.current.device.offset[1]]};
  native.advance(bad,0);native.advance(bad,2000);assert.equal(native.manualContactReady(bad),false,'Settled head alone cannot substitute for actual rendered pad alignment');
  native.advance(q.current.device,4000);native.advance(q.current.device,6000);
  assert.equal(native.manualContactReady(q.current.device),true,'Actual loaded tool tip must physically intersect selected first pad before contact');
  go('manualContact',{poseReady:native.manualContactReady(q.current.device)});go('manualRelease');go('aim',{index:1});go('manualStart');go('manualMove',{value:1});
  native.advance(q.current.device,8000);native.advance(q.current.device,10000);
  assert.equal(native.manualContactReady(q.current.device),true,'Actual loaded tool tip must physically intersect selected second pad');
  go('manualContact',{poseReady:native.manualContactReady(q.current.device)});assert.equal(q.current.device.assembly.revision,1);go('manualRelease');
  native.dispose();assert.equal(native.parts.manual.position.x,manualNeutral);
  // Reuse the exact same authored donor for a displaced/rotated fixture.
  const machine=createNativeRig(THost,scene),table=requiredSourceNode(scene,'Floating work table'),base=requiredSourceNode(scene,'Adjustable holder base flange');
  scene.updateMatrixWorld(true);let maxRadius=0;
  machine.parts.holder.traverse(o=>{if(!o.isMesh||o.material?.visible===false)return;const attr=o.geometry.attributes.position,v=new Vector3();for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i);o.localToWorld(v);machine.parts.holder.worldToLocal(v);maxRadius=Math.max(maxRadius,Math.hypot(v.x,v.z));}});
  assert.ok(Math.abs(maxRadius-.0709454)<.00002,'Actual holder includes side-fastener radial overhang');
  const front=requiredSourceNode(scene,'20 x 4 LCD glass');const fbox=new THost.Box3().setFromObject(front);
  assert.ok(fbox.max.z<.046);assert.ok(.164-.044-.071-.046>=.003-1e-9);
  const ts=new THost.Box3().setFromObject(table).getSize(new Vector3()),bs=new THost.Box3().setFromObject(base).getSize(new Vector3());
  assert.ok(Math.abs(ts.x-.215)<.0001&&Math.abs(bs.x-.088)<.0001,'Recovered source support diameters');
  // Inferred collar hit region requires a genuine nearby opaque holder
  // source-witness. Check actual full mesh rays (not substitute groups).
  let positive=0,emptyBlocked=0;const grip=machine.physicalControl('rotateDrag');
  const under=(node,parent)=>{for(let o=node;o;o=o.parent)if(o===parent)return true;return false;};
  for(const [pos,target] of [[[.10,.42,.48],[0,.115,.164]],[[.035,.256,.29],[0,.155,.164]]]){
   const camera=new THost.PerspectiveCamera(42,1.23,.00016,24);camera.position.set(...pos);camera.lookAt(...target);camera.updateMatrixWorld(true);
   const ray=new THost.Raycaster(),bbox=new THost.Box3().setFromObject(grip),corners=[];
   for(const x of [bbox.min.x,bbox.max.x])for(const y of [bbox.min.y,bbox.max.y])for(const z of [bbox.min.z,bbox.max.z])corners.push(new Vector3(x,y,z).project(camera));
   const loX=Math.max(-1,Math.min(...corners.map(v=>v.x))),hiX=Math.min(1,Math.max(...corners.map(v=>v.x))),loY=Math.max(-1,Math.min(...corners.map(v=>v.y))),hiY=Math.min(1,Math.max(...corners.map(v=>v.y)));
   for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
    ray.setFromCamera(new THost.Vector2(loX+(hiX-loX)*i/12,loY+(hiY-loY)*j/12),camera);const hits=ray.intersectObject(scene,true),first=hits[0];
    if(!first||!under(first.object,grip))continue;
    const visible=hits.slice(1).find(h=>h.object.material?.visible!==false),ok=visible&&under(visible.object,machine.parts.holder)&&!under(visible.object,grip)&&visible.distance-first.distance<=.004;
    if(machine.pick(ray)?.surface===grip.name){assert.ok(ok,'Visible collar grip requires near opaque donor witness');positive++;}
    else if(!ok)emptyBlocked++;
   }
  }
  assert.ok(positive>0&&emptyBlocked>0,'Real visible grip and empty-air negative both exercised');
  // Actual source captive screw surface lies above the flange support
  // plane and inside the flange disk at the formerly proposed +60mm X.
  // Do not move the actual model through this counterexample.
  let screwWitness=0;machine.parts.stage.traverse(o=>{if(!o.isMesh||under(o,machine.parts.gross))return;
   const attr=o.geometry.attributes.position,v=new Vector3();for(let i=0;i<attr.count;i++){
    v.fromBufferAttribute(attr,i);o.localToWorld(v);machine.parts.stage.worldToLocal(v);
    if(Math.hypot(v.x-.069,v.z+.021)<.003&&v.y>.0041&&v.y<.009&&Math.hypot(v.x-.060,v.z)<.044)screwWitness++;
   }});
  assert.ok(screwWitness>0,'Real authored protruding captive screw enters formerly proposed +60mm X flange disk');
  let k={current:createSession()},g=control(k);g('power');machine.advance(k.current.device,0);machine.advance(k.current.device,1000);
  g('grossJog',{step:[60000,0],grossPoseReady:true},false);assert.deepEqual(grossOffsetOf(k.current.device),[0,0]);
  g('grossJog',{step:[0,-60000],grossPoseReady:true});machine.advance(k.current.device,2000);machine.advance(k.current.device,4000);scene.updateMatrixWorld(true);
  const bcenter=new THost.Box3().setFromObject(base).getCenter(new Vector3()),tcenter=new THost.Box3().setFromObject(table).getCenter(new Vector3());
  assert.ok(Math.abs(Math.hypot(bcenter.x-tcenter.x,bcenter.z-tcenter.z)-.06)<1e-7);
  assert.ok(Math.hypot(bcenter.x-tcenter.x,bcenter.z-tcenter.z)+bs.x/2<ts.x/2);
  // Return center, move a small coarse offset, rotate physical holder to a
  // diagonal pad pair, and use fine alignment to cancel gross translation.
  g('grossJog',{step:[0,60000],grossPoseReady:true});machine.advance(k.current.device,6000);machine.advance(k.current.device,8000);
  machine.dispose();
  const angled={...createExample(),sampleId:'gross-rotary-contact',pads:[{id:'PAD-A',netId:'SENSE-1',centerUm:[-150,-200,0],sizeUm:[250,250]},{id:'PAD-B',netId:'SENSE-1',centerUm:[350,250,0],sizeUm:[250,250]}],keepouts:[]};
  k={current:createSession(angled)};g=control(k);g('power');g('grossJog',{step:[3000,-1000]});g('mount');
  g('rotate',{value:90-Math.atan2(450,500)*180/Math.PI});assert.ok(Math.abs(feedError(k.current.device))<1e-7);
  g('aim',{index:0});assert.ok(Math.hypot(...totalOffset(k.current.device))<400);g('manualMode');g('manualStart');g('manualMove',{value:1});
  const rotated=createNativeRig(THost,scene);rotated.advance(k.current.device,0);rotated.advance(k.current.device,2000);
  assert.ok(rotated.mechanism.actualH<.000003&&rotated.manualContactReady(k.current.device),'Rotated physical holder + compensated gross must hit actual first pad');
  const holderTurn=rotated.parts.holder.quaternion.angleTo(new THost.Quaternion());assert.ok(holderTurn>.2);
  g('manualContact',{poseReady:rotated.manualContactReady(k.current.device)});g('manualRelease');g('aim',{index:1});g('manualStart');g('manualMove',{value:1});
  rotated.advance(k.current.device,4000);rotated.advance(k.current.device,6000);
  assert.ok(rotated.manualContactReady(k.current.device),'Rotated physical holder + compensated gross must hit actual second pad');
  g('manualContact',{poseReady:true});assert.equal(k.current.device.assembly.revision,1);g('manualRelease');
  const receipt=assemblyReceipt(k.current);assert.deepEqual(assemblyReceipt(restoreSession(snapshotSession(k.current))),receipt);
  rotated.dispose();assert.equal(rotated.parts.gross.position.x,0);assert.equal(rotated.parts.holder.quaternion.angleTo(new THost.Quaternion()),0);
  // Rebinding a validated historical coarse endpoint initializes the
  // pose directly, rather than inventing travel across captive screws.
  const historical={current:createSession()},gh=control(historical);gh('power');gh('grossJog',{step:[50000,-30000],grossPoseReady:true});
  gh('grossJog',{step:[-50000,30000],grossPoseReady:true});gh('grossJog',{step:[10000,44000],grossPoseReady:true});
  const restored=restoreSession(snapshotSession(historical.current)),rebased=createNativeRig(THost,scene);
  rebased.advance(restored.device,0);
  assert.ok(Math.abs(rebased.parts.gross.position.x-.010)<1e-9&&Math.abs(rebased.parts.gross.position.z+.044)<1e-9,'Restored exact endpoint shown immediately, no fictional coarse move');
  rebased.dispose();
  // Same-loaded-rig replacement is a separate hazard: old A and new B
  // are individually reachable, but directly interpolating A->B collides.
  const old={current:createSession({...createExample(),sampleId:'gross-restore-A'})},goA=control(old);
  goA('power');goA('grossJog',{step:[50000,-30000],grossPoseReady:true});
  const fresh={current:createSession({...createExample(),sampleId:'gross-restore-B'})},goB=control(fresh);
  goB('power');goB('grossJog',{step:[10000,44000],grossPoseReady:true});goB('mount');goB('rotate',{value:135});goB('jog',{step:[1200,-3000]});
  assert.ok(grossSweep(grossOffsetOf(old.current.device),grossOffsetOf(fresh.current.device)).obstruction);
  const savedB=restoreSession(snapshotSession(fresh.current)),same=createNativeRig(THost,scene);
  same.restoreParkedPose(old.current.device,0);const storeMemory=mem(),journal=createSessionStore(storeMemory);
  // Establish the distinct historical sample through explicit verified handoff,
  // not the ordinary journal write reserved for the current specimen.
  old.current=restoreSession(snapshotSession(old.current));
  assert.equal(journal.write(old.current).ok,false);assert.equal(journal.replace(journal.initial,old.current).ok,true);const prior=storeMemory.getItem(STORAGE_KEY),write=storeMemory.setItem;
  storeMemory.setItem=(k,v)=>{if(k===STORAGE_KEY)throw Error('active quota fault');write(k,v);};
  assert.equal(journal.replace(old.current,savedB).ok,false);
  assert.equal(storeMemory.getItem(STORAGE_KEY),prior);assert.ok(Math.abs(same.parts.gross.position.x-.050)<1e-9&&Math.abs(same.parts.gross.position.z-.030)<1e-9);
  storeMemory.setItem=write;await new Promise(r=>setTimeout(r,2));
  assert.equal(journal.replace(old.current,savedB).ok,true);
  same.restoreParkedPose(savedB.device,5000);
  for(let frame=0;frame<20;frame++){
   same.advance(savedB.device,5000+(frame+1)*16);assert.ok(Math.abs(same.parts.gross.position.x-.010)<1e-9&&Math.abs(same.parts.gross.position.z+.044)<1e-9);
   assert.ok(Math.abs(same.parts.stage.position.x-.0012)<1e-9&&Math.abs(same.parts.stage.position.z-.167)<1e-8);
   assert.ok(same.cyclePoseReady(savedB.device),'Stored gross/fine/yaw/head restored atomically');
  }
  assert.throws(()=>same.restoreParkedPose({...savedB.device,phase:'search1'},5500),/verified parked/);
  same.dispose();
  const duplicate=lcd.clone();scene.add(duplicate);
  assert.throws(()=>requiredSourceNode(scene,'20 x 4 LCD glass'),/Ambiguous/);
 }finally{hooks.deregister();}
});

test('progressive Manual Z records contact only under continued held demand and actual pose gate; release alone never bonds',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');go('aim',{index:0});go('manualMode');
 go('manualStart');go('manualMove',{value:.6});go('manualRelease');
 assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.pending,null);
 go('manualStart');go('manualMove',{value:.8});
 assert.ok(Math.abs(manualHeight(q.current.device)-90)<1e-8);
 go('manualContact',{poseReady:true},false);assert.equal(q.current.device.phase,'manualApproach1');
 go('manualMove',{value:1});go('manualContact',{poseReady:true},false,1);
 go('manualContact',{poseReady:false},false);
 go('manualContact',{poseReady:true});
 assert.equal(q.current.device.phase,'manualContact1');assert.equal(q.current.device.assembly.revision,0);assert.ok(q.current.device.assembly.pending);
 go('manualMove',{value:.5});go('manualMove',{value:.6},false);
 go('manualRelease');assert.equal(q.current.device.phase,'loop');assert.ok(q.current.device.assembly.pending);
 go('aim',{index:1});go('manualStart');go('manualMove',{value:.7});go('manualRelease');
 assert.equal(q.current.device.phase,'loop');assert.ok(q.current.device.assembly.pending);
 go('manualStart');go('manualMove',{value:1});go('manualContact',{poseReady:true});
 assert.equal(q.current.device.phase,'manualContact2');assert.equal(q.current.device.assembly.revision,1);
 const accepted=assemblyReceipt(q.current);
 go('manualContact',{poseReady:true},false);
 const recovered=restoreSession(snapshotSession(q.current));assert.equal(recovered.device.phase,'reset');
 assert.deepEqual(assemblyReceipt(recovered),accepted);
 go('cancel');assert.equal(q.current.device.phase,'reset');assert.deepEqual(assemblyReceipt(q.current),accepted);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
});
test('negative progressive Manual Z ribbon cannot create an edge; confirmed stitch schedule cannot be misrepresented as execution',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');go('height',{value:120});go('manualMode');
 go('aim',{index:0});go('manualStart');go('manualMove',{value:1});go('manualContact',{poseReady:true});go('manualRelease');
 go('aim',{index:1});go('manualStart');go('manualMove',{value:1});go('manualContact',{poseReady:true},false);
 assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.revision,0);
 go('manualMode');go('stitchRequest',{},false);go('channelStep',{delta:1});go('searchDelta',{deltaUm:-5});
 go('stitchRequest');assert.equal(panelOf(q.current.device).stitchPending,true);assert.equal(panelOf(q.current.device).stitchCount,0);
 go('stitchEscape');assert.equal(panelOf(q.current.device).stitchPending,false);
 for(let i=1;i<=4;i++){go('stitchRequest');go('stitchConfirm');assert.equal(panelOf(q.current.device).stitchCount,i);assert.equal(panelOf(q.current.device).channel,i+1);assert.equal(panelOf(q.current.device).searchUm.at(-1),85);}
 go('stitchRequest',{},false);
 go('press',{},false);go('manualMode');go('manualStart',{},false);
 assert.equal(q.current.device.assembly.revision,0);
 const a=snapshotSession(q.current),restored=restoreSession(a);assert.equal(panelOf(restored.device).stitchCount,4);
 for(let i=4;i>0;i--)go('stitchEscape');
 assert.deepEqual(panelOf(q.current.device).searchUm,[90,85]);assert.equal(panelOf(q.current.device).stitchCount,0);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
});
test('older mode-guard notices are retained exactly in deterministic v2 replay',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');go('manualMode');go('press',{},false);
 const old=snapshotSession(q.current);delete old.setup.manualDemand;delete old.setup.panel.stitchCount;delete old.setup.panel.stitchPending;
 old.events.find(e=>e.action==='manualMode').notice='Manual Z mode selected. Progressive contact is not yet modeled; Semi Auto is disabled.';
 old.events.find(e=>e.action==='press').notice='Manual Z mode is selected. Actual progressive contact is not yet modeled.';
 const recovered=restoreSession(old);assert.equal(panelOf(recovered.device).mode,'manual');assert.equal(recovered.device.assembly.revision,0);
 assert.deepEqual(recovered.events,old.events);
});
test('old exact-touch/nearby clearance is not accepted by stricter authored rotary envelope',()=>{
 const input={...createExample(),sampleId:'search-touch-guard',keepouts:[{id:'close-block',minUm:[40,-20],maxUm:[60,20],topUm:85}]};
 const q={current:createSession(input)},go=control(q);go('power');go('mount');go('aim',{index:0});go('press',{},false);
 assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.revision,0);
});

test('actual authored rotary pivot sweep rejects endpoint-clear approach and its reverse lift',()=>{
 const input={...createExample(),sampleId:'pivot-sweep-qa',keepouts:[{id:'arc-block',minUm:[-210,-30],maxUm:[-110,30],topUm:500}]};
 assert.ok(Math.abs(pivotForwardUm(500)-204.841)<1);assert.equal(pivotForwardUm(0),0);
 const q={current:createSession(input)},go=control(q);go('power');go('mount');go('aim',{index:0});
 const a=sweptPivotObstruction(q.current.device,90,6600),b=sweptPivotObstruction(q.current.device,6600,90);
 assert.equal(a.id,'arc-block');assert.deepEqual(b,a);
 go('press',{},false);assert.equal(q.current.device.phase,'reset');
 go('manualMode');go('manualStart');go('manualMove',{value:.3});go('manualMove',{value:.8},false);
 assert.equal(q.current.device.manualDemand,.3);assert.equal(q.current.device.assembly.pending,null);
 go('manualRelease');assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.revision,0);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
});
test('touchdown sweep from an admitted search rejects before physical contact; no tentative connection',()=>{
 const input={...createExample(),sampleId:'touchdown-barrier',keepouts:[{id:'small-barrier',minUm:[-40,-20],maxUm:[-20,20],topUm:40}]};
 const q={current:createSession(input)},go=control(q);go('power');go('mount');go('aim',{index:0});go('press');
 const r=go('release',{poseReady:true},false);assert.match(r.notice,/rotary touchdown/i);
 assert.equal(q.current.device.phase,'reset');assert.equal(q.current.device.assembly.pending,null);assert.equal(q.current.device.assembly.revision,0);
});
test('low loop stage movement must clear all possible in-flight targets and safe parking corridor',()=>{
 const input={...createExample(),sampleId:'loop-stage-arc',keepouts:[{id:'mid-height',minUm:[220,-30],maxUm:[290,30],topUm:450}]};
 const q={current:createSession(input)},go=control(q);go('power');go('mount');go('aim',{index:0});go('press');go('release');
 assert.equal(q.current.device.phase,'loop');const previous=q.current.device.offset;
 go('aim',{index:1},false);assert.deepEqual(q.current.device.offset,previous);assert.ok(q.current.device.assembly.pending);
 const envelope=extendEnvelope(pointEnvelope(previous),[previous[0],previous[1]-500]);
 assert.ok(sweptPivotObstruction(q.current.device,410,6600,envelope));
 go('cancel');assert.equal(q.current.device.assembly.revision,0);
});
test('new actual stage/head-ready witness blocks an unverified browser lowering or jog',()=>{
 const q={current:createSession()},go=control(q);go('power');go('mount');go('aim',{index:0});
 go('press',{poseReady:false},false);assert.equal(q.current.device.phase,'reset');
 go('press',{poseReady:true});go('jog',{step:[10,0],poseReady:false},false);assert.equal(q.current.device.phase,'search1');go('cancel');
 assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
});
test('old exact-touch save that fails stricter replay is retained byte-exact and explicitly recoverable',()=>{
 const raw=readFileSync(new URL('./fixtures/equipment-08-02-legacy-touch-v2.json',import.meta.url),'utf8'),old=JSON.parse(raw);
 assert.equal(old.sampleId,'old-exact-touch');
 assert.throws(()=>restoreSession(old));
 const storage=mem();storage.setItem(STORAGE_KEY,raw);
 const journal=createSessionStore(storage);
 assert.equal(journal.recoveryBlocked,true);assert.equal(journal.recoveryRaw(),raw);
 assert.match(journal.notice,/Download retained raw save/);assert.equal(journal.write(journal.initial).ok,false);
 assert.equal(storage.getItem(STORAGE_KEY),raw);
});

test('incompatible and unreadable historical archives stay discoverable with exact separately labeled raw bytes',()=>{
 const raw=readFileSync(new URL('./fixtures/equipment-08-02-legacy-touch-v2.json',import.meta.url),'utf8'),storage=mem();
 const oldKey=STORAGE_KEY+'.archive.1700000000000.old-exact-touch.r0',brokenKey=STORAGE_KEY+'.archive.1700000000001.opaque';
 const goodKey=STORAGE_KEY+'.archive.1700000000002.valid.r1',good=JSON.stringify(snapshotSession(completed()));
 storage.setItem(oldKey,raw);storage.setItem(brokenKey,'{historical damaged bytes\n');storage.setItem(goodKey,good);
 const journal=createSessionStore(storage),rows=journal.archives();
 assert.equal(rows.length,3);assert.equal(rows.find(r=>r.id===brokenKey).sampleId,null);
 assert.equal(journal.archiveStatus(oldKey).valid,false);assert.equal(journal.archiveStatus(brokenKey).valid,false);
 assert.match(journal.archiveStatus(oldKey).notice,/Original bytes retained/);
 assert.throws(()=>journal.archive(oldKey));assert.throws(()=>journal.archive(brokenKey));
 assert.equal(journal.archiveRaw(oldKey),raw);assert.equal(journal.archiveRaw(brokenKey),'{historical damaged bytes\n');
 assert.equal(journal.archiveStatus(goodKey).valid,true);assert.equal(journal.archive(goodKey).revision,1);
 assert.equal(journal.archiveRaw(goodKey),good);assert.throws(()=>journal.archiveRaw(STORAGE_KEY));
 assert.equal(storage.getItem(oldKey),raw);assert.equal(storage.getItem(brokenKey),'{historical damaged bytes\n');
});

test('raw recovery preserves normal UTF-8 and arbitrary unpaired UTF-16 code units without replacement',()=>{
 const normal='{"fixture":"é😀"}',valid=encodeRawRecovery('original.json',normal);
 assert.equal(valid.name,'original.json');assert.equal(valid.encoding,'UTF-8');assert.deepEqual(valid.bytes,new TextEncoder().encode(normal));
 const malformed=String.fromCharCode(0xd800,0x61,0x62,0xdc00),raw=encodeRawRecovery('original.json',malformed);
 assert.equal(raw.name,'original.utf16le.bin');assert.equal(raw.type,'application/octet-stream');
 assert.equal(raw.encoding,'UTF-16LE code units (no BOM)');
 assert.deepEqual([...raw.bytes],[0x00,0xd8,0x61,0x00,0x62,0x00,0x00,0xdc]);
 assert.equal(encodeRawRecovery('original.json',String.fromCharCode(0xdc00)).name,'original.utf16le.bin');
 assert.equal(encodeRawRecovery('original.json','').bytes.length,0);
 const storage=mem(),key=STORAGE_KEY+'.archive.1700000000003.unpaired';storage.setItem(key,malformed);
 const journal=createSessionStore(storage);
 assert.equal(journal.archiveStatus(key).valid,false);assert.deepEqual(encodeRawRecovery('archive.json',journal.archiveRaw(key)).bytes,raw.bytes);
 assert.equal(storage.getItem(key),malformed);
});

test('gross support is radial, independent of fine staging, reset-only and durable',()=>{
 const q={current:createSession()},go=control(q);go('grossJog',{step:[1000,0]},false);go('power');
 go('grossJog',{step:[60000,0]},false);go('grossJog',{step:[-60000,0]},false);
 go('grossJog',{step:[0,-60000]});assert.equal(Math.hypot(...grossOffsetOf(q.current.device)),GROSS_SUPPORT_RADIUS_UM);
 go('grossJog',{step:[0,-100]},false);assert.deepEqual(q.current.device.offset,[0,0]);
 go('mount');go('aim',{index:0},false);assert.deepEqual(grossOffsetOf(q.current.device),[0,-60000]);
 go('grossJog',{step:[0,55000]});go('aim',{index:0});
 assert.ok(Math.abs(projected(q.current.device)[0]-q.current.device.assembly.input.pads[0].centerUm[0])<1e-9);
 assert.deepEqual(grossOffsetOf(q.current.device),[0,-5000]);
 go('press');go('grossJog',{step:[1000,0]},false);go('cancel');
 const restored=restoreSession(snapshotSession(q.current));assert.deepEqual(grossOffsetOf(restored.device),[0,-5000]);
 const tampered=snapshotSession(q.current);tampered.setup.grossOffset=[60000,60000];assert.throws(()=>restoreSession(tampered));
 const legacy=snapshotSession(completed());delete legacy.setup.grossOffset;assert.deepEqual(grossOffsetOf(restoreSession(legacy).device),[0,0]);
});

test('separate authored rear cabinet stop covers combined fine+gross and remains reset-safe',()=>{
 const q={current:createSession()},go=control(q);go('power');go('grossJog',{step:[0,MAX_REARWARD_OFFSET_UM]});
 go('grossJog',{step:[0,1]},false);go('mount');go('jog',{step:[0,100]},false);
 go('grossJog',{step:[0,-5000]});go('jog',{step:[0,5000]});
 assert.equal(totalOffset(q.current.device)[1],MAX_REARWARD_OFFSET_UM);
 go('jog',{step:[0,10]},false);
 go('rotate',{value:135});assert.equal(totalOffset(q.current.device)[1],MAX_REARWARD_OFFSET_UM-5000);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(q.current)));
 const bad=snapshotSession(q.current);bad.setup.grossOffset=[0,MAX_REARWARD_OFFSET_UM+1];
 assert.throws(()=>restoreSession(bad));
});

test('source captive screw sweep rejects both X endpoints and clear-endpoint crossing, including in-flight command hull',()=>{
 assert.deepEqual(TABLE_SCREW_CENTERS,[[-69000,21000],[69000,21000]]);
 assert.equal(TABLE_SCREW_EXCLUSION_UM,47250);
 const origin=[0,0],a=[50000,-30000],b=[10000,44000];
 assert.ok(grossSweep(origin,[60000,0]).obstruction);assert.ok(grossSweep(origin,[-60000,0]).obstruction);
 assert.equal(grossSweep(origin,[0,-60000]).obstruction,null);
 assert.equal(grossSweep(origin,a).obstruction,null);assert.equal(grossSweep(origin,b).obstruction,null);
 assert.ok(grossSweep(a,b).obstruction);assert.ok(grossSweep(b,a).obstruction);
 const q={current:createSession()},go=control(q);go('power');
 go('grossJog',{step:a,grossPoseReady:true});go('grossJog',{step:[b[0]-a[0],b[1]-a[1]],grossPoseReady:true},false);
 go('grossJog',{step:a.map(x=>-x),grossPoseReady:true});
 go('grossJog',{step:b,grossPoseReady:false},false); // commanded origin clear, actual body still somewhere in A→origin
 assert.deepEqual(grossOffsetOf(q.current.device),origin);
 go('grossJog',{step:b,grossPoseReady:true});
 const saved=snapshotSession(q.current);assert.equal(saved.events.filter(e=>e.grossSweep).length,3);
 const recovered=restoreSession(saved);assert.deepEqual(grossOffsetOf(recovered.device),b);
 const tampered=JSON.parse(JSON.stringify(saved));tampered.events.find(e=>e.grossSweep).grossSweep.hull=[[60000,0]];
 assert.throws(()=>restoreSession(tampered),/replay differs/);
});
