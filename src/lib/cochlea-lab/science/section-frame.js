import { CochleaPlace as P } from './place.js';

// Keep rendered scala boundaries and the worker's intracochlear contact coordinates identical.
const { base, clamp } = P;
const { sin, cos } = Math;
export function frame(p) {
  const f = base(p),
    a = f.a,
    s = clamp((a + 20) / 960),
    taper = 0.96 - 0.54 * s ** 0.64;
  // The floor is narrower toward the apex. The latter is a partial cut.
  let u = P.sample(
    [
      [-29, 1.49],
      [90, 1.37],
      [180, 1.22],
      [360, 0.8],
      [540, 0.75],
      [720, 0.67],
      [895, 0.48],
      [929, 0.28],
    ],
    a,
  );
  let v = f.o * 0.98,
    depth = taper * 0.94,
    top = taper * 1.03;
  const width = 0.14 + 0.29 * p,
    mid = (v - u) * 0.5,
    w = (u + v) * 0.5;
  const edge = (theta, dr = 0, dy = 0) => {
    const ripples =
      0.017 * sin(43 * p + theta * 5) + 0.012 * sin(137 * p + theta * 4) + 0.008 * cos(203 * p - theta * 6);
    return f.point(
      mid + (w + dr + ripples) * cos(theta) + 0.043 * sin(2 * theta + 6 * p),
      (sin(theta) > 0 ? top + dy + ripples : depth + dy + ripples) * sin(theta) +
        0.03 * cos(theta * 3 + 17 * p),
    );
  };
  return { ...f, u, v, depth, top, width, mid, w, edge, s };
}
