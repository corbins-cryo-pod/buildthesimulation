import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/09-03/solver.mjs';
import {ORIGINAL,FIXTURES,CURSORS,LIMIT} from '../../../public/equipment-prototypes/09-03/current/identity.mjs';
import {createModel} from '../../../public/equipment-prototypes/09-03/current/state.mjs';
const keys=['archive','waveform','reference','verification','interactions','geometryEvidence'],raw=Object.fromEntries(keys.map(k=>[k,readFileSync(new URL('../../../public'+ORIGINAL[k].path,import.meta.url),'utf8')])),model=createModel({solver,raw,...Object.fromEntries(keys.map(k=>[k,JSON.parse(raw[k])]))}),sha=x=>createHash('sha256').update(x).digest('hex'),rows=[];
function add(id,events){const raw=model.serialize(events),r=model.parse(raw);assert.equal(model.serialize(r.events),raw);rows.push({id,raw,sha256:sha(raw)})}
for(const id of FIXTURES){const a=id===FIXTURES[0]?[]:[{type:'fixture',id}];for(const point of (['disconnected','invalid'].includes(id)?[0]:CURSORS))add(id+'-'+point,[...a,...(point?[{type:'seek',point}]:[])])}
add('combined',[{type:'seek',point:10},{type:'caseNext'},{type:'next'},{type:'fixture',id:'reverse'},{type:'seek',point:10},{type:'previous'}]);
add('held',[{type:'fixture',id:'invalid'},{type:'lost'}]);add('cap-terminal',[...Array.from({length:LIMIT.events-2},()=>({type:'caseNext'})),{type:'lost'},{type:'recover'}]);
if(process.argv[2]){const candidate=JSON.parse(readFileSync(process.argv[2],'utf8'));assert.deepEqual(candidate,rows);for(const row of candidate){assert.equal(model.serialize(model.parse(row.raw).events),row.raw);assert.equal(sha(row.raw),row.sha256)}console.log('Accepted '+candidate.length+' exact canonical histories.')}else process.stdout.write(JSON.stringify(rows)+'\n');
