import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {decodePerceptReference} from '../src/lib/retinal-implant/percept.mjs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const html=read('dist/simulations/retinal-implant/index.html').toString();
const methods=read('dist/simulations/retinal-implant/methods/index.html').toString();
assert.match(html,/Vision Laboratory/);
// Clients may still have the pre-merge modules cached at their original URLs.
for (const [lab, entry, dependency] of [
  ['vision-lab','main.js','interfaces.js'],
  ['retina-design','main.mjs','bench.mjs'],
]) {
  assert(html.includes(entry+'?v='), 'Version the '+lab+' entry script');
  const script = read('dist/assets/'+lab+'/v1/'+entry).toString();
  assert(script.includes(dependency+'?v='), 'Version the '+lab+' frame transfer module');
}
assert.doesNotMatch(html,/Whole arrays|data-retina-lab|id="arrays"/);
const chapters = ['vision','fields','surgery','rd-lab','bench','rank','device','field','axon','decoder','fab','data'];
let previous = -1;
for (const id of chapters) {
  const pos = html.indexOf('id="'+id+'"');
  assert(pos > previous, 'Missing or misplaced chapter: '+id);
  previous = pos;
}
assert.match(html, /value="mono" selected[^>]*>Positive only/);
assert.match(html, /id="rd-ends">0 to \+9 mV/);
assert.match(read('dist/simulations/retinal-implant/design/index.html').toString(), /#rd-lab/);
assert.match(methods,/pulse2percept 0\.11\.0/);assert.match(methods,/18\.09–26\.84%/);assert.match(methods,/patient validation/);assert.match(methods,/full-space/);
const manifest=JSON.parse(read('dist/assets/retinal-implant/axon-reference.json'));
const chunks=manifest.storage.chunks.map(c=>{const a=read('dist/assets/retinal-implant/'+c.file);assert.deepEqual(a,read('public/assets/retinal-implant/'+c.file));assert(a.length<=65536);return a;});
const ref=await decodePerceptReference(manifest,Buffer.concat(chunks));assert.equal(ref.manifest.dataSha256,manifest.dataSha256);
assert.match(read('dist/assets/retinal-implant/PULSE2PERCEPT-LICENSE.txt').toString(),/Redistribution and use/);
assert.doesNotThrow(()=>JSON.parse(read('dist/assets/retinal-implant/axon-display.json')));
const files=readdirSync(new URL('dist/_astro/',root)).filter(f=>f.endsWith('.js'));
for (const file of ['vision-lab/v1/phys/worker.js','retina-design/v1/bench-worker.mjs','retina-design/v1/bench.mjs']) {
  assert.deepEqual(read('dist/assets/'+file), read('public/assets/'+file));
}
assert(!files.some(f=>f.includes('UnifiedRetinaLaboratory')),'Whole arrays must not be bundled');
assert.match(read('dist/simulations/index.html').toString(),/\/simulations\/retinal-implant\//);
assert.match(methods,/new biological coupling is a research prototype/i);
assert(!files.some(f=>f.includes('RetinalImplantLaboratory')),'Retired electrical UI must not be bundled');
console.log('Retinal build verified: routes, trial sections, workers, catalog, all compressed chunks, reconstructed checksum and upstream license.');
