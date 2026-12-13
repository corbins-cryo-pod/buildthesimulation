import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { unpackPalaceForest } from '../scripts/unpack-palace-forest.mjs';
import test from 'node:test';
import { Mesh, MeshStandardMaterial, ShaderLib, Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { finishExteriorFoliage, finishForestTimber } from '../src/lib/crystal-palace/exterior-leaf-material.js';
import { createExteriorPalms, juvenilePalm, PALM_SPECIMENS } from '../src/lib/crystal-palace/exterior-palms.js';

function compile(material) {
  const program = material.isMeshStandardMaterial ? ShaderLib.standard : ShaderLib.lambert;
  const shader = {...program, uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('the detailed survey shades its foreground trunks without extra samplers', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({name:'geometry-only', loadTexture:async () => new Texture()}));
  // CI runs before Astro assembles the checksum-pinned forest.
  await unpackPalaceForest(new URL('../', import.meta.url), new URL('../public/', import.meta.url));
  const bytes = await readFile(new URL('../public/models/crystal-palace-vr/forest-detail.glb', import.meta.url));
  const {scene} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const original = new Map();
  scene.traverse(({material}) => {
    if (material) original.set(material, {map:material.map, normal:material.normalMap, hook:material.onBeforeCompile});
  });
  const bark = finishForestTimber(scene);
  assert.ok(bark.map && bark.normalMap);
  const hook = bark.onBeforeCompile;
  assert.equal(finishForestTimber(scene),bark);
  assert.equal(bark.onBeforeCompile,hook);
  for (const [mat, before] of original) {
    assert.equal(mat.map,before.map);
    assert.equal(mat.normalMap,before.normal);
    if (mat.name !== 'Weathered banyan cortex and fluted bark') {
      assert.equal(mat.onBeforeCompile,before.hook);
      continue;
    }
    const {fragmentShader,uniforms} = compile(mat);
    assert.match(fragmentShader, /float moss = smoothstep/);
    assert.equal(fragmentShader.match(/float barkHeight/g)?.length,1);
    assert.deepEqual(uniforms,{});
    assert.match(fragmentShader, /#include <normal_fragment_maps>/);
  }
});

test('missing survey plates leave the existing wood finish intact', () => {
  const mat = new MeshStandardMaterial({name:'Forest timber, lianas and moss'});
  const hook = mat.onBeforeCompile;
  assert.equal(finishForestTimber(new Mesh(undefined,mat)),undefined);
  assert.equal(mat.onBeforeCompile,hook);
});

test('palm scars follow the modeled ring pairs on mature and juvenile stems', () => {
  const palms = createExteriorPalms({sampleGround:()=>0,detailed:true});
  const bark = new MeshStandardMaterial({name:'Weathered banyan cortex and fluted bark',
    map:new Texture(),normalMap:new Texture()});
  finishExteriorFoliage(palms,new Mesh(undefined,bark));
  const {vertexShader,fragmentShader} = compile(palms.children[0].material);
  assert.match(vertexShader,/instanceMatrix \* woodPoint/);
  assert.match(fragmentShader,/vMapUv.x \* 255\./);
  function ringPair(geometry, sides, start) {
    const uv = geometry.attributes.uv;
    for (let i=0;i<3*sides;i++) {
      const vertex = start+i;
      assert.equal(uv.getY(vertex),0);
      assert.equal(Math.round(255*uv.getX(vertex)),i<sides ? 1 : 2);
    }
  }
  for (const {batchIndex,indexStart} of palms.userData.specimens) {
    const {geometry} = palms.children[batchIndex];
    ringPair(geometry,10,geometry.index.getX(indexStart));
  }
  for (const species of PALM_SPECIMENS) ringPair(juvenilePalm(species,true),7,0);
});
