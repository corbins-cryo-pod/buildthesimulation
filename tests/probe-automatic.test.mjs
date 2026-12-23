import test from 'node:test';
import assert from 'node:assert/strict';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {automatic} from '../public/simulations/foundry/probe-automatic.js';
import {receipt,advance} from '../public/simulations/foundry/probe-state.js';
import {effects} from '../public/simulations/foundry/physics.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=s=>JSON.parse(JSON.stringify(s));
function session(line=kit.resolve('03')){
 const d=automatic(line),m=d.model,s=m.createBench();
 function hit(k,dir=1){const r=m.operate(s,k,dir);assert.ok(r.ok,k+' · '+r.message);}
 function play(until=()=>d.status(s).mode!=='running'){
   for(let i=0;i<4000;i++){
     if(until())return;
     m.tick(s,.16);
     if(d.ready(s)&&!until())assert.ok(d.travel(s));
   }
   assert.fail(line.key+' timeout '+d.status(s).caption);
 }
 return {line,d,m,s,hit,play};
}
test('Full replay uses manual records, reference labels and serials for every configuration',()=>{
 let total=0;
 for(const l of kit.lines){
   const {s,m,hit,play,d}=session(l),manual=kit.workflow(l),hand=manual.createBench();
   hand.serial=s.serial;
   hit('autoRate');hit('autoRate');hit('automatic');play();
   assert.equal(s.history.length,l.total,l.key+' '+d.status(s).caption);
   assert.equal(s.seat,'shelf');assert.ok(!s.running&&!s.locked&&!s.physics.down);
   assert.equal(s.physics.tests.length,1);
   assert.equal(s.physics.tests[0].recordedBy,'automatic');
   assert.ok(m.restore(copy(s)));
   assert.equal(d.status(m.restore(copy(s))).mode,'manual');
   for(const [i,x] of l.steps.entries()){
     assert.ok(manual.place(hand,'probe','chuck',[],true).ok);
     manual.operate(hand,'lock');
     if(receipt(x))manual.operate(hand,'align');
     while(hand.offset)manual.operate(hand,'align',-1);
     assert.ok(manual.operate(hand,'run').ok);manual.tick(hand,2);
     const {recordedBy,...entry}=s.history[i];
     assert.equal(recordedBy,'automatic');
     assert.deepEqual(entry,hand.history[i]);
     manual.operate(hand,'lock');manual.place(hand,'probe','shelf',[],true);
     if(i+1<l.total)assert.ok(advance(l,hand,false));
     total++;
   }
   assert.deepEqual(s.tests,hand.tests);
   assert.ok(!d.control(s,'automatic').ok);
   assert.equal(s.history.length,l.total);
 }
 assert.equal(total,346);
});
test('Pause freezes each phase, safe reload stays manual and playback never files twice',()=>{
 const {s,m,hit,play,d,line}=session(),seen=new Set();
 hit('automatic');
 play(()=>{
   const {phase}=d.status(s);
   if(phase&&!seen.has(phase)){
     seen.add(phase);
     hit('automatic');const saved=copy(s),before=d.status(s);
     m.tick(s,50);assert.deepEqual(copy(s),saved);assert.deepEqual(d.status(s),before);
     assert.equal(d.ready(s),false);assert.equal(m.lift(s).ok,false);
     const restored=m.restore(saved);assert.ok(restored,phase);
     assert.equal(d.status(restored).mode,'manual');
     assert.ok(!restored.running);
     assert.equal(restored.history.length,s.history.length);
     hit('automatic');
   }
   return d.status(s).mode==='manual';
 });
 for(const p of ['load','align','lock','accept','replay','travel','free','park','contact','read','lift'])assert.ok(seen.has(p),p);
 assert.equal(s.history.length,line.total);
 assert.equal(new Set(s.history.map(x=>x.ordinal)).size,line.total);
});
test('One stop, blocked aisle, takeover, test interlocks and resuming from partially completed manual work',()=>{
 const {s,m,hit,play,d}=session();
 assert.ok(!d.control(s,'automatic',['probe']).ok);
 hit('model');assert.ok(!d.control(s,'autoOnce').ok);hit('model');
 hit('autoOnce');play();assert.equal(s.history.length,1);assert.equal(s.index,0);
 hit('automatic');play(()=>d.ready(s));
 assert.equal(d.travel(s,'Obstructed'),false);assert.equal(s.index,0);
 assert.equal(d.status(s).caption,'Obstructed');
 hit('autoOnce');play();assert.equal(s.history.length,2);assert.equal(s.index,1);
 hit('automatic');play(()=>s.running);m.tick(s,.12);
 assert.ok(s.progress>0);hit('manual');
 assert.equal(s.running,false);assert.equal(s.progress,0);assert.ok(s.locked);
 assert.equal(s.history.length,2);
 hit('contactTest');assert.ok(!d.control(s,'automatic').ok);hit('contactTest');
 hit('fault');assert.ok(!d.control(s,'automatic').ok);hit('fault');
 hit('run');assert.ok(!d.control(s,'automatic').ok);m.tick(s,2);
 assert.equal(s.history.length,3);assert.ok(s.locked);
 hit('autoOnce');play();assert.equal(s.history.length,4);assert.equal(s.seat,'shelf');
 assert.equal(s.history[2].recordedBy,undefined);
 assert.equal(s.physics.tests.length,1);
});
test('Physical transfer hold returns control at the offending stage, preserving planned and filed defects',()=>{
 const {s,hit,play,d,line}=session();
 s.physics.values={siliconUm:22,dxUm:5};
 hit('automatic');play();
 assert.equal(s.index,7);assert.equal(s.history.length,7);assert.ok(s.locked);
 assert.equal(s.history[5].fabrication.values.dxUm,5);
 assert.equal(d.status(s).mode,'manual');
 assert.ok(kit.passport(line,s).physics.holds.length);
 hit('trim');hit('trim'); // stage 8 trench depth, 21 → 22 µm
 hit('automatic');play();
 assert.equal(s.history.length,line.total);
 const r=kit.passport(line,s).physics;
 assert.equal(r.holds.length,0);assert.equal(r.captures.length,1);
 assert.equal(r.captures[0].values.dxUm,5);
 assert.ok(r.captures[0].ac.transferUv<r.nominal.ac.transferUv);
});
for(const [xr,height] of [[false,1.62],[true,1.16],[true,1.62]])test('Operate playback from the physical deck · XR '+xr+' at '+height,t=>{
 const l=kit.resolve('03'),m=kit.workflow(l);
 const app=fixture(t,xr,height,'pilot',m.restore,m.pilotKey),{room,step,state,scene}=app;
 room.openProbe(kit,l.key);step(2);
 const hand=xr&&app.hand();
 function tap(name){
   const label='Control · '+name;
   if(hand)assert.ok(hand.tap(label),label);
   else {
     const r=app.ray(label),e={pointerId:1,clientX:100,clientY:100};
     assert.ok(room.pointer('down',e,r));room.pointer('up',e,r);
   }
   step(1);
 }
 tap('automatic');step(2);
 const tray=scene.getObjectByName('Probe workpiece · grip');
 assert.ok(tray.position.x>0&&tray.position.y>0);
 tap('automatic');const pos=tray.position.clone();step(15);
 assert.equal(room.probeReport().automation.mode,'paused');
 assert.ok(pos.equals(tray.position));
 tap('manual');assert.equal(tray.position.length(),0);
 tap('autoRate');tap('autoRate');assert.equal(room.probeReport().automation.rate,4);
 tap('autoOnce');step(20);assert.equal(state().history.length,1);
 assert.match(app.note(),/Stop filed/);
 tap('automatic');room.command('log');step(3);
 assert.equal(room.probeReport().automation.mode,'paused');room.command('log');
 tap('automatic');step(360);
 const r=room.probeReport();
 assert.equal(r.completed,l.total);assert.equal(r.automation.mode,'manual');
 assert.match(app.note(),/Complete/);
 assert.equal(r.physics.captures.length,1);assert.equal(state().seat,'shelf');
 tap('page');tap('select');assert.equal(state().fault,0);
 assert.ok(app.note().includes('No changes'));
});

test('Change comparisons reconstruct the filed endpoint without leaking planned edits into previous stops',()=>{
 const {d,m,line,s,hit,play}=session();
 s.physics.values={dxUm:5,siteFilmNm:5};s.physics.targets={siteFilmNm:32};
 hit('automatic');play(()=>s.history.length===6);
 hit('manual');const before=effects(line,s);
 assert.equal(before.events.length,1);
 const [window]=before.events;
 assert.equal(window.stage,6);
 assert.ok(window.before.response.impedanceOhm<201000);
 assert.ok(window.after.response.impedanceOhm>396000);
 assert.ok(window.after.response.signalUv>97);
 hit('automatic');play();
 const now=copy(s),all=effects(line,s);
 assert.equal(all.events.length,2);assert.deepEqual(all.events[0],window);
 assert.equal(all.events[1].edits[0].at,32);
 assert.equal(all.events[1].after.response.signalUv,0);
 assert.deepEqual(kit.passport(line,s,true).physics.changeHistory,all);
 assert.deepEqual(copy(s),now);
 assert.equal(d.status(s).mode,'manual');
 hit('page');assert.equal(s.page,4);hit('select');assert.equal(s.traceBack,1);
 assert.equal(s.fault,0);hit('select');assert.equal(s.traceBack,0);
 assert.ok(m.restore(copy(s)));
});
test('The workpiece stays on the same address and controls across automated handoffs',()=>{
 const {s,m,hit,play,line}=session(kit.resolve('02'));
 assert.ok(m.place(s,'probe','chuck',[],true).ok);hit('lock');hit('face');
 hit('channel',-1);hit('frequency');hit('inputLoad');
 const {channel,freq,load}=s.physics;
 hit('automatic');play();
 assert.equal(s.history.length,line.total);
 assert.ok(s.history.every(x=>x.bank===1));
 const last=s.physics.tests.at(-1);
 assert.equal(last.channel,channel);assert.equal(last.freq,freq);
 assert.equal(last.bank,1);assert.equal(last.load,load);
 assert.ok(m.restore(copy(s)));
});

test('A completed tray can be reclamped on the response screen for a read-only manual retest',()=>{
 const {m,s,hit,play}=session();
 hit('automatic');play();
 const record=copy(s.history);
 assert.equal(s.physics.page,2);
 assert.ok(m.place(s,'probe','chuck',[],true).ok);
 hit('lock');hit('contactTest');hit('channel');hit('contactTest');
 assert.equal(s.physics.tests.length,2);
 assert.equal(s.physics.tests[0].channel,32);
 assert.equal(s.physics.tests[1].channel,33);
 for(const id of ['run','trim','align','fault'])assert.equal(m.operate(s,id).ok,false);
 hit('lock');assert.ok(m.place(s,'probe','shelf',[],true).ok);
 assert.deepEqual(s.history,record);
 assert.deepEqual(m.restore(copy(s)).history,record);
});

test('Pre-adapter aligner handoffs survive reopening and cannot authorize a new operation',()=>{
  const {line,s,m,hit,play,d}=session(kit.resolve('04-poly'));
  hit('automatic');play(()=>s.index===1&&s.locked);
  const pending=copy(s);
  pending.ack=true;pending.offset=0;
  const resumed=m.restore(pending);
  assert.equal(resumed.serial,s.serial);
  assert.ok(!resumed.ack&&resumed.offset>0);
  assert.equal(m.operate(resumed,'run').ok,false);
  play();
  const saved=copy(s);
  for(const [index,entry] of saved.history.entries()){
    if(line.steps[index].station!=='02-01')continue;
    assert.equal(entry.fixtureFit,'adapted');
    Object.assign(entry,{fixtureFit:'incompatible',reference:true,alignment:null,
      instrument:{kind:'record',station:'02-01',seated:false,actions:[]}});
  }
  const restored=m.restore(saved);
  assert.deepEqual(restored.history,saved.history);
  assert.equal(d.status(restored).mode,'manual');
  saved.history[1].alignment=0;
  assert.equal(m.restore(saved),null);
});
