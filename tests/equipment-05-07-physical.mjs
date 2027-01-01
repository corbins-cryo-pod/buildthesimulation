import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import crypto from "node:crypto";
import * as M from "../public/equipment/05-07/station.mjs";
import {T,makeGeometry,makeCoupon,sourcePose,applyPhysicalPose,ENHANCED_VIEWS,firstVisibleHit,couponTransferPath,visible} from "../public/equipment-prototypes/05-07/current/rig.mjs";
import {MODEL,DETAIL_ACTIONS,clearanceLedger,cableMotionBounds,drawerPath,addPhysicalDetail,driveCommand,isolatedTipPair,tipPairClearance,tipMotionClear} from "../public/equipment-prototypes/05-07/current/physical-detail.mjs";
import {SOURCE,makeStation} from "../public/equipment-prototypes/05-07/current/state.mjs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url)),j=p=>JSON.parse(read(p)),hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const P="public/equipment/05-07/",raw=read(P+"summit-11000b.glb"),buf=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
const fixture=j(P+"coupon-example.json"),machine=makeStation(M,fixture,j(P+"keithley-setup.json"),j(P+"contact-example.json"),j(P+"open-example.json"),j(P+"settled-volts.json"));
const go=(e,...actions)=>actions.reduce((s,a)=>Array.isArray(a)?machine.append(s,...a):machine.append(s,a),e),open=()=>go(machine.make(),"shield","drawer"),loaded=()=>go(open(),"load","drawer","shield");
const near=(a,b,e=1e-8)=>assert.ok(Math.abs(a-b)<=e,String(a)+" != "+String(b)),v=a=>new T.Vector3(...a);
function current(){const g=makeGeometry(buf,[new T.Texture(),new T.Texture()]);const d=addPhysicalDetail(g);return {g,d}}
function pose(g,d,s){applyPhysicalPose(g,sourcePose(s),d)}
function extrema(o){const b=new T.Box3();o.traverse(x=>{if(x.isMesh&&visible(x)){x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))}});return b}
function mesh(name,g){const a=g.get(name);assert(a.isMesh);return a}
function shoot(o,x,y,z,d){const r=new T.Raycaster(v([x,y,z]),v(d));return r.intersectObject(o,true).filter(h=>visible(h.object))}
function points(root,fn){root.traverse(o=>{if(o.isMesh&&visible(o)){const p=o.geometry.attributes.position;for(let k=0;k<p.count;k++)fn(new T.Vector3().fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld),o)}})}
test("Enhanced instance is true new separate detail on exact immutable direct geometry, not a renamed donor",()=>{
 assert.equal(hash(raw),SOURCE.model);const old=makeGeometry(buf,[new T.Texture(),new T.Texture()]);
 let n=0,t=0;old.root.traverse(o=>{if(o.isMesh){n++;t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([n,t],[64,10080]);
 const {g,d}=current();assert(d.metrics().meshes>=810&&d.metrics().triangles>=100000);assert.equal(d.metrics().retired,60);
 assert(d.retired.every(x=>x.visible===false&&x.userData.enhancedRetired===true));assert(d.made.every(x=>x.geometry.attributes.position.count>0&&x.name&&x.userData.enhanced===true));
 assert.equal(new Set(d.made.map(x=>x.name)).size,d.made.length);
 assert.equal(g.get("drawer").parent,g.root);assert.equal(g.get("stage_xy").parent,g.get("drawer"));assert.equal(g.get("rotor").parent,g.get("stage_xy"));assert.equal(g.get("coupon").parent,g.get("rotor"));
 const plaques=[];g.root.traverse(o=>{if(o.isMesh&&visible(o)&&o.material.map)plaques.push(o.material.name)});assert.deepEqual(plaques.sort(),["plaque","side"]);assert.equal(hash(raw),SOURCE.model);
});
test("Actual enhanced nominal platen and separately drawn stepped insert have true reciprocal apertures",()=>{
 const {g,d}=current();pose(g,d,machine.make().state);const m=mesh("Physical steel platen nominal rectangle",g),i=mesh("Physical stepped removable ring insert",g);
 m.geometry.computeBoundingBox();const size=m.geometry.boundingBox.getSize(new T.Vector3());near(size.x,.745,5e-8);near(size.z,.595,5e-8);near(size.y,.020,5e-8);
 const cx=MODEL.datum[0],cz=MODEL.datum[2];
 assert.equal(shoot(m,cx,.28,cz,[0,1,0]).length,0);assert.equal(shoot(m,cx+.14,.28,cz,[0,1,0]).length,0);
 near(shoot(m,cx+.29,.28,cz+.013,[0,1,0])[0].point.y,Math.fround(.300));
 assert.equal(shoot(i,cx,.28,cz,[0,1,0]).length,0);near(shoot(i,cx+.14,.28,cz,[0,1,0])[0].point.y,Math.fround(.309));
 near(shoot(i,cx+.14,.34,cz,[0,-1,0])[0].point.y,Math.fround(.320))
});
test("Exact 200mm chuck face uses real open microhole geometry, backed by a separate solid layer",()=>{
 const {g,d}=current();pose(g,d,machine.make().state);const cap=mesh("Physical 200mm chuck true perforated face",g),back=mesh("Physical chuck polished upper flange",g);
 const [x,y,z]=MODEL.datum;let max=0;points(cap,p=>{max=Math.max(max,Math.hypot(p.x-x,p.z-z));assert(p.y<=MODEL.chuckTop+1e-8)});
 near(max,.1);for(const [r,t]of [[.005,0],[.025,0],[.065,0],[.095,0],[.025,Math.PI/6]]){
  const cx=x+r*Math.cos(t),cz=z+r*Math.sin(t);assert.equal(shoot(cap,cx,.32,cz,[0,-1,0]).length,0);assert(shoot(back,cx,.32,cz,[0,-1,0]).length>0)
 }near(shoot(cap,x,.32,z,[0,-1,0])[0].point.y,MODEL.chuckTop)
});
test("Full authored 203mm XY corner and theta source poses clear actual modeled stepped ring; original solver untouched",()=>{
 const {g,d}=current(),e=loaded(),c=clearanceLedger();assert(Object.values(c).every(x=>x>0));
 const outer=MODEL.platenOuterR*Math.cos(Math.PI/96),[cx,_,cz]=MODEL.datum;
 for(const xM of [-MODEL.stageLimit,0,MODEL.stageLimit])for(const yM of [-MODEL.stageLimit,0,MODEL.stageLimit])for(const thetaRad of [-M.METRIC.maxThetaRad,0,M.METRIC.maxThetaRad]){
  const s=go(e,["stage",{xM,yM,thetaRad}]).state;pose(g,d,s);
  let r=0,h=-1;points(d.parents.rotor,p=>{r=Math.max(r,Math.hypot(p.x-cx,p.z-cz));h=Math.max(h,p.y)});
  assert(r<outer);assert(h<MODEL.insertLow);near(g.get("rotor").rotation.y,thetaRad);
  const stage=extrema(d.parents.stage_xy);assert(stage.min.x>cx-MODEL.bayHalfWidth&&stage.max.x<cx+MODEL.bayHalfWidth);assert(stage.max.z<MODEL.doorZ-.007);
 }
});
test("Ordered rollout physically lowers before translation and lifts after inward return; all modeled segment envelopes clear",()=>{
 const {g,d}=current(),a=sourcePose(machine.make().state),b=sourcePose(open().state),c=clearanceLedger();
 const out=drawerPath(a,b),back=drawerPath(b,a);
 assert.deepEqual(out,[a,{...a,drawerY:b.drawerY},b]);assert.deepEqual(back,[b,{...b,drawerZ:a.drawerZ},a]);
 assert(c.drawerLoweredPlatenMargin>0&&c.drawerBaseMargin>0&&c.drawerSideMargin>0);
 const mix=(p,q,f)=>Object.fromEntries(Object.keys(p).map(k=>[k,p[k]+(q[k]-p[k])*f]));
 for(const route of [out,back])for(let k=0;k<2;k++)for(let i=0;i<=20;i++){
  const p=mix(route[k],route[k+1],i/20);applyPhysicalPose(g,p,d);const q=extrema(d.parents.drawer);
  assert(q.min.y>=MODEL.baseTop);assert(q.min.x>MODEL.datum[0]-MODEL.guideInner);assert(q.max.x<MODEL.datum[0]+MODEL.guideInner);
  if(route[k].drawerZ!==route[k+1].drawerZ){assert(extrema(d.parents.rotor).max.y<MODEL.platenLow);near(p.drawerY,-MODEL.drawerDrop)}
 }
});
function segmentBox(a,b,box,expand){
 const lo=box.min.clone().sub(v(expand)),hi=box.max.clone().add(v(expand)),d=b.clone().sub(a);let first=0,last=1;
 for(const key of ["x","y","z"]){if(d[key]===0){if(a[key]<lo[key]||a[key]>hi[key])return false;continue}let t=(lo[key]-a[key])/d[key],u=(hi[key]-a[key])/d[key];if(t>u)[t,u]=[u,t];first=Math.max(first,t);last=Math.min(last,u);if(first>last)return false}return true
}
test("Same coupon dry transfer route clears selected exact enhanced shell, door and platen swept solids continuously",()=>{
 const {g,d}=current();pose(g,d,open().state);
 const tray=v([-.62,.1416,.29]),chuck=g.get("coupon").localToWorld(v([0,MODEL.couponTop,0])),route=couponTransferPath(tray,chuck);
 const obstacles=["Physical base lower slab","Physical side tower -1","Physical side tower 1","Physical rear bulkhead","Physical steel platen nominal rectangle","Physical stepped removable ring insert","Physical front MicroChamber shield panel","Physical shield face inset","Physical shield pull handle","Physical optics bridge column -1","Physical optics bridge column 1"];
 for(const name of obstacles){const b=extrema(g.get(name));for(let k=1;k<route.length;k++)assert(!segmentBox(route[k-1],route[k],b,[.004,.00057,.003]),name+" segment "+k)}
 const body=makeCoupon(fixture),id=body.uuid;g.root.add(body);body.position.copy(tray);g.get("coupon").attach(body);body.position.set(0,MODEL.couponTop,0);body.quaternion.identity();g.root.updateMatrixWorld(true);
 assert.equal(body.uuid,id);near(body.getWorldPosition(new T.Vector3()).distanceTo(chuck),0);
 const c=extrema(body);assert(c.min.y>extrema(d.parents.rotor).max.y-1e-8);near(c.max.y,chuck.y);
});
test("True pointed probe apex meets the same transformed source pad without the old below-datum geometry",()=>{
 const {g,d}=current();let e=go(loaded(),["stage",{xM:.001,yM:-.002,thetaRad:5*Math.PI/180}],["aim",0],["aim",1],["land",0],["land",1]);pose(g,d,e.state);
 const body=makeCoupon(fixture);g.get("coupon").add(body);body.position.y=MODEL.couponTop;g.root.updateMatrixWorld(true);
 for(const [i,key] of ["HI","LO"].entries()){
  const tip=g.get("tip_"+key),apex=mesh("Physical "+key+" pointed contact apex",g),a=tip.getWorldPosition(new T.Vector3()),pad=fixture.pads[i],b=body.localToWorld(v([pad.xM,0,-pad.yM]));
  near(a.distanceTo(b),0);near(extrema(apex).min.y,a.y,1e-9);assert(extrema(d.parents["tip_"+key]).min.y>=a.y-1e-9);
  const l=d.links[i],anchor=l.owner.localToWorld(l.anchor.clone()),end=l.moving.localToWorld(v([0,.5,0]));near(end.distanceTo(anchor),0);
  assert.equal(M.pick(e.state.mechanical.tips[i],e.state.mechanical).padId,pad.id);
 }
 assert(isolatedTipPair(e.state.mechanical.tips));e=go(e,["land",0]);pose(g,d,e.state);near(g.get("tip_HI").position.y-MODEL.datum[1],.0003);
 assert.throws(()=>go(e,["tip",{index:0,xM:e.state.mechanical.tips[1].xM,yM:e.state.mechanical.tips[1].yM,gapM:.0003}]),/overlapping/)
});
function first(g,o,eye,target,local){const c=new T.PerspectiveCamera(35,1,.00005,15);c.position.copy(v(eye));c.lookAt(v(target));c.updateMatrixWorld(true);const p=o.localToWorld(v(local)).project(c);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p.x,p.y),c);return firstVisibleHit(ray,g.root)}
test("Actual visible source drive knobs are independently addressable, and virtual actions map to exact existing source state",()=>{
 const {g,d}=current(),e=loaded();pose(g,d,e.state);assert.equal(Object.keys(d.drives).length,9);
 for(const [name,action]of Object.entries(DETAIL_ACTIONS)){
  const o=g.get(name),stage=name.includes("_stage_"),L=stage?.024:.023;
  const center=o.localToWorld(v([0,L*.51,0])),eye=o.localToWorld(v([0,L*.51+.035,0]));
  const h=first(g,o,eye.toArray(),center.toArray(),[0,L*.51,0]);assert.equal(h?.action,action,name);
  const q=driveCommand(e.state,action,1);assert(q&&["stage","tip"].includes(q.type));const moved=go(e,[q.type,q.payload]);assert(moved.journal.length===e.journal.length+1)
 }
 near(driveCommand(e.state,"stage-x",1).payload.xM,.001);near(driveCommand(e.state,"stage-x",-1).payload.xM,-.001);near(driveCommand(e.state,"hi-z",-1).payload.gapM,.00025);
 assert.throws(()=>driveCommand(e.state,"other",1));assert.throws(()=>go(e,["tip",{index:0,xM:.00045,yM:0,gapM:.0003}]),/overlapping/)
});
test("Current source owner and visibility guards are wired only to trusted source gesture, native context, and early departure",()=>{
 const p="public/equipment-prototypes/05-07/current/",rig=read(p+"rig.mjs").toString(),app=read(p+"app.mjs").toString(),html=read(p+"index.html").toString();
 for(const q of ['guardCanvasPointers(canvas)','bindNativeOrbitPointers(orbit,canvas,gesture.clear','gesture=createGesture(canvas','e=>{const g=ren?.getContext()','lost&&g.isContextLost()===false','document.hidden||departed','detail?.update(p)','drawerPath(a,b)','canvas.width===bw&&canvas.height===bh'])assert(rig.includes(q),q);
 assert(html.includes('data-bts-preserve-backdrop'));assert(app.indexOf('addEventListener("pagehide"')<app.indexOf('async function init()'));assert(app.includes('if(!rig.acceptGraphics(e))return'));
 assert(app.includes('verified(url,SOURCE[k])'));assert(app.indexOf('verified(url,SOURCE[k])')<app.indexOf('makeGeometry(assets.model,textures)'));
});

test("Conservative actual model capsule sweep preserves spatially separated crossed X projection and rejects swept intersection",()=>{
 const initial=[{xM:-.0005,yM:0,gapM:.0003},{xM:.0005,yM:0,gapM:.0003}];
 const separated=[{...initial[0],xM:.0005,yM:-.002},initial[1]];
 assert(tipPairClearance(separated)>0);assert(tipMotionClear(initial,separated));
 const overlap=[{...initial[0],xM:.0005,yM:0},initial[1]];assert(!isolatedTipPair(overlap));assert(!tipMotionClear(initial,overlap));
 const before=[{...initial[0],xM:.0005,yM:-.002},initial[1]],after=[{...initial[0],xM:.0005,yM:.002},initial[1]];
 assert(isolatedTipPair(before)&&isolatedTipPair(after));assert(!tipMotionClear(before,after));
});

test("All nine physical drive faces have actual nearest source owner rays in the displayed named camera presets across four representative view aspects",()=>{
 const {g,d}=current();pose(g,d,loaded().state);
 for(const aspect of [.65,.9,1.45,1.6])for(const [name,action]of Object.entries(DETAIL_ACTIONS)){
  const o=g.get(name),stage=name.includes("_stage_"),L=stage?.024:.023,p=ENHANCED_VIEWS[stage?"manual-drives":name.includes("_HI_")?"hi":"lo"],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*aspect),-p.width/(2*aspect),.00008,15);
  c.position.fromArray(p.position);c.lookAt(v(p.target));c.updateMatrixWorld(true);const q=o.localToWorld(v([0,L*.51,0])).project(c);assert(Math.abs(q.x)<1&&Math.abs(q.y)<1,name);
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),c);assert.equal(firstVisibleHit(ray,g.root)?.action,action,name+":"+aspect)
 }
});

test("Passive source arched cable jackets stay seated to actual moving sleeve and rear anchor and clear modeled dry movement range",()=>{
 const {g,d}=current(),e=loaded(),bounds=cableMotionBounds();assert.equal(bounds.measured,false);for(const k of ["verticalLiftCarriageMargin","verticalLiftOpticsMargin","topKnobClearance","platenClearance","rearBeamUndersideClearance"])assert(bounds[k]>0,k);
 pose(g,d,e.state);const starts=d.links.map(l=>l.strain.localToWorld(v([0,.5,0]))),ends=d.links.map(l=>l.cableAnchor.localToWorld(v([0,l.cableAnchor.geometry.parameters.height/2,0])));
 const n=80,radius=.0035;
 for(const x of [-.005,0,.005])for(const y of [-.005,0,.005])for(const gap of [0,.0025,.005]){
  const p=sourcePose(e.state);for(const [i,k]of ["hi","lo"].entries()){p[k+"X"]=MODEL.datum[0]+x*(i?1:-1);p[k+"Z"]=MODEL.datum[2]-y*(i?-1:1);p[k+"Y"]=MODEL.datum[1]+gap;}
  applyPhysicalPose(g,p,d);
  for(const [i,l]of d.links.entries()){
   const curve=l.jacket.geometry.parameters.path,start=l.strain.localToWorld(v([0,.5,0])),end=l.cableAnchor.localToWorld(v([0,l.cableAnchor.geometry.parameters.height/2,0]));
   near(l.tip.localToWorld(curve.getPointAt(0)).distanceTo(start),0,1e-8);near(l.tip.localToWorld(curve.getPointAt(1)).distanceTo(end),0,1e-8);near(end.distanceTo(ends[i]),0);
   const localSeat=l.currentCable.seat,axis=l.tip.worldToLocal(l.owner.localToWorld(l.anchor.clone())).sub(l.distal),center=l.distal.clone().addScaledVector(axis,.82);near(localSeat.distanceTo(center),.0065,1e-9);near(start.distanceTo(l.tip.localToWorld(localSeat.clone())),.008,1e-9);
   const dx=Math.abs(start.x-MODEL.datum[0]);assert(dx>=bounds.movingStartSideM[0]&&dx<=bounds.movingStartSideM[1]);assert(start.y>=bounds.movingStartY[0]&&start.y<=bounds.movingStartY[1]);
   assert.equal(l.jacket.geometry.parameters.tubularSegments,n);near(l.jacket.geometry.parameters.radius,radius);assert(l.jacket.userData.passive===true&&l.strain.userData.passive===true);
   const o=["Physical "+l.key+" magnetic positioner base","Physical "+l.key+" positioner lower carriage","Physical "+l.key+" cross slide","Physical "+l.key+" upper vertical carriage","Physical_"+l.key+"_x_drive","Physical_"+l.key+"_y_drive","Physical_"+l.key+"_z_drive","Physical transverse optics bridge","Physical objective upper housing","Physical objective lower polished barrel","Physical steel platen nominal rectangle","Physical "+l.key+" rear cable anchor plate"].map(n=>[n,extrema(g.get(n))]);
   points(l.jacket,pt=>{for(const [name,box]of o)assert(!box.containsPoint(pt),l.key+" cable penetrates "+name)});
  }
 }
 const next=sourcePose(go(e,["tip",{index:0,xM:-.001,yM:.001,gapM:.001}]).state);applyPhysicalPose(g,next,d);assert(d.links[0].strain.localToWorld(v([0,.5,0])).distanceTo(starts[0])>1e-5);
 near(d.links[0].cableAnchor.localToWorld(v([0,d.links[0].cableAnchor.geometry.parameters.height/2,0])).distanceTo(ends[0]),0);
 // Real source point ray hits the passive jacket surface, not a tip action.
 const l=d.links[0],q=l.tip.localToWorld(l.jacket.geometry.parameters.path.getPointAt(.58)),ray=new T.Raycaster(q.clone().add(v([0,.05,0])),v([0,-1,0]));const hit=firstVisibleHit(ray,g.root);assert(hit?.blocked===true&&hit.object===l.jacket.name);
});
