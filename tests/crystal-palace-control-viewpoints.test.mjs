import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import viewpoints from '../src/lib/crystal-palace/control-viewpoints.json' with {type: 'json'};
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {createTableInteraction} from '../src/lib/crystal-palace/table-interaction.js';
import {createTableModel} from '../src/lib/crystal-palace/table-model.js';
import {createApprovedPalaceLayout,workingControlViewpoints} from '../src/lib/crystal-palace/table-layout.js';
import controls from '../src/lib/crystal-palace/equipment-parts.json' with {type: 'json'};

const assets = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Raycasts use the actual station and worktop geometry. The texture pixels do
// not affect solid-surface intersection and the test runs without a browser.
loader.register(() => ({name: 'test-geometry', loadTexture: async () => new Texture()}));

async function loadScene(path) {
  const data = await readFile(new URL(path, assets));
  const {scene} = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  scene.updateMatrixWorld(true);
  return scene;
}
function owner(mesh, key) {
  for (let node = mesh; node; node = node.parent) {
    if (node.userData[key]) return node.userData[key];
  }
}
function checkSurface(ray, objects, view, nav) {
  const first = ray.intersectObjects(objects)[0];
  assert.ok(first, view.label);
  assert.equal(owner(first.object, 'equipmentId'), view.station, view.label);
  assert.equal(owner(first.object, 'equipmentPart'), view.part, view.label);
  assert.equal(nav.blocksGrab(ray.ray.origin, ray.ray.direction, first.distance), false, view.label);
  return first.object;
}

test('each working-control viewpoint stands on clear floor and faces its actual control in both detail levels', async () => {
  assert.deepEqual(viewpoints.map(view => view.station).sort(), Object.keys(controls).sort());
  const [layout, footprints] = await Promise.all(['navigation.json','equipment-footprints.json']
    .map(async name => JSON.parse(await readFile(new URL(name,assets)))));
  const nav = navigationFromData(layout, footprints);
  const overview = await loadScene('machines-grab.glb');
  const detail = new Map();
  for (const view of viewpoints) {
    assert.equal(nav.floorAt(view.x, view.z, view.y), view.y, view.label);
    const eye = new Vector3(view.x, view.y + 1.62, view.z);
    const direction = new Vector3(-Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch),
      -Math.cos(view.yaw) * Math.cos(view.pitch));
    const ray = new Raycaster(eye, direction, 0, 4);
    const surface = checkSurface(ray, overview.children, view, nav);
    // Replace the instrument's overview cell with the exact set of detailed meshes,
    // preserving all neighbouring equipment and the fixed laboratory furnishings.
    const cellName = owner(surface, 'equipmentCell');
    const tile = overview.children.find(cell => cell.userData.equipmentCell === cellName);
    assert.ok(tile?.userData.equipmentCell, view.label);
    if (!detail.has(tile)) detail.set(tile, await loadScene('equipment-grab/' + tile.userData.equipmentCell + '.glb'));
    checkSurface(ray, [...overview.children.filter(cell => cell !== tile), detail.get(tile)], view, nav);
  }
});

test('all working-control destinations land on walkable floor and operate the named joint in the installed room', async t=>{
  const [layout,footprints,approved]=await Promise.all(['navigation.json','equipment-footprints.json',
    '../../../src/lib/crystal-palace/approved-furniture-layout.json'].map(async path=>JSON.parse(await readFile(new URL(path,assets)))));
  const benches=createApprovedPalaceLayout(footprints,layout,viewpoints,approved);
  const nav=navigationFromData(layout,benches.sourceFootprints,benches,benches.revisedFootprints.stations);
  const registry=createEquipmentTargets({occluded:(...args)=>nav.blocksGrab(...args)});
  registry.setDefaultPoses(benches.defaultPoses);
  const surface=createTableInteraction({equipment:registry,tableOccluded:(...args)=>nav.blocksGrab(...args)});
  const tables=createTableModel(benches);
  surface.attachTables(tables);
  t.after(()=>{surface.dispose();tables.dispose();});
  const views=workingControlViewpoints(viewpoints,benches.defaultPoses,nav);
  assert.deepEqual(views.map(v=>v.station+'/'+v.part).sort(),
    Object.entries(controls).flatMap(([id,parts])=>Object.keys(parts).map(k=>id+'/'+k)).sort());
  const low=await loadScene('machines-grab.glb');
  registry.register(low);
  const detail=new Map();
  for(const view of views){
    assert.equal(nav.floorAt(view.x,view.z,view.y),view.y,view.label);
    const ray=new Raycaster(new Vector3(view.x,view.y+1.62,view.z),
      new Vector3(-Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch),-Math.cos(view.yaw)*Math.cos(view.pitch)),0,4);
    const tile=low.children.find(n=>n.children.some(c=>c.userData.equipmentId===view.station));
    const check=()=>{
      const hit=surface.pick(ray,{preview:true});
      assert.equal(hit?.id,view.station+'/'+view.part,view.label);
      assert.ok(hit.label.includes(controls[view.station][view.part].label));
      const exact=surface.pick(ray);
      assert.equal(exact.id,hit.id);
      const action=surface.begin(exact);
      const before=action.object.matrix.clone();
      action.toggle();
      assert.ok(!before.equals(action.object.matrix),hit.id);
      action.release();
      assert.equal(registry.snapshot()[view.station].parts[view.part],controls[view.station][view.part].max);
      registry.reset(hit.id);
    };
    check();
    if(!detail.has(tile)){
      const high=await loadScene('equipment-grab/'+tile.userData.equipmentCell+'.glb');
      registry.register(high);detail.set(tile,high);
    }
    tile.visible=false;detail.get(tile).visible=true;check();
    tile.visible=true;detail.get(tile).visible=false;
  }
});
