import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'three/addons/libs/fflate.module.js';
import { archive, downloads, reviews, revision, sources } from '../src/lib/research/edition.mjs';
import { checkedFile, csvIndex, volumeZip } from '../src/lib/research/files.mjs';

test('the dated guide supplies independent ZIPs for all 27 topics and a complete file index', () => {
  assert.match(revision, /^[0-9a-f]{40}$/);
  assert.equal(Object.keys(sources).length, 8897);
  assert.equal(reviews.length, 27);
  for (const item of reviews) {
    const zip = unzipSync(downloads.get(item.name).body);
    assert.ok(zip['READ-ME.md'] && zip['SHA256SUMS.txt']);
    for (const path of item.paths) assert.equal(zip[path].length, sources[path], path);
    assert.ok(item.code.includes(revision));
  }
  assert.deepEqual(JSON.parse(downloads.get('source-index.json').body), sources);
  assert.ok(downloads.get('rebuild_archive.py').body.includes(revision));
});

test('all 97 files match the original neuron manifest, in three disjoint volumes', () => {
  const manifest = JSON.parse(readFileSync('public/simulations/neuron-selectivity/methods/manifest.json'));
  assert.deepEqual(archive.map(({volume, ...entry}) => entry), manifest);
  assert.equal(new Set(archive.map(f => f.name)).size, 97);
  assert.deepEqual(['Studies','Data','Replays'].map(v => archive.filter(f => f.volume === v).length), [54, 21, 22]);
  assert.equal(archive.filter(f => f.paths.length > 1).length, 18);
});

test('bulk downloads check each file before adding it and reject corruption', async t => {
  const root = new URL('https://example.org/public/simulations/neuron-selectivity/methods/');
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync('.' + url.pathname)));
  const items = ['Methods-and-Solver.zip', 'Order-Data.zip', 'Neuron-Interference-Study.html'].map(name => archive.find(f => f.name === name));
  const controller = new AbortController();
  const zip = await volumeZip(items, root, controller.signal, () => {});
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()));
  for (const item of items) assert.equal(files[item.name].length, item.size);
  assert.equal(strFromU8(files['SHA256SUMS.txt']), items.map(f => f.sha256 + '  ' + f.name + '\n').join(''));
  await assert.rejects(checkedFile({...items[0], size:1}, root), /size differs/);
  await assert.rejects(checkedFile({...items[0], sha256:'bad'}, root), /Checksum/);
  controller.abort();
  await assert.rejects(volumeZip(items, root, controller.signal, () => {}), {name:'AbortError'});
});

test('filtered CSV keeps double quotes, the public URL and the frozen revision', () => {
  const csv = csvIndex([{name:'a,"b".txt', size:42, section:'docs', url:'https://example.org'}], revision);
  assert.ok(csv.endsWith('"docs","a,""b"".txt","42","","https://example.org","' + revision + '"'));
});

test('the two edited trees download as original HTML bytes with live checksums', async t => {
  const localRoot = 'https://example.org/research-downloads/';
  const raw = 'https://example.org/dated/';
  const { currentTrees } = await import('../src/lib/research/edition.mjs');
  assert.deepEqual(currentTrees, ['Control-Tree-02.html', 'Neural-Control-Tree.html']);
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(url.href.startsWith(localRoot));
    return new Response(downloads.get(url.pathname.split('/').at(-1)).body);
  });
  const items = currentTrees.map(name => ({...archive.find(item => item.name === name), localRoot}));
  const entries = unzipSync(new Uint8Array(await (await volumeZip(items, raw, new AbortController().signal, () => {})).arrayBuffer()));
  for (const item of items) {
    const html = strFromU8(entries[item.name]);
    assert.equal(html, readFileSync('public/simulations/neuron-selectivity/methods/files/' + item.name, 'utf8'));
    assert.doesNotMatch(html, /Separate question about ChatGPT use/);
  }
});
