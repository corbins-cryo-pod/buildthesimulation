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

test('a stationary visitor can turn and both VR eyes retain detailed sectors', () => {
  const scene = new Group(), near = instanceLayer('Near', 'Window'), far = instanceLayer('Far', 'Window');
  scene.add(near, far);
  const update = createArchitectureDetail(scene);
  const origin = new Vector3(0, 1.62, 0);
  const north = cameraLookingAt(origin, new Vector3(0, 1.62, 15));
  const south = cameraLookingAt(origin, new Vector3(0, 1.62, -15));
  update(origin, north);
  assert.ok(bays(near).includes(0));
  assert.ok(!bays(near).includes(18));
  assert.equal(far.count, 0);
  update(origin, south);
  assert.ok(!bays(near).includes(0));
  assert.ok(bays(near).includes(18));
  assert.equal(far.count, 0);
  update(origin, new ArrayCamera([north, south]));
  assert.ok(bays(near).includes(0) && bays(near).includes(18));
  assert.equal(far.count, 0);
  update(new Vector3(0, 1.62, 14));
  assert.equal(near.count, 36);
  assert.equal(new Set(bays(near)).size, 36);
  assert.equal(far.count, 0);
});

test('all six architectural sections retain high detail at every distance', () => {
  const scene = new Group();
  const pairs = ['Door', 'Window', 'Shoulder', 'Gallery', 'Upper', 'Dome'].map(section => {
    const near = instanceLayer('Near', section), far = instanceLayer('Far', section);
    scene.add(near, far);
    return { near, far };
  });
  const update = createArchitectureDetail(scene);
  for (const eye of [new Vector3(0, 1.62, 14), new Vector3(0, 1.62, 0),
    new Vector3(0, 1.62, -30), new Vector3(0, 30, 70)]) {
    update(eye);
    for (const { near, far } of pairs) {
      assert.equal(near.count, 36);
      assert.equal(far.count, 0);
      assert.equal(far.visible, false);
      assert.equal(new Set(bays(near)).size, 36);
    }
  }
});

test('a genuinely missing detailed bay retains its available geometry without duplicates', () => {
  const scene = new Group(), near = instanceLayer('Near', 'Gallery'), far = instanceLayer('Far', 'Gallery');
  near.count = 35;
  scene.add(near, far);
  const update = createArchitectureDetail(scene);
  for (const eye of [new Vector3(0, 9.4, 13), new Vector3(0, 1.62, -70)]) {
    update(eye);
    assert.equal(near.count, 35);
    assert.deepEqual(bays(far), [35]);
    assert.equal(new Set([...bays(near), ...bays(far)]).size, 36);
  }
});

test('a narrow view of the inner dome keeps a wedge whose outer perimeter lies outside the view', () => {
  const scene = new Group(), near = instanceLayer('Near', 'Dome'), far = instanceLayer('Far', 'Dome');
  scene.add(near, far);
  const eye = new Vector3(0, 10, 2);
  const camera = cameraLookingAt(eye, new Vector3(0, 20, 2.001));
  camera.fov = 7;
  camera.updateProjectionMatrix();
  createArchitectureDetail(scene)(eye, camera);
  assert.ok(bays(near).includes(0));
  assert.equal(far.count, 0);
});
