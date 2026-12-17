import * as THREE from 'three';

// One inner-hair-cell active zone and the facing portion of a type I terminal.
// Unit: micrometers. This is a model informed by mammalian ribbon synapses.
// A separate preset uses resolved human CaV1.3 coordinates (PDB 7UHG).
export default function ribbon(opts = {}) {
  const T = THREE,
    V = (...v) => new T.Vector3(...v),
    C = (c) => new T.Color(c),
    pi = Math.PI,
    full = pi * 2,
    large = opts.detail === 'print',
    root = new T.Group();
  root.name = 'Inner hair cell | one afferent contact';
  let seed = 6289;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = [
    {
      id: 'dense',
      name: 'Synaptic ribbon',
      color: '#cd674b',
      on: true,
      info: 'This RIBEYE-rich scaffold sits inside the hair cell. The model uses the approximate dimensions of a mouse ribbon measured by MINFLUX. Small red granules suggest texture.',
    },
    {
      id: 'tethered',
      name: 'Tethered vesicles',
      color: '#7eccbe',
      on: true,
      info: 'Slender tethers hold glutamate-filled vesicles near the release machinery. The model places 70 on a nominal ellipsoid. Their positions are generated.',
    },
    {
      id: 'dock',
      name: 'Release sites',
      color: '#faf4b0',
      on: true,
      info: 'A near-membrane pool is drawn beside the channel clusters. At one site the animation shows an example of a fusion pore opening and a new vesicle taking its place.',
    },
    {
      id: 'pre',
      name: 'Hair-cell membrane',
      color: '#e5a360',
      on: true,
      info: 'The upper sheet is the basolateral membrane of the inner hair cell. The upper side faces hair-cell cytoplasm. A 20 nm model cleft separates this membrane from the nerve terminal.',
    },
    {
      id: 'calcium',
      name: 'CaV1.3 channels',
      color: '#44bddb',
      on: true,
      info: 'Depolarization opens voltage-gated channels. Blue markers move into the hair cell. The grouped channel symbols use a simplified layout. Human channel shows a separate cryo-EM structure.',
    },
    {
      id: 'release',
      name: 'Glutamate release',
      color: '#a8ffc4',
      on: true,
      info: 'Mint markers pass through a fusion pore and spread toward AMPA receptors. Motion and particle counts illustrate one example of transmission.',
    },
    {
      id: 'ampa',
      name: 'AMPA receptors',
      color: '#ea826a',
      on: true,
      info: 'Glutamate activates cation channels on the afferent terminal. Receptors near release brighten. A local excitatory potential can help initiate an auditory nerve spike.',
    },
    {
      id: 'bouton',
      name: 'Afferent bouton',
      color: '#dfb257',
      on: true,
      info: 'A portion of one type I spiral ganglion neuron receives the signal. Human electron microscopy also shows terminals opposite several ribbons. One ribbon cannot identify a unique neuron.',
    },
    {
      id: 'alpha1',
      name: 'Human α1D',
      color: '#67d2d3',
      on: false,
      info: 'The CaV1.3 pore-forming and voltage-sensing subunit. The ribbons trace resolved segments of chain A in the human cryo-EM structure 7UHG. Gaps are left open.',
    },
    {
      id: 'beta3',
      name: 'Human β3',
      color: '#f28c69',
      on: false,
      info: 'This auxiliary subunit is on the cytoplasmic side of the engineered channel complex, chain C in PDB 7UHG.',
    },
    {
      id: 'delta',
      name: 'Human α2δ1',
      color: '#f4c57e',
      on: false,
      info: 'The largely extracellular auxiliary subunit of this specific recombinant preparation, chain D in PDB 7UHG. Hair cells can use different auxiliary subunits.',
    },
    {
      id: 'caSites',
      name: 'Bound calcium',
      color: '#fcffac',
      on: false,
      info: 'Two calcium positions modeled in the deposited structure. This static view does not represent calcium flow through an open channel.',
    },
  ];
  const colors = Object.fromEntries(layers.map((l) => [l.id, l.color]));
  function make(geo, id, name, extra = {}, n = 0) {
    const mat = new T.MeshStandardMaterial({
      color: colors[id],
      roughness: 0.56,
      metalness: 0.01,
      side: T.DoubleSide,
      ...extra,
    });
    const o = n ? new T.InstancedMesh(geo, mat, n) : new T.Mesh(geo, mat);
    o.name = name;
    o.userData.layer = id;
    if (n) o.frustumCulled = false;
    root.add(o);
    return o;
  }
  const UP = V(0, 1, 0),
    I = new T.Quaternion(),
    M = new T.Matrix4();
  function put(o, i, p, s, q = I, tone) {
    o.setMatrixAt(i, M.compose(p, q, typeof s === 'number' ? V(s, s, s) : s));
    if (tone !== undefined) o.setColorAt(i, C(tone));
  }
  function rod(o, i, a, b, r, tone) {
    const diff = b.clone().sub(a),
      len = diff.length();
    put(
      o,
      i,
      a.clone().lerp(b, 0.5),
      V(r, len, r),
      new T.Quaternion().setFromUnitVectors(UP, diff.normalize()),
      tone,
    );
  }
  function skin(p, idx, col = []) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    if (col.length) geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }
  // Swept surfaces share circumferential vertices. Rings progress from low y
  // to high y for tubes, from the outside in for upward-facing annuli.
  function grid(n, k, fn, caps = false) {
    const p = [],
      idx = [],
      col = [];
    for (let j = 0; j <= k; j++)
      for (let i = 0; i < n; i++) {
        const [a, c] = fn(j / k, (full * i) / n, j, i);
        p.push(...a.toArray());
        if (c) col.push(...c.toArray());
        if (j) {
          const b = (j - 1) * n + i,
            d = (j - 1) * n + ((i + 1) % n);
          idx.push(b, b + n, d, d, b + n, d + n);
        }
      }
    if (caps)
      for (let i = 1; i < n - 1; i++) {
        idx.push(0, i, i + 1);
        if (caps === true) idx.push(n * k, n * k + i + 1, n * k + i);
      }
    return skin(p, idx, col);
  }
  const smooth = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const sph = (n = 16) => new T.SphereGeometry(1, n, Math.floor(n * 0.64));
  const textured = { color: 0xffffff, vertexColors: true };
  const center = V(0, 0.14, 0),
    axes = V(0.2, 0.1, 0.075),
    gap = 0.02,
    thick = 0.005;
  const Rx = 0.05,
    Rz = 0.071,
    R = 0.018,
    opening = 0.008;
  const anatomy = layers.filter((l) => l.on).map((l) => l.id),
    mol = layers.filter((l) => !l.on).map((l) => l.id);
  const metrics = { center, axes, gap, thick, release: [Rx, Rz], pore: 0, cycle: 0 };
  // Slightly bowed tissue near the perimeter. The central active zone is flat.
  const edge = (a) =>
    V(
      0.47 * Math.cos(a) * (1 + 0.016 * Math.sin(5 * a)),
      0,
      -0.113 + 0.242 * Math.sin(a) * (1 + 0.022 * Math.sin(7 * a)),
    );
  function bow(x, z) {
    return 0.034 * clamp((Math.abs(x) - 0.248) / 0.222) ** 2 + 0.026 * clamp((-z - 0.14) / 0.21) ** 2;
  }

  const rim = large ? 216 : 128,
    radial = large ? 52 : 32;
  function surface(id, name, low, high, aColor, bColor, cut = 0) {
    // The center is offset to the release pore. Each ray points to one
    // perimeter sample, preserving a circular hole around the fusion site.
    const inner = V(Rx, 0, Rz);
    for (let face = 0; face < 2; face++) {
      const geo = grid(rim, radial, (u, a) => {
        const p = edge(a),
          dir = p.clone().sub(inner).normalize();
        const t = face ? 1 - u : u;
        const v = inner
          .clone()
          .addScaledVector(dir, cut || 0.00005)
          .lerp(p, t);
        v.y = bow(v.x, v.z) + (face ? high : low);
        // Darken the depth of the narrow cleft, in the manner of an occlusion pass.
        const depth =
          (face && id === 'bouton') || (!face && id === 'pre') ? 0.1 + 0.9 * smooth((v.z + 0.06) / 0.2) : 1;
        const light = 0.88 + rand() * 0.09 - 0.07 * t + 0.08 * Math.cos(7 * v.x);
        const shade = C(face ? aColor : bColor).multiplyScalar(light * depth);
        return [v, shade];
      });
      make(geo, id, name + (face ? ' · upper leaflet' : ' · lower leaflet'), textured);
    }
    const band = grid(rim, 5, (u, a) => {
      const v = edge(a);
      v.y = bow(v.x, v.z) + low + (high - low) * u;
      return [
        v,
        C(aColor)
          .lerp(C(bColor), 1 - u)
          .multiplyScalar(0.66 + 0.37 * Math.abs(2 * u - 1)),
      ];
    });
    make(band, id, name + ' · edge', textured);
    if (!cut) {
      const c = make(new T.CylinderGeometry(0.00006, 0.00006, high - low, 12), id, name + ' · center', {
        color: aColor,
      });
      c.position.set(Rx, (high + low) * 0.5, Rz);
    }
  }
  surface('pre', 'Basolateral membrane', 0, thick, '#efb874', '#b86c3e', opening);
  surface('bouton', 'Postsynaptic membrane', -gap - thick, -gap, '#597480', '#e5aa5c');
  // Hair-cell bilayer as paired, discrete heads on the exposed anterior edge.
  const heads = make(
    sph(8),
    'pre',
    'Inner and outer leaflets of the sectioned bilayer',
    { color: 0xffffff, roughness: 0.68 },
    612,
  );
  for (let k = 0; k < 306; k++) {
    const a = 0.09 * pi + (0.82 * pi * k) / 305,
      p = edge(a);
    for (let side = 0; side < 2; side++) {
      const v = p.clone();
      v.y = bow(v.x, v.z) + (side ? 0.00463 : 0.00038);
      put(heads, 2 * k + side, v, 0.00117 + rand() * 0.00054, I, side ? '#ffd696' : '#da8958');
    }
  }
  // Only the contacting portion is shown. Its free edge curves away into the nerve.
  const bouton = grid(
    rim,
    46,
    (u, a) => {
      const t = 1 - u,
        p = edge(a),
        k = Math.cos(t * pi * 0.5) * 0.995 + 0.005;
      const wave = 0.009 * Math.sin(4 * a + 5 * t) + 0.005 * Math.cos(11 * a - 3.1 * t);
      const x = p.x * k + 0.119 * t * t + 0.02 * Math.sin(5 * a) * t * (1 - t);
      const z = (p.z + 0.113) * (k + 0.1 * t * (1 - t)) - 0.113 + 0.036 * t;
      const y =
        -gap - thick + bow(p.x, p.z) * (1 - t) - 0.218 * Math.sin(pi * t * 0.5) + wave * t * (1 - 0.92 * t);
      const dark = C('#8c5429'),
        light = C('#eeb969'),
        mid = C('#b57d3b');
      const shade = light.lerp(mid, smooth(t / 0.85)).lerp(dark, 0.68 * smooth(t / 0.36));
      shade.multiplyScalar(
        (0.936 + 0.036 * Math.sin(15 * a + t * 2.1) + 0.07 * rand()) * (0.81 + 0.19 * smooth(t / 0.12)),
      );
      return [V(x, y, z), shade];
    },
    'bottom',
  );
  make(bouton, 'bouton', 'Type I terminal, cut segment', { ...textured, roughness: 0.67 });
  // A shallow, irregular postsynaptic density under the afferent membrane.
  const psd = grid(rim, 16, (u, a) => {
    const p = edge(a),
      k = 0.992 + 0.01 * Math.sin(u * pi * 0.74);
    const x = p.x * k,
      z = p.z * k + 0.003 * (1 - u),
      y = -0.025 - 0.016 * (1 - u) ** 1.25 + bow(p.x, p.z);
    return [V(x, y, z), C('#554638').lerp(C('#b5926e'), 0.31 * u + 0.25 * rand())];
  });
  make(psd, 'bouton', 'Submembrane density at the cut edge', { ...textured, roughness: 0.69 });
  // Lateral relief suggests a soft, irregular membrane rather than a hard shell.
  const rimParticles = make(
    sph(9),
    'bouton',
    'Surface granularity on terminal',
    { color: 0xffffff, roughness: 0.78 },
    520,
  );
  for (let k = 0; k < rimParticles.count; k++) {
    const a = 0.045 * pi + 0.91 * pi * rand(),
      t = 0.05 + 0.43 * rand(),
      e = edge(a),
      m = Math.cos(t * pi * 0.5) * 0.995 + 0.005;
    const p = V(
      e.x * m + 0.119 * t * t + 0.02 * Math.sin(5 * a) * t * (1 - t),
      -gap -
        thick +
        bow(e.x, e.z) * (1 - t) -
        0.218 * Math.sin(pi * t * 0.5) +
        (0.009 * Math.sin(4 * a + 5 * t) + 0.005 * Math.cos(11 * a - 3.1 * t)) * t * (1 - 0.92 * t),
      (e.z + 0.113) * (m + 0.1 * t * (1 - t)) - 0.113 + 0.036 * t,
    );
    const r = 0.0009 + 0.0023 * rand();
    put(rimParticles, k, p, V(r * 1.32, r, r * 0.83), I, C('#eabb77').multiplyScalar(0.49 + 0.38 * rand()));
  }
  // The scaffold follows published mean extents. Fine texture and individual
  // vesicle positions are procedural. No registered 3D image is implied.
  function surfacePoint(s, azimuth, rough = false) {
    const q = Math.sqrt(Math.max(0, 1 - s * s)),
      d = V(q * Math.cos(azimuth), s, q * Math.sin(azimuth));
    const v = d.clone().multiply(axes).add(center);
    const normal = d.clone().divide(axes).normalize();
    if (rough)
      v.addScaledVector(
        normal,
        0.0012 * Math.cos(6 * azimuth + 6 * s) * q + 0.0009 * Math.sin(11 * azimuth + 4 * s) * q,
      );
    return { v, normal };
  }
  const body = grid(
    large ? 112 : 80,
    large ? 64 : 46,
    (u, a) => {
      const w = pi * (u - 0.5) * 0.997,
        { v } = surfacePoint(Math.sin(w), a, true);
      return [
        v,
        C('#b43c34')
          .lerp(C('#f48a62'), 0.2 + 0.42 * u + 0.23 * rand())
          .multiplyScalar(0.71 + 0.32 * u),
      ];
    },
    true,
  );
  make(body, 'dense', 'RIBEYE-rich dense body', { ...textured, roughness: 0.73 });
  const granules = make(sph(8), 'dense', 'Scaffold surface texture', { color: 0xffffff, roughness: 0.72 }, 740);
  for (let j = 0; j < granules.count; j++) {
    const s = 2 * rand() - 1,
      a = full * rand(),
      { v, normal } = surfacePoint(s, a, true);
    const r = 0.002 + 0.0027 * rand();
    put(
      granules,
      j,
      v.clone().addScaledVector(normal, -r * 0.2),
      V(r * 1.25, r * 0.79, r),
      new T.Quaternion().setFromUnitVectors(UP, normal),
      C('#ed7855').lerp(C('#a73726'), 0.66 * rand()),
    );
  }
  const base = make(sph(32), 'dense', 'Presynaptic density', { color: 0xaa4b35 });
  base.position.set(0, 0.0125, 0);
  base.scale.set(0.192, 0.008, 0.016);
  const anchors = make(
    new T.CylinderGeometry(0.62, 1, 1, 8),
    'dense',
    'Scaffold anchoring filaments',
    { color: 0xe9835d },
    33,
  );
  for (let i = 0; i < anchors.count; i++) {
    const x = (i - 16) * 0.0103,
      z = 0.018 * (rand() - 0.5);
    const y = 0.14 - 0.1 * Math.sqrt(1 - (x / 0.2) ** 2 - (z / 0.075) ** 2);
    rod(anchors, i, V(x * 0.98, 0.012, z), V(x, y + 0.002, z), 0.002 + rand() * 0.002);
  }
  // Twelve membrane-proximal sites, one with a separate animated surface.
  seed = 166012; // preserve vesicle positions when changing mesh resolution
  const dock = [];
  for (const z of [-0.065, 0.071])
    for (const x of [-0.175, -0.1, -0.035, 0.05, 0.121, 0.187]) {
      const r = R * (0.93 + 0.135 * rand()),
        release = x === Rx && z === Rz;
      dock.push({ p: V(x, thick + (release ? R : r), z), r: release ? R : r, release });
    }
  metrics.dock = dock;
  const resting = dock.filter((d) => !d.release);
  const pool = make(
    sph(24),
    'dock',
    'Vesicles at the basolateral membrane',
    { color: 0xffffff, roughness: 0.38 },
    resting.length,
  );
  for (const [i, d] of resting.entries()) put(pool, i, d.p, d.r, I, C('#f5db8f').lerp(C('#fff6c2'), rand()));
  const ves = [];
  for (let it = 0; it < 6500 && ves.length < 70; it++) {
    const s = 2 * rand() - 1,
      a = full * rand(),
      { v, normal } = surfacePoint(s, a, true),
      r = 0.0165 + 0.0035 * rand();
    const tether = 0.017 + 0.006 * rand(),
      p = v.clone().addScaledVector(normal, tether + r);
    if (p.y - r < 0.041) continue;
    if (ves.some((o) => p.distanceTo(o.p) < r + o.r + 0.005)) continue;
    if (dock.some((o) => p.distanceTo(o.p) < r + o.r + 0.004)) continue;
    ves.push({ p, r, start: v, normal, tether });
  }
  if (ves.length !== 70) throw Error('Ribbon packing failed');
  metrics.vesicles = ves;
  const bodies = make(
    sph(large ? 32 : 21),
    'tethered',
    'Vesicles around the ribbon',
    { color: 0xffffff, roughness: 0.34, metalness: 0.035 },
    ves.length,
  );
  const tethers = make(
    new T.CylinderGeometry(1, 1, 1, 9),
    'tethered',
    'Vesicle tethers',
    { color: 0xf8d9b6 },
    ves.length,
  );
  const specks = make(
    sph(8),
    'tethered',
    'Vesicle surface relief',
    { color: 0xffffff, roughness: 0.54 },
    ves.length * 9,
  );
  for (const [i, v] of ves.entries()) {
    const col = C('#4db8b3').lerp(C('#b7e8d6'), 0.78 * rand());
    put(bodies, i, v.p, v.r, I, col);
    rod(
      tethers,
      i,
      v.start.clone().addScaledVector(v.normal, -0.0006),
      v.p.clone().addScaledVector(v.normal, -v.r + 0.0006),
      0.0016,
    );
    for (let k = 0; k < 9; k++) {
      const u = 2 * rand() - 1,
        b = full * rand(),
        r = Math.sqrt(1 - u * u),
        dir = V(Math.sin(b) * r, u, Math.cos(b) * r);
      put(
        specks,
        i * 9 + k,
        v.p.clone().addScaledVector(dir, v.r - 0.00062),
        0.00165,
        I,
        col.clone().multiplyScalar(0.82 + rand() * 0.38),
      );
    }
  }
  // Cluster geometry is schematic. Four groups of seven channel symbols.
  const channelSites = [];
  for (let g = 0; g < 4; g++) {
    const x = (g - 1.5) * 0.116,
      z = g === 0 || g === 3 ? -0.03 : 0.03;
    for (let j = 0; j < 7; j++) {
      const angle = (j * pi) / 3 + 0.2 * g,
        d = j === 0 ? 0 : 0.01125;
      channelSites.push(V(x + Math.cos(angle) * d, 0.0025, z + Math.sin(angle) * d));
    }
  }
  metrics.channels = channelSites;
  const pores = make(
    new T.CylinderGeometry(1, 1, 1, 14),
    'calcium',
    'CaV1.3 channel symbols',
    { color: 0x207a9b, emissive: 0x082435 },
    channelSites.length,
  );
  const lips = make(
    new T.TorusGeometry(0.0038, 0.0014, 8, 16).rotateX(pi * 0.5),
    'calcium',
    'Cytoplasmic channel mouths',
    { color: 0x7fe7ff, emissive: 0x106286 },
    channelSites.length,
  );
  const vestibules = make(
    new T.TorusGeometry(0.0032, 0.0011, 7, 14).rotateX(pi * 0.5),
    'calcium',
    'Extracellular channel mouths',
    { color: 0x50bfd4, emissive: 0x124658 },
    channelSites.length,
  );
  for (const [j, p] of channelSites.entries()) {
    put(pores, j, p, V(0.0048, 0.0116, 0.0048));
    put(lips, j, p.clone().add(V(0, 0.0061, 0)), 1);
    put(vestibules, j, p.clone().add(V(0, -0.0057, 0)), 1);
  }
  // Receptor silhouettes on the face of the type I bouton. A broad elliptical
  // distribution is displayed to show enrichment around the release zone.
  seed = 812938;
  const sites = [];
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 48; k++) {
      const th = ((k + row * 0.32) * full) / 48,
        radial = (1 - row * 0.11) * (0.984 + rand() * 0.032);
      const x = radial * 0.371 * Math.cos(th),
        z = radial * 0.11 * Math.sin(th);
      if (sites.every((q) => Math.hypot(x - q.x, z - q.z) > 0.0153)) sites.push(V(x, -gap + bow(x, z), z));
    }
  metrics.receptors = sites;
  const stalk = make(
    new T.CylinderGeometry(0.0028, 0.0035, 0.009, 12),
    'ampa',
    'AMPA transmembrane sites',
    { color: 0xac4332 },
    sites.length,
  );
  const domains = make(
    sph(10),
    'ampa',
    'AMPA extracellular domains',
    { color: 0xffffff, roughness: 0.44 },
    sites.length * 4,
  );
  const headsAMPA = make(
    sph(10),
    'ampa',
    'AMPA receptor caps',
    { color: 0xffffff, roughness: 0.45 },
    sites.length * 4,
  );
  const near = [];
  for (const [i, p] of sites.entries()) {
    const d = Math.hypot(p.x - Rx, p.z - Rz);
    if (d < 0.1) near.push({ i, d, site: p });
    put(stalk, i, p.clone().add(V(0, 0.0005, 0)), 1);
    const offset = rand() * pi;
    for (let k = 0; k < 4; k++) {
      const f = offset + k * pi * 0.5,
        n = V(Math.cos(f), 0.05, Math.sin(f)),
        q = new T.Quaternion().setFromAxisAngle(V(Math.sin(f), 0, -Math.cos(f)), 0.26);
      put(
        domains,
        4 * i + k,
        p
          .clone()
          .addScaledVector(n, 0.0029)
          .add(V(0, 0.0071, 0)),
        V(0.0024, 0.0049, 0.0023),
        q,
        '#dd6b51',
      );
      put(
        headsAMPA,
        4 * i + k,
        p
          .clone()
          .addScaledVector(n, 0.0039)
          .add(V(0, 0.0122, 0)),
        V(0.0027, 0.0028, 0.0027),
        q,
        '#ff9670',
      );
    }
  }
  near.sort((a, b) => a.d - b.d);
  // Fusion event. A physical hole in the upper sheet is closed by a dynamic
  // annulus. The vesicle profile joins its inner edge during secretion.
  const numRing = 40,
    numSection = 20;
  const collar = make(
    grid(numRing, 1, (u, a) => [V(Math.cos(a), u, Math.sin(a))]),
    'dock',
    'Fusion annulus',
    { color: 0xf8cd83, roughness: 0.48 },
  );
  const well = make(
    grid(numRing, 1, (u, a) => [V(Math.cos(a), u, Math.sin(a))]),
    'dock',
    'Fusion pore wall',
    { color: 0xffd991, roughness: 0.43 },
  );
  const stopper = make(new T.CylinderGeometry(opening, opening, thick, 40), 'dock', 'Closed release site', {
    color: 0xe6ab6b,
  });
  stopper.position.set(Rx, thick * 0.5, Rz);
  const fuse = make(
    grid(numRing, numSection, (u, a) => [V(Math.cos(a), u, Math.sin(a))]),
    'dock',
    'Vesicle at the active release site',
    { color: 0xffeeaa, roughness: 0.33 },
  );
  for (const o of [collar, well, fuse]) o.frustumCulled = false;
  function refresh(m, k, fn) {
    const attr = m.geometry.attributes.position;
    for (let j = 0; j <= k; j++) {
      const [r, y] = fn(j / k);
      for (let i = 0; i < numRing; i++) {
        const a = (i * full) / numRing;
        attr.setXYZ(j * numRing + i, Rx + Math.cos(a) * r, y, Rz + Math.sin(a) * r);
      }
    }
    attr.needsUpdate = true;
    m.geometry.computeVertexNormals();
    m.geometry.computeBoundingSphere();
  }
  const cations = make(
    sph(11),
    'calcium',
    'Inward calcium markers',
    { color: 0x79e5ff, emissive: 0x337fc8 },
    channelSites.length * 3,
  );
  const glu = make(sph(12), 'release', 'Glutamate in the cleft', { color: 0xacfbd0, emissive: 0x44bb74 }, 65);
  const signal = make(
    new T.TorusGeometry(1, 0.08, 8, 46).rotateX(pi * 0.5),
    'ampa',
    'Postsynaptic response marker',
    { color: 0xffdf7a, emissive: 0xc78c3a },
    3,
  );
  const glist = Array.from({ length: 65 }, (_, i) => ({
    delay: rand() * 0.118,
    dest: near[i % near.length].site.clone(),
    mag: 0.00111 + 0.00052 * rand(),
    bias: 2 * rand() - 1,
  }));
  const preSignal = C('#ff9670'),
    postSignal = C('#fbf284'),
    quiet = C('#dd6b51');
  function step(t, state = {}) {
    // A representative fusion cycle follows cumulative release, not tone
    // phase. Calcium entry can continue when the vesicle pool is depleted.
    const trial = state.trial;
    const phase = state.phase ?? t * 2.2 * pi,
      u = trial ? trial.releasePhase : (((phase / full) % 1) + 1) % 1;
    const amp = trial ? trial.release : state.active === false ? 0 : clamp(state.drive ?? 0.7);
    const active = amp > 0.01;
    const pulse = (a, b, c, d) => smooth((u - a) / (b - a)) * (1 - smooth((u - c) / (d - c)));
    const ca = trial ? trial.calcium : amp * pulse(0.036, 0.124, 0.36, 0.49);
    const event = active ? 1 : 0;
    const fraction = event * pulse(0.149, 0.195, 0.372, 0.445);
    const pore = 0.0074 * fraction;
    const collapse = event * smooth((u - 0.352) / 0.125);
    const load = event * smooth((u - 0.665) / 0.23);
    const refilled = 1 - collapse + load;
    const relation = event * pulse(0.33, 0.442, 0.54, 0.715);
    Object.assign(metrics, { cycle: u, pore, calcium: ca, postsynaptic: relation * amp });
    refresh(collar, 1, (k) => [opening * (1 - k) + Math.max(0.000075, pore) * k, thick]);
    refresh(well, 1, (k) => [Math.max(0.000075, pore), thick * (1 - k)]);
    stopper.scale.set(1, 1, 1);
    if (fraction > 0) stopper.scale.set(0.0001, 0.0001, 0.0001);
    stopper.position.y = fraction ? thick * 0.5 : thick * 0.48;
    const size = R * Math.max(0.006, Math.max(refilled, fraction));
    refresh(fuse, numSection, (v) => {
      const shape = pi * (0.002 + 0.996 * v),
        r = Math.sin(shape) * size;
      const lift = 1.3 * R * (1 - load) * load;
      const joint = (1 - smooth(v / 0.24)) * fraction;
      return [
        r * (1 - joint) + Math.max(0.00006, pore) * joint,
        thick + lift + size * (1 - Math.cos(shape)) * (1 - 0.38 * collapse * (1 - load)),
      ];
    });
    fuse.material.emissive.setRGB(0.21 * fraction, 0.1 * fraction, 0.023 * fraction);
    lips.material.emissiveIntensity = 0.48 + ca * 2.6;
    pores.material.emissiveIntensity = 0.7 + ca * 2.8;
    let count = 0;
    if (ca > 0.001)
      for (const [i, p] of channelSites.entries())
        for (let k = 0; k < 3; k++) {
          const f = ((trial ? trial.timeMs / 2 : u * 5.9) + 0.13 * i + k / 3) % 1;
          const y = -0.007 + f * 0.056;
          const x = 0.008 * Math.sin(i * 2.13 + k) * f * f;
          const z = (p.z > 0 ? 1 : -1) * (0.013 + 0.0028 * Math.cos(i)) * f * f;
          const r = 0.00225 * (0.35 + 0.65 * Math.min(1, ca * 2.7)) * Math.sin(0.06 + 2.96 * f);
          put(cations, count++, p.clone().add(V(x, y, z)), r);
        }
    cations.count = count;
    cations.instanceMatrix.needsUpdate = true;
    count = 0;
    if (active)
      for (const g of glist) {
        const w = (u - 0.195 - g.delay) / 0.248;
        if (w < 0 || w > 1) continue;
        const blend = smooth((w - 0.245) / 0.7),
          x = Rx + (g.dest.x - Rx) * blend;
        const z = Rz + (g.dest.z - Rz) * blend;
        const path = V(
          x + 0.0028 * g.bias * Math.sin(w * 4),
          0.009 - 0.024 * smooth(w * 1.7),
          z + 0.0022 * g.bias * Math.sin(w * 7),
        );
        const r = g.mag * (0.48 + 0.52 * amp) * Math.sin(0.22 + 2.64 * w);
        put(glu, count++, path, r);
      }
    if (count) while (count < glist.length) put(glu, count++, V(Rx, 0.003, Rz + 0.01), 0.000001);
    glu.count = count;
    glu.instanceMatrix.needsUpdate = true;
    for (const { i, d } of near) {
      const strength = relation * (0.38 + 0.62 * amp) * Math.exp(-d / 0.102);
      for (let k = 0; k < 4; k++) {
        headsAMPA.setColorAt(4 * i + k, preSignal.clone().lerp(postSignal, strength));
        domains.setColorAt(4 * i + k, quiet.clone().lerp(postSignal, strength));
      }
    }
    headsAMPA.instanceColor.needsUpdate = true;
    domains.instanceColor.needsUpdate = true;
    count = 0;
    if (relation > 0.006)
      for (let k = 0; k < 3; k++) {
        const wave = (u - 0.371 - k * 0.034) / 0.29;
        if (wave <= 0 || wave > 1) continue;
        const r = 0.005 + wave * 0.05;
        put(signal, count++, V(Rx, -gap + 0.0009, 0.076), V(r, r * 0.6, r * 0.66));
      }
    if (count) while (count < 3) put(signal, count++, V(Rx, -gap - 0.005, Rz), 0.000001);
    signal.count = count;
    signal.instanceMatrix.needsUpdate = true;
  }
  step(0, { active: false });
  /* BEGIN DEPOSITED STRUCTURE */
  // Generated block. Edit scripts/trace.inc.js and rebuild using scripts/protein.py.
  // Cα cartoons follow each resolved backbone segment. Helix and sheet widths
  // are display choices. Points are in 0.001 Å, with the scene expressed in µm.
  function traceProtein(transform, ids, make, ionLayer, labels) {
    const P = (xyz) => new T.Vector3(...transform(xyz.map((u) => u * 0.001))).multiplyScalar(1e-4);
    const meta = { chains: {}, ions: deposited.ions.map((x) => P(x).toArray()) };
    for (const [c, entries] of Object.entries(deposited.xyz)) {
      const p = [],
        indices = [],
        colors = [],
        runs = [],
        points = [];
      let run = [];
      for (let i = 0; i < entries.length; ++i) {
        const e = entries[i],
          center = P(e.slice(2));
        if (i && (e[0] !== entries[i - 1][0] + 1 || center.distanceTo(points.at(-1)) > 0.00043)) {
          runs.push(run);
          run = [];
        }
        points.push(center);
        run.push(i);
      }
      runs.push(run);
      meta.chains[c] = {
        centers: points.map((v) => v.toArray()),
        runs: runs.map((r) => [entries[r[0]][0], entries[r.at(-1)][0]]),
      };
      for (const seg of runs) {
        if (seg.length < 2) continue;
        const curves = new T.CatmullRomCurve3(seg.map((i) => points[i]));
        const N = (seg.length - 1) * 4,
          sides = 8;
        const path = curves.getPoints(N),
          pt = (i) => path[Math.max(0, Math.min(N, i))],
          axis = new T.Vector3();
        const prev = new T.Vector3(),
          normal = new T.Vector3();
        let start = p.length / 3;
        for (let i = 0; i <= N; i++) {
          const j = i / 4,
            k = Math.floor(j);
          const tan = pt(i + 1)
            .clone()
            .sub(pt(i - 1))
            .normalize();
          const type = entries[seg[k]][1];
          if (i === 0) {
            normal.set(0, 1, 0);
            if (Math.abs(tan.y) > 0.95) normal.set(1, 0, 0);
            normal.addScaledVector(tan, -tan.dot(normal)).normalize();
          } else normal.applyQuaternion(new T.Quaternion().setFromUnitVectors(prev, tan)).normalize();
          if (type === 1) {
            const along = pt(i + 8)
              .clone()
              .sub(pt(i - 8));
            along.addScaledVector(tan, -along.dot(tan));
            if (along.length() > 1e-8) {
              along.normalize();
              if (normal.dot(along) < 0) along.negate();
              normal.lerp(along, 0.42).normalize();
            }
          }
          axis.crossVectors(tan, normal).normalize();
          prev.copy(tan);
          let w = 0.96,
            h = 0.96,
            scale = 1;
          const match = (offset) => entries[seg[k + offset]]?.[1] === type;
          const frac = j - k;
          if (type === 2) {
            // Broad beta strands taper into arrowheads.
            w = 2.7;
            h = 0.64;
            if (!match(1)) w = 0.96 + 3.05 * (1 - frac);
            else if (!match(2) && frac > 0.78) w = 2.7 + (frac - 0.78) * 6;
            if (!match(-1)) w = Math.min(w, 0.96 + 3.48 * frac);
            scale = 1.12;
          } else if (type === 1) {
            w = 2.05;
            h = 0.86;
            scale = 1.07;
          }
          if (i === 0 || i === N) w = h = 0.88;
          for (let t = 0; t < sides; t++) {
            const phi = (2 * Math.PI * t) / sides;
            const q = pt(i)
              .clone()
              .addScaledVector(normal, w * 1e-4 * Math.cos(phi))
              .addScaledVector(axis, h * 1e-4 * Math.sin(phi));
            p.push(...q.toArray());
            colors.push(scale, scale, scale);
            if (i) {
              const a = start + (i - 1) * sides + t,
                b = start + (i - 1) * sides + ((t + 1) % sides);
              indices.push(a, b, b + sides, a, b + sides, a + sides);
            }
          }
        }
        for (let k = 1; k < sides - 1; k++) {
          const e = start + N * sides;
          indices.push(start, start + k + 1, start + k, e, e + k, e + k + 1);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      make(geo, ids[c], labels[c], { vertexColors: true, roughness: 0.44 });
    }
    for (const [i, pos] of meta.ions.entries()) {
      const m = make(new T.SphereGeometry(0.000175, 20, 12), ionLayer, 'Bound calcium ' + (i + 1), {
        roughness: 0.37,
        emissive: 0x594929,
      });
      m.position.set(...pos);
    }
    return meta;
  }

  // prettier-ignore
  const deposited={"xyz":{"C":[[38,1,107427,228206,87470],[39,1,108299,230435,90425],[40,1,105139,229449,92326],[41,1,106558,226080,93393],[42,1,109806,227665,94600],[43,1,107901,230381,96475],[44,1,105619,227876,98204],[45,1,108654,225709,99023],[46,1,110341,228706,100654],[47,1,107173,229628,102563],[48,1,106706,226054,103799],[49,1,110352,225882,104884],[50,1,110077,229177,106763],[51,1,106937,227906,108496],[52,1,108855,224723,109357],[53,1,111669,226514,111173],[54,1,109097,228882,112700],[55,1,107053,226043,114240],[56,1,110048,223771,114943],[57,0,110039,224896,118586],[58,0,106311,224814,119397],[59,0,104404,222411,121676],[60,0,103151,219184,120114],[61,0,99418,218903,119452],[62,2,98733,215156,119212],[63,2,100066,211902,117760],[64,2,98841,208994,115631],[65,2,100069,205570,114508],[66,2,100795,204360,110970],[67,0,99756,200801,110089],[68,0,101020,200978,106482],[69,0,104536,201098,105031],[70,0,105237,204079,102774],[71,0,107932,206674,102097],[72,0,107208,210397,102286],[73,0,110189,211376,100114],[74,0,109254,209451,96969],[75,0,105857,211115,96519],[76,0,105752,214208,94306],[77,0,102889,215859,96232],[78,0,104975,216646,99326],[79,0,105271,220393,100065],[80,0,109017,219889,100656],[81,0,110890,217431,98436],[82,0,113798,215337,99679],[83,0,112915,215546,103392],[84,0,110395,212709,103639],[85,0,110064,210160,106431],[86,0,110680,206465,105732],[87,0,108107,205148,108176],[88,0,106988,201516,108178],[89,0,104143,199453,109631],[90,0,103372,200080,113319],[91,2,105187,203414,113556],[92,2,104469,206562,115553],[93,2,104705,210244,114615],[94,2,104173,213424,116650],[95,2,102026,216066,114921],[96,2,102328,219635,116222],[97,2,100502,222006,113840],[98,2,98033,222056,110943],[99,0,98962,222408,107266],[100,0,95979,221400,105088],[101,0,93631,218487,104401],[102,0,96451,216762,102472],[103,2,99585,216803,104660],[104,2,100666,217301,108264],[105,2,103864,218242,110090],[106,2,105273,215504,112312],[107,2,108397,214367,114131],[108,2,110072,210967,114256],[109,0,109765,209204,117608],[110,0,113231,207678,117163],[111,0,116180,209436,118777],[112,0,117626,212229,116662],[113,0,114591,212390,114375],[114,0,114334,215682,112496],[115,2,111277,217374,110976],[116,2,109246,215579,108306],[117,2,105910,215636,106481],[118,2,103297,212914,107007],[119,2,100255,212686,104698],[120,1,96701,213277,105827],[121,1,94306,210304,106079],[122,1,92700,211399,102802],[123,1,96125,211548,101140],[124,1,97033,208160,102622],[125,1,93806,206714,101199],[126,1,94625,208286,97827],[127,1,98113,206763,97801],[128,1,96669,203399,98877],[129,1,94299,203547,95904],[130,1,97230,204534,93670],[131,1,99259,201568,94960],[132,1,96978,198967,93342],[133,0,96045,200947,90212],[134,0,99319,200022,88481],[135,0,98082,196438,88094],[136,0,96350,195281,84920],[137,0,92942,195063,86629],[138,0,91465,195729,90061],[139,0,87818,194731,89626],[140,0,86152,191532,88468],[141,0,87214,191258,84764],[142,0,90367,189160,84561],[143,0,93014,189778,81890],[144,0,93376,186084,80957],[145,0,93664,186701,77205],[146,0,90124,188138,76997],[147,0,90262,191715,75673],[148,0,87680,193372,73434],[149,0,84693,191137,74263],[150,0,83652,192078,77823],[151,0,84607,195698,78478],[152,0,83112,195447,82001],[153,0,83323,199034,83331],[154,0,84408,199190,86987],[155,1,81354,199255,89274],[156,1,81121,200574,92832],[157,1,82400,197178,94011],[158,1,85740,197960,92325],[159,1,86092,201240,94256],[160,0,86550,202001,97954],[161,0,82835,202714,98468],[162,0,82315,198987,99081],[163,0,84376,196838,101490],[164,0,82903,198739,104450],[165,0,82227,195655,106597],[166,0,85307,196364,108743],[167,0,86953,199493,107255],[168,0,90129,199519,109345],[169,0,91172,203193,109585],[170,0,94535,203990,107974],[171,2,95194,206489,110790],[172,2,94211,205839,114408],[173,0,93926,208407,117195],[174,0,96389,206849,119647],[175,0,97772,208476,122825],[176,0,100899,210562,122334],[177,0,102880,208281,124658],[178,0,102417,204541,125027],[179,0,101473,203782,128657],[180,2,103661,201473,130728],[181,2,102017,198341,132143],[182,2,103485,195323,133934],[183,2,102295,191794,133136],[184,0,102954,188493,134881],[185,0,104112,186320,136315],[186,0,100834,185576,138121],[187,0,97340,187041,138369],[188,0,96981,190741,139095],[189,0,95688,191624,142546],[190,1,97409,188657,144224],[191,1,100441,188669,146473],[192,1,103297,187502,144240],[193,1,102524,189863,141362],[194,1,101619,192600,143850],[195,1,105079,192656,145443],[196,1,106969,191904,142232],[197,1,105331,194891,140502],[198,1,105107,197252,143495],[199,1,108879,197063,143975],[200,1,109447,198272,140413],[201,1,106692,200889,140723],[202,1,108291,202286,143887],[203,1,111716,202276,142221],[204,1,110344,204181,139217],[205,1,108555,206686,141461],[206,1,111705,207266,143523],[207,1,114054,207603,140538],[208,1,111663,209680,138375],[209,0,110483,212012,141144],[210,0,109011,215254,139821],[211,0,108621,214048,136221],[212,2,106323,210991,136421],[213,2,102803,210290,137667],[214,2,101353,207047,139039],[215,2,97634,206265,138838],[216,0,95468,203188,139378],[217,0,92647,202372,136951],[218,0,90005,200560,138996],[219,0,87635,200456,136018],[220,0,88069,197868,133283],[221,0,90215,198672,130254],[222,0,90023,195518,128097],[223,0,86853,196683,126286],[224,0,88555,199723,124698],[225,0,86653,199417,121426],[226,0,86095,202095,118792],[227,0,83624,200794,116157],[228,0,80819,199320,118263],[229,0,78100,201963,117873],[230,0,77643,205663,117172],[231,0,76947,206416,120847],[232,0,76517,203415,123184],[233,0,74687,204649,126274],[234,0,74893,208423,125911],[235,0,72659,208959,128965],[236,0,72451,206822,132105],[237,0,68764,207578,132800],[238,0,67433,205682,129762],[239,0,67672,202482,131867],[240,0,68717,200444,128835],[241,0,70725,197219,128964],[242,0,74053,199042,128559],[243,0,72981,202277,130283],[244,0,73428,200822,133784],[245,0,76630,198946,132870],[246,1,80229,200110,133384],[247,1,80948,200950,129730],[248,1,80606,204666,130505],[249,1,83309,204452,133180],[250,1,85560,202511,130788],[251,1,85159,205171,128101],[252,1,85699,208010,130584],[253,1,88917,206368,131762],[254,1,89900,205998,128093],[255,1,89685,209741,127478],[256,1,91337,210292,130877],[257,1,94315,208220,129715],[258,1,94301,210071,126386],[259,1,94407,213528,127984],[260,1,97002,212362,130521],[261,1,99221,211175,127663],[262,1,98623,214530,125959],[263,1,100464,216136,128897],[264,0,103692,214482,127616],[265,0,104462,213404,131188],[266,2,105201,209710,131625],[267,2,102443,207790,133404],[268,2,102340,204119,134373],[269,2,99168,202106,134926],[270,0,98444,200091,138075],[271,0,95190,198596,136767],[272,0,94600,195007,137900],[273,0,92203,194055,135081],[274,0,94739,193007,132409],[275,0,96149,189483,132240],[276,0,97089,188781,128600],[277,0,98922,190707,125848],[278,0,96190,189948,123295],[279,0,93390,191418,125437],[280,0,94490,195017,124778],[281,0,96714,194512,121717],[282,0,93884,195312,119281],[283,0,92571,198273,121299],[284,0,93437,201932,120751],[285,0,95754,202291,123760],[286,0,98078,199358,122966],[287,0,100258,199898,126062],[288,2,103929,198994,126317],[289,2,103721,195431,127641],[290,2,106496,194743,130157],[291,2,106812,190981,130663],[292,2,108597,189467,133665],[293,0,109377,185755,133465],[294,0,110696,182910,135605],[295,0,113005,180201,134287],[296,1,110826,177299,135457],[297,1,107485,176885,137252],[298,1,109367,175059,140030],[299,1,110982,178303,141217],[300,1,107572,179978,141398],[301,1,106146,176933,143183],[302,1,108852,177288,145829],[303,1,108154,181039,145992],[304,1,104459,180562,146804],[305,1,105588,177741,149101],[306,1,107403,180438,151103],[307,1,104365,182759,151193],[308,1,101653,180730,152907],[309,1,98486,178702,152499],[310,1,96384,181613,151206],[311,1,98477,181760,148039],[312,1,98763,177956,148080],[313,1,94996,177825,147504],[314,1,95343,179768,144230],[315,1,98703,178198,143332],[316,1,96966,176059,140700],[317,1,95265,178951,138903],[318,1,98428,181075,139131],[319,1,100479,178278,137554],[320,1,97857,177843,134825],[321,1,97878,181565,134028],[322,1,101687,181715,134088],[323,1,101866,178787,131662],[324,1,99291,180399,129363],[325,1,101123,183738,129469],[326,1,104516,182144,128792],[327,1,103211,180076,125860],[328,1,102873,183385,123996],[329,1,105906,184225,121826],[330,1,107974,187095,123268],[331,1,107455,189427,120285],[332,1,103881,190149,121404],[333,1,105305,191786,124528],[334,0,107302,194975,124050],[335,2,110161,194258,126483],[336,2,111333,191184,128375],[337,2,112773,190780,131888],[338,0,114489,187441,132532],[339,0,116685,188865,135308],[340,0,116496,186992,138613],[341,1,117716,189914,140731],[342,1,115705,193039,141523],[343,1,118437,195474,140475],[344,1,119173,194201,136943],[345,1,115484,194287,135980],[346,1,114827,197663,137631],[347,1,117819,199428,136081],[348,1,117101,197745,132717],[349,1,113583,199156,132604],[350,1,115255,202357,133801],[351,1,117420,202863,130732],[352,1,114577,201673,128501],[353,1,112279,204358,129920],[354,1,115105,206911,129777],[355,1,115780,206265,126083],[356,1,112033,206285,125381],[357,1,111829,209723,127014],[358,1,114955,211002,125244],[359,1,113962,209746,121786],[360,1,110537,211410,122025],[361,1,112152,214827,122559]],"A":[[121,0,108797,128529,149204],[122,0,106164,130842,147716],[123,0,106371,133679,150254],[124,0,110104,134227,149652],[125,0,109731,137567,147858],[126,0,109897,140399,150437],[127,0,108301,139824,153904],[128,1,110978,137783,155707],[129,1,113801,138658,153296],[130,1,114800,141471,155656],[131,1,114846,138928,158495],[132,1,117381,136707,156728],[133,1,119329,139860,155888],[134,1,118984,140953,159523],[135,1,120156,137505,160640],[136,1,123476,138020,158841],[137,1,123915,141442,160454],[138,1,123165,139947,163872],[139,1,125666,137165,163174],[140,1,128275,139818,162347],[141,1,127908,141315,165830],[142,1,128292,137850,167359],[143,1,131613,137519,165520],[144,1,132828,140959,166618],[145,1,132250,140474,170358],[146,0,134113,137156,170422],[147,0,137483,137449,172173],[148,0,140281,135224,170800],[149,0,142138,134067,173908],[150,0,145664,132626,173754],[151,0,146256,128919,174374],[152,0,142672,127604,174368],[153,0,141525,129991,177102],[154,0,137978,131352,177208],[155,1,135479,133243,179354],[156,1,131737,133283,180006],[157,1,130817,135428,176994],[158,1,132622,133104,174578],[159,1,130726,130176,176102],[160,1,127348,131693,175207],[161,1,128404,132729,171696],[162,1,129110,129092,170833],[163,1,125455,128323,171577],[164,1,124368,131332,169506],[165,1,126415,129847,166658],[166,1,124132,126801,166708],[167,1,121090,129070,166409],[168,1,122549,130945,163435],[169,1,123698,127767,161676],[170,1,120150,126378,161639],[171,1,118696,129611,160228],[172,1,121146,129618,157313],[173,1,120695,125850,156886],[174,1,116884,125921,156809],[175,1,116900,128691,154203],[176,1,119486,126817,152128],[177,1,117309,123691,152228],[178,1,114277,125910,151504],[179,1,115610,127772,148452],[180,1,116531,124500,146715],[181,0,112866,123875,145731],[192,0,119987,129556,142680],[193,0,122597,126791,142464],[194,0,124576,128146,139505],[195,1,124529,131738,140780],[196,1,127832,133157,141961],[197,1,126383,134561,145180],[198,1,124257,131476,145862],[199,1,127335,129291,145359],[200,1,129097,131266,148096],[201,1,126067,130915,150377],[202,1,125926,127155,149822],[203,1,129634,126480,150370],[204,1,129849,128296,153711],[205,1,126880,126317,155058],[206,1,128271,122891,154146],[207,1,131636,123872,155628],[208,1,129701,125147,158640],[209,1,128020,121785,159177],[210,1,131325,120025,158482],[211,1,133163,122162,161045],[212,1,130638,121735,163867],[213,1,130262,117985,163279],[214,1,133994,117257,163179],[215,1,134772,119441,166207],[216,1,132070,117820,168351],[217,1,133306,114299,167515],[218,0,136832,114774,168840],[235,1,143954,123025,164110],[236,1,140236,122252,164023],[237,1,139342,125700,165378],[238,1,141181,127215,162404],[239,1,138506,125742,160115],[240,1,135853,128136,161463],[241,1,137515,130996,159560],[242,1,134983,130430,156764],[243,1,132338,132181,158880],[244,1,134096,135473,158078],[245,1,132615,135193,154576],[246,1,129103,135529,156022],[247,1,129439,139349,156357],[248,1,130199,139352,152624],[249,1,126577,138290,152056],[250,1,125481,141853,152881],[251,1,126640,143069,149455],[252,1,124221,140746,147641],[253,1,121270,141856,149772],[254,1,121495,145496,148664],[255,1,120921,145996,144922],[256,1,121925,149655,145317],[257,1,125244,148577,146882],[258,1,126096,145557,144713],[259,1,126392,147780,141626],[260,1,129365,149740,142982],[261,1,131180,146476,143741],[262,1,130611,145199,140199],[263,1,132085,148354,138649],[264,1,135303,147959,140650],[265,1,135700,144282,139722],[266,1,135327,144916,135986],[267,1,137744,147870,136216],[268,1,140641,145516,137043],[269,1,140995,144345,133427],[270,1,143004,147406,132243],[271,1,145235,147008,135317],[272,1,146023,143344,134613],[273,1,148694,144298,132074],[274,1,150390,146406,134755],[275,1,150046,143609,137316],[276,1,151723,141220,134876],[277,1,154604,143674,134413],[278,1,155103,144038,138175],[279,1,155282,140252,138512],[280,1,158059,140044,135915],[281,1,160019,142883,137537],[282,1,159850,141200,140948],[283,1,160878,137867,139408],[284,1,163834,139470,137618],[285,1,165036,141348,140705],[286,1,164566,138303,142945],[287,1,166795,136187,140692],[288,1,169362,138993,140432],[289,1,169314,139280,144216],[290,1,170048,135562,144498],[291,1,173045,135765,142151],[292,1,174666,138964,143448],[293,1,174419,137790,147064],[294,0,173138,134739,148953],[295,0,173751,133881,152591],[296,0,175794,137037,153172],[297,0,173749,138310,156143],[298,0,174842,135573,158524],[299,2,177920,137008,160305],[300,2,177131,139113,163370],[301,2,179620,139824,166146],[302,2,179304,137635,169232],[303,2,181442,137854,172350],[304,0,184836,136169,172383],[305,0,184565,132409,173006],[306,0,180798,132467,173519],[307,0,177490,132229,171652],[308,0,175999,135521,172887],[309,0,175332,138342,170426],[310,0,177271,141418,171519],[311,0,174809,144194,170654],[312,0,171086,144485,171316],[313,0,170229,145161,167640],[314,0,172705,143051,165658],[315,0,173796,143804,162098],[316,0,175943,141668,159779],[317,0,179704,141892,159509],[318,0,181604,141868,156249],[319,0,181269,138655,154279],[320,0,184994,138606,153418],[321,0,186714,141740,154709],[322,0,184792,144292,152671],[323,0,181918,145787,154676],[324,0,181615,146318,158428],[325,0,183743,144931,161264],[326,0,182755,145133,164926],[327,0,185663,146951,166582],[328,0,184563,146192,170148],[329,0,187448,144666,172064],[330,0,185714,141660,173591],[331,2,183896,140698,170400],[332,2,184632,138809,167194],[333,2,182296,137768,164399],[334,2,181745,134582,162431],[335,2,178933,132581,160836],[336,0,176031,131198,162832],[337,0,173442,133983,162880],[338,0,169755,133411,162182],[339,0,169347,136649,160232],[340,0,168443,140339,160417],[341,0,164687,140014,161047],[342,0,164852,136580,162644],[343,0,165431,135006,159231],[344,0,162513,136601,157379],[345,0,164604,139161,155458],[346,0,167311,137495,153365],[347,0,168058,136497,149777],[348,0,169090,132877,150377],[349,1,165983,131327,148776],[350,1,163627,132213,145943],[351,1,160659,132424,148316],[352,1,162653,134696,150630],[353,1,163982,136715,147686],[354,1,160416,137026,146390],[355,1,159221,138346,149755],[356,1,162108,140758,150342],[357,1,161841,142351,146890],[358,1,158071,142819,147166],[359,1,158668,144499,150524],[360,1,161078,146952,148877],[361,1,158761,147689,145940],[362,1,156159,149111,148353],[363,0,158823,151482,149764],[364,0,158203,150211,153311],[365,1,161356,149079,155081],[366,1,163538,149169,151965],[367,1,166404,151179,153466],[368,1,166758,148598,156241],[369,1,167506,145944,153625],[370,1,169863,148389,151900],[371,1,171640,149284,155142],[372,1,172075,145630,156120],[373,1,174004,145187,152853],[374,1,176391,148090,153405],[375,1,177426,146004,156425],[376,1,177416,142581,154743],[377,1,179354,143909,151743],[378,0,180796,147195,150521],[379,0,178991,150421,149713],[380,0,179472,150046,145944],[381,1,177216,147183,144845],[382,1,174018,147275,146963],[383,1,173058,150915,146325],[384,1,172692,150236,142593],[385,1,170396,147268,143234],[386,1,167947,148851,145668],[387,1,167707,152431,144383],[388,1,166971,151199,140857],[389,1,164452,148724,142290],[390,1,162645,151549,144097],[391,1,162652,153898,141095],[392,1,161571,151287,138547],[393,1,159499,149098,140851],[394,1,157572,151722,142818],[395,1,157823,155189,141267],[396,1,157460,154006,137665],[397,1,154718,151439,138311],[398,1,152750,153894,140454],[399,1,152860,156232,137454],[400,1,151435,153487,135225],[401,1,148694,152546,137699],[402,1,147645,156161,138230],[403,1,147727,156945,134509],[404,1,145762,153864,133461],[405,1,143246,154259,136289],[406,1,142783,157928,135397],[407,1,142346,156766,131803],[408,1,139304,154735,132853],[409,1,137839,157542,134969],[410,1,138148,159863,131972],[411,1,136681,157296,129561],[412,1,133385,157337,131460],[413,1,133450,161149,131657],[414,1,132733,161752,127967],[415,1,130593,158607,127884],[416,1,128390,160020,130655],[417,1,127916,163218,128631],[418,1,125369,161344,126502],[419,1,123366,160343,129573],[420,1,122134,163710,130894],[421,1,123637,163457,134386],[422,1,125721,166609,133908],[423,1,122809,168552,132407],[424,1,120486,167548,135256],[425,1,123101,168652,137791],[426,1,123570,171912,135877],[427,1,119797,172423,135661],[428,1,119354,172187,139433],[429,1,122469,174308,140029],[430,1,121526,177008,137507],[431,1,118083,177519,139065],[432,1,119265,177162,142671],[433,1,120443,180786,142601],[434,1,117062,181717,141083],[435,1,115313,181601,144464],[436,1,117908,183885,146077],[437,1,116983,186780,143790],[438,1,113250,186046,144070],[439,1,112833,185343,147797],[440,1,113925,188905,148564],[441,0,111850,190120,145600],[442,0,108599,189124,147335],[443,0,109868,190090,150816],[444,0,111204,193667,150782],[445,0,108845,194900,148048],[446,0,105613,195121,150058],[447,0,105988,192555,152862],[516,0,115998,198259,159428],[517,1,117965,195662,157452],[518,1,120382,198181,155912],[519,1,122944,197754,158698],[520,1,122974,193940,158563],[521,1,123634,193737,154820],[522,1,125989,196738,154871],[523,1,129591,196189,153814],[524,1,130747,197697,157122],[525,1,128898,194900,158929],[526,1,130713,192287,156836],[527,1,134143,193439,158026],[528,1,133078,193648,161677],[529,1,131952,190017,161886],[530,1,135188,188979,160153],[531,1,137139,190661,162952],[532,1,134940,189007,165588],[533,1,135699,185550,164181],[534,1,139426,186356,164224],[535,1,139987,187061,167919],[536,1,137508,184315,168815],[537,1,139828,181856,167074],[538,1,142798,183509,168795],[539,1,141180,182783,172168],[540,1,141284,179071,171279],[541,1,144652,178853,169507],[542,1,146432,180650,172370],[543,0,145802,177816,174848],[544,0,148900,175774,175667],[545,0,150404,173611,178385],[546,0,151496,175464,181539],[547,0,149880,178658,180292],[548,1,150034,181583,182739],[549,1,147072,182311,184978],[550,1,146553,185772,183481],[551,1,146206,184320,179979],[552,1,143717,181812,181392],[553,1,141750,184727,182854],[554,1,141658,186436,179449],[555,1,140370,183360,177607],[556,1,137292,182620,179721],[557,1,136483,186323,180155],[558,1,136675,186849,176392],[559,1,134771,183585,175901],[560,1,131684,185225,177412],[561,1,132390,188636,175854],[562,1,132571,187249,172317],[563,1,129539,185131,173202],[564,1,127578,188314,173929],[565,1,128698,190003,170701],[566,1,127727,186918,168705],[567,1,124479,186786,170686],[568,1,123979,190496,169994],[569,1,124714,189738,166345],[570,1,122367,186755,166677],[571,1,119518,188715,168273],[572,1,119868,191713,165940],[573,1,119931,189541,162814],[574,1,116809,187615,163846],[575,1,114734,190773,164344],[576,1,115572,192224,160928],[577,1,114411,189858,158165],[578,1,112011,187164,159383],[579,1,112277,183650,160793],[580,1,111232,181893,157577],[581,1,114041,183442,155524],[582,1,116733,182449,158039],[583,1,115894,178744,157796],[584,1,116281,178987,154006],[585,1,120054,179310,154369],[586,1,121761,176059,155338],[587,1,124481,177836,157327],[588,1,122046,180011,159294],[589,1,120516,176890,160839],[590,1,124052,175686,161571],[591,1,125086,179130,162830],[592,1,122296,179201,165418],[593,1,123290,175665,166446],[594,1,126763,176840,167484],[595,1,125551,179852,169475],[596,1,123019,177611,171237],[597,1,125916,175549,172582],[598,1,128035,178628,173236],[599,1,125640,180014,175839],[600,1,125136,176518,177282],[601,1,128903,176257,177814],[602,1,129256,179260,180132],[603,1,126111,178583,182172],[604,1,127080,174931,182693],[605,1,130709,175724,183561],[606,1,129674,178270,186199],[607,1,126951,175910,187476],[608,0,127400,172927,189828],[609,0,128536,170627,186985],[610,0,132311,170203,186979],[611,0,132376,168148,183733],[612,0,136179,167691,183657],[613,1,136137,166613,180001],[614,1,133096,168744,179144],[615,1,135283,171826,178756],[616,1,137357,170151,176034],[617,1,134393,169086,173892],[618,1,132657,172466,174189],[619,1,135806,174435,173338],[620,1,135967,172443,170088],[621,1,132396,173486,169221],[622,1,132895,177263,169177],[623,1,135820,176610,166812],[624,1,133218,175771,164138],[625,1,132539,179415,163213],[626,1,135830,179672,161306],[627,1,133732,178595,158309],[628,1,131946,181968,158463],[629,1,134716,183268,156181],[630,1,134824,180296,153772],[631,1,131167,180580,152716],[632,1,131943,183350,150184],[633,1,134794,182029,148039],[634,0,132760,181957,144781],[635,0,135746,179940,143460],[636,1,135215,176468,144961],[637,1,131687,176645,146413],[638,1,130578,174858,143240],[639,1,132812,171952,144287],[640,1,130889,171682,147566],[641,1,127631,171490,145607],[642,1,129121,168574,143659],[643,1,129947,166715,146888],[644,1,126368,167106,148189],[645,1,124291,165609,145362],[646,1,126766,162704,145096],[647,1,126226,161594,148705],[648,1,124521,158377,147587],[649,1,127678,157609,145583],[650,1,130174,158855,148182],[651,1,128553,157003,151090],[652,1,128154,153729,149181],[653,1,131849,153638,148260],[654,1,132860,154499,151830],[655,1,130654,151726,153220],[656,1,132065,149170,150771],[657,1,135537,150058,152043],[658,1,134254,149682,155610],[659,1,132858,146223,154845],[660,1,136216,145231,153344],[661,1,138004,146323,156528],[662,1,135420,144578,158719],[663,1,135861,141240,156935],[664,1,139657,141388,157065],[665,1,139548,142375,160743],[666,1,137427,139345,161654],[667,1,139588,137075,159490],[668,1,142707,138421,161196],[669,1,141194,137727,164609],[670,1,140960,134033,163726],[671,1,144484,133615,162366],[672,1,146458,135871,164729],[673,1,144120,136293,167699],[674,0,146145,135878,170865],[675,0,149080,134343,168979],[676,0,151352,137406,169258],[677,0,152566,136374,172740],[678,0,155695,134531,171561],[679,0,158283,137196,172424],[680,0,158027,136883,176242],[681,0,160065,140109,176540],[682,0,157769,142841,175175],[683,0,154107,143629,174549],[684,0,153054,143993,170918],[685,0,150622,146862,170420],[686,0,149526,146192,166815],[687,0,147727,142910,167475],[688,0,144415,141187,166724],[689,0,143448,140544,170346],[690,1,139935,141979,169987],[691,1,137782,143690,167382],[692,1,138681,147337,168201],[693,1,142400,146496,168134],[694,1,142181,144244,165070],[695,1,140272,147051,163356],[696,1,143144,149469,164043],[697,1,145811,147027,162838],[698,1,144046,146457,159510],[699,1,143734,150228,159137],[700,1,147458,150620,159855],[701,1,148367,147999,157241],[702,1,145929,149664,154839],[703,1,147871,152934,155067],[704,1,151006,150854,154447],[705,0,152933,152138,157475],[706,1,154975,149388,159167],[707,1,152891,146779,157353],[708,1,155950,144515,157209],[709,1,156463,144664,160984],[710,1,152991,143204,161527],[711,1,153731,140617,158828],[712,1,156851,139441,160664],[713,1,154807,138904,163830],[714,1,152263,136883,161868],[715,1,155014,134716,160395],[716,1,156759,134212,163745],[717,1,153419,133296,165338],[718,0,153163,130223,163078],[719,0,156667,128819,163544],[720,0,158984,131282,161845],[721,0,160959,131346,158596],[722,0,161073,127543,158467],[723,0,158031,125238,158556],[724,0,154707,126253,157000],[725,0,154490,129492,158977],[726,1,155834,131505,156041],[727,1,152780,130821,153855],[728,1,150562,132946,156134],[729,1,152304,136027,154712],[730,1,149814,135986,151822],[731,1,147231,137496,154184],[732,1,149234,140722,154434],[733,1,150129,140709,150730],[734,1,146475,140298,149737],[735,1,145330,142870,152300],[736,1,147884,145404,151052],[737,1,147356,144835,147324],[738,1,143569,144440,147367],[739,1,143216,147157,150005],[740,1,145243,149927,148395],[741,1,143555,149130,145079],[742,1,140142,149875,146594],[743,1,141488,153119,148062],[744,1,142430,154216,144536],[745,1,138891,153399,143350],[746,1,137207,155251,146247],[747,1,139123,158436,147063],[748,1,140493,158926,143534],[749,1,137085,158107,142022],[750,1,135714,161244,143722],[751,1,138663,163454,142805],[752,1,137997,162818,139104],[753,1,134226,162220,138868],[754,1,133335,165168,141138],[755,1,136060,167804,140782],[756,1,135945,167591,136984],[757,1,132224,168326,137244],[758,1,132975,171446,139298],[759,1,135471,172624,136677],[760,1,132936,171769,133972],[761,1,130264,173602,135972],[762,1,132573,176615,136271],[763,1,133312,176422,132537],[764,1,129589,176381,131735],[765,1,128805,179034,134360],[766,1,131107,181557,132674],[767,1,129446,181077,129278],[768,1,125950,181601,130694],[769,1,127070,184590,132774],[770,1,128927,186096,129802],[771,1,125655,186489,127890],[772,1,124078,188309,130850],[875,0,181800,200960,119471],[876,1,179240,198782,121273],[877,1,178508,196661,118183],[878,1,181719,194647,118517],[879,1,181021,193498,122073],[880,1,177328,192919,121313],[881,1,178155,190387,118590],[882,1,180283,188288,120955],[883,1,177539,188210,123606],[884,1,174907,187086,121082],[885,0,177109,184344,119648],[886,0,176692,180599,119209],[887,1,179896,179263,120802],[888,1,180306,181908,123504],[889,1,176935,181191,125130],[890,1,177676,177452,125139],[891,1,181035,177859,126893],[892,1,179564,180102,129591],[893,1,176702,177621,130061],[894,1,178965,174574,130396],[895,1,181055,176514,132925],[896,1,177975,177154,135082],[897,1,176984,173483,135262],[898,1,180639,172566,135887],[899,1,181215,175204,138571],[900,1,178312,173596,140439],[901,1,180204,170293,140552],[902,1,183029,172153,142297],[903,1,180542,172997,145061],[904,1,179371,169393,145525],[905,1,182903,167990,145928],[906,0,183787,170068,149001],[907,0,184497,168425,152349],[908,0,182092,169678,155055],[909,0,183942,168121,158013],[910,0,187628,168917,157463],[911,0,187806,172684,156999],[912,0,191602,172602,156529],[913,1,191945,170019,153760],[914,1,193909,169797,150528],[915,1,190811,169144,148403],[916,1,189057,172277,149671],[917,1,192089,174423,148829],[918,1,192281,173039,145285],[919,1,188524,173504,144901],[920,1,188956,177004,146305],[921,1,191596,177589,143639],[922,1,189061,176523,141005],[923,1,186504,178947,142447],[924,1,189128,181692,142125],[925,1,189341,181233,138355],[926,1,185595,180602,138040],[927,1,184549,183944,139526],[928,1,187074,185660,137243],[929,1,185321,184340,134126],[930,1,181866,185313,135385],[931,1,182887,188782,136580],[932,1,184615,189497,133261],[933,1,181610,188137,131357],[934,1,179123,190191,133383],[935,1,180904,193414,132385],[936,1,180271,192808,128675],[937,1,176580,192431,129517],[938,1,176526,195782,131326],[939,1,178668,197609,128755],[940,1,176321,196608,125912],[941,1,173054,197190,127834],[942,0,172384,200724,129037],[953,0,166051,192077,134083],[954,1,165339,190168,137299],[955,1,167066,187043,135967],[956,1,170107,189134,135038],[957,1,170008,190735,138494],[958,1,170394,187224,139920],[959,1,173696,186902,138045],[960,1,175124,189902,139907],[961,1,173819,188539,143217],[962,1,175482,185136,142825],[963,1,178855,186539,141762],[964,1,178492,189294,144363],[965,1,178503,186717,147159],[966,1,181792,185308,145856],[967,1,183759,188573,145884],[968,1,182319,189675,149238],[969,1,183206,186302,150759],[970,1,186680,186522,149204],[979,0,178600,185615,159310],[980,1,180520,183904,156505],[981,1,178357,180806,157036],[982,1,175261,182638,155776],[983,1,177071,183682,152596],[984,1,178755,180283,152231],[985,1,175331,178624,152200],[986,1,173992,181410,149970],[987,1,176409,180499,147156],[988,1,174246,177448,146352],[989,1,172484,179683,143797],[990,1,175049,178746,141124],[991,1,172881,176116,139336],[992,1,169791,178308,139683],[993,1,171079,180991,137293],[994,1,171209,178483,134412],[995,1,167468,178962,133807],[996,1,167878,181963,131486],[997,1,170345,179993,129327],[998,1,168062,177126,128244],[999,1,164857,177443,126225],[1000,1,163262,174356,127762],[1001,1,164265,175139,131340],[1002,1,162555,178547,131362],[1003,1,159252,177095,130155],[1004,1,159265,174220,132650],[1005,1,159999,176549,135578],[1006,1,157329,178957,134314],[1007,1,154760,176151,134137],[1008,1,155479,175256,137774],[1009,1,154593,178689,139160],[1010,1,151399,178739,137091],[1011,1,150580,175251,138392],[1012,1,151040,176438,141986],[1013,1,148562,179272,141415],[1014,1,145862,176848,140255],[1015,1,146441,174524,143234],[1016,0,146631,177545,145523],[1017,1,142958,177233,146438],[1018,1,143278,173664,147738],[1019,1,146271,174560,149919],[1020,1,144100,177089,151781],[1021,1,141312,174648,152668],[1022,1,143719,171895,153732],[1023,1,145678,174360,155879],[1024,1,142467,175519,157560],[1025,1,141399,171912,158157],[1026,1,144761,171012,159694],[1027,1,144679,174095,161927],[1028,1,141252,173177,163315],[1029,1,142342,169580,163923],[1030,1,145473,170846,165680],[1031,1,143366,173045,167968],[1032,1,141103,170079,168747],[1033,1,144159,167908,169354],[1034,1,145574,170435,171814],[1035,1,142364,170258,173849],[1036,1,142709,166462,174027],[1037,1,146412,165682,174568],[1038,1,147769,168871,176158],[1039,0,150656,167789,178363],[1040,0,149448,164180,178569],[1041,0,152356,162644,176613],[1042,0,154889,162851,179458],[1043,0,156357,159647,180864],[1044,0,159199,158506,183097],[1045,0,162328,156640,182050],[1046,0,161253,153630,184139],[1047,0,157693,152419,183646],[1048,0,156934,152350,187374],[1049,0,156560,156056,188266],[1050,0,153548,157990,186984],[1051,0,154198,161587,188086],[1052,0,157221,163920,188189],[1053,0,157449,163853,191999],[1054,0,158644,160246,192213],[1055,0,160359,160223,188794],[1056,0,163621,161346,190378],[1057,0,166953,159820,191295],[1058,2,168351,156488,190140],[1059,2,166567,153254,189271],[1060,2,167582,149697,188402],[1061,2,167063,148698,184767],[1062,2,167016,145040,183725],[1063,0,168556,144568,180287],[1064,1,166223,142829,177809],[1065,1,163956,141806,180693],[1066,1,166538,139477,182245],[1067,0,166427,139588,186038],[1068,0,170078,138487,186220],[1069,0,171486,141552,184391],[1070,2,170624,144714,186339],[1071,2,172080,148116,185510],[1072,2,171722,151509,187191],[1073,2,170089,154303,185192],[1074,2,168757,157781,185888],[1075,0,165006,158325,185640],[1076,0,163959,161493,183810],[1077,0,160440,162893,183410],[1078,0,160630,163186,179630],[1079,0,158209,164440,176991],[1080,0,157315,162996,173608],[1081,0,159238,164369,170639],[1082,0,155936,164933,168816],[1083,0,153248,166178,171195],[1084,0,150244,168514,171362],[1085,0,151491,171014,173942],[1086,1,150567,173996,171749],[1087,1,149191,174637,168270],[1088,1,152657,174820,166700],[1089,1,153616,171426,168132],[1090,1,150211,169977,167238],[1091,1,150506,171068,163604],[1092,1,153994,169576,163312],[1093,1,152775,166378,164979],[1094,1,149752,166258,162663],[1095,1,151868,166902,159558],[1096,1,153900,163758,160232],[1097,1,150637,161817,160578],[1098,1,149524,162906,157098],[1099,1,152763,161468,155682],[1100,0,151892,158111,157326],[1101,0,155261,158040,159117],[1102,1,155331,157077,162779],[1103,1,151587,157633,163126],[1104,1,151051,154265,164896],[1105,1,153545,155403,167538],[1106,1,151596,158626,168078],[1107,1,148315,156687,168043],[1108,1,149279,154349,170885],[1109,1,150927,157232,172733],[1110,1,147588,159064,172670],[1111,1,145589,156007,173758],[1112,1,147630,155691,176958],[1113,0,147275,159418,177735],[1114,0,145732,159461,181213],[1115,0,145857,162990,182563],[1116,0,147349,166459,182679],[1117,0,150685,165651,184336],[1118,0,150673,161882,184901],[1119,0,152128,158897,183107],[1120,0,150562,156511,180628],[1121,0,148207,153611,181289],[1122,0,148108,150618,178945],[1123,0,145079,150913,176644],[1124,0,143410,153596,178752],[1125,1,141130,155107,176079],[1126,1,141020,153080,172869],[1127,1,138097,155209,171649],[1128,1,140455,158206,171383],[1129,1,141679,156596,168147],[1130,1,138593,158078,166448],[1131,1,140378,161441,166309],[1132,1,143232,159914,164301],[1133,1,140977,157792,162077],[1134,1,138786,160757,161109],[1135,1,141771,163032,160460],[1136,1,143504,160493,158207],[1137,1,140352,159870,156164],[1138,1,139450,163551,155820],[1139,1,142932,164987,155273],[1140,0,145449,162288,154381],[1141,1,143036,160417,152077],[1142,1,140323,162784,150844],[1143,1,142251,166052,150542],[1144,1,145543,164558,149350],[1145,1,143674,162737,146568],[1146,1,141325,165576,145614],[1147,1,144602,167509,145301],[1148,1,146103,165061,142796],[1149,1,142800,164753,140953],[1150,1,142701,168545,140721],[1151,1,146042,168605,138896],[1152,1,144938,165872,136484],[1153,1,141758,167598,135307],[1154,1,143254,171104,135200],[1155,1,146120,169771,133096],[1156,1,143659,167898,130872],[1157,1,141523,171006,130339],[1158,1,144676,172737,129082],[1159,1,145013,170130,126326],[1160,1,141426,170690,125174],[1161,1,142365,173930,123362],[1162,1,143276,171951,120201],[1163,0,140316,173445,118343],[1164,0,140994,171903,114939],[1165,0,137632,170082,115031],[1166,0,135895,172000,112250],[1167,0,135045,168729,110474],[1168,0,137068,165925,112132],[1169,1,136673,164379,115579],[1170,1,139262,163216,118105],[1171,1,139401,159748,116525],[1172,1,140345,161248,113145],[1173,1,142994,163484,114740],[1174,1,145467,160701,115578],[1175,1,144884,158283,112689],[1176,1,145379,160842,109907],[1177,1,148800,162022,111091],[1178,1,150214,158487,111238],[1179,1,149004,157739,107704],[1180,1,150589,160893,106276],[1181,1,154000,160016,107786],[1182,0,154910,156379,107135],[1183,0,157186,154182,105030],[1184,0,157032,150387,104588],[1185,0,159936,148378,105975],[1186,0,161646,145329,104436],[1187,0,160749,141743,105332],[1188,0,164245,140529,104300],[1189,0,163033,137360,102588],[1190,0,166202,135486,101536],[1191,0,167113,133646,98339],[1192,1,169688,131058,97207],[1193,1,167692,127933,98230],[1194,1,170615,126266,100025],[1195,1,170665,129350,102255],[1196,1,166854,129551,102114],[1197,1,166615,126000,103492],[1198,1,167598,127098,107005],[1199,1,165364,130192,106917],[1200,1,162284,127983,107309],[1201,1,163727,126509,110512],[1202,1,164773,129901,111906],[1203,1,161522,131692,111023],[1204,1,158729,129350,112087],[1205,1,156087,129162,114798],[1206,1,157250,125781,116227],[1207,1,160841,127026,116522],[1208,1,160006,130157,118518],[1209,1,157449,128233,120585],[1210,1,160105,125637,121439],[1211,1,162568,128357,122440],[1212,1,159830,130156,124391],[1213,1,159648,127261,126852],[1214,1,163409,126740,126532],[1215,1,163962,130216,127986],[1216,1,161332,129542,130657],[1217,1,163118,126418,131899],[1218,1,166325,128448,132163],[1219,1,164517,130836,134517],[1220,1,163312,127904,136634],[1221,1,166884,126610,136829],[1222,1,168214,130085,137654],[1223,1,165815,130273,140624],[1224,1,166489,126897,142276],[1225,0,169809,127828,143900],[1226,0,169464,128110,147665],[1227,0,171565,128470,150808],[1228,0,173977,125625,151603],[1229,0,172888,123552,148618],[1230,1,174112,119976,148341],[1231,1,177251,119170,146366],[1232,1,175228,117031,143953],[1233,1,172845,119954,143397],[1234,1,175771,122240,142557],[1235,1,177118,119635,140128],[1236,1,173670,119237,138563],[1237,1,173513,123009,138051],[1238,1,176836,123236,136203],[1239,1,175793,120698,133564],[1240,1,172366,122335,133251],[1241,1,174096,125675,132692],[1242,1,176208,124110,129935],[1243,1,173151,122536,128287],[1244,1,171240,125822,128122],[1245,1,174207,127971,127093],[1246,1,175060,125392,124437],[1247,1,171646,125378,122770],[1248,1,171423,129176,122973],[1249,1,174844,129305,121311],[1250,1,173422,127004,118625],[1251,1,170699,129582,117950],[1252,1,173240,132344,117296],[1253,1,175080,130352,114622],[1254,1,171885,128723,113317],[1255,1,170361,132189,112780],[1256,1,173267,133873,110972],[1257,1,173527,131043,108414],[1258,1,169922,131832,107421],[1259,1,169546,135583,108094],[1260,1,173118,136789,107261],[1261,1,175225,138930,109625],[1262,1,174721,142012,107436],[1263,1,170967,142046,108055],[1264,1,171056,140310,111437],[1265,1,171620,143618,113254],[1266,0,168506,145292,111828],[1267,1,166478,143797,114680],[1268,1,166989,145499,118033],[1269,1,166510,142431,120249],[1270,1,169083,140223,118507],[1271,1,171763,142929,118703],[1272,1,171852,142596,122500],[1273,1,170751,138944,122546],[1274,1,174091,137890,121058],[1275,1,176088,139696,123761],[1276,1,174616,137322,126350],[1277,1,175802,134310,124331],[1278,1,179395,135559,124290],[1279,1,179111,136692,127906],[1280,1,177708,133370,129104],[1281,1,180360,131347,127265],[1282,1,183248,133411,128679],[1283,1,182537,132557,132318],[1284,1,181837,128863,131699],[1285,1,185271,128716,130065],[1286,1,186640,130754,132987],[1287,1,184789,128600,135539],[1288,1,187444,125874,135360],[1314,0,185444,139692,137988],[1315,1,183146,136690,137528],[1316,1,179766,138252,138394],[1317,1,179624,140558,135356],[1318,1,178638,137813,132894],[1319,1,176821,135281,135092],[1320,1,174352,138050,135943],[1321,1,173399,138490,132271],[1322,1,171979,134950,132127],[1323,1,168677,136048,133686],[1324,1,168399,138929,131201],[1325,1,167351,136471,128476],[1326,1,163847,136429,129992],[1327,1,162943,139884,128646],[1328,1,164571,139177,125265],[1329,1,161704,136975,124027],[1330,1,158973,136814,126703],[1331,1,158095,140498,126157],[1332,0,156382,139618,122860],[1333,0,152870,140151,124229],[1334,0,151131,142983,122386],[1335,0,149456,145141,125019],[1336,1,152237,145219,127591],[1337,1,155019,146113,125149],[1338,1,152875,148955,123797],[1339,1,152256,150232,127334],[1340,1,155981,150124,128117],[1341,1,157027,151678,124800],[1342,1,154406,154437,124935],[1343,1,155354,155529,128460],[1344,1,159115,155282,127881],[1345,1,158803,157418,124749],[1346,1,156656,159830,126769],[1347,1,159392,160037,129414],[1348,1,161998,160754,126732],[1349,1,159794,163528,125309],[1350,1,159683,165354,128684],[1351,0,163288,165420,129947],[1352,1,163258,168958,131375],[1353,1,160603,168165,133991],[1354,1,162950,165578,135502],[1355,1,165698,168221,135501],[1356,1,163852,170140,138224],[1357,1,163942,167104,140517],[1358,1,167686,166713,139977],[1359,1,168197,170440,140552],[1360,1,165991,170260,143653],[1361,1,168045,167325,144934],[1362,1,171307,169117,144126],[1363,1,170323,172310,145960],[1364,1,169026,170605,149102],[1365,1,171904,168114,149298],[1366,1,174486,170913,149125],[1367,1,172697,172929,151819],[1368,1,172486,169792,153951],[1369,1,176253,169307,154019],[1370,1,176880,172778,155454],[1371,1,174260,172608,158207],[1372,1,174104,168918,159174],[1373,1,177387,167663,157720],[1374,0,179409,168023,160921],[1375,0,177108,165846,163049],[1376,0,178870,162790,164446],[1377,0,177711,159371,163259],[1378,0,176490,156906,165886],[1379,0,175243,153352,165440],[1380,0,172075,153834,167511],[1381,0,171219,157229,165985],[1382,0,169406,157961,162739],[1383,0,172558,159745,161526],[1384,0,174829,156716,161184],[1385,0,177489,155215,158914],[1386,0,174784,154444,156337],[1387,0,172714,157642,156667],[1388,0,174550,160957,156994],[1389,0,175330,164286,155317],[1390,0,179110,163860,155202],[1391,1,179447,163214,151459],[1392,1,177388,164397,148492],[1393,1,176304,160900,147328],[1394,1,175459,160122,150957],[1395,1,173481,163362,151247],[1396,1,171658,162636,147980],[1397,1,170764,159125,149160],[1398,1,169377,160593,152390],[1399,1,167103,162928,150425],[1400,1,165947,160010,148277],[1401,1,165200,158208,151547],[1402,1,163021,161122,152666],[1403,1,161366,161401,149244],[1404,1,159951,157898,149708],[1405,0,159165,158828,153318],[1406,0,160951,156172,155355],[1407,1,161694,157805,158720],[1408,1,162035,161427,157648],[1409,1,160628,162684,160953],[1410,1,163229,160630,162830],[1411,1,166076,162074,160752],[1412,1,164752,165573,161432],[1413,1,164808,164958,165190],[1414,1,168445,163854,164880],[1415,0,169495,167246,163452],[1416,0,168395,169436,166378],[1417,0,171126,171623,167932],[1418,0,172023,169478,170943],[1419,0,174090,166936,169001],[1420,0,177661,165672,169185],[1421,0,180185,166623,166503],[1422,0,182743,164232,165060],[1423,0,186351,164842,166175],[1424,0,187517,165240,162565],[1425,0,185727,168595,162390],[1426,0,187447,171781,163554],[1427,0,185567,173180,166554],[1428,0,186570,175348,169490],[1429,0,187539,173444,172653],[1430,0,185161,173275,175586],[1431,0,182065,172865,173387],[1432,0,181102,169454,171997],[1433,0,177304,169490,171573],[1434,0,176914,172512,169316],[1435,0,176465,171258,165743],[1436,0,172861,170959,164591],[1437,0,170463,173789,163818],[1438,0,166835,174669,164477],[1439,1,166455,175028,160698],[1440,1,166113,171234,160479],[1441,1,162363,171641,161016],[1442,1,161964,173910,157990],[1443,1,164619,172001,156022],[1444,1,162822,168637,156072],[1445,1,159219,169877,156098],[1446,1,159774,172161,153104],[1447,1,161674,169463,151203],[1448,1,158858,166950,151695],[1449,1,156229,169320,150297],[1450,1,158419,170419,147381],[1451,1,159582,166911,146464],[1452,1,156008,165617,146610],[1453,1,154793,168524,144470],[1454,1,157345,168127,141672],[1455,1,156976,164332,141647],[1456,1,153268,164509,140822],[1457,1,154083,167371,138450],[1458,1,156329,164950,136561],[1459,1,153887,162052,136967],[1460,1,150910,163916,135503],[1461,1,152925,165544,132705],[1462,1,153975,162096,131486],[1463,1,150357,160952,131835],[1464,1,149254,163998,129821],[1465,1,151383,162844,126883],[1466,1,149465,159542,126706],[1467,1,145709,160294,126769],[1468,1,145678,159290,123100],[1469,1,146917,155828,124086],[1470,1,145359,155663,127562],[1471,1,141933,156526,126125],[1472,0,142610,154521,122975],[1473,0,139147,152908,122690],[1474,0,140406,149956,120666],[1475,0,136841,148875,119833],[1476,0,136187,151621,117276],[1477,0,139554,152201,115543],[1478,1,143108,153371,116114],[1479,1,146641,153552,114719],[1480,1,147131,149914,115757],[1481,1,144885,148842,112872],[1482,1,147112,150760,110448],[1483,1,150156,149017,111928],[1484,1,148574,145647,111130],[1485,1,147826,146891,107606],[1486,1,151478,147874,107171],[1487,1,152618,144480,108468],[1488,1,150376,142632,106005],[1489,1,151466,145030,103251],[1490,1,155139,144254,103914],[1491,1,154451,140496,103879],[1492,1,154317,140282,100072],[1493,0,157404,142487,99610],[1494,0,160833,140974,100340],[1495,0,161926,144565,99709],[1496,0,159509,147488,99956],[1497,0,160199,149198,96601],[1498,0,156994,151191,97096],[1499,2,154585,149320,94832],[1500,2,153262,145806,94223],[1501,1,151119,144146,91559],[1502,1,147322,144256,91402],[1503,1,146952,140468,91709],[1504,1,147690,140656,95455],[1505,1,145259,143524,96145],[1506,1,142341,141200,96936],[1507,1,144458,138950,99169],[1508,1,145714,142071,100961],[1509,1,142229,143073,102143],[1510,1,141060,139527,102925],[1511,1,143377,138925,105909],[1512,0,142241,142060,107789],[1513,0,139952,142075,110813],[1514,0,136248,142928,110330],[1515,0,136634,146127,112406],[1516,0,139063,147308,109702],[1517,0,138515,145042,106689],[1518,0,135315,143252,105674],[1519,0,132782,140792,107046],[1520,0,133028,137030,107383],[1521,0,130741,136349,104394],[1522,0,131802,135801,100783],[1523,0,134196,138534,99567],[1524,0,132652,138438,96079],[1525,0,129301,139792,97272],[1526,1,130777,142539,99475],[1527,1,134551,142970,99252],[1528,1,134739,142600,95466],[1529,1,131861,145030,94894],[1530,1,133077,147560,97476],[1531,1,136575,147613,95945],[1532,1,135448,149738,92987],[1533,1,133093,151844,95134],[1534,1,135810,154060,96617],[1535,0,138128,156434,94745],[1536,0,141460,155133,93451],[1537,0,144365,156739,91590],[1538,0,144437,156059,87853],[1539,0,147865,154445,87685],[1540,0,149038,151519,85545],[1541,0,147773,147946,85811],[1542,0,150226,146857,88503],[1543,0,151733,150042,89982],[1544,2,149967,150984,93234],[1545,2,151732,152666,96153],[1546,1,151185,151782,99798],[1547,1,149915,155203,100896],[1548,1,147220,155160,98185],[1549,1,145678,151955,99608],[1550,1,145330,152535,103360],[1551,1,144220,156148,102858],[1552,1,141024,154992,101146],[1553,1,140422,152549,104006],[1554,1,140853,155326,106581],[1555,1,138524,157587,104593],[1556,1,135999,154731,104485],[1557,1,136142,154045,108234],[1558,1,135134,157583,109251],[1559,0,133204,160356,107467],[1560,0,132690,158442,104231],[1561,0,131859,160750,101321],[1562,0,130380,160123,97882],[1563,0,131592,161449,94530],[1564,0,131465,165095,93494],[1565,1,133514,166470,96412],[1566,1,136822,164601,96198],[1567,1,138873,167811,96355],[1568,1,137005,168799,99531],[1569,1,138823,165957,101307],[1570,1,142272,167384,100568],[1571,1,140881,170867,101233],[1572,1,139993,169745,104763],[1573,1,143471,168274,105273],[1574,1,145208,171357,103872],[1575,1,143228,173582,106278],[1576,1,143391,171528,109503],[1577,0,145961,168757,109096],[1578,0,149661,169640,109139],[1579,0,151767,170418,106073],[1580,0,151229,167951,103237],[1581,0,154778,168455,101862],[1582,0,153573,167795,98287],[1583,0,153000,164113,99147],[1584,1,149206,164184,98634],[1585,1,149299,165072,94921],[1586,1,148548,161554,93675],[1587,1,146262,160816,96632],[1588,1,144249,163972,95879],[1589,1,142638,162318,92845]],"D":[[27,0,200787,79859,197471],[28,0,202266,79788,200978],[29,1,200250,78163,203737],[30,1,198431,80208,206366],[31,1,200861,79151,209104],[32,1,203993,80210,207223],[33,1,202559,83503,205950],[34,1,201381,84320,209481],[35,1,204983,84081,210685],[36,1,206177,86349,207864],[37,1,203751,89153,208712],[38,1,204430,88443,212392],[39,1,208109,89241,211815],[40,1,207239,92636,210322],[41,1,205115,93420,213392],[42,1,208059,93918,215747],[43,1,210196,95117,212841],[44,1,207947,98213,212821],[45,1,206562,98483,216366],[46,1,209952,98110,218057],[47,1,211437,100783,215796],[48,1,208554,103140,216590],[49,1,208647,102167,220274],[50,1,212365,102977,220625],[51,1,213211,105702,218094],[52,1,210300,107938,219097],[53,1,210672,107259,222816],[54,1,207076,106596,223829],[55,1,207962,105257,227276],[56,1,210686,107855,227884],[57,1,208332,110836,227637],[58,1,206014,108993,230033],[59,1,208915,108772,232487],[60,1,209513,112526,232184],[61,1,205867,113353,232897],[62,1,205477,110941,235814],[63,1,208788,111593,237580],[64,1,208033,115264,238304],[65,1,204383,115430,239478],[66,0,205233,118776,241127],[67,0,205438,121356,238321],[68,2,201804,120547,237476],[69,2,198616,119352,239142],[70,2,195821,117122,237862],[71,2,192551,119041,238007],[72,2,189070,117556,237535],[73,0,187268,118507,234330],[74,1,183598,118417,235313],[75,1,181292,118108,232307],[76,1,178264,119371,234259],[77,1,179653,122523,235879],[78,1,181337,123578,232626],[79,1,178070,123518,230679],[80,1,176282,125320,233519],[81,1,178928,128063,233509],[82,1,179027,128417,229721],[83,1,175236,128606,229405],[84,1,175015,131411,231972],[85,1,177805,133317,230208],[86,1,176012,132921,226869],[87,1,172703,133981,228427],[88,1,174331,137050,229979],[89,1,175834,137944,226597],[90,1,172376,137919,225008],[91,1,171069,139867,228012],[92,1,173582,142637,227307],[93,1,172075,142954,223829],[94,1,168420,142643,224844],[95,1,168873,145659,227116],[96,1,170498,147540,224232],[97,1,167584,146685,221934],[98,1,165012,147824,224502],[99,1,166927,151047,225176],[100,1,166903,151750,221423],[101,1,163322,150838,220493],[102,1,161928,152715,223500],[103,1,163682,155951,222514],[104,1,162765,155653,218825],[105,1,159043,155531,219618],[106,1,159299,158555,221917],[107,1,161382,160648,219510],[108,1,159223,159860,216474],[109,1,156023,160674,218378],[110,1,157190,164310,218693],[111,0,157724,164889,214958],[112,0,155956,167657,213043],[113,0,156244,166366,209434],[114,0,157199,169498,207571],[115,0,157325,169513,203772],[116,0,160156,171995,203133],[117,0,163755,171139,204043],[118,0,165543,173614,201753],[119,0,165731,176152,204589],[120,0,166259,173775,207539],[121,0,168590,171356,205782],[122,2,169224,167947,207341],[123,2,172813,166821,207888],[124,2,173905,163180,207849],[125,2,176556,160827,206502],[126,2,175443,158762,203512],[127,0,177242,155496,202900],[128,0,178441,154536,199405],[129,0,179489,158071,198541],[130,0,182841,159604,197657],[139,0,170764,167999,197233],[140,0,167524,169892,197916],[141,0,167596,169881,201710],[142,2,170396,167504,202690],[143,2,173999,168217,203676],[144,2,176642,165500,203711],[145,0,179304,164675,206301],[146,0,182929,163772,205610],[147,0,184155,161521,208456],[148,0,187623,160443,209595],[149,0,187306,156623,209383],[150,2,190013,155348,211709],[151,2,190767,151628,211665],[152,2,189729,149480,214616],[153,0,189971,145929,215916],[154,0,187057,143455,215778],[155,2,186022,145470,212710],[156,2,187568,144422,209407],[157,2,186883,147885,207993],[158,2,187405,151571,208779],[159,2,184808,152952,211187],[160,0,183966,156173,213004],[161,0,182270,156473,216393],[162,0,181454,160176,215965],[163,0,178175,159556,214108],[164,0,176042,156958,212339],[165,2,175891,155976,208683],[166,2,172684,155885,206643],[167,2,172163,153460,203764],[168,0,169551,154317,201132],[169,0,168813,151749,198391],[170,0,169448,152714,194783],[171,0,165776,152420,193802],[172,0,164879,154952,196539],[173,0,165453,158650,195872],[174,0,166924,160494,198835],[175,0,165642,164030,199197],[176,1,161953,163165,198932],[177,1,159496,164209,201628],[178,1,159212,160714,203122],[179,1,162963,160090,203291],[180,1,163871,163581,204519],[181,1,161239,163442,207260],[182,1,162742,160107,208318],[183,1,166239,161599,208595],[184,1,165166,163970,211389],[185,1,163582,161718,213988],[186,1,166247,159084,213283],[187,0,168999,161626,214006],[188,1,168224,161291,217723],[189,1,169202,157610,217518],[190,1,172905,158510,217346],[191,1,173045,159556,221004],[192,1,171527,156232,222077],[193,1,173924,154481,219692],[194,1,176889,156112,221433],[195,1,175422,155497,224892],[196,1,174979,151779,224184],[197,1,178596,151435,223049],[198,1,179919,153225,226145],[199,1,178327,150690,228499],[200,1,179387,147699,226352],[201,0,182500,148448,224262],[202,0,182352,144945,222735],[203,0,179270,145862,220703],[204,0,178956,145157,216980],[205,0,176663,146788,214395],[206,2,173437,148192,215818],[207,2,171069,149135,213008],[208,2,167591,150606,212571],[209,2,165752,149340,209515],[210,2,163066,151802,208456],[211,0,159837,150912,206706],[212,0,160647,153775,204328],[213,0,163676,151815,203121],[214,0,166711,153478,204671],[215,2,168871,151742,207274],[216,2,170851,153705,209864],[217,2,173651,151798,211591],[218,2,176401,152525,214107],[219,0,179328,152970,213948],[220,0,179613,154766,210616],[221,0,181421,152774,207933],[222,0,181405,152998,204121],[223,0,179084,150611,202333],[224,0,180597,147574,200636],[232,0,179239,145752,190987],[233,0,175999,147561,191805],[234,0,174236,147636,195168],[235,0,170991,145681,195584],[236,0,170709,145730,199382],[237,1,167293,146487,200868],[238,1,166920,146420,204640],[239,1,163252,145420,204370],[240,1,164104,142122,202634],[241,1,166729,141040,205167],[242,1,165921,137965,207285],[243,1,166382,139866,210554],[244,1,163936,142565,209450],[245,1,161331,140070,208244],[246,1,161118,138091,211490],[247,1,160392,141230,213511],[248,1,157883,142614,211033],[249,1,155375,139779,211556],[250,0,154847,136269,212909],[251,0,155429,132964,211063],[252,2,152958,132095,208318],[253,2,151463,129162,206410],[254,2,151533,130426,202837],[255,2,149934,128761,199836],[256,2,150722,130377,196489],[257,2,148095,129993,193762],[258,2,149537,130590,190293],[259,2,147107,131176,187435],[260,0,148426,129072,184555],[261,1,145450,129451,182240],[262,1,145934,130338,178592],[263,1,145588,134098,178993],[264,1,148727,134354,181157],[265,1,150983,133032,178387],[266,1,153735,135365,177234],[267,1,155286,138256,179140],[268,1,152794,138032,182012],[269,1,153882,134442,182702],[270,1,157554,135410,182885],[271,1,156572,138143,185343],[272,1,154553,135675,187432],[273,1,157410,133165,187634],[274,1,159834,135898,188694],[275,1,157276,137233,191185],[276,1,156744,133834,192822],[277,1,160488,133210,193081],[278,1,160935,136635,194686],[279,1,158228,136023,197290],[280,1,159842,132729,198290],[281,1,162913,134765,199274],[282,1,160887,136475,202030],[283,1,160451,133146,203852],[284,0,162506,131493,206586],[285,0,162675,128135,208355],[286,0,159745,129101,210610],[287,0,157287,129553,207712],[288,0,155586,126764,205763],[289,0,154832,127199,202061],[290,0,153509,125266,199080],[291,2,152912,126378,195487],[292,2,149915,125212,193456],[293,2,148568,126075,190010],[294,2,145123,125882,188427],[295,0,143768,125832,184870],[296,0,140349,124115,184874],[297,0,142085,121741,187323],[298,2,144041,122647,190451],[299,2,147224,120704,191152],[300,2,150593,121055,192842],[301,0,153511,122324,190770],[302,0,156012,120112,192611],[303,0,156403,116805,194458],[304,0,155547,118102,197931],[305,0,151712,117779,198068],[306,0,151518,119703,201376],[307,0,153112,122564,203282],[308,0,156863,122179,203808],[309,0,159337,123907,206108],[310,0,160577,126335,203405],[311,1,164267,125888,204152],[312,1,167049,126484,201629],[313,1,166583,123043,200071],[314,1,162779,122875,199892],[315,1,162590,126377,198410],[316,1,165037,125310,195695],[317,1,162617,122533,194722],[318,1,159711,124980,194605],[319,1,161719,127590,192688],[320,1,162770,124993,190110],[321,1,159177,123807,189674],[322,1,157792,127348,189357],[323,1,160290,128044,186561],[324,0,158915,125056,184605],[325,0,155170,125805,184420],[326,0,153379,126391,181114],[327,0,150178,128300,180376],[328,0,147287,126395,178784],[329,0,143568,125889,179354],[330,0,140765,127908,180905],[331,0,140511,129649,184280],[332,1,138629,128075,187199],[333,1,138820,130059,190435],[334,1,136354,127795,192258],[335,1,138517,124711,191716],[336,1,141692,126682,192394],[337,1,140458,128110,195692],[338,1,138936,124852,196943],[339,1,142312,123155,196455],[340,1,144085,125985,198286],[341,1,141641,125982,201204],[342,1,141792,122201,201632],[343,1,145591,122223,201892],[344,1,145445,124744,204753],[345,0,143265,122339,206796],[346,0,145504,119260,206491],[347,0,146849,118839,210058],[348,0,148523,115500,209411],[349,0,151716,117474,208778],[350,0,153883,119873,210766],[351,0,152824,123487,210223],[352,0,153361,126954,211682],[353,0,149924,127185,213364],[354,0,149962,130922,212663],[355,2,149009,133326,209852],[356,2,147226,131373,207119],[357,2,147398,133347,203881],[358,2,146727,132671,200204],[359,2,148606,134605,197517],[360,2,146752,134544,194197],[361,2,148934,135357,191177],[362,2,146732,136133,188179],[363,0,145920,138915,185724],[364,0,142144,139356,185767],[365,0,138795,137722,185304],[366,0,135095,137812,186064],[367,0,134703,135014,188642],[368,0,134256,136028,192281],[369,1,133775,132530,193774],[370,1,131587,133868,196579],[371,1,130338,130359,197388],[372,1,133867,129035,197942],[373,1,134820,131875,200289],[374,1,131560,131553,202227],[375,1,131999,127789,202607],[376,1,135697,127716,203459],[377,1,136249,130886,205531],[378,0,133067,132480,206854],[379,0,134915,133571,210015],[380,0,137859,135041,208038],[381,0,140507,132738,209485],[382,0,142535,132866,206238],[383,2,143776,136010,204510],[384,2,143745,136326,200724],[385,2,146315,138497,198942],[386,2,145740,138994,195218],[387,2,148206,140116,192546],[388,2,147427,141478,189078],[389,2,150550,140783,187020],[390,0,151341,141934,183497],[391,0,150293,144536,180948],[392,0,146651,143663,180311],[393,0,143223,145292,180187],[394,0,141129,142596,181857],[395,0,138744,143099,184785],[396,1,140457,143697,188129],[397,1,137156,144114,189984],[398,1,136726,140527,191175],[399,1,140440,140347,192003],[400,1,140159,143417,194234],[401,1,136969,142092,195845],[402,1,138673,138891,197012],[403,1,141429,140970,198607],[404,1,139478,142710,201371],[405,1,136523,140380,201657],[406,1,139165,138203,203377],[407,0,141377,140785,205148],[408,0,144080,140989,202507],[409,0,145440,143668,200199],[410,2,145611,144165,196431],[411,2,148794,144557,194374],[412,2,149673,145358,190767],[413,2,152891,144160,189123],[414,0,152947,145550,185556],[415,1,156703,145196,184933],[416,1,159940,143741,186298],[417,1,160707,146913,188252],[418,1,157544,146398,190310],[419,1,158415,142839,191395],[420,1,161032,143804,193991],[421,1,158797,146055,196096],[422,1,155309,144587,195635],[423,1,156307,141105,196853],[424,0,157450,142400,200262],[425,1,154556,144765,201072],[426,1,152364,141925,202371],[427,1,154258,142087,205681],[428,1,152574,145421,206435],[429,1,149190,143677,206577],[430,1,150475,140718,208602],[431,1,151917,143017,211264],[432,1,148583,144677,212031],[433,1,147597,142297,214884],[434,1,151179,142490,216153],[435,1,151038,146238,216824],[436,1,147564,146028,218385],[437,1,148895,143507,220907],[438,1,150910,146270,222558],[439,1,153973,145745,224737],[440,1,153415,141974,224874],[441,1,154626,141829,221254],[442,1,157973,143437,222188],[443,0,159928,140194,222449],[444,0,163576,139962,221409],[445,2,164227,137257,218811],[446,2,167441,135908,217311],[447,0,168040,134946,213692],[448,0,169812,131984,212160],[449,0,173536,132126,211451],[450,2,174228,134269,208390],[451,2,177143,136156,206884],[452,0,177094,139826,207846],[453,0,176427,142210,204969],[454,0,179384,144436,205921],[455,0,181856,141505,205762],[456,0,182060,140695,209467],[457,0,181698,136897,209432],[458,2,179009,134584,210790],[459,2,176640,136560,213030],[460,2,173208,136430,214632],[461,2,170955,139443,215117],[462,2,168595,140508,217860],[463,2,165280,141928,216734],[464,2,162627,144288,218107],[465,2,159823,146081,216223],[466,2,159131,149805,216578],[467,2,155559,151141,216670],[468,0,154004,154434,215527],[469,0,152440,155923,218663],[470,0,151807,159488,217493],[471,0,148590,160597,219146],[472,0,148506,157404,221223],[473,0,148264,159531,224379],[474,0,144775,160697,223360],[475,0,144034,158079,220644],[476,0,142583,160398,218008],[477,0,144240,159481,214684],[478,0,144663,155683,215057],[479,0,144632,155296,211243],[480,0,148340,155084,210328],[481,0,149304,153784,213784],[482,0,148745,150107,212910],[483,0,152004,149887,210927],[484,2,155458,149371,212416],[485,2,157953,152211,212161],[486,2,160730,149699,211580],[487,2,162836,146963,213133],[488,2,165698,147352,215598],[489,2,168753,145150,215264],[490,2,172047,144401,217009],[491,2,174629,141948,215676],[492,2,176405,139287,217733],[493,2,179410,137543,216205],[494,1,179880,133801,216491],[495,1,183435,134564,217612],[496,1,181915,136344,220616],[497,1,180089,133134,221544],[498,1,183232,131037,221054],[499,1,185130,133140,223603],[500,1,182615,132156,226302],[501,0,183298,128431,225694],[502,0,187040,127835,226134],[503,0,188326,124564,224720],[504,0,192014,124491,225695],[505,0,191262,122818,229033],[506,0,189583,119949,227152],[507,0,191042,117216,224995],[508,0,191483,118084,221296],[509,0,188623,115611,220752],[510,0,186287,117533,223083],[511,2,184174,120471,221973],[512,2,181024,122481,222619],[513,2,178065,122838,220297],[514,2,174801,124768,220572],[515,2,171478,123949,218936],[516,0,168349,125707,217631],[517,0,164678,124695,218073],[518,0,164755,124022,214332],[519,0,167738,121725,214945],[520,0,170365,123937,213310],[521,2,173714,124525,215000],[522,2,174535,127957,216356],[523,2,177935,126603,217441],[524,0,179936,123674,216051],[525,0,183522,122900,214983],[526,0,182182,121811,211582],[527,0,180318,125075,210895],[528,0,182247,127089,208324],[529,0,181900,130691,207093],[530,0,180631,129506,203708],[531,0,177156,129312,202171],[532,0,175540,125885,202240],[533,0,175014,124518,198750],[534,0,172056,122728,197188],[535,0,172013,120591,194062],[536,0,174483,120584,191178],[537,0,175860,123876,189774],[538,0,175471,123649,185987],[539,0,175963,126960,184153],[540,0,177133,127267,180547],[553,0,175406,134539,199754],[554,0,172097,136121,200763],[555,0,170765,132890,202341],[556,0,171410,131971,205992],[557,0,173995,129342,206910],[558,0,171504,126864,208369],[559,0,173414,123640,209047],[560,1,171501,120898,210833],[561,1,173036,119163,213835],[562,1,172670,115737,212221],[563,1,174534,117093,209175],[564,1,177322,118833,211106],[565,1,178722,115473,212241],[566,0,178102,111777,211595],[567,0,174432,110897,212025],[568,1,173536,108125,214465],[569,1,170401,106590,215940],[570,1,171507,107788,219388],[571,1,172260,111373,218327],[572,1,168679,111761,217075],[573,1,167225,111172,220535],[574,1,169902,113444,222005],[575,1,168973,116108,219451],[576,1,165261,115795,220245],[577,1,165983,116010,223975],[578,1,167952,119213,223362],[579,1,165276,120763,221132],[580,1,162564,120662,223809],[581,0,165016,121955,226419],[582,0,165735,119366,229104],[583,0,169126,118839,230719],[584,2,170763,115433,230725],[585,2,173840,113372,229966],[586,2,174714,110201,228077],[587,2,177844,108068,227679],[588,2,177912,105805,224633],[589,2,180121,104524,221827],[590,2,180210,106565,218622],[591,2,182282,106416,215463],[592,2,184098,109684,214793],[593,2,185201,111072,211443],[594,0,188781,112322,211419],[595,0,189784,115949,210897],[596,0,190778,115079,207338],[597,0,187800,113283,205843],[598,0,189688,110066,205082],[599,0,189489,108002,208276],[600,2,186766,106914,210694],[601,2,187436,105597,214197],[602,2,185205,104579,217100],[603,2,185534,105875,220643],[604,2,183670,106547,223852],[605,2,181936,109922,224051],[606,2,179829,111686,226677],[607,2,177277,114347,225736],[608,2,176186,116734,228500],[609,2,173558,119337,227627],[610,2,171437,121917,229436],[611,2,168948,124537,228222],[612,0,169780,128236,228292],[613,0,166873,129877,230123],[614,0,167701,133201,228488],[615,0,166770,132015,224992],[616,0,165556,128974,223056],[617,0,169119,127741,222462],[618,2,170507,124587,224063],[619,2,174215,124058,224736],[620,2,176023,120714,224869],[621,2,179613,119719,225607],[622,2,181115,116629,223981],[623,2,183747,115106,226236],[624,2,185415,111725,225671],[625,0,186862,109486,228358],[626,0,190523,109977,229430],[627,0,189778,113721,229394],[628,0,187825,114175,232638],[629,2,191156,115405,234050],[630,2,193745,117823,232704],[631,2,197216,119076,233585],[632,2,197291,122513,235231],[633,2,200780,123997,235428],[634,0,201691,125345,238876],[635,0,205018,127190,238884],[636,0,205770,130744,240015],[637,0,209544,130483,240485],[638,1,211839,132565,238292],[639,1,214814,130469,237180],[640,1,212757,127307,236610],[641,1,210596,129245,234119],[642,1,213259,131393,232438],[643,1,215217,128306,231363],[644,1,212116,126771,229774],[645,1,211605,129969,227775],[646,1,215166,129720,226432],[647,1,214275,126493,224594],[648,1,212016,128436,222194],[649,1,214906,130400,220666],[650,1,215304,129646,216929],[651,1,219107,129773,217186],[652,1,218860,126915,219719],[653,1,217006,124664,217244],[654,1,220209,122798,216342],[655,1,220111,120753,219557],[656,1,216493,121361,220641],[657,1,214960,120566,217247],[658,2,212782,122701,215001],[659,2,210169,124034,217433],[660,0,206700,125306,216541],[661,0,204129,126998,218761],[662,0,200349,127097,218534],[663,0,198923,130519,217595],[664,0,196708,130900,220665],[665,0,195217,134135,222000],[666,0,197343,134399,225120],[667,0,196346,138089,225319],[668,0,195813,141161,223213],[669,0,199258,142762,222987],[670,0,200536,139546,221348],[671,0,198787,139177,217985],[672,0,198807,135902,216062],[673,0,200361,135740,212598],[674,0,198865,132527,211105],[675,0,202279,131526,209720],[676,0,204388,130669,212837],[677,0,207511,131948,211060],[678,1,207232,135321,212820],[679,1,204850,134392,215651],[680,1,207612,132490,217450],[681,1,209896,135530,217247],[682,1,207061,137742,218495],[683,1,206141,135319,221287],[684,1,209570,134727,222819],[685,1,210548,138406,222598],[686,1,207266,139208,224386],[687,1,207631,137089,227532],[688,1,211173,138260,228322],[689,0,210319,141895,227505],[690,0,207421,141849,229979],[691,0,206877,141174,233664],[692,0,206498,137403,234236],[693,0,203554,137965,236605],[694,0,201368,138650,233517],[695,0,199462,141678,234869],[696,0,196917,141912,232046],[697,0,196402,138335,230852],[698,0,196191,134734,231970],[699,1,199219,132649,232880],[700,1,197307,129360,232555],[701,1,197670,129298,228769],[702,1,201278,130519,229069],[703,1,202410,128318,231964],[704,1,201115,125259,230099],[705,1,203077,125913,226901],[706,1,206175,126906,228882],[707,1,205933,123781,231048],[708,1,205773,121492,228017],[709,1,208811,123244,226536],[710,1,210871,121837,229395],[711,1,209295,118404,228974],[712,1,209924,118132,225228],[713,1,213436,119548,225640],[714,1,214214,116933,228293],[715,1,213235,114286,225723],[716,1,215086,115811,222761],[717,1,218278,116376,224755],[718,1,218529,113348,227039],[719,1,217228,110742,224562],[720,0,216993,111970,220967],[721,0,220492,113480,220973],[722,0,222145,110156,221847],[723,0,221033,108579,218544],[724,0,221842,111244,215963],[725,0,220763,109098,212998],[726,0,218870,105839,212479],[727,0,218673,103907,209212],[728,0,214891,103509,209217],[729,2,214089,106945,210681],[730,2,213808,110183,208708],[731,2,212312,112423,211417],[732,2,211210,112420,215051],[733,2,208293,114568,216194],[734,2,206502,115238,219472],[735,2,203220,117170,219664],[736,2,201975,118341,223048],[737,0,198678,119581,224471],[738,0,200393,122861,225355],[739,0,200763,123733,221690],[740,0,204368,123032,220679],[741,2,205641,120474,218169],[742,2,209325,119713,217630],[743,2,211231,117827,214926],[744,0,214695,116687,215984],[745,1,216475,117036,212602],[746,1,216279,120785,212007],[747,1,216463,120146,208259],[748,1,213429,117858,208646],[749,1,211360,120779,209940],[750,1,211015,122070,206382],[751,1,208937,118998,205452],[752,1,206467,119566,208307],[753,0,203047,120170,206741],[754,0,200992,119867,209938],[755,0,199043,122755,211420],[756,0,201030,124508,214188],[757,1,197828,124475,216252],[758,1,197856,121160,218111],[759,1,194063,120915,218381],[760,1,193764,121051,214566],[761,1,196120,118129,213844],[762,1,194324,115149,212313],[763,1,196996,112629,213320],[764,1,196958,113952,216894],[765,1,193230,113303,217264],[766,1,193426,109835,215697],[767,1,196227,108803,218065],[768,1,194277,109657,221227],[769,1,191298,107466,220314],[770,1,193410,104453,219331],[771,0,195229,102426,221982],[772,0,197968,101409,219527],[773,0,200240,102840,216836],[774,2,198573,104814,214040],[775,2,199935,104960,210492],[776,2,199118,108088,208482],[777,0,199068,107690,204713],[778,0,200782,110460,202718],[779,0,198687,112446,200285],[780,0,198713,111593,196587],[781,0,198663,113823,193474],[782,0,202076,115288,194437],[783,0,200400,117627,196951],[784,0,203735,118998,198088],[785,0,206810,116889,198814],[786,0,205513,113747,200498],[787,0,206312,110822,198224],[788,0,209885,109874,199149],[789,0,211526,112904,200797],[790,0,209051,113034,203715],[791,0,208411,109465,204884],[792,2,205510,107595,206455],[793,2,204077,109150,209610],[794,2,203670,106895,212655],[795,2,202346,108217,215961],[796,2,201296,107002,219401],[797,2,199792,108951,222289],[798,0,201578,108851,225637],[799,0,199551,107654,228625],[800,2,200477,108665,232171],[801,2,199070,107755,235584],[802,0,199354,110217,238465],[803,0,196851,109053,241104],[804,0,195271,106286,239067],[805,0,193800,108786,236591],[806,2,194448,108270,232888],[807,2,195865,111223,230955],[808,0,197038,111634,227352],[809,0,199060,114862,227259],[810,2,201047,114361,224057],[811,2,201748,112158,221048],[812,2,205143,110994,219800],[813,2,206237,109328,216602],[814,2,208663,109046,213711],[815,2,208619,109378,209924],[816,2,209741,105997,208590],[817,1,211804,106163,205406],[818,1,209974,104561,202488],[819,1,213182,103383,200794],[820,1,214444,101579,203900],[821,1,211048,99910,204351],[822,1,211232,98376,200861],[823,1,214494,96569,201631],[824,1,213047,94972,204769],[825,1,209762,94187,203002],[826,1,211436,92167,200238],[827,1,213859,90291,202509],[843,0,210513,92184,194514],[844,0,208731,93263,191317],[845,0,207404,89723,190900],[846,0,205110,89054,187945],[847,0,203230,86225,189706],[848,2,202505,87283,193302],[849,2,201457,90644,194770],[850,2,202275,91848,198291],[851,2,200838,95172,199483],[852,2,200201,96724,202895],[853,2,197173,98914,203603],[854,2,196206,100904,206680],[855,0,192874,101481,208423],[856,0,191096,103123,205501],[857,0,192449,101206,202523],[858,0,195396,103462,201659],[859,2,198538,101967,200140],[860,2,201723,102195,202215],[861,2,203929,99353,200923],[862,0,204002,97366,197694],[863,0,205891,94681,195781],[864,0,206152,96052,192235],[865,0,208121,99358,192197],[866,0,205029,100577,190306],[867,0,202412,100537,193053],[868,0,205040,102153,195288],[869,0,205265,104984,192749],[870,0,201601,105782,193478],[871,0,202026,105887,197253],[872,0,199248,106944,199603],[873,0,196432,106066,197201],[874,1,193107,104380,197883],[875,1,193505,100699,197064],[876,1,190217,100715,195162],[877,1,191750,103091,192622],[878,1,194654,100713,191886],[879,1,193007,97288,192349],[880,1,189200,97615,192201],[881,1,188532,93872,191936],[882,1,190323,93062,195199],[883,1,189137,96136,197119],[884,1,185467,95532,196303],[885,1,185724,91920,197466],[886,1,187219,92990,200805],[887,1,184154,95145,201501],[888,1,181758,92274,200766],[889,1,183590,89736,202959],[890,0,183287,92264,205810],[891,0,186896,93418,206110],[892,2,186204,97106,205411],[893,2,183007,98904,206356],[894,2,182129,102367,205089],[895,2,179893,105235,206208],[896,2,178731,107756,203600],[897,2,178078,111398,204473],[898,2,177067,114659,202811],[899,2,179125,117862,202986],[900,0,176947,120930,202446],[901,0,179825,123458,202616],[902,0,182451,122697,199974],[903,2,183991,124275,196890],[904,2,182427,122685,193836],[905,0,183481,122635,190186],[906,0,180686,123687,187792],[907,0,179628,121188,185158],[908,0,178241,121407,181638],[909,0,174470,121589,181232],[970,0,186279,130028,189787],[971,0,184213,127458,191690],[972,2,180762,127453,193277],[973,2,179279,125797,196369],[974,0,177439,122484,196175],[975,2,177022,119201,198055],[976,2,179742,116550,198017],[977,2,179317,112975,199213],[978,2,182102,111821,201535],[979,2,182901,108146,202067],[980,2,185377,106714,204565],[981,2,186450,103134,205207],[982,2,187312,101431,208482],[983,2,187867,97998,209985],[984,0,184543,96224,210511],[985,0,185362,92891,212159],[986,0,187617,92218,215133],[987,0,189063,89081,213512],[988,0,192635,89174,212223],[989,2,193121,86211,209855],[990,2,191373,86543,206484],[991,2,191558,84158,203534],[992,2,189513,83350,200466],[993,2,189341,83143,196694],[994,2,188272,85927,194324],[995,0,186123,84768,191388],[996,0,186394,87533,188788],[997,0,184942,85294,186068],[998,0,186414,82347,184119],[999,0,189432,82592,186446],[1000,0,190429,82375,190111],[1001,2,192635,84378,192480],[1002,2,193310,83228,196047],[1003,2,194231,85735,198756],[1004,2,195207,85756,202418],[1005,2,194903,88864,204586],[1006,2,196507,89195,208009],[1007,2,196419,92244,210279],[1008,0,199516,93336,212176],[1009,0,199448,93569,215962],[1010,0,199270,96846,217897],[1011,0,198693,98916,214752],[1012,0,196076,99740,212117],[1013,2,197822,97915,209260],[1014,2,196767,94930,207159],[1015,2,198958,92688,204992],[1016,2,197360,91009,201968],[1017,2,198946,88709,199377],[1018,2,197306,88079,195990],[1019,2,198238,86782,192566],[1020,0,199052,89285,189842],[1021,0,196077,91013,188235],[1022,0,197461,90077,184809],[1023,0,196582,86405,185282],[1024,0,192846,87159,185092],[1025,0,192086,89640,182256],[1026,0,189434,91575,184168],[1027,0,189520,95241,185230],[1028,0,186157,96378,186584],[1029,0,185114,99919,187493],[1030,0,187496,101548,189951],[1031,0,186284,102111,193513],[1032,0,186465,105842,194263],[1033,0,186983,107248,197772],[1034,0,187152,111008,197244],[1035,0,185068,114181,197304],[1036,2,182276,113192,194914],[1037,2,179958,115983,193800],[1038,2,176348,114991,194481],[1039,0,172888,116532,194737],[1040,0,171354,114348,197448],[1041,0,169626,113730,199659],[1042,0,166309,113693,197817],[1043,0,163920,116205,199448],[1044,0,160708,114723,198015],[1045,0,160809,111879,200550],[1046,0,162598,113941,203213],[1047,0,159405,115930,203841],[1048,0,157423,112716,204332],[1049,0,159302,112077,207607],[1050,0,160881,115430,208508],[1051,0,163177,115823,211483],[1052,0,161599,116807,214785],[1053,0,161389,120544,215427],[1054,0,159633,122980,217747],[1055,0,158187,126242,216486],[1056,0,157585,129545,218255],[1057,0,154714,129501,220739],[1058,0,153769,133176,220195],[1059,0,151313,133924,217382],[1060,0,149819,137359,216683],[1061,0,146923,137165,214230],[1062,0,143153,137640,214046],[1063,0,142658,140785,216119],[1064,0,139137,142201,216252],[1065,0,140390,145800,216522],[1066,0,142055,145534,213102],[1067,0,140710,147996,210545],[1068,0,141457,146405,207130],[1069,0,139115,148891,205447],[1070,0,141701,150004,202857],[1071,0,141221,147000,200611],[1072,0,144040,147515,198154],[1073,0,142599,150134,195862],[1074,0,141263,153107,197807],[1075,0,143401,155303,195515],[1076,0,142296,153556,192314]]},"ions":[[157074,154236,156140],[142592,133308,182045]]};
  /* END DEPOSITED STRUCTURE */
  // Independent frame. Extracellular side of this recombinant assembly is up.
  const molecule = traceProtein(
    ([x, y, z]) => [x - 145, z - 157, 154 - y],
    { A: 'alpha1', C: 'beta3', D: 'delta' },
    make,
    'caSites',
    { A: '7UHG chain A | alpha1D', C: '7UHG chain C | beta3', D: '7UHG chain D | alpha2-delta1' },
  );
  const featured = ves.find((v) => v.p.y > 0.18 && v.p.z > 0.06) ?? ves[0];
  const pins = [
    { id: 'dense', label: 'Ribbon', at: [-0.106, 0.153, 0.062], side: 'left' },
    { id: 'tethered', label: 'Tethered vesicle', at: featured.p.toArray(), side: 'right' },
    { id: 'dock', label: 'Release site', at: [Rx, 0.026, Rz], side: 'right' },
    { id: 'pre', label: 'Hair-cell membrane', at: [-0.26, 0.003, 0.069], side: 'left' },
    { id: 'calcium', label: 'CaV1.3', at: channelSites[15].toArray(), side: 'right' },
    { id: 'release', label: 'Glutamate', at: [Rx, -0.007, Rz], side: 'left' },
    {
      id: 'ampa',
      label: 'AMPA receptor',
      at: near[0].site
        .clone()
        .add(V(0, 0.01, 0))
        .toArray(),
      side: 'right',
    },
    { id: 'bouton', label: 'Afferent bouton', at: [-0.166, -0.129, 0.086], side: 'left' },
    { id: 'alpha1', label: 'α1D', at: molecule.chains.A.centers[443], side: 'right' },
    { id: 'beta3', label: 'β3', at: molecule.chains.C.centers[153], side: 'left' },
    { id: 'delta', label: 'α2δ1', at: molecule.chains.D.centers[265], side: 'right' },
    { id: 'caSites', label: 'Calcium', at: molecule.ions[0], side: 'left' },
  ];
  const views = [
    { name: 'Contact', target: [0, 0.025, -0.032], dir: [0.2, 0.091, 1], span: 0.817 },
    { name: 'Fusion pore', target: [Rx, 0.01, 0.065], dir: [-0.155, 0.018, 1], span: 0.151, hide: mol },
    {
      name: 'Channels',
      target: [0, 0.004, 0],
      dir: [0.035, 1, 0.35],
      span: 0.485,
      hide: [...mol, 'dense', 'tethered'],
    },
    {
      name: 'Receptors',
      target: [0, -0.019, -0.01],
      dir: [-0.07, 1, 0.54],
      span: 0.772,
      hide: [...mol, 'dense', 'tethered', 'dock', 'pre', 'calcium', 'release'],
    },
    {
      name: 'Human channel',
      target: [0, 0, 0],
      dir: [0.235, 0.065, 1],
      span: 0.0236,
      hide: anatomy,
      show: mol,
    },
  ];
  return { root, layers, pins, views, unit: 'µm', step, metrics, molecule };
}
