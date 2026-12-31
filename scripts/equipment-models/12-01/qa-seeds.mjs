import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import * as solver from '../../../public/equipment/12-01/solver.mjs';
import {createCodec,SOURCES,LIMIT} from '../../../public/equipment-prototypes/12-01/current/session.mjs';
const json=k=>JSON.parse(readFileSync(new URL('../../../public'+SOURCES[k].path,import.meta.url)));
const codec=createCodec(solver,json('plan'),json('archive'),json('verification'));
const portable=JSON.parse(execFileSync(process.execPath,[new URL('./portable-fixtures.mjs',import.meta.url).pathname],{encoding:'utf8'}));
let reserve=null;for(let i=0;i<LIMIT-1;i++)reserve=codec.appendRaw(reserve,{action:'view',value:null});if(codec.appendRaw(reserve,{action:'seal',value:null})!==portable.records.terminal)throw Error('Exact terminal reserve mismatch');
const report=Object.fromEntries(Object.entries({...portable.records,reserve}).map(([k,v])=>[k,codec.report(codec.parseRaw(v).state)]));
console.log(JSON.stringify({schema:'bts.12-01.qa.ideal-reference.v1',records:{...portable.records,reserve},diagnostics:report,archived:codec.archived()},null,2));
