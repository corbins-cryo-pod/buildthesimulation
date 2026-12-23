import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {alignedPoint, benchmarkCell, exportObservations, observeCortex, sampleObservation, seriesObservations} from '../src/lib/cortex/bench.js';
import {studyPlan} from '../src/lib/cortex/linked-study.js';
import {makeWorld} from '../src/lib/cortex/world.js';
import {planPopulation} from '../src/lib/cortex/population.js';
import {DISK_CENTER_UM, loadFiniteContact, prepareFiniteNodes} from '../src/lib/cortex/finite-contact.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));
test('linked study preserves target fit, point/disk alignment, drive and cell exclusions',async()=>{
  const {disk,point,settings} = await studyPlan({amplitudeUa:12.5},read);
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
});
test('study cannot silently clip an out-of-range drive',async()=>{
  for (const test of [{amplitudeUa:101},{amplitudeUa:-1},{amplitudeUa:NaN}])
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
  const rows=seriesObservations({disk:targetResult,population});
  assert.equal(observeCortex('population',population,1),null);
  const [single,many,disk]=JSON.parse(exportObservations(rows)).observations;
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
  assert.deepEqual(disk.timeMs,[0,.1]);
  assert.equal(disk.neuralUv,null);
  assert.equal(disk.measured,null);
  assert.equal(observeCortex('single',{...targetResult,config:{...config,protocol:{mode:'intracellular-current'}}}).inputUnit,'nA');
});
