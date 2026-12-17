// Static artifact graph assertions; numerical checks and browser QA are separate.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { SPECIMEN_VIEWS } from '../src/lib/cochlear/specimen.js';
import { MODEL_VERSION } from '../src/lib/cochlear/config.js';
const root = 'dist', route = '/simulations/cochlear-implant/';
const page = (subpath = '') => readFileSync(root + route + subpath + 'index.html', 'utf8');
const html = page(), processor = page('processor/'), methods = page('methods/'), gallery = page('references/');
const linked = (from, suffix) => assert.ok(from.includes('href="' + route + suffix + '"'), 'Missing cochlear link ' + suffix);

// The multiscale viewer is the landing page. The active solver has its own workbench.
assert.match(html, /Cochlear Implant Laboratory/);
assert.match(html, /class="[^"]*\bbrief-name\b/);
assert.match(html, /id="cochlea-lab"/);
assert.doesNotMatch(html, /component-url="\/_astro\/CochlearLaboratory\./);
assert.match(html, /id="cochlea-template"/);
// Astro must preserve the native title slot inside the shadow template.
assert.match(html, /<h1[^>]+slot="heading"/);
assert.match(html, /<slot[^>]+name="heading"/);
for (const id of ['startTour', 'chapters', 'priorPlate', 'progress', 'nextPlate', 'modeSwitch', 'shared']) {
  assert.ok(html.includes('id="' + id + '"'), 'Missing laboratory navigation ' + id);
}
linked(html, 'references/');
const trialModules = [...html.matchAll(/src="(\/_astro\/[^"]+\.js)"/g)].map(([, src]) => src);
const trialWorker = trialModules.map(src => readFileSync(root + src, 'utf8').match(/\/_astro\/trial-worker-[\w-]+\.js/)?.[0]).find(Boolean);
assert.ok(trialWorker && statSync(root + trialWorker).size > 1000, 'Missing shared-trial worker');
const base = root + '/assets/cochlea-lab/v1/';
const files = [
  'scan.json', 'trains.json', 'fibers.bin', 'array-peaks.bin', 'array-sites.bin',
  'micrographs/Human-IHC-TEM.webp', 'micrographs/Human-Stereocilia.jpg',
  ...['spiral','electrodes','pulse','scan','ossicles','section','corti','bundle','ribbon','population','fibers','stimulus']
    .map(id => 'plates/' + id + '.webp'),
];
for (const filename of files) {
  const size = statSync(base + filename).size;
  assert.ok(size > 0 && size < 25 * 1024 * 1024, 'Invalid static asset size for ' + filename);
}
linked(html, 'processor/');
linked(html, 'methods/');
linked(processor, '');
linked(processor, 'methods/');
linked(methods, 'processor/');
linked(methods, '#electrodes/0');
assert.match(processor, /client="load"/);
assert.ok(processor.includes(`data-model-version="${MODEL_VERSION}"`));
assert.match(methods, /unbounded, homogeneous/); assert.match(methods, /0 mV/); assert.match(methods, /cosine/i); assert.match(methods, /10\.3389\/fnins\.2019\.01173/);
assert.match(methods, /OpenEar ZETA/); assert.match(methods, /CC BY 4\.0/); assert.match(methods, /19 physical pads/);
assert.match(methods, /id="anatomy"/); assert.match(methods, /id="implants"/);
const atlas = JSON.parse(readFileSync(`${root}/assets/cochlear/openear-zeta-atlas.json`, 'utf8'));
assert.equal(atlas.schema, 'cochlear-anatomy-atlas-v1'); assert.equal(atlas.units, 'mm');
assert.ok(atlas.meshes.some(mesh => mesh.id === 'scala-tympani' && mesh.indices.length > 1000), 'Missing measured cochlear surface asset');
for (const {parts} of Object.values(SPECIMEN_VIEWS)) {
  for (const part of parts) {
    const mesh = readFileSync(`${root}/assets/cochlear/specimen/${part}.ply`);
    assert.match(mesh.subarray(0, 80).toString('ascii'), /^ply\nformat binary_little_endian/);
  }
}
for (const chapter of ['scan', 'electrodes', 'section', 'corti', 'population', 'fibers', 'stimulus']) {
  linked(gallery, '#' + chapter + '/0');
}
for (const file of ['bone.ply','section.ply','cast.ply','sections.png']) {
  assert.ok(existsSync(root + '/assets/cochlear/microct/' + file));
}
const plates = new Set([...gallery.matchAll(/src="(\/assets\/cochlear\/plates\/[^"]+)"/g)].map(match => match[1]));
assert.ok(plates.size >= 12);
for (const plate of plates) assert.ok(existsSync(root + plate), plate);
const entry = processor.match(/component-url="\/_astro\/(CochlearLaboratory\.[^"]+\.js)"/)?.[1]; assert.ok(entry, 'Missing hydrated cochlear processor');
const modules = new Map();
function visit(name) { if (modules.has(name)) return; const code = readFileSync(`${root}/_astro/${name}`, 'utf8'); modules.set(name, code); for (const m of code.matchAll(/(?:from\s*|import\s*|import\(\s*)["']\.\/([^"']+\.js)["']/g)) visit(m[1]); }
visit(entry); const code = [...modules.values()].join('\n');
assert.match(code, /openear-zeta-atlas\.json/); assert.match(code, /cochlear-ci632/); assert.match(code, /medel-flex28/); assert.match(code, /ab-mid-scala/);
const worker = code.match(/new Worker\(new URL\(["']\/_astro\/(worker[-.][^"']+\.js)["']/)?.[1]; assert.ok(worker, 'Missing reachable cochlear numerical worker');
const workerCode = readFileSync(`${root}/_astro/${worker}`, 'utf8'); assert.match(workerCode, /rattay-2001-deterministic-65/); assert.match(workerCode, /Conductivity and contact radius must be positive/); assert.match(workerCode, /Solving auditory nerve/);
for (const document of [html, processor, gallery, methods]) {
  for (const m of document.matchAll(/(?:src|component-url|renderer-url)="(\/_astro\/[^"?#]+)/g)) {
    assert.ok(existsSync(path.join(root, m[1])), 'Missing page asset ' + m[1]);
  }
}
for (const font of ['C059-Roman.otf', 'C059-Italic.otf', 'C059-Bold.otf', 'URWGothic-Demi.otf']) assert.ok(existsSync(`${root}/fonts/urw-base35/${font}`));
assert.ok(readFileSync(`${root}/simulations/index.html`, 'utf8').includes(`href="${route}"`), 'Missing simulations catalogue entry');
const search = JSON.parse(readFileSync(root + '/search-index.json', 'utf8'));
for (const suffix of ['', 'processor/', 'methods/']) {
  assert.ok((Array.isArray(search) ? search : search.entries).some(e => e.href === route + suffix), 'Missing search entry ' + route + suffix);
}
console.log(`Cochlear build verified: laboratory, methods, measured atlas, implant references, catalogue, search, local fonts, ${entry}, ${worker}.`);
