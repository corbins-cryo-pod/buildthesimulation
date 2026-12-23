import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {alignedPoint, benchmarkCell, exportObservations, observeCortex, sampleObservation, seriesObservations} from '../src/lib/cortex/bench.js';
import {studyPlan} from '../src/lib/cortex/linked-study.js';
import {makeWorld} from '../src/lib/cortex/world.js';
import {planPopulation} from '../src/lib/cortex/population.js';
import {makeInterfaceCells} from '../src/lib/cortex/interface-experiment.js';
import {DISK_CENTER_UM, loadFiniteContact, prepareFiniteNodes} from '../src/lib/cortex/finite-contact.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));
test('linked study preserves target fit, point/disk alignment, drive and cell exclusions',async()=>{
  const {disk,point,settings,shank,target} = await studyPlan({amplitudeUa:12.5,contact:6},read);
  assert.equal(point.neuron.modelId,benchmarkCell);
  assert.deepEqual(point.neuron,disk.neuron);
  assert.deepEqual(point.solver,disk.solver);
  assert.deepEqual(point.protocol,disk.protocol);
  assert.deepEqual(alignedPoint(point),point);
  assert.notDeepEqual(disk.implant.translationUm,point.implant.translationUm);
  const source = makeWorld(point).contacts.find(c=>c.id===point.protocol.sourceContactIds[0]);
  assert.deepEqual(source.positionUm,DISK_CENTER_UM);
  assert.equal(prepareFiniteNodes(await loadFiniteContact(read), makeWorld(disk).neuron.nodes,disk).supported,true);
  const plan = planPopulation(point,settings,{allowUnsupported:true});
  assert.equal(plan.cells[0].modelId,benchmarkCell);
  assert.equal(plan.supportedCells,6);
  assert.equal(plan.cells.length,8);
  assert.equal(makeInterfaceCells(shank)[target].id,benchmarkCell);
  assert.equal(shank.mode,'evoked');
  assert.deepEqual(shank.activeContacts,[6]);
  for (const key of ['startMs','phaseUs','gapUs','amplitudeUa']) assert.equal(shank[key],point.protocol[key]);
  for (const key of ['durationMs','dtMs','sampleMs']) assert.equal(shank[key],point.solver[key]);
  assert.ok(1000/shank.frequencyHz>shank.durationMs);
});
test('study cannot silently clip an out-of-range drive or use a missing pad',async()=>{
  for (const test of [{amplitudeUa:101,contact:0},{amplitudeUa:1,contact:8},{amplitudeUa:NaN,contact:1}])
    await assert.rejects(studyPlan(test,read),/Invalid current/);
});
test('observation export keeps the original sample grids, channel indices, exclusions and physical units',()=>{
  const samples = (...xs)=>Float64Array.from(xs);
  const timeMs=samples(0,.1);
  const config={neuron:{modelId:benchmarkCell},protocol:{mode:'extracellular-stimulation'}};
  const targetResult={timeMs,config,compartmentIds:['d','s'],somaIndex:1,drive:samples(0,-10),
    membraneMv:samples(-50,-65,-45,-62), recordingSiteIds:['A'],neuralUv:[samples(3,7)]};
  const population={config,timeMs,targetResult,neuralUv:[samples(4,9)],cells:[
    {status:'simulated',modelId:benchmarkCell,somaMv:samples(-65,-62)},{status:'excluded',somaMv:null}]};
  const currentUa=new Float64Array(16);
  currentUa[9]=-5;
  currentUa[11]=-5;
  const shank={timeMs,config:{activeContacts:[1,3]},currentUa,
    cells:[{id:benchmarkCell,somaMv:samples(-60,-55)}],neuralUv:Float64Array.from(currentUa,(_,i)=>i)};
  const rows=seriesObservations({disk:targetResult,population,shank,target:0,contact:3});
  assert.equal(observeCortex('population',population,1),null);
  const [single,many,probe,disk]=JSON.parse(exportObservations(rows)).observations;
  assert.deepEqual(single.somaMv,[-65,-62]);
  assert.equal(single.peakSomaMv,-62);
  assert.equal(single.neuralPeakToPeakUv,4);
  assert.equal(disk.neuralPeakToPeakUv,null);
  assert.deepEqual(sampleObservation(single,.09),{timeMs:.1,somaMv:-62,neuralUv:7});
  assert.equal(sampleObservation(single,.11),null);
  assert.equal(sampleObservation(disk,0).neuralUv,null);
  assert.deepEqual(many.somaMv,single.somaMv);
  assert.deepEqual(many.contributionUv,single.neuralUv);
  assert.deepEqual(many.neuralUv,[4,9]);
  assert.equal(many.count,1);
  assert.equal(many.cohort[1].status,'excluded');
  assert.deepEqual(probe.stimulus,[0,-10]);
  assert.deepEqual(probe.neuralUv,[3,11]);
  assert.equal(probe.measured,'Pad 4');
  assert.deepEqual(disk.timeMs,[0,.1]);
  assert.equal(disk.neuralUv,null);
  assert.equal(disk.measured,null);
  assert.equal(observeCortex('single',{...targetResult,config:{...config,protocol:{mode:'intracellular-current'}}}).inputUnit,'nA');
});
