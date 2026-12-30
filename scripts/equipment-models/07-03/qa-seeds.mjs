import {readFileSync} from 'node:fs';import{createHash}from'node:crypto';import assert from 'node:assert/strict';
import * as o from '../../../public/equipment/07-03/optics.mjs';
import {appendRaw,blankRaw,parseRaw,encodeUnits,compareFrames,LIMIT} from '../../../public/equipment/07-03/micrometer-session.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'),ev=(action,value=null)=>({action,value}),run=(...events)=>events.reduce((r,e)=>appendRaw(r,e),null);
const units=[65,0,13,10,55296,55357,56832,56320,90],marker={encoding:'UTF16LE-code-units',units};
const rec=raw=>{const {state}=parseRaw(raw),frames=compareFrames(o,state);return{raw,sha256:raw===null?null:hash(raw),utf16LE:raw===null?null:Buffer.from(encodeUnits(raw)).toString('base64'),state,frames:[frames.ten,frames.twenty].filter(Boolean).map(f=>({metadata:f.metadata,pixelSHA256:hash(f.pixels)})),sameInputs:frames.sameInputs}};
const A=run(ev('seat')),B=run(ev('seat'),ev('index')),C=run(ev('seat'),ev('focus',1)),matched=run(ev('seat'),ev('capture'),ev('index'),ev('capture'));
let cap127=A;while(parseRaw(cap127).state.revision<LIMIT-1)cap127=appendRaw(cap127,ev('index'));const cap128=appendRaw(cap127,ev('return'));
const records={blank:rec(blankRaw()),A:rec(A),B:rec(B),C:rec(C),matched:rec(matched),cap127:rec(cap127),cap128:rec(cap128)};
assert.equal(records.matched.frames.length,2);assert.equal(records.matched.sameInputs,true);
for(const f of records.matched.frames)assert.ok(Math.abs(f.metadata.measurement.pitchUm-10)<=f.metadata.pixelSizeUm);
if(process.argv[2]==='--verify'){
 const rows=JSON.parse(readFileSync(process.argv[3],'utf8'));assert.ok(Array.isArray(rows)&&rows.length>0);
 const out=rows.map(row=>{
  assert.equal(typeof row.name,'string');
  if(row.kind==='corrupt'){assert.equal(row.raw,null);assert.deepEqual(row.rawMalformed,marker);return{name:row.name,kind:'corrupt',marker,utf16SHA256:hash(encodeUnits(String.fromCharCode(...units)))}}
  assert.equal(row.kind,'canonical');assert.ok(!Object.hasOwn(row,'rawMalformed'));assert.ok(row.raw===null||typeof row.raw==='string');
  return{name:row.name,kind:'canonical',...rec(row.raw)};
 });
 console.log(JSON.stringify(out,null,2));
}else console.log(JSON.stringify({records,corrupt:marker,corruptUTF16SHA256:hash(encodeUnits(String.fromCharCode(...units)))},null,2));
