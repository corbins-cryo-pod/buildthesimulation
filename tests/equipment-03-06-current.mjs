import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import {newSession,step,restore,serialized,DEFAULT_CARRIER,receipt,validateCarrier,safeTerminal,recoveryAction,SOURCE_SHA,MAX_EVENTS,TEACHING_CLEARANCE} from '../public/equipment-prototypes/03-06/current/state.mjs';
import {createSessionStore,STORAGE_KEY} from '../public/equipment-prototypes/03-06/current/session.mjs';
import {loadRig,poseOf,applyPose,mixPose,nodeAction} from '../public/equipment-prototypes/03-06/current/rig.mjs';
const dir=new URL('../public/equipment-prototypes/03-06/current/',import.meta.url);
const get=f=>readFileSync(new URL(f,dir));
const advance=(s,type,arg={})=>{const r=step(s,type==='LOAD'?{type,carrier:DEFAULT_CARRIER,...arg}:{type,...arg});assert.equal(r.accepted,true,r.reason);return r.session};
const path=['VENT','OPEN_LID','LOAD','CLOSE_LID','PUMP','OPEN_GATE','LIFT','EXTEND','LOWER','RETRACT','CLOSE_GATE','OPEN_GATE','EXTEND','LIFT','RETRACT','LOWER','CLOSE_GATE','VENT','OPEN_LID','UNLOAD','CLOSE_LID','PUMP'];
const run=(commands=path,s=newSession('FIJI-TEST'))=>commands.reduce((v,a)=>advance(v,a),s);
test('Source authored donor exact bytes, count, dimensions, and all named joints',async()=>{
 const html=readFileSync(new URL('../public/equipment-prototypes/03-06/index.html',import.meta.url),'utf8');
 const donor=Buffer.from(/globalThis\.BTS_MODEL="data:model\/gltf-binary;base64,([^"]+)"/.exec(html)[1],'base64');
 const bytes=get('instrument.glb');assert.deepEqual(bytes,donor);assert.equal(createHash('sha256').update(bytes).digest('hex'),SOURCE_SHA);assert.equal(bytes.length,2942232);
 const r=await loadRig(T,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 assert.equal(r.nodes.length,32);assert.equal(r.triangles,43712);
 const box=new T.Box3().setFromObject(r.root.getObjectByName('CabinetExterior'));const dim=box.getSize(new T.Vector3()).toArray();
 assert.ok(Math.abs(dim[0]-1.845)<1e-5);assert.ok(Math.abs(dim[1]-1.92)<1e-5);assert.ok(Math.abs(dim[2]-.7155)<1e-5);
 assert.equal(r.lift.parent,r.travel);assert.ok(Math.abs(r.source.x-r.dest.x-.542)<1e-6);
 const gateBox=new T.Box3().setFromObject(r.gate),carrierBox=new T.Box3().setFromObject(r.carrier);
 assert.ok(Math.abs(gateBox.min.y*1e6-TEACHING_CLEARANCE.gateClosedLowerUm)<1);
 assert.ok(Math.abs((carrierBox.max.y-carrierBox.min.y)*1e6-TEACHING_CLEARANCE.carrierHeightUm)<1);
 assert.ok(Math.abs(r.source.y*1e6-TEACHING_CLEARANCE.carrierSeatUm)<1);
 const tamper=bytes.slice();tamper[100]^=1;await assert.rejects(loadRig(T,tamper.buffer.slice(tamper.byteOffset,tamper.byteOffset+tamper.byteLength)),/integrity/);
});
test('Full cold round trip yields six truthful owner changes and unchanged source identity',()=>{
 const s=run();assert.equal(s.events.length,22);assert.ok(safeTerminal(s.state));const r=receipt(s);
 assert.deepEqual(r.custodyChanges.map(e=>[e.from,e.to]),[['none','lock'],['lock','arm'],['arm','reactor'],['reactor','arm'],['arm','lock'],['lock','recovered']]);
 assert.deepEqual(r.carrier,DEFAULT_CARRIER);assert.equal(r.materialRevisionChanged,false);assert.equal(r.operationQualified,false);assert.equal(r.physicalQuest,false);
});
test('Invalid commands refuse without accepting an event or mutating prior state',()=>{
 let s=newSession('FIJI-BLOCK');for(const type of ['LOAD','OPEN_LID','OPEN_GATE','LIFT','EXTEND','PUMP','UNLOAD','START_PROCESS']){const before=serialized(s),r=step(s,{type});assert.equal(r.accepted,false);assert.equal(r.session,s);assert.equal(serialized(s),before)}
 s=run(path.slice(0,3),s);assert.equal(step(s,{type:'OPEN_GATE'}).accepted,false);assert.equal(step(s,{type:'LOAD',carrier:DEFAULT_CARRIER}).accepted,false);
 s=run(['CLOSE_LID','PUMP','OPEN_GATE','LIFT','EXTEND'],s);assert.equal(step(s,{type:'CLOSE_GATE'}).accepted,false);assert.equal(step(s,{type:'VENT'}).accepted,false);
});
test('Empty fork cannot approach occupied seat raised; cold return must recover actual same body',()=>{
 const s=run(path.slice(0,10));assert.equal(s.state.custody,'reactor');
 const raised=advance(s,'LIFT');assert.equal(step(raised,{type:'EXTEND'}).accepted,false);
 const early=run(['VENT','OPEN_LID','LOAD','UNLOAD']);assert.throws(()=>receipt(early),/Round trip/);
 const excess=run(['VENT','OPEN_LID','LOAD','CLOSE_LID','PUMP','OPEN_GATE','LIFT','LOWER','LIFT','EXTEND','LOWER','LIFT','RETRACT','LOWER','CLOSE_GATE','VENT','OPEN_LID','UNLOAD']);
 assert.throws(()=>receipt(excess),/six ordered/);
});
test('Replay exact entire canonical bytes, rejects tampered state, event, order, schema and whitespace',()=>{
 const s=run(),raw=serialized(s);assert.equal(serialized(restore(raw)),raw);
 for(const mutate of [j=>j.state.carrier.witnessRevision++,j=>j.events[5].to.gate='closed',j=>j.events.reverse(),j=>j.sourceSha='0',j=>j.events[1].command.type='EXTEND']){
  const j=JSON.parse(raw);mutate(j);assert.throws(()=>restore(JSON.stringify(j)+'\n'));
 }
 assert.throws(()=>restore(raw+' '),/noncanonical/);
});
test('Only plain primitive command descriptors, deep immutable results and input history',()=>{
 const h={schema:'bts.inert-carrier.v1',carrierId:'C',carrierRevision:0,witnessId:'W',witnessRevision:5,history:[{path:['ok',1]}]};
 const s=run(['VENT','OPEN_LID']);const n=advance(s,'LOAD',{carrier:h});h.history[0].path[0]='tampered';assert.equal(n.state.carrier.history[0].path[0],'ok');
 assert.throws(()=>{n.events.at(-1).command.carrier.history[0].path[1]=99},TypeError);assert.throws(()=>{n.state.carrier.witnessRevision++},TypeError);
 let calls=0;const bad={get type(){calls++;return'LOAD'}};assert.equal(step(s,bad).accepted,false);assert.equal(calls,0);
 const field={...DEFAULT_CARRIER};Object.defineProperty(field,'history',{enumerable:true,get(){calls++;return[]}});assert.throws(()=>validateCarrier(field));assert.equal(calls,0);
 assert.throws(()=>validateCarrier({...DEFAULT_CARRIER,history:[{bad:NaN}]}));assert.throws(()=>validateCarrier({...DEFAULT_CARRIER,unknown:1}));
});
test('New trial preserves old run events and refuses identical run IDs or abandonment',()=>{
 const s=run(),n=advance(s,'NEW_RUN',{runId:'FIJI-NEXT'});assert.equal(n.state.custody,'none');assert.equal(n.events.length,23);assert.equal(n.events[0],s.events[0]);assert.equal(step(n,{type:'NEW_RUN',runId:'FIJI-TEST'}).accepted,false);
 const m=run(path.slice(0,8));assert.equal(step(m,{type:'NEW_RUN',runId:'FIJI-X'}).accepted,false);
 assert.equal(serialized(restore(serialized(n))),serialized(n));
});
test('Reserved journal permits monotonic recovery with reactor carrier isolated behind gate',()=>{
 let s=newSession('FIJI-RESERVE');
 // 456 accepted empty vent/pump events before 11 transfer steps; close gate with carrier at receiver.
 for(let i=0;i<456;i++)s=advance(s,i%2?'PUMP':'VENT');
 s=run(path.slice(0,11),s);assert.equal(s.events.length,467);assert.equal(s.state.custody,'reactor');assert.equal(s.state.gate,'closed');
 s=run(['OPEN_GATE','EXTEND','LIFT','RETRACT','LOWER'],s);assert.equal(s.events.length,472);assert.equal(s.state.custody,'lock');
 assert.equal(step(s,{type:'LIFT'}).accepted,false);
 while(!safeTerminal(s.state)){const a=recoveryAction(s.state);assert.notEqual(a,'EXPORT');s=advance(s,a)}
 assert.equal(s.state.custody,'recovered');assert.ok(s.events.length<MAX_EVENTS);assert.ok(receipt(s));
});
function memory(initial=null){let raw=initial,fail=false;return{getItem:k=>{assert.equal(k,STORAGE_KEY);return raw},setItem(k,v){assert.equal(k,STORAGE_KEY);if(fail)throw Error('quota');raw=v},raw:()=>raw,fail:()=>fail=true,external:v=>raw=v}}
test('Store only writes after source and writer; blocked/fault/peer changes preserve prior evidence',()=>{
 const m=memory(),s=createSessionStore(m);s.read();assert.equal(s.action({type:'VENT'}).accepted,false);s.setWriter(true);assert.equal(s.action({type:'VENT'}).accepted,false);s.setHealthy(true);
 assert.equal(s.action({type:'VENT'}).accepted,true);const saved=m.raw(),before=s.view().session;assert.equal(s.action({type:'EXTEND'}).accepted,false);assert.equal(m.raw(),saved);
 m.fail();assert.equal(s.action({type:'OPEN_LID'}).accepted,false);assert.equal(m.raw(),saved);assert.equal(s.view().session,before);assert.equal(s.view().canWrite,false);
});
test('Asynchronous imports cannot race state, graphics, lease or external storage',async()=>{
 for(const invalidate of [s=>s.setHealthy(false),s=>s.setWriter(false),s=>s.action({type:'VENT'})]){
  const m=memory(),s=createSessionStore(m);s.setWriter(true);s.setHealthy(true);const snap=s.capture();
  let resolve;const p=s.importWithAuthority(snap,()=>new Promise(r=>resolve=r));invalidate(s);const prior=m.raw();resolve(serialized(run()));assert.equal((await p).accepted,false);assert.equal(m.raw(),prior);
 }
 const m=memory(),s=createSessionStore(m);s.setHealthy(true);s.setWriter(true);const snap=s.capture();m.external('outside');assert.equal((await s.importWithAuthority(snap,async()=>serialized(run()))).accepted,false);assert.equal(m.raw(),'outside');
});
test('Malformed raw retained and only explicit source-validated repair replaces bytes',async()=>{
 const raw='{"tampered":true}',m=memory(raw),s=createSessionStore(m);s.setWriter(true);s.setHealthy(true);assert.equal(s.view().canRepair,true);assert.equal(s.view().raw,raw);
 const good=serialized(run());assert.equal((await s.importWithAuthority(s.capture(),async()=>good)).accepted,false);assert.equal(m.raw(),raw);
 assert.equal((await s.importWithAuthority(s.capture(),async()=>good,true)).accepted,true);assert.equal(m.raw(),good);assert.equal(s.view().canWrite,true);
});
test('One carrier mesh follows all saved custody points and source joints; geometry arithmetic is teaching only',async()=>{
 const b=get('instrument.glb'),r=await loadRig(T,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 let s=newSession('FIJI-RIG');const pos=()=>r.carrier.getWorldPosition(new T.Vector3());applyPose(T,r,poseOf(T,r,s.state));assert.ok(pos().distanceTo(r.bench)<1e-6);
 for(const a of path){const before=poseOf(T,r,s.state);s=advance(s,a);const to=poseOf(T,r,s.state);const mid=mixPose(T,before,to,.5,a);assert.ok(mid.body.toArray().every(Number.isFinite));
  applyPose(T,r,to,true);assert.ok(pos().distanceTo(to.body)<1e-6);assert.equal(r.covers.visible,false);
  if(s.state.custody==='reactor')assert.ok(pos().distanceTo(r.dest)<1e-6);if(s.state.custody==='arm')assert.ok(Math.abs(pos().y-r.source.y-.018)<1e-6);
  assert.ok(Math.abs(r.gate.position.y-(s.state.gate==='open'?r.gateY+.08:r.gateY))<1e-9);
 }
 assert.ok(pos().distanceTo(r.bench)<1e-6);assert.equal(TEACHING_CLEARANCE.crossingReserveUm,TEACHING_CLEARANCE.gateClosedLowerUm+TEACHING_CLEARANCE.gateRiseUm-TEACHING_CLEARANCE.carrierSeatUm-TEACHING_CLEARANCE.liftUm-TEACHING_CLEARANCE.carrierHeightUm);
 assert.equal(nodeAction(r.door.children[0].children[0],r.root),null);applyPose(T,r,poseOf(T,r,s.state),false);assert.equal(nodeAction(r.door.children[0].children[0],r.root),'lid');
});
