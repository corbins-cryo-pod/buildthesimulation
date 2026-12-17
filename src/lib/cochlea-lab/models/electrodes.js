import * as THREE from 'three';
import { CochleaPlace, CurvedArray } from '../science/index.js';
import { CochleaGeo } from './tools.js';

import spiral from './spiral.js';
import drivenArray from './driven.js';
/* A removable virtual carrier in the lower turn, with the full generated
   ganglion population. Geometry is indexed in model units (mm). */
export default function electrodes(opts = {}) {
  const P = CochleaPlace,
    T = THREE,
    { studio, sample, mix3, bezier, V, C } = CochleaGeo;
  const s = spiral({}),
    { root, frame } = s;
  const q = CurvedArray.build(frame, opts),
    all = CurvedArray.atlas();
  root.name = 'Place comparison · curved carrier';
  const kept = ['shell', 'tymp', 'duct', 'bm', 'oc', 'nerve', 'windows', 'vascular'];
  const layers = s.layers.filter((l) => kept.includes(l.id));
  for (let x of root.children.slice())
    if (!kept.includes(x.userData.layer) || x.userData.guide) {
      root.remove(x);
      x.geometry?.dispose();
      x.material?.dispose();
    }
  for (let l of layers) l.on = ['shell', 'tymp', 'nerve', 'windows', 'vascular'].includes(l.id);
  layers.unshift(
    {
      id: 'bands',
      name: 'Sixteen bands',
      color: '#fbc37e',
      on: true,
      info: 'Sixteen ring contacts follow a curved carrier at 1.2 mm pitch along its centerline. Select a band to compare its place two ways. This is a geometric illustration.',
    },
    {
      id: 'carrier',
      name: 'Tapered carrier',
      color: '#6aabb8',
      on: true,
      info: 'A schematic tapered lead occupies the lower chamber. The first station is the basal end of the illustrated canal. No insertion force, entry procedure or tissue deformation is modeled.',
    },
    {
      id: 'cloud',
      name: '31,500 soma centers',
      color: '#78c7b6',
      on: true,
      info: 'The centers come from the generated population in Nerve. Each small marker occupies an assigned ganglion position. Marker shape is simplified.',
    },
    {
      id: 'projection',
      name: 'Same section',
      color: '#feab5f',
      on: true,
      info: 'The gold marker identifies the sensory site in the model section used to place this contact.',
    },
    {
      id: 'closest',
      name: 'Nearest soma',
      color: '#aefff0',
      on: true,
      info: 'The mint marker shows the closest generated ganglion cell center in three dimensions. The line gives the straight distance from the contact center. It is not an axon or a current path.',
    },
  );
  const { mesh, inst, put, lines, surface } = studio(root, layers);
  const cloud = inst(new T.IcosahedronGeometry(1, 0), 'cloud', 'Spiral ganglion cell positions', 31500);
  for (let i = 0; i < 31500; i++)
    put(
      cloud,
      i,
      [all.x[i], all.y[i], all.z[i]],
      [0.011, 0.012, 0.011],
      C('#518d86').lerp(C('#ade1c8'), 0.5 + 0.48 * Math.sin(i * 0.79571)),
    );
  const rail = lines('carrier', 'Insulating carrier', 20, { roughness: 0.37 });
  const lead = sample(680, (u) => q.coords(u * q.length));
  rail.add(
    lead,
    (u) => C('#448292').lerp(C('#aadcce'), 0.18 + 0.39 * u),
    (u) => q.radius(u * q.length),
  );
  const e = V(lead[0]),
    begin = e.clone().sub(V(lead[3])).normalize();
  const cut = e.clone().addScaledVector(begin, 0.45);
  const tail = bezier(
    66,
    e.toArray(),
    cut.toArray(),
    cut
      .clone()
      .addScaledVector(begin, 0.55)
      .add(new T.Vector3(-0.14, -0.18, 0.04))
      .toArray(),
    cut
      .clone()
      .addScaledVector(begin, 1.08)
      .add(new T.Vector3(-0.51, -0.69, 0.015))
      .toArray(),
  );
  rail.add(tail, '#6397a5', (t) => 0.14 + 0.073 * t);
  rail.done();
  const end = mesh(
    new T.SphereGeometry(q.radius(q.length), 20, 13),
    'carrier',
    'Rounded distal end',
    '#78b7b3',
  );
  end.position.set(...lead.at(-1));
  function frameAt(t) {
    const v = V(q.coords(t)),
      tangent = V(q.coords(Math.min(q.length, t + 0.002)))
        .sub(V(q.coords(Math.max(t - 0.002, 0))))
        .normalize();
    const b = tangent
        .clone()
        .cross(new T.Vector3(0, 1, 0))
        .normalize(),
      u = b.clone().cross(tangent).normalize();
    return {
      v,
      tangent,
      b,
      u,
      polar: (r, a) =>
        v
          .clone()
          .addScaledVector(u, r * Math.cos(a))
          .addScaledVector(b, r * Math.sin(a))
          .toArray(),
    };
  }
  const seam = lines('carrier', 'Orientation stripe', 6);
  seam.add(
    lead.map((p, i) => {
      const x = (i * q.length) / (lead.length - 1);
      return frameAt(x).polar(q.radius(x), 0.67);
    }),
    '#d9e5d0',
    0.0042,
  );
  seam.done();
  const bands = [],
    rims = lines('bands', 'Band edges', 8, { roughness: 0.35, metalness: 0.25 });
  for (const [i, d] of q.contacts.entries()) {
    const a = d.mm - 0.2,
      b = d.mm + 0.2;
    const contour = sample(12, (t) => frameAt(a + t * 0.4));
    const ring = surface(
      'bands',
      'Band ' + String(i + 1).padStart(2, '0'),
      12,
      36,
      (t, u, j, k) =>
        contour[j].polar(
          q.radius(a + t * 0.4) + 0.015 - P.clamp(1 - Math.min(t, 1 - t) * 12) * 0.015,
          u * P.TAU,
        ),
      (t, u) =>
        C('#f2be77').lerp(C('#ffe2a3'), 0.15 + 0.23 * Math.cos(u * P.TAU * 2) + 0.14 * Math.sin(t * 10)),
      { roughness: 0.32, metalness: 0.2 },
    );
    ring.userData.site = i;
    bands.push(ring);
    for (let dir of [-1, 1]) {
      const v = d.mm + dir * 0.166,
        f = frameAt(v);
      rims.add(
        sample(48, (t) => f.polar(q.radius(v) + 0.014, t * P.TAU)),
        '#fff0c1',
        0.004,
      );
    }
  }
  rims.done();
  const pins = [
    { id: 'bands', at: [0, 0, 0], label: 'Band', side: 'left' },
    { id: 'projection', at: [0, 0, 0], label: 'Sensory site', side: 'left' },
    { id: 'closest', at: [0, 0, 0], label: 'Nearest soma', side: 'right' },
    { id: 'carrier', at: tail.at(-1), label: 'Lead', side: 'left' },
    { id: 'cloud', at: P.sg(0.725), label: 'Ganglion', side: 'right' },
  ];
  const selected = mesh(new T.TorusGeometry(1, 0.065, 10, 56), 'bands', 'Contact marker', '#ffce78', {
    emissive: 0xec8721,
    emissiveIntensity: 0.52,
  });
  selected.userData.guide = true;
  const cm = mesh(new T.SphereGeometry(0.048, 20, 12), 'closest', 'Closest soma center', '#c7fff1', {
    emissive: 0x52e7c0,
    emissiveIntensity: 0.36,
  });
  const pm = mesh(new T.SphereGeometry(0.056, 20, 12), 'projection', 'Sensory site', '#ffc176', {
    emissive: 0xff8f31,
    emissiveIntensity: 0.54,
  });
  cm.userData.guide = pm.userData.guide = true;
  const guide = (l, c) => {
    const line = mesh(new T.CylinderGeometry(1, 1, 1, 9), l, 'Geometric distance', c, {
      emissive: c,
      emissiveIntensity: 0.23,
    });
    line.userData.guide = true;
    return line;
  };
  const g1 = guide('projection', '#ffa05e'),
    g2 = guide('closest', '#aefff0');
  function rod(o, v, w) {
    let delta = V(w).sub(V(v));
    o.position.set(...mix3(v, w, 0.5));
    o.scale.set(0.006, delta.length(), 0.006);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  }
  const views = [
    { name: 'Lower turn', target: [-0.17, -0.38, 0.32], span: 10.3, dir: [-0.18, 1.2, 0.62] },
    {
      name: 'Exposed',
      target: [-0.3, -0.4, 0.33],
      span: 10.5,
      dir: [0.05, 1, 0.2],
      hide: ['tymp', 'shell', 'windows', 'vascular'],
    },
    {
      name: 'At contact',
      target: [0, 0, 0],
      span: 3,
      dir: [0, 1, 1],
      hide: ['tymp', 'shell', 'windows', 'vascular', 'nerve'],
    },
    {
      name: 'Sensory site',
      target: [0, 0, 0],
      span: 3.7,
      dir: [0, 1, 1],
      hide: ['tymp', 'shell', 'windows', 'vascular', 'nerve'],
      show: ['oc', 'bm'],
    },
    {
      name: 'Carrier',
      target: [-0.15, -0.49, 0.75],
      span: 9.2,
      dir: [0.14, 1, 0.42],
      hide: ['tymp', 'shell', 'windows', 'vascular', 'nerve', 'cloud', 'projection', 'closest'],
    },
  ];
  let choice = 0,
    rest,
    times,
    condition,
    cursor,
    probe;
  function choose(i) {
    choice = Math.max(0, Math.min(15, Math.round(i)));
    times = null;
    const d = q.contacts[choice],
      f = frameAt(d.mm);
    bands.forEach((r, k) => {
      r.material.emissive.set(k === choice ? 0xf29224 : 0x271006);
      r.material.emissiveIntensity = k === choice ? 0.85 : 0.12;
    });
    selected.position.copy(f.v);
    selected.scale.setScalar(d.bandRadius + 0.059);
    selected.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), f.tangent);
    cm.position.set(...d.near.point);
    pm.position.set(...d.mappedPoint);
    rod(g1, d.q, d.mappedPoint);
    rod(g2, d.q, d.near.point);
    pins[0].at = d.q;
    pins[0].label = 'Band ' + (choice + 1);
    pins[1].at = d.mappedPoint;
    pins[2].at = d.near.point;
    pins[2].label = d.nearestID;
    const center = mix3(d.near.point, d.q, 0.5);
    center[1] += 0.09;
    const v = f.tangent
      .clone()
      .multiplyScalar(0.8)
      .addScaledVector(f.u, 0.63)
      .addScaledVector(f.b, 0.82)
      .normalize();
    Object.assign(views[2], {
      target: center,
      span: Math.max(1.56, d.near.dist * 1.44 + 0.74),
      dir: v.toArray(),
    });
    Object.assign(views[3], {
      target: center,
      span: Math.max(2.12, d.near.dist * 1.24 + 0.78),
      dir: f.tangent
        .clone()
        .multiplyScalar(-0.32)
        .addScaledVector(f.u, 0.68)
        .addScaledVector(f.b, 1)
        .normalize()
        .toArray(),
    });
    return d;
  }
  choose(opts.contact ?? 13);
  // Contact selection is indicated by the torus. Only delivered pulses light the
  // metal itself, so a channel in a silent interval does not appear to be firing.
  function step(t, { trial }) {
    if (!trial) {
      if (rest) {
        cloud.instanceColor.array.set(rest);
        cloud.instanceColor.needsUpdate = true;
        rest = times = null;
        choose(choice);
      }
      return;
    }
    if (!rest) rest = cloud.instanceColor.array.slice();
    if (
      times === trial.lastTimes &&
      condition === trial.condition &&
      cursor === trial.timeMs &&
      probe === trial.index
    )
      return;
    times = trial.lastTimes;
    condition = trial.condition;
    cursor = trial.timeMs;
    probe = trial.index;
    for (let i = 0; i < bands.length; i++) {
      const mat = bands[i].material;
      mat.emissive.setHex(0xff8d20);
      mat.emissiveIntensity = 2.4 * trial.contactLevel[i];
    }
    // A five-millisecond afterglow marks events in the current replay only.
    const colors = cloud.instanceColor.array;
    for (let i = 0; i < cloud.count; i++) {
      const alive = trial.alive[i];
      const age = alive ? trial.lastSpike(i) : Infinity;
      const glow = age >= 0 && age < 5 ? (1 - age / 5) ** 2 : 0;
      const k = i * 3,
        shade = alive ? 0.54 : 0.055;
      const selected = i === probe ? (alive ? 0.95 : 0.17) : 0;
      colors[k] = rest[k] * shade + 0.24 * glow + selected;
      colors[k + 1] = rest[k + 1] * shade + 2.65 * glow + selected * 0.9;
      colors[k + 2] = rest[k + 2] * shade + 1.54 * glow + selected * 0.62;
    }
    cloud.instanceColor.needsUpdate = true;
  }
  function hit(o, id, point) {
    if (o.userData.layer === 'bands' || o.userData.layer === 'carrier') {
      let i = o.userData.site;
      if (i == null)
        i = q.contacts.reduce(
          (a, r, k) =>
            point.distanceToSquared(V(r.q)) < point.distanceToSquared(V(q.contacts[a].q)) ? k : a,
          0,
        );
      const d = choose(i);
      return {
        arrayIndex: i,
        name: 'Band ' + (i + 1),
        info:
          d.mm.toFixed(2) +
          ' mm along the carrier. The adjacent section corresponds to ' +
          Math.round(d.freq) +
          ' Hz on the reference map.',
      };
    }
    if (o === cloud) {
      const parent = Math.floor(id / 9);
      return {
        fiberIndex: id,
        name: CurvedArray.body(id),
        info:
          'Assigned input ' +
          CurvedArray.cell(parent) +
          '. Estimated input bin ' +
          Math.round(P.freq((parent + 0.5) / 3500)) +
          ' Hz.',
      };
    }
    return null;
  }
  const result = {
    root,
    unit: 'mm',
    layers,
    pins,
    views,
    hit,
    choose,
    step,
    layout: q,
    get contact() {
      return q.contacts[choice];
    },
  };
  return opts.pulse ? drivenArray(result, opts) : result;
}
