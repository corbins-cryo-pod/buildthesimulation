import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {Vector3,Raycaster,ShaderLib,Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {PALM_SPECIMENS,createExteriorPalms} from '../src/lib/crystal-palace/exterior-palms.js';

// This exercises the actual released forest footprint and Y scale. A placement
// over the creek must be rejected, not anchored to the soil beneath its water.
async function realGround(asset){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
  const bytes=await readFile(new URL('../public/models/crystal-palace-vr/'+asset,import.meta.url));
  const model=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
  model.updateMatrixWorld(true);
  const soil=[],water=[];
  model.traverse(o=>{if(!o.isMesh)return;const label=[o.name,o.parent?.name,...[].concat(o.material).map(m=>m.name)].join(' ');
    if(/wrapped ridge soil|forest floor/i.test(label))soil.push(o);
    if(/forest water|cascade film/i.test(label))water.push(o);
  });
  assert.ok(soil.length>0);const ray=new Raycaster();
  const ground=(x,z)=>{ray.set(new Vector3(x,65,z),new Vector3(0,-1,0));const y=ray.intersectObjects(soil,false)[0]?.point.y,wy=ray.intersectObjects(water,false)[0]?.point.y;return Number.isFinite(y)&&!(wy>=y-.04)?y:null;};
  return {ground,model};
}

test('seven source specimens retain their order, terrestrial anchors and approach clearance in the Palace forest',async()=>{
  const {ground,model}=await realGround('forest.glb'), g=createExteriorPalms({sampleGround:ground});
  assert.deepEqual(g.userData.skipped,[]);
  assert.deepEqual(g.userData.specimens.map(s=>s.id),['bottle','blue','foxtail','royal','ruffled','triangle','bismarck']);
  assert.equal(new Set(g.userData.specimens.map(s=>s.taxon)).size,7);
  // A south-facing rank by itself is insufficient: many south-side locations
  // are hidden behind the original, immutable, baked tree line.
  const eye=new Vector3(.8,1.85,16.9);
  for(const {id,crown} of g.userData.specimens){
    const aim=new Vector3(...crown).sub(eye),distance=aim.length();
    const ray=new Raycaster(eye,aim.normalize(),.05,distance-.1);
    assert.equal(ray.intersectObject(model,true).length,0,id+' crown must be on the near side of legacy vegetation');
  }
  const actualAz=g.userData.specimens.map(({base:[x,,z]})=>Math.atan2(z-16.9,x-.8));
  for(const a of actualAz)assert.ok(a>-.21 && a<1.1,'inside source southeast camera arc');
  for(let i=1;i<actualAz.length;i++)assert.ok(actualAz[i]>actualAz[i-1], 'southward panorama follows the source ordering');
  for(const {base:[x,y,z]} of g.userData.specimens){assert.ok(Math.abs(y-ground(x,z))<.04);assert.ok(z>0 && Math.abs(x)>3.4 && Math.hypot(x,z)>18.6);}
});

test('both detail tiers are true static 3D meshes with a strictly bounded VR rendering cost',()=>{
  let lastCount;
  for(const detailed of [false,true]){
    const g=createExteriorPalms({detailed,sampleGround:(x,z)=>new Vector3(x,z*.125,z)});
    assert.equal(g.children.length,3);assert.equal(new Set(g.children.map(m=>m.material)).size,1);
    const count=g.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
    assert.ok(count>0 && count<=(detailed?20500:12200),String(count));
    if(lastCount)assert.ok(count>lastCount);lastCount=count;
    for(const m of g.children){
      const g=m.geometry;
      assert.equal(m.castShadow,false);assert.equal(m.material.transparent,false);assert.equal(m.material.map,null);
      for(const k of ['position','normal','color'])assert.ok(g.attributes[k].array.every(Number.isFinite),k);
      assert.ok(g.boundingBox.max.y>g.boundingBox.min.y+2);
      assert.ok(g.index.array.every(k=>k<g.attributes.position.count));
      const scatter=g.getAttribute('palmScatter');
      assert.equal(scatter.count,g.attributes.position.count);
      assert.ok(scatter.normalized && scatter.array[0]===0 && scatter.array.some(v=>v>0));
    }
    for(const spec of g.userData.specimens){
      const mesh=g.children[spec.batchIndex],a=mesh.geometry.attributes.position,indices=mesh.geometry.index.array;
      const used=new Set(indices.slice(spec.indexStart,spec.indexStart+spec.indexCount));
      for(const index of used){const x=a.getX(index),z=a.getZ(index);assert.ok(Math.hypot(x,z)>16.5,'full palms clear Palace glazing');
        assert.ok(Math.abs(x)>2.8,'leaves and trunks clear the south approach');}
    }
  }
});

test('sampler failure does not float palms or fabricate a grade',()=>{
  const bismarck=PALM_SPECIMENS.at(-1);
  const last=createExteriorPalms({sampleGround:(x,z)=>x===bismarck.x&&z===bismarck.z?0:null});
  assert.deepEqual(last.userData.specimens.map(s=>[s.id,s.batchIndex]),[['bismarck',0]]);
  assert.ok(last.children[0].geometry.index.count>0);
  for(const invalid of [()=>null,()=>undefined,()=>NaN,()=>({y:Infinity})]){
    const g=createExteriorPalms({sampleGround:invalid});
    assert.equal(g.children.length,0);assert.equal(g.userData.skipped.length,PALM_SPECIMENS.length);
  }
});

test('only the palm shader derives blade lighting from the Palace lights, with zero emissive light',()=>{
  const material=createExteriorPalms({sampleGround:()=>0}).children[0].material;
  const shader={...ShaderLib.lambert};
  material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/vPalmScatter = palmScatter/);
  assert.match(shader.fragmentShader,/vPalmScatter \* saturate\( \.26 - \.74 \* facingLight \)/);
  assert.match(shader.fragmentShader,/vPalmScatter \) \* getHemisphereLightIrradiance/);
  assert.equal(material.emissive.getHex(),0);
});
