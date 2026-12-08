import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorRavine} from '../src/lib/crystal-palace/exterior-ravine.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';

const asset=(name)=>new URL('../public/models/crystal-palace-vr/'+name,import.meta.url);
const land=(x,z)=>8-.35*Math.hypot(x,z);
const terrainSource=async detailed=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'ravine-tests-geometry-only',loadTexture:async()=>new Texture()}));
  const part=i=>readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url));
  const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(part))):await readFile(asset('forest.glb'));
  const forest=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
  return createExteriorTerrain(forest,{detailed});
};

test('dry/wet breaks and missing source grade constrain the downhill layer',()=>{
  for(const sampleGround of [undefined,()=>null,()=>NaN,()=>({y:Infinity})]){
    const group=createExteriorRavine({sampleGround});
    assert.equal(group.children.length,0);
    assert.equal(group.userData.ravineStats.triangles,0);
  }
  const complete=createExteriorRavine({sampleGround:land,detailed:true});
  const masked=createExteriorRavine({sampleGround:(x,z)=>x<31?null:land(x,z),detailed:true});
  assert.ok(masked.userData.ravineStats.triangles<complete.userData.ravineStats.triangles);
  for(const [x] of masked.userData.ravineStats.trees)assert.ok(x>=31);
  const strata=masked.children[0].geometry.attributes.position;
  for(let i=0;i<strata.count;i++)assert.ok(strata.getX(i)>=31);
});

test('deterministic shared shelf anchors and core rooting sites between the two tiers',()=>{
  const a=createExteriorRavine({sampleGround:land,detailed:false});
  const b=createExteriorRavine({sampleGround:land,detailed:true});
  assert.deepEqual(a.userData.ravineStats,createExteriorRavine({sampleGround:land,detailed:false}).userData.ravineStats);
  const sites=s=>s.shelves.map(({id,x,y,z})=>[id,x,y,z]);
  assert.deepEqual(sites(a.userData.ravineStats),sites(b.userData.ravineStats));
  const treeKeys=new Set(b.userData.ravineStats.trees.map(p=>p.join(',')));
  assert.ok(a.userData.ravineStats.trees.every(p=>treeKeys.has(p.join(','))));
  assert.ok(a.userData.ravineStats.triangles<b.userData.ravineStats.triangles);
});

for(const detailed of [false,true])test((detailed?'Detailed':'Lightweight')+' terraces follow the shipped southeast grade with three descending depth cues',async()=>{
  const terrain=await terrainSource(detailed);
  const sample=(x,z)=>{
    const h=terrain.sampleGround(x,z),w=terrain.sampleWater(x,z),rock=terrain.sampleRock(x,z);
    return Number.isFinite(h)&&!(Number.isFinite(w)&&w>=h-.04)&&!(Number.isFinite(rock)&&rock>h+.09)?h:null;
  };
  const g=createExteriorRavine({sampleGround:sample,detailed});
  const {shelves,trees,triangles}=g.userData.ravineStats;
  const means=Array.from({length:3},(_,band)=>{
    const tier=shelves.filter(s=>s.band===band);
    assert.equal(tier.length,2);
    let total=0;
    for(const {x,y,z,high,strips} of tier){
      assert.equal(y,sample(x,z));
      assert.ok(high-y>.7&&high-y<2.4);
      assert.ok(strips>=4 && Math.hypot(x,z)>=35 && Math.hypot(x,z)<69);
      total+=y;
    }
    return total/tier.length;
  });
  assert.ok(means[0]-means[1]>=3.5 && means[1]-means[2]>=4.5,means.join(','));
  assert.ok(trees.length>=(detailed?9:7));
  for(const [x,y,z,h] of trees){
    assert.equal(y,sample(x,z));
    assert.ok(y+h*1.2<3,'trees point down the ravine rather than hiding the skyline');
  }
  assert.equal(g.children.length,2);
  assert.ok(triangles<=(detailed?4300:2100));
  for(const mesh of g.children){
    assert.equal(mesh.castShadow,false);
    assert.equal(mesh.material.transparent,false);
    assert.equal(mesh.material.map,null);
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
  }
  // Structure of the unchanged release's two key vista rays from the balcony.
  // Higher/lower steps beside the opening should not obscure its target or sky.
  const eye=new Vector3(8.1634,11.02,9.0664), ray=new Raycaster();
  for(const target of [new Vector3(42,-6.5,47),new Vector3(51,16,56)]){
    const delta=target.clone().sub(eye);
    ray.set(eye,delta.clone().normalize());ray.far=delta.length()-.15;
    assert.equal(ray.intersectObject(g,true).length,0);
  }
});
