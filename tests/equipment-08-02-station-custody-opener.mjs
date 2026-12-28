import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openStationOwnerReadiness,createStationOwnerScope,OWNER_READINESS_SCOPE} from '../public/equipment-prototypes/08-02/current/station-custody-opener.mjs';
import {createSessionStore,applyDurably,STORAGE_KEY,createSession,advanceSession,snapshotSession,STATION_SAVE_SCHEMA} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {emptyBank,saveSlot,restoreBank} from '../public/equipment-prototypes/08-02/current/program.mjs';
import {openProposedCustodyEnvelope,createModeledCustodyCoordinator} from '../public/equipment-prototypes/08-02/current/coupon-custody-envelope.mjs';

// Node's actual named Web Locks and real SHA-256 when available, but always
// disposable test-double storage and no browser/scene/physical operation.
const actualLocks=globalThis.navigator?.locks;
assert.equal(typeof actualLocks?.request,'function','Expected actual Node Web Locks for this local gate.');
const mounted=readFileSync(new URL('./fixtures/equipment-08-02-stereo-source-envelope.json',import.meta.url),'utf8');
const fixture=JSON.parse(mounted);
const rawSha=raw=>createHash('sha256').update(Buffer.from(raw,'utf16le')).digest('hex');
class Memory {
 constructor(raw){this.raw=raw;this.reads=0;this.writes=0;}
 getItem(key){assert.equal(key,STORAGE_KEY);this.reads++;return this.raw;}
 setItem(key,value){this.writes++;throw Error('The readiness adapter must not attempt a write.');}
}
function actualHandle(memory,rest={}){return openStationOwnerReadiness({storage:memory,locks:actualLocks,lifecycle:new EventTarget(),...rest});}
const currentReadiness=(r)=>{assert.equal(r.scope,OWNER_READINESS_SCOPE);assert.equal(r.storageKey,STORAGE_KEY);assert.equal(r.readOnly,true);assert.equal(r.lockOwnershipVerified,false);assert.equal(r.commitAuthority,false);assert.equal(r.mutationAdmitted,false);assert.equal(r.transferAdmitted,false);assert.equal(r.receiverAdmitted,false);assert.equal(Object.hasOwn(r,'leaseHeld'),false);};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function eventually(check){for(let i=0;i<100;i++){if(await check())return;await sleep(1);}throw Error('Expected local asynchronous transition did not happen.');}
async function held(){const q=await actualLocks.query();return q.held.filter(l=>l.name===STORAGE_KEY);}
async function released(){await eventually(async()=>!(await held()).length);}
function storageEvent(key){const e=new Event('storage');Object.defineProperty(e,'key',{value:key});return e;}
function pagehide(){const e=new Event('pagehide');Object.defineProperty(e,'persisted',{value:true});return e;}

test('actual Node named exclusive lock, exact legacy v1 raw/bank, competing source read-only, no auto-promotion',async()=>{
 const memory=new Memory(mounted),scope=createStationOwnerScope(),source=actualHandle(memory,{scope});
 let other,next;
 try{
  const r=await source.ready;currentReadiness(r);
  assert.equal(r.status,'legacy-source-observed');assert.equal(r.leaseObservedActive,true);assert.equal(r.sourceSnapshotObservedCurrent,true);
  assert.equal(r.rawSha256,rawSha(mounted));assert.equal(r.rawLength,mounted.length);assert.equal(r.storedCanonical,true);
  assert.deepEqual(r.activeRun,fixture.activeRun);assert.deepEqual(r.programBank,fixture.programBank);assert.ok(r.bankStored);
  assert.equal(Object.isFrozen(r.activeRun.events),true);assert.equal(Object.isFrozen(r.programBank.slots),true);
  assert.throws(()=>r.programBank.slots[0].revision=999,TypeError);
  const q=await held();assert.equal(q.length,1);assert.equal(q[0].mode,'exclusive');
  const comparison=source.compareCurrentLiteral(mounted);assert.equal(comparison.literalMatchesObserved,true);assert.equal(comparison.readComparisonOnly,true);
  assert.equal(comparison.mutationAdmitted,false);assert.equal(source.compareCurrentLiteral(mounted+' ').literalMatchesObserved,false);
  assert.equal(source.rawSnapshot().raw,mounted);
  other=actualHandle(memory);const o=await other.ready;currentReadiness(o);
  assert.equal(o.status,'legacy-source-readonly');assert.equal(o.leaseObservedActive,false);assert.deepEqual(o.activeRun,fixture.activeRun);
  assert.equal(other.compareCurrentLiteral(mounted).literalMatchesObserved,false);assert.equal((await held()).length,1);
  assert.ok(source.close());await released();
  assert.equal(other.report().leaseObservedActive,false);assert.equal(other.report().status,'legacy-source-readonly');
  next=actualHandle(memory,{scope});const n=await next.ready;assert.equal(n.leaseObservedActive,true);assert.equal(n.status,'legacy-source-observed');
  assert.equal(memory.writes,0);assert.equal(memory.raw,mounted);assert.equal((await held()).length,1);
  assert.equal(typeof next.write,'undefined');assert.equal(typeof next.commit,'undefined');assert.equal(typeof next.transfer,'undefined');
 }finally{source.close();other?.close();next?.close();await released();}
});

test('rapid known same-scope reopen waits real local lock request settlement; external readonly observer remains readonly',async()=>{
 const memory=new Memory(mounted),scope=createStationOwnerScope();
 const a=actualHandle(memory,{scope});let b,c;
 try{
  assert.equal((await a.ready).leaseObservedActive,true);assert.ok(a.close());
  // Do not wait for the asynchronous actual request Promise here.
  b=actualHandle(memory,{scope});const r=await b.ready;currentReadiness(r);
  assert.equal(r.leaseObservedActive,true);assert.equal(r.status,'legacy-source-observed');
  c=actualHandle(memory);assert.equal((await c.ready).leaseObservedActive,false);
  assert.ok(b.close());await released();assert.equal(c.report().leaseObservedActive,false);assert.equal(memory.writes,0);
 }finally{a.close();b?.close();c?.close();await released();}
});

test('12-01 receiver is never admitted by a legacy source snapshot and releases read-only editor request',async()=>{
 const memory=new Memory(mounted),receiver=actualHandle(memory,{role:'12-01'});let src;
 try{
  const r=await receiver.ready;currentReadiness(r);assert.equal(r.status,'receiver-unavailable');assert.equal(r.leaseObservedActive,false);
  assert.deepEqual(r.activeRun,fixture.activeRun);assert.deepEqual(r.programBank,fixture.programBank);
  assert.equal(receiver.compareCurrentLiteral(mounted).literalMatchesObserved,false);await released();
  src=actualHandle(memory);assert.equal((await src.ready).leaseObservedActive,true);assert.equal(memory.writes,0);
 }finally{receiver.close();src?.close();await released();}
});

test('unknown/live-or-pure station v2 refused with exact retained raw, no active workpiece, old reader still fails closed',async()=>{
 // Build the explicitly pure proposal from the archived fixture in
 // disposable memory. This is not a real unmount or a browser transfer.
 const mem={raw:mounted,getItem(){return this.raw;},setItem(k,v){assert.equal(k,STORAGE_KEY);this.raw=v;}};
 const old=createSessionStore(mem);const r=applyDurably(old.initial,{type:'mount',now:10_000_000},old);assert.ok(r.ok);
 const pure=await openProposedCustodyEnvelope(mem.raw,rawSha(mem.raw)),co=createModeledCustodyCoordinator(pure);
 const token=co.acquireModeled('08-02'),p=await co.prepareModeled(token,{action:'dispatch',actor:'08-02',expectedRaw:pure.raw,expectedSequence:0,expectedOwner:pure.owner,
   sampleId:pure.source.source.sampleId,revision:pure.source.source.revision,sourceRawSha256:pure.source.sourceRawSha256,geometrySha256:pure.source.geometrySha256});
 assert.ok(p.ok);const modeled=co.simulateCommit(token,p.plan,{observedRaw:pure.raw,modeledWriteWouldSucceed:true});assert.ok(modeled.ok);assert.equal(modeled.durable,false);
 const raws=[modeled.state.raw,JSON.stringify({...modeled.state.data,custody:{...modeled.state.data.custody,scope:'future-live-unsupported'}})];
 for(const raw of raws){
  const memory=new Memory(raw),h=actualHandle(memory);try{
   const state=await h.ready;currentReadiness(state);assert.equal(state.status,'retained-unsupported-custody');assert.equal(state.leaseObservedActive,false);
   assert.equal(state.activeRun,null);assert.equal(state.programBank,null);assert.equal(state.rawSha256,rawSha(raw));
   assert.equal(h.rawSnapshot().raw,raw);assert.equal(h.rawSnapshot().historicalOnly,true);assert.equal(h.compareCurrentLiteral(raw).literalMatchesObserved,false);
   const oldRead=createSessionStore(memory);assert.equal(oldRead.recoveryBlocked,true);assert.equal(oldRead.recoveryRaw(),raw);assert.equal(oldRead.write(oldRead.initial).ok,false);
   assert.equal(memory.raw,raw);assert.equal(memory.writes,0);await released();
  }finally{h.close();await released();}
 }
});

test('legacy direct source, interrupted replay, null/corrupt/oversized storage are truthful and never saved by opener',async()=>{
 const direct=JSON.stringify(fixture.activeRun);let a=actualHandle(new Memory(direct));
 try{
  const r=await a.ready;assert.equal(r.status,'legacy-historical');assert.equal(r.historicalOnly,true);
  assert.equal(r.sourceSnapshotObservedCurrent,false);assert.equal(r.leaseObservedActive,false);assert.equal(r.bankStored,false);assert.equal(r.programBank,null);
  assert.equal(r.activeRun,null);assert.deepEqual(r.historicalRun,fixture.activeRun);assert.equal(a.rawSnapshot().raw,direct);
  assert.equal(a.rawSnapshot().historicalOnly,true);assert.equal(a.rawSnapshot().sourceSnapshotObservedCurrent,false);
  assert.equal(a.compareCurrentLiteral(direct).literalMatchesObserved,false);
 }finally{a.close();await released();}
 const noWitness=JSON.stringify(snapshotSession(createSession())),readOnlyMemory=new Memory(noWitness);
 a=actualHandle(readOnlyMemory);try{
  const r=await a.ready;assert.equal(r.status,'legacy-source-observed');assert.equal(r.bankStored,false);assert.equal(r.programBank,null);
  assert.equal(r.leaseObservedActive,true);assert.equal(a.compareCurrentLiteral(noWitness).literalMatchesObserved,true);assert.equal(readOnlyMemory.writes,0);
 }finally{a.close();await released();}
 let current=createSession(),t=0;
 for(const [type,extra] of [['power',{}],['mount',{}],['aim',{index:0}],['press',{}]]){const r=advanceSession(current,{type,...extra,now:t+=1000});assert.ok(r.ok);current=r.session;}
 const interrupted=JSON.stringify(snapshotSession(current)),memory=new Memory(interrupted);a=actualHandle(memory);
 try{
  const r=await a.ready;assert.equal(r.status,'legacy-source-observed');assert.equal(r.storedCanonical,false);
  assert.equal(r.activeRun.setup.phase,'reset');assert.equal(r.activeRun.events.at(-1).action,'recovery-cancel');
  assert.equal(historicalPhase(interrupted),'search1');assert.equal(memory.raw,interrupted);assert.equal(memory.writes,0);
 }finally{a.close();await released();}
 function historicalPhase(raw){return JSON.parse(raw).setup.phase;}
 for(const [raw,status] of [[null,'legacy-empty'],['','retained-raw'],['bad\uD800JSON','retained-raw'],[mounted.replace('"schema":','"schema":"wrong", "schema":'),'retained-raw'],['x'.repeat(6_000_001),'retained-raw']]){
  const mem=new Memory(raw),h=actualHandle(mem);try{
   const r=await h.ready;currentReadiness(r);assert.equal(r.status,status);assert.equal(r.activeRun,null);assert.equal(r.programBank,null);
   assert.equal(r.leaseObservedActive,false);assert.equal(h.rawSnapshot().raw,raw);assert.equal(mem.writes,0);assert.equal(h.compareCurrentLiteral(raw).literalMatchesObserved,false);
   if(raw==='bad\uD800JSON')assert.equal(r.rawSha256,rawSha(raw));
  }finally{h.close();await released();}
 }
});

test('storage read failure and absent or failing lock service separate unavailable from readonly verified data',async()=>{
 const unavailable={getItem(){throw Error('storage denied');},setItem(){throw Error('unexpected write');}};
 let h=actualHandle(unavailable);
 try{const r=await h.ready;currentReadiness(r);assert.equal(r.status,'storage-unavailable');assert.equal(r.activeRun,null);assert.equal(r.leaseObservedActive,false);await released();}finally{h.close();await released();}
 for(const locks of [null,{request(){throw Error('lock service unavailable');}},{get request(){throw Error('denied getter');}}]){
  const mem=new Memory(mounted);h=openStationOwnerReadiness({storage:mem,locks,lifecycle:new EventTarget()});
  try{
   const r=await h.ready;currentReadiness(r);assert.equal(r.status,'legacy-source-readonly');assert.equal(r.leaseObservedActive,false);
   assert.deepEqual(r.activeRun,fixture.activeRun);assert.equal(h.compareCurrentLiteral(mounted).literalMatchesObserved,false);assert.equal(mem.writes,0);
  }finally{h.close();}
 }
});

test('literal raw change, even semantically equivalent whitespace, retires live source and readonly observer',async()=>{
 const mem=new Memory(mounted),events=new EventTarget(),src=actualHandle(mem,{lifecycle:events});let observer;
 try{
  assert.equal((await src.ready).leaseObservedActive,true);observer=actualHandle(mem);
  assert.equal((await observer.ready).status,'legacy-source-readonly');
  events.dispatchEvent(storageEvent('unrelated'));assert.equal(src.report().leaseObservedActive,true);
  mem.raw=mounted+' ';events.dispatchEvent(storageEvent(STORAGE_KEY));
  const r=src.report();assert.equal(r.status,'stale');assert.equal(r.leaseObservedActive,false);assert.equal(r.activeRun,null);assert.equal(r.programBank,null);
  assert.equal(src.compareCurrentLiteral(mounted).literalMatchesObserved,false);assert.equal(src.rawSnapshot().raw,mounted);assert.equal(src.rawSnapshot().historicalOnly,true);
  const o=observer.report();assert.equal(o.status,'stale');assert.equal(o.activeRun,null);assert.equal(o.leaseObservedActive,false);
  assert.equal(mem.writes,0);assert.equal(mem.raw,mounted+' ');await released();
 }finally{src.close();observer?.close();await released();}
});

test('async SHA-256 rechecks literal bytes and abort/pagehide before adoption, no stale late source activation',async()=>{
 const original=globalThis.crypto,descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 async function run(kind){
  let entered,unblock;const started=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>unblock=resolve);
  Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{async digest(...args){entered();await gate;return original.subtle.digest(...args);}}}});
  const mem=new Memory(mounted),events=new EventTarget(),signal=new AbortController(),h=actualHandle(mem,{lifecycle:events,signal:signal.signal});
  try{
   await started;assert.equal(h.report().status,'opening');assert.equal(h.compareCurrentLiteral(mounted).literalMatchesObserved,false);
   if(kind==='raw'){mem.raw=mounted+' ';unblock();}
   if(kind==='abort'){signal.abort();assert.equal((await h.ready).status,'closed');unblock();}
   if(kind==='pagehide'){events.dispatchEvent(pagehide());assert.equal((await h.ready).status,'closed');events.dispatchEvent(new Event('pageshow'));unblock();}
   const final=await h.ready;assert.equal(final.status,kind==='raw'?'stale':'closed');assert.equal(final.activeRun,null);assert.equal(final.programBank,null);
   assert.equal(final.leaseObservedActive,false);assert.equal(h.rawSnapshot().raw,mounted);assert.equal(mem.writes,0);
   await released();await sleep(5);
   assert.equal(h.report().status,final.status);assert.equal(h.report().rawSha256,null);assert.equal(h.report().activeRun,null);assert.equal(h.report().leaseObservedActive,false);
  }finally{unblock();h.close();await released();Object.defineProperty(globalThis,'crypto',descriptor);}
 }
 for(const kind of ['raw','abort','pagehide'])await run(kind);
});

test('modeled pagehide event releases verified source lock; persisted pageshow cannot reactivate, explicit new open can own newest bytes',async()=>{
 const mem=new Memory(mounted),events=new EventTarget(),scope=createStationOwnerScope(),a=actualHandle(mem,{scope,lifecycle:events});let b;
 try{
  assert.equal((await a.ready).leaseObservedActive,true);events.dispatchEvent(pagehide());assert.equal(a.report().status,'closed');assert.equal(a.report().leaseObservedActive,false);
  events.dispatchEvent(new Event('pageshow'));assert.equal(a.report().status,'closed');assert.equal(a.compareCurrentLiteral(mounted).literalMatchesObserved,false);
  mem.raw=JSON.stringify({...fixture,programBank:fixture.programBank});
  b=actualHandle(mem,{scope});const r=await b.ready;assert.equal(r.leaseObservedActive,true);assert.equal(r.status,'legacy-source-observed');
  assert.equal(b.rawSnapshot().raw,mem.raw);assert.equal(a.rawSnapshot().raw,mounted);
  assert.equal(mem.writes,0);
 }finally{a.close();b?.close();await released();}
});

// Deterministic local delayed service only tests canceled request ordering.
// It is not actual browser WebLocks evidence (actual Node service tested above).
class DelayedRequestService{
 constructor(){this.requests=[];}
 request(name,options,callback){
  assert.equal(name,STORAGE_KEY);assert.deepEqual(options,{mode:'exclusive',ifAvailable:true});
  let first;const result=new Promise(resolve=>{first=resolve;});
  this.requests.push({start:async(lock={})=>{const held=callback(lock);await held;first();},result});return result;
 }
}
test('early pagehide retires in-flight local request and waits actual request-promise settlement before same-scope successor',async()=>{
 const mem=new Memory(mounted),locks=new DelayedRequestService(),scope=createStationOwnerScope(),events=new EventTarget();
 const a=openStationOwnerReadiness({storage:mem,locks,scope,lifecycle:events});let b;
 try{
  await eventually(()=>locks.requests.length===1);events.dispatchEvent(pagehide());
  const closed=await a.ready;assert.equal(closed.status,'closed');assert.equal(mem.reads,0);
  b=openStationOwnerReadiness({storage:mem,locks,scope,lifecycle:new EventTarget()});
  await sleep(5);assert.equal(locks.requests.length,1);
  await locks.requests[0].start();await locks.requests[0].result;await eventually(()=>locks.requests.length===2);
  const next=locks.requests[1].start();const r=await b.ready;assert.equal(r.leaseObservedActive,true);assert.equal(r.status,'legacy-source-observed');
  assert.ok(b.close());await next;assert.equal(b.report().leaseObservedActive,false);assert.equal(a.report().leaseObservedActive,false);assert.equal(mem.writes,0);
 }finally{a.close();b?.close();}
});

test('actual archived r1 with missing or mismatched canonical bank cannot claim current readiness under real Node lock',async()=>{
 const slot=fixture.programBank.slots[0].slot,config=fixture.programBank.slots[0].program,other=slot===3?4:3;
 const wrong=saveSlot(saveSlot(emptyBank(),other,config,0,0),slot,config,1,0);
 for(const bank of [emptyBank(),wrong]){
  assert.deepEqual(restoreBank(bank),bank);
  const raw=JSON.stringify({...fixture,programBank:bank}),mem=new Memory(raw),h=actualHandle(mem);
  try{
   const r=await h.ready;currentReadiness(r);assert.equal(r.status,'retained-raw');assert.equal(r.sourceSnapshotObservedCurrent,false);
   assert.equal(r.leaseObservedActive,false);assert.equal(r.activeRun,null);assert.equal(r.programBank,null);assert.equal(r.historicalRun,null);
   assert.equal(h.rawSnapshot().raw,raw);assert.equal(r.rawSha256,rawSha(raw));assert.equal(h.compareCurrentLiteral(raw).literalMatchesObserved,false);
   assert.equal(mem.writes,0);assert.equal(mem.raw,raw);await released();
  }finally{h.close();await released();}
 }
});

test('real source bank readiness retains valid multislot chronology and distinguishes historical bank outside active run',async()=>{
 const slot=fixture.programBank.slots[0].slot,config=fixture.programBank.slots[0].program,other=slot===3?4:3;
 const mem={raw:mounted,getItem(){return this.raw;},setItem(key,v){assert.equal(key,STORAGE_KEY);this.raw=v;}};
 const journal=createSessionStore(mem);let current=journal.initial,now=10_000_000;
 function go(type,fields={}){const r=applyDurably(current,{type,...fields,now:now+=1000},journal);assert.ok(r.ok,r.notice);current=r.session;}
 const key=(key,fields={})=>go('programKey',{key,...fields});
 go('mount');key('load');key('enter');key('save');key('setRaw',{value:other});key('enter');key('load');key('enter');
 key('save');key('setRaw',{value:slot});key('enter');key('load');key('enter');
 const raw=mem.raw,data=JSON.parse(raw);assert.deepEqual(data.programBank.events.map(e=>[e.index,e.slot,e.priorRevision]),[[1,slot,0],[2,other,0],[3,slot,1]]);
 const storage=new Memory(raw),h=actualHandle(storage);
 try{
  const r=await h.ready;currentReadiness(r);assert.equal(r.status,'legacy-source-observed');assert.equal(r.leaseObservedActive,true);
  assert.equal(r.storedCanonical,true);assert.deepEqual(r.activeRun,data.activeRun);assert.deepEqual(r.programBank,data.programBank);
  assert.equal(h.compareCurrentLiteral(raw).literalMatchesObserved,true);assert.equal(storage.writes,0);
 }finally{h.close();await released();}
 // A later valid bank SAVE from another source is not evidence of
 // continuous ownership of this old run. Both records remain historical.
 const trailing=saveSlot(fixture.programBank,other,config,1,0),historyRaw=JSON.stringify({...fixture,programBank:trailing});
 const historyMem=new Memory(historyRaw),history=actualHandle(historyMem);
 try{
  const r=await history.ready;assert.equal(r.status,'legacy-historical');assert.equal(r.historicalOnly,true);assert.equal(r.leaseObservedActive,false);
  assert.equal(r.sourceSnapshotObservedCurrent,false);assert.equal(r.activeRun,null);assert.equal(r.programBank,null);
  assert.deepEqual(r.historicalRun,fixture.activeRun);assert.deepEqual(r.historicalProgramBank,trailing);
  assert.equal(history.compareCurrentLiteral(historyRaw).literalMatchesObserved,false);assert.equal(historyMem.writes,0);
 }finally{history.close();await released();}
});

test('replay-valid final memory cannot satisfy future LOAD or superseded-slot LOAD ordering in current owner readiness',async()=>{
 const slot=fixture.programBank.slots[0].slot,config=fixture.programBank.slots[0].program,other=slot===3?4:3;
 // Deliberately use only the historical portable reducer to construct
 // impossible live-memory ordering; the actual source store would refuse.
 function impossible(order){
  let current=createSessionStore({getItem:()=>mounted},STORAGE_KEY,()=>false).initial,now=10_000_000,bank=fixture.programBank;
  function go(type,fields={}){const r=advanceSession(current,{type,...fields,now:now+=1000});assert.ok(r.ok,r.notice);current=r.session;}
  const key=(key,fields={})=>go('programKey',{key,...fields});go('mount');
  if(order==='future'){
   key('load');key('setRaw',{value:other});go('programLoad',{slot:other,slotRevision:2,config});
   key('save');key('setRaw',{value:other});go('programSave',{slot:other,slotRevision:2,config});
   bank=saveSlot(bank,other,config,1,0);
  }else{
   key('load');go('programLoad',{slot,slotRevision:1,config});
   key('save');go('programSave',{slot,slotRevision:2,config});bank=saveSlot(bank,slot,config,1,1);
   key('load');go('programLoad',{slot,slotRevision:1,config});
  }
  const activeRun=snapshotSession(current);assert.deepEqual(restoreBank(bank),bank);
  return JSON.stringify({schema:STATION_SAVE_SCHEMA,activeRun,programBank:bank});
 }
 for(const order of ['future','stale']){
  const raw=impossible(order),mem=new Memory(raw),h=actualHandle(mem);
  try{
   const r=await h.ready;currentReadiness(r);assert.equal(r.status,'retained-raw');assert.equal(r.leaseObservedActive,false);
   assert.equal(r.sourceSnapshotObservedCurrent,false);assert.equal(r.activeRun,null);assert.equal(r.programBank,null);
   assert.equal(h.rawSnapshot().raw,raw);assert.equal(h.compareCurrentLiteral(raw).literalMatchesObserved,false);assert.equal(mem.writes,0);
  }finally{h.close();await released();}
 }
});

test('storedCanonical requires exact raw bank as well as canonical source replay',async()=>{
 const original=fixture.programBank;
 const order={events:original.events,slots:original.slots,revision:original.revision,schema:original.schema};
 assert.deepEqual(restoreBank(order),original);assert.notEqual(JSON.stringify(order),JSON.stringify(original));
 const raw=JSON.stringify({...fixture,programBank:order}),mem=new Memory(raw),h=actualHandle(mem);
 try{
  const r=await h.ready;assert.equal(r.status,'legacy-source-observed');assert.equal(r.sourceSnapshotObservedCurrent,true);
  assert.equal(r.storedCanonical,false);assert.deepEqual(r.activeRun,fixture.activeRun);assert.deepEqual(r.programBank,original);
  assert.equal(h.rawSnapshot().raw,raw);assert.equal(mem.writes,0);
 }finally{h.close();await released();}
});

// Actual Node exclusive theft is intentionally adversarial/noncooperating.
// The second real lock callback can enter before the local old predicate
// observes request rejection. Record that synchronous observation; never
// equate query count, callback-local true or literal equality with a write
// permit. Do not depend on that ordering being identical in every engine.
test('actual Node steal callback documents local lease-observation latency; never grants commit authority',async()=>{
 const mem=new Memory(mounted),old=actualHandle(mem);let observed;
 try{
  const first=await old.ready;currentReadiness(first);assert.equal(first.leaseObservedActive,true);
  await actualLocks.request(STORAGE_KEY,{mode:'exclusive',steal:true},async lock=>{
   assert.equal(lock.name,STORAGE_KEY);assert.equal(lock.mode,'exclusive');
   // No await before observing old callback status inside new real owner.
   const stale=old.report(),comparison=old.compareCurrentLiteral(mounted);
   currentReadiness(stale);assert.equal(comparison.commitAuthority,false);assert.equal(comparison.lockOwnershipVerified,false);
   assert.equal(comparison.readComparisonOnly,true);assert.equal(Object.hasOwn(comparison,'ok'),false);
   observed={newExclusiveCallbackEntered:true,oldLeaseObservedActive:stale.leaseObservedActive,
    oldStatus:stale.status,literalMatchesObserved:comparison.literalMatchesObserved,commitAuthority:comparison.commitAuthority};
   if(stale.leaseObservedActive){
    assert.equal(stale.status,'legacy-source-observed');assert.equal(comparison.literalMatchesObserved,true);
   }else assert.equal(comparison.literalMatchesObserved,false);
   await eventually(()=>old.report().leaseObservedActive===false);
   const lost=old.report();currentReadiness(lost);assert.equal(lost.status,'lease-lost');assert.equal(lost.activeRun,null);
   const after=old.compareCurrentLiteral(mounted);assert.equal(after.literalMatchesObserved,false);assert.equal(after.commitAuthority,false);
   assert.equal(mem.raw,mounted);assert.equal(mem.writes,0);
  });
  assert.ok(observed?.newExclusiveCallbackEntered);console.log('Actual Node steal observation',JSON.stringify(observed));
  assert.equal(old.rawSnapshot().historicalOnly,true);assert.equal(old.rawSnapshot().commitAuthority,false);
 }finally{old.close();await released();}
});
