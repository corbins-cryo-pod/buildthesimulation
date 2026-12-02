import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { recordingDatasets } from '../src/data/recordings.js';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const catalog = read('dist/devices/index.html');
const devices = new Set();
const oldLibraryLink = /href=["']\/recordings(?:\/|\?|["'])/;
assert.ok(catalog.includes('Has measured recordings'));

for (const entry of recordingDatasets) {
  assert.ok(existsSync(new URL('dist' + entry.dataUrl, root)), `Missing payload ${entry.id}`);
  for (const device of entry.devices) {
    devices.add(device.slug);
    const page = read(`dist/devices/${device.slug}/index.html`);
    for (const marker of [
      'href="#measured-recordings"', `id="recording-${entry.id}"`, `id="viewer-${entry.id}"`,
      device.relationship === 'related' ? 'Related research' : 'Recorded interface',
      `href="${entry.sourceUrl}"`, `href="${entry.licenseUrl}"`,
    ]) assert.ok(page.includes(marker), `${device.slug} is missing ${marker}`);
    assert.ok(catalog.includes(`href="/devices/${device.slug}/#measured-recordings"`), `Missing catalog link to ${device.slug}`);
  }
}

for (const item of readdirSync(new URL('dist/devices/', root), { withFileTypes: true })) {
  if (!item.isDirectory()) continue;
  const page = read(`dist/devices/${item.name}/index.html`);
  assert.equal(page.includes('id="measured-recordings"'), devices.has(item.name), item.name);
  assert.doesNotMatch(page, oldLibraryLink);
}
for (const page of [catalog, read('dist/simulations/index.html'), read('dist/index.html')]) {
  assert.doesNotMatch(page, oldLibraryLink);
}
const utah = read('dist/devices/01-utah-microelectrode-array/index.html');
const neuropixels = read('dist/devices/04-neuropixels-probe/index.html');
for (const [page, id] of [[utah, 'real-recordings'], [utah, 'handwriting-decoder'], [neuropixels, 'neuropixels-recordings']]) {
  assert.ok(page.includes(`href="#${id}"`) && page.includes(`id="${id}"`), `Missing viewer or jump link for ${id}`);
}

const retired = read('dist/recordings/index.html');
assert.ok(!retired.includes('<astro-island'));
const script = retired.match(/<script\b[^>]*>([\s\S]*?)<\/script>/)[1];
function redirectFor(search) {
  let target;
  runInNewContext(script, { URLSearchParams, location: { search, replace: href => { target = href; } } });
  return target;
}
for (const entry of recordingDatasets) {
  assert.equal(redirectFor(`?dataset=${entry.id}`), `/devices/${entry.devices[0].slug}/#recording-${entry.id}`);
}
for (const query of ['', '?dataset=missing', '?dataset=constructor']) {
  assert.equal(redirectFor(query), '/devices/?recordings=1');
}

for (const [name, info] of Object.entries(JSON.parse(read('docs/recordings/ASSET_MANIFEST.json')))) {
  const source = readFileSync(new URL(`public/data/recordings/${name}`, root));
  const built = readFileSync(new URL(`dist/data/recordings/${name}`, root));
  assert.equal(createHash('sha256').update(source).digest('hex'), info.sha256, `Source manifest mismatch: ${name}`);
  assert.ok(source.equals(built), `Build changed data: ${name}`);
}
console.log(`Verified ${recordingDatasets.length} datasets on ${devices.size} device pages, catalog links, legacy bookmarks and recording asset hashes.`);
