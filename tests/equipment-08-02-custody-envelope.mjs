import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createSessionStore,applyDurably,createSession,restoreSession,snapshotSession,assemblyReceipt,advanceSession,STORAGE_KEY,STATION_SAVE_SCHEMA} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {saveSlot,restoreBank} from '../public/equipment-prototypes/08-02/current/program.mjs';
import {exactRawSha256,SEATS} from '../public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';
import {openProposedCustodyEnvelope,createModeledCustodyCoordinator,STATION_CUSTODY_SCHEMA,CUSTODY_JOURNAL_SCHEMA,PURE_SCOPE} from '../public/equipment-prototypes/08-02/current/coupon-custody-envelope.mjs';

// Actual archived software r1, exact prior fixture bytes. All removal,
// subsequent controls and custody movements in these new tests are
// hypothetical pure/model-memory operations, not new browser observations.
const mounted=readFileSync(new URL('./fixtures/equipment-08-02-stereo-source-envelope.json',import.meta.url),'utf8');
const actual=JSON.parse(mounted),accepted=assemblyReceipt(restoreSession(actual.activeRun));
const digest=s=>createHash('sha256').update(Buffer.from(s,'utf16le')).digest('hex');
const open=async(s)=>openProposedCustodyEnvelope(s,digest(s));
const clone=x=>JSON.parse(JSON.stringify(x));
class ModelMemory{
 constructor(raw){this.raw=raw;this.writes=0;}
 getItem(key){assert.equal(key,STORAGE_KEY);return this.raw;}
 setItem(key,value){assert.equal(key,STORAGE_KEY);this.raw=value;this.writes++;}
}
function modeledSource(raw){
 const memory=new ModelMemory(raw),store=createSessionStore(memory);
 let state=store.initial,t=10_000_000;
 return {memory,get current(){return state;},go(type,fields={}){
  const r=applyDurably(state,{type,now:t+=1000,...fields},store);assert.ok(r.ok,r.notice);state=r.session;return r;},
  raw:()=>memory.raw};
}
const local=modeledSource(mounted);local.go('mount');
const sourceRaw=local.raw(),source=JSON.parse(sourceRaw);
assert.deepEqual(assemblyReceipt(local.current),accepted);
const req=(s,action,actor,extra={})=>({action,actor,expectedRaw:s.raw,expectedSequence:s.sequence,expectedOwner:s.owner,
 sampleId:s.source.source.sampleId,revision:s.source.source.revision,sourceRawSha256:s.source.sourceRawSha256,
 geometrySha256:s.source.geometrySha256,...extra});
const obs=(s,modeledWriteWouldSucceed=true)=>({observedRaw:s.raw,modeledWriteWouldSucceed});
const assertModeled=(r)=>{assert.equal(r.scope,PURE_SCOPE);assert.equal(r.durable,false);assert.equal(r.storageWrites,0);};
const refused=(current,r,code)=>{assertModeled(r);assert.equal(r.ok,false);assert.strictEqual(r.state,current);if(code)assert.equal(r.code,code);};
async function move(coordinator,actor,action,extra={}){
 const before=coordinator.current(),token=coordinator.acquireModeled(actor);
 assert.ok(token);const p=await coordinator.prepareModeled(token,req(before,action,actor,extra));
 assertModeled(p);assert.ok(p.ok,p.message);assert.strictEqual(p.state,before);assert.strictEqual(coordinator.current(),before);
 const r=coordinator.simulateCommit(token,p.plan,obs(before));assertModeled(r);assert.ok(r.ok,r.message);
 assert.strictEqual(coordinator.current(),r.state);assert.ok(coordinator.releaseModeled(token));return r.state;
}
async function badPrepare(coordinator,actor,action,patch,code){
 const current=coordinator.current(),token=coordinator.acquireModeled(actor);assert.ok(token);
 const r=await coordinator.prepareModeled(token,{...req(current,action,actor),...patch});refused(current,r,code);
 assert.ok(coordinator.releaseModeled(token));assert.strictEqual(coordinator.current(),current);
}
async function trip(inspect=true){
 const i=await open(sourceRaw),co=createModeledCustodyCoordinator(i);
 await move(co,'08-02','dispatch');await move(co,'12-01','seat');
 if(inspect)await move(co,'12-01','inspect');
 await move(co,'12-01','unseat');await move(co,'08-02','return');return co;
}
test('v1 opens exactly without migration, parked actual source fixture only; old reader fails closed on proposed v2',async()=>{
 assert.equal(createHash('sha256').update(mounted).digest('hex'),'73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16');
 assert.equal(source.activeRun.setup.mounted,false);assert.equal(source.activeRun.revision,1);assert.equal(source.activeRun.events.length,58);
 assert.deepEqual(source.activeRun.events.slice(0,57),actual.activeRun.events);
 assert.deepEqual(source.programBank,actual.programBank);
 await assert.rejects(open(mounted),e=>e.code==='NOT_PARKED');
 await assert.rejects(openProposedCustodyEnvelope(sourceRaw,'0'.repeat(64)),e=>e.code==='STALE_RAW');
 const v1=await open(sourceRaw);assert.equal(v1.raw,sourceRaw);assert.equal(v1.rawSha256,digest(sourceRaw));
 assert.equal(v1.data.schema,STATION_SAVE_SCHEMA);assert.equal(v1.sequence,0);assert.equal(v1.seat,SEATS.home);
 assert.equal(v1.durable,false);assert.equal(v1.storageWrites,0);assert.equal(Object.isFrozen(v1.data.activeRun.events),true);
 const co=createModeledCustodyCoordinator(v1),token=co.acquireModeled('08-02');
 const p=await co.prepareModeled(token,req(v1,'dispatch','08-02'));assert.ok(p.ok,p.message);
 assert.strictEqual(co.current(),v1);assert.equal(co.modeledCommits(),0);
 const refusal=co.simulateCommit(token,p.plan,obs(v1,false));refused(v1,refusal,'MODELED_QUOTA_REFUSED');
 assert.equal(co.current().raw,sourceRaw);assert.equal(co.modeledCommits(),0);
 co.releaseModeled(token);
 const sent=await move(co,'08-02','dispatch');
 assert.equal(sent.data.schema,STATION_CUSTODY_SCHEMA);
 // Exact unchanged old d302 synchronous reader. Unknown proposed envelope
 // is recoverable as raw only; neither ordinary nor explicit replacement,
 // bank or physical action can clear it. Memory is disposable test double.
 const memory=new ModelMemory(sent.raw),old=createSessionStore(memory);
 assert.ok(old.recoveryBlocked);assert.ok(old.programUnavailable);assert.equal(old.recoveryRaw(),sent.raw);
 assert.equal(old.isWritable(),false);assert.equal(old.isCurrent(),false);
 assert.equal(old.write(old.initial).ok,false);assert.equal(old.replace(old.initial,createSession()).ok,false);
 assert.equal(applyDurably(old.initial,{type:'power',now:1000},old).ok,false);
 assert.throws(()=>old.programBank());assert.equal(memory.writes,0);assert.equal(memory.raw,sent.raw);
 const previous=new ModelMemory(sourceRaw),legacy=createSessionStore(previous);
 assert.equal(legacy.recoveryBlocked,false);assert.equal(legacy.isWritable(),true);assert.deepEqual(snapshotSession(legacy.initial),source.activeRun);
 assert.equal(previous.writes,0);assert.equal(previous.raw,sourceRaw);
});
test('one modeled v2 roundtrip replays literal original source and sole active run/bank without actual receiver fit/capture',async()=>{
 const home=await open(sourceRaw),co=createModeledCustodyCoordinator(home);
 const sequence=[['08-02','dispatch',SEATS.tray,'virtual-transfer-tray'],['12-01','seat',SEATS.stage,'12-01'],
  ['12-01','inspect',SEATS.stage,'12-01'],['12-01','unseat',SEATS.tray,'virtual-transfer-tray'],['08-02','return',SEATS.home,'08-02']];
 for(const [i,[actor,action,seat,owner]] of sequence.entries()){
  const s=await move(co,actor,action);assert.equal(s.sequence,i+1);assert.equal(s.seat,seat);assert.equal(s.owner,owner);
  assert.equal(s.complete,action==='return');assert.equal(s.sourceMutationProposable,action==='return');
  assert.equal(s.data.custody.schema,CUSTODY_JOURNAL_SCHEMA);assert.equal(s.data.custody.scope,PURE_SCOPE);
  assert.equal(s.data.custody.sourceRaw,sourceRaw);assert.equal(s.data.custody.sourceRawSha256,digest(sourceRaw));
  assert.equal(s.data.custody.geometrySha256,home.source.geometrySha256);
  assert.deepEqual(s.data.activeRun,source.activeRun);assert.deepEqual(s.data.programBank,source.programBank);
  assert.deepEqual(assemblyReceipt(restoreSession(s.data.activeRun)),accepted);
  assert.equal(s.data.custody.receiver.actualFitVerified,false);assert.equal(s.data.custody.receiver.actualLock,null);
  assert.equal(s.data.custody.receiver.acquired,false);assert.equal(s.data.custody.receiver.proposedSeated,seat===SEATS.stage);
  const replay=await open(s.raw);assert.equal(replay.raw,s.raw);assert.deepEqual(replay.data,s.data);
  assert.equal(replay.owner,owner);assert.equal(replay.sequence,s.sequence);
 }
 assert.equal(co.modeledCommits(),5);
 const end=co.current(),rec=end.data.custody.events[2].inspectionPlan;
 assert.equal(rec.scope,PURE_SCOPE);assert.equal(rec.acquired,false);assert.equal(rec.operationQualified,false);
 assert.equal(rec.modelPadCenterDistanceUm,500);assert.equal(rec.modelLoopApexCenterZUm,160);
 assert.equal(rec.modelMaximumUpperZUm,172.5);assert.ok(Math.abs(rec.modelClearanceUm-26.10)<1e-8);
 for(const k of ['opticalImage','actualLock','measuredDimensions','calibration','measuredContinuity','actualDefects'])assert.equal(rec[k],null);
 assert.equal(home.raw,sourceRaw);assert.equal(home.data.schema,STATION_SAVE_SCHEMA);assert.equal(home.sequence,0);
 await badPrepare(co,'08-02','dispatch',{},'INCOMPATIBLE_SEAT');assert.equal(co.current().raw,end.raw);
});
test('return can skip inspection or cancel stowed trip; no fresh departure or repeat seat consumes the return path',async()=>{
 const co=await trip(false);assert.equal(co.current().sequence,4);assert.equal(co.current().complete,true);
 assert.equal(co.current().data.custody.receiver.inspectionSequence,null);
 const a=createModeledCustodyCoordinator(await open(sourceRaw));await move(a,'08-02','dispatch');
 await move(a,'08-02','return');assert.equal(a.current().sequence,2);assert.ok(a.current().complete);
 const b=createModeledCustodyCoordinator(await open(sourceRaw));await move(b,'08-02','dispatch');await move(b,'12-01','seat');await move(b,'12-01','unseat');
 await badPrepare(b,'12-01','seat',{},'INCOMPATIBLE_SEAT');
 const r=await move(b,'08-02','return');assert.equal(r.sequence,4);assert.ok(r.complete);
});
test('away source and bank frozen, valid receiver role cannot write either; proposed scan/image/lock controls remain unsupported',async()=>{
 const co=createModeledCustodyCoordinator(await open(sourceRaw));
 const sent=await move(co,'08-02','dispatch');
 const revised=modeledSource(sourceRaw);revised.go('mount');
 const edited=JSON.parse(revised.raw());assert.deepEqual(snapshotSession(restoreSession(edited.activeRun)),edited.activeRun);
 await badPrepare(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:revised.raw()},'AWAY_SOURCE_MUTATION');
 const different=JSON.stringify({...sent.data,activeRun:edited.activeRun});await assert.rejects(open(different),e=>e.code==='AWAY_SOURCE_MUTATION');
 const bank=saveSlot(source.programBank,3,source.programBank.slots[0].program,1,0);
 assert.deepEqual(restoreBank(bank),bank);
 await assert.rejects(open(JSON.stringify({...sent.data,programBank:bank})),e=>e.code==='AWAY_SOURCE_MUTATION');
 await badPrepare(co,'08-02','seat',{},'INCOMPATIBLE_ACTOR');
 await badPrepare(co,'12-01','homeSourceSuffix',{sourceSuffixRaw:revised.raw()},'AWAY_SOURCE_MUTATION');
 await move(co,'12-01','seat');
 for(const action of ['scan','lock','programSave','mount','replace','trial'])await badPrepare(co,'12-01',action,{},'INCOMPATIBLE_ACTOR');
 await badPrepare(co,'08-02','return',{},'INCOMPATIBLE_SEAT');
 const inspection=await move(co,'12-01','inspect');await badPrepare(co,'12-01','inspect',{},'INCOMPATIBLE_SEAT');
 assert.deepEqual(inspection.data.activeRun,source.activeRun);assert.deepEqual(inspection.data.programBank,source.programBank);
});
test('after modeled return same exact parked source may append typed controls and matching global bank SAVE, historical custody immutable',async()=>{
 const co=await trip(),home=co.current(),priorCustody=JSON.stringify(home.data.custody);
 const proposed=modeledSource(sourceRaw);proposed.go('mount');
 const newHome=await move(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:proposed.raw()});
 assert.equal(newHome.sequence,5);assert.equal(newHome.data.activeRun.setup.mounted,true);assert.equal(newHome.data.activeRun.revision,1);
 assert.equal(JSON.stringify(newHome.data.custody),priorCustody);assert.deepEqual(newHome.data.programBank,source.programBank);
 proposed.go('programKey',{key:'save'});proposed.go('programKey',{key:'setRaw',value:3});proposed.go('programKey',{key:'enter'});
 const saved=await move(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:proposed.raw()});
 assert.equal(saved.data.programBank.revision,2);assert.equal(saved.data.activeRun.events.at(-1).payload.slotRevision,2);
 assert.equal(JSON.stringify(saved.data.custody),priorCustody);assert.deepEqual(assemblyReceipt(restoreSession(saved.data.activeRun)),accepted);
 const replay=await open(saved.raw);assert.deepEqual(replay.data,saved.data);
 // Independently canonical branch from the old source cannot replace the
 // current same-ID source prefix even if its r1 geometry is still valid.
 const fork=modeledSource(sourceRaw);fork.go('power');
 assert.deepEqual(snapshotSession(restoreSession(JSON.parse(fork.raw()).activeRun)),JSON.parse(fork.raw()).activeRun);
 await badPrepare(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:fork.raw()},'SOURCE_FORK');
 const injected=saveSlot(saved.data.programBank,4,saved.data.programBank.slots[0].program,2,0);
 await badPrepare(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:JSON.stringify({schema:STATION_SAVE_SCHEMA,activeRun:saved.data.activeRun,programBank:injected})},'BANK_FORK');
 await badPrepare(co,'12-01','homeSourceSuffix',{sourceSuffixRaw:proposed.raw()},'AWAY_SOURCE_MUTATION');
 await badPrepare(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:saved.raw},'INVALID_REQUEST');
});
test('modeled one-time plans serialize one actual model snapshot without treating booleans or tokens as real locks',async()=>{
 const initial=await open(sourceRaw),co=createModeledCustodyCoordinator(initial);
 assert.equal(co.acquireModeled('unknown'),null);
 let a=co.acquireModeled('08-02');assert.ok(a);assert.equal(co.acquireModeled('12-01'),null);
 const p=await co.prepareModeled(a,req(initial,'dispatch','08-02')),q=await co.prepareModeled(a,req(initial,'dispatch','08-02'));
 assert.ok(p.ok);assert.ok(q.ok);
 assert.notStrictEqual(p.plan,q.plan);
 const quota=co.simulateCommit(a,p.plan,obs(initial,false));refused(initial,quota,'MODELED_QUOTA_REFUSED');
 refused(initial,co.simulateCommit(a,p.plan,obs(initial)),'MODELED_LEASE_REFUSED');
 const stale=co.simulateCommit(a,q.plan,{observedRaw:initial.raw+' ',modeledWriteWouldSucceed:true});refused(initial,stale,'STALE_RAW');
 refused(initial,co.simulateCommit(a,q.plan,obs(initial)),'MODELED_LEASE_REFUSED');
 const x=await co.prepareModeled(a,req(initial,'dispatch','08-02')),y=await co.prepareModeled(a,req(initial,'dispatch','08-02'));
 assert.ok(x.ok&&y.ok);
 const accepted=co.simulateCommit(a,x.plan,obs(initial));assert.ok(accepted.ok);assertModeled(accepted);
 const sent=co.current();refused(sent,co.simulateCommit(a,y.plan,obs(sent)),'STALE_CUSTODY');
 assert.equal(co.modeledCommits(),1);assert.equal(sent.sequence,1);assert.equal(co.releaseModeled(a),true);
 let r=co.acquireModeled('12-01');
 const pending=co.prepareModeled(r,req(sent,'seat','12-01'));
 assert.ok(co.releaseModeled(r));const fresh=co.acquireModeled('12-01');assert.notStrictEqual(fresh,r);
 refused(sent,await pending,'STALE_CUSTODY');refused(sent,await co.prepareModeled(r,req(sent,'seat','12-01')),'MODELED_LEASE_REFUSED');
 const good=await co.prepareModeled(fresh,req(sent,'seat','12-01'));assert.ok(good.ok);
 refused(sent,co.simulateCommit({...fresh},good.plan,obs(sent)),'MODELED_LEASE_REFUSED');
 refused(sent,co.simulateCommit(fresh,good.plan,obs(sent)),'MODELED_LEASE_REFUSED');
 const final=await co.prepareModeled(fresh,req(sent,'seat','12-01'));assert.ok(final.ok);
 const seated=co.simulateCommit(fresh,final.plan,obs(sent));assert.ok(seated.ok);assertModeled(seated);
 assert.equal(co.modeledCommits(),2);assert.equal(co.current().seat,SEATS.stage);
 // Distinct simulated authorities are not globally synchronized; a legally
 // replayable alternate proposed history isn't proof of durable ownership.
 const other=createModeledCustodyCoordinator(initial);assert.equal(other.current().raw,initial.raw);
 assert.notEqual(other.current().raw,co.current().raw);assert.equal(other.modeledCommits(),0);
});
test('exact raw/sequence/owner/digest/actor guard and inert request shapes refuse foreign or stale plans',async()=>{
 const co=createModeledCustodyCoordinator(await open(sourceRaw)),s=co.current();
 for(const [field,v,code] of [['expectedRaw',s.raw+' ','STALE_RAW'],['expectedSequence',true,'STALE_CUSTODY'],
  ['expectedSequence',1,'STALE_CUSTODY'],['expectedOwner','12-01','STALE_CUSTODY'],['sampleId','foreign','SOURCE_FORK'],
  ['revision',2,'SOURCE_FORK'],['sourceRawSha256','0'.repeat(64),'SOURCE_FORK'],['geometrySha256','0'.repeat(64),'SOURCE_FORK'],
  ['modelFitVerified',true,'INVALID_REQUEST']])
   await badPrepare(co,'08-02','dispatch',{[field]:v},code);
 const t=co.acquireModeled('08-02');let calls=0;
 const request=req(s,'dispatch','08-02');Object.defineProperty(request,'action',{enumerable:true,get(){calls++;return 'dispatch';}});
 refused(s,await co.prepareModeled(t,request),'INVALID_REQUEST');assert.equal(calls,0);
 const another=req(s,'dispatch','08-02');another[Symbol('extra')]=true;refused(s,await co.prepareModeled(t,another),'INVALID_REQUEST');
 refused(s,await co.prepareModeled(t,req(s,'dispatch','12-01')),'MODELED_LEASE_REFUSED');
 assert.equal(co.modeledCommits(),0);assert.equal(co.releaseModeled(t),true);assert.equal(co.current().raw,sourceRaw);
 assert.throws(()=>createModeledCustodyCoordinator(clone(s)),e=>e.code==='UNTRUSTED_STATE');
});
test('strict v2 replay rejects altered original source, scope, seat, owner, geometry, acquired/fit fiction, events and duplicate JSON',async()=>{
 const co=await trip(),s=co.current();
 const changes=[
  x=>x.extra=true,x=>x.schema='bts.ks4523d.station.v99',x=>x.custody.scope='live',
  x=>x.custody.sourceRaw+=' ',x=>x.custody.sourceRawSha256='0'.repeat(64),
  x=>x.custody.geometrySha256='0'.repeat(64),x=>x.custody.sequence=4,
  x=>x.custody.seat=SEATS.stage,x=>x.custody.owner='12-01',x=>x.custody.complete=false,
  x=>x.custody.events[1].actor='08-02',x=>x.custody.events[0].sampleId='new',
  x=>x.custody.events[2].inspectionPlan.acquired=true,x=>x.custody.events[2].inspectionPlan.actualFitVerified=true,
  x=>x.custody.events[2].inspectionPlan.measuredContinuity=0,x=>x.custody.events[2].modeledOnly=false,
  x=>x.custody.receiver.actualLock=true,x=>x.custody.receiver.actualFitVerified=true,
  x=>x.custody.events.push(x.custody.events[4]),x=>x.custody.events.reverse(),
  x=>x.custody.events[1]=null,x=>x.activeRun.operations[0].loopHeightUm=120
 ];
 for(const f of changes){const bad=clone(s.data);f(bad);await assert.rejects(open(JSON.stringify(bad)));}
 await assert.rejects(open(s.raw.replace('"schema":','"schema":"bad", "schema":')),e=>e.code==='INVALID_RAW');
 await assert.rejects(open(s.raw.replace('"schema":','"\\u0073chema":"bad", "schema":')),e=>e.code==='INVALID_RAW');
 assert.equal(await exactRawSha256(s.raw),digest(s.raw));assert.equal((await open(s.raw)).raw,s.raw);
});

test('modeled inert request/storage snapshots fail closed on revoked or reentrant proxies without stale acceptance',async()=>{
 const initial=await open(sourceRaw),co=createModeledCustodyCoordinator(initial);
 let token=co.acquireModeled('08-02'),newToken;
 const revoked=Proxy.revocable(req(initial,'dispatch','08-02'),{});revoked.revoke();
 refused(initial,await co.prepareModeled(token,revoked.proxy),'INVALID_REQUEST');
 const request=new Proxy(req(initial,'dispatch','08-02'),{
  getOwnPropertyDescriptor(target,key){
   if(!newToken){assert.ok(co.releaseModeled(token));newToken=co.acquireModeled('08-02');}
   return Reflect.getOwnPropertyDescriptor(target,key);
  }});
 refused(initial,await co.prepareModeled(token,request),'STALE_CUSTODY');
 token=newToken;const malformed=await co.prepareModeled(token,req(initial,'dispatch','08-02'));assert.ok(malformed.ok);
 const badObservation=Proxy.revocable(obs(initial),{});badObservation.revoke();
 refused(initial,co.simulateCommit(token,malformed.plan,badObservation.proxy),'INVALID_REQUEST');
 refused(initial,co.simulateCommit(token,malformed.plan,obs(initial)),'MODELED_LEASE_REFUSED');
 const first=await co.prepareModeled(token,req(initial,'dispatch','08-02'));
 const second=await co.prepareModeled(token,req(initial,'dispatch','08-02'));
 assert.ok(first.ok&&second.ok);
 let nested=null;
 const observed=new Proxy(obs(initial),{
  getOwnPropertyDescriptor(target,key){
   // An apparently current raw field can be returned *after* the competing
   // modeled commit. The old prepared plan must not overwrite that state.
   if(!nested)nested=co.simulateCommit(token,second.plan,obs(initial));
   const d=Reflect.getOwnPropertyDescriptor(target,key);
   return key==='observedRaw'?{...d,value:co.current().raw}:d;
  }});
 const outer=co.simulateCommit(token,first.plan,observed);
 assert.ok(nested.ok);assertModeled(nested);assert.equal(co.modeledCommits(),1);
 refused(nested.state,outer,'STALE_CUSTODY');assert.strictEqual(co.current(),nested.state);
 refused(nested.state,co.simulateCommit(token,first.plan,obs(nested.state)),'MODELED_LEASE_REFUSED');
});

// Independently replayable portable source events are not sufficient to
// authorize live memory chronology. Reproduce the historical reducer's
// permissive LOAD receipt in a purely hypothetical source suffix.
test('home memory chronology rejects future LOAD and superseded LOAD, but permits exact ordered current-slot history',async()=>{
 const config=source.programBank.slots[0].program,slot=source.programBank.slots[0].slot,otherSlot=slot===3?4:3;
 function historical(order){
  let current=restoreSession(source.activeRun),now=10_000_000,bank=source.programBank;
  function go(type,fields={}){const r=advanceSession(current,{type,now:now+=1000,...fields});assert.ok(r.ok,r.notice);current=r.session;}
  const key=(key,fields={})=>go('programKey',{key,...fields});
  if(order==='future'){
   key('load');key('setRaw',{value:otherSlot});go('programLoad',{slot:otherSlot,slotRevision:2,config});
   key('save');key('setRaw',{value:otherSlot});go('programSave',{slot:otherSlot,slotRevision:2,config});
   bank=saveSlot(bank,otherSlot,config,1,0);
  }else{
   key('load');go('programLoad',{slot,slotRevision:1,config});
   key('save');go('programSave',{slot,slotRevision:2,config});bank=saveSlot(bank,slot,config,1,1);
   key('load');go('programLoad',{slot,slotRevision:1,config});
  }
  const activeRun=snapshotSession(current);
  assert.deepEqual(snapshotSession(restoreSession(activeRun)),activeRun,'Historical portable source replay permits the impossible live order.');
  assert.deepEqual(restoreBank(bank),bank,'Final bank independently replays.');
  return {schema:STATION_SAVE_SCHEMA,activeRun,programBank:bank};
 }
 const co=await trip(),home=co.current();
 for(const order of ['future','stale']){
  const impossible=historical(order),suffix=JSON.stringify(impossible);
  // Neither a modeled source transaction nor a forged serialized v2
  // replay may accept the bank merely because its final history has a match.
  await badPrepare(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:suffix},'BANK_CHRONOLOGY');
  await assert.rejects(open(JSON.stringify({...home.data,activeRun:impossible.activeRun,programBank:impossible.programBank})),e=>e.code==='BANK_CHRONOLOGY');
  assert.strictEqual(co.current(),home);
 }
 const valid=modeledSource(sourceRaw);
 valid.go('programKey',{key:'load'});valid.go('programKey',{key:'enter'});
 valid.go('programKey',{key:'save'});valid.go('programKey',{key:'setRaw',value:otherSlot});valid.go('programKey',{key:'enter'});
 valid.go('programKey',{key:'load'});valid.go('programKey',{key:'enter'});
 valid.go('programKey',{key:'save'});valid.go('programKey',{key:'setRaw',value:slot});valid.go('programKey',{key:'enter'});
 valid.go('programKey',{key:'load'});valid.go('programKey',{key:'enter'});
 const s=await move(co,'08-02','homeSourceSuffix',{sourceSuffixRaw:valid.raw()});
 const newMemory=s.data.activeRun.events.slice(source.activeRun.events.length).filter(e=>['programLoad','programSave'].includes(e.action));
 assert.deepEqual(newMemory.map(e=>[e.action,e.payload.slot,e.payload.slotRevision]),
  [['programLoad',slot,1],['programSave',otherSlot,2],['programLoad',otherSlot,2],['programSave',slot,3],['programLoad',slot,3]]);
 assert.equal(s.data.programBank.revision,3);assert.deepEqual(s.data.custody,home.data.custody);
 assert.deepEqual((await open(s.raw)).data,s.data);
});
