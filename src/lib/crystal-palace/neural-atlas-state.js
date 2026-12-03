// Portable, device-local design hypotheses. The schema intentionally carries no stimulation
// settings or inferred biological response: the added wall contact has no assigned polarity.
export const ATLAS_TRAY_FORMAT = 'bts.neural-interface-atlas.tray';
export const ATLAS_TRAY_VERSION = 1;
export const ATLAS_TRAY_STORAGE = 'bts:crystal-palace:neural-interface-atlas:tray:v1';
export const ATLAS_TRAY_LIMITS = Object.freeze({ designs: 100, name: 96, note: 1600, json: 1024 * 1024 });

const PARENT = 'microchannel';
const KIND = 'user-hypothesis';
const ID = /^variant-[A-Za-z0-9_-]{1,80}$/;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const error = (message) => { throw new Error(message); };
const envelope = (designs) => ({ format: ATLAS_TRAY_FORMAT, version: ATLAS_TRAY_VERSION, designs });
const wallCodes = (opposing) => opposing ? ['left', 'right'] : ['left'];
const cloneDesign = (d) => ({ ...d, contacts: [...d.contacts] });

function textField(value, key, limit, required) {
  if (typeof value !== 'string') error('Design ' + key + ' must be text.');
  const trimmed = value.replace(/\r\n?/g, '\n').trim();
  if (required && !trimmed) error('Give this design a name before saving.');
  if (trimmed.length > limit) error('Design ' + key + ' must be at most ' + limit + ' characters.');
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(trimmed)) error('Design ' + key + ' contains an unsupported control character.');
  if (key === 'name' && /[\n\t]/.test(trimmed)) error('Keep the design name on one line.');
  return trimmed;
}
function checked(d) {
  if (!isObject(d) || typeof d.id !== 'string' || !ID.test(d.id)) error('Invalid or missing Atlas variant ID.');
  if (d.parentId !== PARENT) error('This design has an unknown parent; this tray edits the microchannel exhibit.');
  if (d.kind !== KIND) error('Only personal design hypotheses belong in this tray.');
  if (typeof d.opposing !== 'boolean') error('Specify whether an opposing wall contact is present.');
  const walls = wallCodes(d.opposing);
  if (!Array.isArray(d.contacts) || d.contacts.length !== walls.length || !walls.every((w, i) => d.contacts[i] === w)) {
    error('Contact geometry is inconsistent with the parent and the opposing-wall setting.');
  }
  return { id: d.id, parentId: PARENT, kind: KIND, name: textField(d.name, 'name', ATLAS_TRAY_LIMITS.name, true),
    note: textField(d.note, 'note', ATLAS_TRAY_LIMITS.note, false), opposing: d.opposing, contacts: walls };
}
function parse(raw) {
  if (typeof raw !== 'string') error('Import a JSON text file exported from the Atlas tray.');
  if (raw.length > ATLAS_TRAY_LIMITS.json) error('This file is too large for the Atlas tray.');
  let obj;
  try { obj = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch { error('This is not valid JSON. Choose an Atlas tray export.'); }
  if (!isObject(obj) || obj.format !== ATLAS_TRAY_FORMAT) error('This file is not a Neural Interface Design Atlas tray.');
  if (obj.version !== ATLAS_TRAY_VERSION) error('Unsupported Atlas tray version. Open this file with a compatible Atlas.');
  if (!Array.isArray(obj.designs) || obj.designs.length > ATLAS_TRAY_LIMITS.designs) error('An Atlas tray holds at most 100 designs.');
  const ids = new Set();
  return obj.designs.map((x) => {
    const d = checked(x);
    if (ids.has(d.id)) error('The file contains two designs with the same ID.');
    ids.add(d.id);
    return d;
  });
}
function freshId(inUse) {
  for (let i = 0; i < 5; i++) {
    const suffix = globalThis.crypto?.randomUUID?.() ?? (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    const id = 'variant-' + suffix;
    if (!inUse.has(id)) return id;
  }
  error('Could not allocate a new variant ID. Please try again.');
}

/** Pass localStorage, or a Storage-compatible adapter. No writes take place during construction. */
export function createAtlasTray(storage) {
  function read() {
    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') error('Device storage is unavailable. Allow site storage to save designs.');
    let raw;
    try { raw = storage.getItem(ATLAS_TRAY_STORAGE); } catch { error('Device storage cannot be read. Check browser site-storage permissions.'); }
    if (raw === null) return [];
    try { return parse(raw); } catch (e) { error('The saved tray could not be read and has not been overwritten. ' + e.message); }
  }
  function write(designs) {
    if (designs.length > ATLAS_TRAY_LIMITS.designs) error('Your tray is full (100 designs).');
    const data = JSON.stringify(envelope(designs));
    if (data.length > ATLAS_TRAY_LIMITS.json) error('The design tray exceeds its storage limit.');
    try { storage.setItem(ATLAS_TRAY_STORAGE, data); } catch { error('Could not save on this device. Site storage is blocked or full.'); }
  }
  return Object.freeze({
    list() { return read().map(cloneDesign); },
    save(input) {
      if (!isObject(input)) error('Provide a design name, note, and contact layout.');
      const current = read();
      const ids = new Set(current.map(d => d.id));
      const updating = input.id !== undefined && input.id !== null;
      if (updating && !ids.has(input.id)) error('This saved design no longer exists. Duplicate the microchannel to create a new one.');
      const id = updating ? input.id : freshId(ids);
      const d = checked({ id, parentId: PARENT, kind: KIND, name: input.name, note: input.note ?? '',
        opposing: input.opposing, contacts: wallCodes(input.opposing) });
      const next = updating ? current.map(item => item.id === id ? d : item) : [...current, d];
      write(next);
      return cloneDesign(d);
    },
    export(id) {
      const current = read();
      const selection = id === undefined ? current : current.filter(d => d.id === id);
      if (id !== undefined && !selection.length) error('Select a saved design to export.');
      return JSON.stringify(envelope(selection), null, 2);
    },
    import(raw) {
      // Validate the entire document before modifying local storage. Duplicate imports are
      // idempotent; if another device edited the same ID, keep both versions, never overwrite.
      const imported = parse(raw);
      const current = read();
      const all = new Map(current.map(d => [d.id, d]));
      const reserved = new Set([...all.keys(), ...imported.map(d => d.id)]);
      const accepted = [];
      for (const design of imported) {
        let d = design;
        const existing = all.get(d.id);
        if (existing && JSON.stringify(existing) !== JSON.stringify(d)) {
          // Reimporting a divergent design should not yield repeated copies.
          const match = [...all.values()].find(v => v.id !== d.id && v.name === d.name && v.note === d.note && v.opposing === d.opposing);
          if (match) d = match;
          else { const id = freshId(reserved); reserved.add(id); d = { ...d, id }; }
        }
        all.set(d.id, d);
        accepted.push(cloneDesign(d));
      }
      if (all.size !== current.length) write([...all.values()]);
      return accepted;
    }
  });
}
