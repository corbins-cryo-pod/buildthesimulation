import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  Mesh, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, Scene, ShaderLib, Texture,
} from 'three';
import { createPalaceLamps } from '../src/lib/crystal-palace/palace-lamps.js';
import { decodePalaceProbes } from '../src/lib/crystal-palace/palace-probes.js';

test('four pairs of distinct Cycles views preserve orientation, night exposure and lamp colour', async () => {
  const file = await readFile(new URL('../src/assets/palace-probes.hdr', import.meta.url));
  const texture = decodePalaceProbes(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const { width, height, depth, data } = texture.image;
  assert.equal(texture.isDataArrayTexture, true);
  assert.deepEqual([width, height, depth], [256, 128, 8]);
  assert.equal(texture.wrapS, RepeatWrapping);
  assert.equal(texture.generateMipmaps, true);
  const dayBlue=[];
  const size = width * height * 4, sums = new Set();
  for (let i = 0; i < depth; i++) {
    const pixels = data.subarray(i * size, (i + 1) * size);
    const blue = (start, end) => pixels.subarray(start, end)
      .reduce((sum, value, index) => sum + (index % 4 === 2 ? value : 0), 0);
    const top = blue(0, size / 2), floor = blue(size / 2, size);
    assert.ok(top > floor && floor > 0);
    sums.add(top + floor);
    const sum = ch => pixels.reduce((s,v,k)=>k%4===ch ? s+v : s,0);
    const red=sum(0);
    if (i<4) {
      dayBlue.push(top + floor);
      assert.ok(top + floor > red, 'sky is cooler by day');
    } else {
      assert.ok(top + floor < dayBlue[i-4], 'night is darker in each wing');
      if (i===4) assert.ok(red>top+floor,'task lamps are warm');
    }
  }
  assert.equal(sums.size, 8);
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
  assert.match(a.fragmentShader, /palaceLocalReflection\(vPalaceLampPosition/);
  assert.match(a.fragmentShader, /layer\+4\./);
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

test('the local bake shares live weather and lamp controls with the inside of the glass', async () => {
  const { createPalaceGlazing } = await import('../src/lib/crystal-palace/palace-glazing.js');
  const lamps = createPalaceLamps(new Scene()), probes = lamps.probeUniforms;
  const glazing = createPalaceGlazing({}, probes);
  const pane = new Mesh(undefined,new MeshStandardMaterial({name:'Near / Window / Glass',transparent:true}));
  glazing.prepare(pane);
  for (const [key,resource] of Object.entries(probes)) assert.equal(pane.material.uniforms[key],resource);
  const energy = probes.palaceProbeEnergy.value;
  lamps.setLevel(0);
  lamps.setDaylight(1,0);
  const day = energy.x;
  assert.ok(day>0 && energy.y===0);
  lamps.setDaylight(1,.94);
  assert.ok(energy.x>0 && energy.x<day);
  lamps.setDaylight(0,0);
  const moon = energy.x;
  assert.ok(moon>0 && moon<day*.2 && energy.y===0);
  lamps.setLevel(.5);
  const half = energy.y;
  lamps.setLevel(1);
  assert.ok(half>0 && energy.y===2*half && energy.x===moon);
  lamps.setLevel(0);
  assert.equal(energy.y,0);
  pane.material.dispose(); pane.geometry.dispose(); lamps.dispose();
});

test('turning off desktop reflections while downloading keeps the hall until explicitly re-enabled', async t => {
  const { createPalaceProbes } = await import('../src/lib/crystal-palace/palace-probes.js');
  const file = await readFile(new URL('../src/assets/palace-probes.hdr', import.meta.url));
  const probes = createPalaceProbes();
  const {palaceProbeMap:map,palaceProbeLevel:level}=probes.uniforms;
  const oldWindow=globalThis.window;
  globalThis.window={};
  t.after(()=>{if (oldWindow===undefined) delete globalThis.window; else globalThis.window=oldWindow;});
  let resolve;
  const pending = new Promise(done=>{resolve=done;});
  const fetch=t.mock.method(globalThis,'fetch',()=>pending);
  probes.setEnabled(true);
  probes.setEnabled(false);
  resolve({ok:true,arrayBuffer:async()=>file.buffer.slice(file.byteOffset, file.byteOffset+file.byteLength)});
  await new Promise(done=>setImmediate(done));
  assert.ok(map.value.isDataArrayTexture);
  assert.equal(level.value,0);
  probes.setEnabled(true);
  assert.ok(level.value>0);
  assert.equal(fetch.mock.callCount(),1);
  let released=0;
  map.value.addEventListener('dispose',()=>released++);
  probes.dispose(); probes.setEnabled(true);
  assert.equal(released,1);
  assert.equal(map.value,null);
  assert.equal(level.value,0);
});
