import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorCanopy} from '../src/lib/crystal-palace/exterior-canopy.js';
import {indexExteriorSurfaces} from '../src/lib/crystal-palace/exterior-terrain.js';
import {UMBRELLA_ANCHOR as anchor} from '../src/lib/crystal-palace/exterior-scene.js';

test('specimen rejects missing terrain and unsafe sites rather than floating it in the view',()=>{
  for(const opts of [{},{sampleHeight:()=>null},{sampleHeight:()=>NaN},{sampleHeight:()=>Infinity},{anchor:{x:1,z:4},sampleHeight:()=>8},{anchor:{x:22,z:.8},sampleHeight:()=>2}]){
    const g=createExteriorCanopy(opts);assert.equal(g.children.length,0);g.userData.dispose();g.userData.dispose();
  }
});

test('landmark is grounded on the released bank with clearance at both rail height and roof height',async()=>{
  const bytes=await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const s=indexExteriorSurfaces(scene), ground=(x,z)=>{const y=s.sampleGround(x,z),w=s.sampleWater(x,z);return Number.isFinite(y)&&!(Number.isFinite(w)&&w>=y-.04)?y:null;};
  const g=createExteriorCanopy({sampleHeight:ground,anchor,detail:'detailed'}),meta=g.userData.canopyStats;
  assert.ok(meta.roots>=7);assert.equal(meta.majorLimbs,12);assert.ok(meta.leaflets>=2500 && meta.flowerSpokes>=12);
  let bedRange=[];
  for(const [x,y,z] of meta.rootTips){const bed=ground(x,z);assert.notEqual(bed,null);assert.ok(y<bed && bed-y<.09);bedRange.push(bed);}
  assert.ok(Math.max(...bedRange)-Math.min(...bedRange)>1,'root fans follow the relief rather than one horizontal plane');
  let overhead=0;
  for(const m of g.children){const a=m.geometry.attributes.position;for(let j=0;j<a.count;j++){
    const r=Math.hypot(a.getX(j),a.getZ(j)),y=a.getY(j);
    if(y<18.7) assert.ok(r>16,'all below-eave vertices clear the glasshouse');
    if(r<15.2){assert.ok(y>19,'no crown enters the occupied roof envelope');overhead++;}
  }}
  assert.ok(overhead>0,'part of the high crown bends over the outside edge of the roof');
});

test('both static tiers keep the same trunk and roots, bounded draw count and no texture or shadow passes',()=>{
  let low,lw;
  for(const detail of ['lightweight','detailed']){
    const g=createExteriorCanopy({anchor,sampleHeight:()=>9.1,detail}),s=g.userData.canopyStats;
    let disposed=0; const counts=[];
    assert.equal(s.draws,2);assert.equal(g.children.length,2);
    for(const m of g.children){assert.ok(!m.castShadow && !m.material.transparent && m.material.map===null);
      const geo=m.geometry;counts.push(geo.index.count/3);assert.ok(geo.attributes.position.array.every(Number.isFinite));assert.ok(geo.attributes.normal.array.every(Number.isFinite));
      assert.ok(geo.index.array.every(k=>k<geo.attributes.position.count));assert.ok(geo.boundingSphere.radius>2);
      geo.addEventListener('dispose',()=>disposed++);m.material.addEventListener('dispose',()=>disposed++);
    }
    assert.equal(counts.reduce((a,b)=>a+b),s.triangles);assert.ok(s.triangles<(detail==='detailed'?36000:20900));
    if(detail==='lightweight'){low=s.triangles;lw=s.rootTips;}else{assert.ok(s.triangles>low);assert.deepEqual(s.rootTips,lw);}
    g.userData.dispose();g.userData.dispose();assert.equal(disposed,4);
  }
});
