import test from 'node:test';
import assert from 'node:assert/strict';
import {getExampleConfig} from '../src/lib/cortex/examples.js';
import {runExperiment} from '../src/lib/cortex/experiment.js';
import {runCorticalExperiment} from '../src/lib/cortex/finite-experiment.js';
import {createRecording} from '../src/lib/cortex/continuous.js';
import {runLinkedStudy} from '../src/lib/cortex/linked-study.js';
import {seriesObservations} from '../src/lib/cortex/bench.js';
import {readFile} from 'node:fs/promises';

test('live samples advance continuously and cannot seed an evoked experiment',()=>{
  const config=getExampleConfig('active-intracellular-spike');
  const next=createRecording(config);
  const a=next(240), b=next(560);
  assert.equal(a.drive,.3);
  assert.equal(b.timeMs[0],12);
  assert.ok(b.timeMs.every((v,i)=>!i || v>b.timeMs[i-1]));
  const n=b.diagnostics.compartments;
  assert.ok(b.timeMs.some((_,i)=>b.membraneMv[i*n+b.somaIndex]>0));
  assert.ok(b.neuralUv[0].some(v=>v!==0));
  const quiet=createRecording(config,true)(800);
  assert.equal(quiet.drive,0);
  assert.ok(quiet.timeMs.every((_,i)=>quiet.membraneMv[i*n+quiet.somaIndex]<-25));
  const result=runCorticalExperiment(config);
  assert.equal(result.drive[0],0);
  assert.equal(result.responseAnalysis.soma.waveformEvidenceCount,1);
  assert.ok(result.firstCrossingByCompartment.filter(Number.isFinite).length>1);
  assert.equal(config.protocol.injectionNa,1.2);
});

test('runtime matches the pinned point and clamp reference at every saved sample',()=>{
  for(const id of ['active-intracellular-spike','extracellular-soma-spike']) {
    const config=getExampleConfig(id);
    const ref=runExperiment(config), actual=runCorticalExperiment(config);
    for(const field of ['drive','timeMs','membraneMv','membraneCurrentNa','neuralUv','appliedUv','spikes','firstCrossingByCompartment'])
      assert.deepEqual(actual[field],ref[field],id+' / '+field);
    assert.throws(()=>runCorticalExperiment(config,undefined,{geometry:'disk'}),/field/);
  }
});

test('main comparison only computes point and disk responses',async()=>{
  const output=await runLinkedStudy({amplitudeUa:8}, undefined, p=>readFile('public'+p));
  const rows=seriesObservations(output);
  assert.deepEqual(rows.map(r=>r.kind),['single','population','disk']);
  assert.equal(output.shank,undefined);
  assert.deepEqual(rows[0].stimulus,rows[2].stimulus);
  assert.equal(rows[2].neuralUv,null);
});

test('the voltage markers follow solved compartment voltages and clear on reset',async()=>{
  const {buildWorldGroup,updateVoltageMarkers}=await import('../src/lib/cortex/scene.js');
  const {makeWorld}=await import('../src/lib/cortex/world.js');
  const {disposeDeviceMesh}=await import('../src/lib/devices/geometry.js');
  const world=makeWorld(getExampleConfig('active-intracellular-spike'));
  const {nodes,somaIndex}=world.neuron;
  const group=buildWorldGroup(world);
  const mv=new Float32Array(2*nodes.length).fill(-70);
  mv[somaIndex+nodes.length]=20;
  updateVoltageMarkers(group.voltageMarkers,nodes,{membraneMv:mv},0);
  assert.equal(group.voltageMarkers.visible,false);
  updateVoltageMarkers(group.voltageMarkers,nodes,{membraneMv:mv},1);
  assert.equal(group.voltageMarkers.geometry.drawRange.count,1);
  updateVoltageMarkers(group.voltageMarkers,nodes,null,0);
  assert.equal(group.voltageMarkers.visible,false);
  disposeDeviceMesh(group.root);
});

test('a movable lead matches a catalog contact in live and evoked runs, without changing patch voltage',async()=>{
  const {makeWorld}=await import('../src/lib/cortex/world.js');
  const {nearCompartment,recordingElectrode,neuralSample,electrodeObservation}=await import('../src/lib/cortex/recording-electrode.js');
  const {observeCortex,exportObservations}=await import('../src/lib/cortex/bench.js');
  for (const name of ['active-intracellular-spike','extracellular-soma-spike']) {
    const config=getExampleConfig(name);
    const world=makeWorld(config);
    const offset=id=>world.contacts.find(c=>c.id===id).positionUm.map((x,i)=>x-config.neuron.somaUm[i]);
    const lead=recordingElectrode(world,offset(config.recording.contactIds[0]));
    const chunk=createRecording(config)(20);
    for(let i=0;i<chunk.timeMs.length;i++)
      assert.equal(neuralSample(lead.weights,chunk.membraneCurrentNa,i*lead.weights.length),chunk.neuralUv[0][i]);
    const run=runCorticalExperiment(config);
    const row=observeCortex('single',run);
    const copy=electrodeObservation(row,run,lead);
    assert.deepEqual(copy.neuralUv,row.neuralUv);
    const near=recordingElectrode(world, nearCompartment(world,world.neuron.somaIndex));
    assert.ok(near.clearanceUm>=config.recording.exclusionUm);
    const moved=electrodeObservation(row,run,near);
    assert.notDeepEqual(moved.neuralUv,copy.neuralUv);
    assert.deepEqual(moved.somaMv,copy.somaMv);
    const file=JSON.parse(exportObservations([moved])).observations[0];
    assert.deepEqual(file.electrode.positionUm,near.positionUm);
    assert.equal(file.electrode.weights,undefined);
    const invalid=recordingElectrode(world,[0,0,0]);
    assert.match(invalid.error,/clearance/);
    assert.equal(electrodeObservation(row,run,invalid).neuralUv,null);
    assert.ok(recordingElectrode(world,[0,0,-5000]).error);
    if(config.protocol.mode==='extracellular-stimulation')
      assert.ok(recordingElectrode(world,offset(config.protocol.sourceContactIds[0])).error);
  }
});
