import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectConfirmation,scoreConfirmation} from '../src/lib/crystal-palace/fields/verification/confirmation.js';
import template from '../public/simulations/neuron-selectivity/verification/phase-2/confirmation-plan.json' with {type:'json'};

// Synthetic protocol fixtures. These aliases, signatures and thresholds have no
// experimental status and are never used to populate the public study plan.
const hash=n=>n.toString(16).padStart(64,'0');
const time=day=>'2024-03-0'+day+'T00:00:00Z';
const subject=n=>({preparation:'p'+n,donor:'d'+n,site:'s'+n});
const pair=n=>({
  preparation:'p'+n,cells:['target','neighbor-xp','neighbor-xm'],
  active:{id:'a'+n,commandSha256:hash(3),predictedMs:[2,null,null]},
  sham:{id:'s'+n,commandSha256:hash(4),predictedMs:[null,null,null]}
});

function planned(){
  const plan=structuredClone(template);
  const {design:d}=plan;
  Object.assign(d,{inventoryComplete:true,numericalScreenPassed:true,
    splitUtc:time(1),fitStartedUtc:time(2),frozenUtc:time(3),
    modelSha256:hash(1),protocolSha256:hash(2),pairs:[pair(3),pair(4)]});
  Object.assign(d.limits,{minDonors:2,minSites:2,minPairsPerPreparation:1,maxPatternErrorRate:0,
    maxTargetMissRate:0,maxBystanderRate:0,maxShamRate:0,maxTimingErrorMs:.1});
  d.cohorts.exposed.forEach(x=>x.site='test-alias');
  Object.assign(d.cohorts,{fit:[subject(1)],explore:[subject(2)],confirm:[subject(3),subject(4)]});
  return plan;
}

async function fixture(plan=planned()){
  const {digest,issues}=await inspectConfirmation(plan);
  assert.match(digest,/^[a-f0-9]{64}$/,issues.join(' '));
  plan.review={role:'neurophysiologist',approvedUtc:time(4),reference:'synthetic-fixture',digest};
  const observations=plan.design.pairs.flatMap((p,i)=>[p.active,p.sham].map((t,j)=>({
    id:t.id,preparation:p.preparation,cells:[...p.cells],commandSha256:t.commandSha256,
    recordSha256:hash(10+2*i+j),qcPassed:true,firstMs:[...t.predictedMs]
  })));
  const packet={digest,firstAccessUtc:time(5),observations};
  return {plan,packet,observations};
}

test('the public prospective template blocks scoring without consulting any outcomes',async()=>{
  const report=await inspectConfirmation(template);
  assert.equal(report.ready,false);
  assert.equal(report.digest,null);
  assert.deepEqual(report.counts,{exposed:25,fit:0,explore:0,confirm:0,active:0,sham:0});
  assert.equal(new Set(template.design.cohorts.exposed.map(e=>e.donor)).size,21);
  for(const word of ['inventory','Numerical','acquisition site','sham','limits','neurophysiologist'])
    assert.ok(report.issues.some(s=>s.includes(word)),word);
  const neverRead={get observations(){throw Error('Early access');}};
  const result=await scoreConfirmation(template,neverRead);
  assert.equal(result.status,'blocked');
  assert.equal(result.metrics,null);
  assert.equal(result.meetsLimits,false);
});

test('donors, acquisition sites and preparations do not cross any split',async()=>{
  const roles=['exposed','fit','explore','confirm'];
  for(let i=0;i<roles.length;i++)for(let j=i+1;j<roles.length;j++){
    for(const key of ['donor','site','preparation']){
      const p=planned(),c=p.design.cohorts;
      c[roles[j]][0][key]=c[roles[i]][0][key];
      assert.equal((await inspectConfirmation(p)).digest,null,[i,j,key].join('/'));
    }
  }
  // Multiple preparations from one donor at a single site stay together.
  const p=planned(),c=p.design.cohorts;
  c.fit.push({...c.fit[0],preparation:'p1b'});
  assert.ok((await inspectConfirmation(p)).digest);
  c.confirm[1].donor=c.confirm[0].donor;
  assert.equal((await inspectConfirmation(p)).digest,null);
  c.confirm[1].donor='d4';
  c.confirm[1].site=c.confirm[0].site;
  assert.equal((await inspectConfirmation(p)).digest,null);
});

test('metadata are complete, disjoint, numerically checked and fixed before review',async()=>{
  for(const change of [
    d=>d.numericalScreenPassed=false,d=>d.inventoryComplete=false,
    d=>d.cohorts.exposed[0].donor='other',d=>d.cohorts.exposed.pop(),d=>d.cohorts.confirm.push(subject(5)),
    d=>d.cohorts.explore=null,d=>d.cohorts.fit[0].site='unknown',d=>d.cohorts.confirm[0].result=true,
    d=>d.splitUtc=d.fitStartedUtc,d=>d.splitUtc='2024-02-30T00:00:00Z',d=>d.frozenUtc=time(1),
    d=>d.modelSha256='unverified',d=>d.protocolSha256=null,d=>d.outcomes=[],
    d=>d.pairs[0].sham=null,d=>d.pairs[0].active.id='s4',d=>d.pairs[0].sham.predictedMs[0]=1,
    d=>d.pairs[1].sham.commandSha256=hash(3),d=>d.pairs[0].cells[0]='neighbor-xp',
    d=>d.pairs[0].preparation='p1',d=>d.pairs.forEach(p=>p.active.predictedMs[0]=null),
    d=>delete d.pairs[0].active.predictedMs[1],d=>d.pairs[1].active.predictedMs[1]=NaN,
    d=>d.limits.minSites=0,d=>d.limits.minPairsPerPreparation=2,d=>d.limits.maxTimingErrorMs=null,
    d=>d.limits.maxTargetMissRate='0',d=>d.limits.maxBystanderRate=1.2,d=>d.limits.maxShamRate=-1
  ]){
    const p=planned();
    change(p.design);
    assert.equal((await inspectConfirmation(p)).digest,null,String(change));
  }
  for(const x of [null,42,'invalid',{},[],{...template,labels:[]}]){
    assert.equal((await inspectConfirmation(x)).ready,false);
  }
});

test('a dated review covers every prediction, command, sample, limit and protocol in the plan',async()=>{
  const {plan,packet}=await fixture();
  const fresh=await inspectConfirmation(plan);
  assert.equal(fresh.ready,true);
  const reordered={...plan,design:Object.fromEntries(Object.entries(plan.design).reverse())};
  assert.deepEqual(await inspectConfirmation(reordered),fresh);
  const neverRead={...packet,get observations(){throw Error('Opened before approval');}};
  for(const change of [
    p=>p.design.limits.maxShamRate=.1,p=>p.design.modelSha256=hash(11),
    p=>p.design.pairs[0].active.predictedMs[0]=2.1,p=>p.design.pairs[1].cells.reverse(),
    p=>p.design.pairs[0].active.commandSha256=hash(12),p=>p.design.cohorts.fit[0].site='alternate',
    p=>p.review.role='student',p=>p.review.approvedUtc=time(3),p=>p.review.reference=null
  ]){
    const p=structuredClone(plan);
    change(p);
    assert.equal((await scoreConfirmation(p,neverRead)).status,'blocked',String(change));
  }
  for(const invalid of [{digest:hash(0)},{firstAccessUtc:time(4)},{firstAccessUtc:'2099-01-01T00:00:00Z'}]){
    Object.assign(neverRead,invalid);
    assert.equal((await scoreConfirmation(plan,neverRead)).status,'blocked');
    Object.assign(neverRead,{digest:packet.digest,firstAccessUtc:time(5)});
  }
});

test('timing uses matched targets on the original clock and thresholds are inclusive',async()=>{
  const {plan,packet,observations:o}=await fixture();
  o[0].firstMs[0]=2.1;
  const pass=await scoreConfirmation(plan,packet);
  assert.equal(pass.status,'within-limits');
  assert.equal(pass.meetsLimits,true);
  assert.equal(pass.metrics.timed,2);
  assert.equal(pass.byPreparation.p3.active,1);
  o[0].firstMs[0]=2.1001;
  assert.equal((await scoreConfirmation(plan,packet)).status,'outside-limits');
  o[0].firstMs[0]=o[2].firstMs[0]=null;
  const missing=await scoreConfirmation(plan,packet);
  assert.equal(missing.status,'incomplete');
  assert.equal(missing.metrics.maxTimingErrorMs,null);
  assert.equal(missing.metrics.targetMisses,2);
});

test('three-cell prediction errors, commanded target misses, bystanders and shams differ',async()=>{
  const p=planned();
  p.design.pairs[0].active.predictedMs=[null,2,1];
  const {plan,packet,observations:o}=await fixture(p);
  o[1].firstMs[0]=1;
  const {status,metrics:m}=await scoreConfirmation(plan,packet);
  assert.equal(status,'outside-limits');
  assert.equal(m.patternErrors,0); // Correctly predicted a failed command.
  assert.equal(m.active,2);
  assert.equal(m.sham,2);
  assert.equal(m.timed,1);
  assert.equal(m.targetMisses,1);
  assert.equal(m.bystanderResponses,1); // Both neighbors, one affected command.
  assert.equal(m.shamResponses,1);
  assert.deepEqual(m.targetPrediction,{tp:1,tn:1,fp:0,fn:0});
  assert.deepEqual(m.bystanderPrediction,{tp:2,tn:2,fp:0,fn:0});
  assert.deepEqual(m.worstCase,{maxPatternErrorRate:0,maxTargetMissRate:.5,maxBystanderRate:.5,maxShamRate:.5});
});

test('prediction errors include false positive and missed bystanders on active trials',async()=>{
  const p=planned();
  p.design.pairs[0].active.predictedMs=[null,2,null];
  const {plan,packet,observations:o}=await fixture(p);
  o[0].firstMs=[2,null,3];
  o[2].firstMs=[null,null,null];
  const {metrics:m}=await scoreConfirmation(plan,packet);
  assert.equal(m.patternErrors,2);
  assert.deepEqual(m.targetPrediction,{tp:0,tn:0,fp:1,fn:1});
  assert.deepEqual(m.bystanderPrediction,{tp:0,tn:2,fp:1,fn:1});
});

test('missing, duplicated, unpaired or corrupt labels stay in their planned denominators',async()=>{
  const {plan,packet}=await fixture();
  for(const change of [
    o=>o[0].qcPassed=false,o=>o[0].cells.reverse(),o=>o[0].commandSha256=hash(7),o=>o[0].preparation='p4',
    o=>o[0].firstMs[1]=Infinity,o=>o[0].firstMs[1]=-1,o=>delete o[0].firstMs[1],
    o=>o[0].firstMs[0]=12.001,o=>o.push(o[0]),o=>o.shift()
  ]){
    const copy=structuredClone(packet);
    change(copy.observations);
    const {status,metrics:m,unresolved}=await scoreConfirmation(plan,copy);
    assert.equal(status,'incomplete',String(change));
    assert.deepEqual(unresolved,['a3']);
    assert.equal(m.active,2);
    assert.equal(m.unresolvedActive,1);
    assert.equal(m.timed,1);
    assert.equal(m.targetMisses,0);
    assert.equal(m.worstCase.maxTargetMissRate,.5);
    assert.equal(m.worstCase.maxBystanderRate,.5);
  }
  const duplicate=structuredClone(packet);
  duplicate.observations[0].recordSha256=duplicate.observations[1].recordSha256;
  const repeated=await scoreConfirmation(plan,duplicate);
  assert.deepEqual(repeated.unresolved,['a3','s3']);
  assert.equal(repeated.metrics.worstCase.maxShamRate,.5);
  packet.observations.push({id:'unexpected'});
  assert.equal((await scoreConfirmation(plan,packet)).status,'incomplete');
  packet.observations=[];
  const empty=await scoreConfirmation(plan,packet);
  assert.equal(empty.meetsLimits,false);
  assert.equal(empty.unresolved.length,4);
  assert.equal(empty.metrics.worstCase.maxPatternErrorRate,1);
});
