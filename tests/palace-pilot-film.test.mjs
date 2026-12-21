import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFilm,restoreFilm,filmAction,stepFilm,seatFilm,atFilm,canSeatFilm,canLiftFilm,
  probeReading,scanX,stylusNm,surfaceNm,filmSlots,filmIds
} from '../src/lib/crystal-palace/pilot/film.js';

const copy=x=>JSON.parse(JSON.stringify(x));
const good=result=>assert.ok(result.ok,result.message);
const near=(v,w,tol=1e-11)=>assert.ok(Math.abs(v-w)<=tol,`${v} ≉ ${w}`);
const check=s=>assert.deepEqual(restoreFilm(copy(s)),s);
const run=(s,key,value)=>good(filmAction(s,key,value));
function preset(seconds=10){
  const s=createFilm();
  good(seatFilm(s,'blank','chamber'));
  run(s,'door');
  run(s,'duration',seconds);
  run(s,'deposit');
  return s;
}
function coated(seconds=10){
  const s=preset(seconds);
  stepFilm(s,seconds/5);
  run(s,'door');
  return s;
}

test('16-11 transfer preserves identity and protects a second hand’s reserved seat',()=>{
  const s=createFilm();
  assert.equal(atFilm(s,'rackB',['blank']),null);
  assert.equal(canLiftFilm(s,'blank',['blank']).ok,false);
  const initial=copy(s);
  assert.equal(seatFilm(s,'reference','rackB',['blank']).ok,false);
  assert.equal(seatFilm(s,'reference','chamber').ok,false);
  assert.equal(seatFilm(s,'blank','undersized').ok,false);
  assert.equal(seatFilm(s,'blank','constructor').ok,false);
  assert.equal(canSeatFilm(s,'__proto__','rackB').ok,false);
  assert.deepEqual(s,initial);
  good(seatFilm(s,'blank','stylus'));
  good(seatFilm(s,'reference','rackB'));
  good(seatFilm(s,'blank','rackA'));
  good(seatFilm(s,'blank','rackA'));
  assert.equal(s.seq,3);
  assert.deepEqual(s.locations,{reference:'rackB',blank:'rackA'});
  assert.deepEqual(s.coupons,initial.coupons);
  check(s);
});

test('03-03 enforces calibration, door, reservation, shutter, and rollback on abort',()=>{
  const s=createFilm();
  good(seatFilm(s,'blank','chamber'));
  assert.equal(filmAction(s,'deposit').ok,false);
  assert.equal(filmAction(s,'door',undefined,['blank']).ok,false);
  run(s,'door');
  assert.equal(canLiftFilm(s,'blank').ok,false);
  const rate=s.deposition.rate;
  s.deposition.rate=null;
  assert.equal(filmAction(s,'deposit').ok,false);
  s.deposition.rate=rate;
  run(s,'deposit');
  assert.equal(s.deposition.shutter,true);
  for(const action of ['duration','deposit','door'])assert.equal(filmAction(s,action).ok,false);
  stepFilm(s,.5);
  near(s.deposition.angle,Math.PI/2);
  near(s.deposition.progress,.25);
  assert.equal(s.coupons.blank.nm,0);
  check(s);
  run(s,'abort');
  stepFilm(s,3);
  assert.equal(s.deposition.shutter,false);
  assert.equal(s.coupons.blank.revision,0);
  assert.equal(s.coupons.blank.nm,0);
  assert.equal(s.history.at(-1).kind,'abort');
  check(s);
});

test('03-03 dose doubles the step and halves the independently inverted resistance',()=>{
  for(const secs of [10,20]){
    const s=coated(secs);
    good(seatFilm(s,'blank','stylus'));
    run(s,'scan');
    stepFilm(s,4);
    const expected=10*secs;
    assert.equal(s.scan.heightNm,expected);
    good(seatFilm(s,'blank','probe'));
    run(s,'tips');
    const r=probeReading(s);
    near(r.sheetOhms,100/expected);
    near(r.voltageMv,Math.LN2/Math.PI*100/expected);
    assert.equal(s.coupons.reference.nm,100);
    assert.equal(s.coupons.blank.lastScan.revision,s.coupons.blank.lastProbe.revision);
    check(s);
  }
});

test('05-01 stylus footprint rounds the edge, reverses exactly, and reports flat off-edge',()=>{
  const s=createFilm(),c=s.coupons.reference;
  assert.equal(surfaceNm(c,.10),0);
  assert.equal(surfaceNm(c,.60),100);
  assert.equal(surfaceNm(c,.99),0);
  assert.equal(surfaceNm(c,.5,.94),0);
  assert.equal(surfaceNm(c,1,.90),null);
  assert.equal(surfaceNm(c,.5,.99),null);
  near(stylusNm(c,.32-200/1e8),100+Math.sqrt(1000**2-200**2)-1000,1e-6);
  good(seatFilm(s,'reference','stylus'));
  assert.equal(filmAction(s,'hood',undefined,['reference']).ok,false);
  run(s,'hood');
  assert.equal(canLiftFilm(s,'reference').ok,false);
  run(s,'scan');
  assert.equal(filmAction(s,'reverse').ok,false);
  assert.equal(filmAction(s,'position').ok,false);
  assert.equal(filmAction(s,'hood').ok,false);
  near(scanX(s),.12);
  stepFilm(s,2);
  near(scanX(s),.32);
  assert.equal(s.scan.trace.length,101);
  assert.equal(s.scan.heightNm,null);
  stepFilm(s,2);
  const forward=s.scan.trace;
  assert.equal(forward.length,201);
  assert.equal(s.scan.heightNm,100);
  run(s,'reverse');
  run(s,'scan');
  near(scanX(s),.52);
  stepFilm(s,4);
  assert.deepEqual(s.scan.trace,forward.slice().reverse());
  assert.equal(s.scan.heightNm,100);
  for(const position of ['bare','film']){
    run(s,'position',position);
    run(s,'scan');
    stepFilm(s,4);
    assert.equal(s.scan.heightNm,0);
    assert.ok(s.scan.trace.every(v=>v===(position==='bare'?0:100)));
  }
  run(s,'hood');
  good(seatFilm(s,'reference','rackA'));
  assert.equal(s.scan.heightNm,null);
  assert.deepEqual(s.scan.trace,[]);
  check(s);
});

test('05-06 lost contacts and an uncoated dielectric cannot produce a live reading',()=>{
  const s=createFilm();
  assert.equal(filmAction(s,'tips').ok,false);
  good(seatFilm(s,'blank','probe'));
  run(s,'tips');
  assert.equal(probeReading(s).ok,false);
  run(s,'tips');
  good(seatFilm(s,'blank','rackB'));
  good(seatFilm(s,'reference','probe'));
  run(s,'tips');
  assert.equal(canLiftFilm(s,'reference').ok,false);
  assert.equal(filmAction(s,'shield').ok,false);
  for(const current of [1,5,10]){
    run(s,'current',current);
    const forward=probeReading(s);
    near(forward.voltageMv,forward.currentMa*Math.LN2/Math.PI);
    run(s,'polarity');
    const reverse=probeReading(s);
    near(forward.currentMa,-reverse.currentMa);
    near(forward.voltageMv,-reverse.voltageMv);
    near(forward.sheetOhms,reverse.sheetOhms);
    near(reverse.sheetOhms,1);
  }
  run(s,'contact');
  assert.equal(probeReading(s).voltageMv,null);
  assert.equal(probeReading(s).currentMa,-10);
  assert.equal(probeReading(s).sheetOhms,null);
  run(s,'contact');
  near(probeReading(s).sheetOhms,1);
  run(s,'tips');
  assert.equal(probeReading(s).ok,false);
  run(s,'shield');
  assert.equal(canLiftFilm(s,'reference').ok,false);
  check(s);
});

test('revising a film invalidates only that specimen’s readings and bounds accumulated thickness',()=>{
  const s=coated();
  good(seatFilm(s,'blank','probe'));
  run(s,'tips');run(s,'tips');
  good(seatFilm(s,'blank','stylus'));
  run(s,'scan');stepFilm(s,4);
  good(seatFilm(s,'blank','chamber'));
  run(s,'door');
  run(s,'deposit');stepFilm(s,2);
  assert.equal(s.coupons.blank.nm,200);
  assert.equal(s.coupons.blank.revision,2);
  assert.equal(s.coupons.blank.lastProbe,null);
  assert.equal(s.coupons.blank.lastScan,null);
  run(s,'duration',40);
  for(let i=0;i<2;i++){run(s,'deposit');stepFilm(s,8)}
  assert.equal(s.coupons.blank.nm,1000);
  assert.equal(filmAction(s,'deposit').ok,false);
  check(s);
});

test('independent simultaneous jobs replay identically at headset and desktop cadences',()=>{
  const baseline=preset(20);
  good(seatFilm(baseline,'reference','stylus'));
  run(baseline,'scan');
  const expected=copy(baseline);
  stepFilm(expected,4);
  for(const fps of [30,60,72,90,120]){
    let s=copy(baseline);
    for(let i=0;i<fps*4;i++){
      stepFilm(s,1/fps);
      if(i===fps+1){s=restoreFilm(copy(s));assert.ok(s)}
    }
    assert.deepEqual(s,expected);
    stepFilm(s,5);
    assert.deepEqual(s,expected);
  }
});

test('a delayed frame logs simultaneous sessions in time order',()=>{
  const s=preset(40);
  good(seatFilm(s,'reference','stylus'));
  run(s,'scan');
  const frequent=copy(s);
  stepFilm(s,8);
  for(let i=0;i<8*90;i++)stepFilm(frequent,1/90);
  assert.deepEqual(s,frequent);
  assert.equal(s.history.at(-2).kind,'scan');
  assert.equal(s.history.at(-1).kind,'deposit');
});

test('restore rejects corrupted history, impossible machine locks and forged sensor data',()=>{
  const s=preset(20);
  good(seatFilm(s,'reference','stylus'));
  run(s,'scan');stepFilm(s,1);
  check(s);
  for(const f of [
    t=>t.locations.reference='chamber',t=>t.locations.blank='rackB',t=>t.coupons.reference.nm=90,
    t=>t.deposition.open=true,t=>t.deposition.angle=NaN,t=>t.scan.trace[0]=1,t=>t.scan.id='blank',
    t=>t.probe.down=true,t=>t.probe.currentMa=0,t=>t.history[0].to='rackA',t=>t.seq++
  ]){
    const t=copy(s);f(t);assert.equal(restoreFilm(t),null);
  }
  for(const value of [null,undefined,true,12,{},[{}]])assert.equal(restoreFilm(value),null);
});

test('long randomized sessions conserve custody and survive history truncation',()=>{
  const s=createFilm();
  const actions=['door','hood','shield','duration','deposit','abort','position','reverse','scan','tips','contact','polarity','current'];
  let seed=7;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
  const pick=a=>a[Math.floor(random()*a.length)];
  for(let i=0;i<2000;i++){
    const held=random()<.2?[pick(filmIds)]:[];
    if(random()<.45)seatFilm(s,pick(filmIds),pick(filmSlots),held);
    else filmAction(s,pick(actions),undefined,held);
    stepFilm(s,random(),held);
    assert.equal(new Set(Object.values(s.locations)).size,2);
    assert.ok(restoreFilm(s),'invalid state on operation '+i);
  }
  assert.equal(s.history.length,96);
  check(s);
});

test('a coupon and cable share the pilot bench across stops and a saved run',async()=>{
  const {createBench,restore,place,lift,operate,tick,home}=await import('../src/lib/crystal-palace/pilot/bench.js');
  const {readSignal}=await import('../src/lib/crystal-palace/pilot/signal.js');
  let s=createBench();
  const held=['blank','plugA'];
  good(lift(s,'blank',[]));
  good(lift(s,'plugA',['blank']));
  assert.equal(place(s,'blank','out1',held,true).ok,false);
  assert.equal(place(s,'plugA','chamber',held,true).ok,false);
  good(place(s,'blank','chamber',held,true));
  assert.equal(home(s,'plugA'),'hookA');
  good(operate(s,'door',undefined,['plugA']));
  good(operate(s,'duration',1,['plugA']));
  good(operate(s,'deposit',undefined,['plugA']));
  assert.equal(s.film.deposition.seconds,20);
  good(place(s,'plugA','out1',['plugA'],true));
  good(place(s,'plugB','ch1',['plugB'],true));
  good(operate(s,'output',undefined,[]));
  tick(s,1.75,[]);
  const saved=copy(s);
  s=restore(saved);
  assert.ok(s);
  assert.equal(s.film.deposition.shutter,true);
  assert.equal(readSignal(s.signal).status,'LIVE');
  assert.equal(readSignal(s.signal,['plugB']).status,'UNPATCHED');
  good(place(s,'plugB','parkScope',['plugB'],true));
  tick(s,2.25,[]);
  assert.equal(s.film.coupons.blank.nm,200);
  assert.equal(s.film.coupons.blank.revision,1);
  good(operate(s,'door',undefined,[]));
  good(place(s,'blank','stylus',['blank'],true));
  good(operate(s,'scan',undefined,[]));
  tick(s,4,[]);
  assert.equal(s.film.scan.heightNm,200);
  good(place(s,'blank','probe',['blank'],true));
  good(operate(s,'tips',undefined,[]));
  s=restore(copy(s));
  assert.ok(s);
  near(probeReading(s.film).sheetOhms,.5);
  assert.equal(readSignal(s.signal).status,'UNPATCHED');
  good(place(s,'plugB','ch1',['plugB'],true));
  assert.equal(readSignal(s.signal).status,'LIVE');
  near(probeReading(s.film).sheetOhms,.5);
});
