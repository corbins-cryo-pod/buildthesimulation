import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {createHologramGrip} from '../src/lib/crystal-palace/hologram-grip.js';
import {createPalaceHologram} from '../src/lib/crystal-palace/palace-hologram.js';
import {loadHologramSpecimen} from '../src/lib/crystal-palace/hologram-specimens.js';

const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const near = (actual, expected) => assert.ok(actual.distanceTo(expected) < 1e-6, actual.toArray()+' != '+expected.toArray());
function setup() {
  const root = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group();
  root.position.z = -1;
  left.position.x = -.15; right.position.x = .15;
  const grip = createHologramGrip(root, new THREE.Box3(v(-.3,-.3,-.3), v(.3,.3,.3)));
  const ray = new THREE.Raycaster(left.position, v(0,0,-1), 0, 4);
  return {root,left,right,ray,grip};
}

test('ray and touch selection respect reach, occlusion and world transforms', () => {
  const {root,left,ray,grip} = setup();
  assert.equal(grip.start(left,ray,()=>true),false);
  root.position.z = -6;
  assert.equal(grip.start(left,ray),false);
  root.position.copy(left.position);
  ray.ray.direction.set(0,0,1);
  assert.ok(grip.start(left,ray));
  const old = root.position.clone();
  left.position.add(v(.1,.35,0)); left.rotation.z = .4; grip.update();
  near(root.position,old.add(v(.1,.35,0)));
  assert.ok(Math.abs(root.rotation.z-.4)<1e-7);
});

test('spreading, panning and turning preserve the off-center grip pivot and handoff', () => {
  const {root,left,right,ray,grip} = setup();
  assert.ok(grip.start(left,ray)); assert.ok(grip.start(right,ray));
  const move = v(.4,.6,-.25);
  const yaw = new THREE.Quaternion().setFromAxisAngle(v(0,1,0), .6);
  const initial = root.position.clone();
  for(const hand of [left,right]) hand.position.multiplyScalar(2).applyQuaternion(yaw).add(move);
  grip.update();
  near(root.scale,v(2,2,2)); near(root.position,initial.multiplyScalar(2).applyQuaternion(yaw).add(move));
  assert.ok(root.quaternion.angleTo(yaw)<1e-6);
  const position = root.position.clone();
  grip.release(left); grip.update(); near(root.position,position);
  right.position.y += .3; grip.release(right); near(root.position,position.add(v(0,.3,0)));
  right.position.z += 1; grip.update(); near(root.position,position);
});

test('wrist roll, scale limits, coincident hands and tracking loss stay finite', () => {
  const {root,left,right,ray,grip} = setup();
  grip.start(left,ray); grip.start(right,ray);
  left.rotation.x=.43; grip.update();
  assert.ok(Math.abs(root.rotation.x-.43)<1e-6);
  left.position.x=-30;right.position.x=30;grip.update();near(root.scale,v(16,16,16));
  left.position.x=-.04;right.position.x=.04;grip.update();near(root.scale,v(.12,.12,.12));
  left.position.x=right.position.x=0;grip.update();
  left.position.x=.12;right.position.x=-.12;grip.update();near(root.scale,v(.12,.12,.12));
  const last = root.position.clone();
  left.visible=false;left.position.set(200,0,0);grip.update();
  assert.ok(!grip.holds(left)&&grip.holds(right));near(root.position,last);
  right.visible=false;grip.update();assert.equal(grip.active,false);
});

test('replacement, recall and late loads preserve the most recent selection', async () => {
  const stale = new THREE.Mesh(new THREE.BoxGeometry());
  let finish;
  const deferred = new Promise(resolve => finish = resolve);
  const disposed = [], eye = v(2,1.65,3);
  const room = () => ({root:new THREE.Mesh(new THREE.BoxGeometry(30,12,30)),detachSharedMeshes(){}});
  const holo = createPalaceHologram({scene:new THREE.Scene(),makeRoom:room,
    getView:()=>({eye,direction:v(0,0,-1)}),disposeModel:o=>disposed.push(o),
    loadSpecimen:id=>id==='neuron'?deferred:Promise.reject(Error('Missing model'))});
  assert.ok(await holo.show('room'));
  near(holo.root.position,v(2,1.43,2.37));
  const pending = holo.show('neuron');
  eye.y=1.16;holo.recall();finish(stale);
  assert.equal(await pending,false);assert.ok(disposed.includes(stale));
  near(holo.root.position,v(2,.94,2.37));assert.equal(holo.subject,'room');
  assert.equal(await holo.show('shank'),false);
  assert.match(holo.message,/retry/);assert.equal(holo.subject,'room');
  holo.dispose();assert.equal(holo.root.parent,null);assert.equal(holo.root.visible,false);
});

test('scientific holograms load published geometry and draw the 960 sites as instances', async t => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'self');
  Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
  t.after(()=>descriptor?Object.defineProperty(globalThis,'self',descriptor):delete globalThis.self);
  const originalFetch = globalThis.fetch;
  t.mock.method(globalThis,'fetch', async path => {
    if (typeof path==='string' && path.startsWith('/models/')) return new Response(await readFile(new URL('../public'+path,import.meta.url)));
    return originalFetch(path);
  });
  Object.defineProperty(globalThis,'createImageBitmap',{value:async()=>({width:1,height:1,close(){}}),configurable:true});
  t.after(()=>delete globalThis.createImageBitmap);
  for (const id of ['neuron','shank','contact']) {
    const model=await loadHologramSpecimen(id);
    const box=new THREE.Box3().setFromObject(model), size=box.getSize(v());
    assert.ok(size.x>0 && size.y>0 && size.z>0);
    if(id==='neuron')assert.ok(model.children.find(n=>n.isLineSegments).geometry.attributes.position.count>10000);
    if(id==='shank'){
      let contacts=0, draws=0;
      model.traverse(n=>{if(n.isInstancedMesh)contacts+=n.count;if(n.isMesh)draws++;});
      assert.equal(contacts,960);assert.ok(draws<12);
    }
  }
});
