import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {auditSplit,calibrate,choose,evaluate,gains,loss,pairedInterval} from '../src/lib/crystal-palace/fields/verification/calibration.js';
import {firstResponse,hypotheses} from '../scripts/selectivity-phase2/replay.mjs';

const splitRaw=readFileSync('scripts/selectivity-phase2/split.json');
const plan=JSON.parse(splitRaw);
const sweep=(obs=2,idx=4)=>({valid:true,sweep:1,holdingPa:-10,incrementPa:200,durationMs:3,
  biasStatus:'reported',observedMs:obs,uncorrectedMs:obs,predictedMs:gains.map((_,i)=>i===idx?2:null)});
function fixture(){
  return [plan.sameCell,...plan.development].map((r,i)=>({...r,sweeps:[sweep(2,i===1?0:4)]}));
}
test('locked source, excluded donors and ordered assignment remain intact',()=>{
  assert.equal(createHash('sha256').update(splitRaw).digest('hex'),'3a3e12e23664ed3902dc83132dd45c281ff9718f3449d678842e7869869b8679');
  const names=[...plan.development.map(r=>r.donor),...plan.reservedDonors];
  const ranks=names.map(i=>createHash('sha256').update('bts-phase2-v1/'+i).digest('hex'));
  assert.deepEqual(ranks,ranks.slice().sort());
  const rows=fixture();auditSplit(plan,rows);
  for(const donor of [plan.reservedDonors[1],plan.sameCell.donor,rows[2].donor]){
    const p=structuredClone(plan);p.development[0].donor=donor;
    assert.throws(()=>auditSplit(p,rows));
  }
  const bad=fixture();bad[1].sweeps.push(sweep());
  assert.throws(()=>auditSplit(plan,bad));
});
test('held donor cannot choose its fit and the source never enters cross-validation',()=>{
  const rows=fixture(),x=calibrate(plan,rows);
  rows[0].sweeps=[sweep(null)];rows[1].sweeps=[sweep(null,1)];
  const y=calibrate(plan,rows);
  assert.equal(x.folds.length,9);
  assert.deepEqual(x.folds[0].scores,y.folds[0].scores);
  for(const f of x.folds){
    assert.equal(f.trainedOn.length,8);
    assert(!f.trainedOn.includes(f.donor)&&!f.trainedOn.includes(plan.sameCell.donor));
  }
});
test('donor averaging is invariant to duplicating all trials within a donor',()=>{
  const a={donor:1,sweeps:[sweep(2,3)]}, b={donor:2,sweeps:[sweep(2,5)]};
  const first=choose([a,b]);b.sweeps=Array.from({length:12},()=>sweep(2,5));
  assert.deepEqual(choose([a,b]),first);
  assert.equal(first.index,3);
  assert.equal(choose([{donor:3,sweeps:[{...sweep(),predictedMs:gains.map(()=>null)}]}]).index,4);
});
test('silence, individual errors, paired timing and missing values are different states',()=>{
  assert.equal(loss(null,null),0);assert.equal(loss(1,null),1);assert.equal(loss(null,1),1);
  assert.equal(loss(2,4),.4);assert.equal(loss(2,12),1);
  assert.throws(()=>loss(2,20));assert.throws(()=>loss(undefined,null));
  assert.throws(()=>evaluate([{...sweep(),predictedMs:[null]}],4));
  assert.throws(()=>evaluate([{...sweep(),predictedMs:gains.map(()=>NaN)}],4));
  assert.deepEqual(evaluate([sweep(1),sweep(3,3),sweep(null,4),sweep(null,1)],4),
    {n:4,hit:1,miss:1,extra:1,quiet:1,loss:.55,maeMs:1,pairedWithin5:1});
  const {maeMs}=evaluate([sweep(null,1)],4);assert.equal(maeMs,null);
});
test('unknown holding bias cannot be converted to a zero in primary analysis',()=>{
  const r=fixture();r[1].sweeps[0].holdingPa=null;assert.throws(()=>auditSplit(plan,r));
  const absent={valid:false,reason:'Holding current absent',biasStatus:'absent',holdingPa:null,eventsMs:[]};
  assert.deepEqual(hypotheses(absent),[{mode:'zero',holdingPa:0}]);
  assert.deepEqual(hypotheses({...absent,biasStatus:'unit conflict',biasAsStored:2.41}),
    [{mode:'zero',holdingPa:0},{mode:'assumePa',holdingPa:2.41}]);
  r[1].sweeps=[{...sweep(),...absent}];assert.equal(calibrate(plan,r).folds.length,8);
  assert.equal(hypotheses({...absent,reason:'bad voltage'}).length,0);
  assert.throws(()=>evaluate(r[1].sweeps,4));
});
test('event starts in the locked half-open interval, reaches zero, then recovers strictly below −40',()=>{
  const v=new Float64Array(1501).fill(-70),detect=()=>firstResponse(v,.02);
  v[50]=v[100]=-25;v[101]=1;assert.equal(detect(),2);
  v.fill(-40,51,100);assert.equal(detect(),1);
  v.fill(-70);v[50]=-25;v.fill(-20,51,200);v[200]=0;assert.equal(detect(),1);
  v[200]=-1;v[201]=5;assert.equal(detect(),null);
  v.fill(-70);v[50]=1;v.fill(-40,51);assert.equal(detect(),null);
  v.fill(-70);v[1000]=-25;v[1001]=1;assert.equal(detect(),null);
  const boundary=new Float64Array(1502).fill(-70);boundary[1]=-25;boundary[2]=1;
  assert.equal(firstResponse(boundary,.02,1),0);
  assert.throws(()=>firstResponse(v.slice(1),.02));
});
test('paired uncertainty remains reproducible and donor-level',()=>{
  assert.deepEqual(pairedInterval([.125,.125,.125]),{change:.125,low:.125,high:.125,seed:601927090,repeats:10000});
  const r=[.2,-.6,.3];assert.deepEqual(pairedInterval(r),pairedInterval(r));assert.throws(()=>pairedInterval([1]));
});
