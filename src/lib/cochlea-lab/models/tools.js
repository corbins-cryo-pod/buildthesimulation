import * as THREE from 'three';
import { CochleaPlace } from '../science/index.js';

/* Geometry utilities for the spiral and nerve. Dimensions are in the model unit. */
const T = THREE,
  P = CochleaPlace,
  C = (c) => new T.Color(c),
  V = (a) => new T.Vector3(...a);
function rand(seed = 8284) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
function studio(root, layers) {
  const mesh = (geo, id, name, col, extra = {}) => {
    const mat = new T.MeshStandardMaterial({
      color: col || layers.find((x) => x.id === id).color,
      side: T.DoubleSide,
      roughness: 0.62,
      ...extra,
    });
    const o = new T.Mesh(geo, mat);
    o.name = name;
    o.userData.layer = id;
    root.add(o);
    return o;
  };
  const inst = (geo, id, name, n, color = 0xffffff, extra = {}) => {
    const mat = new T.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
    const m = new T.InstancedMesh(geo, mat, n);
    m.name = name;
    m.userData.layer = id;
    root.add(m);
    return m;
  };
  const marker = new T.Object3D();
  const put = (m, i, pos, sz, col, dir = null) => {
    marker.position.set(...pos);
    marker.scale.set(...sz);
    marker.rotation.set(0, 0, 0);
    if (dir) marker.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V(dir).normalize());
    marker.updateMatrix();
    m.setMatrixAt(i, marker.matrix);
    if (col != null) m.setColorAt(i, C(col));
  };
  function surface(id, name, n, w, xyz, color, params = {}) {
    let g = new T.BufferGeometry(),
      X = new Float32Array((n + 1) * (w + 1) * 3),
      c = new Float32Array(X.length),
      I = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= w; j++) {
        let a = i * (w + 1) + j;
        X.set(xyz(i / n, j / w, i, j), 3 * a);
        const col = typeof color === 'function' ? color(i / n, j / w, i, j) : color;
        C(col).toArray(c, 3 * a);
        if (i && j) I.push(a - w - 2, a - w - 1, a, a - w - 2, a, a - 1);
      }
    g.setAttribute('position', new T.BufferAttribute(X, 3));
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return mesh(g, id, name, 0xffffff, { vertexColors: true, ...params });
  }
  function lines(id, name, sides = 5, params = {}) {
    const pos = [],
      norm = [],
      color = [],
      indices = [];
    return {
      add(pts, col, radii, twist = 0) {
        let start = pos.length / 3,
          prev,
          pt = pts.map(V),
          a = new T.Vector3(),
          b = new T.Vector3(),
          n = new T.Vector3(),
          d = new T.Vector3(),
          cross = new T.Vector3(),
          up = new T.Vector3(0, 1, 0);
        for (let j = 0; j < pts.length; j++) {
          const f = j / (pts.length - 1),
            p = pt[j],
            r = typeof radii === 'function' ? radii(f, j) : radii,
            c = C(typeof col === 'function' ? col(f, j) : col);
          d.subVectors(pt[Math.min(j + 1, pt.length - 1)], pt[Math.max(j - 1, 0)]).normalize();
          if (j === 0) {
            if (Math.abs(d.y) > 0.96) up.set(0, 0, 1);
            a.crossVectors(up, d).normalize();
          } else a.addScaledVector(d, -a.dot(d)).normalize();
          b.crossVectors(d, a).normalize();
          for (let k = 0; k < sides; k++) {
            const t = (P.TAU * k) / sides + twist * f,
              idx = start + j * sides + k,
              next = start + j * sides + ((k + 1) % sides);
            n.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t));
            pos.push(p.x + r * n.x, p.y + r * n.y, p.z + r * n.z);
            norm.push(n.x, n.y, n.z);
            color.push(c.r, c.g, c.b);
            if (j) indices.push(idx - sides, next - sides, idx, next - sides, next, idx);
          }
        }
        for (let k = 1; k < sides - 1; k++) {
          const last = start + (pt.length - 1) * sides;
          indices.push(start, start + k + 1, start + k, last, last + k, last + k + 1);
        }
      },
      done() {
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
        g.setIndex(indices);
        return mesh(g, id, name, 0xffffff, { vertexColors: true, side: T.FrontSide, ...params });
      },
    };
  }
  return { mesh, inst, put, surface, lines };
}
const sample = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n, j));
const bezier = (n, a, b, c, d) =>
  sample(n, (u) =>
    a.map(
      (x, i) => x * (1 - u) ** 3 + 3 * u * (1 - u) ** 2 * b[i] + 3 * u * u * (1 - u) * c[i] + u ** 3 * d[i],
    ),
  );
const mix3 = (a, b, p) => a.map((x, i) => P.mix(x, b[i], p));
export const CochleaGeo = { studio, rand, sample, bezier, mix3, C, V };
