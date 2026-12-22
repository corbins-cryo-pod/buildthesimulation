import { assignPads, contactBounds, contactPort, layoutBounds, normalizeRouting, SIDES } from './model.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function simplify(points) {
  const out = [];
  for (const p of points) {
    if (out.length && dist(out[out.length - 1], p) < 1e-6) continue;
    if (out.length > 1) {
      const a = out[out.length - 2],
        b = out[out.length - 1];
      if (
        Math.abs((b.x - a.x) * (p.y - b.y) - (b.y - a.y) * (p.x - b.x)) < 1e-6 &&
        (b.x - a.x) * (p.x - b.x) + (b.y - a.y) * (p.y - b.y) >= 0
      )
        out.pop();
    }
    out.push(p);
  }
  return out;
}
export function roundedPath(points, radius) {
  if (radius <= 0 || points.length < 3) return points;
  const result = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1],
      ab = dist(a, b),
      bc = dist(b, c);
    if (!ab || !bc) continue;
    const r = Math.min(radius, ab * 0.45, bc * 0.45);
    const p = { x: b.x + ((a.x - b.x) * r) / ab, y: b.y + ((a.y - b.y) * r) / ab };
    const q = { x: b.x + ((c.x - b.x) * r) / bc, y: b.y + ((c.y - b.y) * r) / bc };
    result.push(p);
    for (let k = 1; k <= 12; k++) {
      const t = k / 12,
        u = 1 - t;
      result.push({
        x: u * u * p.x + 2 * u * t * b.x + t * t * q.x,
        y: u * u * p.y + 2 * u * t * b.y + t * t * q.y,
      });
    }
  }
  result.push(points[points.length - 1]);
  return simplify(result);
}
export function serpentineTail(points, amplitude, wavelength) {
  if (!amplitude || points.length < 2) return points;
  // Modulate only the longest straight section, retaining both exact endpoints.
  let at = 0,
    longest = 0;
  for (let i = 0; i < points.length - 1; i++)
    if (dist(points[i], points[i + 1]) > longest) {
      longest = dist(points[i], points[i + 1]);
      at = i;
    }
  if (longest < wavelength) return points;
  const a = points[at],
    b = points[at + 1],
    waves = Math.max(1, Math.floor(longest / wavelength)),
    nx = -(b.y - a.y) / longest,
    ny = (b.x - a.x) / longest;
  // Avoid aliasing an undersampled high-frequency wave into apparent metal.
  if (waves > 128) return points;
  const out = points.slice(0, at + 1),
    steps = Math.min(2048, waves * 32);
  for (let i = 1; i < steps; i++) {
    const t = i / steps,
      offset = amplitude * Math.sin(2 * Math.PI * waves * t) * Math.sin(Math.PI * t) ** 2;
    out.push({ x: a.x + (b.x - a.x) * t + nx * offset, y: a.y + (b.y - a.y) * t + ny * offset });
  }
  return out.concat(points.slice(at + 1));
}
export function pathLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += dist(points[i - 1], points[i]);
  return length;
}

class Heap {
  constructor() {
    this.items = [];
  }
  push(item) {
    const a = this.items;
    let i = a.length;
    a.push(item);
    while (i) {
      const parent = (i - 1) >> 1;
      if (a[parent].f <= item.f) break;
      a[i] = a[parent];
      i = parent;
    }
    a[i] = item;
  }
  pop() {
    const a = this.items,
      first = a[0],
      last = a.pop();
    if (!a.length) return first;
    let i = 0;
    while (i * 2 + 1 < a.length) {
      let next = i * 2 + 1;
      if (next + 1 < a.length && a[next + 1].f < a[next].f) next++;
      if (a[next].f >= last.f) break;
      a[i] = a[next];
      i = next;
    }
    a[i] = last;
    return first;
  }
}

// Distances are in µm. Touching a requested clearance exactly is allowed.
// A trace is the polyline with round caps, not just a sequence of grid samples.
const EPS = 1e-7;
const sq = (x) => x * x;
function pointDistance2(p, a, b) {
  const x = b.x - a.x,
    y = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
  return sq(p.x - a.x - t * x) + sq(p.y - a.y - t * y);
}
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
function nearSegment(a, b, c, d, limit2) {
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
  return (
    pointDistance2(a, c, d) < limit2 ||
    pointDistance2(b, c, d) < limit2 ||
    pointDistance2(c, a, b) < limit2 ||
    pointDistance2(d, a, b) < limit2
  );
}

// Segment vs. an axis-aligned envelope. Apply the segment's normal as the
// separating axis after rejecting on X and Y. The box is already inflated.
function throughBox(a, b, box) {
  if (
    Math.max(a.x, b.x) <= box.minX ||
    Math.min(a.x, b.x) >= box.maxX ||
    Math.max(a.y, b.y) <= box.minY ||
    Math.min(a.y, b.y) >= box.maxY
  )
    return false;
  if (a.x === b.x || a.y === b.y) return true;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const mid = dx * (box.minY + box.maxY - 2 * a.y) - dy * (box.minX + box.maxX - 2 * a.x);
  return Math.abs(mid) < Math.abs(dx) * (box.maxY - box.minY) + Math.abs(dy) * (box.maxX - box.minX);
}

// Sparse spatial hash. Long diagonal segments are split for indexing only;
// clearance always uses the original segment and never rasterized endpoints.
class Clearance {
  constructor(unit, pitch) {
    this.unit = unit;
    this.pitch = pitch - EPS;
    this.bins = new Map();
    this.wide = [];
    this.serial = 0;
  }
  visit(minX, minY, maxX, maxY, item, test, layer) {
    const left = Math.floor(minX / this.unit),
      right = Math.floor(maxX / this.unit);
    const top = Math.floor(minY / this.unit),
      bottom = Math.floor(maxY / this.unit);
    if (item && (right - left + 1) * (bottom - top + 1) > 1024) {
      this.wide.push(item);
      return true;
    }
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const key = y * 10000000 + x;
        let bin = this.bins.get(key);
        if (item) {
          if (!bin) {
            bin = [];
            this.bins.set(key, bin);
          }
          const at = item.layer || 0;
          if (bin[at]) bin[at].push(item);
          else bin[at] = [item];
        } else if (bin) {
          if (bin[0]) for (const entry of bin[0]) if (!test(entry)) return false;
          if (bin[layer]) for (const entry of bin[layer]) if (!test(entry)) return false;
        }
      }
    return true;
  }
  box({ minX, minY, maxX, maxY }, owner) {
    this.visit(minX, minY, maxX, maxY, { minX, minY, maxX, maxY, owner });
  }
  segment(a, b, item, test, layer) {
    const { unit } = this;
    const m = item ? this.pitch : 0;
    const chunks = 1 + Math.floor(Math.min(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / (unit * 3));
    let at = a;
    for (let i = 1; i <= chunks; i++) {
      const next =
        i === chunks ? b : { x: a.x + ((b.x - a.x) * i) / chunks, y: a.y + ((b.y - a.y) * i) / chunks };
      if (
        !this.visit(
          Math.min(at.x, next.x) - m,
          Math.min(at.y, next.y) - m,
          Math.max(at.x, next.x) + m,
          Math.max(at.y, next.y) + m,
          item,
          test,
          layer
        )
      )
        return false;
      at = next;
    }
    return true;
  }
  reserve(route) {
    const { points, layer } = route;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const d = this.pitch;
      this.segment(a, b, {
        a,
        b,
        layer,
        route,
        points,
        serial: 0,
        minX: Math.min(a.x, b.x) - d,
        maxX: Math.max(a.x, b.x) + d,
        minY: Math.min(a.y, b.y) - d,
        maxY: Math.max(a.y, b.y) + d,
      });
    }
  }
  clear(a, b, owner, layer) {
    const serial = ++this.serial,
      limit2 = this.pitch * this.pitch;
    const x = Math.min(a.x, b.x),
      X = Math.max(a.x, b.x);
    const y = Math.min(a.y, b.y),
      Y = Math.max(a.y, b.y);
    const test = (f) => {
      if (f.serial === serial || X <= f.minX || x >= f.maxX || Y <= f.minY || y >= f.maxY) return true;
      f.serial = serial;
      if (f.layer) {
        // A later smoothing pass can retire an old polyline in place.
        return (
          f.layer !== layer ||
          f.route.contactId === owner ||
          f.route.points !== f.points ||
          !nearSegment(a, b, f.a, f.b, limit2)
        );
      }
      return f.owner === owner || !throughBox(a, b, f);
    };
    for (const f of this.wide) if (!test(f)) return false;
    return this.segment(a, b, null, test, layer);
  }
}

// A rectangular site envelope (or a square at a trace vertex) fits the shank
// when both lower corners are inside its flat sides and triangular tip.
export function containsSite(s, box) {
  const fraction = Math.min(1, (s.tipY - box.maxY) / s.tipLength);
  const reach = (s.width * fraction) / 2;
  return box.minY >= s.baseY - EPS && box.minX >= s.x - reach - EPS && box.maxX <= s.x + reach + EPS;
}
// The inside offset of a rounded rectangle is another rounded rectangle.
// Convexity makes checking both endpoints sufficient for any straight segment.
export function fitsBoard(b, radius, p, inset = 0) {
  const dx = Math.max(b.minX - p.x, p.x - b.maxX),
    dy = Math.max(b.minY - p.y, p.y - b.maxY);
  if (Math.max(dx, dy) > EPS - inset) return false;
  const r = Math.min(radius, (b.maxX - b.minX) / 2, (b.maxY - b.minY) / 2);
  return r <= inset || sq(Math.max(0, dx + r)) + sq(Math.max(0, dy + r)) <= sq(r - inset + EPS);
}

function fitsShank(s, a, b, half) {
  // The shank is convex. Clip a crossing segment at the board junction;
  // checking only its endpoints could let it cut across a gap between fingers.
  if (a.y > b.y) return fitsShank(s, b, a, half);
  const edge = s.baseY - half;
  if (b.y <= edge) return true;
  const within = (x, y) =>
    Math.abs(x - s.x) + half <= (s.width / 2) * Math.min(1, (s.tipY - y - half) / s.tipLength) + EPS;
  const x = a.y < edge ? a.x + ((b.x - a.x) * (edge - a.y)) / (b.y - a.y) : a.x;
  return within(x, Math.max(edge, a.y)) && within(b.x, b.y);
}

function coordinateFrame(side) {
  const horizontal = side === 'left' || side === 'right';
  const sign = side === 'left' || side === 'top' ? -1 : 1;
  // u increases toward the bank and t runs along it, left to right or top to bottom.
  return {
    sign,
    u: (p) => (horizontal ? p.x : p.y) * sign,
    t: (p) => (horizontal ? p.y : p.x),
    point: (u, t) => (horizontal ? { x: sign * u, y: t } : { x: t, y: sign * u }),
    across: (d) => (horizontal ? (d > 0 ? 'bottom' : 'top') : d > 0 ? 'right' : 'left'),
    half: (b) => (horizontal ? b.maxY - b.minY : b.maxX - b.minX) / 2,
    edge: (b) => ({ top: -b.minY, bottom: b.maxY, left: -b.minX, right: b.maxX })[side],
  };
}

function planFanout(nets, area, r, shanks) {
  const pitch = r.width + r.gap,
    margin = r.width / 2 + r.gap;
  for (const side of SIDES) {
    const bank = nets.filter((n) => n.pad.side === side);
    if (!bank.length) continue;
    const f = coordinateFrame(side);
    const begin = (shanks.length ? -shanks[0].baseY : f.edge(area)) + margin;
    const end = f.u(bank[0].pad) - r.padHeight / 2 - margin;
    // Put the outermost site on the centre line and progressively deeper
    // sites in parallel lanes beside it, in the physical order of their pads.
    const rows = new Map();
    for (const n of bank) {
      n.frame = f;
      n.begin = begin;
      n.end = end;
      const t = Math.round(f.t(n.c) * 1e6);
      if (!rows.has(t)) rows.set(t, []);
      rows.get(t).push(n);
    }
    let cursor = 0;
    const groups = [...rows.values()].sort((a, b) => f.t(a[0].c) - f.t(b[0].c));
    for (let k = 0; k < groups.length; k++) {
      const row = groups[k];
      row.sort((a, b) => f.u(b.c) - f.u(a.c));
      const sign = Math.sign(f.t(row.at(-1).pad) - f.t(row[0].pad)) || -f.sign;
      const extent = Math.max(...row.map((n) => f.half(n.box)));
      const first = Math.max(pitch, extent + margin);
      // Give overlapping planes visually distinct tracks wherever space
      // allows. Compact them only when the next row or shank edge requires it.
      const t = f.t(row[0].c),
        shank = row[0].shank;
      let room = shank ? shank.width / 2 - sign * (t - shank.x) : extent + r.substrateMargin;
      room -= r.width / 2;
      const next = groups[k + sign];
      if (next)
        room = Math.min(
          room,
          Math.abs(t - f.t(next[0].c)) - Math.max(...next.map((n) => f.half(n.box))) - margin
        );
      const spacing = Math.min(pitch, (room - first) / Math.max(1, row.length - 2));
      const spread = spacing >= pitch / r.layers && !row.some((n) => n.c.layer);
      const counts = [0, 0, 0, 0, 0];
      for (let i = 0; i < row.length; i++) {
        const n = row[i];
        n.layer = n.c.layer || 1 + (cursor++ % r.layers);
        n.sign = sign;
        n.first = first;
        n.depth = i;
        const level = i === 0 ? 0 : ++counts[n.layer];
        const offset = spread ? (i - 1) * spacing : (level - 1) * pitch;
        n.track = f.t(n.c) + (level ? sign * (first + offset) : 0);
      }
    }
    // Nested doglegs. Traces moving to lower t must turn in ascending
    // pad order. Those moving higher turn in the opposite order.
    for (let l = 1; l <= r.layers; l++) {
      const layer = bank.filter((n) => n.layer === l);
      for (const direction of [-1, 1]) {
        const list = layer
          .filter((n) => (f.t(n.pad) < n.track ? -1 : 1) === direction)
          .sort((a, b) => direction * (f.t(b.pad) - f.t(a.pad)));
        // Disjoint groups can reuse an elbow lane, particularly when the
        // combined pad pitch of one group matches the array pitch.
        const intervals = [];
        let slots = 0;
        for (const n of list) {
          const start = -direction * f.t(n.pad),
            stop = -direction * n.track;
          n.slot = 0;
          for (const previous of intervals) {
            if (previous.stop + pitch > start + EPS) n.slot = Math.max(n.slot, previous.slot + 1);
          }
          intervals.push({ slot: n.slot, stop });
          slots = Math.max(slots, n.slot + 1);
        }
        const span = end - begin;
        const step = Math.min(Math.max(pitch, span / (slots + 1)), span / Math.max(1, slots - 1));
        for (const n of list) n.turn = (end + begin) / 2 + (n.slot - (slots - 1) / 2) * step;
      }
    }
  }
}

// Depart through the closest conductive edge. A ring lands on its annulus.
function dogleg(n, lane, turn, half) {
  const { c, pad, frame: f, terminal } = n;
  const delta = lane - f.t(c),
    offset = Math.abs(delta) > EPS;
  const port = contactPort(c, offset ? f.across(delta) : pad.side, half);
  if (turn < f.u(port) || turn > f.u(pad)) return null;
  const points = [port];
  if (offset) points.push(f.point(f.u(c), lane));
  points.push(f.point(turn, lane), f.point(turn, f.t(pad)), terminal);
  return simplify(points);
}

// Sparse, weighted A* only for nets that cannot use parallel fan-out. Every
// move, including the off-grid join to the pad, is tested in physical units.
// A fixed node budget makes repeated runs reproducible on slower devices.
function search(n, layer, clear, step, budget, half) {
  const { pad, terminal, frame: f, c } = n;
  const heap = new Heap(),
    visited = new Map();
  const portal = contactPort(c, pad.side, half);
  const distToPad = (p) => (Math.abs(p.x - pad.x) + Math.abs(p.y - pad.y)) / step;
  const push = (p, g, parent, edge = false) => {
    const ix = Math.round((p.x - portal.x) / step),
      iy = Math.round((p.y - portal.y) / step);
    const key = iy * 10000000 + ix;
    if (visited.has(key) && visited.get(key) <= g) return;
    if (edge && !clear(parent.p, p, n, layer)) return;
    visited.set(key, g);
    heap.push({ p, g, key, parent, f: g + 1.25 * distToPad(p) });
  };
  push(portal, 0, null);
  // The first step is on the conductive edge, including on annular sites.
  // Try both side ports in case an optical keepout blocks the bank-facing edge.
  for (const d of [-1, 1]) {
    const start = contactPort(c, f.across(d), half);
    const p = f.point(f.u(portal), f.t(portal) + d * step * Math.ceil(n.first / step));
    const corner = f.point(f.u(start), f.t(p));
    if (clear(start, corner, n, layer) && clear(corner, p, n, layer)) {
      push(p, (dist(start, corner) + dist(corner, p)) / step, { p: corner, parent: { p: start } });
    }
  }
  let iterations = 0;
  while (heap.items.length && budget.left > 0 && iterations < budget.each) {
    const at = heap.pop(),
      { p, g, key, parent } = at;
    if (visited.get(key) < g) continue;
    iterations++;
    budget.left--;
    if (distToPad(p) <= 2) {
      const turn = f.point(f.u(p), f.t(pad));
      if (clear(p, turn, n, layer) && clear(turn, terminal, n, layer)) {
        const path = [terminal, turn];
        for (let node = at; node; node = node.parent) path.push(node.p);
        return simplify(path.reverse());
      }
    }
    for (const q of [
      { x: p.x + step, y: p.y },
      { x: p.x - step, y: p.y },
      { x: p.x, y: p.y + step },
      { x: p.x, y: p.y - step },
    ]) {
      const turn = parent && (q.x === p.x) !== (p.x === parent.p.x);
      const cost = g + 1 + (turn ? 0.6 : 0);
      if (parent && q.x === parent.p.x && q.y === parent.p.y) continue;
      push(q, cost, at, true);
    }
  }
  return null;
}

export function routeDesign(contacts, input, onProgress = () => {}, geometry = {}) {
  const r = normalizeRouting(input);
  const { shanks = [], lights = [] } = geometry;
  const pads = assignPads(contacts, r, shanks);
  const area = layoutBounds(contacts);
  const bounds = layoutBounds(contacts, pads, r.substrateMargin);
  if (!contacts.length) return { routes: [], pads, bounds, step: 0, routingNotes: [] };
  if (shanks.length) {
    bounds.minX = Math.min(bounds.minX, shanks[0].x - shanks[0].width / 2 - r.substrateMargin);
    bounds.maxX = Math.max(bounds.maxX, shanks.at(-1).x + shanks.at(-1).width / 2 + r.substrateMargin);
    bounds.maxY = Math.max(bounds.maxY, shanks[0].tipY);
  }
  const extent = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
  const pitch = r.width + r.gap,
    half = r.width / 2,
    margin = half + r.gap - EPS;
  const plane = new Clearance(Math.max(20, pitch * 5, extent / 1024), pitch);
  const byId = new Map(pads.map((p) => [p.contactId, p]));
  const routingNotes = [];
  const nets = contacts.map((c) => {
    const pad = byId.get(c.id),
      box = contactBounds(c);
    plane.box(contactBounds(c, margin), c.id);
    plane.box(
      {
        minX: pad.x - pad.w / 2 - margin,
        minY: pad.y - pad.h / 2 - margin,
        maxX: pad.x + pad.w / 2 + margin,
        maxY: pad.y + pad.h / 2 + margin,
      },
      c.id
    );
    const shank = shanks.find((s) => containsSite(s, box));
    let reason = '';
    if (c.layer > r.layers) reason = 'Locked plane unavailable';
    else if (shanks.length && pad.side !== 'top') reason = 'Flat probes require a top connector bank';
    else if (shanks.length && !shank) reason = 'Site outside shank';
    return { c, pad, box, shank, reason, terminal: { x: pad.x, y: pad.y } };
  });
  for (const light of lights) plane.box(contactBounds(light, margin), null);
  planFanout(nets, area, r, shanks);
  const ribbons = r.substrateStyle === 'ribbons' && !shanks.length;
  const fits = ribbons
    ? (p) =>
        p.x >= bounds.minX - r.amplitude &&
        p.x <= bounds.maxX + r.amplitude &&
        p.y >= bounds.minY - r.amplitude &&
        p.y <= bounds.maxY + r.amplitude
    : (p) => fitsBoard(bounds, shanks.length ? 0 : r.substrateRadius, p, half);
  const clear = (a, b, n, layer) =>
    fits(a) &&
    fits(b) &&
    (!n.shank || fitsShank(n.shank, a, b, half)) &&
    (n.c.shape !== 'ring' || !n.c.inner || pointDistance2(n.c, a, b) >= sq(n.c.inner / 2 + half - EPS)) &&
    plane.clear(a, b, n.c.id, layer);
  const freePath = (points, n, layer, rounding = false) => {
    if (!points || points.length < 2) return false;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      // When trimming an already reserved orthogonal path the straight
      // spans are subsets of the original line. Only the arcs are new.
      if (rounding && (a.x === b.x || a.y === b.y)) continue;
      if (!clear(a, b, n, layer)) return false;
    }
    return true;
  };
  let smoothFallback = 0,
    waveFallback = 0,
    waveBudget = 300000;
  const finish = (n, layer, points, status, style) => {
    const { c, pad } = n;
    pad.layer = layer;
    const length = status === 'unrouted' ? 0 : pathLength(points);
    n.route = {
      contactId: c.id,
      padId: pad.id,
      channel: pad.channel,
      side: pad.side,
      layer,
      width: r.width,
      points,
      length,
      status,
      style,
      resistance: status === 'unrouted' ? null : (length / r.width) * r.sheetResistance,
    };
    if (status === 'unrouted') n.route.reason = n.reason || 'No clear path on available layers';
    else plane.reserve(n.route);
  };
  const connect = (n, layer, path) => {
    if (!freePath(path, n, layer)) return false;
    finish(n, layer, path, 'routed', r.style);
    return true;
  };
  // Resolve topology with sharp tracks first, then check rounded and relief
  // geometry against all its neighbours. A generous corner setback should
  // never turn a connected net into an airwire on a dense array.
  const shape = (n) => {
    const { route } = n;
    if (route.status !== 'routed') return;
    const { layer, points: path } = route;
    if (r.style === 'straight') {
      // A later direct conflict can also invalidate the earlier net.
      if (!freePath(path, n, layer)) route.status = 'conflict';
      return;
    }
    if (r.style === 'manhattan') return;
    let points = path;
    route.style = 'manhattan';
    if (r.radius > 0) {
      for (const radius of [r.radius, Math.min(r.radius / 2, pitch / 2)]) {
        const smoothed = roundedPath(path, radius);
        if (freePath(smoothed, n, layer, true)) {
          points = smoothed;
          route.style = 'rounded';
          if (radius < r.radius) smoothFallback++;
          break;
        }
      }
      if (route.style === 'manhattan') smoothFallback++;
    }
    if (r.style === 'serpentine') {
      const wave = waveBudget > 0 ? serpentineTail(points, r.amplitude, r.wavelength) : points;
      if (wave !== points && wave.length <= waveBudget && freePath(wave, n, layer)) {
        waveBudget -= wave.length;
        points = wave;
        route.style = 'serpentine';
      } else waveFallback++;
    }
    if (points === path) return;
    route.points = points;
    route.length = pathLength(points);
    route.resistance = (route.length / r.width) * r.sheetResistance;
    plane.reserve(route);
  };
  const step = Math.max(pitch, extent / 1536);
  const budget = {
    left: contacts.length <= 512 ? 100000 : 25000,
    each: contacts.length <= 512 ? 6000 : 2000,
  };
  const levels = (n) =>
    n.c.layer ? [n.c.layer] : Array.from({ length: r.layers }, (_, i) => ((n.layer - 1 + i) % r.layers) + 1);
  const ordered = [...nets].sort(
    (a, b) =>
      Number(!!b.c.layer) - Number(!!a.c.layer) ||
      a.depth - b.depth ||
      dist(a.c, a.pad) - dist(b.c, b.pad) ||
      a.pad.channel - b.pad.channel
  );
  const pending = [];
  let completed = 0;
  const tick = () => {
    completed++;
    if (completed % 32 === 0 || completed === contacts.length * 2)
      onProgress({ done: completed / 2, total: contacts.length });
  };
  // First give each net its planned lane. Avoid filling the next net's
  // corridor with early detours before the regular tracks have been laid.
  for (const n of ordered) {
    const { c, pad, terminal } = n;
    n.direct = [contactPort(c, pad.side, half), terminal];
    if (!n.reason) {
      if (r.style === 'straight') {
        if (!levels(n).some((layer) => connect(n, layer, n.direct))) {
          finish(n, n.layer, n.direct, 'conflict', 'straight');
        }
      } else if (!connect(n, n.layer, dogleg(n, n.track, n.turn, half))) {
        pending.push(n);
        continue;
      }
    }
    if (!n.route) finish(n, n.layer, n.direct, 'unrouted', r.style);
    tick();
  }
  // Try short alternate lanes and staggered elbows before the sparse search.
  const detour = (n) => {
    const center = n.frame.t(n.c);
    const lanes = [n.track, center];
    const depth = contacts.length > 512 ? 2 : 5;
    for (let i = 0; i < depth; i++) {
      const offset = (n.first + i * pitch) * n.sign;
      lanes.push(center + offset, center - offset);
    }
    const turns = new Set([n.turn, (n.begin + n.end) / 2, n.begin, n.end]);
    const allowed = levels(n);
    for (const lane of new Set(lanes)) {
      // Every elbow in this lane shares the same departure. Reject all
      // variants together if the first segment already hits an obstacle.
      const outward = Math.abs(lane - center) > EPS;
      const port = contactPort(n.c, outward ? n.frame.across(lane - center) : n.pad.side, half);
      const edge = outward ? n.frame.point(n.frame.u(n.c), lane) : port;
      const viable = allowed.filter((layer) => clear(port, edge, n, layer));
      if (!viable.length) continue;
      for (const turn of turns) {
        const path = dogleg(n, lane, turn, half);
        for (const layer of viable) if (connect(n, layer, path)) return true;
      }
    }
    for (const layer of allowed) {
      if (budget.left <= 0) break;
      const path = search(n, layer, clear, step, budget, half);
      if (connect(n, layer, path)) return true;
    }
    return false;
  };
  for (const n of pending) {
    if (!detour(n)) {
      if (budget.left <= 0) n.reason = 'Search budget reached';
      finish(n, n.layer, n.direct, 'unrouted', r.style);
    }
    tick();
  }
  for (const n of ordered) {
    shape(n);
    tick();
  }
  if (smoothFallback)
    routingNotes.push(
      `${smoothFallback} path(s) used smaller setbacks or sharp corners to preserve clearance.`
    );
  if (waveFallback)
    routingNotes.push(
      `${waveFallback} path(s) retained their base shape. Check span, clearance, the 128-cycle limit and the 300,000-point wave budget.`
    );
  if (budget.left <= 0) routingNotes.push('Detour search budget reached. Unresolved nets are still shown.');
  if (lights.length)
    routingNotes.push(
      'Optical sites reserve rectangular keepouts on every metal plane. Guides and fluid channels are separate overlays.'
    );
  return { routes: nets.map((n) => n.route), pads, bounds, step, routingNotes };
}
