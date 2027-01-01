import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,MAX_LID,REST,VIEWS,PARTS,buildPhysical,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/04-12/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/04-12/source-geometry.mjs';
const mm=x=>x*.001,eps=2e-7,near=(a,b,e=eps)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const m=buildPhysical(),root=m.root;const all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});const by=name=>{const x=all.find(o=>o.name===name);assert.ok(x,name);return x};
const sha=x=>createHash('sha256').update(x).digest('hex');
const xyz=(x,y,z)=>new T.Vector3(mm(x),mm(y),mm(z));
const bounds=o=>new T.Box3().setFromObject(o,true);
function section(o,origin,dir){const old=o.material.side;o.material.side=T.DoubleSide;try{const ray=new T.Raycaster(origin,dir.clone().normalize());return ray.intersectObject(o,false).map(h=>h.point).filter((p,i,a)=>i===0||p.distanceTo(a[i-1])>1e-7)}finally{o.material.side=old}}
function ySection(name,x,z){return section(by(name),xyz(x,2000,z),new T.Vector3(0,-1,0)).map(p=>p.y);}
function zSection(name,x,y){return section(by(name),xyz(x,y,1500),new T.Vector3(0,0,-1)).map(p=>p.z);}
function seatY(below,above,x,z,point){const a=ySection(below,x,z),b=ySection(above,x,z);assert.ok(a.length>=2&&b.length>=2,[below,above,x,z]);near(a[0],mm(point));near(b.at(-1),mm(point));}
function seatZ(back,front,x,y,point){const a=zSection(back,x,y),b=zSection(front,x,y);assert.ok(a.length>=2&&b.length>=2,[back,front,x,y]);near(a[0],mm(point));near(b.at(-1),mm(point));}
const X=-244,Z=25,HZ=-198,Y=1085;
test('exact pinned direct, compressed and expanded historical source before decode; original detached board retained',async()=>{
 const a=readFileSync('public'+PINS.direct.url),h=readFileSync('public'+PINS.history.url),raw=gunzipSync(h);assert.equal(a.length,PINS.direct.bytes);assert.equal(sha(a),PINS.direct.sha);assert.equal(h.length,PINS.history.bytes);assert.equal(sha(h),PINS.history.sha);assert.equal(raw.length,PINS.history.rawBytes);assert.equal(sha(raw),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,59);assert.equal(H.length,305);assert.equal(D.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),9690);assert.equal(H.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),33408);assert.ok(D.find(o=>o.name==='Offline_gold_square'));assert.deepEqual(H.filter(x=>x.material.sourceImage!==null).map(x=>[x.path,x.material.sourceImage]),[[[303],0],[[304],1]]);assert.equal(s.images.length,2);
});
test('detailed authored exact finite geometry and source owner roster, no orphan solid mesh AABB',()=>{
 assert.equal(all.length,408);assert.equal(new Set(all.map(o=>o.name)).size,all.length);assert.equal(m.labels.length,5);let tri=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner));const g=o.geometry,a=g.attributes.position,n=g.attributes.normal;assert.ok(a.count>0&&n.count===a.count&&[...a.array,...n.array].every(Number.isFinite));tri+=(g.index?.count??a.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(k=>k>=0&&k<a.count));}
 assert.equal(tri,63270);
 const solids=all.filter(o=>!o.userData.label).map(o=>[o,bounds(o)]);for(const [o,b]of solids)assert.ok(solids.some(([v,a])=>o!==v&&b.clone().expandByScalar(eps).intersectsBox(a)),o.name);
 assert.deepEqual(Object.keys(m.parts),['base','bowl','tooling','wafer','lid']);
});
test('inferred closed dimensions and exact indexed whole camera coverage on both original and enhanced',async()=>{
 assert.deepEqual(DIMENSIONS,{width:.98,height:1.54,depth:.707,referenceDisc:.1,nominalHeater:.15});
 const s=await loadSources();for(const p of [s.direct,s.history,m.root]){const c=coverage(p,840,656);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p.name,v]);}
 const b=bounds(root);near(b.min.x,-.49);near(b.max.x,.49);near(b.min.y,0);near(b.max.y,1.539);near(b.min.z,-.35);near(b.max.z,.372);
});
test('same passive physical cabinet feet, plinth, deck, control and monitor physically seat in actual indexed sections',()=>{
 for(const [id,x,w]of [['Left',-244,492],['Right',252,476]])for(const sx of [-1,1])for(const z of [-278,278]){const xx=x+sx*(w/2-54)+1;seatY(id+' floor grounded rubber support '+sx+' '+z,id+' foot attachment steel collar '+sx+' '+z,xx,z,28);seatY(id+' foot attachment steel collar '+sx+' '+z,id+' stationary chassis plinth',xx,z,30);}
 seatY('Left stationary chassis plinth','Left graphite continuous front skin',-244,344,58);
 seatY('Left deck support cross rail','Left stainless work deck',-244,0,912);
 seatY('Right deck support cross rail','Right silver work deck',252,0,912);
 seatY('Right silver work deck','Monitor grounded stand foot',253,-102,952);
 seatY('Monitor grounded stand foot','Monitor stand vertical support',253,-125,970);
 const a=zSection('Monitor fitted dark rear case',253,1200),b=zSection('Monitor light front bezel',253,1200);near(a[0]-b.at(-1),.0005);
});
test('actual console module and controls/keys have backing, grille returns seat, no hovering control caps',()=>{
 for(const [i,y]of [[0,742],[1,624],[2,497],[3,365],[4,226],[5,125]])seatZ('Console bay stationary recessed backing','Console inert recessed blank module '+i,253,y,316);
 seatZ('Console identity and safety fascia','Observed emergency control mounting disk',403,862,350);
 seatZ('Observed emergency control mounting disk','Observed yellow passive cap collar',403,862,356);
 seatZ('Observed yellow passive cap collar','Observed red inactive relief stem',403,862,360);
 seatZ('Observed red inactive relief stem','Observed red inactive relief cap',403,862,366);
 seatY('Keyboard grounded pale tray','Passive keyboard fixed spacebar',244,198,970);
 for(let row=0;row<5;row++)for(let col=0;col<15;col++){if(row===4&&col>=4&&col<=10)continue;seatY('Keyboard grounded pale tray','Passive keyboard fixed key '+row+' '+col,104+col*20+.7,101+row*24,970);}
});
test('stationary chamber body, lower fixture, reference disc and seated split ring have actual axial contacts',()=>{
 seatY('Left stainless work deck','Stationary deck mounting disk',X+1,Z+.37,952);
 seatY('Stationary deck mounting disk','Stationary lower stainless cup floor',X+1,Z+.37,972);
 seatY('Stationary lower stainless cup floor','True circular stationary bowl wall',X+182,Z,988);
 seatY('Closed sealing shoulder stationary backing','Stationary sealing shoulder outer upper ring',X+198,Z,1083.8);
 seatY('Closed sealing shoulder stationary backing','Dark visible interfacial rim seated recess',X+191,Z,1083.8);
 seatY('Closed sealing shoulder stationary backing','Stationary sealing shoulder inner upper ring',X+181,Z,1083.8);
 seatY('Stationary lower stainless cup floor','Lower passive fixture support pedestal',X+1,Z+.37,988);
 seatY('Lower passive fixture support pedestal','Octagonal visible silver carrier',X+1,Z+.37,1036);
 seatY('Octagonal visible silver carrier','Central inert reference support shim',X+1,Z+.37,1046);
 seatY('Central inert reference support shim','Same inert nominal 100 mm reference disc',X+1,Z+.37,1056);
 near(bounds(m.parts.wafer).max.x-bounds(m.parts.wafer).min.x,.100);
});
test('all 46 actual indexed amber fixture apertures and true central opening, solid bridge samples and fixed tool seats',()=>{
 const ring=by('Amber tooling ring true concentric opening and 46 apertures');assert.equal(ring.userData.aperture.holes,46);
 const holes=[];for(let i=0;i<16;i++){const a=i*Math.PI/8;holes.push([111*Math.cos(a),111*Math.sin(a)]);}for(let i=0;i<30;i++){const a=i*Math.PI/15+.034;holes.push([129*Math.cos(a),129*Math.sin(a)]);}
 for(const [x,z]of [[0,0],...holes])assert.equal(section(ring,xyz(X+x,1200,Z+z),new T.Vector3(0,-1,0)).length,0,[x,z]);
 for(let k=0;k<24;k++){const a=k*Math.PI/12;const x=X+95*Math.cos(a),z=Z+95*Math.sin(a);seatY('Octagonal visible silver carrier',ring.name,x,z,1046);const q=ySection(ring.name,x,z);near(q[0],mm(1054));near(q.at(-1),mm(1046));}
 for(const [i,a]of [7*Math.PI/6,11*Math.PI/6,Math.PI/2].entries()){const x=X+124*Math.cos(a),z=Z+124*Math.sin(a);const q=ySection('Visible tooling retainer anchored body '+i,x,z);assert.ok(q.length>=2);near(q.at(-1),mm(1054));seatY(ring.name,'Visible tooling retainer anchored body '+i,x,z,1054);}
});
test('actual four stationary closure knobs form supported stacks and remain passive',()=>{
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=X+230*Math.cos(a)+1,z=Z+230*Math.sin(a);
  seatY('Left stainless work deck','Stationary closure post foot '+i,x,z,952);
  seatY('Stationary closure post foot '+i,'Stationary closure mount shaft '+i,x,z,968);
  seatY('Stationary closure mount shaft '+i,'Stationary closure mount upper sleeve '+i,x,z,1038);
  seatY('Stationary closure mount upper sleeve '+i,'Stationary black closure cap center '+i,x,z,1060);
  assert.equal(by('Stationary black closure cap center '+i).userData.action,null);
 }
});
test('actual shared hinge bores, fixed support and coaxial pin clearance; indexed section radial proof',()=>{
 for(const x of [X-96,X+96]){
  seatY('Left stainless work deck','Fixed rear hinge grounded seat plate '+x,x+1,-224,952);
  seatY('Fixed rear hinge grounded seat plate '+x,'Fixed rear hinge rising support post '+x,x+1,-214,972);
  const pin=by('Fixed shared passive hinge pin shaft '+x);
  for(const [s,xx]of [[by('Moving center hinge sleeve true bore '+x),x],...[-1,1].map(k=>[by('Fixed outer hinge sleeve true bore '+x+' '+k),x+k*22])]){
   assert.equal(section(s,xyz(xx-50,Y,HZ),new T.Vector3(1,0,0)).length,0);
   for(let i=0;i<72;i++){const a=i*Math.PI/36+.007,d=new T.Vector3(0,Math.cos(a),Math.sin(a)),o=xyz(xx+.37,Y,HZ),h=section(s,o,d),q=section(pin,o,d);assert.ok(h.length>=2&&q.length>=1);assert.ok(h[0].distanceTo(o)-q[0].distanceTo(o)>.00020);near(h.at(-1).distanceTo(o),mm(15),.00002);}
  }
  const move=bounds(by('Moving center hinge sleeve true bore '+x));for(const k of [-1,1]){const f=bounds(by('Fixed outer hinge sleeve true bore '+x+' '+k));near(k===1?f.min.x-move.max.x:move.min.x-f.max.x,.001);}
  const leaf=bounds(by('Moving rear hinge seat leaf '+x)),p=bounds(pin);assert.ok(leaf.min.y-p.max.y>.001);
 }
});
test('indexed continuous dry cover sweep and source exact same mesh identities at 257 poses; no non-hinge fixed body penetration',()=>{
 m.displayPose(REST);const moving=[],fixed=[];m.parts.lid.traverse(o=>{if(o.isMesh)moving.push(o)});const ids=moving.map(o=>o.uuid);
 const parent=m.parts.lid;const non=moving.filter(o=>o.userData.owner!=='hinge');const inv=parent.matrixWorld.clone().invert();let minY=Infinity,minZ=Infinity;
 for(const o of non){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);minY=Math.min(minY,p.y);minZ=Math.min(minZ,p.z);}}
 assert.ok(minY>=-eps&&minZ>=.01799,[minY,minZ]); // all source triangles are convex in this exact half-space.
 for(const o of all)if(!moving.includes(o)&&o.userData.owner!=='hinge'){const b=bounds(o);if(b.max.x>=-.449&&b.min.x<=-.039)fixed.push(o);}
 const fixedTop=Math.max(...fixed.map(o=>bounds(o).max.y));assert.ok(fixedTop<=mm(Y)+eps,fixedTop);
 for(let i=0;i<=256;i++){const u=i/256;m.displayPose({lid:u});near(parent.rotation.x,-MAX_LID*u,1e-12);
  assert.deepEqual(moving.map(o=>o.uuid),ids);assert.ok(Math.cos(MAX_LID*u)>=0&&Math.sin(MAX_LID*u)>=0);
  // Every non-hinge moving vertex remains above the exact fixed seam for all
  // angles, not just these checks; y'=y cos(t)+z sin(t), both terms nonnegative.
  const y=mm(Y)+minY*Math.cos(MAX_LID*u)+minZ*Math.sin(MAX_LID*u);assert.ok(y>=fixedTop-eps);
 }
 m.displayPose(REST);
});
test('same passive upper cover collar and visible plate through exact indexed axial seats',()=>{
 seatY('Moving lower cover lip with real hollow underside','Moving lower chamber skirt',X+184,Z,1107);
 seatY('Moving lower chamber skirt','Moving inert circular upper cover deck',X+184,Z,1169);
 seatY('Moving inert circular upper cover deck','Visible upper tower seated lower collar',X+1,Z+.37,1181);
 for(const [a,b,y]of [['Visible upper tower seated lower collar','Visible upper tower lower stepped housing',1221],['Visible upper tower lower stepped housing','Visible upper tower mid shoulder',1281],['Visible upper tower mid shoulder','Visible upper tower middle steel cylinder',1293],['Visible upper tower middle steel cylinder','Visible upper tower upper stepped collar',1371],['Visible upper tower upper stepped collar','Visible upper tall steel housing',1383],['Visible upper tall steel housing','Visible upper top cylinder shoulder ring',1501],['Visible upper top cylinder shoulder ring','Visible upper top cylinder neck',1507],['Visible upper top cylinder neck','Visible upper cap crown',1535]])seatY(a,b,X+1,Z+.37,y);
});
test('exact dry state domain, current source camera and semantic owner pick',()=>{
 assert.deepEqual(transition(REST,'lid'),{lid:1});assert.deepEqual(transition({lid:1},'lid'),REST);assert.equal(transition(REST,'temperature'),null);for(const bad of [{lid:-1},{lid:NaN},{lid:1.1},{lid:0,pressure:1}])assert.throws(()=>m.displayPose(bad));assert.throws(()=>transition({lid:.5},'lid'));
 assert.equal(availableView('tooling','physical',REST),false);assert.equal(availableView('tooling','physical',{lid:1}),true);assert.equal(availableView('board','direct'),true);assert.equal(availableView('board','physical'),false);
 const ray=new T.Raycaster(xyz(252,1210,800),new T.Vector3(0,0,-1));assert.equal(pickVisible(ray,root).object.name,'Monitor inactive blank inner glass');
 m.displayPose({lid:1});const r=new T.Raycaster(xyz(X,1500,Z),new T.Vector3(0,-1,0));assert.equal(pickVisible(r,root).object.name,'Same inert nominal 100 mm reference disc');
 m.displayPose(REST);for(const [w,h]of [[255,458],[325,458],[703,408],[1328,738]])for(const view of Object.keys(VIEWS)){const p=viewPlan(view,w,h);assert.ok(Number.isFinite(p.left)&&p.left<0&&p.right>0&&p.near>0&&p.far>p.near);}
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','evg-doc-root',p),s=make('SECTION','evg-doc-section',r),f=make('DIV','evg-doc-frame',s),cv=make('CANVAS','evg-doc-canvas',f),label=make('DIV','evg-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',lid:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'evg-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','evg-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.lid));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.lid,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.lid.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.lid.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/04-12/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/04-12/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/04-12/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(bondTemperature|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original static exhibit and square comparison'));assert.ok(old.includes('/simulations/equipment/04-12/review/'));assert.ok(old.includes('Compare two unit squares'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
test('actual fixed fork and moving hinge leaf supported through indexed sections, outside pin bore and seated in cover',()=>{
 m.displayPose(REST);
 for(const x of [X-96,X+96]){
  for(const k of [-1,1]){
   const xx=x+k*22+.37,z=HZ-8.5;const q=ySection('Fixed hinge fork cheek support '+x+' '+k,xx,z),w=ySection('Fixed outer hinge sleeve true bore '+x+' '+k,xx,z);assert.ok(q.length>=2&&w.length>=2);assert.ok(Math.min(q[0],w[0])-Math.max(q.at(-1),w.at(-1))>.002);
   const p=bounds(by('Fixed shared passive hinge pin shaft '+x));assert.ok(p.min.y-q[0]>.002);
  }
  const z=HZ+5,xx=x+.37,a=ySection('Moving center hinge sleeve true bore '+x,xx,z),b=ySection('Moving rear hinge seat leaf '+x,xx,z); assert.ok(a.length>=4&&b.length>=2);assert.ok(Math.min(a[0],b[0])-Math.max(a[1],b.at(-1))>.003);
  const q=ySection('Moving lower cover lip with real hollow underside',xx,-150),w=ySection('Moving rear hinge seat leaf '+x,xx,-150);assert.ok(q.length>=2&&w.length>=2);assert.ok(Math.min(q[0],w[0])-Math.max(q.at(-1),w.at(-1))>.010);
 }
});
test('360 native-style exact reciprocal source target rays across four CSS view sizes, passive and same lid action',()=>{
 const targets=[['controls',[252,1210,-45.5],0,'Monitor inactive blank inner glass',null],['chamber',[-244,1099,263],0,'Observed black U-shaped cover grip','lid'],['tooling',[-244,1058,25],1,'Same inert nominal 100 mm reference disc',null],['tooling',[-148,1054,25],1,'Amber tooling ring true concentric opening and 46 apertures',null],['hinge',[-340,1100,-198],1,'Moving rear hinge seat leaf -340',null]];
 for(const o of all)o.geometry.computeBoundingBox();let n=0;
 for(const [view,point,lid,name,action]of targets){m.displayPose({lid});const source=xyz(...point);for(const [w,h]of [[255,458],[325,458],[703,408],[1328,738]]){
  const p=viewPlan(view,w,h),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);const q=source.clone().project(c),x=(q.x+1)*w/2,y=(1-q.y)*h/2;assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1);
  for(let k=0;k<2;k++)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*((k?Math.round(x):x)+i)/w-1,1-2*((k?Math.round(y):y)+j)/h),c);const hit=pickVisible(r,root);assert.equal(hit?.object.name,name,[w,view,i,j]);assert.equal(hit.object.userData.action,action);n++}
 }}assert.equal(n,360);m.displayPose(REST);
});

test('exact opaque folded front returns close both lateral and top-console through-gaps; true indexed butt seats',()=>{
 m.displayPose(REST);
 for(const x of [100,250,400]){
  const q=pickVisible(new T.Raycaster(xyz(x,802,2000),new T.Vector3(0,0,-1)),root);assert.equal(q.object.name,'Console upper recessed module-to-fascia opaque return');near(q.point.z,.340);
  seatY('Console inert recessed blank module 0','Console upper recessed module-to-fascia opaque return',x,339.3,796);
  seatY('Console upper recessed module-to-fascia opaque return','Console identity and safety fascia',x,339.3,808);
 }
 for(const y of [200,500,850])for(const z of [336.5,337,337.5]){
  const a=pickVisible(new T.Raycaster(xyz(-2000,y,z),new T.Vector3(1,0,0)),root),b=pickVisible(new T.Raycaster(xyz(2000,y,z),new T.Vector3(-1,0,0)),root);assert.equal(a.object.name,'Left front post-to-skin opaque return -1');assert.equal(b.object.name,'Right front post-to-skin opaque return 1');near(a.point.x,-.49);near(b.point.x,.49);
 }
 for(const y of [200,500,850])for(const z of [338.5,339]){
  const a=pickVisible(new T.Raycaster(xyz(-2000,y,z),new T.Vector3(1,0,0)),root),b=pickVisible(new T.Raycaster(xyz(2000,y,z),new T.Vector3(-1,0,0)),root);assert.equal(a.object.name,'Left front post-to-skin opaque return -1');assert.equal(b.object.name,'Console frontal fixed upright 480');near(a.point.x,-.49);near(b.point.x,.49);
 }
 for(const [id,cx,w]of [['Left',-244,492],['Right',252,476]])for(const k of [-1,1]){
  const x=cx+k*(w/2-10)+.37,ret=id+' front post-to-skin opaque return '+k;
  seatZ(id+' grounded inner vertical post '+k+' 326',ret,x,500,336);
  seatZ(ret,id==='Left'?'Left graphite continuous front skin':'Console frontal fixed upright '+(k===-1?24:480),x,500,id==='Left'?340:338);
 }
});
test('monitor documentary caption uniformly rests on the single exact source glass surface',()=>{
 const l=by('Monitor blank documentary caption');for(let i=1;i<=5;i++)for(let j=1;j<=5;j++){
  const local=new T.Vector3((i/6-.5)*l.userData.label.w,(j/6-.5)*l.userData.label.h,0),p=l.localToWorld(local);const q=pickVisible(new T.Raycaster(p.clone().add(new T.Vector3(0,0,.01)),new T.Vector3(0,0,-1)),root);
  assert.equal(q.object.name,'Monitor inactive blank inner glass');near(p.z-q.point.z,.00015);
 }
});

test('mouse tray is separately grounded with actual indexed 3 mm or larger lateral separation',()=>{
 const tray=by('Keyboard grounded pale tray'),mouse=by('Fixed mouse inert silhouette');near(bounds(mouse).min.x-bounds(tray).max.x,.003);
 seatY('Right silver work deck','Fixed mouse inert silhouette',448.4,163.3,952);
 for(const y of [960,962,964,966]){const dir=new T.Vector3(1,0,0),a=section(tray,xyz(0,y,160),dir),b=section(mouse,xyz(0,y,160),dir);assert.ok(a.length>=2&&b.length>=2);assert.ok(b[0].x-a.at(-1).x>.002999);}
});

test('all16 radial rim fasteners genuinely buried across finite actual indexed footprint, visible radius retained',()=>{
 const ring=by('Closed sealing shoulder stationary backing');
 for(let i=0;i<16;i++){const a=i*Math.PI/8,d=new T.Vector3(Math.cos(a),0,Math.sin(a)),t=new T.Vector3(-Math.sin(a),0,Math.cos(a)),b=by('Stationary rim small outer fastener '+i);
  for(const off of [-1,0,1]){const o=xyz(X,1082,Z).addScaledVector(t,mm(off)),r=section(ring,o,d),q=section(b,o,d);assert.ok(r.length>=2&&q.length>=2);const outer=r.at(-1).clone().sub(o).dot(d),inner=q[0].clone().sub(o).dot(d),front=q.at(-1).clone().sub(o).dot(d);assert.ok(outer-inner>.0019,[i,off,outer,inner]);near(front,.208);}
 }
});

test('all64 actual source-mode indexed whole camera fits across four native-style CSS widths, original board fully visible',async()=>{
 const s=await loadSources();let n=0;for(const [asset,r,pose]of [['direct',s.direct,null],['history',s.history,null],['physical',s.physical.root,REST],['physical',s.physical.root,{lid:1}]]){
  if(pose)s.physical.displayPose(pose);r.updateMatrixWorld(true);const verts=[];r.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)verts.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));}});
  for(const [w,h]of [[255,458],[325,458],[703,408],[1328,738]])for(const view of ['overview','front','side','rear']){
   const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);const q=new T.Vector3();let outside=0;for(const v of verts){q.copy(v).project(c);if(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>1+1e-10)outside++}assert.equal(outside,0,[asset,pose?.lid,w,view]);n++;
  }
 }assert.equal(n,64);
});
test('exact original gold square remains a passive visible owner in the corrected direct front view',async()=>{
 const {direct:r}=await loadSources();r.updateMatrixWorld(true);for(const [w,h]of [[255,458],[325,458],[703,408],[1328,738]]){
  const p=viewPlan('front',w,h,'direct'),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);const q=new T.Vector3(.749,.831,.243).project(c),ray=new T.Raycaster();assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1);ray.setFromCamera(new T.Vector2(q.x,q.y),c);const hit=pickVisible(ray,r);assert.equal(hit?.object.name,'Offline_gold_square');assert.equal(hit.object.userData.action,undefined);
 }
});
