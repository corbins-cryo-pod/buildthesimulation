import { contactBounds, contactArea } from './model.js';
import { geometry, isVertical, resizeContact } from './device.js';
import { fitsBoard } from './routing.js';

const diagonal = (x, y) => Math.hypot(Math.max(x, 0), Math.max(y, 0));
const disk = (c) => c.shape === 'circle' || c.shape === 'ring';
function clearance(a, b) {
  // Concentric ring apertures must remain available to optical elements.
  const dx = Math.abs(a.x - b.x),
    dy = Math.abs(a.y - b.y);
  if (disk(a)) {
    const near = disk(b) ? Math.hypot(dx, dy) - b.w / 2 : diagonal(dx - b.w / 2, dy - b.h / 2);
    const far = disk(b) ? Math.hypot(dx, dy) + b.w / 2 : Math.hypot(dx + b.w / 2, dy + b.h / 2);
    const outside = near - a.w / 2;
    return a.shape === 'ring' ? Math.max(outside, a.inner / 2 - far) : outside;
  }
  const A = contactBounds(a),
    B = contactBounds(b);
  const sx = Math.max(A.minX - B.maxX, B.minX - A.maxX),
    sy = Math.max(A.minY - B.maxY, B.minY - A.maxY);
  return Math.max(sx, sy) < 0 ? Math.max(sx, sy) : diagonal(sx, sy);
}

// Spatial buckets avoid all-pairs work on large needle and window arrays.
// Stop once we have a handful of examples for the diagnostic jump links.
function nearPairs(left, right, gap) {
  if (!left.length || !right.length) return [];
  const hits = new Set(),
    buckets = new Map();
  const side =
    Math.max(1, ...left.map((c) => Math.hypot(c.w, c.h)), ...right.map((c) => Math.hypot(c.w, c.h))) + gap;
  const index = (p) => Math.floor(p / side);
  for (const a of left) {
    const key = index(a.x) + ',' + index(a.y);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(a);
  }
  for (const b of right) {
    for (let x = index(b.x) - 1; x <= index(b.x) + 1; x++)
      for (let y = index(b.y) - 1; y <= index(b.y) + 1; y++) {
        for (const a of buckets.get(x + ',' + y) ?? []) {
          if (a === b || clearance(a, b) >= gap - 1e-6) continue;
          hits.add(a.contactId ?? a.id);
          hits.add(b.contactId ?? b.id);
          if (hits.size >= 12) return [...hits];
        }
      }
  }
  return [...hits];
}

function supported(g, x, y, padding, radius = 0) {
  const b = g.board;
  if (!g.shanks.length) return fitsBoard(b, radius, { x, y }, padding);
  if (x - padding < b.minX || x + padding > b.maxX || y - padding < b.minY) return false;
  if (y + padding <= b.maxY) return true;
  return g.shanks.some(
    (s) =>
      y + padding <= s.tipY &&
      Math.abs(x - s.x) + padding <= (s.width / 2) * Math.min(1, (s.tipY - y - padding) / s.tipLength)
  );
}

function supportsChannel(g, { points, width }, radius) {
  const pad = width / 2;
  for (let i = 0; i < points.length; i++) {
    const { x, y } = points[i];
    if (!supported(g, x, y, pad, radius)) return false;
    const last = points[i - 1];
    // A horizontal turn may span unsupported space even with both ends on blades.
    if (g.shanks.length && last && last.x !== x && y + pad > g.board.maxY) {
      if (
        !g.shanks.some(
          (s) =>
            Math.max(Math.abs(x - s.x), Math.abs(last.x - s.x)) + pad <=
            (s.width / 2) * Math.min(1, (s.tipY - y - pad) / s.tipLength)
        )
      )
        return false;
    }
  }
  return true;
}

export function designReview(doc, result, g = geometry(doc, result)) {
  const { contacts, device: d, routing: r } = doc;
  const warnings = [];
  function note(code, message, ids = [], severity = 'warning') {
    warnings.push({ code, message, ids: ids.slice(0, 12), severity });
  }
  const errors = (code, message, ids = []) => note(code, message, ids, 'error');
  if (!contacts.length) note('empty', 'No sites yet. Generate a pattern or place individual contacts.');
  let openArea = 0;
  const closed = [];
  for (const c of contacts) {
    const exposed = resizeContact(c, -d.apertureInset);
    if (exposed) openArea += contactArea(exposed);
    else closed.push(c.id);
  }
  if (closed.length)
    errors(
      'inset',
      `${closed.length} opening(s) disappear with this inset. Reduce it before export.`,
      closed
    );
  if (isVertical(d)) {
    const tips = contacts.filter(
      (c) => Math.max(c.w, ['rectangle', 'ellipse'].includes(c.shape) ? c.h : c.w) > d.shankWidth
    );
    if (tips.length)
      note(
        'tip-size',
        'At least one tip dimension exceeds the needle base diameter.',
        tips.map((c) => c.id)
      );
    const bases = contacts.map((c) => ({ ...c, w: d.shankWidth, h: d.shankWidth, shape: 'circle' }));
    const hits = nearPairs(bases, bases, r.minGap);
    if (hits.length) errors('needle-gap', 'Needle bases overlap or miss the minimum gap.', hits);
    if (bases.some((c) => !supported(g, c.x, c.y, c.w / 2, r.substrateRadius)))
      note('needle-edge', 'Some needle bases extend past the backing. Increase the substrate margin.');
    note(
      'projection',
      'Needle pads are projected onto the base plane. Vertical connections still need their own design.',
      [],
      'info'
    );
  }
  if (g.lights.length) {
    const hits = nearPairs(contacts, g.lights, r.minGap);
    if (hits.length)
      errors('optical-metal', 'Optical footprints overlap contact envelopes or miss the minimum gap.', hits);
    const pairs = nearPairs(g.lights, g.lights, r.minGap);
    if (pairs.length) errors('optical-gap', 'Check spacing between optical footprints.', pairs);
    if (g.lights.some((p) => !supported(g, p.x, p.y, p.w / 2, r.substrateRadius)))
      note('optical-edge', 'An optical footprint extends beyond the carrier envelope.');
    if (d.optical === 'led')
      note(
        'power',
        'LED footprints reserve space. Power traces, return paths and heat are outside this model.',
        [],
        'info'
      );
  }
  if (g.channels.length && d.channelCount > 1 && d.channelPitch <= d.channelWidth)
    errors('channel-pitch', 'Adjacent channel runs merge. Increase channel pitch or reduce width.');
  if (g.channels.some((t) => !supportsChannel(g, t, r.substrateRadius)))
    note('channel-edge', 'A channel leaves the substrate envelope. Check its placement and port locations.');
  if (g.gel.length > 1) {
    const hits = nearPairs(g.gel, g.gel, 0);
    if (hits.length)
      note('gel-merge', 'Hydrogel island envelopes overlap. Review the margin or use a sheet.', hits);
  }
  if (!g.ribbons && g.gel.length) {
    const outside = g.gel.filter((c) => {
      const { minX, minY, maxX, maxY } = contactBounds(c);
      return [minX, maxX].some((x) =>
        [minY, maxY].some((y) =>
          g.shanks.length ? !supported(g, x, y, 0) : !fitsBoard(g.board, r.substrateRadius, { x, y })
        )
      );
    });
    if (outside.length)
      note(
        'gel-edge',
        'A hydrogel envelope extends past the carrier edge. Check coating overlap or increase the carrier margin.',
        outside.map((c) => c.id).filter(Boolean)
      );
  }
  if (g.ribbons && (g.lights.length || g.gel.length || g.channels.length))
    note(
      'ribbon-edge',
      'Check support under accessory layers. Ribbon coverage is only drawn along electrical geometry.'
    );
  if (d.gel !== 'none' && d.gelPattern === 'sheet' && g.shanks.length > 1)
    note('gel-bridge', 'A continuous hydrogel sheet spans the gaps between shanks.');
  const length = g.channels.reduce(
    (sum, { points }) =>
      sum + points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0),
    0
  );
  const channelVolume = (length * d.channelWidth * d.channelDepth) / 1e6;
  const previous = result.checks;
  return {
    ...previous,
    issues: [...warnings, ...previous.issues].sort((a, b) => rank(a) - rank(b)),
    errors: previous.errors + warnings.filter((i) => i.severity === 'error').length,
    warnings: warnings.filter((i) => i.severity === 'warning').length,
    issueCount: previous.issueCount + warnings.length,
    openArea,
    channelVolume,
    channelLength: length,
    bounds: g.bounds,
  };
}
const rank = (issue) => ({ error: 0, warning: 1, info: 2 })[issue.severity] ?? 2;
