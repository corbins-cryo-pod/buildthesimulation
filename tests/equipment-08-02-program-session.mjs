import test from 'node:test';
import assert from 'node:assert/strict';
import {createExample} from '../public/equipment-prototypes/08-02/current/engine.mjs';
import {createSession,advanceSession,snapshotSession,restoreSession,assemblyReceipt,createSessionStore,adoptWorkingProgram,applyDurably,STORAGE_KEY,SESSION_SCHEMA,STATION_SAVE_SCHEMA} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {panelOf} from '../public/equipment-prototypes/08-02/current/device.mjs';
import {programScreen} from '../public/equipment-prototypes/08-02/current/program-controls.mjs';
import {emptyBank,saveSlot,createProgram} from '../public/equipment-prototypes/08-02/current/program.mjs';
class Memory {
 constructor(entries=[]){this.data=new Map(entries);this.writes=0;this.fail=false;}
 get length(){return this.data.size;}
 key(i){return [...this.data.keys()][i]??null;}
 getItem(k){return this.data.get(k)??null;}
 setItem(k,v){if(this.fail)throw Error('quota');this.data.set(k,v);this.writes++;}
}
function setup(memory=new Memory(),lease=()=>true){
 const store=createSessionStore(memory,STORAGE_KEY,lease);
 let cur=store.initial,now=0;
 return {memory,store,current:()=>cur,adopt:q=>{cur=q;},go:(type,a={},expected=true)=>{
  const r=applyDurably(cur,{type,now:now+=1000,...a},store);assert.equal(r.ok,expected,r.notice);
  cur=r.session;return r;
 },now:()=>now+=1000};
}
const key=(s,k,a={},expected=true)=>s.go('programKey',{key:k,...a},expected);
const raw=s=>programScreen(s.current().device,panelOf(s.current().device)).config;
function firstSave(s,value=176,slot=3){
 s.go('power');key(s,'plus');key(s,'setRaw',{value});key(s,'save');key(s,'setRaw',{value:slot});
 assert.equal(JSON.parse(s.memory.getItem(STORAGE_KEY)).schema,SESSION_SCHEMA);
 return key(s,'enter');
}
test('first genuine SAVE writes one typed station envelope, raw program config and workpiece journal atomically; LOAD copies slot',()=>{
 const x=setup();firstSave(x);
 const q=JSON.parse(x.memory.getItem(STORAGE_KEY));assert.equal(q.schema,STATION_SAVE_SCHEMA);assert.equal(q.activeRun.schema,SESSION_SCHEMA);
 assert.equal(q.programBank.revision,1);assert.equal(q.programBank.slots[0].slot,3);
 assert.deepEqual(q.activeRun,snapshotSession(x.current()));
 assert.equal(raw(x).wires[0].channels[0].powerHundredth,176);
 assert.equal(raw(x).wires[0].channels[0].timeTenth,null);
 assert.deepEqual(x.current().device.program.sourceSlot,{slot:3,revision:1});
 key(x,'setRaw',{value:185});assert.equal(raw(x).wires[0].channels[0].powerHundredth,185);assert.equal(x.current().device.program.sourceSlot,null);
 key(x,'load');key(x,'enter');assert.equal(raw(x).wires[0].channels[0].powerHundredth,176);
 const r=restoreSession(snapshotSession(x.current()));assert.deepEqual(r.device.program,x.current().device.program);
 // specimen export deliberately omits the bank; loading current session
 // restores its immutable copied settings, not a mutable memory object.
 assert.equal(Object.hasOwn(snapshotSession(x.current()),'programBank'),false);
 assert.equal(x.store.programBank().revision,1);
 key(x,'load');
 const loadPlan=x.store.prepareProgramAction(x.current(),{type:'programKey',key:'enter',now:x.now()});
 loadPlan.action.config.wires[0].channels[0].powerHundredth=900;
 const wrongLoad=advanceSession(x.current(),loadPlan.action);assert.equal(wrongLoad.ok,true,'A typed imported historical instruction is replayable.');
 const beforeWrong=x.memory.getItem(STORAGE_KEY);assert.equal(x.store.writePrepared(wrongLoad.session,loadPlan).ok,false);assert.equal(x.memory.getItem(STORAGE_KEY),beforeWrong);
 key(x,'enter');assert.equal(raw(x).wires[0].channels[0].powerHundredth,176);
 const incoming=saveSlot(emptyBank(),3,createProgram(),0,0);
 assert.deepEqual(x.store.programPreview(incoming).slots,[{slot:3,status:'conflict'}]);
 assert.equal(x.store.programBank().revision,1);
});
test('instrument program bank survives raw specimen handoff and exact historical restore; archives specimen only',()=>{
 const x=setup();firstSave(x);
 key(x,'setRaw',{value:189});const old=x.current();
 const fresh=adoptWorkingProgram(old,createSession({...createExample(),sampleId:'new-program-carrier'}));
 assert.deepEqual(fresh.device.program.config,raw(x));assert.equal(fresh.events[0].action,'programAdopt');
 assert.equal(x.store.replace(old,fresh).ok,true);x.adopt(fresh);
 const saved=JSON.parse(x.memory.getItem(STORAGE_KEY));assert.equal(saved.programBank.revision,1);
 assert.equal(saved.activeRun.sampleId,'new-program-carrier');
 const archived=x.store.archive(x.store.archives()[0].id);assert.equal(Object.hasOwn(archived,'programBank'),false);
 const reload=createSessionStore(x.memory);assert.equal(reload.programBank().revision,1);
 assert.equal(reload.initial.device.program.config.wires[0].channels[0].powerHundredth,189);
 const historical=restoreSession(archived);assert.equal(historical.device.program.config.wires[0].channels[0].powerHundredth,189);
 // An imported saved specimen with independent unknown program does not
 // overwrite the physical station's nonvolatile slot memory.
 const outsider=restoreSession(snapshotSession(createSession({...createExample(),sampleId:'independent-historical'})));
 assert.equal(reload.replace(reload.initial,outsider).ok,true);
 const reloaded=createSessionStore(x.memory);assert.equal(reloaded.programBank().slots[0].program.wires[0].channels[0].powerHundredth,176);
 assert.equal(reloaded.initial.device.assembly.input.sampleId,'independent-historical');
});
test('same-key quota/stale/lease failures preserve exact previous bank and workpiece bytes; forged memory plans refuse',()=>{
 const x=setup();firstSave(x);
 key(x,'setRaw',{value:185});key(x,'save');
 const previous=x.memory.getItem(STORAGE_KEY),old=x.current(),bank=x.store.programBank();
 // A caller cannot change a prepared action and still commit its unrelated
 // bank candidate, even if the modified workpiece event replays.
 const plan=x.store.prepareProgramAction(old,{type:'programKey',key:'enter',now:x.now()});
 plan.action.config.wires[0].channels[0].powerHundredth=199;
 const forged=advanceSession(old,plan.action);
 assert.equal(forged.ok,false,'SAVE cannot claim a different active config.');
 assert.equal(x.store.writePrepared(forged.session,plan).ok,false);
 assert.equal(x.memory.getItem(STORAGE_KEY),previous);
 assert.deepEqual(x.store.programBank(),bank);
 x.memory.fail=true;
 const failure=x.go('programKey',{key:'enter'},false);assert.equal(failure.blocked,true);assert.equal(x.current(),old);
 assert.equal(x.memory.getItem(STORAGE_KEY),previous);assert.deepEqual(x.store.programBank(),bank);
 x.memory.fail=false;
 const a=setup(x.memory),b=setup(x.memory);
 key(b,'enter');
 const newer=x.memory.getItem(STORAGE_KEY);
 const denied=a.go('programKey',{key:'enter'},false);assert.equal(denied.blocked,true);assert.equal(x.memory.getItem(STORAGE_KEY),newer);
 assert.equal(JSON.parse(newer).programBank.revision,2);
 const inspect=setup(x.memory,()=>false);
 assert.equal(inspect.store.programBank().revision,2);
 const direct=applyDurably(inspect.current(),{type:'programSave',slot:1,config:createProgram(),slotRevision:3,now:10},inspect.store);
 assert.equal(direct.ok,false);assert.equal(x.memory.getItem(STORAGE_KEY),newer);
 // A malformed envelope cannot be truncated or silently replaced.
 const bad=JSON.parse(newer);bad.programBank.slots[0].program.wires[0].channels[0].powerHundredth=12;
 const corrupt=JSON.stringify(bad),cm=new Memory([[STORAGE_KEY,corrupt]]),blocked=createSessionStore(cm);
 assert.equal(blocked.recoveryBlocked,true);assert.equal(blocked.recoveryRaw(),corrupt);assert.throws(()=>blocked.programBank(),/raw recovery/);
 assert.equal(blocked.write(blocked.initial).ok,false);assert.equal(cm.getItem(STORAGE_KEY),corrupt);assert.equal(cm.writes,0);
});
test('per-contact program witness records actual selected channels, legacy nulls, immutable after edits and replay validates exact values',()=>{
 const x=setup();x.go('power');key(x,'setRaw',{value:176});key(x,'down');key(x,'setRaw',{value:52});key(x,'down');key(x,'setRaw',{value:18});
 key(x,'down');key(x,'setRaw',{value:184});key(x,'down');key(x,'setRaw',{value:38});key(x,'down');key(x,'setRaw',{value:23});
 key(x,'search',{delta:1});key(x,'tail',{delta:1});key(x,'right');key(x,'setRaw',{value:70});
 key(x,'status');
 x.go('mount');x.go('aim',{index:0});x.go('press');x.go('release',{recordProgram:true});
 let interim=x.current();assert.equal(interim.device.pendingProgram.channel,1);assert.equal(interim.device.pendingProgram.powerHundredth,176);
 assert.equal(interim.device.pendingProgram.timeTenth,52);assert.equal(interim.device.pendingProgram.searchUm,90);
 x.go('aim',{index:1});x.go('press');x.go('release',{recordProgram:true});
 const accepted=assemblyReceipt(x.current()),w=accepted.programWitnesses[0];assert.equal(accepted.revision,1);
 assert.equal(w.first.channel,1);assert.equal(w.second.channel,2);assert.equal(w.second.powerHundredth,184);
 assert.equal(w.second.forceTenth,23);assert.equal(w.second.searchUm,95);assert.equal(w.second.tearTenth,70);assert.equal(w.second.calibrated,false);
 const checked=restoreSession(snapshotSession(x.current()));assert.deepEqual(assemblyReceipt(checked),accepted);
 const forged=snapshotSession(x.current());forged.programWitnesses[0].second.forceTenth=99;assert.throws(()=>restoreSession(forged),/witnesses/);
 key(x,'setRaw',{value:65});assert.deepEqual(assemblyReceipt(x.current()),accepted);
 const legacy={current:createSession()};let now=0;
 for(const [type,v] of [['power',{}],['mount',{}],['aim',{index:0}],['press',{}],['release',{}],['aim',{index:1}],['press',{}],['release',{}]]){const r=advanceSession(legacy.current,{type,now:now+=1000,...v});assert.equal(r.ok,true,r.notice);legacy.current=r.session;}
 const old=snapshotSession(legacy.current);delete old.programWitnesses;
 const oldRestored=restoreSession(old);assert.equal(assemblyReceipt(oldRestored).programWitnesses[0].first,null);assert.equal(assemblyReceipt(oldRestored).programWitnesses[0].second,null);
});
test('unconfirmed save prompts and extra channels cannot produce geometric contact; parked program replay and event reserve remain intact',()=>{
 const x=setup();x.go('power');x.go('mount');key(x,'save');
 x.go('press',{},false);assert.equal(x.current().device.phase,'reset');key(x,'escape');
 key(x,'down');key(x,'down');key(x,'down');key(x,'stitch');assert.equal(panelOf(x.current().device).stitchPending,true);
 key(x,'enter');assert.equal(panelOf(x.current().device).stitchCount,1);x.go('press',{},false);key(x,'escape');
 assert.equal(panelOf(x.current().device).stitchCount,0);
 key(x,'add');x.go('press',{},false);key(x,'escape');assert.equal(raw(x).wires.length,1);
 assert.doesNotThrow(()=>restoreSession(snapshotSession(x.current())));
 const prior=x.current(),adopt=advanceSession(prior,{type:'programAdopt',config:createProgram(),sourceSlot:null,now:x.now()});
 assert.equal(adopt.session,prior);assert.equal(adopt.ok,false);
});

test('failed second-contact storage does not adopt raw-process witness or geometry',()=>{
 const x=setup();x.go('power');key(x,'setRaw',{value:170});x.go('mount');x.go('aim',{index:0});x.go('press');x.go('release',{recordProgram:true});
 x.go('aim',{index:1});x.go('press');
 const previous=x.memory.getItem(STORAGE_KEY);
 x.memory.fail=true;const r=x.go('release',{recordProgram:true},false);
 assert.equal(r.blocked,true);assert.equal(x.current().device.phase,'reset');
 assert.equal(x.current().device.assembly.revision,0);assert.equal(x.current().device.pendingProgram,null);
 assert.equal(assemblyReceipt(x.current()).programWitnesses.length,0);
 assert.equal(x.memory.getItem(STORAGE_KEY),previous);
});

test('one-use program confirmation binds exact active sample and complete post-confirmation history, not merely identical event payload',()=>{
 const x=setup();x.go('power');key(x,'plus');key(x,'save');const current=x.current(),raw=x.memory.getItem(STORAGE_KEY),writes=x.memory.writes;
 const at=x.now(),enter={type:'programKey',key:'enter',now:at};
 const foreign=(sampleId,altered=false)=>{
  let run=createSession({...createExample(),sampleId});
  const actions=[{type:'power',now:1000},{type:'programKey',key:'plus',now:2000},{type:'programKey',key:'save',now:3000}];
  if(altered)actions.splice(1,0,{type:'trial',now:1500}); // rejected trial is real historical data
  for(const a of actions)run=advanceSession(run,a).session;
  return run;
 };
 const outsider=foreign('unrelated-custody');
 assert.throws(()=>x.store.prepareProgramAction(outsider,enter),/does not match this station’s exact active run/);
 const check=(different)=>{
  const plan=x.store.prepareProgramAction(current,enter),forged=advanceSession(different,plan.action);
  assert.equal(forged.ok,true);assert.deepEqual(forged.session.events.at(-1).payload,advanceSession(current,plan.action).session.events.at(-1).payload);
  assert.equal(x.store.writePrepared(forged.session,plan).ok,false);
  assert.equal(x.memory.getItem(STORAGE_KEY),raw);assert.equal(x.memory.writes,writes);assert.equal(x.store.programBank().revision,0);
  // Failed plan cannot be reused even with the now-correct specimen.
  assert.equal(x.store.writePrepared(advanceSession(current,plan.action).session,plan).ok,false);
 };
 check(outsider);check(foreign(current.device.assembly.input.sampleId,true));
 assert.throws(()=>x.store.prepareProgramAction({...current,epoch:current.epoch+1},enter),/does not match/);
 key(x,'enter');const committed=JSON.parse(x.memory.getItem(STORAGE_KEY));assert.equal(committed.activeRun.sampleId,current.device.assembly.input.sampleId);
 assert.equal(committed.programBank.revision,1);assert.equal(x.memory.writes,writes+1);
});
test('exact program-custody binding accepts legitimate interrupted-run recovery and subsequent new sample replacement',()=>{
 const x=setup();firstSave(x);
 x.go('mount');x.go('aim',{index:0});x.go('press');const prior=JSON.parse(x.memory.getItem(STORAGE_KEY));
 assert.equal(prior.activeRun.setup.phase,'search1');assert.equal(prior.programBank.revision,1);
 const y=setup(x.memory);assert.equal(y.current().device.phase,'reset');assert.equal(y.current().events.at(-1).action,'recovery-cancel');
 assert.deepEqual(y.store.programBank(),prior.programBank);
 // The stored raw phase is still search1 until this actual new editor's
 // first legitimate action. Its recovered canonical run may proceed.
 key(y,'save');key(y,'setRaw',{value:4});key(y,'enter');
 assert.equal(y.store.programBank().revision,2);assert.equal(y.store.programBank().slots[1].slot,4);
 assert.equal(JSON.parse(x.memory.getItem(STORAGE_KEY)).activeRun.setup.phase,'reset');
 y.go('mount');const old=y.current(),next=adoptWorkingProgram(old,createSession({...createExample(),sampleId:'post-recovery-new-coupon'}));
 assert.equal(y.store.replace(old,next).ok,true);y.adopt(next);y.go('power');
 key(y,'save');key(y,'setRaw',{value:5});key(y,'enter');
 const final=JSON.parse(x.memory.getItem(STORAGE_KEY));assert.equal(final.activeRun.sampleId,'post-recovery-new-coupon');assert.equal(final.programBank.revision,3);
 assert.deepEqual(final.programBank.slots.map(q=>q.slot),[3,4,5]);
 assert.deepEqual(restoreSession(final.activeRun).device.program,y.current().device.program);
});

test('every ordinary write and replacement uses exact canonical current custody, including runtime-only timing and epoch',()=>{
 const x=setup();x.go('power');x.go('mount');
 const canonical=x.current(),raw=x.memory.getItem(STORAGE_KEY),writes=x.memory.writes;
 assert.ok(Object.isFrozen(canonical)&&Object.isFrozen(canonical.device)&&Object.isFrozen(canonical.events));
 const foreign=createSession({...createExample(),sampleId:'foreign-unmounted'});
 const alternative=advanceSession(foreign,{type:'power',now:3000}).session;
 const denied=applyDurably(foreign,{type:'power',now:3000},x.store);
 assert.equal(denied.ok,false);assert.equal(denied.blocked,true);
 assert.equal(x.store.write(alternative).ok,false);
 assert.equal(x.store.replace(foreign,createSession({...createExample(),sampleId:'bad-replacement'})).ok,false);
 assert.equal(x.store.replace(canonical,foreign).ok,false,'Actual mounted workpiece must still be removed first.');
 const genuineTrial=advanceSession(canonical,{type:'trial',now:3000});
 assert.equal(x.store.commitAction(canonical,{type:'trial',now:3000},alternative).ok,false);
 const forged={...canonical,device:{...canonical.device,stageReadyAt:canonical.device.stageReadyAt+1234}};
 assert.deepEqual(snapshotSession(forged),snapshotSession(canonical));assert.equal(x.store.matchesCurrent(forged),false);
 assert.equal(applyDurably(forged,{type:'trial',now:3000},x.store).ok,false);
 assert.equal(x.store.write({...genuineTrial.session,epoch:genuineTrial.session.epoch+1}).ok,false);
 assert.equal(x.memory.getItem(STORAGE_KEY),raw);assert.equal(x.memory.writes,writes);
 assert.equal(x.store.archives().length,0);
 const actual=applyDurably(canonical,{type:'trial',now:3000},x.store);
 assert.equal(actual.ok,true);assert.ok(x.store.matchesCurrent(actual.session));assert.ok(Object.isFrozen(actual.session));
 assert.equal(x.memory.writes,writes+1);
});
test('raw live programAdopt or direct bank events cannot fabricate local slot provenance; explicit historical import remains distinct',()=>{
 const x=setup(),raw=x.memory.getItem(STORAGE_KEY),a={type:'programAdopt',config:createProgram(),sourceSlot:{slot:200,revision:512},now:0};
 const direct=applyDurably(x.current(),a,x.store);assert.equal(direct.ok,false);
 const deceptive=advanceSession(x.current(),a);assert.equal(deceptive.ok,true,'Historical typed replay recognizes the event.');
 assert.equal(x.store.write(deceptive.session).ok,false);
 assert.equal(x.store.commitAction(x.current(),a,deceptive.session).ok,false);
 const incoming=advanceSession(createSession({...createExample(),sampleId:'foreign-raw-with-forged-slot'}),a).session;
 assert.equal(x.store.replace(x.current(),incoming).ok,false);
 assert.equal(x.memory.getItem(STORAGE_KEY),raw);assert.equal(x.memory.writes,0);assert.equal(x.store.programBank().revision,0);
 // The same self-consistent event explicitly imported as a historical
 // run is not authentication of a current local bank slot, and cannot
 // create or overwrite a memory entry.
 const historical=restoreSession(snapshotSession(incoming));
 const accepted=x.store.replace(x.current(),historical);assert.equal(accepted.ok,true);
 assert.deepEqual(accepted.session.device.program.sourceSlot,{slot:200,revision:512});
 assert.equal(x.store.programInfo(200).slotRevision,null);assert.equal(x.store.programBank().revision,0);
});
test('actual unreadable storage cannot expose invented bank metadata; raw recovery and neutral export remain distinct',()=>{
 for(const storage of [undefined,{getItem:()=>{throw Error('read denied');},setItem:()=>{throw Error('unexpected write');}}]){
  const journal=createSessionStore(storage);
  assert.equal(journal.programUnavailable,true);assert.equal(journal.recoveryBlocked,false);
  assert.equal(journal.recoveryRaw(),null);assert.equal(journal.programInfo(1),null);
  assert.throws(()=>journal.programBank(),/unavailable/);
  assert.throws(()=>journal.programPreview(emptyBank()),/unavailable/);
  assert.equal(journal.write(journal.initial).ok,false);
  assert.equal(journal.replace(journal.initial,createSession({...createExample(),sampleId:'replacement-refused'})).ok,false);
  assert.equal(applyDurably(journal.initial,{type:'power',now:0},journal).ok,false);
  assert.equal(snapshotSession(journal.initial).revision,0);assert.equal(journal.initial.device.power,false);
 }
 const badRaw='malformed historical record',saved=new Memory([[STORAGE_KEY,badRaw]]),blocked=createSessionStore(saved);
 assert.equal(blocked.programUnavailable,true);assert.equal(blocked.recoveryBlocked,true);assert.equal(blocked.recoveryRaw(),badRaw);
 assert.equal(blocked.programInfo(1),null);assert.throws(()=>blocked.programBank(),/raw recovery/);assert.equal(saved.writes,0);
});

test('first denied presentation consumes a private memory plan even when lease/raw storage later appear restored',()=>{
 let held=true;const x=setup(new Memory(),()=>held);
 x.go('power');key(x,'plus');key(x,'save');const current=x.current(),raw=x.memory.getItem(STORAGE_KEY),writes=x.memory.writes;
 const prepare=()=>{const plan=x.store.prepareProgramAction(current,{type:'programKey',key:'enter',now:x.now()});return [plan,advanceSession(current,plan.action).session];};
 const [revoked,postRevoked]=prepare();held=false;
 assert.equal(x.store.writePrepared(postRevoked,revoked).ok,false);held=true;
 assert.equal(x.store.writePrepared(postRevoked,revoked).ok,false);
 const [stale,postStale]=prepare();x.memory.data.set(STORAGE_KEY,'mismatched external raw');
 assert.equal(x.store.writePrepared(postStale,stale).ok,false);x.memory.data.set(STORAGE_KEY,raw);
 assert.equal(x.store.writePrepared(postStale,stale).ok,false);
 assert.equal(x.memory.writes,writes);assert.equal(x.memory.getItem(STORAGE_KEY),raw);assert.equal(x.store.programBank().revision,0);
 const [fresh,postFresh]=prepare();const success=x.store.writePrepared(postFresh,fresh);
 assert.equal(success.ok,true);assert.equal(x.store.programBank().revision,1);assert.equal(x.memory.writes,writes+1);
 assert.equal(x.store.writePrepared(postFresh,fresh).ok,false);
});
