import assert from 'node:assert/strict';
import test from 'node:test';
import {Group} from 'three';
import {restore as readLab,pilotKey} from '../src/lib/crystal-palace/foundry/model.js';
import {phaseFixtures} from '../src/lib/crystal-palace/foundry/probe-fixtures.js';
import {receiversIX} from '../public/simulations/foundry/probe-receivers.js';
import {nativeStep} from '../public/simulations/foundry/probe-native-map.js';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {stationDriver} from '../public/simulations/foundry/probe-station.js';
import {paintProbe} from '../public/simulations/foundry/probe-adapter.js';
import {view} from '../public/simulations/foundry/physics.js';
import {receipt} from '../public/simulations/foundry/probe-state.js';
import {fixture} from './helpers/palace-workbench.mjs';

function host(){
  let state={state:'idle'},calls=0,poses=0;
  return {
    attach(id,title,info,params){
      calls++;
      const group=new Group(),model=new Group();
      const seat=receiversIX[id];
      for(const name of [...info.hideNodes,...(info.seat?[seat.node,...seat.required]:[]),
        'V12_ObjectPlate120','V12_ObjectStage','V12_FocusCarriage','V12_PlanApoFrontGlass',
        'holder_gold_plane','fine_table_xy','gross_workholder_slide','bond_head_pivot','wedge_inert_foot',
        'Stationary_platen_center_datum','Stationary_photo_platen_240mm_proxy','Dry_head_vertical_pivot_Y','Opaque_lifting_head_underface','Holder_plate_224mm','Holder_carriage','Holder_recess_lip','Hoist_lift','transport','rotor','lid_pivot','Dry_holder_carriage','Dry_door_pivot']){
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
  assert.deepEqual([...covered],['01-01']);
  assert.ok(scene.getObjectByName('Shared fixture · 01-01'));
  const k=xr&&hand();
  function hit(id){
    const name='Control · '+id;
    if(xr){assert.ok(k.tap(name),id);step(2);}else click(name);
  }
  function move(slot){
    if(xr){assert.ok(k.grip('Grip · probe'));step(1);k.drop('Socket · '+slot);}
    else click('Grip · probe','Socket · '+slot);
  }

  const serial=state().serial;
  for(const x of line.steps){
    const check=(v,what)=>assert.ok(v,x.title+' · '+what+' · '+note());
    check(state().index===x.ordinal-1,'arrival');
    const shared=phaseFixtures.has(x.station)&&(nativeStep(x).kind==='fixture'||x.station==='01-01');
    check(covered.size===Number(shared),'one active instrument');
    if(shared)assert.ok(covered.has(x.station)&&scene.getObjectByName('Shared fixture · '+x.station));
    if(x.ordinal===6){hit('panel');assert.ok(device.status().panel);}
    move('chuck');check(state().seat==='chuck','handoff');
    hit('lock');step(16);check(state().locked,'lock');
    for(let i=0;i<7&&!state().ack&&(state().offset||receipt(x));i++)hit('align');
    check(!state().offset,'zero');
    if(x.station==='05-07'){
      hit('tool/sweep');
      check(!state().running,'interlock on lifted tips');
      hit('tool/leftTip');step(9);
      hit('tool/rightTip');step(9);
      hit('tool/bias');hit('tool/sweep');
    }else hit('run');
    step(14);
    const r=state().history.at(-1);
    check(r?.ordinal===x.ordinal,'history');
    check(r.serial===serial&&r.instrument.station===x.station,'actual destination and serial');
    if(nativeStep(x).kind!=='record')check(r.instrument.actions.some(a=>['run','test'].includes(a.phase)),'panel action');
    if(x.station==='05-07'){
      const {ac}=view(line,state()),read=r.instrument.reading;
      check(read.dc.biasMv===50,'physical bias dial');
      check(read.impedanceOhm>0&&read.impedanceOhm===ac.point.impedanceOhm,'terminal impedance');
      check(read.signalUv>0&&read.signalUv===ac.transferUv,'loaded output');
      check(read.phaseDeg===ac.point.phaseDeg&&read.noiseUv===ac.totalUv,'phase and noise');
    }
    if(x.ordinal===6)check(r.instrument.seated&&device.poses,'original aligner mount');
    if(x.ordinal===14){
      check(r.instrument.kind==='native'&&r.instrument.seated,'dry XY workholder');
      const {channel,connectorPin}=r.instrument.registration;
      check(channel===32&&connectorPin===33&&r.instrument.reading.channel===channel,'same registered path');
    }
    hit('lock');step(16);check(!state().locked,'release');
    move('shelf');check(state().seat==='shelf','return');
    if(x.ordinal<line.total)hit('next');
  }
  hit('handoff');
  assert.equal(room.probeReport(),null,note());
  const saved=readLab(JSON.parse(localStorage.getItem(pilotKey)));
  assert.equal(saved.lab.probe.serial,serial);
  assert.equal(saved.route,'record');
  hit('record:10-11:path');
  room.openProbe(kit,line.key);step(2);
  assert.equal(room.probeReport().serial,serial);
  const returned=readLab(JSON.parse(localStorage.getItem(pilotKey)));
  assert.equal(returned.locations['rec-probe'],'probe-stock');
  assert.equal(returned.lab.probe,undefined);
  assert.equal(returned.lab.stowed[0].serial,serial);
  hit('handoff');
  const again=readLab(JSON.parse(localStorage.getItem(pilotKey)));
  assert.equal(again.lab.probe.serial,serial);
  assert.equal(again.lab.probe.channel,saved.lab.probe.channel+1);
  assert.equal(again.history.filter(e=>e.packet).length,1);
  room.command('exit');
  assert.equal(device.status().state,'idle');
});
test('Installed fleet visits the specified stations for every configuration',t=>{
  const device=host(),{room,step,covered,note}=fixture(t,true,1.16,'pilot',null,null,device);
  const stations=new Set();
  let stops=0,registered=0;
  for(const l of kit.lines){
    room.openProbe(kit,l.key);step(1);
    for(const key of ['autoRate','autoRate','automatic'])room.command(key);
    for(let i=0;i<110;i++){
      step(20);
      if(room.probeReport().automation.mode==='manual')break;
    }
    const report=room.probeReport();
    assert.equal(report.completed,l.total,l.key+' · '+note());
    assert.ok(covered.size<=1);
    const restored=kit.workflow(l).restore(JSON.parse(localStorage.getItem('palace.probe.1.'+l.key)));
    assert.equal(restored?.serial,report.serial,l.key+' serial');
    for(const [i,{record:r}] of report.stages.entries()){
      assert.equal(r.recordedBy,'automatic');
      assert.equal(r.instrument.station,l.steps[i].station);
      if(r.instrument.kind==='record')assert.deepEqual(r.instrument.actions,[]);
      assert.equal(r.instrument.seated,r.instrument.kind!=='record',l.key+' · '+i);
      assert.equal(r.instrument.kind,nativeStep(l.steps[i]).kind);
      if(r.instrument.seated)assert.equal(r.instrument.reading.serial,report.serial);
      if(r.instrument.receiver){
        registered++;
        const evidence=restored.history[i].instrument;
        assert.deepEqual(evidence.receiver,nativeStep(l.steps[i]).seat);
        assert.equal(evidence.process.operation,l.steps[i].title);
        assert.equal(evidence.reading.serial,restored.serial);
        assert.equal(evidence.process.channel,r.channel);
        if(l.id==='12'&&r.instrument.station==='03-12'){
          assert.ok(evidence.process.geometry.floorPrepared);
          assert.equal(evidence.process.geometry.capPrepared,i===7);
          assert.ok(!evidence.process.geometry.laminated);
        }
      }
      if(r.instrument.seated&&r.instrument.station==='09-03'){
        const {dc,seriesOhm}=r.instrument.reading;
        assert.equal(dc.biasMv,100);
        assert.equal(dc.limitMa,10);
        assert.equal(dc.currentMa,seriesOhm===null?0:Math.min(10,100/seriesOhm));
      }
      if(r.instrument.station==='05-01'&&r.instrument.seated)
        assert.equal(r.instrument.reading.profile.tips.length,10);
      stations.add(r.instrument.station);stops++;
    }
  }
  assert.equal(stops,346);assert.equal(stations.size,36);assert.equal(registered,48);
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
  advance();assert.equal(s.history.length,5);
  assert.match(d.status(s).problem,/Missing receiver/);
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

test('The clamped 64D registration cannot be changed or reused after release',()=>{
  const h=host(),line=kit.resolve('03'),d=stationDriver(line,h),m=d.model,s=m.createBench();
  s.index=13;s.history=Array(13).fill({});s.offset=1;
  d.visit(s,{station:'08-02'});
  const settle=()=>{for(let i=0;i<20;i++)m.tick(s,.2);};
  assert.ok(m.place(s,'probe','chuck',[],true).ok);
  assert.ok(m.operate(s,'lock').ok);settle();
  assert.equal(d.display().pair.channel,32);
  assert.equal(m.operate(s,'channel').ok,false);
  assert.equal(m.operate(s,'face').ok,false);
  assert.ok(m.operate(s,'align',-1).ok);
  assert.ok(m.operate(s,'lock').ok);settle();
  assert.equal(d.display().pair,null);
  assert.equal(h.calls,2);
  assert.ok(m.operate(s,'channel').ok);
  assert.ok(m.operate(s,'lock').ok);settle();
  assert.ok(m.operate(s,'run').ok);settle();
  const entry=s.history[13].instrument;
  assert.equal(entry.registration.channel,33);
  assert.equal(entry.reading.channel,33);
  assert.deepEqual(entry.slide,{widthMm:62,depthMm:38,maxHeightMm:5.6});
});

test('Summit screens use the loaded AC response and distinguish a symbolic site from a short',()=>{
  const words=[],ctx=new Proxy({fillText:v=>words.push(v)},{get:(o,k)=>o[k]??(()=>{})});
  const canvas={getContext:()=>ctx,refresh(){}};
  const show=(key,panel)=>{
    const line=kit.resolve(key),s=kit.workflow(line).createBench();
    s.locked=true;
    const step=line.steps.find(x=>x.station==='05-07')??line.steps.at(-1);
    words.length=0;
    paintProbe(line,canvas,panel,s,{info:{id:'05-07'},tip:[true,true],bias:10,
      sourcePoint:phaseFixtures.sourcePoint,step},true);
    return view(line,s);
  };
  const {ac}=show('03',1);
  assert.ok(words.includes(+ac.point.impedanceOhm.toPrecision(4)+' Ω'));
  assert.ok(words.includes('Output   '+(+ac.transferUv.toPrecision(4))+' µV'));
  show('16-flat',0);
  assert.ok(words.includes('No DC path'));
  assert.ok(!words.includes('0 Ω'));
});
