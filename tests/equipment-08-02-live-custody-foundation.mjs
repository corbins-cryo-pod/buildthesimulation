import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {STORAGE_KEY,STATION_SAVE_SCHEMA,createSessionStore,createSession,restoreSession,snapshotSession,advanceSession,applyDurably,assemblyReceipt} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {exactRawSha256,SEATS,SOURCE_MODEL_SHA256} from '../public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';
import {openProposedCustodyEnvelope,createModeledCustodyCoordinator} from '../public/equipment-prototypes/08-02/current/coupon-custody-envelope.mjs';
import {openStationOwnerReadiness} from '../public/equipment-prototypes/08-02/current/station-custody-opener.mjs';
import {emptyBank,saveSlot,restoreBank} from '../public/equipment-prototypes/08-02/current/program.mjs';
import {LIVE_STATION_SCHEMA,LIVE_JOURNAL_SCHEMA,LIVE_SCOPE,openLiveCustodyEnvelope,proposeLiveCustodyTransition} from '../public/equipment-prototypes/08-02/current/station-custody-live-codec.mjs';
import * as tx from '../public/equipment-prototypes/08-02/current/station-custody-transaction-foundation.mjs';

const locks=globalThis.navigator.locks;
assert.equal(typeof locks.request,'function');
const mounted=readFileSync(new URL('./fixtures/equipment-08-02-stereo-source-envelope.json',import.meta.url),'utf8');
const archive=JSON.parse(mounted),accepted=restoreSession(archive.activeRun),removed=advanceSession(accepted,{type:'mount',now:10000001});
assert.equal(removed.ok,true);assert.deepEqual(assemblyReceipt(removed.session),assemblyReceipt(accepted));
const source={...archive,activeRun:snapshotSession(removed.session)},sourceRaw=JSON.stringify(source,null,2);
const digest=raw=>createHash('sha256').update(Buffer.from(raw,'utf16le')).digest('hex');
const open=raw=>openLiveCustodyEnvelope(raw,digest(raw));
const req=(s,action,actor,extra={})=>({action,actor,expectedRaw:s.raw,expectedRawSha256:s.rawSha256,expectedSequence:s.sequence,expectedOwner:s.owner,
 sampleId:s.source.source.sampleId,sourceRevision:s.source.source.revision,sourceRawSha256:s.source.sourceRawSha256,geometrySha256:s.source.geometrySha256,sourceModelSha256:SOURCE_MODEL_SHA256,...extra});
const next=async(s,action,actor,extra)=>{const q=await proposeLiveCustodyTransition(s,req(s,action,actor,extra));assert.equal(q.ok,true,q.message);return q.state;};
const held=async()=> (await locks.query()).held.filter(x=>x.name===STORAGE_KEY);
const fixture=raw=>tx.createDisposableNodeCustodyFixture(raw??sourceRaw);
function assertions(r){assert.equal(r.durable,false);assert.equal(r.liveMutationAdmitted,false);if(Object.hasOwn(r,'operationQualified'))assert.equal(r.operationQualified,false);}
function denied(r,code){assertions(r);assert.equal(r.ok,false,r.message);if(code)assert.equal(r.code,code);}
async function owner(mem,role='08-02'){const h=mem.open(role),r=await h.ready;assert.equal(r.status,'ready',r.notice);assert.equal(r.nodeLeaseObservedActive,true);
 assert.equal(r.lockOwnershipVerified,false);assert.equal(r.commitAuthority,false);assert.equal(r.fixtureOnly,true);return h;}
async function prep(h,action,role='08-02',extra){const s=h.report().current,r=await h.prepare(req(s,action,role,extra));assert.equal(r.ok,true,r.message??r.code);assertions(r);assert.equal(r.storageWriteAttempts,0);return r.ticket;}
async function actualMove(mem,actor,action){
 const h=await owner(mem,actor);
 try{const before=mem.raw(),stats=mem.stats(),ticket=await prep(h,action,actor);assert.equal(mem.raw(),before);assert.equal(mem.stats().writes,stats.writes);
  const r=h.commit(ticket);assert.equal(r.ok,true,r.code);assertions(r);assert.equal(r.fixtureWriteCommitted,true);assert.equal(r.exactReadback,true);
  assert.equal(r.sceneApplied,false);assert.equal(r.requiresReconciliation,true);assert.equal(r.storageWriteAttempts,1);assert.equal(mem.stats().writes,stats.writes+1);
  assert.equal(mem.raw(),r.state.raw);assert.equal(h.report().current,null);assert.equal(h.report().historical.raw,r.state.raw);assert.equal(h.report().reconciliationRequired,true);assert.equal(h.report().writeOutcome.outcome,'confirmed-fixture-write');assert.equal(h.report().rawFreshnessVerified,false);
  denied(h.commit(ticket),'UNTRUSTED_OR_CONSUMED_TICKET');await h.settled;assert.equal((await held()).length,0);return r.state;
 }finally{h.close();await h.settled;}
}
const clone=x=>JSON.parse(JSON.stringify(x));

test('production mutation unavailable; fixture is Node-test-only private memory, no supplied storage or public writer',async()=>{
 const availability=tx.liveCustodyTransactionAvailability();assert.equal(availability.productionMutationAvailable,false);assert.equal(availability.liveMutationAdmitted,false);
 assert.deepEqual(Object.keys(tx).sort(),['createDisposableNodeCustodyFixture','liveCustodyTransactionAvailability']);
 assert.equal(availability.storageKey,STORAGE_KEY);assert.equal(availability.storageWrites,0);assert.equal(availability.lockOwnershipVerified,false);
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const url=new URL('../public/equipment-prototypes/08-02/current/station-custody-transaction-foundation.mjs',import.meta.url);
 const child=spawnSync(process.execPath,['--input-type=module','-e',
  `import {createDisposableNodeCustodyFixture} from ${JSON.stringify(url.href)};try{await createDisposableNodeCustodyFixture('{}');process.exitCode=1}catch(e){if(!e.message.includes('Node test runner'))process.exitCode=2}`],{env,encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);
 await assert.rejects(tx.createDisposableNodeCustodyFixture({getItem(){throw Error('foreign storage must not be read');},setItem(){throw Error('foreign storage must not be written');}}),/disposable raw string/);
});

test('exact source raw opens without migration; live-format structural one-trip journal differs from modeled-only and old reader fails closed',async()=>{
 assert.equal(createHash('sha256').update(mounted).digest('hex'),'73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16');
 assert.equal(source.activeRun.revision,1);assert.equal(source.activeRun.setup.mounted,false);assert.equal(source.activeRun.events.length,58);
 await assert.rejects(open(mounted),e=>e.code==='NOT_PARKED');await assert.rejects(openLiveCustodyEnvelope(sourceRaw,'0'.repeat(64)),e=>e.code==='STALE_RAW');
 const home=await open(sourceRaw);assertions(home);assert.equal(home.raw,sourceRaw);assert.equal(home.rawSha256,digest(sourceRaw));assert.equal(home.data.schema,STATION_SAVE_SCHEMA);
 assert.equal(home.sequence,0);assert.equal(home.seat,SEATS.home);assert.ok(Object.isFrozen(home.data.activeRun.events));assert.deepEqual(home.data.programBank,archive.programBank);
 const pure=await openProposedCustodyEnvelope(sourceRaw,digest(sourceRaw)),co=createModeledCustodyCoordinator(pure),token=co.acquireModeled('08-02');
 const proposal=await co.prepareModeled(token,{action:'dispatch',actor:'08-02',expectedRaw:pure.raw,expectedSequence:pure.sequence,expectedOwner:pure.owner,sampleId:pure.source.source.sampleId,
  revision:pure.source.source.revision,sourceRawSha256:pure.source.sourceRawSha256,geometrySha256:pure.source.geometrySha256});
 assert.equal(proposal.ok,true);const model=co.simulateCommit(token,proposal.plan,{observedRaw:pure.raw,modeledWriteWouldSucceed:true});assert.equal(model.ok,true);
 await assert.rejects(open(model.state.raw),e=>e.code==='UNSUPPORTED_CUSTODY');
 let s=home;
 for(const [actor,action,seat] of [['08-02','dispatch',SEATS.tray],['12-01','seat',SEATS.stage],['12-01','inspect',SEATS.stage],['12-01','unseat',SEATS.tray],['08-02','return',SEATS.home]]){
  s=await next(s,action,actor);assertions(s);assert.equal(s.seat,seat);assert.equal(s.data.schema,LIVE_STATION_SCHEMA);assert.equal(s.data.custody.schema,LIVE_JOURNAL_SCHEMA);assert.equal(s.data.custody.scope,LIVE_SCOPE);
  assert.equal(s.data.custody.sourceRaw,sourceRaw);assert.equal(s.data.custody.sourceRawSha256,digest(sourceRaw));assert.equal(s.data.custody.geometrySha256,home.source.geometrySha256);
  assert.deepEqual(s.data.activeRun,source.activeRun);assert.deepEqual(s.data.programBank,source.programBank);assert.equal(s.data.custody.events.at(-1).actualInputVerified,false);
  assert.equal(Object.hasOwn(s.data.custody.events.at(-1),'modeledOnly'),false);assert.deepEqual((await open(s.raw)).data,s.data);
 }
 await assert.rejects(openProposedCustodyEnvelope(s.raw,digest(s.raw)),e=>e.code==='INVALID_CUSTODY');
 assert.equal(s.complete,true);assert.equal(s.sourceMutationAdmitted,false);assert.equal(s.sequence,5);assert.equal(s.data.custody.receiver.actualFitVerified,false);
 const reference=s.data.custody.events[2].geometryReference;assert.equal(reference.geometricReferenceOnly,true);assert.equal(reference.opticalImage,null);assert.equal(reference.measuredDimensions,null);assert.equal(reference.measuredContinuity,null);
 denied(await proposeLiveCustodyTransition(s,req(s,'dispatch','08-02')),'INCOMPATIBLE_SEAT');
 denied(await proposeLiveCustodyTransition(s,req(s,'homeSourceSuffix','08-02')),'INCOMPATIBLE_ACTOR');
 let writes=0;const old=createSessionStore({getItem:key=>{assert.equal(key,STORAGE_KEY);return s.raw;},setItem(){writes++;throw Error('not allowed');}});
 assert.equal(old.recoveryBlocked,true);assert.equal(old.programUnavailable,true);assert.equal(old.recoveryRaw(),s.raw);assert.equal(old.isWritable(),false);
 assert.equal(old.write(old.initial).ok,false);assert.equal(old.replace(old.initial,createSession()).ok,false);assert.equal(applyDurably(old.initial,{type:'power',now:1000},old).ok,false);assert.throws(()=>old.programBank());assert.equal(writes,0);
 const existing=openStationOwnerReadiness({storage:{getItem:()=>s.raw,setItem(){writes++;}},locks,lifecycle:new EventTarget()});
 try{const report=await existing.ready;assert.equal(report.status,'retained-unsupported-custody');assert.equal(report.commitAuthority,false);assert.equal(existing.rawSnapshot().raw,s.raw);assert.equal(writes,0);}finally{existing.close();}
});

test('closed chronological format rejects tampered events, pure/unknown scope, raw forks, source/bank changes and invalid requests',async()=>{
 const home=await open(sourceRaw),sent=await next(home,'dispatch','08-02'),seated=await next(sent,'seat','12-01');
 for(const patch of [
  d=>d.custody.scope='pure-replay-only',d=>d.custody.schema='bts.08-02-12-01-custody-journal.v1',
  d=>d.custody.events[0].actor='12-01',d=>d.custody.events[0].actualInputVerified=true,d=>d.custody.events[0].modeledOnly=true,
  d=>d.custody.events[1].sequence=3,d=>d.custody.owner='08-02',d=>d.custody.receiver.seatedInRecord=false,
  d=>d.custody.geometrySha256='0'.repeat(64),d=>d.custody.sourceModelSha256='0'.repeat(64),
  d=>d.custody.sourceRaw+=' ',d=>d.activeRun.setup.mounted=true,d=>d.programBank=emptyBank(),
  d=>d.custody.events.push(clone(d.custody.events[0])),d=>d.custody.extra='fake'
 ]){const q=clone(seated.data);patch(q);await assert.rejects(open(JSON.stringify(q)));}
 const duplicate=sent.raw.replace('"schema":','"schema":"bts.ks4523d.station.v2","schema":');await assert.rejects(open(duplicate),e=>e.code==='INVALID_RAW');
 const before=sent.raw;for(const patch of [{expectedRaw:sent.raw+' '},{expectedRawSha256:'0'.repeat(64)},{expectedSequence:0},{expectedOwner:'08-02'},
  {sampleId:'other'},{sourceRevision:2},{geometrySha256:'0'.repeat(64)},{sourceModelSha256:'0'.repeat(64)},{actor:'08-02'},{modeledCommit:true}])
  denied(await proposeLiveCustodyTransition(sent,req(sent,'seat','12-01',patch)));
 let reads=0;const malicious=req(sent,'seat','12-01');Object.defineProperty(malicious,'action',{get(){reads++;return 'seat';},enumerable:true});
 denied(await proposeLiveCustodyTransition(sent,malicious),'INVALID_REQUEST');assert.equal(reads,0);assert.equal(sent.raw,before);
 denied(await proposeLiveCustodyTransition(clone(sent),req(sent,'seat','12-01')),'UNTRUSTED_STATE');
 const unseated=await next(seated,'unseat','12-01');denied(await proposeLiveCustodyTransition(unseated,req(unseated,'seat','12-01')),'INCOMPATIBLE_SEAT');
 const back=await next(unseated,'return','08-02');assert.equal(back.complete,true);assert.equal(back.sequence,4);assert.equal(back.data.custody.receiver.inspectionSequence,null);
});

test('exact source bank chronology accepts actual durable multislot SAVE/LOAD, rejects historical/future/superseded witnesses',async()=>{
 const slot=archive.programBank.slots[0].slot,config=archive.programBank.slots[0].program,other=slot===3?4:3;
 const mem={raw:mounted,getItem(){return this.raw;},setItem(k,v){assert.equal(k,STORAGE_KEY);this.raw=v;}};
 const journal=createSessionStore(mem);let current=journal.initial,now=10_000_000;
 const go=(type,fields={})=>{const r=applyDurably(current,{type,...fields,now:now+=1000},journal);assert.equal(r.ok,true,r.notice);current=r.session;};
 const key=(key,fields={})=>go('programKey',{key,...fields});
 go('mount');key('load');key('enter');key('save');key('setRaw',{value:other});key('enter');key('load');key('enter');key('save');key('setRaw',{value:slot});key('enter');key('load');key('enter');
 const multi=await open(mem.raw);assert.deepEqual(multi.data.programBank.events.map(e=>[e.index,e.slot,e.priorRevision]),[[1,slot,0],[2,other,0],[3,slot,1]]);
 const trailing=saveSlot(source.programBank,other,config,1,0);await assert.rejects(open(JSON.stringify({...source,programBank:trailing})),e=>e.code==='BANK_CHRONOLOGY');
 function impossible(order){
  let s=restoreSession(archive.activeRun),n=10_000_000,bank=archive.programBank;
  const go=(type,fields={})=>{const r=advanceSession(s,{type,...fields,now:n+=1000});assert.equal(r.ok,true,r.notice);s=r.session;},key=(key,fields={})=>go('programKey',{key,...fields});go('mount');
  if(order==='future'){key('load');key('setRaw',{value:other});go('programLoad',{slot:other,slotRevision:2,config});key('save');key('setRaw',{value:other});go('programSave',{slot:other,slotRevision:2,config});bank=saveSlot(bank,other,config,1,0);}
  else{key('load');go('programLoad',{slot,slotRevision:1,config});key('save');go('programSave',{slot,slotRevision:2,config});bank=saveSlot(bank,slot,config,1,1);key('load');go('programLoad',{slot,slotRevision:1,config});}
  const run=snapshotSession(s);assert.deepEqual(snapshotSession(restoreSession(run)),run);assert.deepEqual(restoreBank(bank),bank);
  return JSON.stringify({schema:STATION_SAVE_SCHEMA,activeRun:run,programBank:bank});
 }
 for(const order of ['future','stale'])await assert.rejects(open(impossible(order)),e=>e.code==='BANK_CHRONOLOGY');
});

test('actual Node callback competing owner and receiver role while source-v1, no auto rearm, explicit fresh acquisition',async()=>{
 const mem=await fixture(),receiver=mem.open('12-01');assert.equal((await receiver.ready).status,'role-read-only');await receiver.settled;assert.equal((await held()).length,0);
 const a=await owner(mem),b=mem.open('08-02');try{
  const second=await b.ready;assert.equal(second.status,'competing-owner');assert.equal(second.nodeLeaseObservedActive,false);assert.equal((await held()).length,1);
  denied(await b.prepare(req(a.report().current,'dispatch','08-02')),'OWNER_OR_RAW_REFUSED');
  assert.equal(a.close(),true);await a.settled;await b.settled;assert.equal((await held()).length,0);
  assert.equal(b.report().nodeLeaseObservedActive,false);assert.equal(b.report().status,'competing-owner');
  const c=await owner(mem);try{assert.equal(c.report().current.raw,sourceRaw);assert.equal(mem.stats().attempts,0);assert.equal(mem.raw(),sourceRaw);}finally{c.close();await c.settled;}
 }finally{a.close();b.close();await a.settled;await b.settled;}
});

test('actual Node fixture one write/readback per lease across distinct role cycle, no scene or source editing authority',async()=>{
 const mem=await fixture();
 const sent=await actualMove(mem,'08-02','dispatch');assert.equal(sent.seat,SEATS.tray);
 const sourceCanAbort=await owner(mem,'08-02');
 try{denied(await sourceCanAbort.prepare(req(sourceCanAbort.report().current,'seat','12-01')),'ROLE_REFUSED');assert.equal(mem.stats().writes,1);}
 finally{sourceCanAbort.close();await sourceCanAbort.settled;}
 const seated=await actualMove(mem,'12-01','seat');assert.equal(seated.seat,SEATS.stage);
 const invalid=mem.open('08-02');assert.equal((await invalid.ready).status,'role-read-only');await invalid.settled;
 const inspected=await actualMove(mem,'12-01','inspect');assert.equal(inspected.data.custody.receiver.inspectionSequence,3);
 const unseated=await actualMove(mem,'12-01','unseat');assert.equal(unseated.seat,SEATS.tray);
 const cannotSeatAgain=mem.open('12-01');assert.equal((await cannotSeatAgain.ready).status,'role-read-only');await cannotSeatAgain.settled;
 const returned=await actualMove(mem,'08-02','return');assert.equal(returned.complete,true);assert.equal(returned.seat,SEATS.home);
 const completed=mem.open('08-02');assert.equal((await completed.ready).status,'role-read-only');await completed.settled;
 assert.equal(mem.stats().writes,5);assert.equal(mem.stats().attempts,5);assert.equal(mem.stats().externalChanges,0);assert.equal((await held()).length,0);
 assert.equal(returned.data.custody.sourceRaw,sourceRaw);assert.deepEqual(returned.data.activeRun,source.activeRun);assert.deepEqual(returned.data.programBank,source.programBank);
 assert.equal((await open(mem.raw())).complete,true);
});

test('quota refusal and read failure before setItem keep exact prior literal; consumed ticket never revives',async()=>{
 const mem=await fixture(),h=await owner(mem),ticket=await prep(h,'dispatch');
 mem.failNextWriteForTest(Error('quota refused'));const r=h.commit(ticket);denied(r,'WRITE_REFUSED');assert.equal(r.priorLiteralRetained,true);assert.equal(r.storageWriteAttempts,1);
 assert.equal(mem.raw(),sourceRaw);assert.equal(mem.stats().attempts,1);assert.equal(mem.stats().writes,0);assert.equal(h.report().writeOutcome.outcome,'refused-prior-retained');assert.equal(h.report().reconciliationRequired,false);denied(h.commit(ticket),'UNTRUSTED_OR_CONSUMED_TICKET');await h.settled;
 const retry=await owner(mem),t=await prep(retry,'dispatch');mem.failNextReadForTest(Error('storage getter fault'));
 denied(retry.commit(t),'OWNER_OR_RAW_REFUSED');await retry.settled;assert.equal(mem.raw(),sourceRaw);assert.equal(mem.stats().attempts,1);assert.equal(mem.stats().writes,0);
 const ok=await actualMove(mem,'08-02','dispatch');assert.equal(ok.sequence,1);assert.equal(mem.stats().attempts,2);assert.equal(mem.stats().writes,1);
});

test('stale literal during async proposal/open, closed early callback and reentrant lifecycle before final compare never write',async()=>{
 const mem=await fixture(),h=await owner(mem),p=h.prepare(req(h.report().current,'dispatch','08-02'));mem.replaceRawForTest(sourceRaw+' ');
 denied(await p,'STALE_OR_RETIRED_PREPARATION');await h.settled;assert.equal(mem.raw(),sourceRaw+' ');assert.equal(mem.stats().attempts,0);
 const during=await fixture();during.beforeNextReadForTest(()=>queueMicrotask(()=>during.replaceRawForTest(sourceRaw+' ')));
 const opening=during.open('08-02'),opened=await opening.ready;assert.equal(opened.status,'stale');assert.equal(opened.current,null);await opening.settled;
 assert.equal(during.raw(),sourceRaw+' ');assert.equal(during.stats().attempts,0);
 const a=mem.open('08-02');assert.equal(a.close(),true);await a.ready;await a.settled;assert.equal(a.report().nodeLeaseObservedActive,false);assert.equal((await held()).length,0);
 const b=await owner(mem),ticket=await prep(b,'dispatch');mem.beforeNextReadForTest(()=>b.close());
 denied(b.commit(ticket),'OWNER_OR_RAW_REFUSED');await b.settled;assert.equal(mem.raw(),sourceRaw+' ');assert.equal(mem.stats().attempts,0);
 const c=await owner(mem),raw=c.report().current.raw;
 let calls=0;const request=new Proxy(req(c.report().current,'dispatch','08-02'),{getOwnPropertyDescriptor(target,k){if(k==='action'){calls++;c.close();}return Reflect.getOwnPropertyDescriptor(target,k);}});
 denied(await c.prepare(request),'STALE_OR_RETIRED_PREPARATION');assert.ok(calls>0);await c.settled;assert.equal(mem.raw(),raw);assert.equal(mem.stats().attempts,0);
});

test('real Node owner final exact literal compare and reentrant/nested ticket consumption enforce one fixture write',async()=>{
 const mem=await fixture(),a=await owner(mem),p=await prep(a,'dispatch'),q=await prep(a,'dispatch');
 let nested;mem.beforeNextReadForTest(()=>{nested=a.commit(q);});
 const r=a.commit(p);assert.equal(r.ok,true,r.code);denied(nested,'REENTRANT_COMMIT');denied(a.commit(q),'UNTRUSTED_OR_CONSUMED_TICKET');await a.settled;
 assert.equal(mem.stats().attempts,1);assert.equal(mem.stats().writes,1);assert.equal(r.sceneApplied,false);assert.equal(r.requiresReconciliation,true);
 const b=await owner(mem,'12-01'),t=await prep(b,'seat','12-01'),current=mem.raw();mem.replaceRawForTest(current+' ');
 denied(b.commit(t),'OWNER_OR_RAW_REFUSED');await b.settled;assert.equal(mem.raw(),current+' ');assert.equal(mem.stats().attempts,1);assert.equal(mem.stats().writes,1);
});

test('write returned but readback fails, external overwrite or reentrant postwrite retirement: freeze, never rollback exact fixture literal',async()=>{
 for(const fault of ['readback','overwrite','close','throw-after-write']){
  const mem=await fixture(),h=await owner(mem),ticket=await prep(h,'dispatch');
  const before=mem.raw();
  mem.afterNextWriteForTest(()=>{
   if(fault==='readback')mem.failNextReadForTest(Error('readback fault'));
   else if(fault==='overwrite')mem.replaceRawForTest(sourceRaw+' ');
   else if(fault==='close')h.close();
   else throw Error('setter threw after side effect in disposable fixture');
  });
  const r=h.commit(ticket);assertions(r);assert.equal(r.storageWriteAttempts,1);assert.equal(r.requiresReconciliation,true);
  assert.equal(r.sceneApplied,false);assert.equal(mem.stats().attempts,1);assert.equal(mem.stats().writes,1);
  if(fault==='close'){assert.equal(r.ok,true);assert.equal(r.fixtureWriteCommitted,true);assert.equal(r.retiredDuringWrite,true);assert.equal(mem.raw(),r.state.raw);}
  else{denied(r,'WRITE_RECONCILIATION_REQUIRED');assert.equal(r.fixtureWriteCommitted,null);assert.equal(r.writeReturned,fault!=='throw-after-write');}
  await h.settled;assert.equal((await held()).length,0);assert.notEqual(mem.raw(),before);assert.equal(h.report().current,null);assert.equal(h.report().reconciliationRequired,true);
  assert.equal(h.report().writeOutcome.outcome,fault==='close'?'confirmed-fixture-write':'unconfirmed-write');assert.equal(h.report().writeOutcome.sceneApplied,false);
  const reopened=await open(mem.raw());assert.equal(reopened.sequence,fault==='overwrite'?0:1);assert.equal(mem.stats().attempts,1);
 }
});

test('actual Node stolen request settlement withdraws fixture permission after loss is known (not noncooperating CAS)',async()=>{
 const mem=await fixture(),h=await owner(mem),ticket=await prep(h,'dispatch');
 let entered,release;const seen=new Promise(r=>{entered=r;}),hold=new Promise(r=>{release=r;});
 const thief=locks.request(STORAGE_KEY,{mode:'exclusive',steal:true},lock=>{assert.equal(lock.name,STORAGE_KEY);entered();return hold;});
 try{
  await seen;await h.settled;assert.equal(h.report().nodeLeaseObservedActive,false);assert.equal(h.report().lockOwnershipVerified,false);
  denied(h.commit(ticket),'OWNER_OR_ROLE_REFUSED');assert.equal(mem.raw(),sourceRaw);assert.equal(mem.stats().attempts,0);
 }finally{release();await thief;h.close();await h.settled;}
 assert.equal((await held()).length,0);
});

test('corrupt or unsupported raw retained exactly, no live v2 writer activated by a serialized record',async()=>{
 for(const raw of ['{bad JSON',mounted,JSON.stringify({schema:LIVE_STATION_SCHEMA,activeRun:source.activeRun,programBank:source.programBank,custody:{scope:'pure-replay-only'}})]){
  const mem=await fixture(raw),h=mem.open('08-02');const r=await h.ready;assert.equal(r.status,'retained-source-refused');assert.equal(r.retainedRaw,raw);assert.equal(r.current,null);
  assert.equal(r.productionMutationAvailable,false);assert.equal(r.liveMutationAdmitted,false);await h.settled;assert.equal(mem.raw(),raw);assert.equal(mem.stats().attempts,0);
 }
});

test('explicit source-role safe early return of dispatched transfer-tray fixture without receiver seat or inspection',async()=>{
 const mem=await fixture(),sent=await actualMove(mem,'08-02','dispatch');assert.equal(sent.seat,SEATS.tray);assert.equal(sent.sequence,1);
 // A receiver may not return as the source role or forge a source owner.
 const receiver=await owner(mem,'12-01');
 try{denied(await receiver.prepare(req(receiver.report().current,'return','08-02')),'ROLE_REFUSED');assert.equal(mem.stats().writes,1);assert.equal(mem.raw(),sent.raw);}
 finally{receiver.close();await receiver.settled;}
 // Real source needs a physically present tray later; this test has no
 // scene, no movement or auto-return. Explicit source fixture action only.
 const returned=await actualMove(mem,'08-02','return');assert.equal(returned.sequence,2);assert.equal(returned.complete,true);assert.equal(returned.seat,SEATS.home);
 assert.deepEqual(returned.data.custody.events.map(e=>e.action),['dispatch','return']);assert.equal(returned.data.custody.receiver.inspectionSequence,null);
 assert.equal(returned.data.custody.receiver.seatedInRecord,false);assert.equal(returned.data.activeRun.setup.mounted,false);assert.equal(returned.data.custody.sourceRaw,sourceRaw);
 assert.deepEqual(returned.data.activeRun,source.activeRun);assert.deepEqual(returned.data.programBank,source.programBank);assert.equal(mem.stats().writes,2);
 assert.equal(returned.sourceMutationAdmitted,false);
 for(const role of ['08-02','12-01']){const closed=mem.open(role);assert.equal((await closed.ready).status,'role-read-only');await closed.settled;}
 assert.equal(mem.stats().attempts,2);assert.equal((await open(mem.raw())).complete,true);assert.equal((await held()).length,0);
});
