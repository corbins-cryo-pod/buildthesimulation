import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Matrix4, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';
import {createExteriorWalk} from '../src/lib/crystal-palace/exterior-walk.js';
import {admitsExteriorVolume} from '../src/lib/crystal-palace/exterior-sightlines.js';
import {createExteriorLitter} from '../src/lib/crystal-palace/exterior-litter.js';

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'litter-geometry-test',loadTexture:async()=>new Texture()}));
const read=path=>readFile(new URL('../'+path,import.meta.url));

for(const detailed of [false,true])test((detailed?'Detailed':'Lightweight')+' forest litter follows dry soil clear of paths and protected views',async()=>{
  const bytes=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>
    read('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))):
    await read('public/models/crystal-palace-vr/forest.glb');
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {group,walk,samplePlantableGround}=createRefinedExterior(scene,{walking:true,detailed});
  const layer=group.children.find(node=>node.userData.litter);
  assert.equal(layer.children.length,4);
  const matrix=new Matrix4(),point=new Vector3(),sectors=new Set();
  let fragments=0,triangles=0;
  for(const mesh of layer.children) {
    assert.ok(mesh.isInstancedMesh && !mesh.castShadow && !mesh.material.transparent && !mesh.material.map);
    assert.equal(mesh.receiveShadow,detailed);
    assert.equal(mesh.instanceColor.count,mesh.count);
    assert.ok(mesh.count>8);
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));
    const p=mesh.geometry.attributes.position;
    fragments+=mesh.count;
    triangles+=mesh.geometry.index.count/3*mesh.count;
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      let contact=Infinity;
      for(let j=0;j<p.count;j++) {
        point.fromBufferAttribute(p,j).applyMatrix4(matrix);
        const {x,y,z}=point;
        const ground=samplePlantableGround(x,z);
        assert.ok(Number.isFinite(ground),'dry soil below each fragment');
        assert.ok(!walk.contains(x,z,.17));
        assert.ok(admitsExteriorVolume(x,y,z,0,0),'protected views and door pads remain clear');
        assert.ok(y-ground>-.015 && y-ground<.13,'no buried or floating tips');
        contact=Math.min(contact,y-ground);
        sectors.add(Math.floor(8*(Math.atan2(z,x)+Math.PI)/(Math.PI*2)));
      }
      assert.ok(contact<.01,'each fragment contacts the slope within a centimetre');
    }
  }
  assert.deepEqual(layer.userData.litter,{fragments,triangles});
  assert.equal(sectors.size,8);
  assert.ok(fragments>(detailed?380:180));
  assert.ok(triangles<(detailed?32000:10000));
});

test('drifts are repeatable and avoid unsupported slopes, standing water and missing soil',()=>{
  const walk=createExteriorWalk({sampleGround:()=>-.14,sampleWater:()=>null});
  for(const sampleGround of [undefined,()=>null,()=>NaN,(x,z)=>2*x-z]) {
    assert.equal(createExteriorLitter({sampleGround,walk}).children.length,0);
  }
  const sampleGround=(x,z)=>x<0?null:-.14+z*.04;
  const a=createExteriorLitter({sampleGround,walk}),b=createExteriorLitter({sampleGround,walk});
  assert.ok(a.children.length);
  for(const [i,mesh] of a.children.entries()) {
    assert.deepEqual(mesh.instanceMatrix.array,b.children[i].instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor.array,b.children[i].instanceColor.array);
    for(let j=0;j<mesh.count;j++)assert.ok(mesh.instanceMatrix.array[j*16+12]>0);
  }
});
