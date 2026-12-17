import assert from 'node:assert/strict';
import test from 'node:test';
import { paintComparison, pickComparison } from '../src/lib/cochlea-lab/comparison.js';

const modes = ['healthy', 'residual', 'implant', 'combined'];
const trial = { durationMs: 320 };

test('comparison maps share time and basal-to-apical fiber coordinates across screen sizes', () => {
  for (const [w, h] of [
    [300, 344],
    [640, 530],
    [1100, 850],
  ]) {
    const pick = (x, y) => pickComparison(x, y, w, h, trial);
    const ys = Array.from({ length: h }, (_, i) => i);
    const xs = Array.from({ length: w }, (_, i) => i);
    const center = w / 2;
    const input = ys.find((y) => 'timeMs' in pick(center, y));
    assert.deepEqual(Object.keys(pick(center, input)), ['timeMs']);
    const axis = xs.filter((x) => 'timeMs' in pick(x, input));
    const middle = (axis[0] + axis.at(-1)) / 2;
    assert.equal(pick(axis[0], input).timeMs, 0);
    assert.equal(pick(axis.at(-1), input).timeMs, 320);
    let end = input;
    for (const condition of modes) {
      const rows = ys.filter((y) => pick(center, y).condition === condition);
      const first = rows[0],
        last = rows.at(-1) + 1;
      assert.ok(first > end);
      assert.deepEqual(pick(5, first), { condition });
      assert.deepEqual(pick(middle, first), { timeMs: 160, condition, index: 0 });
      assert.deepEqual(pick(middle, (first + last) / 2), { timeMs: 160, condition, index: 15750 });
      assert.equal(pick(middle, last - 0.00001).index, 31499);
      end = last;
    }
    assert.deepEqual(pick(middle, 0), {});
    assert.deepEqual(pick(middle, h - 2), {});
    assert.deepEqual(pick(-1, end), {});
  }
});

test('all conditions use one color scale and replay reuses the heatmaps', (t) => {
  const pixels = [];
  const noop = () => {};
  const ctx = {
    save: noop,
    restore: noop,
    setTransform: noop,
    getTransform: () => ({ a: 1, d: 1 }),
    fillText: noop,
    fillRect: noop,
    strokeRect: noop,
    moveTo: noop,
    lineTo: noop,
    drawImage: noop,
    beginPath: noop,
    fill: noop,
    stroke: noop,
    arc: noop,
    setLineDash: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: ({ data }) => pixels.push(data),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => {
    delete globalThis.document;
  });
  const result = { ...trial, samples: new Float32Array(10240), pulses: [], responses: {} };
  modes.forEach((key, i) => {
    const heat = new Uint16Array(100 * 160);
    heat.set([0, 1, 16, 512, 600, i * 70]);
    result.responses[key] = { heat, total: 1129 + i * 70, recruited: 300 };
  });
  for (const condition of modes) {
    paintComparison(ctx, 1100, 850, result, { condition, timeMs: 10, index: 19064 });
  }
  assert.equal(pixels.length, 4);
  for (const tile of pixels) {
    assert.deepEqual(tile.slice(0, 20), pixels[0].slice(0, 20));
    assert.notDeepEqual(tile.slice(0, 4), tile.slice(4, 8));
    assert.deepEqual(tile.slice(12, 16), tile.slice(16, 20));
  }
  assert.notDeepEqual(pixels[0].slice(20, 24), pixels[1].slice(20, 24));
});
