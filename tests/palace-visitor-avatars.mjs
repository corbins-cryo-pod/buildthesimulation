import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAvatarRig} from '../src/lib/crystal-palace/avatar-rig.js';
import {avatarChoice,createPalaceAvatar} from '../src/lib/crystal-palace/palace-avatar.js';

test('new visitors wear Male and a saved No avatar choice is respected', () => {
  assert.equal(avatarChoice(null),'male');
  assert.equal(avatarChoice('unknown'),'male');
  assert.equal(avatarChoice('none'),'none');
  assert.equal(avatarChoice('female'),'female');
});

test('a menu selection loads the avatar even before the next rendered frame', async t => {
  const fileRequest=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}));
  const avatar=createPalaceAvatar({scene:new THREE.Scene(),base:'https://example.test/models/',disposeModel(){},onChange(){}});
  avatar.select('none');
  avatar.prepare();
  assert.equal(fileRequest.mock.callCount(),0);
  avatar.select('male');
  assert.equal(fileRequest.mock.callCount(),1);
  assert.equal(fileRequest.mock.calls[0].arguments[0].pathname,'/models/avatars/male.glb');
  avatar.dispose();
});

for (const model of ['male', 'female']) {
  test(`wear the ${model} avatar, reach tracked grips, and restore the full body for preview`, async t => {
    const shim=(name,value)=>{
      const old=Object.getOwnPropertyDescriptor(globalThis,name);
      Object.defineProperty(globalThis,name,{value,configurable:true});
      t.after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
    };
    shim('self',globalThis);
    shim('createImageBitmap',async()=>({width:1,height:1,close(){}}));
    if (!globalThis.ProgressEvent) shim('ProgressEvent',class {constructor(type,init){ Object.assign(this,init);this.type=type; }});
    const bytes=await readFile(new URL(`../public/models/crystal-palace-vr/avatars/${model}.glb`,import.meta.url));
    const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    assert.equal(gltf.animations.length,2);
    const rig=createAvatarRig(gltf);
    const bones=new Map();let mesh;
    rig.root.traverse(n=>{if(n.isBone)bones.set(n.name.toLowerCase().replace(/^mixamorig[:_]?/,''),n);if(n.isSkinnedMesh)mesh=n;});
    const fullGeometry=mesh.geometry,eye=new THREE.Vector3(0,1.63,0),forward=new THREE.Vector3(0,0,-1);
    const grips={left:new THREE.Group(),right:new THREE.Group()};
    grips.left.position.set(-.27,1.27,-.29);grips.right.position.set(.28,1.24,-.26);
    const pose={eye,forward,eyeHeight:1.63,floorY:0,preview:false,grips,dt:1/72};
    rig.update(pose);
    assert.ok(mesh.geometry.index.count<fullGeometry.index.count);
    const map = new THREE.Group(), miniature = rig.createProjection(new THREE.MeshBasicMaterial());
    map.position.set(-.4,1.2,-.7); map.rotation.y=.31; map.scale.setScalar(.017);
    map.add(miniature); map.updateMatrixWorld(true);
    const skin = miniature.children[0];
    assert.equal(skin.geometry,fullGeometry);
    assert.equal(skin.skeleton,mesh.skeleton);
    for (const i of [0,10,600]) {
      const worldVertex=mesh.localToWorld(mesh.getVertexPosition(i,new THREE.Vector3()));
      const projected=skin.localToWorld(skin.getVertexPosition(i,new THREE.Vector3()));
      assert.ok(map.localToWorld(worldVertex).distanceTo(projected)<1e-6);
    }
    for (const side of ['left','right']) {
      const actual=bones.get(side+'hand').getWorldPosition(new THREE.Vector3());
      assert.ok(actual.distanceTo(grips[side].position)<.003,side+' wrist missed its grip: '+actual.toArray());
    }
    const base=rig.root.position.clone();eye.x+=3;eye.z+=4;rig.update(pose);
    assert.ok(rig.root.position.clone().sub(base).distanceTo(new THREE.Vector3(3,0,4))<.00001);
    grips.left.visible=false;grips.right.visible=false;rig.update(pose);
    rig.update({...pose,preview:true});
    assert.equal(mesh.geometry,fullGeometry);
    assert.ok(rig.root.position.z<eye.z-2);
    rig.dispose();
  });
}
