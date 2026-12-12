import assert from 'node:assert/strict';
import test from 'node:test';
import { LinearFilter, Mesh, MeshStandardMaterial, Scene, ShaderLib } from 'three';
import { createPalaceIrradiance } from '../src/lib/crystal-palace/palace-irradiance.js';
import { createPalaceLamps } from '../src/lib/crystal-palace/palace-lamps.js';

test('the Cycles fields preserve distinct lighting at the cleanroom, floor and dome', () => {
  const volume = createPalaceIrradiance();
  const texture = volume.uniforms.palaceBounceField.value;
  const { data, width, height, depth } = texture.image;
  assert.equal(width, depth * 2);
  assert.equal(data.length, width * height * depth * 4);
  assert.equal(texture.minFilter, LinearFilter);
  assert.equal(texture.magFilter, LinearFilter);
  function site(x, layer, z, lamps = false) {
    const ix = Math.floor(x + depth / 2) + (lamps ? depth : 0);
    const iz = Math.floor(z + depth / 2);
    const offset = 4 * (ix + width * (layer + height * iz));
    return data.subarray(offset, offset + 4);
  }
  const clean = site(-5, 1, -5);
  const atrium = site(0, 1, 0);
  assert.ok(clean[1] > atrium[1], 'pale service floor returns more neutral light than timber');
  assert.ok(atrium[0] > atrium[2], 'the parquet bounces warm light');
  assert.ok(atrium[3] < 128, 'more indirect light comes from below near the floor');
  assert.ok(site(-5, 1, -5, true)[0] > site(0, 1, 0, true)[0], 'the clerestory has a distinct lamp field');
  assert.notDeepEqual(site(0, height - 1, 0), atrium);
  volume.dispose();
});

test('weather and lamp changes share one world-space field across independently moving meshes', () => {
  const scene = new Scene();
  const lamps = createPalaceLamps(scene);
  const shaders = [];
  for (let i = 0; i < 2; ++i) {
    const surface = new MeshStandardMaterial();
    const mesh = new Mesh(undefined, surface);
    lamps.prepare(mesh);
    lamps.prepare(mesh);
    const shader = { ...ShaderLib.standard, uniforms: {} };
    surface.onBeforeCompile(shader, {});
    assert.equal(shader.fragmentShader.match(/uniform highp sampler3D palaceBounceField;/g)?.length, 1);
    assert.match(shader.fragmentShader, /palaceBounce\(vPalaceLampPosition,palaceNormalWS.y,palaceLampLevel\)/);
    assert.match(shader.vertexShader, /modelMatrix\*lampPosition/);
    shaders.push(shader.uniforms);
    mesh.geometry.dispose();
    surface.dispose();
  }
  const [a, b] = shaders;
  const texture = a.palaceBounceField.value;
  const version = texture.version;
  assert.equal(b.palaceBounceField.value, texture);
  lamps.setDaylight(1, 0);
  const clear = a.palaceSkyBounce.value.clone();
  lamps.setDaylight(1, .95);
  const cloudy = b.palaceSkyBounce.value;
  assert.ok(cloudy.length() < clear.length() && cloudy.x < cloudy.z);
  lamps.setDaylight(0, 0);
  lamps.setLevel(.75);
  assert.equal(a.palaceSkyBounce.value.length(), 0);
  assert.equal(b.palaceLampLevel.value, .75);
  lamps.setLevel(0);
  assert.equal(a.palaceLampLevel.value, 0);
  assert.equal(texture.version, version, 'weather must not upload new texture data');
  let releases = 0;
  texture.addEventListener('dispose', () => { releases++; });
  lamps.dispose();
  assert.equal(releases, 1);
});
