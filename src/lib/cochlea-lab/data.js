import metadata from './metadata.json' with { type: 'json' };
import references from './references.json' with { type: 'json' };

// The model and the prepared results use the same cell IDs and station grid.
// Bump the directory version whenever those mappings change.
const base = '/assets/cochlea-lab/v1/';
const plates = [
  'spiral',
  'scan',
  'ossicles',
  'section',
  'corti',
  'bundle',
  'ribbon',
  'population',
  'stimulus',
  'fibers',
  'electrodes',
  'pulse',
];

export const D = {
  ...metadata,
  notes: Object.fromEntries(Object.entries(references).map(([id, lines]) => [id, lines.join('\n')])),
  micrographs: metadata.micrographs.map((image) => ({ ...image, src: base + 'micrographs/' + image.file })),
  stills: Object.fromEntries(plates.map((id) => [id, base + 'plates/' + id + '.webp'])),
};

const files = {
  scan: { file: 'scan.json', valid: (x) => x?.id === 'F07' && x.micro?.volume && x.clinical?.volume },
  trains: { file: 'trains.json', valid: (x) => Array.isArray(x) && x.length === 147 },
  fibers: { file: 'fibers.bin', size: 31500 * 4 * 3 * 4 },
  peaks: { file: 'array-peaks.bin', size: 31500 * 32 * 4 },
  sites: { file: 'array-sites.bin', size: 31500 * 32 },
};
const dependencies = {
  scan: ['scan'],
  trains: ['trains'],
  electrodes: ['fibers'],
  fibers: ['fibers'],
  pulse: ['fibers', 'peaks', 'sites'],
};

async function read(key) {
  const { file, size, valid } = files[key];
  const response = await fetch(base + file);
  if (!response.ok) throw new Error(`Failed to fetch ${file} (HTTP ${response.status})`);
  const data = size ? new Uint8Array(await response.arrayBuffer()) : await response.json();
  if (size ? data.byteLength !== size : !valid(data)) throw new Error(`Invalid cochlear data in ${file}`);
  D[key] = data;
}

// Two views may request the same fiber bank while a previous view is opening.
// Reuse the transfer and keep only successful results so a failed load can retry.
const pending = new Map();
function load(key) {
  if (D[key]) return;
  if (!pending.has(key))
    pending.set(
      key,
      read(key).finally(() => pending.delete(key)),
    );
  return pending.get(key);
}

export async function prepare(id) {
  if (Object.hasOwn(dependencies, id)) await Promise.all(dependencies[id].map(load));
}
