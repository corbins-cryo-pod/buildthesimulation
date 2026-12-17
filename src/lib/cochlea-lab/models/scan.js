import * as THREE from 'three';

import { D as data } from '../data.js';
/* Wimmer et al. (2019), specimen F07, CC BY 4.0. See notes/scan.md for provenance and geometry changes. */

const validPlanes = ['off', 'radial', 'axial', 'coronal'];
function bytes(base64) {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(base64);
  if (typeof Buffer === 'function') return new Uint8Array(Buffer.from(base64, 'base64'));
  const s = atob(base64),
    out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
function ints(s, len) {
  const b = bytes(s),
    v = new Int32Array(len || b.length);
  let j = 0,
    sft = 0,
    u = 0;
  for (let i = 0; i < b.length; i++) {
    const c = b[i];
    u |= (c & 127) << sft;
    if (c & 128) sft += 7;
    else {
      v[j++] = (u >>> 1) ^ -(u & 1);
      sft = u = 0;
    }
  }
  if (sft !== 0 || (len && j !== len)) throw Error('F07 integer stream error');
  return v.subarray(0, j);
}
function decodeMesh(d) {
  const coords = ints(d.coords, d.vertices * 3),
    faces = ints(d.triangles, d.faces * 3);
  for (let i = 3; i < coords.length; i++) coords[i] += coords[i - 3];
  for (let i = 1; i < faces.length; i++) faces[i] += faces[i - 1];
  return { coords, faces, shade: bytes(d.shade), isolate: bytes(d.isolate) };
}
function decodeVolume(d) {
  // Prefix lookup for the differential Huffman stream. The 8-bit display
  // window is lossy, but every windowed voxel and label is decoded exactly.
  const n = d.shape[0] * d.shape[1] * d.shape[2],
    w = d.volume.width;
  const lut = new Uint16Array(1 << w),
    v = new Uint8Array(n),
    b = bytes(d.volume.bytes);
  function walk(t, code, len) {
    if (typeof t === 'number') lut.fill((len << 8) | t, code << (w - len), (code + 1) << (w - len));
    else {
      walk(t[0], code * 2, len + 1);
      walk(t[1], code * 2 + 1, len + 1);
    }
  }
  walk(d.volume.tree, 0, 0);
  let remain = 0,
    buf = 0,
    pos = 0,
    prev = 0;
  for (let i = 0; i < n; i++) {
    while (remain < w) {
      buf = (buf << 8) | (b[pos++] || 0);
      remain += 8;
    }
    const code = lut[(buf >>> (remain - w)) & ((1 << w) - 1)];
    remain -= code >>> 8;
    v[i] = prev = (prev + code) & 255;
  }
  const mask = new Uint8Array(n),
    runs = ints(d.mask);
  let j = 0;
  for (let k = 0; k < runs.length; k++) {
    if (k & 1) mask.fill(1, j, j + runs[k]);
    j += runs[k];
  }
  if (j !== n || pos * 8 - remain > b.length * 8) throw Error('F07 voxel stream error');
  return { v, mask };
}

// World position in orthonormal cochlear coordinates → NIfTI fractional index.
function transforms(D, d, spacing) {
  return [0, 1, 2].map((i) => [
    (D.center[i] - d.origin[i]) / spacing[i],
    ...D.basis.map((axis) => axis[i] / spacing[i]),
  ]);
}
function sampler(D, d, image) {
  const m = transforms(D, d, d.spacing),
    l = transforms(D, d, d.labelSpacing);
  const [nx, ny, nz] = d.shape,
    s = nx * ny,
    b = image.v;
  function intensity(X, Y, Z) {
    const x = m[0][0] + m[0][1] * X + m[0][2] * Y + m[0][3] * Z;
    const y = m[1][0] + m[1][1] * X + m[1][2] * Y + m[1][3] * Z;
    const z = m[2][0] + m[2][1] * X + m[2][2] * Y + m[2][3] * Z;
    if (x < 0 || y < 0 || z < 0 || x > nx - 1 || y > ny - 1 || z > nz - 1) return -1;
    const i = Math.min(nx - 2, x | 0),
      j = Math.min(ny - 2, y | 0),
      k = Math.min(nz - 2, z | 0);
    const a = x - i,
      c = y - j,
      e = z - k,
      p = i + j * nx + k * s;
    return (
      (1 - e) * ((1 - c) * ((1 - a) * b[p] + a * b[p + 1]) + c * ((1 - a) * b[p + nx] + a * b[p + nx + 1])) +
      e *
        ((1 - c) * ((1 - a) * b[p + s] + a * b[p + s + 1]) +
          c * ((1 - a) * b[p + s + nx] + a * b[p + s + nx + 1]))
    );
  }
  function label(X, Y, Z) {
    const i = Math.round(l[0][0] + l[0][1] * X + l[0][2] * Y + l[0][3] * Z);
    const j = Math.round(l[1][0] + l[1][1] * X + l[1][2] * Y + l[1][3] * Z);
    const k = Math.round(l[2][0] + l[2][1] * X + l[2][2] * Y + l[2][3] * Z);
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return 0;
    return image.mask[i + j * nx + k * s];
  }
  return { intensity, label };
}

function scan(opts = {}) {
  const D = data.scan,
    T = THREE;
  if (!D) throw Error('F07 scan data is unavailable.');
  const root = new T.Group();
  root.name = 'F07 · right bony labyrinth · Wimmer et al. 2019';
  const layers = [
    {
      id: 'scanCochlea',
      name: 'Cochlear cavity',
      color: '#eec38e',
      on: true,
      info: 'The segmented space inside the bony cochlea. Its shape comes from specimen F07. The color boundary near the vestibule is an approximate display cut.',
    },
    {
      id: 'scanVestibular',
      name: 'Vestibule & canals',
      color: '#66b9bd',
      on: true,
      info: 'The vestibule opens into the three semicircular canals. These cavities belong to the balance system and share the bony labyrinth with the cochlea.',
    },
    {
      id: 'scanA',
      name: 'Helicotrema',
      color: '#ff9466',
      on: true,
      info: 'The study’s apical landmark. The scalae communicate at the helicotrema, near the end of the sensory partition.',
    },
    {
      id: 'scanC',
      name: 'Basal center',
      color: '#f5ece0',
      on: true,
      info: 'The basal-turn center is the origin for all offsets. The line to the helicotrema defines the vertical axis of this model.',
    },
    {
      id: 'scanRW',
      name: 'Round window',
      color: '#ffd15e',
      on: true,
      info: 'The expert-marked round-window center defines the radial reference after projection into the basal plane.',
    },
    {
      id: 'scanOW',
      name: 'Oval window',
      color: '#ef866b',
      on: true,
      info: 'The center of the opening at which the stapes transfers motion to the inner ear. This scan marks its location.',
    },
    {
      id: 'scanV',
      name: 'Vestibule center',
      color: '#90ffd4',
      on: true,
      info: 'The vestibular reference point is inside the cavity, separate from the two windows.',
    },
    {
      id: 'scanImage',
      name: 'Image plane',
      color: '#afc9db',
      on: true,
      info: 'A reslice of the selected scan. Green marks the study’s segmented cavity. Stripes show where the sampling plane lies outside the supplied image.',
    },
  ];
  const pins = [
    { id: 'scanCochlea', label: 'Cochlea', at: [-3.319, 0.19, 0.038], side: 'left' },
    { id: 'scanVestibular', label: 'Semicircular canals', at: [13.225, -4.445, 3.461], side: 'right' },
    ...['A', 'C', 'RW', 'OW', 'V'].map((key, i) => ({
      id: 'scan' + key,
      label: layers[i + 2].name,
      at: D.landmarks[key].slice(),
      side: i < 2 ? 'left' : 'right',
    })),
  ];
  const hideMost = ['scanVestibular', 'scanA', 'scanC', 'scanRW', 'scanOW', 'scanV'];
  const views = [
    { name: 'Labyrinth', target: [3.96, -2.39, 3.19], dir: [-0.79, 0.52, 0.88], span: 15.8, scanPlane: 'off' },
    {
      name: 'Cochlea',
      target: [1.24, 0.55, -0.14],
      dir: [0.35, 0.87, 1.08],
      span: 9.6,
      hide: ['scanVestibular', 'scanV', 'scanOW'],
      scanPlane: 'off',
    },
    {
      name: 'Radial',
      target: [1.23, 0.49, 0],
      dir: [0, 0, 1],
      span: 11.95,
      hide: hideMost,
      scanPlane: 'radial',
    },
    {
      name: 'Axial',
      target: [1.23, 0, -0.09],
      dir: [0, 1, 0.001],
      span: 11.95,
      hide: hideMost,
      scanPlane: 'axial',
    },
    {
      name: 'Coronal',
      target: [0, 0.49, 0],
      dir: [1, 0, 0],
      span: 11.95,
      hide: hideMost,
      scanPlane: 'coronal',
    },
  ];
  const scanState = { plane: 'off', offset: 0, source: 'micro', labels: true, cut: true };
  const L = (id) => layers.find((x) => x.id === id);
  function add(id, name, geo, mat) {
    const o = new T.Mesh(geo, mat);
    o.userData.layer = id;
    o.name = name;
    root.add(o);
    return o;
  }
  const bodies = [];
  function assignSurface(source) {
    const d = D[source],
      decoded = decodeMesh(d),
      n = d.vertices;
    const pos = Float32Array.from(decoded.coords, (x) => x * 0.001);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(decoded.faces), 1));
    g.computeVertexNormals();
    for (let k = 0; k < 2; k++) {
      const id = layers[k].id,
        target = k ? d.faces - d.stats.cochleaFaces : d.stats.cochleaFaces;
      const indices = new Uint32Array(target * 3);
      let j = 0;
      for (let i = 0; i < d.faces; i++) {
        const bit = (decoded.isolate[i >> 3] >> (7 - (i % 8))) & 1;
        if (bit !== k) {
          indices[j++] = decoded.faces[3 * i];
          indices[j++] = decoded.faces[3 * i + 1];
          indices[j++] = decoded.faces[3 * i + 2];
        }
      }
      if (j !== indices.length) throw Error('F07 display separation failed');
      // Compact the active vertex set and retain normals across the display seam.
      const rev = new Int32Array(n).fill(-1);
      let count = 0;
      for (let i = 0; i < j; i++) {
        const old = indices[i];
        if (rev[old] === -1) rev[old] = count++;
        indices[i] = rev[old];
      }
      const p = new Float32Array(3 * count),
        norm = new Float32Array(3 * count),
        col = new Float32Array(3 * count);
      const base = new T.Color(k ? '#45989f' : '#d49165'),
        top = new T.Color(k ? '#94d5cb' : '#ffdfaa'),
        tmp = new T.Color();
      for (let i = 0; i < n; i++) {
        const a = rev[i];
        if (a < 0) continue;
        const b = i * 3;
        for (let r = 0; r < 3; r++) {
          p[3 * a + r] = pos[b + r];
          norm[3 * a + r] = g.attributes.normal.array[b + r];
        }
        const fraction = k
          ? Math.min(1, Math.max(0, 0.25 + 0.04 * pos[b] + 0.04 * pos[b + 1]))
          : Math.min(1, Math.max(0, 0.4 + 0.21 * pos[b + 1]));
        tmp
          .copy(base)
          .lerp(top, fraction)
          .multiplyScalar((decoded.shade[i] / 255) ** 1.5)
          .toArray(col, 3 * a);
      }
      const geo = new T.BufferGeometry();
      geo.setIndex(new T.BufferAttribute(indices, 1));
      geo.setAttribute('position', new T.BufferAttribute(p, 3));
      geo.setAttribute('normal', new T.BufferAttribute(norm, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      const name = 'F07 ' + (source === 'micro' ? 'micro CT' : 'CT') + ' · ' + L(id).name;
      if (bodies[k]) {
        bodies[k].geometry.dispose();
        bodies[k].geometry = geo;
        bodies[k].name = name;
      } else {
        bodies[k] = add(
          id,
          name,
          geo,
          new T.MeshStandardMaterial({
            roughness: 0.52,
            vertexColors: true,
            metalness: 0.03,
            side: T.DoubleSide,
          }),
        );
      }
    }
    g.dispose();
  }
  assignSurface('micro');
  for (let i = 2; i < 7; i++) {
    const L = layers[i],
      pin = pins[i];
    const mesh = add(
      L.id,
      'F07 marker · ' + L.name,
      new T.SphereGeometry(0.115, 20, 12),
      new T.MeshStandardMaterial({
        color: L.color,
        emissive: L.color,
        emissiveIntensity: 0.24,
        roughness: 0.42,
      }),
    );
    mesh.position.fromArray(pin.at);
  }

  const vol = {},
    slices = {};
  const W = 336,
    H = 252;
  const inside = new Uint8Array((W + 1) * (H + 1));
  const gray = new Float32Array(inside.length);
  let planeObject = null;
  function getSample(source = scanState.source) {
    if (!slices[source]) {
      vol[source] = decodeVolume(D[source]);
      slices[source] = sampler(D, D[source], vol[source]);
    }
    return slices[source];
  }
  function drawSlice() {
    const { source, plane, labels, offset } = scanState;
    const image = getSample(source);
    if (!planeObject) {
      const geom = new T.PlaneGeometry(12, 9, W, H);
      geom.setAttribute('color', new T.BufferAttribute(new Float32Array(gray.length * 3), 3));
      planeObject = add(
        'scanImage',
        'F07 · registered slice',
        geom,
        new T.MeshBasicMaterial({
          side: T.DoubleSide,
          vertexColors: true,
          toneMapped: false,
          transparent: true,
          depthWrite: false,
        }),
      );
      // A perpendicular inspection is fully opaque. Tilt to see depth context.
      const normal = new T.Vector3(),
        viewDir = new T.Vector3();
      planeObject.onBeforeRender = (_, __, camera) => {
        normal.set(0, 0, 1).transformDirection(planeObject.matrixWorld);
        camera.getWorldDirection(viewDir);
        planeObject.material.opacity = 0.42 + 0.58 * Math.min(1, Math.abs(normal.dot(viewDir))) ** 5;
      };
    }
    if (!planeObject.parent) root.add(planeObject);
    planeObject.visible = L('scanImage').active !== false;
    const isAxial = plane === 'axial',
      isCoronal = plane === 'coronal';
    planeObject.position.set(
      isCoronal ? offset : 1.23,
      isAxial ? offset : 0.49,
      isAxial ? -0.09 : isCoronal ? 0 : offset,
    );
    planeObject.rotation.set(isAxial ? -Math.PI / 2 : 0, isCoronal ? Math.PI / 2 : 0, 0);
    planeObject.updateMatrix();
    const colors = planeObject.geometry.attributes.color,
      c = colors.array;
    const p = planeObject.geometry.attributes.position.array;
    const m = planeObject.matrix.elements;
    for (let i = 0; i < gray.length; i++) {
      const u = p[i * 3],
        v = p[i * 3 + 1];
      const x = m[12] + m[0] * u + m[4] * v,
        y = m[13] + m[1] * u + m[5] * v,
        z = m[14] + m[2] * u + m[6] * v;
      gray[i] = image.intensity(x, y, z);
      inside[i] = labels && gray[i] >= 0 ? image.label(x, y, z) : 0;
    }
    const stride = W + 1;
    for (let i = 0; i < gray.length; i++) {
      const f = gray[i],
        j = i * 3;
      if (f < 0) {
        const h = ((i % stride) + Math.floor(i / stride)) % 12 < 2 ? 0.022 : 0.009;
        c[j] = h * 0.62;
        c[j + 1] = h * 1.28;
        c[j + 2] = h * 1.64;
      } else {
        // Linear-light vertex colors corresponding to an 8-bit grayscale window.
        const t = f / 255,
          b = t <= 0.04045 ? t / 12.92 : Math.pow((t + 0.055) / 1.055, 2.4);
        const edge =
          inside[i] &&
          (i % stride === 0 ||
            i % stride === W ||
            i < stride ||
            i >= H * stride ||
            !inside[i + 1] ||
            !inside[i - 1] ||
            !inside[i + stride] ||
            !inside[i - stride] ||
            !inside[i + stride + 1] ||
            !inside[i + stride - 1] ||
            !inside[i - stride + 1] ||
            !inside[i - stride - 1]);
        if (edge) {
          c[j] = 0.1;
          c[j + 1] = 0.94;
          c[j + 2] = 0.72;
        } else if (inside[i]) {
          c[j] = b * 0.77;
          c[j + 1] = b * 0.84 + 0.061;
          c[j + 2] = b * 0.86 + 0.054;
        } else c[j] = c[j + 1] = c[j + 2] = b;
      }
    }
    colors.needsUpdate = true;
    planeObject.userData.scan = { ...scanState };
    planeObject.name = 'F07 · ' + source + ' · ' + plane + ' ' + offset.toFixed(2) + ' mm';
  }

  function setScan(changes = {}) {
    const next = { ...scanState, ...changes };
    if (
      !validPlanes.includes(next.plane) ||
      !['micro', 'clinical'].includes(next.source) ||
      !Number.isFinite(next.offset)
    )
      throw RangeError('Invalid scan settings');
    next.offset = Math.min(5, Math.max(-5, next.offset));
    if (next.source !== scanState.source) assignSurface(next.source);
    Object.assign(scanState, next);
    const p = scanState.plane;
    if (p === 'off') {
      if (planeObject?.parent) root.remove(planeObject);
    } else drawSlice();
    const normal = p === 'radial' ? [0, 0, -1] : p === 'axial' ? [0, -1, 0] : [-1, 0, 0];
    const planes =
      p !== 'off' && scanState.cut ? [new T.Plane(new T.Vector3(...normal), scanState.offset)] : null;
    for (const o of bodies) o.material.clippingPlanes = planes;
    root.updateMatrixWorld(true);
    return { ...scanState };
  }
  if (opts.source || opts.plane)
    setScan({
      source: opts.source || 'micro',
      plane: opts.plane || 'off',
      offset: opts.offset || 0,
      cut: opts.cut !== false,
      labels: opts.labels !== false,
    });
  return {
    root,
    layers,
    pins,
    views,
    unit: 'mm',
    step() {},
    scanState,
    setScan,
    dispose() {
      if (planeObject && !planeObject.parent) {
        planeObject.geometry.dispose();
        planeObject.material.dispose();
      }
    },
    sampleSlice(x, y, z) {
      if (scanState.plane === 'off' || !planeObject?.visible || ![x, y, z].every(Number.isFinite)) return null;
      const p = planeObject.worldToLocal(new T.Vector3(x, y, z));
      if (Math.abs(p.x) > 6 || Math.abs(p.y) > 4.5 || Math.abs(p.z) > 0.001) return null;
      return this.sampleAt(x, y, z);
    },
    sampleAt(x, y, z, source = scanState.source) {
      if (![x, y, z].every(Number.isFinite)) return null;
      const image = getSample(source),
        u = image.intensity(x, y, z);
      return u < 0 ? null : { windowed: u, mask: image.label(x, y, z) };
    },
  };
}
scan.decodeVolume = decodeVolume;
scan.decodeMesh = decodeMesh;
export default scan;
