import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runTrials,rank,candidates,candidateSetup} from '../src/lib/crystal-palace/fields/engine.js';
import {population,defaults} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {readExperiment} from '../src/lib/crystal-palace/fields/experiment.js';
import {runStudy} from '../src/lib/crystal-palace/fields/verification/run.js';
import {snapshot,readNotebook} from '../src/lib/crystal-palace/fields/notebook.js';
import {csv} from '../src/lib/crystal-palace/fields/verification/scope.js';

test('pulse, control and evoked voltages match the verification schedule at every sample',async()=>{
  const read=path=>readFile('public'+path);
  const setup={...defaults,pattern:'switch',count:1,phase:330,angle:45,amp:13,sigma:.4};
  const cells=await population(setup,read);
  const solvers=new Map([[setup.cell,createActiveResponse(cells[0].cell,{dtMs:setup.dt,settleMs:100})]]);
  const live=runTrials(setup,cells,solvers,setup.dt,'single');
  const study=await runStudy({ampUa:13,sigmaSm:.4,study:'pulse'},{setup,read});
  assert.equal(live.length,2);
  for(const [i,row] of live.entries()){
    assert.equal(row.valid,true);
    assert.deepEqual(row.neuralUv,study.rows[i].neuralUv);
    assert.deepEqual(row.cells,study.rows[i].cells);
    assert.equal(csv(row),csv(study.rows[i]));
    assert.equal(row.neuralUv.length,480);
    assert.ok(row.maxResidualNa<1e-8);
    assert.deepEqual(row.neuralUv,row.cells[0].neuralUv.map((v,k)=>v+row.cells[1].neuralUv[k]));
  }
  assert.ok(live[1].peakUv>live[0].peakUv);
});

test('search covers five designs, amplitudes, pad and all six shifts without mutating the baseline',()=>{
  const state=Object.freeze({...defaults});
  const grid=candidates(state);
  assert.equal(grid.length,26);
  assert.equal(new Set(grid.map(p=>p.pattern)).size,5);
  assert.equal(new Set(grid.map(p=>p.amp)).size,3);
  assert.equal(new Set(grid.map(p=>p.site)).size,2);
  assert.equal(grid.filter(p=>p.delta.some(Boolean)).length,6);
  for(const p of grid){
    const s=candidateSetup(state,p);
    assert.equal(s.x,state.x+p.delta[0]);
    assert.notEqual(s.site,s.ref);
  }
  assert.ok(candidates({...state,x:40000}).every(p=>p.delta[0]<=0));
});
test('ranking excludes unresolved, control and missed trials and distinguishes objectives',()=>{
  const cell={fired:true,status:'ap'};
  const a={cells:[cell,{fired:false,status:'quiet'}],peakUv:2,valid:true,amp:10,hits:6,overlap:[]};
  const b={...a,cells:[cell,cell],peakUv:4,amp:5,hits:3};
  const rows=[{...a,valid:false,peakUv:99},{...a,control:true,amp:0},{...a,cells:[{fired:false}],amp:1},a,b];
  for(const [goal,first] of Object.entries({isolate:a,current:b,signal:b,neighbors:a,robust:a})){
    const result=rank(rows,goal);
    assert.equal(result.length,2);
    assert.equal(result[0],first);
  }
});
test('experiment imports read only validated settings, including original passive and active links',()=>{
  for(const mode of ['selectivity','verification','record','stim']){
    const state=readExperiment('mode='+mode);
    assert.deepEqual(readNotebook({format:'neural-interface/1',state,rows:['ignored']}),state);
    assert.throws(()=>readNotebook({format:'neural-interface/1',state:{...state,x:'BAD'}}));
  }
  assert.throws(()=>readNotebook({format:'unknown'}));
  assert.equal(readNotebook({format:'palace-selectivity-v1',state:defaults}).mode,'selectivity');
});

test('a pinned candidate restores the exact pattern, moved pose and drive pad',()=>{
  const plan={pattern:'split',amp:12.5,site:1,delta:[0,0,-5]};
  const row={plan,design:{id:plan.pattern},amp:plan.amp,cells:[{status:'ap',fired:true},{status:'quiet',fired:false}],
    valid:true,peakUv:9,hits:4};
  const pin=snapshot(defaults,row);
  assert.equal(pin.state.mode,'selectivity');
  assert.equal(pin.state.z,defaults.z-5);
  assert.equal(pin.state.site,1);
  assert.equal(pin.state.pattern,'split');
  assert.equal(pin.state.amp,12.5);
  assert.equal(pin.metrics.at(-1),'4 / 7');
  assert.deepEqual(rank([{...row,hits:undefined}],'robust'),[]);
});

test('failed controls and incomplete solves cannot produce a spurious combined voltage',async()=>{
  const state={...defaults,count:1};
  const group=await population(state,path=>readFile('public'+path));
  const solvers=new Map([[state.cell,{trial:()=>({
    status:'unresolved',fired:null,durationMs:0,timeMs:[0],somaMv:[-65],reason:'Trial stopped.'
  })}]]);
  const rows=runTrials(state,group,solvers,state.dt,'compare');
  assert.equal(rows.length,1);
  assert.equal(rows[0].valid,false);
  assert.equal(rows[0].neuralUv,null);
  assert.equal(rows[0].peakUv,null);
  assert.throws(()=>csv(rows[0]),/Resolve the trial/);
});
