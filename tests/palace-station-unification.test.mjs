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
