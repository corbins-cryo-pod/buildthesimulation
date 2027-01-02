import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,DOOR_TRAVEL,CARRIAGE_TRAVEL,BED_TRAVEL,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-02/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-02/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={door:1,carriage:0,bed:0},SHIFTED={door:1,carriage:1,bed:0},RAISED={door:1,carriage:0,bed:1};
const poses=[REST,OPEN,SHIFTED,RAISED,{door:1,carriage:1,bed:1},{door:.35,carriage:0,bed:0},{door:1,carriage:.65,bed:.35}],widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
const by=n=>{const a=all.filter(o=>o.name===n);assert.equal(a.length,1,n);return a[0]},near=(a,b,e=EPS)=>assert.ok(Math.abs(a-b)<=e,[a,b,e]),bounds=o=>new T.Box3().setFromObject(o,true);
const center=o=>o.getWorldPosition(new T.Vector3()),sha=b=>createHash('sha256').update(b).digest('hex');
function descendant(o,p){for(let q=o;q;q=q.parent)if(q===p)return true;return false}
function section(o,point,dir){const old=o.material.side;o.material.side=T.DoubleSide;try{ray.near=0;ray.far=Infinity;ray.set(point,dir);let out=[];for(const h of ray.intersectObject(o,false))if(!out.length||h.point.distanceTo(out.at(-1))>1e-8)out.push(h.point.clone());return out}finally{o.material.side=old}}
function line(o,c,d){return section(o,c.clone().addScaledVector(d,-.9),d).map(p=>p.clone().sub(c).dot(d))}
function span(o,c,d){const a=line(o,c,d);assert.equal(a.length,2,o.name);return a}
function rad(rod,sleeve,c,U,V,n=28,min=.00025){let cnt=0;for(let i=0;i<n;i++){
 const a=(i+.137)*Math.PI*2/n,d=U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a)),A=line(rod,c,d),B=line(sleeve,c,d);
 assert.equal(A.length,2,rod.name);assert.equal(B.length,4,sleeve.name);
 assert.ok(A[0]-B[1]>min&&B[2]-A[1]>min,[rod.name,sleeve.name,A,B,min]);cnt++}return cnt}
function intervalOverlap(a,b,c,d,min=0){const A=line(a,c,d),B=line(b,c,d);assert.equal(A.length%2,0,a.name);assert.equal(B.length%2,0,b.name);let k=-Infinity;for(let i=0;i<A.length;i+=2)for(let j=0;j<B.length;j+=2)k=Math.max(k,Math.min(A[i+1],B[j+1])-Math.max(A[i],B[j]));assert.ok(k>=min-EPS,[a.name,b.name,c.toArray(),A,B,k,min]);return k}
function first(origin,dir){const r=new T.Raycaster(origin,dir,0,5);return pickVisible(r,root)}
function camera(view,w,h,asset='physical'){const q=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(q.left,q.right,q.top,q.bottom,q.near,q.far);c.position.fromArray(q.eye);c.lookAt(new T.Vector3(...q.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.max(2,Math.ceil(lo[1]+1));y<=Math.min(h-2,Math.floor(hi[1]-1));y+=2)for(let x=Math.max(2,Math.ceil(lo[0]+1));x<=Math.min(w-2,Math.floor(hi[0]-1));x+=2)pts.push([x,y]);const rr=new T.Raycaster(),f=(x,y)=>{rr.near=c.near;rr.far=c.far;rr.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(rr,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Exact immutable original ruler, legacy GLB geometry and two historical image owners',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,580,100,6560,'cbab178299ce17d065a1cc2b12153451898c611d5666effb08b14cda17b58954'],['history',1,530,110,5004,'459a76db5188c21fd090972b3692a41cc331faa8b04818de964af083b6e8ef1a']]);
 for(const [r,n,t]of [[S.direct,28,2778],[S.history,34,8716]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t]);}
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[32,'mesh_20',0],[33,'mesh_21',1]]);near(bounds(S.history).min.y,.76);
});
test('Grounded closed main cabinet exact current OEM nominal XYZ, separate dock and all retained meshes across dry poses',()=>{
 m.displayPose(REST);const B=new T.Box3();root.children.filter(o=>o!==m.parts.dock).forEach(o=>B.union(bounds(o)));const s=B.getSize(new T.Vector3());near(s.x,.8);near(s.y,.5);near(s.z,.4);near(B.min.y,0);assert.ok(bounds(m.parts.dock).min.x>B.max.x+.03);near(bounds(m.parts.dock).min.y,0);
 const ids=all.map(o=>o.uuid),names=new Set();for(const o of all){assert.ok(!names.has(o.name),o.name);names.add(o.name);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))}
 for(const p of poses){m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));near(center(m.parts.door).y,p.door*DOOR_TRAVEL);near(center(m.parts.carriage).x,p.carriage*CARRIAGE_TRAVEL);near(center(m.parts.bed).y,p.bed*BED_TRAVEL)}
});
test('Actual vertical door guide slots keep same moving tongue captured without outer roof collision through 41 poses',()=>{
 const roof=by('Fixed upper enclosure roof molded volume'),front=by('Same moving transparent front glazing');let n=0;
 for(let i=0;i<=40;i++){m.displayPose({...REST,door:i/40});assert.ok(bounds(front).min.z>bounds(roof).max.z+.005);
 for(const x of [-393,393]){
 const tongue=by('Same moving rear captured guide tongue '+x),outer=by('Fixed guide exterior channel wall '+x),inner=by('Fixed guide inner channel wall '+x);const b=bounds(tongue),u=bounds(outer),v=bounds(inner),y=Math.max(b.min.y,u.min.y)+.015;
 const A=span(tongue,xyz(x,y*1000,-181),X),B=span(outer,xyz(x,y*1000,-181),X),C=span(inner,xyz(x,y*1000,-181),X);const G=[B,C].sort((a,b)=>a[0]-b[0]);assert.ok(A[0]-G[0][1]>.001&&G[1][0]-A[1]>.001);
 assert.ok(Math.min(b.max.y,u.max.y)-Math.max(b.min.y,u.min.y)>.17);assert.ok(bounds(by('Same moving outer side clear pane '+x)).min.x>bounds(roof).max.x+.004||bounds(by('Same moving outer side clear pane '+x)).max.x<bounds(roof).min.x-.004);n++;
 }}assert.equal(n,82);
});
test('True indexed transverse rail and bed guide clearance on actual retained sleeves through every dry pose, same inert coupon',()=>{
 let n=0;for(let i=0;i<=40;i++){const q={door:1,carriage:i/40,bed:i/40};m.displayPose(q);
 for(const x of [-138,138])for(const y of [364,386]){let o=by('Same through-bored carriage linear sleeve '+x+' '+y),r=by('Fixed transverse steel guide shaft '+y);n+=rad(r,o,center(o),Y,Z,12,.00020);assert.ok(bounds(o).min.x>bounds(r).min.x&&bounds(o).max.x<bounds(r).max.x)}
 for(const x of [-40,40]){let o=by('Same bed true guide bushing '+x),r=by('Fixed seated vertical bed guide shaft '+x);n+=rad(r,o,center(o),X,Z,12,.00020);assert.ok(bounds(o).min.y>bounds(r).min.y&&bounds(o).max.y<bounds(r).max.y)}
 const dish=by('Same inert circular flat 90 mm specimen'),rim=by('Same inert specimen rim'),ring=by('Same seated circular holder annulus'),top=by('Same metallic bed top seated on body');const y=q.bed*45;
 for(const x of [-43,43])for(const z of [-46,-44]){const P=xyz(x,180+y,z);near(span(dish,P,Y)[0],span(ring,P,Y)[1]);near(span(ring,P,Y)[0],span(top,P,Y)[1]);}
 near(bounds(dish).max.y,bounds(rim).min.y);for(let j=0;j<6;j++){const tip=by('Same capped inert nozzle silhouette '+j);assert.ok(bounds(tip).min.y-bounds(rim).max.y>.024)}
 }assert.equal(n,41*6*12);
});
test('Every physical plaque has one source backing surface at physically joined edge with reciprocal indexed source rays',()=>{
 let n=0;for(const p of [REST,OPEN,SHIFTED,RAISED]){
 m.displayPose(p);for(const o of m.labels){const normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);let owner;
 for(const x of [-.4,-.2,0,.2,.4])for(const y of [-.35,0,.35]){const v=new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0).applyMatrix4(o.matrixWorld),r=new T.Raycaster(v.clone().addScaledVector(normal,.00005),normal.clone().negate(),0,.002),h=pickVisible(r,root);assert.ok(h,o.name);owner??=h.object;assert.ok(h.object===owner,[o.name,h.object.name,owner.name]);assert.ok(h.distance>.00005&&h.distance<.0004,[o.name,h.distance]);n++}}}assert.equal(n,4*m.labels.length*15);
});
test('Whole matched native source camera fits each exact source asset and current dry poses at all four CSS widths',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of widths){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v].outsideVertices])}
 for(const p of [REST,OPEN,SHIFTED,RAISED]){m.displayPose(p);for(const [w,h]of widths){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v].outsideVertices])}}
});
test('Current clipped source native reciprocal owner locators, all four widths',()=>{
 const targets=[['door','Same moving transparent front glazing',REST,'door'],['gantry','Same moving source-family white printbox carrier',OPEN,'carriage'],['bed','Same white tapered bed body',OPEN,'bed'],['holder','Same inert circular flat 90 mm specimen',OPEN,null],['heads','Same head front white shell true narrow slot 2',OPEN,null],['dock','Independent tablet blank dark display insert',REST,null],['ports','Fixed rear round passive perforated fan grille',REST,null]];
 for(const [v,name,p,a]of targets){m.displayPose(p);assert.equal(by(name).userData.action,a);for(const [w,h]of widths)assert.ok(targetPoint(v,name,w,h),[v,name,w,h]);}
});
test('Only exact canonical safe dry poses/view constraints and inverse source transitions',()=>{
 assert.deepEqual(transition(REST,'door'),OPEN);assert.equal(transition(REST,'carriage'),null);assert.equal(transition(REST,'bed'),null);assert.deepEqual(transition(OPEN,'carriage'),SHIFTED);assert.deepEqual(transition(OPEN,'bed'),RAISED);assert.equal(transition(SHIFTED,'door'),null);assert.equal(transition(RAISED,'door'),null);
 assert.deepEqual(transition(SHIFTED,'carriage'),OPEN);assert.deepEqual(transition(RAISED,'bed'),OPEN);assert.deepEqual(transition(OPEN,'door'),REST);assert.equal(transition(REST,'invalid'),null);
 for(const q of [{},{door:0,carriage:1,bed:0},{door:Infinity,carriage:0,bed:0},{door:'1',carriage:0,bed:0}])assert.throws(()=>m.displayPose(q));
 assert.ok(!availableView('chamber','physical',REST));assert.ok(availableView('chamber','physical',OPEN));assert.ok(!availableView('holder','history',OPEN));m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','biox6-physical-doc-root',p),s=make('SECTION','biox6-physical-doc-section',r),f=make('DIV','biox6-physical-doc-frame',s),cv=make('CANVAS','biox6-physical-doc-canvas',f),label=make('DIV','biox6-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',door:'BUTTON',carriage:'BUTTON',bed:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'biox6-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','biox6-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.door));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.door,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.door.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.door.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-02/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-02/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-02/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original exterior and ruler'));assert.ok(old.includes('/simulations/equipment/06-02/review/'));assert.ok(old.includes('Distance between readouts'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN){
 const source=readFileSync('src/lib/equipment/06-02/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view='overview',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['door','carriage','bed'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['door',1800,'door'],['carriage',1450,'carriage'],['bed',1050,'bed']]){
  const initial=action==='door'?REST:OPEN,next=transition(initial,action);
  const a=motionHarness(initial);a.command(action);assert.equal(a.state().motion.start,100);
  const first=100+duration+400;a.raf(first);assert.deepEqual(a.frames[0].pose,initial);assert.equal(a.state().motion.elapsed,0);
  for(let j=1;j<=4;j++){a.raf(first+j*duration*3);assert.deepEqual(a.frames[j].canonical,initial);const t=j/4,k=t*t*(3-2*t);near(a.frames[j].pose[axis],initial[axis]+(next[axis]-initial[axis])*k,1e-12);if(j<4){assert.ok(a.state().motion);assert.equal(a.state().motion.elapsed,j*duration/4)}}
  assert.equal(a.frames.filter(f=>f.moving&&f.pose[axis]!==initial[axis]&&f.pose[axis]!==next[axis]).length,3);
  assert.deepEqual(a.state().pose,next);assert.equal(a.state().motion,null);assert.equal(a.queue.length,0);
  const part=axis;assert.equal(new Set(a.frames.slice(0,5).map(f=>JSON.stringify(f.transforms[part]))).size,5);
  const b=motionHarness(initial);b.command(action);b.raf(110);for(let j=1;j<=10;j++)b.raf(110+j*duration/10);
  assert.equal(b.state().motion,null);assert.deepEqual(b.state().pose,next);assert.equal(b.frames.filter(f=>f.moving).length,11);
 }
});
test('Exact source presentation clock never advances on failed, noncurrent, hidden or lost frames and stale queued RAF cannot advance a new command',()=>{
 const initial=OPEN;
 for(const condition of [{drawOK:false},{hidden:true},{lost:true},{owner:false},{generation:1}]){
  const a=motionHarness(initial);a.command('door');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.door<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('door');a.raf(2000);a.cancel();a.command('door');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('door');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('door');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('door');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,1350);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.door===0).length,0);
 const e=motionHarness(initial);e.command('door');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});


test('Exactly both source picker and label occlusion use current camera clipping',()=>{
 const src=readFileSync('src/lib/equipment/06-02/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});

test('Real indexed positive carriage/head/bed seat, solid casing return and supported rear opaque utility recesses',()=>{
 m.displayPose(OPEN);
 for(let i=0;i<6;i++){const x=(i-2.5)*46,plate=by('Same head rear seated magnetic mounting plate '+i),carrier=by('Same moving source-family white printbox carrier'),body=by('Same head inert main rear casing '+i),returnPlate=by('Same head seated intermediate perimeter return '+i),face=by('Same head front white shell true narrow slot '+i);
  for(const dx of [-12,12])for(const y of [356,366]){let c=xyz(x+dx,y,-60);near(span(plate,c,Z)[0],span(carrier,c,Z)[1]);intervalOverlap(plate,body,c,Z,.0009);}
  for(const dx of [-12,12])for(const y of [312,350]){const c=xyz(x+dx,y,-26);near(span(body,c,Z)[1],span(returnPlate,c,Z)[0]);near(span(returnPlate,c,Z)[1],span(face,c,Z)[0]);}
 }
 for(const x of [-38,38]){const o=by('Same bed positive carriage-to-platform support return '+x),c=xyz(x,150,-110);intervalOverlap(o,by('Same bed solid rear supported carriage plate'),c,Z,.0007);intervalOverlap(o,by('Same white tapered bed body'),c,Z,.0007)}
 const rear=by('Fixed rear opaque wall with true passive recesses');for(const [x,y]of [[-304,94],[291,113],[94,80],[129,80],[163,80]]){assert.equal(line(rear,xyz(x,y,-185),Z).length,0,[x,y]);const h=first(xyz(x,y,-500),Z);assert.ok(h,[x,y]);assert.ok(h.point.z<-.17,[x,y,h.object.name,h.point.z]);}
});
test('Conservative closed source AABB contact census contains only grounded cabinet and independent grounded tablet, no detached decorative solids',()=>{
 m.displayPose(REST);assert.equal(m.meshCount,238);assert.equal(m.labels.length,9);const bb=solid.map(bounds),seen=new Set(),groups=[],touch=(a,b)=>[0,1,2].every(i=>a.min.getComponent(i)<=b.max.getComponent(i)+1e-6&&b.min.getComponent(i)<=a.max.getComponent(i)+1e-6);
 for(let i=0;i<solid.length;i++)if(!seen.has(i)){const q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&touch(bb[q[j]],bb[k])){q.push(k);seen.add(k)}groups.push(q)}
 assert.deepEqual(groups.map(g=>g.length).sort((a,b)=>a-b),[8,221]);assert.ok(groups.every(g=>g.some(i=>Math.abs(bb[i].min.y)<EPS)));
});

test('Actual open interior inspection cameras have physically unobstructed near planes and the fixed gantry documentary context is fully visible across source widths and dry positions',()=>{
 const label=by('Fixed gantry documentary six position context');
 assert.equal(label.parent,m.parts.gantry);
 const wlist=[...widths,[840,656]];
 for(const p of [OPEN,SHIFTED,RAISED,{door:1,carriage:1,bed:1}]){m.displayPose(p);for(const [w,h]of wlist){
  for(const view of ['chamber','gantry','heads','bed']){
   const c=camera(view,w,h);near(c.top-c.bottom,VIEWS[view].height,1e-12);
   // The camera near plane is truly inside the aperture at both vertical
   // edges; not an arbitrary crop or disabled source shell/door.
   for(const nx of [-1,0,1])for(const ny of [-1,1]){const v=new T.Vector3(nx,ny,-1).unproject(c);assert.ok(v.y>.068&&v.y<.428&&v.z<.1945,[view,w,h,p,v.toArray()]);}
  }

  const bedCamera=camera('bed',w,h),bedLabel=by('Same bed documentary edge identity'),bedBody=by('Same white tapered bed body');
  for(const x of [-.44,-.22,0,.22,.44])for(const y of [-.4,0,.4]){
   const k=bedLabel.userData.label,v=new T.Vector3(k.w*x,k.h*y,0).applyMatrix4(bedLabel.matrixWorld).project(bedCamera);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,[w,h,p,x,y]);
   const r=new T.Raycaster();r.near=bedCamera.near;r.far=bedCamera.far;r.setFromCamera(new T.Vector2(v.x,v.y),bedCamera);assert.ok(r.intersectObject(root,true)[0]?.object===bedLabel,[w,h,p,x,y]);
  }
  const bp=xyz(49,150+p.bed*45,1.5).project(bedCamera),bx=(1+bp.x)*w/2,byy=(1-bp.y)*h/2;
  for(const rounded of [false,true])for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
   const r=new T.Raycaster();r.near=bedCamera.near;r.far=bedCamera.far;r.setFromCamera(new T.Vector2(2*((rounded?Math.round(bx):bx)+dx)/w-1,1-2*((rounded?Math.round(byy):byy)+dy)/h),bedCamera);assert.ok(pickVisible(r,root)?.object===bedBody,[w,h,p,dx,dy,rounded]);
  }
  const c=camera('gantry',w,h);
  for(const x of [-.44,-.33,-.22,-.11,0,.11,.22,.33,.44])for(const y of [-.4,-.2,0,.2,.4]){
   const k=label.userData.label,v=new T.Vector3(k.w*x,k.h*y,0).applyMatrix4(label.matrixWorld).project(c);assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1&&Math.abs(v.z)<1,[w,h,p,x,y]);
   const r=new T.Raycaster();r.near=c.near;r.far=c.far;r.setFromCamera(new T.Vector2(v.x,v.y),c);const hit=r.intersectObject(root,true)[0];assert.ok(hit?.object===label,[w,h,p,x,y,hit?.object.name]);
  }
 }}
 // Old V1 gantry context sample was obscured by the lifted pane. A
 // prospective source-only negative using the old camera proves the
 // corrected true optical plane (the fixed context remains source-backed).
 m.displayPose(OPEN);const bad=new T.OrthographicCamera(-.21,.21,.21,-.21,.002,12);bad.position.set(.09,.405,.176);bad.lookAt(new T.Vector3(.015,.37,-.075));bad.updateMatrixWorld(true);const q=label.getWorldPosition(new T.Vector3()).project(bad),ray=new T.Raycaster();ray.near=bad.near;ray.far=bad.far;ray.setFromCamera(new T.Vector2(q.x,q.y),bad);assert.notEqual(ray.intersectObject(root,true)[0]?.object.name,label.name);
});
