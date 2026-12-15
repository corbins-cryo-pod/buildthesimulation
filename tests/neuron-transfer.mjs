import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {totals} from '../public/simulations/neuron-selectivity/control/transfer.js';

const dir='public/simulations/neuron-selectivity/control/';
const read=path=>readFileSync(path,'utf8');
const study=JSON.parse(read(dir+'transfer.json'));
const reach=JSON.parse(read('public/models/cortex/validation/culture/reach/study.json'));
const trials=study.cultures.flatMap(c=>c.trials);
const sets=['fine','coarse','off'];
const ok=r=>r.extra.length===0&&r.miss.length===0;

test('New requests preserve the archived target IDs and avoid prior patterns',()=>{
  assert.equal(study.masks.length,30);
  assert.equal(new Set(study.masks).size,30);
  assert.equal(trials.length,90);
  for(const [i,c] of study.cultures.entries()){
    const src=reach.cultures[i];
    assert.equal(c.seed,src.seed);
    assert.deepEqual(c.ids,src.wide.fine[0].targets.slice(0,24));
    assert.deepEqual(c.trials.map(t=>t.mask),study.masks);
    for(const t of c.trials){
      assert.ok(!('x'+t.mask in src.stretch));
      assert.deepEqual(t.targets,c.ids.filter((x,i)=>t.mask>>i&1));
      assert.ok(t.targets.length>=8&&t.targets.length<=17);
      assert.deepEqual(t.lost,t.targets.filter(x=>c.lost.includes(x)).sort((a,b)=>a-b));
      assert.deepEqual(t.parts.flatMap(k=>c.local[k].ids).sort(),[...t.targets].sort());
    }
  }
});
test('Local calibration preserves current constraints. Singletons are unchanged.',()=>{
  let failures=0;
  for(const c of study.cultures){
    assert.equal(Object.keys(c.local).length,56);
    for(const [k,s] of Object.entries(c.local)){
      const [base,fit]=s.weights;
      const sum=ws=>ws.reduce((a,[j,w])=>a+Math.abs(w),0);
      for(const ws of s.weights){
        assert.ok(ws.every(([p,v])=>Math.floor(p/32)===Number(k[1])&&Math.abs(v)<=.5));
        assert.equal(new Set(ws.map(x=>x[0])).size,ws.length);
      }
      assert.ok(sum(base)+1e-7>=sum(fit));
      assert.deepEqual(s.ids,c.ids.filter((id,i)=>i%8===Number(k[1])&&(Number(k[3])>>(i>>3)&1)));
      if(ok(s.before))assert.deepEqual(base,fit);else failures++;
      assert.ok(ok(s.after));
      if(s.ids.length===1)assert.ok(ok(s.before));
    }
  }
  assert.equal(failures,22);
});
test('All exported comparisons agree with events, outcome identities and budgets',()=>{
  const lines=read(dir+'transfer.csv').trimEnd().split('\n').slice(1);
  assert.equal(lines.length,540);
  let pos=0;
  for(const c of study.cultures)for(const [i,t] of c.trials.entries()){
    for(const cond of sets){
      assert.equal(t[cond].length,2);
      if(!t.changed.length)assert.deepEqual(t[cond][0],t[cond][1]);
      for(const [j,r] of t[cond].entries()){
        const n=t.targets.length;
        assert.equal(ok(r),r.ok);assert.equal(r.complete.length,n);
        assert.equal(r.extra.length,r.first.length);
        assert.ok(r.hidden.every(x=>r.extra.includes(x)));
        assert.ok(r.extra.every(x=>!t.targets.includes(x)));
        assert.ok(r.complete.every((v,k)=>v===0?r.miss.includes(t.targets[k]):(v>=51&&v<=1500)));
        assert.ok(r.first.every(v=>v>=51&&v<=1500));
        assert.equal(r.both,n-r.miss.length);
        assert.equal(cond==='off',r.tx===0);
        const drive=t.parts.flatMap(k=>c.local[k].weights[j]).reduce((a,[pad,w])=>a+Math.abs(w),0);
        assert.ok(Math.abs(t.drive[j]-drive)<1e-6);
        const row=lines[pos++].split(',');
        assert.equal(Number(row[13]),t.drive[j]);
        row[13]=t.drive[j];
        assert.equal(row.join(','),[c.name,c.seed,i+1,t.mask,cond,j?'local':'sum',n,n-r.miss.length,r.miss.length,r.extra.length,r.hidden.length,r.both,+r.ok,t.drive[j],r.tx,t.targets.join(' '),r.miss.join(' '),r.extra.join(' '),t.lost.join(' '),t.changed.join(' ')].join(','));
      }
    }
  }
});
test('Transfer is incomplete despite every isolated local state passing',()=>{
  const {stats,exact,requested,repaired,lost}=totals(trials,'fine');
  assert.equal(requested,1065);
  assert.deepEqual(exact,[36,79]);
  assert.equal(repaired,43);assert.equal(lost,0);
  assert.deepEqual(stats.map(s=>[s.missed,s.extras]),[[37,95],[7,6]]);
  assert.deepEqual(study.cultures.map(c=>totals(c.trials,'fine').exact),[[5,22],[25,28],[6,29]]);
  assert.equal(study.cultures.flatMap(c=>c.trials.map(t=>t.parts.every(k=>ok(c.local[k].before))===t.fine[0].ok)).filter(Boolean).length,86);
});
test('Reduced examples retain a target and record the grid disagreement',()=>{
  for(const c of study.cultures){
    const w=c.witness;
    assert.equal(w.index,c.trials.findIndex(t=>!t.fine[1].ok)+1);
    assert.ok(c.local[w.own].ids.includes(w.cell));
    assert.ok(ok(c.local[w.own].after));
    for(const rec of Object.values(w.tests)){
      assert.equal(rec.checked,rec.parts.length);
      assert.deepEqual(rec.triggered,rec.parts.filter(p=>p.miss.includes(w.cell)).map(p=>p.tag));
    }
    assert.ok(w['reduced-off'][1].miss.includes(w.cell));
    assert.ok(w['reduced-off'][0].ok);
    assert.ok(w['reduced-grid'].every(ok));
  }
});
test('Geometry upper bounds keep all original targets in the counts',()=>{
  const {groups,stretch}=study.geometry;
  assert.equal(groups.fine.under50,254);
  assert.equal(groups.twentyFour.lost,17);
  assert.equal(groups.eight.maskCeiling,256);
  assert.equal(stretch.blocked,86);
  assert.equal(study.cultures.flatMap(c=>c.distance).filter(x=>x<50).length,72);
  assert.equal(trials.filter(t=>t.lost.length).length,86);
});
test('Regression gates preserve the matched-grid and synapse comparisons',()=>{
  assert.deepEqual(totals(trials,'coarse').exact,[36,83]);
  assert.deepEqual([0,1].map(i=>trials.filter(t=>t.fine[i].ok&&t.coarse[i].ok).length),[34,79]);
  for(const row of trials)for(const j of [0,1]){
    for(const key of ['extra','miss'])assert.deepEqual(row.fine[j][key],row.off[j][key]);
  }
  const extras=study.cultures[0].trials.filter(t=>t.fine[1].extra.length);
  assert.equal(extras.length,6);
  for(const t of extras){
    assert.ok(t.parts.includes('s6b5'));
    assert.deepEqual(t.fine[1].extra,[4795]);
  }
});
test('The targeted challenge uses fresh combinations and scales just shank seven',()=>{
  const d=study.challenge;
  const ids=study.cultures[0].ids;
  assert.equal(new Set(d.rows.map(r=>r.mask)).size,16);
  for(const r of d.rows){
    assert.ok(!study.masks.includes(r.mask));
    assert.ok(!('x'+r.mask in reach.cultures[0].stretch));
    assert.deepEqual(ids.filter((x,i)=>r.mask>>i&1),r.targets);
    assert.deepEqual(ids.filter((x,i)=>i%8===6&&(r.mask>>i&1)),[2753,5439]);
    assert.equal(r.command[0].length,r.command[1].length);
    for(const [i,[p,v]] of r.command[0].entries()){
      const [pad,q]=r.command[1][i];
      assert.equal(pad,p);
      assert.ok(Math.abs(q-v*((p>>5) === 6 ? .95 : 1))<1e-7);
    }
    for(const key of ['fine','coarse'])for(const z of r[key])assert.equal(z.ok,ok(z));
  }
});
test('Focused challenge counts stay distinct from unconditioned commands',()=>{
  const rows=study.challenge.rows;
  for(const [model,exact,extras,events] of [['fine',[7,14],[9,2],[8,1]],['coarse',[4,13],[13,4],[11,2]]]){
    const bySetting=f=>[0,1].map(i=>rows.reduce((n,r)=>n+f(r[model][i]),0));
    assert.deepEqual(bySetting(r=>+r.ok),exact);
    assert.deepEqual(bySetting(r=>r.extra.length),extras);
    assert.deepEqual(bySetting(r=>+r.extra.includes(4795)),events);
    assert.deepEqual(bySetting(r=>r.miss.length),[0,0]);
  }
  assert.deepEqual([0,1].map(i=>rows.filter(r=>r.fine[i].ok&&r.coarse[i].ok).length),[4,13]);
});
