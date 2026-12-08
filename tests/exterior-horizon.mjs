import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createExteriorHorizon, planHorizonTrees } from '../src/lib/crystal-palace/exterior-horizon.js';
import { indexExteriorSurfaces } from '../src/lib/crystal-palace/exterior-terrain.js';

const pi = Math.PI, tau=2*pi;
const angleTo = (a,b) => Math.abs(Math.atan2(Math.sin(a-b), Math.cos(a-b)));
const median = list => [...list].sort((a,b)=>a-b)[Math.floor(list.length/2)];

test('horizon has no canvas dependency, no fallback soil, and no geometry outside supplied ground',()=>{
  for (const opts of [{},{sampleGround:()=>null},{sampleGround:()=>NaN}]) {
    const g=createExteriorHorizon(opts);
    assert.equal(g.children.length,0);assert.equal(g.userData.horizonStats.triangles,0);
  }
  const hole=(x,z)=>x>40 && z<-20 ? .13*x-.04*z : null;
  const trees=planHorizonTrees(hole,true);
  assert.ok(trees.length>10);
  for(const t of trees) {
    assert.ok(t.x>40 && t.z< -20);
    assert.equal(t.y,hole(t.x,t.z));
    assert.ok(Math.hypot(t.x,t.z)-1.16*t.spread>52, 'no crown or trunk in the existing near grove');
    assert.ok(t.y< t.y+t.height);
  }
});

test('same far-tree roots, seeds and forms in both tiers; limited opaque/cullable geometry',()=>{
  const ground=(x,z)=>.01*x-.15*z;
  const base=planHorizonTrees(ground,false),more=planHorizonTrees(ground,true);
  assert.ok(base.length>=285 && more.length>=420);
  const coppice=base.filter(t=>t.form==='copse');
  assert.ok(coppice.length>=135 && coppice.length<base.length*.56,'short crowns fill gaps between taller trees');
  assert.ok(median(coppice.map(t=>t.height))<median(base.filter(t=>t.form!=='copse').map(t=>t.height))*.75,
    'short forest stratum remains visibly distinct from the overstory');
  assert.deepEqual(base,more.slice(0,base.length));
  assert.deepEqual(more,planHorizonTrees(ground,true));
  assert.deepEqual(new Set(base.map(t=>t.form)),new Set(['tiered','spreading','emergent','fig','palm','copse']));
  assert.ok(median(base.filter(t=>t.form==='emergent').map(t=>t.height))>29);
  for(const detailed of [false,true]){
    const g=createExteriorHorizon({sampleGround:ground,detailed}),s=g.userData.horizonStats;
    assert.equal(s.batches,4);
    assert.ok(s.triangles>16000 && s.triangles<(detailed?38000:24500));
    assert.deepEqual(new Set(g.children.map(m=>m.material)).size,1);
    for(const m of g.children){
      const geo=m.geometry,p=geo.getAttribute('position'), n=geo.getAttribute('normal'), c=geo.getAttribute('color');
      assert.ok(geo.boundingSphere.radius<180 && m.frustumCulled);
      assert.equal(m.material.transparent,false);assert.equal(m.castShadow,false);assert.equal(m.receiveShadow,false);
      assert.equal(m.material.fog,true);assert.equal(m.material.emissive.getHex(),0);
      assert.equal(p.count,n.count);assert.equal(p.count,c.count);
      const up=new Vector3();
      for(let i=0;i<p.count;i++){
        assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));
        assert.ok(up.fromBufferAttribute(n,i).length()>.99, 'well-defined crown and trunk normals');
      }
    }
  }
});

for(const detailed of [false,true])test('actual '+(detailed?'detailed':'lightweight')+
  ' forest: four depth bands wrap every quadrant, rise out of the east/south voids and leave a SE saddle',async()=>{
  const bytes=detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>readFile(
    new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url))))) :
    await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'distant-forest-ground-test',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {sampleGround,sampleWater}=indexExteriorSurfaces(scene);
  const dry=(x,z)=>{
    const h=sampleGround(x,z),w=sampleWater(x,z);
    return Number.isFinite(h) && !(Number.isFinite(w) && w>=h-.04) ? h : null;
  };
  const trees=planHorizonTrees(dry,detailed), count=Array.from({length:4},()=>Array(8).fill(0));
  for(const t of trees){
    count[t.band][Math.floor(((t.theta%tau+tau)%tau)/(tau/8))]++;
    assert.equal(t.y,dry(t.x,t.z));
  }
  assert.ok(count.every(band=>band.every(n=>n>=2)), 'even the intercardinal vistas have four depth layers');
  const se=trees.filter(t=>angleTo(t.theta,pi/4)<.29),outer=se.filter(t=>t.band>=2);
  assert.ok(median(se.filter(t=>t.band<=1).map(t=>t.y+t.height))<-.5,
    'descending near/middle floor crowns do not form a green wall at eye level');
  const center=median(outer.filter(t=>t.form!=='copse').map(t=>t.y+t.height));
  assert.ok(center<10,'a small bright overlook above the distant saddle');
  const flanks=trees.filter(t=>t.band===3 && (angleTo(t.theta,0)<.30 || angleTo(t.theta,pi/2)<.30));
  assert.ok(median(flanks.filter(t=>t.form!=='copse').map(t=>t.y+t.height))>center+8,'walls of the distant ravine frame both sides');
  assert.ok(flanks.some(t=>t.y+t.height>13),'rising fringe visible above the east/south ground-floor views');
});
