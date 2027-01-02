import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,STEP,HEAD_TRAVEL,SHIELD_ANGLE,CHUCK_ANGLE,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-06/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-06/source-geometry.mjs';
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



const xSection=(name,y,z)=>section(by(name),xyz(1000,y,z),new T.Vector3(-1,0,0)).map(p=>p.x);
const widths=[[253,458],[323,458],[701,458],[1268,688]],open={...REST,shield:1},shift={shield:1,head:1,stage:1,chuck:1},back={shield:1,head:0,stage:-1,chuck:1};
test('Exact original direct and historical source bytes, no source geometry or image modification',async()=>{
 const d=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),h=gunzipSync(z);assert.equal(d.length,PINS.direct.bytes);assert.equal(sha(d),PINS.direct.sha);assert.equal(z.length,PINS.history.bytes);assert.equal(sha(z),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,37);assert.equal(H.length,43);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),7536);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),12106);assert.equal(s.images.length,5);
 assert.deepEqual(D.filter(q=>q.material.sourceImage!==null).map(q=>[q.path,q.material.sourceImage]),[[[0,5],0],[[0,6],1]]);assert.deepEqual(H.filter(q=>q.material.sourceImage!==null).map(q=>[q.path,q.material.sourceImage]),[[[5],2],[[6],3],[[42],4]]);near(bounds(s.direct).min.y,0);near(bounds(s.history).min.y,.89);
});
test('Finite exact 313 physical indexed source meshes, nominal cabinet structure and real grounded supports',()=>{
 m.displayPose(REST);assert.equal(all.length,313);assert.equal(m.labels.length,12);assert.equal(new Set(all.map(o=>o.name)).size,all.length);let n=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner),o.name);const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite),o.name);assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name);n+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count))}
 assert.equal(n,47148);const floor=by('Continuous bottom cabinet floor'),B=bounds(floor),L=bounds(by('Fixed rear ivory deck closure'));near(B.max.x-B.min.x,DIMENSIONS.width);near(B.max.z-B.min.z,DIMENSIONS.depth);near(L.max.y,DIMENSIONS.height);
 const check=(p)=>{m.displayPose(p);assert.ok(bounds(root).min.y>=-2e-7);const rows=all.filter(o=>!o.userData.label),b=rows.map(o=>bounds(o)),unseen=new Set(rows.map((_,i)=>i)),queue=[0];unseen.delete(0);for(let i=0;i<queue.length;i++)for(const j of unseen)if(b[queue[i]].clone().expandByScalar(1e-7).intersectsBox(b[j])){unseen.delete(j);queue.push(j)}
 const separate=[...unseen].map(i=>rows[i].name);assert.equal(separate.length,100);assert.ok(separate.every(x=>/keyboard/.test(x)),separate);};
 for(const p of [REST,open,shift,back])check(p);m.displayPose(REST)
});
test('True matching metric source whole cameras across four widths and all terminal physical poses',async()=>{
 const s=await loadSources();for(const p of [REST,open,shift,back]){m.displayPose(p);for(const [w,h]of widths)for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v])}}
 for(const [w,h]of widths)for(const v of Object.keys(VIEWS)){const a=viewPlan(v,w,h,'physical'),b=viewPlan(v,w,h,'history');assert.deepEqual([a.left,a.right,a.top,a.bottom,a.near,a.far],[b.left,b.right,b.top,b.bottom,b.near,b.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(b[k][i]-a[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}
 m.displayPose(REST)
});
test('Actual cabinet, dark pan, front relief, stationary carrier and grounded separate keyboard/display seats',()=>{
 m.displayPose(REST);const floor='Continuous bottom cabinet floor';
 for(const x of [-128,128])for(const z of [-211,211]){seatY('Grounded black foot '+x+' '+z,'Seated foot steel upper mount '+x+' '+z,x+.1,z,15);seatY('Seated foot steel upper mount '+x+' '+z,floor,x+.1,z,18)}
 for(const x of [-105,105])for(const z of [-186,186]){seatY(floor,'Fixed internal documentary pan support '+x+' '+z,x+.1,z,23);seatY('Fixed internal documentary pan support '+x+' '+z,'Continuous recessed dark well floor',x+.1,z,114)}
 seatY('Continuous recessed dark well floor','Fixed carrier rear mounting foot',.2,-144,117);seatY('Fixed carrier rear mounting foot','Fixed carrier upright dark housing',.2,-142,123);seatY('Fixed carrier upright dark housing','Fixed supported forward carrier beam',.2,-138,216);
 for(const x of [-102,102])for(const z of [-54,54])seatY('Grounded display stand foot '+x+' '+z,'Seated display stand broad base',425+x,-37+z,6);
 seatY('Seated display stand broad base','Seated upright display pedestal',425,-78,20);
 for(const x of [-128,128])for(const z of [152,224])seatY('Grounded keyboard passive foot '+x+' '+z,'Seated separate dark keyboard base',425+x,-37+z,4);
 for(let i=0;i<19;i++)for(let j=0;j<5;j++)overlapY('Seated separate dark keyboard base','Passive fitted host keyboard key '+j+' '+i,425+(i-9)*13.9,-37+160+j*12.7,.4);
 for(const x of [-22,78])for(const y of [93,139]){const A=zSection('Rear seated blind service panel',x+.1,y),B=zSection('Rear seated passive panel keeper '+x+' '+y,x+.1,y);assert.ok(A.length===2&&B.length===2,[x,y]);assert.ok(A.at(-1)<B[0]+eps&&B[0]-A.at(-1)>.0001,[A,B]);}
});
test('Exact rear stationary/moving pin and real 0.25mm radial clearance at 33 shield poses',()=>{
 const pin=by('Same retained continuous rear hinge steel pin'),fixed=['Fixed rear hinge sleeve -114','Fixed rear hinge sleeve -10','Fixed rear hinge sleeve 91'].map(by),moving=[-1,1].map(s=>by('Same moving hinge sleeve '+s));
 const xs=[-102,0,102,-78,78];for(let i=0;i<=32;i++){m.displayPose({...REST,shield:i/32});near(m.parts.shield.rotation.x,SHIELD_ANGLE*i/32,1e-12);
 for(let k=0;k<xs.length;k++){const x=xs[k],o=[...fixed,...moving][k],q=xyz(x,239,-119);for(let j=0;j<24;j++){const a=j*Math.PI/12+.019,d=new T.Vector3(0,Math.cos(a),Math.sin(a)),P=section(pin,q,d),S=section(o,q,d);assert.equal(P.length,1,[i,x,j]);assert.equal(S.length,2,[i,x,j]);assert.ok(S[0].distanceTo(q)-P[0].distanceTo(q)>.00020,[i,x,j]);}}
 }
 m.displayPose(REST);
 for(const [a,b]of [['Fixed rear hinge sleeve -114','Same moving hinge sleeve -1'],['Same moving hinge sleeve -1','Fixed rear hinge sleeve -10'],['Fixed rear hinge sleeve -10','Same moving hinge sleeve 1'],['Same moving hinge sleeve 1','Fixed rear hinge sleeve 91']]){const A=xSection(a,244.1,-119),B=xSection(b,244.1,-119);assert.ok(A.length===2&&B.length===2,[a,b]);assert.ok(B.at(-1)-A[0]>=.00095,[a,b,A,B]);}
});
test('Actual retained source shaft, sliding sleeves and sample contact through 13 dry carriage and chuck poses',()=>{
 const ids=all.map(o=>o.uuid);
 for(let i=0;i<=12;i++){const t=i/6-1,p={shield:1,head:0,stage:t,chuck:i/12};m.displayPose(p);near(m.parts.stage.position.z,.020+STEP*t,1e-12);near(m.parts.chuck.rotation.y,CHUCK_ANGLE*i/12,1e-12);
 for(const x of [-63,63])for(const z of [-49,49]){const q=xyz(x,128,20+15*t+z),shaft=by('Fixed longitudinal polished guide shaft '+x),sleeve=by('Same carriage drilled sliding sleeve '+x+' '+z);for(let j=0;j<24;j++){const a=j*Math.PI/12+.021,d=new T.Vector3(Math.cos(a),Math.sin(a),0),P=section(shaft,q,d),S=section(sleeve,q,d);assert.equal(P.length,1);assert.equal(S.length,2);assert.ok(S[0].distanceTo(q)-P[0].distanceTo(q)>.00020,[i,x,z,j]);}}
 const P=xyz(0,146.75,20+15*t),o=by('Same chuck retained central spindle'),housing=by('Same carriage spindle bearing outer housing');for(let j=0;j<24;j++){const a=j*Math.PI/12+.019,d=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(o,P,d),B=section(housing,P,d);assert.equal(A.length,1);assert.equal(B.length,2);assert.ok(B[0].distanceTo(P)-A[0].distanceTo(P)>.00017)}
 for(const [x,z]of [[1,1],[6,-6],[-5,3]])seatY('Same chuck central supported circular land','Same inert round 100mm documentary substrate',x,z+20+15*t,164);
 for(const [x,z]of [[18,1],[-20,3],[26,-2]])seatY('Same chuck raised fitted annular land 14.35','Same inert round 100mm documentary substrate',x,z+20+15*t,164);
 const W=bounds(by('Same inert round 100mm documentary substrate'));near(W.max.y,.1664);near(W.min.y,.164);near(W.max.x-W.min.x,.100,7e-5);
 }
 assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('Exact mounted four-hole black nose, nominal needle dimensions and positive sample gap throughout dry lift',()=>{
 const needleX=[-1.5,-.5,.5,1.5],ids=all.map(o=>o.uuid),nose=by('Same black Jandel nosepiece true four-hole body'),main=by('Same nominal 25.4mm silver Jandel cylindrical body');
 for(let i=0;i<=12;i++){const f=i/12;m.displayPose({shield:1,head:f,stage:(i%3)-1,chuck:f});near(m.parts.head.position.y,HEAD_TRAVEL*f,1e-12);
 near(bounds(main).max.x-bounds(main).min.x,DIMENSIONS.cartridgeDiameter);near(bounds(by('Same fitted upper rectangular Jandel mounting housing')).max.y-bounds(nose).min.y,DIMENSIONS.cartridgeHeight);
 for(const x of [-10,10]){const q=xyz(x,198.5+7*f,-3.8),shaft=by('Fixed short polished head guide rod '+x),sleeve=by('Same mounted sliding head guide sleeve '+x);for(let j=0;j<24;j++){const a=j*Math.PI/12+.019,d=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(shaft,q,d),B=section(sleeve,q,d);assert.equal(A.length,1);assert.equal(B.length,2);assert.ok(B[0].distanceTo(q)-A[0].distanceTo(q)>.00020)}}
 for(const [j,x]of needleX.entries()){const k=j+1,S=by('Same inert nominal needle shaft P'+k),P=by('Same inert pointed needle tip P'+k),G=by('Same inert isolated needle guide '+k),B=bounds(P),A=bounds(S);assert.equal(ySection(nose.name,x+.015,20+.015).length,0);assert.equal(ySection(G.name,x+.015,20+.015).length,0);
 near(A.max.x-A.min.x,DIMENSIONS.needleDiameter);near(B.min.y,.1694+HEAD_TRAVEL*f);near(bounds(nose).min.y-B.min.y,DIMENSIONS.needleProjection);near(B.max.y,A.min.y);near(A.max.y,bounds(main).min.y);near((A.min.x+A.max.x)/2,mm(x));
 const wafer=ySection('Same inert round 100mm documentary substrate',x+.015,20+.015);assert.equal(wafer.length,2);near(B.min.y-wafer[0],DIMENSIONS.dryGap+HEAD_TRAVEL*f);assert.ok(B.min.y>wafer[0]);
 }
 }
 assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('Independent actual transformed triangle clearance over entire bounded shield, stage/chuck and head axes',()=>{
 const A=groupMeshes(m.parts.shield), H=groupMeshes(m.parts.head), C=groupMeshes(m.parts.stage),all0=all.filter(q=>!q.userData.label), excl=(...a)=>all0.filter(o=>!a.flat().includes(o));
 for(let i=0;i<=32;i++){m.displayPose({...REST,shield:i/32,head:1,stage:1,chuck:1});cross(A,excl(A),'shield '+i)} 
 for(let i=0;i<=12;i++){m.displayPose({shield:1,head:0,stage:i/6-1,chuck:i/12});cross(C,excl(C,A),'stage '+i)}
 for(let i=0;i<=12;i++){m.displayPose({shield:1,head:i/12,stage:0,chuck:0});cross(H,excl(H,A),'head '+i)}
 m.displayPose(REST)
});
test('Actual fitted external passive lead endpoint caps and clearance',()=>{
 m.displayPose(REST);const o=by('Same fitted external passive host cable'),g=o.geometry,P=g.attributes.position;
 for(const [q,n,d]of [[[43,114,-258],'Rear passive external lead strain relief',new T.Vector3(0,0,-1)],[[360,235,-81.5],'Host display passive lead strain relief',new T.Vector3(0,0,-1)]]){const C=xyz(...q),ix=[];for(let i=0;i<P.count;i++){const V=new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(V.toArray().every((v,k)=>v===Math.fround(C.getComponent(k))))ix.push(i)}assert.equal(ix.length,1,[q,ix]);assert.ok(Array.from(g.index.array).filter(v=>v===ix[0]).length>=10);const h=section(by(n),C.clone().addScaledVector(d,.02),d.clone().negate());assert.equal(h.length,2,[q,n]);near(h[0].distanceTo(C),0,1e-6)}
 const body=zSection('Separate dark documentary display rear body',360,235),mount=zSection('Host display rear passive connection mount',360,235),relief=zSection('Host display passive lead strain relief',360,235);assert.ok(body.length===2&&mount.length===2&&relief.length===2);near(body.at(-1),mount[0]);near(mount.at(-1),relief[0]);assert.ok(bounds(by('Host display rear passive connection mount')).min.y>bounds(by('Seated upper display mount')).max.y);
 assert.ok(bounds(o).min.y>=-eps);cross([o],all.filter(x=>x!==o&&!x.userData.label&&!['Rear passive external lead strain relief','Host display passive lead strain relief'].includes(x.name)),'passive exterior cable');
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.max(2,Math.ceil(lo[1]+1));y<=Math.min(h-2,Math.floor(hi[1]-1));y+=2)for(let x=Math.max(2,Math.ceil(lo[0]+1));x<=Math.min(w-2,Math.floor(hi[0]-1));x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.near=c.near;ray.far=c.far;ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Exact source label planes fully backed and current whole-model named view ink-region source reciprocal rays',()=>{
 const names=['Fitted flat ivory identity panel','Fitted flat ivory identity panel','Continuous front ivory cabinet skin','Same inert round 100mm documentary substrate','Same fitted upper rectangular Jandel mounting housing','Seated right side black data and control panel','Seated right side black data and control panel','Rear seated blind service panel','Rear seated blind service panel','Recessed inert documentary dark display','Recessed inert documentary dark display','Recessed inert documentary dark display'];
 const chosen=['front','front','front','chuck','head','controls','controls','rearPorts','rearPorts','host','host','host'];let n=0;
 for(const p of [REST,open,shift,back]){
  m.displayPose(p);for(let i=0;i<m.labels.length;i++){
   const l=m.labels[i],spec=l.userData.label,normal=new T.Vector3(0,0,1).transformDirection(l.matrixWorld);for(const x of [-.38,-.19,0,.19,.38])for(const y of [-.38,-.19,0,.19,.38]){
    const q=l.localToWorld(new T.Vector3(x*spec.w,y*spec.h,0)),out=q.clone().addScaledVector(normal,.003),H=pickVisible(new T.Raycaster(out,normal.clone().negate(),0,.006),root);
    if(p.shield===0&&[3,4].includes(i)){ // shield does not intersect the short local backing ray
      assert.equal(H?.object.name,names[i],[p,l.name,x,y]);
    }else assert.equal(H?.object.name,names[i],[p,l.name,x,y]);
    assert.ok(q.distanceTo(H.point)>.000015&&q.distanceTo(H.point)<.00014,[l.name,q.distanceTo(H.point)]);
    if(p.shield!==0||![3,4].includes(i))for(const [w,h]of widths){const c=camera(chosen[i],w,h);const ndc=q.clone().project(c);assert.ok(ndc.toArray().every(z=>Math.abs(z)<1),[l.name,p,w,h]);const ray=new T.Raycaster();ray.near=c.near;ray.far=c.far;ray.setFromCamera(ndc,c);const z=pickVisible(ray,root);assert.equal(z?.object.name,names[i],[l.name,p,w,h,x,y,z?.object.name]);assert.ok(z.distance>=q.distanceTo(ray.ray.origin)-.000012&&z.point.distanceTo(q)<.0015,[l.name,p,w,h,x,y]);n++}
   }
  }
 }
 assert.equal(n,4600);m.displayPose(REST)
});
test('Actual reciprocal source action and passive owner rays across four widths',()=>{
 const cases=[['instrument','Same black shield large continuous upper leaf',REST,'shield'],['shield','Same black shield large continuous upper leaf',open,'shield'],['chuck','Same inert round 100mm documentary substrate',open,null],['chuck','Same chuck raised fitted annular land 75.35',open,'chuck'],['head','Same nominal 25.4mm silver Jandel cylindrical body',open,'head'],['controls','Passive amber side control relief',REST,null],['guide','Fixed longitudinal polished guide shaft 63',open,null],['tips','Same inert nominal needle shaft P1',open,null],['tips','Same inert nominal needle shaft P4',open,null]];
 let n=0;for(const [view,name,p,act]of cases){m.displayPose(p);assert.equal(by(name).userData.action,act);for(const [w,h]of widths){assert.ok(targetPoint(view,name,w,h),[view,name,w,h]);n+=18}}assert.equal(n,648);m.displayPose(REST)
});
test('Current head inspection view is physically inside the open well and excludes occluding right cabinet cheek',()=>{
 const right=by('Continuous raised ivory side cheek 1'),left=by('Continuous raised ivory side cheek -1'),cylinder=by('Same nominal 25.4mm silver Jandel cylindrical body');
 function census(c){const ray=new T.Raycaster(),count=new Map();ray.near=c.near;ray.far=c.far;for(let j=0;j<23;j++)for(let i=0;i<31;i++){ray.setFromCamera(new T.Vector2(2*(i+.5)/31-1,1-2*(j+.5)/23),c);const o=pickVisible(ray,root)?.object;if(o)count.set(o,(count.get(o)||0)+1)}return count}
 for(const p of [open,{...open,head:1},shift,back]){m.displayPose(p);for(const [w,h]of [...widths,[840,656]]){const c=camera('head',w,h),hitmap=census(c);assert.equal(hitmap.get(right)||0,0,[p,w,h]);assert.ok((hitmap.get(cylinder)||0)>10,[p,w,h]);if(w===840)assert.equal(hitmap.get(left)||0,0,[p,w,h]);assert.ok(targetPoint('head',cylinder.name,w,h),[p,w,h])}}
 m.displayPose(open);const old=camera('head',840,656);old.position.set(.125,.222,.168);old.lookAt(new T.Vector3(0,.197,.020));old.updateMatrixWorld(true);assert.ok((census(old).get(right)||0)>0,'prior near clipped right cheek must reproduce visible source obstruction');m.displayPose(REST)
});
test('Current tip inspection viewport starts above the same specimen plane and all four exposed needle shafts remain selectable',()=>{
 const sample=by('Same inert round 100mm documentary substrate');
 function originMinimum(c){let min=Infinity;for(const x of [-1,0,1])for(const y of [-1,0,1]){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(x,y),c);min=Math.min(min,r.ray.origin.y)}return min}
 for(const p of [open,{...open,head:1}]){m.displayPose(p);for(const [w,h]of [...widths,[840,656]]){const c=camera('tips',w,h);assert.ok(originMinimum(c)>bounds(sample).max.y,[p,w,h,originMinimum(c),bounds(sample).max.y]);for(let i=1;i<=4;i++){const solid=by('Same inert nominal needle shaft P'+i),s0=new T.Vector3((i-2.5)*.001,.1701+.007*p.head,.020).project(c),px=(s0.x+1)*w/2,py=(1-s0.y)*h/2;for(const rounded of [false,true])for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const x=(rounded?Math.round(px):px)+dx,y=(rounded?Math.round(py):py)+dy;const a=new T.Raycaster();a.near=c.near;a.far=c.far;a.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);assert.equal(pickVisible(a,root)?.object,solid,[p,w,h,i,x,y]);}const q=new T.Vector3((i-2.5)*.001,.1697+.007*p.head,.020).project(c),ray=new T.Raycaster();ray.near=c.near;ray.far=c.far;ray.setFromCamera(q,c);assert.equal(pickVisible(ray,root)?.object.name,'Same inert pointed needle tip P'+i,[p,w,h,i]);}const lower=new T.Raycaster();lower.near=c.near;lower.far=c.far;lower.setFromCamera(new T.Vector2(0,-.75),c);assert.equal(pickVisible(lower,root)?.object,sample,[p,w,h,'same actual exposed lower wafer'])}}
 m.displayPose(open);const old=camera('tips',840,656);old.position.set(.012,.170,.041);old.lookAt(new T.Vector3(0,.1735,.020));old.updateMatrixWorld(true);assert.ok(originMinimum(old)<bounds(sample).max.y,'old camera must reproduce the near specimen clipping');m.displayPose(REST)
});
test('Finite documentary dry actions, shield gates and original view separation',()=>{
 assert.deepEqual(transition(REST,'shield'),open);for(const n of ['head','chuck','stage-minus','stage-plus'])assert.equal(transition(REST,n),null);
 assert.deepEqual(transition(open,'head'),{...open,head:1});assert.deepEqual(transition(open,'chuck'),{...open,chuck:1});assert.deepEqual(transition(open,'stage-minus'),{...open,stage:-1});assert.deepEqual(transition(open,'stage-plus'),{...open,stage:1});assert.equal(transition({...open,stage:1},'stage-plus'),null);assert.equal(transition({...open,stage:-1},'stage-minus'),null);assert.equal(transition(open,'measure'),null);
 for(const p of [{},{...REST,head:1.2},{...REST,shield:NaN},{...REST,stage:'0'},{...REST,chuck:Infinity},{...REST,voltage:1}])assert.throws(()=>m.displayPose(p));assert.equal(availableView('tips','direct',REST),false);assert.equal(availableView('tips','physical',REST),true)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','resmap-doc-root',p),s=make('SECTION','resmap-doc-section',r),f=make('DIV','resmap-doc-frame',s),cv=make('CANVAS','resmap-doc-canvas',f),label=make('DIV','resmap-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',shield:'BUTTON',head:'BUTTON','stage-minus':'BUTTON','stage-plus':'BUTTON',chuck:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'resmap-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','resmap-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.shield));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.shield,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.shield.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.shield.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-06/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-06/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-06/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original four-point sheet-resistance simulation'));assert.ok(old.includes('/simulations/equipment/05-06/review/'));assert.ok(old.includes('Sheet resistance and correction'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});


// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=open){
 const source=readFileSync('src/lib/equipment/05-06/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transform:model.parts.stage.matrixWorld.elements.slice()});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical());
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['stage-minus',1050,'stage'],['head',1250,'head'],['shield',1650,'shield'],['chuck',1050,'chuck']]){
  const initial=action==='stage-minus'?{...open,stage:1}:action==='shield'?REST:open, next=transition(initial,action);
  const a=motionHarness(initial);a.command(action);assert.equal(a.state().motion.start,100);
  const first=100+duration+400;a.raf(first);assert.deepEqual(a.frames[0].pose,initial);assert.equal(a.state().motion.elapsed,0);
  for(let j=1;j<=4;j++){a.raf(first+j*duration*3);assert.deepEqual(a.frames[j].canonical,initial);const t=j/4,k=t*t*(3-2*t);near(a.frames[j].pose[axis],initial[axis]+(next[axis]-initial[axis])*k,1e-12);if(j<4){assert.ok(a.state().motion);assert.equal(a.state().motion.elapsed,j*duration/4)}}
  assert.equal(a.frames.filter(f=>f.moving&&f.pose[axis]!==initial[axis]&&f.pose[axis]!==next[axis]).length,3);
  assert.deepEqual(a.state().pose,next);assert.equal(a.state().motion,null);assert.equal(a.queue.length,0);
  if(axis==='stage')assert.equal(new Set(a.frames.slice(0,5).map(f=>JSON.stringify(f.transform))).size,5);
  const b=motionHarness(initial);b.command(action);b.raf(110);for(let j=1;j<=10;j++)b.raf(110+j*duration/10);
  assert.equal(b.state().motion,null);assert.deepEqual(b.state().pose,next);assert.equal(b.frames.filter(f=>f.moving).length,11);
 }
});
test('Exact source presentation clock never advances on failed, noncurrent, hidden or lost frames and stale queued RAF cannot advance a new command',()=>{
 const initial={...open,stage:1};
 for(const condition of [{drawOK:false},{hidden:true},{lost:true},{owner:false},{generation:1}]){
  const a=motionHarness(initial);a.command('stage-minus');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.stage<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('stage-minus');a.raf(2000);a.cancel();a.command('stage-minus');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('stage-minus');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('stage-minus');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('stage-minus');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,787.5);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.stage===0).length,0);
 const e=motionHarness(initial);e.command('stage-minus');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});
