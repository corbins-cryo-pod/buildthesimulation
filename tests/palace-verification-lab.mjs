import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {activeSetup,experimentQuery,readExperiment,trialKey,updateExperiment} from '../src/lib/crystal-palace/fields/experiment.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {experiment,population} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {baseline,protocol,readSetup} from '../src/lib/crystal-palace/fields/verification/protocol.js';
import {readStudy,studyRequest} from '../src/lib/crystal-palace/fields/verification/setup.js';
import {runStudy} from '../src/lib/crystal-palace/fields/verification/run.js';
import {compare} from '../src/lib/crystal-palace/fields/verification/compare.js';
import {csv} from '../src/lib/crystal-palace/fields/verification/scope.js';

const read=path=>readFile('public'+path);
const reference=readExperiment('mode=verification');

test('verification shares the active model and preserves the original default protocol',()=>{
  assert.equal(reference.mode,'verification');
  assert.equal(trialKey(reference),trialKey(readExperiment('mode=selectivity')));
  assert.equal(studyRequest(baseline,activeSetup(reference)).protocol,protocol);
  const initial=readExperiment('mode=selectivity&device=BTSD-0006&site=3&x=4&other=571654895&count=4&angle=29&phase=350&pattern=split&dt=.0025&amp=90&sigma=1');
  const verify=updateExperiment(initial,{mode:'verification'});
  assert.deepEqual(activeSetup(verify),activeSetup(initial));
  assert.deepEqual(readExperiment(experimentQuery(verify)),verify);
  assert.deepEqual(updateExperiment(verify,{mode:'selectivity'}),initial);
  const changed=updateExperiment(verify,{amp:33,sigma:.23,mode:'selectivity'});
  assert.equal(changed.amp,33);
  assert.equal(changed.sigma,.23);
  for(const cell of ['retina','nerve','cochlea']){
    assert.throws(()=>updateExperiment(readExperiment({cell}),{mode:'verification'}),/fitted cortical/);
    assert.equal(readExperiment({cell,mode:'verification'}).mode,'stim');
  }
});

test('saved runs restore validated settings only and distinguish different models from the baseline',()=>{
  const inputs={ampUa:85,sigmaSm:1,study:'placement'};
  const state=activeSetup(readExperiment('mode=verification&device=BTSD-0006&site=3&other=571654895&count=4&dt=.0025'));
  const run=studyRequest(inputs,state);
  assert.equal(run.protocol.schema,'bts.selectivity-laboratory/1');
  assert.deepEqual([run.protocol.device.senseSite,run.protocol.device.referenceSite],[0,1]);
  assert.equal(run.protocol.design.baselineStepMs,.0025);
  assert.equal(studyRequest({...inputs,study:'full'},state).protocol.design.baselineStepMs,.005);
  assert.throws(()=>readSetup(run));
  assert.deepEqual(readStudy({...run,rows:['ignored']}),{setup:run.protocol.setup,inputs});
  assert.deepEqual(readStudy({protocol,inputs:baseline}).inputs,baseline);
  for(const mutate of [p=>p.setup.count=3,p=>p.setup.cell='retina',p=>p.setup.pattern='unknown',p=>p.setup.phase=33,
    p=>p.setup.other='unknown',p=>p.device.revision++,p=>p.timing.sampleMs=.01,p=>p.device.senseSite=3,p=>p.setup.extra=true]){
    const changed=structuredClone(run);
    mutate(changed.protocol);
    assert.throws(()=>readStudy(changed));
  }
  assert.throws(()=>studyRequest({...inputs,ampUa:'85'},state));
  assert.throws(()=>studyRequest({...inputs,sigmaSm:3},state));
  assert.throws(()=>studyRequest({...inputs,study:'unknown'},state));
});

test('a live switching pulse has the same cell responses in both modes and a charge-balanced CSV',async()=>{
  const setup=activeSetup(readExperiment('mode=verification&pattern=switch&phase=330&reverse=1&count=1&angle=45&x=-10&amp=13&sigma=.4'));
  const inputs={ampUa:setup.amp,sigmaSm:setup.sigma,study:'pulse'};
  const record=await runStudy(inputs,{setup,read});
  assert.equal(record.status,'complete');
  const [control,pulse]=record.rows;
  assert.equal(control.cells.length,2);
  assert.ok(control.cells.every(c=>c.status==='quiet'));
  assert.equal(pulse.phases.length,4);
  assert.equal(compare(pulse,pulse).pass,false);
  assert.equal(compare(pulse,pulse,2).pass,true);
  assert.equal(readStudy(JSON.parse(JSON.stringify(record))).setup.pattern,'switch');
  const group=await population(setup,read);
  const solver=createActiveResponse(group[0].cell,{dtMs:setup.dt,settleMs:100});
  const [,active]=experiment(setup,group,new Map([[setup.cell,solver]]),'single');
  assert.deepEqual(active.design,record.design);
  for(const [i,cell] of active.cells.entries()){
    assert.equal(pulse.cells[i].status,cell.status);
    assert.deepEqual(pulse.cells[i].somaMv,Array.from(cell.somaMv));
  }
  const [header,...lines]=csv(pulse).trim().split('\n');
  assert.match(header,/neighbor_1_neural_uV,differential_neural_uV$/);
  const samples=lines.map(line=>line.split(',').map(Number));
  assert.equal(samples.length,480);
  assert.equal(samples[8][1],13);
  assert.ok(Math.abs(samples.reduce((sum,row)=>sum+row[1],0))<1e-10);
  for(const row of samples)assert.equal(row[10]+row[13],row.at(-1));
});
