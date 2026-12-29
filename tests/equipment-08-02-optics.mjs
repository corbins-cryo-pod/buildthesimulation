import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,requiredSourceNode} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {OPTICAL_OWNERSHIP as MAP} from '../public/equipment-prototypes/08-02/current/optics-ownership.mjs';
import {bindOptics,opticsOf,validOptics,fieldDiameterM} from '../public/equipment-prototypes/08-02/current/optics-rig.mjs';
import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {state,run,panelOf,parkedHeight,resetHeight} from '../public/equipment-prototypes/08-02/current/device.mjs';
import {createSession,advanceSession,snapshotSession,restoreSession,assemblyReceipt} from '../public/equipment-prototypes/08-02/current/session.mjs';
import {TOOL_LIFTER_PROTECT_UM,TOOL_LIFTER_LEVER_DEG,minFocusTick} from '../public/equipment-prototypes/08-02/current/accessories.mjs';

const file=new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url);
const href=new URL('../public/vendor/three/three.module.js',import.meta.url).href;
const hooks=registerHooks({resolve(spec,ctx,next){return next(spec==='/vendor/three/three.module.js'?href:spec,ctx);}});
const loader=async()=>{
 const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');
 return detailedModel(new GLTFLoader(),{fetchAsset:async()=>({ok:true,text:async()=>readFileSync(file,'utf8')})});
};
function vec(m,i,name){
 return new T.Vector3().fromBufferAttribute(m.geometry.attributes[name],i);
}
function capture(mesh,first,count){
 const p=mesh.geometry.index.array.subarray(first*3,(first+count)*3),normal=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
 return Array.from(p,i=>({p:vec(mesh,i,'position').applyMatrix4(mesh.matrixWorld),
  n:vec(mesh,i,'normal').applyNormalMatrix(normal)}));
}
function worldBounds(tris){return new T.Box3().setFromPoints(tris.map(a=>a.p));}
test('all exact donor optical triangles, normals, material and neutral world bounds survive source ownership split',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(4.7,1.1,-6.2);host.rotation.y=1.13;root.rotation.y=-.31;host.add(root);host.updateMatrixWorld(true);
 const originals=new Map(MAP.meshes.map(m=>[m.mesh,requiredSourceNode(root,m.mesh)])),expected=new Map();
 let donorDisposed=0,materialDisposed=0;
 for(const d of MAP.meshes){
  const m=originals.get(d.mesh);m.geometry.addEventListener('dispose',()=>donorDisposed++);m.material.addEventListener('dispose',()=>materialDisposed++);
  for(const run of d.runs)expected.set(run.part,{mesh:m,triangles:capture(m,run.start,run.count)});
 }
 const originalBounds=worldBounds([...expected.values()].flatMap(x=>x.triangles));
 const optics=bindOptics(T,root);assert.throws(()=>bindOptics(T,root),/already has/);
 host.updateMatrixWorld(true);
 assert.equal(optics.parts.size,MAP.sourceObjects);assert.equal(MAP.triangleCount,3220);
 let maxPosition=0,maxNormal=0,triangles=0;const all=[];
 for(const [name,group] of optics.parts){
  const expectedPart=expected.get(name),piece=group.children[0];assert.ok(piece.isMesh);assert.equal(piece.material,expectedPart.mesh.material);
  const actual=capture(piece,0,piece.geometry.index.count/3);assert.equal(actual.length,expectedPart.triangles.length);triangles+=actual.length/3;all.push(...actual);
  actual.forEach((x,i)=>{maxPosition=Math.max(maxPosition,x.p.distanceTo(expectedPart.triangles[i].p));maxNormal=Math.max(maxNormal,x.n.distanceTo(expectedPart.triangles[i].n));});
  assert.equal(expectedPart.mesh.visible,false);
 }
 assert.equal(triangles,3220);assert.ok(maxPosition<1e-10,'neutral donor position '+maxPosition);assert.ok(maxNormal<1e-8,'donor normals '+maxNormal);
 const bound=worldBounds(all);assert.ok(bound.min.distanceTo(originalBounds.min)<1e-10);assert.ok(bound.max.distanceTo(originalBounds.max)<1e-10);
 const rail=optics.parts.get('Scope rail clamp'),shaft=optics.parts.get('Focus carrier shaft'),lens=optics.controls.lens;
 const fixed0=[rail,shaft].map(o=>o.getWorldPosition(new T.Vector3())),lens0=lens.getWorldPosition(new T.Vector3());
 const state={optics:{focusTick:8,zoomTick:6,pitchDeg:3,yawDeg:-2,pivotLocked:false}};
 optics.advance(state);host.updateMatrixWorld(true);
 [rail,shaft].forEach((o,i)=>assert.ok(o.getWorldPosition(new T.Vector3()).distanceTo(fixed0[i])<1e-12));
 assert.ok(lens.getWorldPosition(new T.Vector3()).distanceTo(lens0)>.002);
 const camera=new T.OrthographicCamera(),tip=requiredSourceNode(root,'Tool_Tip'),g=optics.geometry(state,tip,camera,1.3);
 assert.ok(g.center.every(Number.isFinite)&&g.axis.every(Number.isFinite));assert.ok(Math.abs(new T.Vector3(...g.axis).length()-1)<1e-12);
 assert.ok(Math.abs(camera.position.distanceTo(lens.getWorldPosition(new T.Vector3())))<1e-12);
 const aim=new T.Vector3();camera.getWorldDirection(aim);assert.ok(aim.distanceTo(new T.Vector3(...g.axis))<1e-9);
 assert.ok(Math.abs(g.fieldDiameterMm-fieldDiameterM(state)*1000)<1e-10);
 const posed=lens.getWorldPosition(new T.Vector3()),q=lens.getWorldQuaternion(new T.Quaternion());
 let ownDisposed=0;for(const group of optics.parts.values())group.children[0].geometry.addEventListener('dispose',()=>ownDisposed++);
 optics.dispose();optics.dispose();assert.equal(ownDisposed,MAP.sourceObjects);assert.equal(donorDisposed,0);assert.equal(materialDisposed,0);
 for(const m of originals.values())assert.equal(m.visible,true);
 assert.throws(()=>optics.advance(state),/released/);
 const same=bindOptics(T,root);same.advance(state);host.updateMatrixWorld(true);
 assert.ok(same.controls.lens.getWorldPosition(new T.Vector3()).distanceTo(posed)<1e-12);
 assert.ok(same.controls.lens.getWorldQuaternion(new T.Quaternion()).angleTo(q)<1e-7);
 assert.equal(same.optic.children.filter(o=>o.name==='08-02 optical pivot (authored)').length,1);
 same.dispose();
 console.log('Neutral optical ownership:',triangles,'triangles; max world vertex/normal residual',maxPosition,maxNormal);
});
test('actual source focus/zoom knob axes support angular rays and finite bounds under rotated host',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(2,.7,-1.3);host.rotation.y=-.71;root.rotation.y=.46;host.add(root);
 const optics=bindOptics(T,root);host.updateMatrixWorld(true);const s={};
 for(const [name,value] of [['focusLeft',4],['focusRight',-3],['zoomLeft',5],['zoomRight',7]]){
  const node=optics.controlFor(name),q=node.getWorldQuaternion(new T.Quaternion()),center=node.getWorldPosition(new T.Vector3());
  const localAxis=new T.Vector3(name.startsWith('focus')?1:0,name.startsWith('zoom')?1:0,0),axis=localAxis.applyQuaternion(q);
  const v=new T.Vector3(0,0,name.startsWith('focus')?.015:.004).applyQuaternion(q);
  const start=center.clone().add(v),eye=start.clone().addScaledVector(axis,.2),ray=new T.Raycaster(eye,start.clone().sub(eye).normalize());
  const drag=optics.beginTurn(name,ray,s);assert.ok(drag,name);
  const target=optics.turnTarget(drag,value);assert.ok(target,name);
  const eye2=target.clone().addScaledVector(axis,.2),ray2=new T.Raycaster(eye2,target.clone().sub(eye2).normalize());
  assert.equal(optics.turnValue(ray2,drag),value,name);
 }
 assert.equal(validOptics(opticsOf({})),true);assert.equal(validOptics({...opticsOf({}),focusTick:13}),false);
 assert.equal(validOptics({...opticsOf({}),pitchDeg:NaN}),false);
 optics.dispose();
});

function chain(){let s=createSession(),t=0;return {get s(){return s;},go(type,extra={},ok=true){const r=advanceSession(s,{type,...extra,now:t+=1000});assert.equal(r.ok,ok,r.notice);s=r.session;return r;}};}
test('independent mechanical tool lifter is durable, not High/Low reset or bond permission',()=>{
 const a=chain();a.go('toolLifter',{poseReady:false},false);a.go('toolLifter',{poseReady:true});
 assert.equal(a.s.device.power,false);assert.equal(a.s.device.toolLifted,true);assert.equal(parkedHeight(a.s.device),TOOL_LIFTER_PROTECT_UM);
 const off=restoreSession(snapshotSession(a.s));assert.equal(off.device.toolLifted,true);assert.equal(off.device.power,false);
 a.go('power');a.go('mount');a.go('aim',{index:0});
 a.go('press',{},false);assert.equal(a.s.device.phase,'reset');assert.equal(a.s.device.assembly.pending,null);
 a.go('manualMode');a.go('manualStart',{},false);assert.equal(a.s.device.assembly.revision,0);
 a.go('manualMode');a.go('resetHeight');assert.equal(resetHeight(a.s.device),12700);assert.equal(parkedHeight(a.s.device),15000);
 a.go('toolLifter',{poseReady:true});assert.equal(a.s.device.toolLifted,false);assert.equal(parkedHeight(a.s.device),12700);
 a.go('resetHeight');a.go('press');a.go('toolLifter',{poseReady:true},false);assert.equal(a.s.device.phase,'search1');
 a.go('release');const pending=a.s.device.assembly.pending;assert.ok(pending);
 a.go('toolLifter',{poseReady:true},false);assert.equal(a.s.device.assembly.pending,pending);
 a.go('aim',{index:1});a.go('press');a.go('release');assert.equal(a.s.device.assembly.revision,1);
 a.go('toolLifter',{poseReady:true});const saved=snapshotSession(a.s),restored=restoreSession(saved);
 assert.equal(restored.device.toolLifted,true);assert.equal(restored.device.assembly.revision,1);
 assert.deepEqual(assemblyReceipt(restored),assemblyReceipt(a.s));
 const bad=JSON.parse(JSON.stringify(saved));bad.setup.toolLifted=false;assert.throws(()=>restoreSession(bad),/setup does not follow/);
});
test('common optical adjustment, conditional clearance and pivot lock replay without changing pending route',()=>{
 const a=chain(),opt=(field,value,ok=true)=>a.go('scopeSet',{field,value},ok);
 opt('pitchDeg',2,false);opt('focusTick',-6);a.go('scopeLock',{poseReady:false},false);assert.equal(opticsOf(a.s.device).pivotLocked,true);a.go('scopeLock',{poseReady:true});opt('pitchDeg',1,false);
 opt('focusTick',-2);a.go('scopeSet',{field:'pitchDeg',value:1,poseReady:false},false);assert.equal(opticsOf(a.s.device).pitchDeg,0);a.go('scopeSet',{field:'pitchDeg',value:1,poseReady:true});opt('focusTick',-3,false);
 opt('pitchDeg',2,false);opt('focusTick',0);opt('pitchDeg',2);
 // Stronger continuous optical/head envelope exposed the formerly
 // admitted +3deg/-1mm corner. It must refuse in both adjustment directions.
 opt('focusTick',-2,false);opt('pitchDeg',3,false);
 opt('focusTick',4);opt('pitchDeg',3);opt('focusTick',-2,false);opt('focusTick',3,false);
 opt('pitchDeg',4,false);opt('yawDeg',-4,false);opt('yawDeg',-2);opt('zoomTick',10);
 a.go('scopeLock');opt('yawDeg',0,false);
 const saved=snapshotSession(a.s),restored=restoreSession(saved);
 assert.ok(saved.events.some(e=>e.action==='scopeLock'&&e.payload.poseReady===true&&e.ok));assert.ok(saved.events.some(e=>e.action==='scopeSet'&&e.payload.poseReady===false&&!e.ok));
 assert.deepEqual(opticsOf(restored.device),opticsOf(a.s.device));assert.deepEqual(opticsOf(restored.device),{focusTick:4,zoomTick:10,pitchDeg:3,yawDeg:-2,pivotLocked:true});
 assert.equal(fieldDiameterM(restored.device),.0365/6.3);
 const bad=JSON.parse(JSON.stringify(saved));bad.setup.optics.focusTick=-2;assert.throws(()=>restoreSession(bad),/Invalid restored setup/);
 const bad2=JSON.parse(JSON.stringify(saved));bad2.setup.optics.zoomTick=9;assert.throws(()=>restoreSession(bad2),/setup does not follow/);
 const old=snapshotSession(createSession());delete old.setup.optics;delete old.setup.toolLifted;assert.equal(restoreSession(old).device.toolLifted,false);assert.deepEqual(opticsOf(restoreSession(old).device),opticsOf({}));
 a.go('power');a.go('mount');a.go('aim',{index:0});a.go('press');
 a.go('scopeLock',{},false);a.go('release');const pending=a.s.device.assembly.pending;
 a.go('scopeLock');opt('pitchDeg',2);opt('focusTick',5);opt('zoomTick',6);assert.equal(a.s.device.assembly.pending,pending);
 a.go('aim',{index:1});a.go('press');a.go('release');assert.equal(a.s.device.assembly.revision,1);
 assert.equal(restoreSession(snapshotSession(a.s)).device.assembly.revision,1);
});
function actualGeometryBounds(mesh,matrix=mesh.matrixWorld){
 const out=new T.Box3(),v=new T.Vector3(),a=mesh.geometry.attributes.position;
 for(let i=0;i<a.count;i++)out.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(matrix));
 return out;
}
function raySamples(T,root,pick,control,position,target,bench,board){
 const camera=new T.PerspectiveCamera(42,1.22,.00016,24);camera.position.set(...position);camera.lookAt(...target);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);root.updateMatrixWorld(true,true);
 const b=new T.Box3().setFromObject(control),pts=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])pts.push(new T.Vector3(x,y,z).project(camera));
 const mx=Math.max(-1,Math.min(...pts.map(p=>p.x))),Mx=Math.min(1,Math.max(...pts.map(p=>p.x))),my=Math.max(-1,Math.min(...pts.map(p=>p.y))),My=Math.min(1,Math.max(...pts.map(p=>p.y)));
 const rc=new T.Raycaster();let hits=0,usable=0;
 if(mx<=Mx&&my<=My)for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
  rc.setFromCamera(new T.Vector2(mx+(Mx-mx)*i/12,my+(My-my)*j/12),camera);
  const a=pick(rc,[bench,board]);if(a?.surface===control.name){hits++;if(a.type==='opticsTurn'&&a.control)usable++;}
 }
 return [hits,usable];
}
test('source-documented lateral zoom grip correction retains source meshes, supports real direct rays and rear occlusion',async()=>{
 const root=await loader();root.position.y=.9;const world=new T.Scene();world.add(root);
 const bench=new T.Mesh(new T.BoxGeometry(1.45,.06,.97),new T.MeshStandardMaterial());bench.position.y=.87;world.add(bench);
 const board=new T.Mesh(new T.PlaneGeometry(.39,.5),new T.MeshBasicMaterial({side:T.DoubleSide}));board.position.set(-.55,1.34,.12);board.rotation.y=.2;world.add(board);
 const base=bindOptics(T,root),old={};world.updateMatrixWorld(true);
 const left=[[-.35,1.42,.43],[-.04,1.26,.16]],right=[[.35,1.42,.43],[.04,1.26,.16]],rear=[[0,1.18,-1.15],[0,1.12,0]],lifter=[[-.35,1.21,.28],[-.05,1.11,.06]];
 for(const [k,view] of [['zoomLeft',left],['zoomRight',right]]){
  const o=base.controls[k];old[k]={pos:o.position.clone(),attr:o.children[0].geometry.attributes.position.array.slice(),index:o.children[0].geometry.index.array.slice(),material:o.children[0].material};
  const visible=node=>{for(let n=node;n;n=n.parent)if(!n.visible)return false;return true;};
  const rawPick=rc=>{const first=rc.intersectObject(root,true).find(h=>visible(h.object)&&h.object.material?.visible!==false);if(first?.object.parent===o)return {surface:o.name};return null;};
  assert.equal(raySamples(T,root,rawPick,o,...view,bench,board)[0],0,'buried source zoom unexpectedly visible');
 }
 base.dispose();
 const rig=createNativeRig(T,root);rig.advance(state(),0);world.updateMatrixWorld(true);
 for(const [k,view] of [['zoomLeft',left],['zoomRight',right]]){
  const o=rig.optics.controls[k],original=old[k],piece=o.children[0];
  assert.deepEqual(piece.geometry.attributes.position.array,original.attr);
  assert.deepEqual(piece.geometry.index.array,original.index);assert.equal(piece.material,original.material);
  assert.ok(Math.abs(Math.abs(o.position.x-original.pos.x)-.01573)<2e-8);
  const axis=new T.Vector3(0,1,0).applyQuaternion(o.quaternion);assert.ok(Math.abs(Math.abs(axis.x)-1)<1e-12);
  const shaft=rig.optics.carrier.getObjectByName('Inferred lateral zoom shaft '+(k==='zoomLeft'?'L':'R'));assert.ok(shaft);
  const sh=actualGeometryBounds(shaft),kn=actualGeometryBounds(piece),body=actualGeometryBounds(rig.optics.parts.get('Binocular head cast').children[0]);
  assert.ok(sh.intersectsBox(kn)&&sh.intersectsBox(body),'shaft must meet source body and recovered knob');
  assert.ok(raySamples(T,root,rig.pick,o,...view,bench,board)[0]>20,'real visible side zoom '+k);
 }
 for(const [k,view] of [['focusLeft',left],['focusRight',right],['toolLifter',lifter],['ocularLeft',left],['ocularRight',right]])assert.ok(raySamples(T,root,rig.pick,rig.physicalControl(k),...view,bench,board)[0]>0,k);
 for(const k of ['zoomLeft','zoomRight','focusLeft','focusRight','toolLifter','ocularLeft','ocularRight'])
  assert.equal(raySamples(T,root,rig.pick,rig.physicalControl(k),...rear,bench,board)[0],0,'rear source occlusion '+k);
 // Actual measured source geometry of the exposed scale witness sits
 // on the recovered knob face, not an empty-air action surface.
 const rightDial=rig.optics.controls.zoomRight,body=rightDial.children[0],sourceFace=actualGeometryBounds(body,body.matrix).max.y;
 for(const tick of rightDial.children.slice(1)){
  tick.updateMatrix();const box=actualGeometryBounds(tick,tick.matrix);
  assert.ok(box.min.y<=sourceFace&&box.max.y>sourceFace,'scale witness meets actual source face');
 }
 // Both visible lateral knobs share the same global shaft rotation.
 const lq=rig.optics.controls.zoomLeft.quaternion.clone(),rq=rig.optics.controls.zoomRight.quaternion.clone();
 rig.optics.advance({optics:{...opticsOf({}),zoomTick:4}});
 const leftDelta=rig.optics.controls.zoomLeft.quaternion.clone().multiply(lq.invert()),rightDelta=rig.optics.controls.zoomRight.quaternion.clone().multiply(rq.invert());
 assert.ok(leftDelta.angleTo(rightDelta)<1e-7,'shared lateral zoom shaft orientation');
 rig.optics.restoreNeutral();
 const s={...state(),toolLifted:true},tip0=rig.parts.tip.getWorldPosition(new T.Vector3());
 rig.advance(s,2000);world.updateMatrixWorld(true);
 const tip1=rig.parts.tip.getWorldPosition(new T.Vector3());assert.ok(Math.abs(tip1.y-tip0.y-.0084)<2e-7);
 const sourceLifter=requiredSourceNode(root,'Tool_Lifter');
 assert.ok(Math.abs(sourceLifter.rotation.x-TOOL_LIFTER_LEVER_DEG*Math.PI/180)<1e-8);
 assert.ok(Math.abs(rig.mechanism.actualH-.015)<1e-12);
 // Restore exact parked raised mode and actual optical source settings.
 const parked={...s,optics:{focusTick:4,zoomTick:6,pitchDeg:2,yawDeg:0,pivotLocked:true}};
 // Invalid injected accessories must not reset an existing actual pose.
 const atLift=rig.parts.tip.getWorldPosition(new T.Vector3());assert.throws(()=>rig.restoreParkedPose({...parked,optics:{...parked.optics,focusTick:-12}},4000),/Invalid source optical/);
 assert.ok(rig.parts.tip.getWorldPosition(new T.Vector3()).distanceTo(atLift)<1e-12);
 rig.restoreParkedPose(parked,4000);world.updateMatrixWorld(true);assert.equal(rig.mechanism.actualH,.015);
 assert.ok(rig.cyclePoseReady(parked));
 rig.dispose();const reopened=createNativeRig(T,root);reopened.restoreParkedPose(parked,0);
 assert.equal(root.getObjectsByProperty('name','Inferred lateral zoom shaft R').length,1);assert.equal(reopened.mechanism.actualH,.015);
 reopened.dispose();assert.equal(root.getObjectsByProperty('name','Inferred lateral zoom shaft R').length,0);
});
test('objective geometric field uses real source occlusion, not a fabricated view of the wedge',async()=>{
 const root=await loader(),rig=createNativeRig(T,root);let s=state(),t=0;
 for(const a of [{type:'power'},{type:'mount'},{type:'aim',index:0},{type:'press'},{type:'release'}]){
  const r=run(s,{...a,now:t+=1000});assert.equal(r.ok,true,r.notice);s=r.state;
 }
 s={...s,optics:{focusTick:7,zoomTick:10,pitchDeg:2,yawDeg:0,pivotLocked:true}};rig.advance(s,t+=10000);rig.advance(s,t+=10000);
 const cam=new T.OrthographicCamera(),q=rig.optics.geometry(s,rig.parts.tip,cam,1.22);
 assert.equal(q.tipWithinField,true);assert.equal(q.viewObstructed,true);assert.match(q.firstOpaqueSurface,/collet|clamp|wedge/i);
 assert.ok(Math.abs(q.focusErrorMm)<.25);assert.ok(q.lateralTargetErrorMm<1);assert.ok(Math.abs(q.fieldDiameterMm-.0365/6.3*1000)<1e-8);
 rig.dispose();
});
