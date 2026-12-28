import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {copyFile,link,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {REVISED_08_02 as revised,correctRevised08ReferenceLinks} from '../scripts/equipment-08-02-revised-publication.mjs';
import {brandTechnicalPublication,restyleHTML} from '../scripts/technical-publication.mjs';
import {adaptStaticDocument,adaptStaticScript,publishViewerThemes} from '../scripts/viewer-publication.mjs';
const repo=fileURLToPath(new URL('../',import.meta.url));
const payloadDir=join(repo,'payloads/equipment-revised');
const manifestBytes=readFileSync(join(payloadDir,'manifest.json'));
const manifest=JSON.parse(manifestBytes);
const sha=b=>createHash('sha256').update(b).digest('hex');
const count=(s,t)=>s.split(t).length-1;
const forbidden=/apachepersonal\.miun\.se|device\.report|nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i;
const records=manifest.files.filter(f=>f.path.startsWith('08-02/'));
const originals=new Map(),chunks=new Map();
function exactSource(row){
 const blob=manifest.blobs.find(b=>b.sha256===row.sha256);
 assert.ok(blob);assert.equal(blob.bytes,row.bytes);
 const pieces=blob.parts.map(p=>{
  const r=manifest.chunks[p.chunk];
  if(!chunks.has(r.file)){const b=readFileSync(join(payloadDir,r.file));assert.equal(b.length,r.bytes);assert.equal(sha(b),r.sha256);chunks.set(r.file,b);}
  const chunk=chunks.get(r.file),member=chunk.subarray(p.offset,p.offset+p.bytes);
  assert.equal(member.length,p.bytes);assert.deepEqual([...member.subarray(0,3)],[31,139,8]);
  const raw=gunzipSync(member,{maxOutputLength:p.rawBytes});assert.equal(raw.length,p.rawBytes);return raw;
 });
 const raw=Buffer.concat(pieces);assert.equal(raw.length,row.bytes);assert.equal(sha(raw),row.sha256);return raw;
}
for(const row of records)originals.set(row.path,exactSource(row));
const source=originals.get('08-02/index.html').toString('utf8');
const job={kind:'equipment',path:revised.path,sha:revised.sourceSha256};
const marker='<details><summary>Source photographs, mechanical evidence, and verification</summary>';
const suffix='</main><script type="module" src="viewer.bundle.js"></script></html>';
test('exact source manifest and packed 08-02 original ten files, only one admitted displayed revision',()=>{
 // Pin these ten original file records, not unrelated future payloads or
 // the packer's chunk allocation. Each current chunk and decoded member
 // is independently authenticated by exactSource before this test.
 assert.equal(sha(JSON.stringify(records)),'d31bafa8c7fcc44cb7907b72bd0e82b33d14953be28188ee65628cfd0f7ddc38');
 assert.equal(records.length,10);
 assert.equal(sha(source),revised.sourceSha256);assert.equal(Buffer.byteLength(source),revised.sourceBytes);
 assert.equal(count(source,'94500-000D-000-01.pdf'),2);
 assert.equal(count(source,revised.institutionGallery),1);assert.doesNotMatch(source,/nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i);
 assert.equal(count(source,suffix),1);assert.equal(count(source,marker),1);
 for(const path of ['equipment-prototypes/08-02/index.html','equipment-revised/08-01/index.html','equipment-revised/08-02/viewer.bundle.js','equipment-revised/08-02/index.html/','simulations/equipment/08-02/index.html'])
    assert.equal(correctRevised08ReferenceLinks(source,{...job,path}),source);
 for(const bad of [{...job,kind:'foundry'},{...job,sha:'0'.repeat(64)},{...job,sha:undefined}])assert.throws(()=>correctRevised08ReferenceLinks(source,bad),/unexpected publication identity/);
 for(const bad of [source+'\n',source.replace('#page=43','#page=44'),source.replace(marker,marker+marker),source.replace(suffix,suffix+suffix)])
    assert.throws(()=>correctRevised08ReferenceLinks(bad,job),/packed source drift/);
});
test('only the reviewed reference paragraph and visible source-provenance note change',()=>{
 const corrected=correctRevised08ReferenceLinks(source,job);
 assert.doesNotMatch(corrected,forbidden);
 assert.equal(count(corrected,revised.manufacturerPortal),1);assert.equal(count(corrected,revised.institutionGallery),1);
 for(const url of [revised.manufacturerPortal,revised.institutionGallery])assert.ok(corrected.includes('href="'+url+'" target="_blank" rel="noopener noreferrer"'));
 assert.match(corrected,/K&amp;S manual P\/N 94500-000D-000-01 Rev 03\/02 · K&amp;S Fig\. 5-12 ribbon spool \(bibliographic references\)/);
 assert.match(corrected,/Licensed manual reading copy unavailable/);assert.match(corrected,/specific manual availability unverified/);
 assert.match(corrected,/Gallery citation only; facility photographs are not hosted here/);
 assert.match(corrected,/The renderings below are original simulation views, not source photographs\./);
 assert.match(corrected,/Reference-link corrected web edition/);assert.match(corrected,/not the byte-for-byte packed source/);
 assert.ok(corrected.includes('data-bts-revised-source-sha256="'+revised.sourceSha256+'"'));
 assert.ok(corrected.indexOf('Reference-link corrected web edition')<corrected.indexOf(marker));
 assert.ok(corrected.includes('href="/technical-publication.json"'));
 const removeNote=s=>s.replace(/<p class="muted" data-bts-revised-source-sha256="[^"]+">[^\n]+<\/p>\n/,'');
 const normalize=s=>removeNote(s).replace(/(<details><summary>Source photographs, mechanical evidence, and verification<\/summary>\n)<p>[^\n]+<\/p>/,'$1[only reviewed references]');
 assert.equal(normalize(corrected),normalize(source));
 assert.equal(corrected.slice(corrected.indexOf(suffix)),source.slice(source.indexOf(suffix)));
 assert.equal(sha(exactSource(records.find(f=>f.path==='08-02/index.html'))),revised.sourceSha256);
});

// Exercise the existing real publication functions over all ten exact original
// revised assets with hardlinked source and output paths, as in the archive test.
// The other release categories are deliberately empty, not a whole-site build.
test('real build hooks change only revised wrapper over its normal publication; original packed source and other nine assets preserved',async()=>{
 const temp=await mkdtemp(join(tmpdir(),'bts-revised-08-publication-test-'));
 const root=join(temp,'source'),dist=join(temp,'dist');
 async function put(path,value){await mkdir(dirname(path),{recursive:true});await writeFile(path,value);}
 async function toDist(rel,value){const f=join(root,'public',rel),d=join(dist,rel);await put(f,value);await mkdir(dirname(d),{recursive:true});await link(f,d);}
 try{
  const themeFiles=['styles/theme.css','styles/technical-publication.css','scripts/theme.js','styles/viewer-theme.css','scripts/viewer-theme.js'];
  for(const rel of themeFiles)await toDist(rel,readFileSync(join(repo,'public',rel)));
  await put(join(root,'src/data/foundry-atlas/lab-releases.json'),'{}\n');
  await put(join(root,'src/data/equipment-prototypes-2026-11-27.json'),'{"devices":[]}\n');
  await put(join(root,'payloads/equipment-revised/manifest.json'),JSON.stringify({files:records})+'\n');
  await put(join(root,'payloads/phase4-static/manifest.json'),'{"files":[]}\n');
  await toDist('simulations/foundry/atlas/index.html','<!doctype html><html><head><title>Inert test-only atlas</title></head><body><main>Fixture only</main></body></html>\n');
  for(const [name,raw] of originals)await toDist('equipment-revised/'+name,raw);
  assert.equal(await brandTechnicalPublication(root,dist),2);
  await publishViewerThemes(root,dist);
  const ledger=JSON.parse(await readFile(join(dist,'technical-publication.json'),'utf8'));
  const theme=(await readFile(join(root,'public/scripts/theme.js'),'utf8')).trim();
  const prior=adaptStaticDocument(restyleHTML(source,'equipment',theme,revised.path),revised.path).code;
  const expected=adaptStaticDocument(restyleHTML(correctRevised08ReferenceLinks(source,job),'equipment',theme,revised.path),revised.path).code;
  const unchanged={};
  for(const [name,raw] of originals){
   const rel='equipment-revised/'+name;
   assert.deepEqual(await readFile(join(root,'public',rel)),raw,rel);
   const actual=await readFile(join(dist,rel));
   if(rel===revised.path){
    assert.equal(actual.toString('utf8'),expected);assert.notEqual(expected,prior);
    assert.equal(ledger['/'+rel],sha(actual));assert.doesNotMatch(expected,forbidden);
    assert.equal(count(expected,revised.manufacturerPortal),1);assert.equal(count(expected,revised.institutionGallery),1);
   }else{
    const normal=rel.endsWith('.js')&&raw.toString('utf8').includes('WebGLRenderer')?Buffer.from(adaptStaticScript(raw.toString('utf8'),rel).code):raw;
    assert.deepEqual(actual,normal,rel);unchanged[rel]=sha(actual);
   }
  }
  assert.equal(Object.keys(unchanged).length,9);
  assert.deepEqual(readFileSync(join(payloadDir,'manifest.json')),manifestBytes);
  for(const row of records)assert.deepEqual(exactSource(row),originals.get(row.path));
  console.log(JSON.stringify({scope:'exact 10 packed source assets, scoped real build functions (not a full Astro site or browser)',source:revised.sourceSha256,priorPublished:sha(prior),correctedPublished:sha(expected),other9PublishedDigest:sha(JSON.stringify(unchanged)),other9:unchanged}));
 }finally{await rm(temp,{recursive:true,force:true});}
});
