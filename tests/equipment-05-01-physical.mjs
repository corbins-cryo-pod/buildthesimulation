import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,MAX_DOOR,STEP,KNOB_SWEEP,REST,ACTIONS,VIEWS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-01/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-01/source-geometry.mjs';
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
test('immutable direct, compressed and expanded historical originals with exact native metric world frames',async()=>{
 const a=readFileSync('public'+PINS.direct.url),h=readFileSync('public'+PINS.history.url),raw=gunzipSync(h);assert.equal(a.length,PINS.direct.bytes);assert.equal(sha(a),PINS.direct.sha);assert.equal(h.length,PINS.history.bytes);assert.equal(sha(h),PINS.history.sha);assert.equal(raw.length,PINS.history.rawBytes);assert.equal(sha(raw),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,24);assert.equal(H.length,37);assert.equal(D.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),5613);assert.equal(H.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),12457);assert.equal(s.images.length,0);assert.ok(D.find(o=>o.name==='stylus_needle'));assert.ok(H.find(o=>o.name==='X_cross_slide'));assert.ok(H.find(o=>o.name==='P2_Y_release__Black_stage_castings'));
 const da=bounds(s.direct),ha=bounds(s.history);near(ha.min.y-da.min.y,.86);near(ha.max.y-da.max.y,.86);near(ha.min.z-da.min.z,-.78);near(ha.max.z-da.max.z,-.78)
});
test('exact detailed authored physical mesh, actual finite triangles and semantic component roster',()=>{
 m.displayPose(REST);assert.equal(all.length,377);assert.equal(m.labels.length,7);assert.equal(new Set(all.map(x=>x.name)).size,all.length);let n=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner));const a=o.geometry.attributes.position,g=o.geometry;assert.ok(a.count>0&&g.attributes.normal.count===a.count&&[...a.array,...g.attributes.normal.array].every(Number.isFinite));n+=(g.index?.count??a.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(k=>k>=0&&k<a.count))}
 assert.equal(n,28046);const solids=all.filter(o=>!o.userData.label).map(o=>[o,bounds(o)]);for(const [o,b]of solids)assert.ok(solids.some(([v,c])=>o!==v&&b.clone().expandByScalar(eps).intersectsBox(c)),o.name);assert.deepEqual(Object.keys(m.parts),['enclosure','door','base','bridge','head','sensor','scan','yslide','xslide','xKnob','yKnob','fixture','specimen','workstation']);
});
test('authored source envelope legacy dimensions, actual open cover height, and scale-consistent whole cameras',async()=>{
 const sides=[by('Tapered ivory acrylic side shell -1'),by('Tapered ivory acrylic side shell 1')],shell=bounds(sides[0]).union(bounds(sides[1]));near(shell.max.x-shell.min.x,DIMENSIONS.width);near(shell.max.z-shell.min.z,DIMENSIONS.depth);near(bounds(root).max.y,DIMENSIONS.height);m.displayPose({...REST,door:1});near(bounds(m.parts.door).max.y,DIMENSIONS.nominalOpenHeight,.0003);
 const s=await loadSources();for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[w,h,a,v]);}
 for(const [w,h]of [[253,458],[1268,688]])for(const v of Object.keys(VIEWS)){const A=viewPlan(v,w,h,'physical'),B=viewPlan(v,w,h,'history');assert.deepEqual([A.left,A.right,A.top,A.bottom,A.near,A.far],[B.left,B.right,B.top,B.bottom,B.near,B.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(B[k][i]-A[k][i],[0,.86,-.78][i],1e-12)}
 m.displayPose(REST)
});
test('actual feet and navy deck, bridge heels, sensor support and seated standard instrument base',()=>{
 m.displayPose(REST);
 for(const x of [-219,219])for(const z of [-172,166]){overlapY('Actual floor seated standard rubber foot '+x+' '+z,'Physically attached lower foot collar '+x+' '+z,x+1,z,1);overlapY('Physically attached lower foot collar '+x+' '+z,'Rounded navy lower main profiler casting',x+1,z,1)}
 seatY('Rounded navy lower main profiler casting','Broad navy upper profiler deck with molded edge',1,0,52);
 for(const x of [-119,119])for(const z of [-63,141])overlapY('Dark central recessed scan-bed support','Central source support screw '+x+' '+z,x,z,.45);
 for(const x of [-214,214]){seatY('Broad navy upper profiler deck with molded edge','Bridge stationary grounded heel plate '+x,x+1,-80,60);overlapY('Bridge stationary grounded heel plate '+x,'Continuous pale structural bridge with open sample throat',x+1,-80,3)}
 seatY('Stationary underside metallic sensor support rail','Observed navy hood-covered measurement head',0,25,292);
 seatY('Visible cream sensor rear housing','Stationary underside metallic sensor support rail',-13,20,280);
 seatY('Small dark sensor lower seated body','Visible cream sensor rear housing',-12,30,262)
});
test('fixed white front corner returns actually close the front/side seams without coincident front faces',()=>{
 m.displayPose(REST);for(const sign of [-1,1])for(const y of [15,70,122]){
  const x=sign*292,r=new T.Raycaster(xyz(x,y,700),new T.Vector3(0,0,-1)),h=pickVisible(r,root);assert.equal(h.object.name,'Tapered ivory acrylic side shell '+sign);near(h.point.z,.273);
  const center=pickVisible(new T.Raycaster(xyz(sign*286,y,700),new T.Vector3(0,0,-1)),root);assert.equal(center.object.name,'Grounded white lower front fascia');near(center.point.z,.273);
 }
});
test('actual roof closure lip and fixed hinge support physically seat while maintaining deliberate moving slots',()=>{
 m.displayPose(REST);for(const [a,b]of [[-202,-113],[-87,87],[113,202]]){
  const x=(a+b)/2;overlapY('Contiguous fixed ivory roof and rear skin 0','Fixed seated roof front closure lip '+a,x,-17.6,.35);
 }
 for(const x of [-100,100])for(const k of [-1,1]){overlapY('Contiguous fixed ivory roof and rear skin 0','Fixed separated hinge roof backing plate '+x+' '+k,x+k*15,-24,1);overlapY('Fixed separated hinge roof backing plate '+x+' '+k,'Fixed hinge leaf grounded cheek '+x+' '+k,x+k*15,-19,3)}
});
test('same actual true metric specimen and standard fixture, seated source contacts and raised source tip clearance',()=>{
 m.displayPose(REST);const s=m.parts.specimen,b=bounds(s);near(b.max.x-b.min.x,.025);near(b.max.z-b.min.z,.025);near(b.max.y-b.min.y,.002);
 for(const x of [-8,0,8])for(const z of [22,30,38])seatY('Observed square dark non-vacuum chuck top',s.name,x,z,194);
 near(bounds(by('Visible supported square manual fixture platform sides')).max.x-bounds(by('Visible supported square manual fixture platform sides')).min.x,DIMENSIONS.manualFixture);
 const tip=by('Nominal radius one micrometre documentary tip cap');for(let i=0;i<3;i++)near(bounds(tip).max.getComponent(i)-bounds(tip).min.getComponent(i),2*DIMENSIONS.nominalTipRadius,1e-10);
 near(tip.getWorldPosition(new T.Vector3()).z,.030,1e-9);near(tip.getWorldPosition(new T.Vector3()).x,.002,1e-9);assert.ok(bounds(tip).min.y-b.max.y>.040)
});
test('actual manual slide guide seats across stationary and swept nested axes, same sample and moving knob identities',()=>{
 const ids=all.map(o=>o.uuid),s0=m.parts.specimen.getWorldPosition(new T.Vector3());
 for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){const x=i/8-1,z=j/8-1;m.displayPose({door:1,x,z});
  const s=m.parts.specimen.getWorldPosition(new T.Vector3());near(s.x,STEP*x,1e-12);near(s.z,.03+STEP*z,1e-12);near(s.y,.195,1e-12);
  near(m.parts.xKnob.rotation.x,KNOB_SWEEP*x,1e-12);near(m.parts.yKnob.rotation.z,KNOB_SWEEP*z,1e-12);
  for(const k of [-58,58])seatY('Longitudinal exposed slide bearing rail '+k,'Longitudinal moving supported bearing shoe '+k,k+1,30+18*z,104);
  for(const k of [17,93])seatY('Transverse guide actual silver bearing rail '+k,'Transverse dry sliding supported bearing shoe '+k,18*x+1,k-25+18*z,134);
  assert.ok(bounds(by('Nominal radius one micrometre documentary tip cap')).min.y-bounds(m.parts.specimen).max.y>.040)
 }
 assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('actual fine adjustment knob shafts remain axially seated at both true moving source mounts',()=>{
 const xSection=(name,y,z)=>section(by(name),xyz(1000,y,z),new T.Vector3(-1,0,0)).map(p=>p.x);
 for(const x of [-1,0,1])for(const z of [-1,0,1]){m.displayPose({door:1,x,z});
  const A=xSection('X fine knob seated mounting flange',119.23,30+18*z),B=xSection('X fine adjustment exposed shaft',119.23,30+18*z),C=xSection('X observed black fine adjustment knob',119.23,30+18*z);
  assert.ok(A.length>=2&&B.length>=2&&C.length>=2);near(A.at(-1),B[0]);near(B.at(-1),C[0]);near(B[0],mm(-94));near(C[0],mm(-106));
  const D=zSection('Y fine knob seated mounting flange',76.23,94),E=zSection('Y fine adjustment exposed shaft',76.23,94),F=zSection('Y observed black fine adjustment knob',76.23,94);
  assert.ok(D.length>=2&&E.length>=2&&F.length>=2);near(D[0],E.at(-1));near(E[0],F.at(-1));near(D[0],mm(129));near(E[0],mm(141));
 }
 m.displayPose(REST)
});
test('actual indexed coarse X lever root has a finite buried source pivot seat through both dry axes',()=>{
 const lever=by('Photographed front coarse X lever silhouette'),mount=by('Coarse X passive lever pivot seat');
 for(const x of [-1,0,1])for(const z of [-1,0,1]){m.displayPose({door:1,x,z});
  const b=bounds(mount),v=lever.geometry.attributes.position,vertices=[];
  for(let i=0;i<v.count;i++){const p=new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(lever.matrixWorld);if(p.z<b.max.z-mm(.5)&&p.x>b.min.x+mm(.5)&&p.x<b.max.x-mm(.5)&&p.y>b.min.y+mm(.5)&&p.y<b.max.y-mm(.5))vertices.push(p)}
  assert.ok(vertices.length>=6,'Actual seated tube ring vertices '+vertices.length);for(const p of vertices){const sec=section(mount,new T.Vector3(p.x,p.y,.8),new T.Vector3(0,0,-1));assert.ok(sec.length>=2&&p.z<sec[0].z-mm(.5)&&p.z>sec.at(-1).z+mm(.5))}
 }
 m.displayPose(REST)
});
test('same dry cover true indexed hinge bore and shared pin clearance at all sampled angles',()=>{
 for(let pose=0;pose<=32;pose++){m.displayPose({...REST,door:pose/32});for(const x of [-100,100]){
  const moving=by('Moving central true-bore hinge sleeve '+x),pin=by('Fixed common hinge pin shaft '+x);near(m.parts.door.rotation.x,-MAX_DOOR*pose/32,1e-12);
  for(const k of [-1,1]){const f=bounds(by('Fixed outer true-bore hinge sleeve '+x+' '+k)),q=bounds(moving);near(k===1?f.min.x-q.max.x:q.min.x-f.max.x,.001)}
  for(let k=0;k<32;k++){const a=k*Math.PI/16+.008,d=new T.Vector3(0,Math.cos(a),Math.sin(a)),o=xyz(x+.23,439,-8),A=section(moving,o,d),B=section(pin,o,d);assert.ok(A.length>=2&&B.length>=1);assert.ok(A[0].distanceTo(o)-B[0].distanceTo(o)>.00020)}
 }}
 m.displayPose(REST)
});
test('actual sampled transformed cover solids and moving hinge leaves clear fixed enclosure/profiler in 129 dry poses',()=>{
 const door=groupMeshes(m.parts.door),shell=groupMeshes(m.parts.enclosure),base=groupMeshes(m.parts.base),ids=door.map(o=>o.uuid);
 for(let i=0;i<=128;i++){m.displayPose({...REST,door:i/128});
  cross(door.filter(o=>o.userData.owner!=='hinge'),[...shell.filter(o=>o.userData.owner!=='hinge'),...base],['cover',i]);
  cross(door.filter(o=>o.userData.owner==='hinge'),shell.filter(o=>o.userData.owner!=='hinge'),['hinges',i]);
 }
 assert.deepEqual(door.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('actual sampled transformed nested slide meshes remain free of their fixed guide volumes at 81 dry configurations',()=>{
 const a=groupMeshes(m.parts.xslide),b=groupMeshes(m.parts.yslide).filter(o=>!a.includes(o)),c=groupMeshes(m.parts.scan).filter(o=>!a.includes(o)&&!b.includes(o)),d=groupMeshes(m.parts.base).filter(o=>!a.includes(o)&&!b.includes(o)&&!c.includes(o));
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const x=i/4-1,z=j/4-1;m.displayPose({door:1,x,z});cross(a,[...b,...c,...d],['Xslide',i,j]);cross(b,[...c,...d],['Zslide',i,j])}m.displayPose(REST)
});
test('actual grounded keyboard and external emergency-control accessory remain physically separate',()=>{
 m.displayPose(REST);const keyboard=all.filter(o=>o.name.startsWith('Keyboard ')),safety=all.filter(o=>o.userData.owner==='safety');
 assert.ok(keyboard.length>45&&safety.length===5);const a=keyboard.map(bounds),b=safety.map(bounds);
 assert.ok(Math.min(...b.map(q=>q.min.z))-Math.max(...a.map(q=>q.max.z))>=mm(2)-eps);
 near(bounds(by('Keyboard supported lower inert case')).min.y,0);near(bounds(by('External safety box independent seated pale housing')).min.y,0);
 // Indexed sections on actual source geometry at the closest former collision site.
 const K=zSection('Keyboard supported lower inert case',-378,7.6),S=zSection('External safety box independent seated pale housing',-378,7.6);
 assert.ok(K.length>=2&&S.length>=2);assert.ok(S.at(-1)-K[0]>=mm(2)-eps);
 cross(keyboard,safety,'exact current accessory solids');
});
test('passive external workstation actual keyboard, monitor, safety button, labels and base seats',()=>{
 m.displayPose(REST);seatY('Monitor floor grounded dark stand base','Monitor stationary upright seated stand',-537,-74,20);
 for(let j=0;j<4;j++)for(let i=0;i<14;i++){if(j===3&&i>=4&&i<=9)continue;seatY('Keyboard supported lower inert case','Keyboard seated inert key '+j+' '+i,-687+23*i,114+24*j,15)}seatY('Keyboard supported lower inert case','Keyboard seated inert space bar',-537,186,15);
 const a=zSection('External EMO inactive yellow bezel',-343,84),b=zSection('External EMO inactive red cap',-343,84);near(a[0],b.at(-1));
 const supports={'Documentary DektakXT lower fascia identity':'Grounded white lower front fascia','Documentary Bruker lower fascia identity':'Grounded white lower front fascia','Documentary instrument-base identity':'Rounded navy lower main profiler casting','Observed hood maker identity':'Observed navy hood-covered measurement head','Documentary caution on manual stage':'Upper dark transverse stage casting','Monitor documentary inactive identity':'Monitor blank unpowered glass insert','Power supply documentary inactive label':'Separate grounded passive black power-supply case'};
 for(const l of m.labels){const spec=l.userData.label,M=l.matrixWorld,owner=by(supports[l.name]);assert.ok(owner);for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){const p=new T.Vector3(spec.w*dx,spec.h*dy,0).applyMatrix4(M),normal=new T.Vector3(0,0,1).transformDirection(M),r=section(owner,p,normal.clone().negate());assert.ok(r.length,[l.name,p.toArray()]);near(r[0].distanceTo(p),.00015,.000015)}}
});
test('finite dry pose domain and no invented control transition or stage motion with cover closed',()=>{
 assert.deepEqual(transition(REST,'door'),{door:1,x:0,z:0});assert.equal(transition(REST,'x-plus'),null);assert.equal(transition(REST,'z-minus'),null);assert.equal(transition(REST,'power'),null);assert.deepEqual(transition({door:1,x:0,z:0},'x-minus'),{door:1,x:-1,z:0});assert.deepEqual(transition({door:1,x:-1,z:0},'z-plus'),{door:1,x:-1,z:1});assert.equal(transition({door:1,x:1,z:0},'x-plus'),null);assert.equal(transition({door:1,x:0,z:-1},'z-minus'),null);
 for(const bad of [{door:-1,x:0,z:0},{door:NaN,x:0,z:0},{door:1,x:1.1,z:0},{door:0,x:0,z:0,invent:1},{door:1,x:0,z:Infinity},{door:0,x:0,z:'0'}])assert.throws(()=>m.displayPose(bad));assert.throws(()=>transition({door:.2,x:0,z:0},'door'));
 assert.equal(availableView('stage','physical',REST),false);assert.equal(availableView('tip','physical',{...REST,door:1}),true);assert.equal(availableView('stage','direct',REST),false);assert.equal(availableView('overview','history',REST),true);
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){
 const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,p=[];
 for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);p.push([(v.x+1)*w/2,(1-v.y)*h/2])}
 const min=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1]))],max=[Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];const pts=[[(min[0]+max[0])/2,(min[1]+max[1])/2]];
 for(let y=Math.ceil(min[1]+1);y<=Math.floor(max[1]-1);y+=1)for(let x=Math.ceil(min[0]+1);x<=Math.floor(max[0]-1);x+=1)pts.push([x,y]);
 const f=(x,y)=>{const r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(r,root)?.object};
 for(const [x,y]of pts){if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(f((k?Math.round(x):x)+i,(k?Math.round(y):y)+j)!==o)ok=false;if(ok)return {x,y}}
 return null
}
test('native-style source actual reciprocal owner rays in all four ordinary CSS viewport sizes',()=>{
 const targets=[['enclosure','Observed smoked acrylic upper sloped pane',0,'door'],['controls','External EMO inactive red cap',0,null],['stage','Same inert flat 25 mm documentary specimen',1,null],['stage','X observed black fine adjustment knob',1,'x-plus'],['stage','Y observed black fine adjustment knob',1,'z-plus'],['needle','Inferred fine stylus external stem',1,null],['tip','Nominal radius one micrometre documentary tip cap',1,null]];
 let n=0;for(const [view,name,door,action]of targets){m.displayPose({...REST,door});assert.equal(by(name).userData.action,action);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(view,name,w,h),JSON.stringify([view,name,w,h]));n+=18}}
 assert.equal(n,504);m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','dxt-doc-root',p),s=make('SECTION','dxt-doc-section',r),f=make('DIV','dxt-doc-frame',s),cv=make('CANVAS','dxt-doc-canvas',f),label=make('DIV','dxt-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',door:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'dxt-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','dxt-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.door));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.door,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.door.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.door.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-01/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-01/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-01/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original profiler trace simulation'));assert.ok(old.includes('/simulations/equipment/05-01/review/'));assert.ok(old.includes('Contact model and supported range'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
