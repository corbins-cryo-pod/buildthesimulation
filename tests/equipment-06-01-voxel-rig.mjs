import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildRig,firstAction,CONTROL_NAMES} from '../src/lib/equipment/06-01/voxel-rig.mjs';
import {initial,transition,simulate} from '../public/equipment/06-01/voxel.mjs';
// CPU-only canvas adapter for text texture object creation; no rendered image or GPU claim.
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
function rayFrom(o,d=.25){
 const p=o.getWorldPosition(new T.Vector3()),q=o.getWorldQuaternion(new T.Quaternion()),normal=new T.Vector3(0,0,1).applyQuaternion(q);
 return new T.Raycaster(p.clone().addScaledVector(normal,d),normal.negate().normalize());
}
test('actual Three r182 named nearest teaching panel surfaces and occluder refusal',()=>{
 assert.equal(T.REVISION,'182');const r=buildRig();r.root.updateMatrixWorld(true);
 for(const [n,a]of Object.entries(CONTROL_NAMES)){
  const o=r.root.getObjectByName(n+'_legend');assert.ok(o);const ray=rayFrom(o);
  assert.equal(firstAction(r.root,ray),a,n);
 }
 const label=r.root.getObjectByName('Teaching control heading');assert.equal(firstAction(r.root,rayFrom(label)),null);
 const b=r.root.getObjectByName('GT2_Place_legend'),ray=rayFrom(b),block=new T.Mesh(new T.BoxGeometry(.03,.03,.03),new T.MeshBasicMaterial());
 block.position.copy(ray.ray.at(.08,new T.Vector3()));r.root.add(block);r.root.updateMatrixWorld(true);assert.equal(firstAction(r.root,ray),null);
});
test('same inert carrier and stage translate continuously and reach exact target, actual data mesh count',()=>{
 const rig=buildRig(),carrier=rig.carrier,stage=rig.stage;let s=initial();rig.setState(s);assert.equal(rig.isSettled(),true);
 s=transition(s,'mount');rig.setState(s);assert.equal(rig.isSettled(),false);assert.equal(stage.position.z,.2);assert.equal(carrier.position.z,.2);
 rig.animate(-1);assert.equal(stage.position.z,.2);rig.animate(.01);assert.ok(stage.position.z<.2&&stage.position.z>-.085);assert.equal(stage.position.z,carrier.position.z);
 for(let i=0;i<120&&!rig.isSettled();i++)rig.animate(.05);
 assert.equal(rig.isSettled(),true);assert.equal(stage.position.z,-.085);assert.equal(carrier.position.z,stage.position.z);assert.equal(rig.carrier,carrier);
 s=transition(s,'begin');rig.setState(s);assert.equal(rig.particle.count,0);s=transition(s,'step');rig.setState(s);
 assert.equal(rig.particle.count,824);assert.equal(rig.particle.count,simulate(s.design,s.kernel).metrics.cells);
 const matrix=new T.Matrix4();rig.particle.getMatrixAt(0,matrix);assert.ok(matrix.elements.every(Number.isFinite));
 s=transition(s,'eject');rig.setState(s);assert.equal(rig.particle.count,824);for(let i=0;i<120&&!rig.isSettled();i++)rig.animate(.05);assert.equal(carrier.position.z,.2);assert.equal(stage.position.z,.2);
});
