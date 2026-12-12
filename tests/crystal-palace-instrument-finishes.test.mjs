import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {BoxGeometry, Group, Mesh, MeshStandardMaterial, Scene, Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cabinetBevel, instrumentFinish} from '../src/lib/crystal-palace/instrument-finishes.js';
import {createWorkingDetail} from '../src/lib/crystal-palace/working-detail.js';

test('instrument grain respects authored labels, displays, samples and glass',()=>{
  const profile=(name,props)=>instrumentFinish(new MeshStandardMaterial({name,...props}));
  assert.equal(profile('Brushed Steel'),'steel');
  assert.equal(profile('Nickel/gold contacts'),'brass');
  assert.equal(profile('Cream cabinet enamel'),'enamel');
  for(const name of ['Steel label','Glass panel','Brass indicator','Wafer cover','Blue display housing']){
    assert.equal(profile(name),undefined);
  }
  for(const props of [{map:new Texture()},{transparent:true},{emissive:0x110000},{vertexColors:true}]){
    assert.equal(profile('cabinet',props),undefined);
  }
});

test('bevels preserve the origin, bounds and vertex layout of a scaled flat-shaded panel',()=>{
  const box=new BoxGeometry().translate(.5,0,.5);
  box.deleteAttribute('normal');
  box.deleteAttribute('uv');
  const panel=new Mesh(box,new MeshStandardMaterial({name:'ivory',flatShading:true}));
  panel.scale.set(.5,1.7,.009);panel.updateMatrixWorld();
  const skin=cabinetBevel(panel);
  assert.equal(panel.geometry,box);
  assert.ok(skin.index.count>box.index.count);
  assert.deepEqual(Object.keys(skin.attributes),['position']);
  skin.computeBoundingBox();
  assert.ok(skin.boundingBox.min.distanceTo(box.boundingBox.min)<1e-6);
  assert.ok(skin.boundingBox.max.distanceTo(box.boundingBox.max)<1e-6);
  panel.name='Door_handle';
  assert.equal(cabinetBevel(panel),undefined);
  panel.name='Cabinet';
  box.attributes.position.setX(0,.75);
  assert.equal(cabinetBevel(panel),undefined);
});

test('the working 02-05 cabinet keeps its batches, finishes and moving door through a live bind',async t=>{
  const path=new URL('../public/simulations/crystal-palace/working-models/02-05.glb.gz',import.meta.url);
  const bytes=await readFile(path);
  t.mock.method(globalThis,'fetch',async ()=>new Response(bytes));
  const station=new Group(),scene=new Scene();
  station.userData={equipmentLocalBounds:[-1,0,-1,1,2,1],equipmentBasis:station.matrix.toArray()};
  const targets={portFrame:id=>id==='02-05'?station:null,coverInstrument(){}};
  let preparations=0,shadows=0;
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),base:new URL('.',path),
    disposeModel(){},prepareLighting(){preparations++;},invalidateShadows(){shadows++;}});
  t.after(()=>detail.dispose());
  const handle=await detail.request('02-05');
  const door=handle.group.getObjectByName('lock-door-panel');
  const skin=door.geometry,paint=door.material;
  assert.equal(handle.draws,9);
  assert.equal(door.visible,false);
  assert.ok(skin.index.count>36);
  assert.ok(door.receiveShadow && door.castShadow);
  assert.match(paint.customProgramCacheKey(),/palace-metal/);
  const native=gunzipSync(bytes);
  const mirror=(await new GLTFLoader().parseAsync(native.buffer.slice(native.byteOffset,native.byteOffset+native.length),'')).scene;
  const live=mirror.getObjectByName(door.name);
  const original=live.geometry;
  handle.setLive(mirror);
  assert.equal(door.geometry,skin);
  assert.notEqual(door.material,paint);
  assert.match(door.material.customProgramCacheKey(),/palace-metal/);
  assert.equal(door.visible,true);
  const initial=shadows;
  handle.setLive(mirror);
  assert.equal(shadows,initial);
  live.rotateY(.65);live.updateMatrix();
  handle.setLive(mirror);
  assert.ok(door.matrix.equals(live.matrix));
  assert.equal(door.geometry,skin);
  assert.equal(live.geometry,original);
  assert.ok(shadows>initial);
  assert.equal(preparations,2);
  live.geometry=original.clone();
  handle.setLive(mirror);
  assert.equal(door.geometry,live.geometry);
  handle.reset();
  assert.equal(door.material,paint);
  assert.equal(door.geometry,skin);
  assert.equal(handle.draws,9);
});
