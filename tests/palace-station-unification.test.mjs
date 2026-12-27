import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/palace-workbench.mjs';
import * as pilot from '../src/lib/crystal-palace/pilot/bench.js';
import * as device from '../src/lib/crystal-palace/foundry/model.js';
import {sharedRack} from '../src/lib/crystal-palace/pilot/shared-rack.js';
import {historyEntry} from '../src/lib/crystal-palace/instrument-history.js';

test('a patched generator and scope serve both specimens, including return from the device route',t=>{
  const {room,click,step,state}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey);
  click('Grip · plugA','next','Socket · out1','Control · output','Control · hz',
    'back','Grip · plugB','next','next','Socket · ch1');
  const first=state();
  assert.deepEqual(first.signal.locations,{plugA:'out1',plugB:'ch1'});
  assert.equal(first.signal.output,true);
  assert.equal(first.signal.hz,2000);
  room.start('lift',11);step();
  click('Control · ac-load');
  room.save();
  const raw=JSON.parse(localStorage.getItem(device.pilotKey));
  const second=device.restore(raw);
  assert.ok(second);
  assert.deepEqual(second.signal.locations,first.signal.locations);
  assert.equal(second.signal.load,50);
  assert.equal(second.signal.hz,2000);
  assert.equal(second.history.filter(e=>e.kind==='signal-rack').length,1);
  room.start('signal',2);step();
  const returned=state();
  assert.equal(returned.signal.load,50);
  assert.equal(returned.signal.output,true);
  assert.deepEqual(returned.signal.locations,first.signal.locations);
  assert.deepEqual(returned.film.locations,first.film.locations);
  raw.history.find(e=>e.kind==='signal-rack').signal.locations.plugB='out1';
  assert.equal(device.restore(raw),null);
});

test('cold entry selects the newest valid rack and avoids duplicating transfers for a ticking clock',()=>{
  const film=pilot.createBench(),wafer=device.createBench();
  film.signal.vpp=8;
  const rack=sharedRack(()=>({revision:15,signal:film.signal}));
  assert.equal(rack.enter(device.pilotKey,wafer,10,device.connectSignal),15);
  assert.equal(wafer.signal.vpp,8);
  wafer.signal.phase=.75;
  assert.equal(rack.publish(wafer),15);
  assert.equal(rack.enter(device.pilotKey,wafer,15,device.connectSignal),15);
  assert.equal(wafer.history.length,1);
  wafer.signal.load=50;
  assert.equal(rack.publish(wafer),16);
  assert.equal(film.signal.load,1e6);
  const bad=sharedRack(()=>({revision:27,signal:{...film.signal,wave:'invalid'}}));
  assert.equal(bad.enter(device.pilotKey,wafer,16,device.connectSignal),16);
  assert.equal(wafer.signal.load,50);
});

test('a stale room cannot replace newer experiment data from another tab',t=>{
  const {room,click}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey);
  const newer=pilot.createBench();newer.signal.hz=5000;
  const raw=JSON.stringify(newer);
  localStorage.setItem(pilot.pilotKey,raw);
  click('next','Control · output');
  room.save();room.end();
  assert.equal(localStorage.getItem(pilot.pilotKey),raw);
});

test('a reset preserves one replayable workpiece snapshot indexed by the stations involved',()=>{
  const wafer=device.createBench();
  device.connectSignal(wafer,pilot.createBench().signal);
  const saved=historyEntry(JSON.stringify(device.storageSnapshot(wafer)),'lift',new Set(['09-06','09-05']));
  wafer.history.length=0;
  assert.deepEqual(saved.stations,['09-06','09-05']);
  assert.equal(saved.events,1);
  assert.equal(device.restore(saved.snapshot).history.length,1);
  const other=historyEntry(JSON.stringify({key:'03',history:[
    {instrument:{station:'08-02'}},{id:'02-01'},{control:'lock:08-02'},{control:3}]}),'probes',['08-02']);
  assert.equal(other.route,'03');
  assert.deepEqual(other.stations,['08-02','02-01']);
});

test('failed archive freezes real station controls and preserves the old active run; retry only navigates after success',async t=>{
  let resolveArchive,rejectArchive,captures=[];
  const defer=()=>new Promise((yes,no)=>{resolveArchive=yes;rejectArchive=no;});
  let archive=defer();
  const {room,click,step,state,note,ray}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey,undefined,
    (raw,route,stations)=>{captures.push({raw,route,stations});return archive;});
  room.start('signal',1);step();click('Control · output');assert.equal(state().signal.output,true);
  const original=localStorage.getItem(pilot.pilotKey);
  room.command('reset');const pending=room.command('reset');
  assert.equal(captures.length,1);assert.equal(room.holding,true);
  room.command('reset');room.command('back');room.start('lift');
  const e={pointerId:9,clientX:100,clientY:100};
  const output=ray('Control · output');
  assert.equal(room.pointer('down',e,output),true);room.pointer('up',e,output);step(20);
  assert.equal(localStorage.getItem(pilot.pilotKey),original);
  assert.equal(captures.length,1);
  rejectArchive(Error('injected archive failure'));
  assert.equal(await pending,false);
  assert.match(note(),/current run retained/);
  assert.equal(localStorage.getItem(pilot.pilotKey),original);
  assert.equal(state().signal.output,true);
  archive=defer();
  room.command('reset');const retry=room.command('reset');
  assert.equal(captures.length,2);
  assert.ok(pilot.restore(JSON.parse(captures[1].raw)).signal.output);
  assert.ok(captures[1].stations.includes('09-06'));
  resolveArchive(101);
  assert.equal(await retry,true);assert.equal(state().signal.output,false);
});

test('leaving a pending physical workbench cancels installation without dropping its old state',async t=>{
  let complete;
  const archive=new Promise(yes=>{complete=yes;});
  const {room,click,step,state,covered}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey,undefined,()=>archive);
  room.start('signal',1);step();click('Control · output');
  room.command('reset');const pending=room.command('reset');
  room.end();assert.equal(room.active,false);assert.equal(covered.size,0);
  complete(42);assert.equal(await pending,false);
  assert.ok(pilot.restore(JSON.parse(localStorage.getItem(pilot.pilotKey))).signal.output);
  room.start('signal',1);step();assert.equal(state().signal.output,true);
});

test('archive success cannot publish an unsaved replacement signal to the shared rack',()=>{
  const rack=sharedRack(()=>null),film=pilot.createBench(),wafer=device.createBench();
  film.signal.hz=5000;rack.enter(pilot.pilotKey,film,0,pilot.connectSignal);
  const candidate=pilot.createBench(),pending=rack.stage(candidate);
  assert.equal(pending.revision,2);
  // A storage error discards the staged write; the still-live signal is unchanged.
  assert.equal(rack.enter(device.pilotKey,wafer,0,device.connectSignal),1);
  assert.equal(wafer.signal.hz,5000);
  pending.commit();rack.enter(device.pilotKey,wafer,0,device.connectSignal);
  assert.equal(wafer.signal.hz,candidate.signal.hz);
});

test('a storage change by another tab during retention cannot be overwritten by reset',async t=>{
  let complete;
  const archive=new Promise(yes=>{complete=yes;});
  const {room,click,step,state,note}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey,undefined,()=>archive);
  room.start('signal',1);step();click('Control · output');
  assert.equal(state().signal.output,true);
  room.command('reset');const pending=room.command('reset');
  const newer=pilot.createBench();newer.signal.hz=5000;
  const raw=JSON.stringify(newer);localStorage.setItem(pilot.pilotKey,raw);
  complete(11);assert.equal(await pending,false);
  assert.match(note(),/Another tab changed/);
  assert.equal(room.save(),false);assert.equal(localStorage.getItem(pilot.pilotKey),raw);
});

test('an in-place Phase IV reset operates on a detached state and preserves earlier fabrication',async t=>{
  let fail=true,archived;
  const {room,state,note}=fixture(t,false,1.62,'record',device.restore,device.pilotKey,undefined,
    async raw=>{archived=JSON.parse(raw);if(fail)throw Error('archive rejected');return 1;});
  const before=state(),raw=localStorage.getItem(device.pilotKey);
  room.command('reset');assert.equal(await room.command('reset'),false);
  assert.match(note(),/current run retained/);
  assert.equal(localStorage.getItem(device.pilotKey),raw);
  assert.equal(state().lab.run,before.lab.run);
  fail=false;
  room.command('reset');assert.equal(await room.command('reset'),true);
  const after=state(),previous=device.restore(archived);
  assert.ok(previous);assert.equal(previous.lab.run,before.lab.run);
  assert.equal(after.lab.run,before.lab.run+1);
  assert.deepEqual(after.wafers,before.wafers);
});

test('Escape cancels the transaction without leaving the route and a retry can leave before old archive settles',async t=>{
  let finishOld,finishNew,calls=0;
  const old=new Promise(resolve=>{finishOld=resolve;}),fresh=new Promise(resolve=>{finishNew=resolve;});
  const {room,click,step,state,covered,note}=fixture(t,false,1.62,'signal',pilot.restore,pilot.pilotKey,undefined,
    ()=>[old,fresh][calls++]);
  room.start('signal',1);step();click('Control · output');assert.ok(state().signal.output);
  const raw=localStorage.getItem(pilot.pilotKey);
  room.command('reset');const first=room.command('reset');room.command('cancel');
  assert.equal(room.active,true);assert.equal(room.holding,false);
  assert.match(note(),/replacement canceled/);assert.equal(localStorage.getItem(pilot.pilotKey),raw);
  room.command('reset');const retry=room.command('reset');assert.equal(calls,2);assert.equal(room.holding,true);
  finishOld(1);assert.equal(await first,false);assert.equal(room.holding,true);
  room.command('exit');assert.equal(room.active,false);assert.equal(covered.size,0);
  finishNew(2);assert.equal(await retry,false);assert.equal(localStorage.getItem(pilot.pilotKey),raw);
  room.start('signal',1);step();assert.ok(state().signal.output);
});
