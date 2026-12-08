import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Raycaster,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {createBncPatchState} from '../src/lib/crystal-palace/bnc-patch-state.js';
import {BNC_RECONSTRUCTED_OPTICS_PORTS as catalog,prepareReconstructedOptics as prepare} from '../src/lib/crystal-palace/bnc-reconstructed-optics.js';

const ports=catalog['11-03'];
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'geometry-only-otpg-check',loadTexture:async()=>new Texture()}));
const read=path=>readFile(new URL('../public'+path,import.meta.url));
async function load(path=ports[0].modelPath){
  const b=await read(path);
  return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
function station(scene){
  let found;scene.traverse(node=>{if(node.userData.equipmentId==='11-03')found=node;});
  assert.ok(found);scene.updateWorldMatrix(true,true);return found;
}
function rayTo(st,row,x=0,y=0){
  const basis=st.matrixWorld.clone().multiply(new Matrix4().fromArray(st.userData.equipmentBasis));
  const {stationPosition:p}=row;
  const from=new Vector3(p[0]+x,p[1]+y,p[2]+.03).applyMatrix4(basis);
  const n=new Vector3(0,0,-1).transformDirection(basis);
  const hit=new Raycaster(from,n,0,.082).intersectObject(st,true)[0];
  return hit&&{node:hit.object.name,z:hit.point.clone().applyMatrix4(basis.invert()).z};
}
function trianglesOf(geom){
  const idx=geom.index,keys=[];
  for(let i=0;i<idx.count;i+=3)keys.push([idx.getX(i),idx.getX(i+1),idx.getX(i+2)].join(','));
  return keys;
}
test('only the matching Detailed variant has replacements; Lightweight never exposes a target',async()=>{
  const s=await load('/models/crystal-palace-vr/machines-grab.glb'),st=station(s);
  const before=st.children.slice();
  assert.deepEqual(prepare(s),{applied:false,removedTriangles:0});
  assert.deepEqual(st.children,before);
  assert.equal(st.userData.bncReconstruction,undefined);
  assert.ok(ports.every(p=>rayTo(st,p).z<.037));
  for(const [i,p] of ports.entries()){
    assert.equal(p.portId,'ch-'+(i+1));
    assert.match(p.source,/OTPG_MANUAL-V1\.1\.1\.pdf/);
    assert.equal(p.detailOnly,true);
    assert.equal(p.direction,'bidirectional');assert.equal(p.routable,false);
    assert.equal(p.placementConfidence,'reconstructed');
  }
});
test('the retrofit removes only 194 former blind cap triangles and adds four matching recessed mouths',async()=>{
  const s=await load(),st=station(s);
  const cap=st.getObjectByName('mesh_8'),original=cap.geometry,old=trianglesOf(original);
  const before=rayTo(st,ports[3],.0276),base=ports.map(p=>rayTo(st,p));
  assert.ok(base.every(h=>h.node==='mesh_8'&&h.z>.0448&&h.z<.04515));
  const results=prepare(s);assert.deepEqual(results,{applied:true,removedTriangles:194});
  assert.equal(st.userData.bncReconstruction,ports[0].requiredReconstruction);
  const newer=trianglesOf(cap.geometry),baseline=new Set(old),retained=new Set(newer);
  assert.ok(newer.every(t=>baseline.has(t)),'only source-defined indices survive the cap rewrite');
  assert.equal(old.length-newer.length,194);
  const map=new Matrix4().fromArray(st.userData.equipmentBasis).invert().multiply(cap.matrixWorld);
  const totals=[0,0,0,0];
  for(const row of old.filter(t=>!retained.has(t))){
    const corners=row.split(',').map(Number).map(v=>new Vector3().fromBufferAttribute(original.attributes.position,v).applyMatrix4(map));
    const col=ports.findIndex(({position:p})=>corners.every(v=>Math.hypot(v.x-p[0],v.y-p[1])<.00515));
    assert.ok(col>=0&&corners.every(v=>v.z>.04379&&v.z<.04521),'all removed facets belong to one of four former cap volumes');
    totals[col]++;
  }
  assert.deepEqual(totals,[44,44,50,56]);
  for(const p of ports){
    const center=rayTo(st,p),lip=rayTo(st,p,.0045),needle=rayTo(st,p,.00063),inside=rayTo(st,p,.0021);
    assert.equal(lip.node,'Reconstructed BNC rims');assert.ok(Math.abs(lip.z-p.stationPosition[2])<.00012);
    assert.equal(center.node,'Recessed dielectric inserts');assert.ok(lip.z-center.z>.0033);
    assert.equal(needle.node,'Recessed female center contacts');assert.ok(lip.z-needle.z>.0018);
    assert.equal(inside.node,'Recessed dielectric inserts');assert.ok(lip.z-inside.z>.0029);
  }
  assert.deepEqual(rayTo(st,ports[3],.0276),before,'the offset USB area is untouched');
  assert.deepEqual(prepare(s),{applied:false,removedTriangles:0},'preparation is idempotent');
});
test('pose-following uses the same registered basis, but never simulates an assumed channel direction',async()=>{
  const s=await load(),old=station(s);
  assert.equal(prepare(s).applied,true);
  const targets=createEquipmentTargets();
  targets.setDefaultPoses({'11-03':[.8,0,-.5,1.7]});
  targets.register(s);
  const node=targets.portFrame('11-03',true);assert.equal(node,old);
  node.updateWorldMatrix(true,true);
  for(const p of ports)assert.equal(rayTo(node,p,0,.0045).node,'Reconstructed BNC rims');
  const state=createBncPatchState(ports),link=state.connect(ports[0],ports[1]);
  assert.equal(link.ok,true);assert.equal(link.cable.physical.status,'connected');
  assert.equal(link.cable.signal.status,'unknown');
  targets.dispose();
});
