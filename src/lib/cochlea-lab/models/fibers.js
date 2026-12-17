import * as THREE from 'three';
import { NineFibers } from '../science/index.js';
import { CochleaGeo } from './tools.js';

/* Isolate one synthetic group. Centerlines are in the same coordinate
   system as the full nerve view. End markers are visual aids. */
export default function fibers(opts = {}) {
  const r = NineFibers.solve(opts),
    T = THREE,
    { V, C, studio, mix3 } = CochleaGeo;
  const { geom: g, contacts, fibers } = r,
    { begin, soma, across, anchor } = g;
  const root = new T.Group();
  root.name = 'Nine fibers · ' + g.id;
  const layers = [
    {
      id: 'hCell',
      name: 'Shared receptor',
      color: '#f3bc71',
      info:
        'The nine paths begin at the same modeled receptor, ' +
        g.id +
        '. Its enlarged marker is outside the electrical calculation.',
    },
    {
      id: 'curves',
      name: 'Peripheral fibers',
      color: '#81cbc4',
      info: 'Each path is a passive cable 1.5 µm in electrical diameter. Tubes are thickened for display. The local color shows a voltage change.',
    },
    {
      id: 'bodies',
      name: 'Ganglion cell markers',
      color: '#9ed7c2',
      info: 'The end spheres mark the assigned cell centers. The solver stops here. It contains no soma membrane or central axon.',
    },
    {
      id: 'contacts',
      name: 'Source and flanks',
      color: '#ecaf68',
      info: 'The first phase withdraws current through the central disk. The flanks either stay inactive or each supply half of the return.',
    },
    {
      id: 'carrier',
      name: 'Insulating surface',
      color: '#467c7c',
      info: 'An infinite insulating plane is assumed for the field. Only a small supporting strip is drawn.',
    },
    {
      id: 'read',
      name: 'Sample cursor',
      color: '#ffebb4',
      info: 'The white ring marks a sample from the selected cable. Select another path or use the plot to move it.',
    },
  ];
  const { mesh, lines } = studio(root, layers);
  const center = contacts[1].point,
    axis = V(across),
    along = axis
      .clone()
      .cross(new T.Vector3(0, 1, 0))
      .normalize();
  const at = (u, v, w = 0) =>
    V(center)
      .addScaledVector(axis, u)
      .addScaledVector(along, w)
      .add(new T.Vector3(0, v, 0))
      .toArray();
  const set = (o, a) => {
    o.position.set(...a);
    return o;
  };
  const torus = (id, s, a, rr, b, c) => {
    const o = set(mesh(new T.TorusGeometry(rr, b, 10, 72), id, s, c), a);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const support = set(
    mesh(new T.BoxGeometry(1.96, 0.07, 0.51), 'carrier', 'Return surface', '#416764'),
    at(0, -0.053),
  );
  support.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis);
  for (let k of [-1, 1]) {
    set(
      mesh(new T.CylinderGeometry(0.255, 0.255, 0.07, 56), 'carrier', 'Carrier end', '#416764'),
      at(0.98 * k, -0.053),
    );
    const stripe = lines('carrier', 'Embedded track', 7);
    stripe.add([at(-1.01, -0.019, k * 0.229), at(1.01, -0.019, k * 0.229)], '#d2b98b', 0.0029);
    stripe.done();
  }
  for (let [j, d] of contacts.entries()) {
    let color = !j || j === 2 ? (d.weight ? '#8ccdbd' : '#7e9290') : '#ecad64';
    let c = set(
      mesh(
        new T.CylinderGeometry(0.2, 0.2, 0.021, 80),
        'contacts',
        j === 1 ? 'Cathodic source' : 'Flank',
        color,
        { metalness: 0.24, roughness: 0.39 },
      ),
      [d.point[0], d.point[1] - 0.0105, d.point[2]],
    );
    c.userData.electrode = j;
    torus('contacts', 'Contact rim', d.point, 0.201, 0.0048, '#c9d6bf');
    for (let k = 1; k <= 4; k++)
      torus('contacts', 'Machining mark', d.point, 0.039 * k, 0.0009, j === 1 ? '#f9c477' : '#a6bec0');
  }
  const receptor = set(mesh(new T.SphereGeometry(1, 28, 20), 'hCell', g.id, '#ffc46f'), [
    begin[0],
    begin[1] + 0.018,
    begin[2],
  ]);
  receptor.scale.set(0.013, 0.026, 0.014);
  const neutral = C('#699b98'),
    positive = C('#ffb54a'),
    negative = C('#4c9bed'),
    faint = C('#b0cfc2');
  let tint = new T.Color();
  const meshRows = [],
    nodes = [],
    sides = 10;
  const arc = Array.from({ length: 9 }, (_, j) => {
    const c = fibers[j],
      n = lines('curves', c.id, sides, { roughness: 0.5 });
    n.add(c.xyz, neutral, 0.004);
    const v = n.done();
    v.userData.row = j;
    meshRows.push(v);
    let node = set(mesh(new T.SphereGeometry(0.014, 24, 15), 'bodies', c.id, '#a5dec8'), c.xyz.at(-1));
    node.userData.row = j;
    nodes.push(node);
    return c.xyz;
  });
  const cursor = set(
    mesh(new T.TorusGeometry(0.015, 0.0024, 12, 42), 'read', 'Sample', '#fff2b7', {
      emissive: 0xffd783,
      emissiveIntensity: 0.4,
    }),
    anchor,
  );
  cursor.userData.guide = true;
  const corner = V(begin).distanceTo(V(soma));
  const span0 = Math.max(2.13, corner * 1.1 + 0.36, begin[1] - center[1] + 0.8);
  const target = mix3(anchor, center, 0.45);
  const dir = (a, b, c) =>
    axis
      .clone()
      .multiplyScalar(a)
      .addScaledVector(along, b)
      .add(new T.Vector3(0, c, 0))
      .toArray();
  const views = [
    { name: 'Electrodes', target, dir: dir(0.9, -0.78, 0.62), span: span0 },
    {
      name: 'Nine paths',
      target: mix3(begin, soma, 0.5),
      dir: dir(0.96, -0.22, 0.49),
      span: Math.max(0.61, corner * 1.04 + 0.25),
      hide: ['carrier', 'contacts'],
    },
    {
      name: 'Nerve ends',
      target: soma,
      dir: dir(0.33, 0.94, 0.66),
      span: Math.max(0.61, 2.45 * Math.max(...arc.map((x) => V(x.at(-1)).distanceTo(V(soma))))),
      hide: ['hCell', 'carrier', 'contacts'],
    },
    {
      name: 'Above',
      target: anchor,
      dir: dir(0.012, 0.016, 1),
      span: Math.max(2.55, corner + 1.3) + Math.abs(r.p.shift) * 1.52,
    },
  ];
  const pins = [
    { id: 'hCell', label: g.id, at: begin, side: 'left' },
    { id: 'bodies', label: 'Cell bodies', at: fibers[0].xyz.at(-1), side: 'right' },
    { id: 'contacts', label: 'Center disk', at: center, side: 'right' },
    { id: 'curves', label: 'Nine fibers', at: fibers[4].xyz[r.p.steps / 2], side: 'left' },
  ];
  let sel = r.order[0],
    sample = fibers[sel].at,
    us = r.p.width,
    values = [];
  function select(row, j) {
    sel = row;
    sample = j;
    const p = arc[row];
    cursor.position.set(...p[j]);
    const n = V(p[Math.min(j + 1, p.length - 1)])
      .sub(V(p[Math.max(j - 1, 0)]))
      .normalize();
    cursor.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
  }
  function step(t, state = {}) {
    const u = (t / 4.6) % 1;
    us =
      state.us ??
      (u < 0.43
        ? r.p.width * Math.min(1, u / 0.32)
        : r.p.width + (r.duration - r.p.width) * ((u - 0.43) / 0.57));
    values = fibers.map((f) => f.state(us));
    for (const [i, o] of meshRows.entries()) {
      let col = o.geometry.attributes.color;
      for (let j = 0; j < values[i].length; j++) {
        const u = values[i][j];
        tint.copy(neutral).lerp(u >= 0 ? positive : negative, Math.min(1, Math.sqrt(Math.abs(u) / r.bound)));
        if (i === sel) tint.multiplyScalar(1.26);
        for (let k = 0; k < sides; k++) tint.toArray(col.array, (j * sides + k) * 3);
      }
      nodes[i].material.color.copy(i === sel ? faint : neutral);
      nodes[i].material.emissive.set(i === sel ? '#4b6636' : '#061619');
      col.needsUpdate = true;
    }
  }
  function hit(m, i, point) {
    let row = m.userData.row;
    if (row == null) return null;
    const a = arc[row],
      j =
        m.userData.layer === 'bodies'
          ? r.p.steps
          : a.reduce(
              (k, q, l) => (V(q).distanceToSquared(point) < V(a[k]).distanceToSquared(point) ? l : k),
              0,
            );
    select(row, j);
    return {
      name: fibers[row].id,
      info:
        ((100 * j) / r.p.steps).toFixed(1) +
        '% from the receptor along this path. At ' +
        us.toFixed(1) +
        ' µs, local membrane change is ' +
        values[row][j].toFixed(4) +
        ' mV.',
    };
  }
  select(sel, sample);
  step(0, { us: r.p.width });
  return {
    root,
    layers,
    views,
    pins,
    unit: 'mm',
    result: r,
    step,
    hit,
    select,
    get us() {
      return us;
    },
    get values() {
      return values;
    },
    get row() {
      return sel;
    },
    get sample() {
      return sample;
    },
  };
}
