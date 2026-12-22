// ASCII AutoCAD 2000. Each feature is a positive, closed LWPOLYLINE. Widths
// are physical contours so a reader can ignore display lineweight entirely.
// Combine overlapping areas per layer before generating tool paths.
import { geometry } from './device.js';
import { maskLayers, reticle } from './masks.js';
import { outline } from './gds.js';

const MAX_BYTES = 96 * 1024 * 1024;
const MAX_VERTICES = 2500000;
const tooLarge = () => {
  throw Error('DXF exceeds the drawing budget. Reduce the design or export individual SVG layers.');
};
const collapsed = () => {
  throw Error('A DXF feature collapses at 1 nm resolution.');
};

// Round only at the CAD boundary. Integer nanometres allow exact duplicate
// removal. Limits also ensure serialised numbers stay in ordinary decimal form.
function nm(value) {
  const n = Math.round(value * 1000);
  if (!Number.isSafeInteger(n)) throw Error('Invalid or out-of-range DXF coordinate.');
  return n;
}
const mm = (value) => nm(value) / 1e6;
const same = (a, b) => a.x === b.x && a.y === b.y;
const layerName = (layer) =>
  String(layer.number).padStart(2, '0') + '_' + layer.key.replace(/[^a-z0-9]/gi, '_').toUpperCase();
const colors = { 1: 2, 2: 4, 3: 6, 4: 1, 10: 9, 11: 8, 20: 7, 30: 5, 31: 4, 40: 3, 50: 6, 90: 7 };

class Drawing {
  constructor() {
    this.parts = [];
    this.chunks = [];
    this.size = 0;
    this.vertices = 0;
    this.handle = 0x100;
  }
  id() {
    return (this.handle++).toString(16).toUpperCase();
  }
  emit(...tags) {
    const text = tags.join('\n') + '\n';
    this.size += text.length;
    if (this.size > MAX_BYTES) tooLarge();
    this.parts.push(text);
    if (this.parts.length >= 2048) this.flush();
  }
  flush() {
    this.chunks.push(this.parts.join(''));
    this.parts.length = 0;
  }
  text() {
    this.flush();
    return this.chunks.join('');
  }
  table(name, count) {
    const owner = this.id();
    this.emit(0, 'TABLE', 2, name, 5, owner, 330, 0, 100, 'AcDbSymbolTable', 70, count);
    return owner;
  }
  entity(type, owner, layer, subclass) {
    this.emit(0, type, 5, this.id(), 330, owner, 100, 'AcDbEntity', 8, layer, 100, subclass);
  }
  contour(owner, layer, points) {
    if (points.length > MAX_VERTICES - this.vertices) tooLarge();
    const vertices = [];
    for (const p of points) {
      const v = { x: nm(p.x), y: nm(p.y), bulge: p.bulge ?? 0 };
      const last = vertices.at(-1);
      if (last && same(last, v)) last.bulge = v.bulge;
      else vertices.push(v);
    }
    if (vertices.length > 1 && same(vertices[0], vertices.at(-1))) vertices.pop();
    if (vertices.length < 3) collapsed();
    const [a, b] = vertices;
    if (vertices.every((p) => (p.x - a.x) * (b.y - a.y) === (p.y - a.y) * (b.x - a.x))) collapsed();
    this.vertices += vertices.length;
    this.entity('LWPOLYLINE', owner, layer, 'AcDbPolyline');
    this.emit(90, vertices.length, 70, 1);
    for (const { x, y, bulge } of vertices) {
      this.emit(10, x / 1e6, 20, y / 1e6);
      if (bulge) this.emit(42, +bulge.toFixed(12));
    }
  }
}

function tables(out, layers) {
  out.emit(0, 'SECTION', 2, 'TABLES');
  const lines = out.table('LTYPE', 3);
  for (const name of ['ByBlock', 'ByLayer', 'Continuous']) {
    out.emit(
      0,
      'LTYPE',
      5,
      out.id(),
      330,
      lines,
      100,
      'AcDbSymbolTableRecord',
      100,
      'AcDbLinetypeTableRecord',
      2,
      name,
      70,
      0,
      3,
      '',
      72,
      65,
      73,
      0,
      40,
      0
    );
  }
  out.emit(0, 'ENDTAB');
  const owner = out.table('LAYER', layers.length + 1);
  function declare(name, color) {
    out.emit(
      0,
      'LAYER',
      5,
      out.id(),
      330,
      owner,
      100,
      'AcDbSymbolTableRecord',
      100,
      'AcDbLayerTableRecord',
      2,
      name,
      70,
      0,
      62,
      color,
      6,
      'Continuous'
    );
  }
  declare('0', 7);
  for (const layer of layers) declare(layerName(layer), colors[layer.number] ?? 7);
  out.emit(0, 'ENDTAB');
  const blocks = out.table('BLOCK_RECORD', 3);
  const records = ['*Model_Space', '*Paper_Space', 'DIE'].map((name) => {
    const id = out.id();
    out.emit(
      0,
      'BLOCK_RECORD',
      5,
      id,
      330,
      blocks,
      100,
      'AcDbSymbolTableRecord',
      100,
      'AcDbBlockTableRecord',
      2,
      name,
      340,
      0
    );
    return { id, name };
  });
  out.emit(0, 'ENDTAB', 0, 'ENDSEC');
  return records;
}

// Walk the right edge of a stroke in Cartesian coordinates. At a left turn
// this edge is an outer arc. DXF encodes its signed sweep as tan(angle / 4).
// The inner edge instead passes through the intersection of the offset lines.
function side(points, radius) {
  const edge = [];
  let before;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy);
    const n = { x: dy / length, y: -dx / length };
    const at = (p, v, bulge = 0) => ({ x: p.x + radius * v.x, y: p.y + radius * v.y, bulge });
    if (!before) edge.push(at(a, n));
    else {
      const cross = before.x * n.y - before.y * n.x,
        dot = before.x * n.x + before.y * n.y;
      if (cross > 1e-10) {
        edge.push(at(a, before, Math.tan(Math.atan2(cross, dot) / 4)), at(a, n));
      } else if (cross < -1e-10) {
        edge.push(at(a, { x: (before.x + n.x) / (1 + dot), y: (before.y + n.y) / (1 + dot) }));
      }
    }
    before = n;
    if (i === points.length - 1) edge.push(at(b, n, 1)); // semicircle to the opposite side
  }
  return edge;
}

// Stop a run before its inner offset doubles back, or the cumulative turning
// exceeds a quarter turn. Joining two round-ended runs covers exactly the same
// bend, including tight serpentine turns and thick ribbon outlines.
function stroke(item, emit) {
  const radius = item.width / 2;
  if (!Number.isFinite(radius) || nm(item.width) < 1) collapsed();
  if (item.points.length > 100000) tooLarge();
  let run = [],
    heading = 0,
    turn = 0,
    trim = 0,
    lastLength = 0;
  function finish() {
    if (run.length < 2) collapsed();
    emit(side(run, radius).concat(side(run.reverse(), radius)));
  }
  for (const src of item.points) {
    const p = { x: src.x, y: -src.y },
      q = run.at(-1);
    if (!q) {
      run.push(p);
      continue;
    }
    const dx = p.x - q.x,
      dy = p.y - q.y,
      length = Math.hypot(dx, dy);
    if (length < 1e-9) continue;
    const direction = Math.atan2(dy, dx);
    if (run.length > 1) {
      const delta = direction - heading;
      const angle = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
      const setback = radius * Math.tan(angle / 2);
      if (turn + angle > Math.PI / 2 + 1e-9 || setback + trim >= lastLength || setback >= length) {
        finish();
        run = [q];
        turn = trim = 0;
      } else {
        turn += angle;
        trim = setback;
      }
    }
    run.push(p);
    heading = direction;
    lastLength = length;
  }
  finish();
}

function features(out, owner, layers) {
  for (const layer of layers) {
    const name = layerName(layer);
    const emit = (points) => out.contour(owner, name, points);
    for (const item of layer.items) {
      if (item.points && item.width != null) {
        stroke(item, emit);
      } else {
        // Same sampled circles, rounded substrates and split annuli as GDSII.
        if (item.shape === 'ring' && item.inner > 0 && nm(item.inner) < 1) collapsed();
        for (const path of item.points ? [item.points] : outline(item)) {
          if (path.length > 100000) tooLarge();
          emit(path.map((p) => ({ x: p.x, y: -p.y })).reverse());
        }
      }
    }
  }
}

export function writeDxf(doc, result, g = geometry(doc, result), layers = maskLayers(doc, result, g)) {
  const out = new Drawing();
  const { box, offsets } = reticle(g.bounds, doc.repeat);
  out.emit(
    0,
    'SECTION',
    2,
    'HEADER',
    9,
    '$ACADVER',
    1,
    'AC1015',
    9,
    '$HANDSEED',
    5,
    'FFFFFF',
    9,
    '$INSUNITS',
    70,
    4,
    9,
    '$MEASUREMENT',
    70,
    1,
    9,
    '$LUNITS',
    70,
    2,
    9,
    '$LUPREC',
    70,
    6,
    9,
    '$INSBASE',
    10,
    0,
    20,
    0,
    30,
    0,
    9,
    '$EXTMIN',
    10,
    mm(box.minX),
    20,
    mm(-box.maxY),
    30,
    0,
    9,
    '$EXTMAX',
    10,
    mm(box.maxX),
    20,
    mm(-box.minY),
    30,
    0,
    0,
    'ENDSEC'
  );
  const blocks = tables(out, layers);
  out.emit(0, 'SECTION', 2, 'BLOCKS');
  for (const { id, name } of blocks) {
    out.entity('BLOCK', id, '0', 'AcDbBlockBegin');
    out.emit(2, name, 70, 0, 10, 0, 20, 0, 30, 0, 3, name, 1, '');
    if (name === 'DIE') features(out, id, layers);
    out.entity('ENDBLK', id, '0', 'AcDbBlockEnd');
  }
  out.emit(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
  for (const offset of offsets) {
    out.entity('INSERT', blocks[0].id, '0', 'AcDbBlockReference');
    out.emit(2, 'DIE', 10, mm(offset.x), 20, mm(-offset.y), 30, 0);
  }
  out.emit(0, 'ENDSEC', 0, 'EOF');
  return out.text();
}
