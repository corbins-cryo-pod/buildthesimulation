import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  Mesh, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, Scene, ShaderLib, Texture,
} from 'three';
import { createPalaceLamps } from '../src/lib/crystal-palace/palace-lamps.js';
import { decodePalaceProbes } from '../src/lib/crystal-palace/palace-probes.js';

test('the reflection asset holds four distinct mipmapped Cycles views with the sky above the benches', async () => {
  const file = await readFile(new URL('../src/assets/palace-probes.hdr', import.meta.url));
  const texture = decodePalaceProbes(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const { width, height, depth, data } = texture.image;
  assert.equal(texture.isDataArrayTexture, true);
  assert.deepEqual([width, height, depth], [256, 128, 4]);
  assert.equal(texture.wrapS, RepeatWrapping);
  assert.equal(texture.generateMipmaps, true);
  const size = width * height * 4, sums = new Set();
  for (let i = 0; i < depth; i++) {
    const pixels = data.subarray(i * size, (i + 1) * size);
    const blue = (start, end) => pixels.subarray(start, end)
      .reduce((sum, value, index) => sum + (index % 4 === 2 ? value : 0), 0);
    const top = blue(0, size / 2), floor = blue(size / 2, size);
    assert.ok(top > floor && floor > 0);
    sums.add(top + floor);
  }
  assert.equal(sums.size, 4);
  texture.dispose();
});

test('polished equipment shares one additional sampler and retains lamp lighting plus the hall fallback', () => {
  const lamps = createPalaceLamps(new Scene());
  function compile(surface) {
    const mesh = new Mesh(undefined, surface);
    lamps.prepare(mesh);
    lamps.prepare(mesh);
    const shader = { ...ShaderLib.standard, uniforms: {} };
    surface.onBeforeCompile(shader, {});
    mesh.geometry.dispose();
    surface.dispose();
    return shader;
  }
  const brushed = { metalness: .83, roughness: .34 };
  const a = compile(new MeshStandardMaterial(brushed));
  const b = compile(new MeshStandardMaterial(brushed));
  assert.equal(a.fragmentShader.match(/sampler2DArray palaceProbeMap/g)?.length, 1);
  assert.match(a.fragmentShader, /#include <lights_fragment_maps>/);
  assert.match(a.fragmentShader, /local \* envMapIntensity/);
  assert.ok(a.uniforms.palaceBounceField);
  assert.equal(a.uniforms.palaceProbeMap, b.uniforms.palaceProbeMap);
  lamps.setLocalReflections(false);
  assert.equal(a.uniforms.palaceProbeLevel.value, 0);
  const envMap = new Texture();
  for (const original of [
    new MeshStandardMaterial({ ...brushed, transparent: true }),
    new MeshStandardMaterial({ ...brushed, envMap }),
    new MeshPhysicalMaterial(brushed),
  ]) assert.equal(compile(original).uniforms.palaceProbeMap, undefined);
  envMap.dispose();
  lamps.dispose();
});
