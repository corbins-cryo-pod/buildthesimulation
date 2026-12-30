import {readFileSync}from 'node:fs';import {createHash}from 'node:crypto';
import * as solver from '../../../public/equipment/10-07/solver.mjs';
import {createModel}from '../../../public/equipment-prototypes/10-07/current/state.mjs';import {FIXTURES,ORIGINAL}from '../../../public/equipment-prototypes/10-07/current/identity.mjs';
const base=new URL('../../../public/',import.meta.url);const raw=Object.fromEntries(['archive','reference','verification','interactions'].map(k=>[k,readFileSync(new URL(ORIGINAL[k].path.slice(1),base),'utf8')]));const model=createModel({solver,raw,...Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)]))});
const f=id=>({type:'fixture',id}),a=FIXTURES[0],b=FIXTURES[1],z=FIXTURES[2],zero=FIXTURES[3],cap=Array.from({length:158},()=>({type:'caseNext'}));
const cases={empty:[],rotated:[f(a)],positive:[f(b)],negative:[f(z)],zero:[f(zero)],sequence:[f(a),f(b),f(z),f(zero)],home:[f(a),{type:'home'}],back:[f(z),{type:'casePrevious'}],held:[f(b),{type:'lost'}],recovered:[f(z),{type:'lost'},{type:'recover'}],cap,capHeld:[...cap,{type:'lost'}],capTerminal:[...cap,{type:'lost'},{type:'recover'}]};
const out=Object.fromEntries(Object.entries(cases).map(([name,events])=>{const raw=model.serialize(events),record=model.parse(raw);return [name,{raw,sha256:createHash('sha256').update(raw).digest('hex'),snapshot:record.snapshot,originalDiagnostic:model.inspect(record.snapshot).originalDiagnostic}]}));
process.stdout.write(JSON.stringify(out)+'\n');
