import * as THREE from 'three';

// Distances are in µm. Each level is a separate illustrative field of view.
function section(g) {
  const jitter = scale => scale * (2 * g.random() - 1);
  // Depth below pia, number of sampled somas, soma radius and two stain colours.
  const layers = [
    [180, 18, 7, 0x405b60, 0xaccfc3],
    [470, 220, 8, 0x245154, 0x87e1ce],
    [1250, 240, 11, 0x41374b, 0xffba8c],
    [1540, 245, 7, 0x654052, 0xf3b1c3],
    [2190, 155, 15, 0x223f4a, 0x7cddca],
    [2800, 228, 10, 0x413947, 0xe3b878]
  ];
  const point = (x, depth, z) =>
    [x, 1400 - depth + 46 * Math.sin(x / 400) + 18 * Math.cos((x + z) / 184), z];

  layers.forEach(([bottom, count, radius, ground, tint], layer) => {
    const top = layer ? layers[layer - 1][0] : 0;
    // A continuous undulating tissue face behind the sampled cell population.
    const band = new THREE.BoxGeometry(2140, bottom - top, 325, 24, 1, 4);
    const p = band.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, ...point(p.getX(i), (top + bottom) / 2 - p.getY(i), p.getZ(i) - 360));
    }
    band.computeVertexNormals();
    g.mesh(layer, band, ground);

    for (let i = 0; i < count; i++) {
      const x = jitter(1040), z = jitter(138);
      const depth = top + 25 + (bottom - top - 50) * g.random();
      const r = radius * (1 + jitter(.26)), at = point(x, depth, z);
      const pyramidal = layer === 1 || layer === 2 || layer === 4;
      if (pyramidal) {
        g.tube(layer, [point(x, depth + r, z), at, point(x, depth - 2 * r, z)],
          [.68 * r, r, .18 * r], tint, 5, 3);
      } else {
        const length = layer === 5 ? 1.65 : 1;
        g.ellipsoid(layer, at, [r, r * length, r], tint, [0, 0, jitter(.32)], 5);
      }
      // Follow a subset of processes. Their diameters are emphasised at this scale.
      if (!layer) continue;
      if (i % 6 !== 0) {
        if (pyramidal) {
          g.tube(layer, [at, point(x + 21 * Math.cos(i), depth - 9 * r, z - 45)], [r * .35, 1], tint, 4, 1);
        } else if (i % 3 === 1) {
          g.tube(layer, [point(x - 46, depth - 37, z - 18), at, point(x + 65, depth + 86, z + 9)],
            [1, 2, 1], tint, 4, 2);
        }
        continue;
      }
      for (const sign of [-1, 1]) {
        const reach = sign * (58 + g.random() * 97);
        const down = pyramidal ? 15 + g.random() * 90 : jitter(105);
        const fork = point(x + .48 * reach, depth + down * .7, z + jitter(18));
        g.tube(layer, [at, fork, point(x + reach, depth + down, z + jitter(36))], [3, 2, 1], tint, 4, 4);
        g.tube(layer, [fork, point(x + .92 * reach, depth + down + jitter(90), z + jitter(62))], 1.3, tint, 4, 1);
      }
      if (!pyramidal) continue;
      const tuftX = x + jitter(70), tip = 50 + g.random() * 100;
      const crown = point(tuftX, tip, z);
      const halfway = point(x + jitter(36), (depth + tip) / 2, z + jitter(33));
      g.tube(layer, [at, halfway, crown], [r * .34, 2.8, 1.6], tint, 5, 8);
      for (const sign of [-1, 1]) {
        const arm = sign * (65 + g.random() * 120);
        g.tube(layer, [crown, point(tuftX + arm / 2, .61 * tip, z + jitter(22)),
          point(tuftX + arm, .49 * tip, z + jitter(38))], 1.8, tint, 4, 4);
        g.tube(layer, [halfway, point(x + arm, (tip + depth) / 2 - 92, z + jitter(55))], 1.7, tint, 4, 1);
      }
      if (layer !== 4) continue;
      const dx = jitter(80);
      const end = point(x + dx, 2800, z);
      const internode = t => at.map((value, n) => THREE.MathUtils.lerp(value, end[n], t));
      g.tube(layer, [at, end], 1.8, tint, 5, 1);
      for (let s = 1; s < 6; s++) {
        g.tube(layer, [internode(s / 6), internode((s + .96) / 6)], 3.5, 0xe5d8a6, 5, 1);
      }
    }
  });

  for (let i = 0; i < 14; i++) {
    const depth = 15 + 150 * g.random(), z = jitter(150);
    g.tube(0, Array.from({length:13}, (_, k) => point(-1050 + k * 175, depth + jitter(12), z + jitter(24))),
      2, 0xaed8c4, 4, 24);
  }
  // A pial vessel with narrower penetrating branches and capillaries.
  const surface = Array.from({length:17}, (_, k) => point(-1040 + 130 * k, -20, 34 + jitter(45)));
  g.tube(6, surface, 23, 0xd36562, 9, 40);
  for (const k of [2, 5, 10, 14]) {
    const stem = [surface[k]];
    for (let i = 1; i <= 9; i++) {
      const x = surface[k][0] + jitter(82), depth = 299 * i;
      const start = point(x, depth, 90 + jitter(70));
      stem.push(start);
      for (const sign of [-1, 1]) {
        const reach = sign * (115 + 180 * g.random());
        const fork = point(x + .6 * reach, depth + jitter(125), 110 + jitter(50));
        g.tube(6, [start, point(x + .15 * reach, depth - 34, 89), fork,
          point(x + reach, depth + jitter(107), 96)], [7, 6, 4, 3], 0xc65b60, 5, 8);
        g.tube(6, [fork, point(x + reach, depth + jitter(190), 61)], 3, 0xc65b60, 4, 1);
      }
    }
    g.tube(6, stem, stem.map((_, i) => 15 + 3 * Math.sin(k) - i), 0xc55a5d, 7, 32);
  }
}

function dendrite(g) {
  const fork = [0, -1, 0];
  g.ellipsoid(0, fork, [.71,.69,.69], 0x659f9d, [0,0,0], 18);
  const branches = [
    [[-8, -7, .6], [-6, -5.2, .22], [-3.6, -4.3, -.7], [-2, -2.5, -.48], fork],
    [fork, [2.2, -.4, .36], [4.5, .85, .8], [6.4, 2.9, .52], [8.7, 4.8, .9]],
    [fork, [-.45, 1.4, -.45], [-1.6, 3.94, -.9], [-1.4, 6.62, -.72], [-2.53, 9.1, .1]]
  ];
  branches.forEach((path, i) => {
    const r = [.69, .48, .42][i];
    g.tube(0, path, [r, r * .96, r * 1.1, r * .94, r], 0x659f9d, 18, 36);
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    const count = Math.round(curve.getLength() * 2.3);
    for (let j = 0; j < count; j++) {
      const t = .13 + .8 * (j + .45 * g.random()) / count;
      const p = curve.getPointAt(t), axis = curve.getTangentAt(t);
      // Space spines around the shaft, with a mushroom spine facing an axon.
      const contact = j === Math.floor(count * .55);
      const angle = (j - Math.floor(count * .55)) * 2.4 + (i === 1 ? Math.PI : 0) + .28 * g.random();
      const out = new THREE.Vector3(-axis.y, axis.x, 0).normalize().applyAxisAngle(axis, angle);
      const kind = contact ? 3 : [1, 1, 2, 3][Math.floor(g.random() * 4)];
      const length = [0, 1.44, .42, 1.19][kind] * (.81 + .36 * g.random());
      const width = [0, .21, .27, .425][kind] * (.82 + .36 * g.random());
      const neck = [0, .085, .196, .124][kind];
      const tint = [0, 0xafe2cc, 0xc297ad, 0xf2be7f][kind];
      const along = (u, v = 0) => p.clone().addScaledVector(out, u).addScaledVector(axis, v).toArray();
      const head = r + length + width * .5;
      g.tube(kind, [along(.7 * r), along(r + length * .47, .21 * length * (g.random() - .5)), along(head)],
        [neck * 1.94, neck, width * .76], tint, 8, 7);
      const headShape = new THREE.SphereGeometry(width, 16, 10);
      if (!contact) {
        const {position: vertices, normal} = headShape.attributes;
        const v = new THREE.Vector3(), gradient = new THREE.Vector3();
        for (let k = 0; k < vertices.count; k++) {
          v.fromBufferAttribute(normal, k);
          const a = 4 * v.x, b = angle + 2 * v.y;
          const scale = 1 + .09 * Math.sin(b) * Math.cos(a);
          vertices.setXYZ(k, v.x * scale * width, v.y * scale * width, v.z * scale * width);
          // Analytic normal for the radial deformation, including seams and poles.
          gradient.set(-.36 * Math.sin(b) * Math.sin(a), .18 * Math.cos(b) * Math.cos(a), 0);
          normal.setXYZ(k, ...v.multiplyScalar(scale + gradient.dot(v)).sub(gradient).normalize());
        }
        headShape.scale(1, .95, 1);
      }
      g.mesh(kind, headShape.rotateY(angle).translate(...along(head)), tint);

      if (!contact) continue;
      const center = head + width + .4 + .022;
      const cord = [[2, -4.7], [.78, -2.3], [.12, -.92], [0, 0], [.25, .85], [1.1, 2.2], [1.35, 4.8]]
        .map(([u, v]) => along(center + u, v));
      g.tube(4, cord, [.13,.115,.142,.245,.152,.126,.125], 0xd57c69, 10, 32);
      g.ellipsoid(5, along(center), [.4, .4, .4], 0xe59672, [0, 0, 0], 18);
    }
  });
}

// Open shells face +Z. The contact patches are planar across the central 0.54 µm.
function shell(g, part, profile, surface, edge) {
  const positions = [], faces = [], sides = 44;
  const curve = new THREE.CatmullRomCurve3(profile.map(([y, r, x]) => new THREE.Vector3(x, y, r)));
  const rims = [[], []];
  curve.getPoints((profile.length - 1) * 5).forEach(({x, y, z:r}, row) => {
    for (let k = 0; k <= sides; k++) {
      const a = Math.PI * (1 + k / sides);
      const radius = r * (1 + .035 * Math.sin(5 * a + 11 * y) + .012 * Math.sin(11 * a - 19 * y));
      const pt = [x + radius * Math.cos(a), y, radius * Math.sin(a)];
      if (!k || k === sides) rims[k ? 1 : 0].push(pt);
      const n = positions.length / 3;
      positions.push(...pt);
      if (k && row) faces.push(n - sides - 2, n - 1, n, n, n - sides - 1, n - sides - 2);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  g.mesh(part, geo, surface);
  for (const rim of rims) g.tube(part, rim, .005, edge, 6, rim.length);
  // The profile stops just short of the axis to keep triangles non-degenerate.
  const [y, radius, x] = profile[0][1] < profile.at(-1)[1] ? profile[0] : profile.at(-1);
  g.tube(part, [[x - radius, y, 0], [x + radius, y, 0]], .005, edge);
}

function synapse(g) {
  shell(g, 0, [
    [.016,.006,0], [.016,.16,0], [.016,.27,0], [.029,.37,.014],
    [.104,.5,.06], [.29,.58,.08], [.49,.55,.066], [.64,.39,-.034],
    [.69,.245,-.13], [.78,.14,-.19], [.89,.13,-.22]
  ], 0x914e55, 0xffac88);
  shell(g, 4, [
    [-.91,.12,.072], [-.76,.13,.046], [-.67,.195,-.015], [-.58,.334,-.049],
    [-.39,.453,-.065], [-.22,.454,-.04], [-.088,.38,-.022], [-.016,.27,0],
    [-.016,.16,0], [-.016,.006,0]
  ], 0x346a72, 0x8ddac5);

  // Extend the facing membranes across the whole central contact. In the
  // cutaway the two outer faces lie at ±11 nm, leaving a 22 nm cleft.
  for (const [id, sign, tint] of [[0, 1, 0xffac88], [4, -1, 0x8ddac5]]) {
    const membrane = new THREE.CylinderGeometry(.264, .264, .005, 40, 1, false, Math.PI / 2, Math.PI);
    g.mesh(id, membrane.translate(0, sign * .0135, 0), tint);
  }

  // Mitochondrial envelope cut through the long axis, with folded cristae.
  const envelope = new THREE.SphereGeometry(1, 36, 20, Math.PI, Math.PI);
  envelope.scale(.29, .123, .142).rotateZ(-.14).translate(-.083, .456, 0);
  g.mesh(2, envelope, 0x886392);
  const rim = [];
  for (let i = 0; i <= 52; i++) {
    const a = 2 * Math.PI * i / 52;
    rim.push([-.083 + .29 * Math.cos(a), .456 + .123 * Math.sin(a) - .04 * Math.cos(a), 0]);
  }
  g.tube(2, rim, .006, 0xf3b0c5, 7, 60);
  g.tube(2, rim.map(([x, y]) => [.95 * x - .004, .88 * y + .055, -.004]), .004, 0xe997a4, 7, 60);
  for (let i = -5; i <= 5; i++) {
    const x = -.083 + i * .045, y = .456 - .14 * (x + .083);
    const h = .106 * Math.sqrt(1 - (i * .045 / .29) ** 2) * (i % 2 ? 1 : -1);
    const reach = h * (.48 + .28 * Math.sin(7 * i));
    g.tube(2, [[x - .014,y + h,-.004], [x - .002,y + h / 4,-.022], [x + .012,y - reach,-.03],
      [x + .029,y - .68 * reach,-.021], [x + .009,y + .31 * h,-.015],
      [x + .006,y + .96 * h,-.005]], .006, 0xe6a0b6, 7, 16);
  }

  // Docked vesicles and a subsample of the reserve pool. Keep their centres
  // apart and exclude the mitochondrion from the admissible volume.
  const vesicles = [];
  for (let i = 0; i < 16; i++) {
    const x = (i % 8 - 3.5) * .058 + .005 * Math.cos(i);
    const z = -.023 - (i < 8 ? 0 : .09) - .024 * Math.sin(i * 5) ** 2;
    vesicles.push(new THREE.Vector3(x, .047, z));
    g.tube(3, [[x,.022,z], [x,.035,z]], .005, 0xf9d49a, 5, 1);
  }
  for (let trial = 0; trial < 2400 && vesicles.length < 436; trial++) {
    const x = g.random() * .92 - .403, y = .066 + g.random() * .544, z = -.02 - g.random() * .31;
    if (((x - .046) / .47) ** 2 + ((y - .317) / .334) ** 2 + (z / .47) ** 2 > 1) continue;
    if (((x + .083) / .329) ** 2 + ((y - .456 + .14 * (x + .083)) / .158) ** 2 + (z / .18) ** 2 < 1) continue;
    const p = new THREE.Vector3(x, y, z);
    if (vesicles.every(v => p.distanceToSquared(v) >= .041 ** 2)) vesicles.push(p);
  }
  for (const [i, p] of vesicles.entries()) {
    g.ellipsoid(1, p.toArray(), [.0185,.0185,.0185], p.y < .05 ? 0xffe6a4 : 0xf7ba63, [0,0,0], 9);
    const neighbor = vesicles.find((other, j) => j < i && p.distanceToSquared(other) < .066 ** 2);
    if (neighbor) g.tube(1, [p.toArray(), neighbor.toArray()], .002, 0xd3a988, 5, 1);
  }

  // A thin presynaptic active zone faces a thicker postsynaptic density.
  for (const [key, y, h, tint] of [[3,.021,.011,0xe9976e], [5,-.036,.035,0xf0bb72]]) {
    const plate = new THREE.CylinderGeometry(.264, .264, h, 40, 1, false, Math.PI / 2, Math.PI);
    g.mesh(key, plate.translate(0, y, 0), tint);
  }
  for (let i = 0; i < 64; i++) {
    const x = (g.random() - .5) * .5;
    g.ellipsoid(5, [x,-.049,-.012], [.011,.009 + .01 * g.random(),.01], 0xd69c6b, [0,0,0], 6);
    if (i % 4) continue;
    g.tube(3, [[x,-.016,-.008], [x + .004,0,-.006], [x,.016,-.009]], .003, 0xe9d9b8, 5, 4);
  }

  // Curved cisternae continuous with a narrow smooth ER tubule in the neck.
  g.tube(6, [[.074,-.91,-.052], [.054,-.69,-.066], [-.208,-.46,-.12], [-.25,-.26,-.12]], .021, 0xb09abf);
  for (let i = 0; i < 4; i++) {
    g.ellipsoid(6, [-.081,-.246 - .063 * i,-.125], [.213 - i * .012,.02,.116],
      0xe4b1cd, [0,.08,.15 - i * .09], 20);
  }
  for (let i = 0; i < 29; i++) {
    const x = .15 * g.random() - .025, side = i % 2 ? -1 : 1;
    const root = [x + side * .11,-.591,-.034];
    const middle = [side * (.13 + .22 * g.random()),-.31,-.021];
    const tip = [side * .24 * g.random(),-.058,-.033];
    g.tube(4, [[x + .017,-.91,-.023], [x,-.756,-.027], root, middle, tip], .0037, 0x70b8af, 5, 16);
    g.tube(4, [middle, [side * .11,-.166,-.059], [tip[0] * .63,-.068,-.094]],
      .0035, 0x8ec0ac, 5, 7);
  }
}

export const cortex = {
  name: 'Cortex',
  intro: 'From the layers of human neocortex to a single contact on a pyramidal dendrite.',
  sources: [
    ['Mohan et al. · Human temporal cortex arbors', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4635923/'],
    ['Benavides-Piccione et al. · Spine density', 'https://doi.org/10.1093/cercor/bhab034'],
    ['Eyal et al. · Human spine dimensions', 'https://doi.org/10.3389/fncel.2018.00181'],
    ['Human temporal cortex · Synaptic ultrastructure', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12513910/'],
    ['Human cortical boutons · Mitochondria', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10925168/'],
    ['Excitatory synapses · Cryo-electron tomography', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5815350/']
  ],
  levels: [
    {
      title: 'Neocortical layers',
      description: 'A 2.8 mm field from pia to deep cortex. Layer depths and cell counts are illustrative. Selected branches are thickened for visibility.',
      structures: [
        ['I · Molecular', 'Few cell bodies lie among horizontal fibers and the tips of ascending dendrites.'],
        ['II · Outer granular', 'Small, closely spaced neurons include superficial pyramidal cells.'],
        ['III · Outer pyramidal', 'Basal dendrites branch near each soma. An apical dendrite reaches toward the pia.'],
        ['IV · Inner granular', 'A dense band of small cell bodies includes stellate cells without a long apical trunk.'],
        ['V · Inner pyramidal', 'Large pyramidal cells send axons downward. Pale segments represent myelin.'],
        ['VI · Multiform', 'Cells of varied shapes, including elongated somas, lie next to white matter.'],
        ['Blood vessels', 'A vessel on the pial surface gives rise to penetrating branches and finer vessels.']
      ],
      build: section
    },
    {
      title: 'Spiny dendrite',
      description: 'Two daughter branches of a pyramidal dendrite carry about two spines per µm. The three forms shown are examples along a continuum.',
      structures: [
        ['Dendritic shaft', 'The shaft narrows as it divides. The cell body lies beyond this view.'],
        ['Thin spines', 'A narrow neck supports a small rounded head.'],
        ['Stubby spines', 'These short protrusions have little separation between their base and head.'],
        ['Mushroom spines', 'A broad head sits on a narrower neck, here about 0.25 µm in diameter.'],
        ['Axon segments', 'Three nearby axons pass alongside the dendrite. Only selected contacts are drawn.'],
        ['Boutons', 'Local axonal swellings sit opposite spine heads. The next view opens one such junction.']
      ],
      build: dendrite
    },
    {
      title: 'Spine synapse',
      description: 'A cutaway of an asymmetric excitatory synapse. The membranes face each other across a nominal 22 nm cleft. Organelle counts and positions are illustrative.',
      structures: [
        ['Axon terminal', 'The presynaptic swelling contains a cluster of vesicles near its contact surface.'],
        ['Synaptic vesicles', 'Each sphere is 37 nm across. A small row sits next to the active zone.'],
        ['Mitochondrion', 'Folds of the inner membrane form cristae inside the elongated organelle.'],
        ['Active zone and cleft', 'The thin presynaptic specialization faces the spine across a gap crossed by adhesion molecules.'],
        ['Spine and actin', 'A bundle of actin filaments fans out from the neck into the spine head.'],
        ['Postsynaptic density', 'A protein scaffold about 35 nm thick lines the inside of the postsynaptic membrane.'],
        ['Spine apparatus', 'Stacked flattened sacs of smooth endoplasmic reticulum extend into the spine head.']
      ],
      build: synapse
    }
  ]
};
