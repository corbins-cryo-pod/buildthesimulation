import * as THREE from 'three';

/* Section through a human cochlear turn. Model units are micrometres.
   Landmark definitions and sources are in notes/section.md.
 */

const PI = Math.PI,
  TAU = 2 * PI,
  sin = Math.sin,
  cos = Math.cos,
  sq = (x) => x * x;
const sat = (x) => Math.max(0, Math.min(1, x)),
  mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => {
  const f = sat((x - a) / (b - a));
  return f * f * (3 - 2 * f);
};
const samples = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
const rev = (a) => [...a].reverse(),
  xy = (p, z = 0) => [p[0], p[1], z];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function interpolate(a, x) {
  let i = 1;
  while (i < a.length - 1 && a[i][0] < x) i++;
  return lerp(a[i - 1], a[i], sat((x - a[i - 1][0]) / (a[i][0] - a[i - 1][0]))).slice(1);
}
// Mean radial spans in the human section series. Raufer et al., Table 1.
// The upper bridge and bony spans are unreported at 31.6 mm.
const widths = [
  [1, 138, 130, 1143],
  [6.7, 213, 177, 922],
  [12.3, 262, 238, 826],
  [16, 287, 299, 732],
  [18.9, 321, 328, 648],
  [21.5, 346, 373, 520],
  [24.1, 394, 381, 537],
  [26, 413, 470, 439],
  [28.1, 472, 466, 404],
  [30, 471, 519, 358],
  [31.6, 573, 519, 358],
];
// BM fraction, ST and SVM areas (mm²), ST and SVM long axes (µm).
// 180°, 360°, 540° and 720° are from Agrawal et al., Tables 3,7.
// Near 0° only ST area comes from Fujiwara et al. End profiles are schematic.
const canals = [
  [2.38 / 35.04, 2.29, 2.14, 2190, 2110],
  [0.4072, 1.35, 1.19, 1690, 1630],
  [0.6156, 1.01, 1.24, 1430, 1580],
  [0.7625, 0.73, 1.07, 1400, 1440],
  [0.8818, 0.68, 0.88, 1580, 1440],
  [1, 0.56, 0.79, 1560, 1520],
];

function cubic(a, b, c, d, n = 16) {
  return samples(n, (t) =>
    a.map(
      (v, i) => v * (1 - t) ** 3 + 3 * b[i] * t * (1 - t) ** 2 + 3 * c[i] * sq(t) * (1 - t) + d[i] * t ** 3,
    ),
  );
}
function join(...paths) {
  const a = [];
  for (const path of paths) for (const p of path) if (!a.length || dist(a[a.length - 1], p) > 0.0001) a.push(p);
  if (a.length > 1 && dist(a[0], a[a.length - 1]) < 0.0001) a.pop();
  return a;
}
function area(a) {
  let s = 0;
  for (let i = 0, j = a.length - 1; i < a.length; j = i++) s += a[j][0] * a[i][1] - a[i][0] * a[j][1];
  return s / 2;
}
function perimeter(p) {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += dist(p[i], p[i - 1]);
  return s;
}
function contains(poly, [x, y]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const u = poly[i],
      v = poly[j];
    if (u[1] > y !== v[1] > y && x < ((v[0] - u[0]) * (y - u[1])) / (v[1] - u[1]) + u[0]) hit = !hit;
  }
  return hit;
}
function edgeDist(p, a, b) {
  const u = b[0] - a[0],
    v = b[1] - a[1];
  const t = sat(((p[0] - a[0]) * u + (p[1] - a[1]) * v) / (u * u + v * v || 1));
  return sq(a[0] + t * u - p[0]) + sq(a[1] + t * v - p[1]);
}
function clearance(poly, p) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    best = Math.min(best, edgeDist(p, poly[j], poly[i]));
  return Math.sqrt(best);
}
function bounds(p) {
  return [
    [Math.min(...p.map((x) => x[0])), Math.min(...p.map((x) => x[1]))],
    [Math.max(...p.map((x) => x[0])), Math.max(...p.map((x) => x[1]))],
  ];
}
function convexHull(a) {
  const p = [...a].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  function chain(arr) {
    const h = [];
    for (const r of arr) {
      while (h.length > 1) {
        const q = h[h.length - 1],
          s = h[h.length - 2];
        if ((q[0] - s[0]) * (r[1] - s[1]) - (q[1] - s[1]) * (r[0] - s[0]) > 0) break;
        h.pop();
      }
      h.push(r);
    }
    return h.slice(0, -1);
  }
  return [...chain(p), ...chain(rev(p))];
}
function oval(x, y, a, b, phi = 0, n = 20) {
  return Array.from({ length: n }, (_, i) => {
    const u = a * cos((TAU * i) / n),
      v = b * sin((TAU * i) / n);
    return [x + u * cos(phi) - v * sin(phi), y + v * cos(phi) + u * sin(phi)];
  });
}
function profile(place) {
  const [bmWidth, bridgeWidth, oslWidth] = interpolate(widths, 35.04 * place);
  const [stTarget, svmTarget, wt, wv] = interpolate(canals, place);
  const A = oslWidth,
    B = A + bridgeWidth,
    C = B + bmWidth;
  const stWidth = Math.max(C + 66, wt),
    svmWidth = Math.max(C + 54, wv);
  const taper = smooth(0.412, 0.81, place);
  const tl = -(stWidth - C) * 0.32,
    tr = stWidth + tl;
  const vl = -(svmWidth - C) * 0.27,
    vr = svmWidth + vl;
  // Lateral wall. Reissner rises from limbus E to edge F.
  const H = 49 + 20 * place,
    dx = Math.min(1, (bmWidth - 6) / 176);
  const F = [C + Math.min(122, 0.44 * (vr - C)), 622 - 205 * place - 110 * smooth(0.77, 0.896, place)];
  const E = [B - 258 - 62 * place, 122 + 15 * place];
  const R = [B - Math.min(125, bridgeWidth * 0.71), H + 29]; // tectorial attachment
  const baseX = B - 375 - 51 * place;
  const ot = (x) => 25 + 50 * sq(1 - sat(x / A));
  const ob = (x) => -25 - 50 * sq(1 - sat(x / A));
  const bt = (x) => {
    const u = sat((x - A) / (B - A));
    return (25 + 3.1 * u) * (1 - u);
  };
  const bb = (x) => {
    const u = sat((x - A) / (B - A));
    return -5 - (20 + 3.7 * u) * (1 - u);
  };
  const floor = (x) => (x > A ? bt(x) : ot(x));
  const L = [baseX, floor(baseX)];
  const oslTop = samples(40, (t) => [A * t, ot(A * t)]),
    oslBottom = samples(40, (t) => [A * t, ob(A * t)]);
  const bridgeTop = samples(24, (t) => [A + t * (B - A), bt(A + t * (B - A))]);
  const bridgeBottom = samples(24, (t) => [A + t * (B - A), bb(A + t * (B - A))]);
  const showTop = samples(32, (t) => [L[0] * t, floor(L[0] * t)]);
  const slope = cubic(L, [L[0] + 58, L[1] + 1], [E[0] - 74, E[1] - 4], E);
  const limbusLip = join(
    cubic(E, [E[0] + 52, E[1] - 3], [R[0] - 54, R[1] + 12], R),
    cubic(R, [R[0] + 50, R[1] - 11], [R[0] + 46, R[1] - 31], [R[0] + 23, R[1] - 38], 9),
    cubic(
      [R[0] + 23, R[1] - 38],
      [R[0] - 42, R[1] - 39],
      [R[0] - 21, mix(R[1] - 39, 35, 0.65)],
      [B - 79, 35],
      10,
    ),
    cubic([B - 79, 35], [B - 48, 22], [B - 36, 21], [B - 2, 29], 8),
  );
  const limbus = join(
    slope,
    limbusLip,
    samples(32, (t) => [mix(B, L[0], t), floor(mix(B, L[0], t))]),
  );
  const rm = cubic(
    E,
    lerp(E, F, 0.31).map((x, i) => x + (i ? -14 : 5)),
    lerp(E, F, 0.7).map((x, i) => x + (i ? -9 : 4)),
    F,
    44,
  );
  const striaHeight = 244 - 112 * place,
    strTop = F[1] - 55 + 34 * place,
    strLow = strTop - striaHeight;
  const innerWallX = (y) => F[0] + 4 + 17 * sin(PI * sat((strTop - y) / (strTop - strLow)));
  const striaFront = samples(32, (t) => [innerWallX(mix(strTop, strLow, t)), mix(strTop, strLow, t)]);
  const crease = [C + 37, 80];
  const face = join(
    cubic(F, [F[0] + 1, F[1] - 10], [F[0] + 4, strTop + 12], striaFront[0], 7),
    striaFront,
    cubic(striaFront.at(-1), [F[0] + 4, strLow - 25], [F[0] - 44, strLow - 22], [F[0] - 37, strLow - 52], 10),
    cubic([F[0] - 37, strLow - 52], [F[0] - 35, strLow - 95], [F[0] + 28, 128], crease, 12),
    cubic(crease, [C + 25, 48], [C + 32, 21], [C, 16], 9),
  );
  const stria = join(
    striaFront,
    samples(28, (t) => [innerWallX(mix(strLow, strTop, t)) + 36 + 4 * sin(t * PI), mix(strLow, strTop, t)]),
  );
  const X = (x) => B + x * dx,
    Y = (y) => (y * H) / 61.5;
  const tmTip = [X(91), Y(72)];
  const tmUpper = cubic(R, [X(-23), Y(84)], [X(87), Y(110)], tmTip, 28);
  const tmLower = join(
    cubic(tmTip, [X(91), Y(61)], [X(85), Y(65)], [X(79), Y(67)], 7),
    cubic([X(79), Y(67)], [X(65), Y(66)], [X(46), Y(57)], [X(31), Y(51)], 10),
    cubic([X(31), Y(51)], [X(23), Y(46)], [X(25), Y(47)], [X(17), Y(49)], 7),
    cubic([X(17), Y(49)], [X(-12), Y(56)], [X(-51), Y(61)], [R[0] + 10, R[1] - 14], 14),
    [[R[0] - 2, R[1] - 10]],
  );
  const tm = join(tmUpper, tmLower);
  const archEnd = [X(158), 20];
  const outerSulcus = join(
    cubic([X(99), Y(53)], [X(125), Y(43)], [archEnd[0] - 12, 21], archEnd, 14),
    cubic(archEnd, [mix(archEnd[0], C, 0.38), 15], [C - 12, 12], [C, 16], 20),
  );
  const covering = join(outerSulcus, [
    [C, 0],
    [X(151), 0],
  ]);
  const lowerSM = join(cubic(E, [E[0] + 52, E[1] - 3], [R[0] - 54, R[1] + 12], R), tmUpper, outerSulcus);
  const sm = join(rm, face, rev(lowerSM));
  const roof = rev(tmLower).filter((p) => p[0] > R[0] + 40 && p[0] < X(21));
  const lip = limbusLip.slice(limbusLip.findIndex((p) => dist(p, R) < 0.0001) + 6);
  const sulcus = join(
    roof,
    [
      [X(16), Y(42)],
      [X(6), Y(38)],
    ],
    rev(lip),
  );
  const stTop = join(oslBottom, bridgeBottom, [[C, -5]]);
  // Solve two independent scalar area constraints. Width is a radial proxy.
  function stWall(h) {
    const mid = [mix(C * 0.54, C * 0.335, taper), -h];
    const joint = [tr, -h * mix(0.4, 0.24, taper)];
    const medial = join(
      cubic([0, -75], [tl * 0.74, -93], [tl, -h * 0.26], [tl, -h * 0.45], 14),
      cubic(
        [tl, -h * 0.45],
        [tl, -h * (0.89 - 0.128 * taper - 0.071 * sin(PI * taper))],
        [mid[0] * 0.45, -h],
        mid,
        24,
      ),
    );
    const lateral = cubic(
      mid,
      [mix(C * 0.858, C * 0.521, taper), -h],
      [tr, -h * (mix(0.86, 0.26, taper) - 0.107 * sin(PI * taper))],
      joint,
      30,
    );
    const lowerLig = cubic(joint, [tr, -h * 0.19], [C + 40, -39], [C, -5], 16);
    const wall = join(medial, lateral);
    return { st: join(wall, lowerLig, rev(stTop)), stWall: wall, lowerLig };
  }
  function svWall(h) {
    const v = smooth(0.411, 0.893, place),
      tip = smooth(0.76, 0.886, place),
      mid = [C * (0.485 - 0.135 * v - 0.057 * tip), h],
      joint = [vr, Math.min(h * 0.74, F[1] + 78 - 48 * v - 8 * tip)];
    const upper = join(
      cubic([0, 75], [vl * 0.73, 119], [vl, h * 0.255], [vl, h * 0.47], 15),
      cubic([vl, h * 0.47], [vl, h * (0.762 - 0.039 * v - 0.114 * tip)], [C * 0.19, h], mid, 24),
      cubic(
        mid,
        [mix(mid[0], vr, 0.316 - 0.044 * v - 0.133 * tip), h],
        [vr, mix(h, joint[1], 0.713 + 0.237 * v + 0.039 * tip)],
        joint,
        28,
      ),
    );
    const upperLig = cubic(
      joint,
      [vr - 4, mix(joint[1], F[1], 0.45)],
      [F[0] + 13, mix(joint[1], F[1], 0.66)],
      F,
      13,
    );
    return { sv: join(upper, upperLig, rev(rm), rev(slope), rev(showTop)), svWall: upper, upperLig };
  }
  function solve(factory, name, target) {
    let lo = 360,
      hi = 3600;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) * 0.5;
      if (Math.abs(area(factory(mid)[name])) < target * 1e6) lo = mid;
      else hi = mid;
    }
    return [factory((lo + hi) * 0.5), (lo + hi) * 0.5];
  }
  const smArea = (Math.abs(area(sm)) + Math.abs(area(sulcus))) * 1e-6;
  const [{ st, stWall: stEdge, lowerLig }, stH] = solve(stWall, 'st', stTarget);
  const [{ sv, svWall: svEdge, upperLig }, svH] = solve(svWall, 'sv', svmTarget - smArea);
  const stArea = Math.abs(area(st)) * 1e-6,
    svArea = Math.abs(area(sv)) * 1e-6;
  const metrics = {
    place,
    bmWidth,
    bridgeWidth,
    oslWidth,
    rmSpan: perimeter(rm),
    stArea,
    svArea,
    smArea,
    svmArea: svArea + smArea,
    stWidth,
    svmWidth,
  };
  const J = svEdge.at(-1),
    K = stEdge.at(-1);
  const U = [Math.max(tr, vr, F[0] + 69) + 197 - 90 * place, F[1] * 0.36];
  const ligOuter = join(
    cubic(J, [J[0] + 107, J[1] - 67], [U[0], U[1] + 220], U, 26),
    cubic(U, [U[0], U[1] - 199], [K[0] + 101, K[1] + 55], K, 26),
  );
  const ligament = join(upperLig, face, rev(lowerLig), rev(ligOuter));
  // Modiolar canal window and bony rim. End positions are coarse context.
  const rx = 177 + 34 * place,
    ry = 151 + 53 * place;
  const gx = Math.min(tl, vl) - rx - 77,
    gy = -55 - 49 * place;
  const canalPt = (f) => [gx + rx * cos(f), gy + ry * sin(f)];
  const arc = samples(84, (t) => canalPt(mix(-0.17, -TAU + 0.92, t)));
  const neck = join(
    cubic([0, -75], [-31, -56], [gx + rx + 51, gy + 51], arc[0], 14),
    arc,
    cubic(arc.at(-1), [gx + rx, gy + ry * 0.46], [-91, 49], [0, 75], 16),
  );
  const lumen = join(svEdge, ligOuter, rev(stEdge), neck);
  const hull = convexHull([...lumen, [gx - rx - 76, gy - 114]]);
  const padded = convexHull(hull.flatMap((p) => oval(...p, 152 - 14 * place, 122 - 21 * place, 0, 28)));
  const dense = padded.flatMap((p, i) => {
    const q = padded[(i + 1) % padded.length],
      n = Math.ceil(dist(p, q) / 27);
    return samples(n, (t) => lerp(p, q, t)).slice(0, n);
  });
  const rim = dense.map(([x, y]) => [
    x + 12 * sin(y / 138) + 6 * cos(x / 73 + y / 87),
    y + 7 * cos(y / 46 + x / 105) + 9 * sin(x / 85),
  ]);
  // Leave a medial window into the auditory nerve. A true opening in the
  // solid wall avoids draping central processes across uninterrupted bone.
  function openLeft(poly, fromTop, limit) {
    const gate = (y) => {
      let k = -1,
        error = Infinity;
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          e = Math.abs(p[1] - y);
        if (p[0] < limit && e < error) {
          k = i;
          error = e;
        }
      }
      return k;
    };
    const i = gate(gy + (fromTop ? 22 : -92)),
      j = gate(gy + (fromTop ? -92 : 22));
    const forward = i < j ? poly.slice(i, j + 1) : poly.slice(i).concat(poly.slice(0, j + 1));
    if (forward.some((p) => p[0] > 0)) return forward;
    return rev(j < i ? poly.slice(j, i + 1) : poly.slice(j).concat(poly.slice(0, i + 1)));
  }
  const outer = openLeft(rim, true, gx - rx - 46),
    inner = openLeft(lumen, false, gx - rx + 51);
  const lateralOpening = [outer.at(-1), outer[0]],
    medialOpening = [inner[0], inner.at(-1)];
  const bone = join(outer, inner);
  const exits = join(lateralOpening, rev(medialOpening));
  return {
    A,
    B,
    C,
    L,
    E,
    F,
    R,
    H,
    U,
    dx,
    X,
    Y,
    archEnd,
    ot,
    ob,
    bt,
    bb,
    oslTop,
    oslBottom,
    bridgeTop,
    bridgeBottom,
    bone,
    exits,
    outer,
    inner,
    lateralOpening,
    medialOpening,
    st,
    sm,
    sulcus,
    sv,
    stH,
    svH,
    stEdge,
    svEdge,
    upperLig,
    lowerLig,
    ligament,
    ligOuter,
    rm,
    stria,
    striaHeight,
    strLow,
    strTop,
    innerWallX,
    limbus,
    tm,
    covering,
    rx,
    ry,
    gx,
    gy,
    neck,
    lumen,
    rim,
    metrics,
  };
}

function section(opts = {}) {
  const T = THREE,
    col = (c) => new T.Color(c),
    v = (p) => new T.Vector3(...p);
  const print = opts.detail === 'print';
  const place = Number.isFinite(opts.place) ? sat(opts.place) : 0.6156;
  const d = profile(place),
    { A, B, C, E, F, R, H, gx, gy, rx, ry, stH, svH, metrics } = d;
  const D = 465; // visible depth of the specimen, with a slight longitudinal bow
  let seed = 0x67a45bc1;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rr = (a, b) => mix(a, b, rnd()),
    choose = (a) => a[Math.floor(rnd() * a.length)];
  const mapped = ([x, y, z]) => [x - 27 * sq(Math.min(0, z / D)), y - 19 * Math.min(0, z / D), z];
  const root = new T.Group();
  root.name = 'Human cochlear turn · radial section';
  const layers = [
    {
      id: 'sv',
      name: 'Scala vestibuli',
      color: '#568cbd',
      info: 'The upper chamber contains perilymph. Motion at the oval window drives pressure changes here.',
    },
    {
      id: 'sm',
      name: 'Scala media',
      color: '#60d7c3',
      info: 'The cochlear duct contains potassium-rich endolymph. The bundles at the tips of the hair cells project into this compartment.',
    },
    {
      id: 'st',
      name: 'Scala tympani',
      color: '#52809d',
      info: 'This lower chamber contains perilymph and ends basally at the round window. The pressure difference across the partition sets it in motion.',
    },
    {
      id: 'rm',
      name: 'Reissner’s membrane',
      color: '#a4f0e7',
      info: 'The oblique membrane separates the endolymph in the duct from the perilymph above it. Its thin cellular layers help maintain the chemical boundary.',
    },
    {
      id: 'wall',
      name: 'Spiral ligament',
      color: '#cb9c81',
      info: 'This connective tissue anchors the lateral edge of the basilar membrane and supports the stria vascularis.',
    },
    {
      id: 'stria',
      name: 'Stria vascularis',
      color: '#e66c78',
      info: 'The capillary-rich strip on the outer wall maintains potassium-rich endolymph and the positive electrical potential of the cochlear duct.',
    },
    {
      id: 'bm',
      name: 'Basilar membrane',
      color: '#78e3de',
      info: 'The vibrating membrane extends from the inner sulcus region to the basilar crest. Its radial width increases toward the apex. Motion and thickness are enlarged here.',
    },
    {
      id: 'corti',
      name: 'Organ of Corti',
      color: '#f9ac5f',
      info: 'The inner hair cell row sends most of the afferent signal. Three outer hair cell rows feed mechanical energy back into the partition.',
    },
    {
      id: 'tm',
      name: 'Tectorial membrane',
      color: '#acafe3',
      info: 'This hydrated extracellular matrix extends from the spiral limbus over the sensory epithelium. Relative motion bends the hair bundles.',
    },
    {
      id: 'bridge',
      name: 'Bridge and limbus',
      color: '#90b696',
      info: 'A broad soft tissue bridge spans the gap between the bony shelf and the basilar membrane in humans. The spiral limbus above it anchors the tectorial membrane.',
    },
    {
      id: 'osl',
      name: 'Osseous spiral lamina',
      color: '#f3d3a4',
      info: 'Two thin bony plates project from the central core. Bundles of nerve fibers run between them toward the sensory cells.',
    },
    {
      id: 'sg',
      name: 'Spiral ganglion',
      color: '#f7c363',
      info: 'Rosenthal’s canal contains the cell bodies of auditory neurons. Their peripheral processes contact hair cells, while central processes run toward the brainstem. A sample is shown.',
    },
    {
      id: 'bone',
      name: 'Bony wall',
      color: '#dbbf95',
      info: 'The otic capsule encloses the fluid spaces. The central core, or modiolus, is on the left in the radial view. Its cut margin and porosity are illustrative.',
    },
  ].map((x) => ({ ...x, on: true }));
  const tint = Object.fromEntries(layers.map((l) => [l.id, l.color]));
  const animated = [],
    fluid = [],
    shearing = [];
  const flex = (x) => smooth(E[0] + 22, B + 47, x) * (1 - smooth(B + 57, C, x));
  function animate(mesh) {
    const inst = !!mesh.isInstancedMesh;
    const attr = inst ? mesh.instanceMatrix : mesh.geometry.attributes.position;
    const a = attr.array,
      n = attr.count;
    const idx = [],
      gain = [],
      origin = [];
    for (let i = 0; i < n; i++) {
      const j = inst ? 16 * i + 12 : 3 * i;
      const x = a[j] + 27 * sq(Math.min(0, a[j + 2] / D));
      const y = a[j + 1] + 19 * Math.min(0, a[j + 2] / D);
      let w = flex(x);
      if (mesh.userData.layer === 'sm') w *= smooth(0, 48, mix(E[1], F[1], (x - E[0]) / (F[0] - E[0])) - y);
      if (mesh.userData.layer === 'st') w *= smooth(-224, -48, y);
      if (w > 0) {
        idx.push(j + 1);
        origin.push(a[j + 1]);
        gain.push(w);
      }
    }
    if (idx.length) {
      attr.setUsage(T.DynamicDrawUsage);
      animated.push({
        attr,
        idx: new Int32Array(idx),
        origin: new Float32Array(origin),
        gain: new Float32Array(gain),
      });
    }
  }
  function slide(mesh, isBundle) {
    const attr = mesh.geometry.attributes.position,
      a = attr.array;
    const idx = [],
      origin = [],
      gain = [];
    for (let j = 0; j < a.length; j += 3) {
      const x = a[j] + 27 * sq(Math.min(0, a[j + 2] / D)),
        y = a[j + 1] + 19 * Math.min(0, a[j + 2] / D);
      let g = smooth(R[0] + 13, B + 76, x);
      if (isBundle) {
        const radial = (x - B) / d.dx;
        const base = radial < 34 ? 43.3 : 53.7 + 3.9 * Math.round((radial - 48) / 10.6);
        g *= smooth(-0.2, 4.2, (y * 61.5) / H - base);
      }
      if (g > 0) {
        idx.push(j);
        origin.push(a[j]);
        gain.push(g);
      }
    }
    shearing.push({
      attr,
      idx: new Int32Array(idx),
      origin: new Float32Array(origin),
      gain: new Float32Array(gain),
    });
  }
  function put(mesh, id, name, dynamic = false) {
    mesh.name = name;
    mesh.userData.layer = id;
    root.add(mesh);
    if (dynamic) animate(mesh);
    if (id === 'tm') slide(mesh, false);
    return mesh;
  }
  function bulk(id, name, p, k, colors, params = {}, dynamic = false, norm = null) {
    const g = new T.BufferGeometry();
    g.setIndex(k);
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    if (norm) g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    else g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: !!colors,
      roughness: 0.64,
      ...params,
    });
    return put(new T.Mesh(g, m), id, name, dynamic);
  }
  function oriented(ring, ccw = true) {
    const path = join(ring);
    return area(path) > 0 === ccw ? path : rev(path);
  }
  function faces(loops) {
    const rings = loops.map((path) => path.map((p) => new T.Vector2(...p)));
    return T.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
  }
  // Front and back cut planes have their own normals. The same boundary
  // vertices define the longitudinal walls so adjacent tissues meet.
  function solid(id, name, ring, color, opt = {}) {
    const loops = [oriented(ring), ...(opt.holes || []).map((h) => oriented(h, false))];
    const edge = opt.edge ?? (id === 'bone' ? 62 : id === 'wall' ? 45 : 0);
    const { pts: cap, tri } = refine(loops, edge);
    const P = [],
      K = [],
      V = [],
      z0 = opt.z ?? 0,
      z1 = opt.end ?? -D;
    const surface = col(color),
      wall = col(opt.side || color);
    for (let end = 0; end < 2; end++) {
      const shift = end * cap.length;
      for (const [x, y] of cap) {
        P.push(...mapped([x, y, end ? z1 : z0]));
        const s = opt.var ?? 0.07;
        const shade =
          1 + s * (0.57 * sin(y / 53 + x / 91) + 0.32 * cos(y / 77 - x / 98) + 0.43 * cos(y / 193 + x / 91));

        V.push(
          ...surface
            .clone()
            .multiplyScalar(Math.max(0.4, shade) * (end ? 0.78 : 1))
            .toArray(),
        );
      }
      for (const [a, b, c] of tri) K.push(shift + a, shift + (end ? c : b), shift + (end ? b : c));
    }
    for (const loop of loops) {
      const n = loop.length,
        S = P.length / 3,
        segments = z0 - z1 > 140 ? (print ? 10 : 6) : 1;
      for (let k = 0; k <= segments; k++) {
        const u = k / segments,
          z = mix(z0, z1, u);
        for (const [x, y] of loop) {
          P.push(...mapped([x, y, z]));
          const s =
            (opt.shadow ?? 0.85) *
            (1 - 0.42 * u) *
            (0.99 + 0.036 * sin(x / 48 + y / 100 + u)) *
            (id === 'bone' ? 1.07 : 1);

          V.push(...wall.clone().multiplyScalar(s).toArray());
        }
        if (!k) continue;
        for (let j = 0; j < n; j++) {
          const i = S + k * n + j,
            q = S + k * n + ((j + 1) % n);
          K.push(i - n, i, q, q, q - n, i - n);
        }
      }
    }
    return bulk(id, name, P, K, V, { roughness: opt.rough ?? 0.69 }, opt.flex);
  }
  // Batches of closed sweeps with a rotation-minimizing frame.
  function fibers(id, name, n = 7, opt = {}) {
    const P = [],
      K = [],
      V = [],
      N = [];
    const add = (path, radius, color) => {
      const pts = path.map((p) => v(mapped(p))),
        start = P.length / 3;
      const t = new T.Vector3(),
        u = new T.Vector3(),
        w = new T.Vector3(),
        q = new T.Vector3();
      for (let j = 0; j < pts.length; j++) {
        const f = j / (pts.length - 1),
          pt = pts[j];
        t.subVectors(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(0, j - 1)]).normalize();
        if (!j) u.set(0, 0, 1);
        if (Math.abs(u.dot(t)) > 0.99) u.set(0, Math.abs(t.y) > 0.94 ? 0 : 1, Math.abs(t.y) > 0.94 ? 1 : 0);
        u.addScaledVector(t, -t.dot(u)).normalize();
        w.crossVectors(t, u).normalize();
        const r = typeof radius === 'function' ? radius(f) : radius;
        const c = col(typeof color === 'function' ? color(f) : color);
        for (let k = 0; k < n; k++) {
          q.copy(u)
            .multiplyScalar(cos((TAU * k) / n))
            .addScaledVector(w, sin((TAU * k) / n));
          P.push(pt.x + r * q.x, pt.y + r * q.y, pt.z + r * q.z);
          N.push(q.x, q.y, q.z);
          V.push(c.r, c.g, c.b);
          const i = start + j * n + k,
            a = start + j * n + ((k + 1) % n);
          if (j) K.push(i - n, a - n, i, i, a - n, a);
        }
      }
      const last = P.length / 3 - n;
      for (let cap = 0; cap < 2; cap++) {
        const source = cap ? last : start,
          target = P.length / 3;
        const f = cap ? pts.length - 1 : 0;
        q.subVectors(pts[f], pts[cap ? f - 1 : 1]).normalize();
        for (let j = 0; j < n; j++) {
          const a = 3 * (source + j);
          P.push(P[a], P[a + 1], P[a + 2]);
          N.push(q.x, q.y, q.z);
          V.push(V[a], V[a + 1], V[a + 2]);
        }
        for (let j = 1; j < n - 1; j++) {
          if (cap) K.push(target, target + j, target + j + 1);
          else K.push(target, target + j + 1, target + j);
        }
      }
    };
    const trace = (path, z, r, c) =>
      add(
        path.map((p) => xy(p, z)),
        r,
        c,
      );
    const done = () =>
      P.length ? bulk(id, name, P, K, V, { roughness: opt.rough ?? 0.53 }, opt.flex, N) : null;
    return { add, trace, done };
  }
  function beads(id, name, n = 8, opt = {}) {
    const list = [];
    function add(pos, sz, color, rot = 0) {
      list.push([mapped(pos), typeof sz === 'number' ? [sz, sz, sz] : sz, col(color), rot]);
    }
    function done() {
      if (!list.length) return null;
      const g = new T.SphereGeometry(1, n, Math.max(4, Math.floor(0.66 * n)));
      const m = new T.MeshStandardMaterial({ roughness: opt.rough ?? 0.57, color: 0xffffff });
      const mesh = new T.InstancedMesh(g, m, list.length);
      const p = new T.Object3D();
      list.forEach(([pos, sz, c, rot], i) => {
        p.position.set(...pos);
        p.scale.set(...sz);
        if (Array.isArray(rot)) p.rotation.set(...rot);
        else p.rotation.set(0, 0, rot);
        p.updateMatrix();
        mesh.setMatrixAt(i, p.matrix);
        mesh.setColorAt(i, c);
      });
      return put(mesh, id, name, opt.flex);
    }
    return { add, done };
  }
  function scatter(ring, amount, fn, margin = 0) {
    const [[a, b], [c, e]] = bounds(ring);
    for (let i = 0, k = 0; i < amount && k < amount * 10; k++) {
      const p = [rr(a, c), rr(b, e)];
      if (contains(ring, p) && (!margin || clearance(ring, p) > margin)) {
        fn(...p, i);
        i++;
      }
    }
  }
  // A recessed colored plane marks each fluid. Subdivide long triangles
  // smoothly for a depth cue without importing images or runtime shaders.
  function refine(loops, maxEdge = 0) {
    const pts = loops.flat(),
      tri = [];
    if (maxEdge === 0) return { pts, tri: faces(loops) };
    const lookup = new Map();
    const mid = (a, b) => {
      const key = Math.min(a, b) * 100000 + Math.max(a, b);
      if (lookup.has(key)) return lookup.get(key);
      const n = pts.length;
      pts.push(lerp(pts[a], pts[b], 0.5));
      lookup.set(key, n);
      return n;
    };
    function split(i, j, k) {
      const a = dist(pts[i], pts[j]),
        b = dist(pts[j], pts[k]),
        c = dist(pts[i], pts[k]);
      if (Math.max(a, b, c) < maxEdge) {
        tri.push([i, j, k]);
        return;
      }
      if (b > a && b >= c) {
        [i, j, k] = [j, k, i];
      } else if (c > a && c > b) {
        [i, j, k] = [k, i, j];
      }
      const m = mid(i, j);
      split(i, m, k);
      split(m, j, k);
    }
    for (const t of faces(loops)) split(...t);
    return { pts, tri };
  }
  function chamber(id, name, shape, near, far, depth, s, maxEdge, phase) {
    const edge = oriented(shape),
      { pts, tri } = refine([edge], maxEdge),
      K = tri.flat(),
      P = [],
      V = [],
      N = [];
    const [[x0, y0], [x1, y1]] = bounds(edge);
    const C1 = col(near),
      C2 = col(far);
    for (const [x, y] of pts) {
      const u = (x - x0) / (x1 - x0),
        t = (y - y0) / (y1 - y0);
      const h = sat(1 - 2.15 * sq(u - 0.54) - 2.8 * sq(t - 0.55));
      const k = clearance(edge, [x, y]);
      const soft = 1 - Math.exp(-k / (id === 'sm' ? 51 : 132));
      const caustic = 0.017 * cos(16 * u + 5 * t) + 0.012 * sin(11 * t - 15 * u);
      const light =
        sat(h * 0.63 + 0.21 * (1 - t) + 0.12 * u + 0.06 * cos(3.6 * t - 8 * u) + caustic) *
        (0.22 + 0.78 * soft);
      const shade = C1.clone()
        .lerp(C2, light)
        .multiplyScalar(0.82 + 0.23 * soft);
      P.push(...mapped([x, y, -depth - s * h]));
      N.push(0, 0, 1);
      V.push(shade.r, shade.g, shade.b);
    }
    const panel = bulk(
      id,
      name,
      P,
      K,
      V,
      { side: T.DoubleSide, roughness: 0.73, emissive: tint[id], emissiveIntensity: 0.012 },
      id !== 'sv',
      N,
    );
    fluid.push([panel.material, phase]);
  }
  chamber('sv', 'Perilymph · vestibular ramp', d.sv, '#0c293a', '#56a0af', 226, 63, 67, 1);
  chamber('st', 'Perilymph · tympanic ramp', d.st, '#102338', '#5083a5', 235, 55, 67, -1);
  chamber('sm', 'Endolymph · cochlear duct', d.sm, '#11373d', '#52c7ab', 137, 27, 43, 1);
  chamber('sm', 'Endolymph · inner sulcus', d.sulcus, '#20555b', '#77c7af', 92, 12, 24, 1);
  // Otic capsule, including a cutaway through the canal for nerve fibers.
  const caps = [],
    pores = [],
    lacunae = beads('bone', 'Osteocyte lacunae · cut surfaces', 7);
  const boneLine = fibers('bone', 'Endosteal lining and lamellae', 7);
  const inBone = (x, y, r) => contains(d.bone, [x, y]) && clearance(d.bone, [x, y]) > r;
  const outOfCanals = (x, y, r) => !caps.some(([a, b, t]) => sq(x - a) + sq(y - b) < sq(t + r));
  const [[xmin, ymin], [xmax, ymax]] = bounds(d.rim);
  for (let i = 0, j = 0; i < 1800 && j < 42; i++) {
    const x = rr(xmin, xmax),
      y = rr(ymin, ymax);
    const r = rr(10, 22) * (x < 0 && Math.abs(y) > 200 ? 1.35 : 0.73),
      h = rr(0.55, 0.94),
      phi = rr(0, PI);
    if (!inBone(x, y, r + 10) || !outOfCanals(x, y, r + 40)) continue;
    const o = oval(x, y, r, h * r, phi, 13);
    caps.push([x, y, r]);
    pores.push(o);
    if (j % 3 !== 2) {
      const ring = oval(x, y, r + 4.2, h * r + 4.2, phi, 19);
      boneLine.trace([...ring, ring[0]], 0.4, 2.1, '#d7af7f');
    }
    if (j % 4 === 0) {
      const ring = oval(x, y, r + 7, h * r + 7, phi, 20);
      boneLine.trace([...ring, ring[0]], 0.5, 1.4, '#fff0c3');
    }
    j++;
  }
  solid('bone', 'Otic capsule · cut surface', d.bone, '#f4d9b0', {
    holes: pores,
    side: '#c7aa87',
    var: 0.059,
    shadow: 1,
  });
  const nLacunae = 540;
  for (let i = 0, j = 0; i < nLacunae * 9 && j < nLacunae; i++) {
    const x = rr(xmin, xmax),
      y = rr(ymin, ymax);
    if (!inBone(x, y, 9) || !outOfCanals(x, y, 7)) continue;
    const phi = Math.atan2(y, x - 0.47 * C) + PI * 0.5 + rr(-0.42, 0.42);
    lacunae.add(
      [x, y, 0.2],
      [rr(3.5, 8), rr(1.1, 3.1), rr(1, 1.7)],
      choose(['#ab8465', '#c49a70', '#bc9268', '#916b55']),
      phi,
    );
    j++;
  }
  const neckA = d.neck.slice(0, d.neck.indexOf(d.medialOpening[0]) + 1);
  const neckB = d.neck.slice(d.neck.indexOf(d.medialOpening[1]));
  for (const p of [d.stEdge, d.svEdge, neckA, neckB, d.ligOuter]) {
    boneLine.trace(p, 0.4, 5.4, '#f5ddb9');
    boneLine.trace(p, -10, 2.9, '#c39f74');
  }
  const edge = d.outer;
  boneLine.trace(edge, -1.1, 4.9, '#ead0aa');
  boneLine.done();
  lacunae.done();
  // Vestibular and tympanic laminae and the flexible bridge.
  const plate = (x) => 11 + 15 * (1 - sat(x / A));
  const oslVInner = d.oslTop.map(([x, y]) => [x, y - plate(x)]);
  const oslTInner = d.oslBottom.map(([x, y]) => [x, y + plate(x)]);
  solid('osl', 'Osseous spiral lamina · vestibular plate', join(d.oslTop, rev(oslVInner)), '#eed1a1', {
    side: '#c19f73',
    flex: true,
  });
  solid('osl', 'Osseous spiral lamina · tympanic plate', join(d.oslBottom, rev(oslTInner)), '#efc895', {
    side: '#b79472',
    flex: true,
  });
  const oslRim = fibers('osl', 'Lamina edges', 6, { flex: true }),
    plateDots = beads('osl', 'Lamina pores', 7, { flex: true });
  for (const edge of [d.oslTop, d.oslBottom]) oslRim.trace(edge, 0, 2.4, '#f9e7bb');
  for (let j = 0; j < 67; j++) {
    const x = rr(4, A - 4),
      sign = j % 2 ? 1 : -1;
    plateDots.add(
      [x, sign * (d.ot(x) - rr(0.28, 0.72) * plate(x)), 0.3],
      [rr(1.9, 6), rr(0.8, 2.1), 0.75],
      choose(['#a97f57', '#b29772', '#d3a77b']),
    );
  }
  plateDots.done();
  oslRim.done();
  const bridge = join(d.bridgeTop, rev(d.bridgeBottom));
  solid('bridge', 'Partition bridge', bridge, '#739684', { z: -4, side: '#68867f', flex: true });
  solid('bridge', 'Spiral limbus and inner sulcus', d.limbus, '#9eb994', {
    flex: true,
    side: '#63897f',
    var: 0.13,
  });
  const limbusFiber = fibers('bridge', 'Spiral limbus · connective tissue', 6, { flex: true });
  const fibro = beads('bridge', 'Limbal fibrocytes and interdental region', 8, { flex: true });
  scatter(
    d.limbus,
    86,
    (x, y) => {
      fibro.add(
        [x, y, 1.1],
        [rr(2.5, 6.2), rr(1.1, 3.3), 1.53],
        choose(['#406e6d', '#63836d', '#7c9371', '#596b63']),
        rr(-1.5, 1.5),
      );
    },
    5.6,
  );
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11;
    const x = mix(E[0] + 12, R[0] - 12, u);
    const y = mix(E[1], R[1] + 6, u);
    fibro.add([x, y - 9, 1.8], [4.2, 8, 3.1], i % 3 === 0 ? '#acc6a7' : '#708e7d', -0.18);
  }
  limbusFiber.trace(d.bridgeBottom, 0.4, 2.6, '#83ccc2');
  limbusFiber.trace(d.bridgeTop, 0.25, 1.6, '#b1d2a7');
  limbusFiber.done();
  fibro.done();
  // Spiral ligament. Lower and upper runs of fibers fan into the bony wall.
  solid('wall', 'Spiral ligament and basilar crest', d.ligament, '#c7957d', { side: '#a27b67', var: 0.084 });
  const ligFibers = fibers('wall', 'Ligament fascicles and lateral anchor', 6);
  const ligamentCells = beads('wall', 'Ligament fibrocytes', 7);
  for (let i = 0; i < 64; i++) {
    const f = rr(0.05, 0.95),
      pt = d.ligOuter[Math.round((d.ligOuter.length - 1) * f)];
    const start = [C + rr(12, 40), rr(-20, 23)],
      end = [pt[0] - 12, pt[1]];
    const path = cubic(
      start,
      [C + 88, start[1] + rr(-18, 18)],
      [end[0] - 38, mix(end[1], start[1], 0.21)],
      end,
      20,
    );
    const good = path.filter((p) => contains(d.ligament, p) && !contains(d.stria, p));
    if (good.length >= 6)
      ligFibers.trace(
        good,
        0.15,
        (u) => 0.54 + 1.28 * sin(u * PI),
        choose(['#e0af87', '#ba876c', '#dea475', '#d69978', '#be8d73']),
      );
  }
  ligFibers.trace(d.lowerLig, 0.0, 4.2, '#f0b192');
  ligFibers.trace(d.upperLig, 0.0, 4.1, '#e5af91');
  ligFibers.trace(d.ligament.slice(d.upperLig.length - 1, d.upperLig.length + 69), 0.6, 3.1, '#dfb47b');
  ligFibers.done();
  scatter(
    d.ligament,
    Math.round(Math.abs(area(d.ligament)) / 720),
    (x, y) => {
      if (contains(d.stria, [x, y])) return;
      const a = Math.atan2(y * 0.6, x - C) + rr(-0.39, 0.39);
      ligamentCells.add(
        [x, y, 2],
        [rr(3.3, 7), rr(1.8, 3.1), 1.5],
        choose(['#894954', '#a86660', '#a76963', '#b47d6d', '#835e51']),
        a,
      );
    },
    6.6,
  );
  ligamentCells.done();
  // Vascular strip. Loops are shown on the cut plane and along the inner face.
  const xWall = d.innerWallX;
  solid('stria', 'Stria vascularis', d.stria, '#c76973', { z: 2.1, end: -D + 1, side: '#bd5b67', var: 0.11 });
  const vessels = fibers('stria', 'Capillary network', 8, { rough: 0.46 });
  const endothelium = beads('stria', 'Marginal and intermediate cell detail', 8);
  const striaY = (t) => mix(d.strLow, d.strTop, t);
  const capX = (t, i) => xWall(striaY(t)) + (i ? 24 : 11) + 4 * sin(4 * PI * t + i * 0.7);
  for (let k = 0; k < 2; k++) {
    vessels.add(
      samples(40, (t) => [capX(t, k), striaY(t), 4]),
      3.05,
      k ? '#b83950' : '#e84e4e',
    );
    for (let j = 0; j < 6; j++) {
      const a = 0.02 + j * 0.158,
        b = a + 0.103;
      vessels.add(
        cubic(
          [capX(a, k), striaY(a), 4],
          [capX(a, k) + 13, striaY(a + 0.05), 4],
          [capX(b, 1 - k) - 6, striaY(b - 0.03), 4],
          [capX(b, 1 - k), striaY(b), 4],
          7,
        ),
        1.68,
        '#fd8378',
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const f = (t) =>
      striaY(0.095 + i * 0.16 + 0.032 * sin(4 * PI * t + 1.28 * i) + 0.015 * sin(8 * PI * t + 0.75 * i));
    const at = (t) => [xWall(f(t)) - 1.2, f(t), -D * t];
    vessels.add(samples(48, at), 2.92, i % 2 ? '#f78d7f' : '#c22f50');
    if (i > 0)
      for (let j = 0; j < 5; j++) {
        const q = rr(0.075, 0.95),
          y = f(q);
        vessels.add(
          samples(9, (t) => [xWall(y - 26 * t) - 1.1, y - 26 * t, -D * q + 7 * sin(t * PI)]),
          1.83,
          '#ea7270',
        );
      }
  }
  for (let i = 0; i < d.striaHeight / 9; i++) {
    const y = d.strLow + 4 + i * 9;
    endothelium.add([xWall(y) + 1.7, y, 3.7], [4.5, 3.3, 2.8], i % 2 ? '#9f3b63' : '#be5773');
  }
  scatter(d.stria, 39, (x, y) => endothelium.add([x, y, 2.4], [3, 4, 2.5], '#954560', rr(-0.9, 0.85)), 4.6);
  vessels.done();
  endothelium.done();
  // Schematic vascular profiles, linked to the deeper lateral wall.
  const feeders = fibers('stria', 'Lateral wall · selected vessels', 8, { rough: 0.51 });
  const joint = d.svEdge.at(-1),
    toe = d.stEdge.at(-1);
  const trunk = [xWall(d.strTop) + 24, d.strTop, 4];
  const high = [joint[0] + 35, joint[1] - 39, 3.7];
  const low = [xWall(d.strLow) + 20, d.strLow, 4.25];
  const out = [toe[0] + 39, toe[1] + 44, 4.4];
  const up = cubic(
    high,
    [high[0] - 7, mix(high[1], trunk[1], 0.6), 2.6],
    [trunk[0] + 38, mix(high[1], trunk[1], 0.55), 3.2],
    trunk,
    22,
  );
  const down = cubic(low, [low[0] + 107, low[1] - 56, 4.3], [C + 84, 51, 4.6], out, 32);
  feeders.add(up, (t) => 5.7 - 2.2 * t, '#b34650');
  feeders.add(down, (t) => 3.4 + 2.1 * t, '#904d65');
  for (let i = 0; i < 2; i++) {
    const start = up[3 + i * 7],
      end = down[13 + i * 6];
    const dx = Math.min(d.U[0] - 11, Math.max(start[0], end[0]) + 27 + 25 * i);
    feeders.add(
      cubic(start, [dx, start[1] - 81, 3.4], [dx, end[1] + 73, 3.3], end, 32),
      (t) => 1.78 + 0.58 * Math.abs(t - 0.5),
      i ? '#9d4e58' : '#be5f5e',
    );
  }
  feeders.done();
  // Thin vestibular membrane. Its free span is distinct from the ligament.
  const dr = [F[0] - E[0], F[1] - E[1]],
    aRM = Math.atan2(dr[1], dr[0]);
  const rmPlus = d.rm.map(([x, y]) => [x - 3.15 * sin(aRM), y + 3.15 * cos(aRM)]);
  const rmMinus = d.rm.map(([x, y]) => [x + 3.15 * sin(aRM), y - 3.15 * cos(aRM)]);
  solid('rm', 'Reissner’s membrane · oblique septum', join(rmPlus, rev(rmMinus)), '#bbf8ea', {
    z: 2,
    side: '#79c5c1',
    rough: 0.43,
    shadow: 1,
  });
  const rmEdge = fibers('rm', 'Reissner’s membrane · cut edge', 7);
  const rmCells = beads('rm', 'Sparse epithelial nuclei', 8);
  rmEdge.trace(rmPlus, 1.8, 2.55, '#d8fae3');
  rmEdge.trace(rmMinus, 0.7, 1.82, '#6abab5');
  for (let j = 0; j < 39; j++) {
    const p = d.rm[1 + Math.floor(rr(0, 42))];
    rmCells.add([p[0], p[1], 0.85], [rr(4.2, 7.3), rr(1.5, 3.15), 3.2], '#50968e', aRM);
  }
  for (let j = 0; j < 375; j++) {
    const i = Math.floor(rr(1, 43)),
      s = j % 2 ? 3.12 : -3.12;
    const [x, y] = lerp(d.rm[i - 1], d.rm[i], rnd());
    rmCells.add(
      [x - s * sin(aRM), y + s * cos(aRM), rr(-D + 9, -9)],
      [rr(4.1, 6.3), 1.5, rr(3.1, 5.2)],
      choose(['#599790', '#549f9a', '#67aea6']),
      aRM,
    );
  }
  rmEdge.done();
  rmCells.done();
  // Sensory partition. The dimensions in this small profile follow the
  // mid-cochlear exemplar. See the dedicated Corti scene for bundle detail.
  const { X, Y, dx } = d;
  solid(
    'corti',
    'Tunnel and spaces below reticular lamina · depth cue',
    [
      [X(-2), 0.05],
      [X(95), 0.05],
      [X(118), Y(48)],
      [X(79), Y(60)],
      [X(21), Y(40)],
      [X(-2), Y(26)],
    ],
    '#386869',
    { z: -68, end: -D + 12, flex: true },
  );
  const bmTop = samples(46, (t) => [mix(B, C, t), 0]);
  const bmBottom = samples(46, (t) => [mix(B, C, t), -5.7 + 0.7 * cos(TAU * t)]);
  solid('bm', 'Basilar membrane · visible lamina', join(bmTop, rev(bmBottom)), '#72ddd1', {
    side: '#54bdb9',
    shadow: 0.96,
    flex: true,
  });
  const radial = fibers('bm', 'Radial fibers and basilar crest', 6, { flex: true });
  radial.trace(bmTop, 0.3, 1.51, '#acf4e1');
  radial.trace(bmBottom, 0.3, 1.1, '#6ebebb');
  for (let j = 0; j < 53; j++) radial.trace(bmBottom, -4.5 - 8.7 * j, 0.84, j % 3 ? '#7acbc2' : '#44b3b5');
  radial.done();
  solid('tm', 'Tectorial membrane', d.tm, '#a6aade', { z: 0.7, side: '#8b95c0', rough: 0.46, flex: true });
  const matrix = fibers('tm', 'Tectorial membrane · fiber texture', 6, { flex: true });
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 8;
    matrix.trace(
      cubic(
        [R[0] + 6, R[1] - 9 * t],
        [X(-11), Y(83 - 29 * t)],
        [X(52), Y(99 - 37 * t)],
        [X(86), Y(79 - 11 * t)],
        28,
      ),
      0.74,
      0.73,
      i % 2 ? '#898dc5' : '#c8cbee',
    );
  }
  matrix.trace(d.tm.slice(0, 29), 0.55, 1.5, '#d9d9f6');
  matrix.done();
  solid('corti', 'Outer sulcus epithelium', d.covering, '#739d8a', { flex: true, side: '#589988' });
  const tissue = fibers('corti', 'Pillars and supporting cells', print ? 10 : 8, { flex: true, rough: 0.5 });
  const sensory = fibers('corti', 'One inner row and three outer rows', print ? 12 : 9, {
    flex: true,
    rough: 0.48,
  });
  const tufts = fibers('corti', 'Hair bundles · simplified profiles', print ? 7 : 5, { flex: true });
  const nuclei = beads('corti', 'Sensory epithelium · selected nuclei', 8, { flex: true });
  const pair = (x, y, z) => [X(x), Y(y), z];
  const soft = (x0, y0, x1, y1, z, w, c, shape = 'support') => {
    const r =
      shape === 'pillar'
        ? (f) => w * (0.59 + 0.62 * sq(2 * f - 1))
        : (f) => w * (0.59 + 0.38 * Math.pow(Math.max(0, sin(PI * f)), 0.55));
    const path = samples(5, (t) => pair(mix(x0, x1, t), mix(y0, y1, t), z));
    tissue.add(path, r, c);
  };
  const stepZ = D / 42;
  for (let i = 0; i < 42; i++) {
    const z = -4.65 - stepZ * i;
    const hue = rr(0.89, 1.06);
    soft(-11, 4, 3, 38, z, 6.9 * dx, col('#79b09b').multiplyScalar(hue));
    soft(0, 0, 12, 32, z, 5.7 * dx, col('#7db2a0').multiplyScalar(hue));
    soft(8, 0, 28, 42, z, 3.3 * dx, '#75cdc1', 'pillar');
    soft(85, 0, 28, 42, z, 3.55 * dx, '#5bb2ab', 'pillar');
    soft(27, 42, 82, 63, z, 2.37 * dx, '#99dbcf', 'pillar');
    const ic = samples(9, (t) => pair(mix(6.2, 19.2, t) - 2.52 * sin(t * PI), mix(15.8, 43.3, t), z));
    sensory.add(ic, (t) => (3.32 + 2.7 * sin(Math.pow(t, 0.68) * PI)) * dx, col('#ffbb5a').multiplyScalar(hue));
    for (let k = -1; k <= 1; k++) {
      const x = 19.2 + k * 1.61;
      tufts.add([pair(x, 43.0, z), pair(x + 1, 47.3 + k * 0.76, z)], 0.62, '#fcecb0');
    }
    nuclei.add(pair(6.8, 23.6, z + 5.55 * dx), [3.1 * dx, 3.5 * dx, 1.46], '#b66a2f', -0.23);
    for (let k = 0; k < 3; k++) {
      const bx = 83.7 + 11.5 * k,
        by = 19.25 + k * 3.12,
        ax = 48 + 10.6 * k,
        ay = 53.7 + 3.9 * k;
      const v = col('#e8785d')
        .lerp(col('#ff986b'), k * 0.29)
        .multiplyScalar(hue);
      const zz = z + (k === 1 ? -0.5 : 0.5);
      soft(95.7 + 11.2 * k, 0, bx, by, zz, 5.3 * dx, col('#629e9a').multiplyScalar(hue));
      soft(bx, by, ax + 8, ay + 1.6, zz - 4.2, 1.77 * dx, '#8ab8ab');
      const hair = samples(6, (t) => pair(mix(bx, ax, t), mix(by, ay, t), zz));
      sensory.add(hair, (t) => (3.64 + sin(PI * t) * 0.26) * dx, v);
      nuclei.add(
        pair(mix(bx, ax, 0.14), mix(by, ay, 0.14), zz + 3.85 * dx),
        [2.42 * dx, 2.81 * dx, 1.2],
        '#a44946',
        PI * 0.24,
      );
      for (let l = -1; l <= 1; l++) {
        const x = ax + l * 1.65;
        tufts.add([pair(x, ay - 0.8 + l * 0.42, zz), pair(x + 1.1, ay + 4.4 + l * 0.98, zz)], 0.69, '#ffe6a1');
      }
    }
    for (let k = 0; k < 3; k++) {
      const x = 127.2 + k * 12,
        xt = 82 + 12.3 * k;
      soft(x, 0, xt, 63 - k * 3.5, z, 6.1 * dx, col('#639b8a').multiplyScalar(hue + 0.06 * k));
    }
  }
  const minCover = X(159);
  for (let x = minCover; x < C - 2; x += 11.2) {
    const y = 10 + rr(-1.1, 1.2);
    nuclei.add([x, y, 0.1], [3.7, 4.2, 1.8], choose(['#4b8075', '#4c776b', '#91ab90']));
  }
  tissue.done();
  sensory.done();
  slide(tufts.done(), true);
  nuclei.done();
  // Rosenthal's canal. Cells are representative type I somata. Endpoints
  // are synthetic and selected fibers have visibly increased diameters.
  const nerveBed = join(neckA, d.lateralOpening, neckB, oslVInner, rev(oslTInner));
  solid('sg', 'Nerve bed within the modiolus', nerveBed, '#625151', { side: '#6b544b', z: -81, flex: true });
  const ganglion = beads('sg', 'Spiral ganglion · soma sample', print ? 15 : 11, { rough: 0.49 });
  const gangNuc = beads('sg', 'Spiral ganglion · nuclei and nucleoli', print ? 10 : 8);
  const somata = [];
  for (let layer = 0; layer < 3; layer++) {
    const z = -8 - layer * 25.5,
      packed = [];
    for (let k = 0; k < 1050; k++) {
      const x = rr(gx - rx, gx + rx),
        y = rr(gy - ry, gy + ry),
        r = rr(8.55, 11.42);
      if (sq((x - gx) / (rx - r - 4)) + sq((y - gy) / (ry - r - 4)) > 1) continue;
      if (packed.some(([u, v, w]) => sq(x - u) + sq(y - v) < sq(1.114 * (r + w) + 0.62))) continue;
      packed.push([x, y, r]);
      const p = [x, y, z + rr(-1.7, 1.7)];
      const hue = rr(0.88, 1.13) * [1.0, 0.7, 0.55][layer];
      const tone = col(choose(['#efba63', '#eda95b', '#efc573', '#ffc780'])).multiplyScalar(hue);
      ganglion.add(p, [r * 1.11, r * 0.97, r], tone, rr(-1.3, 1.4));
      const q = [p[0] + rr(-1.9, 1.6), p[1] + rr(-1.8, 2), p[2] + r * 0.86];
      gangNuc.add(q, [r * 0.46, r * 0.44, 2.36], col('#b87947').multiplyScalar(hue));
      gangNuc.add(
        [q[0] + rr(-1.4, 1.5), q[1] + rr(-1.5, 1.5), q[2] + 1.92],
        1.31,
        col('#763f42').multiplyScalar(hue),
      );
      somata.push(p);
    }
  }
  ganglion.done();
  gangNuc.done();
  const network = fibers('sg', 'Ganglion capillary plexus', 7);
  for (let i = 0; i < 4; i++) {
    const offset = (i - 1.5) * 0.35;
    const path = samples(38, (t) => [
      gx + rx * (2 * t - 1) * 0.855,
      gy + ry * offset + 13 * sin(7.5 * t + 0.8 * i) + 9 * cos(t * 19) + 6 * sin(24 * t),
      -3.5,
    ]);
    network.add(path, (t) => 1.8 + 1.4 * t, i % 2 ? '#b8544c' : '#b63d44');
    for (let k = 0; k < 3; k++) {
      const j = 7 + 9 * k,
        p = path[j],
        q = path[j + 4];
      network.add(cubic(p, [p[0] + 4, p[1] + 27, -5], [q[0] + 0.4, q[1] + 42, -5], q, 10), 1.52, '#bd5b4e');
    }
  }
  network.done();
  const axons = fibers('sg', 'Peripheral and central auditory processes', print ? 8 : 6, {
    flex: true,
    rough: 0.5,
  });
  const routes = [];
  const first = somata.filter((p) => p[2] > -15).sort((a, b) => a[1] - b[1]);
  const fiberCount = 26;
  const boutons = beads('sg', 'Example afferent contacts beneath the inner hair cell', 9, { flex: true });
  for (let i = 0; i < fiberCount; i++) {
    const f = (i + 0.5) / fiberCount;
    const cell = first[Math.floor(f * first.length)];
    const q = (f - 0.5) * 1.93,
      shift = q * 32;
    const [x0, y0] = lerp(...d.lateralOpening, 0.13 + 0.74 * f),
      [x1, y1] = lerp(...d.medialOpening, 0.1 + 0.8 * f);
    const output = [x0 - 54 + rr(-7, 7), y0 - 4, -6 + rr(-2, 2)];
    const gate = [0, shift, rr(-3, 3)];
    const c = col(choose(['#e3a54e', '#ffdc88', '#ffca72', '#e7ae63', '#f3c272'])).multiplyScalar(
      rr(0.87, 1.06),
    );
    const port = [x1 + 7, y1, -3];
    const proximal = cubic(output, [x0 + 18, y0 + 3, -6], [x1 - 48, y1 - 2, -4], port, 13);
    const outer = [
      ...proximal,
      ...cubic(port, [x1 + 37, y1, -2], [cell[0] - 21, cell[1], -3], cell, 10).slice(1),
    ];
    if (i % 2 === 0)
      for (let k = 1; k <= 4; k++) {
        axons.add(
          proximal.map(([x, y, z], j) => [x, y + 1.9 * sin(0.48 * j + 0.7 * k + i), z - 17 * k]),
          3.8,
          c.clone().multiplyScalar(1 - 0.127 * k),
        );
      }
    const inner = cubic(cell, [cell[0] + 62, cell[1], -1], [gx + rx * 0.68, shift - 13, -2], gate, 16);
    const traverse = samples(31, (t) => {
      const x = A * t,
        w = (d.ot(x) - plate(x)) * 0.8;
      return [x, q * w + 1.6 * sin(13 * t + 4.8 * f) + 0.61 * cos(29 * t + 5.2 * f), mix(gate[2], 1.8, t)];
    });
    const end0 = traverse.at(-1),
      target = pair(5.8, 16.6, -5.2 - (i % 6) * stepZ);
    const front = i % 6 === 0;
    if (front) {
      target[0] = X(4.3 + 3.65 * q);
      target[1] = Y(18.1 + 1.3 * (1 - q));
      target[2] = -0.46;
      boutons.add(target, [1.51, 1.87, 1.58], '#ffcf72', -0.33 * q);
    }
    const end1 = [B - 8, 4 + q * 1.9, front ? 2.48 : -1.8 - (i % 6) * 1.4];
    const fan = cubic(end0, [A + 53, 8 * q, 1], [mix(A, B, 0.72), 4 * q, front ? 2.28 : -1.7], end1, 17);
    const term = cubic(
      end1,
      [B - 1, 5, front ? 2 : -2],
      [B + 1 + 6 * q, 10, front ? 1.6 : target[2]],
      target,
      8,
    );
    axons.add(outer, (t) => 2.55 - 0.63 * t, c);
    axons.add(inner, (t) => 1.42 + 0.38 * t, c);
    axons.add([...traverse, ...fan.slice(1), ...term.slice(1)], (t) => 1.74 - 0.93 * Math.pow(t, 2), c);
    if (i % 5 === 0)
      for (let k = 0; k < 7; k++) {
        const y = (f - 0.5) * 11 + 1.2 * sin(k);
        axons.add(
          proximal.map(([x0, y0], j) => [x0 + 15, y0 + y, -97 - k * 49 + 1.1 * sin(0.5 * j)]),
          9.18,
          c.clone().multiplyScalar(0.52 - 0.03 * k),
        );
      }
    if (i % 2 === 0)
      routes.push(rev([...outer, ...inner.slice(1), ...traverse.slice(1), ...fan.slice(1), ...term.slice(1)]));
  }
  axons.done();
  boutons.done();
  // Move transient markers along a few complete illustrative routes.
  const paths = routes.map((a) => {
    const s = [0];
    for (let j = 1; j < a.length; j++) s.push(s.at(-1) + v(a[j]).distanceTo(v(a[j - 1])));
    return { a, s };
  });
  const indicator = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshStandardMaterial({
      color: '#fff7ae',
      emissive: '#ffdd79',
      emissiveIntensity: 1.8,
      roughness: 0.58,
    }),
    paths.length,
  );
  indicator.userData.transient = true;
  indicator.frustumCulled = false;
  put(indicator, 'sg', 'Afferent signal markers · slowed');
  const mat = new T.Matrix4();
  let previous = Infinity;
  function step(t, state = {}) {
    const phase = Number.isFinite(state.phase) ? state.phase : t * TAU;
    const drive = state.active === false ? 0 : sat(state.drive ?? state.level ?? 0);
    const wave = state.trial ? state.trial.bm : drive * sin(phase);
    const amp = 16.5 * wave;
    if (previous !== amp) {
      for (const { attr, idx, origin, gain } of animated) {
        const a = attr.array;
        for (let i = 0; i < idx.length; i++) a[idx[i]] = origin[i] + amp * gain[i];
        attr.needsUpdate = true;
      }
      // A small lateral offset makes the relative motion visible at high zoom.
      for (const { attr, idx, origin, gain } of shearing) {
        const a = attr.array;
        for (let i = 0; i < idx.length; i++) a[idx[i]] = origin[i] + 1.78 * wave * gain[i];
        attr.needsUpdate = true;
      }
      for (const [pin, x, y] of movingPins) {
        pin.at[1] = y + amp * flex(x);
        if (pin.id === 'tm') pin.at[0] = x + 1.78 * wave * smooth(R[0] + 13, B + 76, x);
      }
      previous = amp;
    }
    const magnitude = state.trial ? Math.abs(wave) : drive;
    for (const [material, sign] of fluid)
      material.emissiveIntensity = 0.012 + 0.105 * (magnitude - wave * sign);
    // These example paths have no G IDs. Do not depict the phase animation
    // as a trial spike. The identified afferents are in the nerve view.
    if (state.trial) {
      indicator.visible = false;
      return;
    }
    for (let i = 0; i < paths.length; i++) {
      const { a, s } = paths[i];
      const travel = phase / TAU - 0.21 - (i % 3) * 0.029 - Math.floor(i / 3) * 0.11;
      const u = travel - Math.floor(travel);
      const target = s.at(-1) * u;
      let j = 1;
      while (j < s.length - 1 && s[j] < target) j++;
      const p = lerp(a[j - 1], a[j], (target - s[j - 1]) / Math.max(0.00001, s[j] - s[j - 1]));
      p[1] += amp * flex(p[0]);
      p[2] += 4;
      const r = 0.001 + 8 * drive * smooth(0, 0.042, u) * (1 - smooth(0.935, 1, u));
      mat.makeScale(r, r, r).setPosition(...mapped(p));
      indicator.setMatrixAt(i, mat);
    }
    indicator.instanceMatrix.needsUpdate = true;
    indicator.visible = drive > 0.001;
  }
  const peak = d.svEdge.reduce((a, b) => (b[1] > a[1] ? b : a));
  let capsulePin = [peak[0], peak[1] + 49, 1];
  for (let j = 0; j < 55; j++) {
    const p = [peak[0] + (j % 2 ? -1 : 1) * j * 2.3, peak[1] + 49, 1];
    if (inBone(p[0], p[1], 8) && outOfCanals(p[0], p[1], 7)) {
      capsulePin = p;
      break;
    }
  }
  const pins = [
    ['sv', 'Scala vestibuli', [0.44 * C, 0.52 * svH, -94], 'left'],
    ['sm', 'Scala media', [C - 121, F[1] * 0.43, -58], 'right'],
    ['st', 'Scala tympani', [0.43 * C, -stH * 0.54, -102], 'left'],
    ['rm', 'Reissner’s membrane', xy(d.rm[25], 0.8), 'right'],
    ['wall', 'Spiral ligament', [mix(C, d.U[0], 0.62), 91, 1.8], 'right'],
    ['stria', 'Stria vascularis', [xWall(striaY(0.52)) + 13, striaY(0.52), 4.4], 'right'],
    ['bm', 'Basilar membrane', [B + Math.min(119, 0.73 * (C - B)), -3, 1], 'right'],
    ['corti', 'Organ of Corti', pair(53, 47, -4.2), 'right'],
    ['tm', 'Tectorial membrane', pair(16, 70, 1.3), 'right'],
    ['bridge', 'Spiral limbus', [E[0] + 33, E[1] - 45, 1.1], 'left'],
    ['osl', 'Osseous spiral lamina', [28, d.ot(28) - 8, 0.8], 'left'],
    ['sg', 'Spiral ganglion', [gx, gy + 44, 2], 'left'],
    ['bone', 'Otic capsule', capsulePin, 'left'],
  ].map(([id, label, at, side]) => ({ id, label, at, side }));
  const movingPins = pins.filter((p) => ['bm', 'tm', 'corti'].includes(p.id)).map((p) => [p, p.at[0], p.at[1]]);
  const fit = (name, dir) => {
    const axis = v(dir).normalize(),
      right = v([0, 1, 0]).cross(axis).normalize(),
      up = axis.clone().cross(right).normalize();
    const target = v([(xmin + xmax) * 0.5, (ymin + ymax) * 0.5, -D * 0.5]);
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (const p of d.rim)
      for (const z of [0, -D]) {
        const q = v(mapped(xy(p, z))).sub(target),
          x = q.dot(right),
          y = q.dot(up);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    target.addScaledVector(right, (x0 + x1) * 0.5).addScaledVector(up, (y0 + y1) * 0.5);
    return {
      name,
      target: target.toArray(),
      dir,
      span: Math.max((x1 - x0) / (1.38 * 0.825), (y1 - y0) / 0.78),
    };
  };
  const views = [
    fit('Cutaway', [-0.36, 0.238, 1]),
    fit('Radial', [0, 0, 1]),
    { name: 'Sensory edge', target: [B + 10, H * 0.64, -11], dir: [-0.038, 0.01, 1], span: 258 },
    { name: 'Ganglion', target: [gx + 46, gy, -20], dir: [-0.08, 0.083, 1], span: Math.max(472, ry * 2.75) },
    { name: 'Lateral wall', target: [F[0] + 14, F[1] * 0.52, -45], dir: [-0.3, 0.118, 1], span: F[1] * 1.38 },
  ];
  step(0, { active: false, drive: 0, phase: 0 });
  return {
    root,
    layers,
    pins,
    views,
    unit: 'µm',
    metrics,
    step,
    counts: { somas: somata.length, sampledPaths: fiberCount, ihc: 42, ohc: 126 },
  };
}
section.profile = (position) => profile(sat(position));
export default section;
