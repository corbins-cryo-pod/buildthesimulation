import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,requiredSourceNode} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {rightPanel,RIGHT_PANEL_ROLES} from '../public/equipment-prototypes/08-02/current/right-panel.mjs';
import {keypadVisual} from '../public/equipment-prototypes/08-02/current/keypad-visual.mjs';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {instrumentIdentity} from '../public/equipment-prototypes/08-02/current/identity-plate.mjs';
import {fitPerspective,cameraInputPolicy,viewportChangeRequiresCancel,capturePointerProjection,pointerProjectionValid,pointerNDC} from '../public/equipment-prototypes/08-02/current/metric-camera.mjs';
import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {state,run,pad,activeChannel} from '../public/equipment-prototypes/08-02/current/device.mjs';
const hooks=registerHooks({resolve(x,c,n){return n(x==='/vendor/three/three.module.js'?new URL('../public/vendor/three/three.module.js',import.meta.url).href:x,c);}});
async function loader(){const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');return detailedModel(new GLTFLoader(),{fetchAsset:async()=>({ok:true,text:async()=>readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8')})});}
function capture(m,first,count){
 const i=m.geometry.index.array.subarray(first*3,(first+count)*3),N=new T.Matrix3().getNormalMatrix(m.matrixWorld),a=m.geometry.attributes;
 return Array.from(i,k=>[new T.Vector3().fromBufferAttribute(a.position,k).applyMatrix4(m.matrixWorld),new T.Vector3().fromBufferAttribute(a.normal,k).applyNormalMatrix(N)]);
}
function visible(node){for(let o=node;o;o=o.parent)if(o.visible===false)return false;return true;}
function opaque(o){return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);}
function actualRayCounts(scene,camera,control,pick){
 const b=new T.Box3().setFromObject(control,true),pts=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])pts.push(new T.Vector3(x,y,z).project(camera));
 const minx=Math.max(-1,Math.min(...pts.map(p=>p.x))),maxx=Math.min(1,Math.max(...pts.map(p=>p.x))),miny=Math.max(-1,Math.min(...pts.map(p=>p.y))),maxy=Math.min(1,Math.max(...pts.map(p=>p.y)));
 let count=0;const rc=new T.Raycaster();
 if(minx<=maxx&&miny<=maxy)for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
  rc.setFromCamera(new T.Vector2(minx+(maxx-minx)*i/12,miny+(maxy-miny)*j/12),camera);if(pick(rc,control))count++;
 }
 return count;
}
test('source six-cap appearance is exact once, physical UV labels, transactional rollback and source-owned disposal',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(4.7,1.1,-6.2);host.rotation.y=1.13;root.rotation.y=-.31;host.add(root);host.updateMatrixWorld(true);
 const parent=requiredSourceNode(root,'Temperature_Panel'),packed=requiredSourceNode(root,'Temperature_Panel • Gray keycaps'),display=requiredSourceNode(root,'Heater dark display'),old={g:packed.geometry,m:packed.material,dg:display.geometry,dm:display.material};
 let donorDisposed=0;for(const x of [old.g,old.m,old.dg,old.dm])x.addEventListener('dispose',()=>donorDisposed++);
 const originalChildren=parent.children.slice(),expected=Array.from({length:6},(_,i)=>capture(packed,i*92,92));
 let r=0;assert.throws(()=>rightPanel(T,parent,()=>{if(++r===3)throw Error('register failure');}),/register failure/);
 assert.deepEqual(parent.children,originalChildren);assert.equal(packed.visible,true);assert.equal(display.geometry,old.dg);assert.equal(display.material,old.dm);
 const panel=rightPanel(T,parent,()=>{});assert.throws(()=>rightPanel(T,parent,()=>{}),/live visual binding/);
 host.updateMatrixWorld(true);assert.equal(packed.visible,false);assert.equal(panel.items.length,6);assert.equal(panel.displayStatus,'UNMODELED');
 let maxP=0,maxN=0,total=0;
 for(const [i,a] of panel.items.entries()){
  const actual=capture(a.mesh,0,92);total+=actual.length/3;assert.equal(a.group.children.length,1,'No separate coplanar cap/legend');
  assert.equal(a.mesh.material.map,a.label.texture);assert.equal(a.mesh.material.metalness,0);
  for(const [j,v] of actual.entries()){maxP=Math.max(maxP,v[0].distanceTo(expected[i][j][0]));maxN=Math.max(maxN,v[1].distanceTo(expected[i][j][1]));}
  const tex=a.label.texture.image.data;let black=0;for(let k=0;k<tex.length;k+=4){assert.equal(tex[k+3],255);if(tex[k]<40)black++;}assert.ok(black>20);
 }
 assert.equal(total,552);assert.ok(maxP<1e-10&&maxN<1e-8);
 assert.deepEqual(display.geometry.attributes.position.array,old.dg.attributes.position.array);assert.deepEqual(display.geometry.index.array,old.dg.index.array);
 const led=panel.items.find(x=>x.r.name==='loadClamp'),before=led.label.texture.image.data.slice(),z=led.group.position.z;
 const lamp=panel.items.find(x=>x.r.name==='areaLight'),unsupported=panel.items.filter(x=>['setup','test'].includes(x.r.name)),originalInk=[lamp,...unsupported].map(a=>a.label.texture.image.data.slice());
 // Source photo has upper-left apertures on the four indicated buttons,
 // but no fabricated LIGHT state; unmodeled force/ultrasonic indicators
 // cannot illuminate, including if unknown fields enter an external state.
 assert.deepEqual(panel.items.filter(a=>a.r.indicator).map(a=>a.r.name),['setup','test','loadClamp','highReset']);
 panel.advance({power:true,panel:{light:true,clampOpen:true,unmodeled:true,setupActive:true,testActive:true}},1000);assert.notDeepEqual(led.label.texture.image.data,before);
 [lamp,...unsupported].forEach((a,i)=>assert.deepEqual(a.label.texture.image.data,originalInk[i]));
 panel.pulse({surface:led.r.surface},1000);panel.advance({power:true,panel:{light:true,clampOpen:true}},1050);assert.ok(Math.abs(led.group.position.z-z+.00035)<1e-12);
 panel.restoreNeutral();assert.equal(led.group.position.z,z);
 panel.dispose();panel.dispose();assert.equal(packed.visible,true);assert.equal(packed.geometry,old.g);assert.equal(packed.material,old.m);assert.equal(display.geometry,old.dg);assert.equal(display.material,old.dm);
 assert.equal(donorDisposed,0);assert.deepEqual(parent.children,originalChildren);
 const again=rightPanel(T,parent,()=>{});again.dispose();
 console.log('Right source neutral residual:',maxP,maxN,'all',total,'triangles.');
});
test('source 18 keypad appearances retain 3384 cap triangles and actual ink lifetime; physical inventory tag stays within envelope',async()=>{
 const root=await loader(),k=requiredSourceNode(root,'Keypad'),e=requiredSourceNode(root,'Enclosure');root.updateWorldMatrix(true,true);
 const oldBounds=new T.Box3().setFromObject(root,true),iv=keypadVisual(T,k);assert.throws(()=>keypadVisual(T,k),/live visual binding/);assert.equal(iv.items.length,18);
 let tris=0;
 for(const x of iv.items){
  assert.deepEqual(x.geometry.attributes.position.array,x.oldGeometry.attributes.position.array);assert.deepEqual(x.geometry.attributes.normal.array,x.oldGeometry.attributes.normal.array);assert.deepEqual(x.geometry.index.array,x.oldGeometry.index.array);
  assert.equal(x.ink.visible,false);tris+=x.geometry.index.count/3;let ink=0;const data=x.label.texture.image.data;
  for(let i=0;i<data.length;i+=4){assert.equal(data[i+3],255);if(data[i]<50)ink++;}assert.ok(ink>20,x.group.name);
 }
 assert.equal(tris,3384);
 const tag=instrumentIdentity(T,e);assert.throws(()=>instrumentIdentity(T,e),/inventory tag/);root.updateWorldMatrix(true,true);
 const newBounds=new T.Box3().setFromObject(root,true);assert.ok(newBounds.min.distanceTo(oldBounds.min)<1e-10&&newBounds.max.distanceTo(oldBounds.max)<1e-10);
 assert.deepEqual(tag.rect.print,[.149,.031,.261,.061]);assert.deepEqual(tag.geometry.attributes.position.array,tag.oldGeometry.attributes.position.array);assert.deepEqual(tag.geometry.attributes.normal.array,tag.oldGeometry.attributes.normal.array);assert.deepEqual(tag.geometry.index.array,tag.oldGeometry.index.array);
 const p=e.localToWorld(new T.Vector3(.205,.046,.35)),ray=new T.Raycaster(p.clone().add(new T.Vector3(0,0,.20)),new T.Vector3(0,0,-1));
 const hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&opaque(h.object));assert.equal(hit?.object,tag.mesh);assert.equal(hit.face.materialIndex,1);
 tag.dispose();tag.dispose();iv.dispose();iv.dispose();for(const x of iv.items){assert.equal(x.cap.geometry,x.oldGeometry);assert.equal(x.cap.material,x.oldMaterial);assert.equal(x.ink.visible,x.oldVisible);}
 const again=keypadVisual(T,k);again.dispose();
});
test('metric fit retains whole source machine at mobile/desktop aspects; true occluded physical rays stay blocked',async()=>{
 const root=await loader();root.position.y=.9;const scene=new T.Scene();scene.add(root);const rig=createNativeRig(T,root);rig.advance(state(),0);scene.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(root,true),dirs={front:[0,0,1],threeQuarter:[.87,.42,1.03],rear:[0,0,-1],side:[1,0,0]},camera=new T.PerspectiveCamera(42,1.22,.00016,24);
 for(const aspect of [.65,.82,.867,1.22,1.75])for(const d of Object.values(dirs)){
  camera.aspect=aspect;fitPerspective(T,camera,b,new T.Vector3(...d),{margin:.86});
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const p=new T.Vector3(x,y,z).project(camera);assert.ok(Number.isFinite(p.x)&&Math.abs(p.x)<.87&&Math.abs(p.y)<.87);
  }
 }
 assert.throws(()=>fitPerspective(T,camera,b,new T.Vector3(NaN,0,1)),/Invalid/);
 fitPerspective(T,camera,b,new T.Vector3(0,1,0));assert.ok(camera.quaternion.toArray().every(Number.isFinite));
 const bench=new T.Mesh(new T.BoxGeometry(1.45,.06,.97),new T.MeshStandardMaterial());bench.position.y=.87;scene.add(bench);scene.updateMatrixWorld(true);
 const v=(subject,dir)=>{camera.aspect=1.22;fitPerspective(T,camera,new T.Box3().setFromObject(subject,true),new T.Vector3(...dir),{margin:.86});};
 const count=k=>{const o=rig.physicalControl(k);return actualRayCounts(scene,camera,o,(ray,control)=>rig.pick(ray,[bench])?.surface===control.name);};
 v(root,dirs.threeQuarter);for(const k of ['power','gesture','mouseDrag','stitch','manualZ'])assert.ok(count(k)>0,k);
 v(root,dirs.rear);for(const k of ['power','gesture','mouseDrag','loopPlus','loopMinus','searchPlus','searchMinus','keyUp','keyDown','mode','enter','escape','stitch','manualZ','panelReset','highReset','areaLight','loadClamp','grossDrag','rotateDrag','toolLifter','focusLeft','focusRight','zoomLeft','zoomRight','ocularLeft','ocularRight'])assert.equal(count(k),0,k);
 v(root.getObjectByName('Keypad'),[-.03,.285,.097]);for(const k of ['loopPlus','loopMinus','searchPlus','searchMinus','keyUp','keyDown','mode','enter','escape'])assert.ok(count(k)>40,k);
 v(root.getObjectByName('Temperature_Panel'),[.025,.074,.16]);for(const k of RIGHT_PANEL_ROLES.map(x=>x.name))assert.ok(count(k)>40,k);
 rig.dispose();
});
test('external macro actual selected pad and rendered wedge retain physical coordinates in held search/loop',async()=>{
 const root=await loader();root.position.y=.9;const rig=createNativeRig(T,root);let s=state(),clock=0;
 for(const a of [{type:'power'},{type:'mount'},{type:'aim',index:0},{type:'press'}]){const r=run(s,{...a,now:clock+=1000});assert.equal(r.ok,true,r.notice);s=r.state;}
 function check(s){
  rig.advance(s,clock+=10000);rig.advance(s,clock+=10000);root.updateWorldMatrix(true,true);
  const p=pad(s,s.ids[activeChannel(s)]),point=rig.payload.localToWorld(new T.Vector3((p.centerUm[0]-s.ctr[0])*1e-6,p.centerUm[2]*1e-6,-(p.centerUm[1]-s.ctr[1])*1e-6));
  const tip=rig.parts.tip.getWorldPosition(new T.Vector3()),ctr=point.clone();if(tip.distanceTo(point)<.0015)ctr.lerp(tip,.35);
  const camera=new T.PerspectiveCamera(42,1.22,.00016,24);camera.position.copy(ctr).add(new T.Vector3(.0015,.001,.0024));camera.lookAt(ctr);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  for(const [kind,pt] of [['pad',point],['tip',tip]]){
   const q=pt.clone().project(camera);assert.ok(Math.abs(q.x)<.5&&Math.abs(q.y)<.5);
   const ray=new T.Raycaster(camera.position,pt.clone().sub(camera.position).normalize()),hit=ray.intersectObject(root,true).find(h=>visible(h.object)&&opaque(h.object));
   assert.ok(hit);if(kind==='tip')assert.match(hit.object.name,/Wedge_ceramic/);
   else assert.match(hit.object.name,/Physical pad|Inert coupon/);
  }
 }
 check(s);const r=run(s,{type:'release',now:clock+=1000});assert.equal(r.ok,true);assert.equal(r.state.phase,'loop');check(r.state);
 assert.ok(rig.payload.children.some(o=>o.name.startsWith('Tentative first ribbon contact')));
 rig.dispose();
});

test('source actual physical input acquisition cannot be reinterpreted by camera or viewport changes',async()=>{
 const root=await loader();root.position.y=.9;const rig=createNativeRig(T,root);rig.advance(state(),0);root.updateMatrixWorld(true,true);
 const bbox=new T.Box3().setFromObject(root,true),c=new T.PerspectiveCamera(42,1.22,.00016,24),ray=new T.Raycaster();
 fitPerspective(T,c,bbox,new T.Vector3(.87,.42,1.03),{margin:.86});
 const obj=rig.physicalControl('manualZ'),bounds=new T.Box3().setFromObject(obj,true),points=[];
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])points.push(new T.Vector3(x,y,z).project(c));
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
 let start=null;
 for(let j=0;j<=12&&!start;j++)for(let i=0;i<=12&&!start;i++){
  ray.setFromCamera(new T.Vector2(minX+(maxX-minX)*i/12,minY+(maxY-minY)*j/12),c);
  if(rig.pick(ray)?.surface===obj.name)start=rig.beginManualDrag(ray);
 }
 assert.ok(start,'Actual physical Manual source acquisition.');
 const target=root.localToWorld(new T.Vector3(start.startX+.009,-start.plane.constant,start.startZ)),ndc=target.clone().project(c);
 ray.setFromCamera(new T.Vector2(ndc.x,ndc.y),c);assert.equal(rig.manualDragDemand(ray,start),.5);
 // Reproduced hazard: same acquisition plane + fundamentally different
 // camera projection can transform a tiny motion into full pressure.
 const unsafe=new T.PerspectiveCamera(42,1.22,.00016,24);fitPerspective(T,unsafe,bbox,new T.Vector3(1,0,0),{margin:.86});
 ray.setFromCamera(new T.Vector2(ndc.x+.0001,ndc.y),unsafe);const wrong=rig.manualDragDemand(ray,start);
 assert.notEqual(wrong,.5,'Actual camera-reprojection hazard must be captured');
 const rect={left:150,top:90,width:1180,height:900};
 const projection=capturePointerProjection(c,rect),px=rect.left+(ndc.x+1)*rect.width/2,py=rect.top+(1-ndc.y)*rect.height/2,v=new T.Vector2();
 assert.equal(pointerProjectionValid(projection,c,rect),true);
 ray.setFromCamera(pointerNDC(projection,px,py,v),projection.camera);assert.equal(rig.manualDragDemand(ray,start),.5);
 for(const shifted of [{...rect,left:rect.left+1},{...rect,top:rect.top-80},{...rect,width:rect.width+20},{...rect,height:rect.height-5}])
  assert.equal(pointerProjectionValid(projection,c,shifted),false,'Full original CSS canvas rect is part of the gesture.');
 c.copy(unsafe);c.updateMatrixWorld(true);assert.equal(pointerProjectionValid(projection,c,rect),false);
 ray.setFromCamera(pointerNDC(projection,px,py,v),projection.camera);assert.equal(rig.manualDragDemand(ray,start),.5,'Frozen actual camera still maps exact acquired pressure.');
 // Actual pinned OrbitControls: disabled still advances residual damping.
 // The old RAF would continue to move the same acquisition camera.
 const oc=new T.PerspectiveCamera(42,1.22,.00016,24),fitted=fitPerspective(T,oc,bbox,new T.Vector3(.87,.42,1.03),{margin:.86});
 const orbit=new OrbitControls(oc);orbit.target.copy(fitted.center);orbit.enableDamping=true;orbit._rotateLeft(-.9);orbit.update();
 const damped=capturePointerProjection(oc,rect),beforeDamping=oc.position.clone();
 orbit.enabled=false;orbit.update();
 assert.ok(oc.position.distanceTo(beforeDamping)>.001,'Actual residual damping despite disabled controls.');
 assert.equal(pointerProjectionValid(damped,oc,rect),false,'A damped frame cannot authorize another input ray or contact.');
 const held={manualPointer:true,semiHeld:false,dragHeld:false};
 assert.deepEqual(cameraInputPolicy('side','manualApproach1',held),{allowed:false,freezeManual:false});
 assert.deepEqual(cameraInputPolicy('contact','manualApproach2',held),{allowed:false,freezeManual:false});
 assert.deepEqual(cameraInputPolicy('contact','manualContact2',held),{allowed:true,freezeManual:true});
 assert.deepEqual(cameraInputPolicy('front','manualContact2',held),{allowed:false,freezeManual:false});
 assert.equal(cameraInputPolicy('front','search1',{semiHeld:true}).allowed,false);
 assert.equal(cameraInputPolicy('rear','reset',{dragHeld:true}).allowed,false);
 assert.equal(cameraInputPolicy('contact','manualApproach1',{}).allowed,true,'Normalized accessible input has no captured ray.');
 assert.equal(viewportChangeRequiresCancel([1180,900],[1200,900],held),true);
 assert.equal(viewportChangeRequiresCancel([1180,900],[1180,900],held),false);
 assert.equal(viewportChangeRequiresCancel([1180,900],[1200,900],{}),false);
 console.log('Actual old acquisition .5 would be',wrong,'after Side camera; now policy requires refusal.');
 rig.dispose();
});
