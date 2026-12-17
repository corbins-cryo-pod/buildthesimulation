import * as THREE from 'three';
import { WholeArray } from '../science/index.js';
import { CochleaGeo } from './tools.js';

/* The same carrier in a fixed configuration, with three selectable paths.
   Color the somata by each cable's largest rise at 40 microseconds.
   A small ring on the curves locates the actual sample. */
export default function drivenArray(m, opts) {
  const T = THREE,
    { V, studio, C, mix3 } = CochleaGeo,
    { root, layers, layout } = m;
  const rows = [
    [
      'first',
      'Largest rise',
      '#ffb255',
      'The gold line joins one receptor and the cell whose path has the largest positive voltage change anywhere along it at 40 µs.',
    ],
    [
      'nearby',
      'Closest cell body',
      '#83e9cb',
      'This mint line leads to the closest cell body. Portions of this path can be farther from the source than other, higher ranking paths.',
    ],
    [
      'chosen',
      'Inspection path',
      '#f6efe2',
      'A white path appears when you inspect a third fiber. The ring follows the point selected on the profile.',
    ],
  ];
  for (let [id, name, color, info] of rows) layers.push({ id, name, color, info, on: true });
  const remove = ['shell', 'tymp', 'duct', 'bm', 'oc', 'nerve', 'windows', 'vascular', 'projection', 'closest'];
  for (let o of root.children.slice()) {
    if (remove.includes(o.userData.layer)) {
      root.remove(o);
      o.geometry?.dispose();
      o.material?.dispose();
    }
  }
  for (let i = layers.length - 1; i >= 0; i--) if (remove.includes(layers[i].id)) layers.splice(i, 1);
  layers.push({
    id: 'probe',
    name: 'Band approximation',
    color: '#ffc380',
    info: 'The electrical field uses a straight, open-ended cylinder tangent to the carrier at the center of the selected band. Current is spread uniformly over the curved side only.',
    on: false,
  });
  const cloud = root.children.find((o) => o.userData.layer === 'cloud');
  const cloudLayer = layers.find((l) => l.id === 'cloud');
  cloudLayer.info =
    'Each marker uses the largest voltage rise anywhere along its fiber. Teal indicates a small fraction of the largest response, orange a large fraction. The marker position identifies the cell. The peak can occur anywhere along its path.';
  const { mesh, lines } = studio(root, layers);
  const probe = mesh(new T.CylinderGeometry(1, 1, 0.4, 72, 1, true), 'probe', 'Source cylinder', '#e7aa59', {
    metalness: 0.26,
    roughness: 0.36,
    side: T.DoubleSide,
  });
  const rims = [-1, 1].map((sign) =>
    mesh(new T.TorusGeometry(1, 0.03, 8, 64), 'probe', 'Band rim', '#ffe4b0', {
      metalness: 0.14,
      roughness: 0.3,
    }),
  );
  const views = [
    {
      name: 'Contact & paths',
      target: [0, 0, 0],
      span: 2.1,
      dir: [0.2, 1, 0.1],
      hide: ['cloud', 'carrier', 'bands'],
      show: ['probe'],
    },
    { name: 'All cells', target: [-0.3, -0.44, 0.33], span: 9.9, dir: [0.05, 1, 0.2] },
    { name: 'Local cells', target: [0, 0, 0], span: 2, dir: [0.2, 1, 0.1] },
    { name: 'Paths only', target: [0, 0, 0], span: 2, dir: [0.2, 1, 0.1], hide: ['cloud', 'bands', 'carrier'] },
  ];
  const pins = [
    m.pins[0],
    { id: 'first', at: [0, 0, 0], label: 'Largest', side: 'right' },
    { id: 'nearby', at: [0, 0, 0], label: 'Closest', side: 'left' },
  ];
  pins.push({ id: 'probe', at: [0, 0, 0], label: 'Band', side: 'right' });
  const cursor = mesh(new T.TorusGeometry(0.02, 0.0035, 10, 40), 'chosen', 'Selected sample', '#fffddd', {
    emissive: 0xffdfac,
    emissiveIntensity: 0.57,
  });
  cursor.userData.guide = true;
  let calc,
    curves = [],
    path,
    index,
    which,
    level = opts.ends || 'sealed';
  const neutral = C('#2a5d69'),
    mid = C('#72bca5'),
    warm = C('#ff9a38'),
    clr = C(0);
  function rebuildPaths() {
    for (let o of curves) {
      root.remove(o);
      o.geometry.dispose();
      o.material.dispose();
    }
    curves = [];
    const ids = [calc.leader, calc.near];
    if (!ids.includes(which)) ids.push(which);
    for (let j = 0; j < ids.length; j++) {
      const id = ids[j],
        entry = calc.inspect(id),
        [layer, , color] = rows[j];
      const l = lines(layer, entry.id, 10, { emissive: color, emissiveIntensity: 0.26 });
      l.add(entry.xyz, color, id === which ? 0.01 : 0.007);
      const trace = l.done(),
        end = mesh(new T.SphereGeometry(0.02, 16, 10), layer, entry.id, color, {
          emissive: color,
          emissiveIntensity: 0.26,
        });
      end.position.set(...entry.xyz.at(-1));
      for (let o of [trace, end]) {
        o.visible = layers.find((l) => l.id === layer)?.active !== false;
        o.userData.gid = id;
        curves.push(o);
      }
      if (j < 2) {
        pins[j + 1].at = entry.xyz.at(-1);
        pins[j + 1].label = (j ? 'Closest · ' : 'Largest · ') + entry.id;
      }
    }
    const scene = new T.Box3(),
      small = new T.Box3();
    for (let i of ids)
      for (const p of calc.inspect(i).xyz) {
        scene.expandByPoint(V(p));
        small.expandByPoint(V(p));
      }
    const d = m.contact,
      center = V(d.q),
      t = V(layout.coords(d.mm + 0.02))
        .sub(V(layout.coords(d.mm - 0.02)))
        .normalize();
    probe.position.copy(center);
    probe.scale.set(d.bandRadius, 1, d.bandRadius);
    probe.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), t);
    for (let j = 0; j < 2; j++) {
      const rim = rims[j];
      rim.position.copy(center).addScaledVector(t, j ? 0.2 : -0.2);
      rim.scale.setScalar(d.bandRadius);
      rim.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), t);
    }
    pins[3].at = d.q;
    pins[3].label = 'Band ' + (d.idx + 1);
    scene.expandByPoint(center);
    for (let side of [-1, 1]) scene.expandByPoint(center.clone().addScaledVector(t, side * 0.2));
    const b = t
        .clone()
        .cross(new T.Vector3(0, 1, 0))
        .normalize(),
      u = b.clone().cross(t).normalize();
    const vec = (r, s, z) =>
      b.clone().multiplyScalar(r).addScaledVector(t, s).addScaledVector(u, z).normalize().toArray();
    for (let j of [0, 2, 3]) {
      const box = j === 3 ? small : scene,
        w = box.getSize(new T.Vector3()).length();
      Object.assign(views[j], {
        target: box.getCenter(new T.Vector3()).toArray(),
        span: Math.max(
          j === 3 ? 0.58 : j === 0 ? 0.84 : 1.25,
          w * (j === 3 ? 1.01 : j === 0 ? 0.88 : 1.3) + (j === 3 ? 0.19 : j === 0 ? 0.26 : 0.6),
        ),
        dir: j === 0 ? vec(0.23, 1, 0.32) : j === 2 ? vec(0.14, -0.22, 1) : vec(-0.13, 1, 0.48),
      });
    }
  }
  function cursorAt(k) {
    index = Math.max(0, Math.min(96, Math.round(k)));
    const a = path.xyz;
    cursor.position.set(...a[index]);
    cursor.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      V(a[Math.min(index + 1, 96)])
        .sub(V(a[Math.max(index - 1, 0)]))
        .normalize(),
    );
  }
  function select(id, k) {
    which = id;
    path = calc.inspect(id);
    rebuildPaths();
    cursorAt(k ?? path.at);
  }
  function choose(i, boundary = level, keep = false) {
    const d = m.choose(i);
    level = boundary;
    calc = WholeArray.evaluate(layout, d.idx, level);
    for (let j = 0; j < 31500; j++) {
      const v = calc.peak[j] / calc.high;
      if (v < 0.45) clr.copy(neutral).lerp(mid, Math.sqrt(v / 0.45));
      else clr.copy(mid).lerp(warm, (v - 0.45) / 0.55);
      cloud.setColorAt(j, clr);
    }
    cloud.instanceColor.needsUpdate = true;
    select(keep && which != null ? which : calc.leader);
    return d;
  }
  choose(opts.contact ?? 13);
  function hit(o, id, pt) {
    let k = o.userData.gid ?? (o === cloud ? id : null);
    if (k != null) {
      const p = calc.inspect(k),
        at =
          o === cloud
            ? p.at
            : p.xyz.reduce(
                (a, v, i) => (V(v).distanceToSquared(pt) < V(p.xyz[a]).distanceToSquared(pt) ? i : a),
                0,
              );
      return {
        pathID: k,
        site: at,
        name: p.id,
        info:
          'Rank ' +
          p.rank.toLocaleString('en-US') +
          ' of 31,500. Largest rise at 40 µs is ' +
          p.peak.toFixed(4) +
          ' mV.',
      };
    }
    return m.hit(o, id, pt);
  }
  return {
    root,
    layers,
    unit: 'mm',
    views,
    pins,
    hit,
    choose,
    select,
    cursorAt,
    layout,
    pulse: true,
    get contact() {
      return m.contact;
    },
    get result() {
      return calc;
    },
    get path() {
      return path;
    },
    get index() {
      return index;
    },
  };
}
