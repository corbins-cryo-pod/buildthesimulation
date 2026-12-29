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
  const ring = (s, extra = 0, arc = Math.PI, rotation = 0) => {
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
    const [radial, vertical] = array.radii?.(s) ?? [radius(s), radius(s)];
    // One local frame for the insulating body and pads. Orient a single
    // pad toward the modiolus. Opposed pads share the same channel.
    const medial = (0.91 - center[0]) * side[0] + (0.67 - center[2]) * side[2] > 0 ? 1 : -1;
    const square = array.profile?.geometry.section === 'rounded-square';
    const soften = (v) => (square ? Math.sign(v) * Math.abs(v) ** 0.68 : v);
    return {
      s,
      center,
      r,
      open: arc < Math.PI,
      vertices: Array.from({ length: arc < Math.PI ? 17 : 32 }, (_, j) => {
        if (array.profile) {
          const t = arc < Math.PI ? (j / 8 - 1) * arc + rotation : (j * Math.PI) / 16;
          return center.map(
            (v, k) =>
              v +
              (vertical + extra) * up[k] * soften(Math.sin(t)) +
              (radial + extra) * medial * side[k] * soften(Math.cos(t)),
          );
        }
        const t = (j * Math.PI) / 16;
        return center.map((v, k) => v + r * (up[k] * Math.cos(t) + side[k] * Math.sin(t)));
      }),
    };
  };
  function profilePads(q) {
    const g = array.profile.geometry;
    const area =
      g.approximatePadAreaMm2 ??
      g.areaAtTipMm2 + (g.areaAtBaseMm2 - g.areaAtTipMm2) * Math.min(1, (length - q.mm) / g.carrierBaseAtMm);
    const oval = g.contactShape === 'oval-pad';
    const half = Math.max(
      0.085,
      Math.min(0.25, area / (4 * radius(q.mm) * g.contactArcHalfRadians * (oval ? Math.PI / 4 : 1))),
    );
    return q.pads.map((pad) =>
      Array.from({ length: 13 }, (_, i) => {
        const u = (i - 6) / 6;
        const arc = g.contactArcHalfRadians * (oval ? Math.sqrt(1 - 0.99 * u * u) : 1);
        return ring(q.mm + u * half, 0.006, arc, pad.azimuthRadians);
      }),
    );
  }
  return {
    body: Array.from({ length: 681 }, (_, i) => ring((length * i) / 680)),
    bands: array.profile
      ? array.contacts.flatMap(profilePads)
      : array.contacts.map((q) =>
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
