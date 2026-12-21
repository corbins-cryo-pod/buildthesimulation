import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {compareClamp,difference} from '../scripts/selectivity-phase2/compare-clamp.mjs';

const raw=readFileSync(new URL('../scripts/selectivity-phase2/commands.json',import.meta.url));
const commands=JSON.parse(raw).commands;
const pack=data=>gzipSync(JSON.stringify(data));
function fixture(){
  const rows=[.005,.00125].flatMap(dtMs=>commands.map(c=>({...c,dtMs,baselineMv:-70,
    predictedMs:dtMs===.005?2.5:2.3,somaMv:Array(1201).fill(-70)})));
  return {schema:'bts.intracellular-native/1',model:'allen-human-601927090/1',meshUm:10,
    temperatureC:34,assetSha256:'457fe99ff57078c906244322f80468f36e1a05cd8d30cc7fdb5d6913d8f4a4de',
    neuronVersion:'9.0.1',initialMv:-80,settleMs:100,preMs:20,stepMs:3,postMs:27,sampleMs:.025,
    eventWindowMs:[0,20],gain:1,commandsSha256:createHash('sha256').update(raw).digest('hex'),
    timeMs:Array.from({length:1201},(_,i)=>i*.025),rows};
}

test('commands match by identity across order changes, with separate time screens',()=>{
  const n=fixture(),j=fixture();
  j.rows.reverse();
  const c=compareClamp(raw,pack(j),pack(n));
  assert.equal(c.rows.length,24);
  assert.equal(c.summary.crossSolver.passed,24);
  assert.equal(c.summary.refinement.neuron.passed,0);
  assert.equal(c.summary.refinement.js.passed,0);
  assert.equal(c.summary.refinement.jsToFineNeuron.passed,0);
  assert.equal(c.refinement.neuron[0].id,commands[0].id);
});

test('silence, missed events, inclusive limits and worst sample',()=>{
  const a={predictedMs:null,somaMv:[0,0]}, b={predictedMs:null,somaMv:[1,1]};
  assert.equal(difference(a,b).pass,true);
  b.predictedMs=2.1;
  assert.equal(difference(a,b).pass,false);
  assert.equal(difference(a,b).timingErrorMs,null);
  a.predictedMs=2;
  assert.equal(difference(a,b).pass,true);
  b.predictedMs=2.101;
  assert.equal(difference(a,b).pass,false);
  b.predictedMs=2;
  a.somaMv=Array(1201).fill(0);
  b.somaMv=[...a.somaMv];
  b.somaMv[600]=5.001;
  assert.equal(difference(a,b).pass,false);
  b.somaMv[600]=5;
  assert.equal(difference(a,b).pass,true);
});

test('incomplete waveform, changed clock, gain, duplicate and unknown outcome fail closed',()=>{
  const n=pack(fixture());
  for(const mutate of [
    x=>x.rows[0].somaMv.pop(), x=>x.timeMs[100]+=.001, x=>x.gain=.875,
    x=>x.rows[0]=x.rows[1], x=>delete x.rows[0].predictedMs, x=>x.rows[0].incrementPa+=1
  ]){
    const r=fixture();mutate(r);
    assert.throws(()=>compareClamp(raw,n,pack(r)));
  }
});
