import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=name=>JSON.parse(readFileSync(new URL('../public/models/cortex/validation/culture/'+name+'.json',import.meta.url)));
const study=load('steering'),weights=load('steering-sites'),previous=load('active');
const index=s=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'.indexOf(s);
const decode=s=>{
  const ids=[];
  let last=-1,word=0,shift=0;
  for(const ch of s){
    const v=index(ch);assert.ok(v>=0);
    word|=(v&31)<<shift;
    if(v&32)shift+=5;
    else{last+=1+word;ids.push(last);word=shift=0;}
  }
  assert.equal(shift,0);
  return ids;
};
test('same 1,000 distinct targets across methods, scored over all 10,000 cells',()=>{
  assert.equal(study.runs.length,16);
  const unique=new Set();
  for(const rec of study.runs){
    const ids=new Set(decode(rec.targets));assert.equal(ids.size,1000);unique.add(rec.targets);
    assert.ok([...ids].every(i=>i>=0&&i<10000));
    if(rec.seed<8000)for(const i of ids)assert.equal(index(previous.primary[i*3])%4,3);
    if(rec.seed===7121){
      const packed=previous.patterns.find(p=>p.n===1000).mask;
      for(let i=0;i<10000;i++){
        const label=index(packed[Math.floor(i/3)])>>(i===9999?0:4-2*(i%3))&3;
        assert.equal(ids.has(i),label>=2);
      }
    }
    for(const [method,test] of Object.entries(rec.tests)){
      const [hits,extra,veto]=test.scores.nominal;
      const missed=decode(test.misses),bad=decode(test.extras),warnings=decode(test.warnings);
      assert.equal(missed.length,1000-hits);
      assert.equal(bad.length,extra);assert.equal(warnings.length+extra,veto);
      assert.ok(missed.every(i=>ids.has(i)));
      assert.equal(new Set([...ids,...bad,...warnings]).size,1000+veto);
      assert.ok([...bad,...warnings].every(i=>i<10000));
      if(method!=='distant'){
        assert.ok(test.total<=900);assert.equal(Object.keys(test.scores).length,3);
      }
    }
  }
  assert.equal(unique.size,16);
});
test('radius choice, fixed-command audits and held-out groups remain separate',()=>{
  const loss=new Map();
  for(const [seed,d,hits,,warnings] of study.development){
    assert.ok([7121,7122].includes(seed));
    loss.set(d,(loss.get(d)??0)+1000-hits+warnings);
  }
  assert.equal(loss.get(study.radius),Math.min(...loss.values()));
  assert.equal(study.runs.filter(r=>r.shift).length,8);
  assert.equal(study.runs.filter(r=>r.cohort!=='reference').length,12);
  const audit=study.runs.find(r=>r.seed===7125);
  assert.equal(audit.direct[3],0);
  assert.deepEqual(audit.direct.slice(0,3),audit.tests.steered.scores.nominal.slice(0,3));
  assert.equal(audit.refinement.length,4);
});
test('electrode display is linked to the first unrestricted pattern',()=>{
  const run=study.runs.find(r=>r.seed===8131);
  for(const [method,[s,values]] of Object.entries(weights)){
    const positions=decode(s);
    assert.equal(positions.length,run.tests[method].sites);
    assert.equal(positions.length*2,values.length);
    assert.ok(positions.every(i=>i<80850));
    const drives=positions.map((_,i)=>(64*index(values[2*i])+index(values[2*i+1])-2048)/1000);
    if(method!=='distant'){
      assert.ok(drives.some(v=>v<0));
      assert.ok(drives.every(v=>Math.abs(v)<=1.2));
      assert.ok(Math.abs(drives.reduce((a,b)=>a+b))<=.000501*drives.length);
    }
  }
});
