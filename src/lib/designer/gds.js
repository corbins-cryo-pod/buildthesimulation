// GDSII stream writer. One die, optionally placed multiple times with SREFs.
// See Calma Stream Format 5.1, records 0–33. Invert Y once at the file boundary.
import { geometry } from './device.js';
import { maskLayers, reticle } from './masks.js';

const grid = (value) => {
  const n = Math.round(value * 1000);
  if (!Number.isSafeInteger(n) || Math.abs(n) > 2147483647)
    throw Error('GDS exceeds the signed 1 nm coordinate range. Reduce the array span or repeat count.');
  return n;
};

class Stream {
  constructor() {
    this.bytes = new Uint8Array(65536);
    this.at = 0;
  }
  record(code, data = []) {
    const type = code & 255;
    const stride = { 0: 0, 2: 2, 3: 4, 5: 8, 6: 1 }[type];
    const length = 4 + stride * data.length + (type === 6 ? data.length % 2 : 0);
    if (length > 65534) throw Error('GDS record too long.');
    if (this.at + length > this.bytes.length) {
      if (this.bytes.length >= 128 * 1024 * 1024)
        throw Error('GDS exceeds 128 MB. Export individual SVG layers instead.');
      const larger = new Uint8Array(this.bytes.length * 2);
      larger.set(this.bytes);
      this.bytes = larger;
    }
    const view = new DataView(this.bytes.buffer, this.at, length);
    view.setUint16(0, length);
    view.setUint16(2, code);
    for (let i = 0; i < data.length; i++) {
      const offset = 4 + i * stride;
      if (type === 6) view.setUint8(offset, data.charCodeAt(i));
      if (type === 2) view.setInt16(offset, data[i]);
      if (type === 3) view.setInt32(offset, data[i]);
      if (type === 5) {
        // Positive UNITS values are base-16 fractions with an excess-64 exponent.
        let n = data[i],
          exponent = 64;
        while (n < 1 / 16) {
          n *= 16;
          exponent--;
        }
        while (n >= 1) {
          n /= 16;
          exponent++;
        }
        view.setUint8(offset, exponent);
        for (let j = 1; j <= 7; j++) {
          n *= 256;
          view.setUint8(offset + j, Math.floor(n));
          n -= Math.floor(n);
        }
      }
    }
    this.at += length;
  }
  element(layer, points, width = 0) {
    const xy = [];
    for (const p of points) {
      const x = grid(p.x),
        y = grid(-p.y);
      if (x !== xy.at(-2) || y !== xy.at(-1)) xy.push(x, y);
    }
    if (xy.length < (width ? 4 : 6)) throw Error('A mask feature collapses at 1 nm resolution.');
    this.record(width ? 0x0900 : 0x0800);
    this.record(0x0d02, [layer]);
    this.record(0x0e02, [0]);
    if (width) {
      this.record(0x2102, [1]); // Round-ended path
      this.record(0x0f03, [grid(width)]);
    } else if (xy[0] !== xy.at(-2) || xy[1] !== xy.at(-1)) xy.push(xy[0], xy[1]);
    this.record(0x1003, xy);
    this.record(0x1100);
  }
}

export function outline(item) {
  const { x, y, w, h, shape, rotation = 0, inner = 0, radius = 0 } = item;
  const a = (rotation * Math.PI) / 180,
    cos = Math.cos(a),
    sin = Math.sin(a);
  const point = (u, v) => ({ x: x + u * cos - v * sin, y: y + u * sin + v * cos });
  const arc = (rx, ry, start = 0, count = 96) =>
    Array.from({ length: count }, (_, i) => {
      const t = start + (i * Math.PI) / 48;
      return point(rx * Math.cos(t), ry * Math.sin(t));
    });
  // Two half annuli preserve a real hole without relying on polygon winding.
  if (shape === 'ring' && inner > 0)
    return [0, Math.PI].map((start) => [
      ...arc(w / 2, w / 2, start, 49),
      ...arc(inner / 2, inner / 2, start, 49).reverse(),
    ]);
  if (shape === 'circle' || shape === 'ring' || shape === 'ellipse') {
    return [arc(w / 2, shape === 'ellipse' ? h / 2 : w / 2)];
  }
  const u = w / 2,
    v = (shape === 'square' ? w : h) / 2;
  if (radius > 0) {
    const points = [];
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1) * (u - radius),
        cy = (i < 2 ? 1 : -1) * (v - radius);
      for (let j = 0; j <= 24; j++) {
        const angle = ((i * 24 + j) * Math.PI) / 48;
        points.push(point(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)));
      }
    }
    return [points];
  }
  return [[point(-u, -v), point(u, -v), point(u, v), point(-u, v)]];
}

export function writeGds(doc, result, g = geometry(doc, result), layers = maskLayers(doc, result, g)) {
  const stream = new Stream();
  const now = new Date();
  const time = [
    now.getUTCFullYear(),
    now.getUTCMonth() + 1,
    now.getUTCDate(),
    now.getUTCHours(),
    now.getUTCMinutes(),
    now.getUTCSeconds(),
  ];
  const dates = [...time, ...time];
  const { offsets } = reticle(g.bounds, doc.repeat);
  stream.record(0x0002, [600]);
  stream.record(0x0102, dates);
  stream.record(0x0206, 'BTS_INTERFACE');
  stream.record(0x0305, [0.001, 1e-9]);
  stream.record(0x0502, dates);
  stream.record(0x0606, 'DIE');
  for (const l of layers)
    for (const item of l.items) {
      if (!item.points) {
        for (const polygon of outline(item)) stream.element(l.number, polygon);
      } else if (!item.width) stream.element(l.number, item.points);
      else {
        // Retain shared endpoints across splits for older 200-coordinate readers.
        for (let i = 0; i < item.points.length - 1; i += 189) {
          stream.element(l.number, item.points.slice(i, i + 190), item.width);
        }
      }
    }
  stream.record(0x0700);
  if (offsets.length > 1) {
    stream.record(0x0502, dates);
    stream.record(0x0606, 'RETICLE');
    for (const { x, y } of offsets) {
      stream.record(0x0a00);
      stream.record(0x1206, 'DIE');
      stream.record(0x1003, [grid(x), grid(-y)]);
      stream.record(0x1100);
    }
    stream.record(0x0700);
  }
  stream.record(0x0400);
  return stream.bytes.slice(0, stream.at);
}
