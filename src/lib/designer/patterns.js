// Parametric site positions. Keep a single field description for the editor, presets and imports.
import {
  DEFAULT_PATTERN,
  MAX_CONTACTS,
  clamp,
  contactBounds,
  finite,
  generatePattern,
  normalizedContact,
} from './model.js';

export const PATTERN_DEFAULTS = { ...DEFAULT_PATTERN, sweep: 120, stagger: 40, spread: 75 };
const DEG = Math.PI / 180;
const TAU = 2 * Math.PI;
const H = Math.sqrt(3) / 2;
const field = (key, label, min = 1, max = 10000, unit = 'µm', step = 1) => ({
  key,
  label,
  min,
  max,
  unit,
  step,
});
const integer = (key, label, max = 256) => field(key, label, 1, max, '');
const n = (label = 'Sites') => integer('count', label, MAX_CONTACTS);
const bands = (label = 'Rings') => integer('rings', label, 64);
const rows = integer('rows', 'Rows'),
  cols = integer('cols', 'Columns');
const dx = field('pitchX', 'X pitch'),
  dy = field('pitchY', 'Y pitch');
const radius = field('radius', 'Radius', 1, 100000);
const start = field('radius', 'Inner radius', 1, 100000);
const radial = field('ringPitch', 'Radial pitch');
const grid = [rows, cols, dx, dy];
const triangular = [rows, cols, dx, field('pitchY', 'Y basis × √3/2')];
const sweep = field('sweep', 'Sweep', 1, 360, '°');
const polar = [n('Sites per ring'), bands(), start, radial];
const layouts = [
  ['grid', 'Rectangular grid', grid],
  ['hex', 'Staggered grid', triangular],
  ['line', 'Single line', [n(), dx]],
  ['circle', 'Circle', [n(), radius]],
  ['concentric', 'Concentric circles', polar],
  ['arc', 'Semicircular arc', [n(), radius]],
  ['perimeter', 'Rectangular perimeter', grid],
  ['spiral', 'Sunflower · golden angle', [n(), field('pitchX', 'Radial scale')]],
  ['checker', 'Checkerboard', grid],
  ['disk', 'Elliptical crop', grid],
  ['diamond', 'Diamond crop', grid],
  ['cross', 'Cross', grid],
  ['honeycomb', 'Honeycomb lattice', triangular],
  ['kagome', 'Kagome lattice', triangular],
  ['hexagon', 'Hexagonal shells', [bands('Shells incl. center'), field('pitchX', 'Site pitch')]],
  ['zigzag', 'Zigzag line', [n(), dx, field('pitchY', 'Row separation')]],
  ['wave', 'Sinusoidal rows', [...grid, bands('Cycles'), field('spread', 'Amplitude')]],
  [
    'gradient',
    'Graded row pitch',
    [rows, cols, dx, field('pitchY', 'First pitch'), field('spread', 'Last pitch')],
  ],
  [
    'clusters',
    'Cluster grid',
    [...grid, n('Sites per cluster'), field('radius', 'Cluster radius', 1, 100000)],
  ],
  [
    'petals',
    'Petal clusters',
    [
      bands('Petals'),
      n('Sites per petal'),
      field('radius', 'Orbit radius', 1, 100000),
      field('spread', 'Petal radius'),
    ],
  ],
  ['orbit', 'Staggered rings', [n('Innermost sites'), bands(), start, radial]],
  ['sector', 'Annular sector', [...polar, sweep]],
  [
    'pinwheel',
    'Twisted spokes',
    [n('Spokes'), bands('Sites per spoke'), start, radial, field('sweep', 'Twist', -360, 360, '°')],
  ],
  ['scroll', 'Archimedean spiral', [n(), bands('Turns'), start, field('ringPitch', 'Turn pitch')]],
  [
    'comb',
    'Shank columns',
    [
      integer('rows', 'Sites per shank'),
      integer('cols', 'Shanks'),
      field('pitchX', 'Shank pitch'),
      field('pitchY', 'Site pitch'),
      field('stagger', 'Depth stagger', 0),
      field('spread', 'Rail spacing', 0),
    ],
  ],
];

export const LAYOUTS = layouts.map(([id, label]) => [id, label]);
const fields = new Map(layouts.map(([id, , spec]) => [id, spec]));
export const patternFields = (layout) => fields.get(layout) ?? grid;
const legacy = new Set(['grid', 'hex', 'line', 'circle', 'concentric', 'arc', 'perimeter', 'spiral']);

export const LAYOUT_NOTES = {
  grid: 'Set row and column counts and the two center-to-center pitches independently.',
  hex: 'Alternate rows shift by half an X pitch. Row spacing is the Y basis times √3/2, so equal bases give equilateral triangles.',
  line: 'Set the number of sites and X pitch. Rotate the array 90° for a vertical line.',
  circle: 'Place equally spaced sites on one circumference. Radius is measured to the site centers.',
  concentric:
    'Repeat the same site count on every ring. Radial pitch separates the rings, with all angular positions aligned.',
  arc: 'Trace the right half of a circle from top to bottom, including both ends. Rotate to change the open side.',
  perimeter: 'Keep only the outside rows and columns of a rectangular grid. Each corner is counted once.',
  spiral:
    'Advance by the golden angle and grow the radius as the square root of the site index. Radial scale sets the first step.',
  checker:
    'Keep alternating grid points, starting at the upper left. X and Y pitch refer to the underlying grid.',
  disk: 'Keep grid points inside an ellipse fitted to the cells. Use equal counts and pitches for a circular crop.',
  diamond:
    'Clip a rectangular lattice to a diamond. Increase the column count to stretch the horizontal diagonal.',
  cross: 'Keep the middle row and column. An even count gives a two-site-wide arm along that axis.',
  honeycomb:
    'Alternate single and double X gaps to outline hexagons. Equal X and Y bases give equal nearest-neighbor distances.',
  kagome:
    'Every second row of a triangular lattice omits alternate sites. Equal X and Y bases form corner-sharing triangles.',
  hexagon:
    'Count the center as shell one. Each successive hexagonal shell adds six more sites than the previous outer ring.',
  zigzag:
    'Place successive sites on alternate rails. X pitch is the horizontal step between successive sites.',
  wave: 'Repeat one sinusoid across every row. Use several columns per cycle to resolve the crests and troughs.',
  gradient:
    'Space rows at linearly changing intervals. Use at least three rows to see both the first and last pitches.',
  clusters:
    'Repeat a small circle at each grid point. Set pitch between cluster centers and radius within each cluster.',
  petals:
    'Arrange smaller circles around a larger orbit. Petal radius sets the local spread, independently of the orbit radius.',
  orbit: 'Add the inner site count again on each larger ring. Alternate rings turn by half an angular step.',
  sector:
    'Sweep aligned arcs around the positive X axis. A full 360° sweep closes each ring without repeating the first site.',
  pinwheel:
    'Rotate successive rings to twist radial spokes. Twist is the total angle from the innermost to the outermost ring.',
  scroll:
    'Space sites by equal angle along a spiral. Turn pitch is the increase in radius after one revolution.',
  comb: 'Each column follows a shank. Depth stagger shifts alternate columns, while rail spacing offsets alternate rows sideways.',
};

export function normalizePattern(options) {
  const p = { ...PATTERN_DEFAULTS, ...options };
  if (!fields.has(p.layout)) p.layout = 'grid';
  for (const { key, min, max, unit } of patternFields(p.layout)) {
    const v = clamp(finite(p[key], PATTERN_DEFAULTS[key]), min, max);
    p[key] = unit === '' ? Math.floor(v) : v;
  }
  // Normalize even the dormant bore of a non-ring site. A project exported
  // and restored before switching to rings must behave identically.
  const c = normalizedContact({ ...p, rotation: p.contactRotation });
  return {
    ...p,
    x: c.x,
    y: c.y,
    shape: c.shape,
    w: c.w,
    h: c.h,
    inner: c.inner,
    contactRotation: c.rotation,
    rotation: finite(p.rotation, 0) % 360,
  };
}

// Changing layouts should not reinterpret, for example, the old site count as
// *per cluster* and the previous circle radius as a local cluster radius. Keep
// the user's site geometry and origin, then size a fresh motif around them.
export function starterPattern(layout, previous = PATTERN_DEFAULTS) {
  const p = normalizePattern(previous);
  if (layout === p.layout) return p;
  const { x, y, shape, w, h, inner, contactRotation } = p;
  const b = contactBounds({ x: 0, y: 0, shape, w, h, rotation: contactRotation });
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY);
  const s = Math.max(150, 5 * Math.ceil((2 * span) / 5));
  const starts = {
    grid: { rows: 8, cols: 8 },
    hex: { rows: 6, cols: 8 },
    line: { count: 16 },
    circle: { count: 16, radius: 3 * s },
    concentric: { count: 12, rings: 3, radius: 2 * s, ringPitch: s },
    arc: { count: 12, radius: 4 * s },
    perimeter: { rows: 7, cols: 11 },
    spiral: { count: 55 },
    checker: { rows: 9, cols: 11 },
    disk: { rows: 7, cols: 9 },
    diamond: { rows: 9, cols: 11 },
    cross: { rows: 13, cols: 17 },
    honeycomb: { rows: 8, cols: 6 },
    kagome: { rows: 8, cols: 8 },
    hexagon: { rings: 4 },
    zigzag: { count: 16 },
    wave: { rows: 2, cols: 17, rings: 2, spread: s },
    gradient: { rows: 9, cols: 6, spread: 2 * s },
    clusters: { rows: 2, cols: 3, count: 6, radius: s, pitchX: 3 * s, pitchY: 3 * s },
    petals: { rings: 6, count: 5, radius: 3 * s, spread: s },
    orbit: { count: 8, rings: 3, radius: Math.ceil(1.4 * s), ringPitch: Math.ceil(1.4 * s) },
    sector: { count: 9, rings: 3, radius: 4 * s, ringPitch: s, sweep: 120 },
    pinwheel: { count: 10, rings: 4, radius: 2 * s, ringPitch: s, sweep: 45 },
    scroll: { count: 32, rings: 2, radius: 3 * s, ringPitch: s },
    comb: { rows: 8, cols: 4, pitchX: Math.max(350, s * 2), stagger: 0, spread: 0 },
  };
  return normalizePattern({
    layout,
    x,
    y,
    shape,
    w,
    h,
    inner,
    contactRotation,
    pitchX: s,
    pitchY: s,
    ...starts[layout],
  });
}

// A clipped grid may contain far fewer sites than rows × columns. Use the same
// center test in the preview count and the generator, even on 1 × N grids.
function included(layout, r, c, rows, cols) {
  const dx = Math.abs(2 * c + 1 - cols),
    dy = Math.abs(2 * r + 1 - rows);
  switch (layout) {
    case 'perimeter':
      return r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
    case 'checker':
      return (r + c) % 2 === 0;
    case 'kagome':
      return !(r % 2 && c % 2);
    case 'disk':
      return (dx / cols) ** 2 + (dy / rows) ** 2 <= 1 + 1e-12;
    case 'diamond':
      return dx * rows + dy * cols <= rows * cols;
    case 'cross':
      return dx <= 1 || dy <= 1;
    default:
      return true;
  }
}

// Before truncation, so a UI can stop a batch that would leave a partial motif.
export function patternSize(options) {
  const { layout, count, rows, cols, rings } = normalizePattern(options);
  switch (layout) {
    case 'line':
    case 'circle':
    case 'arc':
    case 'zigzag':
    case 'spiral':
    case 'scroll':
      return count;
    case 'concentric':
    case 'petals':
    case 'sector':
    case 'pinwheel':
      return count * rings;
    case 'orbit':
      return (count * rings * (rings + 1)) / 2;
    case 'hexagon':
      return 1 + 3 * rings * (rings - 1);
    case 'clusters':
      return rows * cols * count;
    case 'perimeter':
    case 'checker':
    case 'kagome':
    case 'disk':
    case 'diamond':
    case 'cross': {
      let sites = 0;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          if (included(layout, r, c, rows, cols)) sites++;
        }
      return sites;
    }
    default:
      return rows * cols;
  }
}

export function generateArray(options, firstId = 1) {
  const p = normalizePattern(options);
  if (legacy.has(p.layout)) return generatePattern(p, firstId);

  const { layout, rows, cols, count, rings, radius, ringPitch, spread, stagger, sweep } = p;
  const sites = [],
    px = p.pitchX,
    py = p.pitchY;
  const a = p.rotation * DEG,
    cos = Math.cos(a),
    sin = Math.sin(a);
  const ox = p.x,
    oy = p.y;
  const add = (x, y, row, col) => {
    sites.push(
      normalizedContact({
        id: 'E' + (firstId + sites.length),
        group: 'pattern-' + firstId,
        row,
        col,
        x: ox + x * cos - y * sin,
        y: oy + x * sin + y * cos,
        shape: p.shape,
        w: p.w,
        h: p.h,
        inner: p.inner,
        rotation: p.contactRotation,
      })
    );
  };

  if (layout === 'hexagon') {
    // Axial coordinates on a triangular lattice, cropped at constant hex distance.
    const k = rings - 1;
    for (let r = -k; r <= k; r++) {
      for (let q = Math.max(-k, -k - r); q <= Math.min(k, k - r); q++) {
        add((q + r / 2) * px, r * H * px, r + k, q + k);
        if (sites.length >= MAX_CONTACTS) return sites;
      }
    }
  } else if (layout === 'zigzag' || layout === 'scroll') {
    for (let i = 0; i < count; i++) {
      if (layout === 'zigzag') {
        add((i - (count - 1) / 2) * px, count === 1 ? 0 : ((i % 2) - 0.5) * py, i % 2, i);
      } else {
        const t = (rings * i) / Math.max(1, count - 1),
          rad = radius + ringPitch * t;
        add(Math.cos(TAU * t) * rad, Math.sin(TAU * t) * rad, Math.floor(t), i);
      }
    }
  } else if (['orbit', 'sector', 'pinwheel', 'petals'].includes(layout)) {
    for (let r = 0; r < rings; r++) {
      const size = layout === 'orbit' ? count * (r + 1) : count;
      const rad = radius + r * ringPitch;
      for (let i = 0; i < size; i++) {
        let theta = (TAU * i) / size;
        if (layout === 'petals') {
          const center = (TAU * r) / rings,
            local = count === 1 ? 0 : spread;
          add(
            radius * Math.cos(center) + local * Math.cos(center + theta),
            radius * Math.sin(center) + local * Math.sin(center + theta),
            r,
            i
          );
        } else {
          // A full sector closes once, without coincident endpoints at the seam.
          if (layout === 'sector' && sweep < 360)
            theta = size === 1 ? 0 : sweep * DEG * (i / (size - 1) - 0.5);
          if (layout === 'orbit') theta += ((r % 2) * Math.PI) / size;
          if (layout === 'pinwheel') theta += (sweep * DEG * r) / Math.max(1, rings - 1);
          add(rad * Math.cos(theta), rad * Math.sin(theta), r, i);
        }
        if (sites.length >= MAX_CONTACTS) return sites;
      }
    }
  } else {
    const tooth = (i) => 3 * Math.floor(i / 2) + (i % 2);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!included(layout, r, c, rows, cols)) continue;
        let x = (c - (cols - 1) / 2) * px,
          y = (r - (rows - 1) / 2) * py;
        if (layout === 'honeycomb') {
          const offset = (rows > 1 && cols % 2 ? 0.25 : 0) - tooth(cols - 1) / 2;
          x = (tooth(c + (r % 2)) - 1.5 * (r % 2) + offset) * px;
          y *= H;
        }
        if (layout === 'kagome') {
          if (rows > 1) x += ((r % 2) / 2 - (cols % 2 ? 0.25 : 0)) * px;
          y *= H;
        }
        if (layout === 'gradient' && rows > 2) {
          // Cumulative sum of a linear interpolation of the intervals.
          y = r * py + ((spread - py) * r * (r - 1)) / (2 * (rows - 2)) - ((rows - 1) * (py + spread)) / 4;
        }
        if (layout === 'wave') y += spread * Math.sin((TAU * rings * c) / Math.max(1, cols - 1));
        if (layout === 'comb') {
          if (cols > 1) y += stagger * ((c % 2) - 0.5);
          if (rows > 1) x += spread * ((r % 2) - 0.5);
        }
        if (layout === 'clusters') {
          for (let i = 0; i < count; i++) {
            const theta = (TAU * i) / count,
              local = count === 1 ? 0 : radius;
            add(x + local * Math.cos(theta), y + local * Math.sin(theta), r, c);
            if (sites.length >= MAX_CONTACTS) return sites;
          }
        } else {
          add(x, y, r, c);
          if (sites.length >= MAX_CONTACTS) return sites;
        }
      }
  }
  return sites;
}
