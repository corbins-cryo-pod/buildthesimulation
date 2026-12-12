import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {entries} from '../src/lib/crystal-palace/anatomy/catalog.js';
import {prepareModel} from '../src/lib/crystal-palace/anatomy/model.js';
import {createPalaceHologram} from '../src/lib/crystal-palace/palace-hologram.js';
import {createPalaceCommandMenu} from '../src/lib/crystal-palace/palace-command-menu.js';
import {projectorHome} from '../src/lib/crystal-palace/hologram-station.js';

test('anatomy yields no passive cable targets, keeps other projections, and honors tracked occlusion', async t => {
  const scene = new THREE.Scene(), map = new THREE.Mesh(new THREE.BoxGeometry(1, .3, 1));
  const h = createPalaceHologram({scene, makeRoom: () => ({root:map, update(){}, detachSharedMeshes(){}}),
    disposeModel: o => {o.geometry.dispose(); o.material.dispose();}});
  t.after(() => h.dispose());
  assert.ok(await h.show('room'));
  const room = h.selected;
  const entry = entries.find(e => e.id === 'anatomy-cortex-ultra');
  assert.ok(await h.show(entry.id, () => true, entry));
  const plate = h.selected;
  assert.equal(plate.live, undefined);
  assert.ok(plate.root.position.equals(projectorHome));
  assert.ok(!room.root.position.equals(projectorHome));
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 2.34, 3.5), new THREE.Vector3(0, 0, -1), 0, 4);
  assert.equal(h.pick(ray, null, () => true), null);
  assert.equal(h.pick(ray).item, plate);
  const target = plate.anatomy.identify(ray);
  assert.ok(target >= 0);
  plate.anatomy.focus(target, true);
  assert.deepEqual(plate.content.children.filter(m => m.visible).map(m => m.name),
    [plate.anatomy.plate.structures[target][0]]);
  const hand = new THREE.Group();
  assert.ok(h.grip.start(hand, ray));
  hand.position.x += .2;
  h.update();
  assert.ok(Math.abs(plate.root.position.x - .2) < .0001);
  h.grip.release(hand);
  assert.equal(plate.anatomy.active, target);
  let released = 0;
  for (const mesh of plate.content.children) mesh.geometry.addEventListener('dispose', () => released++);
  h.hide();
  assert.equal(released, plate.anatomy.plate.structures.length);
  assert.equal(h.selected, room);
  assert.equal(scene.children.length, 1);
});

test('an interrupted mesh build terminates the worker and never installs a stale plate', async t => {
  let stopped = false;
  const saved = globalThis.Worker;
  t.after(() => {
    if (saved === undefined) delete globalThis.Worker;
    else globalThis.Worker = saved;
  });
  globalThis.Worker = class {
    postMessage({key, level}) { assert.equal(key, 'retina'); assert.equal(level, 0); }
    terminate() { stopped = true; }
  };
  const request = new AbortController();
  const model = prepareModel(entries[0], request.signal);
  request.abort();
  await assert.rejects(model, {name: 'AbortError'});
  assert.ok(stopped);
});

test('XR rays reach every anatomy plate and the structure controls without hitting the footer', t => {
  const saved = globalThis.document;
  const ctx = {fillRect(){}, strokeRect(){}, fillText(){}, measureText(s){return {width: s.length * 10};}};
  globalThis.document = {createElement: () => ({style:{}, setAttribute(){}, remove(){}, getContext:()=>ctx})};
  t.after(() => {
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), hand = new THREE.Group();
  camera.position.set(0, 1.45, 0);
  hand.position.copy(camera.position);
  const calls = [];
  const menu = createPalaceCommandMenu({scene, host:{append(){}, querySelector:()=>null},
    getState:()=>({objects:[], hologramLabel:'Example', anatomy:{plate:{structures:[['A'],['B']]},active:1}}),
    dispatch: key => { calls.push(key); }});
  t.after(()=>menu.dispose());
  const plane = scene.children[0];
  const point = (x,y) => {
    const at = new THREE.Vector3(x-600,440-y,0).multiplyScalar(1.36/1200);
    const dir = plane.localToWorld(at).sub(hand.position).normalize();
    hand.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),dir);
    assert.ok(menu.select(hand));
  };
  menu.show({camera,isXR:true,page:'holograms'});
  point(920,91);
  assert.equal(menu.page, 'hologram-anatomy');
  for (let i=0;i<12;i++) point(195+i%3*375,245+Math.floor(i/3)*127);
  point(350,801);
  assert.deepEqual(calls,entries.map(e=>'hologram:'+e.id));
  point(888,88);
  assert.equal(menu.page, 'hologram-structures');
  point(740,236);
  point(705,643);
  point(242,643);
  assert.deepEqual(calls.slice(-3),['structure:1','structure:isolate','structure:all']);
});
