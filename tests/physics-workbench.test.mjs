import test from 'node:test';
import assert from 'node:assert/strict';
import * as kit from '../public/simulations/foundry/probe-bench.js';
import {advance,receipt,stage} from '../public/simulations/foundry/probe-state.js';
import {setup,forecast,sweep,view,recalled} from '../public/simulations/foundry/physics.js';
import {fixture} from './helpers/palace-workbench.mjs';

const copy=s=>JSON.parse(JSON.stringify(s));
function ready(key){
 const l=kit.resolve(key),m=kit.workflow(l),s=m.createBench();
 function hit(k,d=1){
   const r=m.operate(s,k,d);assert.ok(r.ok,k+' '+r.message);
 }
 function mount(){
   assert.ok(m.place(s,'probe','chuck',[],true).ok);hit('lock');
   if(receipt(stage(l,s)))hit('align');
   while(s.offset)hit('align',-1);
 }
 function file(){
   hit('run');m.tick(s,3);
   assert.equal(s.history.length,s.index+1);
   assert.ok(m.restore(copy(s)));
 }
 function next(){
   hit('lock');m.place(s,'probe','shelf',[],true);
   assert.ok(advance(l,s,false));mount();
 }
 function knob(key){
   const index=setup(l).knobs.findIndex(x=>x.key===key);
   assert.notEqual(index,-1);while(s.physics.knob!==index)hit('param');
 }
 mount();return {l,m,s,hit,mount,file,next,knob};
}

test('29 configurable models retain ordered physical outputs, reproducible trials and serializable state',()=>{
 for(const l of kit.lines){
   const {m,s,hit}=ready(l.key),{knobs,n}=setup(l);
   const {model,c,ac}=view(l,s);
   assert.equal(model.channels.length,n,l.key);assert.equal(model.alerts,0,l.key);
   assert.ok(model.assumptions.length&&model.metrics.length&&!model.holds.length);
   assert.ok(c&&(!ac||ac.point.gain>0));assert.ok(new Set(knobs.map(x=>x.key)).size===knobs.length);
   assert.ok(model.channels.every((c,i)=>c.channel===i+1));
   const original=copy(s),points=sweep(l,s).points;
   assert.ok(points.length>=2);assert.deepEqual(original,s);
   for(const k of knobs){
     assert.ok(k.stage>0&&k.stage<=l.total&&k.min<=k.nominal&&k.max>=k.nominal&&k.step>0);
     hit(k.nominal===k.max?'minus':'trim');assert.ok(m.restore(copy(s)),k.key);
     hit('normal');hit('param');
   }
   hit('channel',-1);hit('contactTest');hit('contactTest');
   const report=kit.passport(l,s).physics;
   assert.equal(report.captures.length,1);assert.equal(report.captures[0].c.channel,s.physics.channel);
   assert.deepEqual(report.selected.c,report.captures[0].c);
   assert.ok(m.restore(copy(s)));
 }
});

test('64D stage-specific snapshots preserve past decisions, future settings, virtual rework and aborted trials',()=>{
 const {l,s,hit,m,file,next,knob}=ready('03');
 knob('dxUm');hit('stride');hit('trim');
 const reference=view(l,s).ref.ac.point.impedanceOhm;
 const shifted=view(l,s);
 assert.ok(shifted.ac.point.impedanceOhm>1.9*reference);
 hit('contactTest');assert.ok(!m.operate(s,'lock').ok);assert.ok(!m.operate(s,'trim').ok);
 assert.ok(!m.operate(s,'run').ok);hit('contactTest');
 hit('run');m.tick(s,.1);hit('run');assert.equal(s.history.length,0);
 for(let i=0;i<6;i++){
   file();if(i<5){assert.deepEqual(s.history[i].fabrication.values,{});next();}
 }
 assert.equal(s.history[5].fabrication.values.dxUm,5);
 assert.ok(!m.operate(s,'normal').ok);
 next();knob('dxUm');hit('normal');file();
 assert.equal(s.history[5].fabrication.values.dxUm,5);
 assert.deepEqual(s.history[6].fabrication.rework,['dxUm']);
 const data=kit.passport(l,s,true).physics;
 assert.equal(data.readings.length,64);
 assert.equal(data.readings[31].tray.impedanceOhm,reference);
 assert.equal(data.captures[0].ac.point.impedanceOhm,shifted.ac.point.impedanceOhm);
 const replay=recalled(l,s);
 assert.deepEqual(replay.delta,['Mask X']);
 assert.equal(replay.prior.ac.point.impedanceOhm,shifted.ac.point.impedanceOhm);
 assert.equal(replay.current.ac.point.impedanceOhm,reference);
 assert.ok(data.parameterSweep.points.some(x=>x.value===0));
 next();knob('depthUm');hit('minus');assert.ok(!m.operate(s,'run').ok);
 assert.equal(s.history.length,7);hit('normal');file();
});

test('Faulted probes remain measurable through acquisition. The logical ID check stays independent',()=>{
 const {l,s,m,hit,file,next,knob}=ready('03');
 knob('neckUm');hit('stride');hit('trim');hit('trim');
 for(let i=0;i<l.total;i++){file();if(i+1<l.total)next();}
 const final=kit.passport(l,m.restore(copy(s)));
 assert.ok(final.identity.ok);
 assert.ok(final.physics.selected.c.open);assert.equal(final.physics.selected.ac.point.gain,0);
 assert.equal(final.physics.paths.filter(c=>c.open).length,1);
 hit('contactTest');hit('channel');assert.ok(view(l,s).ac.point.gain>.8);
 assert.equal(forecast(l,s).channels[31].open,true);
});

test('Older serials migrate. Unsafe test positions, bogus targets and out-of-bounds settings are rejected',()=>{
 const {m,s,hit,knob,file}=ready('03');
 const legacy=copy(s);delete legacy.physics;assert.ok(m.restore(legacy));
 knob('neckUm');hit('trim');file();
 const old=copy(s);delete old.history[0].fabrication;delete old.physics;assert.ok(m.restore(old));
 for(const mutation of [
   o=>o.physics.values.neckUm=-1,o=>o.physics.targets.neckUm=65,o=>o.physics.knob=-1,
   o=>o.physics.channel=65,o=>o.physics.tests=[{}],o=>o.physics.step=77,
   o=>o.physics.page=10,o=>o.physics.load=5,o=>o.physics.freq=10,
   o=>o.physics.values.invented=55,o=>o.history[0].fabrication.values.neckUm=.02,
   o=>{o.locked=false;o.physics.down=true;o.ack=false;}
 ]){
   const changed=copy(s);mutation(changed);assert.equal(m.restore(changed),null);
 }
});

for(const [xr,height] of [[false,1.62],[true,1.16],[true,1.62]])test('Use all analyzer controls with carrier and contact interlocks · '+xr+' '+height,t=>{
 const l=kit.resolve('03'),m=kit.workflow(l);
 const app=fixture(t,xr,height,'pilot',m.restore,m.pilotKey);
 app.room.openProbe(kit,l.key);app.step(2);
 const hand=xr&&app.hand();
 function hit(id){
   const name='Control · '+id;
   if(xr){assert.ok(hand.tap(name),id);app.step(2);}else app.click(name);
 }
 if(xr){assert.ok(hand.grip('Grip · probe'));app.step(1);hand.drop('Socket · chuck');}
 else app.click('Grip · probe','Socket · chuck');
 hit('lock');hit('scope');assert.equal(app.state().physics.page,1);
 for(let i=0;i<8;i++)hit('param');
 hit('stride');hit('trim');assert.equal(app.state().physics.values.dxUm,5);
 hit('minus');assert.equal(app.state().physics.values.dxUm,undefined);
 hit('trim');hit('normal');hit('trim');
 hit('contactTest');hit('lock');assert.equal(app.state().locked,true);
 hit('channel');hit('frequency');hit('inputLoad');
 const data=app.room.probeReport().physics;
 assert.equal(data.selected.c.channel,42);assert.equal(data.fixture.hz,3000);assert.equal(data.fixture.inputMeg,1000);
 hit('scope');assert.equal(app.state().physics.page,3);
 hit('scope');assert.equal(app.state().physics.page,4);
 hit('contactTest');assert.equal(app.state().physics.tests.length,1);
 hit('scope');assert.equal(app.state().physics.page,5);
 hit('channel');assert.equal(recalled(l,app.state()).channel,42);
 hit('scope');assert.equal(app.state().physics.page,0);
 hit('lock');assert.equal(app.state().locked,false);
});
