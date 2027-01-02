import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,DURATIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-07/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-07/source-geometry.mjs';
const mm=x=>x*.001,eps=2e-7,near=(a,b,e=eps)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const by=name=>{const x=all.find(o=>o.name===name);assert.ok(x,name);return x},xyz=(x,y,z)=>new T.Vector3(mm(x),mm(y),mm(z)),bounds=o=>new T.Box3().setFromObject(o,true),sha=x=>createHash('sha256').update(x).digest('hex');
function section(o,origin,dir){const old=o.material.side;o.material.side=T.DoubleSide;try{const ray=new T.Raycaster(origin,dir.clone().normalize());return ray.intersectObject(o,false).map(h=>h.point).filter((p,i,a)=>i===0||p.distanceTo(a[i-1])>1e-8)}finally{o.material.side=old}}
const ySection=(name,x,z)=>section(by(name),xyz(x,1000,z),new T.Vector3(0,-1,0)).map(p=>p.y);
const zSection=(name,x,y)=>section(by(name),xyz(x,y,1000),new T.Vector3(0,0,-1)).map(p=>p.z);
function seatY(below,above,x,z,y){const a=ySection(below,x,z),b=ySection(above,x,z);assert.ok(a.length>=2&&b.length>=2,[below,above,x,z]);near(a[0],mm(y));near(b.at(-1),mm(y))}
function overlapY(below,above,x,z,depth){const a=ySection(below,x,z),b=ySection(above,x,z);assert.ok(a.length>=2&&b.length>=2,[below,above,x,z]);assert.ok(Math.min(a[0],b[0])-Math.max(a.at(-1),b.at(-1))>=mm(depth)-eps,[below,above,a,b])}
function groupMeshes(o){const a=[];o.traverse(q=>{if(q.isMesh&&!q.userData.label)a.push(q)});return a}
const dir=new T.Vector3(.935,.271,.219).normalize(),sweepEps=.000025;
function wb(o){return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}
function strictContains(b,v){return v.x>b.min.x+sweepEps&&v.x<b.max.x-sweepEps&&v.y>b.min.y+sweepEps&&v.y<b.max.y-sweepEps&&v.z>b.min.z+sweepEps&&v.z<b.max.z-sweepEps}
function inside(o,b,v){if(!strictContains(b,v))return false;const old=o.material.side;o.material.side=T.DoubleSide;
 try{const ray=new T.Raycaster(v,dir,sweepEps,10),h=ray.intersectObject(o,false);let last=-Infinity,n=0;for(const q of h){if(q.distance-last>1e-7){n++;last=q.distance}}return n%2===1}finally{o.material.side=old}}
function surfacePoints(o){const a=o.geometry.attributes.position,pts=[],seen=new Set(),idx=o.geometry.index;function add(v){const k=v.toArray().map(n=>n.toFixed(9)).join(',');if(!seen.has(k)){seen.add(k);pts.push(v)}}
 for(let i=0;i<a.count;i++)add(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
 // Actual sampled triangle centroids plus edge midpoints, not just AABB tests.
 const n=idx?.count??a.count,vi=k=>new T.Vector3().fromBufferAttribute(a,idx?idx.getX(k):k).applyMatrix4(o.matrixWorld);
 for(let i=0;i<n;i+=3){const x=vi(i),y=vi(i+1),z=vi(i+2);add(x.clone().add(y).add(z).multiplyScalar(1/3));add(x.clone().lerp(y,.5));add(y.clone().lerp(z,.5));add(z.clone().lerp(x,.5))}
 return pts}
function cross(A,B,scope){const bb=B.map(o=>[o,wb(o)]);for(const a of A){const aa=wb(a),cand=bb.filter(([o,b])=>aa.intersectsBox(b)&&[0,1,2].every(i=>Math.min(aa.max.getComponent(i),b.max.getComponent(i))-Math.max(aa.min.getComponent(i),b.min.getComponent(i))>sweepEps));if(!cand.length)continue;const vs=surfacePoints(a);for(const [b,bx]of cand){let q=vs.find(v=>inside(b,bx,v));if(!q)q=surfacePoints(b).find(v=>inside(a,aa,v));assert.equal(q,undefined,JSON.stringify([scope,a.name,b.name,q?.toArray()]))}}}



const OPEN={...REST,door:1},ROLLOUT={...OPEN,drawer:1,hi:1,lo:1},SHIFTED={...OPEN,x:1,z:-1,theta:1},RAISED={...REST,hi:1,lo:1};
const PLATE='One continuous actual 745 × 595 × 20 mm platen with circular through-opening',CHUCK='Same fitted dark central chuck platter',RIM='Same nominal 200 mm outer metallic chuck rim',ROTOR='Rotating dry lower plate seated on bearing top',BEARING='Stationary true annular rotary bearing seat';
const COUPON='Exact 8 × 6 mm inert teaching coupon body';
test('Exact immutable original metric and historical source GLBs and all four actual source PNG owners',async()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),h=gunzipSync(b);
 assert.equal(a.length,PINS.direct.bytes);assert.equal(sha(a),PINS.direct.sha);assert.equal(b.length,PINS.history.bytes);assert.equal(sha(b),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,64);assert.equal(H.length,84);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),10080);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),10624);
 assert.deepEqual(s.images.map(q=>[q.asset,q.bytes.length,q.width,q.height,q.sha256]),[
 ['direct',5443,700,100,'cc3225d7386e06f39d46000b40d4cb798c5ce7f7f135c462ecde0f90341e0556'],
 ['direct',7008,700,100,'5182d6f4952e309129a627a2e6fd9807ea399d596716eaca65e1822ba81b6952'],
 ['history',8056,700,100,'e3b63f970126034fcecb8a8f33ac7e865c020fa4165cb3f24099eee392e4117a'],
 ['history',9884,700,100,'0d371ff8ffae5231eef2c2a996d13a73b2bdcd21f95763d87c27fe8816cbb3fa']]);
 const owners=[D,H].flatMap(rows=>rows.filter(r=>!Array.isArray(r.material)&&r.material.sourceImage!==null).map(r=>[r.path,r.material.sourceImage]));assert.deepEqual(owners,[[[5,0,3],0],[[12,5],1],[[69],2],[[83],3]]);
 for(const [o,y,z,x]of [[s.direct,0,-.4155,-.431],[s.history,.89,-1.2755,-.591]]){const q=bounds(o);near(q.min.y,y);near(q.min.z,z);near(q.min.x,x);}
});
test('Exact actual finite typed mesh rows, source owners, nominal envelope and two distinct grounded assemblies',()=>{
 m.displayPose(REST);assert.equal(all.length,472);assert.equal(new Set(all.map(o=>o.name)).size,all.length);assert.equal(m.labels.length,8);let n=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner),o.name);assert.ok(o.userData.action===null||ACTIONS.includes(o.userData.action));const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite),o.name);n+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count))}
 assert.equal(n,54624);
 const q=bounds(m.parts.base),r=bounds(by('Nominal 862 × 831 mm continuous lower formed black frame')),d=bounds(by(PLATE)),c=bounds(by(RIM)),f=bounds(by(COUPON));
 near(r.max.x-r.min.x,DIMENSIONS.width);near(r.max.z-r.min.z,DIMENSIONS.depth);near(q.min.y,0);near(q.max.y,DIMENSIONS.nominalOpticsHeight);near(d.max.x-d.min.x,DIMENSIONS.platenWidth);near(d.max.z-d.min.z,DIMENSIONS.platenDepth);near(d.max.y-d.min.y,DIMENSIONS.platenThickness);near(c.max.x-c.min.x,DIMENSIONS.chuckDiameter);near(f.max.x-f.min.x,.008);near(f.max.z-f.min.z,.006);
 for(const p of [REST,OPEN,ROLLOUT,SHIFTED,RAISED,{...OPEN,drawer:.5,hi:1,lo:1},{...REST,door:.5}]){
  m.displayPose(p);const rows=all.filter(o=>!o.userData.label),b=rows.map(o=>bounds(o)),remaining=new Set(rows.map((_,i)=>i)),components=[];
  while(remaining.size){const start=remaining.values().next().value,ids=[start];remaining.delete(start);for(let i=0;i<ids.length;i++)for(const j of remaining)if(b[ids[i]].clone().expandByScalar(2e-7).intersectsBox(b[j])){remaining.delete(j);ids.push(j)}components.push(ids.map(i=>rows[i]))}
  assert.deepEqual(components.map(a=>a.length).sort((a,b)=>a-b),[11,453]);assert.ok(components.find(a=>a.length===11).every(o=>m.parts.fixture.getObjectById(o.id)===o));near(bounds(m.parts.fixture).min.y,0);
 }
 m.displayPose(REST);
});
test('Current matched source whole camera all actual vertices, original historical offset only',async()=>{
 const s=await loadSources();for(const p of [REST,OPEN,ROLLOUT,SHIFTED,RAISED,{...REST,door:.5}]){m.displayPose(p);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){
  const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v])}}}
 for(const v of Object.keys(VIEWS)){const a=viewPlan(v,253,458,'physical'),b=viewPlan(v,253,458,'history');assert.deepEqual([a.left,a.right,a.top,a.bottom,a.near,a.far],[b.left,b.right,b.top,b.bottom,b.near,b.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(b[k][i]-a[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}
 m.displayPose(REST);
});
test('Grounded feet, fixed frame/bearing, continuous true platen opening and mounted optical bridge actual indexed sections',()=>{
 m.displayPose(REST);const B='Nominal 862 × 831 mm continuous lower formed black frame';
 for(const x of [-376,376])for(const z of [-365,365]){const f='Grounded black isolation foot '+x+' '+z,u='Visible seated steel foot upper shoulder '+x+' '+z;seatY(f,u,x+.1,z,20);seatY(u,B,x+.1,z,26)}
 for(const [x,z]of [[-312,-239],[-312,278],[411,-239],[411,278]]){const n=x<0?-337.5:410.5,zz=z<0?-245:278;seatY('Seated broad corner platen bearing '+n+' '+zz,PLATE,x,z,300);}
 for(let j=0;j<32;j++){const a=j*Math.PI/16+.013;for(const r of [0,84,126])assert.equal(ySection(PLATE,54+r*Math.cos(a),21.5+r*Math.sin(a)).length,0);
  const A=ySection(PLATE,54+145*Math.cos(a),21.5+145*Math.sin(a));assert.equal(A.length,2);near(A[0],.320);near(A[1],.300);
  const R=ySection('Same real open upper TopHat perimeter collar',54+134*Math.cos(a),21.5+134*Math.sin(a));assert.equal(R.length,2);near(R[0],.328);near(R[1],.320);
 }
 for(const x of [-247,355]){seatY(PLATE,'Bridge black lower seated foot '+x,x,-197,320);seatY('Bridge black lower seated foot '+x,'Stationary black bridge column '+x,x,-197,334);seatY('Stationary black bridge column '+x,'Continuous rectangular black bridge crossbeam',x,-197,478)}
 seatY('Continuous rectangular black bridge crossbeam','Rear black vertical optics mounting post',54,-190,542);
 seatY('Visible seated bright lower objective shoulder','Fixed optical lower mounting cylinder',54,-36,426);
 for(let i=0;i<32;i++){const a=i*Math.PI/16+.019,p=xyz(54,382,-36),d=new T.Vector3(Math.cos(a),0,Math.sin(a));const A=section(by('Objective genuine lower annular nose with blind glass recess'),p,d),G=section(by('Inert dark objective disk seated inside nose bore'),p,d);assert.equal(A.length,2);assert.equal(G.length,1);near(A[0].distanceTo(p),G[0].distanceTo(p),.00008)}
});
test('Actual optical mounting top cap and exterior knob collars butt without positive solid interpenetration',()=>{
 m.displayPose(REST);const post='Rear black vertical optics mounting post',cap='Nominal-height upper mounted dark cap',housing='Closed black tapered documentary microscope housing';
 for(const x of [47,54,61])for(const z of [-197,-190,-183])seatY(post,cap,x,z,806);
 near(bounds(by(cap)).max.y,.811);
 for(const s of [-1,1])for(const dy of [-6,0,6])for(const dz of [-6,0,6]){
  const O=xyz(s*1000,611+dy+.137,-35+dz+.219),d=new T.Vector3(-s,0,0),A=section(by(housing),O,d),B=section(by('Microscope visible side knob collar '+s),O,d),C=section(by('Passive dark microscope side knob '+s),O,d);
  assert.equal(A.length,2);assert.equal(B.length,2);assert.equal(C.length,2);
  near(A[0].x,mm(54+s*57));near(A[0].x,B.at(-1).x);near(B[0].x,mm(54+s*60));near(B[0].x,C.at(-1).x);near(Math.abs(B[0].x-B.at(-1).x),.003);
 }
});
test('Same true pin, separate annular bores and physical leaf outer-joint seat at every sampled dry shield angle',()=>{
 const pin=by('One fixed real hinge pin'),P=xyz(-308,192,333);
 for(let k=0;k<=32;k++){const t=k/32;m.displayPose({...REST,door:t});near(m.parts.door.rotation.y,-1.50*t,1e-12);
  for(const y of [120,265,146,239]){const sleeve=by((y===120||y===265?'Fixed true hollow hinge sleeve ':'Moving shield exact hollow hinge knuckle ')+(y===146?-46:y===239?47:y));
   for(let j=0;j<16;j++){const a=j*Math.PI/8+.021,q=xyz(-308,y,333),d=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(pin,q,d),B=section(sleeve,q,d);assert.equal(A.length,1);assert.equal(B.length,2);assert.ok(B[0].distanceTo(q)-A[0].distanceTo(q)>.00012,[t,y,j])}
  }
  for(const [y,s]of [[-46,-1],[47,1]]){const leaf=by('Moving shield hinge leaf seated at outside of sleeve '+y),mesh=by('Moving shield exact hollow hinge knuckle '+y),q=m.parts.door.localToWorld(xyz(0,y,0)),d=new T.Vector3(1,0,0).transformDirection(m.parts.door.matrixWorld),A=section(mesh,q,d),B=section(leaf,q,d);assert.equal(A.length,2);assert.equal(B.length,2);assert.ok(A[1].distanceTo(q)-B[0].distanceTo(q)>.0009);assert.ok(B[0].distanceTo(q)-A[0].distanceTo(q)>.004);}
 }
 m.displayPose(REST);
});
test('Actual same rolling guide positive overlap and dry finite lift clearance through all 33 source carriage phases',()=>{
 const ids=all.map(x=>x.uuid);for(let j=0;j<=32;j++){const p={...OPEN,hi:1,lo:1,drawer:j/32};m.displayPose(p);near(m.parts.drawer.position.z,DIMENSIONS.rollout*p.drawer,1e-12);
  for(const x of [-166,274]){
   const fixed=by('Stationary raised rollout bearing guide '+x),moving=by('Moving captured rolling guide underside '+x),A=bounds(fixed),B=bounds(moving);
   const F=zSection(fixed.name,x+.1,104.75),M=zSection(moving.name,x+.1,111);assert.equal(F.length,2);assert.equal(M.length,2);
   near(F[0],A.max.z);near(F[1],A.min.z);near(M[0],B.max.z);near(M[1],B.min.z);
   const lo=Math.max(F[1],M[1]),hi=Math.min(F[0],M[0]),overlap=hi-lo;assert.ok(overlap>.0669);
   if(j===32)near(overlap,.067);
   for(const f of [.1,.5,.9])for(const dx of [-8,.1,8])seatY(fixed.name,moving.name,x+dx,(lo+overlap*f)*1000,107);
   seatY(moving.name,'Moving full support rollout deck',x+.1,46+DIMENSIONS.rollout*1000*p.drawer,115);
  }
  const c=by(COUPON).getWorldPosition(new T.Vector3());near(c.x,.054);near(c.y,.2946);near(c.z,.0215+DIMENSIONS.rollout*p.drawer);assert.ok(bounds(m.parts.drawer).max.y<.300);
  if(j===32){const rim=bounds(by(RIM)),plate=bounds(by(PLATE));near(rim.min.z-plate.max.z,.0025);assert.ok(bounds(by(COUPON)).min.z>plate.max.z);}

 }
 assert.deepEqual(all.map(x=>x.uuid),ids);m.displayPose(REST);
});
test('True retained X/Z bearing contact, coaxial chuck shaft, outer ring and same teaching coupon indexed through 81 dry poses',()=>{
 const ids=all.map(x=>x.uuid);
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const x=i/4-1,z=j/4-1,t=(i+j)/16,p={...REST,x,z,theta:t};m.displayPose(p);
  near(m.parts.xslide.position.x,DIMENSIONS.step*x,1e-12);near(m.parts.zslide.position.z,DIMENSIONS.step*z,1e-12);near(m.parts.rotor.rotation.y,DIMENSIONS.theta*t,1e-12);
  for(const zz of [-49,92])seatY('Stationary transverse rail seat '+zz,'Dry X-stage carriage body',54+18*x,zz,169);
  for(const xx of [-8,116])seatY('Moving X-carriage upper longitudinal guide '+xx,'Dry Z-stage nest carried by X slide',xx+18*x,21.5+18*z,193);
  const X=54+18*x,Z=21.5+18*z;
  for(const [below,above,rr,y]of [['Fixed circular pedestal below rotary joint','Same rotary shaft seated lower shoulder',10,256],[BEARING,ROTOR,55,269],[ROTOR,RIM,94,275],[ROTOR,CHUCK,50,275],[CHUCK,COUPON,0,294]]){
   const a=.253,wx=X+rr*Math.cos(a),wz=Z+rr*Math.sin(a);seatY(below,above,wx,wz,y);
  }
  for(let k=0;k<16;k++){const a=k*Math.PI/8+.014,q=xyz(X,262.5,Z),d=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(by('Same rotary shaft seated lower shoulder'),q,d),B=section(by(BEARING),q,d);assert.equal(A.length,1);assert.equal(B.length,2);assert.ok(B[0].distanceTo(q)-A[0].distanceTo(q)>.00035);
   const q2=xyz(X,285,Z),C=section(by(CHUCK),q2,d),D=section(by(RIM),q2,d);assert.equal(C.length,1);assert.equal(D.length,2);assert.ok(D[0].distanceTo(q2)-C[0].distanceTo(q2)>.00007);
  }
  const c=by(COUPON).getWorldPosition(new T.Vector3());near(c.x,X*.001);near(c.z,Z*.001);near(c.y,.2946);
 }
 assert.deepEqual(all.map(x=>x.uuid),ids);m.displayPose(REST);
});
test('True raised probe slider seats and noncontact distal tip through actual dry lifting sweep',()=>{
 for(let j=0;j<=32;j++){const t=j/32;m.displayPose({...REST,hi:t,lo:1-t});
  for(const [key,sign,v]of [['hi',-1,t],['lo',1,1-t]]){const X=54+sign*211,Y=376+8*v,Z=66;
   const O=xyz(X,Y,Z),d=new T.Vector3(-sign,0,0),A=section(by('Actual fixed black positioner main housing '+key),O,d),B=section(by('Moving retained vertical probe slider '+key),O,d);
   assert.equal(A.length,1);assert.equal(B.length,2);near(A[0].distanceTo(O),B[0].distanceTo(O));
   assert.ok(bounds(by('Same sealed inert distal tip, above the specimen plane '+key)).min.y-bounds(by(COUPON)).max.y>.008);
  }
 }
 m.displayPose(REST)
});

test('Same actual centered HI and LO distal cap XY above original respective inert pads, attached and clear through dry shifts',()=>{
 const tip=k=>by('Same sealed inert distal tip, above the specimen plane '+k),shaft=k=>by('Same passive tapered metal probe shaft '+k);
 function cap(o,side){const g=o.geometry,P=g.attributes.position,a=g.parameters.height/2*side;const q=[];for(let i=0;i<P.count;i++)if(Math.abs(P.getY(i)-a)<1e-7&&Math.hypot(P.getX(i),P.getZ(i))<1e-8)q.push(new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld));assert.ok(q.length>0,o.name);assert.ok(q.every(v=>v.distanceTo(q[0])<1e-9));return q[0]}
 const ids=[tip('hi').uuid,tip('lo').uuid];
 const other=all.filter(o=>!o.userData.label&&![tip('hi'),tip('lo'),shaft('hi'),shaft('lo')].includes(o));
 for(let i=0;i<=32;i++){const h=i/32,l=1-h;m.displayPose({...REST,hi:h,lo:l});
  for(const [k,s,v]of [['hi',-1,h],['lo',1,l]]){const dst=cap(tip(k),1),start=cap(tip(k),-1),prox=cap(shaft(k),1),pad=by('Exact 100 µm documentary gold pad '+s*.5).getWorldPosition(new T.Vector3());
   assert.ok(start.distanceTo(prox)<1e-8);near(dst.x,pad.x,1e-8);near(dst.z,pad.z,1e-8);near(dst.x,(54+s*.5)*.001,1e-8);near(dst.y,.3045+.008*v,1e-8);
   assert.ok(dst.y-bounds(by('Exact 100 µm documentary gold pad '+s*.5)).max.y>.0092);
  }
  assert.ok(bounds(tip('lo')).min.x-bounds(tip('hi')).max.x>.0006);cross([tip('hi'),tip('lo')],other,'distal source fixture '+i);
 }
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const x=i/4-1,z=j/4-1,p={...REST,x,z,theta:(i+j)/16};m.displayPose(p);for(const [k,s]of [['hi',-1],['lo',1]]){const dst=cap(tip(k),1),pad=by('Exact 100 µm documentary gold pad '+s*.5).getWorldPosition(new T.Vector3()),plan=m.parts.rotor.localToWorld(xyz(s*.5,295.23,0));assert.ok(pad.distanceTo(plan)<1e-9);near(dst.x,(54+s*.5)*.001,1e-8);near(dst.z,.0215,1e-8);assert.ok(bounds(tip(k)).min.y-bounds(by(COUPON)).max.y>.008);}
  assert.ok(bounds(tip('lo')).min.x-bounds(tip('hi')).max.x>.0006);
 }
 m.displayPose(REST);assert.deepEqual([tip('hi').uuid,tip('lo').uuid],ids);
});
test('Same dry shield and rollout actual swept geometry does not cut through the stationary source structure',()=>{
 const moveDoor=groupMeshes(m.parts.door),moveDrawer=groupMeshes(m.parts.drawer),host=groupMeshes(m.parts.base),fixed=host.filter(q=>!moveDoor.includes(q)&&!moveDrawer.includes(q));
 // Actual finite surface vertices and face/edge sample parity against retained indexed surfaces.
 for(let j=0;j<=16;j++){m.displayPose({...REST,door:j/16});cross(moveDoor,host.filter(q=>!moveDoor.includes(q)),'shield '+j);}
 for(let j=0;j<=16;j++){m.displayPose({...OPEN,hi:1,lo:1,drawer:j/16});cross(moveDrawer,[...fixed,...moveDoor],'rollout '+j);}
 m.displayPose(REST);
});
test('Closed real exterior cable surfaces, cap topology, and visible endpoint seat',()=>{
 m.displayPose(REST);
 for(const [key,sign]of [['hi',-1],['lo',1]]){const o=by('One continuous closed external positioner lead '+key),g=o.geometry,A=g.attributes.position,I=g.index;assert.ok(I&&I.count>500);
  const u=[],D=new Map(),vertex=i=>{const v=new T.Vector3().fromBufferAttribute(A,i);return v.toArray().map(x=>x.toFixed(8)).join(',')};for(let i=0;i<I.count;i+=3){const vs=[0,1,2].map(k=>vertex(I.getX(i+k)));assert.equal(new Set(vs).size,3);for(let k=0;k<3;k++){const q=[vs[k],vs[(k+1)%3]].sort().join('|');D.set(q,(D.get(q)||0)+1)}}assert.ok([...D.values()].every(n=>n===2));
  // Last added vertices are two complete 10-vertex cap rings and center.
  for(const [n,seat,axis]of [[A.count-22,'External fitted bridge lead strain relief '+key,1],[A.count-11,'Positioner external lead strain relief '+key,-1]]){
   const C=new T.Vector3().fromBufferAttribute(A,n).applyMatrix4(o.matrixWorld),B=bounds(by(seat));near(C.z,axis===1?B.max.z:B.min.z,1e-7);assert.ok(C.x>B.min.x&&C.x<B.max.x&&C.y>B.min.y&&C.y<B.max.y);
  }
 }
});
test('All eight source physical plaque planes on actual same supporting current mesh, including full ink envelope',()=>{
 const targets=['Visible black microscope front inset skin','Shield visible seated charcoal exterior face','Shield visible seated charcoal exterior face','Right front dark operator control plate','Rear actual exterior inset connector panel','Rear actual exterior inset connector panel','Separate teaching box front dark panel','Separate teaching box front dark panel'];
 for(const p of [REST,ROLLOUT,SHIFTED]){m.displayPose(p);for(let i=0;i<m.labels.length;i++){const l=m.labels[i],q=l.userData.label,normal=new T.Vector3(0,0,1).transformDirection(l.matrixWorld),M=l.matrixWorld;for(let x=0;x<=24;x++)for(let y=0;y<=12;y++){const v=new T.Vector3(q.w*(x/24-.5),q.h*(y/12-.5),0).applyMatrix4(M);const hit=pickVisible(new T.Raycaster(v.clone().addScaledVector(normal,.012),normal.clone().negate(),0,.02),root);assert.equal(hit?.object,by(targets[i]),[p,l.name,x,y,hit?.object.name]);near(hit.point.distanceTo(v),.00015,.000015)}}}
 m.displayPose(REST);
});
test('Exact finite dry state restrictions, immutable model owner and no actual process',()=>{
 assert.deepEqual(transition(REST,'door'),OPEN);assert.equal(transition(REST,'drawer'),null);assert.equal(transition(OPEN,'drawer'),null);assert.deepEqual(transition({...OPEN,hi:1,lo:1},'drawer'),ROLLOUT);assert.equal(transition(ROLLOUT,'door'),null);assert.equal(transition(ROLLOUT,'hi'),null);assert.equal(transition(ROLLOUT,'lo'),null);assert.equal(transition(ROLLOUT,'x-plus'),null);
 assert.deepEqual(transition(REST,'x-plus'),{...REST,x:1});assert.equal(transition({...REST,x:1},'x-plus'),null);assert.equal(transition(REST,'probe-contact'),null);assert.equal(transition(REST,'voltage'),null);
 for(const p of [{},{...REST,door:1.1},{...REST,drawer:1},{...REST,hi:NaN},{...REST,x:'0'},{...REST,z:Infinity},{...REST,extra:0},{...ROLLOUT,x:1},{...ROLLOUT,hi:0}])assert.throws(()=>m.displayPose(p));
 assert.equal(availableView('tips','history'),false);assert.equal(availableView('tips','physical'),true);
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Actual native-shaped first-visible dry mechanical and passive owner rays at four viewport widths',()=>{
 const cases=[['controls','Unpowered passive red emergency-form cap',REST,null],['front','Dry shield seated bright horizontal grip',REST,'door'],['bay','Rollout actual seated horizontal dry handle',{...OPEN,hi:1,lo:1},'drawer'],['chuck',RIM,ROLLOUT,null],['stageControls','Carriage exterior dry selector knob x-plus',OPEN,'x-plus'],['stageControls','Carriage exterior dry selector knob x-minus',OPEN,'x-minus'],['stageControls','Carriage exterior dry selector knob z-minus',OPEN,'z-minus'],['stageControls','Carriage exterior dry selector knob z-plus',OPEN,'z-plus'],['stageControls','Visible black theta knob',OPEN,'theta'],['positioners','Actual fixed black positioner main housing hi',REST,null],['tips','Same thick external supported insulated probe arm hi',REST,'hi'],['tips','Same thick external supported insulated probe arm lo',REST,'lo'],['optics','Visible black microscope front inset skin',REST,null],['connections','Rear actual exterior inset connector panel',REST,null],['bench','External blank unpowered display inset',REST,null]];
 let n=0;for(const [v,name,p,action]of cases){m.displayPose(p);assert.equal(by(name).userData.action,action);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(v,name,w,h),[v,name,w,h]);n+=18}}assert.equal(n,1080);m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','sum-doc-root',p),s=make('SECTION','sum-doc-section',r),f=make('DIV','sum-doc-frame',s),cv=make('CANVAS','sum-doc-canvas',f),label=make('DIV','sum-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',door:'BUTTON',drawer:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',theta:'BUTTON',hi:'BUTTON',lo:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'sum-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','sum-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.door));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.door,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.door.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.door.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-07/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-07/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-07/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original electrical teaching simulator'));assert.ok(old.includes('/simulations/equipment/05-07/review/'));assert.ok(old.includes('Passive experiment and compatibility'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
