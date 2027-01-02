import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,DURATIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-08/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-08/source-geometry.mjs';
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



const HIGH={lift:1};
const SHAFT='Same moving linear guide shaft',SLEEVE='Actual fixed linear lift hollow sleeve',COUPON='Same inert teaching-size sample coupon',STAGE='Same moving bright flat sample plate',NEEDLE='Fixed sealed dry distal needle depiction';
test('Exact original direct and gzip historical byte custody; actual original geometry without embedded maps',async()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),h=gunzipSync(b);
 assert.equal(a.length,PINS.direct.bytes);assert.equal(sha(a),PINS.direct.sha);assert.equal(b.length,PINS.history.bytes);assert.equal(sha(b),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,125);assert.equal(H.length,152);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),10644);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),14972);assert.equal(s.images.length,0);
 const A=bounds(s.direct),B=bounds(s.history);for(let i=0;i<3;i++){near(B.min.getComponent(i)-A.min.getComponent(i),HISTORY_CAMERA_OFFSET[i],1e-9);near(B.max.getComponent(i)-A.max.getComponent(i),HISTORY_CAMERA_OFFSET[i],1e-9)}
});
test('Exact actual finite typed meshes, owner families, single connected ground-supported assembly and nominal footprint',()=>{
 m.displayPose(REST);assert.equal(all.length,258);assert.equal(new Set(all.map(o=>o.name)).size,all.length);assert.equal(m.labels.length,6);let n=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner),o.name);assert.ok(o.userData.action===null||ACTIONS.includes(o.userData.action));const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite),o.name);n+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count))}
 assert.equal(n,19100);const r=bounds(by('True graphite continuous top deck')),q=bounds(root);near(r.max.x-r.min.x,DIMENSIONS.width);near(r.max.z-r.min.z,DIMENSIONS.depth);near(q.min.y,0);near(q.max.y,DIMENSIONS.height);assert.ok(q.min.z<r.min.z&&q.max.z>r.max.z); // exterior fittings not footprint
 for(const p of [REST,{lift:.5},HIGH]){
  m.displayPose(p);const rows=all.filter(o=>!o.userData.label),b=rows.map(o=>bounds(o)),remaining=new Set(rows.map((_,i)=>i)),ids=[0];remaining.delete(0);for(let i=0;i<ids.length;i++)for(const j of remaining)if(b[ids[i]].clone().expandByScalar(.00005).intersectsBox(b[j])){remaining.delete(j);ids.push(j)}assert.equal(remaining.size,0,[p,[...remaining].map(i=>rows[i].name)]);
 }
 m.displayPose(REST);
});
test('Four actual nominal source matched whole cameras; all indexed vertices, only immutable historical frame offset',async()=>{
 const s=await loadSources();for(const p of [REST,{lift:.5},HIGH]){m.displayPose(p);for(const [w,h] of [[253,458],[323,458],[701,458],[1268,688]])for(const [o,a] of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v])}}
 for(const v of Object.keys(VIEWS)){const a=viewPlan(v,253,458,'physical'),b=viewPlan(v,253,458,'history');assert.deepEqual([a.left,a.right,a.top,a.bottom,a.near,a.far],[b.left,b.right,b.top,b.bottom,b.near,b.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(b[k][i]-a[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}
 m.displayPose(REST);
});
test('Grounded feet and true stationary chassis/column/beam seats, indexed rear apertures',()=>{
 const B='Grounded graphite lower plinth',DECK='True graphite continuous top deck';
 for(const x of [-238,238])for(const z of [-150,150]){const f='Grounded rubber support foot '+x+' '+z,u='Foot steel axial shoulder '+x+' '+z;seatY(f,u,x+.19,z+.137,12);seatY(u,B,x+.19,z+.137,16)}
 for(const sign of [-1,1]){seatY(DECK,'Stationary upright dark continuous structure '+sign,sign*245,-78,61);const o=xyz(sign*1000,393.127,-62.213),d=new T.Vector3(-sign,0,0),C=section(by('Stationary upright dark continuous structure '+sign),o,d),A=section(by('Stationary beam-to-column dark axial support '+sign),o,d),M=section(by('Actual fixed full-width rear optical beam'),o,d);assert.equal(C.length,2);assert.equal(A.length,2);assert.equal(M.length,2);near(C.at(-1).x,A[0].x);near(A.at(-1).x,M[0].x)}
 for(let j=0;j<18;j++){const x=-182+j*9;assert.equal(zSection('Actual perforated recessed rear cover',x+.19,38.137).length,0);const z=zSection('Actual perforated recessed rear cover',x+3.2,38.137);assert.equal(z.length,2);assert.ok(z[0]>z[1])}
 for(const sign of [-1,1])for(let j=0;j<7;j++){const x=sign*235;assert.equal(zSection('Rear actual louver slot cover '+sign,x+.19,451-12+j*4+.13).length,0)}
});
test('Actual source complete rear corner return closes every lateral through-gap, with exact finite butt seats and original gap negative',()=>{
 const closures=[by('Concealed folded rear corner closure -274.5'),by('Concealed folded rear corner closure 274.5')];
 for(const sign of [-1,1])for(const y of [24,38,51])for(const x of [271.8,272.1,272.5]){
  const A=zSection('Fixed base side return '+sign*274.5,sign*x,y+.137),B=zSection('Concealed folded rear corner closure '+sign*274.5,sign*x,y+.137),C=zSection('Actual perforated recessed rear cover',sign*x,y+.137);
  assert.equal(A.length,2);assert.equal(B.length,2);assert.equal(C.length,2);near(A[1],B[0]);near(B[1],C[0]);near(B[0],-.1815);near(B[1],-.1835);
 }
 function sourceGap(expect){
  for(const sign of [-1,1])for(const y of [24,38,51])for(const z of [-183.3,-182.8,-182.5,-182,-181.6]){
   const h=pickVisible(new T.Raycaster(xyz(sign*1000,y,z),new T.Vector3(-sign,0,0)),root);
   if(expect)assert.equal(h?.object,closures[sign<0?0:1],[sign,y,z,h?.object.name]);else assert.equal(h,null,[sign,y,z,h?.object.name]);
  }
 }
 sourceGap(true);for(const q of closures)q.visible=false;try{sourceGap(false)}finally{for(const q of closures)q.visible=true}
});
test('Actual opposed camera and illumination concentric seats and true apertures',()=>{
 const O=xyz(1000,327.17,36.23),d=new T.Vector3(-1,0,0);
 const names=['Supported inactive camera housing','Camera fitted metal barrel rear shoulder','Camera fixed black concentric barrel','Camera knurled focus annular collar core','Camera front polished barrel shoulder'];
 let q=names.map(n=>section(by(n),O,d));assert.ok(q.every(v=>v.length===2));for(let i=1;i<q.length;i++)near(q[i-1][0].x,q[i].at(-1).x);
 for(let j=0;j<32;j++){let a=j*Math.PI/16+.019,dir=new T.Vector3(0,Math.cos(a),Math.sin(a));for(const [name,x,r0,r1,face] of [
 ['True camera open inner optical retaining rim',-95,15,21,'Inactive dark seated circular camera lens'],
 ['Opposed actual inactive field retaining ring',135,23,27,'Blue-gray inactive field blank face']]){
 const p=xyz(x,327,36),A=section(by(name),p,dir);assert.equal(A.length,2,[name,j]);near(A[0].distanceTo(p),mm(r0),.00006);near(A[1].distanceTo(p),mm(r1),.00006);
 const C=bounds(by(face));assert.ok(C.min.x>=bounds(by(name)).min.x-1e-8&&C.max.x<=bounds(by(name)).max.x+1e-8);
 }}
});
test('True empty glass barrel bore, fixed capped dry stem, and fixed needle shield attachment',()=>{
 const G='True hollow empty single glass syringe barrel';for(let j=0;j<32;j++){const a=j*Math.PI/16+.017,p=xyz(0,416,36),d=new T.Vector3(Math.cos(a),0,Math.sin(a)),q=section(by(G),p,d);assert.equal(q.length,2);near(q[0].distanceTo(p),.0061,.00003);near(q[1].distanceTo(p),.0073,.00003)}
 for(const r of [6.4,6.7,7.0])for(let j=0;j<8;j++){let a=j*Math.PI/4+.027,x=r*Math.cos(a),z=36+r*Math.sin(a);seatY(G,'Syringe upper exterior retaining collar',x,z,446);seatY('Lower syringe exterior metal retaining collar',G,x,z,390)}
 seatY(NEEDLE,'Fixed capped inert distal stem connector',.137,36.219,374);seatY('Fixed capped inert distal stem connector','Lower syringe dry closed ferrule',.137,36.219,378);
 const Q=bounds(by(NEEDLE));near(Q.min.y,DIMENSIONS.needleTip);
 for(const y of [355,445])for(const x of [38,40]){const P=zSection('Actual clear stationary needle shield pane',x,y);assert.equal(P.length,2);near(P[0],.094);near(P[1],.092)}
});
test('Actual inert manual dosing stem has positive axial butt seats from the closed piston to the fixed upper knob and remains clear inside both bore passages',()=>{
 const stem='Fixed inert plunger stem',piston='Empty syringe upper closed piston face',spindle='Inert fixed manual adjustment spindle',knob='Observed upper manual knurled syringe knob',upper='Syringe upper exterior retaining collar',bridge='Fixed upper manual dosing support bridge';
 for(const x of [-2,-1,0,1,2])for(const z of [34,35,36,37,38]){
  const X=x+.137,Z=z+.219;seatY(piston,stem,X,Z,446);seatY(stem,spindle,X,Z,464);seatY(spindle,knob,X,Z,478);
 }
 for(const [y,name,minGap]of [[448,upper,.00017],[458,bridge,.00040]])for(let j=0;j<32;j++){
  const a=j*Math.PI/16+.019,P=xyz(0,y,36),d=new T.Vector3(Math.cos(a),0,Math.sin(a)),S=section(by(stem),P,d),B=section(by(name),P,d);assert.equal(S.length,1,[y,j]);assert.equal(B.length,2,[y,j]);assert.ok(B[0].distanceTo(P)-S[0].distanceTo(P)>=minGap,[y,j,B,S]);
 }
 const q=bounds(by(stem));near(q.min.y,.446);near(q.max.y,.464);
 for(const r of [4.9,5.0])for(let j=0;j<32;j++){const a=j*Math.PI/16+.023;seatY('Lower syringe dry closed ferrule','Lower syringe exterior metal retaining collar',r*Math.cos(a),36+r*Math.sin(a),386)}
});
test('True fixed axial hollow lift guide, no original sample body replacement; full 33 genuine dry phases',()=>{
 const fixed=by(SLEEVE),shaft=by(SHAFT),cou=by(COUPON),stage=by(STAGE),uid=cou.uuid,st=stage.uuid,M0=cou.matrixWorld.clone(),S0=shaft.matrixWorld.clone();
 for(let k=0;k<=32;k++){
  const p={lift:k/32};m.displayPose(p);assert.equal(cou.uuid,uid);assert.equal(stage.uuid,st);near(cou.matrixWorld.elements[13]-M0.elements[13],DIMENSIONS.stageTravel*p.lift,1e-12);near(shaft.matrixWorld.elements[13]-S0.elements[13],DIMENSIONS.stageTravel*p.lift,1e-12);
  const sb=bounds(shaft),fb=bounds(fixed),minY=Math.max(sb.min.y,fb.min.y),maxY=Math.min(sb.max.y,fb.max.y);assert.ok(maxY-minY>=.0399);
  for(let j=0;j<16;j++){const a=j*Math.PI/8+.017,v=new T.Vector3(Math.cos(a),0,Math.sin(a)),q=new T.Vector3(0,(minY+maxY)/2,.036),F=section(fixed,q,v),S=section(shaft,q,v);assert.equal(F.length,2);assert.equal(S.length,1);assert.ok(F[0].distanceTo(q)-S[0].distanceTo(q)>.00033)}
  const stageMax=bounds(cou).max.y;assert.ok(bounds(by(NEEDLE)).min.y-stageMax>=.0089999);near(stageMax,DIMENSIONS.couponTop+DIMENSIONS.stageTravel*p.lift);
  for(const x of [-19,0,19])for(const z of [27,36,45])seatY(STAGE,COUPON,x+.137,z+.219,277+45*p.lift);
  near(m.parts.knob.rotation.x,1.38*p.lift,1e-12);
 }
 m.displayPose(REST);
});
test('Actual retained stage and manual knob clear fixed source solid surfaces over full dry motion',()=>{
 const A=[...groupMeshes(m.parts.lift),...groupMeshes(m.parts.knob)],B=all.filter(o=>!o.userData.label&&!A.includes(o));
 for(let k=0;k<=32;k++){m.displayPose({lift:k/32});cross(A,B,'dry lift '+k)}
 m.displayPose(REST);
});
test('Six actual source label planar ink envelopes supported by same indexed current faces at both dry states',()=>{
 const targets=['Observed upper silver optical cover -1','Front fixed plinth side return','Front fixed plinth side return','Fixed upper manual dosing support bridge','Fixed stage front rear foundation wall 82.5','Actual perforated recessed rear cover'];
 for(const p of [REST,HIGH]){m.displayPose(p);for(let i=0;i<m.labels.length;i++){const l=m.labels[i],q=l.userData.label,n=new T.Vector3(0,0,1).transformDirection(l.matrixWorld);for(let x=0;x<=20;x++)for(let y=0;y<=10;y++){const v=new T.Vector3(q.w*(x/20-.5),q.h*(y/10-.5),0).applyMatrix4(l.matrixWorld);const hit=pickVisible(new T.Raycaster(v.clone().addScaledVector(n,.012),n.clone().negate(),0,.02),root);assert.equal(hit?.object,by(targets[i]),[p,l.name,x,y,hit?.object.name]);near(hit.point.distanceTo(v),.0002,.000025)}}}
 m.displayPose(REST);
});
test('Finite exact dry state and only supported document control, no process coupling',()=>{
 assert.deepEqual(transition(REST,'lift'),HIGH);assert.deepEqual(transition(HIGH,'lift'),REST);for(const a of ['dose','deposit','camera','light','x','z','start','reset'])assert.equal(transition(REST,a),null);
 for(const p of [{},{lift:-1},{lift:1.1},{lift:NaN},{lift:'0'},{lift:0,extra:0},{lift:Infinity}])assert.throws(()=>m.displayPose(p));assert.equal(availableView('dosing','history'),false);assert.equal(availableView('dosing','physical'),true);
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}

test('Actual first-visible source dry selector, optical and passive specimen owners at four widths',()=>{
 const cases=[['stage','Visible black manual Z lift selector knob',REST,'lift'],['camera','Camera fixed black concentric barrel',REST,null],['light','Blue-gray inactive field blank face',REST,null],['dosing','True hollow empty single glass syringe barrel',REST,null],['specimen',COUPON,HIGH,null]];
 // Clear barrel deliberately pass-through, so choose its physically bound upper collar.
 cases[3][1]='Syringe upper exterior retaining collar';
 let n=0;for(const [v,name,p,action]of cases){m.displayPose(p);assert.equal(by(name).userData.action,action);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(v,name,w,h),[v,name,w,h]);n+=18}}assert.equal(n,360);m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','dsa-doc-root',p),s=make('SECTION','dsa-doc-section',r),f=make('DIV','dsa-doc-frame',s),cv=make('CANVAS','dsa-doc-canvas',f),label=make('DIV','dsa-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',lift:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'dsa-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','dsa-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.lift));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.lift,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.lift.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.lift.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-08/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-08/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-08/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original sessile-drop teaching simulator'));assert.ok(old.includes('/simulations/equipment/05-08/review/'));assert.ok(old.includes('Sessile-drop optics'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});

