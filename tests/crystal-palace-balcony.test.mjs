import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {readPalaceEnvironment} from '../src/lib/crystal-palace/palace-environment-controls.js';
import {createIronworkFinish} from '../src/lib/crystal-palace/palace-ironwork.js';
import {finishOuterBalcony} from '../src/lib/crystal-palace/palace-balcony.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const base='../public/models/crystal-palace-vr/';
const layout=read(base+'navigation.json'),fixtures=read(base+'equipment-footprints.json');
const furnished=createApprovedPalaceLayout(fixtures,layout,read('../src/lib/crystal-palace/control-viewpoints.json'),
  read('../src/lib/crystal-palace/approved-furniture-layout.json'));
const nav=navigationFromData(layout,
  furnished.sourceFootprints,furnished,furnished.revisedFootprints.stations);

test('the former deck, stair flights and mast leave no landing, grab or walking obstacles',()=>{
  assert.ok(!nav.landmarks.some(p=>['gallery-stairs','hologram-gallery'].includes(p.id)));
  assert.equal(nav.landmarks.find(p=>p.id==='gallery').y,layout.balconyY);
  const open=navigationFromData(layout,[]);
  for(const [x,y,z] of [[-1.836,6.75,4.543],[1.751,1.776,3.265],[4.925,7.28,5.869],[2.579,6,3.074]]){
    const origin={x,y:9,z}, down={x:0,y:-1,z:0};
    assert.equal(open.raycastLanding(origin,down)?.y,0);
    assert.equal(open.blocksGrab(origin,down,8.9),false);
    assert.equal(open.touchesSupport({x,y,z},.05),false);
    assert.equal(open.floorAt(x,z,0),0);
  }
  const angle=50*Math.PI/180, radius=layout.balconyInner+.05;
  assert.equal(open.floorAt(radius*Math.cos(angle),radius*Math.sin(angle),layout.balconyY),null);
});

test('the outer balcony retains its railing, wooden deck and painted underside',async t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'self');
  Object.defineProperty(globalThis,'self',{value:globalThis,configurable:true});
  t.after(()=>old?Object.defineProperty(globalThis,'self',old):delete globalThis.self);
  const bitmap=Object.getOwnPropertyDescriptor(globalThis,'createImageBitmap');
  Object.defineProperty(globalThis,'createImageBitmap',{value:async()=>({width:1,height:1,close(){}}),configurable:true});
  t.after(()=>bitmap?Object.defineProperty(globalThis,'createImageBitmap',bitmap):delete globalThis.createImageBitmap);
  const file=readFileSync(new URL(base+'palace-detail.glb',import.meta.url));
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  finishOuterBalcony(scene,layout.balconyY);
  await t.test('finish comparison covers the shell and the outer balcony and restores their authored colours',()=>{
    const originals=new Map();
    scene.traverse(o=>{if(o.isMesh)originals.set(o,o.material.color.clone());});
    const finish=createIronworkFinish(scene);
    finish(readPalaceEnvironment(new URLSearchParams()).finish);
    for(const [mesh,colour] of originals){
      const painted=/ \/ (Joinery|Soffit)$/.test(mesh.material.name) || mesh.material.name.includes('graphite-green baked enamel');
      assert.equal(mesh.material.color.equals(colour),!painted,mesh.material.name || mesh.name);
    }
    finish('white');
    for(const [mesh,colour] of originals)assert.ok(mesh.material.color.equals(colour));
  });
  const candidates=[];
  scene.traverse(mesh=>{
    if(mesh.isMesh && mesh.material.name.includes('Gallery'))candidates.push(mesh);
  });
  scene.updateMatrixWorld(true);
  for(const tier of ['Near','Far']){
    const layers=candidates.filter(mesh=>mesh.material.name.startsWith(tier+' / Gallery / '));
    for(const mesh of layers)assert.equal(mesh.count,36,mesh.material.name);
    for(const bay of [0,4,18]){
      const angle=bay*Math.PI/18;
      const radial=new Vector3(Math.sin(angle),0,Math.cos(angle));
      const origin=radial.clone().multiplyScalar(12);
      origin.y=layout.balconyY-.20;
      const under=new Raycaster(origin,new Vector3(0,1,0),0,.20).intersectObjects(layers,false)[0];
      assert.equal(under?.object.material.name,tier+' / Gallery / Soffit');
      assert.equal(under.object.material.map,null);
      origin.y=layout.balconyY+.20;
      const top=new Raycaster(origin,new Vector3(0,-1,0),0,.21).intersectObjects(layers,false)[0];
      assert.equal(top?.object.material.name,tier+' / Gallery / Wood');
      origin.copy(radial).multiplyScalar(layout.balconyInner);
      origin.y=layout.balconyY+1.25;
      const rail=new Raycaster(origin,new Vector3(0,-1,0),0,.45).intersectObjects(layers,false)[0];
      assert.ok(rail,tier+' railing in bay '+bay);
    }
  }
});
