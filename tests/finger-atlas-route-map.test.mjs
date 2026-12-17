import test from 'node:test';
import assert from 'node:assert/strict';
import { createAtlasModel } from '../src/lib/finger-atlas-v4/model.mjs';
import { itinerary } from '../src/lib/finger-atlas-v4/guide.mjs';
import { routeMap } from '../src/lib/finger-atlas-v4/route-map.mjs';

const model = createAtlasModel();
const cells = new Map(model.cells.map((cell) => [cell.id, cell]));

function labels(svg) {
  return [...svg.matchAll(/<g\b[^>]*\bdata-region="[^"]+"[^>]*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
  );
}

test('pathway plate follows each itinerary in tab order and playback order', () => {
  for (const route of model.routes) {
    const { steps, tip, segment, nerve } = itinerary(route, cells);
    for (const compact of [false, true]) {
      const svg = routeMap({ kind: route.kind, receptor: tip, segment, nerve, compact });
      const stops = labels(svg);
      assert.deepEqual(
        stops.map((s) => s['data-region']),
        steps.map((s) => s.region),
        route.id,
      );
      const fractions = stops.map((s) => Number(s['data-fraction']));
      assert.equal(fractions[0], 0);
      assert.equal(fractions.at(-1), 1);
      for (const [i, stop] of stops.entries()) {
        const occurrence = steps.slice(0, i).filter((step) => step.region === steps[i].region).length;
        assert.equal(Number(stop['data-occurrence']), occurrence);
        assert.equal(stop.role, 'button');
        assert.equal(stop.tabindex, '0');
        assert.ok(stop['aria-label']);
        if (i) assert.ok(fractions[i] > fractions[i - 1], route.id);
      }

      // The animation uses one continuous path between the two end stations.
      const d = svg.match(/<path id="signal-path" d="([^"]+)"/)[1];
      assert.equal(d.match(/M/g).length, 1);
      assert.ok(d.startsWith('M' + stops[0]['data-point'].replace(',', ' ')));
      assert.ok(d.endsWith(stops.at(-1)['data-point'].replace(',', ' ')));
    }
  }
});

test('the two cervical stops can be selected independently in nociceptive and motor pathways', () => {
  for (const kind of ['pain', 'motor']) {
    for (const occurrence of [0, 1]) {
      const svg = routeMap({ kind, active: 'spinal', occurrence });
      const current = labels(svg).filter((stop) => stop['aria-current'] === 'step');
      assert.deepEqual(
        current.map((s) => [s['data-region'], Number(s['data-occurrence'])]),
        [['spinal', occurrence]],
      );
    }
  }
});
