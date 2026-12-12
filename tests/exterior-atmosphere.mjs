import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Scene, ShaderLib,
} from 'three';
import {createPalaceDaylight} from '../src/lib/crystal-palace/palace-daylight.js';

function compile(material, library) {
  const {vertexShader,fragmentShader}=ShaderLib[library];
  const shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('garden air composes once with existing finishes, leaving instruments and unlit UI alone',()=>{
  const scene=new Scene(), renderer={shadowMap:{}};
  const light=createPalaceDaylight({scene,renderer,detailed:true});
  const wood=new MeshStandardMaterial(), leaf=new MeshLambertMaterial();
  const card=new MeshBasicMaterial(), badge=new MeshBasicMaterial({fog:false});
  let invoked=0;
  wood.onBeforeCompile=function(shader){
    assert.equal(this,wood);
    invoked++;
    shader.uniforms.relief={value:42};
  };
  const garden=new Group(), lab=new Mesh();
  garden.add(new Mesh(undefined,[wood,card]),new Mesh(undefined,wood),new Mesh(undefined,leaf),
    new Mesh(undefined,badge));
  const original=wood.customProgramCacheKey();
  light.prepareExterior(garden,undefined,garden);
  const bark=compile(wood,'standard');
  assert.equal(invoked,1);
  assert.equal(bark.uniforms.relief.value,42);
  assert.equal(wood.customProgramCacheKey(),original+'|forest-air');
  for (const shader of [bark,compile(leaf,'lambert'),compile(card,'basic')]) {
    assert.equal(shader.uniforms.gardenMist,bark.uniforms.gardenMist);
    assert.ok(shader.vertexShader.includes('vec4(mvPosition.xyz, 0.) * viewMatrix'));
    assert.match(shader.fragmentShader,/mix\(outgoingLight, airLight, vForestAir.x\)/);
    assert.equal(shader.fragmentShader.split('vForestAir.y').length,2);
  }
  for(const m of [lab.material,badge]) assert.equal(compile(m,'basic').uniforms.gardenMist,undefined);
  light.dispose();
});

test('weather, sun and night update a shared mist field without shader churn or shadow refreshes',()=>{
  const renderer={shadowMap:{}}, light=createPalaceDaylight({scene:new Scene(),renderer,detailed:true});
  const tree=new Mesh();
  light.prepareExterior(tree);
  const {gardenMist,gardenSun}=compile(tree.material,'basic').uniforms;
  const version=tree.material.version;
  light.update(12,0,0);
  const noon=gardenMist.value.clone();
  assert.ok(gardenSun.value.y>0 && gardenSun.value.w>0);
  renderer.shadowMap.needsUpdate=false;
  light.update(12,1,0);
  const rain=gardenMist.value.clone();
  assert.ok(rain.w>noon.w);
  assert.equal(gardenSun.value.w,0);
  assert.equal(renderer.shadowMap.needsUpdate,false);
  light.update(12,1,.9);
  assert.ok(gardenMist.value.z>rain.z);
  assert.equal(gardenMist.value.w,rain.w);
  light.update(18,0,0);
  assert.ok(gardenMist.value.w>noon.w);
  light.update(0,0,0);
  assert.equal(gardenSun.value.w,0);
  assert.ok(gardenMist.value.y<noon.y*.1);
  assert.equal(tree.material.version,version);
  light.dispose();
});
