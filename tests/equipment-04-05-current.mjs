import assert from 'node:assert/strict';
import {test} from 'node:test';
import {start,dispatch,clearance,envelope,restore,restoreLegacy,LIMITS,CAP,START_RESERVE,IGNITE_RESERVE,LEGACY_SCHEMA,LEGACY_CANDIDATE,hasSafeCapacity,NUMERIC} from '../public/equipment/04-05/current/engine.mjs';
import {createSession,KEY} from '../public/equipment/04-05/current/session.mjs';
const go=(s,type,extra={})=>{const r=dispatch(s,{type,...extra});assert(r.ok,r.reason);return r.state};
const deny=(s,a)=>{const r=dispatch(s,a);assert(!r.ok);assert.equal(r.state,s);};
function loaded(plate=4){let s=start();s=go(s,'door');s=go(s,'plate',{plate});s=go(s,'transfer');s=go(s,'door');return go(s,'seal')}
function ready(){let s=go(loaded(),'pump');while(s.mode==='pumping')s=go(s,'tick');assert.equal(s.mode,'ready');return s}
const turn=()=>new Promise(r=>setImmediate(r));
function custodyHarness(initialRaw=null){
  let raw=initialRaw,held=false,writes=0,blocked=false;
  return {storage:{getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,KEY);if(blocked)throw Error('test persistence failure');raw=v;writes++}},
    locks:{async request(k,o,cb){if(held)return cb(null);held=true;try{await cb({});}finally{held=false}}},
    raw:()=>raw,writes:()=>writes,block:()=>{blocked=true}};
}
function assertFrozenGraph(s){assert(Object.isFrozen(s));for(const value of Object.values(s))if(value&&typeof value==='object')assertFrozenGraph(value);}
function attemptReviewerForgery(s){
  for(const [key,v] of Object.entries({mode:'ready',door:'closed',sealChecked:true,location:'plate',plate:4,p:.05}))
    assert.equal(Reflect.set(s,key,v),false);
  assert.equal(Reflect.set(s.surface,'coverage',0),false);assert.equal(Reflect.set(s.workpiece,'id','FORGED'),false);
  assert.throws(()=>s.events.push({type:'tick',seq:123}),TypeError);assert.throws(()=>s.surface.history.push({status:'completed'}),TypeError);
}
function extendSeals(state,target){
  const s=JSON.parse(JSON.stringify(state));
  while(s.revision<target){s.revision++;s.events.push({type:'seal',seq:s.revision});}
  s.last='seal';s.sealChecked=true;return s;
}
function legacyAt(rev){
  const s=extendSeals(loaded(),rev-1);
  s.mode='pumping';s.cycleDose=0;s.last='pump';s.revision++;s.events.push({type:'pump',seq:s.revision});
  return {schema:LEGACY_SCHEMA,candidate:LEGACY_CANDIDATE,limitations:LIMITS,events:s.events,snapshot:s};
}
test('Exact historical clearance and finite bounds',()=>{assert.equal(clearance(2,30).marginMm.toFixed(3),'-0.732');assert.equal(clearance(4,30).marginMm.toFixed(3),'3.268');assert.throws(()=>clearance(1,0));assert.throws(()=>clearance(2,NaN));assert(clearance(2,0).pass);});
test('Cold interlocks and immutable failed command',()=>{let s=start();deny(s,{type:'pump'});deny(s,{type:'ignite'});s=go(s,'door');s=go(s,'plate',{plate:2});deny(s,{type:'transfer'});deny(s,{type:'plate',plate:1});s=go(s,'tilt',{degrees:0});s=go(s,'transfer');assert.equal(s.location,'plate');deny(s,{type:'plate',plate:4});s=go(s,'door');deny(s,{type:'pump'});s=go(s,'seal');s=go(s,'pump');deny(s,{type:'door'});deny(s,{type:'transfer'});deny(s,{type:'ignite'});});
test('V2 exact numerical contract and unchanged coupon lifecycle',()=>{let s=ready();assert.equal(s.surface.coverage,1);assert.equal(s.p,0.057818258);const id=s.workpiece.id;s=go(s,'dose',{steps:3});s=go(s,'ignite');deny(s,{type:'vent'});deny(s,{type:'dose',steps:8});while(s.mode==='exposure')s=go(s,'tick');assert.equal(s.mode,'exhausted');assert.equal(s.totalDose,3);assert.equal(s.surface.coverage,0.786627859);assert.equal(s.surface.history[0].status,'completed');s=go(s,'vent');while(s.mode==='venting')s=go(s,'tick');assert.equal(s.p,1);s=go(s,'door');s=go(s,'transfer');assert.equal(s.workpiece.id,id);assert.equal(s.location,'rack');assert.equal(s.surface.coverage,0.786627859);const raw=envelope(s);assert.deepEqual(raw.numeric,NUMERIC);assert.deepEqual(restore(raw),s);raw.snapshot.surface.coverage+=1e-15;assert.throws(()=>restore(raw));const altered=envelope(s);altered.numeric={...altered.numeric,scale:100};assert.throws(()=>restore(altered));assert(Object.values(LIMITS).every(v=>v===false));});
test('Interrupted exposure preserves accrued material; no fictitious completion',()=>{let s=go(ready(),'ignite');s=go(s,'tick');s=go(s,'recover');assert.equal(s.mode,'hold');assert.equal(s.totalDose,1);assert.equal(s.surface.history[0].status,'interrupted');deny(s,{type:'tick'});deny(s,{type:'door'});});
test('Independent reviewer reproduction: view, observer, successful/refused result cannot forge readiness or nested custody',async()=>{
  const h=custodyHarness();let observed;const s=createSession({storage:h.storage,locks:h.locks,onChange:v=>{observed=v.state;attemptReviewerForgery(v.state);}});
  await turn();assert(s.view().writer);const before=s.exportText();attemptReviewerForgery(s.view().state);attemptReviewerForgery(observed);
  assertFrozenGraph(s.view().state);assertFrozenGraph(observed);const refused=s.apply({type:'ignite'});assert(!refused.ok);attemptReviewerForgery(refused.state);
  assert.equal(s.exportText(),before);assert.equal(h.raw(),null);assert.equal(h.writes(),0);
  const result=s.apply({type:'door'});assert(result.ok);assertFrozenGraph(result.state);attemptReviewerForgery(result.state);
  const raw=h.raw(),writes=h.writes(),exported=s.exportText();const denied=s.apply({type:'ignite'});assert(!denied.ok);attemptReviewerForgery(denied.state);
  assert.equal(Reflect.set(result.state.events[0],'type','tick'),false);assert.equal(Reflect.set(result.state.events[0],'seq',8),false);
  assert(!s.apply({type:'ignite',state:{mode:'ready'}}).ok);let calls=0;assert(!s.apply({get type(){calls++;return 'ignite'}}).ok);assert.equal(calls,0);assert(!s.apply({type:'tick',revision:30}).ok);
  assert.equal(h.raw(),raw);assert.equal(h.writes(),writes);assert.equal(s.exportText(),exported);assert.deepEqual(restore(JSON.parse(raw)),s.view().state);
  s.close();await turn();const next=createSession({storage:h.storage,locks:h.locks});await turn();assert(next.view().writer);assert.equal(next.view().state.door,'open');assert.equal(h.raw(),raw);assertFrozenGraph(next.view().state);next.close();
});
test('Legitimate immutable lifecycle, subscriber exception, lease, reload, exact v2 import',async()=>{
  const h=custodyHarness();let observed;const s=createSession({storage:h.storage,locks:h.locks,onChange:v=>{observed=v.state;throw Error('observer error')}});await turn();assert(s.view().writer);
  const apply=(type,extra={})=>{const r=s.apply({type,...extra});assert(r.ok,r.reason);assertFrozenGraph(r.state);return r.state};
  apply('door');apply('plate',{plate:4});apply('transfer');apply('door');apply('seal');apply('pump');while(s.view().state.mode==='pumping')apply('tick');apply('dose',{steps:3});apply('ignite');while(s.view().state.mode==='exposure')apply('tick');
  const complete=s.view().state;assert.equal(complete.surface.coverage,0.786627859);assertFrozenGraph(observed);assert.equal(Reflect.set(complete.surface.history[0],'status','forged'),false);
  apply('vent');while(s.view().state.mode==='venting')apply('tick');apply('door');apply('transfer');const raw=h.raw(),count=h.writes();assert(s.view().writer);assert.equal(s.view().state.location,'rack');
  const denied=createSession({storage:h.storage,locks:h.locks});await turn();assert(!denied.view().writer);assertFrozenGraph(denied.view().state);assert(!denied.apply({type:'door'}).ok);
  s.close();await turn();const reload=createSession({storage:h.storage,locks:h.locks});await turn();assert(reload.view().writer);assert.equal(reload.view().state.surface.coverage,0.786627859);assert.equal(h.raw(),raw);assert.equal(h.writes(),count);assertFrozenGraph(reload.view().state);assert(!reload.importText(raw).ok);
  const target=custodyHarness(),incoming=createSession({storage:target.storage,locks:target.locks});await turn();const result=incoming.importText(raw);assert(result.ok);assertFrozenGraph(result.state);assert.equal(target.raw(),raw);assert.deepEqual(restore(JSON.parse(raw)),result.state);reload.close();incoming.close();denied.close();
});
test('Journal reserve exact boundary: risky sequence refused, controlled final vent/unload/close possible',()=>{
  const allowed=extendSeals(loaded(),CAP-START_RESERVE),blocked=extendSeals(loaded(),CAP-START_RESERVE+1);deny(blocked,{type:'pump'});
  let s=go(allowed,'pump');while(s.mode==='pumping')s=go(s,'tick');s=go(s,'dose',{steps:60});s=go(s,'ignite');while(s.mode==='exposure')s=go(s,'tick');s=go(s,'vent');while(s.mode==='venting')s=go(s,'tick');s=go(s,'door');s=go(s,'transfer');s=go(s,'door');
  assert.equal(s.location,'rack');assert.equal(s.door,'closed');assert(s.revision<=CAP);assert(hasSafeCapacity(s));
  const almost=extendSeals(start(),4095);assert(hasSafeCapacity(almost));deny(almost,{type:'door'});deny(almost,{type:'pump'});const full=go(almost,'seal');assert.equal(full.revision,4096);assert(hasSafeCapacity(full));deny(full,{type:'seal'});deny(full,{type:'door'});assert.deepEqual(restore(envelope(full)),full);
});
test('Legacy active at exactly 4095 and 4096 never resumes; read-only raw preserved',async()=>{
  for(const rev of [4095,4096]){
    const old=legacyAt(rev);assert.equal(restoreLegacy(old).revision,rev);assert(!hasSafeCapacity(old.snapshot));const raw=JSON.stringify(old),h=custodyHarness(raw);const s=createSession({storage:h.storage,locks:h.locks});await turn();
    assert(!s.view().writer);assert.equal(s.view().state.mode,'pumping');assert.match(s.view().fault,/Legacy v1 archive/);assert(!s.interrupt().ok);assert(!s.apply({type:'recover'}).ok);assert.equal(h.raw(),raw);assert.equal(s.exportText(),raw);assert.equal(h.writes(),0);
    const target=custodyHarness(),incoming=createSession({storage:target.storage,locks:target.locks});await turn();const saved=incoming.importText(raw);assert(saved.ok&&saved.legacy);assert(!incoming.view().writer);assert.equal(incoming.view().state.mode,'pumping');assert.equal(target.raw(),raw);assert.equal(incoming.exportText(),raw);assert(!incoming.interrupt().ok);assert.equal(target.writes(),1);s.close();incoming.close();
  }
});
test('Recovery persistence failure leaves old raw active, reports fault and withdraws lease',async()=>{
  const h=custodyHarness(),s=createSession({storage:h.storage,locks:h.locks});await turn();for(const a of [{type:'door'},{type:'plate',plate:4},{type:'transfer'},{type:'door'},{type:'seal'},{type:'pump'}])assert(s.apply(a).ok);
  const raw=h.raw(),count=h.writes();h.block();const result=s.interrupt();assert(!result.ok);assert.match(s.view().fault,/Recovery not persisted/);assert.equal(s.view().state.mode,'pumping');assert(!s.view().writer);assert.equal(h.raw(),raw);assert.equal(h.writes(),count);assert(!s.apply({type:'tick'}).ok);assert.equal(h.raw(),raw);s.close();
});
test('Corruption refuses writes; no unsupported lease writes',async()=>{const h=custodyHarness('{}'),s=createSession({storage:h.storage,locks:h.locks});await turn();assert(!s.view().writer);assert.match(s.view().fault,/refused/);assert.equal(h.writes(),0);s.close();const h2=custodyHarness(),t=createSession({storage:h2.storage,locks:null});assert(!t.view().writer);assert(!t.apply({type:'door'}).ok);assert.equal(h2.writes(),0);});
