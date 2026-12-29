// Millimetres. These surfaces use the same section frames as the Spiral and
// Array chapters. Nothing here changes the precomputed field transfer.
import { frame } from '../science/section-frame.js';

export function section(p) {
  const f = frame(p);
  const rim = Array.from({ length: 49 }, (_, j) => f.edge((j * Math.PI) / 24));
  const lower = [
    f.point(-f.u, -0.08),
    f.point(-f.u * 0.5, -0.175),
    f.point(-f.width * 0.54, -0.026),
    f.point(-0.5 * f.width),
    f.point(0, 0.012),
    f.point(0.5 * f.width),
    f.point(f.v - 0.046, -0.018),
  ];
  const roof = [f.point(-0.19, 0.055), f.point(f.v - 0.096, 0.055 + 0.39 * f.top)];
  const side = Array.from({ length: 6 }, (_, j) =>
    f.edge(0.05 + j * 0.068 + 0.027 * Math.sin(125 * p + j) + 0.012 * Math.sin(313 * p + j), -0.058, -0.038),
  );
  return {
    rim,
    lower,
    roof,
    side,
    foot: lower[3],
    edge: lower[5],
    width: f.width,
    outside: f.edge(0, 0.078, 0.078),
    inside: f.edge(Math.PI, 0.078, 0.078),
    base: f.point(0, 0.06),
  };
}

export function carrierMesh(array) {
  const { length, coords, radius } = array;
  // Use the tangent of the curved array rather than a screen-space disc.
  const ring = (s, extra = 0) => {
    const center = coords(s),
      a = coords(Math.max(0, s - 0.002)),
      b = coords(Math.min(length, s + 0.002));
    const axis = b.map((v, k) => v - a[k]),
      d = Math.hypot(...axis);
    const [x, y, z] = axis.map((v) => v / d),
      planar = Math.hypot(x, z);
    const side = [-z / planar, 0, x / planar],
      up = [(-x * y) / planar, planar, (-z * y) / planar];
    const r = radius(s) + extra;
    return {
      s,
      center,
      r,
      vertices: Array.from({ length: 24 }, (_, j) => {
        const t = (j * Math.PI) / 12;
        return center.map((v, k) => v + r * (up[k] * Math.cos(t) + side[k] * Math.sin(t)));
      }),
    };
  };
  return {
    body: Array.from({ length: 681 }, (_, i) => ring((length * i) / 680)),
    bands: array.contacts.map((q) =>
      Array.from({ length: 13 }, (_, i) => ring(q.mm + (i - 6) / 30, i === 0 || i === 12 ? 0 : 0.015)),
    ),
  };
}

// Representative central axons enter the modiolus before converging on a
// common oblique cut plane. Preserve peripheral-to-central radial ordering.
export function central(soma, i) {
  const k = i * 3,
    x = soma[k],
    y = soma[k + 1],
    z = soma[k + 2];
  const t = Math.atan2(z - 0.67, x - 0.91);
  const r = 0.52 * Math.sqrt(1 - (i + 0.5) / 31500);
  const angle = t + i * 2.399963229728653;
  const u = r * Math.cos(angle),
    v = r * Math.sin(angle);
  return [
    [x, y, z],
    [0.91 + 0.65 * r * Math.cos(t), y - 0.37, 0.67 + 0.65 * r * Math.sin(t)],
    [0.71 + u, -2.77, 0.72 + v],
    [1.41 + 0.88 * u, -4.01 + 0.47 * u + 0.12 * v, 0.94 + v],
  ];
}
