// Isolated QA evidence only. The executing Node runtime writes independently
// generated V2 bytes before the browser receives them; no fixture substitution.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const req=(v,m)=>{if(!v)throw Error(m)},sha=x=>createHash('sha256').update(x).digest('hex');
const root=process.cwd(),read=p=>fs.readFileSync(path.join(root,p)),arg=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null;
const runtime=process.version,tag=runtime==='v22.15.0'?'node22':runtime==='v24.24.0'?'node24':null;
req(tag,'Exact approved Node runtime required; no substitute.');
const importAt=p=>import(pathToFileURL(path.join(root,p)).href);
const id=await importAt('public/equipment-prototypes/05-04/current/identity.mjs');
const array=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
for(const spec of [id.ORIGINAL.solver,id.ORIGINAL.reference,id.PORTABLE_RECEIPTS]){
 const b=read('public'+spec.path);req(b.length===spec.bytes&&sha(b)===spec.sha256,'Exact source mismatch '+spec.path);
}
const solver=await importAt('public/equipment/05-04/solver.mjs'),state=await importAt('public/equipment-prototypes/05-04/current/state.mjs');
const reference=JSON.parse(read('public'+id.ORIGINAL.reference.path)),table=await id.verifyPortableReceipts(array(read('public'+id.PORTABLE_RECEIPTS.path))),model=state.createModel(solver,reference,table);
const fixtureBytes=read('tests/fixtures/equipment-05-04-portable-v2.json'),legacyBytes=read('tests/fixtures/equipment-05-04-legacy-v1.json');
req(sha(fixtureBytes)==='a68a7a22ba6a8a06049f07b44fd756640603f494d90de3e0c70ccb6ef3e22883'&&sha(legacyBytes)==='ab65d3f792b4274980ea9d8b9be33806f9f8d8951a56cb97c9ac5598d739883b','Exact fixture bytes required.');
const fixture=JSON.parse(fixtureBytes),legacy=JSON.parse(legacyBytes);
req(fixture.writerRuntime==='v24.24.0'&&fixture.receiptTableSHA256===id.PORTABLE_RECEIPTS.sha256&&fixture.records.length===7&&legacy.records.length===14,'Fixture identities mismatch.');
const records=[],live=[],legacyRecords=[];
function differences(a,b,p='',r={numeric:[],other:[]}){
 if(a===b)return r;
 if(typeof a==='number'&&typeof b==='number'){r.numeric.push({path:p,canonical:a,live:b,absoluteDifference:Math.abs(a-b)});return r}
 if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
  const keys=Object.keys(a),other=Object.keys(b);if(JSON.stringify(keys)!==JSON.stringify(other))r.other.push({path:p,keys,other});
  for(const k of new Set([...keys,...other]))differences(a[k],b[k],p+'/'+k,r);
 }else r.other.push({path:p,canonical:a,live:b});return r;
}
function numericalEvidence(name,canonical,v){
 const discrete=v.sampleId===canonical.sampleId&&v.rowCount===canonical.rowCount&&v.parentRevision===canonical.parentRevision&&v.revision===canonical.revision&&v.diagnostics.status===canonical.diagnostics.status&&v.diagnostics.candidateCount===canonical.diagnostics.candidateCount;
 const referenceInterval=v.thicknessNm>=123.38&&v.thicknessNm<=123.42&&Number.isFinite(v.rmsDeg);
 const d=differences(canonical,v),limits={derivedAngleDeg:1e-5,derivedThicknessNm:1e-4};
 // Independent scientific hold only: 10^-4 of original 0.1° agreement and
 // 2×10^-4 of the 0.5 nm search grid. Never used in journal admission.
 const classified=d.numeric.map(x=>{
  const angle=/^\/(?:rmsDeg|residuals\/\d+\/(?:predPsiDeg|predDeltaDeg|psiResidualDeg|deltaResidualDeg)|diagnostics\/candidates\/\d+\/rmsDeg|profile\/\d+\/rmsDeg)$/.test(x.path);
  const thickness=/^\/(?:thicknessNm|assumedStack\/0\/thicknessNm|diagnostics\/candidates\/\d+\/thicknessNm)$/.test(x.path);
  const limit=angle?limits.derivedAngleDeg:thickness?limits.derivedThicknessNm:0;
  return {...x,diagnosticOnlyLimit:limit,materialMismatch:!Number.isFinite(x.absoluteDifference)||x.absoluteDifference>limit};
 });
 return {name,count:classified.length,maxAbsolute:classified.reduce((m,x)=>Math.max(m,x.absoluteDifference),0),fields:classified,otherDifferences:d.other,limits,discrete,referenceInterval,scientificPass:discrete&&referenceInterval&&d.other.length===0&&!classified.some(x=>x.materialMismatch),kind:'separate numerical diagnostic, not canonical replay admission'};
}
for(const f of fixture.records){
 const events=JSON.parse(f.raw).events,raw=model.serialize(events),record=model.parse(raw);
 req(record.schema===id.SCHEMA&&raw===f.raw&&sha(raw)===f.sha256&&JSON.stringify(record)===raw,'Independent exact canonical replay mismatch '+f.name);
 records.push({name:f.name,raw,bytes:Buffer.byteLength(raw),sha256:sha(raw)});
 if(f.name.startsWith('fit-')){
  const report=record.snapshot.report;req(!report.measuredPhysical&&!report.operationQualified&&!report.materialModified&&!report.calibratedHardware&&report.fitAuthority.tableSHA256===id.PORTABLE_RECEIPTS.sha256,'Canonical reference scientific flags/authority mismatch.');const diagnostic=model.liveDiagnostic(report),text=JSON.stringify(diagnostic);
  live.push({name:f.name,text,bytes:Buffer.byteLength(text),sha256:sha(text),canonicalFitSHA256:report.fitAuthority.fitSHA256,comparison:numericalEvidence(f.name,report.fit,diagnostic)});
 }
}
for(const f of legacy.records){
 const v=model.session({raw:f.raw}).view();
 req(sha(f.raw)===f.sha256&&JSON.stringify(model.parse(f.raw))===f.raw&&v.legacy&&v.readOnly&&!v.invalid&&v.raw===f.raw,'Historical V1 exact read-only replay mismatch '+f.file);
 legacyRecords.push({file:f.file,sha256:f.sha256,profile:v.legacyProfile,readOnly:v.readOnly});
}
const meta={runtime,tag,fixtureWriter:fixture.writerRuntime,receiptTableSHA256:id.PORTABLE_RECEIPTS.sha256,records:records.map(({raw,...r})=>r),live:live.map(({text,...r})=>r),legacy:legacyRecords};
const generate=arg('--generate'),verify=arg('--verify'),peer=arg('--peer'),browser=arg('--browser'),outfile=arg('--out');
function verifyRuntimeDir(dir,expectedTag){
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,'runtime-manifest.json')));
 req(manifest.tag===expectedTag&&manifest.runtime===(expectedTag==='node22'?'v22.15.0':'v24.24.0')&&manifest.receiptTableSHA256===id.PORTABLE_RECEIPTS.sha256&&manifest.records.length===7&&manifest.live.length===4&&manifest.legacy.length===14,'Exact runtime manifest identity mismatch '+expectedTag);
 for(const r of records){
  const b=fs.readFileSync(path.join(dir,'portable-'+r.name+'.json')),m=manifest.records.find(x=>x.name===r.name);
  req(m&&m.sha256===r.sha256&&sha(b)===r.sha256&&b.toString('utf8')===r.raw&&model.serialize(model.parse(b.toString('utf8')).events)===r.raw,'Actual peer-generated canonical raw mismatch '+expectedTag+' '+r.name);
 }
 const diagnostics=[];
 for(const l of live){
  const b=fs.readFileSync(path.join(dir,'live-'+l.name+'.json')),m=manifest.live.find(x=>x.name===l.name);
  req(m&&sha(b)===m.sha256&&m.canonicalFitSHA256===l.canonicalFitSHA256,'Peer runtime live output digest mismatch '+l.name);
  diagnostics.push(numericalEvidence(l.name,JSON.parse(records.find(x=>x.name===l.name).raw).snapshot.report.fit,JSON.parse(b)));
 }
 for(const l of legacyRecords){const q=manifest.legacy.find(x=>x.file===l.file);req(q&&q.sha256===l.sha256&&q.profile===l.profile&&q.readOnly,'Actual peer legacy read-only proof mismatch '+l.file)}
 return {runtime:manifest.runtime,records:manifest.records.length,live:manifest.live.length,legacy:manifest.legacy.length,diagnostics};
}
if(generate){
 fs.mkdirSync(generate,{recursive:true});
 for(const r of records)fs.writeFileSync(path.join(generate,'portable-'+r.name+'.json'),r.raw,{flag:'wx'});
 for(const l of live)fs.writeFileSync(path.join(generate,'live-'+l.name+'.json'),l.text,{flag:'wx'});
 fs.writeFileSync(path.join(generate,'runtime-manifest.json'),JSON.stringify(meta,null,2)+'\n',{flag:'wx'});
}
const result={runtime,tag,generated:generate?meta.records:[],liveDiagnostic:meta.live,legacy:legacyRecords,actualPeer:null,actualBrowser:null};
if(verify)result.own=verifyRuntimeDir(verify,tag);
if(peer)result.actualPeer=verifyRuntimeDir(peer,tag==='node22'?'node24':'node22');
if(browser){
 const bresult=JSON.parse(fs.readFileSync(path.join(browser,'result.json'))),outputs=[];
 req(bresult.portableCrossRuntime?.portableExact===7&&bresult.portableCrossRuntime?.legacyExact===14&&bresult.portableCrossRuntime?.peerExact===14,'Actual browser cross-runtime stage incomplete.');
 for(const r of records){
  const raw=fs.readFileSync(path.join(browser,'browser-portable-'+r.name+'.json'),'utf8');
  req(raw===r.raw&&model.serialize(model.parse(raw).events)===r.raw&&sha(raw)===r.sha256,'Actual browser-generated portable journal mismatch '+r.name);
  outputs.push({name:r.name,sha256:r.sha256,bytes:r.bytes});
 }
 for(const rt of ['node22','node24'])for(const r of records){
  const raw=fs.readFileSync(path.join(browser,'browser-replayed-'+rt+'-'+r.name+'.json'),'utf8');
  req(raw===r.raw&&model.serialize(model.parse(raw).events)===r.raw&&sha(raw)===r.sha256,'Actual Chromium receiving independent '+rt+' bytes mismatch '+r.name);
  outputs.push({name:'received-'+rt+'-'+r.name,sha256:r.sha256,bytes:r.bytes});
 }
 for(const name of ['combined-session','graphics-held','terminal-session']){
  const raw=fs.readFileSync(path.join(browser,name+'.json'),'utf8'),r=records.find(x=>x.name==='actual-history-'+name);
  req(raw===r.raw&&model.serialize(model.parse(raw).events)===r.raw,'Actual trusted operator history mismatch '+name);
  outputs.push({name:'trusted-'+name,sha256:sha(raw),bytes:Buffer.byteLength(raw)});
 }
 const imports=[];
 for(const rt of ['node22','node24'])for(const r of records.filter(x=>x.name.startsWith('fit-'))){
  const b=fs.readFileSync(path.join(browser,rt+'-import-export-'+r.name+'.json'));req(b.toString('utf8')===r.raw&&sha(b)===r.sha256,'Actual browser imported/exported runtime bytes mismatch '+rt+' '+r.name);imports.push({runtime:rt,name:r.name,sha256:r.sha256});
 }
 const browserLive=[];
 for(const l of live){
  const b=fs.readFileSync(path.join(browser,'browser-live-'+l.name+'.json'));
  browserLive.push({name:l.name,sha256:sha(b),bytes:b.length,comparison:numericalEvidence(l.name,JSON.parse(records.find(x=>x.name===l.name).raw).snapshot.report.fit,JSON.parse(b))});
 }
 result.actualBrowser={runtime:bresult.browser,outputs,imports,live:browserLive,legacyExact:bresult.portableCrossRuntime.legacyExact};
}
if(outfile)fs.writeFileSync(outfile,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
const scientificPass=live.every(x=>x.comparison.scientificPass)&&[result.own,result.actualPeer].filter(Boolean).every(x=>x.diagnostics.every(y=>y.scientificPass))&&(!result.actualBrowser||result.actualBrowser.live.every(x=>x.comparison.scientificPass));
console.log(JSON.stringify({runtime,tag,generated:result.generated.length,own:result.own?{runtime:result.own.runtime,records:result.own.records,live:result.own.live,legacy:result.own.legacy}:null,peer:result.actualPeer?{runtime:result.actualPeer.runtime,records:result.actualPeer.records,live:result.actualPeer.live,legacy:result.actualPeer.legacy}:null,browser:result.actualBrowser?{outputs:result.actualBrowser.outputs.length,imports:result.actualBrowser.imports.length,live:result.actualBrowser.live.length,legacyExact:result.actualBrowser.legacyExact}:null,scientificDiagnosticPass:scientificPass}));
req(scientificPass,'Separate numerical scientific diagnostic indicates material mismatch; canonical journal integrity was not waived. Full output retained.');
