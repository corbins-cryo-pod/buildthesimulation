import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {freshActiveConfig,validateConfig} from '../src/lib/cortex/config.js';
import {modelRegistry} from '../src/lib/cortex/model-registry.js';
import {rotateVector} from '../src/lib/cortex/world.js';
import {createRecording,createMonitor,monitorSampleMs} from '../src/lib/cortex/continuous.js';
import {createPadMonitor} from '../src/lib/cortex/pad-monitor.js';
import {exportObservations,sampleObservation} from '../src/lib/cortex/bench.js';
import {
  targetChoices,specimenFor,padSetup,cableSetup,rotateOffset,padRotation,padObservation,padMonitorConfig,
} from '../src/lib/cortex/interface-session.js';
import {readExperiment,updateExperiment,activeSetup,passiveSetup} from '../src/lib/crystal-palace/fields/experiment.js';
import {loadCell} from '../src/lib/crystal-palace/fields/cells.js';
import {placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {recordingLead} from '../src/lib/crystal-palace/fields/evoked.js';
import {recordingPair} from '../src/lib/crystal-palace/fields/verification/setup.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));

test('each fitted specimen carries its matching membrane revision through both interfaces',()=>{
  const ids = targetChoices.map(t=>t.id);
  assert.equal(new Set(ids).size,ids.length);
  for (const model of modelRegistry) {
    const id = String(model.specimenId);
    assert.ok(ids.includes(id));
    assert.equal(specimenFor(id).id,model.id);
    const setup = readExperiment({mode:'selectivity',cell:id});
    const cable = validateConfig(cableSetup(freshActiveConfig(),setup,'clamp'));
    assert.equal(cable.neuron.modelId,model.id);
    assert.equal(cable.membrane.sourceModelId,model.id);
    assert.equal(padSetup(cable,null,'verification').cell,id);
  }
  for (const cell of ['retina','nerve','cochlea']) {
    assert.ok(ids.includes(cell));
    const setup = readExperiment({mode:'record',cell});
    assert.equal(specimenFor(cell),undefined);
    assert.throws(()=>cableSetup(freshActiveConfig(),setup,'clamp'),/fitted/);
    assert.throws(()=>padMonitorConfig(setup,recordingPair(setup)),/fitted/);
  }
});

test('point and pad runs share µA, µs and S/m while retaining distinct poses and patch settings',()=>{
  const cable = freshActiveConfig();
  cable.tissue.conductivitySPerM = .42;
  cable.implant.translationUm = [10,45,120];
  cable.neuron.rotationDeg = [20,-35,60];
  Object.assign(cable.protocol,{mode:'extracellular-stimulation',amplitudeUa:13.25,phaseUs:370,gapUs:60,injectionNa:-.15});
  const prior = readExperiment('mode=selectivity&site=5&ref=11&x=43&y=-15&z=87&tilt=-29&spin=18&pattern=switch&target=5');
  const original = structuredClone({cable,prior});
  const pads = padSetup(cable,prior,'verification');
  assert.equal(pads.mode,'verification');
  assert.equal(pads.cell,'571654895');
  assert.equal(pads.target,-1);
  assert.equal(pads.sigma,.42);
  assert.equal(pads.amp,13.25);
  assert.equal(pads.phase,370);
  for (const key of ['device','site','ref','x','y','z','tilt','spin','pattern']) assert.equal(pads[key],prior[key]);
  assert.deepEqual(validateConfig(cableSetup(cable,pads,'point')),cable);

  const next = updateExperiment(pads,{amp:6,phase:410,sigma:.33});
  const clamp = validateConfig(cableSetup(cable,next,'clamp'));
  assert.equal(clamp.protocol.mode,'intracellular-current');
  assert.equal(clamp.protocol.injectionNa,-.15);
  assert.equal(clamp.tissue.conductivitySPerM,.33);
  assert.deepEqual(padSetup(clamp,next,'selectivity'),updateExperiment(next,{mode:'selectivity'}));
  const point = validateConfig(cableSetup(clamp,next,'point'));
  assert.equal(point.protocol.amplitudeUa,6);
  assert.equal(point.protocol.phaseUs,410);
  assert.equal(point.protocol.gapUs,60);
  assert.equal(point.protocol.injectionNa,-.15);
  assert.deepEqual({cable,prior},original);
});

test('translation honors conductor limits and avoids using a recording input as a stimulation pulse',()=>{
  const cable = freshActiveConfig();
  const pads = readExperiment('mode=selectivity&amp=100&phase=1000&sigma=1');
  const active = validateConfig(cableSetup(cable,pads,'point'));
  assert.equal(active.protocol.amplitudeUa,100);
  assert.equal(active.protocol.phaseUs,1000);
  assert.equal(active.tissue.conductivitySPerM,1);
  const passive = padSetup(active,pads,'stim');
  assert.equal(passiveSetup(passive).drive,20);
  assert.equal(activeSetup(passive).amp,100);
  assert.equal(cableSetup(cable,passive,'point').protocol.amplitudeUa,20);
  const recording = updateExperiment(passive,{mode:'record',input:4.5});
  assert.deepEqual(cableSetup(cable,recording,'point').protocol,
    {...cable.protocol,mode:'extracellular-stimulation'});
  for (const sigma of [.05,2]) {
    const narrow = updateExperiment(pads,{phase:20,sigma,amp:.01});
    const translated = validateConfig(cableSetup(cable,narrow,'point'));
    assert.equal(translated.protocol.amplitudeUa,.01);
    assert.ok(translated.protocol.phaseUs>=50);
    assert.ok(translated.tissue.conductivitySPerM>=.1 && translated.tissue.conductivitySPerM<=1);
  }
});

test('zero and small point drives survive a round trip with only the active pad minimum applied',()=>{
  const cable = freshActiveConfig();
  const prior = readExperiment('mode=selectivity&amp=25&phase=500');
  for (const [amplitudeUa,phaseUs,expectedPhase] of [[0,225,230],[.001,224,220]]) {
    Object.assign(cable.protocol,{mode:'extracellular-stimulation',amplitudeUa,phaseUs});
    for (const mode of ['selectivity','verification','stim']) {
      const pads = padSetup(cable,prior,mode);
      assert.equal(pads.amp,amplitudeUa);
      assert.equal(pads.phase,expectedPhase);
      assert.equal(passiveSetup(pads).drive,amplitudeUa);
      assert.equal(activeSetup(pads).amp,.01);
      const point = validateConfig(cableSetup(cable,pads,'point'));
      assert.equal(point.protocol.amplitudeUa,amplitudeUa);
      assert.equal(point.protocol.phaseUs,expectedPhase);
    }
  }
});

test('a movable tip remains fixed relative to the morphology through a compound rotation and back',()=>{
  const from = [25,-65,142];
  const local = [75,-108,43];
  const tip = rotateVector(local,from);
  const inPads = rotateOffset(tip,from,padRotation);
  assert.deepEqual(inPads,[75,-43,-108]);
  const returned = rotateOffset(inPads,padRotation,from);
  assert.ok(returned.every((x,i)=>Math.abs(x-tip[i])<1e-6));
  assert.deepEqual(tip,rotateVector(local,from));
  assert.equal(rotateOffset(null,from,padRotation),null);
});

test('pins export signed pad pulses, original sample times, cohort and the selected neural channel',()=>{
  const setup = readExperiment('mode=selectivity&count=1&amp=6');
  const modelId = specimenFor(setup.cell).id;
  const run = {
    valid:true,pads:[2,12],ampUa:6,timeMs:Float64Array.of(.025,.05,.075),drive:Float64Array.of(-6,0,6),
    neuralUv:Float64Array.of(-1,2,4),design:{id:'baseline'},
    cells:[
      {modelId,offsetUm:[0,0,0],status:'ap',fired:true,somaMv:Float32Array.of(-60,25,-42)},
      {modelId,offsetUm:[150,0,0],status:'quiet',fired:false},
    ],
  };
  const pair = padObservation(run,setup);
  assert.equal(pair.measured,'Pads 2 − 12');
  assert.equal(pair.specimen,'601927090');
  assert.equal(pair.count,2);
  assert.equal(pair.peakSomaMv,25);
  assert.equal(pair.neuralPeakToPeakUv,5);
  assert.equal(sampleObservation(pair,0),null);
  assert.deepEqual(sampleObservation(pair,.046),{timeMs:.05,somaMv:25,neuralUv:2});
  assert.equal(sampleObservation(pair,.1),null);
  const positionUm = [120,-40,18];
  const tip = padObservation(run,setup,{positionUm,reference:'infinity',neuralUv:Float64Array.of(8,-2,3)});
  assert.equal(tip.measured,'XYZ [120, -40, 18] µm');
  assert.equal(tip.neuralPeakToPeakUv,10);
  assert.equal(padObservation({...run,valid:false},setup),null);
  const invalid = padObservation(run,setup,{error:'Close tip',neuralUv:null});
  assert.equal(invalid.measured,null);
  assert.equal(invalid.neuralPeakToPeakUv,null);
  assert.equal(sampleObservation(invalid,.05).neuralUv,null);
  const exported = JSON.parse(exportObservations([pair,tip,invalid]));
  assert.equal(exported.schema,'cortex-observations/1');
  for (const entry of exported.observations) {
    assert.equal(entry.inputUnit,'µA');
    assert.deepEqual(entry.timeMs,[.025,.05,.075]);
    assert.deepEqual(entry.stimulus,[-6,0,6]);
    assert.deepEqual(entry.somaMv,[-60,25,-42]);
    assert.deepEqual(entry.config,setup);
    assert.deepEqual(entry.design,run.design);
    assert.deepEqual(entry.cohort[1],run.cells[1]);
  }
  const [a,b,c] = exported.observations;
  assert.deepEqual(a.neuralUv,[-1,2,4]);
  assert.deepEqual(b.neuralUv,[8,-2,3]);
  assert.deepEqual(b.electrode,{positionUm,reference:'infinity'});
  assert.equal(c.neuralUv,null);
});

test('live sampled pads and point contacts read identical cable currents through different leads',async()=>{
  const setup = readExperiment('mode=selectivity&sigma=.4&x=30&spin=15&site=5&ref=6');
  const pair = recordingPair(setup);
  const config = padMonitorConfig(setup,pair);
  assert.equal(config.neuron.segmentLengthUm,10);
  assert.deepEqual(config.neuron.somaUm,[0,0,0]);
  assert.deepEqual(config.neuron.rotationDeg,padRotation);
  assert.deepEqual(config.solver,{dtMs:setup.dt,settleMs:100});
  assert.deepEqual(config.recording.contactIds,['Pads 2 − 12']);
  const next = await createPadMonitor(config,false,createMonitor,read);
  const cortical = cableSetup(freshActiveConfig(),setup,'clamp');
  cortical.neuron.segmentLengthUm = 10;
  cortical.neuron.rotationDeg = padRotation;
  cortical.implant.translationUm = [500,-500,0];
  const point = createRecording(cortical);
  const cell = await loadCell(setup.cell,read,10);
  const sensor = placement({...setup,site:pair.senseSite,ref:pair.referenceSite});
  const lead = recordingLead({cell,offset:[0,0,0]},sensor,setup.sigma);
  let index = 0;
  for (const count of [24,7]) {
    const a = next(count), b = point(count);
    assert.equal(a.drive,.1);
    assert.equal(a.drive,b.drive);
    assert.equal(a.somaIndex,b.somaIndex);
    assert.deepEqual(a.timeMs,b.timeMs);
    assert.deepEqual(a.membraneMv,b.membraneMv);
    assert.deepEqual(a.membraneCurrentNa,b.membraneCurrentNa);
    assert.equal(a.neuralUv.length,1);
    assert.notDeepEqual(a.neuralUv[0],b.neuralUv[0]);
    for (let i=0;i<count;i++,index++) {
      assert.ok(Math.abs(a.timeMs[i]-index*monitorSampleMs)<1e-9);
      const sample = lead.reduce((v,w,j)=>v+w*a.membraneCurrentNa[i*lead.length+j],0);
      assert.equal(a.neuralUv[0][i],sample);
    }
  }
  const quiet = await createPadMonitor(config,true,createMonitor,read);
  const resting = quiet(8);
  assert.equal(resting.timeMs[0],0);
  assert.equal(resting.drive,0);
  assert.ok(resting.neuralUv[0].every(Number.isFinite));
});

test('both passive preparation types retain compartment ΔV and their distinct measurement units', async()=>{
  const {passiveObservation}=await import('../src/lib/cortex/interface-session.js');
  const {simulate,dt}=await import('../src/lib/crystal-palace/fields/solve.js');
  for(const cell of ['cochlea','nerve','retina']){
    const morphology=await loadCell(cell,read);
    for(const mode of ['record','stim']){
      const setup=passiveSetup(readExperiment({mode,cell}));
      const run=simulate(morphology,placement(setup),setup);
      const pin=passiveObservation(run,setup,dt);
      assert.equal(pin.inputUnit,mode==='record'?'nA':'µA');
      assert.equal(pin.timeMs.length,301);
      assert.equal(pin.timeMs.at(-1),3);
      assert.deepEqual(pin.deltaMv,run.local);
      assert.equal(pin.neuralUv,mode==='record'?run.trace:null);
      const peak=sampleObservation(pin,run.peak*dt);
      assert.equal(peak.deltaMv,run.local[run.peak]);
      assert.equal(peak.somaMv,undefined);
      const exported=JSON.parse(exportObservations([pin])).observations[0];
      assert.equal(exported.config.cell,cell);
      assert.equal(exported.deltaMv.length,301);
      assert.deepEqual(exported.stimulus,Array.from(run.applied));
    }
  }
});

test('switching fitted cells can recover contact clearance by translating the array alone',async()=>{
  const {loadActiveModels}=await import('../src/lib/cortex/browser-models.js');
  const {getExampleConfig}=await import('../src/lib/cortex/examples.js');
  const {placementReport}=await import('../src/lib/cortex/placement.js');
  const {makeWorld}=await import('../src/lib/cortex/world.js');
  const {clearContactPose}=await import('../src/lib/cortex/interface-session.js');
  const config=getExampleConfig('active-intracellular-spike');
  await loadActiveModels(modelRegistry.map(m=>m.id),config.neuron.segmentLengthUm,read);
  let shifted=0;
  for(const model of modelRegistry){
    for(const input of ['clamp','point']){
      const setup=readExperiment({mode:'selectivity',cell:model.specimenId});
      const original=cableSetup(config,setup,input);
      const world=makeWorld(original);
      if(placementReport(world).supported)continue;
      const placed=clearContactPose(world);
      assert.ok(placed,model.id);
      assert.ok(placementReport(makeWorld(placed)).supported,model.id);
      assert.deepEqual({...placed,implant:original.implant},original);
      assert.deepEqual({...placed.implant,translationUm:original.implant.translationUm},original.implant);
      assert.notDeepEqual(placed.implant.translationUm,original.implant.translationUm);
      shifted++;
    }
  }
  assert.ok(shifted>0);
});

test('archived verification trials enter the same comparison at the actual sampled times',async()=>{
  const {gunzipSync}=await import('node:zlib');
  const {retainedPadTrace}=await import('../src/lib/cortex/pad-replay.js');
  const {population}=await import('../src/lib/crystal-palace/fields/selectivity-model.js');
  const baseline=JSON.parse(gunzipSync(await read('/simulations/neuron-selectivity/verification/baseline.json.gz')));
  const setup=readExperiment('mode=verification');
  const group=await population(activeSetup(setup),read);
  for(const row of baseline.rows.filter(r=>r.valid)){
    const capture=retainedPadTrace(row,group);
    const observation=padObservation(capture,setup);
    assert.equal(observation.timeMs[0],.025);
    assert.equal(observation.timeMs.at(-1),12);
    assert.equal(observation.meshUm,row.meshUm);
    assert.equal(observation.ampUa,row.ampUa);
    assert.equal(observation.somaMv.length,480);
    assert.equal(observation.somaMv[0],Math.fround(row.cells[0].somaMv[1]));
    assert.equal(observation.neuralUv.length,480);
    assert.equal(observation.neuralUv.at(-1),row.neuralUv.at(-1));
    assert.ok(!capture.cells[0].membraneCurrentNa);
  }
});
