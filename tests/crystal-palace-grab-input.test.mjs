import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, EventDispatcher, Group, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three';
import { createEquipmentTargets } from '../src/lib/crystal-palace/equipment-targets.js';
import { createEquipmentGrab } from '../src/lib/crystal-palace/equipment-grab.js';

// Input-space regressions can be exercised without a browser or headset; the
// station registry and THREE transforms use the same contract as the live viewer.
function fixture(t, {moveInstruments = false, registry, instruments} = {}) {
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
      if (!wholeStation) return null;  // Both rays in this fixture aim at bare cabinets.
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
  const grab = createEquipmentGrab({canvas,camera,scene,renderer:{xr},controllers,targets:registry ?? targets,instruments,wholeStation:()=>moveInstruments,announce:s=>messages.push(s)});
  t.after(() => grab.dispose());
  function event(type, fields) {
    const e = Object.assign(new Event(type,{cancelable:true}), fields);
    canvas.dispatchEvent(e);
    return e;
  }
  return {grab, xr, controllers, pivots, messages, event, resetId:()=>resetId, whole:()=>useWhole};
}

test('in explicit move mode, mouse drag preserves the original contact depth, supports rotation and restores on Escape', t => {
  const f = fixture(t, {moveInstruments:true});
  const pos = {pointerId:1, button:0, clientX:100, clientY:100, shiftKey:false};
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

test('in explicit move mode, a grip preserves the world-space hand offset and the other hand can hold independently', t => {
  const f = fixture(t, {moveInstruments:true});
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

test('in operate mode mouse, Shift-drag and a Quest side grip cannot pick up a cabinet', t => {
  const f = fixture(t);
  const pos = {pointerId:1, button:0, clientX:100, clientY:100};
  for (const shiftKey of [false,true]) {
    const click = {...pos, shiftKey};
    f.event('pointermove', click);
    f.grab.update(200);
    assert.equal(f.whole(), false);
    assert.equal(f.event('pointerdown', click).defaultPrevented, false);
    f.event('pointermove', {...click, clientX:140, buttons:1});
    assert.equal(f.event('dblclick', click).defaultPrevented, false);
    assert.deepEqual(f.pivots[0].position.toArray(), [0,0,-2]);
  }
  f.xr.isPresenting = true;
  const [left] = f.controllers.map(hand => hand.controller);
  left.dispatchEvent({type:'squeezestart'});
  left.position.z += .5;
  f.grab.update(500);
  assert.equal(f.grab.isHolding(left), false);
  assert.equal(f.whole(), false);
  assert.equal(f.messages.length, 0);
});


test('a mouse drag and a Quest grip operate a slide along its calibrated axis while the cabinet stays put', t => {
  const name = 'test-instrument';
  const registry = createEquipmentTargets({definitions:{[name]:{
    drawer:{type:'slide', label:'Drawer', pivot:[0,0,-2], axis:[1,0,0], min:0, max:.32}
  }}});
  const equipment = new Group(), body = new Group(), drawer = new Group();
  Object.assign(body.userData, {equipmentId:name, equipmentBounds:[-.5,-.5,-2.5,.5,.5,-1.39]});
  drawer.userData.equipmentPart = 'drawer';
  const housing = new Mesh(new BoxGeometry(1,1,1),new MeshBasicMaterial());
  housing.position.z = -2;
  const pull = new Mesh(new BoxGeometry(.15,.12,.10),new MeshBasicMaterial());
  pull.position.z = -1.45;
  equipment.add(body); body.add(housing,drawer); drawer.add(pull);
  registry.register(equipment);
  t.after(() => registry.dispose());
  const f = fixture(t,{registry});

  const pos = {pointerId:1, button:0, clientX:100, clientY:100};
  f.event('pointerdown',pos);f.event('pointerup',pos);
  assert.equal(drawer.matrix.elements[12],.32);
  assert.equal(f.messages.at(-1),'Operated test-instrument · Drawer.');
  registry.reset(name);
  const beam=new Raycaster(new Vector3(),new Vector3(0,0,-1),0,4);
  assert.ok(f.grab.activate(beam));
  assert.equal(drawer.matrix.elements[12],.32);
  registry.reset(name);
  assert.ok(f.event('pointerdown',pos).defaultPrevented);
  f.event('pointermove',{...pos, clientX:175, clientY:125});
  f.event('pointerup',{...pos, clientX:175, clientY:125});
  assert.deepEqual(drawer.matrix.elements.slice(12,15), [.32,0,0]);
  assert.ok(body.matrix.equals(new Matrix4()));
  registry.reset(name);

  f.xr.isPresenting = true;
  const hand = f.controllers[0].controller;
  hand.dispatchEvent({type:'squeezestart'});
  assert.ok(f.grab.isHolding(hand));
  hand.position.set(.14,.2,-.3);
  f.grab.update(600);
  hand.dispatchEvent({type:'squeezeend'});
  assert.ok(Math.abs(drawer.matrix.elements[12] - .14) < 1e-8);
  assert.deepEqual(drawer.matrix.elements.slice(13,15), [0,0]);
  assert.ok(body.matrix.equals(new Matrix4()));
});

test('two grips translate and rotate a single instrument around their midpoint, then hand off without jumping', t => {
  const f=fixture(t,{moveInstruments:true});
  f.xr.isPresenting=true;
  const [left,right]=f.controllers.map(h=>h.controller);
  left.position.x=-.2;right.position.x=.2;
  for(const c of [left,right])c.dispatchEvent({type:'squeezestart'});
  assert.ok(f.grab.twoHanded);
  const angle=.123, c=Math.cos(angle),s=Math.sin(angle);
  left.position.set(-.2*c,.31,.2*s);
  right.position.set(.2*c,.31,-.2*s);
  f.grab.update(20);
  const expected=new Vector3(-2*s,.31,-2*c),body=f.pivots[0];
  assert.ok(body.position.distanceTo(expected)<1e-8);
  assert.ok(Math.abs(body.rotation.y-angle)<1e-8);
  const scale=body.scale.clone();
  right.position.x+=.1;left.position.x-=.1;
  f.grab.update(30);
  assert.ok(body.scale.distanceTo(scale)<1e-8);
  const position=body.position.clone(),orientation=body.quaternion.clone();
  left.dispatchEvent({type:'squeezeend'});
  assert.equal(f.grab.twoHanded,false);
  assert.equal(f.grab.isHolding(right),true);
  f.grab.update(40);
  assert.ok(body.position.distanceTo(position)<1e-8);
  assert.ok(body.quaternion.angleTo(orientation)<1e-7);
  right.position.y+=.07;f.grab.update(50);
  assert.ok(Math.abs(body.position.y-position.y-.07)<1e-8);
  right.dispatchEvent({type:'squeezeend'});
  assert.equal(f.messages.filter(m=>m.startsWith('Released')).length,1);
});

test('working parts accept clicks, pulls and signed dial turns without opening a cabinet', t=>{
  const presses=[],releases=[];
  let motion='pull';
  const instruments={
    pick:ray=>({stationId:'bench',command:true,physical:true,motion,label:'Control',distance:1,
      point:ray.ray.at(1,new Vector3()),press:(index,reverse=false)=>presses.push([index,reverse])}),
    release:(index,cancelled=false)=>releases.push([index,cancelled]),occludes:()=>false
  };
  const f=fixture(t,{instruments,registry:{pick:(_ray,options)=>options.instrumentHit}});
  const pos={button:0,clientX:100,clientY:100,pointerId:3};
  f.event('pointerdown',pos);
  f.event('pointermove',{...pos,clientX:115,buttons:1});
  f.event('pointermove',{...pos,clientX:126,buttons:1});
  f.event('pointerup',pos);
  assert.deepEqual(presses,[[0,false]]);
  f.event('pointerdown',pos);f.event('pointerup',pos);
  assert.equal(presses.length,2);
  f.event('pointerdown',pos);f.event('pointercancel',pos);
  assert.equal(presses.length,2);
  motion='turn';
  f.event('pointerdown',pos);f.event('pointermove',{...pos,clientX:130,buttons:1});
  f.event('pointermove',{...pos,clientX:95,buttons:1});f.event('pointerup',pos);
  assert.deepEqual(presses.slice(2),[[0,false],[0,true]]);
  f.xr.isPresenting=true;
  const hand=f.controllers[1].controller;
  hand.dispatchEvent({type:'squeezestart'});hand.rotation.z=.4;f.grab.update(300);
  hand.rotation.z=0;f.grab.update(400);hand.dispatchEvent({type:'squeezeend'});
  assert.deepEqual(presses.slice(4),[[1,true],[1,false]]);
  motion='pull';hand.dispatchEvent({type:'squeezestart'});
  hand.position.z+=.06;f.grab.update(500);f.grab.update(600);hand.dispatchEvent({type:'squeezeend'});
  assert.equal(presses.length,7);assert.deepEqual(releases.at(-1),[1,false]);
  motion=null;
  assert.equal(f.grab.activate(new Raycaster(),0),true);
  assert.deepEqual(presses.at(-1),[0,false]);
});
