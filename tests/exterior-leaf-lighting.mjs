import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, ShaderLib } from 'three';
import { finishExteriorFoliage } from '../src/lib/crystal-palace/exterior-leaf-material.js';
import { makeFernBankSpecimen } from '../src/lib/crystal-palace/exterior-hillside-botany.js';
import { juvenilePalm, makePalmMaterial, PALM_SPECIMENS } from '../src/lib/crystal-palace/exterior-palms.js';

test('the shared cuticle map describes thick veins and translucent margins', () => {
  const fern = new Mesh(makeFernBankSpecimen(1, true), new MeshLambertMaterial());
  finishExteriorFoliage(fern);
  const {width, height, data} = fern.material.map.image;
  function average(x0, x1, y0, y1) {
    const rgba = [0, 0, 0, 0];
    for (let y = y0; y < y1; ++y) for (let x = x0; x < x1; ++x) {
      for (let c = 0; c < 4; ++c) rgba[c] += data[4 * (width * y + x) + c];
    }
    return rgba.map(v => v / ((x1-x0) * (y1-y0) * 255));
  }
  const rib = average(width / 2 - 1, width / 2 + 1, 0, height);
  const margin = average(0, width / 16, 0, height);
  const base = average(0, width, 0, height / 8);
  const tip = average(0, width, height * 7 / 8, height);
  assert.ok(rib[3] > margin[3] + .5, 'midrib relief');
  assert.ok(rib[1] > margin[1], 'midrib roughness');
  assert.ok(rib[2] < margin[2] / 2, 'denser tissue attenuates backlighting');
  assert.ok(tip[0] > base[0] && tip[2] > base[2], 'brighter tips pass more light');
});

test('all leaf batches receive cached shadows and share relief with no extra sampler or shadow pass', () => {
  const garden = new Group();
  const lambert = new MeshLambertMaterial();
  const standard = new MeshStandardMaterial();
  const palm = makePalmMaterial();
  garden.add(new Mesh(makeFernBankSpecimen(0, true), lambert),
    new Mesh(makeFernBankSpecimen(2, true), lambert),
    new Mesh(makeFernBankSpecimen(3, true), standard),
    new Mesh(juvenilePalm(PALM_SPECIMENS[1], true), palm));
  finishExteriorFoliage(garden);
  for (const mesh of garden.children) {
    assert.equal(mesh.receiveShadow, true);
    assert.equal(mesh.castShadow, false);
    assert.equal(mesh.material.map, lambert.map);
    const shader = {...(mesh.material === standard ? ShaderLib.standard : ShaderLib.lambert)};
    mesh.material.onBeforeCompile(shader);
    const fs = shader.fragmentShader;
    assert.equal(fs.match(/texture2D\(map,/g)?.length, 1);
    assert.match(fs, /normal - lamina \* ridgeSlope/);
    assert.match(fs, /reflectedLight\.indirectDiffuse \+= lamina/);
    assert.equal(fs.match(/getHemisphereLightIrradiance\( hemisphereLights\[ i \], -geometryNormal/g)?.length, 1);
    if (mesh.material === palm) assert.doesNotMatch(fs, /forwardScatter/);
    else assert.match(fs, /leafTransmission \* backLight .* forwardScatter/);
  }
});

test('palm bark reuses forest timber and leaves the crownshaft and fronds separate',()=>{
  const forest = new Group(), bark = new MeshStandardMaterial({name:'Weathered banyan cortex and fluted bark'});
  bark.map={name:'bark'}; bark.normalMap={name:'normal'};
  forest.add(new Mesh(undefined,bark));
  const palm=new Mesh(juvenilePalm(PALM_SPECIMENS[3],true),makePalmMaterial());
  finishExteriorFoliage(palm,forest);
  const shader={...ShaderLib.lambert,uniforms:{}};
  palm.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.palmBark.value,bark.map);
  assert.ok(palm.material.map.isDataTexture);
  assert.match(shader.fragmentShader,/if \(lamina < .001\)/);
  assert.match(shader.fragmentShader,/vPalmScatter \* saturate/);
});
