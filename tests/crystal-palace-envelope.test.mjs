import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { ArrayCamera, Matrix4, PerspectiveCamera, Raycaster, Scene, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createArchitectureDetail } from '../src/lib/crystal-palace/palace-architecture-detail.js';
import { createPalaceDaylight } from '../src/lib/crystal-palace/palace-daylight.js';

async function load(file) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'geometry-only', loadTexture: async () => new Texture() }));
  const bytes = await readFile(new URL('../public/models/crystal-palace-vr/' + file, import.meta.url));
  return (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')).scene;
}

test('cast fittings sit on the original bays and share their stereo visibility', async () => {
  const shell = await load('palace-detail.glb');
  const source = {};
  shell.traverse(mesh => {
    if (mesh.isInstancedMesh && /^Near \/ (Window|Door) \/ Joinery$/.test(mesh.material.name)) {
      source[mesh.material.name.split(' / ')[1]] = mesh;
    }
  });
  const decodeInverse = new Matrix4();
  source.Door.getMatrixAt(0, decodeInverse);
  decodeInverse.invert();
  const update = createArchitectureDetail(shell);
  const door = shell.getObjectByName('Cast fittings · Door');
  const windows = shell.getObjectByName('Cast fittings · Window');
  assert.equal(door.count, 4);
  assert.equal(windows.count, 32);
  assert.equal(windows.geometry, door.geometry);
  assert.ok(door.geometry.index.count / 3 < 1500);
  assert.equal(door.material, source.Door.material);
  assert.equal(windows.material, source.Window.material);
  assert.ok(!windows.castShadow && !door.castShadow);

  // Sample the actual supporting iron behind the boss, plates and two rivets.
  // If a future GLB moves a moulding, fail before shipping floating hardware.
  shell.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, 1), 0, .3);
  for (const [x, y, z] of [[0, 6.268, 15.048], [-1.33, 1.548, 15.092], [-1.33, 4.83, 15.092],
    [-.766, 5.947, 15.066], [1.038, 5.637, 15.066]]) {
    ray.ray.origin.set(x, y, 14.9);
    const hit = ray.intersectObject(source.Door, false)[0];
    assert.ok(hit && Math.abs(hit.point.z - z) < .002);
  }
  const left = new PerspectiveCamera(52, 1, .01, 40), right = left.clone();
  left.position.set(-.032, 1.62, 0);
  right.position.set(.032, 1.62, 0);
  for (const camera of [left, right]) camera.updateMatrixWorld(true);
  update(left.position, new ArrayCamera([left, right]));
  const existing = new Matrix4(), fitting = new Matrix4();
  for (const [hardware, original] of [[door, source.Door], [windows, source.Window]]) {
    assert.ok(hardware.count > 0 && hardware.count < hardware.instanceMatrix.count);
    assert.equal(hardware.count, original.count);
    for (let i = 0; i < hardware.count; i++) {
      original.getMatrixAt(i, existing);
      hardware.getMatrixAt(i, fitting);
      existing.multiply(decodeInverse);
      assert.ok(existing.elements.every((v, j) => Math.abs(v - fitting.elements[j]) < .0001));
    }
  }
});

test('outer glazing reuses the forest ridge map while inner partitions retain the hall', async () => {
  const shell = await load('palace-detail.glb');
  const forest = await load('forest.glb');
  const daylight = createPalaceDaylight({ scene: new Scene(), renderer: { shadowMap: {} }, detailed: true });
  daylight.prepareModel('palace', shell);
  const panes = new Map();
  shell.traverse(mesh => {
    if (mesh.material?.userData.palaceGlazing) panes.set(mesh.material.name, mesh.material.uniforms);
  });
  const outside = panes.get('Near / Window / Glass');
  const inside = panes.get('Enclosure | low-iron partition glass');
  assert.equal(outside.exteriorPane.value, 1);
  assert.equal(inside.exteriorPane.value, 0);
  assert.equal(outside.hasForestReflection.value, 0);
  const hall = new Texture();
  daylight.setReflectionMap(hall);
  daylight.prepareModel('forest', forest);
  let ridge;
  forest.traverse(mesh => {
    if (mesh.material?.name.startsWith('Distant forest image')) ridge = mesh.material.map;
  });
  assert.ok(ridge?.isTexture);
  assert.equal(outside.forestReflection.value, ridge);
  assert.equal(outside.hasForestReflection.value, 1);
  assert.equal(inside.hallReflection.value, hall);
  daylight.update(21, .94);
  assert.equal(outside.cloud.value, .94);
  assert.equal(outside.daylight.value, 0);
  daylight.dispose();
});
