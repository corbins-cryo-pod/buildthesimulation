import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {baseline,protocol,readSetup,settings} from '../src/lib/crystal-palace/fields/verification/protocol.js';
import {observe,schedule,summarize,runStudy} from '../src/lib/crystal-palace/fields/verification/run.js';
import {csv} from '../src/lib/crystal-palace/fields/verification/scope.js';
import {simulationIndexGroups} from '../src/data/simulations.js';

const path='public/simulations/neuron-selectivity/verification/baseline.json.gz';
const record=JSON.parse(gunzipSync(await readFile(path)));
const {rows}=record, nominal=rows[1];
const ref=JSON.parse(await readFile('src/lib/crystal-palace/fields/selectivity-example.json','utf8'));
const close=(a,b,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<=epsilon,a+' vs '+b);

test('replay accepts only the fixed physical protocol and bounded numeric inputs',()=>{
  assert.deepEqual(readSetup(record),baseline);
  assert.deepEqual(readSetup({...record,rows:[{fired:true}]}),baseline);
  for(const patch of [{ampUa:0},{ampUa:'25'},{sigmaSm:NaN},{sigmaSm:Infinity},{study:'sham'},{dt:0.001}])
    assert.throws(()=>settings({...baseline,...patch}));
  for(const change of [p=>p.units.time='µs',p=>p.model.offsetsUm[1][0]=151,p=>p.device.senseSite=1,
    p=>p.solver.cable='passive',p=>p.revision='next',p=>p.timing.settleMs=50]){
    const changed=structuredClone(protocol);change(changed);
    assert.throws(()=>readSetup({protocol:changed,inputs:baseline}));
  }
});

test('invalid asset or mismatched current vector cannot pass as a silent cell',async()=>{
  await assert.rejects(runStudy(baseline,{read:()=>new Uint8Array([1])}),/file changed/);
  const observer=observe([2,-3],2);
  observer.sample([1,-1],1);
  observer.sample([3,-3],2);
  assert.deepEqual(observer.trace,[15]);
  assert.equal(observer.maxResidualNa,0);
  assert.throws(()=>observer.sample([1],3));
  assert.throws(()=>observer.sample([1,-1],4));
  assert.throws(()=>observer.sample([NaN,1],3));
  assert.throws(()=>csv({valid:false}));
});

test('replay preserves the original nominal control and selected-return active pulse',()=>{
  for(const i of [0,1]){
    const expected=ref.rows[i];
    assert.equal(rows[i].ampUa,expected.amp);
    for(let j=0;j<3;j++){
      const a=rows[i].cells[j],b=expected.cells[j];
      assert.equal(a.status,b.status);
      close(a.somaPeakMv,b.somaPeakMv);
      if(b.fired)close(a.apCrossingMs,b.apCrossingMs);
      for(let k=0;k<b.somaMv.length;k++)close(a.somaMv[2*k],b.somaMv[k],.00051);
    }
  }
  assert.deepEqual(nominal.driveUm,[0,0,-55]);
  close(nominal.cells[0].apCrossingMs,2.565613,1e-6);
  assert.deepEqual(rows.slice(1,8).map(r=>r.targetOnly),[true,false,true,false,true,false,true]);
});

test('full study covers all seven placements at each resolution with separate quiet controls',()=>{
  assert.equal(record.status,'complete');
  assert.deepEqual(schedule('full').map(p=>p.positions.length),[7,7,7,7,7]);
  assert.equal(schedule('pulse')[0].positions.length,1);
  assert.equal(schedule('placement').length,1);
  assert.equal(rows.length,40);
  assert.equal(rows.filter(r=>r.control).length,5);
  for(const [pos,indices] of record.summary.matrix.entries()){
    const group=indices.map(i=>rows[i]);
    assert.deepEqual(group.map(r=>[r.meshUm,r.dtMs]),protocol.design.refinementMeshUmStepMs);
    for(const r of group){
      const control=rows[r.controlId];
      assert.ok(control.control&&control.cells.every(c=>c.status==='quiet'));
      assert.equal(r.meshUm,control.meshUm);assert.equal(r.dtMs,control.dtMs);
      assert.deepEqual(r.deltaUm,protocol.design.shiftsUm[pos]);
      for(const key of ['driveUm','senseUm','referenceUm'])
        r[key].forEach((v,i)=>close(v,nominal[key][i]+r.deltaUm[i]));
      assert.equal(r.ampUa,baseline.ampUa);
      assert.ok(r.maxResidualNa<=protocol.screens.currentResidualNa);
      assert.equal(r.neuralUv.length,480);
      for(const [k,v] of r.neuralUv.entries())close(v,r.cells.reduce((s,c)=>s+c.neuralUv[k],0));
    }
  }
  assert.deepEqual(summarize(rows,'full'),record.summary);
  assert.equal(record.summary.comparisons.length,28);
  assert.equal(record.summary.agreement,false);
  assert.equal(record.summary.comparisons.filter(c=>c.pass).length,13);
  assert.deepEqual([0,1,2,3,4].map(k=>record.summary.matrix.filter(seq=>rows[seq[k]].targetOnly).length),[6,4,4,4,4]);
  assert.deepEqual(record.summary.matrix.map(seq=>seq.every(i=>rows[i].targetOnly)),[true,false,true,false,true,false,true]);
  assert.equal(record.summary.targetOnly,4);
  assert.equal(record.summary.comparisons.slice(0,4).filter(c=>c.pass).length,0);
  assert.throws(()=>summarize(rows.slice(0,-1),'full'),/Missing/);
});

test('sampled CSV preserves phase areas, 0.2 ms onset and independent differential voltage',()=>{
  const values=csv(nominal).trim().split('\n').slice(1).map(line=>line.split(',').map(Number));
  assert.equal(values.length,480);
  assert.equal(values[0][0],.025);
  assert.equal(values.at(-1)[0],12);
  assert.deepEqual([7,8,27,28,47,48].map(k=>values[k][1]),[0,-25,-25,25,25,0]);
  assert.equal(values.reduce((s,r)=>s+r[1],0),0);
  for(const [k,r] of values.entries()){
    close(r[8],r[1]*119.58122506369419/25);
    close(r[9],nominal.cells[0].somaMv[k+1]);
    close(r[10]+r[13]+r[16],r.at(-1));
    close(r.at(-1),nominal.neuralUv[k]);
  }
});

test('simulation directory, tour and unified laboratory expose the verification view',async()=>{
  const legacy='/simulations/neuron-selectivity/verification/';
  const lab='/simulations/crystal-palace/fields/';
  const href=lab+'?mode=verification';
  const entries=simulationIndexGroups.flatMap(g=>g.entries);
  assert.equal(entries.some(e=>e.href===legacy),false);
  assert.ok(entries.find(e=>e.href===lab).sections.some(s=>s.href===href));
  assert.ok((await readFile('public/simulations/neuron-selectivity/index.html','utf8')).includes(href));
  const page=await readFile('src/pages'+lab+'index.astro','utf8');
  assert.match(page,/<SelectivityVerification \/>/);
  assert.doesNotMatch(page,/data-mode=/);
  assert.match(page,/data-inspect="1">Test robustness/);
  assert.match(page,/data-inspect="2">Human spike prediction/);
  const redirect=await readFile('src/pages'+legacy+'index.astro','utf8');
  assert.ok(redirect.includes(lab));
  assert.match(redirect,/url.searchParams.set\('mode','verification'\)/);
  assert.doesNotMatch(redirect,/data-verification/);
});

test('human spike prediction is the second verification phase with a compatible legacy link',async()=>{
  const legacy='/simulations/neuron-selectivity/verification/phase-2/';
  const entries=simulationIndexGroups.flatMap(group=>group.entries);
  assert.ok(!entries.some(entry=>entry.href===legacy||entry.title.includes('Human Spike Prediction')));
  const panel=await readFile('src/components/SelectivityVerification.astro','utf8');
  assert.match(panel,/data-stage="1".*Probe placement/);
  assert.match(panel,/data-stage="2".*Human spike prediction/);
  assert.match(panel,/<HumanSpikePrediction \/>/);
  const redirect=await readFile('src/pages'+legacy+'index.astro','utf8');
  assert.match(redirect,/new URL\(location.href\)/);
  assert.match(redirect,/url.searchParams.set\('mode','verification'\)/);
  assert.match(redirect,/url.searchParams.set\('stage','2'\)/);
  assert.match(redirect,/location.replace\(url.href\)/);
});
