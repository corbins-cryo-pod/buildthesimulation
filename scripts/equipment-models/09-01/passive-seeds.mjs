import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {appendRaw,blankRaw,parseRaw,encodeUnits,LIMIT,projectResult} from '../../../public/equipment/09-01/passive-session.mjs';
import * as solver from '../../../public/equipment/09-01/solver.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),e=(action,value=null)=>({action,value}),run=(...events)=>events.reduce((raw,x)=>appendRaw(raw,x),null);
const units=[65,0,13,10,55296,55357,56832,56320,90],marker={encoding:'UTF16LE-code-units',units};
const rec=raw=>({raw,sha256:raw===null?null:sha(raw),utf16LE:raw===null?null:Buffer.from(encodeUnits(raw)).toString('base64'),state:parseRaw(raw).state});
const A=run(e('lead:WE')),B=run(e('lead:WE'),e('lead:WE')),C=run(e('connector')),parallel=run(e('run')),capacitor=run(e('profile','capacitor'),e('run')),overload=run(e('profile','overload'),e('run')),blocked=run(e('lead:RE'),e('run'));
let cap127=null;for(let i=0;i<LIMIT-1;i++)cap127=appendRaw(cap127,e('power'));const cap128=appendRaw(cap127,e('park'));
const records={blank:rec(blankRaw()),A:rec(A),B:rec(B),C:rec(C),parallel:rec(parallel),capacitor:rec(capacitor),overload:rec(overload),blocked:rec(blocked),cap127:rec(cap127),cap128:rec(cap128)};
if(process.argv[2]==='--verify'){
 const rows=JSON.parse(readFileSync(process.argv[3],'utf8'));assert.ok(Array.isArray(rows)&&rows.length>0);
 const out=rows.map(row=>{
  assert.equal(typeof row.name,'string');
  if(row.kind==='corrupt'){assert.equal(row.raw,null);assert.deepEqual(row.rawMalformed,marker);return {name:row.name,kind:'corrupt',marker,utf16SHA256:sha(encodeUnits(String.fromCharCode(...units)))}}
  assert.equal(row.kind,'canonical');assert.ok(!Object.hasOwn(row,'rawMalformed'));assert.ok(row.raw===null||typeof row.raw==='string');return {name:row.name,kind:'canonical',...rec(row.raw)};
 });
 console.log(JSON.stringify(out,null,2));
}else if(process.argv[2]==='--nominal'){
 // Runtime mathematical outputs only; not canonical storage or physical data.
 console.log(JSON.stringify({scope:'Original ideal simulated solver outputs, nonauthoritative runtime reports',reports:Object.fromEntries(['parallel','capacitor','overload'].map(k=>[k,projectResult(solver,records[k].state)]))},null,2));
}else console.log(JSON.stringify({records,corrupt:marker,corruptUTF16SHA256:sha(encodeUnits(String.fromCharCode(...units)))},null,2));
