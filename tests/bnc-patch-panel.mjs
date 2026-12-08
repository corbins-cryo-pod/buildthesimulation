import assert from 'node:assert/strict';
import test from 'node:test';
import {buildBncSignalPreview,chooseBncDemo,summarizeBncCoverage} from '../src/lib/crystal-palace/bnc-patch-panel.js';
import {createBncPatchState} from '../src/lib/crystal-palace/bnc-patch-state.js';

const port=(deviceId,portId,direction,signal,extra={})=>({deviceId,portId,direction,signal,routable:true,...extra});
const generator=port('09-06','out-1','output','analog',{supportedFixture:'generator-output'});
const scope=port('09-05','ch1','input','analog',{supportedFixture:'scope-input'});
const output=port('09-02','out','output','analog');
const input=port('09-01','in','input','analog');
const inputsAlt=port('09-10','input-a','input','analog');
const expert=port('10-01','clamp-out','output','analog',{supportedFixture:'clamp-recording'});
const mode=port('09-06','ext-gate','bidirectional','trigger');
const ports=[expert,mode,scope,generator,output,input,inputsAlt];

test('the virtual demo favors the instrument-specific waveform generator and scope',()=>{
  const state=createBncPatchState(ports), first=chooseBncDemo(ports,state.snapshot());
  assert.equal(first.out,generator);assert.equal(first.input,scope);
  assert.equal(first.profile.kind,'analog');
  assert.equal(first.existing,false);
  state.connect(generator,scope);
  const alternate=chooseBncDemo(ports,state.snapshot());
  assert.equal(alternate.out,output);assert.equal(alternate.input,input);
  state.connect(output,input);
  assert.equal(chooseBncDemo(ports,state.snapshot()),null,'never select the clamp or mode-dependent input as a demo source');
});

test('the demo never overwrites existing test sources or disconnects a busy jack',()=>{
  const state=createBncPatchState(ports), source={kind:'analog',waveform:'square',amplitudeV:.3,frequencyHz:70};
  assert.ok(state.setSource(generator,source).ok);
  const result=chooseBncDemo(ports,state.snapshot());
  assert.equal(result.existing,true);
  assert.equal(result.profile.frequencyHz,70);
  assert.equal(state.snapshot().cables.length,0);
  state.startCable(scope);
  const free=chooseBncDemo(ports,state.snapshot());
  assert.notEqual(free.input,scope);
  assert.equal(state.snapshot().cables.length,1);
});

test('map counts separate verified placement from geometric inference and absence of evidence',()=>{
  const results=summarizeBncCoverage([
    {...generator,positionConfidence:'verified'},
    {...scope,stationPosition:[0,1,0],source:'https://manual.test/'},
    {...input,confidence:'approximate'},
    {...inputsAlt,source:'https://manual.test/',position:[0,0,0]},
    {...expert,placementConfidence:'verified',confidence:'inferred'},
  ]);
  assert.deepEqual(results,{verified:1,reconstructed:0,inferred:3,unknown:1,mapped:5,devices:5});
});

test('a receiver plot uses actual active virtual samples on a known timebase',()=>{
  const state=createBncPatchState(ports);
  const first=chooseBncDemo(ports,state.snapshot());
  const patch=state.connect(first.out,first.input);
  assert.equal(buildBncSignalPreview(state,state.describeCable(patch.id)),null);
  assert.ok(state.setSource(first.out,first.profile).ok);
  const trace=buildBncSignalPreview(state,state.describeCable(patch.id));
  assert.equal(trace.timeUnit,'ms');
  assert.equal(trace.duration,.1);
  assert.equal(trace.points.length,161);
  assert.equal(trace.points[20][1],.2);
  assert.equal(trace.points[60][1],-.2);
  for(const [t,v] of trace.points)assert.equal(v,state.valueAt(first.input,t));
  state.detachEnd(patch.id,1);
  assert.equal(buildBncSignalPreview(state,state.describeCable(patch.id)),null);
});
test('a logic receiver gets real low and high levels rather than an aliased 100 ms preview',()=>{
  const source=port('generator','sync','output','trigger');
  const sink=port('scope','ext','input','trigger');
  const state=createBncPatchState([source,sink]);
  const conn=state.connect(source,sink);
  assert.ok(state.setSource(source,{kind:'trigger',highV:1,frequencyHz:2}).ok);
  const trace=buildBncSignalPreview(state,state.describeCable(conn.id));
  assert.equal(trace.step,true);
  assert.equal(trace.duration,1);
  assert.equal(trace.timeUnit,'s');
  assert.equal(trace.recordedHigh,1);
  assert.equal(trace.recordedLow,0);
});
