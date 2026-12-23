import assert from 'node:assert/strict';
import test from 'node:test';
import {automatic} from '../public/simulations/foundry/probe-automatic.js';
import {resolve,lines} from '../public/simulations/foundry/probe-catalog.js';
import {applyWear,specimen} from '../public/simulations/foundry/probe-specimen.js';
import {makeSolid} from '../public/simulations/foundry/probe-bench.js';
import {receiveProbe,probeWear} from '../src/lib/crystal-palace/foundry/handoff.js';
import {selected,probeItem as item} from '../src/lib/crystal-palace/foundry/device.js';
import {createBench,storageSnapshot,restore,operate,place,tick,lift,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {resetReliability,initLab} from '../src/lib/crystal-palace/interface/state.js';
import {readMeter} from '../src/lib/crystal-palace/assembly/network.js';
import {sample} from '../src/lib/crystal-palace/interface/record.js';
import {specimen as snapshot,heightAt,column} from '../src/lib/crystal-palace/imaging/specimen.js';
import {raster} from '../src/lib/crystal-palace/imaging/specimen-image.js';
import {fixture} from './helpers/palace-workbench.mjs';
import * as T from 'three';

const copy=s=>JSON.parse(JSON.stringify(s));
const check=q=>assert.ok(q.ok,q.message);
function build(line=resolve('03')){
  const d=automatic(line),m=d.model,s=m.createBench();
  for(const key of ['autoRate','autoRate','automatic'])check(m.operate(s,key));
  for(let i=0;i<4000&&d.status(s).mode==='running';i++){
    m.tick(s,.16);
    if(d.ready(s))d.travel(s);
  }
  if(line.key==='03')s.physics.channel=1;
  const packet=specimen(line,s);
  assert.ok(packet.finished);
  return {packet,line,carrier:s};
}
function resume(s){
  const r=restore(copy(storageSnapshot(s)));
  assert.ok(r);
  assert.deepEqual(copy(r),copy(s));
  return r;
}
const act=(s,...keys)=>keys.forEach(k=>typeof k==='number'?tick(s,k):Array.isArray(k)?check(place(s,...k)):check(operate(s,k)));
const dock='rec-dock',lock='record:10-11:lock',pick='record:10-11:path';
const stress='durability:14-10:',arm=stress+'mode',clamp=stress+'lock',run=stress+'run';
const image='micro:12-01:';
test('Same fabricated 64D · dry test, field, phasor, archive, fatigue, failure and retest',()=>{
  const {packet,line,carrier}=build(),s=createBench(),first=packet.contacts[0];
  check(receiveProbe(s,packet));
  assert.equal(s.locations[item],dock);
  const input=copy(packet);
  packet.contacts[0].open=true;
  assert.equal(selected(s).open,false);
  act(s,[item,'09-03'],['hi','tp1'],['lo','tp3']);
  assert.equal(readMeter(s,'09-03').status,'invalid');
  act(s,['lo','tp2'],'bench:09-03:key');
  assert.equal(s.assembly.meters['09-03'].saved.serial,packet.serial);
  assert.equal(s.assembly.meters['09-03'].saved.ohms,first.seriesOhm);
  assert.equal(lift(s,item).ok,false);
  act(s,['hi','restHI'],['lo','restLO'],[item,dock],lock,
    ['rec-lead1','rec-in1'],['rec-lead2','rec-in2'],'record:10-10:take');
  assert.equal(s.lab.record.clip.serial,packet.serial);
  assert.equal(s.lab.record.clip.pads[0].gain,first.gain);
  assert.equal(operate(s,pick).ok,false);
  assert.equal(place(s,item,'img-12-01').ok,false);
  act(s,lock,[item,'img-12-01'],image+'lock',image+'scan',2,image+'lock');
  const prior=s.lab.imaging.frames.at(-1).sample;
  assert.deepEqual(prior.origin,[first.xUm,first.yUm]);
  assert.deepEqual(prior.labels,packet.materials);
  assert.equal(prior.serial,packet.serial);
  assert.ok(Math.abs(heightAt(prior,0,0)-.12)<1e-7);
  assert.ok(column(prior,0,0).length>=5);
  assert.equal(heightAt(prior,500,0),null);
  assert.ok(raster(prior,95,65,{mode:'bright',fov:120,x:0,y:0,z:0,dof:1,blur:.3,gain:1}).length>0);
  act(s,[item,'img-14-10'],clamp,run,5);
  assert.equal(selected(s).seriesOhm,first.seriesOhm);
  act(s,arm,run,.08);
  assert.equal(receiveProbe(s,input).station,'14-10');
  const r=resume(s);
  resetReliability(r);
  const wear=probeWear(r,packet.serial);
  assert.ok(wear.contacts[0].addedOhm>0&&!wear.contacts[0].open);
  assert.ok(applyWear(line,carrier,wear));
  const reread=specimen(line,carrier).contacts[0];
  for(const k of ['seriesOhm','impedanceOhm','gain'])assert.ok(Math.abs(selected(r)[k]-reread[k])<1e-8,k);
  assert.equal(applyWear(line,carrier,wear),false);
  act(r,clamp,arm,run,6,clamp,[item,'09-03'],['hi','tp1'],['lo','tp2'],'bench:09-03:key');
  assert.equal(readMeter(r,'09-03').status,'open');
  act(r,['hi','restHI'],['lo','restLO'],[item,dock],lock);
  assert.equal(sample(r).channels[0].status,'OPEN');
  assert.equal(sample(r).channels[1].status,'OK');
  assert.ok(r.lab.record.clip.channels[0].live);
  assert.equal(prior.sites[0].cracked,false);
  assert.equal(snapshot(r,item).sites[0].cracked,true);
  assert.ok(applyWear(line,carrier,probeWear(r,packet.serial)));
  assert.equal(specimen(line,carrier).contacts[0].open,true);
  act(r,lock,pick);
  assert.equal(selected(r).id,2);
  assert.ok(selected(r).seriesOhm>0);
  check(operate(r,pick,-1));
  assert.equal(selected(r).open,true);
  resume(r);
});
test('Serial ownership, version replay, incompatible seats, missing XY and guarded exchange',()=>{
  const {packet}=build(),s=initLab(createBench()),poly=build(resolve('04-poly')).packet;
  act(s,['rec-ref',dock]);
  assert.equal(receiveProbe(s,packet).ok,false);
  act(s,['rec-ref','rec-home']);
  check(receiveProbe(s,packet));
  act(s,lock);
  assert.equal(receiveProbe(s,poly).ok,false);
  act(s,lock,[item,'img-12-01']);
  assert.equal(receiveProbe(s,poly).ok,false);
  act(s,[item,dock]);
  check(receiveProbe(s,poly));
  assert.equal(s.lab.probe.serial,poly.serial);
  check(receiveProbe(s,packet));assert.equal(s.lab.probe.serial,packet.serial);
  const restored=resume(s);
  assert.equal(receiveProbe(restored,{...packet,serial:'bad',finished:false}).ok,false);
  const tamper=copy(s);tamper.history.find(e=>e.packet).packet.contacts[0].id=99;
  assert.equal(restore(tamper),null);
  const missing=build(resolve('07')).packet;
  missing.channel=8; // Distributed common return has no single optical coordinate.
  assert.equal(missing.contacts[7].xUm,null);
  check(receiveProbe(s,missing));
  assert.equal(place(s,item,'img-12-01').ok,false);
  const phantom=build(resolve('09-np2m')).packet;
  assert.equal(receiveProbe(s,phantom).ok,false);
});
test('Physical route packets retain exact identity, optional geometry and support limits',()=>{
  for(const line of lines){
    const {packet}=build(line),s=createBench();
    const result=receiveProbe(s,packet);
    if(!packet.materials.length){assert.equal(result.ok,false);continue;}
    check(result);
    assert.deepEqual(selected(s),packet.contacts[packet.channel-1]);
    assert.equal(restore(copy(s))?.lab?.probe?.serial,packet.serial);
    assert.equal(probeWear(s,'missing'),null);
    const spec=snapshot(s,item);
    if(spec)assert.equal(spec.serial,packet.serial);
    if(line.key==='03')assert.ok(makeSolid(T,packet.key,packet).isGroup);
  }
});
for(const height of [1.16,1.62])test('XR integrated grip, dial, transport and relock at '+height,t=>{
  const {packet}=build(),s=createBench();
  check(receiveProbe(s,packet));
  const {room,step,state,hand,note}=fixture(t,true,height,'pilot',restore,pilotKey);
  localStorage.setItem(pilotKey,JSON.stringify(s));
  const h=hand();
  const go=id=>{room.command(id);step();};
  go('record');
  const tap=k=>{assert.ok(h.tap('Control · '+k),k);step();};
  const carry=(r,slot)=>{
    assert.ok(h.grip('Grip · '+item));step();
    assert.ok(room.holding,note());
    go(r);h.drop('Socket · '+slot);
    assert.equal(state().locations[item],slot,note());
  };
  assert.equal(state().locations[item],dock);
  tap(pick);assert.equal(state().lab.probe.channel,2);
  tap(lock);assert.equal(state().lab.record.locked,true);tap(lock);
  carry('micro','img-12-01');tap(image+'lock');tap(image+'scan');step(8);tap(image+'lock');
  assert.equal(state().lab.imaging.frames.at(-1).sample.serial,packet.serial);
  carry('durability','img-14-10');tap(clamp);tap(run);step(22);tap(clamp);
  assert.equal(state().lab.durability.stations['14-10'].last.serial,packet.serial);
  carry('record',dock);
});
