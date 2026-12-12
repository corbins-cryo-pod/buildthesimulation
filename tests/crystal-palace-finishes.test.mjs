import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BoxGeometry, Group, Mesh, MeshStandardMaterial, RepeatWrapping, ShaderLib, Texture
} from 'three';
import { createPalaceFinishes } from '../src/lib/crystal-palace/palace-finishes.js';
import { createIronworkFinish } from '../src/lib/crystal-palace/palace-ironwork.js';
import { applyFloorLighting } from '../src/lib/crystal-palace/floor-lighting.js';
import { applyPalaceParquet } from '../src/lib/crystal-palace/palace-parquet.js';
import { galleryY } from '../src/lib/crystal-palace/atrium-gallery.js';

function compile(material) {
  const shader = {...ShaderLib.standard, uniforms:{}};
  material.onBeforeCompile(shader, {});
  return shader;
}

test('finish tiles are shared, mipmapped and released by their last owner', () => {
  const a = createPalaceFinishes(), b = createPalaceFinishes();
  const steel = new MeshStandardMaterial(), brass = new MeshStandardMaterial();
  const iron = new MeshStandardMaterial();
  a.apply(steel, 'steel');
  b.apply(brass, 'brass');
  b.apply(iron, 'iron');
  const satin = compile(steel).uniforms.palaceFinish.value;
  const casting = compile(iron).uniforms.palaceFinish.value;
  assert.equal(compile(brass).uniforms.palaceFinish.value, satin);
  assert.notEqual(casting, satin);
  assert.equal(steel.customProgramCacheKey(), brass.customProgramCacheKey());
  assert.notDeepEqual(compile(steel).uniforms.finishProfile.value, compile(brass).uniforms.finishProfile.value);
  let released = 0;
  for (const texture of [satin, casting]) {
    assert.equal(texture.wrapS, RepeatWrapping);
    assert.equal(texture.wrapT, RepeatWrapping);
    assert.ok(texture.generateMipmaps);
    assert.equal(texture.image.data.byteLength, 256 * 256 * 4);
    for (let channel = 0; channel < 4; ++channel) {
      const samples = texture.image.data.filter((_,i) => i % 4 === channel);
      assert.ok(new Set(samples).size > 48);
    }
    texture.addEventListener('dispose', () => released++);
  }
  a.dispose();
  a.dispose();
  assert.equal(released, 0);
  b.dispose();
  assert.equal(released, 2);
});

test('materials retain their existing artwork, shader hooks and transform handling', () => {
  const finishes = createPalaceFinishes();
  const map = new Texture(), surface = new MeshStandardMaterial({map, color:0x425647});
  surface.onBeforeCompile = shader => {shader.uniforms.existing = {value:12};};
  finishes.apply(surface, 'enamel');
  const version = surface.version;
  finishes.apply(surface, 'enamel');
  assert.equal(surface.version, version);
  const shader = compile(surface);
  assert.equal(shader.uniforms.existing.value, 12);
  assert.equal(surface.map, map);
  assert.equal(surface.color.getHex(), 0x425647);
  assert.match(shader.vertexShader, /finishTransform \* instanceMatrix/);
  assert.match(shader.vertexShader, /finishTransform \* batchingMatrix/);
  assert.match(shader.fragmentShader, /normal = normalize\(normal \+ finishGradient/);
  assert.equal(shader.fragmentShader.match(/uniform sampler2D palaceFinish/g).length, 1);
  finishes.dispose();
});

test('cleanroom coating, gallery walking surface and stair relief stay separate', () => {
  const root = new Group(), contact = new Texture(), wood = new Texture();
  const add = (name, label='') => {
    const object = new Mesh(new BoxGeometry(), new MeshStandardMaterial({name}));
    object.name = label;
    root.add(object);
    return object.material;
  };
  const lab = add('Ground & lab • solid');
  const deck = add('Atrium gallery walking surface');
  const tread = add('', 'Atrium gallery · tread');
  const glass = add('Enclosure | low-iron partition glass');
  const setFinish = createIronworkFinish(root);
  applyFloorLighting(root, contact);
  assert.equal(applyPalaceParquet(root, wood), 1);
  const cleanroom = compile(lab), parquet = compile(deck);
  assert.equal(cleanroom.uniforms.floorContact.value, contact);
  assert.match(cleanroom.fragmentShader, /abs\(vFinishPosition.y\) < 0.005/);
  assert.equal(cleanroom.uniforms.palaceParquet, undefined);
  assert.equal(parquet.uniforms.parquetLevel.value, galleryY);
  assert.equal(parquet.uniforms.palaceParquet.value, wood);
  assert.match(parquet.fragmentShader, /textureGrad\(palaceParquet/);
  for (const surface of [tread, glass]) {
    assert.equal(compile(surface).uniforms.palaceFinish, undefined);
    assert.equal(compile(surface).uniforms.palaceParquet, undefined);
  }
  setFinish.dispose();
  wood.dispose();
});
