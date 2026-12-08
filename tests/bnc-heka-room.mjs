import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {BNC_HEKA_ROOM_PORTS as portsByDevice,prepareHekaRoomBnc as prepare} from '../src/lib/crystal-palace/bnc-heka-room.js';

const ports=portsByDevice['10-04'];
const untouched={applied:false,removedTriangles:0};
async function load(path=ports[0].modelPath){
  const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  l.register(()=>({name:'heka-room-native-geo',loadTexture:async()=>new Texture()}));
  const b=await readFile(new URL('../public'+path,import.meta.url));
  return (await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
function measure(st,x,y){
  const basis=new Matrix4().fromArray(st.userData.equipmentBasis);
  const origin=new Vector3(x,y,.182).applyMatrix4(basis);
  const ray=new Raycaster(origin,new Vector3(0,0,-1).transformDirection(basis),0,.08);
  const h=ray.intersectObject(st,true)[0];
  return h&&{name:h.object.name,z:h.point.applyMatrix4(basis.invert()).z};
}
function triangles(geom){
  const a=geom.index,keys=[];
  for(let i=0;i<a.count;i+=3)keys.push([a.getX(i),a.getX(i+1),a.getX(i+2)].join(','));
  return keys;
}
test('only four named, documentary, Detailed Palace endpoints; no standalone or reduced model patch',async()=>{
  const [standalone,overview]=await Promise.all([load('/equipment/10-04/epc10.glb'),load('/models/crystal-palace-vr/machines-grab.glb')]);
  assert.deepEqual(prepare(standalone),untouched);
  assert.deepEqual(prepare(overview),untouched);
  assert.deepEqual(ports.map(({id,direction,signal})=>[id,direction,signal]),[
    ['v-monitor','output','analog'],['i-monitor-filter-1','output','analog'],
    ['i-monitor-filter-2','output','analog'],['trigger-in','input','trigger'],
  ]);
  assert.ok(ports.every(p=>p.detailOnly&&!p.routable&&p.requiredReconstruction&&p.modelPath.includes('equipment-grab')));
  assert.ok(ports.every(p=>p.connector==='BNC'&&p.gender==='female'&&p.placementConfidence==='reconstructed'));
});
test('actual cell-54 cap fingerprint yields four recessed rims and preserves its neighboring sockets',async()=>{
  const s=await load(),st=s.getObjectByName('Station_10-04');
  s.updateWorldMatrix(true,true);
  const cap=st.getObjectByName('mesh_8'),before=triangles(cap.geometry);
  const beforePoints=ports.map(({position:[x,y]})=>measure(st,x,y));
  assert.ok(beforePoints.every(m=>m.name==='mesh_8'&&m.z>.15160&&m.z<.15190));
  const nextDoor=measure(st,-.229-.080,.052); // EXT VC, deliberately not modeled here.
  assert.deepEqual(prepare(s),{applied:true,removedTriangles:368});
  assert.equal(st.userData.bncReconstruction,ports[0].requiredReconstruction);
  assert.deepEqual(prepare(s),untouched);
  const after=triangles(cap.geometry),set=new Set(before);
  assert.equal(before.length-after.length,368);
  assert.ok(after.every(t=>set.has(t)));
  assert.deepEqual(measure(st,-.229-.080,.052),nextDoor,'neighbor stays physically unmodified');
  for(const p of ports){
    const [x,y,z]=p.stationPosition, rim=measure(st,x+.0054,y), recess=measure(st,x,y), contact=measure(st,x+.00067,y);
    assert.equal(rim.name,'HEKA monitor and trigger rims');
    assert.ok(Math.abs(rim.z-z)<.00007);
    assert.equal(recess.name,'HEKA recessed dielectrics');
    assert.ok(rim.z-recess.z>.0025);
    assert.equal(contact.name,'HEKA recessed contact rings');
    assert.ok(rim.z-contact.z>.0014);
  }
});
test('a changed cap signature leaves geometry untouched and no runtime gate set',async()=>{
  const s=await load(),st=s.getObjectByName('Station_10-04'),cap=st.getObjectByName('mesh_8');
  const a=cap.geometry.index.array;cap.geometry.setIndex(Array.from(a.slice(0,a.length-3)));
  assert.deepEqual(prepare(s),untouched);
  assert.equal(st.userData.bncReconstruction,undefined);
});
