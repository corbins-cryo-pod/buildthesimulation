import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PINS,DIMENSIONS,REST,MAX_LID,MAX_LATCH,VIEWS,PARTS,buildPhysical,pickVisible,transition,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/03-09/physical-detail.mjs';
import {createStation,carriers} from '../public/equipment/03-09/fit.mjs';
const root=process.cwd(),near=(a,b,eps=2e-8)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`),sha=b=>createHash('sha256').update(b).digest('hex');
const m=buildPhysical(),find=n=>{const o=m.root.getObjectByName(n);assert.ok(o,n);return o};
const meshes=[];m.root.traverse(o=>{if(o.isMesh)meshes.push(o)});
const tr=(o)=>((o.geometry.index?.count??o.geometry.attributes.position.count)/3),tri=meshes.reduce((a,o)=>a+tr(o),0);
const bounds=o=>new T.Box3().setFromObject(o);
const xyz=(p)=>new T.Vector3(...p);
const ray=(origin,direction)=>new T.Raycaster(xyz(origin),xyz(direction));
const cam=(v,w,h,a='physical')=>{const q=viewPlan(v,w,h,a),c=new T.OrthographicCamera(q.left,q.right,q.top,q.bottom,q.near,q.far);c.position.fromArray(q.eye);c.lookAt(...q.target);c.updateMatrixWorld(true);return c};
function reciprocal(v,w,h,point){const c=cam(v,w,h),p=xyz(point).project(c),r=new T.Raycaster();assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1);r.setFromCamera(new T.Vector2(p.x,p.y),c);return pickVisible(r,m.root)}
const sizes=[[255,460],[325,460],[703,460],[1200,690]];
function vertices(o,fn){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)fn(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld),i)}
function subtree(o){const rows=[];o.traverse(q=>{if(q.isMesh)rows.push(q)});return rows}
function overlap(a,b,axis){const i=['x','y','z'].indexOf(axis);return Math.min(a.max.getComponent(i),b.max.getComponent(i))-Math.max(a.min.getComponent(i),b.min.getComponent(i))}
function checked(k){const p=PINS[k],b=fs.readFileSync(root+'/public'+p.url);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha);if(k==='history'){const raw=gunzipSync(b);assert.equal(raw.length,p.rawBytes);assert.equal(sha(raw),p.rawSha);return raw}return b}
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
test('exact old metric and compressed historical bytes first, then actual source counts and scale',async()=>{
 for(const [k,n,t]of [['direct',52,3524],['history',137,3278]]){
  const b=checked(k);const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');let rows=0,ts=0;scene.traverse(o=>{if(o.isMesh){rows++;ts+=tr(o)}});assert.equal(rows,n);assert.equal(ts,t);scene.updateMatrixWorld(true);let box=bounds(scene);near(box.min.x,-.2032);near(box.min.y,0);near(box.max.y,.381);if(k==='direct')near(box.max.x,.3925);else near(box.max.x,.2032)
 }
});
test('old analytic detached gauge remains exact original independent source',()=>{
 const s=createStation();assert.equal(s.read().selected,'small');assert.equal(s.dispatch('check').result.outcome,'clear');near(s.read().result.radialGapMm,1.5660188679433968);s.dispatch('select','touch');assert.equal(s.dispatch('check').result.outcome,'touch');s.dispatch('select','large');assert.equal(s.dispatch('check').result.outcome,'blocked');assert.equal(carriers.small.widthMm,16)
});
test('physical source mesh roster and material custody, actual indexed or triangle-list geometry',()=>{
 assert.equal(meshes.length,m.meshCount);assert.equal(meshes.length,139);assert.equal(tri,68866);assert.equal(m.labels.length,5);assert.equal(new Set(meshes.map(o=>o.name)).size,139);
 let holes=0;for(const o of meshes){assert.ok(o.userData.docComponent&&Object.hasOwn(PARTS,o.userData.owner));assert.ok([null,'latch','lid'].includes(o.userData.action));assert.ok(o.geometry.attributes.position.count>=3);assert.ok(Number.isInteger(tr(o)));holes+=o.userData.holes??0}
 assert.equal(holes,2080);assert.deepEqual([...new Set(meshes.filter(o=>o.userData.action).map(o=>o.userData.action))].sort(),['latch','lid']);
 for(const o of meshes.filter(o=>['screen','rocker','insulation','screenmetal','hinge','feet','plaque'].includes(o.userData.owner)))assert.equal(o.userData.action,null);
 assert.equal(m.labels.filter(o=>o.userData.label.lines.join(' ').includes('1100')).length,0)
});
test('catalog nominal outer bounds actual geometry, floor feet and attached front recess',()=>{
 m.displayPose(REST);const b=bounds(m.root);near(b.min.x,-DIMENSIONS.width/2);near(b.max.x,DIMENSIONS.width/2);near(b.min.y,0);near(b.max.y,DIMENSIONS.height);near(b.min.z,-DIMENSIONS.depth/2);near(b.max.z,DIMENSIONS.depth/2);
 const bottom=bounds(find('Lower folded chassis underside'));for(const x of [-170,170])for(const z of [-103,103]){const f=bounds(find('Floor-seated rubber foot '+x+' '+z)),washer=bounds(find('Foot top attachment washer '+x+' '+z));near(f.min.y,0);near(f.max.y,washer.min.y);near(washer.max.y-bottom.min.y,.002)}
 const p=bounds(find('Blue recessed control mounting plate')),top=bounds(find('Pale upper fascia continuous bridge'));assert.ok(top.max.z-p.max.z>.003);assert.ok(overlap(top,p,'y')<=0.002);
 for(const side of [-1,1]){const sidePanel=bounds(find('Lower side folded pale panel '+side));const front=bounds(find('Pale front vertical projecting corner '+side));assert.ok(overlap(sidePanel,front,'z')>.003);assert.ok(overlap(sidePanel,front,'x')>.001);near(front.max.z-top.max.z,.0007);near(side*Math.abs(side>0?sidePanel.max.x:sidePanel.min.x)-side*Math.abs(side>0?front.max.x:front.min.x),side*.0003);assert.ok(overlap(front,top,'z')>.007);for(const z of [-78,78])assert.ok(overlap(bounds(find('Upper hinged pale side folded panel '+side)),bounds(find('Upper inner side seated rail '+side+' '+z)),'x')>.0001)}
});
test('actual closed split side aperture unblocked and solid off-axis witness from both sides',()=>{
 m.displayPose(REST);
 for(const s of [-1,1]){
  assert.equal(pickVisible(ray([s*.4,.253,0],[-s,0,0]),m.root),null);
  const h=pickVisible(ray([s*.4,.25,.023],[-s,0,0]),m.root);assert.equal(h.object.name,'Lower fixed white empty half-groove');near(Math.abs(h.point.x),.1524);
  assert.equal(pickVisible(ray([s*.4,.245,.03],[-s,0,0]),m.root).object.name,'Lower side folded pale panel '+s);
 }
});
test('source actual perforations are open and solid webs, not painted dots',()=>{
 m.displayPose(REST);for(const owner of ['Stationary perforated inner screen','Hinged inner perforated screen'])for(const sign of [-1,1]){
  const o=find(owner+' '+sign),b=bounds(o);assert.equal(o.userData.holes,520);
  const z=sign*.091;for(const x of [-.11,0,.11]){
   assert.equal(ray([x,b.max.y+.01,z+.00275],[0,-1,0]).intersectObject(o).length,0);
   const h=ray([x+.00275,b.max.y+.01,z],[0,-1,0]).intersectObject(o);assert.ok(h.length>=1);near(h[0].point.y,b.max.y);
  }
 }
});
test('true fixed and moving hinge pins are coaxial, alternate barrel ends and attachment leaves overlap',()=>{
 m.displayPose(REST);for(const x of [-145,145]){
  const axis=find('Shared hinge pin shaft '+x),moving=find('Moving center hinge knuckle '+x);const pa=axis.getWorldPosition(new T.Vector3()),pb=moving.getWorldPosition(new T.Vector3());near(pa.x,pb.x);near(pa.y,pb.y);near(pa.z,pb.z);const a=bounds(axis),b=bounds(moving);assert.ok(a.min.x<b.min.x&&a.max.x>b.max.x);
  for(const k of [-1,1]){const fixed=bounds(find('Fixed outer hinge barrel '+x+' '+k));assert.ok(overlap(fixed,b,'x')<0);assert.ok(overlap(fixed,b,'y')>.01);assert.ok(overlap(fixed,b,'z')>.01);assert.ok(overlap(fixed,bounds(find('Fixed rear hinge attachment plate '+x)),'y')>0);}
  assert.ok(overlap(b,bounds(find('Moving rear hinge leaf '+x)),'y')>.002);
 }
});
// Actual indexed/triangle-list section intervals in world metres; the test
// temporarily observes both geometric faces but never edits source geometry.
function section(name,origin,direction){
 const o=find(name),mat=o.material,s=mat.side;let hits;
 try{mat.side=T.DoubleSide;hits=ray(origin,direction).intersectObject(o,false).map(h=>h.distance).sort((a,b)=>a-b);}finally{mat.side=s}
 hits=hits.filter((v,i)=>!i||v-hits[i-1]>1e-8);assert.equal(hits.length%2,0,name+' actual finite intervals');return hits.filter((_,i)=>i%2===0).map((v,i)=>[v,hits[i*2+1]]);
}
function actualSeat(a,b,origin,dir,min=.000005){
 const as=section(a,origin,dir),bs=section(b,origin,dir),n=Math.max(0,...as.flatMap(x=>bs.map(y=>Math.min(x[1],y[1])-Math.max(x[0],y[0]))));assert.ok(n>min,a+' not seated to '+b+' '+n);
}
test('actual positive indexed section seats across all native facade details, recessed grip, perforated strips and retaining supports',()=>{
 m.displayPose(REST);const zp=(x,y)=>[x,y,.10],yp=(x,z)=>[x,.24,z];const dz=[0,0,1],dy=[0,1,0];
 for(const side of [-1,1]){
  const screw='Blue panel visible fastening screw '+side;actualSeat(screw,'Blue recessed control mounting plate',zp(side*.126,.077),dz);actualSeat(screw,screw+' dark driver recess',zp(side*.126,.077),dz);
  const ear='Recessed grip seated mounting ear '+side;actualSeat(ear,'Actual recessed horizontal pull grip',[-side*.1,.316,.1263],[side,0,0]);actualSeat(ear,'Recessed handle side wall '+side,[-side*.1,.316,.1263],[side,0,0]);
 }
 for(let i=0;i<3;i++)actualSeat('Controller passive membrane key '+i,'Controller key marking '+i,zp(.01+i*.012,.0657),dz);
 actualSeat('Blue recessed control mounting plate','Unlit indicator metal retaining bezel',zp(.113,.082),dz);actualSeat('Unlit indicator metal retaining bezel','Unlit amber-red indicator glass',zp(.113,.082),dz);
 actualSeat('Lower warning plate passive','Warning plate horizontal contrast upper',zp(-.155,.217),dz);actualSeat('Lower warning plate passive','Warning plate horizontal contrast lower',zp(-.155,.177),dz);
 actualSeat('Lower front interior perforated-screen supporting return','Lower screen backing rail 1',[0,.246,.04],dz);actualSeat('Lower front interior perforated-screen supporting return','Pale upper fascia continuous bridge',[0,.246,.04],dz);
 for(const side of [-1,1])for(const x of [-182,182]){
  const lower='Fixed screen seated support '+side+' '+x,upper='Moving screen seated support '+side+' '+x;
  actualSeat(lower,'Lower screen backing rail '+side,yp(x/1000,side*.110),dy);
  actualSeat(lower,'Stationary perforated inner screen '+side,yp(x/1000,side*.110),dy);
  actualSeat(upper,'Upper perforated screen backing rail '+side,yp(x/1000,side*.110),dy);
  actualSeat(upper,'Hinged inner perforated screen '+side,yp(x/1000,side*.110),dy);
 }
 for(const side of [-1,1])for(const x of [-177,177]){
  actualSeat('Fixed screen visible rivet '+side+' '+x,'Stationary perforated inner screen '+side,yp(x/1000,side*.116),dy);
  actualSeat('Moving screen visible rivet '+side+' '+x,'Hinged inner perforated screen '+side,yp(x/1000,side*.116),dy);
 }
 // Complete non-decal conservative support connectivity supplements, not
 // replaces, the actual exact transverse material sections above.
 const rows=meshes.filter(o=>!o.userData.label).map(o=>[o.name,bounds(o)]),seen=new Set([0]);assert.equal(rows.length,134);
 for(let changed=true;changed;){let n=seen.size;for(const i of seen)for(let j=0;j<rows.length;j++){if(seen.has(j))continue;let a=rows[i][1],b=rows[j][1];let gap=Math.max(0,...['x','y','z'].flatMap(k=>[a.min[k]-b.max[k],b.min[k]-a.max[k]]));if(gap<1e-7)seen.add(j)}changed=seen.size!==n}assert.equal(seen.size,rows.length,'no detached non-decal source component');
});
test('each actual annular hinge barrel bore clears the separate common shaft in transverse sections',()=>{
 m.displayPose(REST);
 for(const x of [-145,145])for(const k of [-1,0,1]){
  const b=k===0?'Moving center hinge knuckle '+x:'Fixed outer hinge barrel '+x+' '+k,origin=[(x+k*15)/1000,.24,-.134],d=[0,1,0],a=section(b,origin,d),pin=section('Shared hinge pin shaft '+x,origin,d);
  assert.equal(a.length,2,b);assert.equal(pin.length,1);near(a[0][0],.0103);near(a[0][1],.0136);near(a[1][0],.0184);near(a[1][1],.0217);near(pin[0][0],.0137);near(pin[0][1],.0183);assert.ok(pin[0][0]-a[0][1]>.000099&&a[1][0]-pin[0][1]>.000099);
 }
});
test('dry transition admits release, opening, closing and reseating only in valid order',()=>{
 assert.deepEqual(transition(REST,'lid'),null);assert.deepEqual(transition(REST,'heat'),null);
 const a=transition(REST,'latch'),b=transition(a,'lid');assert.deepEqual(a,{lid:0,latch:1});assert.deepEqual(b,{lid:1,latch:1});assert.deepEqual(transition(b,'latch'),null);
 assert.deepEqual(transition(transition(b,'lid'),'latch'),REST);
 for(const q of [null,{lid:1,latch:0},{lid:.2,latch:1},{lid:0,latch:2},{lid:0,latch:true},{lid:0,latch:0,foo:0}])assert.throws(()=>transition(q,'lid'));
 for(const q of [{lid:.4,latch:.8},{lid:-.1,latch:1},{lid:NaN,latch:1},{lid:0,latch:'1'}])assert.throws(()=>m.displayPose(q));
});
test('same source hierarchy, 33 actual moving vertex poses, no shell lower-deck intrusion, fixed base unchanged',()=>{
 m.displayPose(REST);const lidRows=subtree(m.parts.lid),baseRows=subtree(m.parts.base),anchor=m.parts.lid.getWorldPosition(new T.Vector3()),fixed=baseRows.map(o=>o.matrixWorld.elements.slice()),moving=lidRows.map(o=>o.uuid);
 const y0=.256;let low=Infinity;
 for(let i=0;i<=32;i++){m.displayPose({lid:i/32,latch:1});near(m.parts.lid.rotation.x,-MAX_LID*i/32);near(m.parts.latch.rotation.x,MAX_LATCH);
  for(const o of lidRows)if(o.userData.owner!=='hinge')vertices(o,p=>{low=Math.min(low,p.y);assert.ok(p.y>=y0-5e-8,'moving roof/screen/cradle entered stationary split '+o.name)});
  baseRows.forEach((o,j)=>assert.deepEqual(o.matrixWorld.elements,fixed[j]));assert.deepEqual(lidRows.map(o=>o.uuid),moving);assert.deepEqual(m.parts.lid.getWorldPosition(new T.Vector3()).toArray(),anchor.toArray());
 }
 assert.ok(low>=y0-5e-8);const b=bounds(m.root);assert.ok(b.max.y>.52&&b.min.z<-.25);m.displayPose(REST)
});
test('all actual distal latch lever vertices sweep in front of fascia, then released lever clear of lid',()=>{
 const o=find('Ribbed latch silver lever'),rootPivot=m.parts.latch,local=o.geometry.attributes.position;let worst=Infinity;
 for(let i=0;i<=32;i++){m.displayPose({lid:0,latch:i/32});for(let j=0;j<local.count;j++){const q=new T.Vector3().fromBufferAttribute(local,j).applyMatrix4(o.matrix);if(q.y<.006)continue;const p=q.applyMatrix4(rootPivot.matrixWorld);worst=Math.min(worst,p.z)}}
 assert.ok(worst>.1344,'distal latch penetrates front fascia');m.displayPose({lid:0,latch:1});assert.ok(bounds(rootPivot).max.y<.244);m.displayPose(REST)
});
test('actual source full model fits broad views all four widths, both terminal dry states',()=>{
 for(const p of [REST,{lid:1,latch:1}]){m.displayPose(p);for(const [w,h]of sizes)for(const v of ['overview','front','side','rear','chamber']){const c=cam(v,w,h);for(const o of meshes)vertices(o,q=>{q.project(c);assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))<.96&&Math.abs(q.z)<1,`${v} ${w} ${o.name} ${q.toArray()}`)})}}
});
test('actual named source foreground action and passive mesh rays all four widths',()=>{
 for(const [w,h]of sizes){m.displayPose(REST);
  const l=reciprocal('latch',w,h,[0,.25,.1396]);assert.equal(l.object.userData.action,'latch');assert.equal(l.object.userData.owner,'latch');
  const s=reciprocal('controls',w,h,[.022,.094,.132]);assert.equal(s.object.name,'Dark upper display lens');assert.equal(s.object.userData.action,null);
  const hinge=reciprocal('hinge',w,h,[.145,.256,-.1397]);assert.equal(hinge.object.userData.owner,'hinge');assert.equal(hinge.object.userData.action,null);
  m.displayPose({lid:0,latch:1});const a=reciprocal('front',w,h,[0,.316,.130]);assert.equal(a.object.name,'Actual recessed horizontal pull grip');assert.equal(a.object.userData.action,'lid');
  m.displayPose({lid:1,latch:1});const g=reciprocal('chamber',w,h,[0,.25,.023]);assert.equal(g.object.name,'Lower fixed white empty half-groove');assert.equal(g.object.userData.action,null);
  const side=bounds(find('Upper hinged pale side folded panel 1')).getCenter(new T.Vector3()).toArray();const close=reciprocal('chamber',w,h,side);assert.equal(close.object.name,'Upper hinged pale side folded panel 1');assert.equal(close.object.userData.action,'lid');
 }m.displayPose(REST)
});
test('view and fixture remain disjoint physical vs immutable original',()=>{
 assert.equal(availableView('gauge','physical'),false);assert.equal(availableView('gauge','direct'),true);assert.equal(availableView('chamber','history'),false);assert.equal(availableView('hinge','physical'),true);assert.throws(()=>viewPlan('overview',0,460));assert.throws(()=>viewPlan('front',255,NaN));
});
test('exact current owner/section/frame/canvas/labels/controls; duplicate or foreign identities rejected',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','mm-doc-root',p),s=make('SECTION','mm-doc-section',r),f=make('DIV','mm-doc-frame',s),cv=make('CANVAS','mm-doc-canvas',f),label=make('DIV','mm-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',latch:'BUTTON',lid:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'mm-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','mm-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.lid));cv.parentElement=s;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);cv.parentElement=f;
 doc.nodes.set(cv.id,make('CANVAS','wrong',f));assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);doc.nodes.set(cv.id,cv);
 records.lid.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.lid.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
