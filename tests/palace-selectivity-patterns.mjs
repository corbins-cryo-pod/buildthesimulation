import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCell} from '../src/lib/crystal-palace/fields/cells.js';
import {initial,probes,defaultPose,placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {makeCable,fieldAt,simulate} from '../src/lib/crystal-palace/fields/solve.js';
import {stepPassiveCable} from '../src/lib/cortex/passive-cable.js';
import {patterns,preparePattern} from '../src/lib/crystal-palace/fields/patterns.js';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b);
const cell=await loadCell(initial.cell);
const retina=await loadCell('retina');
const pair=[{cell,offset:[0,0,0]},{cell:retina,offset:[70,-15,24]}];
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const physical=n=>n.areaUm2>0;

test('every pattern balances instantaneous current and each pad charge on every supported probe',()=>{
  for(const probe of probes){
    const state={...initial,device:probe.id,...defaultPose(probe),phase:210};
    for(const {id} of patterns){
      const {contacts,phases}=preparePattern(state,pair,id);
      assert.equal(contacts[0].index,state.site);
      assert.equal(new Set(contacts.map(c=>c.index)).size,contacts.length);
      assert.equal(sum(phases.map(p=>p.durationUs)),state.phase*(id==='asymmetric'?5:2));
      for(const {index,samples} of contacts){
        close(sum(samples.map(s=>s.weight)),index===-1?0:1);
        assert.ok(samples.every(s=>s.weight>0));
      }
      for(const {weights,durationUs,fields} of phases){
        assert.equal(durationUs%5,0);
        assert.equal(weights.length,contacts.length);
        assert.equal(sum(weights),0);
        assert.ok(sum(weights.filter(w=>w>0))<=1);
        fields.forEach((column,i)=>{
          assert.ok(column instanceof Float64Array);
          assert.equal(column.length,pair[i].cell.nodes.length);
          assert.ok(column.every(Number.isFinite));
        });
      }
      for(const i of contacts.keys()){
        assert.equal(sum(phases.map(p=>p.weights[i]*p.durationUs)),0);
      }
      // All designs have identical leading-phase cathodic charge.
      assert.equal(sum(phases.map(p=>Math.min(0,p.weights[0])*p.durationUs)),-state.phase);
    }
  }
});

test('baseline reproduces the desk sign and magnitude with local and explicit distant returns',()=>{
  for(const ref of [12,-1]){
    const state={...initial,ref,target:7,spin:-83,tilt:26};
    const {contacts,phases}=preparePattern(state,pair);
    assert.deepEqual(contacts.map(c=>c.index),[state.site,state.ref]);
    if(ref===-1)assert.deepEqual(contacts[1],{index:-1,id:'distant',center:null,samples:[]});
    const desk=simulate(cell,placement(state),state);
    close(phases[0].fields[0][desk.target],desk.potential[21]);
    close(phases[1].fields[0][desk.target],desk.potential[41]);
  }
});

test('summed physical samples reproduce signed compartment fields after translation and tilt',()=>{
  const state={...initial,spin:63,tilt:-22};
  for(const {id} of patterns){
    const {contacts,phases}=preparePattern(state,pair,id);
    for(const phase of phases){
      const samples=contacts.flatMap((c,j)=>c.samples.map(s=>({...s,weight:s.weight*phase.weights[j]})));
      pair.forEach(({cell,offset},i)=>{
        for(const k of [0,1,cell.nodes.length-1]){
          const node=cell.nodes[k];
          const point=node.centerUm.map((x,d)=>x+offset[d]);
          close(phase.fields[i][k],fieldAt(point,samples,state.sigma,node.diameterUm/2)[0]);
        }
      });
    }
  }
});

test('switching returns match a split return in integrated dose but have distinct time ordering',()=>{
  const a=preparePattern(initial,pair,'split');
  const b=preparePattern(initial,pair,'switch');
  assert.deepEqual(a.contacts.map(c=>c.index),[0,2,1]);
  assert.deepEqual(b.contacts.map(c=>c.index),[0,2,1]);
  assert.deepEqual(b.phases.map(p=>p.weights),[[-1,1,0],[-1,0,1],[1,-1,0],[1,0,-1]]);
  const v=b.phases.map(p=>p.fields[0][0]);
  assert.notEqual(v[0],v[1]);
  close((v[0]+v[1])/2,a.phases[0].fields[0][0]);
  const slow=preparePattern({...initial,phase:1000},pair,'asymmetric');
  assert.deepEqual(slow.phases.map(p=>p.durationUs),[1000,4000]);
  assert.deepEqual(slow.phases[1].weights,[.25,-.25]);
});

test('anodic-first drive reverses signed fields and currents while preserving phase timing',()=>{
  for(const {id} of patterns){
    const forward=preparePattern(initial,pair,id);
    const reversed=preparePattern({...initial,reverse:1},pair,id);
    assert.equal(reversed.phases[0].weights[0],1);
    for(const i of reversed.contacts.keys())
      assert.equal(sum(reversed.phases.map(p=>p.weights[i]*p.durationUs)),0);
    // Steering may choose different return pads under reversed polarity.
    if(id==='steer')continue;
    assert.deepEqual(reversed.contacts,forward.contacts);
    for(const [i,p] of reversed.phases.entries()){
      const f=forward.phases[i];
      assert.equal(p.durationUs,f.durationUs);
      assert.deepEqual(p.weights,f.weights.map(w=>w?-w:0));
      for(const [j,field] of p.fields.entries())
        assert.ok(field.every((v,k)=>v===-f.fields[j][k]));
    }
  }
});

// Compare the optimized superposition against a direct solve of its
// combined field. Include all physical compartments in the neighbor cost.
function metrics(phase,cells,k){
  const rows=cells.map(({cell},i)=>{
    const c=makeCable(cell.nodes);
    for(let step=0;step<phase.durationUs/5;step++)
      stepPassiveCable(c,.005,{extracellularMv:phase.fields[i]});
    return c.voltageMv;
  });
  const target=rows[0][k];
  const other=Math.max(0,...rows.slice(1).flatMap((row,i)=>
    Array.from(row).filter((_,j)=>physical(cells[i+1].cell.nodes[j]))));
  return {target,other,margin:target-other};
}

test('steering maximizes a passive contrast surrogate with the chosen baseline in its candidate set',()=>{
  const cells=[...pair,{cell,offset:[-42,32,0]}];
  for(const reverse of [0,1])for(const ref of [-1,2,12]){
    const state={...initial,ref,target:2,reverse};
    const chosen=preparePattern(state,cells,'steer');
    const s=chosen.surrogate;
    assert.equal(s.candidates,ref===2?35:70);
    assert.equal(s.targetNodeIndex,2);
    assert.equal(chosen.phases[0].weights[0],reverse?1:-1);
    assert.ok(chosen.phases[0].weights.slice(1).every(w=>(reverse?w<0:w>0)&&Number.isInteger(w*4)));
    const m=metrics(chosen.phases[0],cells,2);
    close(m.target,s.targetMvPerUa);
    close(m.other,s.otherMvPerUa);
    close(m.margin,s.marginMvPerUa);
    assert.ok(s.otherCellIndex>0);
    assert.ok(physical(cells[s.otherCellIndex].cell.nodes[s.otherNodeIndex]));
    for(const id of ['baseline','split']){
      const control=preparePattern(state,cells,id);
      assert.ok(m.margin+1e-9>=metrics(control.phases[0],cells,2).margin);
    }
  }
});

test('invalid pad, timing, conductivity and pattern inputs stop before a run',()=>{
  assert.throws(()=>preparePattern(initial,pair,'missing'));
  assert.throws(()=>preparePattern(initial,[]));
  for(const patch of [{phase:25},{phase:0},{phase:2000},{site:9999},{ref:0},{sigma:0}]){
    assert.throws(()=>preparePattern({...initial,...patch},pair));
  }
  assert.throws(()=>preparePattern({...initial,phase:210},pair,'switch',.01));
  assert.doesNotThrow(()=>preparePattern({...initial,phase:210},pair,'switch',.0025));
});
