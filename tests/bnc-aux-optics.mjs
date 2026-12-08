import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Matrix4,Texture,Vector3,Raycaster} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {BNC_AUX_OPTICS_PORTS as ports,BNC_AUX_OPTICS_AUDIT as audit} from '../src/lib/crystal-palace/bnc-aux-optics.js';

const read=path=>readFile(new URL('../public'+path,import.meta.url));
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(()=>({name:'geometry-only-optics-audit', loadTexture:async()=>new Texture()}));
const loads=new Map();
async function scene(path) {
  if(!loads.has(path))loads.set(path,(async()=>{
    const b=await read(path);
    const {scene:s}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
    s.updateMatrixWorld(true);return s;
  })());
  return loads.get(path);
}
function station(s,id){
  let o;s.traverse(node=>{if(node.userData.equipmentId===id)o=node;});
  assert.ok(o?.userData.equipmentBasis,'station is registered in shipped geometry '+id);
  return o;
}
function onFace(root,x,y,z,sign){
  const basis=new Matrix4().fromArray(root.userData.equipmentBasis),forward=new Vector3(0,0,sign).transformDirection(basis);
  const ray=new Raycaster(new Vector3(x,y,z+sign*.044).applyMatrix4(basis),forward.negate(),0,.10);
  const hit=ray.intersectObject(root,true)[0];
  return hit&&{point:hit.point.applyMatrix4(basis.invert()),node:hit.object.name};
}
test('the audit identifies all exact models and excludes solid-panel, optical, and LED endpoints',async()=>{
  assert.deepEqual(Object.keys(audit),['11-01','11-02','11-03','11-04','11-07']);
  assert.deepEqual(Object.keys(ports),['11-07']);
  assert.equal(ports['11-07'].length,1);
  const base='/models/crystal-palace-vr/equipment-grab/';
  for(const row of Object.values(audit)){
    assert.match(row.source,/^https:\/\//);
    assert.ok((await read(row.standaloneAsset)).length>1000);
    station(await scene(base+row.roomCell+'.glb'),row.deviceId);
  }
  const ld=station(await scene(base+'cell-43.glb'),'11-01');
  const laser=station(await scene(base+'cell-53.glb'),'11-02');
  for(const [obj,xx,yy,zz] of [[ld,-.06075,.015,-.0618],[ld,-.03275,.015,-.0618],
    [laser,-.09925,.015,-.05628],[laser,-.07125,.015,-.05628]]){
    const front=onFace(obj,xx,yy,zz,-1), offAxis=onFace(obj,xx+.002,yy,zz,-1);
    assert.ok(front&&offAxis&&Math.abs(zz-front.point.z)<.0006);
    assert.ok(Math.abs(front.point.z-offAxis.point.z)<.00045,'rear disk is flat across the central area');
  }
  const otpg=station(await scene(base+'cell-53.glb'),'11-03');
  for(const x of [-.25375,-.22725,-.20025,-.17385]){
    const cap=onFace(otpg,x,.01051,.04503,1);
    assert.ok(cap&&Math.abs(cap.point.z-.04503)<.0005,'OTPG center is a raised blind cap');
  }
  const nc=station(await scene(base+'cell-53.glb'),'11-04');
  for(const bank of [-.321,-.201,-.077])for(const i of [0,1,2,3])for(const y of [.01598,.033]){
    const cap=onFace(nc,bank+i*.026,y,.05755,1);
    assert.ok(cap&&Math.abs(cap.point.z-.05755)<.00055,'NC500 bank includes a flat cover at its center');
  }
});
test('room-only LEDD1B MOD IN registers on the open modeled center jack in both detail tiers',async()=>{
  const [port]=ports['11-07'];
  const [x,y,z]=port.stationPosition;
  assert.equal(port.position,port.stationPosition);
  assert.deepEqual(port.normal,[0,0,1]);
  assert.equal(port.modelPath,'/models/crystal-palace-vr/equipment-grab/cell-53.glb');
  assert.equal(port.coordinateSpace,'palace-equipment-basis');
  assert.equal(port.routable,false);
  const detail=station(await scene(port.modelPath),port.deviceId);
  const center=onFace(detail,x,y,z,1);
  assert.ok(center&&z-center.point.z>.0065,'a real central recess, not a painted solid disk');
  for(const [dx,dy] of [[.004,0],[-.004,0],[0,.004],[0,-.004]]){
    const lip=onFace(detail,x+dx,y+dy,z,1);
    assert.ok(lip&&Math.abs(lip.point.z-z)<.0015,'the surrounding ring is the matching mount');
  }
  const overview=station(await scene('/models/crystal-palace-vr/machines-grab.glb'),port.deviceId);
  assert.ok([-.004,.004].some(d=>Math.abs(onFace(overview,x+d,y,z,1)?.point.z-z)<.0015));
});
