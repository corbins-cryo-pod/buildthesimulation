import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import crypto from "node:crypto";
import {witness,inspect} from "../public/equipment/03-08/witness.mjs";
import {makeStation,SOURCE,JOURNAL_MAX,recoveryCost,terminal} from "../public/equipment-prototypes/03-08/current/state.mjs";
import {storeSession,acquireLease,KEY,forensicBytes} from "../public/equipment-prototypes/03-08/current/session.mjs";
import {makeGeometry,T,POSES,motionProgress,transferSegment,createFrameMotion,firstVisibleHit} from "../public/equipment-prototypes/03-08/current/rig.mjs";
import {makeExterior,REFINED_PARTS,VARIANTS,makeStudio} from "../public/equipment-prototypes/03-08/current/exterior.mjs";
const src=path=>fs.readFileSync(new URL(path,import.meta.url));
const original=src("../public/equipment/03-08/labcoter2.glb"),gz=src("../public/simulations/crystal-palace/working-models/03-08.glb.gz"),native=zlib.gunzipSync(gz);
const arr=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),hash=b=>crypto.createHash("sha256").update(b).digest("hex"),json=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const machine=makeStation(witness,inspect),flow=["cutaway","mount","inspect"],ready=()=>flow.reduce((e,a)=>machine.append(e,a),machine.make());
const consent={confirmed:true,contextReady:()=>true};
test("exact maintained comparator and source donor/native asset pin",()=>{
 assert.equal(hash(original),SOURCE.model);assert.equal(hash(gz),SOURCE.installed);assert.equal(hash(native),SOURCE.decoded);assert.equal(hash(src("../public/equipment/03-08/witness.mjs")),SOURCE.witness);
 assert.equal(inspect(witness("masked")).passed,true);assert.equal(inspect(witness("contact-mark")).passed,false);
});
test("all 56 original nodes, 52 meshes and 6057 triangles retained; 32 compatible prior native vents only",()=>{
 const {root,get,extra}=makeGeometry(arr(original),arr(native)),j=json(original),n=json(native);
 for(const node of j.nodes){
  const x=get(node.name);if(node.translation)assert.deepEqual(x.position.toArray(),node.translation);
  if(node.rotation)node.rotation.forEach((v,i)=>assert.ok(Math.abs(x.quaternion.toArray()[i]-v)<1e-7));
  for(const i of node.children??[])assert.equal(get(j.nodes[i].name).parent.name,node.name);
 }
 let count=0,mesh=0,tri=0;root.traverse(x=>{if(x.name&&!x.userData.inferredInstalledDetail){count++;if(x.isMesh){mesh++;tri+=x.geometry.index.count/3}}});
 assert.deepEqual([count,mesh,tri,extra.length],[56,52,6057,32]);
 assert.equal(get("WITNESS_COUPON").parent.name,"CHAMBER");assert.equal(get("WITNESS_RECT").parent.name,"WITNESS_COUPON");
 for(const name of extra){
  assert.ok(name.startsWith("Side_vent_"));const old=n.nodes.find(x=>x.name===name),now=get(name);
  now.matrixWorld.toArray().forEach((v,k)=>assert.ok(Math.abs(v-old.matrix[k])<1e-7,name));
  assert.equal(now.material.polygonOffset,true);assert.equal(now.material.polygonOffsetFactor,-2);
 }
 assert.equal(root.getObjectByName("Lid_flat_machined_plate"),undefined);
 assert.equal(root.getObjectByName("Fixed_Estop_button"),undefined);
});
test("original seven metric geometry constraints independently retained, not writing xr.json",()=>{
 const {get}=makeGeometry(arr(original),arr(native));
 const expected=JSON.parse(src("../public/equipment/03-08/xr.json")).geometry.rows;
 const paths=[["CABINET_FOOTPRINT","x"],["CABINET_FOOTPRINT","z"],["NOMINAL_CHAMBER","top"],["NOMINAL_CHAMBER","x"],["NOMINAL_CHAMBER","y"],["WITNESS_RECT","x"],["WITNESS_RECT","z"]];
 paths.forEach(([name,axis],i)=>{const box=new T.Box3().setFromObject(get(name));const mm=(axis==="top"?box.max.y:box.getSize(new T.Vector3())[axis])*1e3;assert.ok(Math.abs(mm-expected[i].expectedMm)<=expected[i].toleranceMm,expected[i].label)});
});
test("dry custody and inspection report exact maintained output; material revision immutable",()=>{
 const e=ready(),s=e.state;
 assert.equal(s.custody,"holder");assert.equal(s.cutaway,true);assert.equal(s.specimen.id,"SCS-GEO-W01");assert.equal(s.specimen.materialRevision,0);
 assert.deepEqual(s.report.result,inspect(witness("masked")));assert.deepEqual(s.report.result.faces.map(f=>f.offsetUm),[2.5,2.5,0]);assert.equal(s.report.result.revision,1);
 assert.equal(s.report.flags.actualDeposition,false);assert.equal(s.report.flags.materialRevisionChanged,false);assert.equal(s.report.flags.physicalCoatingPrediction,false);assert.equal(s.report.flags.measuredMetrology,false);assert.equal(s.report.flags.hardwareControl,false);assert.equal(s.report.flags.operationQualified,false);
 assert.ok(Object.isFrozen(s.report.result.faces[0]));
});
test("alternate authored W02 only after recovered terminal; only P1 fault and distinct ID",()=>{
 let e=ready();assert.throws(()=>machine.append(e,"select","contact-mark"),/Return witness/);
 e=machine.append(e,"retrieve");assert.throws(()=>machine.append(e,"select","contact-mark"),/Return witness/);
 e=machine.append(e,"cutaway");assert.equal(terminal(e.state),true);
 e=machine.append(e,"select","contact-mark");assert.equal(e.state.specimen.id,"SCS-GEO-W02");assert.equal(e.state.specimen.materialRevision,0);assert.equal(e.state.report,null);
 for(const a of flow)e=machine.append(e,a);
 assert.deepEqual(e.state.report.result,inspect(witness("contact-mark")));assert.deepEqual(e.state.report.result.faces.map(f=>f.offsetUm),[2.5,2.5,.5]);
 assert.deepEqual(e.state.report.result.faces.map(f=>f.pass),[true,true,false]);assert.equal(e.state.report.result.faces[2].contactOpen,false);
});
test("reject covered or empty holder inspection/transfer and unknown tags without changing raw state",()=>{
 const e=machine.make();for(const a of ["mount","retrieve","inspect","release"])assert.throws(()=>machine.append(e,a));
 assert.throws(()=>machine.append(e,"face","UNKNOWN"));assert.throws(()=>machine.append(e,"select","DEPLOY"));assert.throws(()=>machine.append(e,"deposition",null));
 let x=machine.append(e,"cutaway");assert.throws(()=>machine.append(x,"inspect"));x=machine.append(x,"mount");x=machine.append(x,"cutaway");assert.throws(()=>machine.append(x,"retrieve"));assert.throws(()=>machine.append(x,"inspect"));
 assert.equal(e.journal.length,0);
});
test("view changes and retrieval retain the exact prior report without implying material growth",()=>{
 let e=ready(),prior=e.state.report;e=machine.append(e,"face","SIDE-EXPOSED");assert.deepEqual(e.state.report,prior);
 for(const a of ["cutaway","cutaway","retrieve","cutaway"])e=machine.append(e,a);
 assert.equal(terminal(e.state),true);assert.equal(e.state.specimen.id,"SCS-GEO-W01");assert.equal(e.state.specimen.materialRevision,0);assert.deepEqual(e.state.report,prior);
 e=machine.append(e,"hold");assert.throws(()=>machine.append(e,"cutaway"),/held/);e=machine.append(e,"release");assert.equal(terminal(e.state),true);
});
test("strict source and report replay, reject altered tag/revision/identity, retained journal cap reserve",()=>{
 let e=ready(),raw=JSON.stringify(e);assert.deepEqual(machine.parse(raw),e);
 for(const mut of [x=>x.state.specimen.id="wrong",x=>x.state.specimen.materialRevision=1,x=>x.state.report.result.faces[0].offsetUm=7,x=>x.source.witness="wrong",x=>x.journal[2].seq=99]){
  const t=JSON.parse(raw);mut(t);assert.throws(()=>machine.parse(JSON.stringify(t)));
 }
 // Held specimen, sleeve open: reserve reset, return, close. Leave exactly
 // those three slots after hold. Non-recovery consumes a slot and is refused.
 e=machine.make();e=machine.append(e,"cutaway");e=machine.append(e,"mount");
 while(e.journal.length<124)e=machine.append(e,"face","P1");
 e=machine.append(e,"hold");assert.equal(recoveryCost(e.state),3);
 e=machine.append(e,"release");assert.throws(()=>machine.append(e,"face","TOP-EXPOSED"),/recovery reserve/);
 for(const a of ["retrieve","cutaway"])e=machine.append(e,a);
 assert.equal(e.journal.length,JOURNAL_MAX);assert.equal(terminal(e.state),true);assert.deepEqual(machine.parse(JSON.stringify(e)),e);
});
function memory(){let raw=null;return {getItem(){return raw},setItem(k,r){raw=r}}}
test("exclusive writer/real-context authority contract, persisted raw and rejected stale replacement",async()=>{
 const storage=memory(),s=storeSession(machine,storage);assert.throws(()=>s.act("cutaway"),/Read-only/);s.acquire();
 const token=s.beginImport(),saved=JSON.stringify(machine.make());let release;const waiting=new Promise(resolve=>release=resolve);
 const pending=(async()=>s.completeImport(token,await waiting,consent))();
 s.act("cutaway");s.act("mount");const raw=s.export();release(saved);await assert.rejects(pending,/station changed/);assert.equal(storage.getItem(KEY),raw);
 assert.equal(s.canImport,false);assert.throws(()=>s.beginImport(),/Return/);
 s.lose();assert.throws(()=>s.act("inspect"),/Read-only/);assert.equal(storage.getItem(KEY),raw);
 s.restore();s.act("inspect");s.release();assert.throws(()=>s.act("retrieve"),/Read-only/);
 const second=storeSession(machine,storage);second.acquire();assert.equal(second.envelope.state.custody,"holder");assert.equal(second.envelope.state.report.result.passed,true);
});
test("validated import can restore mounted witness only into terminal after explicit consent; context and lease races reject",()=>{
 const storage=memory(),s=storeSession(machine,storage);s.acquire();
 const mounted=JSON.stringify(ready());let token=s.beginImport(),p=s.prepareImport(token,mounted,consent);
 assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.lose();s.restore();assert.throws(()=>s.commitImport(p,consent),/station changed/);
 token=s.beginImport();s.release();s.acquire();assert.throws(()=>s.completeImport(token,mounted,consent),/station changed/);
 s.completeImport(s.beginImport(),mounted,consent);assert.equal(s.envelope.state.custody,"holder");
 assert.equal(storage.getItem(KEY),mounted);assert.equal(s.canImport,false);
});
test("exact damaged UTF-16LE export, explicit repair, changed raw blocks mutation",()=>{
 const storage=memory(),damaged="dry invalid "+String.fromCharCode(0xd800,0,13,10);storage.setItem(KEY,damaged);
 const s=storeSession(machine,storage);assert.equal(s.export(),damaged);assert.deepEqual(Buffer.from(forensicBytes(s.export())),Buffer.from(damaged,"utf16le"));
 s.acquire();assert.equal(s.corrupt,true);assert.equal(s.writable,false);assert.equal(s.canRepair,true);
 const token=s.beginImport(true);assert.throws(()=>s.completeImport(token,"{}",consent));assert.equal(storage.getItem(KEY),damaged);
 assert.throws(()=>s.completeImport(token,JSON.stringify(ready()),{confirmed:false,contextReady:()=>true}),/confirmation/);
 s.completeImport(token,JSON.stringify(ready()),consent);assert.equal(s.corrupt,false);assert.equal(s.writable,true);
 const valid=s.export();storage.setItem(KEY,"new external");assert.throws(()=>s.act("retrieve"),/Storage hold/);assert.equal(s.export(),valid);assert.equal(storage.getItem(KEY),"new external");
});
test("denied initial storage read exposes no recovered identity, custody or report and cannot replace durable bytes",()=>{
 const prior=JSON.stringify(ready());let denied=true,writes=0,reads=0,stored=prior;
 const storage={getItem(){reads++;if(denied)throw Error("synthetic read denied");return stored},setItem(k,v){writes++;stored=v}};
 const s=storeSession(machine,storage);s.acquire();assert.equal(reads,2);
 assert.match(s.error,/Storage read refused/);assert.equal(s.recoveredEnvelope,null);
 assert.equal(s.canExport,false);assert.equal(s.corrupt,false);assert.equal(s.canRepair,false);assert.equal(s.canImport,false);assert.equal(s.writable,false);
 assert.throws(()=>s.export(),/unavailable/);assert.throws(()=>s.act("cutaway"),/Read-only/);
 assert.throws(()=>s.beginImport());assert.throws(()=>s.beginImport(true));assert.equal(writes,0);assert.equal(stored,prior);
 denied=false;s.release();s.acquire();
 assert.equal(s.recoveredEnvelope.state.custody,"holder");assert.equal(s.recoveredEnvelope.state.report.result.passed,true);
 assert.equal(s.export(),prior);assert.equal(writes,0);assert.equal(s.writable,true);assert.equal(s.canImport,false);
});
test("no-lock or denied-lock inspection cannot create writer",async()=>{
 const s=storeSession(machine,memory());let msg;
 await acquireLease(s,m=>msg=m,null);assert.match(msg,/unavailable/);assert.equal(s.writable,false);
 await acquireLease(s,m=>msg=m,{request:async(k,o,cb)=>cb(null)});assert.match(msg,/Another/);assert.equal(s.writable,false);
});
test("stale-frame and endpoint bounded transfer, unexpected error clears motion and cannot fake durable state",()=>{
 assert.equal(motionProgress(999.75,1000,1050),0);assert.equal(motionProgress(3000,1000,1050),1);
 assert.deepEqual(transferSegment(-1,5),{index:0,fraction:0});assert.deepEqual(transferSegment(1.5,5),{index:3,fraction:1});
 let cb;const storage=memory(),s=storeSession(machine,storage);s.acquire();s.act("cutaway");s.act("mount");const raw=s.export();
 const f=createFrameMotion({request:x=>{cb=x;return 1},cancel:()=>{},now:()=>1000,available:()=>true});
 let errors=0;f.start(1050,t=>{assert.equal(t,0);throw Error("synthetic draw failure")},()=>assert.fail("must not settle"),()=>{errors++;s.lose()});
 const stale=cb;cb(999.75);stale(3000);assert.equal(errors,1);assert.equal(f.busy,false);assert.equal(storage.getItem(KEY),raw);assert.equal(s.envelope.state.custody,"holder");assert.throws(()=>s.act("inspect"),/Read-only/);
});

test("exact source exterior first-ray visibility: viewport is accessible; buried source grip not falsely claimed",()=>{
 const g=makeGeometry(arr(original),arr(native)),p=POSES.front,ratio=1.25;
 const cam=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*ratio),-p.width/(2*ratio),.0002,20);
 cam.position.fromArray(p.position);cam.lookAt(new T.Vector3(...p.target));cam.updateMatrixWorld();g.root.updateMatrixWorld(true);
 function first(name,local){
  const ndc=g.get(name).localToWorld(new T.Vector3(...local)).project(cam),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(ndc.x,ndc.y),cam);return ray.intersectObject(g.root,true)[0].object;
 }
 const grip=first("CHAMBER_VIEW_HANDLE",[0,0,0]);assert.equal(grip.name,"NOMINAL_CHAMBER");
 const view=first("view_window",[.012,0,0]);assert.equal(view.name,"view_window");assert.equal(view.parent.name,"CHAMBER_PANE");
});

// New exterior tests are independent metric geometry and ray tests in actual
// Three.js, not browser screenshots or hardware evidence.
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
function exteriorFixture(){
 const g=makeGeometry(arr(original),arr(native)),e=makeExterior(g.root,g.get,g.extra);
 const camera=pose=>{const p=POSES[pose],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*.375,-p.width*.375,.0002,20);c.position.fromArray(p.position);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c;};
 const first=(pose,name,local=[0,0,0])=>{const c=camera(pose);g.root.updateMatrixWorld(true);const q=g.get(name).localToWorld(new T.Vector3(...local)).project(c),r=new T.Raycaster();r.setFromCamera(new T.Vector2(q.x,q.y),c);return firstVisibleHit(r,g.root)?.object;};
 return {...g,e,first};
}
test("source/prior/refined share exact source meshes, source transforms and donor material restoration",()=>{
 const g=makeGeometry(arr(original),arr(native)),originalNodes=json(original).nodes.map(n=>g.get(n.name));
 const snapshot=originalNodes.map(x=>({node:x,geometry:x.geometry,material:x.material,position:x.position.toArray(),quaternion:x.quaternion.toArray(),parent:x.parent,visible:x.visible}));
 const e=makeExterior(g.root,g.get,g.extra);
 for(const v of ["refined","source","prior","refined","source"]){
  e.setVariant(v);
  assert.equal(e.shell.visible,v==="refined");assert.equal(e.coverDetail.visible,v==="refined");
  assert.equal(g.extra.every(n=>g.get(n).visible),v!=="source");
  for(const o of snapshot){assert.equal(o.node.geometry,o.geometry);assert.deepEqual(o.node.position.toArray(),o.position);assert.deepEqual(o.node.quaternion.toArray(),o.quaternion);assert.equal(o.node.parent,o.parent);
   if(v!=="refined"){assert.equal(o.node.material,o.material);assert.equal(o.node.visible,o.visible);}
  }
  if(v==="refined"){assert.equal(g.get("NOMINAL_CHAMBER").material.metalness,.9);assert.equal(g.extra.every(n=>g.get(n).material.polygonOffsetFactor===-2),true);}
 }
 assert.deepEqual(VARIANTS,["source","prior","refined"]);assert.throws(()=>e.setVariant("fake"),/Unknown exterior/);
});
test("all 24 source-linked exterior IDs unique and static, measured metric protrusion only",()=>{
 const {root,get,e}=exteriorFixture(),bits=[];
 root.traverse(o=>{if(o.userData.refinedExterior){bits.push(o.name);assert.equal(o.userData.staticExterior,true);assert.ok(o.position.toArray().every(Number.isFinite))}});
 assert.equal(new Set(bits).size,bits.length);assert.equal(Object.keys(REFINED_PARTS).length,24);
 for(const name of Object.keys(REFINED_PARTS)){assert.ok(get(name));assert.equal(root.getObjectsByProperty("name",name).length,1)}
 e.setVariant("source");let source=e.visibleBounds();e.setVariant("prior");assert.deepEqual(e.visibleBounds(),source);
 e.setVariant("refined");let refined=e.visibleBounds();
 close(source.size[0],.495);close(source.size[1],1.283);close(source.size[2],.615);
 close(refined.size[0],source.size[0]);close(refined.size[1],source.size[1]);close(refined.min[1],0);
 close(refined.max[2]-source.max[2],.020807348879154);close(source.min[2]-refined.min[2],.0040000138627365);
 assert(refined.size[2]<.640);assert.equal(get("static-viewport-lip").parent.parent.name,"CHAMBER_PANE");
 assert.equal(get("static-side-loop-left").parent.parent.name,"CHAMBER_PANE");
 assert.equal(get("static-side-loop-right").parent.parent.name,"CHAMBER_PANE");
 const studio=makeStudio();assert.equal(studio.image.width,256);assert.equal(studio.image.height,128);assert.equal(studio.mapping,T.EquirectangularReflectionMapping);
});
test("actual nearest source viewport unchanged across all three variants; static fascia and latch are first hit, not through-click",()=>{
 const {e,first,get}=exteriorFixture();
 for(const v of VARIANTS){e.setVariant(v);assert.equal(first("front","view_window",[.012,0,0]).name,"view_window");assert.equal(first("viewport","view_window",[.012,0,0]).name,"view_window");}
 e.setVariant("refined");
 for(const [pose,id,local,expected] of [
  ["fascia","static-controller-furnace",[0,.007,.011],"furnace-blank-screen"],
  ["fascia","static-emergency-cap",[0,0,.0095],"emergency-cap-mushroom"],
  ["front","static-access-latch",[0,0,.01],"latch-grip"]]){
  const hit=first(pose,id,local);assert.equal(hit.name,expected);assert.equal(hit.userData.staticExterior,true);
 }
 assert.equal(get("view_window").userData.staticExterior,undefined);
});
test("same actual source coupon and authored teaching panel/tray/marker ray corridor in every visual variant",()=>{
 const {root,get,e,first}=exteriorFixture();
 const coupon=get("WITNESS_COUPON"),holder=get("CHAMBER"),holderPoint=coupon.position.clone(),sample=get("WITNESS_RECT"),cover=get("CHAMBER_PANE");
 const tray=new T.Group();tray.name="authored_dry_transfer_tray";tray.position.set(.18,.876,.245);root.add(tray);
 const base=new T.Mesh(new T.BoxGeometry(.062,.006,.038),new T.MeshBasicMaterial());base.name="authored_dry_tray_base";base.position.y=.003;tray.add(base);
 const panel=new T.Mesh(new T.PlaneGeometry(.29,.10),new T.MeshBasicMaterial());panel.position.set(0,.595,.316);panel.name="authored_dry_teaching_panel";root.add(panel);
 const before=sample.uuid;
 for(const v of VARIANTS){
  e.setVariant(v);cover.visible=false;tray.add(coupon);coupon.position.set(0,.006,0);
  assert.equal(first("tray","WITNESS_RECT",[0,.00025,0]).name,"WITNESS_RECT");
  assert.equal(first("panel","authored_dry_teaching_panel",[.096,-.025,0]).name,"authored_dry_teaching_panel");
  holder.add(coupon);coupon.position.copy(holderPoint);
  const f=witness("masked").faces.find(f=>f.id==="P1"),[x,y,z]=f.after,[nx,ny,nz]=f.normal;
  const marker=new T.Mesh(new T.SphereGeometry(.00017,16,10),new T.MeshBasicMaterial());marker.name="authored_tag_p1";coupon.add(marker);
  marker.position.set(x*1e-6+nx*.00022,z*1e-6+nz*.00022,-y*1e-6-ny*.00022);
  assert.equal(first("coupon","authored_tag_p1").name,"authored_tag_p1");
  assert.equal(sample.uuid,before);assert.equal(coupon.parent,holder);assert.deepEqual(coupon.position.toArray(),holderPoint.toArray());
  assert.equal(first("panel","authored_dry_teaching_panel",[.096,-.025,0]).name,"authored_dry_teaching_panel");
  coupon.remove(marker);cover.visible=true;
 }
});
test("metric camera values are pinned and the added macro views retain exact orthographic widths",()=>{
 assert.deepEqual(POSES.broad,{position:[1.25,1.52,2.15],target:[0,.66,0],width:1.85});
 for(const [name,position] of [["front",[0,.66,3]],["rear",[0,.66,-3]],["side",[3,.66,0]]])assert.deepEqual(POSES[name],{position,target:[0,.66,0],width:1.85});
 assert.deepEqual(POSES.fascia,{position:[0,.79,2],target:[0,.79,.303],width:.56});
 assert.deepEqual(POSES.viewport,{position:[.13,1.1562,1],target:[0,1.1562,.169],width:.22});
 assert.equal(POSES.fasciaOblique.width,.56);assert.equal(POSES.panel.width,.53);assert.equal(POSES.tray.width,.12);assert.equal(POSES.coupon.width,.019);
});
