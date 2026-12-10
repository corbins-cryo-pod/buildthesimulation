import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, Raycaster, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {planAtriumGallery, galleryBay, galleryY} from '../src/lib/crystal-palace/atrium-gallery.js';
import {createAtriumGallery, openUpperGalleryRail} from '../src/lib/crystal-palace/atrium-gallery-model.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const base='../public/models/crystal-palace-vr/';
const layout=read(base+'navigation.json'),fixtures=read(base+'equipment-footprints.json');
const gallery=planAtriumGallery(layout);
const furnished=createApprovedPalaceLayout(fixtures,layout,read('../src/lib/crystal-palace/control-viewpoints.json'),
  read('../src/lib/crystal-palace/approved-furniture-layout.json'));
const nav=navigationFromData({...layout,atriumGallery:gallery,landmarks:[...layout.landmarks,...gallery.locations]},
  furnished.sourceFootprints,furnished,furnished.revisedFootprints.stations);

test('walk both flights in both directions with the approved lab installed',()=>{
  let current=gallery.walks[0];
  for(const target of [...gallery.walks,...gallery.walks.toReversed()]){
    current=nav.move(current,target.x-current.x,target.z-current.z);
    assert.ok(Math.hypot(target.x-current.x,target.z-current.z)<.002);
    assert.ok(Math.abs(current.y-target.y)<.002);
  }
  assert.ok(gallery.locations.every(stop=>nav.landmarks.some(p=>p.id===stop.id)));
});

test('the cleanroom sector is open, the gallery protects its edge, and rays meet the uppermost floor',()=>{
  assert.ok(Math.abs((gallery.bayAngles.at(-1)-gallery.bayAngles[0])-4*Math.PI/3)<1e-8);
  assert.equal(nav.floorAt(-3.82,-3.82,galleryY),null);
  const stop=gallery.locations[1], radius=Math.hypot(stop.x,stop.z);
  const end=nav.move(stop,-3*stop.x/radius,-3*stop.z/radius);
  assert.equal(end.y,galleryY);
  assert.ok(Math.hypot(end.x,end.z)>gallery.inner+.18);
  assert.equal(nav.floorAt(stop.x,stop.z,0),0);
  const origin={x:stop.x,y:galleryY+1.55,z:stop.z};
  const hit=nav.raycastLanding(origin,{x:0,y:-1,z:0});
  assert.equal(hit?.y,galleryY);
  assert.ok(nav.blocksGrab(origin,{x:0,y:-1,z:0},3));
  for(const i of [3,15,30,48]){
    const p=gallery.walks[i],o={...p,y:p.y+1.5};
    assert.equal(nav.raycastLanding(o,{x:0,y:-1,z:0})?.y,p.y);
  }
});

test('native balcony opening and new ironwork clear standing headroom from first tread to last',async t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'self');
  Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
  t.after(()=>old?Object.defineProperty(globalThis,'self',old):delete globalThis.self);
  const bitmap=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
  Object.defineProperty(globalThis,'createImageBitmap',{value:async()=>({width:1,height:1,close(){}}),configurable:true});
  t.after(()=>bitmap?Object.defineProperty(globalThis,'createImageBitmap',bitmap):delete globalThis.createImageBitmap);
  const file=readFileSync(new URL(base+'palace-detail.glb',import.meta.url));
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  openUpperGalleryRail(scene,galleryBay,layout.balconyY);
  const model=createAtriumGallery(gallery);
  assert.equal(model.children.length,4);
  assert.ok(!new Box3().setFromObject(model).isEmpty());
  const candidates=[...model.children];
  scene.traverse(mesh=>{
    if(mesh.isMesh && mesh.material.name.includes('Gallery'))candidates.push(mesh);
  });
  scene.updateMatrixWorld(true);model.updateMatrixWorld(true);
  const ray=new Raycaster(),up=new Vector3(0,1,0);
  for(const [i,p] of gallery.walks.entries()){
    ray.set(new Vector3(p.x,p.y+.20,p.z),up);ray.far=1.56;
    assert.equal(ray.intersectObjects(candidates,false).length,0,'headroom at route sample '+i);
  }
  const top=gallery.walks.at(-1),dir=new Vector3(top.x,0,top.z).normalize();
  ray.set(new Vector3(top.x,top.y+.90,top.z).addScaledVector(dir,-1.3),dir);ray.far=1.65;
  assert.equal(ray.intersectObjects(candidates,false).length,0,'the wall balcony handrail has a physical opening');
});
