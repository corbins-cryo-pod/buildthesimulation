import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {projectorHome, projectorSize} from '../src/lib/crystal-palace/hologram-station.js';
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

test('recall, removal and late loads preserve the most recent selection', async () => {
  const stale = new THREE.Mesh(new THREE.BoxGeometry());
  let finish;
  const deferred = new Promise(resolve => finish = resolve);
  const disposed = [], eye = v(2,1.65,3);
  const room = () => ({root:new THREE.Mesh(new THREE.BoxGeometry(30,12,30)),detachSharedMeshes(){}});
  const holo = createPalaceHologram({scene:new THREE.Scene(),makeRoom:room,
    getView:()=>({eye,direction:v(0,0,-1)}),disposeModel:o=>disposed.push(o),
    loadSpecimen:id=>id==='neuron'?deferred:Promise.reject(Error('Missing model'))});
  assert.ok(await holo.show('room'));
  near(holo.root.position,projectorHome); assert.equal(holo.root.scale.x,projectorSize);
  holo.recall(); near(holo.root.position,v(2,1.43,2.37));
  const pending = holo.show('neuron');
  eye.y=1.16;holo.recall();finish(stale);
  assert.equal(await pending,false);assert.ok(disposed.includes(stale));
  near(holo.root.position,v(2,.94,2.37));assert.equal(holo.subject,'room');
  assert.equal(await holo.show('shank'),false);
  assert.match(holo.message,/retry/);assert.equal(holo.subject,'room');
  holo.dock();near(holo.root.position,projectorHome);assert.equal(holo.root.scale.x,projectorSize);
  holo.adjust('larger');assert.ok(holo.root.scale.x>projectorSize);
  holo.adjust('left');assert.ok(Math.abs(holo.root.rotation.y)>0);
  holo.adjust('up');assert.ok(holo.root.position.y>projectorHome.y);
  holo.dock();near(holo.root.position,projectorHome);assert.ok(Math.abs(holo.root.rotation.y)<1e-9);
  holo.suspend(true);assert.equal(holo.root.visible,false);
  holo.suspend(false);assert.equal(holo.root.visible,true);
  const removed=holo.root;holo.hide();holo.suspend(false);assert.equal(removed.visible,false);
  holo.dispose();assert.equal(removed.parent,null);assert.equal(holo.list().length,0);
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

test('desktop and touch gestures own model hits, respect occlusion, and release cleanly', async () => {
  const {bindHologramPointer}=await import('../src/lib/crystal-palace/hologram-pointer.js');
  const {root,ray,grip}=setup(), camera=new THREE.PerspectiveCamera(60,1,.05,50);
  const listeners={}, captures=new Set();
  const canvas={dataset:{},clientHeight:600,ownerDocument:{},focus(){},
    hasPointerCapture:id=>captures.has(id),setPointerCapture:id=>captures.add(id),releasePointerCapture:id=>captures.delete(id)};
  let occluded=false;
  const pointer=bindHologramPointer({canvas,camera,hologram:{
    pick:(r,h,blocked)=>Number.isFinite(grip.distanceTo(r,h))&&!blocked(r.ray.origin,r.ray.direction,1)?{item:{root,id:1}}:null,
    select:id=>assert.equal(id,1)
  },rayFor:()=>ray,
    enabled:()=>true,blocked:()=>occluded,listen:(_,name,handler)=>listeners[name]=handler});
  function send(type,properties={}) {
    let consumed=false;
    listeners[type]({clientX:0,clientY:0,pointerId:1,button:0,isPrimary:true,pointerType:'mouse',
      preventDefault(){},stopImmediatePropagation(){consumed=true;},...properties});
    return consumed;
  }
  occluded=true;assert.equal(send('pointerdown'),false);assert.equal(send('wheel',{deltaY:10}),false);
  occluded=false;assert.ok(send('pointerdown'));assert.ok(send('pointermove',{clientX:15}));assert.ok(root.rotation.y>.1);
  send('pointerup');assert.equal(captures.size,0);
  send('pointerdown',{button:2});send('pointermove',{clientX:20,clientY:4});assert.ok(root.position.x>0);
  send('pointercancel');
  const touch={pointerType:'touch'},second={...touch,pointerId:2,isPrimary:false,clientX:40};
  assert.ok(send('pointerdown',touch));assert.ok(send('pointerdown',second));
  assert.ok(send('pointermove',{...second,clientX:80}));assert.equal(root.scale.x,2);
  send('pointerup',second);const position=root.position.clone(),size=root.scale.x;
  send('pointermove',{...touch,clientY:5});near(root.position,position);assert.equal(root.scale.x,size);
  pointer.cancel();assert.equal(captures.size,0);assert.equal(send('pointermove',{...touch,clientY:11}),false);
});

test('controller catalog browsing and browser search reach every row and survive a failed load',async t=>{
  const {createHologramLibrary}=await import('../src/lib/crystal-palace/hologram-library.js');
  const entries=Array.from({length:19},(_,i)=>({id:'device:'+i,library:'devices',group:i<11?'Cuffs':'Probes',
    format:'plate',label:'Implant '+i,detail:'Reference geometry'}));
  entries.push({id:'cell:9',library:'neurons',format:'paths',group:'H01',label:'Component 9',detail:'Skeleton'});
  let fail=true, refresh;
  const changes=()=>new Promise(resolve=>refresh=resolve);
  t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify(entries),{status:fail?503:200}));
  const lib=createHologramLibrary(()=>refresh());
  let done=changes();lib.open('devices');await done;assert.ok(lib.view().error);
  fail=false;done=changes();lib.navigate('retry');await done;assert.equal(lib.view().items.length,3);
  lib.navigate('all');const keys=[];
  for(let i=0;i<3;i++){keys.push(...lib.view().items.map(row=>row[1]));lib.navigate('next');}
  assert.equal(new Set(keys).size,19);
  lib.navigate('group:Cuffs');assert.equal(lib.view().total,11);
  lib.search('implant 10');assert.equal(lib.view().page,0);assert.equal(lib.view().total,1);
  lib.search('nonexistent');assert.equal(lib.view().total,0);
  lib.open('neurons');lib.navigate('all');assert.equal(lib.view().items[0][1],'hologram:cell:9');
  assert.equal(lib.get('cell:9').format,'paths');lib.dispose();
});

test('separate instances retain their poses, material choices and grips',async()=>{
  const scene=new THREE.Scene(), released=[], selections=[];
  const sourceMaterial=new THREE.MeshStandardMaterial({color:0x333333});
  const build=async()=>{
    const content=new THREE.Group();
    const housing=new THREE.Mesh(new THREE.BoxGeometry(2,1,1),sourceMaterial);
    const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,.3),sourceMaterial);contact.name='contact';
    const label=new THREE.Mesh(new THREE.PlaneGeometry(.3,.1),new THREE.MeshBasicMaterial());
    label.userData.hologramLabel=true;content.add(housing,contact,label);return content;
  };
  const manager=createPalaceHologram({scene,loadSpecimen:build,disposeModel:o=>released.push(o),onSelect:i=>selections.push(i?.id)});
  await manager.show('shank');const first=manager.selected;
  await manager.show('shank');const second=manager.selected;
  assert.notEqual(first.id,second.id);assert.equal(scene.children.length,2);
  const [body,contact,label]=first.content.children;
  assert.ok(body.material.transparent&&!body.material.depthWrite);assert.ok(contact.material.opacity>body.material.opacity);
  assert.ok(!label.material.transparent);assert.ok(!sourceMaterial.transparent);
  const firstPose=first.root.position.clone(),secondPose=second.root.position.clone();
  assert.ok(firstPose.distanceTo(secondPose)>1.55);
  manager.setBlue(false);assert.equal(second.content.children[0].material,sourceMaterial);assert.notEqual(body.material,sourceMaterial);
  const left=new THREE.Group(),right=new THREE.Group();
  const aim=pos=>new THREE.Raycaster(pos.clone().add(v(0,0,.8)),v(0,0,-1),0,4);
  left.position.copy(firstPose);right.position.copy(secondPose);
  assert.ok(manager.grip.start(left,aim(firstPose)));assert.equal(manager.selected,first);
  assert.ok(manager.grip.start(right,aim(secondPose)));assert.equal(manager.selected,second);
  left.position.y+=.2;right.position.z+=.3;manager.update();
  near(first.root.position,firstPose.add(v(0,.2,0)));near(second.root.position,secondPose.add(v(0,0,.3)));
  manager.grip.release(left);assert.ok(manager.grip.holds(right));manager.grip.release(right);
  manager.suspend(true);assert.equal(manager.pick(aim(firstPose)),null);
  manager.suspend(false);assert.equal(manager.pick(aim(firstPose)).item,first);
  manager.select(first.id);manager.hide();assert.equal(manager.selected,second);
  assert.equal(first.content.children[0].material,sourceMaterial);assert.deepEqual(released,[first.content]);
  near(second.root.position,secondPose);assert.equal(second.blue,false);
  manager.dock();near(second.root.position,projectorHome);
  manager.dispose();assert.equal(scene.children.length,0);assert.equal(selections.at(-1),undefined);
});
