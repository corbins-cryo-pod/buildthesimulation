import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {copyFile,link,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ARCHIVE_08_02 as archive,correctArchive08ReferenceLinks} from '../scripts/equipment-08-02-archive-publication.mjs';
import {brandTechnicalPublication,restyleHTML} from '../scripts/technical-publication.mjs';
import {adaptStaticDocument,publishViewerThemes} from '../scripts/viewer-publication.mjs';

const repo=fileURLToPath(new URL('../',import.meta.url));
const releasePath='src/data/equipment-prototypes-2026-11-27.json';
const release=JSON.parse(readFileSync(join(repo,releasePath),'utf8'));
const source=readFileSync(join(repo,'public',archive.path),'utf8');
const job={kind:'equipment',path:archive.path,sha:archive.sourceSha256};
const sha=value=>createHash('sha256').update(value).digest('hex');
const gitBlob=value=>{const b=Buffer.from(value);return createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');};
const count=(text,token)=>text.split(token).length-1;
const suffix=text=>{const marker='</main><script>/*!';assert.equal(count(text,marker),1);return text.slice(text.indexOf(marker));};
const images=text=>[...text.matchAll(/data:image\/[A-Za-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g)].map(x=>x[0]);
const oldMirror='apachepersonal.miun.se';
const oldJpg='nanophys.kth.se/nanolab/bonder/nikon-pics/';
const forbidden=/apachepersonal\.miun\.se|device\.report|nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i;

test('exact frozen source remains pinned, only the one served archive route may be link-corrected',()=>{
  assert.equal(release.devices.length,18);
  assert.equal(release.devices.find(x=>x.id==='08-02').sha256,archive.sourceSha256);
  assert.equal(sha(source),archive.sourceSha256);
  assert.equal(gitBlob(source),archive.sourceGitBlob);
  assert.equal(count(source,oldMirror),10);assert.equal(count(source,oldJpg),11);
  assert.equal(count(source,archive.institutionGallery),1);
  for(const path of ['equipment-prototypes/08-02/current/index.html','equipment-prototypes/04-05/index.html','equipment-revised/08-02/index.html','simulations/equipment/08-02/index.html',archive.path+'/']){
    assert.equal(correctArchive08ReferenceLinks(source,{...job,path}),source,path);
  }
  assert.throws(()=>correctArchive08ReferenceLinks(source,{...job,kind:'foundry'}),/unexpected publication identity/);
  assert.throws(()=>correctArchive08ReferenceLinks(source,{...job,sha:'0'.repeat(64)}),/unexpected publication identity/);
  assert.throws(()=>correctArchive08ReferenceLinks(source,{...job,sha:undefined}),/unexpected publication identity/);
  for(const drift of [source+'\n',source.replace('#page=97','#page=98'),
      source.replace('Manufacturer sequence','Manufacturer sequences'),
      source.replace('<div id="evidence">','<div id="evidence"><div id="evidence">'),
      source.replace('</main><script>/*!','</main><script>/*! </main><script>/*!'),
      source.replace('KTH front-left photograph','KTH front-right photograph'),
      source.replace('</main><script>/*!','<a href="'+archive.manufacturerPortal+'">extra</a></main><script>/*!')]){
    assert.throws(()=>correctArchive08ReferenceLinks(drift,job),/frozen source drift/);
  }
});

test('corrected displayed edition removes only reviewed source navigation and status, preserving the authored artifact payloads',()=>{
  const corrected=correctArchive08ReferenceLinks(source,job);
  assert.notEqual(corrected,source);
  assert.doesNotMatch(corrected,forbidden);
  assert.equal(count(corrected,archive.manufacturerPortal),1);
  assert.equal(count(corrected,archive.institutionGallery),1);
  for(const href of [archive.manufacturerPortal,archive.institutionGallery]){
    assert.ok(corrected.includes('href="'+href+'" target="_blank" rel="noopener noreferrer"'));
    assert.ok(!corrected.includes(href+'#'));
  }
  assert.match(corrected,/Licensed manual reading copy unavailable\./);
  assert.match(corrected,/specific manual availability unverified/);
  assert.match(corrected,/Gallery citation only; facility photographs are not hosted here\./);
  assert.match(corrected,/Reference-link corrected web edition\./);
  assert.match(corrected,/not the byte-for-byte archive/);
  assert.ok(corrected.includes('data-bts-archive-source-sha256="'+archive.sourceSha256+'"'));
  assert.ok(corrected.includes('href="/technical-publication.json"'));
  assert.ok(corrected.indexOf('Reference-link corrected web edition')<corrected.indexOf('<details><summary>Evidence'));
  for(const id of ['0775','0777','0778','0780','0782','0783','0784','0785'])assert.ok(corrected.includes(id));
  for(const text of ['§6.1.1, pp. 6-1 to 6-3','K&S Fig. 5-13, accessory side view','K&amp;S Figs. 9-1 to 9-3 · inside left/right of main head','published envelope','p. 8-1'])assert.ok(corrected.includes(text));
  assert.doesNotMatch(corrected,/figure links open the original published document/i);
  assert.doesNotMatch(corrected,/github\.com\/[^"\s]+\/(?:blob|raw)\/[^"\s]*equipment-prototypes\/08-02/i);
  assert.equal(corrected.slice(0,corrected.indexOf('<section class="paper">')),source.slice(0,source.indexOf('<section class="paper">')));
  assert.equal(images(source).length,9);
  assert.deepEqual(images(corrected),images(source));
  assert.equal(suffix(corrected),suffix(source));
  assert.equal(sha(readFileSync(join(repo,'public',archive.path))),archive.sourceSha256);
});

// Exercise the real build:done publication functions on all 18 original
// wrappers. The other manifest inputs are deliberately empty and the
// unrelated atlas is inert. This is a scoped build-function fixture, not a
// complete Astro site build or browser/physical-operation result.
test('real publication functions preserve the other 17 published wrappers and exact 18 frozen originals',async()=>{
  const temp=await mkdtemp(join(tmpdir(),'bts-archive-publication-test-'));
  const fixture=join(temp,'source'),dist=join(temp,'dist');
  const actualThemeFiles=['public/styles/theme.css','public/styles/technical-publication.css','public/scripts/theme.js',
    'public/scripts/viewer-theme.js','public/styles/viewer-theme.css'];
  async function put(path,value){await mkdir(dirname(path),{recursive:true});await writeFile(path,value);}
  async function copySource(rel){
    const dest=join(fixture,rel);await mkdir(dirname(dest),{recursive:true});await copyFile(join(repo,rel),dest);
  }
  async function toDist(rel){
    const dest=join(dist,rel);await mkdir(dirname(dest),{recursive:true});
    // Deliberate shared fixture inode: the real publisher must publish via
    // atomic replacement, not mutate its pinned source.
    await link(join(fixture,'public',rel),dest);
  }
  try{
    await copySource(releasePath);
    for(const rel of actualThemeFiles){await copySource(rel);await toDist(rel.slice('public/'.length));}
    await put(join(fixture,'src/data/foundry-atlas/lab-releases.json'),'{}\n');
    await put(join(fixture,'payloads/equipment-revised/manifest.json'),'{"files":[]}\n');
    await put(join(fixture,'payloads/phase4-static/manifest.json'),'{"files":[]}\n');
    const atlas='simulations/foundry/atlas/index.html';
    await put(join(fixture,'public',atlas),'<!doctype html><html><head><title>Inert test-only atlas</title></head><body><main>Fixture only</main></body></html>\n');
    await toDist(atlas);
    for(const row of release.devices){
      assert.match(row.id,/^\d{2}-\d{2}$/);assert.equal(row.href,'/equipment-prototypes/'+row.id+'/');
      const rel=row.href.slice(1)+'index.html';await copySource('public/'+rel);await toDist(rel);
      assert.equal(sha(await readFile(join(fixture,'public',rel))),row.sha256,row.id);
    }
    assert.equal(await brandTechnicalPublication(fixture,dist),19);
    const coverage=await publishViewerThemes(fixture,dist);
    const ledger=JSON.parse(await readFile(join(dist,'technical-publication.json'),'utf8'));
    const changes=JSON.parse(await readFile(join(dist,'viewer-theme-coverage.json'),'utf8'));
    assert.equal(Object.keys(ledger).length,20);
    assert.equal(coverage.documents,19);assert.equal(changes.changed.length,19);
    const theme=(await readFile(join(fixture,'public/scripts/theme.js'),'utf8')).trim();
    const unchanged=[];let oldTarget,newTarget;
    for(const row of release.devices){
      const rel=row.href.slice(1)+'index.html';
      const original=await readFile(join(repo,'public',rel),'utf8');
      assert.equal(sha(await readFile(join(fixture,'public',rel))),row.sha256,row.id);
      assert.equal(sha(original),row.sha256,row.id);
      const oldPublished=adaptStaticDocument(restyleHTML(original,'equipment',theme,rel),rel).code;
      const displayed=await readFile(join(dist,rel),'utf8');
      assert.equal(sha(displayed),ledger['/'+rel],row.id);
      assert.ok(changes.changed.some(x=>x.file===rel));
      if(row.id==='08-02'){
        const expected=adaptStaticDocument(restyleHTML(correctArchive08ReferenceLinks(original,job),'equipment',theme,rel),rel).code;
        assert.equal(displayed,expected);
        assert.notEqual(displayed,oldPublished);
        assert.equal(suffix(displayed),suffix(oldPublished));
        assert.deepEqual(images(displayed),images(oldPublished));
        assert.doesNotMatch(displayed,forbidden);
        assert.equal(count(displayed,archive.manufacturerPortal),1);
        assert.equal(count(displayed,archive.institutionGallery),1);
        assert.match(displayed,/Reference-link corrected web edition/);
        oldTarget=sha(oldPublished);newTarget=sha(displayed);
      }else{
        assert.equal(displayed,oldPublished,row.id);
        unchanged.push(['/'+rel,sha(displayed)]);
      }
    }
    assert.equal(unchanged.length,17);assert.ok(oldTarget&&newTarget&&oldTarget!==newTarget);
    const other17=Object.fromEntries(unchanged.sort((a,b)=>a[0].localeCompare(b[0])));
    console.log(JSON.stringify({scope:'18 actual source wrappers; scoped existing publication functions, no full-site/browser claim',
      unchangedPublishedWrappers:unchanged.length,other17PublishedDigest:sha(JSON.stringify(other17)),
      originalArchive:archive.sourceSha256,oldTargetPublished:oldTarget,newTargetPublished:newTarget}));
  }finally{await rm(temp,{recursive:true,force:true});}
});
