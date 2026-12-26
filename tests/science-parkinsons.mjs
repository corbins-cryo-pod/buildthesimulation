import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMesh, exportGLB } from '../public/models/science-parkinsons/mesh.mjs';
import { commonVolume, defaults, transient } from '../public/models/science-parkinsons/timing.mjs';

const parts = buildMesh();
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' differs from ' + expected);
}

test('the scaffold has the declared segment length and diameter in mm', () => {
  const { pos } = parts.find(p => p.name === 'Diamond scaffold');
  let left = Infinity, right = -Infinity, radius = 0;
  for (let i = 0; i < pos.length; i += 3) {
    left = Math.min(left, pos[i]);
    right = Math.max(right, pos[i]);
    radius = Math.max(radius, Math.hypot(pos[i + 1], pos[i + 2]));
  }
  near(right - left, 2.16, 1e-6);
  near(2 * radius, 0.5, 1e-6);
});

test('no collapsed triangles or winding opposite to the surface normals', () => {
  for (const { pos, norm, ix, name } of parts) {
    for (let i = 0; i < ix.length; i += 3) {
      const a = 3 * ix[i], b = 3 * ix[i + 1], c = 3 * ix[i + 2];
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      // Positive signed double area along the first vertex normal.
      const area = (uy * vz - uz * vy) * norm[a]
        + (uz * vx - ux * vz) * norm[a + 1]
        + (ux * vy - uy * vx) * norm[a + 2];
      if (!(area > 1e-12)) assert.fail(name + ' has a degenerate or reversed triangle at ' + i / 3);
    }
  }
});

test('the GLB contains the complete viewer geometry at metre scale', () => {
  const file = Buffer.from(exportGLB(parts));
  const word = offset => file.readUInt32LE(offset);
  assert.equal(file.toString('ascii', 0, 4), 'glTF');
  assert.equal(word(4), 2);
  assert.equal(word(8), file.length);
  assert.equal(word(12) % 4, 0);
  assert.equal(file.toString('ascii', 16, 20), 'JSON');
  const end = 20 + word(12);
  const doc = JSON.parse(file.toString('utf8', 20, end));
  const binary = file.subarray(end + 8);
  assert.equal(word(end + 4), 0x004e4942);
  assert.equal(word(end), binary.length);
  assert.equal(doc.buffers[0].byteLength, binary.length);
  assert.equal(doc.asset.version, '2.0');
  const root = doc.nodes[doc.scenes[doc.scene].nodes[0]];
  assert.deepEqual(root.scale, [0.001, 0.001, 0.001]);
  assert.equal(root.children.length, parts.length);

  function check(id, array, type, componentType) {
    const accessor = doc.accessors[id];
    const view = doc.bufferViews[accessor.bufferView];
    assert.equal(accessor.type, type);
    assert.equal(accessor.componentType, componentType);
    assert.equal(accessor.count, array.length / (type === 'VEC3' ? 3 : 1));
    assert.equal(view.buffer, 0);
    assert.equal(view.byteLength, array.byteLength);
    const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    assert.equal(offset % 4, 0);
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    assert.ok(binary.subarray(offset, offset + view.byteLength).equals(bytes));
    return accessor;
  }
  for (const part of parts) {
    const { pos, norm, ix, name } = part;
    const node = root.children.map(i => doc.nodes[i]).find(n => n.name === name);
    const prim = doc.meshes[node.mesh].primitives[0];
    const bounds = check(prim.attributes.POSITION, pos, 'VEC3', 5126);
    check(prim.attributes.NORMAL, norm, 'VEC3', 5126);
    check(prim.indices, ix, 'SCALAR', 5125);
    assert.equal(doc.materials[prim.material].pbrMetallicRoughness.baseColorFactor[3], part.alpha);
    assert.equal(norm.length, pos.length);
    assert.ok(ix.length > 0 && ix.length % 3 === 0 && ix.every(i => i < pos.length / 3));
    const lo = [Infinity, Infinity, Infinity], hi = lo.map(x => -x);
    for (let i = 0; i < pos.length; i += 3) {
      near(Math.hypot(norm[i], norm[i + 1], norm[i + 2]), 1, 1e-5);
      for (let j = 0; j < 3; j++) {
        lo[j] = Math.min(lo[j], pos[i + j]);
        hi[j] = Math.max(hi[j], pos[i + j]);
      }
    }
    assert.deepEqual(bounds.min, lo);
    assert.deepEqual(bounds.max, hi);
  }
});

test('extra dopamine rises after the command and decays by half each half-life', () => {
  const s = transient(defaults);
  assert.equal(s.on, defaults.command + 25);
  assert.equal(s.end, s.on + defaults.duration);
  assert.equal(s.level(s.on - 1), 0);
  near(s.level(s.on), 0);
  near(s.level(s.on + defaults.halfLife), 0.5);
  near(s.level(s.end), s.peak);
  near(s.level(s.end + defaults.halfLife), s.peak / 2);
  near(s.integral(Infinity), defaults.duration);
});

test('area fraction matches numerical integration as the cortical input shifts', () => {
  for (const command of [0, 200, 1800, 2450]) {
    for (const input of [-200, 0, 200]) {
      for (const [duration, halfLife] of [[300, 100], [500, 200]]) {
        const s = transient({ ...defaults, command, input, duration, halfLife });
        assert.equal(s.a, input + 300);
        assert.equal(s.b, input + 2000);
        let area = 0;
        const step = 0.5;
        for (let t = s.a + step / 2; t < s.b; t += step) area += s.level(t) * step;
        near(s.overlap, area / duration, 1e-6);
        assert.ok(s.overlap >= 0 && s.overlap <= 1);
      }
    }
  }
});

test('a late burst misses the window, a passive graft has no extra area', () => {
  const late = transient({ ...defaults, mode: 'late', command: 2200 });
  assert.ok(late.peak > 0);
  assert.equal(late.overlap, 0);
  const passive = transient({ ...defaults, mode: 'passive' });
  assert.equal(passive.enabled, false);
  assert.equal(passive.level(passive.end), 0);
  assert.equal(passive.integral(Infinity), 0);
  assert.equal(passive.overlap, null);
});

test('equal spherical fields share one volume at coincidence and none after tangency', () => {
  near(commonVolume(2, 0), 1);
  near(commonVolume(3, 3), 5 / 16);
  near(commonVolume(2.5, 4), 0.056);
  assert.equal(commonVolume(2, 4), 0);
  assert.equal(commonVolume(2, 5), 0);
});
