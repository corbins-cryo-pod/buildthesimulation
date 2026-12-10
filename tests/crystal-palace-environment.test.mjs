import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Scene, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createPalaceDaylight} from '../src/lib/crystal-palace/palace-daylight.js';
import {createPalaceLamps} from '../src/lib/crystal-palace/palace-lamps.js';
import {readPalaceEnvironment, writePalaceEnvironment} from '../src/lib/crystal-palace/palace-environment-controls.js';
import {createPalaceStorm} from '../src/lib/crystal-palace/palace-storm.js';

const assets = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({name: 'geometry-only', loadTexture: async () => new Texture()}));

async function readScene(name) {
  const bytes = await readFile(new URL(name, assets));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await loader.parseAsync(buffer, '')).scene;
}

function findObjects(root, predicate) {
  const matches = [];
  root.traverse(object => { if (predicate(object)) matches.push(object); });
  return matches;
}

test('the daylight reaches opaque architecture in both detail tiers and passes through the glazing', async () => {
  for (const detailed of [false, true]) {
    const scene = new Scene();
    const renderer = {shadowMap: {}};
    const sky = createPalaceDaylight({scene, renderer, detailed});
    const shell = await readScene(detailed ? 'palace-detail.glb' : 'palace.glb');
    sky.prepareModel('palace', shell);
    scene.add(shell);
    const panes = findObjects(scene, object => object.isMesh && object.material?.transparent && /glass/i.test(object.material.name));
    assert.ok(panes.length > 0, 'the test must include real glass panes');
    assert.ok(panes.every(mesh => !mesh.castShadow), 'clear panes cannot cast an opaque roof shadow');
    assert.ok(findObjects(shell, object => object.isMesh && object.receiveShadow).length > 0, 'solid finishes receive directional shadows');
    assert.ok(findObjects(scene, object => object.isMesh && object.castShadow).length > 0, 'some geometry must actually cast a shadow');
    assert.equal(renderer.shadowMap.enabled, true);

    const sun = findObjects(scene, object => object.isDirectionalLight && object.castShadow)[0];
    assert.ok(sun, 'the actual directional light must illuminate surfaces and cast shadows');
    sky.update(14.5, 0, 0);
    const afternoon = {intensity: sun.intensity, position: sun.position.clone(), reflection: scene.environmentIntensity};
    sky.update(14.5, .95, 0);
    assert.ok(sun.intensity < afternoon.intensity, 'overcast reduces direct light');
    sky.update(22, 0, 0);
    assert.ok(sun.intensity < afternoon.intensity, 'night reduces direct light');
    assert.ok(scene.environmentIntensity < afternoon.reflection, 'materials lose daylight reflections at night');
    assert.ok(afternoon.position.distanceTo(sun.position) > .01, 'the moonlight comes from a different direction');
    // These GLB foliage cards are unlit, so a dimmer sun alone leaves the trees looking like noon.
    const forest = await readScene('forest.glb');
    const tree = findObjects(forest, object => /canopy/i.test(object.material?.name))[0];
    assert.ok(tree?.material.isMeshBasicMaterial);
    sky.prepareModel('forest', forest);
    const treeAtNight = tree.material.color.clone();
    sky.update(14.5, 0, 0);
    assert.ok(tree.material.color.g > treeAtNight.g * 2, 'the original jungle imagery must also respond to the clock');
    sky.dispose();
  }
});

test('interior illumination is independent of the visitor and fixtures stay in place when switched off', () => {
  const scene=new Scene(), lamps=createPalaceLamps(scene);
  lamps.setLevel(1);
  lamps.setBenchLevel(1);
  lamps.setBenchSources([{id:'bench',x:0,y:1.4,z:0,dx:0,dy:-1,dz:0,power:3.4,range:2.8}]);
  assert.equal(lamps.update(new Vector3(0,1.62,0),100),true);
  const before=lamps.diagnostics();
  assert.equal(before.hallSources,33);
  assert.equal(before.benchSources,1);
  assert.equal(before.nativeArtificialLights,0);
  assert.equal(findObjects(scene,o=>o.isPointLight||o.isSpotLight).length,0);
  assert.equal(lamps.update(new Vector3(12,1.62,0),220),false);
  assert.equal(lamps.diagnostics().benchTextureVersion,before.benchTextureVersion);
  lamps.setLevel(0);lamps.setBenchLevel(0);
  assert.equal(lamps.diagnostics().level,0);assert.equal(lamps.diagnostics().benchLevel,0);
  const hardware=findObjects(scene,o=>o.isMesh);
  assert.ok(hardware.some(mesh=>mesh.parent&&mesh.visible));
  lamps.dispose();
  assert.equal(findObjects(scene,o=>o.isMesh||o.isPointLight||o.isSpotLight).length,0);
});

test('only a thunderstorm produces brief, separated flashes, and visitors can suppress them immediately', () => {
  const scene = new Scene();
  const weather = createPalaceStorm({scene, detailed: false});
  const eye = new Vector3(0, 1.62, 0), forward = new Vector3(0, 0, -1), dt = 1 / 30;
  function advance() {
    const brightness = weather.update(dt, eye, forward, 0.3);
    assert.ok(Number.isFinite(brightness) && brightness >= 0 && brightness <= 1);
    return brightness;
  }
  const drops = findObjects(scene, object => object.isLineSegments)[0];
  assert.ok(drops, 'the weather system creates precipitation in the 3D scene');
  weather.setLightning(true);
  for (const preset of ['clear', 'rain']) {
    weather.setWeather(preset);
    for (let i = 0; i < 30 * 30; i++) assert.equal(advance(), 0);
    assert.equal(drops.visible, preset === 'rain');
  }
  weather.setWeather('storm');
  const events = [];
  let lit = false;
  for (let frame = 0; frame < 30 * 65; frame++) {
    const nextLit = advance() > .01;
    if (nextLit && !lit) events.push({first: frame, last: frame});
    if (nextLit) events.at(-1).last = frame;
    lit = nextLit;
  }
  assert.ok(events.length >= 2, 'a sustained thunderstorm must eventually illuminate the scene');
  for (const [i, event] of events.entries()) {
    assert.ok((event.last - event.first) * dt < 2, 'each flash decays');
    if (i) assert.ok((event.first - events[i - 1].last) * dt > 4, 'silent interval between separate flashes');
  }
  let caught = false;
  for (let i = 0; i < 30 * 40; i++) {
    if (advance() <= .05) continue;
    weather.setLightning(false);
    assert.equal(advance(), 0, 'disabling lightning during a strike stops its visual effect');
    caught = true;
    break;
  }
  assert.ok(caught);
  for (let i = 0; i < 30 * 30; i++) assert.equal(advance(), 0);
  weather.setWeather('clear');
  for (let i = 0; i < 90; i++) advance();
  assert.equal(drops.visible, false, 'clearing a storm stops precipitation');
  weather.dispose();
  assert.equal(scene.children.length, 0);
});

test('shared environment links retain other walk settings and honor explicit flash and sound choices', () => {
  const params = new URLSearchParams('location=gallery&detail=light&hour=23.5&time=night&weather=storm');
  const shared = readPalaceEnvironment(params, true);
  assert.deepEqual(shared, {time:'night', hour:23.5, weather:'storm', lamps:'auto', finish:'charcoal', lightning:false, sound:false});
  writePalaceEnvironment(params, 'time', 'dusk');
  writePalaceEnvironment(params, 'sound', true);
  writePalaceEnvironment(params, 'lightning', false);
  writePalaceEnvironment(params, 'lamps', 'off');
  writePalaceEnvironment(params, 'finish', 'white');
  assert.equal(params.get('location'), 'gallery');
  assert.equal(params.get('detail'), 'light');
  assert.deepEqual(readPalaceEnvironment(new URLSearchParams(params.toString())), {
    time:'dusk', weather:'storm', lamps:'off', finish:'white', lightning:false, sound:true
  });
  const invalid = new URLSearchParams('time=noonish&weather=fog&lamps=invalid&hour=24.5&finish=invalid');
  assert.deepEqual(readPalaceEnvironment(invalid), {time:'day', weather:'clear', lamps:'auto', finish:'charcoal', lightning:true, sound:false});
});
