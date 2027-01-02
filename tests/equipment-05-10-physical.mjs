import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,STEP,FOCUS_TRAVEL,SHIELD_ANGLE,TURRET_ANGLE,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-10/physical-detail.mjs';
import {loadSources} from '../scripts/equipment-models/05-10/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={...REST,shield:1};
const by=name=>{const a=all.filter(o=>o.name===name);assert.equal(a.length,1,name);return a[0]},near=(a,b,e=EPS)=>assert.ok(Math.abs(a-b)<=e,[a,b,e]),bounds=o=>new T.Box3().setFromObject(o,true);
const poses=[REST,OPEN,{...OPEN,turret:1},{...OPEN,turret:1,focus:1,x:1,z:1},{...OPEN,focus:1,x:-1,z:-1},{shield:.43,turret:.37,focus:.61,x:-.41,z:.76}];
function section(o,point,dir){
 const mats=Array.isArray(o.material)?o.material:[o.material],old=mats.map(x=>x.side);for(const mat of mats)mat.side=T.DoubleSide;
 try{ray.set(point,dir);let out=[];for(const h of ray.intersectObject(o,false))if(!out.length||h.point.distanceTo(out.at(-1))>1e-7)out.push(h.point.clone());return out}finally{mats.forEach((a,i)=>a.side=old[i])}
}
function line(o,c,d){return section(o,c.clone().addScaledVector(d,-.6),d).map(p=>p.clone().sub(c).dot(d))}
function radial(rod,sleeve,c,U,V,n=8,min=.00020){let cnt=0;for(let i=0;i<n;i++){
 const a=(i+.137)*Math.PI*2/n,d=U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a)),A=line(rod,c,d),B=line(sleeve,c,d);
 assert.equal(A.length,2,rod.name);assert.equal(B.length,4,sleeve.name);
 assert.ok(A[0]-B[1]>min&&B[2]-A[1]>min,[rod.name,sleeve.name,A,B,min]);cnt++}return cnt}
function center(o){return o.getWorldPosition(new T.Vector3())}
function axisSpan(o,c,d){const a=line(o,c,d);assert.equal(a.length,2,o.name);return a}
function descendant(o,p){for(let q=o;q;q=q.parent)if(q===p)return true;return false}
function minMax(o,d){const a=o.geometry.attributes.position,v=new T.Vector3();let lo=Infinity,hi=-Infinity;for(let i=0;i<a.count;i++){const k=v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).dot(d);lo=Math.min(lo,k);hi=Math.max(hi,k)}return[lo,hi]}
const sha=b=>createHash('sha256').update(b).digest('hex');
test('Exact source original direct and historical GLB, same placement and typed source geometry census',async()=>{
 const {direct,history,images}=await loadSources();assert.deepEqual(images,[]);
 for(const [o,n,t,center0]of [[direct,30,8707,[-.00125,.2365,0]],[history,48,9411,[-.2,1.1265,-1.06]]]){
  o.updateMatrixWorld(true);let c=0,tr=0;o.traverse(x=>{if(x.isMesh){c++;tr+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});assert.deepEqual([c,tr],[n,t]);bounds(o).getCenter(new T.Vector3()).toArray().forEach((x,i)=>near(x,center0[i],2e-6))
 }
});
test('Actual physical source nominal closed chassis, finite complete positions/normals, apparent relief tolerance and stable retained geometry',()=>{
 assert.equal(m.meshCount,276);assert.equal(m.labels.length,17);let tri=0;
 for(const o of all){const g=o.geometry;for(const k of ['position','normal'])assert.ok(g.attributes[k].array.every(Number.isFinite),o.name+' '+k);tri+=(g.index?.count??g.attributes.position.count)/3}
 assert.equal(tri,40114);const ids=all.map(o=>o.uuid);
 for(const p of poses){m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));const b=bounds(root);near(b.min.y,0,2e-7);near(b.min.x,-DIMENSIONS.width/2);near(b.max.x,DIMENSIONS.width/2);if(p.shield===0)near(b.max.y,DIMENSIONS.height);if(!p.shield)assert.ok(b.max.z-b.min.z<.822&&b.max.z-b.min.z>DIMENSIONS.depth)}
 m.displayPose(REST)
});
test('Grounded isolation feet, same base tray and actual enclosing vent apertures with independent backing',()=>{
 m.displayPose(REST);for(const x of [-505,505])for(const z of [-345,345]){
  const f=by('Grounded seated isolation rubber foot '+x+' '+z),p=xyz(x,20,z),A=axisSpan(f,p,Y),B=axisSpan(by('Continuous nominal instrument lower base tray'),p,Y);near(A[1],B[0]);near(A[0]+p.y,0)
 }
 const rear=by('Right rear ivory actual 52 cut vent slots'),back=by('Continuous opaque recessed rear visible vent backing');let n=0;
 for(const x of [-240,-80,80,240])for(let i=0;i<13;i++){const p=xyz(224.75+x+(i-6)*5,230,-500),d=Z;assert.equal(section(rear,p,d).length,0);assert.equal(section(back,p,d).length,2);const q=p.clone().addScaledVector(X,.0022);assert.equal(section(rear,q,d).length,2);n++}
 const flank=by('Right lateral ivory side panel with actual lower slots'),fb=by('Right lateral black inset vent backing');
 for(let i=0;i<32;i++){const p=xyz(650,106,-(i-15.5)*19),d=X.clone().negate();assert.equal(section(flank,p,d).length,0);assert.equal(section(fb,p,d).length,2);const q=p.clone().addScaledVector(Z,.006);assert.equal(section(flank,q,d).length,2);n++}assert.equal(n,84);
 // Exact former seam crossed from outside at these retained actual source
 // positions; the new folded return is now the first real source mesh.
 const closure=by('Seated right rear folded shell closure return');
 for(const z of [-400.4,-400.25,-400.1])for(const y of [360,370]){
  ray.set(xyz(2000,y,z),X.clone().negate());assert.equal(ray.intersectObjects(solid,false)[0]?.object,closure)
 }
 const left=by('Seated left inner rear folded shell closure return');for(const z of [-400.4,-400.25,-400.1])assert.equal(section(left,xyz(-200,360,z),X).length,2)
});
test('Actual retained indexed hinge pin/sleeves, forty-one independently finite visor phases and real roof/optics clearance',()=>{
 const pin=by('Fixed continuous visor hinge stainless pin'),fixed=[0,1].map(i=>by('Fixed seated outer visor hinge barrel '+i)),moving=[0,1].map(i=>by('Same moving central visor hinge sleeve '+i)),roof=by('Left fixed overhead rear roof'),plate=by('Same pale outer upper shield visor plate'),under=by('Same dark structural underside of visor'),head=by('Fixed seated broad dark upper camera support');let sections=0;
 for(let i=0;i<=40;i++){m.displayPose({...REST,shield:i/40});near(m.parts.shield.rotation.x,SHIELD_ANGLE*i/40,1e-12);
  for(const o of [...fixed,...moving])sections+=radial(pin,o,center(o),Y,Z,8,.00025);
  const ab=bounds(plate),ub=bounds(under);assert.ok(ab.min.z-bounds(roof).max.z>.006,'actual retained roof/visor gap');assert.ok(ub.min.y-bounds(head).max.y>.035,'actual source visor above fixed optical head');
  for(const a of fixed)for(const b of moving){const A=minMax(a,X),B=minMax(b,X);assert.ok(A[1]<B[0]-.003||B[1]<A[0]-.003,[a.name,b.name,A,B])}
 }assert.equal(sections,1312);m.displayPose(REST)
});
test('Actual indexed dry focus guide seats and bracket closure without penetrating the fixed guide shaft',()=>{
 m.displayPose(REST);for(const x of [-105,105]){
  const rod=by('Fixed focus polished vertical guide rod '+x),cap=by('Fixed focus guide upper retainer '+x),foot=by('Fixed focus guide foot seated base '+x),c=center(rod);near(axisSpan(rod,c,Y)[0],axisSpan(foot,c,Y)[1]);near(axisSpan(rod,c,Y)[1],axisSpan(cap,c,Y)[0]);
  for(let i=0;i<=32;i++){m.displayPose({...OPEN,focus:i/32});const s=by('Same vertical sliding stage guide sleeve '+x),a=by('Same focus carriage positive sleeve seat '+x),d=by('Same broad moving stage lower mounting deck'),p=center(rod);p.y=center(a).y;const R=line(rod,p,X),S=line(s,p,X),A=line(a,p,X),D=line(d,p,X);assert.equal(R.length,2);assert.equal(S.length,4);assert.equal(A.length,2);assert.equal(D.length,2);
   if(x>0){assert.ok(R[0]-A[1]>.0039&&A[1]-S[0]>.0009&&D[1]-A[0]>.0019)}else{assert.ok(A[0]-R[1]>.0039&&S[3]-A[0]>.0009&&A[1]-D[0]>.0019)}
   const B=bounds(s),F=bounds(foot),C=bounds(cap);assert.ok(B.min.y-F.max.y>.0009&&C.min.y-B.max.y>.0049)
  }
 }m.displayPose(REST)
});
test('Thirty-three actual 3-axis stage poses: 1584 independent indexed rod/bore radial clearances, sleeves remain within actual axial travel',()=>{
 let count=0;for(let i=0;i<=32;i++){
  m.displayPose({...OPEN,focus:i/32,x:-1+i/16,z:1-i/16});
  for(const x of [-105,105]){const rod=by('Fixed focus polished vertical guide rod '+x),s=by('Same vertical sliding stage guide sleeve '+x);count+=radial(rod,s,center(s),X,Z,8,.00020)}
  for(const x of [-70,70]){const rod=by('Same longitudinal polished guide rod '+x),s=by('Same longitudinal moving sleeve '+x);count+=radial(rod,s,center(s),X,Y,8,.00020);const a=minMax(rod,Z),b=minMax(s,Z);assert.ok(b[0]-a[0]>.015&&a[1]-b[1]>.015,[a,b])}
  for(const z of [-46,46]){const rod=by('Same transverse polished guide rod '+z),s=by('Same transverse moving sleeve '+z);count+=radial(rod,s,center(s),Y,Z,8,.00020);const a=minMax(rod,X),b=minMax(s,X);assert.ok(b[0]-a[0]>.034&&a[1]-b[1]>.034,[a,b])}
 }assert.equal(count,1584);m.displayPose(REST)
});
test('Actual fixed and nested guide rod bracket indexed bores, positive source supports and exact rod end seats',()=>{
 m.displayPose(OPEN);let n=0;
 for(const x of [-70,70]){
  const o=by('Same longitudinal polished guide rod '+x);
  for(const z of [-36,116]){const b=by('Same longitudinal rod support with true aperture '+x+' '+z);n+=radial(o,b,center(b),X,Y,8,.000025)}
  for(const z of [-47,127]){const b=by('Same longitudinal guide end retaining cap '+x+' '+z),p=center(b),A=line(o,p,Z),B=line(b,p,Z);assert.equal(A.length,2);assert.equal(B.length,2);near(z<0?A[0]:A[1],z<0?B[1]:B[0]);}
 }
 for(const z of [-46,46]){
  const o=by('Same transverse polished guide rod '+z);
  for(const x of [-94,94]){const b=by('Same transverse rod support actual aperture '+x+' '+z);n+=radial(o,b,center(b),Y,Z,8,.000025)}
  for(const x of [-106,106]){const b=by('Same transverse rod end keeper '+x+' '+z),p=center(b),A=line(o,p,X),B=line(b,p,X);assert.equal(A.length,2);assert.equal(B.length,2);near(x<0?A[0]:A[1],x<0?B[1]:B[0]);}
 }assert.equal(n,64);m.displayPose(REST)
});
test('Forty-one actual retained nosepiece poses: real shaft/carrier bore and cap, no objective mutual contact, true seated recessed glass',()=>{
 const rotor=by('Same graphite annular objective rotating carrier'),shaft=by('Fixed nosepiece axle shaft'),cap=by('Fixed lower shaft retained cap'),b=[1,2,3].map(i=>by('Same objective metal upper barrel mounting seat '+i));let n=0;
 for(let j=0;j<=40;j++){m.displayPose({...OPEN,turret:j/40});n+=radial(shaft,rotor,center(rotor),X,Z,8,.00035);
  for(let i=0;i<3;i++)for(let k=i+1;k<3;k++){
   const A=center(b[i]),B=center(b[k]),d=B.clone().sub(A).normalize(),a=line(b[i],A,d),v=line(b[k],A,d);assert.equal(a.length,2);assert.equal(v.length,2);assert.ok(v[0]-a[1]>.024,[a,v])
  }
  for(let i=1;i<=3;i++){const glass=by('Same passive recessed dark lens disk '+i),rim=by('Same dark tapered objective bottom retaining rim '+i),seat=by('Same recessed lens metal seating shoulder '+i),C=center(glass);
   n+=radial(glass,rim,C,X,Z,4,.00015);
   for(let k=0;k<4;k++){const a=(k+.137)*Math.PI/2,p=C.clone().addScaledVector(X,.0074*Math.cos(a)).addScaledVector(Z,.0074*Math.sin(a)),G=line(glass,p,Y),S=line(seat,p,Y);assert.equal(G.length,2);assert.equal(S.length,2);near(G[1],S[0]);n++}
  }
  const p=center(rotor).addScaledVector(X,.0136),A=line(cap,p,Y),B=line(rotor,p,Y);assert.equal(A.length,2);assert.equal(B.length,2);near(A[1],B[0])
 }assert.equal(n,1312);m.displayPose(REST)
});
test('Same inert coupon and same retained 35 source squares, actual seated support and positive dry optical gap at all endpoint combinations',()=>{
 const coupon=by('Same seated inert slide coupon substrate'),carrier=by('Same removable-look but retained coupon carrier with real holes'),table=by('Same black specimen stage broad fitted upper table'),start=m.parts.sample.getWorldPosition(new T.Vector3()),uid=m.parts.sample.uuid;
 const samples=all.filter(o=>o.name.startsWith('Same inert illustrative coupon square'));assert.equal(samples.length,35);
 for(const f of[0,1])for(const x of[-1,0,1])for(const z of[-1,0,1])for(const t of[0,1]){
  m.displayPose({...OPEN,turret:t,focus:f,x,z});const C=center(coupon),d=m.parts.sample.getWorldPosition(new T.Vector3()).sub(start);[x*STEP,-f*FOCUS_TRAVEL,z*STEP].forEach((v,k)=>near(d.getComponent(k),v));assert.equal(m.parts.sample.uuid,uid);
  const A=line(coupon,C,Y),B=line(carrier,C,Y),D=line(table,C,Y);assert.equal(A.length,2);assert.equal(B.length,2);assert.equal(D.length,2);near(B[1],A[0]);near(D[1],B[0]);
  let top=-Infinity;for(const tile of samples){const p=center(tile),T=line(tile,p,Y),C0=line(coupon,p,Y);assert.equal(T.length,2);assert.equal(C0.length,2);near(T[0],C0[1]);top=Math.max(top,bounds(tile).max.y)}
  for(let i=1;i<=3;i++)assert.ok(bounds(by('Same dark tapered objective bottom retaining rim '+i)).min.y-top>.0165)
 }m.displayPose(REST)
});
test('Same source passive cable true closed indexed endpoint caps seated in their mounted exterior fitting faces',()=>{
 m.displayPose(REST);const o=by('Fixed observed left bay passive cable route'),P=o.geometry.attributes.position,idx=o.geometry.index.array;
 for(const [name,q]of [['Fixed source side external camera connector end relief -115',xyz(-484,354,210)],['Fixed left bay lower passive cable mounting collar',xyz(-494.5,65,260)]]){
  let vertices=[];for(let i=0;i<P.count;i++){const v=new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(v.distanceTo(q)<2e-7)vertices.push(i)}
  assert.equal(vertices.length,1,name);assert.ok(Array.from(idx).filter(i=>i===vertices[0]).length>=10,name);
  const a=line(by(name),q,X);assert.equal(a.length,2,name);assert.ok(a.some(d=>Math.abs(d)<EPS),[name,a])
 }
 const b=bounds(o);assert.ok(b.min.x>-.5025&&b.min.y>.047);assert.ok(b.max.x<-.480)
});
test('Every actual physical plaque plane has reciprocal same source backing, not a detached/depth-hidden label across retained poses',()=>{
 const map={'Main documentary source family designation':'Right source exterior ivory front broad facing','Main documentary instrument legend':'Right source exterior ivory front broad facing','Main documentary source manufacturer identity':'Right source exterior ivory front broad facing','Passive front control documentary legend':'Right source exterior ivory front broad facing','Same upper visor passive documentary identity':'Same pale outer upper shield visor plate','Same upper visor documentary hazard context':'Same dark structural underside of visor','Fixed optical head documentary warning context':'Fixed white source photographed upper optical head housing','Fixed white suspension passive documentary legend':'Fixed white nosepiece suspension seat','Same specimen documentary orientation mark':'Same seated inert slide coupon substrate','Rear documentary source scope':'Right rear ivory actual 52 cut vent slots'};
 for(const n of ['X-','X+','Z-','Z+'])map['Same dry selector documentary legend '+n]='Same dry selector visible face '+n;for(let i=0;i<3;i++)map['Rear documentary passive connector legend '+i]='Rear sealed inferred connection face housing';
 let n=0;for(const p of poses){m.displayPose(p);for(const l of m.labels){const spec=l.userData.label,d=new T.Vector3(0,0,1).transformDirection(l.matrixWorld);for(const x of [-.38,0,.38])for(const y of [-.38,0,.38]){
  const q=new T.Vector3(spec.w*x,spec.h*y,0).applyMatrix4(l.matrixWorld);ray.set(q.clone().addScaledVector(d,.00002),d.clone().negate());const hit=ray.intersectObjects(solid,false)[0];assert.equal(hit?.object.name,map[l.name],l.name);assert.ok(hit.distance>.00006&&hit.distance<.00018,[l.name,hit.distance]);n++
 }}}assert.equal(n,918);m.displayPose(REST)
});
test('Bounded dry action admission, passive immutable assets, explicit invalid pose rejection and genuine same source motion rollback',()=>{
 for(const a of ACTIONS.filter(a=>a!=='shield'))assert.equal(transition(REST,a),null);
 assert.deepEqual(transition(REST,'shield'),OPEN);assert.deepEqual(transition(OPEN,'turret'),{...OPEN,turret:1});assert.deepEqual(transition(OPEN,'focus'),{...OPEN,focus:1});assert.deepEqual(transition(OPEN,'x-plus'),{...OPEN,x:1});assert.deepEqual(transition(OPEN,'z-minus'),{...OPEN,z:-1});assert.equal(transition({...OPEN,x:1},'x-plus'),null);assert.equal(transition({...OPEN,z:-1},'z-minus'),null);assert.equal(transition(OPEN,'emit'),null);for(const p of [{},{...REST,shield:1.1},{...REST,turret:NaN},{...REST,focus:'1'},{...REST,x:Infinity},{...REST,z:-2},{...REST,extra:1}])assert.throws(()=>m.displayPose(p));
 m.displayPose(REST);const before=all.map(o=>o.matrixWorld.elements.slice());m.displayPose({...OPEN,turret:.5,focus:.5,x:-.5,z:.5});m.displayPose(REST);assert.deepEqual(all.map(o=>o.matrixWorld.elements.slice()),before);assert.equal(availableView('lens','direct',REST),false);assert.equal(availableView('lens','physical',REST),true)
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
const widths=[[253,458],[323,458],[701,458],[1268,688]];
test('All actual whole source vertices visible across four whole matched views and four source CSS widths, never moved original model',async()=>{
 const {direct,history}=await loadSources();for(const [asset,o,ps]of [['direct',direct,[REST]],['history',history,[REST]],['physical',root,poses]])for(const p of ps){m.displayPose(p);o.updateMatrixWorld(true);for(const view of ['overview','front','side','rear'])for(const [w,h]of widths){const c=camera(view,w,h,asset);let n=0;o.traverse(q=>{if(!q.isMesh)return;const A=q.geometry.attributes.position;for(let i=0;i<A.count;i++){const v=new T.Vector3().fromBufferAttribute(A,i).applyMatrix4(q.matrixWorld).project(c);assert.ok(v.toArray().every(x=>Math.abs(x)<=1+1e-10),[asset,view,w,q.name,v.toArray()]);n++}});assert.ok(n>0)}}
 m.displayPose(REST)
});
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const rr=new T.Raycaster(),f=(x,y)=>{rr.near=c.near;rr.far=c.far;rr.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(rr,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Actual native-shaped source visible selected owner targets at all four widths, 792 reciprocal continuous/rounded source rays',()=>{
 const cases=[['bay','Same pale outer upper shield visor plate',REST,'shield'],['visor','Same dark structural underside of visor',OPEN,'shield'],['bay','Fixed white source photographed upper optical head housing',OPEN,null],['stage','Same seated inert slide coupon substrate',OPEN,null],['optics','Same graphite annular objective rotating carrier',OPEN,'turret'],['lens','Same passive recessed dark lens disk 1',OPEN,null],['lens','Same passive recessed dark lens disk 2',{...OPEN,turret:1},null],['stageControls','Same dry selector visible face X+',OPEN,'x-plus'],['stageControls','Same dry selector visible face Z+',OPEN,'z-plus'],['rearPorts','Rear sealed blind connector inert metallic face 1',REST,null],['panels','Right source exterior ivory front broad facing',REST,null]];
 let n=0;for(const [v,k,p,a]of cases){m.displayPose(p);assert.equal(by(k).userData.action,a);for(const[w,h]of widths){assert.ok(targetPoint(v,k,w,h),[v,k,w,h]);n+=18}}assert.equal(n,792);m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','labram-doc-root',p),s=make('SECTION','labram-doc-section',r),f=make('DIV','labram-doc-frame',s),cv=make('CANVAS','labram-doc-canvas',f),label=make('DIV','labram-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',shield:'BUTTON',turret:'BUTTON',focus:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'labram-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','labram-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.turret));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.turret,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.turret.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.turret.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-10/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-10/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-10/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original Raman simulation'));assert.ok(old.includes('/simulations/equipment/05-10/review/'));assert.ok(old.includes('Map an inert silicon and polystyrene checkerboard'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});


// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN){
 const source=readFileSync('src/lib/equipment/05-10/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['shield','turret','focus','xslide','zslide'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical());
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['x-minus',1050,'x'],['x-plus',1050,'x'],['z-minus',1050,'z'],['z-plus',1050,'z'],['focus',1250,'focus'],['shield',1550,'shield'],['turret',1650,'turret']]){
  const initial=action==='x-minus'?{...OPEN,x:1}:action==='z-minus'?{...OPEN,z:1}:action==='shield'?REST:OPEN, next=transition(initial,action);
  const a=motionHarness(initial);a.command(action);assert.equal(a.state().motion.start,100);
  const first=100+duration+400;a.raf(first);assert.deepEqual(a.frames[0].pose,initial);assert.equal(a.state().motion.elapsed,0);
  for(let j=1;j<=4;j++){a.raf(first+j*duration*3);assert.deepEqual(a.frames[j].canonical,initial);const t=j/4,k=t*t*(3-2*t);near(a.frames[j].pose[axis],initial[axis]+(next[axis]-initial[axis])*k,1e-12);if(j<4){assert.ok(a.state().motion);assert.equal(a.state().motion.elapsed,j*duration/4)}}
  assert.equal(a.frames.filter(f=>f.moving&&f.pose[axis]!==initial[axis]&&f.pose[axis]!==next[axis]).length,3);
  assert.deepEqual(a.state().pose,next);assert.equal(a.state().motion,null);assert.equal(a.queue.length,0);
  const part=axis==='x'?'xslide':axis==='z'?'zslide':axis;assert.equal(new Set(a.frames.slice(0,5).map(f=>JSON.stringify(f.transforms[part]))).size,5);
  const b=motionHarness(initial);b.command(action);b.raf(110);for(let j=1;j<=10;j++)b.raf(110+j*duration/10);
  assert.equal(b.state().motion,null);assert.deepEqual(b.state().pose,next);assert.equal(b.frames.filter(f=>f.moving).length,11);
 }
});
test('Exact source presentation clock never advances on failed, noncurrent, hidden or lost frames and stale queued RAF cannot advance a new command',()=>{
 const initial={...OPEN,x:1};
 for(const condition of [{drawOK:false},{hidden:true},{lost:true},{owner:false},{generation:1}]){
  const a=motionHarness(initial);a.command('x-minus');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.x<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('x-minus');a.raf(2000);a.cancel();a.command('x-minus');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('x-minus');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('x-minus');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('x-minus');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,787.5);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.x===0).length,0);
 const e=motionHarness(initial);e.command('x-minus');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});

test('Permitted near-lens source orbit rejects clipped native picker owner and joins the actual visible same source geometry',()=>{
 m.displayPose(OPEN);
 const c=camera('lens',323,458);c.position.fromArray([-.34,.2043991094179116,.23753407510515648]);c.lookAt(-.34,.184,.243);c.updateMatrixWorld(true);
 const rr=new T.Raycaster(),ndc=new T.Vector2(-.8,-.8),path=o=>{const a=[];for(let p=o;p&&p!==root;p=p.parent)a.unshift(p.parent.children.indexOf(p));return a};
 rr.setFromCamera(ndc,c);const clipped=pickVisible(rr,root);assert.equal(clipped.object.name,'Same lower stepped objective shoulder 3');assert.deepEqual(path(clipped.object),[0,6,9,7,3,3]);assert.equal(clipped.faceIndex,96);near(clipped.distance,.00008248747599874228,1e-12);assert.ok(clipped.distance<c.near);
 rr.near=c.near;rr.far=c.far;rr.setFromCamera(ndc,c);const visible=pickVisible(rr,root);assert.equal(visible.object.name,'Same recessed lens metal seating shoulder 3');assert.deepEqual(path(visible.object),[0,6,9,7,3,5]);assert.equal(visible.faceIndex,415);near(visible.distance,.008502927124550341,1e-12);const depth=-visible.point.clone().applyMatrix4(c.matrixWorldInverse).z;near(depth,visible.distance,1e-12);assert.ok(depth>=c.near&&depth<=c.far);
 const src=readFileSync('src/lib/equipment/05-10/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);m.displayPose(REST)
});

test('Every authored documentary plaque character has a real pinned Twentieth Century glyph; axis hyphen is not a missing Unicode minus',()=>{
 const b=readFileSync('public/fonts/twentieth-century/Twentieth-Century-Bold.ttf');let off=null;for(let i=0;i<b.readUInt16BE(4);i++){const q=12+i*16;if(b.toString('ascii',q,q+4)==='cmap')off=b.readUInt32BE(q+8)}assert.ok(off!==null);
 const tables=[];for(let i=0;i<b.readUInt16BE(off+2);i++){const a=off+4+i*8,p=b.readUInt16BE(a),encoding=b.readUInt16BE(a+2),q=off+b.readUInt32BE(a+4),fmt=b.readUInt16BE(q);if((p===0||p===3&&[1,10].includes(encoding))&&[4,12].includes(fmt))tables.push([q,fmt])}assert.ok(tables.length);
 function glyph(ch){const cp=ch.codePointAt(0);for(const[q,fmt]of tables){
  if(fmt===12){const n=b.readUInt32BE(q+12);for(let i=0;i<n;i++){const s=q+16+i*12,lo=b.readUInt32BE(s),hi=b.readUInt32BE(s+4);if(lo<=cp&&cp<=hi)return b.readUInt32BE(s+8)+cp-lo}}
  else if(cp<=65535){const n=b.readUInt16BE(q+6)/2,e=q+14,s=e+2*n+2,d=s+2*n,idx=d+2*n;for(let i=0;i<n;i++){const lo=b.readUInt16BE(s+2*i),hi=b.readUInt16BE(e+2*i);if(lo<=cp&&cp<=hi){const delta=b.readInt16BE(d+2*i),o=b.readUInt16BE(idx+2*i);if(!o){const g=(cp+delta)&65535;if(g)return g;break}const v=b.readUInt16BE(idx+2*i+o+2*(cp-lo));if(v)return (v+delta)&65535;break}}}
 }return 0}
 for(const l of m.labels)for(const t of l.userData.label.lines)for(const ch of t)assert.ok(glyph(ch)>0,[l.name,ch,ch.codePointAt(0)]);
 assert.equal(glyph('\u2212'),0);assert.ok(glyph('-')>0&&glyph('+')>0);assert.deepEqual(m.labels.filter(l=>l.name.startsWith('Same dry selector documentary legend')).map(l=>l.userData.label.lines[0]),['X-','X+','Z-','Z+'])
});
