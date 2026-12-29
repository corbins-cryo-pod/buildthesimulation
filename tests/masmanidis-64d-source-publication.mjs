import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,copyFile,link,mkdtemp,rm} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {transform} from '@astrojs/compiler';
import {artworkPath,foundryPath,licensePath,masmanidisNotice,licensed64DArtwork,licensed64DFoundry} from '../src/lib/crystal-palace/foundry/masmanidis-publication.mjs';
import {modules,revision} from '../src/lib/crystal-palace/foundry/probe-publication.mjs';
import {getStaticPaths,GET} from '../src/pages/simulations/foundry/runtime/[revision]/[name].js.js';
import {brandTechnicalPublication,restyleHTML} from '../scripts/technical-publication.mjs';
import {publishViewerThemes,adaptStaticDocument} from '../scripts/viewer-publication.mjs';

const root=process.cwd(),pub=p=>join(root,'public',p);
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const notice=masmanidisNotice(root);
const jsNotice='/* Original source copyright and permission notice:\n'+notice+'*/\n';
const htmlNotice='<!-- Original source copyright and permission notice:\n'+notice+'-->\n';
const assetSHA='8654bb1f5d9c5cadc1265d70ed0780773dc73efd7e5105a31a295535af2889a9';
const foundrySHA='97df69874f94b9c4410cdc04948f67181508b4a607e6ad82ca97c1838a809d98';
const licenseSHA='992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41';
const put=async(p,b)=>{await mkdir(dirname(p),{recursive:true});await writeFile(p,b);};
const cp=async(src,dest)=>{await mkdir(dirname(dest),{recursive:true});await copyFile(src,dest);};
const hardlink=async(src,dest)=>{await mkdir(dirname(dest),{recursive:true});await link(src,dest);};
const bareAtlas='<!doctype html><html><head><title>Inert unrelated fixture</title></head><body><main>Fixture only</main></body></html>\n';
const atlasPath='simulations/foundry/atlas/index.html';

test('exact historical source and upstream MIT bytes; transformations are single insertions, reject drift and already decorated data',async()=>{
  const raw=await readFile(pub(artworkPath)),html=await readFile(pub(foundryPath)),license=await readFile(pub(licensePath));
  assert.equal(sha(raw),assetSHA);assert.equal(git(raw),'56c1fee402681f17a8da43d0af1e07c05e6945c9');
  assert.equal(sha(html),foundrySHA);assert.equal(git(html),'c4f9acf53299e6bd46ced07f92f2ce24a3cc50ce');
  assert.equal(sha(license),licenseSHA);assert.equal(git(license),'2a5c8ad4d2c715e65e24cd9659bfa4cb6ea37431');
  assert.equal(notice,license.toString('utf8'));
  const ledger=await readFile(join(root,'src/data/foundry-atlas/lab-releases.json'));
  assert.equal(git(ledger),'2611f233509b8494d632c12c7d6a0d3aa01eb399');
  assert.equal(Object.values(JSON.parse(ledger)).find(x=>x.url==='/simulations/masmanidis-64d-foundry/').sha256,foundrySHA);
  const a=raw.toString('utf8'),h=html.toString('utf8'),x=licensed64DArtwork(a,notice),y=licensed64DFoundry(h,notice);
  assert.equal(x,jsNotice+a);assert.equal(y.replace(htmlNotice,''),h);
  assert.equal(y.split(htmlNotice).length,2);
  for(const [fn,source,decorated] of [[licensed64DArtwork,a,x],[licensed64DFoundry,h,y]]){
    assert.throws(()=>fn(source+' ',notice),/drift/);
    assert.throws(()=>fn(decorated,notice),/drift/);
    assert.throws(()=>fn(source,notice+' '),/drift/);
  }
});

test('actual hashed GET includes notice; independent old/new revision hashes; all other runtime modules unchanged and channel mappings equivalent',async t=>{
  const raw=await readFile(pub(artworkPath),'utf8'),old=createHash('sha256'),next=createHash('sha256');
  const entries=getStaticPaths();assert.equal(entries.length,modules.size);
  for(const [name,served] of modules){
    const original=await readFile(pub('simulations/foundry/'+name+'.js'),'utf8');
    assert.equal(served,name==='cleanroom-64d-artwork'?jsNotice+original:original);
    old.update(name+'\0'+original+'\0');next.update(name+'\0'+served+'\0');
    const entry=entries.find(x=>x.params.name===name);assert.ok(entry);
    assert.equal(entry.params.revision,revision);
    const response=GET(entry);assert.equal(response.status,200);assert.equal(await response.text(),served);
  }
  const oldRevision=old.digest('hex').slice(0,16);
  assert.equal(revision,next.digest('hex').slice(0,16));assert.notEqual(revision,oldRevision);
  assert.equal(GET({params:{revision:oldRevision,name:'cleanroom-64d-artwork'}}).status,404);
  const temp=await mkdtemp(join(tmpdir(),'bts-source-notice-module-'));t.after(()=>rm(temp,{recursive:true,force:true}));
  await put(join(temp,'artwork.mjs'),licensed64DArtwork(raw,notice));
  const current=await import(pathToFileURL(join(temp,'artwork.mjs')).href);
  const historical=await import(pathToFileURL(pub(artworkPath)).href);
  assert.deepEqual(current.artwork64D,historical.artwork64D);assert.deepEqual(current.source64D,historical.source64D);
  for(let ch=1;ch<=64;ch++)for(const face of ['top','bottom'])assert.deepEqual(current.channelMapping64D(ch,face),historical.channelMapping64D(ch,face));
});

async function makeFixture(t){
  const tmp=await mkdtemp(join(tmpdir(),'bts-source-notice-build-'));t.after(()=>rm(tmp,{recursive:true,force:true}));
  const source=join(tmp,'source'),dist=join(tmp,'dist');
  const ledger=JSON.parse(await readFile(join(root,'src/data/foundry-atlas/lab-releases.json'),'utf8'));
  const selected=Object.fromEntries(Object.entries(ledger).filter(([,v])=>v.url==='/simulations/masmanidis-64d-foundry/'));
  assert.equal(Object.keys(selected).length,1);
  await put(join(source,'src/data/foundry-atlas/lab-releases.json'),JSON.stringify(selected));
  await put(join(source,'src/data/equipment-prototypes-2026-11-27.json'),'{"devices":[]}');
  await put(join(source,'payloads/equipment-revised/manifest.json'),'{"files":[]}');
  await put(join(source,'payloads/phase4-static/manifest.json'),'{"files":[]}');
  for(const path of [artworkPath,foundryPath,licensePath,'styles/theme.css','styles/technical-publication.css','scripts/theme.js']){
    await cp(pub(path),join(source,'public',path));
    // Reproduce the existing shared-inode publication regression fixture.
    await hardlink(join(source,'public',path),join(dist,path));
  }
  await put(join(source,'public',atlasPath),bareAtlas);await hardlink(join(source,'public',atlasPath),join(dist,atlasPath));
  return {source,dist};
}
test('real build hooks on pinned scoped source assets retain archival bytes, old style/script projection and unrelated output; complete published license/ledger',async t=>{
  const {source,dist}=await makeFixture(t);
  const theme=(await readFile(pub('scripts/theme.js'),'utf8')).trim();
  const original=await readFile(pub(foundryPath),'utf8');
  const previous=adaptStaticDocument(restyleHTML(original,'foundry',theme,foundryPath),foundryPath).code;
  const oldAtlas=adaptStaticDocument(restyleHTML(bareAtlas,'atlas',theme,atlasPath),atlasPath).code;
  assert.equal(await brandTechnicalPublication(source,dist),2);
  await publishViewerThemes(source,dist);
  const served=await readFile(join(dist,foundryPath),'utf8'),servedArt=await readFile(join(dist,artworkPath),'utf8');
  assert.equal(served.split(htmlNotice).length,2);
  assert.equal(served.replace(htmlNotice,''),previous);
  assert.equal(servedArt,jsNotice+await readFile(pub(artworkPath),'utf8'));
  assert.equal(await readFile(join(dist,atlasPath),'utf8'),oldAtlas);
  assert.equal(sha(await readFile(join(source,'public',artworkPath))),assetSHA);
  assert.equal(sha(await readFile(join(source,'public',foundryPath))),foundrySHA);
  assert.equal(sha(await readFile(join(source,'public',licensePath))),licenseSHA);
  assert.equal(await readFile(join(dist,licensePath),'utf8'),notice);
  const ledger=JSON.parse(await readFile(join(dist,'technical-publication.json'),'utf8'));
  for(const p of [artworkPath,foundryPath,licensePath,atlasPath])assert.equal(ledger['/'+p],sha(await readFile(join(dist,p))));
});
test('publication refuses mismatched or missing exact source/served artwork and license copies before licensing the source',async t=>{
  const {source,dist}=await makeFixture(t);
  // Unlink first: never mutate the source fixture's hard-linked inode.
  await rm(join(dist,artworkPath));await put(join(dist,artworkPath),'bad');
  await assert.rejects(brandTechnicalPublication(source,dist),/Missing or changed Masmanidis source artwork copy/);
  assert.equal(sha(await readFile(join(source,'public',artworkPath))),assetSHA);
  await rm(join(dist,artworkPath));await hardlink(join(source,'public',artworkPath),join(dist,artworkPath));
  await rm(join(dist,licensePath));await put(join(dist,licensePath),'bad');
  await assert.rejects(brandTechnicalPublication(source,dist),/Masmanidis served source license drift/);
  assert.equal(sha(await readFile(join(source,'public',licensePath))),licenseSHA);
});
test('64D page adds one accessible license disclosure and one comparison link, preserves the original route and compiles in Astro',async()=>{
  const p=join(root,'src/pages/devices/masmanidis-64d.astro'),current=await readFile(p,'utf8');
  const additions=[
    ' · <a href="/devices/compare/?device=masmanidis-64d">Compare →</a>',
    "import { masmanidisNotice } from '../../lib/crystal-palace/foundry/masmanidis-publication.mjs';\n",
    '    <details><summary>Source layout license (MIT)</summary><pre class="source-license">{masmanidisNotice()}</pre></details>\n',
    '  .source-license{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;line-height:inherit}\n'
  ];
  let old=current;
  for(const fragment of additions){assert.equal(old.split(fragment).length,2);old=old.replace(fragment,'');}
  assert.equal(git(Buffer.from(old)),'cf9eb7cb340ff6ec1a97714a4ce627fab0dfa3ea');
  const result=await transform(current,{filename:p});
  assert.equal(result.diagnostics.filter(x=>x.severity===1).length,0);
  assert.ok(result.code.includes('Source layout license (MIT)')&&result.code.includes('masmanidisNotice'));
});

