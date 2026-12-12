import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSetup,simulate,MODEL_VERSION} from '../src/lib/crystal-palace/research-model.js';
import {PLACEMENTS, placementRow, summarizeSweep, referenceTemplate, parseReference, compareReference, sweepCsv} from '../src/lib/crystal-palace/research-analysis.js';

const setup=normalizeSetup();
const header=referenceTemplate(setup).split('\r\n')[0];
const sample=(offset,y,angle=0)=>['measurement','cuff','A09',0,1,200,.3,angle,offset,y].join(',');
const csv=(...rows)=>[header,...rows].join('\n');
const row=(offset,target,rival,overlaps=[])=>({offset,target,rival,rivalId:'A10',margin:target-rival,overlaps});

test('Uniform 2 µm grid includes nominal and both limits once',()=>{
  assert.equal(PLACEMENTS.length,21);
  assert.deepEqual(PLACEMENTS.map((n,i)=>n-2*i),Array(21).fill(-20));
  assert.equal(PLACEMENTS[10],0);
  const result=simulate(setup);
  const m=placementRow(result);
  assert.equal(m.target,result.target.score);
  assert.equal(m.rival,Math.max(...result.fibers.filter(f=>f.id!==setup.target).map(f=>f.score)));
  assert.equal(m.margin,m.target-m.rival);
  assert.equal(m.rivalId,result.rival.id);
});

test('A geometric overlap never wins the sweep and ties are deterministic',()=>{
  const samples=[row(-4,7,3),row(4,6,2),row(0,10,0,['A03']),row(16,0,1),row(8,3,3)];
  assert.deepEqual(summarizeSweep(samples),{eligible:4,excluded:1,leads:2,widest:samples[0]});
  assert.deepEqual(summarizeSweep([...samples].reverse()),summarizeSweep(samples));
  assert.equal(summarizeSweep([row(0,1,0,['A02'])]).widest,null);
  assert.equal(summarizeSweep(PLACEMENTS.map(x=>row(x,0,0))).widest.offset,0);
  assert.equal(summarizeSweep(PLACEMENTS.map(x=>row(x,0,0))).leads,0);
});

test('Default axial TIME plane and zero drive are distinguishable from positive leads',()=>{
  const time=PLACEMENTS.map(offset=>placementRow(simulate({design:'intrafascicular',offset,drive:0})));
  const cuff=PLACEMENTS.map(offset=>placementRow(simulate({design:'cuff',offset,drive:0})));
  assert.equal(summarizeSweep(time).excluded,21);
  assert.equal(summarizeSweep(cuff).eligible,21);
  assert.equal(summarizeSweep(cuff).leads,0);
});

test('Template accepts sparse measurements, quoted cells, BOM and scientific notation',()=>{
  const rows=referenceTemplate(setup).split('\r\n');
  assert.equal(rows.length,23);
  assert.throws(()=>parseReference(rows.join('\n')),/at least one/);
  rows[1]=sample(-20,'2e-3').split(',').map(v=>'"'+v+'"').join(',');
  rows[11]=sample(0,'0');
  const ref=parseReference('\uFEFF'+rows.join('\r\n'));
  assert.deepEqual([...ref.points],[[-20,.002],[0,0]]);
  assert.equal(ref.source,'measurement');
});

test('A reference with different settings is never silently compared',()=>{
  const ref=parseReference(csv(sample(0,.8)));
  const rows=[row(0,.7,.4)];
  for(const edit of [{target:'A10'},{design:'microchannel'},{drive:0},{width:201},{conductivity:.31},{opposing:true},{angle:12}]){
    const mismatch={...setup,...edit};
    const comparison=compareReference(mismatch,rows,ref);
    assert.ok(comparison.mismatch.length);
    assert.equal(comparison.pairs.size,0);
    assert.equal(comparison.mae,null);
    assert.equal(comparison.rmse,null);
    assert.doesNotMatch(sweepCsv(mismatch,rows,ref),/measurement/);
  }
  assert.equal(compareReference({...setup,offset:3.1},rows,ref).pairs.size,1);
});

test('Only exact, clear, supplied observations enter paired residuals',()=>{
  const ref=parseReference(csv(sample(-2,1),sample(0,6),sample(2,0),sample(8,100)));
  const rows=[row(-2,0,.2),row(0,8,1),row(2,0,0),row(4,700,1),row(8,500,2,['A03'])];
  const comparison=compareReference(setup,rows,ref);
  assert.deepEqual([...comparison.pairs.keys()],[-2,0,2]);
  assert.equal(comparison.pairs.get(-2).residual,-1);
  assert.equal(comparison.pairs.get(0).residual,2);
  assert.equal(comparison.mae,1);
  assert.equal(comparison.rmse,Math.sqrt(5/3));
  const out=sweepCsv(setup,rows,ref);
  assert.match(out,/measurement,0,0/);
  assert.match(out,/A03,,,/);
  const replay=parseReference(out);
  assert.equal(replay.source,'desk');
  assert.equal(compareReference(setup,rows,replay).rmse,0);
  assert.throws(()=>parseReference(out.replace(MODEL_VERSION,'different-model')),/desk model/);
});

test('Malformed values, missing units and mixed provenance reject the entire file',()=>{
  const valid=sample(0,'1.23');
  for(const line of ['','-2','Infinity','1e999','0x21','=1+2','1_000','NaN','1mV','"1,2"']){
    assert.throws(()=>parseReference(csv(sample(0,line))));
  }
  for(const s of [
    csv(valid,valid),
    csv(valid,sample(2,2).replace('A09','A10')),
    csv(valid,sample(2,2).replace('measurement','simulation')),
    csv(valid.replace('measurement','')),
    csv(valid.replace('measurement','desk')),
    csv(valid.replace('A09','A00')),
    csv(valid.replace('A09','A22')),
    csv(valid.replace('cuff','toString')),
    csv(valid.replace('A09,0','A09,1')),
    csv(valid.replace('measurement','constructor')),
    csv(valid).replace('target_peak_mV','target_peak_uV'),
    csv(valid).replace('width_us','drive_uA'),
    csv(sample(1,0)),csv(sample(24,0)),csv(sample(-24,0)),
    'A'.repeat(32769),
  ]) assert.throws(()=>parseReference(s));
});

test('The nominal cuff example changes the target ranking without changing the computed anatomy',()=>{
  const cases=PLACEMENTS.map(offset=>simulate({...setup,offset}));
  const original=cases.map(placementRow);
  assert.ok(original.every(r=>r.rivalId==='A10' && !r.overlaps.length));
  assert.equal(summarizeSweep(original).leads,0);
  const retargeted=cases.map(r=>{
    // Re-index the same passive solution for A10. Check the largest competition independently.
    const target=r.fibers.find(f=>f.id==='A10');
    const rival=r.fibers.filter(f=>f!==target).sort((a,b)=>b.score-a.score)[0];
    return placementRow({...r,setup:{...r.setup,target:'A10'},target,rival});
  });
  assert.equal(summarizeSweep(retargeted).leads,21);
  const nominal=placementRow(simulate({...setup,target:'A10'}));
  assert.deepEqual(retargeted[10],nominal);
  assert.equal(placementRow(simulate({...setup,drive:0})).rivalId,null);
});

test('Each cuff sweep holds the signed angle fixed in its template, export and comparisons',()=>{
  const fixed={...setup,angle:-32.5};
  const template=referenceTemplate(fixed).trim().split('\r\n');
  const col=template[0].split(',').indexOf('angle_deg');
  assert.ok(col>0);
  assert.ok(template.slice(1).every(line=>line.split(',')[col]==='-32.5'));
  const actual=placementRow(simulate(fixed));
  const replay=parseReference(sweepCsv(fixed,[actual]));
  assert.equal(replay.setup.angle,-32.5);
  assert.equal(compareReference(fixed,[actual],replay).rmse,0);
  const wrongAngle=compareReference({...fixed,angle:32.5},[actual],replay);
  assert.deepEqual(wrongAngle.mismatch,['cuff angle']);
  assert.equal(wrongAngle.pairs.size,0);
  assert.notEqual(actual.target,placementRow(simulate(setup)).target);
  for(const angle of [-180,180])assert.equal(parseReference(csv(sample(0,2,angle))).setup.angle,angle);
  for(const angle of [-181,181,'','NaN'])assert.throws(()=>parseReference(csv(sample(0,1,angle))));
  assert.throws(()=>parseReference(csv(sample(0,1,30),sample(2,2,31))),/one setup/);
  assert.throws(()=>parseReference(csv(sample(0,1,22).replace('cuff','sieve'))),/unsupported/);
});

test('Legacy CSV with no angle column only matches the unrotated setup',()=>{
  const legacy='source,design,target,opposing,drive_uA,width_us,conductivity_S_m,offset_um,target_peak_mV\nmeasurement,cuff,A09,0,1,200,.3,0,1';
  const reference=parseReference(legacy);
  const rows=[row(0,1,.3)];
  assert.equal(reference.setup.angle,0);
  assert.equal(compareReference(setup,rows,reference).mae,0);
  assert.equal(compareReference({...setup,angle:90},rows,reference).pairs.size,0);
  const oldDesk=sweepCsv(setup,rows).trim().split('\r\n').map(line=>line.split(',').filter((_,i)=>i!==7).join(',')).join('\n');
  assert.equal(parseReference(oldDesk).setup.angle,0);
});
