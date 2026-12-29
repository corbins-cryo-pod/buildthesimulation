import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";import zlib from "node:zlib";
import * as M from "../public/equipment-prototypes/04-01/current/solver.mjs";
import {SOURCE,SPECIMEN,FLAGS,FIXED_RECEIPT,JOURNAL_MAX,makeStation,terminal,recoveryPlan,recoveryCost,pairStep} from "../public/equipment-prototypes/04-01/current/state.mjs";
import {storeSession,KEY,forensicBytes,acquireLease,createLeaseSlot,createContextLifecycle,blockSyntheticContextEvent,verifiedModule,isLocalStorageMutation,canRevealHeldCanvas} from "../public/equipment-prototypes/04-01/current/session.mjs";
import {T,makeGeometry,drawRecoveredState,setWaferDisplay,ORIGINAL_WAFER_SCALE,FIXED_WAFER_SCALE,DATUM,TRAY,PIVOT,LIFT,ANGLE,hoistPose,hoistPath,waferPath,POSES,firstVisibleHit,projectWhenRecovered,createFrameMotion,motionProgress,scaleBoard} from "../public/equipment-prototypes/04-01/current/rig.mjs";
import {createReplacementConsent} from "../public/equipment-prototypes/04-01/current/consent.mjs";
const read=p=>fs.readFileSync(new URL(p,import.meta.url)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),j=p=>JSON.parse(read(p)),near=(a,b,e=1e-10)=>assert.ok(Math.abs(a-b)<=e,String([a,b,e]));
const dir="../public/equipment-assets/04-01/",model=read(dir+"instrument.gltf"),result=j(dir+"example-result.json"),source=j(dir+"model-source.json"),native=read("../public/simulations/crystal-palace/working-models/04-01.glb.gz"),machine=makeStation(M,result),pair=["a","b"],make=()=>machine.make(),go=(e,...a)=>a.reduce((s,v)=>Array.isArray(v)?machine.append(s,...v):machine.append(s,v),e),open=e=>go(e,["hoist",pair]),mounted=()=>go(open(make()),"load",["hoist",pair],"checkpoint"),recover=e=>recoveryPlan(e.state).reduce((s,v)=>go(s,v),e),done=()=>recover(mounted()),geometry=()=>makeGeometry(model);
function mem(initial=null){let raw=initial,denied=false,quota=false,writes=0;return {getItem(){if(denied)throw Error("read denied");return raw},setItem(k,v){writes++;if(quota)throw Error("quota");raw=v},raw:()=>raw,external:v=>{raw=v},deny:()=>denied=true,allow:()=>denied=false,quota:()=>quota=true,writes:()=>writes}}
const consent={confirmed:true,contextReady:()=>true};
test("actual display policy: canonical record restoration snaps same state, normal dry operations animate, unknown/held never invent travel",()=>{
 const calls=[],f={setState(s,animate){calls.push({s,animate});return true}},prior=done().state,next=mounted().state;
 assert.equal(prior.custody,"tray");assert.equal(next.custody,"stage");assert(!prior.hoistOpen&&!next.hoistOpen);
 assert(drawRecoveredState(f,next,{animateModel:false}));assert.deepEqual(calls.pop(),{s:next,animate:false});
 const live=open(make()).state;assert(drawRecoveredState(f,live));assert.deepEqual(calls.pop(),{s:live,animate:true});
 const held=go(make(),"hold").state;assert(drawRecoveredState(f,held));assert.deepEqual(calls.pop(),{s:held,animate:false});
 assert(drawRecoveredState(f,next,{updateModel:false}));assert.equal(calls.length,0);
 assert(drawRecoveredState(f,next,{updateModel:false,held:true}));assert.deepEqual(calls.pop(),{s:next,animate:false});
 const app=read("../public/equipment-prototypes/04-01/current/app.mjs").toString();
 assert.match(app,/function refresh\(updateModel=true,animateModel=true\)/);
 assert.match(app,/drawRecoveredState\(rig,s,\{updateModel,held,animateModel\}\)/);
 assert.match(app,/session\.commitImport\(prepared,\{confirmed:true,contextReady:ready\}\);if\(!refresh\(true,false\)\)/);
 assert.match(app,/session\.act\(type,payload\);lastInput=from;if\(!refresh\(\)\)/);
});
test("exact source, numerical result, original solver, source photo and independent historical model pinned",()=>{
 for(const [k,p] of Object.entries({model:dir+"instrument.gltf",modelSource:dir+"model-source.json",result:dir+"example-result.json",verification:dir+"verification.json",solver:"../src/lib/equipment/04-01.mjs",photo:"../public/equipment-reference/crystal-palace/04-01-oxford-plasmapro-80-rie-nist.webp"}))assert.equal(sha(read(p)),SOURCE[k],k);
 assert.deepEqual(read("../public/equipment-prototypes/04-01/current/solver.mjs"),read("../src/lib/equipment/04-01.mjs"));assert.equal(sha(native),SOURCE.installed);const d=zlib.gunzipSync(native);assert.equal(sha(d),SOURCE.decoded);assert.equal(JSON.parse(d.subarray(20,20+d.readUInt32LE(12))).nodes.length,90)
});
test("original 79 named source transforms and 78 direct draw meshes, 5256 triangles, no source reconstruction substitution",()=>{
 const g=geometry(),src=g.json;assert.equal(src.nodes.length,79);assert.equal(src.meshes.length,17);assert.equal(src.materials.length,14);let groups=0,draws=0,tri=0;
 for(const n of src.nodes){const o=g.get(n.name);assert.deepEqual(o.position.toArray(),n.translation??[0,0,0]);assert.deepEqual(o.scale.toArray(),n.scale??[1,1,1]);assert.deepEqual(o.quaternion.toArray(),n.rotation??[0,0,0,1]);for(const i of n.children??[])assert.equal(g.get(src.nodes[i].name).parent.name,n.name)}
 g.root.traverse(o=>{if(o.isMesh){draws++;tri+=o.geometry.attributes.position.count/3}else if(o!==g.root)groups++});assert.deepEqual([groups,draws,tri],[79,78,5256]);
 const size=n=>new T.Box3().setFromObject(g.get(n)).getSize(new T.Vector3()).toArray();assert.deepEqual(size("cabinet"),[.85,.94,.88]);size("lower-electrode").forEach((v,i)=>near(v,[.24,.034,.24][i]));
});
test("one original named 200 mm reference body adapted explicitly to fixed 100 mm witness, source datum and thickness retained",()=>{
 const g=geometry(),w=g.get("wafer"),uid=w.uuid,mesh=w.children[0];assert.deepEqual(w.position.toArray(),DATUM);assert.deepEqual(w.scale.toArray(),ORIGINAL_WAFER_SCALE);
 setWaferDisplay(w);assert.equal(w.uuid,uid);assert.equal(w.children[0],mesh);assert.deepEqual(w.scale.toArray(),FIXED_WAFER_SCALE);assert.equal(w.userData.witness,SPECIMEN.sampleId);assert.throws(()=>setWaferDisplay(w));
 const size=new T.Box3().setFromObject(w).getSize(new T.Vector3());size.toArray().forEach((v,i)=>near(v,FIXED_WAFER_SCALE[i]));assert.deepEqual(geometry().get("wafer").scale.toArray(),ORIGINAL_WAFER_SCALE);
 const staging=new T.Group();staging.position.fromArray(TRAY);g.root.add(staging);staging.add(w);w.position.set(0,0,0);g.root.updateMatrixWorld(true);assert.deepEqual(w.getWorldPosition(new T.Vector3()).toArray(),TRAY);
 const platen=new T.Group();platen.position.fromArray(DATUM);g.root.add(platen);platen.add(w);w.position.set(0,0,0);g.root.updateMatrixWorld(true);assert.equal(w.uuid,uid);assert.deepEqual(w.getWorldPosition(new T.Vector3()).toArray(),DATUM)
});
test("ordered inferred source hoist lift then signed 90-degree swing and exact reverse; moving assembly geometry unchanged",()=>{
 const g=geometry(),p=g.get("hoist-pivot"),lid=g.get("chamber-lid"),orig=lid.position.toArray(),path=hoistPath(true);
 assert.deepEqual(p.position.toArray(),PIVOT);assert.equal(source.hoist.liftM,LIFT);near(ANGLE,source.hoist.rotationDeg*Math.PI/180);
 assert.deepEqual(path,[{y:PIVOT[1],angle:0},{y:PIVOT[1]+LIFT,angle:0},{y:PIVOT[1]+LIFT,angle:ANGLE}]);near(path[1].y,1.29);assert.deepEqual(hoistPath(false),[...path].reverse());
 p.position.y=path[2].y;p.rotation.y=path[2].angle;g.root.updateMatrixWorld(true);assert.deepEqual(lid.position.toArray(),orig);assert.equal(lid.parent,p);const bbox=new T.Box3().setFromObject(p);near(bbox.min.y,1.291);near(bbox.max.x,-.145);
 assert.deepEqual(hoistPose(false),path[0]);assert.deepEqual(hoistPose(true),path[2]);
});
test("inferred dry wafer route exact reverse and known depicted open-hoist local bound separation, not physical clearance",()=>{
 const path=waferPath(),rev=waferPath(true);assert.deepEqual(path.map(v=>v.toArray()),[...rev].reverse().map(v=>v.toArray()));assert.deepEqual(path[0].toArray(),TRAY);assert.deepEqual(path.at(-1).toArray(),DATUM);
 const g=geometry(),p=g.get("hoist-pivot");p.position.y=hoistPose(true).y;p.rotation.y=ANGLE;g.root.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(p),lower=new T.Box3().setFromObject(g.get("lower-electrode"));
 assert(Math.max(...path.map(v=>v.y))+.0005<bound.min.y);assert(DATUM[1]-.0005>lower.max.y);assert.equal(path.length,5);assert(!FLAGS.physicalCollisionQualified)
});
function camera(p,ratio=1.18){const c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*ratio),-p.width/(2*ratio),.00008,15);c.position.fromArray(p.position);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld();return c}
function hit(g,n,point,pose){const c=camera(POSES[pose]),v=g.get(n).localToWorld(new T.Vector3(...point)).project(c);assert(Math.abs(v.x)<1&&Math.abs(v.y)<1,n+" not in frame");const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),c);return firstVisibleHit(ray,g.root)}
test("source actual visible first rays use two distinct teaching controls, guarded inspection, wafer and source PC without through-hit",()=>{
 const g=geometry(),w=setWaferDisplay(g.get("wafer"));w.position.fromArray(TRAY);g.root.updateMatrixWorld(true);
 for(const [n,v,p,a] of [["control-0",[0,.5,0],"console","pair-a"],["control-4",[0,.5,0],"console","pair-b"],["control-2",[0,.5,0],"console","inspect"],["wafer",[0,.5,0],"tray","wafer"],["screen",[0,0,.5],"monitor","checkpoint"],["chamber-lid",[0,0,.5],"hoist","inspect-lid"]])assert.equal(hit(g,n,v,p).action,a,n);
 const pivot=g.get("hoist-pivot");pivot.position.y=hoistPose(true).y;pivot.rotation.y=ANGLE;w.position.fromArray(DATUM);g.root.updateMatrixWorld(true);assert.equal(hit(g,"wafer",[0,.5,0],"stage").action,"wafer");
 const blocker=new T.Mesh(new T.BoxGeometry(.4,.3,.001),new T.MeshBasicMaterial());blocker.name="static blocker";blocker.position.set(.73,1.23,.2);g.root.add(blocker);g.root.updateMatrixWorld(true);assert(hit(g,"screen",[0,0,.5],"monitor").blocked);blocker.visible=false;assert.equal(hit(g,"screen",[0,0,.5],"monitor").action,"checkpoint")
});
test("five common 2.9 m metric cameras include original source and inferred staging full bounds in closed and open poses without refit",()=>{
 const g=geometry(),w=setWaferDisplay(g.get("wafer"));w.position.fromArray(TRAY);
 for(const opened of [false,true]){const h=hoistPose(opened),p=g.get("hoist-pivot");p.position.y=h.y;p.rotation.y=h.angle;g.root.updateMatrixWorld(true);
 for(const name of ["overall","front","rear","side","installation"]){const p=POSES[name];assert.equal(p.width,2.9);const c=camera(p,1600/1340);let corners=0;const inside=v=>{const q=v.project(c);assert(Math.abs(q.x)<.99&&Math.abs(q.y)<.99,JSON.stringify({name,opened,q:q.toArray()}));corners++};
 g.root.traverse(o=>{if(o.isMesh){const b=o.geometry.boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])inside(o.localToWorld(new T.Vector3(x,y,z)))}});
 for(const x of [-.855,-.605])for(const y of [0,1.031])for(const z of [.645,.875])inside(new T.Vector3(x,y,z));assert.equal(corners,632);
 }}
});
test("fixed source full 101×51 numerical diagnostic exact and no runtime arrays in immutable journal",()=>{
 assert.deepEqual(machine.diagnostic,result);assert.equal(result.depthNm.length,5151);assert.equal(result.remainingLayersNm.length,5151);assert.deepEqual(result.summary,{centerDepthNm:50,edgeDepthNm:0,maxDepthNm:50,centerRemainingNm:[50,250],protectedMaskNm:112.5,breakthrough:false});
 assert(Object.isFrozen(machine.diagnostic.depthNm));const altered=JSON.parse(JSON.stringify(result));altered.depthNm[0]=1;assert.throws(()=>makeStation(M,altered));
 const e=mounted();assert.deepEqual(e.state.receipt,FIXED_RECEIPT);assert.equal(e.state.physicalMaterialRevision,"r0");assert.equal(e.state.specimen.diameterM,.1);assert(!JSON.stringify(e).includes("depthNm"));assert.deepEqual(e.state.flags,FLAGS);assert(Object.entries(FLAGS).every(([k,v])=>k==="authoredDryTeaching"?v:!v))
});
test("dry paired controls require distinct abstract inputs and exact unchanged envelope; duplicate, stale text, stale object refused",()=>{
 const e=make(),raw=JSON.stringify(e),a=pairStep(null,"a","control-0",e,raw);assert.equal(a.complete,null);assert.equal(a.pending.side,"a");
 const repeat=pairStep(a.pending,"a","control-0",e,raw);assert.equal(repeat.pending,a.pending);assert.equal(repeat.complete,null);
 const b=pairStep(a.pending,"b","control-4",e,raw);assert.deepEqual(b.complete.payload,["a","b"]);assert.equal(b.complete.from,"control-0 + control-4");assert.equal(b.pending,null);
 assert.throws(()=>pairStep(a.pending,"b","control-4",make(),raw),/changed/);assert.throws(()=>pairStep(a.pending,"b","control-4",e,"changed"),/changed/);assert.throws(()=>machine.append(e,"hoist",null));assert.throws(()=>machine.append(e,"hoist",["a","a"]));assert.throws(()=>machine.append(e,"hoist",["a","b","a"]));
});
test("dry interlocks refuse inaccessible wafer, no seated checkpoint, repeat receipt, held movement and invented process actions",()=>{
 const e=make();for(const type of ["load","return","checkpoint","pump","rf","etch"])assert.throws(()=>machine.append(e,type));const o=open(e);assert.throws(()=>machine.append(o,"checkpoint"));const l=go(o,"load");assert.throws(()=>machine.append(l,"load"));assert.throws(()=>machine.append(l,"checkpoint"));const m=mounted();assert.throws(()=>machine.append(m,"checkpoint"));assert.throws(()=>machine.append(go(m,"hold"),"hoist",pair));assert.throws(()=>machine.append(m,"return"));
 const t=done();assert(terminal(t.state));assert.deepEqual(t.state.receipt,m.state.receipt);assert.equal(t.state.physicalMaterialRevision,"r0");assert.equal(t.state.custody,"tray");
});
test("exact journal replay rejects altered source result, physical revision, sample, invented events and malformed payload",()=>{
 const e=mounted(),raw=JSON.stringify(e);assert.equal(JSON.stringify(machine.parse(raw)),raw);assert(Object.isFrozen(e.journal[0].payload));
 for(const mutate of [q=>q.state.receipt.sourceOutputSHA256="0".repeat(64),q=>q.state.physicalMaterialRevision="r1",q=>q.state.specimen.sampleId="other",q=>q.source.model="bogus",q=>q.journal[0].payload=["a","a"],q=>q.journal[1].seq=0,q=>q.state.flags.physicalEtch=true,q=>q.state.custody="tray",q=>q.unknown=true]){const q=JSON.parse(raw);mutate(q);assert.throws(()=>machine.parse(JSON.stringify(q)))}
});
test("ordered recovery cap guarantees stage held witness can release, open, return and close",()=>{
 for(const [start,limit] of [[go(open(make()),"load",["hoist",pair]),JOURNAL_MAX],[mounted(),JOURNAL_MAX-1]]){
  let e=start;while(e.journal.length+recoveryCost(e.state)<limit-2)e=go(e,"hold","release");e=go(e,"hold");assert.equal(e.journal.length+recoveryCost(e.state),limit);
  assert.deepEqual(recoveryPlan(e.state),[["release",null],["hoist",["a","b"]],["return",null],["hoist",["a","b"]]]);
  e=go(e,"release");assert.throws(()=>machine.append(e,"hold"));e=recover(e);assert(terminal(e.state));assert.equal(e.journal.length,limit);assert.throws(()=>machine.append(e,"hold"));
 }
});
test("low-fps ordered animation renders each interior and endpoint, stale generation cannot mutate",()=>{
 let cb,time=500,steps=[],done=false;const m=createFrameMotion({request:f=>{cb=f;return 1},cancel:()=>{},now:()=>time});m.startOrdered(4,100,(i,f)=>steps.push([i,f]),()=>done=true,()=>assert.fail("motion fault"));const stale=cb;cb(-1);let t=700;while(m.busy)cb(t+=250);
 assert(done);assert.deepEqual(steps.filter(v=>v[1]===1).map(v=>v[0]),[0,1,2,3]);assert.deepEqual(steps.filter(v=>v[1]===.5).map(v=>v[0]),[0,1,2,3]);const n=steps.length;stale(9999);assert.equal(steps.length,n);near(motionProgress(-1,10,100),0)
});
test("mid-motion failure retains exact already committed dry journal, releases renderer authority once",()=>{
 const store=mem(),s=storeSession(machine,store);s.acquire();s.act("hoist",pair);s.act("load");const raw=store.raw();let cb,available=true,fails=0;const motion=createFrameMotion({request:f=>{cb=f;return 1},cancel:()=>{},now:()=>100,available:()=>available});motion.startOrdered(4,100,()=>{},()=>assert.fail("settled"),()=>{fails++;s.lose()});const stale=cb;cb(101);available=false;cb(200);stale(300);assert.equal(fails,1);assert.equal(store.raw(),raw);assert(!s.writable&&!motion.busy);assert.equal(s.recoveredEnvelope.state.custody,"stage")
});
test("unknown state blocks all projected custody and stale framebuffer reveal unless healthy actual draw succeeds",()=>{
 let calls=0;assert.equal(projectWhenRecovered(null,()=>{calls++}),null);assert.equal(calls,0);assert.equal(projectWhenRecovered(make().state,()=>3),3);assert(!canRevealHeldCanvas(false,true));assert(!canRevealHeldCanvas(true,false));assert(canRevealHeldCanvas(true,true))
});
test("denied startup and active raw CAS read never fabricate state, export or mutation",()=>{
 const raw=JSON.stringify(mounted()),m=mem(raw);m.deny();const s=storeSession(machine,m);s.acquire();assert.equal(s.recoveredEnvelope,null);assert(!s.writable&&!s.canExport&&!s.canRepair);assert.throws(()=>s.export());assert.equal(m.writes(),0);m.allow();assert.equal(s.acquire(),false);assert.equal(s.recoveredEnvelope,null);assert(!s.writable&&!s.canExport);const fresh=storeSession(machine,m);assert(fresh.acquire());assert.equal(fresh.export(),raw);m.deny();assert.throws(()=>fresh.act("hoist",pair));assert.equal(fresh.recoveredEnvelope,null);assert(!fresh.writable&&!fresh.canExport);assert.equal(m.raw(),raw);assert.equal(m.writes(),0)
});
test("same-tab drift, cross-tab local clear, quota and stale exports retain prior exact bytes or unknown state",()=>{
 const raw=JSON.stringify(mounted()),m=mem(raw),s=storeSession(machine,m);s.acquire();m.external(JSON.stringify(done()));assert.throws(()=>s.export(),/Storage/);assert.equal(s.recoveredEnvelope,null);assert.equal(m.writes(),0);
 const q=mem(raw),t=storeSession(machine,q);t.acquire();q.quota();assert.throws(()=>t.act("hoist",pair));assert.equal(q.raw(),raw);assert.equal(q.writes(),1);assert.equal(t.recoveredEnvelope,null);
 const a=mem(raw),b=storeSession(machine,a);b.acquire();a.external(null);b.external();assert.equal(b.recoveredEnvelope,null);assert(!b.canExport&&!b.writable);assert.equal(a.writes(),0)
});
test("only trusted corresponding localStorage key or key-null event is relevant",()=>{
 const local={},session={};assert(isLocalStorageMutation({isTrusted:true,key:KEY,storageArea:local},local));assert(isLocalStorageMutation({isTrusted:true,key:null,storageArea:local},local));
 assert(!isLocalStorageMutation({isTrusted:false,key:null,storageArea:local},local));assert(!isLocalStorageMutation({isTrusted:true,key:null,storageArea:session},local));assert(!isLocalStorageMutation({isTrusted:true,key:"other",storageArea:local},local))
});
test("forensic exact UTF16 surrogates and explicit repair only; no storage write before consent",()=>{
 const raw="not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10),m=mem(raw),s=storeSession(machine,m);s.acquire();assert(s.corrupt&&s.canRepair&&s.canExport&&!s.writable);assert.equal(s.export(),raw);
 assert.deepEqual(Buffer.from(forensicBytes(raw)),Buffer.from(raw,"utf16le"));const token=s.beginImport(true);assert.throws(()=>s.completeImport(token,JSON.stringify(mounted()),{confirmed:false,contextReady:()=>true}));assert.equal(m.writes(),0);assert.equal(m.raw(),raw);
 const p=s.prepareImport(token,JSON.stringify(mounted()),consent);s.commitImport(p,consent);assert.equal(m.writes(),1);assert.equal(s.export(),JSON.stringify(mounted()))
});
test("terminal explicit replacement, duplicate and stale file/session claims refused, exact mounted restore",()=>{
 const terminalRaw=JSON.stringify(done()),mountedRaw=JSON.stringify(mounted()),m=mem(terminalRaw),s=storeSession(machine,m);s.acquire();
 assert.throws(()=>s.prepareImport(s.beginImport(),terminalRaw,consent),/Duplicate/);assert.equal(m.writes(),0);
 const stale=s.beginImport();s.act("hoist",pair);assert.throws(()=>s.prepareImport(stale,mountedRaw,consent),/changed/);assert.equal(m.writes(),1);assert.throws(()=>s.beginImport());
 s.act("hoist",pair);const t=s.beginImport(),p=s.prepareImport(t,mountedRaw,consent);assert.throws(()=>s.commitImport(p,{confirmed:false,contextReady:()=>true}));assert.equal(m.writes(),2);s.commitImport(p,consent);assert.equal(s.export(),mountedRaw);assert.equal(m.writes(),3)
});
test("async consent peer overwrite, context loss or lease change rejects prepared replacement with no concealed writer mutation",()=>{
 const raw=JSON.stringify(done()),mountedRaw=JSON.stringify(mounted()),peerRaw=JSON.stringify(open(make()));
 for(const event of ["peer","context","lease"]){const m=mem(raw),s=storeSession(machine,m);s.acquire();const p=s.prepareImport(s.beginImport(),mountedRaw,consent);if(event==="peer"){m.external(peerRaw);s.external()}else if(event==="context")s.lose();else s.release();assert.throws(()=>s.commitImport(p,consent));assert.equal(m.writes(),0);assert.equal(m.raw(),event==="peer"?peerRaw:raw)}
});
test("no Web Locks means inspection only; competing writer and denied reads do not acquire hidden authority",async()=>{
 const m=mem(),s=storeSession(machine,m);let msg="";const release=await acquireLease(s,v=>msg=v,null);assert(!s.writable&&msg.includes("unavailable"));release();
 const other=await acquireLease(s,v=>msg=v,{request(k,opt,cb){return Promise.resolve(cb(null))}});assert(!s.writable&&msg.includes("Another"));other();
 m.deny();const closed=await acquireLease(s,v=>msg=v,{request(k,opt,cb){return Promise.resolve(cb({}))}});assert(!s.writable&&s.storageFault);closed()
});
test("synthetic context events never act, trusted actual state and observed loss gate lifecycle, including duplicate restore",async()=>{
 let actualLost=false,loss=0,restored=0,stopped=0,prevented=0;
 const lifecycle=createContextLifecycle({isLost:()=>actualLost,onLost:()=>loss++,onRestored:async()=>++restored});
 const event=isTrusted=>({isTrusted,preventDefault(){prevented++},stopImmediatePropagation(){stopped++}});
 assert.equal(lifecycle.lost(event(false)),false);assert.equal(lifecycle.restored(event(false)),false);assert.equal(lifecycle.restored(event(true)),false);assert.equal(lifecycle.lost(event(true)),false);
 blockSyntheticContextEvent(event(false));blockSyntheticContextEvent(event(true));assert.equal(stopped,1);
 actualLost=true;assert.equal(lifecycle.lost(event(false)),false);assert.equal(lifecycle.lost(event(true)),true);assert.equal(lifecycle.lost(event(true)),false);assert.equal(lifecycle.restored(event(true)),false);
 actualLost=false;assert.equal(lifecycle.restored(event(false)),false);assert.equal(await lifecycle.restored(event(true)),1);assert.equal(lifecycle.restored(event(true)),false);
 assert.deepEqual([loss,restored,prevented],[1,1,2])
});
test("loss/release and exact reacquisition preserve canonical state; peer drift including null remains unknown until fresh page",()=>{
 const raw=JSON.stringify(mounted()),newer=JSON.stringify(done());
 for(const change of [newer,null,"corrupt"]){
  const m=mem(raw),s=storeSession(machine,m);assert(s.acquire());const e=s.recoveredEnvelope;s.lose();s.release();assert(!s.writable);assert.equal(s.recoveredEnvelope,e);m.external(change);
  assert.equal(s.restore(),false);assert.equal(s.recoveredEnvelope,null);assert(!s.canExport&&!s.writable);assert.equal(s.acquire(),false);assert.throws(()=>s.export());assert.equal(m.raw(),change);assert.equal(m.writes(),0);m.external(raw);assert.equal(s.restore(),false);assert.equal(s.acquire(),false);assert.equal(s.recoveredEnvelope,null);
  const fresh=storeSession(machine,m);assert(fresh.acquire());assert.equal(fresh.export(),raw)
 }
 const m=mem(raw),s=storeSession(machine,m);assert(s.acquire());const e=s.recoveredEnvelope;s.lose();s.release();assert(s.restore());assert(!s.writable);assert(s.acquire());assert.equal(s.recoveredEnvelope,e);assert.equal(s.export(),raw);assert.equal(m.writes(),0);
 s.lose();assert(s.restore());m.external(newer);assert.equal(s.acquire(),false);assert.equal(s.recoveredEnvelope,null);assert(!s.canExport&&!s.writable);assert.equal(m.raw(),newer);assert.equal(m.writes(),0)
});
test("lease-slot cannot replace or leak old closure on redundant acquisition or late completion across context generations",async()=>{
 const raw=JSON.stringify(mounted()),m=mem(raw),s=storeSession(machine,m);let ready=true,requests=0,oldEnds=0,newEnds=0,callbacks=[],callbacksDone=[];
 const request=(session,onChange,locks,eligible)=>{const n=++requests;return new Promise(resolve=>callbacks.push(()=>{const acquired=eligible()&&session.acquire();if(acquired)onChange("lock "+n);let active=acquired;const end=()=>{if(n===1)oldEnds++;else newEnds++;if(active){active=false;session.release()}};callbacksDone.push(end);resolve(end)}))};
 const slot=createLeaseSlot(s,()=>ready&&!s.storageFault,()=>{},request);
 const old=slot.acquire();callbacks.shift()();assert(s.writable);ready=false;s.lose();slot.release();assert(!s.writable);
 ready=true;assert(s.restore());const newer=slot.acquire();await old;await Promise.resolve();assert.equal(oldEnds,1);assert.equal(requests,2);callbacks.shift()();await newer;assert(s.writable);await slot.acquire();assert.equal(requests,2);assert.equal(newEnds,0);
 // The actual old closure was already closed, but cannot affect successor ownership.
 assert.equal(s.recoveredEnvelope.state.custody,"stage");assert.equal(s.export(),raw);slot.release();assert.equal(newEnds,1);assert(!s.writable);assert.equal(m.writes(),0)
});
test("stale pending Web Lock callback is never eligible to acquire after a context transition and release closure is idempotent",async()=>{
 const m=mem(),s=storeSession(machine,m);let eligible=true,cb,requestCount=0;
 const locks={request(k,opt,fn){requestCount++;return new Promise((resolve,reject)=>{cb=()=>Promise.resolve(fn({})).then(resolve,reject)})}};
 const waiting=acquireLease(s,()=>{},locks,()=>eligible);eligible=false;cb();const end=await waiting;assert(!s.writable);end();assert.equal(requestCount,1);
 const held=acquireLease(s,()=>{},locks);cb();const release=await held;assert(s.writable);release();assert(!s.writable);
 const next=acquireLease(s,()=>{},locks);cb();const successor=await next;assert(s.writable);release();assert(s.writable);successor();assert(!s.writable)
});
test("self-contained original solver executes exact verified blob snapshot, wrong response rejected without import and URL revoked",async()=>{
 const bytes=read("../public/equipment-prototypes/04-01/current/solver.mjs"),seen=[],revoked=[];let count=0;
 const urls={createObjectURL(blob){const u=URL.createObjectURL(blob);seen.push(u);return u},revokeObjectURL(u){revoked.push(u);URL.revokeObjectURL(u)}};
 const importModule=async u=>{count++;const b=Buffer.from(await (await fetch(u)).arrayBuffer());assert.deepEqual(b,bytes);return import("data:text/javascript;base64,"+b.toString("base64"))};
 const mod=await verifiedModule(bytes,SOURCE.solver,{importModule,urls});assert.equal(JSON.stringify(mod.simulate(mod.example)),JSON.stringify(result));assert.equal(count,1);assert.deepEqual(seen,revoked);
 await assert.rejects(verifiedModule(new Uint8Array([0]),SOURCE.solver,{importModule,urls}),/digest mismatch/);assert.equal(count,1);assert.equal(seen.length,1);
 await assert.rejects(verifiedModule(bytes,SOURCE.solver,{importModule:async()=>{throw Error("execution failed")},urls}),/execution failed/);assert.deepEqual(seen,revoked);assert.equal(seen.length,2);
 const app=read("../public/equipment-prototypes/04-01/current/app.mjs").toString();assert.match(app,/verifiedModule\(assets\.solver,SOURCE\.solver\)/);assert(!app.includes('import("./solver.mjs")'))
});
function consentFixture(){class D extends EventTarget{open=false;showModal(){this.open=true}close(){this.open=false;this.dispatchEvent(new Event("close"))}}class B extends EventTarget{focused=false;focus(){this.focused=true}}const dialog=new D(),title={},message={},cancel=new B(),accept=new B();return {dialog,title,message,cancel,accept,c:createReplacementConsent({dialog,title,message,cancel,accept})}}
function signal(target,type="click",trusted=false){const e=new Event(type,{cancelable:true});if(trusted)Object.defineProperty(e,"isTrusted",{value:true});target.dispatchEvent(e);return e}
test("nonblocking consent defaults negative; synthetic affirmation inert, overlapping request and Escape handled",async()=>{
 const f=consentFixture(),p=f.c.ask();assert(f.dialog.open&&f.cancel.focused&&f.c.pending);signal(f.accept);assert(f.c.pending);assert.throws(()=>f.c.ask());signal(f.accept,"click",true);assert.equal(await p,true);assert(!f.c.pending);const q=f.c.ask();assert(signal(f.dialog,"cancel",true).defaultPrevented);assert.equal(await q,false)
});
test("new witness and damaged repair explicitly differentiated; pagehide abort never confirms",async()=>{
 const f=consentFixture(),a=f.c.ask(true);assert.match(f.title.textContent,/Repair/);assert(f.c.abort());assert.equal(await a,false);const b=f.c.ask(false,true);assert.match(f.title.textContent,/new dry witness/);signal(f.cancel,"click",true);assert.equal(await b,false)
});

test("true authored 100 mm scale board endpoints, noninteractive annotations and unchanged source dimension",()=>{
 const previous=globalThis.document;globalThis.document={createElement(){return {width:0,height:0,getContext(){return {fillRect(){},fillText(){},set fillStyle(v){},set font(v){},set textAlign(v){},set textBaseline(v){}}}}}};
 try{const board=scaleBoard(),bar=board.getObjectByName("Authored_100mm_bar"),b=board.getObjectByName("Authored_100mm_tick_0"),c=board.getObjectByName("Authored_100mm_tick_1");assert.equal(bar.geometry.parameters.width,.1);near(b.position.distanceTo(c.position),.1);assert.equal(board.getObjectByName("Authored_100mm_label").geometry.parameters.width,.13);assert.equal(bar.raycast(),undefined);assert.equal(geometry().get("wafer").scale.x,.2)}
 finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
test("fixed local plot source layout has separate title/unit/signed ticks and original center-row points",()=>{
 const sourceText=read("../public/equipment-prototypes/04-01/current/app.mjs").toString(),start=sourceText.indexOf("function graph(result){"),end=sourceText.indexOf("function report(s){",start);assert(start>=0&&end>start);
 const nodes=[],g={replaceChildren(){nodes.length=0}},put=(root,tag,attrs={},text)=>{assert.equal(root,g);nodes.push({tag,attrs,text})},fmt=(v,d=1)=>Number(v).toFixed(d);
 const render=new Function("$","put","fmt",sourceText.slice(start,end)+";return graph")(id=>{assert.equal(id,"section");return g},put,fmt);
 render(machine.diagnostic);assert.deepEqual(nodes.filter(n=>n.tag==="text").map(n=>n.text),["Local strip · center row","Depth (nm)","0","50","−50","0","+50","Local x (µm) · not wafer-scale"]);
 const texts=nodes.filter(n=>n.tag==="text");assert.deepEqual(texts.map(n=>[n.attrs.x,n.attrs.y]),[[25,34],[752,34],[83,75],[83,305],[92,334],[417,334],[742,334],[417,370]]);
 assert.deepEqual(nodes.find(n=>n.tag==="rect").attrs,{width:800,height:390,class:"section-bg"});
 const {nx,ny,dxUm}=result.grid,depth=result.depthNm.slice((ny>>1)*nx,((ny>>1)+1)*nx);
 assert.equal(nodes.find(n=>n.tag==="polyline").attrs.points,depth.map((v,i)=>(92+(i+.5)*dxUm/100*650)+","+(69+v/50*230)).join(" "));
 render(null);assert.equal(nodes.length,4);assert(!nodes.some(n=>n.tag==="polyline"))
});
