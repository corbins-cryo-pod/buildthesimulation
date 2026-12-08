import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group, Matrix4, Raycaster, Texture, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createBncScopePreview, BNC_SCOPE_CRT as crt} from '../src/lib/crystal-palace/bnc-scope-preview.js';
import {createBncPatchState} from '../src/lib/crystal-palace/bnc-patch-state.js';
import {getBncPorts} from '../src/lib/crystal-palace/bnc-port-catalog.js';

const id=(deviceId,portId)=>({deviceId,portId});

test('CRT remains blank until a patched virtual source is active, samples both channels, follows motion, and clears on unpatch',()=>{
  const state=createBncPatchState([...getBncPorts('09-06'),...getBncPorts('09-05')]);
  const parent=new Group(),station=new Group();
  parent.position.set(3,0,1);parent.rotation.y=.24;parent.add(station);
  const basis=new Matrix4().makeRotationY(.49).setPosition(.3,.9,-.5);
  station.userData.equipmentBasis=basis.toArray();
  let present=true;
  const preview=createBncScopePreview({parent,targets:{portFrame:device=>present&&device==='09-05'?station:null},state});
  const {group}=preview,[grid,c1,c2]=group.children;
  assert.match(grid.name,/VIRTUAL DEMO/);
  assert.equal(group.children.length,3);
  preview.update(0);assert.equal(group.visible,false);
  const ch1=id('09-05','ch1'),ch2=id('09-05','ch2');
  const src1=id('09-06','out-1'),src2=id('09-06','out-2');
  const c=state.connect(src1,ch1);assert.ok(c.ok);
  preview.update(130);assert.equal(group.visible,false,'an idle cable does not draw a trace');
  assert.ok(state.setSource(src1,{kind:'analog',waveform:'sine',amplitudeV:.5,offsetV:0,frequencyHz:1000}).ok);
  preview.update(260);assert.equal(group.visible,true);assert.equal(c1.visible,true);assert.equal(c2.visible,false);
  assert.ok(c1.geometry.drawRange.count>0);
  const orig=c1.geometry.attributes.position;
  const initial=orig.getY(0), rising=orig.getY(24), falling=orig.getY(72);
  assert.ok(rising>initial&&falling<initial,'screen samples the real declared profile rather than a decorative stroke');
  const dual=state.connect(src2,ch2);assert.ok(dual.ok);
  assert.ok(state.setSource(src2,{kind:'analog',waveform:'dc',amplitudeV:0,offsetV:.12,frequencyHz:0}).ok);
  preview.update(390);
  assert.ok(c2.visible);
  assert.equal(c2.geometry.attributes.position.getY(0),c2.geometry.attributes.position.getY(170));
  group.updateWorldMatrix(true,false);
  const before=group.getWorldPosition(new Vector3());
  station.position.set(.5,.15,-.3);station.rotation.y=.94;
  preview.update(405);
  group.updateWorldMatrix(true,false);
  const want=new Vector3().fromArray(crt.center).applyMatrix4(basis).applyMatrix4(station.matrixWorld);
  assert.ok(group.getWorldPosition(new Vector3()).distanceTo(want)<1e-8);
  assert.ok(group.getWorldPosition(new Vector3()).distanceTo(before)>.10);
  preview.update(420,new Vector3(100,100,100));assert.equal(group.visible,false,'far view incurs no draws');
  preview.update(440);assert.equal(group.visible,true);
  present=false;preview.update(450);assert.equal(group.visible,false,'unmounted station has no floating trace');
  present=true;assert.ok(state.disconnect(c.id).ok);
  assert.ok(state.disconnect(dual.id).ok);
  preview.update(600);assert.equal(group.visible,false);
  preview.dispose();assert.ok(!parent.children.includes(group));
});

test('preview sits just ahead of the same 465B CRT face on both shipped Palace LODs and under the recessed bezel',async()=>{
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(()=>({name:'crt-geometry-only',loadTexture:async()=>new Texture()}));
  const stem='public/models/crystal-palace-vr/';
  for(const name of ['equipment-grab/cell-52.glb','machines-grab.glb']){
    const bytes=await readFile(new URL('../'+stem+name,import.meta.url));
    const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
    scene.updateMatrixWorld(true);
    let station;
    scene.traverse(n=>{if(n.userData.equipmentId===crt.deviceId)station=n;});
    assert.ok(station);
    const basis=new Matrix4().fromArray(station.userData.equipmentBasis),inv=basis.clone().invert(),
      normal=new Vector3(0,0,-1).transformDirection(basis);
    const [cx,cy,cz]=crt.center;
    for(const fx of [-.5,-.34,0,.34,.5])for(const fy of [-.5,0,.5]){
      const ray=new Raycaster(new Vector3(cx+fx*crt.width,cy+fy*crt.height,.32).applyMatrix4(basis),normal);
      const front=ray.intersectObject(station,true)[0]?.point.applyMatrix4(inv).z;
      assert.ok(Number.isFinite(front) && front>.1442 && front<.1447, name+' true CRT plane');
      assert.ok(cz-front>.0007 && cz-front<.0015, name+' overlay is above glass, not floating');
    }
    const outside=new Raycaster(new Vector3(.056,cy,.32).applyMatrix4(basis),normal)
      .intersectObject(station,true)[0]?.point.applyMatrix4(inv).z;
    assert.ok(outside>cz,name+' bezel stays in front of the glass');
  }
});
