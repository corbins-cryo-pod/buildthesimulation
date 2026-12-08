import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group, Vector3, Quaternion} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAvatarHand} from '../src/lib/crystal-palace/avatar-hand.js';
import {createAvatarRig} from '../src/lib/crystal-palace/avatar-rig.js';
import {availableHand, createHandGestures} from '../src/lib/crystal-palace/xr-hand-input.js';

async function load(name) {
  const bytes = await readFile(new URL('../public/models/crystal-palace-vr/avatars/'+name+'.glb', import.meta.url));
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}
function opticalInput(side, gltf) {
  const handSpace = new Group(), joints = handSpace.joints = {};
  const mesh = gltf.scene.getObjectByProperty('isSkinnedMesh', true);
  for (const bone of mesh.skeleton.bones) {
    const joint = joints[bone.name] = new Group();
    joint.position.copy(bone.position); joint.quaternion.copy(bone.quaternion);
    handSpace.add(joint);
  }
  return {handedness:side, handSpace, controller:new Group(), source:{hand:{},handedness:side}};
}
const position = node => node.getWorldPosition(new Vector3());
const rotation = node => node.getWorldQuaternion(new Quaternion());
const near = (a,b) => assert.ok(a.distanceTo(b)<.0003, a.toArray()+' vs '+b.toArray());

for (const [model,side] of [['male','left'],['female','right']]) {
  test(model+' sleeve meets its articulated glove in optical, controller, idle, and full-body views', async () => {
    globalThis.self=globalThis;
    globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
    globalThis.ProgressEvent ??= class {};
    const rig = createAvatarRig(await load(model)), asset = await load('webxr-hands/'+side);
    const hand = opticalInput(side, asset);
    assert.equal(Object.keys(hand.handSpace.joints).length,25);
    hand.handSpace.position.set(1.4 + (side==='left'?-.36:.36),1.28,-.88);
    hand.handSpace.rotation.set(-.52,.4,.3);
    const glove = createAvatarHand(asset, side), gloves = {[side]:glove};
    const eye = new Vector3(1.4,1.63,-.4);
    const pose = {eye,forward:new Vector3(0,0,-1),eyeHeight:1.63,floorY:0,dt:1/72,gloves,preview:false,grips:{}};
    function frame(input, preview=false) {
      pose.grips[side]=glove.locate(input);
      rig.update({...pose,preview});
      glove.draw(rig.sockets[side],input);
      near(position(glove.root.getObjectByName('wrist')),position(rig.sockets[side]));
    }
    frame(hand);
    const map = rig.createProjection(undefined, gloves);
    const sourceSkin = glove.root.getObjectByProperty('isSkinnedMesh', true);
    const projectedSkin = map.children.find(mesh => mesh.skeleton === sourceSkin.skeleton);
    assert.ok(projectedSkin);
    map.scale.setScalar(.017);
    map.position.set(.2,1,-.5);
    map.rotation.y=.35;
    glove.root.updateMatrixWorld(true);
    map.updateMatrixWorld(true);
    for (const index of [0,50,100]) {
      const expected = sourceSkin.localToWorld(sourceSkin.getVertexPosition(index, new Vector3()));
      near(projectedSkin.localToWorld(projectedSkin.getVertexPosition(index, new Vector3())),map.localToWorld(expected));
    }
    for (const [name, joint] of Object.entries(hand.handSpace.joints)) {
      near(position(glove.root.getObjectByName(name)), position(joint));
      assert.ok(rotation(glove.root.getObjectByName(name)).normalize().angleTo(rotation(joint).normalize())<.0001, name);
    }
    const finger = hand.handSpace.joints['index-finger-tip'];
    finger.position.x += .025;
    frame(hand);
    near(position(glove.root.getObjectByName('index-finger-tip')), position(finger));
    const stationary = position(glove.root.getObjectByName('pinky-finger-tip'));
    finger.visible = false;
    frame(hand);
    near(position(glove.root.getObjectByName('pinky-finger-tip')), stationary);
    frame(hand,true);
    assert.ok(position(glove.root).distanceTo(position(hand.handSpace.joints.wrist))>1.8);
    const controller = {handedness:side,grip:new Group(),source:{gamepad:{buttons:[{value:0},{value:0}]}}};
    controller.grip.position.set(eye.x + (side==='left'?-.3:.3),1.35,eye.z-.35);
    frame(controller);
    const tip = glove.root.getObjectByName('index-finger-tip'), pinky = glove.root.getObjectByName('pinky-finger-tip');
    const open = position(tip), openPinky = position(pinky);
    controller.source.gamepad.buttons[0].value=1;
    frame(controller);
    assert.ok(open.distanceTo(position(tip))>.045);
    near(position(pinky),openPinky);
    controller.source.gamepad.buttons[1].value=1;
    frame(controller);
    assert.ok(openPinky.distanceTo(position(pinky))>.035);
    frame(null);
    assert.ok(position(rig.sockets.left).distanceTo(position(rig.sockets.right))>.4);
    // A missing replacement keeps that side's baked glove, including in preview.
    const body=rig.root.getObjectByProperty('isSkinnedMesh',true);
    rig.update({...pose,preview:true,gloves:{}});
    const original=body.geometry.index.count;
    rig.update({...pose,preview:true});
    assert.ok(body.geometry.index.count < original);
    rig.dispose();
  });
}

test('handedness and live wrist visibility decide the pose independently of input slot order', () => {
  const left = {handedness:'left', source:{hand:{}}, handSpace:{visible:true,joints:{wrist:{visible:true}}}};
  const controller = {handedness:'left',source:{},grip:new Group()};
  const right = {...controller,handedness:'right'};
  assert.equal(availableHand([right,left,controller], 'left'),left);
  assert.equal(availableHand([left,right], 'right'),right);
  left.handSpace.joints.wrist.visible=false;
  assert.equal(availableHand([left,controller], 'left'),controller);
  assert.equal(availableHand([left,right], 'left'),null);
  assert.equal(availableHand([], 'right'),null);
});

test('middle pinch grabs once, loss cancels, ring pinch toggles once, and index selects independently', () => {
  const handSpace=new Group(), controller=new Group();
  const joints=handSpace.joints={};
  for(const name of ['wrist','thumb-tip','index-finger-tip','middle-finger-tip','ring-finger-tip']) joints[name]=new Group();
  const middle=joints['middle-finger-tip'],ring=joints['ring-finger-tip'],index=joints['index-finger-tip'];
  for(const joint of [middle,ring,index])joint.position.x=.07;
  const events=[], item={handSpace,controller,source:{hand:{}}};
  const gestures=createHandGestures(item,()=>events.push('menu'));
  for(const type of ['squeezestart','squeezeend'])controller.addEventListener(type,e=>events.push(e.lost?'lost':e.type));
  gestures.update();middle.position.x=.012;gestures.update();gestures.update();
  middle.position.x=.026;gestures.update();assert.deepEqual(events,['squeezestart']);
  joints.wrist.visible=false;gestures.update();joints.wrist.visible=true;gestures.update();
  assert.deepEqual(events,['squeezestart','lost']);
  middle.position.x=.07;gestures.update();ring.position.x=.01;gestures.update();gestures.update();
  ring.position.x=.07;gestures.update();gestures.update();index.position.x=.01;middle.position.x=.012;gestures.update();
  assert.deepEqual(events,['squeezestart','lost','menu']);
  index.position.x=.07;gestures.update();middle.position.x=.07;gestures.update();gestures.reset();
  assert.deepEqual(events.slice(-2),['squeezestart','squeezeend']);
});
