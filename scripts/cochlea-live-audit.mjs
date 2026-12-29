// Reproducible model checks. Run from the repository root with
// node scripts/cochlea-live-audit.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D } from '../src/lib/cochlea-lab/data.js';
import { makeStream, traits, band, tags, frequency, initial } from '../src/lib/cochlea-lab/live/model.js';
import { FIBERS } from '../src/lib/cochlea-lab/science/trial.js';
import { SignalWindow } from '../src/lib/sensory/stream.js';
D.fibers = readFileSync(new URL('../public/assets/cochlea-lab/v1/fibers.bin', import.meta.url));

function run(options, ms) {
  const source = makeStream(options),
    history = new SignalWindow(FIBERS, 550000);
  const counts = new Uint32Array(FIBERS),
    bands = new Uint32Array(140);
  const last = new Float64Array(FIBERS).fill(-Infinity),
    triggers = [0, 0, 0],
    classes = [0, 0, 0];
  let shortest = Infinity,
    largest = 0,
    total = 0;
  for (let j = 0; j < ms; j += 16) {
    const b = source.next(Math.min(ms - j, 16));
    history.append(b);
    history.seek(b.end);
    largest = Math.max(largest, history.blocks.length);
    for (let k = 0; k < b.ids.length; k++) {
      const id = b.ids[k],
        tag = b.tags[k];
      shortest = Math.min(shortest, b.times[k] - last[id]);
      last[id] = b.times[k];
      counts[id]++;
      triggers[tag]++;
      total++;
      if (tag === 1) bands[band(id)]++;
    }
  }
  for (let i = 0; i < FIBERS; i++) classes[traits(i).group] += counts[i];
  assert.ok(shortest >= 330);
  assert.ok(largest <= 36);
  assert.equal(
    total,
    triggers.reduce((a, b) => a + b, 0),
  );
  const peak = bands.indexOf(Math.max(...bands));
  const tail = history.counts(history.end - 100000);
  let tracked = 0;
  for (let i = 0; i < FIBERS; i++) history.visit(i, tail.start, tail.end, () => tracked++);
  assert.equal(
    tracked,
    tail.total.reduce((a, b) => a + b, 0),
  );
  return {
    stimulus: options.signal,
    frequencyHz: ['tone', 'modulated', 'chord'].includes(options.signal) ? options.hz : null,
    ms,
    events: total,
    active: counts.filter(Boolean).length,
    byTrigger: Object.fromEntries(tags.map((t, i) => [t, triggers[i]])),
    classMeansHz: classes.map((n, k) => +((n * 1000) / ms / [17500, 7000, 7000][k]).toFixed(3)),
    evokedPeakHz: bands[peak] ? Math.round(frequency(225 * peak + 112)) : null,
    shortestUs: shortest,
    largest,
    tailCount: tracked,
  };
}
const acoustic = [];
for (const [signal, hz, ms] of [
  ['silence', undefined, 1000],
  ['tone', 500, 240],
  ['tone', 1000, 240],
  ['tone', 4000, 240],
  ['modulated', 1000, 240],
  ['chord', 1000, 240],
  ['noise', undefined, 240],
  ['click', undefined, 240],
  ['sweep', undefined, 3200],
]) {
  const r = run({ signal, hz: hz ?? initial.hz }, ms);
  if (signal === 'tone') assert.ok(Math.abs(Math.log2(r.evokedPeakHz / hz)) < 0.35);
  if (signal === 'silence') assert.equal(r.byTrigger.acoustic, 0);
  acoustic.push(r);
  console.error('Completed', signal, hz ?? '', r.events, r.active);
}
// Sweep simulated current in the implant-only condition. For an isolated
// pulse with zero initial voltage, threshold crossings should be nested
// as current rises. Compare IDs as well as counts to catch misindexing.
const currentsUA = [0, 110, 220, 330];
const electric = {};
for (const mode of ['mono', 'partial', 'tripolar']) {
  const counts = [];
  for (let contact = 0; contact < 16; contact++) {
    const row = [];
    let previous = new Set();
    for (const amp of currentsUA) {
      const stream = makeStream({
        condition: 'implant',
        signal: 'silence',
        mode,
        contact,
        amp,
        train: false,
      });
      assert.equal(stream.trigger(), amp > 0);
      const pulse = stream.next(1);
      assert.deepEqual(pulse.pulses, amp ? [40] : []);
      assert.ok(pulse.times.every((t) => t === 40));
      assert.ok(pulse.tags.every((t) => t === 2));
      const hit = new Set(pulse.ids);
      assert.equal(hit.size, pulse.ids.length);
      if (!amp) assert.equal(hit.size, 0);
      for (const id of previous)
        assert.ok(hit.has(id), 'A previously active fiber disappeared at higher current');
      row.push(hit.size);
      previous = hit;
    }
    counts.push({ contact: 'C' + (contact + 1), recruited: row });
  }
  electric[mode] = counts;
  console.error('Completed', mode, counts.map((r) => r.recruited[2]).join(' '));
}
console.log(
  JSON.stringify(
    {
      seed: initial.seed,
      levelDb: initial.spl,
      acoustic,
      implant: { phaseUs: initial.width, gapUs: 8, currentsUA, returns: electric },
    },
    null,
    2,
  ),
);
