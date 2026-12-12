import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, ShaderLib, Texture,
} from 'three';
import { finishExteriorFoliage } from '../src/lib/crystal-palace/exterior-leaf-material.js';
import { createExteriorCanopy } from '../src/lib/crystal-palace/exterior-canopy.js';
import { makeHabitatSpecimen, habitatNames } from '../src/lib/crystal-palace/exterior-habitats.js';
import { makeFernBankSpecimen, fernBankNames } from '../src/lib/crystal-palace/exterior-hillside-botany.js';
import { banana, cycad } from '../src/lib/crystal-palace/exterior-midstory.js';
import { juvenilePalm, makePalmMaterial, PALM_SPECIMENS } from '../src/lib/crystal-palace/exterior-palms.js';
import { makeUnderstorySpecimen, understoryNames } from '../src/lib/crystal-palace/exterior-understory.js';

function fragment(material) {
  const shader = { ...(material.isMeshLambertMaterial ? ShaderLib.lambert : ShaderLib.standard) };
  material.onBeforeCompile(shader);
  return shader.fragmentShader;
}

test('all 23 garden forms separate blades from stems and share a single mipmapped surface', () => {
  const garden = new Group(), palm = makePalmMaterial(), foliage = new MeshLambertMaterial();
  const add = geometry => garden.add(new Mesh(geometry,foliage));
  for (const [names, make] of [[fernBankNames,makeFernBankSpecimen],
    [habitatNames,makeHabitatSpecimen],[understoryNames,makeUnderstorySpecimen]]) {
    names.forEach((_,i) => add(make(i,true)));
  }
  add(banana(true));
  add(cycad(true));
  for (const p of PALM_SPECIMENS) garden.add(new Mesh(juvenilePalm(p,true),palm));
  assert.equal(garden.children.length,23);
  finishExteriorFoliage(garden);
  const map = palm.map;
  assert.ok(map.isDataTexture && map.generateMipmaps);
  assert.equal(map.image.data.byteLength,128 * 256 * 4);
  assert.strictEqual(foliage.map,map);
  let rosettes = 0;
  for (const {geometry,material} of garden.children) {
    const {uv,position} = geometry.attributes;
    assert.ok(uv.normalized && uv.array instanceof Uint8Array && uv.count === position.count);
    assert.equal(material.transparent,false);
    let blades=0, stems=0;
    const idx = geometry.index.array;
    for (let i=0; i<idx.length; i+=3) {
      const leaf = uv.getY(idx[i]) > 0;
      assert.equal(uv.getY(idx[i+1])>0,leaf);
      assert.equal(uv.getY(idx[i+2])>0,leaf);
      if (leaf) blades++; else stems++;
    }
    assert.ok(blades);
    if (!stems) rosettes++;
  }
  assert.equal(rosettes,2); // Bird’s-nest fern and tank bromeliad have no exposed stems.
  assert.match(fragment(palm),/vPalmScatter \* saturate/);
  assert.doesNotMatch(fragment(palm),/leafTransmission/);
  assert.match(fragment(foliage),/leafTransmission \* backLight/);
  assert.match(fragment(foliage),/waxiness = lamina/);
  finishExteriorFoliage(garden);
  assert.strictEqual(palm.map,map);
});

test('PBR crowns use mapped roughness while imported pigments keep their authored textures', () => {
  const crown = createExteriorCanopy({ sampleHeight: () => 2 });
  const forest = new Group();
  const existing = new Texture();
  const imported = new MeshStandardMaterial({ name:'Leaf-cuticle and vein network', map:existing });
  const wood = new MeshStandardMaterial({ name:'Forest timber, lianas and moss' });
  forest.add(new Mesh(undefined,imported),new Mesh(undefined,wood));
  finishExteriorFoliage(crown,forest);
  assert.equal(crown.children[0].material.map,null);
  assert.match(fragment(crown.children[1].material),/roughnessFactor = mix\(roughnessFactor, blade.g/);
  assert.match(fragment(imported),/leafTransmission \* backLight/);
  assert.match(fragment(imported),/diffuseColor.g - max/);
  assert.strictEqual(imported.map,existing);
  assert.doesNotMatch(fragment(wood),/leafTransmission/);
});
