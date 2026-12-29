import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {publishedSnapshot} from '../src/lib/site-atlas/publication.mjs';
import {reportPath,showEquipmentReport,showConnectedWorkflows} from '../src/data/equipment/publication.mjs';
import {validateManifest} from '../scripts/unpack-phase4-static.mjs';
const root=new URL('../',import.meta.url);
const read=(path)=>readFileSync(new URL(path,root),'utf8');
const json=(path)=>JSON.parse(read(path));
test('published update index has existing stable IDs, distinct fidelity and matching entry assets',()=>{
  const catalogue=json('src/data/equipment-revisions.generated.json');
  const data=json('src/data/crystal-update.json');
  const payload=json('payloads/phase4-static/manifest.json');
  validateManifest(payload);
  const paths=new Set(payload.files.map(row=>row.path));
  const known=new Set(catalogue.records.map(row=>row.id));
  assert.equal(known.size,199);
  assert.equal(data.devices.length,50);
  assert.equal(new Set(data.devices.map(row=>row.id)).size,data.devices.length);
  const counts={bounded_simulation:0,replay_or_mechanical:0,documentary_plus_companion:0};
  for(const row of data.devices){
    assert(known.has(row.id));
    assert.equal(row.href,'/equipment-phase4/'+row.id+'/');
    assert(paths.has(row.href.slice(1)+'index.html'));
    assert(Object.hasOwn(counts,row.fidelity));
    assert(row.scope.trim().length>20);
    counts[row.fidelity]++;
  }
  assert.deepEqual(counts,{bounded_simulation:6,replay_or_mechanical:24,documentary_plus_companion:20});
  assert(data.room);
  assert(['/crystal-palace-downloads/'].every(p=>data.room.href.startsWith(p)&&data.room.image.startsWith(p)));
  assert(paths.has(data.room.href.slice(1))&&paths.has(data.room.image.slice(1)));
  assert(!read('src/pages/simulations/index.astro').includes('/simulations/equipment/updates/'));
  const register=read('src/pages/simulations/equipment/index.astro');
  assert(register.includes('href={latest.href}') && register.includes('name="preview"'));
  const downloads=read('src/pages/research-downloads/index.astro');
  assert(downloads.includes('href={room.href}') && downloads.includes('src={room.image}'));
  assert.match(read('public/_redirects'),/^\/simulations\/equipment\/revised\/ \/simulations\/equipment\/ 301$/m);
});

test('retired shared virtual lab redirects to Crystal Palace',()=>{
  const path='/simulations/shared-virtual-lab';
  for(const page of ['index','development','[id]']){
    assert(!read('src/pages/simulations/equipment/'+page+'.astro').includes(path));
  }
  const rules=read('public/_redirects').split('\n');
  for(const suffix of ['','/']){
    assert(rules.includes(path+suffix+' /simulations/crystal-palace/ 301'));
  }
});

test('workflow listings are paused while the five original exercises stay intact',()=>{
  const data=json('src/data/crystal-update.json');
  const paths=new Set(json('payloads/phase4-static/manifest.json').files.map(row=>row.path));
  const root='/simulations/verified-workflows/';
  const expected=['optical-stylus','replay-stylus','reticle-raster','signed-volume','authored-timing'].map(lane=>root+lane+'/');
  assert.deepEqual(data.workflows.map(row=>row.href),expected);
  assert.equal(new Set(data.workflows.map(row=>row.label.trim())).size,expected.length);
  for(const {href,label} of data.workflows){
    assert(label.trim());
    assert(paths.has(href.slice(1)+'index.html'),href);
  }
  assert(!paths.has(root.slice(1)+'index.html'));
  assert(!read('src/data/simulations.js').includes(`href: "${root}"`));
  const index=read('src/pages/simulations/equipment/index.astro');
  assert.equal(showConnectedWorkflows,false);
  assert.match(index,/showConnectedWorkflows && <a href="#connected-workflows"/);
  assert.match(index,/showConnectedWorkflows && <section id="connected-workflows"/);
  assert.match(read('src/pages/simulations/equipment/development.astro'),/showConnectedWorkflows && <a href=\{base\+'#connected-workflows'/);
  assert.match(index,/workflows\.map\(/);
  const redirects=read('public/_redirects').split('\n');
  const destination='/simulations/equipment/ 302';
  for(const suffix of ['','/']){
    assert(redirects.includes('/simulations/equipment/updates'+suffix+' /simulations/equipment/ 301'));
  }
  assert(redirects.includes(root+' '+destination));
  assert(redirects.includes(root.slice(0,-1)+' '+destination));
  assert(!redirects.some(line=>line.startsWith(root+'*')));
});

test('the equipment PDF is archived and old bookmarks return to the register',()=>{
  assert.equal(showEquipmentReport,false);
  assert(existsSync(new URL('docs'+reportPath,root)));
  assert(!existsSync(new URL('public'+reportPath,root)));
  assert(read('public/_redirects').split('\n').includes(reportPath+' /simulations/equipment/ 302'));
});

test('the published Site Atlas omits paused equipment links and preserves valid map edges',()=>{
  const snapshot=publishedSnapshot(read('src/lib/site-atlas/snapshot.txt'));
  const json=gunzipSync(Buffer.from(snapshot,'base64')).toString();
  assert(!json.includes(reportPath));
  assert.doesNotMatch(json,/connected[- ]workflows|verified-workflows/i);
  const {pages,related}=JSON.parse(json);
  assert.equal(pages.filter(p=>p.type==='Instrument record').length,199);
  for(const [index,page] of pages.entries()){
    assert.equal(page.id,index);
    for(const [target] of page.links) assert(pages[target]);
  }
  for(const [a,b] of related) assert(pages[a] && pages[b]);
});
