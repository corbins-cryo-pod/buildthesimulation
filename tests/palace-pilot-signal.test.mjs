import test from 'node:test';
import assert from 'node:assert/strict';
import {createBncPatchState} from '../src/lib/crystal-palace/bnc-patch-state.js';
import {getBncPorts} from '../src/lib/crystal-palace/bnc-port-catalog.js';
import {
  createSignal,restoreSignal,canLiftSignal,canSeatSignal,seatSignal,atSignal,
  signalAction,stepSignal,readSignal,measureTrace,signalSteps,signalPatchSnapshot
} from '../src/lib/crystal-palace/pilot/signal.js';

function close(actual,expected,tolerance=1e-7) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual-expected)<=tolerance,
            actual+' should be within '+tolerance+' of '+expected);
}
function attach(reversed=false) {
  const s=createSignal();
  assert.ok(seatSignal(s,'plugA',reversed?'ch1':'out1').ok);
  assert.ok(seatSignal(s,'plugB',reversed?'out1':'ch1').ok);
  return s;
}
function live() {
  const s=attach();
  signalAction(s,'output');
  return s;
}

test('mobile cable has two independent grips, typed sockets and exclusive reservations',()=>{
  const s=createSignal();
  assert.equal(canLiftSignal(s,'plugA',['plugA']).ok,false);
  assert.equal(canLiftSignal(s,'plugB',['plugA']).ok,true);
  assert.equal(canLiftSignal(s,'foreign').ok,false);
  assert.equal(canSeatSignal(s,'plugB','hookA',['plugA']).ok,false);
  assert.equal(canSeatSignal(s,'plugA','hookA',['plugA']).ok,true);
  assert.equal(atSignal(s,'hookA',['plugA']),null);
  assert.equal(atSignal(s,'hookA'),'plugA');
  for(const target of ['ext','unknown','__proto__','hookB','ch2']) {
    assert.equal(seatSignal(s,'plugA',target).ok,false);
    assert.equal(s.locations.plugA,'hookA');
  }
  assert.equal(seatSignal(s,'plugB','out1').ok,true);
  assert.equal(seatSignal(s,'plugA','out1').ok,false);
  assert.equal(seatSignal(s,'plugA','ext').ok,false);
  assert.equal(readSignal(s).connected,false);
  assert.equal(seatSignal(s,'plugA','ch1').ok,true);
  assert.equal(readSignal(s).connected,true);
  assert.equal(readSignal(s).status,'OUTPUT OFF');
  assert.equal(readSignal(s).trace.some(v=>v!==0),false);
  assert.equal(signalAction(s,'output').ok,true);
  assert.equal(readSignal(s).status,'LIVE');
  assert.deepEqual(readSignal(s),readSignal(live()));
});

test('lifting either end immediately interrupts acquisition and parked leads survive reload',()=>{
  for(const [end,holder] of [['plugA','parkGen'],['plugB','parkScope']]) {
    const s=live(), old=s.locations[end], baseline=readSignal(s);
    const disconnected=readSignal(s,[end]);
    assert.equal(disconnected.status,'UNPATCHED');
    assert.equal(disconnected.trace.length,0);
    assert.equal(disconnected.hz,null);
    assert.equal(disconnected.vpp,null);
    assert.deepEqual(readSignal(s),baseline); // canceled pick
    assert.ok(seatSignal(s,end,holder).ok);
    const copy=restoreSignal(JSON.parse(JSON.stringify(s)));
    assert.equal(copy.locations[end],holder);
    assert.equal(readSignal(copy).status,'UNPATCHED');
    assert.equal(seatSignal(copy,end,old).ok,true);
    assert.deepEqual(readSignal(copy),baseline);
    signalAction(copy,'output');
    assert.equal(readSignal(copy).live,false);
    assert.equal(readSignal(copy).hz,null);
  }
});

test('BNC patch interoperability follows Palace port IDs and measured voltages follow load',()=>{
  const s=live();
  const patch=createBncPatchState([...getBncPorts('09-05'),...getBncPorts('09-06')]);
  const snap=signalPatchSnapshot(s);
  assert.equal(snap.cables.length,1);
  assert.equal(patch.importJSON(snap).ok,true);
  const input={deviceId:'09-05',portId:'ch1'};
  close(patch.valueAt(input,.00025),1);
  const first=readSignal(s);
  assert.equal(first.trace.length,501);
  close(first.hz,1000);
  close(first.vpp,2e6/(1e6+50),.0002);
  close(first.vpp/s.scale,2,.001);
  close(1000/first.hz/s.sweep,5);
  signalAction(s,'load');
  const terminated=readSignal(s);
  close(terminated.vpp,1,.0001);
  close(terminated.hz,first.hz);
  assert.equal(patch.importJSON(signalPatchSnapshot(s,['plugB'])).ok,true);
  assert.equal(patch.valueAt(input,.00025),null);
});

test('sample counter, generator and scope controls remain independent',()=>{
  const s=live();
  const first=readSignal(s);
  signalAction(s,'hz');
  const second=readSignal(s);
  close(second.hz,2*first.hz);
  const stretched=measureTrace(second.trace,2*s.sweep*.001/50);
  close(stretched.hz,first.hz);
  signalAction(s,'sweep',-1);
  assert.equal(s.sweep,.1);
  close(readSignal(s).hz,second.hz);
  assert.deepEqual(readSignal(s).trace,first.trace);
  signalAction(s,'vpp',1);
  close(readSignal(s).vpp,2*first.vpp);
  signalAction(s,'scale',-2);
  assert.equal(readSignal(s).clipped,true);
  assert.equal(readSignal(s).vpp,null);
  assert.equal(readSignal(s).status,'CLIPPED');
  signalAction(s,'scale',2);
  signalAction(s,'sweep',-2);
  assert.equal(readSignal(s).status,'SHORT SWEEP');
  assert.equal(readSignal(s).hz,null);
  s.hz=10000; s.sweep=2;
  const coarse=readSignal(s);
  assert.equal(coarse.status,'UNDERSAMPLED');
  assert.equal(coarse.hz,null);
  assert.equal(coarse.vpp,null);
});

test('detented source, sweep and trigger changes preserve a stable trigger or allow a free sweep',()=>{
  for (const wave of signalSteps.wave) for(const slope of signalSteps.slope) {
    const s=live();
    s.wave=wave;
    s.slope=slope;
    signalAction(s,'trigger');
    const captured=readSignal(s);
    assert.equal(captured.locked,true);
    if (wave!=='square') close(captured.trace[0],s.trigger);
    assert.equal(captured.trace[1]>s.trigger,slope==='rising');
    close(captured.hz,s.hz);
    stepSignal(s,.0005);
    assert.deepEqual(readSignal(s).trace,captured.trace);
    s.trigger=4;
    const free=readSignal(s);
    assert.equal(free.status,'NO TRIGGER');
    stepSignal(s,.00025);
    const late=readSignal(s);
    assert.notDeepEqual(late.trace,free.trace);
    const resumed=restoreSignal(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(readSignal(resumed).trace,late.trace);
  }
});

test('saved controls and patch reject invalid states without mutating existing signal',()=>{
  const s=live(),original=structuredClone(s);
  for (const value of [-1,NaN,Infinity]) stepSignal(s,value);
  assert.equal(signalAction(s,'unknown').ok,false);
  assert.equal(signalAction(s,'hz',NaN).ok,false);
  assert.equal(signalAction(s,'hz',.25).ok,false);
  assert.deepEqual(s,original);
  for(const update of [
    {output:1},{version:2},{phase:1},{hz:0},{sweep:0},{scale:0},{load:-1},{wave:'noise'},
    {locations:{plugA:'out1',plugB:'out1'}},{locations:{plugA:'ext',plugB:'ch1'}},
    {locations:{plugA:['out1'],plugB:'ch1'}},{locations:null}
  ]) assert.equal(restoreSignal({...s,...update}),null);
  const restored=restoreSignal({...s,trace:[900]});
  assert.deepEqual(restored,s);
  restored.locations.plugB='hookA';
  assert.equal(s.locations.plugB,'ch1');
});

test('750 resolvable captures recover reference period within one display interval and amplitude within 1%',()=>{
  const s=live();
  let cases=0;
  for(const wave of signalSteps.wave) for(const slope of signalSteps.slope)
    for(const hz of signalSteps.hz) for(const sweep of signalSteps.sweep)
      for(const trigger of [-.5,-.25,0,.25,.5]) {
        const dt=sweep*.001/50;
        const cycles=hz*sweep*.01;
        if (cycles<2 || cycles>62.5) continue;
        Object.assign(s,{wave,slope,hz,sweep,trigger});
        const result=readSignal(s);
        assert.equal(result.status,'LIVE');
        close(1/result.hz,1/hz,dt);
        close(result.vpp,2e6/(1e6+50),.02);
        cases++;
      }
  assert.equal(cases,750);
});
