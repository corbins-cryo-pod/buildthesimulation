import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {BNC_ACQUISITION_AUDIT,BNC_ACQUISITION_PORTS} from '../src/lib/crystal-palace/bnc-aux-acquisition.js';

const publicRoot=new URL('../public/',import.meta.url);
const palaceRoot=new URL('models/crystal-palace-vr/',publicRoot);
const cache=new Map();
async function load(url){
  if(!cache.has(url.href))cache.set(url.href,(async()=>{
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    // Tests are about shipped mesh registration, not embedded image decoding.
    loader.register(()=>({name:'aux-coordinate-check',loadTexture:async()=>new Texture()}));
    const bytes=await readFile(url);
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scene.updateWorldMatrix(true,true);return scene;
  })());
  return cache.get(url.href);
}
function points(root,{inverse,exclude}={}){
  const v=new Vector3(),all=[];
  root.traverse(o=>{
    if(!o.isMesh||exclude?.test(o.name))return;
    const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
      if(inverse)v.applyMatrix4(inverse);
      all.push(v.clone());
    }
  });
  return all;
}
function ring(points,[x,y,z],radius,tol){
  const angles=new Set();
  for(const p of points){
    const dx=p.x-x,dy=p.y-y,dz=p.z-z;
    if(Math.hypot(Math.hypot(dx,dy)-radius,dz)>tol)continue;
    angles.add(Math.round(Math.atan2(dy,dx)*70));
  }
  return angles.size;
}
const rows=Object.values(BNC_ACQUISITION_PORTS).flat();

test('the acquisition cohort does not create fictitious AUX, SPI, or timing signal routes',()=>{
  assert.deepEqual(rows.filter(p=>p.routable).map(p=>[p.deviceId,p.id,p.direction,p.signal]),[
    ['10-09','digital-in-1','input','trigger'],['10-09','digital-in-2','input','trigger'],
    ['10-09','analog-in-1','input','analog'],['10-09','analog-in-2','input','analog'],
  ]);
  assert.ok(!Object.hasOwn(BNC_ACQUISITION_PORTS,'10-04'));
  const [sampleClock]=BNC_ACQUISITION_PORTS['10-10'];
  assert.equal(sampleClock.id,'clock-out');
  assert.equal(sampleClock.signal,'reference');
  assert.equal(sampleClock.routable,false);
  for(const p of rows){
    assert.equal(p.connector,'BNC');
    assert.equal(p.gender,'female');
    assert.equal(p.portId,p.id);
    assert.deepEqual(p.normal,[0,0,Math.sign(p.stationPosition[2])]);
    assert.deepEqual(p.signalKinds,[p.signal]);
  }
  assert.match(BNC_ACQUISITION_AUDIT['10-04'][2],/six groups of two/i);
  assert.match(BNC_ACQUISITION_AUDIT['10-09'][2],/rear order/i);
});

for(const [id,ports] of Object.entries(BNC_ACQUISITION_PORTS)){
  test(id+' endpoints match individual metal rims in standalone, Palace overview and live LOD tile',async()=>{
    const asset=await load(new URL(ports[0].modelPath.slice(1),publicRoot));
    const named=asset.getObjectByName(ports[0].modelNode);
    assert.ok(named?.isMesh,'actual named standalone rim');
    const geo=points(named);
    const standaloneRadius=id==='10-09'?.0061:.0047;
    const stationRadius=id==='10-09'?.0048:.0066;
    for(const p of ports)assert.ok(ring(geo,p.position,standaloneRadius,.00007)>=19,p.id);
    for(const [file,detailed] of [['machines-grab.glb',false],['equipment-grab/'+ports[0].stationCell+'.glb',true]]){
      const root=await load(new URL(file,palaceRoot));
      let station;root.traverse(o=>{if(o.userData.equipmentId===id)station=o;});
      assert.ok(station?.userData.equipmentBasis);
      const inverse=new Matrix4().fromArray(station.userData.equipmentBasis).invert();
      const check=points(station,{inverse});
      for(const p of ports){
        const sectors=ring(check,p.stationPosition,stationRadius,detailed?.00024:.00038);
        // Overview simplification really retains only a few radial vertices;
        // the actual streamed detail tile must still meet a full rim check.
        assert.ok(sectors>=(detailed?19:3),p.id+' '+file+' '+sectors);
      }
    }
  });
}
