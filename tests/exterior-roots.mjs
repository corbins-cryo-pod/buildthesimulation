import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {BoxGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createExteriorRoots} from '../src/lib/crystal-palace/exterior-roots.js';
import {createRefinedExterior} from '../src/lib/crystal-palace/exterior-scene.js';
import {admitsExteriorVolume} from '../src/lib/crystal-palace/exterior-sightlines.js';

test('roots require visible bark on dry, continuous, unoccupied terrain',()=>{
  const forest=new Group(), g=new BoxGeometry(.8,2.2,.8);
  g.setAttribute('color',new Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.5),3));
  forest.position.set(20,1,5);
  forest.add(new Mesh(g,new MeshStandardMaterial({name:'Weathered banyan cortex and fluted bark'})));
  const original=g.attributes.position.array.slice();
  const build=opts=>createExteriorRoots({forest,sampleGround:()=>0,detailed:true,...opts});
  const first=build();
  assert.ok(first.children.length>0);
  assert.deepEqual(first.userData.hosts,build().userData.hosts);
  assert.equal(build({sampleGround:()=>null}).children.length,0);
  assert.equal(build({sampleWater:()=>.03}).children.length,0);
  assert.equal(build({walk:{contains:()=>true}}).children.length,0);
  forest.visible=false;
  assert.equal(build().children.length,0);
  assert.deepEqual(g.attributes.position.array,original);
});

const load=file=>readFile(new URL('../'+file,import.meta.url));
for(const detailed of [false,true]) test((detailed?'Detailed':'Lightweight')+' roots join real bark to soil outside the boardwalk',async()=>{
  const glb=detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(i=>
    load('payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin')))) :
    await load('public/models/crystal-palace-vr/forest.glb');
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
  const {scene}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
  const {group,sampleDryGround,walk}=createRefinedExterior(scene,{detailed,walking:true,
    report:(name,error)=>assert.fail(name+' '+error)});
  const roots=group.getObjectByName('Forest floor | fluted roots and bark gardens');
  const {hosts}=roots.userData;
  assert.ok(hosts.length>=(detailed?16:5));
  assert.ok(hosts.filter(h=>h.rootlet).length>=hosts.length/2);
  assert.ok(!detailed || hosts.some(h=>h.epiphyte));
  const key=p=>p.map(Math.fround).join(',');
  const attachments=new Set(hosts.map(h=>key(h.bark)));
  const material=new Set(), a=new Vector3(),b=new Vector3(),c=new Vector3();
  scene.traverseVisible(m=>{
    if(!/Fig bark|Weathered banyan/.test(m.material?.name))return;
    material.add(m.material);
    const {index,attributes:{position}}=m.geometry;
    const read=(p,i)=>p.fromBufferAttribute(position,index.getX(i)).applyMatrix4(m.matrixWorld);
    for(let i=0;i<index.count && attachments.size;i+=3) {
      read(a,i);read(b,i+1);read(c,i+2);
      if(Math.hypot(a.x,a.z)>29||a.y>11)continue;
      const centroid=a.add(b).add(c).multiplyScalar(1/3);
      attachments.delete(key(centroid.toArray()));
    }
  });
  assert.equal(attachments.size,0,'every root begins on a real bark triangle');
  const required=new Set();
  for(const {bark,tip,rootlet} of hosts) {
    required.add(key(bark));
    for(const end of [tip,rootlet].filter(Boolean)) {
      const [x,y,z]=end,soil=sampleDryGround(x,z);
      assert.ok(Number.isFinite(soil) && y<soil && y>soil-.06);
      required.add(key(end));
    }
  }
  let triangles=0;
  assert.ok(roots.children.length<=8);
  for(const mesh of roots.children) {
    const {attributes:{position,normal,uv},index,userData}=mesh.geometry;
    assert.ok(mesh.receiveShadow && !mesh.castShadow && mesh.frustumCulled);
    assert.ok(material.has(mesh.material)||userData.leafCoordinates);
    triangles+=index.count/3;
    for(let i=0;i<position.count;i++) {
      const {x,y,z}=a.fromBufferAttribute(position,i);
      assert.ok(admitsExteriorVolume(x,y,z,0,0) && !walk.contains(x,z,.15));
      assert.ok(Number.isFinite(sampleDryGround(x,z)));
      assert.ok(Number.isFinite(uv.getX(i)+uv.getY(i)));
      assert.ok(b.fromBufferAttribute(normal,i).lengthSq()>.99);
      if(material.has(mesh.material))required.delete(key(a.toArray()));
    }
    for(let j=0;j<index.count;j+=3){
      a.fromBufferAttribute(position,index.getX(j));
      b.fromBufferAttribute(position,index.getX(j+1));
      c.fromBufferAttribute(position,index.getX(j+2));
      assert.ok(b.sub(a).cross(c.sub(a)).length()>1e-7);
    }
  }
  assert.equal(required.size,0,'rendered wood contains the surveyed junctions and buried tips');
  assert.ok(triangles<=(detailed?10512:3328));
});
