import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROUTING,
  generatePattern,
  hitContact,
  normalizedContact,
} from '../src/lib/designer/model.js';
import { getShanks, normalizeDevice } from '../src/lib/designer/device.js';
import { routeDesign } from '../src/lib/designer/routing.js';
import { optimizeRouting } from '../src/lib/designer/optimizer.js';
import { checkDesign } from '../src/lib/designer/checks.js';

// Independent of the router's spatial hash and distance helpers. Compare
// every same-layer segment pair, including points along the rounded corners.
function distance(p, a, b) {
  const x = b.x - a.x,
    y = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}
function separation(a, b, c, d) {
  const v = { x: b.x - a.x, y: b.y - a.y },
    w = { x: d.x - c.x, y: d.y - c.y };
  const det = w.y * v.x - v.y * w.x;
  if (det) {
    const t = ((c.x - a.x) * w.y - (c.y - a.y) * w.x) / det;
    const u = ((c.x - a.x) * v.y - (c.y - a.y) * v.x) / det;
    if (t > 0 && t < 1 && u > 0 && u < 1) return 0;
  }
  return Math.min(distance(a, c, d), distance(b, c, d), distance(c, a, b), distance(d, a, b));
}
function checkClearance(routes, gap) {
  const segments = [];
  for (const t of routes) {
    if (t.status !== 'routed') continue;
    for (let j = 1; j < t.points.length; j++) {
      const a = t.points[j - 1],
        b = t.points[j];
      segments.push({
        a,
        b,
        t,
        minX: Math.min(a.x, b.x),
        minY: Math.min(a.y, b.y),
        maxX: Math.max(a.x, b.x),
        maxY: Math.max(a.y, b.y),
      });
    }
  }
  segments.sort((a, b) => a.minX - b.minX);
  for (let i = 0; i < segments.length; i++) {
    const a = segments[i];
    for (let j = i + 1; j < segments.length; j++) {
      const b = segments[j],
        need = gap + (a.t.width + b.t.width) / 2 - 1e-5;
      if (b.minX > a.maxX + need) break;
      if (a.t === b.t || a.t.layer !== b.t.layer || a.minY > b.maxY + need || b.minY > a.maxY + need)
        continue;
      const d = separation(a.a, a.b, b.a, b.b);
      assert.ok(d >= need, `${a.t.contactId} / ${b.t.contactId}: ${d} µm`);
    }
  }
}

test('one metal plane can fan all 64 sites to the left without shorting adjacent turns', () => {
  const c = generatePattern({}),
    r = { ...DEFAULT_ROUTING, layers: 1, arrangement: 'left' };
  const result = routeDesign(c, r);
  assert.equal(checkDesign(c, r, result).routed, 64);
  assert.ok(result.routes.every((t) => t.layer === 1 && t.side === 'left'));
  checkClearance(result.routes, r.gap);
  for (const t of result.routes) {
    const p = t.points[0];
    assert.ok(hitContact(c[t.channel - 1], p.x, p.y));
    for (const other of c) {
      if (t.contactId === other.id) continue;
      for (let j = 1; j < t.points.length; j++) {
        assert.ok(distance(other, t.points[j - 1], t.points[j]) >= other.w / 2 + r.width / 2 + r.gap - 1e-6);
      }
    }
  }
});

test('the original 256-site, four-bank drawing completes with independent layer spacing', () => {
  const c = generatePattern({ rows: 16, cols: 16, pitchX: 250, pitchY: 250, w: 40 });
  const r = {
    ...DEFAULT_ROUTING,
    arrangement: 'four-sides',
    width: 3,
    gap: 3,
    padPitch: 80,
    padWidth: 30,
    bankDistance: 1600,
  };
  const progress = [],
    result = routeDesign(c, r, (p) => progress.push(p));
  const checks = checkDesign(c, r, result);
  assert.equal(checks.routed, 256);
  assert.equal(checks.errors, 0);
  assert.deepEqual(progress.at(-1), { done: 256, total: 256 });
  assert.ok(progress.every((p, i) => i === 0 || p.done > progress[i - 1].done));
  checkClearance(result.routes, r.gap);
});

test('comparison retains locks and process settings and can be reproduced by applying its settings', () => {
  const c = generatePattern({ rows: 3, cols: 6 });
  c[0].exit = 'left';
  c[0].layer = 2;
  c[5].exit = 'bottom';
  const r = { ...DEFAULT_ROUTING, arrangement: 'left', order: 'reverse', layers: 2, style: 'straight' };
  const original = structuredClone({ c, r });
  const { result, checks, optimization: o } = optimizeRouting(c, r);
  assert.deepEqual({ c, r }, original);
  assert.ok(o.improved && o.best.routed > o.baseline.routed);
  assert.equal(o.best.routed, checks.routed);
  assert.ok(o.trials.length > 1 && o.trials.length <= 7);
  assert.ok(o.trials.every((t) => t.routed <= o.best.routed));
  for (const key of [
    'width',
    'gap',
    'layers',
    'padPitch',
    'padWidth',
    'padHeight',
    'style',
    'sheetResistance',
  ]) {
    assert.equal(o.routing[key], r[key]);
  }
  assert.equal(result.routes[0].side, 'left');
  assert.equal(result.routes[0].layer, 2);
  assert.equal(result.routes[5].side, 'bottom');
  assert.deepEqual(routeDesign(c, o.routing), result);
  checkClearance(result.routes, r.gap);
});

test('a locked unavailable layer stays unresolved rather than moving silently', () => {
  const c = [normalizedContact({ id: 'site', x: 0, y: 0, layer: 3 })],
    r = { ...DEFAULT_ROUTING, layers: 2 };
  const { result, checks, optimization } = optimizeRouting(c, r);
  assert.equal(result.routes[0].status, 'unrouted');
  assert.equal(result.routes[0].layer, 3);
  assert.equal(result.pads[0].layer, 3);
  assert.equal(optimization.improved, false);
  assert.ok(checks.issues.some((i) => i.code === 'layer'));
});

test('shanks route inside their own stems and reject unsupported sites and exits', () => {
  const shanks = getShanks(
    normalizeDevice({
      family: 'penetrating',
      shankCount: 2,
      shankPitch: 250,
      shankWidth: 90,
      baseY: -500,
      length: 1100,
      tipLength: 150,
    })
  );
  const c = generatePattern({ rows: 6, cols: 2, pitchX: 250, pitchY: 125, w: 18 });
  const r = { ...DEFAULT_ROUTING, width: 3, gap: 3, layers: 3, padPitch: 50, padWidth: 32 };
  const geometry = { shanks },
    result = routeDesign(c, r, () => {}, geometry);
  const checks = checkDesign(c, r, result, geometry);
  assert.equal(checks.routed, 12);
  assert.equal(checks.errors, 0);
  for (const route of result.routes) {
    assert.equal(route.side, 'top');
    const s = shanks[c[route.channel - 1].col];
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1],
        b = route.points[i];
      for (let j = 0; j <= 20; j++) {
        const y = a.y + ((b.y - a.y) * j) / 20;
        if (y < s.baseY) continue;
        const x = a.x + ((b.x - a.x) * j) / 20;
        assert.ok(Math.abs(x - s.x) + r.width / 2 <= s.width / 2);
      }
    }
  }
  const oversized = { ...r, bankDistance: 100, padHeight: 300 };
  const short = routeDesign(c, oversized, undefined, geometry);
  assert.ok(checkDesign(c, oversized, short, geometry).issues.some((i) => i.code === 'shank-pad'));
  c[0].exit = 'left';
  c[1].y = 599;
  const bad = routeDesign(c, r, () => {}, geometry);
  const report = checkDesign(c, r, bad, geometry);
  assert.ok(report.issues.some((i) => i.code === 'shank-bank'));
  assert.ok(report.issues.some((i) => i.code === 'shank-site'));
  assert.ok(bad.routes.slice(0, 2).every((t) => t.status === 'unrouted'));
});

test('windows on the path trigger a detour on every plane or a direct conflict', () => {
  const c = [normalizedContact({ id: 'E1', exit: 'top', w: 30 })];
  const r = { ...DEFAULT_ROUTING, style: 'manhattan' };
  const light = { shape: 'circle', x: 0, y: -225, w: 80, h: 80, rotation: 0, contactId: 'E1' };
  const geometry = { lights: [light] },
    t = routeDesign(c, r, () => {}, geometry).routes[0];
  assert.equal(t.status, 'routed');
  assert.ok(t.length > routeDesign(c, r).routes[0].length);
  for (let i = 1; i < t.points.length; i++)
    assert.ok(distance(light, t.points[i - 1], t.points[i]) >= light.w / 2 + r.width / 2 + r.gap - 1e-6);
  const blocked = routeDesign(c, { ...r, style: 'straight' }, () => {}, geometry);
  assert.equal(blocked.routes[0].status, 'conflict');
});

test('bank corners, pad-to-site collisions and unsupported rounded corners are reported', () => {
  const c = generatePattern({ rows: 1, cols: 2, w: 40 });
  const pads = [
    { contactId: 'E1', x: 75, y: 0, w: 20, h: 20, side: 'top' },
    { contactId: 'E2', x: 75, y: 10, w: 20, h: 20, side: 'left' },
  ];
  const r = { ...DEFAULT_ROUTING, substrateMargin: 0, substrateRadius: 100 };
  const checks = checkDesign(c, r, { pads, routes: [] });
  for (const code of ['pad-site', 'pad-banks', 'substrate-edge'])
    assert.ok(checks.issues.some((i) => i.code === code));
});

test('the worker proposes a longer stand-off for oversized pads without changing the source', async () => {
  const contacts = generatePattern({ layout: 'line', count: 4, pitchX: 100 }).map((c) => ({
    ...c,
    exit: 'top',
  }));
  const routing = {
    ...DEFAULT_ROUTING,
    style: 'straight',
    layers: 1,
    padPitch: 100,
    padHeight: 220,
    bankDistance: 100,
  };
  const original = globalThis.self,
    messages = [];
  try {
    globalThis.self = { postMessage: (m) => messages.push(structuredClone(m)) };
    await import('../src/lib/designer/worker.js');
    self.onmessage({
      data: { job: 17, contacts, routing, optimize: true, geometry: { shanks: [], lights: [] } },
    });
    assert.ok(messages.every((m) => m.job === 17));
    const { optimization: o, checks } = messages.at(-1);
    assert.ok(o?.improved);
    assert.equal(o.baseline.bankDistance, 100);
    assert.ok(o.baseline.errors > 0 && o.best.errors === 0);
    assert.equal(checks.errors, 0);
    assert.ok(o.best.bankDistance > 100);
    assert.equal(routing.bankDistance, 100);
    const progress = messages.slice(0, -1).map((m) => m.progress);
    assert.equal(progress.at(-1).trial, o.trials.length);
    assert.equal(progress.at(-1).done, progress.at(-1).total);
    assert.ok(progress.every((p, i) => i === 0 || p.done > progress[i - 1].done));
    assert.ok(o.trials.includes(o.best));
    messages.length = 0;
    self.onmessage({ data: { job: 18, contacts, routing } });
    assert.equal(messages.at(-1).job, 18);
    assert.equal(messages.at(-1).optimization, undefined);
    assert.equal(messages.at(-1).checks.errors, o.baseline.errors);
  } finally {
    if (original === undefined) delete globalThis.self;
    else globalThis.self = original;
  }
});

test('a trace too thick for a ring wall cannot be reported as a clear connection', () => {
  const contacts = [normalizedContact({ shape: 'ring', w: 100, inner: 92 })];
  const r = { ...DEFAULT_ROUTING, width: 8 };
  const result = routeDesign(contacts, r);
  assert.equal(result.routes[0].status, 'unrouted');
  assert.ok(checkDesign(contacts, r, result).issues.some((i) => i.code === 'ring-lead'));
});

test('both participants in a direct same-plane crossing are marked for review', () => {
  const contacts = generatePattern({ layout: 'line', count: 2 });
  const r = { ...DEFAULT_ROUTING, style: 'straight', arrangement: 'top', order: 'reverse', layers: 1 };
  assert.deepEqual(
    routeDesign(contacts, r).routes.map((t) => t.status),
    ['conflict', 'conflict']
  );
  const independent = routeDesign(contacts, { ...r, layers: 2 });
  assert.deepEqual(
    independent.routes.map((t) => t.status),
    ['routed', 'routed']
  );
});
