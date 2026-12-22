import { contactArea, contactBounds, layoutBounds } from './model.js';
import { containsSite, fitsBoard } from './routing.js';

const EPS = 1e-7;
const disk = (c) => c.shape === 'circle' || c.shape === 'ring';
const padBounds = (p) => ({
  minX: p.x - p.w / 2,
  maxX: p.x + p.w / 2,
  minY: p.y - p.h / 2,
  maxY: p.y + p.h / 2,
});
function close(a, b, gap) {
  const dx = Math.max(a.minX - b.maxX, b.minX - a.maxX, 0);
  const dy = Math.max(a.minY - b.maxY, b.minY - a.maxY, 0);
  return dx * dx + dy * dy < (gap - EPS) ** 2;
}
function inside(bounds, radius, box) {
  return [box.minX, box.maxX].every((x) =>
    [box.minY, box.maxY].every((y) => fitsBoard(bounds, radius, { x, y }))
  );
}

// Buckets wider than every box plus the gap ensure a conflict can only lie
// in this cell or one of its eight neighbours, even after a 45° rotation.
function neighbours(span) {
  const bins = new Map();
  const key = (x, y) => x + ',' + y;
  return {
    insert(p, entry) {
      const id = key(Math.floor(p.x / span), Math.floor(p.y / span));
      if (!bins.has(id)) bins.set(id, []);
      bins.get(id).push(entry);
    },
    each(p, fn) {
      const x = Math.floor(p.x / span),
        y = Math.floor(p.y / span);
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = y - 1; j <= y + 1; j++) {
          const entries = bins.get(key(i, j));
          if (entries) for (const entry of entries) fn(entry);
        }
    },
  };
}

export function checkDesign(contacts, routing, result, geometry = {}) {
  const r = routing,
    { shanks = [], lights = [] } = geometry;
  const issues = [];
  let errors = 0,
    issueCount = 0;
  function add(severity, code, message, ids = []) {
    if (severity === 'error') errors++;
    issueCount++;
    if (issues.length < 40) issues.push({ severity, code, message, ids: ids.slice(0, 15) });
  }
  const error = (code, message, ids) => add('error', code, message, ids);
  if (r.width < r.minWidth)
    error('linewidth', `Trace width ${r.width} µm is below the ${r.minWidth} µm minimum.`);
  if (r.gap < r.minGap)
    error('clearance', `Requested clearance ${r.gap} µm is below the ${r.minGap} µm minimum.`);
  if (r.padPitch - r.padWidth < r.minGap - EPS)
    error(
      'pad-spacing',
      `Connector pad gap is ${(r.padPitch - r.padWidth).toFixed(1)} µm, below ${r.minGap} µm.`
    );
  if (Math.min(r.padHeight, r.padWidth) < r.minWidth)
    error('pad-feature', 'A connector pad dimension is below the minimum linewidth.');
  if (shanks.some((s, i) => i > 0 && s.x - shanks[i - 1].x <= (s.width + shanks[i - 1].width) / 2))
    error('comb-pitch', 'Adjacent shanks touch or overlap. Increase shank pitch or reduce width.');

  const { routes = [], pads = [], routingNotes = [] } = result;
  const bounds = layoutBounds(
    contacts,
    pads,
    Math.max(r.substrateMargin, r.substrateStyle === 'ribbons' ? r.insulationMargin + r.width / 2 : 0)
  );
  const rounded = r.substrateStyle === 'envelope' && !shanks.length;
  const boxes = contacts.map((c) => contactBounds(c));
  const size = Math.max(1, ...boxes.map((b) => Math.max(b.maxX - b.minX, b.maxY - b.minY)));
  const nearby = neighbours(size + r.minGap);
  const shankMismatches = [],
    unsupported = [];
  let closePairs = 0;
  contacts.forEach((c, i) => {
    const feature =
      c.shape === 'ring'
        ? (c.w - c.inner) / 2
        : Math.min(c.w, c.shape === 'rectangle' || c.shape === 'ellipse' ? c.h : c.w);
    if (feature < r.minWidth)
      error(
        'contact-feature',
        `${c.id} has a ${feature.toFixed(2)} µm feature below the selected linewidth.`,
        [c.id]
      );
    if (c.shape === 'ring' && c.inner && feature < r.width - EPS)
      error(
        'ring-lead',
        `${c.id} annulus is narrower than its lead. Widen the wall or reduce trace width to keep the bore open.`,
        [c.id]
      );
    if (c.layer > r.layers) error('layer', `${c.id} is locked to unavailable plane ${c.layer}.`, [c.id]);
    const b = boxes[i];
    if (shanks.length && !shanks.some((s) => containsSite(s, b))) shankMismatches.push(c.id);
    if (rounded && !inside(bounds, r.substrateRadius, b)) unsupported.push(c.id);
    nearby.each(c, (j) => {
      const z = contacts[j];
      if (!close(b, boxes[j], r.minGap)) return;
      if (disk(c) && disk(z) && Math.hypot(c.x - z.x, c.y - z.y) >= (c.w + z.w) / 2 + r.minGap - EPS) return;
      closePairs++;
      if (closePairs <= 15)
        error('contact-spacing', `${c.id} / ${z.id} contacts or envelopes are closer than ${r.minGap} µm.`, [
          c.id,
          z.id,
        ]);
    });
    nearby.insert(c, i);
  });
  const extra = Math.max(0, closePairs - 15);
  errors += extra;
  issueCount += extra;
  if (shankMismatches.length)
    error(
      'shank-site',
      `${shankMismatches.length} site envelope(s) leave the probe fingers. Check pitch, width, tip and offset.`,
      shankMismatches
    );
  const wrongBank = shanks.length ? pads.filter((p) => p.side !== 'top') : [];
  if (wrongBank.length)
    error(
      'shank-bank',
      'Flat probes fan out to the top bank. Clear side overrides on the selected sites.',
      wrongBank.map((p) => p.contactId)
    );

  if (shanks.length) {
    const pastBase = pads.filter((p) => p.side === 'top' && p.y + p.h / 2 > shanks[0].baseY + EPS);
    if (pastBase.length)
      error(
        'shank-pad',
        'Connector pads extend past the probe base. Increase stand-off or shorten the pads.',
        pastBase.map((p) => p.contactId)
      );
  }

  // A valid pitch along a single bank need not prevent two different banks
  // from intersecting at their ends or overlapping the active area.
  const padIndex = neighbours(Math.max(size, r.padHeight, r.padWidth, ...lights.map((l) => l.w)) + r.minGap);
  const bankHits = new Set(),
    siteHits = new Set(),
    opticalHits = new Set();
  for (const p of pads) {
    const box = padBounds(p);
    if (rounded && !inside(bounds, r.substrateRadius, box)) unsupported.push(p.contactId);
    padIndex.each(p, (entry) => {
      if (entry.pad.side !== p.side && close(entry.box, box, r.minGap)) {
        bankHits.add(p.contactId);
        bankHits.add(entry.pad.contactId);
      }
    });
    padIndex.insert(p, { box, pad: p });
  }
  contacts.forEach((c, i) =>
    padIndex.each(c, (entry) => {
      if (close(entry.box, boxes[i], r.minGap)) {
        siteHits.add(c.id);
        siteHits.add(entry.pad.contactId);
      }
    })
  );
  for (const light of lights) {
    const box = contactBounds(light);
    padIndex.each(light, (entry) => {
      if (close(entry.box, box, r.minGap)) {
        opticalHits.add(entry.pad.contactId);
        opticalHits.add(light.contactId);
      }
    });
  }
  if (bankHits.size)
    error('pad-banks', 'Connector banks meet at a corner. Increase bank distance or reduce bank span.', [
      ...bankHits,
    ]);
  if (siteHits.size)
    error('pad-site', 'A connector pad is too close to a site envelope. Increase bank distance.', [
      ...siteHits,
    ]);
  if (opticalHits.size)
    error('pad-optical', 'Connector pads approach optical footprints below the minimum gap.', [
      ...opticalHits,
    ]);
  if (unsupported.length)
    error(
      'substrate-edge',
      'Site or pad envelopes extend beyond a rounded corner. Increase margin or reduce radius.',
      [...new Set(unsupported)]
    );

  const routed = routes.filter((t) => t.status === 'routed');
  const conflicts = routes.filter((t) => t.status === 'conflict');
  const unconnected = contacts.length - routed.length - conflicts.length;
  if (unconnected)
    error(
      'unrouted',
      `${unconnected} contact(s) have no completed route. Try another exit, pad order or plane count.`,
      routes.filter((t) => t.status === 'unrouted').map((t) => t.contactId)
    );
  if (conflicts.length)
    error(
      'route-collision',
      `${conflicts.length} direct lead(s) leave their carrier or violate a clearance envelope.`,
      conflicts.map((t) => t.contactId)
    );
  for (const note of routingNotes) add('info', 'router', note);
  if (r.style === 'manhattan')
    add(
      'info',
      'corners',
      'Sharp corners are enabled. Mechanical reliability depends on the stack and load case.'
    );
  if (r.layers > 1)
    add(
      'info',
      'stack',
      `${r.layers} independent planes. Each site and its pad share one plane. Layer access and transitions need a separate process design.`
    );
  return {
    issues,
    issueCount,
    errors,
    closePairs,
    routed: routed.length,
    conflicts: conflicts.length,
    unconnected,
    totalArea: contacts.reduce((sum, c) => sum + contactArea(c), 0),
    totalLength: routed.reduce((sum, t) => sum + t.length, 0),
    maxResistance: Math.max(0, ...routed.map((t) => t.resistance)),
    bounds,
  };
}
