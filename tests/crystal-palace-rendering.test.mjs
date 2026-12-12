import assert from 'node:assert/strict';
import test from 'node:test';
import { DirectionalLight, Matrix4, PerspectiveCamera, Scene, Texture } from 'three';
import { createPalaceCinematic, supportsCinematic } from '../src/lib/crystal-palace/palace-cinematic.js';
import { createPalaceDaylight } from '../src/lib/crystal-palace/palace-daylight.js';
import { createLayoutFloorLighting } from '../src/lib/crystal-palace/floor-lighting.js';
import { createPalaceBenchmark, summarizeFrames } from '../src/lib/crystal-palace/palace-benchmark.js';

test('an instrument leaves its bench contact behind only while resting, including after a restore',()=>{
  const stations={scope:[0,0,.4,.27,0,1.2,.9]};
  const plan={tables:[],sourceFootprints:{stations},revisedFootprints:{stations}};
  const light=createLayoutFloorLighting({plan,walls:[],size:128});
  const bench=light.benchTexture.image.data, floor=light.texture.image.data;
  const centre=64*128+64, right=centre+20;
  assert.ok(bench[centre]<180);
  assert.equal(floor[centre],255);
  light.update('scope',null,new Matrix4(),'begin');
  assert.ok(light.flush(0));
  assert.equal(bench[centre],255);
  light.update('scope',null,new Matrix4().makeTranslation(5,0,0),'release');
  assert.ok(light.flush(250));
  assert.ok(bench[right]<180);
  light.update('scope',null,new Matrix4().makeTranslation(5,-.9,0),'restore');
  assert.ok(light.flush(500));
  assert.equal(bench[right],255);
  assert.ok(floor[right]<180);
  light.setEnabled(false);
  assert.ok(light.flush(750));
  assert.equal(floor[right],255);
  assert.equal(light.flush(1000),false);
  light.dispose();
});

test('higher-resolution cached sunlight is released when leaving cinematic lighting',()=>{
  const scene=new Scene(), renderer={shadowMap:{}};
  const light=createPalaceDaylight({scene,renderer,detailed:true});
  const shadow=light.sun.shadow;
  let released=0;
  shadow.map={dispose(){released++;}};
  light.setCinematic(true);
  assert.equal(shadow.mapSize.x,4096);
  assert.equal(shadow.map,null);
  light.update(14.5);
  assert.equal(shadow.needsUpdate,true);
  shadow.map={dispose(){released++;}};
  light.setCinematic(true);
  assert.equal(released,1);
  light.setCinematic(false);
  assert.equal(shadow.mapSize.x,2048);
  assert.equal(released,2);
  assert.equal(shadow.autoUpdate,false);
  light.dispose();
});

test('cinematic path reuses scene and shadow depth, restores render target and frees both buffers',()=>{
  const scene=new Scene(), camera=new PerspectiveCamera(66,2,.045,420), sun=new DirectionalLight();
  sun.shadow.map={depthTexture:new Texture()};
  const output={}, draws=[];
  let target=output, disposed=0;
  const renderer={
    capabilities:{maxTextureSize:4096,maxSamples:4},extensions:{has:()=>false},
    getDrawingBufferSize:v=>v.set(1381,654),
    getRenderTarget:()=>target, setRenderTarget:t=>{target=t;},
    render(object){draws.push({object,target});},
  };
  assert.equal(supportsCinematic(renderer),false);
  renderer.extensions.has=name=>name==='EXT_color_buffer_float';
  assert.ok(supportsCinematic(renderer));
  const pipeline=createPalaceCinematic(renderer,camera,sun);
  pipeline.render(scene);
  assert.equal(draws.length,3);
  assert.equal(draws[0].object,scene);
  assert.equal(draws[0].target.width,1381);
  assert.equal(draws[1].target.width,691);
  assert.equal(draws[1].object.material.uniforms.sceneDepth.value,draws[0].target.depthTexture);
  assert.equal(draws[1].object.material.uniforms.sunDepth.value,sun.shadow.map.depthTexture);
  assert.equal(draws[1].object.material.uniforms.eyeToWorld.value,camera.matrixWorld);
  assert.equal(draws[2].target,output);
  for(const {target} of draws.slice(0,2))target.addEventListener('dispose',()=>disposed++);
  renderer.render=()=>{throw Error('interrupted');};
  assert.throws(()=>pipeline.render(scene),/interrupted/);
  assert.equal(target,output);
  pipeline.dispose();
  assert.equal(disposed,2);
});

test('benchmark measures frame intervals, warms up after profile changes and retains headset results',()=>{
  assert.deepEqual(summarizeFrames([5,5,10,20]),{frames:4,medianMs:5,p95Ms:20,fps:100});
  const output={append(...children){this.rows=children;}};
  const saved=globalThis.document;
  try{
    globalThis.document={createElement:()=>({dataset:{}})};
    const root={querySelector:()=>({classList:{add(){}},after:el=>{output.rows=el.rows;}})};
    globalThis.document.createElement=()=>({dataset:{},append:output.append});
    const renderer={info:{render:{calls:50,triangles:300}},xr:{isPresenting:true},domElement:{width:900,height:600}};
    const bench=createPalaceBenchmark(root,renderer);
    for(let i=0;i<181;i++)bench.record(i*12,'balanced',15);
    const [desktop,xr]=output.rows;
    assert.equal(JSON.parse(xr.dataset.result).medianMs,12);
    renderer.xr.isPresenting=false;
    for(let i=0;i<181;i++)bench.record(5000+i*16,'cinematic',30);
    assert.equal(JSON.parse(desktop.dataset.result).medianMs,16);
    assert.equal(JSON.parse(xr.dataset.result).profile,'XR');
  }finally{
    if(saved===undefined)delete globalThis.document;else globalThis.document=saved;
  }
});
