// Portable canonical replay evidence, separate from live mathematical diagnostics.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/05-04/solver.mjs';
import {PORTABLE_RECEIPTS,SCHEMA,verifyPortableReceipts} from '../../../public/equipment-prototypes/05-04/current/identity.mjs';
import {createModel} from '../../../public/equipment-prototypes/05-04/current/state.mjs';
const req=(v,m)=>{if(!v)throw Error(m)};
const sha=x=>createHash('sha256').update(x).digest('hex'),read=p=>fs.readFileSync(new URL(p,import.meta.url));
const array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const reference=JSON.parse(read('../../../public/equipment/05-04/independent-spectrum.json')),receipts=await verifyPortableReceipts(array(read('../../../public/equipment-prototypes/05-04/current/portable-fit-receipts.json')));
const model=createModel(solver,reference,receipts);
const old=JSON.parse(read('../../../tests/fixtures/equipment-05-04-legacy-v1.json'));
const fixturePath=new URL('../../../tests/fixtures/equipment-05-04-portable-v2.json',import.meta.url);
const act=type=>({type}),power=on=>({type:'power',on}),vacuum=on=>({type:'vacuum',on});
const boot=[act('pick'),act('seat'),power(true),vacuum(true),act('align')];
const index=angle=>[act('park'),...['source','detector'].flatMap(side=>[{type:'pull',side},{type:'index',side,angle},{type:'release',side}]),act('align')];
const full=[...boot,act('acquire'),...index(65),act('acquire'),...index(75),act('acquire')];
const variants=[...['65','70','75','combined'].map(k=>({name:'fit-'+k,events:[...full,k==='combined'?{type:'fit',mode:'combined',angle:null}:{type:'fit',mode:'single',angle:Number(k)}]})),...['combined-session','graphics-held','terminal-session'].map(name=>({name:'actual-history-'+name,events:JSON.parse(old.records.find(x=>x.file===name+'.json').raw).events}))];
const records=variants.map(x=>{const raw=model.serialize(x.events);return {name:x.name,sha256:sha(raw),raw}});
if(process.argv.includes('--write')){
 req(process.version==='v24.24.0','Exact recorded fixture writer runtime required.');
 fs.writeFileSync(fixturePath,JSON.stringify({schema:'bts.alpha-se.portable-replay-fixtures.v2',writerRuntime:process.version,receiptTableSHA256:PORTABLE_RECEIPTS.sha256,records})+'\n');
}
const fixture=JSON.parse(fs.readFileSync(fixturePath));req(fixture.schema==='bts.alpha-se.portable-replay-fixtures.v2'&&fixture.writerRuntime==='v24.24.0'&&fixture.receiptTableSHA256===PORTABLE_RECEIPTS.sha256&&fixture.records.length===records.length,'Exact portable fixture identity mismatch.');
const verified=[];
for(const x of fixture.records){
 const r=records.find(y=>y.name===x.name);req(r&&r.raw===x.raw&&sha(x.raw)===x.sha256&&r.sha256===x.sha256,'Canonical portable cross-runtime replay mismatch '+x.name);
 req(model.parse(x.raw).schema===SCHEMA,'Not exact portable V2.');verified.push({name:x.name,sha256:x.sha256,bytes:Buffer.byteLength(x.raw)});
}
for(const x of old.records)req(sha(x.raw)===x.sha256&&JSON.stringify(model.parse(x.raw))===x.raw,'Original legacy read-only replay mismatch.');
const paths=process.argv.indexOf('--browser')>=0?process.argv[process.argv.indexOf('--browser')+1]:null;
const browser=[];
if(paths){
 for(const x of fixture.records){const raw=fs.readFileSync(path.join(paths,'browser-portable-'+x.name+'.json'),'utf8');req(raw===x.raw&&sha(raw)===x.sha256&&model.serialize(model.parse(raw).events)===raw,'Actual browser-generated V2 canonical replay mismatch '+x.name);browser.push({name:x.name,sha256:x.sha256,bytes:Buffer.byteLength(raw)})}
 for(const name of ['combined-session','graphics-held','terminal-session']){const raw=fs.readFileSync(path.join(paths,name+'.json'),'utf8'),x=fixture.records.find(y=>y.name==='actual-history-'+name);req(raw===x.raw&&model.serialize(model.parse(raw).events)===raw,'Actual trusted operator history canonical mismatch '+name);browser.push({name:'trusted-'+name,sha256:sha(raw),bytes:Buffer.byteLength(raw)})}
}
console.log(JSON.stringify({runtime:process.version,fixtureWriterRuntime:fixture.writerRuntime,portable:verified,legacyExact:old.records.length,browserExact:browser},null,2));
