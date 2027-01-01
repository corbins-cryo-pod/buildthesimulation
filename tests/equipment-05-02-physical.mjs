import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,STEP,HEAD_TRAVEL,TURRET_ANGLE,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-02/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-02/source-geometry.mjs';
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

test('Exact immutable original direct/history, map ownership and metric world frames',async()=>{
 const d=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),h=gunzipSync(z);assert.equal(d.length,PINS.direct.bytes);assert.equal(sha(d),PINS.direct.sha);assert.equal(z.length,PINS.history.bytes);assert.equal(sha(z),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,40);assert.equal(H.length,68);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),24368);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),25236);assert.equal(s.images.length,1);assert.equal(s.images[0].sha256,'ead2f67897b8d5b28735aafc56911647e020e6eeea8afbced55e682873dcf998');assert.deepEqual([s.images[0].width,s.images[0].height,s.images[0].bytes.length],[512,292,9996]);assert.equal(H.filter(q=>q.material.sourceImage===0).length,1);assert.equal(H.find(q=>q.material.sourceImage===0).name,'GtkLiveMonitor');assert.deepEqual(H.find(q=>q.material.sourceImage===0).path,[67]);near(bounds(s.direct).min.y,0);near(bounds(s.history).min.y,.8899861568212509);
});
test('Actual authored source finite mesh, geometry and grounded instrument envelope',()=>{
 m.displayPose(REST);assert.equal(all.length,299);assert.equal(m.labels.length,11);assert.equal(new Set(all.map(o=>o.name)).size,all.length);let t=0;for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner));const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite));t+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count))}
 assert.equal(t,30306);near(bounds(root).min.y,0);near(bounds(m.parts.head).max.y,DIMENSIONS.height);near(bounds(m.parts.base).max.x-bounds(m.parts.base).min.x,DIMENSIONS.width);const shell=bounds(by('Source-visible low rounded ivory cast base'));near(shell.max.x-shell.min.x,DIMENSIONS.baseWidth);near(shell.max.z-shell.min.z,DIMENSIONS.depth);
 const ids=all.filter(o=>!o.userData.label);const g=ids.map(o=>[o,bounds(o)]),unseen=new Set(g.map((q,i)=>i)),groups=[];while(unseen.size){const a=Math.min(...unseen);unseen.delete(a);const q=[a];for(let i=0;i<q.length;i++)for(const j of unseen)if(g[q[i]][1].clone().expandByScalar(1e-7).intersectsBox(g[j][1])){unseen.delete(j);q.push(j)}groups.push(q.length)}assert.deepEqual(groups,[197,19,52,11,9]);
});
test('Same physical source scale and world-camera coverage across all original and reconstructed views',async()=>{
 const s=await loadSources();for(const p of [REST,{turret:1,head:1,x:1,z:-1}]){m.displayPose(p);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v]);}}
 for(const [w,h]of [[253,458],[1268,688]])for(const v of Object.keys(VIEWS)){const A=viewPlan(v,w,h,'physical'),B=viewPlan(v,w,h,'history');assert.deepEqual([A.left,A.right,A.top,A.bottom,A.near,A.far],[B.left,B.right,B.top,B.bottom,B.near,B.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(B[k][i]-A[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}m.displayPose(REST)
});
test('Actual indexed base feet, stationary stand and physical guide seats',()=>{
 m.displayPose(REST);for(const x of [-174,174])for(const z of [-220,220]){overlapY('Grounded black isolation foot '+x+' '+z,'Seated foot upper metal collar '+x+' '+z,x+1,z,1.5);overlapY('Seated foot upper metal collar '+x+' '+z,'Source-visible low rounded ivory cast base',x+1,z,1.5);}
 overlapY('Source-visible low rounded ivory cast base','Dark navy inset raised stage foundation',0,40,1.5);
 overlapY('Source-visible low rounded ivory cast base','Continuous tapered ivory rear stand casting',0,-150,1.5);
 for(const x of [-49,49]){const a=zSection('Fixed optical guide mount '+x,x+1,390),b=zSection('Fixed optical guide bearing rail '+x,x+1,390);assert.ok(a.length>=2&&b.length>=2);near(a[0],b.at(-1));}
 for(const q of [0,.25,.5,.75,1]){m.displayPose({...REST,head:q});for(const x of [-49,49]){const a=zSection('Fixed optical guide bearing rail '+x,x+1,441-18*q),b=zSection('Moving optical guide bearing shoe '+x,x+1,441-18*q);assert.ok(a.length>=2&&b.length>=2);near(a[0],b.at(-1));}}
 m.displayPose(REST)
});
test('Actual source perforated stage blind holes and seated same specimen',()=>{
 m.displayPose(REST);const plate=by('Visible true perforated dark specimen plate'),back=by('Seated dark steel stage plate backing'),holes=[];for(const z of [-55,55])for(const x of [-80,-60,-40,-20,0,20,40,60,80])holes.push([x,z]);for(const x of [-83,83])for(const z of [-30,-10,10,30])holes.push([x,z]);assert.equal(holes.length,26);
 for(const [x,z]of holes){const d=new T.Vector3(0,-1,0),a=section(plate,xyz(x+0.05,1000,z+94),d),b=section(back,xyz(x+0.05,1000,z+94),d);assert.equal(a.length,0,[x,z]);assert.ok(b.length>=2);near(b[0].y,.212);for(const k of [-1,1]){const c=section(plate,xyz(x+k*3.1,1000,z+94),d);assert.equal(c.length,2,[x,z,k]);near(c[0].y,.219);near(c[1].y,.212)}}
 const sample=m.parts.specimen,b=bounds(sample);near(b.max.x-b.min.x,DIMENSIONS.nominalCoupon);near(b.max.z-b.min.z,DIMENSIONS.nominalCoupon);for(const x of [-11,0,11])for(const z of [83,94,105])seatY(plate.name,sample.name,x,z,219);
});
test('Actual retained two independent moving guide bearings and same specimen identity throughout 289 dry positions',()=>{
 const ids=all.map(o=>o.uuid);for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){const x=i/8-1,z=j/8-1;m.displayPose({...REST,x,z});const s=m.parts.specimen.getWorldPosition(new T.Vector3());near(s.x,STEP*x,1e-12);near(s.z,.094+STEP*z,1e-12);near(s.y,.221,1e-12);for(const k of [-68,68])seatY('Fixed longitudinal silver guide bearing rail '+k,'Moving longitudinal bearing shoe '+k,k+1,94+18*z,164);for(const k of [-46,46])seatY('Transverse silver guide actual bearing rail '+k,'Moving transverse bearing shoe '+k,18*x+1,94+k+18*z,192)}
 assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('Retained turret pin, exact indexed central bores and four true open socket axes through 33 rotary poses',()=>{
 const A=by('Dark rotary turret carrier true four-seat top disk'),B=by('Visible seated steel rotary turret true four-seat lower disk'),pin=by('Fixed central turret shaft back shoulder');for(let i=0;i<=32;i++){m.displayPose({...REST,turret:i/32});near(m.parts.turret.rotation.y,TURRET_ANGLE*i/32,1e-12);for(const [o,Y]of [[A,355],[B,346]]){const c=xyz(.15,Y,30),s=section(o,c,new T.Vector3(0,1,0));assert.equal(s.length,0);for(let k=0;k<24;k++){const a=k*Math.PI/12+.013,d=new T.Vector3(Math.cos(a),0,Math.sin(a)),p=section(pin,c,d),q=section(o,c,d);assert.ok(p.length&&q.length>=2);assert.ok(q[0].distanceTo(c)-p[0].distanceTo(c)>.00024,[i,Y,k,q[0].distanceTo(c)-p[0].distanceTo(c)])}}
 for(const [x,z]of [[64,0],[-64,0],[0,64],[0,-64]]){const q=m.parts.turret.localToWorld(xyz(x+.05,1000,z));for(const o of [A,B])assert.equal(section(o,q,new T.Vector3(0,-1,0)).length,0,[i,x,z,o.name])}
 }m.displayPose(REST)
});
test('Actual visible recessed glass, source identity, half-turn and maintained safe documentary gap across dry geometry',()=>{
 const a=by('5× inert recessed glass lens surface'),b=by('20× inert recessed glass lens surface'),ids=[a.uuid,b.uuid,m.parts.specimen.uuid];for(const t of [0,1])for(const h of [0,1])for(const x of [-1,0,1])for(const z of [-1,0,1]){m.displayPose({turret:t,head:h,x,z});const active=t?b:a,other=t?a:b,p=active.getWorldPosition(new T.Vector3()),q=other.getWorldPosition(new T.Vector3());near(p.x,0,1e-10);near(p.z,.094,1e-10);near(q.z,-.034,1e-10);const y=bounds(active).min.y;assert.ok(y-bounds(m.parts.specimen).max.y>.02);const ray=new T.Raycaster(new T.Vector3(p.x,y-.001,p.z),new T.Vector3(0,1,0)),hit=pickVisible(ray,root);assert.equal(hit.object,active);assert.deepEqual([a.uuid,b.uuid,m.parts.specimen.uuid],ids)}
 m.displayPose(REST)
});
test('Actual indexed transformed turret/head/guide and slide clearance across finite dry motions',()=>{
 const H=groupMeshes(m.parts.head),T0=groupMeshes(m.parts.turret),B=groupMeshes(m.parts.base),S=groupMeshes(m.parts.scan),X=groupMeshes(m.parts.xslide),Z=groupMeshes(m.parts.zslide).filter(o=>!X.includes(o)),F=S.filter(o=>!X.includes(o)&&!Z.includes(o)),otherH=H.filter(o=>!T0.includes(o));for(let i=0;i<=64;i++){m.displayPose({...REST,turret:i/64});cross(T0,otherH,['turret',i]);cross(H,B,['rotating head vs guide',i])}
 for(const t of [0,1])for(const x of [-1,1])for(const z of [-1,1])for(let k=0;k<=16;k++){m.displayPose({turret:t,head:k/16,x,z});cross(H,B,['lowered head actual guide and specimen',t,x,z,k])}
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){m.displayPose({...REST,x:i/4-1,z:j/4-1});cross(X,[...Z,...F],['X slide actual',i,j]);cross(Z,F,['longitudinal slide actual',i,j])}
 m.displayPose(REST)
});
test('Actual source accessory separation and passive mounted controls',()=>{
 m.displayPose(REST);const W=groupMeshes(m.parts.workstation),B=groupMeshes(m.parts.base),K=W.filter(o=>o.name.startsWith('Keyboard')||o.name.startsWith('Separate keyboard')),P=groupMeshes(m.parts.pendant),H=W.filter(o=>o.name.startsWith('Monitor')),S=W.filter(o=>o.name.startsWith('Power supply')||o.name.startsWith('Grounded passive external supply'));cross(W,B,'separate apparatus and workstation');for(const [a,b]of [[K,P],[K,H],[K,S],[H,P],[H,S],[P,S]])cross(a,b,'separate external accessories');
 seatY('Monitor grounded dark stand base','Monitor seated stand upright',-575,-100,20);
 for(let j=0;j<4;j++)for(let i=0;i<14;i++){if(j===3&&i>=4&&i<=9)continue;seatY('Separate keyboard grounded case','Keyboard seated passive key '+j+' '+i,-731+i*24,99+j*25,15)}seatY('Separate keyboard grounded case','Keyboard seated passive spacebar',-575,174,15);
 for(const [n,x,z]of [['Passive joystick seated bellows flange',392,172],['Separate red inactive EMO yellow mounted bezel',398,118],['Inactive green power relief',342,114],['Inactive dark off relief',315,114],['Passive dark circular control dial',330,177]])seatY('Recessed inactive black operator panel',n,x,z,51.5);
 seatY('Separate red inactive EMO yellow mounted bezel','Inactive red EMO cap',398,118,56.5)
});
test('All eleven physical source labels exactly backed and on same retained moving source parts',()=>{
 const map={'Documentary front Contour identity':'Front passive blue identity plaque backing','Rear inactive port identity HOST':'Rear passive dark connection panel backing','Rear inactive port identity CONTROL':'Rear passive dark connection panel backing','Rear inactive port identity DC':'Rear passive dark connection panel backing','Documentary head Bruker identity':'Head front passive identity badge backing','Documentary 5× objective identity':'5× seated exterior metal identity badge','Documentary 20× objective identity':'20× seated exterior metal identity badge','Front passive stage marking':'Moving upper specimen stage casting','Monitor inactive status identity':'Monitor inactive glass screen','Pendant passive inactive identity':'Pendant passive seated identity backing','Power supply inactive legend':'Grounded passive external supply case'};
 for(const p of [REST,{turret:1,head:0,x:1,z:-1},{turret:1,head:1,x:-1,z:1}]){m.displayPose(p);for(const l of m.labels){const spec=l.userData.label,M=l.matrixWorld,owner=by(map[l.name]);for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){const q=new T.Vector3(spec.w*dx,spec.h*dy,0).applyMatrix4(M),n=new T.Vector3(0,0,1).transformDirection(M),h=section(owner,q,n.clone().negate());assert.ok(h.length,[l.name,q.toArray()]);near(h[0].distanceTo(q),.00015,.000015)}}}m.displayPose(REST)
});
test('Independent corrected source lens gravity seat and external identity band true radial sections',()=>{
 for(const p of [REST,{...REST,turret:.5},{...REST,turret:1},{...REST,turret:1,head:1}]){m.displayPose(p);for(const [name,lo]of [['5×',282],['20×',268]]){
  const glass=by(name+' inert recessed glass lens surface'),shoulder=by(name+' fitted internal lens shoulder'),retainer=by(name+' lower black lens retaining ring'),barrel=by(name+' opaque cylindrical barrel with true bore'),band=by(name+' source-colored passive identity band'),g=glass.parent;
  // Actual vertical indexed surface sections through the annular contact
  // patch. Glass rests on the shoulder with no volumetric overlap.
  for(let k=0;k<16;k++){const a=k*Math.PI/8+.021,v=g.localToWorld(xyz(12*Math.cos(a),1000,12*Math.sin(a))),d=new T.Vector3(0,-1,0),A=section(glass,v,d),B=section(shoulder,v,d);assert.ok(A.length>=2&&B.length>=2,[p,name,k]);near(A.at(-1).y,B[0].y);near(A[0].y-A.at(-1).y,.0015);near(B[0].y-B.at(-1).y,.0015);}
  // Intentional radial butt faces share the exact faceted source ring.
  // Confirm matching complete polygon vertices, then independently test
  // all radial prism sections at three heights across each common extent.
  function boundary(o,r){const a=o.geometry.attributes.position,S=new Set();for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);if(Math.abs(Math.hypot(x,z)-mm(r))<1e-8)S.add([x,z].map(q=>Math.round(q*1e9)).join(','))}return [...S].sort()}
  const R=name==='5×'?25:23;assert.ok(boundary(barrel,R).length>=64);assert.deepEqual(boundary(barrel,R),boundary(band,R));assert.deepEqual(boundary(shoulder,13),boundary(retainer,13));
  for(let k=0;k<128;k++){const a=k*Math.PI/64+.013,dir=new T.Vector3(Math.cos(a),0,Math.sin(a)).transformDirection(g.matrixWorld);
   for(const y of [lo-3.375,lo-2.75,lo-2.125]){const p0=g.localToWorld(xyz(0,y,0)),A=section(shoulder,p0,dir),B=section(retainer,p0,dir);assert.ok(A.length>=2&&B.length>=2);near(A.at(-1).distanceTo(p0),B[0].distanceTo(p0));}
   for(const y of [lo+12.1,lo+15,lo+17.9]){const p1=g.localToWorld(xyz(0,y,0)),C=section(barrel,p1,dir),D=section(band,p1,dir);assert.ok(C.length>=2&&D.length>=2);near(C.at(-1).distanceTo(p1),D[0].distanceTo(p1));assert.ok(D.at(-1).distanceTo(p1)-D[0].distanceTo(p1)>.00045)}
  }
  cross([glass],[shoulder],[p,name,'true lens axial seat']);
 }}m.displayPose(REST)
});
test('Corrected guide ties exact lateral indexed butt seats and white stand shoulders distinct upper faces',()=>{
 m.displayPose(REST);const toward=new T.Vector3(-1,0,0);for(const y of [319,511]){const a=by('Fixed guide cross tie '+y),left=by('Fixed optical guide mount -49'),right=by('Fixed optical guide mount 49'),p=xyz(1000,y,-89),A=section(a,p,toward),L=section(left,p,toward),R=section(right,p,toward);assert.ok(A.length===2&&L.length===2&&R.length===2);near(A[0].x,R.at(-1).x);near(A.at(-1).x,L[0].x);cross([a],[left,right],['true guide cross tie lateral faces',y]);}
 for(const sign of [-1,1]){const a=ySection('Continuous tapered ivory rear stand casting',sign*91,-161),b=ySection('White sloped forward support shoulder '+sign,sign*91,-161);assert.ok(a.length>=2&&b.length>=2);near(a[0],.475);near(b[0],.4735);assert.ok(a[0]-b[0]>.0014);assert.ok(Math.min(a[0],b[0])-Math.max(a.at(-1),b.at(-1))>.05)}
});
test('Corrected front and left passive tilt knob intact externally clear solids and actual coaxial support',()=>{
 m.displayPose(REST);const foundation=by('Dark navy inset raised stage foundation'),baseShell=by('Source-visible low rounded ivory cast base'),S=groupMeshes(m.parts.scan);
 for(const [name,axis,x,z]of [['Front','z',0,177],['Left','x',-146,69]]){const collar=by(name+' inactive tilt knob seating collar'),shaft=by(name+' inactive tilt knob exposed shaft'),knob=by(name+' observed inactive black tilt knob'),knurls=all.filter(o=>o.name.startsWith(name+' seated knurl relief'));assert.equal(knurls.length,20);const direction=axis==='z'?new T.Vector3(0,0,-1):new T.Vector3(1,0,0),origin=axis==='z'?xyz(x,132,1000):xyz(-1000,132,z),A=section(collar,origin,direction),B=section(shaft,origin,direction),C=section(knob,origin,direction),D=section(foundation,origin,direction),k=axis==='z'?2:0;assert.ok(A.length>=2&&B.length>=2&&C.length>=2&&D.length>=2,[name,A,B,C,D]);near(A[0].getComponent(k),B.at(-1).getComponent(k));near(B[0].getComponent(k),C.at(-1).getComponent(k));const iv=q=>[Math.min(...q.map(v=>v.getComponent(k))),Math.max(...q.map(v=>v.getComponent(k)))],a=iv(A),d=iv(D);assert.ok(Math.min(a[1],d[1])-Math.max(a[0],d[0])>.001,[name,a,d]);assert.ok(bounds(knob).min.y>.114);
 for(const x of [-1,0,1])for(const z of [-1,0,1]){m.displayPose({...REST,x,z});cross([knob,...knurls],[baseShell,foundation,...S],[name,'externally clear intact knob',x,z])}
 }m.displayPose(REST)
});
test('Exact finite dry source actions and optical head motion guard',()=>{
 assert.deepEqual(transition(REST,'turret'),{...REST,turret:1});assert.deepEqual(transition(REST,'head'),{...REST,head:1});assert.deepEqual(transition(REST,'x-plus'),{...REST,x:1});assert.deepEqual(transition(REST,'z-minus'),{...REST,z:-1});
 for(const a of ['turret','x-plus','x-minus','z-plus','z-minus'])assert.equal(transition({...REST,head:1},a),null);assert.equal(transition({...REST,x:1},'x-plus'),null);assert.equal(transition({...REST,z:-1},'z-minus'),null);assert.equal(transition(REST,'measure'),null);assert.deepEqual(transition({...REST,head:1},'head'),REST);
 for(const p of [{},{...REST,head:1.2},{...REST,turret:NaN},{...REST,x:'0'},{...REST,z:Infinity},{...REST,laser:1}])assert.throws(()=>m.displayPose(p));assert.equal(availableView('lens','direct',REST),false);assert.equal(availableView('lens','physical',REST),true)
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Actual native-style reciprocal source-owner targets at four normal viewport widths',()=>{
 const T=[['instrument','Sealed contoured navy OMM cover',REST,'head'],['optics','Dark rotary turret carrier true four-seat top disk',REST,'turret'],['stage','Same inert flat documentary specimen tile',REST,null],['stage','Visible true perforated dark specimen plate',REST,null],['lens','5× inert recessed glass lens surface',REST,null],['lens','20× inert recessed glass lens surface',{...REST,turret:1},null],['controls','Inactive red EMO cap',REST,null]];
 let n=0;for(const [view,name,p,act]of T){m.displayPose(p);assert.equal(by(name).userData.action,act);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(view,name,w,h),[view,name,w,h]);n+=18}}assert.equal(n,504);m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','gtk-doc-root',p),s=make('SECTION','gtk-doc-section',r),f=make('DIV','gtk-doc-frame',s),cv=make('CANVAS','gtk-doc-canvas',f),label=make('DIV','gtk-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',turret:'BUTTON',head:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'gtk-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','gtk-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.turret));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.turret,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.turret.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.turret.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-02/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-02/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-02/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original optical surface metrology simulation'));assert.ok(old.includes('/simulations/equipment/05-02/review/'));assert.ok(old.includes('What the instrument calculates'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
