import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorTerrain} from '../src/lib/crystal-palace/exterior-terrain.js';
import {admitsExteriorVolume} from '../src/lib/crystal-palace/exterior-sightlines.js';
import {createExteriorFloorDetails as build} from '../src/lib/crystal-palace/exterior-floor-details.js';

const slopes=(x,z)=>x*.04-z*.095;
const options={sampleGround:slopes};

test('a discontinuous nurse-wood layer is rooted on every bank and fits one opaque draw',()=>{
  for(const detailed of [false,true]){
    const g=build({...options,detailed}), s=g.userData.floorDetails;
    assert.ok(s.logs>=14 && s.hollows>0 && s.hollows<s.logs);
    assert.ok(s.brackets>s.logs && s.brackets<s.logs*8);
    assert.equal(new Set(s.anchors.map(([x,_,z])=>Math.sign(x)+':'+Math.sign(z))).size,4);
    assert.ok(s.anchors.every(([x,y,z])=>slopes(x,z)===y));
    assert.equal(g.children.length,1);
    const mesh=g.children[0],geo=mesh.geometry;
    assert.ok(!mesh.castShadow && !mesh.receiveShadow && !mesh.material.transparent && !mesh.material.map);
    assert.equal(geo.index.count/3,s.triangles);
    assert.ok(s.triangles<(detailed?16000:8000));
    for(const v of geo.attributes.normal.array)assert.ok(Number.isFinite(v));
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(Math.hypot(x,z)>15.47);
      // The trunk shoulders, broken wood and fungi stay close to the hillside;
      // this is a layer of ground details, not suspended scenery.
      assert.ok(y-slopes(x,z)<.98 && y-slopes(x,z)>-.27);
    }
  }
});
test('dry supports are required; missing ground, steep ledges and unresolved inputs emit no mesh',()=>{
  for(const sampleGround of [undefined,()=>NaN,()=>null,(x,z)=>40*x+130*z]){
    assert.equal(build({sampleGround}).children.length,0);
  }
  const bank=build({sampleGround:(x,z)=>x<0?null:slopes(x,z)});
  assert.ok(bank.userData.floorDetails.logs>0&&bank.userData.floorDetails.anchors.every(([x])=>x>0));
});
test('both tiers preserve fallen trunk positions, and construction is deterministic',()=>{
  const a=build(options),b=build(options),c=build({...options,detailed:true});
  assert.deepEqual(a.userData.floorDetails.anchors,c.userData.floorDetails.anchors);
  assert.deepEqual(a.children[0].geometry.attributes.position.array,b.children[0].geometry.attributes.position.array);
  assert.ok(c.userData.floorDetails.triangles>a.userData.floorDetails.triangles);
});

test('every visible wood or fungus vertex stays on plantable dry release terrain outside optical reserves',async()=>{
  const source=new URL('../',import.meta.url);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only-floor-check',loadTexture:async()=>new Texture()}));
  for(const detailed of [false,true]){
    const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(n=>
      readFile(new URL('payloads/crystal-palace-forest/forest-detail-part-0'+n+'.bin',source))))):
      await readFile(new URL('public/models/crystal-palace-vr/forest.glb',source));
    const forest=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
    const terrain=createExteriorTerrain(forest,{detailed});
    const sampleGround=(x,z)=>{
      const h=terrain.sampleGround(x,z),w=terrain.sampleWater(x,z),r=terrain.sampleRock(x,z);
      return !Number.isFinite(h)||(Number.isFinite(w)&&w>=h-.04)||(Number.isFinite(r)&&r>h+.09)?null:h;
    };
    const layer=build({sampleGround,detailed}),p=layer.children[0].geometry.attributes.position;
    assert.ok(layer.userData.floorDetails.logs>=14);
    const sectors=new Set();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      assert.ok(Number.isFinite(sampleGround(x,z)),'only dry soil below wood');
      assert.ok(admitsExteriorVolume(x,y,z,0,0),'no wood blocks the protected views');
      sectors.add((Math.floor((Math.atan2(z,x)+Math.PI/8)/(Math.PI/4))+8)%8);
    }
    assert.equal(sectors.size,8);
  }
});
