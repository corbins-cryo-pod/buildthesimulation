import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../public/vendor/three/three.module.js";
const data=p=>readFileSync(new URL("../"+p,import.meta.url));
const base=new URL("../public/vendor/three/",import.meta.url);
const code=data("public/equipment/03-03/current/rig.mjs").toString().replace('"three"',JSON.stringify(new URL("three.module.js",base).href)).replace('"three/addons/controls/OrbitControls.js"',JSON.stringify(new URL("OrbitControls.js",base).href));
const {decodeModel,createExterior,firstVisibleHit,visibleMetricBounds,METRIC_POSES,EXTERIOR_VARIANTS,makeExteriorStudio}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
function setup(){
 const donor=JSON.parse(data("public/equipment/03-03/pvd75.gltf")),source=JSON.parse(data("public/equipment/03-03/model-source.json"));
 const {model,byName}=decodeModel(donor,source);
 const mesh=(w,h)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial());
 const screen=mesh(.354,.244);screen.position.set(.306,1.43,.506);screen.name="dry-teaching-console";model.add(screen);
 const badge=mesh(.259,.038);badge.position.set(-.39,1.856,.452);badge.name="prior-identity-badge";model.add(badge);
 const orig=new Map([...byName].map(([n,o])=>[n,{parent:o.parent,position:o.position.toArray(),scale:o.scale.toArray(),quaternion:o.quaternion.toArray(),geometry:o.geometry,material:o.material,visible:o.visible}]));
 const exterior=createExterior(model,byName,{screen,badge,textMesh:mesh,studio:makeExteriorStudio()});
 const roots=[model];
 function hit(name,position,target,local=[0,0,0]){
  const obj=byName.get(name)||model.getObjectByName(name);assert(obj,name);
  model.updateMatrixWorld(true);const camera=new THREE.PerspectiveCamera(35,1.38,.03,25);
  camera.position.fromArray(position);camera.lookAt(...target);camera.updateMatrixWorld(true);
  const p=obj.localToWorld(new THREE.Vector3(...local)).project(camera);const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(p.x,p.y),camera);
  return firstVisibleHit(ray,roots)?.object.name??null;
 }
 return {model,byName,exterior,orig,screen,badge,hit};
}
const front=[[0,1.12,3.4],[.12,1.03,0]],consoleView=[[.35,1.56,1.70],[.25,1.25,.42]],rear=[[0,1.12,-3.4],[0,1.03,0]];
test("all 162 source node/geometry/transform/parent identities survive mode changes, materials restore exactly",()=>{
 const {model,byName,exterior,orig,screen,badge}=setup();
 assert.equal(byName.size,162);assert(exterior.details.length>75);assert.equal(new Set(exterior.details).size,exterior.details.length);
 for(const mode of ["source","refined","prior","refined","source","prior"]){
  exterior.setVariant(mode);
  for(const [n,o] of byName){const a=orig.get(n);assert.equal(o.parent,a.parent,n);assert.equal(o.geometry,a.geometry,n);assert.deepEqual(o.position.toArray(),a.position,n);assert.deepEqual(o.scale.toArray(),a.scale,n);assert.deepEqual(o.quaternion.toArray(),a.quaternion,n);if(mode!=="refined"){assert.equal(o.material,a.material,n);assert.equal(o.visible,a.visible,n)}}
  for(const n of exterior.details){const o=model.getObjectByName(n);assert(o.isMesh,n);assert(o.userData.exteriorInferred,n);}
  assert.equal(screen.visible,mode!=="source");assert.equal(badge.visible,mode==="prior");
 }
 assert.throws(()=>exterior.setVariant("unverified"));assert.equal(exterior.variant,"prior");
});
test("metric envelope remains floor-anchored, original shared extent exact; inferred exterior delta bounded",()=>{
 const {exterior}=setup();const a=exterior.setVariant("source")&&exterior.visibleBounds();exterior.setVariant("prior");const prior=exterior.visibleBounds();
 assert.deepEqual(prior,a);exterior.setVariant("refined");const b=exterior.visibleBounds();
 assert(Math.abs(a.min[1])<1e-8);assert(Math.abs(a.max[1]-1.905)<1e-8);assert(Math.abs(a.size[0]-1.194)<1e-6);
 assert(Math.abs(b.max[1]-a.max[1])<1e-8);assert(Math.abs(b.min[1]-a.min[1])<1e-8);
 assert(b.size[0]-a.size[0]<.010);assert(b.size[2]-a.size[2]<.020);
 console.log("closed-body bounds",JSON.stringify({source:a,prior,refined:b,delta:b.size.map((v,i)=>v-a.size[i])}));
});
test("all added door detail uses original moving pivot and no second witness object",()=>{
 const {model,byName,exterior}=setup();exterior.setVariant("refined");
 const door=byName.get("door_pivot"),outer=model.getObjectByName("refined_door_fascia"),viewport=model.getObjectByName("refined_view_mask_matte");
 assert.equal(outer.parent,door);assert.equal(viewport.parent,outer);const before=viewport.getWorldPosition(new THREE.Vector3());
 door.rotation.y=-1.9;model.updateMatrixWorld(true);const after=viewport.getWorldPosition(new THREE.Vector3());
 assert(before.distanceTo(after)>.40);assert.equal(viewport.parent,outer);
 const same=byName.get("sample_wafer");let count=0;model.traverse(o=>{if(o.name==="sample_wafer")count++});assert.equal(count,1);
 const witness=byName.get("stage_pivot");for(const v of EXTERIOR_VARIANTS){exterior.setVariant(v);assert.equal(same.parent,witness);}
});
test("refined source door and emergency stop retain trusted-ray target coordinates (geometric first hits, not browser events)",()=>{
 for(const mode of EXTERIOR_VARIANTS){
  const {hit,exterior}=setup();exterior.setVariant(mode);
  assert.equal(hit("door_handle",...front),"door_handle",mode);
  assert.match(hit("emergency_stop",...front),/^emergency_stop(?:_ring)?$/,mode);
  if(mode!=="source")assert.equal(hit("dry-teaching-console",...consoleView),"dry-teaching-console",mode);
 }
});
test("refined passive details intercept nearest ray and hidden refinements cannot intercept source/prior",()=>{
 const {hit,exterior}=setup();exterior.setVariant("refined");
 for(const [name,pose] of [["refined_pocket_front",front],["refined_left_lower_pull",front],["refined_plain_model_identity",front],["refined_rear_louver_2",rear]]){
  assert.equal(hit(name,...pose),name,name);
  exterior.setVariant("prior");assert.notEqual(hit(name,...pose),name);exterior.setVariant("refined");
 }
});
test("every authored detail has finite positive geometry and consistent front-side nearest-hit surfaces",()=>{
 const {model,exterior}=setup();for(const n of exterior.details){const o=model.getObjectByName(n),g=o.geometry;g.computeBoundingBox();const v=g.boundingBox.getSize(new THREE.Vector3());
  assert(v.toArray().every(Number.isFinite));assert(v.x>0&&v.y>0);assert(g.attributes.position.count>=4);assert(o.material.side===THREE.FrontSide);
 }
});
const ndcExtents=(model,camera)=>{
 const b=new THREE.Box3();model.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 model.traverseVisible(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)b.expandByPoint(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera));}});
 return {min:b.min.toArray(),max:b.max.toArray()};
};
test("fixed orthographic body views entirely fit all modes at specified true common scale, no per-mode camera fitting",()=>{
 const {model,exterior}=setup();
 for(const [name,p] of Object.entries(METRIC_POSES)){
  const before=JSON.stringify(p);const c=new THREE.OrthographicCamera(-p.height*2/3,p.height*2/3,p.height/2,-p.height/2,.03,25);c.position.fromArray(p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);c.updateProjectionMatrix();
  const matrix=c.projectionMatrix.toArray(),view=c.matrixWorldInverse.toArray();
  for(const mode of EXTERIOR_VARIANTS){exterior.setVariant(mode);const bounds=ndcExtents(model,c);assert.deepEqual(c.projectionMatrix.toArray(),matrix);assert.deepEqual(c.matrixWorldInverse.toArray(),view);
   if(["front","rear","side","broad"].includes(name)){assert(bounds.min.slice(0,2).every(x=>x> -1),name+":"+mode+":"+JSON.stringify(bounds));assert(bounds.max.slice(0,2).every(x=>x<1),name+":"+mode+":"+JSON.stringify(bounds));}
   console.log("ndc",name,mode,JSON.stringify(bounds));
  }
  assert.equal(JSON.stringify(p),before);
 }
});
