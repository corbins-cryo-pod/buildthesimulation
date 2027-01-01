import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createEnhancedModel,enhancedParts,enhancedPreview,enhancedAnchor} from '../src/lib/equipment/08-06/enhanced-model.mjs';
import {viewPlan,directViews} from '../src/lib/equipment/08-06/documentary.mjs';
const sha=p=>createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex');
const n=(r,name)=>{const found=[...r.owners.keys()].filter(o=>name.includes(' / ')?o.name===name:o.name.endsWith(' / '+name));assert.equal(found.length,1,name);return found[0]};
const eq=(a,b,e=2e-8)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
const meshV=m=>{m.updateMatrixWorld(true);const p=m.geometry.attributes.position,vs=[];for(let i=0;i<p.count;i++)vs.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));return vs};
const tris=m=>{const vs=meshV(m),idx=m.geometry.index?.array,rows=[];for(let i=0;i<(idx?.length??vs.length);i+=3){const a=vs[idx?idx[i]:i],b=vs[idx?idx[i+1]:i+1],c=vs[idx?idx[i+2]:i+2];if(new T.Triangle(a,b,c).getArea()>1e-15)rows.push({v:[a,b,c],box:new T.Box3().setFromPoints([a,b,c])})}return rows};
const vec=x=>new T.Vector3(...x.map(v=>v*.001));
function section(mesh,point,axis){
 const d=new T.Vector3();d[axis]=1;const o=vec(point);o[axis]=-2;const ray=new T.Ray(o,d),hits=[];
 for(const q of tris(mesh)){const h=ray.intersectTriangle(...q.v,false,new T.Vector3());if(h)hits.push(h[axis])}
 assert.ok(hits.length>=2,mesh.name+' actual sectional ray must cross both solid surfaces');
 return [Math.min(...hits),Math.max(...hits)]
}
function support(r,a,b,point,axis,minimum=-1e-7){
 const A=section(n(r,a),point,axis),B=section(n(r,b),point,axis),overlap=Math.min(A[1],B[1])-Math.max(A[0],B[0]);
 assert.ok(overlap>=minimum,`${a} ↔ ${b} actual indexed triangle section ${overlap}m; ${A} ${B}`);return overlap;
}
function triangleOverlap(a,b){
 if(!a.box.intersectsBox(b.box))return false;
 for(const [u,v]of [[a,b],[b,a]])for(let i=0;i<3;i++){
  const x=u.v[i],d=u.v[(i+1)%3].clone().sub(x),l=d.length();if(l<1e-12)continue;
  const h=new T.Ray(x,d.divideScalar(l)).intersectTriangle(...v.v,false,new T.Vector3());
  if(h&&h.distanceTo(x)<=l+1e-9)return true
 }
 return false
}
function firstIntersection(A,B){
 const aa=new T.Box3().setFromObject(A),bb=new T.Box3().setFromObject(B);
 if(!aa.intersectsBox(bb))return false;
 const a=tris(A),b=tris(B);
 for(const x of a)for(const y of b)if(triangleOverlap(x,y))return true;
 return false
}
const clamp=x=>Math.max(0,Math.min(1,x));
const boxGap=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(a.min[k]-b.max[k],b.min[k]-a.max[k],0)));
function segmentDistance2(p,q,s,t){
 const u=q.clone().sub(p),v=t.clone().sub(s),w=p.clone().sub(s),a=u.lengthSq(),c=v.lengthSq(),b=u.dot(v),d=u.dot(w),e=v.dot(w);
 if(a<1e-20&&c<1e-20)return p.distanceToSquared(s);
 if(a<1e-20)return w.clone().addScaledVector(v,-clamp(e/c)).lengthSq();
 if(c<1e-20)return w.clone().addScaledVector(u,clamp(-d/a)).lengthSq();
 const den=a*c-b*b;let X=den>1e-30?clamp((b*e-c*d)/den):0,Y=(b*X+e)/c;
 if(Y<0){Y=0;X=clamp(-d/a)}else if(Y>1){Y=1;X=clamp((b-d)/a)}
 return w.addScaledVector(u,X).addScaledVector(v,-Y).lengthSq();
}
function triangleDistance(a,b){
 if(triangleOverlap(a,b))return 0;
 const A=new T.Triangle(...a.v),B=new T.Triangle(...b.v),p=new T.Vector3();let best=Infinity;
 for(const x of a.v)best=Math.min(best,B.closestPointToPoint(x,p).distanceToSquared(x));
 for(const x of b.v)best=Math.min(best,A.closestPointToPoint(x,p).distanceToSquared(x));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)best=Math.min(best,segmentDistance2(a.v[i],a.v[(i+1)%3],b.v[j],b.v[(j+1)%3]));
 return Math.sqrt(best);
}
function physicalSurfaceDistance(A,B,limit=Infinity){
 const a=tris(A),b=tris(B);let best=limit;
 for(const x of a)for(const y of b){if(boxGap(x.box,y.box)>=best)continue;best=Math.min(best,triangleDistance(x,y))}
 return best
}
function opticalClearance(head,optics){
 const pairs=[];
 for(const a of head)for(const b of optics)pairs.push([boxGap(new T.Box3().setFromPoints(meshV(a)),new T.Box3().setFromPoints(meshV(b))),a,b]);
 pairs.sort((a,b)=>a[0]-b[0]);let minimum=Infinity,exact=0;
 for(const [lower,a,b]of pairs){if(lower>=minimum)break;minimum=physicalSurfaceDistance(a,b,minimum);exact++}
 assert.ok(exact>0);return {minimum,exact};
}
const groupM=(r,g)=>[...r.owners.keys()].filter(m=>{for(let x=m;x;x=x.parent)if(x===g)return true;return false});
const extrema=(meshes,axis,fn)=>fn(...meshes.map(m=>fn(...meshV(m).map(p=>p[axis]))));
const expected=new Map(enhancedParts.map(p=>[p.id,p]));
test('original direct and installed model bytes immutable; enhanced complete source-owned mesh and material assembly at nominal envelope',()=>{
 assert.equal(sha('../public/equipment/08-06/dage-4000.glb'),'7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e');
 assert.equal(sha('../public/simulations/crystal-palace/working-models/08-06.glb.gz'),'093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a');
 const r=createEnhancedModel();assert.equal(r.nodes.size,21);const all=[];r.scene.traverse(o=>{if(o.isMesh)all.push(o)});assert.equal(all.length,r.owners.size);assert.equal(all.length,411);assert.equal(new Set(all.map(o=>o.name)).size,all.length);
 const count=new Map();for(const o of all){const id=r.owners.get(o);assert.ok(expected.has(id));assert.equal(o.userData.partId,id);assert.ok(o.geometry.attributes.position.count>=3);assert.ok(o.geometry.attributes.normal.count===o.geometry.attributes.position.count);assert.ok(o.material.isMeshStandardMaterial);assert.ok([o.material.metalness,o.material.roughness].every(Number.isFinite));count.set(id,(count.get(id)||0)+1);for(const p of meshV(o))assert.ok(p.toArray().every(Number.isFinite))}
 assert.equal(count.size,21);
 const triangles=all.reduce((a,o)=>a+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);assert.equal(triangles,47196);
 const box=new T.Box3().setFromObject(r.scene);for(const [k,lo,hi]of [['x',-.2125,.2125],['y',0,.670],['z',-.365,.365]]){eq(box.min[k],lo);eq(box.max[k],hi)}
 assert.equal(all.filter(o=>o.name.includes('Sculpted key ')).length,55);
 assert.equal(all.filter(o=>o.name.includes('Round joystick hand knob')).length,2);
 assert.equal(all.filter(o=>o.name.includes('continuous illustrative wire arch')).length,3);
 assert.equal(all.filter(o=>o.name.includes('Spare carrier housing')).length,2);
});
test('actual triangle sections physically seat base/tray/pods/scope and fixed stage support stacks',()=>{
 const r=createEnhancedModel();
 for(const [a,b,p,axis]of [
 ['Nominal full-width lower plinth','Lower cast base support',[0,0,-118],'y'],
 ['Lower cast base support','Vertical cast monocoque rear column',[-6,0,-240],'y'],
 ['Vertical cast monocoque rear column','Main upper housing',[-6,0,-240],'y'],
 ['Lower cast base support','Fixed stage bed',[0,0,28],'y'],
 ['Nominal full-width lower plinth','Front projecting tray',[0,0,303],'y'],
 ['Front projecting tray','Fixed keyboard support bridge',[0,0,296],'y'],
 ['Fixed keyboard support bridge','Keyboard lower case',[0,0,296],'y'],
 ['Front projecting tray','Wrist rest backing -139',[-139,0,305],'y'],
 ['Wrist rest backing -139','Padded wrist rest crown -139',[-139,0,305],'y'],
 ['Nominal full-width lower plinth','1004 / Pod supported lower plinth',[-174,0,126],'y'],
 ['1004 / Pod supported lower plinth','1004 / Pod painted shell',[-174,0,126],'y'],
 ['Nominal full-width lower plinth','1005 / Pod supported lower plinth',[174,0,126],'y'],
 ['1005 / Pod supported lower plinth','1005 / Pod painted shell',[174,0,126],'y'],
 ['Painted frontal skin','Upper front cap mounting collar',[-78,592,0],'z'],
 ['Upper front cap mounting collar','Upper front cap short shaft',[-78,592,0],'z'],
 ['Upper front cap short shaft','Prominent lobed inert front cap',[-78,592,0],'z'],
 ['Painted frontal skin','Scope attachment plate',[34,501,0],'z'],
 ['Scope attachment plate','Scope cantilever bridge',[47,494,0],'z'],
 ['Scope cantilever bridge','Scope pivot axis',[47,492,0],'z'],
 ['Scope pivot axis','Optical prism rear support',[47,492,0],'z'],
 ['Head mount rear backing','Vertical head bridge',[-22,365,0],'z'],
 ['Fixed stage bed','Fixed transverse guide seat -99 -31',[-99,0,-31],'y'],
 ['Fixed transverse guide seat -99 -31','Transverse guide -31',[0,94,-31],'x'],
 ['Outer routing clamp column','Externally seated illuminator pivot',[-146,337,0],'z'],
 ['Rounded opaque illuminator rear collar','Unpowered illuminator housing',[0,233,97],'x'],
 ['Unpowered illuminator housing','Unpowered front lens silhouette',[0,227,88],'x'],
 ])support(r,a,b,p,axis);
});
test('all nine dry poses preserve same object identities and exact motion, independently prove real triangle support and separating surfaces',()=>{
 const r=createEnhancedModel(),members=[...r.owners.keys()],ids=members.map(m=>m.uuid),fixed=members.filter(m=>!groupM(r,r.stage).includes(m)&&!groupM(r,r.hook).includes(m)),fixedM=fixed.map(m=>m.matrixWorld.elements.slice());
 const hook=groupM(r,r.hook),stage=groupM(r,r.stage),coupon=groupM(r,r.coupon),podL=groupM(r,r.nodes.get(1004)),podR=groupM(r,r.nodes.get(1005)),optics=[...groupM(r,r.nodes.get(1006)),...groupM(r,r.nodes.get(1007)),...groupM(r,r.nodes.get(1008))];
 let count=0,minCoupon=Infinity,minStage=Infinity;const tested=new Set();
 for(const [name,x]of Object.entries(enhancedPreview.stage))for(const [lowered,seated]of [[false,true],[true,true],[false,false]]){
  assert.equal(r.setPose(name,lowered,seated),true);eq(r.stage.position.x,x);eq(r.hook.position.y,lowered?-.024:0);assert.equal(r.coupon.visible,seated);assert.deepEqual(members.map(m=>m.uuid),ids);assert.deepEqual(fixed.map(m=>m.matrixWorld.elements),fixedM);
  const dx=x*1000;
  // Actual triangles, section through each paired stage guide, bearing and
  // moving saddle: overlapping solid bearing regions are deliberate support.
  for(const z of [-31,76]){
   support(r,'Transverse guide '+z,'Moving bearing saddle '+z,[dx,0,z],'y',.002);
   support(r,'Moving bearing saddle '+z,'Moving XY saddle',[dx,0,z],'y',.002);
  }
  support(r,'Moving XY saddle','Stage upper neck',[dx,0,24],'y',.002);
  support(r,'Stage upper neck','Circular pedestal riser',[dx,0,24],'y',.002);
  support(r,'Circular pedestal riser','Circular work surface disc',[dx,0,24],'y',.001);
  support(r,'Circular work surface disc','Satin circular work surface face',[dx,0,24],'y',0);
  support(r,'Satin circular work surface face','Fixture base plate',[dx,0,53],'y',0);
  support(r,'Fixture base plate','Inert sample seat',[dx,0,53],'y',0);
  if(seated){
   support(r,'Inert sample seat','Dry three-bond teaching board',[dx,0,53],'y');
   support(r,'Dry three-bond teaching board','Teaching chip',[dx,0,53],'y');
   support(r,'Teaching chip','Bond 2 enlarged gold pad 45',[dx,0,45],'y',0);
  }
  for(const x of [-64,24])support(r,'External vertical guide '+x,'Outer slide sleeve '+x,[x,0,18],'y',.010);
  // Conservative exact Separating Plane from actual triangulated vertices,
  // not just a nominal AABB; entire tool and all stage meshes remain apart.
  const minTool=extrema(hook,'y',Math.min),maxBoard=extrema(coupon,'y',Math.max),maxStage=extrema(stage,'y',Math.max);
  minCoupon=Math.min(minCoupon,minTool-maxBoard);minStage=Math.min(minStage,minTool-maxStage);
  assert.ok(minTool-maxBoard>=enhancedPreview.minimumNominalGapM,`dry tool/coupon clearance ${minTool-maxBoard}`);
  assert.ok(minTool-maxStage>0,`tool/fixture exact geometric separation ${minTool-maxStage}`);
  assert.ok(extrema(stage,'x',Math.min)>extrema(podL,'x',Math.max));assert.ok(extrema(stage,'x',Math.max)<extrema(podR,'x',Math.min));
  if(!tested.has(lowered)){for(const a of hook)for(const b of optics)assert.ok(!firstIntersection(a,b),`actual dry movable assembly triangle collision ${a.name} ↔ ${b.name}`);tested.add(lowered)}
  count++;
 }
 assert.equal(count,9);eq(minCoupon,.008301038503646857);eq(minStage,.0012491679944095502);
 const before=[r.stage.position.x,r.hook.position.y,r.coupon.visible];
 for(const args of [['B2',true,false],['constructor',false,true],['B2',1,true],['B2',false,null],[2,false,true]]){assert.equal(r.setPose(...args),false);assert.deepEqual([r.stage.position.x,r.hook.position.y,r.coupon.visible],before)}
});
test('same exact original world-scale six view plans and genuine enhanced surface owner anchors at desktop and native narrow CSS aspect',()=>{
 const r=createEnhancedModel();const own=[...r.owners.keys()];let count=0;
 for(const [width,height]of [[1328,680],[703,360],[325,340],[255,340]]){
  for(const view of Object.keys(directViews))assert.deepEqual(viewPlan('enhanced',view,width/height),viewPlan('direct',view,width/height));
  for(const p of enhancedParts){
   const plan=viewPlan('enhanced',p.view,width/height);assert.ok(plan,p.label);
   const c=new T.PerspectiveCamera(plan.fov,width/height,.003,8);c.position.set(...plan.position);c.lookAt(...plan.target);c.updateMatrixWorld(true);
   const point=enhancedAnchor(r,p.id,c);assert.ok(point,`No genuine visible ${p.label} at ${width}px`);const ray=new T.Raycaster();ray.setFromCamera(point.clone().project(c),c);
   const hits=ray.intersectObjects(own,false);assert.ok(hits.length);assert.equal(r.owners.get(hits[0].object),p.id);count++;
  }
 }
 assert.equal(count,84);
 r.setPose('B2',false,false);const p=viewPlan('enhanced','coupon',325/340),c=new T.PerspectiveCamera(p.fov,325/340,.003,8);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);assert.equal(enhancedAnchor(r,'1016',c),null)
});

test('All dry source poses keep actual moving assembly surface ownership, including shifted coupon and hidden specimen at all four aspect ratios',()=>{
 const r=createEnhancedModel();let count=0,hidden=0;
 for(const name of ['B1','B2','B3'])for(const [lowered,seated]of [[false,true],[true,true],[false,false]]){
  assert.equal(r.setPose(name,lowered,seated),true);
  const visible=[...r.owners.keys()].filter(o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true});
  for(const [w,h]of [[1328,680],[703,360],[325,340],[255,340]])for(const p of enhancedParts.filter(p=>['1010','1011','1014','1015','1016'].includes(p.id))){
   const plan=viewPlan('enhanced',p.view,w/h),camera=new T.PerspectiveCamera(plan.fov,w/h,.003,8);camera.position.set(...plan.position);camera.lookAt(...plan.target);camera.updateMatrixWorld(true);
   const point=enhancedAnchor(r,p.id,camera);count++;
   if(!seated&&p.id==='1016'){assert.equal(point,null);hidden++;continue}
   assert.ok(point,p.label+' '+name+' '+lowered+' '+w);
   const ray=new T.Raycaster();ray.setFromCamera(point.clone().project(camera),camera);const hits=ray.intersectObjects(visible,false);
   assert.ok(hits.length);assert.equal(r.owners.get(hits[0].object),p.id);
  }
 }
 assert.equal(count,180);assert.equal(hidden,12)
});

test('Independent triangle distance checker detects actual crossing geometry, and nearest source optical/tool surfaces are separated at both dry positions',()=>{
 const a=new T.Mesh(new T.BoxGeometry(.020,.020,.020)),b=new T.Mesh(new T.BoxGeometry(.020,.020,.020));
 b.position.set(.009,0,.003);b.rotation.y=.3;a.updateMatrixWorld(true);b.updateMatrixWorld(true);
 assert.equal(firstIntersection(a,b),true);eq(physicalSurfaceDistance(a,b),0);
 b.rotation.y=0;b.position.set(.030,0,0);b.updateMatrixWorld(true);eq(physicalSurfaceDistance(a,b),.010);
 const r=createEnhancedModel(),head=groupM(r,r.hook),optics=[...groupM(r,r.nodes.get(1006)),...groupM(r,r.nodes.get(1007)),...groupM(r,r.nodes.get(1008))],distances=[];
 for(const lower of [false,true]){r.setPose('B2',lower,true);const d=opticalClearance(head,optics);assert.ok(d.minimum>.003);assert.ok(d.exact>=1);distances.push(d.minimum)}
 assert.ok(distances[1]>distances[0]+.015);
 console.log('Actual triangulated head/optics nearest surfaces',distances);
});
