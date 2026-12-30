import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildPassiveRig,sourceLeadPartition,sourceTipGeometry,displayFractions,mixFractions,VIRTUAL_LIFT,VIRTUAL_PLUG_TRAVEL,POSES} from '../src/lib/equipment/09-01/passive-rig.mjs';
import {CONTACTS,parseRaw,appendRaw} from '../public/equipment/09-01/passive-session.mjs';
globalThis.ProgressEvent??=class ProgressEvent{constructor(type,init={}){Object.assign(this,{type},init)}};
const bytes=readFileSync(new URL('../public/equipment/09-01/reference-600-plus.glb',import.meta.url)),e=(action,value=null)=>({action,value}),parse=raw=>parseRaw(raw).state,vec=(...p)=>new T.Vector3(...p);
async function donor(){return (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene}
const originalTransforms=m=>m.children.map(o=>({name:o.name,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),visible:o.visible}));
function hit(rig,target,dir){const o=target.clone().addScaledVector(vec(...dir),.18);return rig.firstHit(new T.Raycaster(o,target.clone().sub(o).normalize()))}
test('exact original donor dimensions and source topology separate from installed historical model',async()=>{
 const m=await donor();assert.equal(m.children.length,23);const meta=JSON.parse(readFileSync(new URL('../public/equipment/09-01/geometry-check.json',import.meta.url),'utf8'));
 let box=new T.Box3();m.updateMatrixWorld(true);
 for(const name of meta.includedNodes){const o=m.getObjectByName(name);assert.ok(o);box.union(new T.Box3().setFromObject(o,true))}
 const size=box.getSize(vec(0,0,0)).toArray().map(x=>x*1000);
 for(const [i,c]of meta.checks.entries()){assert.ok(Math.abs(size[i]-c.actualMm)<.002,c.axis);assert.ok(Math.abs(size[i]-c.referenceMm)<=c.toleranceMm)}
});
test('all four original lead indexed triangles partition into exact 52 tip and 152 cable, original geometry untouched',async()=>{
 const m=await donor();
 for(const k of CONTACTS){const mesh=m.getObjectByName('lead_'+k),g=mesh.geometry,ix=Array.from(g.getIndex().array),p=g.getAttribute('position'),original=Array.from(p.isInterleavedBufferAttribute?p.data.array:p.array);
  const r=sourceLeadPartition(mesh,k);assert.equal(r.tipTriangles,52);assert.equal(r.cableTriangles,152);assert.deepEqual(r.tipIndexRange,[0,156]);assert.deepEqual(r.tipQuantizedBounds,[[-105,-98,-108],[105,98,108]]);
  const tip=sourceTipGeometry(mesh,k);assert.deepEqual(Array.from(tip.geometry.getIndex().array),ix.slice(0,156));assert.equal(tip.geometry.drawRange.count,156);
  assert.deepEqual(tip.geometry.boundingBox.min.toArray(),[-105,-98,-108].map(v=>v/32767));assert.deepEqual(tip.geometry.boundingBox.max.toArray(),[105,98,108].map(v=>v/32767));
  assert.deepEqual(Array.from(g.getIndex().array),ix);assert.deepEqual(Array.from(p.isInterleavedBufferAttribute?p.data.array:p.array),original);assert.equal(g.getIndex().count,612);
 }
});
test('original connected pose exact; detached virtual tips move only their exact source island with authored inferred flex',async()=>{
 const m=await donor(),before=originalTransforms(m),rig=buildPassiveRig(m);rig.pose(parse(null));assert.deepEqual(originalTransforms(m),before);
 let raw=null;
 for(const k of CONTACTS){const row=rig.leadRows[k],sourcePos=row.source.position.toArray();raw=appendRaw(raw,e('lead:'+k));rig.pose(parse(raw));
  assert.equal(row.source.visible,false);assert.equal(row.tip.visible,true);assert.equal(row.curve.m.visible,true);assert.equal(row.curve.m.userData.inferred,true);assert.deepEqual(row.source.position.toArray(),sourcePos);
  assert.deepEqual(row.tip.position.toArray(),[row.origin.x,row.origin.y+VIRTUAL_LIFT,row.origin.z]);assert.equal(row.tip.userData.sourceUUID,row.source.uuid);
  assert.equal(row.tip.geometry.getIndex().count,156);assert.equal(row.source.geometry.getIndex().count,612);
 }
 for(const k of CONTACTS)raw=appendRaw(raw,e('lead:'+k));
 rig.pose(parse(raw));assert.deepEqual(originalTransforms(m),before);
 for(const row of Object.values(rig.leadRows)){assert.equal(row.tip.visible,false);assert.equal(row.curve.m.visible,false)}
});
test('actual original connector and rear rocker virtual states preserve source identity, no rigid trunk displacement',async()=>{
 const m=await donor(),rig=buildPassiveRig(m);const initial=parse(null);rig.pose(initial);const p=rig.plug.position.clone(),tr=rig.trunk.position.clone(),q=rig.rocker.quaternion.clone();
 let raw=appendRaw(null,e('connector'));rig.pose(parse(raw));assert.deepEqual(rig.plug.position.toArray(),[p.x,p.y,p.z+VIRTUAL_PLUG_TRAVEL]);assert.ok(rig.trunk.position.equals(tr));assert.equal(rig.trunk.visible,false);assert.equal(rig.trunkFlex.m.visible,true);
 raw=appendRaw(raw,e('connector'));rig.pose(parse(raw));assert.ok(rig.plug.position.equals(p));assert.equal(rig.trunk.visible,true);assert.equal(rig.trunkFlex.m.visible,false);
 raw=appendRaw(raw,e('power'));rig.pose(parse(raw));assert.equal(rig.rocker.quaternion.equals(q),false);raw=appendRaw(raw,e('power'));rig.pose(parse(raw));assert.ok(rig.rocker.quaternion.equals(q));
});
test('whole source nearest ray: four seated named controls, real original connector and rocker, static and cable refusal',async()=>{
 const rig=buildPassiveRig(await donor());rig.pose(parse(null));
 for(const [k,r]of Object.entries(rig.leadRows)){const h=hit(rig,r.origin,[0,1,0]);assert.equal(h.action,'lead:'+k);assert.equal(h.source,'lead_'+k);assert.equal(h.sourceUUID,r.source.uuid);assert.equal(h.inferred,false)}
 let h=hit(rig,rig.plug.position,[1,.2,1]);assert.equal(h.action,'cable');assert.equal(h.source,'plug');assert.equal(h.sourceUUID,rig.plug.uuid);
 h=hit(rig,rig.rocker.position,[0,0,-1]);assert.equal(h.action,'power');assert.equal(h.source,'rear_rocker');
 h=hit(rig,rig.plug.position,[0,0,1]);assert.equal(h.action,null);assert.equal(h.object,'trunk');
 h=hit(rig,vec(-.02,.11,.135),[0,0,1]);assert.equal(h.action,null);assert.ok(h.object);
});
test('whole nearest detached source island acquisition and inferred flexible blocker not through-click',async()=>{
 const rig=buildPassiveRig(await donor());let raw=null;
 for(const [k,r]of Object.entries(rig.leadRows)){
  raw=appendRaw(raw,e('lead:'+k));rig.pose(parse(raw));let h=hit(rig,r.tip.position,[0,1,0]);
  assert.equal(h.action,'lead:'+k);assert.equal(h.source,'lead_'+k);assert.equal(h.sourceUUID,r.source.uuid);assert.equal(h.object,'Detached original tip '+k);assert.equal(h.inferred,false);
  h=hit(rig,r.tip.position,[0,0,-1]);assert.equal(h.action,null);assert.equal(h.inferred,true);assert.equal(h.object,'Inferred flexible display '+k);
 }
});
test('monotonic display fraction clamping and exact connected/detached endpoints, fixed camera poses',async()=>{
 const rig=buildPassiveRig(await donor()),a=parse(null),raw=appendRaw(null,e('lead:WE')),b=parse(raw),from=displayFractions(a),to=displayFractions(b);
 assert.deepEqual(mixFractions(from,to,-.2),from);assert.deepEqual(mixFractions(from,to,1.2),to);assert.throws(()=>mixFractions(from,to,NaN));
 for(const f of [0,1/3,2/3,1]){rig.pose(b,mixFractions(from,to,f));const r=rig.leadRows.WE;assert.equal(r.tip.position.y,r.origin.y+VIRTUAL_LIFT*f);assert.equal(r.source.visible,f===0);assert.equal(r.tip.visible,f!==0)}
 rig.pose(a);assert.equal(rig.leadRows.WE.tip.visible,false);assert.equal(rig.leadRows.WE.source.visible,true);
 assert.deepEqual(Object.keys(POSES),['bench','front','rear','side','work']);
});
