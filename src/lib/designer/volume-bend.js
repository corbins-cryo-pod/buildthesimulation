// Geometric wrap of an initially flat surface array. The neutral arc runs along
// the carrier mid-plane. This is a drawing transform, without a stress model.
import * as T from 'three';

const SEGMENTS = 96;
const rad = Math.PI / 180;

export function bendMap(bounds, thickness, axis, degrees) {
  const key = axis === 'X' ? 'x' : 'z';
  const start = bounds.min[key],
    end = bounds.max[key],
    span = end - start;
  const center = (start + end) / 2,
    neutral = -thickness / 2;
  // Keep the inner surface off the axis and avoid a self-intersecting turn.
  const clearance = Math.max(bounds.max.y - neutral, neutral - bounds.min.y);
  const limit = Math.min(300, (0.95 * span) / clearance / rad);
  const angle = Math.sign(degrees) * Math.min(Math.abs(degrees), limit);
  const radius = angle === 0 ? Infinity : span / (angle * rad);
  const step = span / SEGMENTS;
  const sin = [],
    cos = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const a = (i / SEGMENTS - 0.5) * angle * rad;
    sin.push(Math.sin(a));
    cos.push(Math.cos(a));
  }
  // All masks share the same chord interpolation. A thin trace stays on the
  // carrier even when its vertices do not coincide with substrate vertices.
  // Update packed positions and normals in one pass as the slider moves.
  // For annotations the source and output may refer to the same buffer.
  const u = key === 'x' ? 0 : 2,
    w = 2 - u;
  function deform(source, normals, out, surface) {
    if (!angle) {
      out.set(source);
      surface.set(normals);
      return;
    }
    for (let j = 0; j < source.length; j += 3) {
      const t = Math.max(0, Math.min((source[j + u] - start) / step, SEGMENTS));
      const i = Math.min(SEGMENTS - 1, Math.floor(t));
      const s = T.MathUtils.lerp(sin[i], sin[i + 1], t - i);
      const c = T.MathUtils.lerp(cos[i], cos[i + 1], t - i);
      const y = source[j + 1],
        r = radius - (y - neutral);
      out[j + u] = center + r * s;
      out[j + 1] = y + r * (1 - c);
      out[j + w] = source[j + w];
      // Apply the inverse transpose of the local bend, then renormalize.
      const a = (normals[j + u] * radius) / r,
        b = normals[j + 1],
        z = normals[j + w];
      const x = a * c - b * s,
        h = a * s + b * c;
      const len = Math.sqrt(x * x + h * h + z * z) || 1;
      surface[j + u] = x / len;
      surface[j + 1] = h / len;
      surface[j + w] = z / len;
    }
  }
  const position = new Float64Array(3),
    direction = new Float64Array(3);
  function warp(v, normal) {
    v.toArray(position);
    normal?.toArray(direction);
    deform(position, direction, position, direction);
    normal?.fromArray(direction);
    return v.fromArray(position);
  }
  return { key, start, end, center, step, neutral, radius, angle, limit, warp, deform };
}

// Split a triangle into strips at the common arc samples. Transforming the end
// points alone would leave long traces as chords that pass through the carrier.
function subdivide(mesh, part, map, compact) {
  const shape = (compact && mesh.overview) || mesh.full || mesh.geometry;
  const { position: p, normal: n } = shape.attributes;
  const index = shape.index?.array;
  const coord = map.key === 'x' ? 0 : 2;
  const xyz = [],
    normals = [],
    faces = [],
    owners = mesh.siteIds ? [] : null;
  const matrix = new T.Matrix4(),
    inverse = new T.Matrix3();
  const v = new T.Vector3(),
    normal = new T.Vector3();
  const value = (id) => xyz[id * 3 + coord];
  const emit = (ids, instance) => {
    for (let i = 2; i < ids.length; i++) {
      faces.push(ids[0], ids[i - 1], ids[i]);
      if (owners) owners.push(instance);
    }
  };
  function split(ids, instance) {
    const a = value(ids[0]),
      b = value(ids[1]),
      c = value(ids[2]);
    const first = Math.floor((Math.min(a, b, c) - map.start) / map.step) + 1;
    const last = Math.ceil((Math.max(a, b, c) - map.start) / map.step) - 1;
    for (let j = first; j <= last; j++) {
      const axis = map.start + map.step * j;
      const before = [],
        after = [];
      for (let i = 0; i < ids.length; i++) {
        const u = ids[i],
          w = ids[(i + 1) % ids.length];
        const d = value(u) - axis,
          e = value(w) - axis;
        if (d <= 0) before.push(u);
        if (d >= 0) after.push(u);
        if (d * e >= 0) continue;
        const next = xyz.length / 3,
          t = d / (d - e);
        for (let k = 0; k < 3; k++) {
          xyz.push(T.MathUtils.lerp(xyz[u * 3 + k], xyz[w * 3 + k], t));
          normals.push(T.MathUtils.lerp(normals[u * 3 + k], normals[w * 3 + k], t));
        }
        before.push(next);
        after.push(next);
      }
      emit(before, instance);
      ids = after;
    }
    emit(ids, instance);
  }
  for (let instance = 0; instance < (mesh.isInstancedMesh ? mesh.count : 1); instance++) {
    if (mesh.isInstancedMesh) mesh.getMatrixAt(instance, matrix);
    inverse.getNormalMatrix(matrix);
    const offset = xyz.length / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      normal.fromBufferAttribute(n, i).applyNormalMatrix(inverse);
      xyz.push(v.x, v.y + part.base, v.z);
      normals.push(normal.x, normal.y, normal.z);
    }
    for (let i = 0; i < (index ? index.length : p.count); i += 3) {
      const tri = index
        ? [offset + index[i], offset + index[i + 1], offset + index[i + 2]]
        : [offset + i, offset + i + 1, offset + i + 2];
      split(tri, instance);
    }
  }
  const source = Float32Array.from(xyz),
    originalNormals = Float32Array.from(normals);
  const g = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(source.length), 3).setUsage(T.DynamicDrawUsage);
  const surface = new T.BufferAttribute(new Float32Array(source.length), 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', positions);
  g.setAttribute('normal', surface);
  g.setIndex(new T.BufferAttribute(Uint32Array.from(faces), 1));
  const bent = new T.Mesh(g, mesh.material);
  bent.castShadow = mesh.castShadow;
  bent.receiveShadow = mesh.receiveShadow;
  if (owners) {
    bent.siteIds = mesh.siteIds;
    bent.owners = Uint16Array.from(owners);
  }
  xyz.length = normals.length = faces.length = 0;
  if (owners) owners.length = 0;
  bent.refit = (bend) => {
    bend.deform(source, originalNormals, positions.array, surface.array);
    positions.needsUpdate = surface.needsUpdate = true;
    g.computeBoundingBox();
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  };
  return bent;
}

export function bendPreview(model, thickness, axis) {
  const root = new T.Group(),
    targets = [],
    pickable = [];
  const base = bendMap(model.bounds, thickness, axis, 0);
  // Reuse the compact faces for dense films. The flat assembly and exports
  // keep their original resolution and are never mutated by the preview.
  for (const part of model.root.children) {
    const layer = new T.Group();
    layer.renderOrder = part.renderOrder;
    root.add(layer);
    for (const mesh of part.children) {
      if (!mesh.isMesh) continue;
      const compact = model.sites.size > 800 || mesh.full?.attributes.position.count > 150000;
      const bent = subdivide(mesh, part, base, compact);
      if (bent.siteIds) pickable.push(bent);
      targets.push({ mesh, bent });
      layer.add(bent);
    }
  }
  let current;
  return {
    root,
    axis,
    pickable,
    get map() {
      return current;
    },
    update(angle) {
      const next = bendMap(model.bounds, thickness, axis, angle);
      for (const { mesh, bent } of targets) {
        bent.parent.visible = mesh.parent.visible;
        bent.material = mesh.material;
        if (!current || next.angle !== current.angle) bent.refit(next);
      }
      current = next;
      const bounds = new T.Box3().setFromObject(root);
      return bounds.isEmpty() ? model.bounds.clone() : bounds;
    },
    dispose() {
      for (const { bent } of targets) bent.geometry.dispose();
    },
  };
}
