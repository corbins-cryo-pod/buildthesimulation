import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  Group, Mesh, MeshStandardMaterial, RepeatWrapping, ShaderLib, Texture
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createExteriorEscarpment } from '../src/lib/crystal-palace/exterior-escarpment.js';
import { finishForestSoil } from '../src/lib/crystal-palace/exterior-soil.js';
import { createExteriorTerrain } from '../src/lib/crystal-palace/exterior-terrain.js';

function compile(material) {
  const shader = {...ShaderLib.standard, uniforms:{}};
  material.onBeforeCompile(shader,{});
  return shader;
}

test('shared loam shading retains the survey, foundation, waterfall and separate rock batches',async () => {
  const source = Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i =>
    readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url)))));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({name:'soil-geometry-only',loadTexture:async () => new Texture()}));
  const {scene:forest} = await loader.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'');
  const {sampleGround} = createExteriorTerrain(forest,{detailed:true});
  const garden = createExteriorEscarpment({forest,sampleGround,detailed:true});
  const [loam,rock] = garden.children[0].material;
  const [soil,water,basalt] = [/Wrapped ridge soil/,/Cascade film/,/Wet split basalt/].map(pattern => {
    let mesh;
    forest.traverse(o => { if (pattern.test(o.material?.name)) mesh = o; });
    return mesh;
  });
  const {map} = soil.material, positions = soil.geometry.attributes.position.array.slice();
  const original = [rock,water.material,basalt.material].map(m => m.onBeforeCompile);
  const before = [forest.children.length,garden.children.length];
  finishForestSoil(forest,garden);
  const shader = compile(soil.material), texture = shader.uniforms.soilRelief.value;
  assert.equal(shader.uniforms.bedrockPlate.value,basalt.material.map);
  assert.match(shader.fragmentShader,/vGardenSoil/);
  assert.match(shader.fragmentShader,/texture2D\(soilRelief/);
  assert.equal(compile(loam).uniforms.soilRelief.value,texture);
  assert.equal(soil.material.map,map);
  assert.equal(loam.map,map);
  assert.deepEqual(soil.geometry.attributes.position.array,positions);
  assert.deepEqual([forest.children.length,garden.children.length],before);
  assert.deepEqual([rock,water.material,basalt.material].map(m => m.onBeforeCompile),original);
  const version = soil.material.version;
  finishForestSoil(forest,garden);
  assert.equal(soil.material.version,version);
  assert.equal(compile(soil.material).uniforms.soilRelief.value,texture);
  let disposals = 0;
  texture.addEventListener('dispose',() => disposals++);
  soil.material.dispose();
  soil.material.dispose();
  assert.equal(disposals,0);
  loam.dispose();
  assert.equal(disposals,1);
});

test('soil detail is repeatable, mipmapped and bounded to one 256 KiB source texture',() => {
  function sample() {
    const soil = new MeshStandardMaterial({name:'Wrapped ridge soil and forest floor'});
    const forest = new Group().add(new Mesh(undefined,soil));
    finishForestSoil(forest);
    return compile(soil).uniforms.soilRelief.value;
  }
  const a = sample(), b = sample();
  assert.deepEqual(a.image.data,b.image.data);
  assert.equal(a.image.data.byteLength,256*1024);
  assert.equal(a.wrapS,RepeatWrapping);
  assert.equal(a.wrapT,RepeatWrapping);
  assert.ok(a.generateMipmaps);
  for (let channel=0; channel<4; channel++) {
    let min=255,max=0,sum=0;
    const {data} = a.image;
    for (let i=channel; i<data.length; i+=4) {
      min = Math.min(min,data[i]);
      max = Math.max(max,data[i]);
      sum += data[i];
    }
    assert.ok(max-min > 150);
    assert.ok(Math.abs(sum/(data.length/4)-128)<18,'no large directional bias or net darkening');
  }
});
