import test from 'node:test';
import assert from 'node:assert/strict';
import {BNC_PATCH_FORMAT,BNC_PATCH_VERSION,createBncPatchState,sampleBncTestSignal}
  from '../src/lib/crystal-palace/bnc-patch-state.js';

const port=(deviceId,portId,direction,signal,routable=true)=>({deviceId,portId,direction,signal,routable});
const scope=port('oscilloscope','ch1','input','analog');
const scope2=port('oscilloscope','ch2','input','analog');
const gen=port('wave-generator','main-output','output','analog');
const genInput=port('wave-generator','mod-in','input','analog');
const ttlOut=port('wave-generator','sync','output','trigger');
const ttlIn=port('recorder','trig-in','input','trigger');
const refIn=port('recorder','external-ref','input','reference',false);
const refOut=port('clock','ref-out','output','reference',false);
const mystery=port('recorder','unused','unknown','unknown',false);
const modeDependent=port('recorder','trig','bidirectional','trigger',false);
const electrode=port('acquisition','sensor-port','input','analog',false);
const multifunction={deviceId:'bench',portId:'multi',direction:'output',signalKinds:['trigger','analog'],routable:true};
const pretend=port('not-real','missing','input','analog');
const catalog=[scope,scope2,gen,genInput,ttlOut,ttlIn,refIn,refOut,mystery,modeDependent,electrode,multifunction];
const sine={kind:'analog',waveform:'sine',amplitudeV:.36,frequencyHz:5,offsetV:.1};
const trigger={kind:'trigger',highV:3.3,frequencyHz:10,dutyCycle:.25};
const ref=({deviceId,portId})=>({deviceId,portId});

test('one physical occupancy per mapped jack; same device and inter-device pairing',()=>{
  const state=createBncPatchState(catalog);
  assert.equal(state.connect(gen,pretend).code,'unknown-port');
  assert.equal(state.connect(gen,gen).code,'same-port');
  assert.equal(state.snapshot().cables.length,0);
  const first=state.connect(scope,gen);
  assert.equal(first.cable.physical.status,'connected');
  assert.equal(first.cable.signal.status,'ready');
  assert.deepEqual(first.cable.signal.from,ref(gen),'orientation follows declared output, not click order');
  assert.equal(state.connect(gen,genInput).code,'occupied');
  assert.equal(state.trace(gen).attachment.endIndex,1);
  assert.ok(state.disconnect(first.id).ok);
  assert.equal(state.trace(gen).attachment,null);
  assert.equal(state.connect(gen,genInput).cable.signal.status,'ready','a front-panel loopback may be wired');
});

test('loose cable, first mate, detach/drop, and remate with persistent free-end positions',()=>{
  const state=createBncPatchState(catalog);
  const {id}=state.startCable(null,[0,1.2,2]);
  assert.equal(state.describeCable(id).physical.status,'loose');
  assert.equal(state.attachEnd(id,0,gen).cable.physical.status,'dangling');
  assert.equal(state.attachEnd(id,0,ttlOut).code,'end-attached');
  assert.equal(state.setFreeEnd(id,0,[1,2,3]).code,'end-attached');
  assert.equal(state.setFreeEnd(id,1,[1,2,Infinity]).code,'invalid-position');
  assert.equal(state.setFreeEnd(id,1,[1.3,1.1,2.4]).ok,true);
  assert.equal(state.attachEnd(id,1,gen).code,'occupied');
  assert.deepEqual(state.attachEnd(id,1,scope).cable.ends[1],{port:ref(scope),position:null});
  assert.deepEqual(state.detachEnd(id,0,[1,1,2]).cable.ends[0],{port:null,position:[1,1,2]});
  assert.equal(state.trace(gen).attachment,null);
  assert.equal(state.attachEnd(id,-1,gen).code,'invalid-end');
  assert.equal(state.attachEnd('bnc-9',0,gen).code,'unknown-cable');
  assert.equal(state.attachEnd(id,0,ttlOut).cable.physical.status,'connected');
});

test('tap pairing and cancellation never disturb complete, independent cables',()=>{
  const state=createBncPatchState(catalog);
  const kept=state.connect(ttlOut,ttlIn);
  assert.ok(kept.ok);
  const staged=state.attach(gen);
  assert.deepEqual(state.getPending(),{id:staged.id,index:1});
  assert.equal(state.attach(ttlIn).code,'occupied');
  assert.equal(state.getPending().id,staged.id);
  assert.ok(state.cancelPending().ok);
  assert.equal(state.trace(gen).attachment,null);
  assert.equal(state.describeCable(kept.id).physical.status,'connected');
  const fresh=state.attach(gen);
  assert.ok(state.attach(scope).ok);
  assert.equal(state.getPending(),null);
  assert.ok(state.cancelPending().ok);
  assert.equal(state.describeCable(fresh.id).physical.status,'connected');
});

test('physical attachment is recorded despite conflicting, specialized or undocumented paths',()=>{
  for(const [a,b,status] of [[gen,ttlOut,'conflict'],[scope,scope2,'incompatible'],
    [refOut,refIn,'unsupported'],[gen,ttlIn,'incompatible'],[gen,electrode,'unsupported'],
    [ttlOut,mystery,'unknown'],[ttlOut,modeDependent,'unknown']]){
    const state=createBncPatchState(catalog), result=state.connect(a,b);
    assert.equal(result.ok,true);
    assert.equal(result.cable.physical.status,'connected');
    assert.equal(result.cable.signal.status,status);
    assert.notEqual(result.cable.signal.reason,'');
    assert.equal(state.valueAt(b,.1),null);
  }
});

test('bounded virtual stimuli are opt-in and never propagate through unmodeled hardware',()=>{
  const state=createBncPatchState(catalog);
  const cable=state.connect(scope,gen);
  assert.equal(state.valueAt(scope,.05),null);
  assert.equal(state.setSource(scope,sine).code,'unsupported-source');
  assert.equal(state.setSource(refOut,trigger).code,'unsupported-source');
  assert.equal(state.setSource(gen,trigger).code,'unsupported-source');
  assert.equal(state.setSource(gen,{...sine,offsetV:4.8}).code,'invalid-source');
  assert.equal(state.setSource(gen,{...sine,frequencyHz:Infinity}).code,'invalid-source');
  assert.ok(state.setSource(gen,sine).ok);
  assert.equal(state.describeCable(cable.id).signal.status,'active');
  assert.ok(Math.abs(state.valueAt(scope,.05)-.46)<1e-8);
  assert.equal(state.valueAt(gen,.05),null,'trace of the input path is not a modeled hardware output');
  assert.equal(state.valueAt(scope,Infinity),null);
  assert.equal(state.setSource(gen,null).ok,true);
  assert.equal(state.describeCable(cable.id).signal.status,'ready');
  const other=state.connect(ttlIn,ttlOut);
  assert.ok(state.setSource(ttlOut,trigger).ok);
  assert.equal(state.valueAt(ttlIn,.005),3.3);
  assert.equal(state.valueAt(ttlIn,.055),0);
  assert.ok(state.disconnect(other.id).ok);
  assert.equal(state.valueAt(ttlIn,.005),null);
});

test('multiple declared classes stay conservative when the selected test source does not match',()=>{
  const state=createBncPatchState(catalog);
  assert.ok(state.setSource(multifunction,trigger).ok);
  const result=state.connect(multifunction,scope);
  assert.equal(result.cable.signal.status,'incompatible');
  assert.equal(result.cable.physical.status,'connected');
  assert.equal(state.valueAt(scope,.05),null);
  assert.ok(state.setSource(multifunction,sine).ok);
  assert.equal(state.describeCable(result.id).signal.status,'active');
});

test('export/import round trip includes test sources, loose positions, dangling ends and id continuity',()=>{
  const state=createBncPatchState(catalog),copy=createBncPatchState([...catalog].reverse());
  const {id}=state.startCable(ttlOut,[1.234,2.45,3]);
  state.setFreeEnd(id,1,[-1,.25,8]);
  const live=state.connect(gen,scope);
  state.setSource(gen,sine);
  const doc=state.exportJSON();
  assert.ok(copy.importJSON(doc).ok);
  assert.equal(copy.exportJSON(),doc);
  assert.deepEqual(copy.describeCable(live.id),state.describeCable(live.id));
  assert.equal(copy.describeCable(id).physical.status,'dangling');
  assert.equal(copy.getPending(),null);
  assert.equal(copy.startCable().id,'bnc-3');
  const exposed=copy.snapshot();
  exposed.cables[0].ends[1].position[0]=999;
  exposed.testSources[0].profile.offsetV=99;
  assert.equal(copy.describeCable(id).ends[1].position[0],-1);
  assert.equal(copy.describeCable(live.id).signal.profile.offsetV,.1);
});

test('untrusted saves validate atomically; unknown pins, shorts and source upgrades never enter state',()=>{
  const state=createBncPatchState(catalog,{maxCables:4});
  const kept=state.connect(gen,scope);
  const pristine=state.exportJSON();
  const wrap=(cables,testSources=[])=>({format:BNC_PATCH_FORMAT,version:BNC_PATCH_VERSION,cables,testSources});
  const attachment=port=>({port:ref(port),position:null});
  const testCables=(p,q)=>[{id:'bnc-1',ends:[attachment(p),attachment(q)]}];
  const bad=[
    {},
    '{',
    'x'.repeat(513000),
    {...wrap([]),version:2},
    wrap(testCables(gen,pretend)),
    wrap(testCables(gen,gen)),
    wrap([...testCables(gen,scope),...testCables(ttlOut,ttlIn)]),
    wrap([{id:'__proto__',ends:[]}]),
    wrap([{id:'bnc-1',ends:[attachment(gen),{port:null,position:[0,0,Infinity]}]}]),
    wrap([{id:'bnc-1',ends:[{port:ref(scope),position:[0,1,2]},{port:null,position:null}]}]),
    wrap([], [{port:ref(refOut),profile:trigger}]),
    wrap([], [{port:ref(gen),profile:sine},{port:ref(gen),profile:sine}]),
  ];
  for(const data of bad){
    assert.equal(state.importJSON(data).ok,false);
    assert.equal(state.exportJSON(),pristine);
    assert.equal(state.trace(scope).attachment.cableId,kept.id);
  }
  assert.ok(state.startCable().ok);
  assert.ok(state.startCable().ok);
  assert.ok(state.startCable().ok);
  assert.equal(state.startCable().code,'capacity');
  assert.throws(()=>createBncPatchState([scope,scope]),/duplicate/i);
});

test('waveform output is finite and deterministic across negative and positive phase',()=>{
  assert.ok(Math.abs(sampleBncTestSignal(sine,.05)-.46)<1e-8);
  assert.ok(Math.abs(sampleBncTestSignal(sine,-.05)+.26)<1e-8);
  assert.equal(sampleBncTestSignal(trigger,.05),0);
  assert.equal(sampleBncTestSignal(trigger,-.09),3.3);
  assert.equal(sampleBncTestSignal({kind:'analog',waveform:'triangle',amplitudeV:1,frequencyHz:1},.5),1);
  assert.equal(sampleBncTestSignal({kind:'analog',waveform:'dc',amplitudeV:0,frequencyHz:0,offsetV:2},11.7),2);
  assert.equal(sampleBncTestSignal({...trigger,highV:10},.01),null);
});
