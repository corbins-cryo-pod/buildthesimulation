import * as THREE from 'three';
import { CochleaPlace, CochleaAudio } from '../science/index.js';
import { CochleaGeo } from './tools.js';

/* Sectioned human cochlea. A reconstruction from group means with schematic soft tissues.
   Layers are separable. See notes/spiral.md for coordinates and interpretation. */
export default function spiral(opts = {}) {
  const T = THREE,
    P = CochleaPlace,
    { studio, rand, sample, bezier, mix3, C, V } = CochleaGeo,
    { sin, cos, pow, PI, exp } = Math,
    { TAU, mix, clamp, angle, base, sg, baseAt } = P;
  const print = opts.detail === 'print',
    root = new T.Group(),
    rng = rand(557),
    N = print ? 1450 : 700;
  root.name = 'Cochlea · open spiral';
  const layers = [
    {
      id: 'shell',
      name: 'Opened bony canal',
      color: '#dfceb3',
      info: 'The wall of the bony labyrinth surrounds the spiral. Its roof is cut away here to expose the partition. The pale cut margins, ridges and hook contour are reconstructed.',
    },
    {
      id: 'vest',
      name: 'Vestibular scala',
      color: '#81bcd0',
      info: 'Perilymph above Reissner’s membrane communicates with the vestibule at the base and the lower scala through the helicotrema at the apex. The blue roof can be lifted away.',
      on: false,
    },
    {
      id: 'tymp',
      name: 'Tympanic scala',
      color: '#438c9a',
      info: 'The lower perilymph compartment ends at the round window. The blue-green lining marks the floor of this space.',
    },
    {
      id: 'duct',
      name: 'Cochlear duct',
      color: '#71cbb8',
      info: 'The cochlear duct, or scala media, contains potassium-rich endolymph. Its triangular roof is Reissner’s membrane. Turn on the vestibular scala to see what lies above it.',
    },
    {
      id: 'vascular',
      name: 'Stria vascularis',
      color: '#d77765',
      info: 'This vascular epithelium helps maintain endolymph composition and the endocochlear potential. The branching vessels illustrate its location along the lateral wall.',
    },
    {
      id: 'lamina',
      name: 'Osseous spiral lamina',
      color: '#d8bc91',
      info: 'A bony shelf projects from the modiolus. Peripheral nerve processes pass through it toward the hair cells. A portion has been removed to show their course.',
    },
    {
      id: 'bm',
      name: 'Basilar membrane',
      color: '#7ed5c6',
      info: 'The partition supports the organ of Corti. High frequencies peak close to the base, low frequencies farther along the curve. Motion is enlarged. The membrane width is schematic.',
    },
    {
      id: 'oc',
      name: 'Organ of Corti',
      color: '#ffbe66',
      info: 'A continuous sensory ribbon follows the membrane. The warm trace represents the receptor rows together. Open the population view to see individual cells.',
    },
    {
      id: 'fibers',
      name: 'Radial fibers',
      color: '#f2c66e',
      info: 'Each drawn strand represents a bundle of peripheral processes. They fan out from the shorter ganglion to reach the sensory epithelium. The apical paths take an oblique course.',
    },
    {
      id: 'sg',
      name: 'Spiral ganglion',
      color: '#f8ad57',
      info: 'The cell bodies of primary auditory neurons are grouped in Rosenthal’s canal. Their position differs from that of the hair cells they serve.',
    },
    {
      id: 'nerve',
      name: 'Cochlear nerve',
      color: '#edcf91',
      info: 'Central axons gather near the core and leave through the internal acoustic meatus toward the brainstem. The trunk direction and grouping are illustrative.',
    },
    {
      id: 'windows',
      name: 'Basal windows',
      color: '#cbb7a2',
      info: 'The stapes acts at the oval window of the vestibule. The round window at the scala tympani is compliant. Their locations here are schematic landmarks.',
    },
  ];
  const { mesh, inst, put, surface, lines } = studio(root, layers);
  function frame(p) {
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
  const F = sample(N, frame),
    shellWall = (p, v, i) => F[i].edge(mix(-PI - 0.18, 0.2, v), 0.078, 0.078);
  // Fine color structure on the bone and mouth of the spiral.
  function bone(p, v, i, j) {
    let s = sin(v * PI),
      q =
        0.77 +
        0.2 * s +
        0.045 * sin(63 * v + 7 * p) +
        0.026 * sin(p * 250 + 3 * v) +
        0.015 * sin(p * 1231 + v * 21) +
        0.018 * (rng() - 0.5);
    return C('#efe1c8')
      .lerp(C('#cfa884'), 0.23 + 0.15 * sin(p * 133 + v * 9))
      .multiplyScalar(q);
  }
  surface('shell', 'Cortical shell • partial turn roof', N, print ? 48 : 26, shellWall, bone, {
    roughness: 0.74,
  });
  surface(
    'tymp',
    'Scala tympani • lower lining',
    N,
    26,
    (p, v, i) => F[i].edge(mix(-PI - 0.19, 0.2, v)),
    (p, v) =>
      C('#245061')
        .lerp(C('#70b6b8'), 0.15 + 0.68 * Math.sin(v * PI) ** 1.4)
        .multiplyScalar(0.88 + 0.07 * sin(v * 23 + p * 22)),
    { roughness: 0.35 },
  );
  for (const a of [-PI - 0.18, 0.2])
    surface(
      'shell',
      'Cut lip',
      N,
      3,
      (p, v, i) => F[i].edge(a, 0.079 * v, 0.079 * v),
      (p, v) => C('#ffedcf').multiplyScalar(0.88 + 0.11 * v + 0.035 * cos(480 * p)),
    );
  // A sloping open dissection leaves peaks of the bony roof intact.
  const enclosure = (p) =>
    0.015 +
    2.65 * exp(-((p / 0.046) ** 2)) +
    0.82 * exp(-(((p - 0.241) / 0.09) ** 2)) +
    0.67 * exp(-(((p - 0.736) / 0.058) ** 2)) +
    1.45 * exp(-(((p - 0.995) / 0.033) ** 2));
  const upEdge = (p, v, i, off) => F[i].edge(0.2 + v * enclosure(p), off, off);
  surface('shell', 'Sloped canal roof • outer cortex', N, 14, (p, v, i) => upEdge(p, v, i, 0.078), bone);
  surface(
    'shell',
    'Sloped canal roof • lumen',
    N,
    14,
    (p, v, i) => upEdge(p, v, i, 0),
    (p, v) => C('#427786').lerp(C('#8eb9ae'), v * 0.5),
  );
  surface(
    'shell',
    'Roof • cut face',
    N,
    3,
    (p, v, i) => upEdge(p, 1, i, 0.079 * v),
    (p, v) => C('#ffedcf').multiplyScalar(0.9 + 0.1 * v + 0.04 * sin(460 * p)),
  );
  const roof = surface(
    'vest',
    'Scala vestibuli • removable roof',
    N,
    22,
    (p, v, i) => F[i].edge(mix(0.2, PI - 0.18, v), 0.018, 0.018),
    (p, v) => C('#85ccdc').lerp(C('#47738e'), 0.4 + 0.35 * cos(v * 2 * PI)),
    { transparent: true, opacity: 0.35, roughness: 0.23, depthWrite: false },
  );
  roof.renderOrder = 4;
  const margins = lines('shell', 'Bony shell • rolled cut margins', 9),
    stria = lines('vascular', 'Strial vessels', 6, { roughness: 0.39 });
  margins.add(
    F.map((f, i) => upEdge(f.p, 1, i, 0.065)),
    '#f6d8ac',
    (p) => 0.024 - 0.008 * p,
  );
  for (const a of [-PI - 0.18]) {
    margins.add(
      F.map((f) => f.edge(a, 0.065, 0.065)),
      '#ffe8c6',
      (p) => 0.028 - 0.014 * p,
    );
    margins.add(
      F.map((f) => f.edge(a, 0.008, 0.008)),
      '#e6b98b',
      (p) => 0.014 - 0.008 * p,
    );
  }
  for (const f of [F[0], F[N]])
    margins.add(
      sample(42, (t) => f.edge(mix(-PI - 0.18, 0.2, t), 0.038, 0.038)),
      '#f9dfb9',
      0.041,
    );
  margins.done();
  surface(
    'vascular',
    'Stria vascularis • lateral wall',
    N,
    7,
    (p, v, i) => {
      let f = F[i];
      return f.edge(0.023 + v * 0.43, -0.044, -0.044);
    },
    (p, v) => C('#ad5149').lerp(C('#f69074'), 0.5 + 0.3 * cos(v * 13 + p * 75)),
  );
  for (let i = 0; i < 6; i++) {
    let rot = rng() * 6;
    stria.add(
      F.map((f, j) =>
        f.edge(
          0.05 + i * 0.068 + 0.031 * sin((j / N) * 125 + rot) + 0.015 * sin((j / N) * 313 + rot),
          -0.058,
          -0.038,
        ),
      ),
      i === 3 ? '#963e3c' : i % 2 ? '#f8a58a' : '#b54744',
      (p) => (i === 3 ? 0.019 : 0.012) * (1 - 0.5 * p),
    );
  }
  for (let i = 0; i < 133; i++) {
    let p = (i + rng() * 0.6) / 135,
      dd = (rng() - 0.4) * 0.009;
    stria.add(
      sample(6, (t) => frame(clamp(p + t * dd)).edge(0.05 + t * 0.32 + 0.024 * sin(11 * t), -0.071, -0.065)),
      '#f79580',
      0.006,
    );
  }
  stria.done();
  const reiss = surface(
    'duct',
    'Reissner membrane',
    N,
    5,
    (p, v, i) => {
      const f = F[i];
      return f.point(mix(-0.19, f.v - 0.096, v), 0.055 + v * 0.39 * f.top);
    },
    (p, v) => C('#75b8b7').lerp(C('#80eabf'), 0.68 * v),
    { transparent: true, opacity: 0.24, depthWrite: false, roughness: 0.26 },
  );
  reiss.renderOrder = 3;
  surface(
    'duct',
    'Spiral ligament',
    N,
    6,
    (p, v, i) => {
      const f = F[i];
      return f.point(mix(f.width / 2, f.v - 0.046, v), -0.018 - 0.027 * sin(PI * v));
    },
    (p, v) => C('#2b746f').lerp(C('#70b6a4'), v * 0.78),
  );
  surface(
    'lamina',
    'Spiral lamina • medial wall',
    N,
    9,
    (p, v, i) => {
      let f = F[i];
      return f.point(-mix(0.5 * f.u, f.u + 0.045, v), -0.08 - 0.095 * (1 - v));
    },
    (p, v) => C('#987c5e').lerp(C('#edd3a9'), v * 0.85 + 0.05 * sin(p * 861)),
  );
  const bmm = surface(
    'bm',
    'Basilar membrane • exaggerated motion',
    N,
    9,
    (p, v, i) => {
      let f = F[i];
      return f.point((v - 0.5) * f.width, 0.012 * sin(v * PI));
    },
    (p, v) => C('#3e9b9d').lerp(C('#a2ead7'), 0.55 * sin(v * PI)),
  );
  const organ = lines('oc', 'Hair cell rows • grouped', 9, { roughness: 0.45 });
  for (let k = 0; k < 3; k++)
    organ.add(
      F.map((f) => f.point(f.width * (k * 0.17 - 0.23), 0.048 + 0.008 * k)),
      k === 0 ? '#ffbd58' : k === 1 ? '#efa464' : '#e97c5f',
      (p) => 0.025 + 0.006 * p,
    );
  const om = organ.done();
  const lam = lines('lamina', 'Medial shelf • cut flanges', 8);
  lam.add(
    F.map((f) => f.point(-0.5 * f.u, -0.17)),
    '#deb884',
    (p) => 0.042 - 0.02 * p,
  );
  lam.add(
    F.map((f) => f.point(-f.width * 0.54, -0.026)),
    '#d4ae7e',
    0.025,
  );
  lam.done();
  const ribs = lines('fibers', 'Peripheral process fascicles', print ? 7 : 5);
  function fan(p, dv = 0) {
    const f = frame(p),
      a = sg(p),
      b = f.point(-f.width * 0.21, 0.036 + dv),
      st = f.point(-f.u * 0.58, -0.06 + dv),
      e = f.point(-f.width * 0.6, -0.016);
    let v = mix3(a, st, 0.62);
    v[1] = mix(a[1], b[1], 0.76) + dv;
    return bezier(13, a, v, e, b);
  }
  const nr = print ? 1110 : 490;
  for (let j = 0; j < nr; j++) {
    let p = (j + 0.25 + rng() * 0.5) / nr;
    ribs.add(
      fan(p, 0.013 * (rng() - 0.5)),
      C('#e2a75e').lerp(C('#ffe4a1'), rng()),
      (t) => 0.012 * (1 - 0.36 * t),
    );
  }
  ribs.done();
  const gang = lines('sg', 'Rosenthal canal • neuronal band', 12);
  gang.add(
    sample(380, (p) => sg(p)),
    '#bb7641',
    (p) => 0.118 + 0.016 * sin(17 * p),
  );
  gang.done();
  const bodies = inst(new T.IcosahedronGeometry(1, 0), 'sg', 'Spiral ganglion • cell groups', 2150);
  for (let i = 0; i < bodies.count; i++) {
    const p = (i + 0.5) / bodies.count,
      a = P.ganglionA(angle(p)) * P.rad,
      rot = TAU * i * 0.618034 + 0.15 * rng(),
      f = sg(p),
      q = 0.116 + 0.034 * rng();
    let b = [f[0] - cos(a) * q * cos(rot), f[1] + sin(rot) * q, f[2] - sin(a) * q * cos(rot)];
    put(bodies, i, b, [0.04, 0.046, 0.04], C('#d8934c').lerp(C('#ffdd87'), rng()));
  }
  const trunk = lines('nerve', 'Cochlear nerve • convergent axons', print ? 9 : 6, { roughness: 0.55 });
  function axon(p, rot, rr) {
    const a = sg(p),
      k = cos(rot) * rr,
      l = sin(rot) * rr,
      y = a[1],
      b = [0.87 + 0.49 * k, -1.68, 0.62 + 0.49 * l];
    const mid = mix3(a, [0.85 + 0.38 * k, y - 0.075, 0.68 + 0.38 * l], 0.75);
    mid[1] -= 0.08;
    const start = bezier(14, a, mid, [0.89 + 0.36 * k, mix(y, -1.7, 0.45), 0.7 + 0.36 * l], b);
    let tail = bezier(
      15,
      b,
      [0.85 + 0.62 * k, -2.78, 0.68 + 0.49 * l],
      [1.49 + 0.6 * k, -3.1, 0.54 + 0.48 * l],
      [2.28 + 0.33 * k, -3.6 + 0.55 * k, 0.52 + 0.54 * l],
    );
    return start.concat(tail.slice(1));
  }
  for (let k = 0; k < (print ? 405 : 188); k++) {
    let p = (k + rng()) / (print ? 405 : 188),
      r = Math.sqrt(rng()),
      a = TAU * (0.6 * p + 0.6 * rng());
    trunk.add(
      axon(p, a, r),
      C('#c89055').lerp(C('#ffe4a1'), rng()),
      (t) => (print ? 0.024 : 0.035) * (0.72 + 0.74 * t),
    );
  }
  trunk.done();
  // Basal window rims and compliant faces, with their normal along the canal.
  const windowRim = lines('windows', 'Window annuli', 12);
  const w = F[0],
    at = (ov, t, r = 1) =>
      w.point(
        -0.44 + (ov ? 0.73 : 0.58) * r * cos(t),
        ov ? 0.49 + 0.32 * r * sin(t) : -0.4 + 0.34 * r * sin(t),
        ov ? -0.232 : -0.258,
      );
  function sill(ov, t) {
    const dx = cos(t),
      dy = sin(t),
      side = ov ? 1 : -1;
    if (dy * side >= 0) return w.edge(t, 0.058, 0.058);
    const q = (dx + 1) * 0.5;
    return w.point(
      mix(-w.u - 0.06, w.v + 0.06, q),
      0.028 * (2 * q - 1),
      -0.15 * (1 - Math.abs(2 * q - 1) ** 5),
    );
  }
  for (const ov of [false, true]) {
    surface(
      'windows',
      ov ? 'Vestibular lip' : 'Round window niche',
      100,
      8,
      (p, v) => {
        let z = mix3(at(ov, p * TAU), sill(ov, p * TAU), v);
        return z.map((x, k) => x + w.tangent[k] * (-0.032 * sin(v * PI) + 0.011 * sin(p * 11 + v * 6)));
      },
      (p, v) => C('#a4775a').lerp(C('#ecd6b7'), 0.16 + 0.7 * v + 0.1 * cos(p * 17)),
    );
  }
  for (const ov of [false, true]) {
    windowRim.add(
      sample(60, (t) => at(ov, t * TAU)),
      ov ? '#c6ac8e' : '#e2c4a3',
      0.06,
    );
    surface(
      'windows',
      ov ? 'Oval window • vestibular entrance' : 'Round window membrane',
      52,
      9,
      (p, v) => at(ov, TAU * p, 0.007 + 0.985 * v),
      (p, v) => C(ov ? '#e4ceaa' : '#56878c').lerp(C(ov ? '#b59274' : '#376372'), v),
      { roughness: 0.36 },
    );
  }
  windowRim.done();
  const bm = bmm.geometry.attributes,
    oc = om.geometry.attributes,
    restB = bm.position.array.slice(),
    restO = oc.position.array.slice(),
    cb = bm.color.array.slice(),
    co = oc.color.array.slice();
  const cue = mesh(new T.SphereGeometry(0.093, 24, 14), 'oc', 'Selected characteristic place', '#fff4af', {
    emissive: 0xffb151,
    emissiveIntensity: 0.6,
  });
  cue.userData.guide = true;
  const ring = mesh(new T.TorusGeometry(0.225, 0.011, 8, 54), 'oc', 'Frequency cursor', '#fff1ae', {
    emissive: 0xffbb3f,
    emissiveIntensity: 0.4,
  });
  ring.userData.guide = true;
  // Optional audio data is drawn as an overlay, in a separate scale.
  let bars = null,
    caps = null,
    places = [],
    centers;
  if (opts.bank) {
    layers.push({
      id: 'audio',
      name: 'Filter responses',
      color: '#ffe698',
      info: 'These 128 posts track the local sound. Their height gives the relative level over a 55 dB range. They do not represent cell size or displacement.',
    });
    centers = CochleaAudio.cf;
    places = Array.from(centers, (f) => base(P.place(f)).point(0, 0.18));
    bars = inst(
      new T.CylinderGeometry(0.028, 0.043, 1, 10),
      'audio',
      'Frequency channels',
      centers.length,
      0xffffff,
      { roughness: 0.42 },
    );
    caps = inst(new T.SphereGeometry(0.05, 10, 7), 'audio', 'Channel tips', centers.length);
    for (let o of [bars, caps]) {
      o.userData.guide = true;
      o.userData.pickAudio = true;
      o.frustumCulled = false;
    }
  }
  const energy = new Float32Array(N + 1),
    lag = new Float32Array(N + 1),
    disp = new Float32Array(N + 1);
  let last = NaN,
    bwLast = 0,
    oldWave;
  function step(t, state) {
    const { hz, level, phase, active } = state,
      bw = state.bw || 1,
      focus = state.wave ? state.wave.x : P.place(hz);
    if (last !== hz || bw !== bwLast || oldWave !== state.wave) {
      last = hz;
      bwLast = bw;
      oldWave = state.wave;
      for (let j = 0; j <= N; j++) {
        const f = P.freq(j / N);
        energy[j] = P.gain(hz, f, bw);
        lag[j] = P.phaseLag(hz, f, bw);
      }
      if (state.wave) {
        const v = state.wave;
        for (let j = 0; j <= N; j++) {
          const t = (j / N) * v.N,
            k = Math.min(v.N - 1, Math.floor(t));
          let a = mix(v.vr[k], v.vr[k + 1], t - k),
            b = mix(v.vi[k], v.vi[k + 1], t - k);
          energy[j] = Math.hypot(a, b) / v.top;
          lag[j] = Math.PI - Math.atan2(b, a);
        }
      }
      const pt = base(focus);
      cue.position.set(...pt.point(0, 0.11));
      ring.position.set(...pt.point(0, 0.11));
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V(pt.tangent));
    }
    if (bars && state.bands) {
      const cyan = C('#238b99'),
        orange = C('#ed6a31'),
        gold = C('#fff5a0');
      const q = state.bands;
      for (let k = 0; k < q.length; k++) {
        let a = q[k],
          pt = places[k],
          h = 0.014 + 1.46 * a * a,
          rad = 0.6 + 0.45 * a;
        const c = (
          a < 0.65 ? cyan.clone().lerp(orange, (a / 0.65) ** 2) : orange.clone().lerp(gold, (a - 0.65) / 0.35)
        ).multiplyScalar(1.3);
        put(bars, k, [pt[0], pt[1] + 0.5 * h, pt[2]], [rad, h, rad], c);
        put(caps, k, [pt[0], pt[1] + h, pt[2]], [rad, rad, rad], a > 0.6 ? c.clone().multiplyScalar(2) : c);
      }
      for (let o of [bars, caps]) {
        o.instanceMatrix.needsUpdate = true;
        o.instanceColor.needsUpdate = true;
        o.boundingSphere = null;
      }
      for (let j = 0; j <= N; j++) {
        let x = ((j / N - CochleaAudio.minP) / (CochleaAudio.maxP - CochleaAudio.minP)) * (q.length - 1),
          i = Math.floor(x);
        energy[j] = i < 0 || i >= q.length - 1 ? 0 : mix(q[i], q[i + 1], x - i);
      }
    }
    let peak = 0;
    for (let j = 0; j <= N; j++) {
      const u = j / N,
        go = active ? level * energy[j] : 0,
        e = state.bands ? 0 : 0.135 * go * sin(phase - lag[j]);
      disp[j] = e;
      peak = Math.max(peak, go);
      for (let k = 0; k < 10; k++) {
        let id = 3 * (j * 10 + k);
        bm.position.array[id + 1] = restB[id + 1] + e * sin((k * PI) / 9);
        bm.color.array[id] = mix(cb[id], 1, go);
        bm.color.array[id + 1] = mix(cb[id + 1], 0.76, go);
        bm.color.array[id + 2] = mix(cb[id + 2], 0.09, go);
      }
      for (let k = 0; k < 3; k++)
        for (let h = 0; h < 9; h++) {
          let id = 3 * ((k * (N + 1) + j) * 9 + h);
          oc.position.array[id + 1] = restO[id + 1] + e;
          oc.color.array[id] = mix(co[id], 1, go);
          oc.color.array[id + 1] = mix(co[id + 1], 1, go);
          oc.color.array[id + 2] = mix(co[id + 2], 0.66, go);
        }
    }
    cue.position.y = ring.position.y = base(focus).xyz[1] + 0.11 + disp[Math.round(focus * N)];
    ring.scale.setScalar(1 + 0.12 * sin(phase) * peak);
    bm.position.needsUpdate = bm.color.needsUpdate = oc.position.needsUpdate = oc.color.needsUpdate = true;
  }
  step(0, { hz: 1000, level: 0.7, phase: 0, active: false });
  const pin = (id, label, at, side) => ({ id, label, at, side });
  const pins = [
    pin('windows', 'Round window', at(false, 0, 0), 'left'),
    pin('bm', 'Basal turn', frame(0.18).xyz, 'left'),
    pin('oc', 'Apical turn', frame(0.979).point(0, 0.04), 'right'),
    pin('vascular', 'Stria vascularis', frame(0.48).edge(0.31), 'right'),
    pin('nerve', 'Cochlear nerve', [1.41, -3.02, 0.55], 'right'),
    pin('sg', 'Spiral ganglion', sg(0.67), 'left'),
    pin('fibers', 'Radial fibers', fan(0.51)[6], 'right'),
    pin('duct', 'Cochlear duct', frame(0.27).point(0.17, 0.26), 'right'),
    pin('tymp', 'Scala tympani', frame(0.12).point(-0.38, -0.76), 'left'),
    pin('vest', 'Scala vestibuli', frame(0.37).edge(1.62), 'right'),
    pin('lamina', 'Osseous lamina', frame(0.21).point(-1.05, -0.12), 'left'),
    pin('shell', 'Bony wall', frame(0.075).edge(0.2), 'left'),
  ];
  const views = [
    { name: 'Cutaway', target: [-0.14, -0.8, 0.0], dir: [-0.015, 0.8, 1], span: 9.38 },
    {
      name: 'From above',
      target: [-0.24, 0.0, -0.12],
      dir: [-0.02, 1, 0.026],
      span: 9.35,
      hide: ['nerve', 'vest'],
    },
    {
      name: 'Nerve',
      target: [0.05, -0.35, 0.1],
      dir: [0.22, 0.68, 1],
      span: 8.68,
      hide: ['shell', 'vest', 'tymp', 'lamina', 'duct', 'vascular', 'windows'],
    },
    { name: 'Windows', target: [-2.37, -1.57, 2.59], dir: [0.18, 0.27, 1], span: 3.65 },
    { name: 'Roof', target: [0, -0.06, 0.0], dir: [0.47, 0.58, 1], span: 9.0, show: ['vest'] },
  ];
  function hit(mesh, id, point) {
    if (mesh.userData.pickAudio && id != null) {
      const f = centers[id];
      return {
        name: 'Filter ' + (id + 1),
        hz: f,
        channel: id,
        info:
          f.toFixed(1) +
          ' Hz · ' +
          (P.place(f) * P.L).toFixed(2) +
          ' mm from the base. Height follows this filter’s response.',
      };
    }
    if (!['bm', 'oc', 'fibers', 'vascular', 'duct'].includes(mesh.userData.layer)) return null;
    let best = Infinity,
      p = 0;
    F.forEach((f, i) => {
      let d = point.distanceToSquared(V(f.xyz));
      if (d < best) {
        best = d;
        p = i / N;
      }
    });
    return {
      name: 'Membrane site',
      hz: P.freq(p),
      color: '#ffbf72',
      at: base(p).xyz,
      info: (p * P.L).toFixed(2) + ' mm from the basal end. Nearest modeled centerline station.',
    };
  }
  return { root, views, layers, pins, step, unit: 'mm', hit, frame, fan, axon, placeAt: base };
}
