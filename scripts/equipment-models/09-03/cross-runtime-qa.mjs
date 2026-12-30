// Evidence-only dual original runtime exact canonical and fixed derived mathematical report replay.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [version,fixturePath,peerPath,browserPath,outPath]=process.argv.slice(2);assert.equal(process.version,version);
const root=process.cwd(),u=p=>pathToFileURL(resolve(root,p)).href,read=p=>readFileSync(resolve(root,p)),sha=b=>createHash('sha256').update(b).digest('hex');
const {ORIGINAL,verifyBytes,FIXTURES}=await import(u('public/equipment-prototypes/09-03/current/identity.mjs'));
const {createModel}=await import(u('public/equipment-prototypes/09-03/current/state.mjs'));
const solver=await import(u('public/equipment/09-03/solver.mjs'));
for(const p of Object.values(ORIGINAL)){const b=read('public'+p.path);await verifyBytes(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),p)}
const raw=Object.fromEntries(['archive','waveform','reference','verification','interactions','geometryEvidence'].map(k=>[k,read('public'+ORIGINAL[k].path).toString()])),model=createModel({solver,raw,...Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)]))});
const fixture=readFileSync(fixturePath),peer=readFileSync(peerPath);assert.equal(sha(fixture),'4d7ca8c2ffef335dec1bec293f7617fb954f6bd4ea1b51fe127fb5d1f423779c');assert.deepEqual(peer,fixture);
const cases=JSON.parse(fixture),byName=new Map(cases.map(x=>[x.id,x]));assert.equal(cases.length,71);assert.equal(byName.size,71);
function validateRawReceipt(row){assert.equal(typeof row.raw,'string');assert.match(row.sha256,/^[a-f0-9]{64}$/);assert.equal(sha(row.raw),row.sha256);const q=model.parse(row.raw);assert.equal(model.serialize(q.events),row.raw);return q}
function validateReportBytes(bytes){const value=JSON.parse(bytes),raw=value.session,q=model.parse(raw);assert.equal(model.serialize(q.events),raw);const expected=model.resultExport(q);assert.deepEqual(bytes,Buffer.from(JSON.stringify(expected)));assert.equal(expected.physical,false);assert.equal(expected.measured,false);assert.equal(expected.deviceConnection,false);assert.equal(expected.calibration,false);return {rawSHA256:sha(raw),fixtureId:q.snapshot.fixtureId,point:q.snapshot.point,readRevision:q.snapshot.readRevision,refused:expected.refused,sha256:sha(bytes)}}
for(const row of cases)validateRawReceipt(row);
const cap=model.parse(byName.get('cap-terminal').raw);for(const hold of [false,true]){const n=hold?159:158,v=JSON.parse(byName.get('cap-terminal').raw);v.events=v.events.slice(0,n);v.snapshot.revision=n;v.snapshot.hold=hold;assert.equal(JSON.stringify(v),model.serialize(cap.events.slice(0,n)));assert.equal(model.parse(JSON.stringify(v)).snapshot.revision,n)}
if(browserPath==='--selftest'){
 for(const row of cases){const q=validateRawReceipt(row);assert.equal(validateReportBytes(Buffer.from(JSON.stringify(model.resultExport(q)))).rawSHA256,row.sha256)}
 const r=byName.get('reverse-10'),q=validateRawReceipt(r),rep=Buffer.from(JSON.stringify(model.resultExport(q)));
 for(const row of [{...r,sha256:'0'.repeat(64)},{...r,raw:r.raw+'\n',sha256:sha(r.raw+'\n')},{...r,raw:r.raw.replace(ORIGINAL.geometry.sha256,'0'.repeat(64)),sha256:sha(r.raw.replace(ORIGINAL.geometry.sha256,'0'.repeat(64)))}])assert.throws(()=>validateRawReceipt(row));
 const altered=JSON.parse(rep);altered.originalDiagnostic.points[10].dutV=99;assert.throws(()=>validateReportBytes(Buffer.from(JSON.stringify(altered))));assert.throws(()=>validateReportBytes(Buffer.concat([rep,Buffer.from('\n')])));const refusal=JSON.parse(JSON.stringify(model.resultExport(model.parse(byName.get('invalid-0').raw))));refusal.originalDiagnostic={points:[]};assert.throws(()=>validateReportBytes(Buffer.from(JSON.stringify(refusal))));
 console.log('Exact local validator regression: all 71 canonical histories and source-derived math reports, two cap receipts and six forged/malformed negatives; no actual Chromium evidence.');process.exit(0)
}
const b=JSON.parse(readFileSync(resolve(browserPath,'runtime-browser.json'))),r=JSON.parse(readFileSync(resolve(browserPath,'result.json')));
function validateBrowserCompletion(r){
 assert.equal(r.waitingStage,'complete');assert.equal(r.materialComplete,true);assert.ok(!Object.hasOwn(r,'failure'));
 const names=['desktop-light','desktop-dark','narrow-light','narrow-dark'].flatMap(t=>['timeline','summary'].map(m=>t+'-'+m));const expected=new Set(names.flatMap(n=>['actual native composed '+n+'.png','actual source native chart backing and glyph ink '+n]));
 assert.ok(Array.isArray(r.checks)&&r.checks.length>0);assert.ok(Array.isArray(r.visualChecks));assert.equal(r.visualChecks.length,expected.size);const observed=new Set();
 for(const v of r.visualChecks){assert.deepEqual(Object.keys(v).sort(),['deferredVisual','name','pass']);assert.equal(v.deferredVisual,true);assert.equal(typeof v.pass,'boolean');assert.ok(expected.has(v.name)&&!observed.has(v.name));observed.add(v.name)}assert.equal(observed.size,expected.size);assert.deepEqual(r.checks.filter(x=>Object.hasOwn(x,'deferredVisual')),r.visualChecks);for(const name of expected)assert.equal(r.checks.filter(x=>x.name===name).length,1);assert.ok(r.checks.every(x=>Object.hasOwn(x,'deferredVisual')||x.pass===true));
 const failures=r.visualChecks.filter(x=>x.pass===false).map(x=>x.name);assert.deepEqual(r.visualFailures,failures);assert.equal(r.visualGatePassed,failures.length===0);return {materialComplete:true,visualGatePassed:r.visualGatePassed,visualFailures:failures};
}
assert.equal(b.fixtureSHA256,sha(fixture));const completion=validateBrowserCompletion(r);for(const k of ['errors','warnings','requestFailures','externalRequests','httpFailures','serializationAnomalies'])assert.deepEqual(r[k],[]);
assert.equal(r.sourceNegatives.length,8);assert.equal(r.controlledNativeStorage.length,6);assert.equal(r.silentStartup.length,4);assert.equal(r.lifecycleEvidence.length,4);assert.equal(r.displayProofs.length,10);assert.equal(r.featureLabelPairs.length,4);assert.equal(r.pointerNegatives.length,7);assert.equal(r.retiredTeachingDiagnosis.pass,true);assert.equal(r.blobNetworkDiagnosis.scriptCoverageCompleteForSuccessfulRun,true);
for(const list of [b.portable,b.imports]){assert.equal(list.length,71);assert.equal(new Set(list.map(x=>x.name)).size,71);for(const row of list){assert.equal(row.raw,byName.get(row.name).raw);validateRawReceipt(row)}}
const peerNames=FIXTURES.map((id,i)=>id+'-'+(i<6?10:0)).concat(['combined','held','cap-terminal']);assert.equal(b.peers.length,22);assert.deepEqual(new Set(b.peers.map(x=>x.name)),new Set(peerNames.flatMap(x=>[x+'-peer',x+'-reload'])));for(const row of b.peers){const k=row.name.replace(/-(peer|reload)$/,'');assert.equal(row.raw,byName.get(k).raw);validateRawReceipt(row)}
assert.ok(b.operator.length>=16);assert.equal(new Set(b.operator.map(x=>x.name)).size,b.operator.length);
const op=b.operator.map(row=>{assert.equal(row.file,'operator-'+row.name+'.json');const bytes=readFileSync(resolve(browserPath,row.file));assert.equal(sha(bytes),row.sha256);const text=bytes.toString('utf8');const q=validateRawReceipt({raw:text,sha256:row.sha256});assert.equal(q.snapshot.revision,row.revision);return {raw:text,sha256:row.sha256}});
const inventory=[...b.portable,...b.peers,...b.imports].map(({raw,sha256})=>({raw,sha256})).concat(op);assert.deepEqual(b.actualRaws,inventory);assert.ok(inventory.length>=180);for(const row of inventory)validateRawReceipt(row);
assert.equal(b.reports.length,77);assert.deepEqual(new Set(b.reports.map(x=>x.name)),new Set([...cases.map(x=>'portable-'+x.id),'limited','reverse','local','remote','disconnected','invalid']));
const reports=b.reports.map(row=>{assert.equal(row.file,row.name+'-report.json');const bytes=readFileSync(resolve(browserPath,row.file)),x=validateReportBytes(bytes);assert.equal(x.sha256,row.sha256);assert.equal(x.rawSHA256,row.rawSHA256);if(row.name.startsWith('portable-'))assert.equal(x.rawSHA256,byName.get(row.name.slice(9)).sha256);return {name:row.name,...x}});
const output={runtime:process.version,fixtureSHA256:sha(fixture),canonicalReceipts:inventory.length,portable:71,peers:22,reports,...completion,scope:'Actual pinned Chromium canonical receipts and original fixed mathematical derived reports independently replayed; separate native visual gate, no physical device or measurement.'};writeFileSync(outPath,JSON.stringify(output,null,2)+'\n');assert.deepEqual(JSON.parse(readFileSync(outPath,'utf8')),output);console.log('Accepted '+inventory.length+' exact canonical receipts and '+reports.length+' exact original-source derived mathematical reports.');
