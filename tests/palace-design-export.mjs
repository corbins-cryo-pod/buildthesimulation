import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {designCsv} from '../src/lib/crystal-palace/validation/design-view.js';
import {recipeFor} from '../src/lib/crystal-palace/validation/design.js';
import {release} from '../src/lib/crystal-palace/validation/device.js';

const study=JSON.parse(readFileSync('public/models/cortex/validation/design.json'));
test('ranking CSV preserves command peaks, offset values and blanks for designs without offset tests',()=>{
  const [head,...rows]=designCsv(study).trim().split('\n').map(line=>line.split(','));
  assert.equal(rows.length,study.rows.length);
  assert.equal(head.length,new Set(head).size);
  rows.forEach((columns,i)=>{
    const source=study.rows[i];
    assert.equal(columns.length,head.length);
    const row=Object.fromEntries(head.map((field,j)=>[field,columns[j]]));
    assert.equal(row.id,source.id);
    assert.equal(+row.nominal_rank,source.rank);
    assert.equal(row.limiting_AB,source.command);
    assert.equal(+row.margin_mV,source.margin);
    assert.equal(row.worst_mV,source.margins?String(source.worst):'');
    assert.equal(row.x_minus5_mV,source.margins?String(source.margins[1]):'');
    assert.equal(row.y_plus5_mV,source.margins?String(source.margins[4]):'');
    assert.deepEqual(columns.slice(-9).map(Number),source.peaks.slice(1).flat());
  });
});

test('selected mask round trips through the fabrication gates independently of placement and steering',()=>{
  const original=structuredClone(study);
  const r=study.rows.find(row=>row.id===study.bestId);
  const recipe=recipeFor(study,r);
  const {sites,config}=release(JSON.parse(JSON.stringify(recipe)));
  assert.equal(config.pitchUm,r.pitch);
  assert.equal(config.openingDiameterUm,r.opening);
  assert.deepEqual(sites.map(site=>site.exposedAreaUm2),r.areas);
  assert.deepEqual(recipeFor(study,{...r,x:0,y:0,mode:'single'}),recipe);
  assert.deepEqual(study,original);
});

test('a single nominal threshold pooled across all commands fails even for the positive center leader',()=>{
  const scores=study.rows.map(({id,peaks:[,a,b,both]})=>{
    const weak=Math.min(a[0],b[1],both[0],both[1]);
    const spill=Math.max(a[1],a[2],b[0],b[2],both[2]);
    return {id,margin:weak-spill};
  });
  assert.ok(scores.every(s=>s.margin<0));
  const leader=scores.sort((a,b)=>b.margin-a.margin)[0];
  assert.equal(leader.id,'D284');
  assert.equal(leader.margin.toFixed(3),'-1.391');
  assert.equal(scores.find(s=>s.id==='D200').margin.toFixed(3),'-1.830');
});

test('exploratory budget check distinguishes off-target propagation, silence and failed simulation',()=>{
  const {study:path,checksByDesignAndBudget:extra}=JSON.parse(readFileSync('docs/cortex/design-nominal-checks.json'));
  assert.equal(path,'public/models/cortex/validation/design.json');
  assert.deepEqual(extra.map(r=>[r.id,r.drive]),[['D200',20],['D248',40],['D001',40]]);
  for(const r of extra){
    assert.deepEqual([r.dx,r.dt,r.gap,r.specimens],[20,.005,10,study.sources.map(m=>m.id)]);
    assert.deepEqual(r.checks.map(c=>c.pose),[[0,0]]);
    assert.deepEqual(r.commands,['00','10','01','11']);
  }
  for(const {checks:[c]} of extra.slice(0,2)){
    assert.deepEqual(c.soma,Array(4).fill('000'));
    assert.deepEqual(c.path,c.soma);
    assert.deepEqual(c.outside,[0,0,0,0]);
    assert.deepEqual(c.errors,[]);
  }
  const [base]=extra[2].checks;
  assert.deepEqual(base.soma,['000','100','0?0','??!']);
  assert.deepEqual(base.path,['000','100','1?0','1?!']);
  assert.equal(base.direction[2][0],'outward');
  assert.deepEqual(base.outside,[0,0,918,null]);
  assert.equal(base.errors.length,1);
  assert.deepEqual([base.errors[0].command,base.errors[0].cell],['11','C']);
});
