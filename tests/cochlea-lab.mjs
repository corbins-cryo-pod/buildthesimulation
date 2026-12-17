// Cross-check the deployed array, cached cable profiles and the IDs printed in the UI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { D, prepare } from '../src/lib/cochlea-lab/data.js';
import { WholeArray, CurvedArray, CochleaPlace } from '../src/lib/cochlea-lab/science/index.js';
import electrodes from '../src/lib/cochlea-lab/models/electrodes.js';

test('cochlea chapters request only their own data and share successful transfers', async (t) => {
  const requests = [];
  let offline = true;
  t.mock.method(globalThis, 'fetch', async (path) => {
    assert.ok(path.startsWith('/assets/cochlea-lab/v1/'));
    const filename = path.split('/').pop();
    requests.push(filename);
    if (offline) return new Response(null, { status: 503 });
    return new Response(await readFile(new URL('../public' + path, import.meta.url)));
  });

  await prepare('spiral');
  assert.deepEqual(requests, []);
  await assert.rejects(prepare('electrodes'), /503/);
  assert.equal(D.fibers, undefined);
  offline = false;
  requests.length = 0;
  await Promise.all([prepare('electrodes'), prepare('fibers')]);
  assert.deepEqual(requests, ['fibers.bin']);
  const { layout, contact } = electrodes({ length: 22, offset: 0, contact: 13 });
  assert.equal(layout.contacts.length, 16);
  assert.equal(contact.nearestID, 'G19065');
  assert.equal(Math.round(contact.freq), 1041);
  assert.ok(layout.contacts.every((x, j, a) => j === 0 || x.freq < a[j - 1].freq));
  for (const hz of [125, 1000, 4000]) {
    assert.ok(Math.abs(CochleaPlace.freq(CochleaPlace.place(hz)) - hz) < 1e-6);
  }

  await prepare('pulse');
  assert.deepEqual(requests, ['fibers.bin', 'array-peaks.bin', 'array-sites.bin']);
  assert.throws(() => WholeArray.evaluate({ ...layout, length: 23 }, 13), /Unmatched/);
  for (const boundary of ['sealed', 'held']) {
    for (const band of layout.contacts) {
      const response = WholeArray.evaluate(layout, band.idx, boundary);
      assert.equal(response.peak.length, 31500);
      assert.notEqual(response.leader, response.near);
      const sample = response.inspect(response.leader);
      assert.equal(sample.profile.length, 97);
      assert.ok(Math.abs(sample.profile[sample.at] - response.high) < 1e-6);
      if (band.idx === 13 && boundary === 'sealed') {
        assert.equal(CurvedArray.body(response.leader), 'G18735');
        assert.equal(response.rank[response.near], 580);
        assert.equal(response.half, 617);
      }
    }
  }
  assert.equal(D.trains, undefined);
  assert.equal(D.scan, undefined);
  await prepare('trains');
  assert.equal(D.trains.length, 147);
  await prepare('scan');
  assert.equal(D.scan.id, 'F07');
  assert.deepEqual(requests.slice(3), ['trains.json', 'scan.json']);
});
