import { electrode, POSITION_LIMITS } from './config.js';

export const RECORDING_PRESETS = [
  { id: 'point', name: 'Single contact' },
  { id: 'depth', name: 'Depth probe' },
  { id: 'grid', name: '2 × 2 array' }
];

export function recordingContacts(preset) {
  const centers = preset === 'depth' ? [250, 650, 1050, 1400].map(z => [0, 0, z])
    : preset === 'grid' ? [-200, 200].flatMap(x => [-200, 200].map(y => [x, y, 650]))
    : [[0, 0, 900]];
  return centers.map(([x, y, z], i) => electrode('E' + (i + 1), { x, y, z, weight: i ? 0 : -1 }));
}

export function position(axis, value) {
  const [lo, hi] = POSITION_LIMITS[axis];
  return Math.max(lo, Math.min(hi, value));
}

export function addContact(config, selected, recording) {
  const list = config.electrodes, n = list.length;
  if (n >= 6) return config;
  const current = list[selected];
  const extra = recording
    ? { x: position('x', current.x + 60), y: position('y', current.y + 60), z: current.z, weight: 0 }
    : { x: [100, -100, 0, 0, 100][n - 1], y: [0, 0, 100, -100, 100][n - 1], weight: 1, z: config.top + config.depth / 2 };
  return { ...config, electrodes: [...list, electrode('E' + (n + 1), extra)] };
}

export function removeContact(config, selected) {
  if (config.electrodes.length <= 1) return config;
  const list = config.electrodes.filter((_, i) => i !== selected);
  return { ...config, electrodes: list.map((e, i) => ({ ...e, id: 'E' + (i + 1) })) };
}

export const contactKey = electrodes => JSON.stringify(electrodes.map(({ id, x, y, z }) => [id, x, y, z]));
