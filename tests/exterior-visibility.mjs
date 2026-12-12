import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ArrayCamera, BoxGeometry, Color, Group, InstancedMesh, Matrix4,
  MeshLambertMaterial, PerspectiveCamera,
} from 'three';
import { createPlantVisibility } from '../src/lib/crystal-palace/exterior-visibility.js';

function look(x,z) {
  const camera = new PerspectiveCamera(45,1,.01,100);
  camera.lookAt(x,0,z);
  camera.updateWorldMatrix(true,false);
  return camera;
}

test('plant batches preserve matrix and tint pairs through stereo turns and restore the full source', () => {
  const group = new Group();
  const mesh = new InstancedMesh(new BoxGeometry(.2,.2,.2),new MeshLambertMaterial(),4);
  const positions = [[-10,0,0],[0,0,10],[10,0,0],[0,0,-80]];
  positions.forEach(([x,y,z],i) => {
    mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,y,z));
    mesh.setColorAt(i,new Color().setRGB(i/4,.25,.5));
  });
  group.add(mesh);
  const matrices = mesh.instanceMatrix.array.slice(), colors = mesh.instanceColor.array.slice();
  const update = createPlantVisibility(group), north = look(0,-1), south = look(0,1);
  function check(indices) {
    assert.equal(mesh.count,indices.length);
    indices.forEach((i,slot) => {
      assert.deepEqual(mesh.instanceMatrix.array.slice(slot*16,slot*16+16),matrices.slice(i*16,i*16+16));
      assert.deepEqual(mesh.instanceColor.array.slice(slot*3,slot*3+3),colors.slice(i*3,i*3+3));
    });
  }
  update(north); check([3]); // distant, still in view
  const version = mesh.instanceMatrix.version;
  update(north);
  assert.equal(mesh.instanceMatrix.version,version);
  update(south); check([1]);
  update(new ArrayCamera([north,south])); check([1,3]);
  update(new ArrayCamera([north,north])); check([3]); // no duplicates
  update(look(1,1)); check([]);
  update(look(-1,0)); check([0]);
  update(new ArrayCamera([])); check([0,1,2,3]);
  assert.equal(mesh.instanceMatrix.updateRanges.length,1);
  assert.equal(mesh.instanceColor.updateRanges.length,1);
  update(south); update(); check([0,1,2,3]);
});

test('culling includes off-center scaled silhouettes and parent transforms without changing shadow casters', () => {
  const group = new Group();
  group.position.set(4,0,-10);
  const blade = new BoxGeometry(1,.2,.1).translate(1,0,0);
  const plants = new InstancedMesh(blade,new MeshLambertMaterial(),3);
  plants.setMatrixAt(0,new Matrix4().makeTranslation(8,0,0));
  plants.setMatrixAt(1,new Matrix4().makeScale(3,1,1).setPosition(-12,0,0)); // left edge overlaps
  plants.setMatrixAt(2,new Matrix4().makeTranslation(-5,0,0));
  const caster = plants.clone();
  caster.castShadow = true;
  group.add(plants,caster);
  const update = createPlantVisibility(group), view = look(0,-1);
  update(view);
  assert.equal(plants.count,2);
  assert.equal(plants.instanceColor,null);
  assert.equal(plants.instanceMatrix.array[12],-12);
  assert.equal(caster.count,3);
  view.fov=10; view.updateProjectionMatrix();
  update(view);
  assert.equal(plants.count,1);
  assert.equal(plants.instanceMatrix.array[12],-5);
  assert.equal(caster.count,3);
});

test('the garden and climbing plants share a frustum when both grow around the room',()=>{
  const garden = new Group(), vines = new Group();
  const plant = () => new InstancedMesh(new BoxGeometry(.3,.3,.3),new MeshLambertMaterial(),1);
  garden.add(plant()); vines.add(plant());
  garden.position.z=6; vines.position.z=-8;
  const update=createPlantVisibility(garden,null,vines);
  update(look(0,-1));
  assert.equal(garden.children[0].count,0);
  assert.equal(vines.children[0].count,1);
  update(look(0,1));
  assert.equal(garden.children[0].count,1);
  assert.equal(vines.children[0].count,0);
});
