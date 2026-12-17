import * as THREE from 'three';

// Inner hair cell bundle. See notes/bundle.md for scale and provenance.
export default function bundle(opts = {}) {
  const T = THREE,
    V = (...a) => new T.Vector3(...a),
    C = (c) => new T.Color(c),
    root = new T.Group(),
    pi = Math.PI,
    large = opts.detail === 'print';
  root.name = 'Inner hair cell | sensory pole';
  let seed = 73171;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const layers = [
    {
      id: 'tall',
      name: 'Tall row',
      color: '#ffc272',
      on: true,
      info: 'Deflection toward the tallest row increases tip-link tension. A mature mammalian cochlear bundle lacks the kinocilium found in developing cells.',
    },
    {
      id: 'mid',
      name: 'Middle row',
      color: '#f29854',
      on: true,
      info: 'A middle stereocilium bears a channel at its tip and an insertion on its shaft for the link from the shortest row.',
    },
    {
      id: 'short',
      name: 'Short row',
      color: '#df7550',
      on: true,
      info: 'The shorter tips rise toward their taller partners. Each membrane tapers toward a narrow pivot at the cell surface.',
    },
    {
      id: 'links',
      name: 'Tip links',
      color: '#b8f0ce',
      on: true,
      info: 'From the shorter tip, PCDH15 meets CDH23 descending from a taller neighbor. The Mouse bond view resolves one pair of binding fragments.',
    },
    {
      id: 'gate',
      name: 'MET sites',
      color: '#33dacd',
      on: true,
      info: 'The mechanotransduction channel complex lies at the lower end of a tip link. The turquoise rings mark sites. Each ring represents a location, with molecular number and architecture unresolved here.',
    },
    {
      id: 'ions',
      name: 'Cation entry',
      color: '#fcf7a6',
      on: true,
      info: 'Positive deflection favors entry from endolymph. Bright markers illustrate inward current, carried mainly by K⁺ with a smaller Ca²⁺ component. Their size, number and speed are arbitrary.',
    },
    {
      id: 'filaments',
      name: 'Actin cores',
      color: '#efdaa0',
      on: true,
      info: 'Switch to Actin to see the parallel bundles inside the membranes. The drawing samples a few thick strands to stand in for many cross-linked filaments.',
    },
    {
      id: 'roots',
      name: 'Rootlets',
      color: '#a5cebe',
      on: true,
      info: 'Dense actin rootlets extend through the taper into the cuticular plate. These roots retain their positions while shaft tilt is exaggerated.',
    },
    {
      id: 'plate',
      name: 'Cuticular plate',
      color: '#5f9c9b',
      on: true,
      info: 'This meshwork just under the apical membrane supports the stereocilia. Its cut edge exposes the depth of the rootlets.',
    },
    {
      id: 'cdh23',
      name: 'Mouse CDH23',
      color: '#f1ae56',
      on: false,
      info: 'Mouse cadherin 23, chain A of PDB 4AXW. This experimental X-ray model covers the first two extracellular cadherin repeats.',
    },
    {
      id: 'pcdh15',
      name: 'Mouse PCDH15',
      color: '#5acbc0',
      on: false,
      info: 'Mouse protocadherin 15, chain B of PDB 4AXW. The two resolved fragments make the connection at one end of each protein.',
    },
    {
      id: 'boundCa',
      name: 'Bound calcium',
      color: '#faf6ab',
      on: false,
      info: 'Seven calcium positions from the 4AXW crystal. They stabilize the extracellular protein structure. They are separate from the ions entering the hair cell.',
    },
  ];
  const colors = Object.fromEntries(layers.map((l) => [l.id, l.color]));
  function make(geo, id, name, extra = {}, n = 0) {
    const mat = new T.MeshStandardMaterial({
      color: colors[id],
      roughness: 0.53,
      metalness: 0.01,
      side: T.DoubleSide,
      ...extra,
    });
    const obj = n ? new T.InstancedMesh(geo, mat, n) : new T.Mesh(geo, mat);
    obj.name = name;
    obj.userData.layer = id;
    if (n) obj.frustumCulled = false;
    root.add(obj);
    return obj;
  }
  const yAxis = V(0, 1, 0),
    xAxis = V(1, 0, 0),
    tmpMatrix = new T.Matrix4(),
    q0 = new T.Quaternion();
  function place(obj, index, pos, rot = q0, size = V(1, 1, 1)) {
    obj.setMatrixAt(index, tmpMatrix.compose(pos, rot, size));
  }
  function rod(obj, index, a, b, rad) {
    const delta = b.clone().sub(a),
      len = delta.length();
    place(
      obj,
      index,
      a.clone().lerp(b, 0.5),
      new T.Quaternion().setFromUnitVectors(yAxis, delta.normalize()),
      V(rad, len, rad),
    );
  }
  function geometry(p, cols, idx) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    if (cols.length) g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // Build a watertight stack of rings in ascending y order. The optional
  // end fans close each tube in its own coordinate frame.
  function sweep(out, segments, rings, evalRing) {
    const { p, cols, idx } = out,
      s = p.length / 3;
    for (let k = 0; k < rings; k++)
      for (let j = 0; j < segments; j++) {
        const [v, col] = evalRing(k, (j * 2 * pi) / segments, j);
        p.push(...v);
        cols.push(...col.toArray());
        if (k) {
          const a = s + (k - 1) * segments + j,
            b = s + (k - 1) * segments + ((j + 1) % segments);
          idx.push(a, a + segments, b, b, a + segments, b + segments);
        }
      }
    const e = s + (rings - 1) * segments;
    for (let j = 1; j < segments - 1; j++) idx.push(s, s + j, s + j + 1, e, e + j + 1, e + j);
  }
  const out = () => ({ p: [], cols: [], idx: [] }),
    finish = (o) => geometry(o.p, o.cols, o.idx);
  const nCol = 19,
    rows = ['tall', 'mid', 'short'];
  const radius = [0.205, 0.184, 0.158],
    height = [5, 2.5, 1.2],
    spacing = 0.465;
  const rowZ = [-0.448, 0, 0.409],
    shafts = [],
    links = [];
  const tipZ = (i) => (i === 0 ? 0 : -0.68 * radius[i]);
  const yHeight = (i, j) =>
    height[i] * (1 - 0.025 * ((j - 9) / 9) ** 2 + 0.007 * Math.sin(j * 2.52 + i * 1.2) + 0.007 * (rnd() - 0.5));
  for (let r = 0; r < 3; r++)
    for (let j = 0; j < nCol; j++) {
      const h = yHeight(r, j),
        x = (j - 9) * spacing;
      const z = rowZ[r] + 0.46 * (x / 4.18) ** 2 - 0.21 + 0.012 * Math.sin(j * 1.71);
      const s = { r, j, h, base: V(x, 0, z), tip: V(0, h, tipZ(r)), scale: V(1, h / height[r], 1) };
      shafts.push(s);
      if (r)
        links.push({
          lower: s,
          upper: shafts[(r - 1) * nCol + j],
          start: s.tip.clone(),
          end: V(0, h + 0.12, radius[r - 1] * 0.982),
        });
    }
  // One reusable smoothly tented shaft morphology per row. Each cell pivots
  // about its own root, and each link subsequently gets two moving endpoints.
  const shaftMeshes = [],
    coreMeshes = [];
  for (let r = 0; r < 3; r++) {
    const H = height[r],
      R = radius[r],
      color = C(colors[rows[r]]),
      o = out();
    const profile = [
      [-0.052, 0.2],
      [-0.018, 0.245],
      [0.055, 0.345],
      [0.12, 0.52],
      [0.21, 0.76],
      [0.29, 0.93],
      [0.38, 0.985],
      [0.42 + 0.12 * (H - 0.8), 0.99],
      [0.42 + 0.3 * (H - 0.8), 1],
      [0.42 + 0.52 * (H - 0.8), 1.005],
      [0.42 + 0.8 * (H - 0.8), 0.992],
      [H - 0.285, 0.982],
      [H - 0.218, 0.981],
      [H - 0.159, 0.971],
      [H - 0.118, 0.918],
      [H - 0.085, 0.826],
      [H - 0.055, 0.686],
      [H - 0.032, 0.533],
      [H - 0.014, 0.362],
      [H - 0.004, 0.182],
      [H, 0.038],
    ];
    // Very short shafts have fewer middle control rings.
    const clean = profile.filter((v, i) => i < 7 || i > 10 || v[0] < H - 0.302);
    sweep(o, large ? 44 : 28, clean.length, (i, angle) => {
      const [y, ratio] = clean[i],
        probe = Math.max(0, Math.min(1, (y - H + 0.215) / 0.215));
      const a = angle,
        bump = 1 + 0.013 * Math.cos(3 * a + y * 1.7) + 0.007 * Math.sin(6 * a - y * 2.1),
        rad = R * ratio * bump;
      const z = rad * Math.sin(a) + tipZ(r) * probe ** 1.56;
      const light =
        (0.5 + 0.49 * Math.min(1, Math.max(0, y / 0.46))) *
        (0.88 + 0.13 * (y / H)) *
        (0.997 + 0.017 * Math.cos(11 * a));
      return [
        [rad * Math.cos(a), y, z],
        color
          .clone()
          .lerp(C('#fff1c7'), 0.12 * (y / H) + 0.24 * probe)
          .multiplyScalar(light),
      ];
    });
    const label = ['Tall', 'Middle', 'Short'][r];
    const shell = make(
      finish(o),
      rows[r],
      label + ' stereocilia',
      { color: 0xffffff, vertexColors: true, roughness: 0.48 },
      nCol,
    );
    const core = out();
    // These 19 representative columns of actin are explicitly subsampled.
    for (let ring = 0; ring <= 2; ring++)
      for (let j = 0; j < Math.max(1, ring * 6); j++) {
        const phi = ring ? (j * 2 * pi) / (ring * 6) : 0,
          rho = ring * R * 0.338;
        const shade = C(['#f7dc8f', '#d87c36', '#ffe5a3', '#ffd374'][j % 4]).lerp(color, 0.22);
        const ys = [-0.03, 0.05, 0.18, 0.32, H - 0.235, H - 0.13, H - 0.087 - ring * 0.031];
        ys.sort((a, b) => a - b);
        sweep(core, large ? 9 : 6, ys.length, (k, angle) => {
          const y = ys[k],
            toward = Math.max(0, Math.min(1, (y - H + 0.22) / 0.22)),
            taper = Math.min(1, 0.18 + Math.max(0, y) / 0.43);
          const rad = 0.0135 * (0.45 + 0.55 * taper),
            offset = rho * taper * (1 - 0.37 * toward);
          return [
            [
              offset * Math.cos(phi) + rad * Math.cos(angle),
              y,
              offset * Math.sin(phi) + rad * Math.sin(angle) + tipZ(r) * toward ** 1.5,
            ],
            shade.clone().multiplyScalar(0.66 + 0.34 * taper),
          ];
        });
      }
    const coreObj = make(
      finish(core),
      'filaments',
      label + ' row, representative actin fascicles',
      { color: 0xffffff, vertexColors: true },
      nCol,
    );
    for (let j = 0; j < nCol; j++) {
      shell.setColorAt(j, C(0xffffff).multiplyScalar(0.9 + 0.13 * rnd()));
      coreObj.setColorAt(j, C(0xffffff).multiplyScalar(0.87 + 0.16 * rnd()));
    }
    shaftMeshes.push(shell);
    coreMeshes.push(coreObj);
  }
  const roots = make(
    new T.CylinderGeometry(0.047, 0.017, 1, 12),
    'roots',
    'Embedded actin rootlets',
    { roughness: 0.5 },
    shafts.length,
  );
  // The downward root segments stay attached to the plate.
  for (let i = 0; i < shafts.length; i++) {
    const { base, r } = shafts[i];
    rod(
      roots,
      i,
      base.clone().add(V(0.024 * (rnd() - 0.5), -0.72 + 0.1 * r, 0.06 * (rnd() - 0.5))),
      base.clone().add(V(0, 0.048, 0)),
      1,
    );
  }
  // Curved plate and the apical membrane. A thin irregular profile avoids
  // the false impression of an isolated flat support or a calibration block.
  function edge(a, d = 1) {
    const u = Math.cos(a),
      v = Math.sin(a),
      r = (1 + 0.012 * Math.cos(7 * a) + 0.008 * Math.sin(13 * a)) * d;
    return [
      4.94 * Math.sign(u) * Math.abs(u) ** 0.75 * r,
      1.93 * Math.sign(v) * Math.abs(v) ** 0.8 * r + 0.035 + 0.14 * u * u * d,
    ];
  }
  const plate = out(),
    layersPlate = [
      [0.02, -0.83, '#305960'],
      [0.34, -0.82, '#376260'],
      [0.68, -0.79, '#396b72'],
      [0.83, -0.73, '#56837b'],
      [0.95, -0.59, '#5b9b93'],
      [0.986, -0.44, '#568d8d'],
      [0.996, -0.22, '#689a8d'],
      [1, -0.12, '#83afa2'],
      [0.997, -0.066, '#a0beb0'],
      [0.987, -0.043, '#d58749'],
      [0.976, -0.019, '#ffb561'],
      [0.95, -0.012, '#e59e5b'],
      [0.91, -0.007, '#bf7140'],
      [0.84, -0.006, '#af6842'],
      [0.72, -0.007, '#a05d39'],
      [0.5, -0.006, '#985532'],
      [0.29, -0.006, '#9a5432'],
      [0.08, -0.007, '#9c5a34'],
      [0.01, -0.007, '#a45b36'],
    ];
  sweep(plate, large ? 224 : 144, layersPlate.length, (k, a) => {
    const [size, y, tone] = layersPlate[k],
      [x, z] = edge(a, size);
    return [
      [x, y + (k < 12 ? 0.014 : 0.002) * size * (Math.cos(7 * a) + 0.5 * Math.sin(14 * a)), z],
      C(tone).multiplyScalar(0.91 + 0.13 * rnd()),
    ];
  });
  make(finish(plate), 'plate', 'Apical membrane and underlying cuticular plate', {
    vertexColors: true,
    color: 0xffffff,
    roughness: 0.69,
  });
  // Cross-fibers suggested in relief along the exposed perimeter.
  const loom = out();
  for (let j = 0; j < 14; j++) {
    const paths = [],
      n = large ? 224 : 126,
      r = 0.006 + 0.004 * rnd(),
      tint = C(j % 2 ? '#6ca59d' : '#60968f');
    for (let k = 0; k < n; k++) {
      const u = (k / n) * 2 * pi,
        y = -0.12 - 0.019 * j - 0.013 * Math.sin(u * 9 + j) - 0.021 * Math.sin(24 * u + 0.9 * j);
      const [x, z] = edge(u, 0.999 + (y + 0.12) * 0.031);
      paths.push(V(x, y, z));
    }
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(paths, true), n, r, 4, true);
    const start = loom.p.length / 3;
    loom.p.push(...g.attributes.position.array);
    for (let i = 0; i < g.attributes.position.count; i++) loom.cols.push(...tint.toArray());
    for (const i of g.index.array) loom.idx.push(i + start);
    g.dispose();
  }
  make(finish(loom), 'plate', 'Plate margin, fiber texture', {
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.67,
  });
  const cuffs = make(
    new T.TorusGeometry(0.068, 0.02, 7, 18).rotateX(pi * 0.5),
    'plate',
    'Pivot rims',
    { color: 0xe19955 },
    shafts.length,
  );
  for (let i = 0; i < shafts.length; i++) place(cuffs, i, shafts[i].base);
  const linkGeo = out();
  // Paired, twisted, two-tone filaments. Lower end 0, upper end 1.
  // Stylized corrugation suggests repeat domains without resolving them.
  for (let side = 0; side < 2; side++) {
    const n = large ? 170 : 66;
    sweep(linkGeo, large ? 9 : 6, n + 1, (k, a) => {
      const u = k / n,
        b = side * pi + u * 4.4,
        thread = 0.0045 + 0.0009 * Math.cos(2 * pi * 21 * u);
      const shade = C(u < 0.31 ? '#67e8c5' : '#ffe39e').lerp(C('#ffd994'), 0.08 * side);
      return [
        [Math.cos(b) * 0.0056 + thread * Math.cos(a), u, Math.sin(b) * 0.0056 + thread * Math.sin(a)],
        shade,
      ];
    });
  }
  const linksMesh = make(
    finish(linkGeo),
    'links',
    'Tip-link strands',
    { vertexColors: true, color: 0xffffff, emissive: 0x233016 },
    links.length,
  );
  const upper = make(
    new T.SphereGeometry(1, 16, 10),
    'links',
    'Upper insertion plaques',
    { color: 0xffe99d },
    links.length,
  );
  const lower = make(
    new T.TorusGeometry(0.039, 0.013, 10, 20).rotateX(pi * 0.5),
    'gate',
    'Lower insertion sites',
    { color: 0x2ea596, emissive: 0x062f2a },
    links.length,
  );
  const gate = make(
    new T.TorusGeometry(0.018, 0.0075, 8, 18).rotateX(pi * 0.5),
    'gate',
    'Transduction sites, symbolic mouths',
    { color: 0x5fffe2, emissive: 0x146356 },
    links.length,
  );
  const lumen = make(
    new T.SphereGeometry(1, 16, 8),
    'gate',
    'Channel mouths',
    { color: 0x123e43, emissive: 0x042d34 },
    links.length,
  );
  const flowCount = 3;
  const ions = make(
    new T.SphereGeometry(1, 10, 6),
    'ions',
    'Inward cation current markers',
    { color: 0xffffff, emissive: 0x837224 },
    links.length * flowCount,
  );
  for (let i = 0; i < links.length * flowCount; i++)
    ions.setColorAt(i, C(i % 11 === 0 ? '#58eff2' : '#fff19c'));
  const q = new T.Quaternion();
  const moving = [...shaftMeshes, ...coreMeshes, linksMesh, upper, lower, gate, lumen, ions];
  const metrics = { shafts, links, phase: 0, excitation: 0, angle: 0 };
  const pose = (p, s) => p.clone().applyQuaternion(q).add(s.base);
  let followPins = null;
  function step(t, state = {}) {
    const trial = state.trial;
    const phase = trial ? (trial.timeMs * pi) / 6 : state.phase ?? t * pi * 2.2,
      drive = state.active === false ? 0 : Math.min(1, Math.max(0, state.drive ?? 0.7));
    // Mechanical deflection can persist after transduction is lost. The
    // evoked opening trace already includes local IHC function.
    const bend = trial ? trial.bundle : drive * Math.sin(phase),
      open = trial ? trial.open : Math.max(0, bend),
      angle = -0.052 * bend;
    metrics.phase = phase;
    metrics.angle = angle;
    metrics.excitation = open;
    q.setFromAxisAngle(xAxis, angle);
    for (const s of shafts) {
      place(shaftMeshes[s.r], s.j, s.base, q, s.scale);
      place(coreMeshes[s.r], s.j, s.base, q, s.scale);
    }
    for (let j = 0; j < links.length; j++) {
      const l = links[j],
        a = pose(l.start, l.lower),
        b = pose(l.end, l.upper),
        d = b.clone().sub(a);
      l.a = a;
      l.b = b;
      l.len = d.length();
      place(linksMesh, j, a, new T.Quaternion().setFromUnitVectors(yAxis, d.normalize()), V(1, l.len, 1));
      place(upper, j, b, q, V(0.041, 0.05, 0.022));
      place(lower, j, a.clone().add(V(0, -0.006, 0).applyQuaternion(q)), q);
      place(gate, j, a, q, V(0.86 + 0.57 * open, 1, 0.86 + 0.57 * open));
      place(
        lumen,
        j,
        a.clone().add(V(0, -0.004, 0).applyQuaternion(q)),
        q,
        V(0.015 + 0.012 * open, 0.009, 0.015 + 0.012 * open),
      );
      for (let i = 0; i < flowCount; i++) {
        const u = ((((phase / pi) * 2.85 + i / flowCount + 0.13 * j) % 1) + 1) % 1,
          dx = 0.064 * (1 - u) * Math.sin(j * 3.5 + i * 2 + 0.78 * u);
        const p = V(dx, 0.185 - 0.221 * u, 0.042 * (1 - u))
          .applyQuaternion(q)
          .add(a);
        const size = 0.015 * Math.min(1, open * 3) * Math.sin(pi * Math.min(0.985, u * 0.76 + 0.18));
        if (size > 1e-5) place(ions, j * flowCount + i, p, q, V(size, size, size));
        else
          place(
            ions,
            j * flowCount + i,
            a.clone().add(V(0, -0.076, 0.075).applyQuaternion(q)),
            q,
            V(0.0001, 0.0001, 0.0001),
          );
      }
    }
    ions.count = open > 0.02 ? links.length * flowCount : 0;
    lower.material.emissiveIntensity = 0.6 + open;
    gate.material.emissiveIntensity = 0.4 + open * 1.8;
    gate.material.color.set(0x6fedd4).lerp(C('#ffe96b'), open);
    linksMesh.material.emissiveIntensity = 0.38 + open * 1.15;
    // The close-up removes the other columns. The next step reconstructs
    // all transforms from the unmodified shaft and attachment coordinates.
    for (const o of [...shaftMeshes, ...coreMeshes]) o.count = nCol;
    for (const o of [linksMesh, upper, lower, gate, lumen]) o.count = links.length;
    if (state.pair) {
      function isolate(o, j, n = 1) {
        o.instanceMatrix.array.copyWithin(0, j * 16, (j + n) * 16);
        o.count = n;
      }
      for (const o of [...shaftMeshes, ...coreMeshes]) isolate(o, nCol - 1);
      for (const o of [linksMesh, upper, lower, gate, lumen]) isolate(o, nCol - 1);
      if (ions.count) isolate(ions, (nCol - 1) * flowCount, flowCount);
    }
    if (followPins) {
      const last = links[nCol - 1],
        p = followPins;
      p[3].at = last.a.clone().lerp(last.b, 0.5).toArray();
      p[4].at = last.a.toArray();
      p[5].at = last.a
        .clone()
        .add(V(0.02, 0.13, 0.02))
        .toArray();
    }
    for (const o of moving) {
      o.instanceMatrix.needsUpdate = true;
      o.boundingSphere = null;
    }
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
  const deposited={"xyz":{"A":[[1,0,35239,-5494,74853],[2,0,34227,-4035,71456],[3,0,31275,-5846,69883],[4,0,31949,-6437,66173],[5,0,30805,-3696,63820],[6,0,29462,-4900,60498],[7,0,30987,-3499,57272],[8,2,29106,-1063,55030],[9,2,29268,-263,51259],[10,0,30497,3215,50190],[11,1,29862,3216,46373],[12,1,27608,6115,45380],[13,1,26072,3985,42562],[14,1,23796,2304,45165],[15,1,22054,5657,45336],[16,1,21428,5908,41614],[17,0,22205,3098,39162],[18,2,25007,1379,37309],[19,2,25152,1508,33489],[20,2,26710,-1327,31466],[21,2,26623,-1286,27616],[22,0,25314,-4533,26063],[23,0,28525,-4735,23989],[24,0,30772,-5250,27074],[25,0,32957,-8298,26381],[26,0,32736,-11300,28656],[27,0,35438,-11150,31291],[28,0,35496,-7362,31470],[29,2,35291,-5468,34712],[30,2,32144,-3429,35045],[31,2,32799,-1721,38435],[32,2,34473,-2245,41839],[33,0,32662,-2630,45113],[34,0,34011,-549,48014],[35,2,33315,-980,51718],[36,2,34712,86,55164],[37,0,34691,-1664,58545],[38,0,35325,239,61768],[39,0,37325,-2676,63193],[40,0,39541,-2605,60031],[41,0,38477,-6136,59260],[42,0,39574,-7593,55943],[43,0,36475,-7924,53729],[44,2,35172,-10575,51331],[45,2,32847,-9517,48533],[46,2,30256,-11486,46491],[47,2,27032,-11434,44486],[48,2,23651,-13004,45530],[49,1,20661,-14339,43617],[50,1,19965,-16901,40935],[51,1,19938,-14696,37832],[52,1,22370,-11992,38993],[53,1,24812,-14872,39615],[54,1,24609,-16046,36044],[55,1,25726,-12634,34648],[56,2,28155,-11234,37262],[57,2,31096,-12563,39194],[58,2,32971,-10699,41939],[59,0,36679,-11143,42884],[60,0,36257,-11832,46623],[61,0,39258,-9953,47962],[62,0,39201,-6801,45759],[63,0,35483,-6313,44918],[64,2,36043,-6047,41201],[65,2,32745,-7054,39526],[66,2,33061,-8609,36043],[67,2,30872,-9964,33317],[68,0,30377,-13735,33317],[69,0,28153,-13893,30291],[70,0,27032,-11622,27475],[71,0,24335,-9035,28130],[72,0,21551,-8442,25528],[73,0,19340,-5350,26046],[74,0,16695,-6663,23624],[75,0,16363,-9811,25791],[76,0,16614,-8188,29258],[77,0,17157,-4380,29538],[78,2,17733,-4216,33299],[79,2,18504,-6151,36484],[80,2,18137,-5561,40160],[81,2,21259,-7133,41695],[82,2,22265,-7764,45299],[83,2,25938,-7518,46294],[84,2,27369,-8804,49596],[85,2,30305,-7905,51798],[86,2,31407,-9863,54861],[87,0,33934,-9302,57688],[88,0,33823,-13053,58613],[89,0,31369,-12519,61525],[90,0,28437,-11144,59590],[91,2,27331,-10600,56018],[92,2,25582,-7497,54728],[93,2,23907,-7030,51336],[94,2,22674,-4172,49209],[95,2,20772,-3844,45959],[96,2,21533,-1796,42820],[97,2,19567,-1261,39640],[98,2,21679,-2047,36617],[99,2,20609,-504,33343],[100,2,21753,-2204,30119],[101,2,22957,222,27411],[102,0,21959,-245,23784],[103,0,24122,-713,20796],[104,0,22900,-1172,17232],[105,0,23188,-4966,16910],[106,0,20061,-5874,14994],[107,0,19169,-5592,11356],[108,0,15535,-4932,10265],[109,2,13073,-7834,9776],[110,2,10487,-7570,7034],[111,0,6736,-8125,7616],[112,0,4232,-10156,5609],[113,0,6608,-11924,3273],[114,0,6664,-13269,618],[115,2,6208,-10142,-1545],[116,2,4527,-10493,-4950],[117,2,1923,-8412,-6843],[118,2,119,-8585,-10212],[119,2,-592,-5286,-11870],[120,2,-1950,-4528,-15325],[121,0,125,-3043,-18129],[122,0,-2126,11,-18221],[123,0,-1541,933,-14528],[124,0,-922,4687,-14711],[125,0,2180,6634,-13656],[126,0,1932,7673,-9960],[127,0,-166,4676,-8808],[128,2,719,3068,-5395],[129,2,788,-701,-5949],[130,2,2387,-2283,-2832],[131,2,3532,-1542,713],[132,0,6616,-3041,2320],[133,0,7248,-2856,6071],[134,2,10132,-3810,8323],[135,2,10843,-3272,12030],[136,0,14073,-3133,14047],[137,0,14198,-3455,17865],[138,0,17329,-1339,18549],[139,1,16891,2128,20093],[140,1,16983,5498,18387],[141,1,18410,5880,14858],[142,1,19350,2203,15101],[143,1,15639,1304,15113],[144,1,14331,3703,12454],[145,0,13974,2085,9053],[146,2,14592,3341,5506],[147,2,13523,1561,2349],[148,2,15087,1499,-1108],[149,2,15520,-503,-4286],[150,0,18970,-1907,-4973],[151,0,19596,-748,-7623],[152,0,16858,1780,-8237],[153,0,14435,979,-11008],[154,0,13405,3145,-13944],[155,0,9807,1787,-13719],[156,2,9178,1831,-9871],[157,2,10108,3926,-6802],[158,2,9720,3194,-3116],[159,0,9105,5937,-559],[160,0,12122,5917,1759],[161,0,10086,6470,4921],[162,0,6786,4674,4336],[163,0,7604,1733,2054],[164,2,5010,2604,-554],[165,2,5913,1402,-4024],[166,2,4683,3366,-7021],[167,2,4887,3084,-10832],[168,0,7015,5930,-12229],[169,0,7031,5009,-15962],[170,0,4521,3515,-18407],[171,0,4824,-287,-18568],[172,0,4930,-2504,-21639],[173,0,4161,-6225,-21480],[174,0,6027,-7319,-24651],[175,0,9337,-5855,-23395],[176,0,9032,-7067,-19753],[177,0,6530,-9634,-18367],[178,2,7930,-9756,-14809],[179,2,10349,-7695,-12621],[180,2,12359,-9095,-9688],[181,2,13338,-6197,-7490],[182,2,15554,-6219,-4395],[183,2,14222,-4168,-1528],[184,2,16654,-3050,1150],[185,2,15548,-1950,4628],[186,2,18349,-289,6646],[187,0,18504,1252,10060],[188,0,20118,4708,10427],[189,0,22770,4101,13051],[190,0,25548,6602,12447],[191,0,28667,4350,12716],[192,0,27373,802,12134],[193,0,24177,802,10042],[194,0,22615,-2658,9493],[195,2,20351,-3825,6702],[196,2,18291,-6620,5242],[197,2,17103,-7601,1733],[198,2,13794,-8961,467],[199,2,12632,-9858,-3024],[200,2,9589,-8141,-4523],[201,2,8080,-9826,-7594],[202,2,5982,-7581,-9830],[203,2,4040,-9443,-12534],[204,2,2620,-7405,-15425],[205,2,-707,-8659,-16866],[206,0,-1482,-8318,-20673],[207,0,-4208,-6241,-22408],[208,0,-4176,-4951,-26060]],"B":[[1,0,24154,9110,-4988],[2,0,23937,10275,-1329],[3,1,24177,14065,-2145],[4,1,20643,14350,-663],[5,1,21487,12579,2664],[6,1,21554,16024,4432],[7,1,17697,15908,4706],[8,1,17818,12696,6766],[9,1,19828,14462,9496],[10,0,16923,16163,11285],[11,0,15652,14004,14228],[12,0,19023,12336,14741],[13,0,20967,13083,17951],[14,0,23236,16125,17901],[15,0,25532,14320,20339],[16,0,27546,11149,20277],[17,0,27331,8431,22939],[18,0,24551,5825,23567],[19,0,20956,6237,22269],[20,0,19168,6475,25659],[21,2,19262,9712,27651],[22,2,19463,8873,31373],[23,2,19173,11424,34224],[24,2,18627,11299,38040],[25,2,16543,13497,40265],[26,2,15440,13582,43885],[27,0,12073,12209,44893],[28,0,9543,14912,45935],[29,0,11162,17451,43649],[30,0,9008,20539,43019],[31,0,6693,21046,40075],[32,0,8583,22421,37128],[33,0,11944,20852,38106],[34,2,14160,20439,34979],[35,2,14537,16745,34075],[36,2,16547,17168,30815],[37,0,18252,20544,30061],[38,0,18516,19876,26333],[39,0,17618,16640,24475],[40,0,20159,17572,21771],[41,0,18031,16441,18808],[42,0,19067,17955,15400],[43,0,16475,20294,13795],[44,0,14028,23014,15000],[45,0,10645,22188,16506],[46,0,8060,25050,16563],[47,0,8708,28609,15396],[48,0,7514,29620,11891],[49,0,9479,27093,9842],[50,0,10109,23908,11914],[51,0,12069,21039,10357],[52,2,10899,18515,12993],[53,2,7854,17662,15126],[54,2,8576,16619,18775],[55,2,6108,15017,21294],[56,2,5926,12500,24169],[57,2,4781,8851,23982],[58,0,4287,6302,26839],[59,1,4154,9250,29347],[60,1,2319,7245,31955],[61,1,524,9428,34526],[62,1,1799,12540,32669],[63,0,4847,12990,34906],[64,2,6848,14667,32109],[65,2,6158,17873,30184],[66,2,8007,18811,27021],[67,2,8991,22288,25707],[68,0,9710,21509,22060],[69,0,11430,24769,21202],[70,0,13996,24483,23970],[71,0,13925,20649,23793],[72,2,13601,20651,27597],[73,2,11757,18065,29771],[74,2,10180,19154,33099],[75,2,8400,17479,35982],[76,0,4563,17800,36181],[77,0,3758,17280,39870],[78,0,1059,19843,40587],[79,0,-1370,18398,43209],[80,0,807,15425,44082],[81,0,4303,14302,45051],[82,0,6963,12227,43271],[83,0,7402,9651,46065],[84,0,9987,6883,45861],[85,0,8895,5330,49201],[86,0,5856,3053,49902],[87,0,2972,3270,49085],[88,0,3859,5035,45767],[89,0,7199,3282,44976],[90,0,8210,5390,41941],[91,0,11868,4356,41439],[92,2,11867,5481,37771],[93,2,10111,7142,34870],[94,2,10656,6101,31224],[95,2,9182,8076,28327],[96,2,9839,8302,24567],[97,2,10404,11615,22717],[98,2,8994,10942,19280],[99,2,10692,12949,16508],[100,2,9157,13226,13064],[101,2,11374,14595,10261],[102,0,8996,16973,8275],[103,0,10905,16799,5015],[104,0,11196,12995,4600],[105,0,8662,11569,7024],[106,0,10997,9429,9097],[107,2,10222,8837,12740],[108,2,12876,8260,15419],[109,2,12113,7560,19064],[110,2,14543,8830,21693],[111,2,14242,7012,25016],[112,2,14543,9021,28261],[113,2,14963,7296,31624],[114,2,14589,9316,34790],[115,2,15988,7576,37883],[116,2,14469,8743,41156],[117,2,16942,9123,44082],[118,0,15788,8434,47666],[119,0,15778,11207,50271],[120,0,15793,10610,53997],[121,0,12339,12183,54284],[122,0,11088,9518,56735],[123,0,11737,9051,60478],[124,0,11798,5765,62404],[125,2,8357,4842,63705],[126,2,7528,2548,66585],[127,0,4610,133,66125],[128,0,3453,727,69715],[129,0,3251,3916,71774],[130,0,5199,2207,74612],[131,2,6750,-1141,75609],[132,2,6894,-3360,78671],[133,2,8881,-6191,80240],[134,2,8530,-8168,83467],[135,2,11694,-9522,85068],[136,2,12242,-11791,88016],[137,0,14378,-10356,90799],[138,0,16712,-13382,90547],[139,0,17420,-12992,86800],[140,0,21198,-13368,86344],[141,0,23120,-10332,85089],[142,0,23853,-10752,81322],[143,0,20405,-12115,80566],[144,2,18356,-10695,77717],[145,2,15199,-9323,79426],[146,2,13404,-7731,76410],[147,0,13150,-8818,72751],[148,0,9998,-6925,71744],[149,0,11595,-4956,68879],[150,0,12029,-8159,66832],[151,0,10298,-8615,63449],[152,0,8774,-5182,62808],[153,0,7205,-4925,66299],[154,0,9744,-2206,67023],[155,2,10765,773,64935],[156,2,10711,797,61147],[157,0,11599,3395,58515],[158,0,10087,3335,55014],[159,0,13129,4806,53246],[160,1,15570,2671,51234],[161,1,19115,1527,52088],[162,1,20785,3094,55189],[163,1,18156,5879,55190],[164,1,15819,3096,56256],[165,1,17990,1128,58676],[166,0,17556,1503,62418],[167,2,19936,1635,65408],[168,2,18650,1537,68986],[169,2,20410,3163,71933],[170,2,19449,3682,75638],[171,2,19463,7298,76925],[172,0,19899,8585,80449],[173,0,16570,9216,82150],[174,0,16824,12224,84517],[175,0,13675,11098,86262],[176,0,15027,7514,86761],[177,0,18771,7943,86742],[178,1,19848,4338,87376],[179,1,17747,2839,84565],[180,1,20448,3360,81895],[181,1,22988,1866,84326],[182,1,20914,-1256,85088],[183,2,19982,-2075,81440],[184,2,21985,-1956,78190],[185,0,21564,-2521,74434],[186,0,24910,-4057,73444],[187,0,23829,-4771,69841],[188,0,22240,-1617,68513],[189,0,20873,-3288,65390],[190,0,18518,-5631,67333],[191,0,17611,-3379,70169],[192,0,17409,-6304,72587],[193,2,17837,-5208,76227],[194,2,20135,-6956,78657],[195,2,20343,-6807,82466],[196,0,23641,-5273,83495],[197,0,23294,-5040,87366],[198,0,21743,-7312,90010],[199,0,18209,-6364,90879],[200,0,16802,-5912,94397],[201,0,13032,-6023,94880],[202,0,13323,-4500,98384],[203,0,15030,-1411,96920],[204,0,13426,-740,93522],[205,0,10534,-2357,91694],[206,2,10136,-396,88517],[207,2,12430,1053,85832],[208,2,11701,3491,83059],[209,2,14154,2949,80200],[210,2,14299,5631,77480],[211,2,15149,4093,74147],[212,2,15895,6144,71038],[213,2,15847,4741,67485],[214,2,17845,6413,64672],[215,0,18253,5836,60936],[216,0,21577,5549,59152],[217,0,21658,8457,56726],[218,0,25201,9051,55480],[219,1,25214,12697,56709],[220,1,24961,12761,60514],[221,1,23072,16099,60254],[222,1,20295,14498,58105],[223,1,19621,11478,60404],[224,0,16181,11216,61919],[225,2,15373,9912,65394],[226,2,12308,8834,67418],[227,2,11994,8000,71185],[228,2,10000,5384,73102],[229,2,9815,4121,76709],[230,2,10310,600,77979],[231,2,8849,72,81481],[232,2,10449,-2804,83362],[233,2,8557,-4248,86345],[234,2,10115,-6685,88817],[235,2,8205,-9738,89990],[236,0,8422,-11780,93206]]},"ions":[[33849,-5740,61687],[20695,-3344,20601],[21352,-7079,21639],[19107,-1926,14113],[14713,7427,57250],[9038,10060,49985],[12564,8444,50966]]};
  /* END DEPOSITED STRUCTURE */
  // A different frame from the hair bundle. Only shown in Mouse bond view.
  const molecule = traceProtein(
    ([x, y, z]) => [z - 36, y - 5, 16 - x],
    { A: 'cdh23', B: 'pcdh15' },
    make,
    'boundCa',
    { A: '4AXW A | CDH23 EC1-2', B: '4AXW B | PCDH15 EC1-2' },
  );
  const mol = ['cdh23', 'pcdh15', 'boundCa'],
    anatomy = layers.filter((l) => l.on).map((l) => l.id);
  const last = links[nCol - 1],
    end = last.a.clone().lerp(last.b, 0.5).toArray();
  const pins = [
    { id: 'tall', label: 'Tall row', at: shafts[2].base.clone().add(shafts[2].tip).toArray(), side: 'left' },
    { id: 'mid', label: 'Middle row', at: [-2.33, 2.1, 0.104], side: 'left' },
    { id: 'short', label: 'Short row', at: [-2.79, 1.02, 0.55], side: 'left' },
    { id: 'links', label: 'Tip link', at: end, side: 'right' },
    { id: 'gate', label: 'MET site', at: links[links.length - 1].a.toArray(), side: 'right' },
    {
      id: 'ions',
      label: 'Cations in',
      at: last.a
        .clone()
        .add(V(0.02, 0.13, 0.02))
        .toArray(),
      side: 'right',
    },
    { id: 'filaments', label: 'Actin core', at: [3.72, 3.4, -0.29], side: 'right' },
    { id: 'roots', label: 'Rootlet', at: [3.255, -0.34, 0.48], side: 'right' },
    { id: 'plate', label: 'Cuticular plate', at: [-2.91, -0.33, 1.65], side: 'left' },
    { id: 'cdh23', label: 'CDH23', at: molecule.chains.A.centers[148], side: 'left' },
    { id: 'pcdh15', label: 'PCDH15', at: molecule.chains.B.centers[160], side: 'right' },
    { id: 'boundCa', label: 'Calcium', at: molecule.ions[2], side: 'left' },
  ];
  followPins = pins;
  const views = [
    { name: 'Bundle', target: [0, 1.97, -0.06], dir: [0.67, 0.42, 1], span: 8.55 },
    { name: 'Staircase', target: [1.22, 2.11, 0.08], dir: [1, 0.125, 0.13], span: 8.15, hide: mol },
    { name: 'Tip link', target: end, dir: [1, 0.26, 0.045], span: 0.68, hide: mol },
    {
      name: 'Actin',
      target: [3.28, 0.95, 0.05],
      dir: [0.42, 0.12, 1],
      span: 4.08,
      hide: [...mol, 'plate', 'tall', 'mid', 'short'],
    },
    { name: 'Mouse bond', target: [0, 0, 0], dir: [-0.055, 0.25, 1], span: 0.01165, hide: anatomy, show: mol },
  ];
  return { root, layers, pins, views, unit: 'µm', step, metrics, molecule };
}
