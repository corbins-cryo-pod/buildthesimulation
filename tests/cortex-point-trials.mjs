import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Worker} from 'node:worker_threads';
import {getExampleConfig} from '../src/lib/cortex/examples.js';
import {freshPopulation} from '../src/lib/cortex/population.js';
import {pointTrialPlan, runPointTrials, trialConfig, pointTrialVerdict} from '../src/lib/cortex/point-trials.js';

const read = path => readFile(new URL('../public'+path,import.meta.url));
function setup(id='extracellular-soma-spike') {
  const config = getExampleConfig(id);
  config.solver.durationMs = 20;
  return config;
}
const search = {operation:'optimize', minimum:20, maximum:60, count:3};
const verify = {operation:'verify', shiftUm:5, axis:0};

test('a bounded point sweep changes only the selected current and ignores local-only crossings', async () => {
  const config = setup();
  const copy = structuredClone(config);
  const progress = [];
  const result = await runPointTrials({config,...search}, status=>progress.push(status.progress));
  assert.deepEqual(config,copy);
  assert.deepEqual(result.rows.map(row=>row.current),[0,20,40,60]);
  assert.equal(result.rows[0].cells[0].crossings,0);
  assert.ok(result.rows[1].cells[0].localCompartments>0);
  assert.equal(result.rows[1].cells[0].waveforms,0);
  assert.equal(result.rows[2].cells[0].waveforms,1);
  assert.equal(result.verdict.recommendedCurrent,40);
  assert.equal(result.rows[2].targetOnly,null);
  const adopted = trialConfig(config,result.rows[3]);
  copy.protocol.amplitudeUa = 60;
  assert.deepEqual(adopted,copy);
  assert.equal(progress.at(-1),1);
  assert.ok(progress.every((p,i)=>!i || p>=progress[i-1]));
});

test('population checks leave stimulus-centered cells fixed when only the probe moves',async()=>{
  const config = setup();
  config.solver.dtMs = .01;
  const settings = {...freshPopulation(),count:2};
  const result = await runPointTrials({config,settings,...verify},undefined,read);
  const [control,nominal,minus,plus,refined] = result.rows;
  assert.deepEqual(control.cells[1].status,'excluded');
  assert.equal(nominal.targetOnly,null);
  assert.equal(nominal.excluded,1);
  assert.deepEqual(minus.offsetUm,[-5,0,0]);
  assert.deepEqual(plus.offsetUm,[5,0,0]);
  for (const row of [minus,plus,refined]) {
    assert.deepEqual(row.cells.map(c=>c.somaUm),nominal.cells.map(c=>c.somaUm));
    assert.deepEqual(row.cells.map(c=>c.modelId),nominal.cells.map(c=>c.modelId));
  }
  assert.equal(refined.dtMs,.005);
  assert.equal(result.verdict.agreement,undefined);
  assert.match(result.verdict.reason,/inconclusive/);
});

test('clamp sweep and checks preserve nA units, step timing and bath return',async()=>{
  const config = setup('active-intracellular-spike');
  const input = {config,operation:'optimize',minimum:.1,maximum:1.2,count:2};
  const plan = pointTrialPlan(input);
  assert.deepEqual(plan.map(row=>row.unit),['nA','nA','nA']);
  const adopted = trialConfig(config,plan[1]);
  assert.deepEqual(adopted,{...config,protocol:{...config.protocol,injectionNa:.1}});
  const checked = await runPointTrials({config,...verify});
  assert.deepEqual(checked.rows.map(row=>row.kind),['control','nominal','refined']);
  assert.deepEqual(checked.rows.map(row=>row.current),[0,1.2,1.2]);
  assert.equal(checked.rows[2].dtMs,.0025);
  assert.equal(checked.rows[2].cells[0].waveforms,1);
  assert.equal(checked.verdict.agreement,true);
});

test('checks reject incompatible controls and never rank missing neighbors as quiet',()=>{
  const config = setup();
  for (const patch of [{minimum:0},{maximum:101},{minimum:40,maximum:40},{count:8},{count:2.5}])
    assert.throws(()=>pointTrialPlan({config,...search,...patch}));
  for (const patch of [{axis:3},{shiftUm:-5},{shiftUm:Infinity}])
    assert.throws(()=>pointTrialPlan({config,...verify,...patch}));
  const clamp = setup('active-intracellular-spike');
  assert.throws(()=>pointTrialPlan({config:clamp,...search}),/2 nA/);
  assert.throws(()=>pointTrialPlan({config:clamp,settings:freshPopulation(),...verify}),/single/);
  const quiet = {status:'quiet'}, target = {status:'waveform'};
  const control = {eligible:true,cells:[quiet,quiet]};
  const trial = {eligible:true,cells:[target,quiet],current:31,neighborResponses:0};
  assert.equal(pointTrialVerdict([control,trial],'optimize').recommendedCurrent,31);
  for (const changed of [{eligible:false},{neighborResponses:1},{cells:[quiet,quiet]}])
    assert.equal(pointTrialVerdict([control,{...trial,...changed}],'optimize').recommendedCurrent,undefined);
  assert.equal(pointTrialVerdict([{...control,cells:[target,quiet]},trial],'optimize').recommendedCurrent,undefined);
});

test('the trial worker surfaces invalid requests before attempting an integration', async()=>{
  const worker = new Worker(`
    import { parentPort,workerData } from 'node:worker_threads';
    globalThis.self={postMessage:data=>parentPort.postMessage(data)};
    await import(workerData);
    parentPort.on('message',data=>self.onmessage({data}));
  `,{eval:true,type:'module',workerData:new URL('../src/lib/cortex/point-trials-worker.js',import.meta.url).href});
  try {
    const response = await new Promise((resolve,reject)=>{
      worker.once('message',resolve);
      worker.once('error',reject);
      worker.postMessage({config:setup(), ...search,minimum:0});
    });
    assert.equal(response.type,'error');
    assert.match(response.message,/100 µA/);
  } finally {await worker.terminate();}
});
