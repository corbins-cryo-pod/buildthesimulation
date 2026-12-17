import * as THREE from 'three';
import { implant } from '../science/index.js';

/* Unwrapped three-contact coupon and passive probe array.
   Requires vendor/three.min.js and science/implant.js. */
export default function stimulus(opts = {}) {
  const T = THREE;
  const result = implant(opts),
    { fibers, mid, target, params } = result;
  const gap = params.gap,
    layered = params.medium === 'layered';
  const root = new T.Group();
  root.name = 'Cochlear implant · unwrapped experiment';
  const V = (x, y, z) => new T.Vector3(x, y, z),
    PI = Math.PI;
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const color = (c) => new T.Color(c);
  const layers = [],
    pins = [];
  const addLayer = (id, name, tint, info, label, at, side = 'left', on = true) => {
    layers.push({ id, name, color: tint, on, info });
    pins.push({ id, label, at, side });
  };
  const weight = result.contacts[0].weight;
  addLayer(
    'carrier',
    'Array carrier',
    '#7c9c99',
    'The rounded cutaway identifies the contact plane. The calculation extends this insulating plane to infinity. The drawn carrier and conductor tracks are schematic.',
    'Array carrier',
    [1.52, -0.09, 0.28],
    'right',
  );
  addLayer(
    'source',
    'Center contact',
    '#ffb267',
    'A 0.4 mm disk withdraws current during the first phase. After an 8 µs gap the signed current reverses. The disks impose uniform current density.',
    'Center disk',
    [0, 0, 0.12],
  );
  addLayer(
    'returns',
    weight ? 'Flanking returns' : 'Inactive flanks',
    '#72dfc6',
    weight
      ? 'Each adjacent disk carries ' +
          Math.round(weight * 100) +
          '% of the return current.' +
          (weight < 0.5 ? ' The remaining half returns remotely.' : ' The full return is local.')
      : 'Both side disks remain inactive in monopolar mode. An ideal return at infinity completes the current path.',
    'Side disk',
    [0.8, 0, 0.05],
    'right',
  );
  addLayer(
    'target',
    'Central probe',
    '#ffca6d',
    'The gold end rings identify the central cable. Fiber colors show positive and negative membrane changes relative to the central peak in this run. Fiber thickness is exaggerated.',
    'Central cable',
    [0, gap, 1.56],
  );
  addLayer(
    'neighbor',
    'Adjacent probe',
    '#88e4d6',
    'Mint rings mark the cable 100 µm away. This interval is a sampling choice. Real fibers can be much closer and differ in shape and response.',
    '100 µm offset',
    [0.1, gap, -1.56],
    'right',
  );
  addLayer(
    'others',
    'Other probes',
    '#98afb7',
    'The 39 additional parallel cables have identical, passive properties. Their spacing samples the lateral response. All 41 fibers remain in the calculation even if hidden.',
    'Passive cables',
    [-1.5, gap, 0.82],
  );
  addLayer(
    'relief',
    'Voltage relief',
    '#68baf0',
    'The sheet shows extracellular voltage sampled at the cable plane. It is folded down for visibility. Blue valleys are negative, red peaks positive. The height and color scale adjust to each run.',
    'Extracellular voltage',
    [-1.4, gap * 0.44, -1.1],
  );
  addLayer(
    'front',
    'Front half of relief',
    '#547fa7',
    'Show the full extracellular voltage surface. The two halves join at the cable midpoints. The reference view cuts away the front to reveal the contacts.',
    'Front relief',
    [1.3, gap * 0.43, 1.0],
    'right',
    false,
  );
  addLayer(
    'scale',
    'Gap gauge',
    '#d9e1d1',
    'This gauge spans the center-to-plane separation. Minor marks are 0.1 mm apart.' +
      (layered
        ? ' The contrasting ring locates the boundary, 0.15 mm below the cables.'
        : ' The medium has uniform conductivity.'),
    'Probe gap',
    [-1.82, gap * 0.44, 0.4],
  );
  addLayer(
    'profile',
    'Membrane relief',
    '#ffd66e',
    'The raised surface interpolates membrane changes at each cable sample. Gold peaks show depolarization and blue valleys show hyperpolarization. Height uses this run’s central peak as a reference.',
    'Membrane change',
    [0, gap + 0.56, 0],
    'right',
    false,
  );
  const material = (c, opt = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.52, metalness: 0.03, ...opt });
  const add = (id, name, g, m, p = [0, 0, 0]) => {
    const s = new T.Mesh(g, m);
    s.userData.layer = id;
    s.name = name;
    s.position.set(...p);
    root.add(s);
    return s;
  };
  function cylinder(id, name, m, x, y, z, r, h, sides = 48) {
    return add(id, name, new T.CylinderGeometry(r, r, h, sides), m, [x, y, z]);
  }
  function ring(id, name, m, x, y, z, r, w, axis = 'y') {
    const u = add(id, name, new T.TorusGeometry(r, w, 8, 40), m, [x, y, z]);
    if (axis === 'y') u.rotation.x = PI / 2;
    return u;
  }
  function stripes(id, name, m, segments) {
    const g = new T.CylinderGeometry(1, 1, 1, 8),
      axis = V(0, 1, 0);
    const s = new T.InstancedMesh(g, m, segments.length);
    const mat = new T.Matrix4(),
      q = new T.Quaternion();
    for (let i = 0; i < segments.length; i++) {
      const [p1, p2, r] = segments[i],
        a = V(...p1),
        b = V(...p2);
      const d = b.clone().sub(a),
        n = d.length();
      q.setFromUnitVectors(axis, d.normalize());
      mat.compose(a.lerp(b, 0.5), q, V(r, n, r));
      s.setMatrixAt(i, mat);
    }
    s.name = name;
    s.userData.layer = id;
    s.instanceMatrix.needsUpdate = true;
    root.add(s);
    return s;
  }
  const top = material('#73928d', { roughness: 0.38 });
  const base = material('#29494b'),
    rim = material('#a1b5ac', { metalness: 0.19 });
  // An obround carrier, softly bevelled in profile.
  function carrier(name, m, sections) {
    const pos = [],
      idx = [],
      n = 42,
      d = 1.74;
    const append = (y, r) => {
      for (let j = 0; j < n; j++) {
        const t = PI * ((j % 21) / 20 - 0.5) + (j < 21 ? 0 : PI);
        pos.push((j < 21 ? d : -d) + r * Math.cos(t), y, r * Math.sin(t));
      }
    };
    sections.forEach((s) => append(...s));
    for (let i = 1; i < sections.length; i++)
      for (let j = 0; j < n; j++) {
        const l = (i - 1) * n + j,
          r = (i - 1) * n + ((j + 1) % n);
        idx.push(l, l + n, r, r, l + n, r + n);
      }
    for (const index of [0, sections.length - 1]) {
      const c = pos.length / 3;
      pos.push(0, sections[index][0], 0);
      for (let j = 0; j < n; j++) {
        const a = index * n + j,
          b = index * n + ((j + 1) % n);
        idx.push(c, index ? b : a, index ? a : b);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add('carrier', name, g, m);
  }
  carrier('Insulating carrier · lower half', base, [
    [-0.236, 0.21],
    [-0.23, 0.254],
    [-0.21, 0.281],
    [-0.17, 0.302],
    [-0.126, 0.309],
    [-0.074, 0.309],
  ]);
  carrier('Carrier lip', top, [
    [-0.0739, 0.309],
    [-0.052, 0.304],
    [-0.03, 0.294],
    [-0.018, 0.275],
    [-0.013, 0.255],
  ]);
  const gold = material('#d7ac69', { roughness: 0.34, metalness: 0.44 });
  const mint = material('#6fcfbc', { roughness: 0.4 });
  const mark = material('#c8ded8');
  const tracks = [];
  for (let k = 0; k < 3; k++) {
    const y = -0.108 - 0.034 * k,
      z = 0.311 - 0.004 * k,
      x = 0.8 * (k - 1);
    tracks.push([[-1.73, y, z], [x - 0.09, y, z], 0.0075], [[x - 0.09, y, z], [x, y + 0.024, z], 0.0075]);
  }
  stripes('carrier', 'Schematic embedded leads', gold, tracks);
  const markers = [];
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const x = s * (1.3 + 0.084 * j);
      markers.push([[x, -0.011, -0.17], [x, -0.011, 0.17], 0.004]);
    }
  stripes('carrier', 'Array end fiducials', rim, markers);
  const electrodeFaces = [];
  for (const { x, r, weight: w } of result.contacts) {
    const isMid = x === 0,
      id = isMid ? 'source' : 'returns',
      label = isMid ? 'Center' : x > 0 ? 'Right' : 'Left';
    const metal = material(isMid ? '#eca765' : w ? '#79d1c1' : '#a1b2ae', { metalness: 0.32, roughness: 0.36 });
    cylinder(id, label + ' · ceramic socket', base, x, -0.014, 0, r + 0.045, 0.008);
    cylinder(id, label + ' · circular pad', metal, x, -0.005, 0, r, 0.01);
    ring(id, label + ' · contact surround', isMid ? gold : w ? mint : rim, x, -0.005, 0, r + 0.02, 0.011);
    ring(id, label + ' · outer groove', rim, x, -0.01, 0, r + 0.041, 0.003);
    electrodeFaces.push([metal, w]);
  }
  // The ruler is a graphic guide, not an additional electrode.
  const guideX = -1.82,
    guideZ = 0.4;
  const ticks = [[[guideX, 0, guideZ], [guideX, gap, guideZ], 0.005]];
  for (let i = 1; i < gap * 10 - 0.001; i++) {
    const y = i / 10;
    ticks.push([[guideX, y, guideZ], [guideX - (i % 5 ? 0.036 : 0.071), y, guideZ], i % 5 ? 0.003 : 0.004]);
  }
  for (const y of [0, gap]) {
    ticks.push([[guideX - 0.1, y, guideZ], [guideX + 0.06, y, guideZ], 0.005]);
  }
  stripes('scale', '0.1 mm spacing', mark, ticks);
  if (layered) ring('scale', 'Resistivity boundary', gold, guideX, gap - 0.15, guideZ, 0.026, 0.008);

  // Voltage relief uses the actual potential samples. Its height axis
  // is a visual transform and has no spatial interpretation.
  const veScale = Math.max(1e-12, Math.abs(fibers[target].ve[mid]));
  const vmScale = Math.max(1e-12, result.center);
  const neutral = color('#294754'),
    pos = color('#ff754a'),
    neg = color('#2bafff');
  const sheetUpdates = [];
  function sheet(id, front, membrane = false) {
    const N = fibers.length,
      M = membrane ? 2 * mid + 1 : mid + 1,
      positions = [],
      colors = [],
      faces = [],
      levels = [];
    const marks = [],
      lines = [],
      borders = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const k = front ? mid + j : j;
        const f = fibers[i],
          idx = i * M + j;
        positions.push(f.x, 0.5 * gap, f.z[k]);
        colors.push(1, 1, 1);
        levels.push(f.ve[k] / veScale);
        if (i < N - 1 && j < M - 1) faces.push(idx, idx + 1, idx + M, idx + M, idx + 1, idx + M + 1);
        if (i < N - 1 && (j % 8 === 0 || j === M - 1)) marks.push([idx, idx + M]);
        if (j < M - 1 && (i % 5 === 0 || i === N - 1)) marks.push([idx, idx + 1]);
        if (i < N - 1 && (front ? j === M - 1 : j === 0)) borders.push([idx, idx + M]);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    const mesh = add(
      id,
      membrane
        ? 'Membrane change · response map'
        : front
          ? 'Extracellular voltage · near'
          : 'Extracellular voltage · far',
      g,
      material(0xffffff, {
        vertexColors: true,
        transparent: !membrane,
        opacity: membrane ? 1 : 0.84,
        side: T.DoubleSide,
        roughness: 0.7,
        depthWrite: membrane,
        metalness: 0,
      }),
    );
    mesh.frustumCulled = false;
    const gridMat = material('#94e2e1', { transparent: true, opacity: 0.62, depthWrite: false });
    const p = g.getAttribute('position'),
      c = g.getAttribute('color');
    const col = color(0),
      axis = V(0, 1, 0),
      mat = new T.Matrix4(),
      rot = new T.Quaternion();
    const vec = (i) => V(p.getX(i), p.getY(i) + 0.003, p.getZ(i));
    for (const [segments, name, w] of [
      [marks, 'Voltage grid', 0.003],
      [borders, 'Voltage scale edge', 0.005],
    ]) {
      const s = stripes(
        id,
        name,
        gridMat,
        segments.map(([a, b]) => [vec(a).toArray(), vec(b).toArray(), w]),
      );
      s.frustumCulled = false;
      s.renderOrder = 1;
      lines.push([s, segments, w]);
    }
    (membrane ? fiberUpdates : sheetUpdates).push((polarity) => {
      for (let j = 0; j < levels.length; j++) {
        const v = membrane ? polarity[Math.floor(j / M)][j % M] / vmScale : polarity * levels[j];
        p.setY(j, membrane ? gap + 0.56 * v : gap * (0.5 + 0.34 * v));
        col
          .copy(neutral)
          .lerp(v >= 0 ? (membrane ? bright : pos) : neg, Math.min(1, Math.pow(Math.abs(v), 0.68)));
        c.setXYZ(j, col.r, col.g, col.b);
      }
      p.needsUpdate = c.needsUpdate = true;
      g.computeVertexNormals();
      g.computeBoundingSphere();
      for (const [s, segments, w] of lines) {
        segments.forEach(([a, b], i) => {
          const A = vec(a),
            B = vec(b),
            d = B.clone().sub(A);
          const h = d.length();
          rot.setFromUnitVectors(axis, d.normalize());
          mat.compose(A.lerp(B, 0.5), rot, V(w, h, w));
          s.setMatrixAt(i, mat);
        });
        s.instanceMatrix.needsUpdate = true;
        s.computeBoundingSphere();
      }
    });
  }
  sheet('relief', false);
  sheet('front', true);

  // Sampled cables are tubes with magnified diameters. Their colors
  // always use the same within-run scale in all time frames.
  const fiberUpdates = [];
  const bright = color('#ffe187'),
    cold = color('#4a9cff');
  sheet('profile', false, true);
  const cap = material('#d6a563', { metalness: 0.21 });
  function bundle(id, indices, r, tint) {
    const vertices = [],
      colors = [],
      faces = [],
      samples = [];
    const segments = 12;
    for (const i of indices) {
      const f = fibers[i];
      const perRow = segments * f.z.length;
      const start = vertices.length / 3;
      for (let j = 0; j < f.z.length; j++) {
        const z = f.z[j];
        for (let k = 0; k < segments; k++) {
          const theta = (2 * PI * k) / segments;
          vertices.push(f.x + r * Math.cos(theta), gap + r * Math.sin(theta), z);
          colors.push(1, 1, 1);
          if (j < f.z.length - 1) {
            const a = start + j * segments + k,
              b = start + j * segments + ((k + 1) % segments);
            faces.push(a, b, a + segments, b, b + segments, a + segments);
          }
        }
        samples.push([i, j, start + j * segments]);
      }
      for (let k = 1; k < segments - 1; k++) {
        const b = start + perRow - segments;
        faces.push(start, start + k + 1, start + k, b, b + k, b + k + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    const mesh = add(
      id,
      id === 'others' ? 'Lateral test cables' : id === 'target' ? 'Central test cable' : 'Neighbor at 100 µm',
      g,
      material(0xffffff, { vertexColors: true, roughness: 0.46, metalness: 0.045 }),
    );
    const attribute = mesh.geometry.attributes.color,
      off = color(tint),
      c = color(0);
    fiberUpdates.push((vm) => {
      for (const [i, j, start] of samples) {
        const v = vm[i][j] / vmScale;
        c.copy(off).lerp(v >= 0 ? bright : cold, Math.min(1, Math.pow(Math.abs(v), 0.72)));
        for (let k = 0; k < segments; k++) attribute.setXYZ(start + k, c.r, c.g, c.b);
      }
      attribute.needsUpdate = true;
    });
  }
  bundle(
    'others',
    fibers.map((_, i) => i).filter((i) => i !== target && i !== target + 1),
    0.0105,
    '#60828c',
  );
  bundle('target', [target], 0.018, '#71838b');
  bundle('neighbor', [target + 1], 0.016, '#71838b');
  for (const sign of [1, -1]) {
    for (let k = 0; k < 2; k++) {
      ring('target', 'Central cable · end ring', cap, 0, gap, sign * (1.565 - 0.026 * k), 0.022, 0.006, 'z');
      ring(
        'neighbor',
        'Adjacent cable · end ring',
        mint,
        0.1,
        gap,
        sign * (1.565 - 0.026 * k),
        0.02,
        0.005,
        'z',
      );
    }
  }

  const views = [
    {
      name: 'Probe array',
      target: [0, gap * 0.55 - 0.025, 0],
      dir: [0.45, 0.45, 1],
      span: 4.48 + Math.max(0, gap - 1.05) * 0.4,
    },
    {
      name: 'Membrane',
      target: [0, gap, 0],
      dir: [0.001, 1, 0.04],
      span: 4.18,
      hide: ['carrier', 'source', 'returns', 'relief', 'front', 'scale'],
    },
    {
      name: 'Response',
      target: [0, gap + 0.06, 0],
      dir: [0.68, 0.67, 1],
      span: 4.82,
      hide: ['carrier', 'source', 'returns', 'target', 'neighbor', 'others', 'scale', 'front', 'relief'],
      show: ['profile'],
    },
    {
      name: 'Voltage',
      target: [0, gap * 0.46, 0],
      dir: [0.68, 0.67, 1],
      span: 4.95,
      hide: ['carrier', 'source', 'returns', 'target', 'neighbor', 'others', 'scale'],
      show: ['front', 'relief'],
    },
    {
      name: 'Contacts',
      target: [0, -0.08, 0],
      dir: [0.32, 0.68, 1],
      span: 3.34,
      hide: ['target', 'neighbor', 'others', 'relief', 'front', 'scale'],
    },
    {
      name: 'Separation',
      target: [0, gap * 0.47 - 0.04, 0],
      dir: [0.025, 0.025, 1],
      span: 3.78,
      hide: ['relief', 'front'],
    },
  ];
  const scene = {
    unit: 'mm',
    root,
    layers,
    pins,
    views,
    result,
    us: result.peakTime,
    current: 0,
    step(t, state = {}) {
      const us = Number.isFinite(state.us)
        ? Math.min(result.duration, Math.max(0, state.us))
        : (((Math.max(t, 0) % 4) / 4) * result.duration + result.peakTime) % result.duration;
      if (us === lastTime) return;
      const snapshot = result.at(us);
      scene.us = us;
      scene.current = snapshot.current;
      lastTime = us;
      for (const paint of fiberUpdates) paint(snapshot.vm);
      for (const p of pins) {
        if (p.id === 'profile') p.at[1] = gap + (0.56 * snapshot.vm[target][mid]) / vmScale;
        if (p.id === 'relief' || p.id === 'front') {
          const i = Math.round(((p.at[0] + 2) * target) / 2),
            j = Math.round(((p.at[2] + 1.6) * mid) / 1.6);
          p.at[1] = gap * (0.5 + (0.34 * snapshot.ve[i][j]) / veScale);
        }
      }
      if (lastPolarity !== snapshot.polarity) {
        lastPolarity = snapshot.polarity;
        for (const paint of sheetUpdates) paint(lastPolarity);
        for (const [mat, w] of electrodeFaces) {
          mat.emissive.set(lastPolarity * w < 0 ? '#204d7d' : '#863716');
          mat.emissiveIntensity = params.amp ? Math.abs(w * lastPolarity) * 0.44 : 0;
        }
      }
    },
  };
  let lastTime = NaN,
    lastPolarity = NaN;
  scene.step(0);
  return scene;
}
