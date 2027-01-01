import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,ANGLES,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-04/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-04/source-geometry.mjs';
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


test('Exact immutable legacy direct/history raw and original embedded image ownership',async()=>{
 const d=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),h=gunzipSync(z);assert.equal(d.length,PINS.direct.bytes);assert.equal(sha(d),PINS.direct.sha);assert.equal(z.length,PINS.history.bytes);assert.equal(sha(z),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,36);assert.equal(H.length,68);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),6662);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),10614);
 assert.deepEqual(s.images.map(q=>[q.asset,q.width,q.height,q.bytes.length,q.sha256]),[['direct',640,86,5033,'8fa36182af824802704397b6e6a458b38cb68c8cf97d902b1d0bd8c9f0040037'],['direct',640,86,4904,'9b6f28128ea34d19bad37a08ce9053117ec879bde38473cb27362b83c1ac5725'],['history',640,86,7468,'b615430aee6c59e17b1b1c2c9698e7088c1d0e6e8719313d9f368fccdaf4f8e1']]);
 assert.equal(D.filter(q=>q.material.sourceImage===0).length,1);assert.equal(D.filter(q=>q.material.sourceImage===1).length,0);assert.equal(H.filter(q=>q.material.sourceImage===2).length,1);assert.deepEqual(H.find(q=>q.material.sourceImage===2).path,[24]);near(bounds(s.direct).min.y,0);near(bounds(s.history).min.y,.89);
});
test('Exact finite authored source mesh roster, metric grounded envelope and nominal dry ownership',()=>{
 m.displayPose(REST);assert.equal(all.length,178);assert.equal(m.labels.length,16);assert.equal(new Set(all.map(o=>o.name)).size,all.length);
 let t=0;for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner),o.name);const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite),o.name);t+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count));if(o.userData.action)assert.ok(ACTIONS.includes(o.userData.action)&&o.userData.owner==='index',o.name)}
 assert.equal(t,25084);for(const source of ANGLES)for(const detector of ANGLES){m.displayPose({source,detector});const b=bounds(root);for(const [i,w]of [[0,DIMENSIONS.width],[1,DIMENSIONS.height],[2,DIMENSIONS.depth]])near(b.max.getComponent(i)-b.min.getComponent(i),w);near(b.min.y,0);}
 m.displayPose(REST)
});
test('Actual matched immutable original and authored whole source views preserve true metric scale, all widths',async()=>{
 const s=await loadSources();for(const p of [REST,{source:90,detector:90},{source:65,detector:75}]){m.displayPose(p);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v]);}}
 for(const [w,h]of [[253,458],[1268,688]])for(const v of Object.keys(VIEWS)){const A=viewPlan(v,w,h,'physical'),B=viewPlan(v,w,h,'history');assert.deepEqual([A.left,A.right,A.top,A.bottom,A.near,A.far],[B.left,B.right,B.top,B.bottom,B.near,B.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(B[k][i]-A[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}m.displayPose(REST)
});
test('Actual grounded feet, through carry-slot apertures and physical support seats',()=>{
 m.displayPose(REST);const D='One continuous cast deck with two real open carry slots';
 for(const x of [-211,211])for(const z of [-127,127]){seatY('Grounded black cylindrical foot '+x+' '+z,'Seated foot metal upper washer '+x+' '+z,x+1,z,26);seatY('Seated foot metal upper washer '+x+' '+z,D,x+1,z,30);}
 for(const x of [-209,209])for(const dx of [-10,0,10])for(const z of [-35,0,35])assert.equal(ySection(D,x+dx+.09,z+.1).length,0);
 for(const x of [-209,209])for(const dx of [-21,21])for(const z of [-35,0,35]){const a=ySection(D,x+dx,z);assert.equal(a.length,2);near(a[0],.048);near(a[1],.030)}
 for(const x of [-170,-75,0,75,170])seatY(D,'Source-visible rounded silver structural upright',x,-82,48);
 for(const x of [70,90,110,130])seatY('Seated rounded rear service shell','Passive top rear raised bridge body',x,-121,282);
 overlapY('Front right passive leveling lug',D,177,143,1.2);
 // Actual formerly separated rear finish plate is positively seated behind
 // its unchanged rear-facing surface, and all eight real index reliefs are
 // physically seated rather than floating on the rounded upright.
 for(const x of [-165,-45,45,165])for(const y of [85,165,245]){const A=zSection('Seated rounded rear service shell',x,y),B=zSection('Separate inset rear finish panel',x,y);assert.ok(A.length===2&&B.length===2);near(A.at(-1),-.145);near(B.at(-1),-.150);assert.ok(Math.min(A[0],B[0])-Math.max(A.at(-1),B.at(-1))>.00049);}
 for(const own of ['Left source','Right detector'])for(const a of ANGLES){const o=by(own+' nominal index engraved mark '+a),v=o.getWorldPosition(new T.Vector3()),A=section(o,v.clone().add(new T.Vector3(0,0,.2)),new T.Vector3(0,0,-1)),B=section(by('Source-visible rounded silver structural upright'),v.clone().add(new T.Vector3(0,0,.2)),new T.Vector3(0,0,-1));assert.ok(A.length===2&&B.length===2);assert.ok(Math.min(A[0].z,B[0].z)-Math.max(A.at(-1).z,B.at(-1).z)>.00019);}
 // A broad-phase graph supplements actual indexed seats; it does not prove
 // solid contact by itself. Reject any isolated nonlabel physical family.
 for(const a of ANGLES){m.displayPose({source:a,detector:a});const physical=all.filter(o=>!o.userData.label),bb=physical.map(o=>bounds(o)),rest=new Set(physical.map((_,i)=>i)),queue=[0];rest.delete(0);for(let i=0;i<queue.length;i++)for(const j of rest)if(bb[queue[i]].clone().expandByScalar(1e-7).intersectsBox(bb[j])){rest.delete(j);queue.push(j)}assert.deepEqual([...rest].map(i=>physical[i].name),[]);}m.displayPose(REST);
 cross([by('Front right passive leveling lug'),by('Front right passive leveling screw collar'),by('Front right stationary leveling screw shaft')],[by('Grounded black cylindrical foot 211 127'),by('Seated foot metal upper washer 211 127')],'separate real front foot and passive leveling lug');
});
test('Actual keyed sample chuck through bores, notch, support, retained pins and same specimen',()=>{
 m.displayPose(REST);const D='One continuous cast deck with two real open carry slots',lower='Chuck stationary dark lower support',socket='Chuck lower silver socket deck with four true docking bores',carrier='Chuck fitted lower carrier',back='Standard solid lower chuck backing plate',plate='Standard reflection chuck upper D plate with keyed edge relief and actual screw bores';
 seatY(D,lower,0,37,48);seatY(lower,socket,0,37,55);seatY(socket,carrier,0,37,66);seatY(carrier,back,0,37,73);seatY(back,plate,0,37,79);
 for(const x of [-36,36])for(const z of [-28,28]){const pin=by('Retained standard chuck docking pin '+x+' '+z),b=by(socket);assert.equal(ySection(socket,x+.03,z+37+.03).length,0);for(let k=0;k<32;k++){const a=k*Math.PI/16+.017,origin=xyz(x,61,z+37),dir=new T.Vector3(Math.cos(a),0,Math.sin(a));const pp=section(pin,origin,dir),ss=section(b,origin,dir);assert.ok(pp.length>=1&&ss.length>=2,[x,z,k]);assert.ok(ss[0].distanceTo(origin)-pp[0].distanceTo(origin)>.00020)}overlapY(pin.name,carrier,x+.2,z+37,1.8)}
 for(const [x,z]of [[-57,-24],[57,-24],[-57,17],[57,17],[-45,44],[45,44],[0,-35]]){assert.equal(ySection(plate,x+.02,z+37+.02).length,0);const a=ySection(back,x+.02,z+37+.02);assert.equal(a.length,2);near(a[0],.079)}
 for(const z of [92,98,105]){assert.equal(ySection(plate,.3,z).length,0);const a=ySection(back,.3,z);assert.equal(a.length,2);near(a[0],.079)}
 for(const x of [-25,0,25])for(const z of [12,37,62])seatY(plate,'Seated inert unmarked circular specimen',x,z,87);
 near(bounds(m.parts.sample).max.x-bounds(m.parts.sample).min.x,DIMENSIONS.couponDiameter);
});
test('Each actual retained sector guide and moving shoe continuous source contact across all dry angular positions',()=>{
 const ids=all.map(o=>o.uuid);const axis0=xyz(0,89,37),samplePosition=m.parts.sample.getWorldPosition(new T.Vector3());
 for(let k=0;k<=50;k++){const a=65+.5*k;for(const own of ['source','detector']){const other=own==='source'?'detector':'source';m.displayPose({[own]:a,[other]:REST[other]});const q=m.armParts.find(x=>x.own===own),title=own==='source'?'Left source':'Right detector',guide=by(title+' continuous concealed retained sector guide'),shoe=by(title+' seated retained rear slide shoe'),front=by(title+' solid charcoal external rotating sector plate');
 near(q.arm.getWorldPosition(new T.Vector3()).distanceTo(axis0),0,1e-12);near(q.arm.rotation.z,q.sign*(90-a)*Math.PI/180,1e-12);near(m.parts[other].rotation.z,-q.sign*(90-REST[other])*Math.PI/180,1e-12);
 for(const dx of [-4,0,4])for(const dy of [-4,0,4]){const pos=q.g.localToWorld(xyz(143+dx,72+dy,300)),dir=new T.Vector3(0,0,-1),G=section(guide,pos,dir),S=section(shoe,pos,dir),F=section(front,pos,dir);assert.ok(G.length>=2&&S.length>=2&&F.length>=2,[own,a,dx,dy,G,S,F]);near(G[0].z,S.at(-1).z);near(S[0].z,F.at(-1).z)}
 near(m.parts.sample.getWorldPosition(new T.Vector3()).distanceTo(samplePosition),0,1e-12)
 }}assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('Actual mounted optical housings, concentric glass shoulder and true inert lens apertures',()=>{
 for(const a of ANGLES){m.displayPose({source:a,detector:a});for(const q of m.armParts){const title=q.own==='source'?'Left source':'Right detector',flange=by(title+' sealed nose seating flange'),nose=by(title+' machined visible optical nose ring'),inner=by(title+' dark inner optic aperture rim'),glass=by(title+' recessed inert optical glass'),shoulder=by(title+' internal optical glass axial seating shoulder'),housing=by(title+' sealed rounded silver optical housing');
 const forward=new T.Vector3(1,0,0).transformDirection(q.g.matrixWorld);
 for(let k=0;k<16;k++){const a=k*Math.PI/8+.017,y=7.8*Math.cos(a),z=7.8*Math.sin(a),P=q.g.localToWorld(xyz(0,y,z)),G=section(glass,P,forward),S=section(shoulder,P,forward);assert.ok(G.length>=2&&S.length>=2,[title,k]);near(G.at(-1).distanceTo(P),S[0].distanceTo(P));
 const Q=q.g.localToWorld(xyz(0,14*Math.cos(a),14*Math.sin(a))),F=section(flange,Q,forward),N=section(nose,Q,forward),H=section(housing,Q,forward);assert.ok(F.length>=2&&N.length>=2&&H.length>=2,[title,k]);near(N.at(-1).distanceTo(Q),F[0].distanceTo(Q));near(F.at(-1).distanceTo(Q),H[0].distanceTo(Q));
 const I=q.g.localToWorld(xyz(0,0,0));assert.equal(section(nose,I,forward).length,0);assert.equal(section(inner,I,forward).length,0);assert.equal(section(shoulder,I,forward).length,0);const ray=new T.Raycaster(q.g.localToWorld(xyz(78.5,0,0)),forward);assert.equal(pickVisible(ray,root)?.object,glass);
 }
 // The rotated world AABBs overlap despite the intended shared local
 // plane; measure every actual authored vertex in the common local frame.
 const interval=o=>{const P=o.geometry.attributes.position,X=[];for(let i=0;i<P.count;i++)X.push(q.g.worldToLocal(new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld)).x);return [Math.min(...X),Math.max(...X)]},G=interval(glass),S=interval(shoulder);
 near(G[1],.0845,1e-9);near(S[0],.0845,1e-9);assert.ok(G[1]<=S[0]+1e-11,'no positive glass/shoulder solid overlap in exact common local axial plane');
 }}m.displayPose(REST)
});
test('Actual indexed source arm clearance against stationary fixture and other source, no stage intersection on nominal sweep',()=>{
 const fixed=all.filter(o=>!o.userData.label&&!m.armParts.some(a=>groupMeshes(a.arm).includes(o))&&!m.armParts.some(a=>groupMeshes(a.fixed).includes(o)));
 for(const q of m.armParts){const moving=groupMeshes(q.arm),other=m.armParts.find(a=>a!==q);for(let k=0;k<=50;k++){const a=65+.5*k;m.displayPose({[q.own]:a,[other.own]:90});cross(moving,fixed,['stationary documentary clearance',q.own,a]);cross(moving,groupMeshes(other.arm),['independent source clearance',q.own,a]);}}
 m.displayPose(REST)
});
test('Sixteen authored physical source labels attached to actual backing surface',()=>{
 const map={'Front base documentary legacy identity':'One continuous cast deck with two real open carry slots','Front base passive fixture caption':'One continuous cast deck with two real open carry slots','Central column documentary identity':'Central vertical front passive aluminum cover','Passive power switch printed legend':'Source-visible rounded silver structural upright','Rear legacy instrument identity':'Separate inset rear finish panel','Rear passive identity HOST':'Rear passive inset utility panel','Rear passive identity POWER':'Rear passive inset utility panel','Rear passive identity SERVICE':'Rear passive inset utility panel'};
 for(const own of ['Left source','Right detector'])for(const deg of ANGLES)map[own+' nominal dry index '+deg]='Source-visible rounded silver structural upright';
 m.displayPose(REST);for(const l of m.labels){const spec=l.userData.label,M=l.matrixWorld,owner=by(map[l.name]);for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){const q=new T.Vector3(spec.w*dx,spec.h*dy,0).applyMatrix4(M),n=new T.Vector3(0,0,1).transformDirection(M),h=section(owner,q,n.clone().negate());assert.ok(h.length,[l.name,q.toArray()]);near(h[0].distanceTo(q),.00015,.000015)}}
});
test('Exact two independent nominal dry index actions and invalid pose guard',()=>{
 assert.deepEqual(transition(REST,'source'),{source:75,detector:70});assert.deepEqual(transition(REST,'detector'),{source:70,detector:75});assert.deepEqual(transition({source:90,detector:65},'source'),{source:65,detector:65});assert.equal(transition(REST,'measure'),null);
 for(const p of [{},{...REST,source:91},{...REST,source:NaN},{...REST,detector:'70'},{...REST,detector:Infinity},{...REST,laser:1}])assert.throws(()=>m.displayPose(p));
 assert.equal(poseValid({source:67,detector:71},true),false);assert.equal(poseValid({source:67,detector:71},false),true);assert.equal(availableView('chuck','direct',REST),false);assert.equal(availableView('chuck','physical',REST),true);
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Actual source reciprocal named-owner targets at four normal viewport widths',()=>{
 const cases=[['source','Left source observed dark knurled index grip',REST,'source'],['detector','Right detector observed dark knurled index grip',REST,'detector'],['chuck','Seated inert unmarked circular specimen',REST,null],['chuck','Standard reflection chuck upper D plate with keyed edge relief and actual screw bores',REST,null],['source','Left source sealed rounded silver optical housing',REST,null],['detector','Right detector sealed rounded silver optical housing',REST,null],['base','One continuous cast deck with two real open carry slots',REST,null]];
 let n=0;for(const [view,name,p,act]of cases){m.displayPose(p);assert.equal(by(name).userData.action,act);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(view,name,w,h),[view,name,w,h]);n+=18}}assert.equal(n,504);m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','ase-doc-root',p),s=make('SECTION','ase-doc-section',r),f=make('DIV','ase-doc-frame',s),cv=make('CANVAS','ase-doc-canvas',f),label=make('DIV','ase-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',source:'BUTTON',detector:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'ase-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','ase-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.source));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.source,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.source.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.source.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-04/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-04/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-04/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original spectroscopic ellipsometry simulation'));assert.ok(old.includes('/simulations/equipment/05-04/review/'));assert.ok(old.includes('How the fit works'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
