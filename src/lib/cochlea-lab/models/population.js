import * as THREE from 'three';
import { CochleaPlace } from '../science/index.js';
import { CochleaGeo } from './tools.js';

/* Deterministic, indexed cell atlas. Placement and neurite paths are synthetic.
   The nine afferents per receptor are a sampling convention, never observations. */
export default function population(opts = {}) {
  const P = CochleaPlace,
    T = THREE,
    { studio, rand, sample, bezier, mix3, C, V } = CochleaGeo;
  const { sin, cos, sqrt, PI, exp } = Math,
    { base, sg, angle, TAU, mix, clamp } = P,
    N = 3500,
    M = 4000,
    K = 9;
  const root = new T.Group();
  root.name = 'Human cochlea · synthetic population';
  const layers = [
    {
      id: 'inner',
      name: '3,500 inner hair cells',
      color: '#ffbf62',
      info: 'One line of flask-shaped receptors. Each index has nine assigned type-I-like nerve partners in this synthetic model.',
    },
    {
      id: 'outer',
      name: '12,000 outer hair cells',
      color: '#ef876a',
      info: 'Three staggered rows of 4,000 cells. Their length increases toward the apex in this idealization. There are no modeled type II contacts here.',
    },
    {
      id: 'somas',
      name: '31,500 ganglion cells',
      color: '#8ecfc3',
      info: 'Each body has a persistent identifier, center and a model connection to one inner hair cell. Cell coordinates are generated, not segmented from a scan.',
    },
    {
      id: 'shared',
      name: 'Peripheral paths',
      color: '#8ea99b',
      info: 'One in every five receptor groups has a representative path drawn here. Select a receptor or its partnered soma to isolate all nine assigned paths.',
    },
    {
      id: 'highlight',
      name: 'Selected afferents',
      color: '#fff0a5',
      info: 'The nine highlighted fibers receive input from the same inner hair cell in this example circuit. The pulses show the direction of signaling on an expanded time scale.',
    },
    {
      id: 'axis',
      name: 'Partition',
      color: '#356568',
      info: 'A strip follows the fitted basilar membrane centerline. Supporting cells are omitted at this scale.',
    },
  ];
  const { inst, put, lines, surface } = studio(root, layers),
    rng = rand(13490),
    records = [],
    index = new Map(),
    groups = [];
  function add(kind, label, o, n, code, row = 0) {
    o.userData.family = kind;
    o.userData.first = records.length;
    const subset = { o, kind, label, n, code, row, first: records.length };
    groups.push(subset);
    return subset;
  }
  const track = {};
  function register(g, i, xyz, size, p, col, dir, parent = '') {
    const r = {
      id: g.code + String(i + 1).padStart(g.kind === 'somas' ? 5 : 4, '0'),
      p,
      xyz,
      size,
      dir,
      parent,
      index: i,
      kind: g.kind,
      row: g.row,
      group: g,
    };
    records.push(r);
    index.set(r.id, r);
    put(g.o, i, xyz, size, col, dir);
    return r;
  }
  function cellGeom(isInner) {
    const pts = (
      isInner
        ? [
            [0.01, -1],
            [0.75, -0.85],
            [1, -0.37],
            [0.89, 0.09],
            [0.62, 0.52],
            [0.73, 0.99],
            [0.01, 1],
          ]
        : [
            [0.01, -1],
            [0.8, -0.93],
            [1, -0.72],
            [0.96, 0.88],
            [0.81, 1],
            [0.01, 1],
          ]
    ).map((a) => new T.Vector2(...a));
    return new T.LatheGeometry(pts, opts.detail === 'print' ? 9 : 5);
  }
  const ihcGeo = cellGeom(true),
    ohcGeo = cellGeom(false);
  for (let row = 0; row < 4; row++) {
    const inside = row === 0,
      n = inside ? N : M,
      kind = inside ? 'inner' : 'outer',
      label = inside ? 'Inner hair cell' : 'Outer hair cell · row ' + row;
    const g = add(
      kind,
      label,
      inst(inside ? ihcGeo : ohcGeo, kind, label, n),
      n,
      inside ? 'I' : 'O' + row + '-',
      row,
    );
    track[row] = g;
    for (let i = 0; i < n; i++) {
      const p = (i + (0.4 + 0.11 * row) + 0.12 * (rng() - 0.5)) / n,
        f = base(p);
      const height = (inside ? 0.032 : 0.02 + 0.047 * p ** 1.25) * (1 + 0.06 * (rng() - 0.5)),
        tilt = inside ? -0.06 : 0.09 + 0.014 * row;
      const length = 0.071 + 0.03 * p,
        radial = inside ? -0.022 : length - 0.057 + 0.012 * row;
      const v = f.point(radial + 0.00065 * (rng() - 0.5), 0.075 + 0.005 * p - 0.5 * height);
      const r = inside ? 0.0041 : 0.00355;
      register(
        g,
        i,
        v,
        [r, height * 0.5, r],
        p,
        C(layers[inside ? 0 : 1].color).multiplyScalar(0.75 + 0.3 * rng()),
        [tilt * f.normal[0], 1, tilt * f.normal[2]],
      );
    }
  }
  // Local Poisson disc rejection in 3D, with measured angular correspondence
  // as the target location. A strict 24.2 µm center separation is enforced.
  const pitch = 0.0242,
    grid = new Map(),
    key = (i, j, k) => i * 1048576 + j * 1024 + k;
  function free(q) {
    const x = Math.floor(q[0] / pitch),
      y = Math.floor(q[1] / pitch),
      z = Math.floor(q[2] / pitch);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++)
        for (let k = z - 1; k <= z + 1; k++) {
          const cells = grid.get(key(i, j, k));
          if (cells)
            for (let point of cells)
              if ((q[0] - point[0]) ** 2 + (q[1] - point[1]) ** 2 + (q[2] - point[2]) ** 2 < pitch * pitch)
                return false;
        }
    let id = key(x, y, z);
    if (!grid.has(id)) grid.set(id, []);
    grid.get(id).push(q);
    return true;
  }
  const count = N * K,
    soma = add(
      'somas',
      'Spiral ganglion neuron',
      inst(
        new T.IcosahedronGeometry(1, opts.detail === 'print' ? 1 : 0),
        'somas',
        'Type I • modeled somata',
        count,
      ),
      count,
      'G',
    );
  const controlsFor = (cell, body, ii = 4) => {
    let f = base(cell.p),
      a = cell.xyz.slice();
    a[1] -= 0.013;
    const b = body.xyz,
      c = mix3(b, a, 0.46),
      d = f.point(-0.094, 0.012, (ii - 4) * 0.009);
    c[1] = mix(a[1], b[1], 0.12);
    return [a, d, c, b];
  };
  const pathFor = (...q) => bezier(19, ...controlsFor(...q));
  const all = lines('shared', 'Sampled peripheral fibers', 4, { roughness: 0.65 });
  const avgSoma = [],
    allPaths = [];
  let maxScatter = 0,
    rejections = 0;
  for (let i = 0; i < N; i++) {
    let c = records[i],
      p = c.p,
      a = P.ganglionA(angle(p)),
      s = P.sgAt(a),
      co = cos(a * P.rad),
      si = sin(a * P.rad);
    const offset = p > 0.75 ? 0.65 * clamp((p - 0.75) / 0.24) : 0;
    const delta = V(P.sgAt(a + 0.08))
      .sub(V(P.sgAt(a - 0.08)))
      .normalize();
    const u = V([co, 0, si]);
    u.addScaledVector(delta, -u.dot(delta)).normalize();
    const v = u.clone().cross(delta).normalize();
    for (let j = 0; j < K; j++) {
      let q;
      for (let b = 0; b < 750; b++) {
        const r = Math.sqrt(rng()) * (1 + offset + Math.min(1, b / 145)),
          t = rng() * TAU;
        q = V(s)
          .addScaledVector(u, 0.137 * r * cos(t))
          .addScaledVector(v, 0.183 * r * sin(t))
          .addScaledVector(delta, (rng() - 0.5) * 0.068)
          .toArray();
        if (free(q)) break;
        if (b === 749) throw Error('Packing failed at ' + i);
        rejections++;
      }
      maxScatter = Math.max(maxScatter, V(q).distanceTo(V(s)));
      let r = 0.0095 + rng() * 0.0018;
      const body = register(
        soma,
        i * K + j,
        q,
        [r, 0.01195, r],
        p,
        C('#58a39e').lerp(C('#c6f6c5'), 0.12 + rng() * 0.83),
        [(rng() - 0.5) * 2, 1, (rng() - 0.5) * 1.6],
        c.id,
      );
      if (j === 0 && i % 5 === 0) all.add(pathFor(c, body), (t) => C('#debc7b').lerp(C('#6fb0aa'), t), 0.0035);
    }
  }
  all.done();
  surface('axis', 'Basilar trajectory', 920, 2, p2xyz, (p, v) =>
    C('#2a5557').lerp(C('#1e333c'), 0.55 * (1 - v)),
  );
  function p2xyz(p, v) {
    return base(p).point(mix(-0.071, 0.125, v), -0.003);
  }
  for (let g of groups) g.rest = g.o.instanceColor.array.slice();
  let focus = 0,
    sel = 0,
    paths = [],
    high = null;
  const spots = inst(new T.SphereGeometry(1, 10, 7), 'highlight', 'Selected signal pulses', K);
  spots.userData.transient = true;
  const flag = inst(new T.SphereGeometry(1, 14, 10), 'highlight', 'Group locator', 1);
  flag.userData.transient = true;
  const views = [
    { name: 'All cells', target: [-0.13, 0.14, 0.08], dir: [-0.1, 1.05, 1], span: 8.42 },
    { name: 'Nine fibers', target: [0, 0, 0], dir: [0, 0.3, 1], span: 2 },
    { name: 'Hair rows', target: [0, 0, 0], dir: [0, 1, 0.1], span: 0.23, hide: ['shared'] },
    { name: 'Somata', target: [0, 0, 0], dir: [0.4, 0.3, 1], span: 0.82, hide: ['axis', 'shared'] },
    {
      name: 'Ganglion',
      target: [0.15, -0.2, 0.17],
      dir: [-0.45, 0.6, 1],
      span: 5.98,
      hide: ['inner', 'outer', 'axis', 'shared', 'highlight'],
    },
  ];
  const pins = [
    { id: 'inner', at: records[340].xyz, label: 'Inner hair cells', side: 'left' },
    { id: 'outer', at: records[N + 2 * M + 1780].xyz, label: 'Outer hair cells', side: 'right' },
    { id: 'somas', at: sg(0.75), label: 'Spiral ganglion', side: 'right' },
    { id: 'shared', at: mix3(sg(0.14), base(0.14).xyz, 0.5), label: 'Peripheral fibers', side: 'left' },
  ];
  function select(i) {
    sel = Math.max(0, Math.min(N - 1, Math.round(i)));
    const rc = records[sel];
    focus = rc.p;
    const f = base(focus),
      s = sg(focus),
      a = rc.xyz;
    const ray = V(a).sub(V(s)),
      r = ray.length();
    const az = new T.Vector3(0, 1, 0).cross(ray).normalize();
    if (az.z < 0) az.negate();
    const dv = az
      .clone()
      .multiplyScalar(0.85)
      .add(new T.Vector3(0, 0.85, 0))
      .normalize();
    views[1].dir = dv.toArray();
    views[1].target = mix3(a, s, 0.52);
    views[1].span = r * 1.03 + 0.52;
    views[2].dir = V(f.normal)
      .multiplyScalar(0.61)
      .add(new T.Vector3(0, 1, 0))
      .toArray();
    views[2].target = f.point(0.028, 0.046);
    views[3].target = s;
    views[3].dir = az
      .clone()
      .add(new T.Vector3(0, 0.46, 0))
      .toArray();
    if (high) {
      root.remove(high);
      high.geometry.dispose();
      high.material.dispose();
    }
    paths = [];
    const wires = lines('highlight', 'Selected afferent group', 7);
    for (let j = 0; j < K; j++) {
      const q = records[soma.first + sel * K + j],
        pts = pathFor(rc, q, j);
      paths.push(pts);
      wires.add(pts, C('#ffe9a0').lerp(C('#ee6e45'), j / 12), (t) => 0.0021 + 0.001 * t);
    }
    high = wires.done();
    high.userData.pickGroup = true;
    high.visible = spots.visible;
    put(flag, 0, f.point(-0.022, 0.098), [0.034, 0.034, 0.034], '#ffffb5');
    flag.instanceMatrix.needsUpdate = true;
    pins[0].at = a;
    pins[1].at = records[N + 2 * M + Math.min(M - 1, Math.floor(focus * M))].xyz;
    pins[2].at = s;
    pins[3].at = paths[4][9];
    return rc;
  }
  function hit(m, i, point) {
    if (!m.userData.family) return null;
    if (m.isPoints && i === undefined) return null;
    if (m.userData.map) i = m.userData.map[i];
    let r = records[m.userData.first + i],
      f = P.freq(r.p);
    return {
      name: r.id + ' · ' + r.group.label,
      at: r.xyz,
      hz: f,
      color: layers[r.kind === 'inner' ? 0 : r.kind === 'outer' ? 1 : 2].color,
      info:
        (r.parent
          ? 'Receives model input from ' + r.parent + '. '
          : r.kind === 'inner'
            ? 'Nine assigned afferents. '
            : 'No assigned afferents in this model. ') +
        (r.p * P.L).toFixed(3) +
        ' mm along the receptor line. ' +
        Math.round(f) +
        ' Hz estimated tuning.',
    };
  }
  let last = 0,
    lastLevel = -1,
    lastBW = NaN,
    zoomed = false;
  function step(t, state) {
    const { hz, level, active } = state,
      drive = active ? level : 0,
      bw = state.bw || 1;
    if (hz !== last || lastLevel !== drive || bw !== lastBW) {
      const aim = Math.min(N - 1, Math.max(0, Math.floor(P.place(hz) * N)));
      if (aim !== sel) select(aim);
      last = hz;
      lastLevel = drive;
      lastBW = bw;
      for (let g of groups) {
        const b = g.o.instanceColor.array;
        for (let i = 0; i < g.n; i++) {
          const a = records[g.first + i],
            e = P.gain(hz, P.freq(a.p), bw) * drive;
          const highlight = (g === soma && Math.floor(i / K) === sel) || (g === track[0] && i === sel),
            r = highlight ? 1 : e * 0.84;
          b[3 * i] = mix(g.rest[3 * i], 1.85, r);
          b[3 * i + 1] = mix(g.rest[3 * i + 1], highlight ? 0.32 : 1.5, r);
          b[3 * i + 2] = mix(g.rest[3 * i + 2], highlight ? 0.035 : 0.38, r);
        }
        g.o.instanceColor.needsUpdate = true;
      }
    }
    for (let j = 0; j < K; j++) {
      let phase = (t * 0.65 + j * 0.103) % 1,
        pts = paths[j],
        i = Math.floor(phase * 19),
        p = mix3(pts[i], pts[i + 1], phase * 19 - i);
      let v = (zoomed ? 0.004 : 0.009) * drive * (0.68 + 0.32 * sin(PI * phase));
      put(spots, j, p, [v, v, v], '#ffedb1');
    }
    spots.instanceMatrix.needsUpdate = true;
    spots.instanceColor.needsUpdate = true;
  }
  select(Math.floor(P.place(opts.hz || 1000) * N));
  const setSpan = (s) => {
    zoomed = s < 0.6;
    flag.visible = spots.visible && s > 3.0;
  };
  // Near views use only the in-frustum instances. Every distant cell
  // is shown as one point, preserving its color, position and pick index.
  let buffers = false;
  function prepareCamera(cam, height) {
    const s = (cam.top - cam.bottom) / cam.zoom;
    setSpan(s);
    if (!buffers) {
      for (const g of groups) {
        const h = new T.BufferGeometry(),
          a = new Float32Array(g.n * 3);
        for (let i = 0; i < g.n; i++) a.set(records[g.first + i].xyz, i * 3);
        h.setAttribute('position', new T.BufferAttribute(a, 3));
        h.setAttribute('color', new T.BufferAttribute(g.o.instanceColor.array, 3));
        g.dots = new T.Points(h, new T.PointsMaterial({ vertexColors: true, size: 1, sizeAttenuation: false }));
        g.dots.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <color_fragment>',
            `
           #include <color_fragment>
           vec2 aspect=2.0*gl_PointCoord-vec2(1.0);
           float radius2=dot(aspect,aspect);
           if (radius2>1.0) discard;
           diffuseColor.rgb*=0.74+0.26*sqrt(1.0-radius2)-0.18*aspect.y;
         `,
          );
        };
        g.dots.userData = { ...g.o.userData, transient: true };
        root.add(g.dots);
        g.near = g.o.clone();
        g.near.userData.transient = true;
        g.near.frustumCulled = false;
        root.add(g.near);
        g.near.userData.map = new Uint32Array(g.n);
        g.o.userData.archiveOnly = true;
      }
      buffers = true;
    }
    const proj = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      q = new T.Vector3();
    for (const g of groups) {
      const on = layers.find((l) => l.id === g.kind).active !== false,
        close = s < (g.kind === 'somas' ? 1.1 : 0.63);
      g.o.visible = false;
      g.near.visible = on && close;
      g.dots.visible = on && !close;
      if (!on) continue;
      if (!close) {
        g.dots.material.size = Math.max(1.3, ((g.kind === 'somas' ? 0.02 : 0.01) * height) / s);
        if (g.version !== g.o.instanceColor.version) {
          g.version = g.o.instanceColor.version;
          g.dots.geometry.attributes.color.needsUpdate = true;
        }
      } else {
        let b = g.near,
          n = 0;
        for (let i = 0; i < g.n; i++) {
          q.fromArray(records[g.first + i].xyz).applyMatrix4(proj);
          if (Math.abs(q.x) > 1 + 0.11 / s || Math.abs(q.y) > 1 + 0.11 / s || Math.abs(q.z) > 1) continue;
          b.instanceMatrix.array.set(g.o.instanceMatrix.array.subarray(i * 16, i * 16 + 16), n * 16);
          b.instanceColor.array.set(g.o.instanceColor.array.subarray(i * 3, i * 3 + 3), n * 3);
          b.userData.map[n++] = i;
        }
        b.count = n;
        b.instanceMatrix.needsUpdate = true;
        b.instanceColor.needsUpdate = true;
        b.boundingSphere = null;
      }
    }
  }

  return {
    root,
    views,
    pins,
    unit: 'mm',
    layers,
    prepareCamera,
    step,
    hit,
    records,
    index,
    select,
    controlsFor,
    get current() {
      return records[sel];
    },
    get paths() {
      return paths;
    },
    stats: { maxScatter, rejections },
    setSpan,
  };
}
