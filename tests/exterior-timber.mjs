import assert from 'node:assert/strict';
import test from 'node:test';
import { RepeatWrapping, ShaderLib } from 'three';
import { createExteriorWalk } from '../src/lib/crystal-palace/exterior-walk.js';
import { boardwalkTimber } from '../src/lib/crystal-palace/boardwalk-timber.js';

test('oiled decking receives shade in the original batch and shares one packed grain sample',()=>{
  const {group}=createExteriorWalk({sampleGround:()=>-.12});
  assert.equal(group.children.length,1);
  const [deck]=group.children;
  assert.equal(deck.receiveShadow,true);
  assert.equal(deck.castShadow,false);
  const material=deck.material, texture=material.normalMap;
  assert.ok(material.isMeshStandardMaterial && material.vertexColors);
  assert.equal(material.metalness,0);
  assert.equal(texture.wrapS,RepeatWrapping);
  assert.equal(texture.wrapT,RepeatWrapping);
  assert.ok(texture.generateMipmaps);
  assert.equal(texture.image.data.byteLength,256*1024);
  assert.deepEqual(texture.image.data,boardwalkTimber().image.data);
  let dry=0,damp=255;
  for(let i=3;i<texture.image.data.length;i+=4){
    dry=Math.max(dry,texture.image.data[i]);
    damp=Math.min(damp,texture.image.data[i]);
  }
  assert.ok(damp>70 && dry<230 && dry-damp>65,'damp glints vary across a satin finish');
  const shader={...ShaderLib.standard};
  material.onBeforeCompile(shader,{});
  assert.equal(shader.fragmentShader.match(/texture2D\(normalMap/g)?.length,1);
  assert.doesNotMatch(shader.fragmentShader,/#include <normal_fragment_maps>/);
  assert.match(shader.fragmentShader,/roughnessFactor.*timber\.a/);
});
