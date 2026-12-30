// Isolated QA post-run: exact live Chromium canonical and report receipts independently replayed
// in each pinned Node runtime. No numerical tolerance, no browser or physical claim.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [version,fixturePath,peerPath,browserPath,outPath]=process.argv.slice(2);
assert.equal(process.version,version);
const root=process.cwd(),u=p=>pathToFileURL(resolve(root,p)).href,read=p=>readFileSync(resolve(root,p));
const {ORIGINAL,verifyBytes}=await import(u('public/equipment-prototypes/06-05/current/identity.mjs'));
const {createModel}=await import(u('public/equipment-prototypes/06-05/current/state.mjs'));
const rectangle=await import(u('public/equipment/06-05/rectangle.mjs'));
const raw={example:read('public'+ORIGINAL.example.path).toString(),sourceManifest:read('public'+ORIGINAL.sourceManifest.path).toString()};
for(const p of Object.values(ORIGINAL)){const b=read('public'+p.path);await verifyBytes(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),p)}
const model=createModel({rectangle,raw,...Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,JSON.parse(v)]))}),sha=b=>createHash('sha256').update(b).digest('hex'),fixture=readFileSync(fixturePath),peer=readFileSync(peerPath);
assert.equal(sha(fixture),'50e32c88f78e9ff3852ab4a5d50df7743232d1a2d01033186bd85dfcf3a1e72d');assert.deepEqual(peer,fixture);
const cases=JSON.parse(fixture).cases,b=JSON.parse(readFileSync(resolve(browserPath,'runtime-browser.json'))),result=JSON.parse(readFileSync(resolve(browserPath,'result.json')));
assert.equal(b.fixtureSHA256,sha(fixture));assert.equal(result.waitingStage,'complete');assert.ok(result.checks.every(x=>x.pass));assert.equal(result.serializationAnomalies.length,0);
assert.equal(b.portable.length,11);assert.equal(b.peers.length,22);assert.equal(b.imports.length,11);assert.ok(b.operator.length>=9);assert.equal(b.reports.length,2);
const receipts=[];
function exact(raw,hash,name){assert.equal(sha(raw),hash);const r=model.parse(raw);assert.equal(model.serialize(r.events),raw);receipts.push({name,sha256:hash,revision:r.snapshot.revision});return r}
for(const x of b.portable){assert.equal(x.raw,cases[x.name].raw);exact(x.raw,x.sha256,'portable:'+x.name)}
for(const x of b.imports){assert.equal(x.raw,cases[x.name].raw);exact(x.raw,x.sha256,'import:'+x.name)}
for(const x of b.peers){const k=x.name.replace(/-(peer|reload)$/,'');assert.equal(x.raw,cases[k].raw);exact(x.raw,x.sha256,'peer:'+x.name)}
for(const x of b.operator){const data=readFileSync(resolve(browserPath,x.file));assert.equal(sha(data),x.sha256);assert.equal(exact(data.toString(),x.sha256,'operator:'+x.name).snapshot.revision,x.revision)}
assert.deepEqual(b.actualRaws,[...b.portable,...b.peers,...b.imports].map(({raw,sha256})=>({raw,sha256})).concat(b.operator.map(x=>({raw:readFileSync(resolve(browserPath,x.file),'utf8'),sha256:x.sha256}))));
const reportReceipts=[];
for(const x of b.reports){const data=readFileSync(resolve(browserPath,x.file));assert.equal(sha(data),x.sha256);const r=JSON.parse(data),raw=x.kind==='combined'?r.session:x.session,record=model.parse(raw);const expected=x.kind==='combined'?model.resultExport(record):model.inspect(record.snapshot).rectangle;assert.deepEqual(r,expected);reportReceipts.push({name:x.name,sha256:x.sha256,revision:record.snapshot.revision})}
const out={version,fixtureSHA256:sha(fixture),actualBrowser:b.browser,canonicalCount:receipts.length,portable:11,peerAndReload:22,operator:b.operator.length,imports:11,reportReceipts,receipts,physical:false,measured:false,manufactured:false,deviceConnection:false};
writeFileSync(outPath,JSON.stringify(out,null,2)+'\n');console.log('Exact browser canonical and reports replayed: '+receipts.length+' canonical, '+reportReceipts.length+' reports in '+version);
