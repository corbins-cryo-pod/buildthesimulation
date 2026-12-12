import * as THREE from 'three';

// All positions and radii are in µm, including the nanoscale views.
// Track a frame around a curved axis and interpolate radii at the control points.
function processGeometry(points, radius, sides, steps) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const p = new THREE.Vector3(), t = p.clone(), a = p.clone(), b = p.clone(), v = p.clone();
  const xyz = [], index = [];
  const radii = Array.isArray(radius) ? radius : [radius, radius];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    path.getPoint(s, p);
    path.getTangent(s, t);
    if (!i) a.set(1, 0, 0);
    if (Math.abs(t.dot(a)) > .999) {
      if (Math.abs(t.y) < .95) a.set(0, 1, 0);
      else a.set(1, 0, 0);
    }
    b.crossVectors(t, a).normalize();
    a.crossVectors(b, t).normalize();
    const u = s * (radii.length - 1), k = Math.floor(u);
    const r = THREE.MathUtils.lerp(radii[k], radii[k+1] ?? radii[k], u-k);
    for (let j = 0; j < sides; j++) {
      const phi = 2 * Math.PI * j / sides;
      v.copy(p).addScaledVector(a, r * Math.cos(phi)).addScaledVector(b, r * Math.sin(phi));
      xyz.push(v.x, v.y, v.z);
      const m = i * sides + j, n = i * sides + (j + 1) % sides;
      if (i) index.push(m-sides, n-sides, m, n-sides, n, m);
    }
  }
  const end = steps * sides;
  for (let i = 1; i < sides-1; i++) index.push(0, i+1, i, end, end+i, end+i+1);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3)).setIndex(index);
}

// Pack differently colored parts of one structure into one indexed draw call.
// Read the typed arrays directly so custom cutaway meshes need no UVs or groups.
export function packPlate(plate) {
  let seed = 119392;
  const batches = plate.structures.map(() => ({xyz: [], normals: [], colors: [], indices: []}));
  const tint = new THREE.Color();
  function mesh(id, geom, color) {
    const {xyz, normals, colors, indices} = batches[id];
    if (!geom.attributes.normal) geom.computeVertexNormals();
    const {position, normal} = geom.attributes;
    const offset = xyz.length / 3;
    tint.set(color);
    for (let i = 0; i < position.count; i++) {
      xyz.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      colors.push(tint.r, tint.g, tint.b);
    }
    if (geom.index) {
      for (const i of geom.index.array) indices.push(i + offset);
    } else {
      for (let i = 0; i < position.count; i++) indices.push(i + offset);
    }
  }
  function place(geom, center, rotation) {
    if (rotation) geom.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    return geom.translate(...center);
  }
  const spheres = new Map();
  plate.build({
    mesh,
    random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    },
    ellipsoid(id, center, radii, color, rotation, segments = 12) {
      if (!spheres.has(segments)) spheres.set(segments,
        new THREE.SphereGeometry(1, segments, Math.max(4, Math.round(segments * .65))));
      mesh(id, place(spheres.get(segments).clone().scale(...radii), center, rotation), color);
    },
    box(id, center, size, color, rotation) {
      mesh(id, place(new THREE.BoxGeometry(...size), center, rotation), color);
    },
    tube(id, points, radius, color, sides = 7, steps = points.length * 2) {
      mesh(id, processGeometry(points, radius, sides, steps), color);
    }
  });
  return batches.map(({xyz, normals, colors, indices}) => ({
    position: new Float32Array(xyz),
    normal: new Float32Array(normals),
    color: new Float32Array(colors),
    index: xyz.length / 3 >= 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
  }));
}
