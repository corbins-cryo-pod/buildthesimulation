import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {resultBuffers} from '../src/lib/cortex/buffers.js';
import {leadField} from '../src/lib/cortex/volume-conductor.js';
import {runPadReplay,runDetailedPadTrials,movablePadLead,movablePadRecording} from '../src/lib/cortex/pad-replay.js';
import {readExperiment,activeSetup} from '../src/lib/crystal-palace/fields/experiment.js';
import {population,timing} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {runTrials} from '../src/lib/crystal-palace/fields/engine.js';
import {csv} from '../src/lib/crystal-palace/fields/verification/scope.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));
const setup = activeSetup(readExperiment('mode=selectivity'));

// Compare the production observer path against the ordinary solver, including
// the 25 µs boundary at each end of the recording. Keep the control intact.
test('pad replay preserves every active trial sample, cell translation, and the original trial exports',async()=>{
  const state = {...setup,pattern:'switch',phase:330,angle:30,amp:13,sigma:.4};
  const group = await population(state,read);
  const solver = createActiveResponse(group[0].cell,{dtMs:state.dt,settleMs:timing.settleMs});
  const solvers = new Map([[state.cell,solver]]);
  const expected = runTrials(state,group,solvers,state.dt,'single');
  const emitted = [];
  const capture = runDetailedPadTrials(state,group,solvers,row=>emitted.push(row));
  assert.deepEqual(emitted,expected);
  const trial = expected[1];
  assert.ok(capture.valid);
  const replay = structuredClone(capture,{transfer:resultBuffers(capture)});
  assert.equal(replay.cells.length,group.length);
  assert.equal(replay.timeMs.length,480);
  assert.equal(replay.timeMs[0],.025);
  assert.equal(replay.timeMs.at(-1),12);
  assert.deepEqual([...replay.neuralUv],trial.neuralUv);
  assert.deepEqual([...replay.drive],csv(trial).trim().split('\n').slice(1).map(line=>+line.split(',')[1]));
  for(const [i,cell] of replay.cells.entries()){
    const {nodes,somaIndex,membraneMv,membraneCurrentNa} = cell;
    const n = nodes.length;
    assert.equal(cell.modelId,group[i].cell.info.modelId);
    assert.deepEqual(nodes[somaIndex].centerUm,group[i].offset);
    assert.equal(membraneMv.length,replay.timeMs.length*n);
    assert.equal(membraneCurrentNa.length,membraneMv.length);
    assert.ok(membraneCurrentNa.every(Number.isFinite));
    assert.deepEqual([...cell.neuralUv],trial.cells[i].neuralUv);
    assert.deepEqual([...cell.somaMv],trial.cells[i].somaMv.slice(1));
    assert.ok(cell.somaMv.every((v,j)=>v===membraneMv[j*n+somaIndex]));
    const pathIndex = nodes.findIndex(node=>node.pathUm.length>1);
    const before = group[i].cell.nodes[pathIndex];
    const translated = point => point.map((v,k)=>v+group[i].offset[k]);
    assert.deepEqual(nodes[pathIndex].pathUm,before.pathUm.map(translated));
    assert.deepEqual(nodes[pathIndex].startUm,translated(before.startUm));
    assert.deepEqual(nodes[pathIndex].endUm,translated(before.endUm));
  }
  // The transfer must leave both the conditioned solver and its cell intact.
  assert.deepEqual(runTrials(state,group,solvers,state.dt,'single'),expected);
});

test('movable electrode reads the same cortical currents with clearance from every pad-scene cell',async()=>{
  const updates = [];
  const replay = await runPadReplay(setup,x=>updates.push(x.progress),read);
  assert.equal(updates.at(-1),1);
  assert.ok(updates.every((v,i)=>!i || v>=updates[i-1]));
  assert.ok(replay.targetOnly);
  assert.deepEqual(replay.cells.map(c=>c.status),['ap','quiet','quiet']);
  const offset = [60,60,0];
  const lead = movablePadLead(await population(setup,read),offset,setup.sigma);
  const site = movablePadRecording(replay,offset);
  assert.deepEqual(site.positionUm,offset);
  assert.equal(site.clearanceUm,lead.clearanceUm);
  assert.ok(site.clearanceUm>=25);
  const expected = new Float64Array(replay.timeMs.length);
  for(const [i,cell] of replay.cells.entries()){
    const [weights] = leadField(cell.nodes,[site],setup.sigma,'line',25);
    assert.deepEqual(lead.weights[i],weights);
    for(let frame=0;frame<expected.length;frame++){
      const start = frame*cell.nodes.length;
      expected[frame] += weights.reduce((v,w,k)=>v+w*cell.membraneCurrentNa[start+k],0);
    }
    const invalid = movablePadRecording(replay,cell.offsetUm);
    assert.equal(invalid.neuralUv,null);
    assert.match(invalid.error,/25 µm/);
  }
  assert.deepEqual(site.neuralUv,expected);
  assert.notDeepEqual(movablePadRecording(replay,[0,0,200]).neuralUv,site.neuralUv);
  assert.equal(movablePadRecording({...replay,valid:false},offset).neuralUv,null);
  assert.equal(movablePadRecording(replay,[0,0,Infinity]).neuralUv,null);
});

test('invalid pad inputs and incomplete trials never produce invented replay frames',async()=>{
  for(const invalid of [{count:5000},{dt:0},{amp:NaN},{cell:'retina'},{device:'unknown'}]){
    await assert.rejects(runPadReplay({...setup,...invalid},undefined,read),/Invalid active pad/);
  }
  const group = await population(setup,read);
  const solvers = new Map([[setup.cell,{trial:()=>({
    status:'unresolved',fired:null,durationMs:0,timeMs:[0],somaMv:[-65],reason:'Stopped trial.',
  })}]]);
  const rows = [];
  assert.equal(runDetailedPadTrials(setup,group,solvers,row=>rows.push(row)),null);
  assert.equal(rows.length,1);
  assert.equal(rows[0].valid,false);
  assert.equal(rows[0].neuralUv,null);
});

test('field worker emits control, pulse, then transferable replay and reuses its conditioned state',async()=>{
  const worker = new Worker(`
    import {parentPort,workerData} from 'node:worker_threads';
    import {readFile} from 'node:fs/promises';
    globalThis.self = globalThis;
    globalThis.postMessage = (message,buffers)=>parentPort.postMessage(message,buffers);
    globalThis.fetch = async path=>new Response(await readFile(new URL('.'+path,workerData.assets)));
    await import(workerData.entry);
    parentPort.on('message',data=>self.onmessage({data}));
  `,{type:'module',eval:true,workerData:{
    entry:new URL('../src/lib/crystal-palace/fields/selectivity-worker.js',import.meta.url).href,
    assets:new URL('../public/',import.meta.url).href,
  }});
  function run() {
    return new Promise((resolve,reject)=>{
      const messages = [];
      const receive = message => {
        if (message.error) return reject(Error(message.error));
        messages.push(message);
        if (message.done) {
          worker.off('message',receive);
          worker.off('error',reject);
          resolve(messages);
        }
      };
      worker.on('message',receive);
      worker.on('error',reject);
      worker.postMessage({mode:'single',state:setup});
    });
  }
  try {
    const first = await run();
    const progress = first.slice(0,-3);
    assert.ok(progress.length>0);
    assert.equal(progress.at(-1).f,1);
    assert.ok(progress.every((m,i)=>m.conditioning===setup.cell && (!i || m.f>=progress[i-1].f)));
    const [control,pulse,done] = first.slice(-3);
    assert.equal(control.row.control,true);
    assert.equal(pulse.row.control,false);
    assert.equal(done.done,true);
    assert.deepEqual([...done.replay.neuralUv],pulse.row.neuralUv);
    assert.deepEqual([...done.replay.cells[0].somaMv],pulse.row.cells[0].somaMv.slice(1));
    assert.ok(done.replay.cells.every(c=>c.membraneMv.byteLength>0 && c.membraneCurrentNa.byteLength>0));
    const second = await run();
    assert.deepEqual(second,first.slice(-3));
  } finally {
    await worker.terminate();
  }
});
