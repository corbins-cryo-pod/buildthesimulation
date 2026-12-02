import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ArrayCamera, BoxGeometry, Group, InstancedMesh, Matrix4,
  MeshStandardMaterial, PerspectiveCamera, Vector3
} from 'three';
import { createArchitectureDetail } from '../src/lib/crystal-palace/palace-architecture-detail.js';

function instanceLayer(tier, section) {
  const material = new MeshStandardMaterial();
  material.name = [tier, section, 'Joinery'].join(' / ');
  const mesh = new InstancedMesh(new BoxGeometry(.1, .1, .1), material, 36);
  for (let bay = 0; bay < 36; bay++) {
    mesh.setMatrixAt(bay, new Matrix4().makeRotationY(bay * Math.PI / 18));
  }
  return mesh;
}

function cameraLookingAt(eye, target) {
  const camera = new PerspectiveCamera(45, 1, .01, 90);
  camera.position.copy(eye);
  camera.lookAt(target);
  camera.updateWorldMatrix(true, false);
  return camera;
}

function bays(layer) {
  const result = [], m = new Matrix4();
  for (let i = 0; i < layer.count; i++) {
    layer.getMatrixAt(i, m);
    result.push((360 + Math.round(Math.atan2(m.elements[8], m.elements[10]) * 18 / Math.PI)) % 36);
  }
  return result;
}

test('a stationary visitor can turn, see either eye’s sectors, and return to full coverage', () => {
  const scene = new Group(), near = instanceLayer('Near', 'Window'), far = instanceLayer('Far', 'Window');
  scene.add(near, far);
  const update = createArchitectureDetail(scene);
  const origin = new Vector3(0, 1.62, 0);
  const north = cameraLookingAt(origin, new Vector3(0, 1.62, 15));
  const south = cameraLookingAt(origin, new Vector3(0, 1.62, -15));
  update(origin, north);
  assert.ok(bays(far).includes(0));
  assert.ok(!bays(far).includes(18));
  update(origin, south);
  assert.ok(!bays(far).includes(0));
  assert.ok(bays(far).includes(18));
  update(origin, new ArrayCamera([north, south]));
  assert.ok(bays(far).includes(0) && bays(far).includes(18));
  update(new Vector3(0, 1.62, 14));
  assert.ok(bays(near).includes(0));
  assert.ok(!bays(far).includes(0));
  const chosen = [...bays(near), ...bays(far)];
  assert.equal(chosen.length, 36);
  assert.equal(new Set(chosen).size, 36);
});

test('a narrow view of the inner dome keeps a wedge whose outer perimeter lies outside the view', () => {
  const scene = new Group(), near = instanceLayer('Near', 'Dome'), far = instanceLayer('Far', 'Dome');
  scene.add(near, far);
  const eye = new Vector3(0, 10, 2);
  const camera = cameraLookingAt(eye, new Vector3(0, 20, 2.001));
  camera.fov = 7;
  camera.updateProjectionMatrix();
  createArchitectureDetail(scene)(eye, camera);
  assert.ok([...bays(near), ...bays(far)].includes(0));
});
