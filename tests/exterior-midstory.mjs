import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Matrix4,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorMidstory} from '../src/lib/crystal-palace/exterior-midstory.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';

const root=new URL('../',import.meta.url);
const height=(x,z)=>-.035*(x+z);

test('perennial grove sites stay fixed across tiers, absent soil is never assumed dry',()=>{
  const make=detailed=>createExteriorMidstory({detailed,sampleGround:height});
  const a=make(false),b=make(true),c=make(false);
  const toKey=s=>JSON.stringify(s);
  const dense=new Set(b.userData.midstorySites.map(toKey));
  assert.deepEqual(a.userData.midstorySites,c.userData.midstorySites);
  for(const site of a.userData.midstorySites)assert.ok(dense.has(toKey(site)));
  assert.ok(b.userData.midstoryStats.instances>a.userData.midstoryStats.instances);
  assert.equal(createExteriorMidstory({sampleGround:()=>null}).children.length,0);
  assert.equal(createExteriorMidstory({sampleGround:()=>({y:NaN})}).children.length,0);
  const bank=createExteriorMidstory({sampleGround:(x,z)=>x>0?height(x,z):null});
  assert.ok(bank.userData.midstorySites.length>0 && bank.userData.midstorySites.every(s=>s[2]>0));
});

for(const detailed of [false,true])test((detailed?'Detailed':'Lightweight')+' midstorey uses the released soil; clear hero views and mixed near/far planting',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'midstorey-test-geometry-only',loadTexture:async()=>new Texture()}));
  const part=i=>readFile(new URL('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',root));
  const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(part))):
    await readFile(new URL('public/models/crystal-palace-vr/forest.glb',root));
  const forest=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
  const terrain=createExteriorTerrain(forest,{detailed});
  const soil=(x,z)=>{
    const y=terrain.sampleGround(x,z),w=terrain.sampleWater(x,z),r=terrain.sampleRock(x,z);
    return Number.isFinite(y)&&!(Number.isFinite(w)&&w>=y-.04)&&!(Number.isFinite(r)&&r>y+.09)?y:null;
  };
  const g=createExteriorMidstory({detailed,sampleGround:soil}),s=g.userData.midstoryStats,wedges=Array(8).fill(0);
  for(const [,,x,y,z] of g.userData.midstorySites){
    assert.ok(Math.abs(y-(soil(x,z)-.025))<1e-8);
    const r=Math.hypot(x,z);assert.ok(r>=23&&r<=68.5);
    wedges[Math.floor((Math.atan2(z,x)+2*Math.PI)%(2*Math.PI)/(Math.PI/4))]++;
  }
  assert.ok(wedges.every(n=>n>=3),'all eight compass wedges have planted middle distance: '+wedges);
  assert.ok(s.sectors.every(n=>n>=10));
  assert.ok(s.forms.every(n=>n>=10));
  assert.ok(s.depth.slope>=12 && s.depth.valley>=40);
  assert.ok(s.triangles>1000 && s.triangles<(detailed?44000:18500),String(s.triangles));
  assert.ok(s.batches<=12);
  assert.equal(new Set(g.children.map(m=>m.material)).size,1);
  assert.equal(new Set(g.children.map(m=>m.geometry)).size,3);
  const pt=new Vector3(),matrix=new Matrix4();
  for(const mesh of g.children){
    assert.equal(mesh.isInstancedMesh,true);assert.equal(mesh.castShadow,false);
    assert.equal(mesh.material.map,null);assert.equal(mesh.material.transparent,false);
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
    assert.ok(mesh.boundingSphere.radius>0 && Number.isFinite(mesh.boundingSphere.radius));
    const positions=mesh.geometry.attributes.position;
    for(let k=0;k<mesh.count;k++){
      mesh.getMatrixAt(k,matrix);
      for(let i=0;i<positions.count;i++){
        pt.fromBufferAttribute(positions,i).applyMatrix4(matrix);
        assert.ok(Math.hypot(pt.x,pt.z)>17.25,'all geometry stays beyond the four door pads');
      }
    }
  }
  g.updateMatrixWorld(true);
  // Real-world coordinates of the north two cascade lips and seven palm
  // crowns, not just a check that a planting point missed a compass angle.
  const eyes=[[-6.5445,11.02,-10.4734],[.65,1.62,16.75]];
  const aims=[
    [[-13.22,9.67,-22.58],[-12.10,4.72,-19.31],[-11.3,3.1,-17.71]],
    [[15.95,2.82,14.65],[12.7,4.50,17.63],[14.12,6.51,19.68],
      [8.95,8.21,20.37],[4.87,1.54,19.59],[11.28,2.04,26.59],[8.61,4.18,25.58]],
  ];
  const ray=new Raycaster();
  for(const [i,eye] of eyes.entries())for(const target of aims[i]){
    const origin=new Vector3(...eye),d=new Vector3(...target).sub(origin);
    ray.far=d.length()-.1;ray.set(origin,d.normalize());
    assert.equal(ray.intersectObject(g,true).length,0,JSON.stringify(target));
  }
});
