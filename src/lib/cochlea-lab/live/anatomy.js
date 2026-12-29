import { CochleaPlace as P } from '../science/place.js';
import { frame } from '../science/section-frame.js';
import { section, carrierMesh } from './structure.js';
import { CurvedArray } from '../science/array.js';

// The four control points are the same per-fiber paths used by the trial's
// electrical transfer. The fourth is the actual model soma, not a resample.
export function anatomy(bytes) {
  if (bytes.byteLength !== 31500 * 48) throw RangeError('Unexpected fiber coordinates');
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const soma = new Float32Array(31500 * 3),
    paths = new Float32Array(31500 * 12);
  for (let i = 0; i < paths.length; i++) {
    const v = data.getFloat32(i * 4, true);
    if (!Number.isFinite(v)) throw RangeError('Invalid fiber coordinate');
    paths[i] = v;
    if (i % 12 >= 9) soma[3 * Math.floor(i / 12) + (i % 12) - 9] = v;
  }
  const places = new Float64Array(15500),
    points = new Float32Array(15500 * 3),
    length = new Float32Array(15500);
  // Match the site atlas row coordinates and its sequence of seeded draws.
  let seed = 13490;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let row = 0, k = 0; row < 4; row++) {
    const n = row ? 4000 : 3500;
    for (let i = 0; i < n; i++, k++) {
      const p = (i + (0.4 + 0.11 * row) + 0.12 * (random() - 0.5)) / n;
      const f = P.base(p),
        h = (row ? 0.02 + 0.047 * p ** 1.25 : 0.032) * (1 + 0.06 * (random() - 0.5));
      const radial = row ? 0.071 + 0.03 * p - 0.057 + 0.012 * row : -0.022;
      points.set(f.point(radial + 0.00065 * (random() - 0.5), 0.075 + 0.005 * p - 0.5 * h), 3 * k);
      places[k] = p;
      length[k] = h;
      random(); // The atlas also samples a color at every receptor.
    }
  }
  const stations = Array.from({ length: 641 }, (_, i) => section(i / 640));
  // The detailed carrier compares every contact against every afferent.
  // Defer that work until a stimulation setting actually needs it.
  let carrier,
    mesh,
    arrayId = 'reference';
  const layout = () => (carrier ??= CurvedArray.build(frame, { arrayId }));
  return {
    soma,
    paths,
    points,
    places,
    length,
    stations,
    useArray(id) {
      if (id === arrayId) return;
      carrier = CurvedArray.build(frame, { arrayId: id });
      arrayId = id;
      mesh = null;
    },
    get contacts() {
      return layout().contacts;
    },
    get carrier() {
      return (mesh ??= carrierMesh(layout()));
    },
  };
}

export function pathAt(paths, id) {
  return [0, 3, 6, 9].map((k) => paths.subarray(id * 12 + k, id * 12 + k + 3));
}
export function pointAt(xyz, id) {
  return xyz.subarray(id * 3, id * 3 + 3);
}
export function projection(w, h, { turn, tilt, zoom, center, shiftX, shiftY }) {
  const ct = Math.cos(turn),
    st = Math.sin(turn),
    ca = Math.cos(tilt),
    sa = Math.sin(tilt);
  const scale = Math.min(w / 9.9, h / 8.55) * zoom;
  const u = w * 0.5 + shiftX,
    v = h * 0.51 + shiftY;
  function xyz(x, y, z) {
    x -= center[0];
    y -= center[1];
    z -= center[2];
    const q = x * st + z * ct;
    return [u + scale * (x * ct - z * st), v + scale * (q * sa - y * ca), q * ca + y * sa];
  }
  function project(a, k = 0) {
    return xyz(a[k], a[k + 1], a[k + 2]);
  }
  return { scale, project };
}
