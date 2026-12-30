import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as solver from '../../../public/equipment/10-13/solver.mjs';
import {appendRaw,blankRaw,parseRaw,encodeUnits,LIMIT,projectResult,SOURCES} from '../../../public/equipment/10-13/passive-session.mjs';
const source=k=>readFileSync(new URL('../../../public'+SOURCES[k].path,import.meta.url));
const archive=JSON.parse(source('fixture').toString()),map=solver.parseMap(source('map').toString());
const sha=b=>createHash('sha256').update(b).digest('hex'),e=(action,value=null)=>({action,value}),run=(...events)=>events.reduce(appendRaw,null);
const rec=raw=>({raw,sha256:raw===null?null:sha(raw),utf16LE:raw===null?null:Buffer.from(encodeUnits(raw)).toString('base64'),state:parseRaw(raw).state});
const malformed={encoding:'UTF16LE-code-units',units:[65,0,13,10,55296,55357,56832,56320,90]};
let cap127=null;for(let i=0;i<LIMIT-1;i++)cap127=appendRaw(cap127,e('site',i));const cap128=appendRaw(cap127,e('seal'));
const records={blank:rec(blankRaw()),site0:rec(run(e('site',0))),site959:rec(run(e('site',959))),bank1:rec(run(e('bank',1))),bank2:rec(run(e('channel',383),e('bank',2))),shift:rec(run(e('shift',2000))),defaultReplay:rec(run(e('run'))),highReplay:rec(run(e('site',959),e('shift',-5000),e('run'))),repeat:rec(run(e('run'),e('run'))),sealed:rec(run(e('run'),e('seal'))),cap127:rec(cap127),cap128:rec(cap128)};
if(process.argv[2]==='--verify'){const rows=JSON.parse(readFileSync(process.argv[3],'utf8'));assert.ok(Array.isArray(rows)&&rows.length>0);console.log(JSON.stringify(rows.map(row=>{if(row.kind==='corrupt'){assert.equal(row.raw,null);assert.deepEqual(row.rawMalformed,malformed);return {name:row.name,kind:'corrupt',marker:malformed,utf16SHA256:sha(encodeUnits(String.fromCharCode(...malformed.units)))}}assert.equal(row.kind,'canonical');assert.ok(!Object.hasOwn(row,'rawMalformed'));return{name:row.name,kind:'canonical',...rec(row.raw)}}),null,2));}
else if(process.argv[2]==='--nominal')console.log(JSON.stringify({scope:'Original fixed mathematical synthetic archive; nonauthoritative runtime outputs, no measured data',reports:Object.fromEntries(['defaultReplay','highReplay','repeat','sealed'].map(k=>[k,projectResult(solver,map,records[k].state,archive)]))},null,2));
else console.log(JSON.stringify({records,malformed,malformedUTF16SHA256:sha(encodeUnits(String.fromCharCode(...malformed.units)))},null,2));
