import {
  MAX_CONTACTS,
  normalizeRouting,
  parseDesign,
  normalizedContact,
  SHAPES,
  SIDES,
  clamp,
  finite,
} from './model.js';
import { normalizeDevice } from './device.js';
import { generateArray, PATTERN_DEFAULTS, normalizePattern } from './patterns.js';
import { repeatSettings } from './masks.js';

export function fromPreset(preset) {
  const { id, name, pattern, device, routing } = preset;
  return {
    name,
    presetId: id,
    pattern,
    device,
    routing,
    contacts: generateArray(pattern),
    repeat: repeatSettings(),
  };
}
export function snapshot(doc, result) {
  return {
    schema: 'bts-neural-interface',
    version: 2,
    units: 'µm',
    name: doc.name,
    manual: !!doc.manual,
    presetId: doc.presetId,
    pattern: doc.pattern,
    routing: doc.routing,
    device: doc.device,
    contacts: doc.contacts,
    repeat: doc.repeat,
    routes: result?.routes,
    pads: result?.pads,
    checks: result?.checks,
    interpretation:
      'Concept geometry only. No process qualification, electrical or mechanical validation. ' +
      'Independent planes without vias. Derived routes and checks are recomputed on import.',
  };
}

function restorePattern(p) {
  const clean = { ...PATTERN_DEFAULTS };
  for (const [key, initial] of Object.entries(clean)) {
    if (typeof initial === 'number') clean[key] = finite(p?.[key], initial);
  }
  clean.layout = p?.layout;
  const c = normalizedContact({ ...clean, shape: p?.shape, rotation: clean.contactRotation });
  return normalizePattern({
    ...clean,
    shape: c.shape,
    x: c.x,
    y: c.y,
    w: c.w,
    h: c.h,
    inner: c.inner,
    rotation: clean.rotation % 360,
    contactRotation: c.rotation,
  });
}

function validateContacts(input) {
  if (!Array.isArray(input)) throw Error('A contacts list is required.');
  if (input.length > MAX_CONTACTS) throw Error(`The design exceeds ${MAX_CONTACTS} contacts.`);
  const ids = new Set();
  return input.map((raw, i) => {
    const fail = (key) => {
      throw Error(`Contact ${i + 1} has an invalid ${key}.`);
    };
    if (!raw || typeof raw !== 'object') fail('record');
    const c = normalizedContact(raw, i);
    if (!c.id.trim() || /[\x00-\x1f]/.test(c.id) || (raw.id != null && String(raw.id).length > 60))
      fail('ID');
    if (ids.has(c.id)) throw Error(`Contact IDs must be unique. Check ${c.id}.`);
    ids.add(c.id);
    for (const key of ['x', 'y', 'w', 'h', 'layer', 'inner', 'rotation']) {
      const v = raw[key];
      if (v == null && key !== 'x' && key !== 'y') continue;
      if ((typeof v !== 'number' && typeof v !== 'string') || !String(v).trim() || !Number.isFinite(+v))
        fail(key);
      if ((key === 'inner' && c.shape !== 'ring') || key === 'rotation') continue;
      if (c[key] !== +v) fail(key);
    }
    if (raw.shape != null && !SHAPES.includes(raw.shape)) fail('shape');
    if (raw.exit != null && raw.exit !== 'auto' && !SIDES.includes(raw.exit)) fail('exit');
    return c;
  });
}

export function restoreProject(data) {
  if (!data || data.schema !== 'bts-neural-interface' || ![1, 2].includes(data.version))
    throw Error('Choose a Neural Interface Designer JSON file (version 1 or 2).');
  if (!['µm', 'um'].includes(data.units ?? (data.version === 1 ? 'µm' : '')))
    throw Error('Use micrometres (µm) for coordinates.');
  const contacts = validateContacts(data.contacts);
  // Keep the original importer for saved thin-film work, with the new accessories off.
  const legacy = data.version === 1 ? parseDesign(data) : null;
  return {
    name: String(data.name ?? 'Imported design').slice(0, 100),
    manual: legacy ? true : !!data.manual,
    presetId: legacy ? '' : String(data.presetId ?? '').slice(0, 80),
    routing: legacy?.routing ?? normalizeRouting(data.routing),
    device: normalizeDevice(legacy ? { alignment: false } : data.device),
    contacts,
    pattern: restorePattern(data.pattern),
    repeat: repeatSettings(data.repeat),
  };
}

const columns = {
  contact_id: 'id',
  x_um: 'x',
  y_um: 'y',
  shape: 'shape',
  width_um: 'w',
  height_um: 'h',
  inner_um: 'inner',
  rotation_deg: 'rotation',
  exit: 'exit',
  layer: 'layer',
  group: 'group',
  row: 'row',
  col: 'col',
};
const numeric = new Set(['x', 'y', 'w', 'h', 'inner', 'rotation', 'layer', 'row', 'col']);
const risky = /^[\s]*[=+@-]/;
function csvCell(value) {
  if (typeof value === 'number') return value;
  let text = String(value ?? '');
  if (risky.test(text) || text.startsWith("'")) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function contactsCsv(contacts) {
  return [
    Object.keys(columns).join(','),
    ...contacts.map((c) =>
      Object.values(columns)
        .map((k) => csvCell(c[k]))
        .join(',')
    ),
  ].join('\r\n');
}

// Parse quoted fields, including escaped quotes, commas and embedded line breaks.
function rowsOf(text) {
  const rows = [];
  let value = '',
    quoted = false,
    row = [],
    ended = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = i === text.length ? '\n' : text[i];
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        ended = true;
      }
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      row.push(value);
      value = '';
      ended = false;
      if (row.length > 100) throw Error('CSV has too many columns.');
      if (ch !== ',') {
        if (row.some((v) => v.trim())) rows.push(row);
        if (rows.length > MAX_CONTACTS + 1) throw Error(`CSV exceeds ${MAX_CONTACTS} contacts.`);
        row = [];
      }
    } else if (ch === '"' && !value && !ended) quoted = true;
    else if (ch === '"' || ended) throw Error('Malformed quotes in CSV.');
    else value += ch;
  }
  if (quoted) throw Error('Unclosed quote in CSV.');
  return rows;
}
export function importCsv(text) {
  const [header = [], ...rows] = rowsOf(text.replace(/^\uFEFF/, ''));
  const labels = header.map((s) => s.trim().toLowerCase());
  if (!labels.includes('x_um') || !labels.includes('y_um'))
    throw Error('CSV needs x_um and y_um column headers.');
  if (new Set(labels).size !== labels.length) throw Error('CSV contains duplicate column names.');
  if (!rows.length) throw Error('CSV has no contact rows.');
  if (labels.includes('pad_id'))
    throw Error('Import the contacts CSV. The netlist omits contact shapes and dimensions.');
  return validateContacts(
    rows.map((row, i) => {
      if (row.length !== labels.length) throw Error(`Check the field count on CSV row ${i + 2}.`);
      const contact = {};
      labels.forEach((label, j) => {
        if (!Object.hasOwn(columns, label)) return;
        const key = columns[label],
          raw = row[j];
        if (!raw.trim()) return;
        if (numeric.has(key)) {
          if (!Number.isFinite(+raw)) throw Error(`Check ${label} on CSV row ${i + 2}.`);
          contact[key] = +raw;
        } else
          contact[key] =
            raw.startsWith("'") && (risky.test(raw.slice(1)) || raw.startsWith("''")) ? raw.slice(1) : raw;
      });
      return contact;
    })
  );
}

export function freeId(contacts) {
  // Reserve a whole array, even when imported IDs include very large suffixes.
  const taken = contacts
    .map((c) => Number(c.id.match(/^E(\d+)$/)?.[1]))
    .filter(Number.isSafeInteger)
    .sort((a, b) => a - b);
  let first = 1;
  for (const id of taken) {
    if (id >= first + MAX_CONTACTS) break;
    first = Math.max(first, id + 1);
  }
  return first;
}

// Preserve proximal clearance and distal setback while stretching a flat array.
export function matchComb(d, p, previous) {
  if (p.layout !== 'comb' || d.family !== 'penetrating' || d.architecture !== 'comb' || p.rotation % 360)
    return d;
  if (
    previous.layout === 'comb' &&
    ['rows', 'cols', 'pitchX', 'pitchY', 'stagger', 'x', 'y', 'rotation'].every((k) => previous[k] === p[k])
  )
    return d;
  const extent = (q) => ((q.rows - 1) * q.pitchY + (q.cols > 1 ? q.stagger : 0)) / 2;
  const oldSpan = previous.layout === 'comb' ? extent(previous) : null;
  const lead = oldSpan === null ? 200 : Math.max(0, previous.y - oldSpan - d.baseY);
  const distal =
    oldSpan === null ? 100 : Math.max(0, d.baseY + d.length - d.tipLength - previous.y - oldSpan);
  const baseY = p.y - extent(p) - lead,
    length = lead + 2 * extent(p) + distal + d.tipLength;
  const shift = baseY + length / 2 - (d.baseY + d.length / 2);
  const channels =
    d.fluid === 'none'
      ? {}
      : {
          channelPitch: previous.pitchX === d.channelPitch ? p.pitchX : d.channelPitch,
          channelCount: previous.cols === d.channelCount ? p.cols : d.channelCount,
          channelX: d.channelX + p.x - d.shankX,
          channelLength: clamp(d.channelLength + length - d.length, 1, 2e6),
          channelY: d.channelY + shift,
        };
  return normalizeDevice({
    ...d,
    ...channels,
    shankX: p.x,
    shankCount: p.cols,
    shankPitch: p.pitchX,
    baseY,
    length,
  });
}
