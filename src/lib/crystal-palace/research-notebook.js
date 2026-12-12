// The notebook stores reproducible settings, not solver output. Imported diagrams,
// scores and inspection summaries are never treated as measurements.
import { MODEL_VERSION, geometryFor, normalizeSetup } from './research-model.js';

export const NOTEBOOK_STORAGE = 'bts:crystal-palace:research-notebook:v1';
export const NOTEBOOK_LIMITS = Object.freeze({
  specimens: 96, runs: 384, checks: 64, name: 80, note: 1600, bytes: 1024 * 1024,
});
const header = Object.freeze({
  format: 'bts.crystal-palace.research-notebook', version: 1, modelVersion: MODEL_VERSION,
});
const stages = ['design', 'fabricated', 'inspected'];
const fields = ['design', 'target', 'opposing', 'offset', 'angle', 'drive', 'width', 'conductivity'];
const emptyBook = () => ({ ...header, activeId: null, specimens: [], runs: [] });
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const requireValue = (ok, message) => { if (!ok) throw new Error(message); };

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}

function text(value, field) {
  const name = field === 'name';
  requireValue(typeof value === 'string', 'Use plain text for the ' + field + '.');
  const s = value.replace(/\r\n?/g, '\n');
  requireValue(!name || (s.trim() && !/[\n\t]/.test(s)), 'Give the specimen a single-line name.');
  requireValue(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(s),
    'Remove unsupported control characters from the ' + field + '.');
  requireValue(s.length <= NOTEBOOK_LIMITS[field], 'Keep the ' + field + ' within ' + NOTEBOOK_LIMITS[field] + ' characters.');
  return name ? s.trim() : s;
}

// Controls can pass partial settings. Files must contain complete, canonical
// snapshots so an out-of-range import can never silently become another experiment.
function snapshot(value, strict = false) {
  requireValue(object(value), 'Expected experiment settings.');
  // The first v1 files had a fixed orientation. Only absence implies 0°.
  // An explicit null, a string, or a rotation on another interface is invalid.
  if (strict && !Object.hasOwn(value, 'angle')) value = { ...value, angle: 0 };
  const normalized = normalizeSetup(value);
  if (strict) requireValue(fields.every(k => Object.hasOwn(value, k) && value[k] === normalized[k]),
    'This file contains missing or invalid experiment settings.');
  return Object.fromEntries(fields.map(k => [k, normalized[k]]));
}

function matchLayout(a, b) {
  requireValue(a.design === b.design && a.opposing === b.opposing,
    'Create a new specimen to change the fabricated contact layout.');
}

// The two half turns are the same orientation. Relabeling a target or
// changing the electrical drive never moves a contact.
export function placementMatches(a, b) {
  return !!a && !!b && a.design === b.design && a.opposing === b.opposing &&
    a.offset === b.offset && (a.angle === b.angle || Math.abs(a.angle - b.angle) === 360);
}

function checkStation(station, origin) {
  requireValue(station === '01-01' || station === '05-02', 'Unknown review station.');
  requireValue(['desk', 'foundry', 'bench'].includes(origin), 'Unknown review origin.');
}

function requireMask(mask, setup) {
  requireValue(placementMatches(mask, setup), 'Review this placement at 01-01 before checking clearance at 05-02.');
}

// This is an idealized 2D inspection. C1 path length is the sum of the displayed
// segments. Clearance subtracts each drawn fiber radius from its center-to-C1
// distance. It can be negative and says nothing about axonal recruitment.
function fabrication({ contacts }) {
  const source = contacts.find(c => c.role === 'source');
  let sourceSpanUm = 0;
  for (let i = 1; i < source.path.length; i++) {
    const [x, y] = source.path[i], [px, py] = source.path[i - 1];
    sourceSpanUm += Math.hypot(x - px, y - py);
  }
  const contactCount = contacts.filter(c => !c.remote).length;
  const widthUm = 2 * source.r;
  const summary = 'C1 path ' + sourceSpanUm.toFixed(1) + ' µm × ' + widthUm.toFixed(1) +
    ' µm · ' + (contactCount === 2 ? 'local return' : 'remote return');
  return { sourceSpanUm, widthUm, contactCount, summary };
}

export function inspectPlacement(input) {
  const setup = snapshot(input);
  const geometry = geometryFor(setup);
  const { sourceSpanUm, widthUm, contactCount } = fabrication(geometry);
  let closestId, clearanceUm = Infinity, overlaps = 0;
  for (const fiber of geometry.fibers) {
    const gap = fiber.distance - fiber.r;
    if (gap < 0) overlaps++;
    if (gap < clearanceUm) {
      closestId = fiber.id;
      clearanceUm = gap;
    }
  }
  const gap = Math.abs(clearanceUm);
  const magnitude = gap > 0 && gap < 0.05 ? '<0.05' : gap.toFixed(1);
  const summary = 'C1 to ' + closestId + ' · ' + magnitude + ' µm projected ' +
    (overlaps ? 'overlap (' + overlaps + ' total)' : 'clearance');
  return { closestId, clearanceUm, overlaps, sourceSpanUm, widthUm, contactCount,
    offset: setup.offset, angle: setup.angle, summary };
}

// Rebuild all derived fields both when advancing a specimen and when reading a
// file. Placement and pulse settings may change after inspection, so use the
// historical setup for the inspection rather than the current live controls.
function buildSpecimen(id, name, setup, entries, checks = []) {
  let assembly = null, inspection = null;
  const history = entries.map(({ stage, at, setup: saved }, i) => {
    requireValue(stage === stages[i], 'Specimen stages are out of order.');
    let label = 'Design registered';
    if (i > 0) {
      matchLayout(setup, saved);
      if (i === 1) {
        assembly = fabrication(geometryFor(saved));
        label = assembly.summary;
      } else {
        inspection = inspectPlacement(saved);
        label = inspection.summary;
      }
    }
    return { stage, at, setup: saved, label };
  });
  return { id, name, setup, stage: history.at(-1).stage, createdAt: history[0].at, history, assembly, inspection, checks };
}

function stamp(raw, earliest = '') {
  requireValue(typeof raw === 'string' && raw.length === 24 && Number.isFinite(Date.parse(raw)) &&
    new Date(raw).toISOString() === raw && raw >= earliest, 'Invalid notebook timestamp or event order.');
  return raw;
}

function bounded(raw) {
  requireValue(typeof raw === 'string' && raw.length <= NOTEBOOK_LIMITS.bytes &&
    new TextEncoder().encode(raw).byteLength <= NOTEBOOK_LIMITS.bytes, 'Notebook files must fit within 1 MiB.');
  return raw;
}

function checkCounts(book) {
  for (const field of ['specimens', 'runs']) {
    requireValue(Array.isArray(book[field]) && book[field].length <= NOTEBOOK_LIMITS[field],
      'A notebook holds up to ' + NOTEBOOK_LIMITS[field] + ' ' + field + '.');
  }
}

function checkId(value, pattern, used) {
  requireValue(typeof value === 'string' && pattern.test(value) && !used.has(value),
    'Invalid or duplicate notebook ID.');
  used.add(value);
  return value;
}

// Check results are always recomputed from their own saved placement.
// A later successful inspection must not erase a flagged attempt.
function readChecks(raw, specimen) {
  if (raw === undefined) return [];
  requireValue(Array.isArray(raw) && raw.length <= NOTEBOOK_LIMITS.checks, 'Invalid specimen check count.');
  let earliest = specimen.history[1]?.at, mask;
  return raw.map(row => {
    requireValue(earliest && object(row) && (!Object.hasOwn(row, 'specimenId') || row.specimenId === specimen.id),
      'Check does not belong to a fabricated specimen.');
    const { station, origin } = row;
    checkStation(station, origin);
    earliest = stamp(row.at, earliest);
    const setup = snapshot(row.setup, true);
    matchLayout(specimen.setup, setup);
    if (station === '01-01') mask = setup;
    else {
      requireMask(mask, setup);
      if (!inspectPlacement(setup).overlaps) {
        requireValue(specimen.stage === 'inspected' && specimen.history[2].at <= earliest,
          'Clear inspection disagrees with the specimen history.');
      }
    }
    return { station, origin, at: earliest, setup };
  });
}

function readBook(raw) {
  bounded(raw);
  let data;
  try { data = JSON.parse(raw.replace(/^\uFEFF/, '')); }
  catch { throw new Error('Choose a valid JSON notebook export.'); }
  requireValue(object(data) && data.format === header.format && data.version === header.version &&
    data.modelVersion === MODEL_VERSION, 'Incompatible research notebook format or model version.');
  checkCounts(data);
  const ids = new Set();
  const specimens = data.specimens.map(s => {
    requireValue(object(s) && Array.isArray(s.history) && s.history.length >= 1 &&
      s.history.length <= stages.length, 'Invalid specimen history.');
    const id = checkId(s.id, /^spec-[\w-]{1,80}$/, ids);
    let earliest = '';
    const entries = s.history.map(e => {
      requireValue(object(e), 'Missing specimen event.');
      earliest = stamp(e.at, earliest);
      return { stage: e.stage, at: earliest, setup: snapshot(e.setup, true) };
    });
    const specimen = buildSpecimen(id, text(s.name, 'name'), snapshot(s.setup, true), entries);
    requireValue(specimen.stage === s.stage && specimen.createdAt === s.createdAt,
      'Specimen history disagrees with its stage or creation date.');
    specimen.checks = readChecks(s.checks, specimen);
    return specimen;
  });
  const byId = new Map(specimens.map(s => [s.id, s]));
  requireValue(specimens.length ? byId.has(data.activeId) : data.activeId === null,
    'The active specimen is missing.');
  const runs = data.runs.map(r => {
    const parent = object(r) && byId.get(r.specimenId);
    requireValue(parent?.stage === 'inspected', 'Each run needs an inspected specimen in the same file.');
    const id = checkId(r.id, /^run-[\w-]{1,80}$/, ids);
    const setup = snapshot(r.setup, true);
    matchLayout(parent.setup, setup);
    const checkCount = Object.hasOwn(r, 'checkCount') ? r.checkCount : 0;
    const createdAt = stamp(r.createdAt, parent.history.at(-1).at);
    requireValue(Number.isInteger(checkCount) && checkCount >= 0 && checkCount <= parent.checks.length &&
      (!checkCount || parent.checks[checkCount - 1].at <= createdAt) &&
      (checkCount === parent.checks.length || createdAt <= parent.checks[checkCount].at),
      'Run check count disagrees with the specimen timeline.');
    return { id, specimenId: parent.id, setup, note: text(r.note, 'note'), createdAt, checkCount };
  });
  return { ...header, activeId: data.activeId, specimens, runs };
}

function freshId(prefix, reserved) {
  for (let i = 0; i < 8; i++) {
    const suffix = globalThis.crypto?.randomUUID?.() ??
      (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    const id = prefix + '-' + suffix;
    if (!reserved.has(id)) return id;
  }
  throw new Error('Could not create a notebook ID.');
}

// Preserve both edits on a collision. A second import of the same divergent
// file reuses the first copy. Remap all run references to the right specimen.
function mergeRows(current, incoming, prefix, counts) {
  const rows = new Map(current.map(row => [row.id, row]));
  const incomingIds = new Set(incoming.map(row => row.id));
  const reserved = new Set([...rows.keys(), ...incomingIds]);
  const assignments = new Map();
  const payload = ({ id, ...data }) => JSON.stringify(data);
  // Consume matching copies one-to-one. Two deliberately repeated trials can
  // have identical settings, notes and timestamps while remaining distinct.
  const copies = new Map();
  for (const row of current) {
    if (incomingIds.has(row.id)) continue;
    const key = payload(row);
    if (!copies.has(key)) copies.set(key, []);
    copies.get(key).push(row.id);
  }
  for (const row of incoming) {
    let id = row.id;
    if (rows.has(id) && !same(rows.get(id), row)) {
      const copy = copies.get(payload(row))?.pop();
      id = copy ?? freshId(prefix, reserved);
      if (!copy) counts.copies++;
    }
    assignments.set(row.id, id);
    if (rows.has(id)) counts.skipped++;
    else {
      rows.set(id, { ...row, id });
      reserved.add(id);
    }
  }
  return { rows: [...rows.values()], assignments };
}

/** Synchronous desktop/XR store. All returned objects are immutable. An
 * inaccessible, stale, or full storage adapter never prevents JSON export. */
export function createNotebook({ storage, now = Date.now } = {}) {
  let book = emptyBook(), previous = null, warning = '', writable = true;
  const fallback = ' This session is in memory. Export it before leaving.';
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    previous = storage.getItem(NOTEBOOK_STORAGE) ?? null;
    if (previous !== null) book = readBook(previous);
  } catch {
    writable = false;
    warning = (previous === null ? 'Browser storage is unavailable.' :
      'The existing notebook could not be read and was preserved.') + fallback;
  }
  let view = freeze({ ...book, warning });
  function commit(next) {
    checkCounts(next);
    const raw = bounded(JSON.stringify(next));
    if (writable) {
      try {
        if ((storage.getItem(NOTEBOOK_STORAGE) ?? null) !== previous) {
          writable = false;
          warning = 'Another tab changed the notebook. Its copy was preserved.' + fallback;
        } else {
          storage.setItem(NOTEBOOK_STORAGE, raw);
          previous = raw;
          warning = '';
        }
      } catch {
        warning = 'Browser storage is blocked or full.' + fallback;
      }
    }
    book = next;
    view = freeze({ ...book, warning });
  }
  function active() {
    const s = book.specimens.find(item => item.id === book.activeId);
    requireValue(s, 'Create or select a specimen first.');
    return s;
  }
  function time(earliest = '') {
    const iso = new Date(now()).toISOString();
    return iso < earliest ? earliest : stamp(iso);
  }
  function specimenTime(s) {
    // Keep check prefixes consistent even if the local clock moves backward.
    let latest = s.history.at(-1).at;
    if (s.checks.at(-1)?.at > latest) latest = s.checks.at(-1).at;
    for (const run of book.runs) {
      if (run.specimenId === s.id && run.createdAt > latest) latest = run.createdAt;
    }
    return time(latest);
  }
  function revised(s, patch) {
    const setup = snapshot({ ...s.setup, ...patch });
    if (s.stage !== 'design') matchLayout(s.setup, setup);
    return same(s.setup, setup) ? s : { ...s, setup };
  }
  function save(s, runs = book.runs) {
    commit({ ...book, specimens: book.specimens.map(row => row.id === s.id ? s : row), runs });
    return s;
  }
  return Object.freeze({
    get: () => view,
    // A same-tab trip to Foundry can leave a cached Palace with an older
    // notebook. Never discard a local fallback or accept a partial replacement.
    resume() {
      if (!writable || warning) return false;
      try {
        const raw = storage.getItem(NOTEBOOK_STORAGE) ?? null;
        if (raw === previous) return false;
        const restored = readBook(raw);
        book = restored;
        previous = raw;
      } catch {
        writable = false;
        warning = 'The updated notebook could not be read. Your previous copy is still open.' + fallback;
      }
      view = freeze({ ...book, warning });
      return true;
    },
    create(name, input = {}) {
      const setup = snapshot(input);
      const id = freshId('spec', new Set(book.specimens.map(s => s.id)));
      const s = buildSpecimen(id, text(name, 'name'), setup, [{ stage: 'design', at: time(), setup }]);
      commit({ ...book, activeId: id, specimens: [...book.specimens, s] });
      return s;
    },
    select(id) {
      const s = book.specimens.find(row => row.id === id);
      requireValue(s, 'Specimen not found.');
      if (id !== book.activeId) commit({ ...book, activeId: id });
      return s;
    },
    update(input) {
      const current = active();
      const s = revised(current, input);
      return current === s ? s : save(s);
    },
    advance() {
      const s = active();
      const stage = stages[s.history.length];
      requireValue(stage, 'This specimen is already inspected.');
      const step = { stage, at: specimenTime(s), setup: s.setup };
      return save(buildSpecimen(s.id, s.name, s.setup, [...s.history, step], s.checks));
    },
    review(station, origin, expectedId) {
      const s = active();
      requireValue(s.id === expectedId, 'Active specimen changed. Reopen the review for this specimen.');
      checkStation(station, origin);
      requireValue(s.checks.length < NOTEBOOK_LIMITS.checks,
        'This specimen has reached its check limit. Start a new specimen to continue.');
      const setup = s.setup;
      let stage;
      if (station === '01-01') {
        if (s.stage === 'design') stage = 'fabricated';
      } else {
        requireMask(s.checks.findLast(c => c.station === '01-01')?.setup, setup);
        if (s.stage === 'fabricated' && !inspectPlacement(setup).overlaps) stage = 'inspected';
      }
      const at = specimenTime(s);
      const checks = [...s.checks, { station, origin, at, setup }];
      // Advance and append with one bounded write, never in separate commits.
      return save(stage ? buildSpecimen(s.id, s.name, setup, [...s.history, { stage, at, setup }], checks)
        : { ...s, checks });
    },
    record(input = {}, note = '') {
      const current = active();
      requireValue(current.stage === 'inspected', 'Fabricate and inspect this specimen before recording a run.');
      const s = revised(current, input);
      const id = freshId('run', new Set(book.runs.map(row => row.id)));
      const run = { id, specimenId: s.id, setup: s.setup, note: text(note, 'note'),
        createdAt: specimenTime(s), checkCount: s.checks.length };
      save(s, [...book.runs, run]);
      return run;
    },
    annotate(id, note) {
      const run = book.runs.find(row => row.id === id);
      requireValue(run, 'Run not found.');
      const changed = { ...run, note: text(note, 'note') };
      commit({ ...book, runs: book.runs.map(row => row.id === id ? changed : row) });
      return changed;
    },
    serialize: () => JSON.stringify(book),
    importText(raw) {
      const incoming = readBook(raw);
      const counts = { specimens: 0, runs: 0, skipped: 0, copies: 0 };
      const specimens = mergeRows(book.specimens, incoming.specimens, 'spec', counts);
      const mapped = incoming.runs.map(r => ({ ...r, specimenId: specimens.assignments.get(r.specimenId) }));
      const runs = mergeRows(book.runs, mapped, 'run', counts);
      counts.specimens = specimens.rows.length - book.specimens.length;
      counts.runs = runs.rows.length - book.runs.length;
      if (counts.specimens || counts.runs) {
        commit({ ...book, activeId: book.activeId ?? specimens.assignments.get(incoming.activeId),
          specimens: specimens.rows, runs: runs.rows });
      }
      return counts;
    },
  });
}
