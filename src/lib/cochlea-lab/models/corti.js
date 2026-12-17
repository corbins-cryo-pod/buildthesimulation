import * as THREE from 'three';

/* Organ of Corti, 180 μm longitudinal study. Dimensions and limitations in
   notes/corti.md. Numbers are model coordinates in μm, never measured traces. */
export default function corti(opts = {}) {
  const T = THREE,
    PI = Math.PI,
    rad = PI / 180,
    { cos, sin, tan, abs, min, max, sqrt } = Math;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
    C = (code) => new T.Color(code);
  const hi = opts.detail === 'print',
    cut = opts.cut !== false;
  const root = new T.Group(),
    block = new T.Group(),
    tm = new T.Group(),
    crowns = new T.Group();
  root.name = 'Organ of Corti';
  block.name = 'Cochlear partition';
  tm.name = 'Tectorial canopy';
  crowns.name = 'Hair bundle motion';
  root.add(block);
  block.add(tm, crowns);
  const layers = [
    [
      'ihc',
      'Inner hair cells',
      '#ffb348',
      'One row of flask-shaped receptors releases glutamate onto auditory nerve endings. The cut face exposes a nucleus and mitochondria.',
    ],
    [
      'ohc',
      'Outer hair cells',
      '#f27f68',
      'Three staggered rows change length through prestin in their side walls. This active process can amplify and sharpen local motion.',
    ],
    [
      'cilia',
      'Stereocilia and links',
      '#ffde91',
      'Each staircase bends toward its tallest rank during excitation. Tension in tip links favors transduction channel opening. The motion and link thickness are exaggerated.',
    ],
    [
      'tm',
      'Tectorial membrane',
      '#a3dbc9',
      'The rear portion shows the matrix over the tallest outer bundles. A cut exposes the foreground. Inner bundles are drawn with a small fluid gap.',
    ],
    [
      'rl',
      'Reticular lamina',
      '#80c6bf',
      'Apical surfaces and cell junctions seal the sensory epithelium. The surface rises by 20° in this reconstruction.',
    ],
    [
      'pillar',
      'Pillar cells',
      '#45acac',
      'Inner and outer pillars form the walls of the tunnel of Corti. The fluid-filled space has an approximately triangular profile.',
    ],
    [
      'deiters',
      'Deiters cells',
      '#63abaa',
      'Each cell supports an outer hair cell in a cup. Its slender phalangeal process reaches the reticular lamina at a longitudinal offset.',
    ],
    [
      'border',
      'Border and lateral cells',
      '#6583a5',
      'Part of the inner supporting tissue is cut away to show the receptor bases. Hensen cells form the lateral edge.',
    ],
    [
      'bm',
      'Basilar membrane',
      '#6194b6',
      'A local piece of the basilar membrane supports the outer pillar feet and Deiters cells. Radial lines depict groups of collagen fibers.',
    ],
    [
      'afferent',
      'Type I afferents',
      '#ffcd67',
      'Eight illustrative endings per inner hair cell fan out from the medial side. The shafts carry auditory information toward the spiral ganglion.',
    ],
    [
      'spiral',
      'Type II afferents',
      '#bad86c',
      'A few fibers cross low in the tunnel, turn toward the cochlear base and visit several outer hair cells.',
    ],
    [
      'efferent',
      'Efferent fibers',
      '#db96cc',
      'Medial efferents cross the tunnel toward outer hair cells. Lateral efferent boutons approach type I fibers beneath the inner cells.',
    ],
  ].map(([id, name, color, info]) => ({ id, name, color, info, on: true }));
  const catalog = Object.fromEntries(layers.map((l) => [l.id, l]));
  const cells = [],
    afferents = [],
    outerContacts = [],
    records = new Map(),
    motion = [],
    sites = new Map(),
    ciliaSites = [],
    linkSites = [];
  let seed = 23445;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const clamp = (a, l = 0, h = 1) => max(l, min(h, a)),
    rnd = (w = 1) => (rand() - 0.5) * w * 2;
  const scl = (v, t) => v.clone().multiplyScalar(t),
    add = (v, q, t = 1) => v.clone().addScaledVector(q, t);
  const blend = (a, b, t) => a.clone().lerp(b, t);
  const vec = (p) => (p.isVector3 ? p : V(...p));
  const zAxis = V(0, 0, 1),
    xAxis = V(1, 0, 0),
    yAxis = V(0, 1, 0);
  // Human scaffold. Coordinates of the IPC and OPC feet define the x axis.
  const width = 77.1,
    zang = 20 * rad,
    ipcAngle = 64.5 * rad,
    opcAngle = 36.1 * rad;
  const xh = (width * tan(opcAngle)) / (tan(ipcAngle) + tan(opcAngle)),
    yh = xh * tan(ipcAngle);
  const H = V(xh, yh, 0),
    U = V(cos(zang), sin(zang), 0),
    N = V(-sin(zang), cos(zang), 0);
  const plate = V(xh, yh + 4.7, 0);
  const rl = (s, v, z) => V(plate.x + s * U.x + v * N.x, plate.y + s * U.y + v * N.y, z);
  const axisO = V(cos(44 * rad), -sin(44 * rad), -0.103).normalize();
  const axisI = V(-cos(ipcAngle), -sin(ipcAngle), 0);
  const O = V(-axisO.y, axisO.x, 0).normalize(),
    I = V(-axisI.y, axisI.x, 0).normalize();
  const from = -90,
    to = 90;
  const nI = 18,
    nO = 20,
    nIP = 30,
    nOP = 20;
  const rowX = 21.4,
    rowSpace = 11.3;
  const sO = (r) => rowX + r * rowSpace;
  const dKey = ['I', 'II', 'III'];
  const somaI = [],
    somaO = [[], [], []];
  const fmt = (n) => Number(n.toFixed(3));
  function save(id, kind, layer, row, index, base, tip, diameter, extras = {}) {
    let rec = {
      id,
      kind,
      layer,
      row,
      index,
      base_x: fmt(base.x),
      base_y: fmt(base.y),
      base_z: fmt(base.z),
      tip_x: fmt(tip.x),
      tip_y: fmt(tip.y),
      tip_z: fmt(tip.z),
      length_um: fmt(base.distanceTo(tip)),
      diameter_um: fmt(diameter),
      stereocilia: 0,
      endings_I: 0,
      ...extras,
    };
    cells.push(rec);
    records.set(id, { base, tip, rec });
    return rec;
  }
  // A second pass consolidates every anatomical family into a few draws.
  // Each optional weight is the local fraction of the outer-cell basal motion.
  function batch(layer, name, rough = 0.6, owner = block) {
    return { layer, name, rough, owner, p: [], c: [], i: [], a: [], flex: false, sites: [] };
  }
  function vertex(B, p, col, w = 0) {
    const k = B.p.length / 3;
    B.p.push(p.x, p.y, p.z);
    B.c.push(col.r, col.g, col.b);
    B.a.push(w);
    if (w) B.flex = true;
    return k;
  }
  const tri = (B, a, b, c, rev = false) => (rev ? B.i.push(a, c, b) : B.i.push(a, b, c));
  function quad(B, a, b, c, d, rev = false) {
    tri(B, a, b, d, rev);
    tri(B, b, c, d, rev);
  }
  function material(rough, params = {}) {
    return new T.MeshStandardMaterial({ roughness: rough, metalness: 0.015, ...params });
  }
  function flush(B, settings = {}) {
    if (!B.i.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3));
    g.setIndex(B.i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    g.boundingSphere.radius += 2;
    const m = new T.Mesh(g, material(B.rough, { vertexColors: true, ...settings }));
    m.name = B.name;
    m.userData.layer = B.layer;
    B.owner.add(m);
    if (B.flex) motion.push([m, g.attributes.position.array.slice(), Float32Array.from(B.a)]);
    if (B.sites.length) sites.set(m, B.sites);
    B.p = B.c = B.i = B.a = null;
    return m;
  }
  function bind(B, rec, ...trace) {
    B.sites.push({ rec, trace });
  }
  const color = (code, k = 1) => C(code).multiplyScalar(k);
  // Each section has center p and two radial vectors a, b. Tilted sections
  // can bridge an oblique cell to its apical plate without a visible seam.
  const ring = (p, a, b, w = 0, k = 1) => ({ p, a, b, w, k });
  function loft(B, rings, col, n = 12, opts = {}) {
    const half = opts.half ? 1 : 0,
      count = n + half;
    const rev = rings[0].a.clone().cross(rings[0].b).dot(rings.at(-1).p.clone().sub(rings[0].p)) < 0;
    const id = B.p.length / 3,
      th0 = half ? PI : 0,
      dth = (half ? PI : 2 * PI) / n;
    const wob = opts.wob || 0,
      phase = opts.phase || 0;
    for (let j = 0; j < rings.length; j++) {
      const { p, a, b, k, w } = rings[j];
      for (let i = 0; i < count; i++) {
        const th = th0 + i * dth;
        const f = 1 + wob * (0.68 * sin(3 * th + phase + j * 0.38) + 0.32 * cos(5 * th + j * 0.08 + phase));
        const xyz = p
          .clone()
          .addScaledVector(a, f * cos(th))
          .addScaledVector(b, f * sin(th));
        const falloff = opts.shade ? 1 - opts.shade * abs(sin(th)) ** 5 : 1;
        vertex(B, xyz, color(col, k * falloff * (1 + 0.032 * sin(th * 4 + phase + 0.42 * j))), w);
      }
      if (j === 0) continue;
      for (let i = 0; i < n; i++) {
        const x = id + (j - 1) * count + i,
          y = id + (j - 1) * count + ((i + 1) % count);
        quad(B, x, y, y + count, x + count, rev);
      }
    }
    if (opts.cap !== false)
      for (const j of [0, rings.length - 1]) {
        if ((j === 0 && opts.skipStart) || (j > 0 && opts.skipEnd)) continue;
        const q = rings[j],
          mid = vertex(B, q.p, color(col, q.k), q.w),
          k = id + j * count;
        for (let i = 0; i < n; i++) tri(B, mid, k + i, k + ((i + 1) % count), j === 0 ? !rev : rev);
      }
    if (half) {
      const idx = B.p.length / 3,
        widths = [-1, -0.93, -0.85, -0.5, -0.1, 0.41, 0.85, 0.93, 1],
        hues = [0.64, 1.15, 0.79, 0.969, 1.04, 0.99, 0.84, 1.15, 0.58];
      for (let j = 0; j < rings.length; j++) {
        const { p, a, k, w } = rings[j];
        for (let i = 0; i < widths.length; i++) {
          const h = i === 0 || i === widths.length - 1 ? col : opts.cutColor;
          vertex(B, add(p, a, widths[i]), color(h, k * hues[i]), w);
          if (i && j) {
            const l = idx + j * widths.length + i;
            // face towards +z
            quad(B, l - widths.length - 1, l - widths.length, l, l - 1, !rev);
          }
        }
      }
    }
  }
  function ovoid(B, center, a, b, c, col, w = 0, n = 8, m = 5) {
    const rings = [];
    for (let j = 0; j <= m; j++) {
      const theta = PI * (0.035 + (0.93 * j) / m),
        f = sin(theta);
      rings.push(ring(add(center, c, -cos(theta)), scl(a, f), scl(b, f), w, 0.89 + 0.11 * f));
    }
    loft(B, rings, col, n);
  }
  const bean = (B, p, rx, ry, rz, col, w = 0, n = 8, m = 5) =>
    ovoid(B, p, scl(xAxis, rx), scl(yAxis, ry), scl(zAxis, rz), col, w, n, m);
  function pipe(B, points, r, col, steps = 12, n = 6, w = 0, ends = 0.88) {
    const curve = new T.CatmullRomCurve3(points.map(vec));
    const frames = curve.computeFrenetFrames(steps, false),
      rings = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        d = typeof r === 'function' ? r(t) : r;
      const k = ends + (1 - ends) * sin(PI * t);
      rings.push(
        ring(
          curve.getPointAt(t),
          scl(frames.normals[i], d),
          scl(frames.binormals[i], d),
          typeof w === 'function' ? w(t) : w,
          k,
        ),
      );
    }
    loft(B, rings, col, n);
    return curve;
  }
  function groupInstance(geom, layer, name, items, owner = block, rough = 0.6) {
    const m = new T.InstancedMesh(geom, material(rough), items.length);
    m.userData.layer = layer;
    m.name = name;
    items.forEach(([p, q, s, col], i) => {
      m.setMatrixAt(i, new T.Matrix4().compose(p, q, s));
      m.setColorAt(i, C(col));
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
    owner.add(m);
    return m;
  }
  const rotY = (a) => new T.Quaternion().setFromUnitVectors(yAxis, a);
  function rod(items, p, q, r, col) {
    const d = q.clone().sub(p);
    items.push([blend(p, q, 0.5), rotY(d.clone().normalize()), V(r, d.length(), r), col]);
  }
  const foil = batch('rl', 'Mosaic • apical cell boundaries', 0.59);
  const hairI = batch('ihc', 'I • flask-shaped inner hair cells', 0.48),
    hairO = batch('ohc', 'II • motile outer hair cells', 0.48);
  const hairCapsI = batch('ihc', 'Inner cuticular plates', 0.55),
    hairCapsO = batch('ohc', 'Outer cuticular plates', 0.55);
  const intI = batch('ihc', 'Section • inner hair cell organelles', 0.57),
    intO = batch('ohc', 'Section • outer hair cell organelles', 0.57);
  const pillar = batch('pillar', 'Pillar rods and footplates', 0.56),
    pillarLine = batch('pillar', 'Pillar cytoskeletal bundles', 0.53);
  const deiters = batch('deiters', 'Deiters bodies and cups', 0.62),
    dcPhalanx = batch('deiters', 'Offset phalangeal processes', 0.5);
  const extras = batch('border', 'Inner border and phalangeal cells', 0.65),
    hensen = batch('border', 'Lateral Hensen cells', 0.62);
  const base = batch('bm', 'Basilar membrane and tympanic covering', 0.65),
    radial = batch('bm', 'Radial fiber bundles', 0.65);
  const tectorial = batch('tm', 'Tectorial matrix • posterior portion', 0.48, tm),
    tFib = batch('tm', 'Tectorial bands and radial fibrils', 0.55, tm);
  const auditory = batch('afferent', 'Type I radial afferent arbors', 0.54),
    tipI = batch('afferent', 'Inner hair cell boutons', 0.48);
  const osf = batch('spiral', 'Outer spiral fibers and contacts', 0.52),
    medial = batch('efferent', 'Medial and lateral olivocochlear fibers', 0.55);
  const cilia = [],
    links = [],
    microvilli = [];
  const cRank = [0, 0, 0],
    oRank = [0, 0, 0];
  const assigned = new Map();

  // The three ranks share a common local coordinate system. Adjacent
  // shafts have a tiny separation; links run from a shorter tip obliquely
  // to the flank of the next taller stereocilium.
  function bundle(inner, s, z, rec) {
    const n = inner ? 24 : 27,
      half = inner ? 3.73 : 2.73,
      step = inner ? 0.306 : 0.253;
    const heights = inner ? [1.37, 2.52, 4.72] : [1.5, 2.55, 3.88];
    const tone = inner ? ['#ef9533', '#ffbe56', '#ffe290'] : ['#eb8963', '#ffba7c', '#ffe19e'];
    const rot = rotY(N),
      asym = rnd(0.085),
      hVar = 1 + rnd(0.018);
    for (let j = 0; j < n; j++) {
      let t = (j * 2) / (n - 1) - 1,
        az = abs(t);
      // Low arc (inner) and a shallow W (outer), tallest rank lateral.
      const bulge = inner
        ? 1.05 - 0.75 * t * t
        : 1.4 - 2.48 * (sqrt(t * t + 0.005) - 0.07) + 4.18 * max(0, az - 0.69);
      const qs = s + bulge + asym * t,
        dz = z + half * t;
      let prev;
      for (let rank = 0; rank < 3; rank++) {
        const s0 = qs + (rank - 2) * step,
          z0 = dz + rnd(0.007);
        const p = rl(s0, 0.135, z0),
          r = (inner ? [0.113, 0.131, 0.145][rank] : [0.076, 0.083, 0.091][rank]) * (1 + rnd(0.04));
        const h = heights[rank] * hVar * (1 - 0.032 * t * t + rnd(0.012));
        cilia.push([p, rot, V(r, h, r), tone[rank]]);
        ciliaSites.push(rec);
        (inner ? cRank : oRank)[rank]++;
        if (prev) {
          const q = rl(prev.s + 0.13 * prev.r, prev.h + 0.114, prev.z);
          const e = rl(s0 - 0.85 * r, prev.h + 0.18, z0);
          rod(links, q, e, 0.019, '#fff6c7');
          linkSites.push(rec);
        }
        prev = { s: s0, z: z0, h, r };
      }
    }
    // Cuticular plate and one off-center cuticular pore, no kinocilium.
    const B = inner ? hairCapsI : hairCapsO,
      rx = inner ? 3.69 : 3.46,
      rz = inner ? 4.25 : 3.47;
    const rim = inner ? '#ffdb85' : '#ffae91',
      face = inner ? '#ed9a3c' : '#c95e51';
    const ringList = [
      [0.192, 0.29, 1.08],
      [0.188, 0.65, 0.98],
      [0.176, 0.878, 0.81],
      [0.169, 0.93, 1.13],
      [0.11, 1, 0.91],
      [-0.105, 1, 0.73],
      [-0.19, 0.906, 0.67],
    ];
    loft(
      B,
      ringList.map(([v, f, k]) => ring(rl(s, v, z), scl(U, rx * f), scl(zAxis, rz * f), 0, k)),
      face,
      hi ? 36 : 24,
    );
    const radius = hi ? 36 : 24;
    const rims = [];
    for (let i = 0; i <= radius; i++) {
      let a = (2 * PI * i) / radius;
      rims.push(rl(s + rx * 0.957 * cos(a), 0.158, z + rz * 0.957 * sin(a)));
    }
    pipe(B, rims, 0.105, rim, radius, hi ? 7 : 5);
    const p = rl(s + (inner ? 1.95 : 2.03), 0.19, z + 0.04);
    ovoid(B, p, scl(U, 0.314), scl(zAxis, 0.237), scl(N, 0.055), inner ? '#b9742c' : '#944439');
    bind(B, rec, rl(s, 0.16, z));
  }
  function inside(inner, cell, profile, contour) {
    const { top, axis, l, rec, side } = cell,
      B = inner ? intI : intO;
    const sample = (f) => {
      let j = 1;
      while (j < contour.length - 1 && f > contour[j][0]) j++;
      const r = (f - contour[j - 1][0]) / (contour[j][0] - contour[j - 1][0]);
      return { c: blend(profile[j - 1].p, profile[j].p, r), u: blend(profile[j - 1].a, profile[j].a, r) };
    };
    const at = (f, u, z) => {
      const a = sample(f);
      return a.c.addScaledVector(a.u, u / a.u.length()).addScaledVector(zAxis, z);
    };
    const dr = inner ? 0.61 : 0.807,
      nx = inner ? 3.57 : 2.58,
      ny = inner ? 4.72 : 3.77,
      w = inner ? 0 : dr;
    // Shallow relief on four exposed section faces. Organelles remain
    // embedded in the cut plane when the rest of the shaft shortens.
    ovoid(B, at(dr, 0, 0.03), scl(side, nx), scl(axis, ny), scl(zAxis, 0.66), '#74546a', w, 18, 8);
    ovoid(
      B,
      at(dr, 0, 0.205),
      scl(side, nx * 0.91),
      scl(axis, ny * 0.94),
      scl(zAxis, 0.62),
      '#a07891',
      w,
      18,
      8,
    );
    bean(B, at(dr - 0.02, 0.43, 0.756), 0.82, 0.862, 0.32, '#4e4053', w, 13, 7);
    for (let j = 0; j < 19; j++) {
      const angle = (2 * PI * j) / 19,
        d = 0.3 + rand() * 0.55,
        r = 0.078 + rand() * 0.14;
      bean(
        B,
        at(dr + (ny * d * sin(angle)) / l, nx * d * cos(angle), 0.2 + 0.62 * sqrt(1 - d * d)),
        r * 0.92,
        r * 1.36,
        r * 0.6,
        '#c29aa7',
        w,
        6,
        4,
      );
    }
    // Selected mitochondria near the lateral walls and basal pole.
    for (let q = 0; q < 2; q++) {
      for (let j = 0; j < (inner ? 6 : 11); j++) {
        let f = inner ? 0.16 + j * 0.117 + rnd(0.02) : 0.1 + j * 0.064 + rnd(0.012);
        if (inner && j === 1) f = 0.254;
        const off = (q ? 1 : -1) * (inner ? 0.785 : 0.734) * sample(f).u.length();
        const x = at(f, off, 0.18),
          d = inner ? 0.69 + rand() * 0.26 : 0.83 + rand() * 0.43;
        const v = axis.clone().addScaledVector(side, rnd(0.21)).normalize(),
          h = V(-v.y, v.x, 0).normalize();
        ovoid(B, x, scl(h, 0.36), scl(v, d), scl(zAxis, 0.23), '#b95d49', inner ? 0 : f, 10, 6);
        for (let i = -2; i <= 2; i++) {
          const a = add(x, v, i * d * 0.28);
          a.z += 0.227 - 0.012 * i * i;
          pipe(
            B,
            [add(a, h, -0.25), add(add(a, h, 0.05), v, 0.07), add(a, h, 0.215)],
            0.048,
            '#ffd387',
            4,
            4,
            inner ? 0 : f,
          );
        }
      }
    }
    // Subapical cuticular plate and short representative actin rootlets.
    for (let k = -5; k <= 5; k++) {
      const x = 0.49 * k;
      pipe(
        B,
        [at(0.001, x, 0.098), at(0.014, x + 0.08, 0.136), at(inner ? 0.044 : 0.031, x - 0.083, 0.092)],
        0.07,
        '#b47148',
        4,
        5,
      );
    }
    // A longitudinal section through the thin peripheral cisternae of the
    // motor wall, or two stylized basal ribbon sites on the inner cell.
    if (!inner) {
      for (const q of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const path = Array.from({ length: 16 }, (_, i) => {
            const h = 0.075 + 0.054 * i;
            return at(h, q * (0.868 + j * 0.061) * sample(h).u.length(), 0.067);
          });
          pipe(B, path, j ? 0.056 : 0.088, j ? '#f0c1a3' : '#aa5252', 21, 5, (t) => 0.075 + t * 0.81);
        }
    } else {
      for (const u of [-1.53, 1.12]) {
        const p = at(0.849, u, 0.048);
        bean(B, p, 0.311, 0.285, 0.28, '#aa5274', 0, 9, 5);
        for (let j = 0; j < 13; j++) {
          const th = (PI * j) / 12;
          bean(
            B,
            p
              .clone()
              .addScaledVector(side, 0.46 * cos(th))
              .addScaledVector(axis, -0.45 * sin(th)),
            0.069,
            0.07,
            0.086,
            '#fff3b5',
            0,
            6,
            3,
          );
        }
      }
    }
    bind(B, rec, top, cell.base);
  }
  function hair(inner, row, i, s, z) {
    const B = inner ? hairI : hairO,
      sliced = cut && i === (inner ? nI : nO) - 1;
    const axis = inner ? axisI.clone() : axisO.clone(),
      side = inner ? I : O;
    const top = rl(s, 0, z),
      l = inner ? 30.1 + rnd(0.65) : 49.6 + row * 1.21 + rnd(0.35);
    const base = add(top, axis, l);
    const id = inner
      ? 'IHC-' + String(i + 1).padStart(2, '0')
      : 'OHC-' + (row + 1) + '-' + String(i + 1).padStart(2, '0');
    const rec = save(
      id,
      inner ? 'Inner hair cell' : 'Outer hair cell',
      inner ? 'ihc' : 'ohc',
      inner ? 1 : row + 1,
      i + 1,
      base,
      top,
      inner ? 11.44 : 7.12,
      { stereocilia: inner ? 72 : 81, endings_I: inner ? 8 : 0 },
    );
    const cell = { top, axis, l, rec, base, side, s, z };
    const contour = inner
      ? [
          [0, 3.56, 4.22, 1.07],
          [0.045, 3.71, 4.35, 0.96],
          [0.109, 3.58, 4.19, 0.92],
          [0.2, 3.69, 4.2, 0.97],
          [0.32, 4.13, 4.19, 0.965],
          [0.469, 5.23, 4.41, 1.01],
          [0.618, 5.72, 4.61, 1.05],
          [0.715, 5.47, 4.54, 1],
          [0.795, 5.03, 4.12, 0.97],
          [0.869, 4.45, 3.7, 0.918],
          [0.931, 3.44, 3.09, 0.87],
          [0.98, 2.12, 1.93, 0.74],
          [1, 0.66, 0.6, 0.7],
        ]
      : [
          [0, 3.37, 3.4, 1.18],
          [0.033, 3.43, 3.36, 1.02],
          [0.069, 3.49, 3.41, 0.87],
          [0.124, 3.51, 3.5, 0.99],
          [0.277, 3.56, 3.54, 1.04],
          [0.47, 3.54, 3.55, 1.02],
          [0.634, 3.52, 3.52, 1.03],
          [0.758, 3.52, 3.53, 0.965],
          [0.866, 3.46, 3.45, 0.9],
          [0.927, 3.29, 3.35, 0.865],
          [0.964, 2.93, 2.92, 0.82],
          [0.989, 2.08, 2.04, 0.74],
          [1, 0.67, 0.65, 0.62],
        ];
    const profile = contour.map(([f, a, b, k]) => {
      const e = blend(U, side, clamp(f / (inner ? 0.206 : 0.145))).normalize();
      const center = blend(top, base, f).addScaledVector(side, (inner ? -0.54 : 0.2) * sin(PI * f));
      return ring(center, scl(e, a), scl(zAxis, b), inner ? 0 : f, k);
    });
    cell.profile = profile;
    cell.contour = contour;
    const hue = color(catalog[B.layer].color, 1 + rnd(0.092)),
      phase = rnd(3);
    if (sliced) {
      // Retain a complete basal collar. Endings still meet the illustrated
      // cell even where an inspection window removes its front half.
      const middle = 9,
        seg = hi ? 16 : 10;
      loft(B, profile.slice(0, middle + 1), hue, seg, {
        half: true,
        cutColor: inner ? '#ffd48a' : '#ffb38b',
        phase,
        shade: 0.24,
        skipEnd: true,
      });
      loft(B, profile.slice(middle), hue, seg * 2, { phase, shade: 0.24, skipStart: true });
      // Close only the exposed anterior semicircle at the shoulder.
      const q = profile[middle],
        middleCap = vertex(B, q.p, color(inner ? '#ffd48a' : '#ffb38b'), q.w);
      for (let j = 0; j <= seg; j++) {
        const v = q.p
          .clone()
          .addScaledVector(q.a, cos((j * PI) / seg))
          .addScaledVector(q.b, sin((j * PI) / seg));
        const id = vertex(B, v, color(hue, 0.97), q.w);
        if (j > 0) tri(B, middleCap, id, id - 1);
      }
    } else loft(B, profile, hue, hi ? 24 : 16, { wob: 0.017, phase, shade: 0.24 });
    bind(B, rec, top, base);
    if (sliced) {
      const saved = seed;
      inside(inner, cell, profile, contour);
      seed = saved;
    }
    bundle(inner, s, z, rec);
    return cell;
  }
  for (let i = 0; i < nI; i++) somaI.push(hair(true, 0, i, -9.3 + rnd(0.135), from + 5 + i * 10 + rnd(0.135)));
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < nO; i++)
      somaO[r].push(
        hair(false, r, i, sO(r) + rnd(0.125), from + 4.5 + i * 9 + [-1.06, 1.16, -0.85][r] + rnd(0.121)),
      );
  // Scaled along local +Y. Modest taper at the root and a rounded summit.
  function cilMesh() {
    let b = batch('cilia', 'Stereociliary shaft');
    const list = hi
      ? [
          [0, 0.3],
          [0.028, 0.58],
          [0.095, 0.94],
          [0.22, 1],
          [0.7, 0.98],
          [0.944, 1.05],
          [0.977, 1],
          [0.992, 0.78],
          [1, 0.42],
        ]
      : [
          [0, 0.32],
          [0.081, 0.952],
          [0.84, 1],
          [0.965, 1.02],
          [0.991, 0.77],
          [1, 0.41],
        ];
    loft(
      b,
      list.map(([v, r]) => ring(V(0, v, 0), V(r, 0, 0), V(0, 0, -r))),
      0xffffff,
      hi ? 9 : 6,
    );
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
    g.setIndex(b.i);
    g.computeVertexNormals();
    return g;
  }
  const cill = groupInstance(cilMesh(), 'cilia', 'Stereocilia • three stepped ranks', cilia, crowns, 0.48);
  const link = groupInstance(
    new T.CylinderGeometry(1, 1, 1, hi ? 6 : 4, 1, true),
    'cilia',
    'Tip links • schematic thickness',
    links,
    crowns,
    0.5,
  );
  assigned.set(cill, ciliaSites);
  assigned.set(link, linkSites);

  function sectionNucleus(B, c, side, axis, h, w, d = 0) {
    ovoid(B, c, scl(side, w), scl(axis, h), scl(zAxis, 0.56), '#414e71', d, 14, 7);
    ovoid(
      B,
      add(c, zAxis, 0.135),
      scl(side, 0.88 * w),
      scl(axis, 0.91 * h),
      scl(zAxis, 0.54),
      '#69749a',
      d,
      14,
      7,
    );
    bean(B, add(add(c, zAxis, 0.64), side, w * 0.148), w * 0.241, h * 0.164, 0.186, '#3d405c', d, 9, 5);
    for (let j = 0; j < 13; j++) {
      const a = (2 * PI * j) / 13,
        q = 0.51 + 0.167 * sin(j * 3.83);
      const p = add(
        add(add(c, zAxis, 0.132 + 0.55 * sqrt(1 - q * q)), side, w * q * cos(a)),
        axis,
        h * q * sin(a),
      );
      bean(B, p, 0.131, 0.14, 0.089, '#abb8c8', d, 6, 3);
    }
  }
  // Inner and outer pillars meet on the measured triangular scaffold.
  // Their expanded heads continue as separate bands of the apical mosaic.
  function colonnade(inner, i) {
    const pitch = inner ? 6 : 9,
      z = from + (i + 0.5) * pitch;
    const p = V(inner ? 0 : width, 0, z),
      q = V(xh, yh, z);
    const axis = q.clone().sub(p).normalize(),
      across = V(axis.y, -axis.x, 0);
    const id = (inner ? 'IPC-' : 'OPC-') + String(i + 1).padStart(2, '0');
    const rec = save(
      id,
      inner ? 'Inner pillar' : 'Outer pillar',
      'pillar',
      inner ? 1 : 2,
      i + 1,
      p,
      q,
      inner ? 4.9 : 5.05,
    );
    const contour = inner
      ? [
          [0, 6.57, 2.97, 0.76],
          [0.06, 6.38, 3.05, 0.96],
          [0.145, 5.33, 2.97, 1.04],
          [0.243, 3.53, 2.9, 0.94],
          [0.38, 2.73, 2.88, 0.97],
          [0.54, 2.45, 2.85, 1.03],
          [0.81, 2.47, 2.92, 1],
          [0.938, 2.92, 2.96, 0.92],
          [1, 3.83, 3.04, 0.94],
        ]
      : [
          [0, 5.98, 4.5, 0.78],
          [0.048, 5.86, 4.35, 0.98],
          [0.108, 4.73, 3.93, 1.05],
          [0.187, 3.09, 2.82, 1.04],
          [0.33, 2.58, 2.46, 0.95],
          [0.59, 2.525, 2.23, 0.98],
          [0.794, 2.51, 2.38, 1.04],
          [0.942, 3.24, 3.36, 0.91],
          [1, 3.63, 4.4, 0.88],
        ];
    const rings = contour.map(([f, r, w, k]) => {
      const a = blend(xAxis, across, clamp((f - 0.025) / 0.185)).normalize();
      const center = blend(p, q, f).addScaledVector(across, (inner ? -0.2 : 0.37) * sin(f * PI));
      return ring(center, scl(a, r), scl(zAxis, w), 0, k);
    });
    const tone = inner ? '#59b6b4' : '#449eaa',
      sliced = cut && i === (inner ? nIP : nOP) - 1;
    loft(pillar, rings, color(tone, 1 + rnd(0.065)), hi ? 20 : 12, {
      wob: sliced ? 0 : 0.019,
      phase: rnd(1),
      shade: 0.28,
      half: sliced,
      cutColor: inner ? '#72c9b5' : '#5cb1b6',
    });
    if (sliced) {
      const loc = blend(p, q, inner ? 0.117 : 0.071);
      sectionNucleus(pillar, loc, xAxis, yAxis, inner ? 3.31 : 2.89, inner ? 2.68 : 2.32);
    }
    bind(pillar, rec, p, q);
    const s0 = inner ? -2.55 : 3.7,
      s1 = inner ? 7.3 : 17.53;
    const roof = inner
      ? [
          ring(q, scl(U, inner ? 3.8 : 3.6), scl(zAxis, pitch * 0.492), 0, 0.88),
          ring(rl(s0, -3.7, z), scl(U, inner ? 4.1 : 4.5), scl(zAxis, pitch * 0.492), 0, 0.94),
          ring(rl(s0, -2.19, z), scl(U, inner ? 3.3 : 4.32), scl(zAxis, pitch * 0.514), 0, 1.02),
          ring(rl((s1 + s0) / 2, -1.12, z), scl(U, (s1 - s0) / 2 + 2.43), scl(zAxis, pitch * 0.55), 0, 1),
          ring(rl((s1 + s0) / 2, -0.51, z), scl(U, (s1 - s0) / 2 + 2.22), scl(zAxis, pitch * 0.534), 0, 0.88),
        ]
      : [
          ring(rl(0.84, -5.13, z), scl(U, 3.65), scl(zAxis, pitch * 0.42), 0, 0.8),
          ring(rl(3.11, -3.77, z), scl(U, 4.68), scl(zAxis, pitch * 0.46), 0, 0.94),
          ring(rl(6.56, -2.35, z), scl(U, 6.39), scl(zAxis, pitch * 0.521), 0, 1.02),
          ring(rl(10.55, -1.35, z), scl(U, 8.74), scl(zAxis, pitch * 0.545), 0, 1),
          ring(rl(11.22, -0.59, z), scl(U, 8.19), scl(zAxis, pitch * 0.534), 0, 0.88),
        ];
    loft(pillar, roof, tone, hi ? 18 : 12);
    // The medially sloping rods carry grouped cytoskeletal bundles. These
    // drawn tracks are deliberately much wider than individual microtubules.
    for (let j = 0; j < 3; j++) {
      const theta = (j * 0.61 + 0.29) * PI,
        a = cos(theta),
        b = sin(theta);
      const control = rings.map(({ p, a: u, b: v }, idx) =>
        p
          .clone()
          .addScaledVector(u, sliced ? (j - 1) * (idx < 3 ? 0.76 : 0.43) : a * 0.989)
          .addScaledVector(v, sliced ? 0.016 : b * 0.991),
      );
      if (sliced && j === 1) control.splice(0, 4);
      if (inner)
        control.push(
          rl(s0, -2.9, z + (sliced ? 0 : pitch * 0.42 * b)),
          rl(s1 - 1, -1, z + (sliced ? 0 : pitch * 0.28 * b)),
        );
      else {
        control.pop();
        control.push(
          rl(1.5, -5.98, z + (sliced ? 0 : pitch * 0.38 * b)),
          rl(3.55, -3.72, z + (sliced ? 0 : pitch * 0.43 * b)),
          rl(s1 - 1, -1, z + (sliced ? 0 : pitch * 0.31 * b)),
        );
      }
      pipe(pillarLine, control, 0.139, j === 1 ? '#a6e0cc' : '#76c1be', hi ? 24 : 15, hi ? 6 : 4);
    }
    bind(pillarLine, rec, p, q);
  }
  for (let i = 0; i < nIP; i++) colonnade(true, i);
  for (let i = 0; i < nOP; i++) colonnade(false, i);
  function support(row, j, o) {
    const { base: p, z, s, axis } = o;
    const foot = V(87.7 + row * 11.17 + rnd(0.19), 0.02, z - 0.89);
    const rec = save(
      'DC-' + (row + 1) + '-' + String(j + 1).padStart(2, '0'),
      'Deiters cell',
      'deiters',
      row + 1,
      j + 1,
      foot,
      p,
      9.65,
    );
    const aim = rl(s + 5.69, -0.82, z - 22.5);
    // Each seat opens obliquely to receive the rounded outer-cell base.
    const contour = [
      [0, 5.24, 4.4, 0.78],
      [0.1, 5.21, 4.38, 0.92],
      [0.245, 4.89, 4.32, 0.96],
      [0.42, 4.83, 4.13, 1.02],
      [0.64, 4.4, 3.86, 1.03],
      [0.79, 3.87, 3.76, 0.94],
      [0.892, 3.68, 3.74, 0.92],
      [0.976, 3.95, 3.78, 0.9],
      [1, 3.94, 3.78, 0.86],
    ];
    const rings = contour.map(([f, a, b, k]) => {
      const mid = blend(foot, p, f).addScaledVector(xAxis, 0.91 * sin(PI * f));
      const across = blend(xAxis, O, clamp((f - 0.03) * 1.2)).normalize();
      return ring(mid, scl(across, a), scl(zAxis, b), f, k);
    });
    const tone = ['#519ca7', '#67b3ab', '#5caaa4'][row];
    const sliced = cut && j === nO - 1;
    loft(deiters, rings, color(tone, 1 + rnd(0.079)), hi ? 18 : 12, {
      wob: sliced ? 0 : 0.036,
      phase: rnd(3),
      shade: 0.32,
      half: sliced,
      cutColor: '#75beb3',
    });
    if (sliced) {
      const v = p.clone().sub(foot).normalize();
      const u = V(v.y, -v.x, 0).normalize();
      const c = add(blend(foot, p, 0.39), xAxis, 0.76);
      sectionNucleus(deiters, c, u, v, 3.81, 2.89, 0.39);
      for (let k of [-1, 1]) {
        const path = rings.map(({ p: a, a: b }) => add(add(a, b, k * 0.79), zAxis, 0.105));
        pipe(deiters, path, 0.14, '#b6ded0', 15, 5, (t) => t);
      }
    }
    const collar = [];
    for (const [h, r, b, k] of [
      [0.3, 3.98, 3.78, 0.83],
      [-0.73, 4.15, 3.99, 1.02],
      [-1.89, 4.02, 3.92, 1.12],
      [-2.05, 3.78, 3.77, 1.05],
      [-1.9, 3.17, 3.02, 0.8],
      [-0.4, 2.64, 2.68, 0.8],
    ]) {
      collar.push(ring(add(p, axis, h), scl(O, r), scl(zAxis, b), 1, k));
    }
    loft(deiters, collar, '#87cbb1', hi ? 20 : 16, { cap: false });
    bind(deiters, rec, foot, p);
    // The tip lies 2½ OHC pitches apical to this receptor. At the back
    // cut face a process is truncated where it exits the displayed strip.
    const stalk = add(p, O, 3.58);
    const beta = clamp((stalk.z - from) / (stalk.z - aim.z));
    if (beta > 0.04) {
      const path = [];
      const fns = (t) =>
        blend(stalk, aim, t)
          .addScaledVector(O, 1.45 * sin(PI * clamp(t * 2.3)))
          .addScaledVector(zAxis, 0.86 * sin(PI * t));
      for (const f of [0, 0.055, 0.135, 0.24, 0.51, 0.84, 0.95, 1]) path.push(fns(beta * f));
      pipe(
        dcPhalanx,
        path,
        (t) => 0.83 + 0.57 * Math.pow(1 - t, 4) + 0.85 * Math.pow(t * beta, 14),
        '#87d0bb',
        hi ? 16 : 12,
        hi ? 9 : 6,
        (t) => 1 - t * beta,
      );
      bind(dcPhalanx, rec, ...path);
    }
  }
  somaO.forEach((arr, r) => arr.forEach((o, j) => support(r, j, o)));
  for (let j = 0; j < nI; j++) {
    const { z, s } = somaI[j];
    const foot = V(-18 + rnd(0.27), 0.27, z),
      apex = rl(-18.62, -0.65, z);
    const rec = save(
      'BC-' + String(j + 1).padStart(2, '0'),
      'Inner border cell',
      'border',
      1,
      j + 1,
      foot,
      apex,
      10.5,
    );
    const contour = [
      [0, 7.2, 4.94, 0.74],
      [0.061, 7.08, 5, 0.948],
      [0.166, 6.53, 4.79, 1.03],
      [0.38, 5.38, 4.73, 0.97],
      [0.618, 4.95, 4.71, 1],
      [0.77, 5.08, 4.84, 1.04],
      [0.906, 5.27, 4.94, 0.93],
      [0.973, 4.96, 4.88, 0.97],
      [1, 4.48, 4.65, 0.91],
    ];
    const shell = contour.map(([f, a, b, k]) => {
      const center = blend(foot, apex, f).addScaledVector(xAxis, -1.74 * sin(PI * f));
      return ring(center, scl(blend(xAxis, U, f).normalize(), a), scl(zAxis, b), 0, k);
    });
    const window = cut && j >= 12,
      rim = cut && j === 11;
    if (window) {
      const h = blend(foot, apex, 0.125 - 0.01 * (j - 12));
      shell.splice(2, shell.length - 2, ring(h, V(6.3, 0, 0), V(0, 0, 4.72)));
    }
    loft(extras, shell, color('#698ca8', 1 + rnd(0.09)), hi ? 18 : 12, {
      wob: rim ? 0 : 0.05,
      phase: rnd(3),
      shade: 0.31,
      half: rim,
      cutColor: '#809fba',
    });
    if (rim) sectionNucleus(extras, add(blend(foot, apex, 0.54), xAxis, -1.74), I, axisI, 5.28, 3.33);
    bind(extras, rec, foot, shell.at(-1).p);
    if (j < nI - 1) {
      const phFoot = V(-8.2, 3, z + 5),
        phTip = rl(s - 2.1, -0.53, z + 5);
      const phRec = save(
        'IPH-' + String(j + 1).padStart(2, '0'),
        'Inner phalangeal cell',
        'border',
        2,
        j + 1,
        phFoot,
        phTip,
        3.2,
      );
      const shape = [
        [0, 2.7, 2.21],
        [0.11, 3.35, 2.12],
        [0.25, 2.77, 2.05],
        [0.442, 1.84, 1.2],
        [0.58, 1.58, 0.87],
        [0.72, 1.24, 0.69],
        [0.871, 1.48, 0.81],
        [1, 3.71, 1.21],
      ];
      const phi = shape.map(([f, a, b]) =>
        ring(blend(phFoot, phTip, f).addScaledVector(xAxis, -2.05 * sin(PI * f)), scl(I, a), scl(zAxis, b)),
      );
      if (window) phi.splice(2);
      loft(extras, phi, '#86a2be', hi ? 13 : 9, { wob: 0.029, phase: rnd(3), shade: 0.25 });
      bind(extras, phRec, phFoot, phi.at(-1).p);
    }
  }
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 15; i++) {
      const z = from + 6 + 12 * i,
        p = V(119.16 + 12.04 * row, 0, z),
        q = V([74.4, 87.2, 99.5][row] + rnd(0.48), [63.5, 60.9, 54.7][row] + rnd(0.89), z + rnd(0.81));
      const rec = save(
        'HC-' + (row + 1) + '-' + String(i + 1).padStart(2, '0'),
        'Hensen cell',
        'border',
        3 + row,
        i + 1,
        p,
        q,
        11.5,
      );
      const ringarr = [];
      for (let [f, r, t, k] of [
        [0, 6.1, 5.97, 0.78],
        [0.052, 6.16, 6, 0.96],
        [0.263, 5.48, 5.89, 1],
        [0.481, 5.67, 5.99, 0.99],
        [0.723, 5.79, 5.98, 0.96],
        [0.86, 6.04, 6.12, 1.015],
        [0.934, 6.29, 6.16, 0.97],
        [0.988, 5.6, 5.65, 0.94],
        [1, 4.39, 4.58, 0.91],
      ]) {
        const c = blend(p, q, f).addScaledVector(xAxis, 3.91 * sin(PI * f));
        ringarr.push(ring(c, scl(blend(xAxis, U, 0.72 * sin(f * PI)).normalize(), r), scl(zAxis, t), 0, k));
      }
      const rim = cut && i === 14;
      const und = [];
      for (let k = 0; k < ringarr.length - 1; k++) {
        const x = ringarr[k],
          y = ringarr[k + 1];
        const n = 1 + Math.floor(x.p.distanceTo(y.p) / 5.6);
        for (let j = 0; j < n; j++) {
          const f = j / n,
            m = und.length;
          und.push(
            ring(
              add(blend(x.p, y.p, f), xAxis, 0.32 * sin(1.67 * m + i * 0.26)),
              scl(blend(x.a, y.a, f), 1 + 0.043 * sin(m * 2.79 + i)),
              blend(x.b, y.b, f),
              0,
              x.k * (1 + 0.047 * sin(1.99 * m)),
            ),
          );
        }
      }
      und.push(ringarr.at(-1));
      loft(hensen, und, color(['#6d97ae', '#668ba8', '#667da3'][row], 1 + rnd(0.105)), hi ? 20 : 12, {
        wob: rim ? 0 : 0.082,
        phase: rnd(3),
        shade: 0.24,
        half: rim,
        cutColor: ['#769eb9', '#7494b4', '#768eb1'][row],
      });
      if (rim) {
        const a = q.clone().sub(p).normalize(),
          u = V(a.y, -a.x, 0).normalize(),
          f = 0.51 + 0.092 * row;
        const c = add(blend(p, q, f), xAxis, 3.91 * sin(PI * f));
        sectionNucleus(hensen, c, u, a, 5.21, 3.19);
        for (let j = 0; j < 9; j++) {
          const h = 0.077 + 0.098 * j;
          if (abs(f - h) < 0.121) continue;
          const m = add(
            add(blend(p, q, h), xAxis, 3.91 * sin(PI * h) + 1.89 * cos(6.41 * j + row)),
            zAxis,
            0.14,
          );
          ovoid(hensen, m, scl(u, 0.36), scl(a, 0.89), scl(zAxis, 0.23), '#8a7092', 0, 8, 5);
        }
      }
      bind(hensen, rec, p, q);
    }
  // Reticular mosaic with scalloped apices, longitudinal junctions and
  // selected microvilli. The thin substrate closes subpixel seams.
  function panel(B, f, uCount, vCount, value, reverse = false) {
    const start = B.p.length / 3;
    for (let j = 0; j <= vCount; j++)
      for (let i = 0; i <= uCount; i++) {
        const a = i / uCount,
          b = j / vCount;
        vertex(B, f(a, b), value(a, b));
        if (j && i) {
          const p = start + j * (uCount + 1) + i;
          quad(B, p - uCount - 2, p - uCount - 1, p, p - 1, reverse);
        }
      }
  }
  panel(
    foil,
    (a, b) => rl(-14.13 + 72.65 * a, -0.784, from + 180 * b),
    3,
    2,
    () => C('#4c817d'),
    true,
  );
  panel(
    foil,
    (a, b) => rl(-23.3 + 9.17 * a, -0.784, from + (cut ? 120 : 180) * b),
    2,
    2,
    () => C('#4c817d'),
    true,
  );
  function tile(s, z, rx, rz, tone, wob = 0.045) {
    const rings = [];
    let f = 0.84 + rand() * 0.19;
    const lift = 0.047 * sin(s * 1.19 + z * 2.02);
    for (const [y, r, k] of [
      [0.108, 0.405, 1.07],
      [0.066, 0.68, 1.02],
      [-0.081, 0.882, 0.906],
      [-0.33, 1, 0.67],
      [-0.94, 0.995, 0.65],
      [-1.33, 0.88, 0.61],
    ]) {
      rings.push(ring(rl(s, y + lift, z), scl(U, rx * r), scl(zAxis, rz * r), 0, f * k));
    }
    loft(foil, rings, tone, hi ? 18 : 12, { wob, phase: rnd(3) });
  }
  for (let j = 0; j < nIP; j++) tile(0.41, from + 3 + j * 6, 6.81, 3.48, '#82c1b2');
  for (let j = 0; j < nOP; j++) tile(11.96, from + 4.5 + j * 9, 6.1, 5.06, '#75afae');
  for (let j = 0; j < nI; j++) {
    if (!cut || j < 12) tile(-18.37, somaI[j].z, 5.52, 5.64, '#6d9ba9');
    else {
      rand();
      rand();
    } // Preserve deterministic downstream samples.
    tile(-9.46, somaI[j].z, 5.1, 5.66, '#a0c8b4');
  }
  for (let r = 0; r < 3; r++)
    for (const { s, z } of somaO[r]) {
      tile(s, z, 5.53, 5.17, '#599594');
      tile(s + 5.59, z - 1.11, r === 2 ? 4.62 : 3.18, 5.37, '#85c5af', 0.101);
      if (r === 2) {
        const q = seed;
        tile(s + 11.54, z + 0.12, 4.16, 5.25, '#79aeb1', 0.092);
        seed = q;
      }
      // Microscopic apical fringe only in representative exposed groups.
      const saved = seed;
      for (let j = 0; j < (hi ? 45 : 17); j++) {
        const ds = s + 5.36 + rnd(1.41),
          dz = z + rnd(3.7);
        const p = rl(ds, -0.234, dz),
          q = rl(ds + rnd(0.14), 0.23 + rand() * 0.23, dz + rnd(0.13));
        rod(microvilli, p, q, 0.065, '#abd9b9');
      }
      seed = saved;
    }
  groupInstance(
    new T.CylinderGeometry(0.65, 1, 1, hi ? 6 : 4, 1, false),
    'rl',
    'Selected support-cell microvilli',
    microvilli,
  );

  // Local basal shelf. The model stops short of the lateral ligament.
  // Negative x is a small medial extension with paired afferent passages.
  const xmax = 150,
    xmin = -34;
  function slab(x0, x1, z0, z1, y0, y1, tone) {
    const broad = (u, v) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v];
    for (let side = 0; side < 2; side++) {
      const y = side ? y1 : y0;
      panel(
        base,
        (u, v) => {
          let [x, z] = broad(u, v);
          return V(x, y, z);
        },
        3,
        4,
        () => color(tone, side ? 0.88 : 1),
        !side,
      );
    }
    for (let side = 0; side < 2; side++) {
      panel(
        base,
        (u, v) => V(x0 + (x1 - x0) * u, y1 + (y0 - y1) * v, side ? z1 : z0),
        3,
        1,
        () => color(tone, 0.95),
        !side,
      );
      panel(
        base,
        (u, v) => V(side ? x1 : x0, y1 + (y0 - y1) * v, z0 + (z1 - z0) * u),
        3,
        1,
        () => color(tone, 0.93),
        !!side,
      );
    }
  }
  slab(0, xmax, from, to, 0, -1.4, '#7aa8bd');
  slab(0, xmax, from, to, -1.4, -4.65, '#426685');
  slab(xmin, -15, from, to, 0, -4.1, '#759bac');
  const tunnelX = -8,
    holeZ = (j) => from + 10 + 20 * Math.floor(j / 2);
  for (let j = 0; j < 9; j++) {
    const z = from + 10 + 20 * j;
    const opening = (a, y) => V(tunnelX + 3.17 * cos(a), y, z + 4.85 * sin(a));
    const edge = (u, y) => {
      const t = u * 4,
        side = min(3, Math.floor(t)),
        v = t - side;
      return [
        V(0, y, z - 10 + 20 * v),
        V(-15 * v, y, z + 10),
        V(-15, y, z + 10 - 20 * v),
        V(-15 + 15 * v, y, z - 10),
      ][side];
    };
    const angle = (u) => {
      const p = edge(u, 0);
      return Math.atan2((p.z - z) / 10, (p.x - tunnelX) / 7.5);
    };
    const cage = (u, v, y) => blend(opening(angle(u), y), edge(u, y), v);
    for (const y of [0, -4.1])
      panel(
        base,
        (u, v) => cage(u, v, y),
        36,
        3,
        () => C('#749aad'),
        y < 0,
      );
    panel(
      base,
      (u, v) => opening(angle(u), -4.1 + 4.1 * v),
      36,
      1,
      () => C('#4c6a89'),
    );
    const ringPath = Array.from({ length: 27 }, (_, i) => opening((i * PI) / 13, 0.04));
    pipe(radial, ringPath, 0.28, '#a4c9c0', 28, 6);
  }
  for (const z of [from, to])
    panel(
      base,
      (u, v) => V(-15 + 15 * u, -4.1 + v * 4.1, z),
      1,
      1,
      () => C('#6187a1'),
      z === from,
    );
  for (let i = 0; i < 94; i++) {
    const d = 180 / 94,
      z = from + d * (i + 0.5);
    pipe(
      radial,
      [
        [0, -0.11, z],
        [42, -0.08, z + rnd(0.13)],
        [86, -0.115, z + rnd(0.14)],
        [xmax, -0.128, z + rnd(0.22)],
      ],
      0.219,
      color('#97bdc9', 1 + rnd(0.18)),
      hi ? 11 : 6,
      hi ? 6 : 4,
    );
    if (i % 2 === 0)
      pipe(
        radial,
        [
          [0, -4.67, z],
          [47, -4.6, z + rnd(0.28)],
          [107, -4.72, z + rnd(0.31)],
          [xmax, -4.7, z + rnd(0.21)],
        ],
        0.34,
        color('#5b83a2', 1 + rnd(0.21)),
        hi ? 11 : 6,
        hi ? 6 : 4,
      );
  }
  for (let j = 0; j < 19; j++) {
    const z = from + 4.8 + 9.46 * j;
    for (let r = 0; r < 6; r++) {
      const x = 10.9 + r * 24.2 + rnd(1.81);
      bean(
        base,
        V(x, -4.41, z + rnd(0.71)),
        10.75 + rnd(1.06),
        0.98 + rnd(0.24),
        4.31 + rnd(0.32),
        color('#547393', 1 + rnd(0.16)),
        0,
        hi ? 12 : 8,
        hi ? 6 : 4,
      );
    }
  }
  // Tectorial matrix. A scalloped cut face exposes most of the bundle
  // field while retaining a posterior portion against the outer tips.
  const startS = -48,
    endS = 55,
    rear = (s) => (cut ? -22.5 + 5 * sin(0.083 * s + 0.55) - 0.082 * s : to);
  const smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
  const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const ventral = (s) =>
    3.79 + 2.78 * smooth((20 - s) / 24) + 0.445 * max(0, -s - 15) - 0.83 * bell(s, -7, 2.13);
  const dorsal = (s) => ventral(s) + 4.4 + 16.6 * bell(s, 2.2, 36) + 1.87 * bell(s, 47, 5.5);
  const coat = (s, z, a) => rl(s, (1 - a) * ventral(s) + a * dorsal(s) + 0.12 * cos(0.146 * z + 0.18 * s), z);
  const frontTM = (s, v) => coat(s, rear(s), v);
  for (let side = 0; side < 2; side++) {
    const tone = side ? '#7dcaba' : '#87bbaa';
    panel(
      tectorial,
      (u, v) => {
        const s = startS + (endS - startS) * u;
        return coat(s, from + v * (rear(s) - from), side);
      },
      74,
      12,
      (u, v) => color(tone, 0.84 + 0.15 * sin(PI * u) + 0.043 * cos(u * 6 + v * 17)),
      !!side,
    );
    panel(
      tectorial,
      (u, v) => {
        const s = startS + (endS - startS) * u;
        return side ? frontTM(s, v) : coat(s, from, v);
      },
      74,
      7,
      (u, v) => color('#8ecdbd', 0.75 + 0.26 * sin(PI * v) + 0.055 * cos(u * 21 - v)),
      !side,
    );
    const edge = side ? endS : startS;
    panel(
      tectorial,
      (u, v) => coat(edge, from + u * (rear(edge) - from), v),
      16,
      5,
      () => C('#70a79d'),
      !!side,
    );
  }
  for (let i = 0; i < 30; i++) {
    const prop = 0.02 + 0.0319 * i;
    const points = [];
    for (let j = 0; j < 19; j++) {
      const s = startS + ((endS - startS) * j) / 18;
      const p = coat(s, from + (rear(s) - from) * (prop + 0.019 * cos(s * 0.05 + i * 0.11)), 1);
      points.push(p);
    }
    pipe(tFib, points, 0.17 + rand() * 0.13, color('#a9ddc6', 1 + rnd(0.12)), hi ? 43 : 29, hi ? 6 : 4);
  }
  for (const [s, r, tone, a] of [
    [-7.1, 0.55, '#c4d9ba', 0],
    [51, 1.04, '#82b8ae', 0],
    [54.53, 1.37, '#73a698', 0.46],
    [53.73, 1.13, '#aed2bb', 0.9],
  ]) {
    const pts = Array.from({ length: 9 }, (_, i) => coat(s, from + ((rear(s) - from) * i) / 8, a));
    pipe(tFib, pts, r, tone, 12, 9);
  }
  for (const [offset, r, tone] of [
    [0.08, 0.238, '#8cb6a1'],
    [0.88, 0.34, '#a7d3bb'],
    [0.97, 0.41, '#bce2c3'],
  ]) {
    const pts = Array.from({ length: 25 }, (_, j) => frontTM(startS + ((endS - startS) * j) / 24, offset));
    pipe(tFib, pts, r, tone, hi ? 72 : 43, hi ? 7 : 5);
  }

  // Auditory fibers are drawn to the cut edge of the lamina. Pulse display
  // is a visual direction cue; no conduction velocity is inferred here.
  const events = [],
    eventSites = [];
  function radialFan(j, cell) {
    const { rec, profile, contour } = cell;
    const zh = holeZ(j),
      dz = j % 2 ? 1 : -1;
    for (let k = 0; k < 8; k++) {
      const angle = ((k + 0.23) * PI) / 4 + rnd(0.061),
        z = zh + dz * (1.25 + Math.floor(k / 4) * 1.08) + rnd(0.04);
      const x = tunnelX + ((k % 4) - 1.5) * 1.13 + rnd(0.053);
      const s = cos(angle),
        f = 0.935 + 0.012 * cos(2 * angle) + rnd(0.007);
      const j0 = f < contour[10][0] ? 9 : 10;
      const beta = (f - contour[j0][0]) / (contour[j0 + 1][0] - contour[j0][0]);
      const a = profile[j0],
        b = profile[j0 + 1];
      const surface = blend(a.p, b.p, beta)
        .addScaledVector(blend(a.a, b.a, beta), s)
        .addScaledVector(blend(a.b, b.b, beta), sin(angle));
      const normal = scl(I, s).addScaledVector(zAxis, sin(angle)).addScaledVector(axisI, 0.67).normalize();
      const terminal = add(surface, normal, 0.618);
      const tail = terminal
        .clone()
        .addScaledVector(axisI, 2.87)
        .addScaledVector(I, s * 0.89);
      const height = -6.07 - (k % 4) * 1.39;
      const end = V(-34.1, height - rnd(0.23), z + dz * 2.11);
      const path = [
        end,
        V(-25, height + 0.15, z + dz * 1.37 + rnd(0.27)),
        V(x - 3.72, height + 0.4, z + 0.44 * dz),
        V(x, -4.94, z),
        V(x, 0.9, z),
        V(x + 0.64, 4.1, z + 0.38 * dz),
        V(tail.x * 0.56 + x * 0.44, 8.5, tail.z * 0.66 + z * 0.34),
        tail,
        terminal,
      ];
      const col = color(k % 2 ? '#f9c76e' : '#e7a54e', 1 + rnd(0.123));
      const radius = (t) => 0.374 + 0.083 * cos(t * 4.4) + 0.21 * Math.pow(t, 14),
        n = hi ? 41 : 25;
      const curve = pipe(auditory, path, radius, col, n, hi ? 9 : 6);
      const samples = curve.getSpacedPoints(n);
      afferents.push({
        id: 'A-' + String(j + 1).padStart(2, '0') + '-' + (k + 1),
        cell: rec.id,
        passage: Math.floor(j / 2) + 1,
        contact: surface.toArray(),
        points: samples.map((p, i) => [p.x, p.y, p.z, radius(i / n)]),
      });
      bind(auditory, rec, ...samples);
      bind(tipI, rec, terminal);
      ovoid(
        tipI,
        terminal,
        scl(I, 0.972 + rnd(0.083)),
        scl(zAxis, 1.024 + rnd(0.12)),
        scl(axisI, 1.48 + rnd(0.16)),
        '#ffcd6d',
        0,
        hi ? 14 : 10,
        hi ? 9 : 6,
      );
      const button = terminal.clone().addScaledVector(normal, -0.42);
      bean(tipI, button, 0.55, 0.49, 0.48, '#f9a248', 0, hi ? 9 : 6, hi ? 6 : 4);
      if (k === 1 || k === 3) {
        events.push({ curve, jitter: rand() * 0.37, rec });
        eventSites.push(rec);
      }
    }
  }
  somaI.forEach((c, i) => radialFan(i, c));
  // Type II example fibers cross near the floor. Their longitudinal branches
  // turn toward +z, the base in the local coordinate system.
  function outerContact(c, kind) {
    const medial = kind === 'medial',
      theta = PI + (medial ? 0.448 : -0.402);
    const a = c.profile[9],
      b = c.profile[10],
      w = medial ? 0.22 : 0.51;
    const surface = blend(a.p, b.p, w)
      .addScaledVector(blend(a.a, b.a, w), cos(theta))
      .addScaledVector(blend(a.b, b.b, w), sin(theta));
    const normal = scl(O, cos(theta))
      .addScaledVector(zAxis, sin(theta))
      .addScaledVector(c.axis, 0.28)
      .normalize();
    const p = add(surface, normal, medial ? 0.61 : 0.423);
    outerContacts.push({ cell: c.rec.id, kind, center: p.toArray(), contact: surface.toArray() });
    return p;
  }
  function outerBranch(row, group) {
    const cells = somaO[row].slice(group * 10, group * 10 + 10);
    const taps = cells.map((c) => outerContact(c, 'typeII'));
    const startZ = taps[0].z - 0.46,
      port = group ? 0 : -80;
    const a = cells[0].base,
      tx = a.x - 4.73,
      ty = a.y - 5.36;
    const z0 = startZ + 6.5 + row * 0.72;
    const begin = [
      V(-34, -12.72 - row * 0.51, port - 1.37),
      V(-18, -12.29 - row * 0.5, port - 0.31),
      V(-8.85, -5.85, port - 0.62 + row * 0.53),
      V(-8.58, 0.57, port - 0.42 + row * 0.64),
      V(1.8, 3.69 + row * 0.62, port - 1),
      V(14, 3.31 + row * 0.51, z0),
      V(45, 2.66 + row * 0.58, z0),
      V(67, 4.6 + row * 0.58, z0),
      V(tx - 4, ty - 3.41, startZ + 0.26),
      V(tx, ty, startZ),
    ];
    const trunk = taps.map((p, i) => V(tx + sin(0.7 * i) * 0.45, ty + cos(0.93 * i) * 0.39, p.z - 0.46));
    trunk[0] = begin.at(-1);
    pipe(osf, begin, 0.278, '#b2ce71', hi ? 69 : 47, hi ? 7 : 5);
    const spiral = pipe(osf, trunk, 0.33, '#bed773', hi ? 37 : 24, hi ? 7 : 5);
    for (let j = 0; j < cells.length; j++) {
      const { rec } = cells[j],
        tap = taps[j],
        origin = spiral.getPoint(j / (cells.length - 1));
      const path = [origin, add(origin, yAxis, 1.34), add(add(tap, xAxis, -1.21), yAxis, -0.38), tap];
      pipe(osf, path, 0.239, '#c1d87a', 11, 5, (t) => t);
      bean(osf, tap, 0.68, 0.77, 0.76, '#dddf8d', 1);
      bind(osf, rec, ...path);
    }
  }
  for (let r = 0; r < 3; r++) for (let j = 0; j < 2; j++) outerBranch(r, j);
  // Sparse medial olivocochlear branches reach the OHC bases. A separate
  // pair of longitudinal lateral branches neighbors the inner radial fibers.
  for (let j = 0; j < 6; j++) {
    const z = -72 + j * 27,
      h = holeZ(clamp(Math.floor((z + 90) / 10), 0, nI - 1));
    const source = [
      [-34, -13.11, h + 0.4],
      [-16, -11.94, h + 0.72],
      [-6.32, -5.1, h + 0.44],
      [-6.3, 0.38, h + 0.43],
      [0, 6.73, z + 1.7],
      [8, 11.31, z + 0.33],
      [26, 13.76, z],
    ];
    pipe(medial, source, 0.56, '#c786b9', hi ? 29 : 18, 7);
    for (let r = 0; r < 3; r++) {
      const target = outerContact(somaO[r][min(nO - 1, j * 3 + 2)], 'medial');
      const points = [
        source.at(-1),
        [35, 14.6 + r * 0.83, z + 0.61],
        [48, 15.37 + r * 0.72, z],
        [56, 15.24 + r * 0.8, z],
        [target.x - 6.25, target.y - 3.56, target.z - 0.22],
        target,
      ];
      pipe(medial, points, 0.394, '#d596c4', hi ? 26 : 15, 6, (t) => clamp((t - 0.65) / 0.35));
      bean(medial, target, 0.997, 1.27, 1.14, '#e8a4cb', 1, hi ? 12 : 8, hi ? 7 : 5);
    }
  }
  for (let r = 0; r < 2; r++) {
    const x = -5.41 + 2.18 * r,
      y = 10.44 + r * 0.48;
    const points = Array.from({ length: 24 }, (_, i) => [
      x + 0.56 * sin(1.47 * i),
      y + cos(0.92 * i) * 0.58,
      from + (180 * i) / 23,
    ]);
    const spiral = pipe(medial, points, 0.342, '#cf82b1', hi ? 62 : 37, hi ? 7 : 5);
    for (let i = 0; i < nI; i++) {
      const z = somaI[i].z;
      bean(medial, spiral.getPointAt((z + rnd(2.4) - from) / 180), 0.73, 0.82, 1.31, '#eab1d3');
    }
  }
  const markerMat = new T.MeshStandardMaterial({
    color: '#fff9db',
    emissive: '#ffcc62',
    emissiveIntensity: 0.85,
    roughness: 0.45,
  });
  const markers = new T.InstancedMesh(new T.SphereGeometry(1, 10, 6), markerMat, events.length);
  markers.userData.transient = true;
  markers.name = 'Activity cue • toward the modiolus';
  markers.userData.layer = 'afferent';
  markers.frustumCulled = false;
  // Markers are parked inside boutons at rest to keep static geometry simple.
  const resetMarker = (obj, i) =>
    markers.setMatrixAt(i, new T.Matrix4().makeScale(0.085, 0.085, 0.085).setPosition(obj.curve.getPoint(1)));
  events.forEach(resetMarker);
  block.add(markers);
  assigned.set(markers, eventSites);
  const membranes = [
    hairI,
    hairO,
    hairCapsI,
    hairCapsO,
    intI,
    intO,
    foil,
    pillar,
    pillarLine,
    deiters,
    dcPhalanx,
    extras,
    hensen,
    base,
    radial,
    tectorial,
    tFib,
    auditory,
    tipI,
    osf,
    medial,
  ];
  const drawn = membranes.map((b) => flush(b, { side: T.DoubleSide }));
  const boutons = drawn[membranes.indexOf(tipI)];
  // Direction cues. Block rotation enlarges BM excursion, bundle shear is
  // about the reticular plane, and each outer-cell cup follows its receptor.
  const matBase = new T.Matrix4()
    .makeTranslation(plate.x, plate.y, 0)
    .multiply(new T.Matrix4().makeRotationZ(zang));
  const back = matBase.clone().invert(),
    shear = new T.Matrix4();
  crowns.matrixAutoUpdate = false;
  let prev = NaN;
  function step(t, state = {}) {
    const d = state.active === false ? 0 : clamp(state.drive ?? state.level ?? 0);
    const phase = state.phase ?? t * PI * 2.2;
    const trial = state.trial;
    const wave = trial ? trial.bm : d * sin(phase),
      tw = (trial ? trial.bundle : wave) * 0.177;
    block.rotation.z = wave * 0.021;
    shear.set(1, tw, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    crowns.matrix.copy(matBase).multiply(shear).multiply(back);
    crowns.matrixWorldNeedsUpdate = true;
    tm.position.copy(U).multiplyScalar(tw * 4.12);
    const amp = -1.08 * wave * (trial ? trial.ohc : 1);
    if (prev !== amp)
      for (const [mesh, orig, weights] of motion) {
        const attr = mesh.geometry.attributes.position;
        for (let k = 0, j = 0; k < weights.length; k++, j += 3) {
          const w = amp * weights[k];
          attr.array[j] = orig[j] + axisO.x * w;
          attr.array[j + 1] = orig[j + 1] + axisO.y * w;
          attr.array[j + 2] = orig[j + 2] + axisO.z * w;
        }
        attr.needsUpdate = true;
      }
    prev = amp;
    boutons.material.emissive.set('#ed8133');
    boutons.material.emissiveIntensity = (trial ? trial.release : max(0, d * sin(phase - 0.7))) * 0.61;
    // This reference block has illustrative contacts, not an indexed nerve
    // group. Suppress its periodic direction markers during a recorded trial.
    markers.count = trial ? 0 : events.length;
    if (trial) return;
    events.forEach((obj, i) => {
      const q = phase / (2 * PI) - 0.181 - obj.jitter,
        u = q - Math.floor(q);
      if (d < 0.02 || u > 0.68) {
        resetMarker(obj, i);
        return;
      }
      const p = obj.curve.getPointAt(1 - u / 0.68),
        r = 0.085 + 1.29 * sqrt(d) * min(1, u * 16, (0.68 - u) * 18);
      markers.setMatrixAt(i, new T.Matrix4().makeScale(r, r, r).setPosition(p));
    });
    markers.instanceMatrix.needsUpdate = true;
  }
  function hit(mesh, instanceId, point) {
    let rec = assigned.get(mesh)?.[instanceId];
    if (!rec && sites.has(mesh) && point) {
      const p = mesh.worldToLocal(point.clone()),
        segment = new T.Line3(),
        tmp = V();
      let d = Infinity;
      for (const site of sites.get(mesh)) {
        const { trace } = site;
        for (let i = 0; i < trace.length; i++) {
          if (i === 0) tmp.copy(trace[i]);
          else {
            segment.set(trace[i - 1], trace[i]);
            segment.closestPointToPoint(p, true, tmp);
          }
          const d2 = p.distanceToSquared(tmp);
          if (d2 < d) {
            d = d2;
            rec = site.rec;
          }
        }
      }
      if (mesh.userData.layer === 'spiral' && d > 1.8 ** 2) return null;
    }
    if (!rec) return null;
    const row = rec.layer === 'ohc' || rec.layer === 'deiters' ? ' · row ' + dKey[rec.row - 1] : '';
    const nm = rec.kind + row + ' · ' + rec.id;
    const contact =
      mesh.userData.layer === 'afferent'
        ? 'Type I ending associated with this receptor. '
        : mesh.userData.layer === 'spiral'
          ? 'Type II branch near this receptor. '
          : '';
    const tail = rec.stereocilia
      ? ' It carries ' +
        rec.stereocilia +
        ' modeled stereocilia in three ranks.' +
        (rec.endings_I ? ' Eight endings are shown.' : '')
      : '';
    const at = point
      ? point.toArray()
      : blend(records.get(rec.id).base, records.get(rec.id).tip, 0.5).toArray();
    return {
      name: nm,
      info: contact + 'Modeled axis span ' + rec.length_um.toFixed(1) + ' μm.' + tail,
      color: catalog[rec.layer].color,
      at,
    };
  }
  const A = (p) => p.toArray();
  const pins = [
    ['tm', 'Tectorial membrane', A(frontTM(-17, 0.67)), 'left'],
    ['ihc', 'Inner hair cell', A(blend(somaI.at(-1).top, somaI.at(-1).base, 0.37)), 'left'],
    ['afferent', 'Type I fibers', [-19, -8.4, 81], 'left'],
    ['pillar', 'Inner pillar', [10.78, 22.61, 87], 'left'],
    ['efferent', 'Tunnel crossing', [41, 15.28, 63], 'left'],
    ['cilia', 'Stereocilia', A(rl(sO(0) + 1, 3.01, 48)), 'right'],
    ['rl', 'Reticular lamina', A(rl(37.12, -0.08, 68)), 'right'],
    ['ohc', 'Outer hair cells', A(blend(somaO[2].at(-1).top, somaO[2].at(-1).base, 0.46)), 'right'],
    ['deiters', 'Deiters cell', [95, 11, 85], 'right'],
    ['spiral', 'Outer spiral fiber', [81.8, 15.3, 85], 'right'],
    ['border', 'Hensen cells', [116, 31, 84], 'right'],
    ['bm', 'Basilar membrane', [114, -1.07, 89.8], 'right'],
  ].map(([id, label, at, side]) => ({ id, label, at, side }));
  const views = [
    { name: 'Cutaway', target: [54.5, 31, 0], dir: [-0.47, 0.441, 1], span: 209 },
    { name: 'Radial section', target: [55, 31, 41], dir: [-0.008, 0.008, 1], span: 153 },
    { name: 'Cell rows', target: [48, 37, 2], dir: [-0.057, 1, 0.39], span: 242, hide: ['tm'] },
    {
      name: 'Hair bundles',
      target: A(rl(32.75, 1.8, 50.4)),
      dir: [-0.42, 0.49, 0.781],
      span: 17.8,
      hide: ['tm'],
    },
    {
      name: 'Nerve endings',
      target: [4, 21.6, 78],
      dir: [-0.83, 0.086, 1],
      span: 77,
      hide: ['border', 'tm', 'pillar', 'efferent'],
    },
  ];
  const measures = {
    bandHz: [500, 1000],
    length: 180,
    pillarFootSpan: width,
    pillarMeeting: A(H),
    angleIPC: 64.5,
    angleOPC: 36.1,
    angleRL: 20,
    membraneThickness: 1.4,
    innerRanks: cRank,
    outerRanks: oRank,
    links: links.length,
    afferents: nI * 8,
  };
  step(0, { active: false });
  root.updateMatrixWorld(true);
  return { root, layers, pins, views, unit: 'µm', step, hit, cells, afferents, outerContacts, measures };
}
