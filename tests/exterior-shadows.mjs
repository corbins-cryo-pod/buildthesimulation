import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {
  BoxGeometry, DoubleSide, Group, InstancedMesh, Matrix4, MeshLambertMaterial,
  PerspectiveCamera, Raycaster, Scene, Texture, Vector3
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';
import {createExteriorShadows} from '../src/lib/crystal-palace/exterior-shadows.js';
import {createPlantVisibility} from '../src/lib/crystal-palace/exterior-visibility.js';
import {createPalaceDaylight} from '../src/lib/crystal-palace/palace-daylight.js';

test('off-camera trees retain their original world-space shadow after visible instances compact',()=>{
  const garden=new Group();
  garden.userData.midstorySites=[];
  garden.position.x=1.25;
  const trees=new InstancedMesh(new BoxGeometry(1,2,1),new MeshLambertMaterial(),3);
  trees.position.y=3;
  trees.setMatrixAt(0,new Matrix4().makeTranslation(0,0,20));
  trees.setMatrixAt(1,new Matrix4().makeTranslation(0,0,-21));
  trees.setMatrixAt(2,new Matrix4().makeTranslation(0,0,60));
  garden.add(trees);
  const original=trees.instanceMatrix.array.slice();
  const shadows=createExteriorShadows(null,garden);
  assert.deepEqual(trees.instanceMatrix.array,original);
  assert.equal(shadows.userData.shadows.midstoryTrees,2);
  const [proxy]=shadows.children;
  shadows.updateMatrixWorld(true);
  const positions=proxy.geometry.attributes.position;
  const snapshot=positions.array.slice();
  const camera=new PerspectiveCamera(60,1,.1,100);
  camera.updateMatrixWorld(true);
  createPlantVisibility(garden,shadows)(camera);
  assert.equal(trees.count,1);
  assert.deepEqual(positions.array,snapshot);
  const first=new Vector3().fromBufferAttribute(positions,0).applyMatrix4(proxy.matrixWorld);
  const expected=new Vector3().fromBufferAttribute(trees.geometry.attributes.position,0).add(new Vector3(1.25,3,20));
  assert.ok(first.distanceTo(expected)<.002);
  trees.castShadow=true;
  assert.equal(createExteriorShadows(null,garden).children.length,0);
  trees.castShadow=false;
  trees.visible=false;
  assert.equal(createExteriorShadows(null,garden).children.length,0);
});

async function releasePlanting(detailed) {
  const part=i=>readFile(new URL('../payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin',import.meta.url));
  const bytes=detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(part)))
    : await readFile(new URL('../public/models/crystal-palace-vr/forest.glb',import.meta.url));
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const daylight=createPalaceDaylight({scene:new Scene(),renderer:{shadowMap:{}},detailed});
  daylight.prepareModel('forest',scene);
  const {group,walk,samplePlantableGround}=createRefinedExterior(scene,{detailed,walking:true,
    report:(name,error)=>assert.fail(name+' '+error)});
  const shadows=createExteriorShadows(scene,group);
  shadows.updateMatrixWorld(true);
  return {shadows,group,daylight,walk,samplePlantableGround};
}

test('lightweight forest keeps its original canopy cards with a reduced palm and tree shadow batch',async()=>{
  const {shadows,daylight}=await releasePlanting(false);
  const {leaves,palmBatches,midstoryTrees}=shadows.userData.shadows;
  assert.ok(leaves===0 && palmBatches===3 && midstoryTrees>0);
  assert.equal(shadows.children.length,1);
  assert.ok(shadows.children[0].geometry.index.count/3<16000);
  daylight.dispose();
});

test('release canopy filters moving sunlight on the floor, deck and soil in one compact depth draw',async()=>{
  const {shadows,group,daylight,walk,samplePlantableGround}=await releasePlanting(true);
  const {leaves,palmBatches,midstoryTrees}=shadows.userData.shadows;
  assert.ok(leaves>5000 && palmBatches===3 && midstoryTrees>0);
  group.traverse(o=>{ if(o.isMesh)assert.equal(o.castShadow,false); });
  assert.equal(shadows.children.length,1);
  const [proxy]=shadows.children;
  const {attributes,index}=proxy.geometry;
  assert.deepEqual(Object.keys(attributes),['position']);
  assert.ok(index.count/3<50000);
  assert.ok(index.array.byteLength+attributes.position.array.byteLength<700000);
  assert.equal(proxy.count,0);
  assert.ok(proxy.castShadow && !proxy.receiveShadow);
  assert.equal(proxy.material.shadowSide,DoubleSide);
  assert.ok(!proxy.material.colorWrite && !proxy.material.depthWrite);

  // Sample the same physical locations twice, facing the actual directional
  // light. Both lit gaps and occluded patches should occur on each surface.
  const ray=new Raycaster();
  proxy.material.side=proxy.material.shadowSide;
  function coverage(hour) {
    daylight.update(hour);
    ray.ray.direction.subVectors(daylight.sun.position,daylight.sun.target.position).normalize();
    proxy.onBeforeShadow();
    assert.equal(proxy.count,1);
    const samples=[[],[],[]];
    for(let i=0;i<24;i++) {
      const angle=i*2.399963;
      for(const [layer,r] of [13*Math.sqrt((i+1)/24),18,21].entries()) {
        const x=r*Math.cos(angle), z=r*Math.sin(angle);
        const y=layer===0 ? .03 : layer===1 ? walk.floorAt(x,z) : samplePlantableGround(x,z);
        if(!Number.isFinite(y))continue;
        ray.ray.origin.set(x,y+.03,z);
        samples[layer].push(ray.intersectObject(proxy,false).length>0);
      }
    }
    proxy.onAfterShadow();
    assert.equal(proxy.count,0);
    return samples;
  }
  const morning=coverage(9.5), afternoon=coverage(14.5);
  for (const [i,values] of morning.entries()) {
    const combined=values.concat(afternoon[i]);
    const hits=combined.filter(Boolean).length;
    assert.ok(hits>0 && hits<combined.length/2);
    assert.notDeepEqual(values,afternoon[i]);
  }
  daylight.dispose();
});
