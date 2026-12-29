import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const get=k=>{let i=process.argv.indexOf(k);return i<0?null:process.argv[i+1]};
assert.equal(process.version,get('--version'));const root=process.cwd(),url=p=>pathToFileURL(resolve(root,p)),sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFileSync(resolve(root,p));
const source='public/equipment-prototypes/01-05/current/',{ORIGINAL}=await import(url(source+'identity.mjs')),{createModel}=await import(url(source+'state.mjs')),solver=await import(url('public/equipment/01-05/analysis.mjs'));
for(const spec of Object.values(ORIGINAL)){const b=read('public'+spec.path);assert.equal(b.length,spec.bytes);assert.equal(sha(b),spec.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),spec.git)}
const rawSource=Object.fromEntries(Object.entries(ORIGINAL).filter(([k])=>k!=='solver'&&k!=='geometry').map(([k,v])=>[k,read('public'+v.path).toString('utf8')]));
const model=createModel({solver,raw:rawSource,...Object.fromEntries(Object.entries(rawSource).map(([k,v])=>[k,JSON.parse(v)]))});
const demo={type:'run'},zoom={type:'trigger',id:'sync-21'},branch={type:'trigger',id:'sync-20'},reset={type:'reset'},wave={type:'view',id:'waveform'},raster={type:'view',id:'raster'},lost={type:'lost'},recover={type:'recover'};
const histories={empty:[],ref20:[demo],ref21:[zoom,demo],both:[demo,zoom,demo],view:[demo,wave,raster],reset:[demo,reset,demo],held:[demo,lost],recovered:[demo,lost,recover,zoom,demo],back:[zoom,demo,branch,demo],cap:[...Array.from({length:158},()=>demo),lost,recover]};
const fixture=read('tests/fixtures/equipment-01-05-portable.json'),fixtureSHA256=sha(fixture);assert.equal(fixtureSHA256,'3a7c86d2593ee887a6b2774bd6b30ee14a81bc04a47697984d0f55dbf0022879');
const parsed=JSON.parse(fixture);assert.equal(parsed.schema,'bts.01-05.exact-portable-fixtures.v1');assert.deepEqual(parsed.records.map(r=>r.name),Object.keys(histories));
const records=Object.entries(histories).map(([name,actions])=>{const raw=model.serialize(actions),stored=parsed.records.find(x=>x.name===name);assert.equal(raw,stored.raw);assert.equal(sha(raw),stored.sha256);assert.equal(JSON.stringify(model.parse(raw)),raw);return {name,file:name+'.json',sha256:sha(raw),raw}});
function load(dir){const m=JSON.parse(readFileSync(join(dir,'runtime-manifest.json')));assert.equal(m.fixtureSHA256,fixtureSHA256);assert.equal(m.records.length,10);const got=m.records.map(r=>{const b=readFileSync(join(dir,r.file));assert.equal(sha(b),r.sha256);const raw=b.toString('utf8'),s=model.parse(raw);assert.equal(JSON.stringify(s),raw);assert.equal(model.serialize(s.events),raw);assert.equal(records.find(x=>x.name===r.name).raw,raw);return {name:r.name,sha256:r.sha256}});assert.deepEqual(got.map(r=>r.name),Object.keys(histories));return {runtime:m.runtime,records:got}}
const generate=get('--generate');if(generate){mkdirSync(generate,{recursive:true});for(const r of records)writeFileSync(join(generate,r.file),r.raw);writeFileSync(join(generate,'runtime-manifest.json'),JSON.stringify({runtime:process.version,fixtureSHA256,records:records.map(({raw,...r})=>r)},null,2)+'\n')}
const summary={runtime:process.version,fixtureSHA256,own:get('--verify')?load(get('--verify')):{runtime:process.version,records:records.map(({name,sha256})=>({name,sha256}))}};
const peer=get('--peer');if(peer)summary.peer=load(peer);
const browser=get('--browser');if(browser){
 const index=JSON.parse(readFileSync(join(browser,'runtime-browser.json')));assert.equal(index.fixtureSHA256,fixtureSHA256);
 function exactRow(r){const b=readFileSync(join(browser,r.file));assert.equal(sha(b),r.sha256);const raw=b.toString('utf8'),s=model.parse(raw);assert.equal(JSON.stringify(s),raw);assert.equal(model.serialize(s.events),raw);return {raw,s}}
 assert.equal(index.portable.length,10);assert.deepEqual(index.portable.map(x=>x.name),Object.keys(histories));
 for(const r of index.portable)assert.equal(exactRow(r).raw,records.find(x=>x.name===r.name).raw);
 assert.equal(index.peers.length,20);for(const r of index.peers)assert.equal(exactRow(r).raw,records.find(x=>x.name===r.name).raw);
 assert.equal(index.imports.length,10);for(const r of index.imports)assert.equal(exactRow(r).raw,records.find(x=>x.name===r.name).raw);
 assert.ok(index.operator.length>=15);for(const r of index.operator){const {s}=exactRow(r);assert.equal(s.snapshot.revision,r.revision)}
 assert.ok(index.reports.length>=2);for(const r of index.reports){const b=readFileSync(join(browser,r.file));assert.equal(sha(b),r.sha256);const session=readFileSync(join(browser,r.sessionFile),'utf8'),s=model.parse(session);assert.equal(b.toString('utf8'),JSON.stringify(model.analysisExport(s)));assert.equal(model.parseArchive(b.toString('utf8')),session);assert.deepEqual(JSON.parse(b).analysis,solver.analyze(JSON.parse(rawSource.recording),s.snapshot.triggerId))}
 const actual=JSON.parse(readFileSync(join(browser,'result.json')));assert.ok(actual.checks.length>=100&&actual.checks.every(c=>c.pass)&&!actual.captureFailures.length&&!actual.errors.length&&!actual.warnings.length&&!actual.requestFailures.length&&!actual.httpFailures.length&&!actual.serializationAnomalies.length);assert.ok(actual.actualSharedThemeRedraw.healthy.length===2&&actual.actualSharedThemeRedraw.actualDeferredThemeCallbackRefusals.length>=1&&actual.actualSharedThemeRedraw.actualPostDriftRenderWitnesses.length===0);assert.ok(actual.screens.length===37&&actual.displayProofs.length===12&&actual.linkedScreenProofs.length===4);assert.ok(actual.sourceNegatives.length===8&&actual.originalArchiveProof.length===4&&actual.analysisChecks.length>=6);
 summary.browser={browser:actual.browser,portable:index.portable.length,peers:index.peers.length,imports:index.imports.length,operators:index.operator.length,reports:index.reports.length,checks:actual.checks.length,screens:actual.screens.length,displayProofs:actual.displayProofs.length,themeRefusals:actual.actualSharedThemeRedraw.actualDeferredThemeCallbackRefusals.length};
}
if(get('--out'))writeFileSync(get('--out'),JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary));
