import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';

const load=path=>readFile(new URL('../'+path,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'fern-bank-geometry-test',loadTexture:async()=>new Texture()}));
for(const detailed of [false,true])test(`${detailed?'Detailed':'Lightweight'}: Fern Bank has a walkable view and planted 3D volume outside the path`,async()=>{
  const glb=detailed?Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>load('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))):await load('public/models/crystal-palace-vr/forest.glb');
  const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
  const errors=[];
  const {group,walk,sampleWater}=createRefinedExterior(scene,{detailed,walking:true,report:(...e)=>errors.push(e)});
  assert.deepEqual(errors,[]);
  const g=group.getObjectByName('Fern Bank | lush north boardwalk hillside');
  const stats=g.userData.fernBank;
  assert.ok(stats.instances>=120,JSON.stringify(stats));
  assert.ok(stats.drawCalls===5&&stats.triangles<69000,JSON.stringify(stats));
  const stop=walk.locations.find(p=>p.id==='fern-bank');
  assert.equal(walk.floorAt(stop.x,stop.z,stop.y),stop.y);
  assert.ok(walk.locations.find(p=>p.id==='cascade-terrace'));
  const m=new Matrix4(),root=new Vector3(),point=new Vector3();
  let tall=0;
  for(const mesh of g.children){
    assert.ok(mesh.isInstancedMesh&&!mesh.castShadow&&mesh.receiveShadow);
    const vertices=mesh.geometry.attributes.position;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);root.setFromMatrixPosition(m);
      assert.ok(root.x>=-10.05&&root.x<10&&root.z<-20&&root.z>-34);
      const water=sampleWater(root.x,root.z);
      assert.ok(!Number.isFinite(water)||water<root.y);
      let top=-Infinity;
      for(let j=0;j<vertices.count;j++){
        point.fromBufferAttribute(vertices,j).applyMatrix4(m);
        assert.ok(!walk.contains(point.x,point.z,.15),'no foliage enters the deck clearance');
        top=Math.max(top,point.y);
      }
      if(top-root.y>1.4)tall++;
    }
  }
  assert.ok(tall>=24,'eye-level foliage should read as large plants');
});
