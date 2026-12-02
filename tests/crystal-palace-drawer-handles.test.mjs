import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import joints from '../src/lib/crystal-palace/equipment-parts.json' with {type:'json'};
import views from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({name:'geometryOnly', loadTexture:async () => new Texture()}));
const assetBase = new URL('../public/models/crystal-palace-vr/', import.meta.url);

// The joined MA6 mesh has a fixed window and front sill ahead of its original
// chrome grip. Its room variant projects the grip forward 40 mm and lengthens
// both mounting posts. Both drawer groups retain their authored extents of travel.
const fixtures = [
  {id:'02-01', cell:'cell-41', center:[2.7145,1.023,-13.6966], projection:.04},
  {id:'02-02', cell:'cell-42', center:[1.9579,1.083,-10.5349], projection:0, eye:[2.6379,1.62,-10.5349]},
];

async function readScene(asset) {
  const bytes = await readFile(new URL(asset, assetBase));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await loader.parseAsync(buffer, '')).scene;
}

test('standing visitors can grab both drawer pulls at each end of travel in both detail levels', async () => {
  const overview = await readScene('machines-grab.glb');
  for (const {id, cell, center, projection, eye: frontEye} of fixtures) {
    const joint = joints[id].transport;
    const axis = new Vector3(...joint.axis);
    const handle = new Vector3(...center).addScaledVector(axis, projection);
    const view = views.find(view => view.station === id);
    // The MJB3 drawer faces the opposite aisle from its contact-lever viewpoint.
    const eye = frontEye ? new Vector3(...frontEye) : new Vector3(view.x, view.y + 1.62, view.z);
    for (const scene of [overview, await readScene('equipment-grab/'+cell+'.glb')]) {
      const targets = createEquipmentTargets();
      targets.register(scene);
      let root;
      scene.traverse(node => { if (node.userData.equipmentId === id) root = node; });
      assert.ok(root);
      const fixedPose = root.matrix.clone();
      for (const [start, end] of [[0,joint.max],[joint.max,0]]) {
        const target = handle.clone().addScaledVector(axis,start);
        const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), .001, 3);
        const hit = targets.pick(ray);
        assert.equal(hit?.id,id+'/transport',id+' accessible at '+start);
        // Require a surface on the small grip itself, not the nearby front panel.
        assert.ok(hit.point.distanceTo(target) < .019, id+' visible chrome pull');
        const hold = targets.begin(hit);
        const initial = hold.object.position.clone();
        hold.update(hold.object.matrixWorld, hit.point.clone().addScaledVector(axis,end-start));
        hold.release();
        assert.ok(Math.abs(hold.object.position.distanceTo(initial)-joint.max) < 1e-6);
        assert.ok(root.matrix.equals(fixedPose));
      }
      targets.dispose();
    }
  }
});
