import { D } from '../data.js';

/* Human frequency scale, measured targets and fitted line in mm. */
const PI = Math.PI,
  rad = PI / 180,
  TAU = PI * 2,
  clamp = (x, m = 0, M = 1) => Math.max(m, Math.min(M, x)),
  mix = (a, b, t) => a + (b - a) * t;
const data = D.trajectory;
function sample(table, x, k = 1) {
  let i = 0,
    j = table.length - 1;
  while (j > i + 1) {
    let m = (i + j) >> 1;
    if (x < table[m][0]) j = m;
    else i = m;
  }
  return mix(table[i][k], table[j][k], clamp((x - table[i][0]) / (table[j][0] - table[i][0])));
}
const freq = (p) => 165.4 * (10 ** (2.1 * (1 - p)) - 0.88),
  place = (hz) => clamp(1 - Math.log10(hz / 165.4 + 0.88) / 2.1);
const station = (a, r, y) => [0.91 - r * Math.cos(a * rad), y - 1.22, 0.67 - r * Math.sin(a * rad)];
const start = data.path[0][0],
  end = data.path.at(-1)[0],
  n = 5000;
let table = [],
  inverse = [],
  cum = 0,
  prev;
for (let j = 0; j <= n; j++) {
  let a = mix(start, end, j / n),
    r = sample(data.path, a),
    h = sample(data.path, a, 2),
    p = station(a, r, h);
  if (j > 0) cum += Math.hypot(...p.map((v, k) => v - prev[k]));
  table.push([a, cum, r, h, sample(data.path, a, 3)]);
  inverse.push([cum, a]);
  prev = p;
}
const L = cum,
  angle = (p) => sample(inverse, L * p),
  along = (a) => sample(table, a) / L;
const refs = [
  [8000, 52, 6.8, 45, 3.41],
  [4000, 129, 11.7, 129, 6.89],
  [2000, 230, 16.47, 210, 9.26],
  [1000, 345, 21.02, 330, 12.15],
  [500, 482, 25.16, 464, 14.89],
  [250, 620, 28.73, 562, 16.3],
  [125, 749, 31.47, 668, 17.3],
];
const correspondence = [[-28.8, -13], [0, 3], ...refs.map((v) => [v[1], v[3]]), [860, 705], [928.8, 721]];
const ganglionA = (a) => sample(correspondence, a);
const ganglionR = (a) =>
  sample(
    [
      [-13, 2.86],
      [20, 2.78],
      [68, 2.23],
      [132, 1.75],
      [180, 1.53],
      [240, 1.36],
      [300, 1.28],
      [360, 1.13],
      [450, 0.86],
      [540, 0.68],
      [620, 0.53],
      [680, 0.42],
      [721, 0.36],
    ],
    a,
  );
function baseAt(a) {
  let r = sample(table, a, 2),
    h = sample(table, a, 3),
    o = sample(table, a, 4),
    p = along(a);
  const cos = Math.cos(a * rad),
    sin = Math.sin(a * rad);
  const point = (u = 0, v = 0, w = 0) => [
    0.91 - (r + u) * cos + w * sin,
    h - 1.22 + v,
    0.67 - (r + u) * sin - w * cos,
  ];
  return { a, p, r, h, o, point, xyz: point(), normal: [-cos, 0, -sin], tangent: [sin, 0, -cos] };
}
const base = (p) => baseAt(angle(p));
function sgAt(b) {
  let r = ganglionR(b),
    y = sample(table, b, 3) - 0.28 - 0.16 * Math.exp(-b / 120);
  return station(b, r, y);
}
const sg = (p) => sgAt(ganglionA(angle(p)));
// Fourth-order analytic gammatone magnitude. ERB and bandwidth per Glasberg & Moore / Patterson.
const erb = (f) => 24.7 * (1 + 0.00437 * f);
function gain(f, cf, bw = 1) {
  let u = (f - cf) / (1.019 * erb(cf) * bw);
  return (1 + u * u) ** -2;
}
const phaseLag = (f, cf, bw = 1) => 4 * Math.atan((f - cf) / (1.019 * erb(cf) * bw));
export const CochleaPlace = Object.freeze({
  freq,
  place,
  angle,
  along,
  refs,
  station,
  base,
  baseAt,
  sg,
  sgAt,
  ganglionA,
  ganglionR,
  gain,
  phaseLag,
  erb,
  sample,
  clamp,
  mix,
  rad,
  TAU,
  start,
  end,
  L,
  table,
});
