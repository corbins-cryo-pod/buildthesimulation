import { assignPads, clamp, contactBounds, finite, layoutBounds } from './model.js';

// All lengths in the shared drawing are micrometres. Plan +Y is down the page.
// The mask writer and both viewers consume this geometry, including the frame.
export const DEFAULT_DEVICE = {
  family: 'surface',
  architecture: 'comb',
  length: 2000,
  tipLength: 160,
  shankWidth: 110,
  shankPitch: 350,
  shankCount: 4,
  shankX: 0,
  baseY: -1000,
  finish: 'Pt',
  metalThickness: 0.5,
  cover: 3,
  optical: 'none',
  lightSize: 30,
  lightPitch: 1,
  lightX: 0,
  lightY: 0,
  wavelength: 470,
  fluid: 'none',
  channelWidth: 20,
  channelDepth: 15,
  channelCount: 4,
  channelPitch: 150,
  channelX: 0,
  channelY: 0,
  channelLength: 1400,
  gel: 'none',
  gelThickness: 30,
  gelMargin: 15,
  gelPattern: 'islands',
  alignment: true,
  markSize: 60,
  apertureInset: 0,
};
export const DEVICE_CHOICES = {
  family: ['surface', 'penetrating'],
  architecture: ['comb', 'needles'],
  finish: ['Au', 'Pt', 'PtIr', 'IrOx', 'TiN', 'PEDOT:PSS', 'Graphene', 'ITO', 'Carbon', 'Custom'],
  optical: ['none', 'led', 'waveguide', 'window'],
  fluid: ['none', 'parallel', 'comb', 'serpentine'],
  gel: ['none', 'PEG', 'Alginate', 'GelMA', 'Conductive'],
  gelPattern: ['islands', 'sheet'],
};
export const DEVICE_LIMITS = {
  length: [2, 100000],
  tipLength: [1, 100000],
  shankWidth: [1, 20000],
  shankPitch: [1, 50000],
  shankCount: [1, 256, 1],
  shankX: [-1e6, 1e6],
  baseY: [-1e6, 1e6],
  metalThickness: [0.01, 500],
  cover: [0.01, 1000],
  lightSize: [0.5, 10000],
  lightPitch: [1, 4096, 1],
  lightX: [-1e5, 1e5],
  lightY: [-1e5, 1e5],
  wavelength: [350, 1100, 1],
  channelWidth: [0.5, 10000],
  channelDepth: [0.5, 10000],
  channelCount: [1, 256, 1],
  channelPitch: [1, 50000],
  channelX: [-1e6, 1e6],
  channelY: [-1e6, 1e6],
  channelLength: [1, 2e6],
  gelThickness: [0.1, 20000],
  gelMargin: [0, 10000],
  markSize: [1, 10000],
  apertureInset: [0, 1000],
};

export function normalizeDevice(input = {}) {
  const d = { ...DEFAULT_DEVICE };
  for (const [key, values] of Object.entries(DEVICE_CHOICES)) {
    if (values.includes(input?.[key])) d[key] = input[key];
  }
  for (const [key, [lo, hi, integer]] of Object.entries(DEVICE_LIMITS)) {
    const value = clamp(finite(input?.[key] ?? d[key], d[key]), lo, hi);
    d[key] = integer ? Math.floor(value) : value;
  }
  d.alignment = input?.alignment !== false;
  d.tipLength = Math.min(d.length, d.tipLength);
  return d;
}

export const isComb = (d) => d.family === 'penetrating' && d.architecture === 'comb';
export const isVertical = (d) => d.family === 'penetrating' && d.architecture === 'needles';

export function getShanks(d) {
  if (!isComb(d)) return [];
  const { shankWidth: width, baseY, tipLength, shankCount } = d;
  const tipY = baseY + d.length;
  return Array.from({ length: shankCount }, (_, i) => {
    const x = d.shankX + (i - (shankCount - 1) / 2) * d.shankPitch;
    const left = x - width / 2,
      right = x + width / 2;
    return {
      x,
      width,
      baseY,
      tipY,
      tipLength,
      points: [
        { x: left, y: baseY },
        { x: right, y: baseY },
        { x: right, y: tipY - tipLength },
        { x, y: tipY },
        { x: left, y: tipY - tipLength },
      ],
    };
  });
}

export function getLights(d, contacts) {
  if (d.optical === 'none') return [];
  return contacts
    .filter((_, i) => i % d.lightPitch === 0)
    .map((c) => ({
      x: c.x + d.lightX,
      y: c.y + d.lightY,
      w: d.lightSize,
      h: d.lightSize,
      shape: d.optical === 'led' ? 'square' : 'circle',
      rotation: 0,
      contactId: c.id,
    }));
}

export function getChannels(d) {
  if (d.fluid === 'none') return [];
  const { channelX, channelY, channelLength, channelCount, channelPitch, channelWidth: width } = d;
  const start = channelY - channelLength / 2,
    end = channelY + channelLength / 2;
  const lanes = Array.from({ length: channelCount }, (_, i) => {
    const x = channelX + (i - (channelCount - 1) / 2) * channelPitch;
    return {
      width,
      points: [
        { x, y: start },
        { x, y: end },
      ],
    };
  });
  if (d.fluid === 'serpentine') {
    return [{ width, points: lanes.flatMap(({ points }, i) => (i % 2 ? points.reverse() : points)) }];
  }
  if (d.fluid === 'comb' && channelCount > 1) {
    lanes.push({ width, points: [lanes[0].points[0], lanes.at(-1).points[0]] });
  }
  return lanes;
}

// Isotropic drawing offset of the principal radii. Ellipses keep elliptical boundaries.
export function resizeContact(c, margin) {
  const ring = c.shape === 'ring';
  const inner = ring ? Math.max(0, c.inner - 2 * margin) : 0;
  const w = c.w + 2 * margin,
    h = (['rectangle', 'ellipse'].includes(c.shape) ? c.h : c.w) + 2 * margin;
  if (Math.min(w, h) <= 0 || (ring && inner >= w)) return null;
  return { ...c, shape: ring && !inner ? 'circle' : c.shape, w, h, inner };
}
function coatings(d, contacts) {
  if (d.gel === 'none' || !contacts.length) return [];
  if (d.gelPattern === 'sheet') {
    const b = layoutBounds(contacts, [], d.gelMargin);
    return [
      {
        x: (b.minX + b.maxX) / 2,
        y: (b.minY + b.maxY) / 2,
        shape: 'rectangle',
        rotation: 0,
        w: b.maxX - b.minX,
        h: b.maxY - b.minY,
        inner: 0,
      },
    ];
  }
  return contacts.map((c) => resizeContact(c, d.gelMargin));
}

export function extend(b, x, y, margin = 0) {
  b.minX = Math.min(b.minX, x - margin);
  b.minY = Math.min(b.minY, y - margin);
  b.maxX = Math.max(b.maxX, x + margin);
  b.maxY = Math.max(b.maxY, y + margin);
}
export function mergeBox(b, other) {
  extend(b, other.minX, other.minY);
  extend(b, other.maxX, other.maxY);
}

export function geometry(doc, result) {
  const { contacts, routing: r } = doc;
  const d = doc.device || DEFAULT_DEVICE;
  const shanks = getShanks(d),
    pads = result?.pads ?? assignPads(contacts, r, shanks);
  const ribbons = r.substrateStyle === 'ribbons' && !shanks.length;
  const board = layoutBounds(contacts, pads, Math.max(r.substrateMargin, ribbons ? r.insulationMargin : 0));
  if (shanks.length) {
    board.maxY = d.baseY;
    board.minY = Math.min(board.minY, d.baseY - r.bankDistance - r.substrateMargin);
    board.minX = Math.min(board.minX, shanks[0].x - d.shankWidth / 2 - r.substrateMargin);
    board.maxX = Math.max(board.maxX, shanks.at(-1).x + d.shankWidth / 2 + r.substrateMargin);
  }
  const lights = getLights(d, contacts),
    channels = getChannels(d),
    gel = coatings(d, contacts);
  const guides =
    d.optical === 'waveguide'
      ? lights.map(({ x, y }) => ({
          points: [
            { x, y: board.minY },
            { x, y },
          ],
          width: d.lightSize,
        }))
      : [];
  const bounds = { ...board };
  mergeBox(bounds, layoutBounds(contacts, pads));
  for (const s of shanks) extend(bounds, s.x, s.tipY);
  for (const item of [...lights, ...gel]) mergeBox(bounds, contactBounds(item));
  for (const path of [...guides, ...channels, ...(result?.routes ?? [])]) {
    if (path.status === 'unrouted') continue;
    const margin = path.width / 2 + (ribbons && path.contactId ? r.insulationMargin : 0);
    for (const p of path.points) extend(bounds, p.x, p.y, margin);
  }
  if (isVertical(d)) for (const c of contacts) extend(bounds, c.x, c.y, d.shankWidth / 2);
  const marks = [];
  if (d.alignment) {
    const size = d.markSize;
    for (const x of [bounds.minX - size, bounds.maxX + size]) {
      for (const y of [bounds.minY - size, bounds.maxY + size]) marks.push({ x, y, size });
    }
    for (const mark of marks) extend(bounds, mark.x, mark.y, size * 0.75);
  }
  return { bounds, board, shanks, lights, channels, guides, gel, marks, ribbons, pads };
}
