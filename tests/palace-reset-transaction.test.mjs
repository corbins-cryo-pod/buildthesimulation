import test from 'node:test';
import assert from 'node:assert/strict';
import {resetTransaction} from '../src/lib/crystal-palace/pilot/reset-transaction.js';
import {historyEntry} from '../src/lib/crystal-palace/instrument-history.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};

test('single flight freezes a normal snapshot before waiting and installs only after durable archive',async()=>{
  const waiting=deferred(),calls=[];
  let original={serial:'wafer-1',history:[{id:'08-02'}]},stored=JSON.stringify(original);
  const gate=resetTransaction({
    capture(){calls.push('capture');return stored;},
    async archive(raw){calls.push('archive');assert.equal(raw,stored);await waiting.promise;},
    commit(raw){assert.equal(JSON.parse(raw).serial,original.serial);calls.push('commit');stored='fresh';return true;}
  });
  const first=gate.run();assert.equal(gate.pending,true);const duplicate=gate.run();
  assert.equal(first,duplicate);assert.deepEqual(calls,['capture','archive']);
  assert.match(stored,/wafer-1/);
  waiting.resolve();
  assert.equal(await first,true);assert.equal(gate.pending,false);assert.equal(stored,'fresh');
  assert.deepEqual(calls,['capture','archive','commit']);
});

test('archive rejection cannot call replacement even when ordinary active storage works',async()=>{
  let stored='old',allowArchive=false,reasons=[],replacementAttempts=0;
  const gate=resetTransaction({
    capture:()=>stored,
    archive:async()=>{if(!allowArchive)throw Error('archive unavailable');},
    commit(){replacementAttempts++;stored='fresh';return true;},
    onFailure:error=>reasons.push(error.message)
  });
  assert.equal(await gate.run(),false);assert.equal(stored,'old');assert.equal(replacementAttempts,0);
  assert.deepEqual(reasons,['archive unavailable']);
  // A user can persist the retained run without getting an unsafe reset.
  stored='old with new observation';allowArchive=true;
  assert.equal(await gate.run(),true);assert.equal(stored,'fresh');assert.equal(replacementAttempts,1);
});

test('external exit invalidates delayed installation; a new retry can start before old archive settles',async()=>{
  const old=deferred(),next=deferred();let commits=0,archives=0;
  const gate=resetTransaction({
    capture:()=>({serial:'one'}),
    archive:async()=>{await [old,next][archives++].promise;},
    commit(){commits++;return true;}
  });
  const first=gate.run();gate.invalidate();
  assert.equal(gate.pending,false);
  const retry=gate.run();assert.notEqual(first,retry);assert.equal(gate.pending,true);
  old.resolve();
  assert.equal(await first,false);assert.equal(commits,0);assert.equal(archives,2);
  assert.equal(gate.pending,true,'old completion cannot clear new pending ticket');
  next.resolve();
  assert.equal(await retry,true);assert.equal(commits,1);assert.equal(gate.pending,false);
});

test('replacement write failure returns false after archive; caller can retry the frozen state',async()=>{
  const original={serial:'one',settings:{volts:4}};let current=original,quota=true,archived=[],errors=[];
  const gate=resetTransaction({
    capture:()=>JSON.stringify(current),
    archive:async raw=>{archived.push(raw);},
    commit(raw){
      const next=JSON.parse(raw);next.serial='two';next.settings.volts=0;
      if(quota)throw Error('quota');
      current=next;return true;
    },
    onFailure:e=>errors.push(e.message)
  });
  assert.equal(await gate.run(),false);
  assert.equal(current,original);assert.deepEqual(current,{serial:'one',settings:{volts:4}});
  assert.deepEqual(errors,['quota']);quota=false;
  assert.equal(await gate.run(),true);
  assert.equal(archived[0],archived[1]);assert.equal(current.serial,'two');assert.equal(current.settings.volts,0);
});

test('frozen run contains normal reload metadata and exact event station provenance',()=>{
  const state={version:1,serial:'CP-03-A',key:'03',visited:['09-06'],rackRevision:11,
    history:[{id:'08-02',slot:'04-05',instrument:{station:'09-05'}},{control:'lock:08-02'}]};
  const item=historyEntry(JSON.stringify(state),'probes',new Set(state.visited));
  state.history.length=0;state.visited.length=0;state.rackRevision++;
  assert.equal(item.serial,'CP-03-A');assert.equal(item.route,'03');assert.equal(item.events,2);
  assert.deepEqual(item.stations,['09-06','09-05','08-02','04-05']);
  assert.deepEqual(item.snapshot.visited,['09-06']);assert.equal(item.snapshot.rackRevision,11);
  assert.throws(()=>historyEntry('null','probes',[]),/Invalid run snapshot/);
});
