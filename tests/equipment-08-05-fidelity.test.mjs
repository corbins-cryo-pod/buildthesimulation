import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import crypto from 'node:crypto';import * as T from 'three';
import {createEnhancedModel,enhancedParts,enhancedViews,enhancedViewPlan,enhancedBounds,enhancedPreview,previewEnhanced,visibleEnhancedAnchor} from '../src/lib/equipment/08-05/enhanced-model.mjs';
import {directViews,viewPlan} from '../src/lib/equipment/08-05/documentary.mjs';
const SHA=b=>crypto.createHash('sha256').update(b).digest('hex'),near=(x,y,e=1e-8)=>assert.ok(Math.abs(x-y)<=e,`${x} != ${y}`);
const world=m=>m.matrixWorld.elements.slice(),box=m=>new T.Box3().setFromObject(m);
const px=[[255,340],[325,340],[703,360],[1328,680]];
const get=(r,n)=>[...r.owners.keys()].find(m=>m.name.endsWith(' / '+n));
const subgroup=(root,m)=>{for(let p=m;p;p=p.parent)if(p===root)return true;return false};
const cam=(view,w,h)=>{const p=enhancedViewPlan(view,w/h),c=new T.PerspectiveCamera(p.fov,w/h,.006,15);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c};
test('both immutable legacy raw GLBs remain exact and independent',()=>{
 const a=fs.readFileSync('public/equipment/08-05/fl300.glb'),h=fs.readFileSync('public/simulations/crystal-palace/working-models/08-05.glb.gz');
 assert.equal(a.length,490040);assert.equal(SHA(a),'9977e0a4d69bca4f1f69af406b7cef5cadd97e28d398c5206ef8ecd57b898402');
 assert.equal(h.length,153355);assert.equal(SHA(h),'b96bbb59a0a6c972b48b29ea50a881b239360e02e402630d836715b39a3e731f');
});
test('physical source has uniquely owned, named actual geometry with finite coordinates and material',()=>{
 const r=createEnhancedModel(),names=new Set(),groups=new Map(),ids=new Set(enhancedParts.map(p=>p.id));let triangles=0;
 assert.equal(r.nodes.size,20);assert.equal(ids.size,20);assert.ok(r.owners.size>500);
 r.scene.traverse(m=>{if(!m.isMesh)return;const id=r.owners.get(m);assert.ok(ids.has(id));assert.equal(m.userData.partId,id);assert.ok(!names.has(m.name));names.add(m.name);assert.ok(m.name.startsWith(id+' / '));assert.ok(m.material.isMeshStandardMaterial);assert.ok(m.material.roughness>=0&&m.material.roughness<=1);
  const p=m.geometry.attributes.position;assert.equal(p.itemSize,3);assert.ok(p.count>=3&&Array.from(p.array).every(Number.isFinite));assert.ok(m.matrixWorld.elements.every(Number.isFinite));const n=m.geometry.index;if(n)assert.ok(Array.from(n.array).every(v=>Number.isInteger(v)&&v>=0&&v<p.count));const k=(n?n.count:p.count)/3;assert.ok(Number.isInteger(k)&&k>0);triangles+=k;groups.set(id,(groups.get(id)||0)+1)
 });
 assert.equal(names.size,r.owners.size);assert.equal(groups.size,20);assert.ok(triangles>48000);assert.ok(triangles<65000);
 const b=box(r.scene);assert.ok(b.min.x>-.49&&b.min.y>-.003&&b.min.z>-.41);assert.ok(b.max.x<1.165&&b.max.y<1.710&&b.max.z<.467);
 for(const p of enhancedParts){assert.equal(r.nodes.get(p.index).name,p.label);assert.ok(p.note.includes('Davis')||p.note.includes('fictional')||p.note.includes('descriptive'));assert.ok(Object.hasOwn(enhancedViews,p.view))}
 console.log('physical mesh roster',r.owners.size,'triangles',triangles,'owners',groups.size,'bounds',b.min.toArray(),b.max.toArray());
});
test('source-specific exterior and working detail exists as real meshes, not labels/textures',()=>{
 const r=createEnhancedModel(),all=[...r.owners.keys()],count=(owner,fragment)=>all.filter(m=>r.owners.get(m)===owner&&m.name.includes(fragment)).length;
 assert.equal(count('1015','front outer bezel'),2);assert.equal(count('1015','inset blank dark glass'),2);assert.equal(count('1016','Keyboard keycap'),61);assert.equal(count('1016','Keyboard space bar'),1);assert.equal(count('1016','Mouse body'),1);
 assert.equal(count('1017','Caster wheel'),4);assert.equal(count('1003','Unassigned inert switch cap'),7);assert.equal(count('1003','Prominent inert red mushroom cap'),1);assert.equal(count('1010','Camera focus-grip rib'),24);assert.equal(count('1010','Opaque dark objective face'),1);
 assert.equal(count('1006','Left raised tool adapter foot'),1);assert.equal(count('1007','Right lower wide utility fixture plate'),1);assert.equal(count('1013','Single inert witness coupon'),1);
 assert.equal(count('1014','Inferred external cable carrier link'),21);assert.equal(count('1014','Continuous external cable carrier dark spine'),1);assert.equal(count('1014','chain source-side support bracket'),1);assert.equal(count('1014','chain return support bracket'),1);
 assert.equal(count('1018','Cabinet outer cable pass-through grommet'),1);assert.ok(count('1019','FL-300 identity')>=10);
 for(const m of all)assert.equal(m.userData.action,undefined,'unknown machine controls remain inert');
});
test('camera barrel and fixture are externally separate; cable track is continuous and brackets connect physically',()=>{
 const r=createEnhancedModel(),all=[...r.owners.keys()],optic=all.filter(m=>r.owners.get(m)==='1010'&&(/barrel|objective|focus-ring|focus-grip|bottom ring|visible rim/.test(m.name))),stage=all.filter(m=>['1006','1007'].includes(r.owners.get(m)));
 assert.ok(optic.length>=30);
 for(const a of optic)for(const b of stage)assert.equal(box(a).intersectsBox(box(b)),false,`${a.name} intersects ${b.name}`);
 const tower=get(r,'Vertical tower extrusion'),bracket=get(r,'Tower-side camera support bracket'),rail=get(r,'Upper view camera fixed support rail'),housing=get(r,'Upper camera side bracket');
 assert.ok(box(tower).intersectsBox(box(bracket)));assert.ok(box(bracket).intersectsBox(box(rail)));assert.ok(box(rail).intersectsBox(box(housing)));
 const spine=get(r,'Continuous external cable carrier dark spine'),first=get(r,'Upper chain source-side support bracket'),last=get(r,'Upper chain return support bracket');
 const links=Array.from({length:21},(_,i)=>get(r,'Inferred external cable carrier link '+i));assert.ok(links.every(Boolean));
 for(let i=0;i<links.length;i++){assert.ok(box(links[i]).intersectsBox(box(spine)));if(i)assert.ok(links[i].getWorldPosition(new T.Vector3()).distanceTo(links[i-1].getWorldPosition(new T.Vector3()))<=.021);}
 assert.ok(box(first).intersectsBox(box(links[0]))&&box(last).intersectsBox(box(links.at(-1))));assert.ok(box(first).intersectsBox(box(tower))&&box(last).intersectsBox(box(tower)));
});
test('four dry poses move only intended actual mesh descendants with same witness and bounded clearance',()=>{
 const r=createEnhancedModel(),m=[...r.owners.keys()],base=new Map(m.map(x=>[x,world(x)])),coupon=get(r,'Single inert witness coupon'),tip=get(r,'Inert pickup tip'),same=r.coupon;
 const movingPickup=m.filter(x=>subgroup(r.pickup,x)),movingCarrier=m.filter(x=>subgroup(r.carrier,x));assert.ok(movingPickup.length>=15&&movingCarrier.length>=8);assert.ok(movingCarrier.includes(coupon)&&!movingPickup.includes(coupon));
 for(const [h,c]of [[false,false],[true,false],[false,true],[true,true],[false,false]]){
  assert.equal(previewEnhanced(r,h,c),true);assert.equal(r.coupon,same);assert.equal(same.parent,r.carrier);
  for(const x of m){const a=base.get(x),z=world(x);for(let i=0;i<16;i++)near(z[i],a[i]+(i===13&&h&&movingPickup.includes(x)?-enhancedPreview.pickupInspectionM:i===12&&c&&movingCarrier.includes(x)?enhancedPreview.carrierInspectionM:0));}
  const gap=box(tip).min.y-box(coupon).max.y;assert.ok(gap>=enhancedPreview.minimumNominalGapM);near(gap,h?.0235:.0585,1e-7);
  const bed=box(get(r,'Central holder fixed bed')),cb=box(r.carrier);assert.ok(cb.min.x>=bed.min.x&&cb.max.x<=bed.max.x);
 }
 const at=m.map(world);assert.equal(previewEnhanced(r,1,false),false);assert.equal(previewEnhanced(r,false,null),false);assert.deepEqual(m.map(world),at);
});
test('every real owner has a reciprocal foreground surface at named preset / four viewer widths / four poses',()=>{
 const r=createEnhancedModel(),ray=new T.Raycaster();let n=0;
 for(const [h,c]of [[false,false],[true,false],[false,true],[true,true]]){
  previewEnhanced(r,h,c);
  for(const [w,k]of px)for(const p of enhancedParts){const camera=cam(p.view,w,k),a=visibleEnhancedAnchor(r,p.id,camera);assert.ok(a,`${p.id} ${p.label} ${w} ${h} ${c}`);const ndc=a.clone().project(camera);assert.ok(Math.abs(ndc.x)<=.94&&Math.abs(ndc.y)<=.90);ray.setFromCamera(new T.Vector2(ndc.x,ndc.y),camera);const hit=ray.intersectObject(r.scene,true)[0];assert.ok(hit);assert.equal(r.owners.get(hit.object),p.id);assert.ok(hit.point.distanceTo(a)<1e-7);n++;}
 }
 assert.equal(n,320);console.log('source-owner reciprocal foreground rays',n);
});
test('common original and enhanced view cameras share metric world origin, legacy presets unchanged, valid responsive fit',()=>{
 for(const v of ['whole','front','stage','head','console','rear']){
  assert.deepEqual(enhancedViews[v],directViews[v]);for(const [w,h]of px){const p=enhancedViewPlan(v,w/h),q=viewPlan('direct',v,w/h,false);assert.deepEqual(p.position,q.position);assert.deepEqual(p.target,q.target);assert.ok(p.fov>=40&&p.fov<160)}
 }
 for(const [v,b]of Object.entries(enhancedBounds))for(const [w,h]of px){const c=cam(v,w,h);for(const x of [b[0][0],b[1][0]])for(const y of [b[0][1],b[1][1]])for(const z of [b[0][2],b[1][2]]){const q=new T.Vector3(x,y,z).project(c);assert.ok(Math.abs(q.x)<=.8800000001&&Math.abs(q.y)<=.8800000001)}}
 for(const a of [0,NaN,-1,Infinity])assert.equal(enhancedViewPlan('whole',a),null);assert.equal(enhancedViewPlan('unknown',1),null);
});
test('viewer defaults to authored physical model, keeps original assets and detached source data separate',()=>{
 const src=fs.readFileSync('src/lib/equipment/08-05/review-client.mjs','utf8'),page=fs.readFileSync('src/pages/simulations/equipment/08-05/review.astro','utf8');
 assert.match(src,/await setAsset\('enhanced'\)/);assert.match(src,/visibleEnhancedAnchor\(record,chosen,camera\)/);assert.match(src,/loadAsync\('\/equipment\/08-05\/fl300.glb'\)/);assert.match(src,/working-models\/08-05.glb.gz/);
 assert.match(src,/e\.isTrusted&&e\.target===\$\('guard-preview'\)/);assert.match(src,/e\.isTrusted&&e\.target===\$\('head-preview'\)/);assert.match(src,/previewEnhanced\(record,h,c\)/);
 assert.match(page,/<option value="enhanced">Photo-informed physical reconstruction<\/option>/);assert.match(page,/<option value="direct">Original metric model \(unchanged\)<\/option>/);assert.match(page,/<option value="history">Historical installed Palace model \(unchanged\)<\/option>/);
 assert.match(page,/Fictional three-marker comparison/);assert.match(page,/Nothing is measured, fabricated or sent to a real machine/);
});

// Numerical seating is visual source construction, not hardware metrology.
// A positive AABB gap proved the prior disconnect; a mere overlap of two
// AABBs would not establish contact of actual rounded meshes. For these
// closed convex authored boxes/cylinders, intersect actual triangle half-
// spaces in world coordinates and retain a strict common interior point.
function convexPlanes(m){
 const g=m.geometry,p=g.attributes.position,ix=g.index,count=ix?ix.count:p.count,center=box(m).getCenter(new T.Vector3()),out=[];
 for(let i=0;i<count;i+=3){const v=[];for(let j=0;j<3;j++)v.push(new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(m.matrixWorld));
  const a=v[0],n=v[1].clone().sub(a).cross(v[2].clone().sub(a));if(n.lengthSq()<=1e-24)continue;n.normalize();if(n.dot(center.clone().sub(a))>0)n.negate();out.push([n,n.dot(a)])
 }
 assert.ok(out.length>3);return out;
}
function strictlyInside(planes,p){return planes.every(([n,d])=>n.dot(p)<d-1e-8)}
function commonSolidPoint(a,b){
 const A=box(a),B=box(b),lo=A.min.clone().max(B.min),hi=A.max.clone().min(B.max);
 if([0,1,2].some(i=>hi.getComponent(i)-lo.getComponent(i)<=2e-8))return null;
 const P=convexPlanes(a),Q=convexPlanes(b),fr=[.5,.2,.8,.35,.65,.08,.92];
 for(const x of fr)for(const y of fr)for(const z of fr){const p=new T.Vector3(lo.x+(hi.x-lo.x)*x,lo.y+(hi.y-lo.y)*y,lo.z+(hi.z-lo.z)*z);if(strictlyInside(P,p)&&strictlyInside(Q,p))return p}
 return null;
}
function owned(r,id,n){const m=[...r.owners.keys()].find(v=>r.owners.get(v)===String(id)&&v.name.endsWith(' / '+n));assert.ok(m,`${id} ${n}`);return m}
function contact(r,idA,nameA,idB,nameB){const a=owned(r,idA,nameA),b=owned(r,idB,nameB),p=commonSolidPoint(a,b);assert.ok(p,`actual source solids do not seat: ${a.name} / ${b.name}`);return p}
function tubeEndsInside(tube,support,radial=9){
 const p=tube.geometry.attributes.position,P=convexPlanes(support),N=radial+1;
 return [Array.from({length:N},(_,i)=>i),Array.from({length:N},(_,i)=>p.count-N+i)].map(indices=>indices.some(i=>strictlyInside(P,new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(tube.matrixWorld))));
}
test('physical source V5.1 actual rounded-solid contacts seat both guides, fixed platform and upper positioning assemblies',()=>{
 const r=createEnhancedModel();let proofs=0;
 for(const id of ['1006','1007']){
  const hit=(a,b)=>{contact(r,id,a,id,b);proofs++};
  hit('Dark fixed staging base','Satin base mounting plate');
  for(const side of [-.078,.078]){
   hit('Satin base mounting plate','Long exposed guide rail '+side);
   hit('Long exposed guide rail '+side,'Guide rail polished running land '+side);
   for(const z of [-.149,.082])hit('Guide rail polished running land '+side,'Guide block '+side+' '+z);
   hit('Guide block '+side+' -0.149','Lower slide block');
  }
  hit('Lower slide block','Brushed moving saddle plate');
  for(const z of [-.103,.029]){
   hit('Brushed moving saddle plate','Cross-axis visible guide '+z);
   hit('Cross-axis visible guide '+z,'Upper black precision module');
  }
  hit('Upper black precision module','Upper stage steel cap');
 }
 assert.equal(proofs,34);console.log('actual convex source positioning supports',proofs);
});
test('physical source V5.1 actual four poses retain strict solid seating of same coupon, carrier rails and pickup collar',()=>{
 const r=createEnhancedModel();const coupon=owned(r,'1013','Single inert witness coupon'),tip=owned(r,'1009','Inert pickup tip'),root=r.coupon;let proofs=0;
 for(const [h,c]of [[false,false],[true,false],[false,true],[true,true]]){
  assert.equal(previewEnhanced(r,h,c),true);assert.equal(r.coupon,root);assert.equal(root.parent,r.carrier);
  contact(r,'1012','Carrier dark specimen recess','1013','Single inert witness coupon');proofs++;
  for(const z of [.092,.194]){
   contact(r,'1012','Central fixed guide '+z,'1012','Guide polished land '+z);
   contact(r,'1012','Central removable carrier plate','1012','Guide polished land '+z);proofs+=2;
  }
  contact(r,'1009','Cantilever dark front collar','1009','Pickup upper motor-shaped head');proofs++;
  near(box(tip).min.y-box(coupon).max.y,h?.0235:.0585,1e-7);
 }
 assert.equal(proofs,24);console.log('actual convex source carrier/coupon/pickup seat contacts over four poses',proofs);
});
test('physical source V5.1 feet, rear monitor vent forms and overhead cable end rings are genuinely supported',()=>{
 const r=createEnhancedModel();let proofs=0;
 for(const x of [-.382,.382])for(const z of [-.302,.302]){
  contact(r,'1001','Leveling socket '+x+' '+z,'1001','Elastomer foot '+x+' '+z);proofs++;
 }
 for(let i=0;i<2;i++)for(let j=0;j<7;j++){
  contact(r,'1015','Monitor '+i+' rear housing','1015','Monitor '+i+' rear vent '+j);proofs++;
 }
 const rail=owned(r,'1004','Upper horizontal span 0.333');
 for(const i of [3,4]){const witness=tubeEndsInside(owned(r,'1014','Observed-style visible cable loop '+i),rail);assert.deepEqual(witness,[true,true],`actual overhead cable loop ${i} both source end-ring surfaces are inside upper bar`);proofs+=2}
 assert.equal(proofs,22);console.log('actual source external feet/vent/cable endpoint supports',proofs);
});
