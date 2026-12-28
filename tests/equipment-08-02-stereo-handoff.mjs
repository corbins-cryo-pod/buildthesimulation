import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createExample,exampleSettings,STOCKS} from '../public/equipment-prototypes/08-02/current/engine.mjs';
import {createSession,restoreSession,snapshotSession,assemblyReceipt,advanceSession,createSessionStore,applyDurably,STORAGE_KEY} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {emptyBank,restoreBank,saveSlot} from '../public/equipment-prototypes/08-02/current/program.mjs';
import {prepareInspectionPlan,exactRawSha256,advanceInspectionPlan,metricLocalPoint,exportInspectionPlan,restoreInspectionPlan,SEATS} from '../public/equipment-prototypes/08-02/current/coupon-inspection-handoff.mjs';

// Exact disposable actual Chrome installed-owner evidence from:
// run 52276610660, artifact 18042939376, head 1b359b3751732b13bb8c19e63ec47b2dc8fb5272.
// ZIP SHA256 49e6d46590ab5c57c901a9091bff3bdfddef20c6b130a2123c17c85f9d582cdc
// Member programme-accepted-envelope.json. This sample was actually mounted
// and accepted in the software renderer; local removal below is hypothetical.
const fixture=readFileSync(new URL('./fixtures/equipment-08-02-stereo-source-envelope.json',import.meta.url));
const fixtureSha='73d712a1d2a7ebaac6d621094f9a0d0ad3f08828619fae707cf1e053d8badc16';
const rawMounted=fixture.toString('utf8');
const m=JSON.parse(rawMounted),copy=x=>JSON.parse(JSON.stringify(x));
const actual=restoreSession(m.activeRun),accepted=assemblyReceipt(actual);
const removed=advanceSession(actual,{type:'mount',now:10000000});
assert.equal(removed.ok,true);
const q={...m,activeRun:snapshotSession(removed.session)};
const raw=JSON.stringify(q,null,2);
const digest=x=>createHash('sha256').update(Buffer.from(x,'utf16le')).digest('hex');
const prepare=async(x=raw)=>prepareInspectionPlan(x,digest(x));
const request=(p,action,patch={})=>({action,sampleId:p.source.sampleId,revision:p.source.revision,sourceRawSha256:p.sourceRawSha256,
 expectedRaw:p.sourceRaw,expectedSequence:p.sequence,expectedOwner:p.owner,modeledCommit:{leaseHeld:true,rawStillCurrent:true,storageAvailable:true},...patch});
const move=(p,action,patch)=>advanceInspectionPlan(p,request(p,action,patch));
async function altered(fn,code){
 const x=copy(q);fn(x);await assert.rejects(prepare(JSON.stringify(x)),e=>code===undefined||e.code===code);
}
function unchanged(p,r,code){
 assert.equal(r.ok,false);assert.equal(r.state,p);assert.equal(r.durable,false);assert.equal(r.storageWrites,0);
 if(code)assert.equal(r.code,code);
 assert.ok(Object.isFrozen(p));
}
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);


// Exercise the actual source store's bank index semantics in disposable memory.
// These are hypothetical local continuations of the archived source, not
// newly observed physical control events or an actual browser handoff.
function continuedSource(start=rawMounted){
 const memory={raw:start,getItem(key){return key===STORAGE_KEY?this.raw:null;},
  setItem(key,value){assert.equal(key,STORAGE_KEY);this.raw=value;}};
 const store=createSessionStore(memory);let current=store.initial,now=10_000_000;
 function go(type,fields={}){const r=applyDurably(current,{type,...fields,now:now+=1000},store);assert.equal(r.ok,true,r.notice);current=r.session;}
 go('mount');
 const press=(key,fields={})=>go('programKey',{key,...fields});
 return {press,raw:()=>memory.raw,env:()=>JSON.parse(memory.raw),current:()=>current};
}
const originalSlot=m.programBank.events[0].slot;
const otherSlot=originalSlot===3?4:3;
const originalConfig=m.programBank.events[0].program;
const bankGap=saveSlot(m.programBank,otherSlot,originalConfig,1,0);
const bankSameSecond=saveSlot(m.programBank,originalSlot,originalConfig,1,1);
const bankWrongIndex=saveSlot(bankGap,originalSlot,originalConfig,2,1);
const bankShape=bank=>bank.events.map(e=>[e.index,e.slot,e.priorRevision]);
const assertWrongIndexRefused=async(env,bank)=>{
 assert.deepEqual(restoreBank(bank),bank,'Bad attribution test uses an independently valid bank.');
 assert.deepEqual(snapshotSession(restoreSession(env.activeRun)),env.activeRun,'Active run independently replays.');
 await assert.rejects(prepare(JSON.stringify({...env,programBank:bank})),e=>e.code==='REPLAY_MISMATCH');
};

test('source bank witnesses use global SAVE/LOAD index across different-slot and same-slot gaps',async()=>{
 const s=continuedSource();
 s.press('save');s.press('setRaw',{value:otherSlot});s.press('enter');
 s.press('load');s.press('enter');
 let e=s.env();
 assert.deepEqual(bankShape(e.programBank),[[1,originalSlot,0],[2,otherSlot,0]]);
 assert.deepEqual(e.activeRun.events.slice(-3).filter(v=>['programSave','programLoad'].includes(v.action)).map(v=>v.payload.slotRevision),[2,2]);
 const a=await prepare(s.raw());assert.deepEqual(a.source.programBank,e.programBank);
 assert.deepEqual(a.source.receipt,accepted);
 s.press('save');s.press('setRaw',{value:originalSlot});s.press('enter');
 s.press('load');s.press('enter');e=s.env();
 assert.deepEqual(bankShape(e.programBank),[[1,originalSlot,0],[2,otherSlot,0],[3,originalSlot,1]]);
 assert.deepEqual(e.activeRun.events.slice(-3).filter(v=>['programSave','programLoad'].includes(v.action)).map(v=>v.payload.slotRevision),[3,3]);
 const b=await prepare(s.raw());assert.deepEqual(b.source.programBank,e.programBank);
 assert.deepEqual(b.source.receipt,accepted);
});

test('wrong global bank index cannot validate a SAVE or LOAD merely because a same-slot predecessor is adjacent',async()=>{
 assert.deepEqual(bankShape(bankWrongIndex),[[1,originalSlot,0],[2,otherSlot,0],[3,originalSlot,1]]);
 const saved=continuedSource();
 saved.press('save');saved.press('enter');
 const s=saved.env();
 assert.equal(s.activeRun.events.at(-1).action,'programSave');assert.equal(s.activeRun.events.at(-1).payload.slotRevision,2);
 assert.deepEqual(bankShape(s.programBank),[[1,originalSlot,0],[2,originalSlot,1]]);
 await prepare(saved.raw());await assertWrongIndexRefused(s,bankWrongIndex);
 // LOAD only at r2: the second SAVE may belong to another earlier workpiece.
 // Keep the active run's actual original r1 memory history intact.
 const loaded=continuedSource(JSON.stringify({...m,programBank:bankSameSecond}));
 loaded.press('load');loaded.press('enter');
 const l=loaded.env();assert.equal(l.activeRun.events.at(-1).action,'programLoad');
 assert.equal(l.activeRun.events.at(-1).payload.slotRevision,2);
 assert.equal(l.activeRun.events.filter(v=>v.action==='programSave').length,1);
 await prepare(loaded.raw());await assertWrongIndexRefused(l,bankWrongIndex);
});

test('adopted programme provenance also binds the actual global slot revision, not priorRevision plus one',async()=>{
 function adopted(slot,revision,bank){
  let current=createSession(),now=0;
  function go(type,fields={}){const r=advanceSession(current,{type,...fields,now:now+=1000});assert.equal(r.ok,true,r.notice);current=r.session;}
  go('programAdopt',{config:originalConfig,sourceSlot:{slot,revision}});
  go('power');go('mount');go('height',{value:160});go('aim',{index:0});go('press');go('release',{recordProgram:true});
  go('aim',{index:1});go('press');go('release',{recordProgram:true});go('mount');
  const activeRun=snapshotSession(current);
  assert.equal(activeRun.revision,1);assert.deepEqual(activeRun.operations,[exampleSettings()]);
  assert.deepEqual(activeRun.events[0].payload.sourceSlot,{slot,revision});
  return {schema:m.schema,activeRun,programBank:bank};
 }
 const validGap=adopted(otherSlot,2,bankGap);
 const p=await prepare(JSON.stringify(validGap));assert.equal(p.source.programBank.revision,2);
 const wrong=adopted(originalSlot,2,bankSameSecond);
 await prepare(JSON.stringify(wrong));await assertWrongIndexRefused(wrong,bankWrongIndex);
});

test('actual archived r1 source replays exactly; mounted rejected; local reducer removal only preserves entire raw typed assembly',async()=>{
 assert.equal(createHash('sha256').update(fixture).digest('hex'),fixtureSha);
 assert.deepEqual(snapshotSession(actual),m.activeRun);assert.deepEqual(restoreBank(m.programBank),m.programBank);
 assert.equal(m.activeRun.setup.mounted,true);assert.equal(m.activeRun.revision,1);assert.equal(m.activeRun.events.length,57);
 assert.equal(m.programBank.revision,1);
 assert.deepEqual(accepted.connectivity.edges,[{bondId:'08-02:r1',fromPadId:'PAD-A',toPadId:'PAD-B',netId:'SENSE-1'}]);
 assert.equal(accepted.bonds[0].points.length,103);near(accepted.bonds[0].gapUm,26.1,1e-9);
 await assert.rejects(prepare(rawMounted),e=>e.code==='NOT_PARKED');
 assert.equal(q.activeRun.events.length,58);assert.equal(q.activeRun.setup.mounted,false);assert.equal(q.activeRun.setup.phase,'reset');
 assert.deepEqual(q.activeRun.events.slice(0,57),m.activeRun.events);
 assert.equal(q.activeRun.events.at(-1).action,'mount');
 assert.deepEqual(assemblyReceipt(removed.session),accepted);
 const p=await prepare();assert.equal(p.sourceRaw,raw);assert.equal(p.sourceRawSha256,digest(raw));
 assert.deepEqual(p.source.activeRun,q.activeRun);assert.deepEqual(p.source.programBank,m.programBank);assert.deepEqual(p.source.receipt,accepted);
 assert.equal(p.seat,SEATS.home);assert.equal(p.owner,'08-02');assert.equal(p.sequence,0);assert.deepEqual(p.events,[]);
});

test('exact source metric recipe and ribbon primitives are unchanged; material, actual defects and receiver fit remain unknown',async()=>{
 const p=await prepare(),g=p.geometry;
 assert.deepEqual(g.pads,createExample().pads);assert.deepEqual(g.keepouts,createExample().keepouts);assert.deepEqual(g.bonds,accepted.bonds);
 assert.deepEqual(g.connectivity,accepted.connectivity);assert.deepEqual(g.provenance,accepted.provenance);
 assert.equal(p.geometrySha256,digest(JSON.stringify(g)));assert.equal(g.units,'um');assert.equal(g.frame,'package-local-z-up');
 assert.deepEqual(g.transform,{subtractPlanCentroidUm:[250,0],threeAxes:['+X','+Z','-Y'],metresPerUm:1e-6,bonderHolderOnlyYawDeg:90,receiverYaw:null,receiverFitVerified:false});
 assert.deepEqual(g.authoredCouponVisual,{sizeUm:[4000,4000,220],centerUm:[250,0,-120],substrateMaterial:null});
 assert.equal(g.padVisual.thicknessUm,5);assert.equal(g.padVisual.centerZUm,-2);
 assert.equal(g.handlingTray.dimensions,null);assert.equal(g.handlingTray.actualStageFitVerified,false);
 assert.deepEqual(g.actualMaterial,{substrate:null,padMetallurgy:null,ribbonAlloy:null,interfacialMetallurgy:null});
 assert.deepEqual(g.actualDefects,{known:false,items:null});assert.equal(g.measuredElectricalContinuity,false);
 assert.deepEqual(g.bonds[0].stock,STOCKS['ribbon-25x127']);
 assert.deepEqual(metricLocalPoint(p,[0,0,0]),[-.00025,0,-0]);
 assert.deepEqual(metricLocalPoint(p,[500,0,0]),[.00025,0,-0]);
 assert.deepEqual(metricLocalPoint(p,[250,50,115]),[0,.00011499999999999999,-.000049999999999999996]);
 const point=g.bonds[0].points.find(x=>x.xUm===250);
 near(point.centerZUm,160);near(point.upperZUm,172.5);near(point.lowerZUm,147.5);
 for(const x of g.bonds[0].points){
  const v=metricLocalPoint(p,[x.xUm,x.yUm,x.centerZUm]);near(v[0]/1e-6+250,x.xUm);near(-v[2]/1e-6,x.yUm);near(v[1]/1e-6,x.centerZUm);
 }
 assert.equal(Object.isFrozen(p.geometry.bonds[0].points[0]),true);
 assert.throws(()=>p.geometry.bonds[0].points[0].xUm=999,TypeError);
});

test('five legal hypothetical moves conserve one owner, source raw, bank, geometry and revision; inspection receipt is not a result',async()=>{
 const home=await prepare();let p=home;
 const expected=[['dispatch',SEATS.tray,'virtual-transfer-tray'],['seat',SEATS.stage,'12-01'],['inspect',SEATS.stage,'12-01'],['unseat',SEATS.tray,'virtual-transfer-tray'],['return',SEATS.home,'08-02']];
 for(const [i,[action,seat,owner]] of expected.entries()){
  const r=move(p,action);assert.equal(r.ok,true);assert.equal(r.code,'PLANNED_ONLY');assert.equal(r.durable,false);assert.equal(r.storageWrites,0);
  assert.equal(r.state.sequence,i+1);assert.equal(r.state.seat,seat);assert.equal(r.state.owner,owner);
  assert.strictEqual(r.state.source,p.source);assert.strictEqual(r.state.geometry,p.geometry);assert.equal(r.state.sourceRaw,p.sourceRaw);
  assert.deepEqual(r.state.events.slice(0,-1),p.events);assert.equal(r.state.events.at(-1).hypothetical,true);
  p=r.state;
 }
 assert.equal(home.sequence,0);assert.equal(home.seat,SEATS.home);assert.equal(home.events.length,0);
 const rec=p.events[2].inspection;
 assert.equal(rec.stationId,'12-01');assert.equal(rec.sourceStationId,'08-02');assert.equal(rec.sampleId,'package-fanout-01');assert.equal(rec.revision,1);
 assert.equal(rec.sourceRawSha256,p.sourceRawSha256);assert.equal(rec.geometrySha256,p.geometrySha256);
 assert.deepEqual(rec.references.padIds,['PAD-A','PAD-B']);assert.equal(rec.references.modelPadCenterDistanceUm,500);
 assert.equal(rec.references.modelLoopApexCenterZUm,160);assert.equal(rec.references.modelMaximumUpperZUm,172.5);
 near(rec.references.modelRibbonLengthUm,602.2774687719455);near(rec.references.modelClearanceUm,26.1,1e-9);
 assert.equal(rec.acquired,false);assert.equal(rec.operationQualified,false);
 for(const k of ['opticalImage','measuredDimensions','calibration','measuredContinuity','actualDefects'])assert.equal(rec[k],null);
 assert.deepEqual(p.source.receipt,accepted);assert.deepEqual(p.source.programBank,m.programBank);
 const serialized=exportInspectionPlan(p),restored=await restoreInspectionPlan(serialized);
 assert.equal(exportInspectionPlan(restored),serialized);assert.equal(restored.sourceRaw,raw);assert.deepEqual(restored.source,home.source);
});

test('invalid order, repeated or stale controls, and modeled lock/quota/raw conflicts retain exact object',async()=>{
 const p=await prepare();
 for(const action of ['seat','inspect','unseat','return','unknown','__proto__'])unchanged(p,move(p,action),'INCOMPATIBLE_SEAT');
 for(const [k,v] of [['sampleId','different'],['revision',0],['sourceRawSha256','0'.repeat(64)],['expectedRaw',p.sourceRaw+' ']])
  unchanged(p,move(p,'dispatch',{[k]:v}),'STALE_SOURCE');
 for(const [k,v] of [['expectedSequence',1],['expectedSequence',true],['expectedOwner','12-01']])
  unchanged(p,move(p,'dispatch',{[k]:v}),'STALE_CUSTODY');
 for(const k of ['leaseHeld','rawStillCurrent','storageAvailable'])unchanged(p,move(p,'dispatch',{modeledCommit:{leaseHeld:true,rawStillCurrent:true,storageAvailable:true,[k]:false}}),'MODELED_COMMIT_REFUSED');
 unchanged(p,move(p,'dispatch',{modeledCommit:{leaseHeld:'yes',rawStillCurrent:true,storageAvailable:true}}),'INVALID_REQUEST');
 const sent=move(p,'dispatch').state;unchanged(sent,advanceInspectionPlan(sent,request(p,'dispatch')),'STALE_CUSTODY');
 const seat=move(sent,'seat').state;unchanged(seat,move(seat,'return'),'INCOMPATIBLE_SEAT');
 const reading=move(seat,'inspect').state;unchanged(reading,move(reading,'inspect'),'INCOMPATIBLE_SEAT');
 const roll=move(sent,'return').state;assert.equal(roll.seat,SEATS.home);assert.strictEqual(roll.source,p.source);
 assert.equal(roll.events.length,2);assert.equal(roll.inspectionPlanned,false);
});

test('source rejects dry, unsupported r0/ribbon, forked map, wrong digest, fabricated unmount, pending state and invalid bank replay',async()=>{
 await assert.rejects(prepare(JSON.stringify({mode:'phase-dry',dryWitness:{operationQualified:false}})),e=>e.code==='UNSUPPORTED_SOURCE');
 await assert.rejects(prepare(JSON.stringify(q.activeRun)),e=>e.code==='UNSUPPORTED_SOURCE');
 await assert.rejects(prepareInspectionPlan(raw,'0'.repeat(64)),e=>e.code==='STALE_SOURCE');
 await altered(x=>x.activeRun.revision=0,'UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.operations[0].stockId='wire-25','UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.operations[0].loopHeightUm=120,'UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.padMap.pads[0].sizeUm[0]=201,'UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.padMap.pads[0].netId='OTHER','UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.padMap.pads[1].centerUm[0]=501,'UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.padMap.history.push({fake:'inferred data'}),'UNSUPPORTED_WORKPIECE');
 await altered(x=>x.activeRun.setup.phase='loop','NOT_PARKED');
 await altered(x=>x.activeRun.setup.program.dialog='save','NOT_PARKED');
 await altered(x=>x.activeRun.setup.panel.stitchPending=true,'NOT_PARKED');
 await altered(x=>x.activeRun.setup.manualDemand=.5,'NOT_PARKED');
 await altered(x=>x.activeRun.events.pop(),'REPLAY_MISMATCH');
 await altered(x=>x.activeRun.orientationWitnesses[0].holderAngleDeg=0,'REPLAY_MISMATCH');
 await altered(x=>x.activeRun.programWitnesses[0].bondId='fabricated','REPLAY_MISMATCH');
 await altered(x=>x.activeRun.unexpected='hidden data','REPLAY_MISMATCH');
 await altered(x=>x.programBank.revision=2,'REPLAY_MISMATCH');
 await altered(x=>x.programBank=emptyBank(),'REPLAY_MISMATCH');
});

test('strict raw JSON rejects duplicate fields including equivalent escapes, unsupported numeric/key syntax and arbitrary extra envelope fields',async()=>{
 await assert.rejects(prepare(raw.replace('"schema":', '"schema":"fake", "schema":')),e=>e.code==='INVALID_RAW');
 await assert.rejects(prepare(raw.replace('"schema":', '"\\u0073chema":"fake", "schema":')),e=>e.code==='INVALID_RAW');
 await assert.rejects(prepare(raw.replace('"revision": 1','"revision": 1.0')),e=>e.code==='INVALID_RAW');
 await assert.rejects(prepare(raw.replace('"revision": 1','"revision": 1e999')),e=>e.code==='INVALID_RAW');
 await assert.rejects(prepare(raw+' trailing'),e=>e.code==='INVALID_RAW');
 await altered(x=>x.extra={injected:true},'UNSUPPORTED_SOURCE');
 const p=await prepare(raw.replace('µ','\\u00b5'));
 assert.equal(p.sourceRaw,raw.replace('µ','\\u00b5'));assert.notEqual(p.sourceRawSha256,digest(raw));
 assert.deepEqual(p.source.activeRun,q.activeRun);
 const unicode='a\uD800b\uDC00';assert.equal(await exactRawSha256(unicode),digest(unicode));
 assert.notEqual(await exactRawSha256(unicode),createHash('sha256').update(unicode,'utf8').digest('hex'));
});

test('caller accessors, symbols, sparse or nonfinite points rejected without executing callbacks or changing custody',async()=>{
 const p=await prepare();let calls=0;
 const q=request(p,'dispatch');Object.defineProperty(q,'action',{enumerable:true,get(){calls++;return 'dispatch';}});
 unchanged(p,advanceInspectionPlan(p,q),'INVALID_REQUEST');
 const a=request(p,'dispatch');Object.defineProperty(a,'hidden',{value:1});unchanged(p,advanceInspectionPlan(p,a),'INVALID_REQUEST');
 const b=request(p,'dispatch');b[Symbol('extra')]=1;unchanged(p,advanceInspectionPlan(p,b),'INVALID_REQUEST');
 const c=request(p,'dispatch');Object.defineProperty(c.modeledCommit,'leaseHeld',{enumerable:true,get(){calls++;return true;}});
 unchanged(p,advanceInspectionPlan(p,c),'INVALID_REQUEST');
 assert.equal(advanceInspectionPlan(copy(p),request(p,'dispatch')).code,'UNTRUSTED_PLAN');
 for(const point of [new Array(3),[1,,3],[1,2,Infinity],[1,2,3,4],[1,2,'3']])assert.throws(()=>metricLocalPoint(p,point),e=>e.code==='INVALID_POINT');
 const d=[1,2,3];Object.defineProperty(d,'0',{enumerable:true,get(){calls++;return 1;}});assert.throws(()=>metricLocalPoint(p,d),e=>e.code==='INVALID_POINT');
 const e=[1,2,3];e[Symbol.iterator]=function*(){calls++;yield 1;yield 2;yield 3;};
 assert.throws(()=>metricLocalPoint(p,e),v=>v.code==='INVALID_POINT');
 assert.equal(calls,0);
 assert.deepEqual(metricLocalPoint(p,Object.freeze([250,0,0])),[0,0,-0]);
});

test('persistable hypothetical receipt replay rejects tampering and cannot imply observed image, model identity, sequence or ownership',async()=>{
 let p=await prepare();for(const action of ['dispatch','seat','inspect','unseat','return'])p=move(p,action).state;
 const saved=exportInspectionPlan(p),original=JSON.parse(saved);
 for(const fn of [x=>x.sequence=4,x=>x.owner='12-01',x=>x.seat=SEATS.stage,x=>x.geometrySha256='0'.repeat(64),
  x=>x.sourceRaw+=' ',x=>x.events[0].ownerAfter='08-02',x=>x.events[1].sequence=1,x=>x.events[2].inspection.references.modelPadCenterDistanceUm=501,
  x=>x.events[2].inspection.acquired=true,x=>x.events[2].inspection.opticalImage='invented',x=>x.events[2].hypothetical=false,
  x=>x.events.push(x.events[4]),x=>x.events[0].geometrySha256='0'.repeat(64),x=>x.events[2].inspection.measuredContinuity=true]){
  const fake=copy(original);fn(fake);await assert.rejects(restoreInspectionPlan(JSON.stringify(fake)));
 }
 const same=await restoreInspectionPlan(saved);assert.equal(exportInspectionPlan(same),saved);
});

test('bounded hypothetical event capacity refuses new action, exact previous export recoverable',async()=>{
 let p=await prepare();for(let i=0;i<32;i++){p=move(p,'dispatch').state;p=move(p,'return').state;}
 assert.equal(p.sequence,64);assert.equal(p.owner,'08-02');
 unchanged(p,move(p,'dispatch'),'PLAN_CAPACITY');
 assert.equal(exportInspectionPlan(await restoreInspectionPlan(exportInspectionPlan(p))),exportInspectionPlan(p));
});
