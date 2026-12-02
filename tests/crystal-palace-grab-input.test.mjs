import test from 'node:test';
import assert from 'node:assert/strict';
import { EventDispatcher, Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { createEquipmentGrab } from '../src/lib/crystal-palace/equipment-grab.js';

// Input-space regressions can be exercised without a browser or headset; the
// station registry and THREE transforms use the same contract as the live viewer.
function fixture(t) {
  const document = new EventTarget(), window = new EventTarget(), canvas = new EventTarget();
  document.createElement = () => ({getContext: () => null});
  const globals = {document, window};
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable:true});
    t.after(() => { if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name]; });
  }
  let captured = null;
  Object.assign(canvas, {
    style:{cursor:''}, focus(){}, setPointerCapture(id){ captured = id; },
    hasPointerCapture(id){return id === captured;}, releasePointerCapture(){ captured = null; },
    getBoundingClientRect(){return {left:0, top:0, height:200, width:200};}
  });
  const scene = new Scene(), camera = new PerspectiveCamera(90,1,.05,20);
  const xr = new EventDispatcher();
  const controllers = [0,1].map(i => {
    const controller = new Group();
    controller.position.x = i * 2;
    scene.add(controller);
    return {controller};
  });
  const pivots = [0,1].map(i => {
    const pivot = new Group();
    pivot.position.set(i*2,0,-2);
    return pivot;
  });
  let resetId, useWhole = false;
  const messages = [];
  const targets = {
    pick(ray, {wholeStation}) {
      useWhole = wholeStation;
      const id = ray.ray.origin.x > 1 ? 1 : 0;
      return {id:'item' + id, label:'Item ' + id, point:ray.ray.at(2, new Vector3()), distance:2};
    },
    begin(hit) {
      const object = pivots[Number(hit.id.slice(-1))];
      object.updateMatrixWorld();
      const initial = object.matrixWorld.clone();
      function pose(matrix) {
        matrix.decompose(object.position,object.quaternion,object.scale);
        object.updateMatrixWorld();
      }
      return {object, update:pose, cancel:()=>pose(initial), release(){}};
    },
    reset(id) {resetId=id;return true;}
  };
  const grab = createEquipmentGrab({canvas,camera,scene,renderer:{xr},controllers,targets,announce:s=>messages.push(s)});
  t.after(() => grab.dispose());
  function event(type, fields) {
    const e = Object.assign(new Event(type,{cancelable:true}), fields);
    canvas.dispatchEvent(e);
    return e;
  }
  return {grab, xr, controllers, pivots, messages, event, resetId:()=>resetId, whole:()=>useWhole};
}

test('mouse drag preserves the original contact depth, supports rotation and restores on Escape', t => {
  const f = fixture(t);
  const pos = {pointerId:1, button:0, clientX:100, clientY:100, shiftKey:true};
  assert.ok(f.event('pointerdown',pos).defaultPrevented);
  assert.equal(f.whole(),true);
  f.event('pointermove',{...pos,clientX:150});
  assert.ok(Math.abs(f.pivots[0].position.x - 1) < 1e-7);
  f.event('keydown',{code:'KeyQ'});
  assert.ok(f.pivots[0].quaternion.y > 0);
  f.event('wheel',{deltaY:-200,deltaMode:0});
  assert.ok(f.pivots[0].position.z > -1.8);
  f.event('keydown',{code:'Escape'});
  assert.deepEqual(f.pivots[0].position.toArray(),[0,0,-2]);
  assert.equal(f.messages.at(-1),'Returned Item 0.');
});

test('a grip preserves the world-space hand offset and yaw, and the other hand can hold independently', t => {
  const f = fixture(t);
  f.xr.isPresenting = true;
  const [left,right] = f.controllers.map(h=>h.controller);
  const pad = {buttons:Array.from({length:6},()=>({pressed:false}))};
  left.dispatchEvent({type:'squeezestart',data:{gamepad:pad}});
  right.dispatchEvent({type:'squeezestart'});
  left.rotation.y = Math.PI/2;
  left.position.y = 1;
  right.position.x += .4;
  f.grab.update(200);
  assert.ok(f.pivots[0].position.distanceTo(new Vector3(-2,1,0)) < 1e-9);
  assert.ok(f.pivots[1].position.distanceTo(new Vector3(2.4,0,-2)) < 1e-9);
  assert.ok(f.grab.isHolding(left) && f.grab.isHolding(right));
  left.dispatchEvent({type:'squeezeend'});
  assert.ok(!f.grab.isHolding(left) && f.grab.isHolding(right));
  pad.buttons[5].pressed = true;
  f.grab.update(300);
  assert.equal(f.resetId(),'item0');
  right.dispatchEvent({type:'disconnected'});
  assert.ok(!f.grab.isHolding(right));
  assert.deepEqual(f.pivots[1].position.toArray(),[2,0,-2]);
});
