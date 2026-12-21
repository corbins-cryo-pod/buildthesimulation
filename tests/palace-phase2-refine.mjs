import test from 'node:test';
import assert from 'node:assert/strict';
import {assemble,diagnostics,driveForGrid,endpoints,makeGroup,readMesh,schedule,subdivide,extension,selectedShifts}
  from '../scripts/palace-phase2-refine.mjs';
import {getActiveModel} from '../src/lib/cortex/model-library.js';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {defaults,designFor,shifted,shifts} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {protocol} from '../src/lib/crystal-palace/fields/verification/protocol.js';

const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' versus '+b);

test('offline schedule keeps mesh, time and drive-pad refinements separate',()=>{
  assert.deepEqual(schedule.filter(s=>s.gridSide===8).map(s=>[s.meshUm,s.dtMs*1000]),
    [[10,5],[10,2.5],[10,1.25],[10,.625],[5,1.25],[5,.625],[2.5,1.25],[2.5,.625]]);
  assert.deepEqual(schedule.filter(s=>s.gridSide!==8).map(s=>[s.meshUm,s.dtMs*1000,s.gridSide]),
    [[10,5,16],[10,5,32],[10,5,64]]);
  assert.deepEqual(diagnostics.map(s=>[s.meshUm,s.dtMs*1000]),[[10,1.25],[2.5,.625]]);
  assert.throws(()=>assemble([]),/Missing/);
  assert.throws(()=>assemble(Array(schedule.length).fill({rows:[]})),/control/);
  assert.deepEqual(shifts,protocol.design.shiftsUm);
});

test('drive sampling preserves physical area, centroid, total weight and softening',()=>{
  for(const delta of shifts){
    const {site}=placement(shifted(defaults,delta));
    assert.deepEqual(subdivide(site,8),site.samples);
    for(const n of [16,32,64]) {
      const samples=subdivide(site,n);
      assert.equal(samples.length,n*n);
      assert.equal(samples.reduce((sum,s)=>sum+s.weight,0),1);
      assert.ok(samples.every(s=>s.epsilon===site.samples[0].epsilon&&s.weight===1/(n*n)));
      for(const [axis,c] of site.center.entries()){
        const offsets=samples.map(s=>s.p[axis]-c);
        close(offsets.reduce((s,x)=>s+x,0)/samples.length,0);
        close(Math.max(...offsets.map(Math.abs)),axis<2?6-6/n:0);
      }
    }
    assert.throws(()=>subdivide(site,12),/grid/);
  }
});

test('one tile per original sample exactly restores both phase fields in all cells',async()=>{
  const {group}=await readMesh(10);
  const pose=shifted(defaults,shifts[6]);
  const original=designFor(pose,group,'baseline');
  const revised=driveForGrid(pose,group,8);
  for(const [i,p] of revised.phases.entries()){
    assert.equal(p.durationUs,original.phases[i].durationUs);
    assert.deepEqual(p.fields,original.phases[i].fields);
  }
  assert.throws(()=>driveForGrid({...pose,ref:1},group,16),/distant/);
});

test('worker models cannot silently replace the fit, topology, mesh or public timestep',async()=>{
  const {group,digest}=await readMesh(10);
  const {cell}=group[0];
  const base=getActiveModel(cell.info.modelId);
  const variants=base.variants;
  assert.equal(digest,protocol.model.sha256[10]);
  assert.equal(cell.nodes.length,176);
  assert.deepEqual(group.map(g=>g.offset),protocol.model.offsetsUm);
  assert.throws(()=>makeGroup(base,{...base,fit:{}},10),/fit/);
  assert.throws(()=>makeGroup(base,base,1),/mesh/);
  assert.throws(()=>makeGroup(base,{...base,variants:{5:variants[10]}},5),/length/);
  assert.strictEqual(base.variants,variants);
  assert.throws(()=>createActiveResponse(cell,{dtMs:.000625}),/timestep/);
  assert.throws(()=>createActiveResponse(cell,{dtMs:.0003,referenceStep:true}),/timestep/);
});

test('post-drive diagnostic requires a fresh upward crossing after the final phase',()=>{
  const dt=.025, trace=new Float64Array(481).fill(-65), stub=trace.slice();
  trace[47]=-45;trace[48]=-25;trace[49]=15;trace[50]=-40;trace[51]=-55;
  const a=endpoints(trace,stub,dt);
  close(a.somaCrossingMs,1.2);
  close(a.zeroCrossingMs,1.2+dt*25/40);
  close(a.recoveryMs,1.25);
  assert.equal(a.offsetMv,-25);
  assert.equal(a.postPeakMv,15);
  assert.equal(a.postCrossingMs,null);
  assert.equal(a.stubCrossingMs,null);
  trace[60]=15;stub[55]=-15;
  const b=endpoints(trace,stub,dt);
  close(b.postCrossingMs,59.5*dt);
  close(b.postStubCrossingMs,54.8*dt);
  assert.throws(()=>endpoints(trace.slice(1),stub,dt),/Incomplete/);
  stub[60]=Infinity;
  assert.throws(()=>endpoints(trace,stub,dt),/Incomplete/);
});

test('the separate extension keeps four locked probes and reindexes its own quiet controls',()=>{
  assert.deepEqual(extension.map(s=>[s.meshUm,s.dtMs*1000]),[[10,.3125],[10,.15625],[1.25,1.25]]);
  assert.deepEqual(selectedShifts,[shifts[0],shifts[1],shifts[3],shifts[6]]);
  const parts=extension.map(s=>({digest:'mesh-'+s.meshUm,
    rows:[shifts[0],...selectedShifts].map((deltaUm,i)=>({...s,deltaUm,control:i===0,valid:true}))}));
  const output=assemble(parts,[],true);
  assert.equal(output.schema,'bts.selectivity-refinement-extension/1');
  assert.equal(output.rows.length,15);
  assert.deepEqual(output.rows.filter(row=>row.control).map(row=>row.controlId),[0,5,10]);
  for(const [i,row] of output.rows.entries())assert.equal(row.controlId,5*Math.floor(i/5));
  parts[2].rows[2].deltaUm=shifts[2];
  assert.throws(()=>assemble(parts,[],true));
});
