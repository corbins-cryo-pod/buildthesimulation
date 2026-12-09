import test,{before} from 'node:test';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import packages from '../src/lib/crystal-palace/instrument-packages.json' with {type:'json'};
import revisions from '../src/data/equipment-revisions.generated.json' with {type:'json'};
import {unpack} from '../scripts/unpack-equipment-revisions.mjs';
import {adaptStaticScript} from '../scripts/viewer-publication.mjs';
import {adaptInstrument,originalInstrumentProgram} from '../src/lib/crystal-palace/instrument-package.js';

// CI runs tests on a clean checkout before Astro materializes the exhibits.
before(async()=>{
  await unpack(fileURLToPath(new URL('../payloads/equipment-revised',import.meta.url)),
    fileURLToPath(new URL('../public/equipment-revised',import.meta.url)));
});

test('every installed exhibit retains a pinned source action dispatcher, native raycaster and model loader',async()=>{
  assert.deepEqual(Object.keys(packages).sort(),revisions.records.map(r=>r.id).sort());
  for(const row of revisions.records){
    const spec=packages[row.id];
    assert.equal(spec.entry,row.entry);
    const base=new URL('../public/equipment-revised/'+row.id+'/',import.meta.url);
    const file=await readFile(new URL(spec.script||spec.entry,base),'utf8');
    const source=(spec.script?file:[...file.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/ig)]
      .find(m=>m[1].includes('Multiple instances of Three.js'))[1]).replace(/\r\n?/g,'\n');
    assert.equal(createHash('sha256').update(source).digest('hex'),spec.sha256,row.id);
    const result=adaptInstrument(source,spec);
    assert.equal(result.split('window.palaceBench.command(arguments,').length-1,spec.dispatch.length,row.id);
    assert.equal(result.split('window.palaceBench.hits(').length-1,2,row.id);
    assert.equal(result.split('window.palaceBench.model(').length-1,1,row.id);
    assert.equal(result.split('window.palaceBench.renderer(').length-1,1,row.id);
  }
});


test('published viewer lighting hooks preserve the pinned instrument program',async()=>{
  for(const id of ['14-01','07-14']){
    const file='equipment-revised/'+id+'/'+packages[id].script;
    const source=await readFile(new URL('../public/'+file,import.meta.url),'utf8');
    const {code}=adaptStaticScript(source,file);
    assert.notEqual(source,code);
    assert.equal(originalInstrumentProgram(id,code),source);
  }
});
