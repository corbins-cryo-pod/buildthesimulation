import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import crypto from "node:crypto";
import {T,makeGeometry,POSES} from "../public/equipment-prototypes/02-03/current/rig.mjs";
import {makeExterior,visibleHit,EXTERIOR_MODES,EXTERIOR_REV} from "../public/equipment-prototypes/02-03/current/exterior.mjs";
import {EXAMPLE,expose} from "../public/equipment/02-03/solver.mjs";
import {makeStation} from "../public/equipment-prototypes/02-03/current/state.mjs";
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const src=fs.readFileSync(new URL("../public/equipment/02-03/mla150.gltf",import.meta.url)),installed=zlib.gunzipSync(fs.readFileSync(new URL("../public/simulations/crystal-palace/working-models/02-03.glb.gz",import.meta.url)));
const hash=a=>crypto.createHash("sha256").update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest("hex");
const sourceNames=JSON.parse(src).nodes.map(n=>n.name);
const setup=()=>makeGeometry(ab(src),ab(installed));
function visible(o){for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}
function camera(name){const p=POSES[name],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*3/8,-p.width*3/8,.005,30);c.position.fromArray(p.position);c.lookAt(...p.target);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c;}
function ray(g,name,view,local=[0,0,0]){const c=camera(view),o=typeof name==="string"?g.n(name):name,p=o.localToWorld(new T.Vector3(...local)).project(c),r=new T.Raycaster();r.setFromCamera(new T.Vector2(p.x,p.y),c);return {hit:visibleHit(r,g.root)?.object??null,p};}
function bounds(g){const b=new T.Box3();g.root.updateMatrixWorld(true);g.root.traverse(o=>{if(o.isMesh&&visible(o))b.union(new T.Box3().setFromObject(o))});return b}
function ndc(g,c){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],count=0;const v=new T.Vector3();g.root.updateMatrixWorld(true);g.root.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position;count+=a.count;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);for(let k=0;k<3;k++){min[k]=Math.min(min[k],v.getComponent(k));max[k]=Math.max(max[k],v.getComponent(k))}}});return {min,max,count}}
test("reversible original/prior/refined exact donor and twenty compatible historical nodes; one body",()=>{
 const g=setup(),allNames=[...sourceNames,...g.extra],before=new Map(allNames.map(name=>{const n=g.n(name);return [name,{n,parent:n.parent,position:n.position.toArray(),scale:n.scale.toArray(),quat:n.quaternion.toArray(),material:n.material,geom:n.geometry,attr:n.isMesh?Object.fromEntries(Object.entries(n.geometry.attributes).map(([k,a])=>[k,hash(a.array)])):null,index:n.isMesh?hash(n.geometry.index.array):null}]}));
 const ext=makeExterior(T,g),coupon=g.n("coupon_surface"),uuid=coupon.uuid,prior=ext.summary();
 assert.equal(prior.revision,EXTERIOR_REV);assert.ok(prior.meshes>=250&&prior.triangles>=15000&&prior.features.length===9);
 assert.equal(prior.replacements.length,14);assert.equal(new Set(prior.replacements.map(x=>x.name)).size,14);
 for(const mode of ["source","prior","refined","source","prior"]){
  ext.setMode(mode);assert.equal(ext.summary().mode,mode);assert.equal(coupon.uuid,uuid);assert.equal(g.n("coupon").parent.name,"stage");
  assert.equal(ext.summary().native.filter(x=>x.visible).length,mode==="source"?0:20);
  let count=0;g.root.traverse(o=>{if(o.name==="coupon_surface")count++});assert.equal(count,1);
  for(const [name,b] of before){const o=g.n(name);assert.equal(o,b.n);assert.equal(o.parent,b.parent);assert.deepEqual(o.position.toArray(),b.position);assert.deepEqual(o.scale.toArray(),b.scale);assert.deepEqual(o.quaternion.toArray(),b.quat);assert.equal(o.geometry,b.geom);
   if(o.isMesh){assert.deepEqual(Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,hash(a.array)])),b.attr);assert.equal(hash(o.geometry.index.array),b.index)}
   if(mode!=="refined")assert.equal(o.material,b.material,name);
  }
  for(const n of ext.groups)assert.equal(n.visible,mode==="refined");
 }
 assert.throws(()=>ext.setMode("unknown"));assert.deepEqual(EXTERIOR_MODES,["source","prior","refined"]);
});
test("source mode strips only presentation/native details and keeps common tray; prior is exactly reversible",()=>{
 const g=setup(),screen=new T.Mesh(new T.PlaneGeometry(.56,.28),new T.MeshBasicMaterial()),nameplate=new T.Mesh(new T.PlaneGeometry(.72,.112),new T.MeshBasicMaterial()),tray=new T.Group();nameplate.name="authored_prior_nameplate";g.root.add(screen,nameplate,tray);
 const e=makeExterior(T,g,{priorOnly:[screen,nameplate],shared:[tray]});assert.equal(screen.visible,true);assert.equal(nameplate.visible,false);assert.equal(tray.visible,true);
 e.setMode("source");assert.equal(screen.visible,false);assert.equal(nameplate.visible,false);assert.equal(tray.visible,true);
 e.setMode("prior");assert.equal(screen.visible,true);assert.equal(nameplate.visible,true);assert.equal(tray.visible,true);
});
test("actual Three source ray identities remain intact in all three modes including open handling",()=>{
 const g=setup(),ext=makeExterior(T,g),window=g.n("loading_window"),stage=g.n("stage"),aid=g.n("small_coupon_adjustment_aid");
 for(const mode of EXTERIOR_MODES){
  ext.setMode(mode);
  for(const [name,local] of [["window_button",[0,.01,0]],["light_button",[0,0,0]],["emergency_button",[0,0,0]]]){
   const r=ray(g,name,"panel",local);assert.ok(Math.abs(r.p.x)<=1&&Math.abs(r.p.y)<=1);assert.equal(r.hit?.name,name,mode);assert.ok(!r.hit.userData.authoredExterior);
  }
  window.position.y=-.72;stage.position.z=.195;aid.visible=true;g.root.updateMatrixWorld(true);
  for(const [name,view,local] of [["vacuum_push","stage",[0,.5,0]],["aid_handle","coupon",[0,.5,0]]])assert.equal(ray(g,name,view,local).hit?.name,name,mode);
  aid.visible=false;
  // Existing source center is coplanar with the vacuum opening; inspect the
  // visible coupon face 3 mm off center without changing source geometry.
  assert.equal(ray(g,"coupon_surface","coupon",[0,.5,0]).hit?.name,"central_vacuum_opening",mode);
  assert.equal(ray(g,"coupon_surface","coupon",[.3,.5,0]).hit?.name,"coupon_surface",mode);
  window.position.y=0;stage.position.z=.075;aid.visible=true;g.root.updateMatrixWorld(true);
 }
});
test("refined static face/bezel/auxiliary first hits never impersonate source actions",()=>{
 const g=setup(),ext=makeExterior(T,g),views={fascia:"cabinet",rear:"rearService",operatorTrim:"panel",temperature:"service",workstation:"workstation",chiller:"chiller"};
 for(const [id,v] of Object.entries(ext.targets)){
  const r=ray(g,v.node,views[id],v.local);assert.ok(Math.abs(r.p.x)<=1&&Math.abs(r.p.y)<=1,id);
  assert.ok(r.hit?.userData.authoredExterior,id+": "+r.hit?.name);assert.ok(r.hit.name.startsWith("EXT / "),id);
 }
 assert.equal(ray(g,"temperature_reset","service").hit?.name,"temperature_reset");
});
test("same window trim moves with exact source parent; open transfer path avoids added static meshes",()=>{
 const g=setup(),ext=makeExterior(T,g),win=g.n("loading_window"),stage=g.n("stage"),glass=g.n("amber_glazing"),group=ext.groups[1];
 assert.equal(group.parent,win);
 const before=group.getWorldPosition(new T.Vector3());win.position.y=-.72;stage.position.z=.195;g.root.updateMatrixWorld(true);
 assert.ok(Math.abs(group.getWorldPosition(new T.Vector3()).y-before.y+.72)<1e-12);
 const path=[[.84,.960,.28],[.84,1.31,.82],[-.10,1.31,.82],[-.10,1.19,.195],[-.10,1.141,.195]].map(v=>new T.Vector3(...v));
 const blocks=[];for(const group of ext.groups)group.traverse(o=>{if(o.isMesh&&visible(o))blocks.push([o.name,new T.Box3().setFromObject(o)])});
 for(let segment=0;segment<path.length-1;segment++)for(let i=0;i<=100;i++){
  const v=path[segment].clone().lerp(path[segment+1],i/100),probe=new T.Box3(v.clone().add(new T.Vector3(-.005,-.0005,-.005)),v.clone().add(new T.Vector3(.005,.0005,.005)));
  for(const [name,b] of blocks)assert.ok(!b.intersectsBox(probe),name+" at "+v.toArray());
 }
 const cp=glass.getWorldPosition(new T.Vector3());for(const mode of EXTERIOR_MODES){ext.setMode(mode);assert.deepEqual(glass.getWorldPosition(new T.Vector3()),cp);assert.equal(win.position.y,-.72);assert.equal(stage.position.z,.195);}
});
test("same-scale metric whole cabinet/auxiliaries and common supplemental pose, no per-model fit",()=>{
 const g=setup(),ext=makeExterior(T,g),views=["front","rear","side","broad","leftQuarter","auxiliaries","broadWhole"];
 const records={};for(const mode of EXTERIOR_MODES){ext.setMode(mode);records[mode]=Object.fromEntries(views.map(v=>[v,ndc(g,camera(v))]));for(const v of views){const b=records[mode][v];assert.ok(b.min.every(x=>x>=-1.00001)&&b.max.every(x=>x<=1.00001),mode+v+JSON.stringify(b))}}
 for(const v of views)assert.equal(POSES[v].width,v==="broadWhole"?3.55:3.3);
 assert.deepEqual(POSES.broadWhole.position,POSES.broad.position);assert.deepEqual(POSES.broadWhole.target,POSES.broad.target);
 const broad=records.refined.broad,whole=records.refined.broadWhole;assert.ok(broad.min[1]<-.99&&whole.min[1]>-.94);
 const b=bounds(g);assert.ok(Math.abs(b.max.y-1.95)<5e-7);assert.ok(b.min.z>=-.680&&b.max.z<=.686);assert.equal(b.min.x,-1.25);assert.equal(b.max.x,1.46);
});
test("virtual optics prediction remains exact original, exterior and inspection light cannot change coupon state",()=>{
 const g=setup(),e=makeExterior(T,g),model=makeStation(expose,EXAMPLE);
 const state=["window","mount","vacuum","aid","window","register","calculate"].reduce((s,t)=>model.append(s,t),model.make()),before=JSON.stringify(state);
 for(const mode of EXTERIOR_MODES){e.setMode(mode);e.setLight(true);e.setLight(false);assert.equal(JSON.stringify(state),before);assert.deepEqual(state.state.result.prediction,expose(EXAMPLE));assert.equal(state.state.job.parentRevision,0);assert.equal(state.state.result.flags.actualOpticalExposure,false);assert.equal(state.state.result.flags.physicalMetrology,false)}
});
