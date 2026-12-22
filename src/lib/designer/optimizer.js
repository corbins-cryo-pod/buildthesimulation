import { assignPads, layoutBounds, normalizeRouting, SIDES } from './model.js';
import { routeDesign } from './routing.js';
import { checkDesign } from './checks.js';

// Estimate room for nested doglegs. If adjacent connector banks would cross,
// also move the banks beyond the span of the perpendicular pads. The user
// can compare this larger footprint against their original before applying it.
function roomyBank(contacts, r, geometry) {
  const pads = assignPads(contacts, r, geometry.shanks);
  const b = layoutBounds(contacts),
    lo = r.padHeight / 2 + r.width + 2 * r.gap;
  let wanted = r.bankDistance;
  const sides = new Set(pads.map((p) => p.side));
  for (const side of SIDES) {
    const row = pads.filter((p) => p.side === side);
    if (!row.length) continue;
    const horizontal = side === 'left' || side === 'right';
    const span = horizontal ? 'y' : 'x';
    const neg = row.filter((p) => p[span] < contacts[p.channel - 1][span]).length;
    const turns = Math.ceil(Math.max(neg, row.length - neg) / r.layers);
    const reach = (turns - 1) * (r.width + r.gap) + lo;
    if (reach > r.bankDistance) wanted = Math.max(wanted, reach + 2 * r.radius + r.width + r.gap);
    const left = Math.min(...row.map((p) => p[span])) - r.padWidth / 2;
    const right = Math.max(...row.map((p) => p[span])) + r.padWidth / 2;
    if (sides.has(horizontal ? 'top' : 'left'))
      wanted = Math.max(wanted, (horizontal ? b.minY : b.minX) - left + lo);
    if (sides.has(horizontal ? 'bottom' : 'right'))
      wanted = Math.max(wanted, right - (horizontal ? b.maxY : b.maxX) + lo);
  }
  return wanted > r.bankDistance ? Math.min(20000, Math.ceil(wanted)) : r.bankDistance;
}

// Compare connector mappings with all process dimensions, plane counts,
// channel numbers, contact locks and lead styles held fixed. The current
// routing is the first candidate, including non-geometric pad orders.
function candidates(contacts, r, geometry) {
  const list = [r];
  // Different order labels can produce exactly the same pin mapping, for
  // example column and geometric order on a regular probe. Solve it once.
  const signature = (trial) =>
    trial.bankDistance +
    '|' +
    assignPads(contacts, trial, geometry.shanks)
      .map((p) => p.side[0] + p.channel)
      .join(',');
  const mappings = new Set([signature(r)]);
  const limit = contacts.length > 1024 ? 3 : contacts.length > 256 ? 4 : 7;
  const add = (arrangement, order = 'geometric') => {
    if (list.length >= limit) return;
    const next = { ...r, arrangement, order };
    next.bankDistance = roomyBank(contacts, next, geometry);
    const key = signature(next);
    if (mappings.has(key)) return;
    mappings.add(key);
    list.push(next);
  };
  if (contacts.length < 2) return list;
  const fixed = geometry.shanks?.length || contacts.every((c) => c.exit !== 'auto');
  if (!fixed) {
    const b = layoutBounds(contacts);
    const wide = b.maxX - b.minX >= b.maxY - b.minY;
    add(wide ? 'split-tb' : 'split-lr');
    add('four-sides');
    add(wide ? 'split-lr' : 'split-tb');
    add(wide ? 'top' : 'left');
    add(wide ? 'bottom' : 'right');
  }
  for (const order of ['geometric', 'column', 'id', 'snake', 'reverse']) add(r.arrangement, order);
  return list;
}

function summary(r, checks) {
  const { arrangement, order, bankDistance } = r;
  const { routed, conflicts, unconnected, totalLength, maxResistance, errors } = checks;
  return {
    arrangement,
    order,
    bankDistance,
    routed,
    conflicts,
    unconnected,
    totalLength,
    maxResistance,
    errors,
  };
}
function prefer(a, b) {
  // Lexicographic: a short layout that omits hard nets must never win by length.
  if (a.routed !== b.routed) return a.routed > b.routed;
  if (a.conflicts !== b.conflicts) return a.conflicts < b.conflicts;
  if (a.errors !== b.errors) return a.errors < b.errors;
  if (Math.abs(a.totalLength - b.totalLength) > 1e-6) return a.totalLength < b.totalLength;
  return a.maxResistance < b.maxResistance - 1e-6;
}

export function optimizeRouting(contacts, input, onProgress = () => {}, geometry = {}) {
  const base = normalizeRouting(input);
  if (geometry.shanks?.length) base.arrangement = 'top';
  const choices = candidates(contacts, base, geometry);
  const trials = [];
  let recommended;
  choices.forEach((routing, i) => {
    const result = routeDesign(
      contacts,
      routing,
      ({ done }) =>
        onProgress({
          done: i * contacts.length + done,
          total: contacts.length * choices.length,
          trial: i + 1,
          trials: choices.length,
        }),
      geometry
    );
    const checks = checkDesign(contacts, routing, result, geometry);
    const best = summary(routing, checks);
    trials.push(best);
    if (!recommended || prefer(best, recommended.best)) recommended = { routing, result, checks, best };
  });
  const { routing, result, checks, best } = recommended;
  const baseline = trials[0];
  return { result, checks, optimization: { routing, baseline, best, trials, improved: best !== baseline } };
}
