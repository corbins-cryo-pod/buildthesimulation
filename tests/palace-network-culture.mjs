import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groups,decodeRun,score,collisions,design,observed} from '../public/models/cortex/validation/culture/network-data.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/models/cortex/validation/culture/'+name+'.json',import.meta.url)));
const old=load('steering').runs.filter(r=>r.seed>8000);
const paired=load('network').map(decodeRun);
const data=[...paired,...load('network-coverage').map(decodeRun)];
const coverage=groups.map(id=>data.find(r=>r.seed===id));
const index=s=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'.indexOf(s);
function ids(x){
  let i=-1,p=1;const wanted=[];
  for(const c of x){
    const k=index(c);
    i+=p*(k&31);
    if(k<32){wanted.push(++i);p=1;}else p*=32;
  }
  return wanted;
}
test('paired replays retain earlier unrestricted masks and the saved straight model',()=>{
  assert.equal(paired.length,8);
  for(const r of paired){
    const prior=old.find(a=>a.seed===r.seed);
    const check=r.summary.straight[500];
    assert.deepEqual(Array.from(r.wanted,(v,i)=>v?i:-1).filter(i=>i>=0),ids(prior.targets));
    assert.deepEqual([check.full_hits,check.full_extras],prior.tests.steered.scores.nominal.slice(0,2));
    assert.equal(check.different_from_prior_full_at_5ms,0);
  }
});
test('all 17 records reconstruct raw solver totals at both cutoff times',()=>{
  assert.equal(data.length,17);assert.equal(new Set(data.map(r=>r.seed)).size,17);
  for(const run of data)for(const on of [0,1])for(const cut of [500,1500]){
    const expected=run.summary[on?'network':'ais'][cut];
    for(const rule of ['full','soma','strict']){
      const r=score([run],on,rule,cut);
      assert.equal(r.n,1000);
      assert.equal(r.fired,expected[(rule==='strict'?'all':rule)+'_hits']);
      assert.equal(r.wrong,expected[(rule==='strict'?'any':rule)+'_extras']);
      if(on&&rule!=='strict'){
        let gained=0,lost=0;
        for(let i=0;i<10000;i++)if(!run.wanted[i]){
          const off=observed(run,i,0,rule,cut);
          gained+=Number(!off&&r.extras[i]);
          lost+=Number(off&&!r.extras[i]);
        }
        assert.equal(gained,expected[rule+'_gained_extras']);
        assert.equal(lost,expected[rule+'_lost_extras']);
      }
    }
  }
});
test('every spaced cell has one opportunity to hit and nine off-cue tests',()=>{
  assert.equal(collisions(coverage).pairs,4995000);
  for(const on of [0,1])for(const cut of [0,500,1500]){
    const full=score(coverage,on,'full',cut),strict=score(coverage,on,'strict',cut);
    assert.equal(full.n,10000);
    assert.equal(full.pass+full.both,full.fired);
    assert.ok(strict.pass<=full.pass);
    assert.ok(strict.wrong>=full.wrong);
    assert.ok(full.extras.every(n=>n<=9));
    if(!cut)assert.equal(full.pass+full.wrong,0);
  }
  assert.throws(()=>score([coverage[0],coverage[0]],0,'full',500),/Overlapping/);
});
test('proposed assignments preserve round 1 and separate every pair within four balanced rounds',()=>{
  const schedule=design(coverage);
  const signatures=new Set(),counts=Array.from({length:4},()=>new Array(10).fill(0));
  for(let i=0;i<10000;i++){
    const row=schedule.slice(i*4,i*4+4);
    assert.equal(coverage[row[0]-1].wanted[i],1);
    row.forEach((n,j)=>counts[j][n-1]++);
    signatures.add(row.join('/'));
  }
  assert.equal(signatures.size,10000);
  for(const round of counts)assert.deepEqual(round,Array(10).fill(1000));
});
