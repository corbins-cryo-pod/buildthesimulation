import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BoxGeometry, Color, Float32BufferAttribute, Group, Matrix4, Mesh,
  MeshStandardMaterial, PerspectiveCamera, Scene, ShaderLib, Texture,
} from 'three';
import {createBenchReflections} from '../src/lib/crystal-palace/palace-bench-reflections.js';
import {applyBenchContacts} from '../src/lib/crystal-palace/floor-lighting.js';
import {createPalaceLamps} from '../src/lib/crystal-palace/palace-lamps.js';

function fixture(t) {
  const furniture = new Group(), machines = new Group();
  const steel = new MeshStandardMaterial({metalness:.87,roughness:.29});
  const top = new Mesh(new BoxGeometry(4,.04,1),steel);
  top.name = 'Rolled stainless work surfaces';
  furniture.add(top);
  const lamps = createPalaceLamps(new Scene()), contact = new Texture();
  lamps.prepare(furniture);
  applyBenchContacts(furniture,contact);
  const tile = new Group(), station = new Group(), door = new Group();
  station.userData.equipmentId = 'device';
  const geometry = new BoxGeometry(.3,.4,.25);
  geometry.setAttribute('color',new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3));
  const mesh = new Mesh(geometry);
  mesh.layers.disableAll();
  tile.visible = false; // A working replacement is visible in the actual scene.
  machines.add(tile);
  tile.add(station);
  station.add(door);
  door.add(mesh);
  station.position.set(0,1.1,-2.1);
  mesh.position.set(.1,0,0);
  const camera = new PerspectiveCamera(66,2,.045,420);
  camera.position.y = 1.62;
  const output={}, clear=new Color(.1,.2,.3);
  const draws=[];
  const renderer={
    xr:{isPresenting:false},shadowMap:{enabled:true,needsUpdate:true},autoClear:false,
    output,clear:clear.clone(),alpha:.5,face:1,mip:2,
    getDrawingBufferSize:v=>v.set(1600,800),
    getClearAlpha(){return this.alpha;},
    getClearColor(c){return c.copy(this.clear);},
    setClearColor(c,a){this.clear.set(c);this.alpha=a;},
    getRenderTarget(){return this.output;},
    getActiveCubeFace(){return this.face;}, getActiveMipmapLevel(){return this.mip;},
    setRenderTarget(target,face=0,mip=0){Object.assign(this,{output:target,face,mip});},
    render(scene,view) {
      assert.equal(view,camera);
      assert.ok(this.autoClear && !this.shadowMap.enabled);
      assert.equal(this.alpha,0);
      assert.equal(this.clear.getHex(),0);
      draws.push({scene,target:this.output});
    },
  };
  const reflections = createBenchReflections(furniture,machines);
  const update = (day=1,clouds=0,lamps=0,bench=1)=>reflections.update(renderer,camera,day,clouds,lamps,bench);
  function compile(){
    const shader={...ShaderLib.standard,uniforms:{}};
    steel.onBeforeCompile(shader,renderer);
    return shader;
  }
  function restored() {
    assert.ok(!renderer.autoClear && renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate);
    assert.ok(clear.equals(renderer.clear));
    assert.equal(renderer.alpha,.5);
    assert.equal(renderer.output,output);
    assert.equal(renderer.face,1);
    assert.equal(renderer.mip,2);
  }
  t.after(()=>{
    reflections.dispose(); lamps.dispose(); contact.dispose(); top.geometry.dispose();
    steel.dispose(); mesh.material.dispose(); geometry.dispose();
  });
  return {reflections,update,compile,draws,door,station,mesh,camera,restored,renderer};
}

test('steel reflects the moved overview instrument and part even while both are hidden by working detail',t=>{
  const {reflections,update,draws,door,station,mesh,restored,camera}=fixture(t);
  assert.equal(update(),false);
  reflections.setEnabled(true);
  assert.ok(update());
  restored();
  const {scene,target}=draws[0], image=scene.children[0];
  assert.equal(image.geometry,mesh.geometry);
  assert.equal(mesh.layers.mask,0);
  assert.ok(image.visible && image.layers.mask);
  assert.ok(target.texture.generateMipmaps);
  assert.deepEqual([target.width,target.height],[640,320]);
  assert.equal(update(),false);
  station.position.x+=.2;
  assert.ok(update());
  door.rotation.y=.6;
  assert.ok(update());
  const mirror=new Matrix4().makeScale(1,-1,1).setPosition(0,1.8,0);
  assert.deepEqual(image.matrix,mirror.multiply(mesh.matrixWorld));
  camera.rotation.y=.15;
  assert.ok(update());
  assert.equal(update(),false);
  station.position.z=-10;
  assert.equal(update(),false);
  assert.ok(!image.visible);
  assert.equal(draws.length,4);
});

test('the planar term follows the Cycles probes, retains bench contacts and releases its target outside cinematic desktop',t=>{
  const {reflections,update,compile,draws,camera,renderer}=fixture(t);
  const original=compile();
  reflections.setEnabled(true);
  const {fragmentShader,uniforms}=compile();
  const probe=fragmentShader.indexOf('#include <lights_fragment_maps>');
  const planar=fragmentShader.indexOf('textureLod(benchMirror');
  assert.ok(probe>=0 && probe<planar && planar<fragmentShader.indexOf('#include <lights_fragment_end>'));
  assert.ok(uniforms.palaceProbeMap && uniforms.benchContact);
  assert.ok(update());
  const tint=uniforms.benchLight.value.clone();
  assert.equal(update(0,.85,1,1),false);
  assert.ok(uniforms.benchLight.value.b < tint.b);
  assert.equal(uniforms.benchMirror.value,draws[0].target.texture);
  camera.position.y=.83;
  assert.equal(update(),false);
  assert.equal(uniforms.benchPixel.value.x,0);
  let freed=0;
  draws[0].target.addEventListener('dispose',()=>freed++);
  renderer.xr.isPresenting=true;
  assert.equal(update(),false);
  assert.equal(freed,1);
  assert.equal(uniforms.benchMirror.value,null);
  assert.equal(compile().fragmentShader,original.fragmentShader);
  renderer.xr.isPresenting=false;
  reflections.setEnabled(true);
  camera.position.y=1.6;
  assert.ok(update());
  assert.notEqual(draws[1].target,draws[0].target);
});

test('an interrupted equipment-only capture restores renderer state and retries on the next frame',t=>{
  const {reflections,renderer,update,restored}=fixture(t);
  reflections.setEnabled(true);
  const draw=renderer.render;
  renderer.render=()=>{throw Error('interrupted');};
  assert.throws(()=>update(),/interrupted/);
  restored();
  renderer.render=draw;
  assert.ok(update());
});
