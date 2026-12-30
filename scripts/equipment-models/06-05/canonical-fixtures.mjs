// Rebuild finite teaching canonical histories independently in either pinned Node engine.
// No browser/medical/device operation or manufacturing model.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as rectangle from '../../../public/equipment/06-05/rectangle.mjs';
import {ORIGINAL,verifyBytes} from '../../../public/equipment-prototypes/06-05/current/identity.mjs';
import {createModel} from '../../../public/equipment-prototypes/06-05/current/state.mjs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(new URL('../../../public'+p,import.meta.url)),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
for(const q of Object.values(ORIGINAL))await verifyBytes(ab(read(q.path)),q);
const raw={example:read(ORIGINAL.example.path).toString(),sourceManifest:read(ORIGINAL.sourceManifest.path).toString()},model=createModel({rectangle,raw,...Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)]))});
const rect={type:'rectangleNext'},orient={type:'orientationNext'},frame={type:'frame',degrees:90},lost={type:'lost'},recover={type:'recover'};
const cases={initial:[],rectMiddle:[rect],rectWide:[rect,rect],aligned:[orient],mixed:[orient,orient],rotatedMixed:[orient,orient,frame],permutedMixed:[orient,orient,{type:'seed',seed:47}],combined:[rect,orient,rect,orient,{type:'seed',seed:29},frame],held:[rect,orient,lost],terminal:[rect,orient,lost,recover,frame],cap:[...Array.from({length:158},()=>rect),lost,recover]};
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex'),out={schema:'bts.06-05.portable-teaching-fixtures.v1',cases:Object.fromEntries(Object.entries(cases).map(([k,events])=>{const raw=model.serialize(events),rec=model.parse(raw),report=model.inspect(rec.snapshot);return[k,{raw,sha256:sha(raw),rectangle:report.rectangle,orientation:{distribution:report.orientation.distribution,seed:report.orientation.seed,frame:report.orientation.frameDegrees,order:report.orientation.axialOrder,C:report.orientation.CNumerator,S:report.orientation.SNumerator,bins:report.orientation.bins,lines:report.orientation.lines},physical:false,measured:false,manufactured:false,deviceConnection:false}]}))};
if(process.argv[2]){const incoming=JSON.parse(readFileSync(process.argv[2],'utf8'));if(incoming.schema===out.schema)assert.deepEqual(incoming,out);else{assert.ok(Array.isArray(incoming.actualRaws)&&incoming.actualRaws.length>0);for(const r of incoming.actualRaws){assert.equal(sha(r.raw),r.sha256);assert.equal(model.serialize(model.parse(r.raw).events),r.raw)}}}
process.stdout.write(JSON.stringify(out,null,2)+'\n');
