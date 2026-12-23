import decodedWaveforms from '../src/lib/crystal-palace/fields/verification/decoded-waveforms.json' with {type:'json'};
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {calibrate,unscaled} from '../src/lib/crystal-palace/fields/verification/calibration.js';
import {compare,limits} from '../src/lib/crystal-palace/fields/verification/compare.js';
import {protocol} from '../src/lib/crystal-palace/fields/verification/protocol.js';
import {inspectConfirmation} from '../src/lib/crystal-palace/fields/verification/confirmation.js';

const dir='public/simulations/neuron-selectivity/verification/phase-2/';
const read=p=>JSON.parse(readFileSync(dir+p));
const sha=b=>createHash('sha256').update(b).digest('hex');
function unpack(m){
  const bytes=readFileSync(dir+m.name);
  assert.equal(bytes.length,m.bytes);
  assert.equal(sha(bytes),m.sha256);
  const decoded=gunzipSync(bytes);
  assert.equal(sha(decoded),decodedWaveforms[m.sha256]);
  return JSON.parse(decoded);
}

test('every published screen is independently reproducible from the downloadable unaligned traces',()=>{
  const report=read('numerics.json');
  assert.equal(report.solverVersion,'9.0.1');
  assert.deepEqual(report.limits,limits);
  assert.deepEqual(report.protocol,protocol);
  const traces=report.signals.flatMap(m=>{
    const rows=unpack(m);
    assert.equal(m.b-m.a,rows.length);
    return rows;
  });
  assert.equal(report.trials.length,188);
  assert.equal(traces.length,report.trials.length);
  const clock=Array.from({length:481},(_,i)=>Math.fround(i*.025));
  const runs=report.trials.map((r,i)=>{
    assert.equal(i,r.id);assert.equal(i,traces[i].id);
    assert.deepEqual(r.deltaUm,report.positions[Math.max(0,r.position)]);
    assert.equal(r.control,r.position<0);
    if(r.control)assert.deepEqual(r.labels,['quiet','quiet','quiet']);
    return {...r,dtMs:r.dtUs/1000,valid:true,sigmaSm:.3,neuralUv:traces[i].neuralUv,
      cells:r.labels.map((status,j)=>({status,apCrossingMs:r.apMs[j],timeMs:clock,somaMv:traces[i].somaMv[j]}))};
  });
  assert.equal(report.groups.length,41);
  const used=new Set();
  for(const g of report.groups){
    assert.equal(g.pairs.length,g.total);
    assert.equal(new Set(g.pairs.map(p=>p.position)).size,g.total);
    assert.equal(g.pairs.filter(p=>p.pass).length,g.passed);
    assert.equal(g.control.position,-1);
    for(const {a,b,position,...expected} of [...g.pairs,g.control]){
      const x=runs[a],y=runs[b];
      used.add(a);used.add(b);
      assert.equal(x.position,position);assert.equal(y.position,position);
      assert.deepEqual([x.engine,x.meshUm,x.dtUs,x.grid],[g.engine,g.from[0],g.from[1],g.from[2]??8]);
      assert.deepEqual([y.engine,y.meshUm,y.dtUs,y.grid],[g.kind==='solver'?'NEURON':g.engine,g.to[0],g.to[1],g.to[2]??8]);
      assert.deepEqual(compare(x,y),expected);
    }
  }
  assert.equal(used.size,runs.length);
});

test('sodium and frozen-gate controls share the original initial condition and intact waveform',()=>{
  const report=read('numerics.json');
  const controls=unpack(report.diagnosticAsset);
  assert.equal(controls.length,18);
  const js=unpack(report.signals[0]);
  for(let i=0;i<controls.length;i+=3){
    const block=controls.slice(i,i+3), base=block[0];
    const intact=report.trials.find(t=>t.engine==='JS'&&t.grid===8&&t.ampUa===base.ampUa&&
      t.meshUm===base.meshUm && t.dtUs===base.dtMs*1000&& t.deltaUm.every((v,k)=>v===base.deltaUm[k]));
    assert.deepEqual(js[intact.id].somaMv[0],base.somaMv);
    assert.deepEqual(block.map(c=>c.mode),['active','noNaV','fixedGates']);
    for(const t of block){
      assert.deepEqual(t.somaMv.slice(0,9),base.somaMv.slice(0,9));
      assert.equal(t.somaMv.length,481);
      if(t.ampUa===0) assert.equal(t.somaCrossingMs,null);
    }
  }
});

test('published folds recompute from the original development allocation, commands and predictions',()=>{
  const data=read('development.json');
  assert.equal(data.evidence,'Retrospective development only');
  const pin=readFileSync('scripts/selectivity-phase2/split.json');
  assert.equal(data.lock,sha(pin));
  assert.deepEqual(data.split,JSON.parse(pin));
  const study=calibrate(data.split,data.records);
  assert.deepEqual(study,data.outcome);
  assert.equal(study.folds.length,6);
  assert.equal(study.original.n,63);
  const commands=JSON.parse(readFileSync('scripts/selectivity-phase2/commands.json')).commands;
  const chosen=[];
  for(const r of data.records){
    const available=r.sweeps.filter(s=>s.valid);
    if(available.length)for(const s of [available[0],available.at(-1)])chosen.push({
      id:r.cell+'-'+s.sweep,donor:String(r.donor),cell:String(r.cell),sweep:s.sweep,
      holdingPa:s.holdingPa,incrementPa:s.incrementPa});
    for(const s of r.sweeps){
      if(s.valid){
        assert.equal(s.holdingPa,Number((s.biasAsStored*1e12).toFixed(5)));
        assert(!s.scenarios);
      }else{
        assert(s.scenarios?.zero);assert(!s.predictedMs);
        if(s.biasStatus==='unit conflict')assert(s.scenarios.assumePa);
      }
    }
  }
  assert.deepEqual(chosen,commands);
  const clamp=read('clamp.json');
  assert.equal(clamp.rows.length,24);
  assert.equal(clamp.nativeGeneratorSha256,sha(readFileSync('scripts/selectivity-phase2/native-clamp.py')));
  for(const row of clamp.rows.filter(r=>r.dtMs===.005)){
    const s=data.records.find(r=>r.cell===Number(row.cell)).sweeps.find(t=>t.sweep===row.sweep);
    const expected=s.predictedMs[unscaled];
    if(expected===null)assert.equal(row.jsMs,null);
    else assert(Number.isFinite(row.jsMs)&&Math.abs(row.jsMs-expected)<1e-6);
  }
});

test('the public study cannot be mistaken for an approved confirmation cohort',async()=>{
  const plan=read('confirmation-plan.json');
  const verdict=await inspectConfirmation(plan);
  assert.equal(verdict.ready,false);assert.equal(verdict.digest,null);
  assert.equal(verdict.counts.exposed,25);
  assert.equal(verdict.counts.confirm,0);
  assert.equal(plan.review,null);
  assert.deepEqual(plan.design.pairs,[]);
  const allocation=read('development.json').split;
  const exposed=new Set(plan.design.cohorts.exposed.map(x=>x.donor));
  for(const donor of allocation.reservedDonors)assert(!exposed.has('allen-'+donor));
  for(const donor of allocation.development)assert(exposed.has('allen-'+donor.donor));
});

test('the follow-up preserves missingness, command matching, and the frozen fit',async()=>{
  const data=read('development.json'),control=read('hold-control.json');
  const {repetitions}=await import('../src/lib/crystal-palace/fields/verification/calibration.js');
  const rows=data.records.filter(r=>r.cell!==data.split.sameCell.cell);
  const repeated=repetitions(rows);
  assert.equal(repeated.length,6);assert.equal(repeated.filter(r=>r.mixed).length,2);
  for(const r of repeated)assert.equal(new Set(r.predictions).size,1);
  const f=repeated.find(g=>g.cell===561432315 && g.incrementPa===210);
  assert.deepEqual([f.events.length,f.recorded],[5,4]);
  assert.equal(control.stepPa,0);assert.equal(control.rows.length,63);
  assert.equal(control.commands,new Set(control.rows.map(r=>r.holdingPa)).size);
  let n=0;
  for(const r of rows)for(const s of r.sweeps){
    const matches=control.rows.filter(t=>t.cell===r.cell&&t.sweep===s.sweep);
    assert.equal(matches.length,Number(s.valid));
    if(s.valid){
      const h=matches[0];
      assert.equal(h.holdingPa,s.holdingPa);
      assert(Math.abs(h.medianMv-s.predictedBaselineMv)<1e-5);
      const f=data.outcome.folds.find(t=>t.cell===r.cell);
      assert.equal(s.predictedMs[unscaled]===null,s.predictedMs[f.index]===null);
      n++;
    }
  }
  assert.equal(n,data.outcome.original.n);
});

test('voltage displays include every scored case on one grid, with the unscaled DC control',()=>{
  const data=read('development.json'),control=read('hold-control.json');
  const view=unpack(read('voltage-index.json'));
  assert.equal(view.schema,'bts.short-square-voltages/1');
  assert.deepEqual([view.startMs,view.endMs,view.binMs,view.recordedCorrectionMv],[-20,30,.1,-14]);
  assert.equal(view.rows.length,63);
  for(const f of data.outcome.folds){
    const donor=data.records.find(d=>d.cell===f.cell);
    for(const s of donor.sweeps.filter(x=>x.valid)){
      const match=r=>r.cell===donor.cell && r.sweep===s.sweep;
      const r=view.rows.find(match);
      assert.equal(r.gain,f.gain);
      for(const a of [r.recordedMv,r.originalMv,r.calibratedMv,r.controlMv]){
        assert.equal(a.length,500);assert(a.every(Number.isFinite));
      }
      assert.deepEqual(r.originalMv.slice(0,200),r.controlMv.slice(0,200));
      assert.deepEqual(r.calibratedMv.slice(0,200),r.controlMv.slice(0,200));
      if(f.gain===1)assert.deepEqual(r.originalMv,r.calibratedMv);
      const dc=control.rows.find(match);
      if(dc.predictedMs!==null)assert(Math.max(...r.controlMv.slice(200))>-10);
    }
  }
});

test('excluded commands remain sensitivity analyses at the frozen gain and original gain',async()=>{
  const {evaluate}=await import('../src/lib/crystal-palace/fields/verification/calibration.js');
  const {records,split,outcome}=read('development.json');
  const excluded=records.filter(r=>r.cell!==split.sameCell.cell).flatMap(r=>r.sweeps.filter(s=>!s.valid));
  const same=records.find(r=>r.cell===split.sameCell.cell).sweeps;
  assert.equal(excluded.length+outcome.original.n,99);
  assert.equal(same.length,6);
  assert.equal(outcome.final.gain,.875);
  for(const [group,mode,expected,scaled=expected] of [
    [excluded.filter(s=>s.biasStatus==='unit conflict'),'zero',[10,4,8,9]],
    [excluded.filter(s=>s.biasStatus==='unit conflict'),'assumePa',[14,0,15,2]],
    [excluded.filter(s=>s.biasStatus==='absent'),'zero',[1,0,3,1]],
    [same,'zero',[5,0,1,0]],
    [same,'assumePa',[2,3,0,1],[0,5,0,1]]
  ]){
    assert(group.every(s=>s.holdingPa===null && !s.valid && !s.predictedMs));
    const hypothetical=group.map(s=>({...s,...s.scenarios[mode],valid:true}));
    for(const [index,counts] of [[unscaled,expected],[outcome.final.index,scaled]]){
      const t=evaluate(hypothetical,index);
      assert.deepEqual([t.hit,t.miss,t.extra,t.quiet],counts);
      assert.equal(t.maeMs===null,t.hit===0);
    }
  }
});

test('pre-step activity and no-step controls explain the published denominators without excluding trials',()=>{
  const study=read('development.json'),control=read('hold-control.json');
  const pre=control.rows.filter(r=>r.prePeakMv>=0);
  assert.equal(pre.length,12);
  assert(pre.every(r=>r.cell===519853636));
  let extras=0,hits=0,withStep=0,total=0;
  for(const f of study.outcome.folds){
    const r=study.records.find(r=>r.cell===f.cell);
    for(const s of r.sweeps.filter(s=>s.valid)){
      total++;
      assert.equal(s.preEvents,0);
      const h=control.rows.find(x=>x.cell===r.cell && x.sweep===s.sweep);
      if(h.predictedMs===null)continue;
      if(s.predictedMs[f.index]!==null)withStep++;
      if(s.observedMs===null)extras++;
      else hits++;
    }
  }
  assert.deepEqual([total,withStep,extras,hits],[63,16,11,5]);
});
