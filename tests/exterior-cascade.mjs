import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group, Mesh, MeshStandardMaterial, ShaderLib, Texture } from 'three';
import { finishCascade } from '../src/lib/crystal-palace/exterior-cascade.js';

function fixture() {
  const forest=new Group();
  function add(name,map=null) {
    const material=new MeshStandardMaterial({name,map});
    forest.add(new Mesh(undefined,material));
    return material;
  }
  const water=add('Cascade film, foam, and pool eddies'), bed=add('Wet split basalt and moss-contact rock',new Texture());
  const soil=add('Wrapped ridge soil and forest floor',new Texture()), other=add('Forest water');
  return {forest,water,bed,soil,other};
}

function compile(material) {
  const shader={...ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader,{});
  return shader;
}

test('cascade treatment shares the supplied mineral plate and preserves the terrain and water batches',()=>{
  const {forest,water,bed,soil,other}=fixture();
  const shapes=forest.children.map(child=>child.geometry);
  finishCascade(forest);
  const shader=compile(water), map=shader.uniforms.streamFoam.value;
  const versions=forest.children.map(child=>child.material.version);
  finishCascade(forest);
  assert.deepEqual(forest.children.map(child=>child.geometry),shapes);
  assert.deepEqual(forest.children.map(child=>child.material.version),versions);
  assert.equal(compile(soil).uniforms.bedrockPlate.value,bed.map);
  assert.match(compile(bed).fragmentShader,/vec3 stone = texture2D/);
  assert.equal(compile(other).uniforms.streamFoam,undefined);
  assert.equal(map.image.data.byteLength,65536);
  assert.ok(map.generateMipmaps);
  assert.equal(compile(water).uniforms.streamFoam.value,map);
  let disposals=0;
  map.addEventListener('dispose',()=>disposals++);
  water.dispose();
  assert.equal(disposals,1);
});

test('animated flow shares one render-frame phase and honours reduced motion without an animation loop',()=>{
  const {forest,water}=fixture();
  const media={matches:true};
  const old=globalThis.matchMedia;
  try{
    globalThis.matchMedia=()=>media;
    finishCascade(forest);
    const phase=compile(water).uniforms.streamTime,renderer={info:{render:{frame:1}}};
    water.onBeforeRender(renderer);
    assert.equal(phase.value,0);
    media.matches=false;
    renderer.info.render.frame++;
    water.onBeforeRender(renderer);
    const first=phase.value;
    assert.ok(first>0);
    water.onBeforeRender(renderer);
    assert.equal(phase.value,first);
    media.matches=true;
    renderer.info.render.frame++;
    water.onBeforeRender(renderer);
    assert.equal(phase.value,first);
    water.dispose();
  }finally{
    if(old===undefined)delete globalThis.matchMedia;
    else globalThis.matchMedia=old;
  }
});
