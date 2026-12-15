import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {score} from '../public/simulations/neuron-selectivity/methods/score.js';
const header='command,A,B,extra\n';
test('Joint excess, missed commands, bystanders and unobserved requests stay separate',()=>{
 const r=score(header+'10,1,0,0\n10,1,0,1\n11,1,1,0\n11,0,0,0');
 assert.deepEqual(r[1],['10',2,1,0,0.5,0.5,0]);
 assert.deepEqual(r[3],['11',2,0.5,0.5,0,0.5,0.25]);
 assert.equal(r[0][5],null);
 assert.throws(()=>score(header+'01,0,1,'));
 assert.throws(()=>score(header+'10,1,2,0'));
});
test('Every published study file is present in manifest order',()=>{
 const root='public/simulations/neuron-selectivity/methods/';
 const files=JSON.parse(readFileSync(root+'manifest.json'));
 assert.equal(new Set(files.map(f=>f.name)).size,97);
 for(const f of files){
  const hash=createHash('sha256');
  let size=0;
  for(const path of f.paths){
   const filename=root+path+(path.endsWith('/')?'index.html':'');
   size+=statSync(filename).size;
   if(process.env.VERIFY_NEURON_ARCHIVE==='1')hash.update(readFileSync(filename));
  }
  assert.equal(size,f.size,f.name);
  if(process.env.VERIFY_NEURON_ARCHIVE==='1')assert.equal(hash.digest('hex'),f.sha256,f.name);
 }
});