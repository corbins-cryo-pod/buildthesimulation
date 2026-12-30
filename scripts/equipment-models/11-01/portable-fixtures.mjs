import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';
import {createHash}from 'node:crypto';
import * as solver from '../../../public/equipment/11-01/solver.mjs';
import {createCodec,SOURCES,LIMIT}from '../../../public/equipment/11-01/passive-session.mjs';
const file=k=>JSON.parse(readFileSync(new URL('../../../public'+SOURCES[k].path,import.meta.url)));
const codec=createCodec(solver,file('archive'),file('example')),sha=b=>createHash('sha256').update(b).digest('hex');
const event=(action,value=null)=>({action,value});
const build=events=>events.reduce((r,e)=>codec.appendRaw(r,e),null);
const cases={reference:codec.blankRaw(),double:build([event('next')]),empty:build([event('next'),event('next')]),reciprocal:build([event('next'),event('next'),event('next')]),selectDouble:build([event('select',1)]),selectEmpty:build([event('select',2)]),explicitReference:build([event('select',0)]),repeat:build([event('select',2),event('select',2)]),reset:build([event('select',2),event('reset')]),sealed:build([event('select',2),event('seal')]),cap:build(Array.from({length:LIMIT-1},()=>event('next')))};
cases.capSealed=codec.appendRaw(cases.cap,event('seal'));
for(const [k,r]of Object.entries(cases)){const p=codec.parseRaw(r);assert.equal(p.raw,r);cases[k]={raw:r,sha256:sha(r),checkpoint:p.state,originalReport:codec.report(p.state)};}
console.log(JSON.stringify(cases));
