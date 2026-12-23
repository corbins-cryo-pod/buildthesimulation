import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from 'three';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {stationDriver} from '../public/simulations/foundry/probe-station.js';
import {receipt} from '../public/simulations/foundry/probe-state.js';
import {fixture} from './helpers/palace-workbench.mjs';

function host(){
  let state={state:'idle'},calls=0,poses=0;
  return {
    attach(id,title,info,params){
      calls++;
      const group=new Group(),model=new Group();
      for(const name of [...info.hideNodes,'transport','rotor','lid_pivot','Dry_holder_carriage','Dry_door_pivot']){
        const g=new Group();g.name=name;model.add(g);
      }
      state={state:'ready',group,models:[model],mode:'fixture',id,actions:[],params};
    },
    status:()=>state,geometry:()=>state,
    get calls(){return calls;},get poses(){return poses;},
    step(phase,key){
      assert.ok(!state.paused);
      state.actions.push({command:'control-'+phase,phase});
      return state.last={key,phase,ok:true,done:true};
    },
    panel(){state.panel=true;return true;},
    pose(ops,hide){if(hide?.length)poses++;},
    pause(on){state.paused=on;},rate(speed){state.speed=speed;},
    detach(){state={state:'idle'};}
  };
}
for(const [xr,h] of [[false,1.62],[true,1.16],[true,1.62]])test('Installed 64D · grip, align, release, and native panel at '+h+' m, XR '+xr,t=>{
  const device=host(),line=kit.resolve('03'),m=kit.workflow(line);
  const {scene,room,hand,step,click,state,covered,note}=fixture(t,xr,h,'pilot',m.restore,m.pilotKey,device);
  room.openProbe(kit,line.key);step(2);
  assert.equal(scene.getObjectByName('Probe workstation'),undefined);
  assert.ok(scene.getObjectByName('Probe transfer stands'));
  assert.equal(covered.size,0);
  const k=xr&&hand();
  function hit(id){
    const name='Control · '+id;
    if(xr){assert.ok(k.tap(name),id);step(2);}else click(name);
  }
  function move(slot){
    if(xr){assert.ok(k.grip('Grip · probe'));step(1);k.drop('Socket · '+slot);}
    else click('Grip · probe','Socket · '+slot);
  }
  hit('panel');assert.ok(device.status().panel);
  const serial=state().serial;
  for(const x of line.steps){
    const check=(v,what)=>assert.ok(v,x.title+' · '+what+' · '+note());
    check(state().index===x.ordinal-1,'arrival');
    check(covered.size===0,'machine must remain visible');
    move('chuck');check(state().seat==='chuck','handoff');
    hit('lock');step(9);check(state().locked,'lock');
    for(let i=0;i<7&&!state().ack&&(state().offset||receipt(x));i++)hit('align');
    check(!state().offset,'zero');hit('run');step(14);
    const r=state().history.at(-1);
    check(r?.ordinal===x.ordinal,'history');
    check(r.serial===serial&&r.instrument.station===x.station,'actual destination and serial');
    if(!receipt(x))check(r.instrument.actions.some(a=>['run','test'].includes(a.phase)),'panel action');
    if(x.ordinal===6)check(r.instrument.seated&&device.poses,'original aligner mount');
    hit('lock');step(9);check(!state().locked,'release');
    move('shelf');check(state().seat==='shelf','return');
    if(x.ordinal<line.total)hit('next');
  }
  room.command('exit');
  assert.equal(device.status().state,'idle');
});
test('Installed fleet visits the specified stations for every configuration',t=>{
  const device=host(),{room,step,covered,note}=fixture(t,true,1.16,'pilot',null,null,device);
  const stations=new Set();
  let stops=0;
  for(const l of kit.lines){
    room.openProbe(kit,l.key);step(1);
    for(const key of ['autoRate','autoRate','automatic'])room.command(key);
    for(let i=0;i<110;i++){
      step(20);
      if(room.probeReport().automation.mode==='manual')break;
    }
    const report=room.probeReport();
    assert.equal(report.completed,l.total,l.key+' · '+note());
    assert.equal(covered.size,0);
    for(const [i,{record:r}] of report.stages.entries()){
      assert.equal(r.recordedBy,'automatic');
      assert.equal(r.instrument.station,l.steps[i].station);
      if(r.instrument.kind==='record')assert.deepEqual(r.instrument.actions,[]);
      stations.add(r.instrument.station);stops++;
    }
  }
  assert.equal(stops,346);assert.equal(stations.size,36);
});
test('Loading, missing landmarks, interlock, retry, takeover and exit',()=>{
  const device=host(),line=kit.resolve('03'),d=stationDriver(line,device);
  const s=d.model.createBench(),stop=i=>({station:line.steps[i].station});
  s.index=5; s.history=Array(5).fill({});s.offset=0;d.visit(s,stop(5));
  const h=device.status();
  h.state='loading';
  d.control(s,'automatic');
  const advance=(n=50)=>{while(n--)d.model.tick(s,.2);};
  advance();assert.equal(s.seat,'shelf');assert.equal(h.actions.length,0);
  d.pause(s);assert.equal(h.paused,true);
  d.control(s,'automatic');h.state='ready';
  const original=device.step;
  device.step=(phase,key)=>{
    const r=original(phase,key);
    if(phase==='run')r.done=false;
    return r;
  };
  advance();assert.equal(s.history.length,5);assert.ok(s.running);
  d.pause(s);advance();assert.equal(s.history.length,5);
  d.control(s,'automatic');
  h.state='error';h.message='interlocked';advance();
  assert.equal(s.history.length,5);assert.equal(d.status(s).problem,'interlocked');
  device.step=original;
  const attach=device.attach;
  device.attach=(...args)=>{attach(...args);device.status().models=[];};
  d.control(s,'automatic');
  advance();assert.equal(s.history[5].instrument.kind,'staged');assert.equal(s.history.length,6);
  assert.ok(!s.history[5].instrument.seated);
  d.detach();assert.equal(device.status().state,'idle');
});

test('Leaving a running machine never files or reuses an interrupted exercise',()=>{
  const device=host(),line=kit.resolve('03'),d=stationDriver(line,device);
  const s=d.model.createBench(),stop={station:line.steps[5].station};
  s.index=5;s.history=Array(5).fill({});s.offset=1;d.visit(s,stop);d.control(s,'automatic');
  for(let i=0;i<150&&!s.running;i++)d.model.tick(s,.2);
  assert.ok(s.running);const first=device.status();
  d.pause(s);d.detach();d.visit(s,stop);
  assert.equal(d.status(s).mode,'manual');
  for(let i=0;i<60;i++)d.model.tick(s,.2);
  assert.equal(s.history.length,5);assert.equal(device.status().actions.length,0);
  assert.equal(s.seat,'chuck');assert.equal(s.locked,false);
  d.control(s,'automatic');
  for(let i=0;i<120;i++)d.model.tick(s,.2);
  assert.equal(s.history.length,6);
  assert.deepEqual(s.history[5].instrument.actions.map(x=>x.phase),['load','lock','run','free','park']);
  assert.notEqual(device.status(),first);
});

test('The portable contact and a suspended view cannot start a process',()=>{
  const h=host(),line=kit.resolve('03'),d=stationDriver(line,h),m=d.model,s=m.createBench();
  s.index=5;s.history=Array(5).fill({});s.offset=2;s.fault=1;
  d.visit(s,{station:'02-01'});
  assert.ok(m.place(s,'probe','chuck',[],true).ok);
  assert.ok(m.operate(s,'lock').ok);
  d.suspend(s,true);
  for(let i=0;i<20;i++)m.tick(s,.2);
  assert.equal(d.display().insertion,0);
  assert.equal(h.status().paused,true);
  d.suspend(s,false);
  for(let i=0;i<20;i++)m.tick(s,.2);
  assert.ok(m.operate(s,'contactTest').ok);
  assert.ok(m.operate(s,'contactTest').ok);
  assert.equal(m.operate(s,'run').ok,false);
  assert.deepEqual(h.status().actions.map(a=>a.phase),['load','lock']);
});
