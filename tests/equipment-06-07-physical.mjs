import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,DRY_TRAVEL,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-07/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-07/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={left:1,right:1};
const widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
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
test('Exact original source bytes, metric cabinet and two retained historical PNG owners',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,661,105,5104,'6443dc05ae2fa763984ea46237eaedd3c6449e75c7e854f96b6b1ad766d78be5'],['history',1,661,105,6188,'39d6cbcfadda9ea9d48cdb46d4ddd4f365bbeb58d409da451276dbfbe277b0cf']]);
 for(const [r,n,t]of [[S.direct,53,8232],[S.history,57,11648]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t]);}
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[55,'mesh_22',0],[56,'mesh_23',1]]);
 const cabinet=S.direct.getObjectByName('Nominal_shell'),chart=S.direct.getObjectByName('Detached_chart');assert.ok(cabinet&&chart);assert.ok(bounds(chart).min.x>bounds(cabinet).max.x);const c=bounds(cabinet);near(c.getSize(new T.Vector3()).x,.23);near(c.getSize(new T.Vector3()).y,.063);near(c.getSize(new T.Vector3()).z,.16);
});
test('Grounded true nominal source shell and independently retained dry stroke and fixed exterior',()=>{
 m.displayPose(REST);const B=bounds(m.parts.shell),s=B.getSize(new T.Vector3());near(s.x,.23);near(s.y,.063);near(s.z,.16);near(B.min.y,0);
 assert.ok(bounds(root).max.z>.09&&bounds(root).min.z<-.08);assert.equal(all.length,93);assert.equal(new Set(all.map(o=>o.name)).size,all.length);assert.equal(m.labels.length,8);
 assert.deepEqual(Object.keys(m.parts),['shell','front','display','outlets','switches','left','right','rear','inlet','rocker','power','usb']);
 const stationary=solid.filter(o=>!ACTIONS.some(k=>descendant(o,m.parts[k]))).map(o=>[o,o.matrixWorld.elements.slice()]);
 const ids=all.map(o=>o.uuid),at=Object.fromEntries(ACTIONS.map(k=>[k,center(m.parts[k])])),N=new T.Vector3(0,0,1).transformDirection(m.parts.front.matrixWorld);
 for(const k of ACTIONS)for(let i=0;i<=32;i++){const p={left:k==='right'?1:i/32,right:k==='left'?0:i/32};m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);for(const [o,a]of stationary)assert.deepEqual(o.matrixWorld.elements,a);for(const k of ACTIONS)near(center(m.parts[k]).distanceTo(at[k].clone().addScaledVector(N,-DRY_TRAVEL*p[k])),0,1e-12)}
 m.displayPose(REST);
});
test('Actual indexed front guide and moving shaft bore clearance, finite retained shaft and cap seating',()=>{
 const f=m.parts.front,U=new T.Vector3(1,0,0).transformDirection(f.matrixWorld),V=new T.Vector3(0,1,0).transformDirection(f.matrixWorld),N=new T.Vector3(0,0,1).transformDirection(f.matrixWorld);let n=0;
 for(const [k,x]of [['left',-89],['right',-62]]){const shaft=by('Same retained dry '+k+' captured button shaft'),cap=by('Same retained dry '+k+' physical button cap'),guide=by('Fixed dry '+k+' button inner guide bore'),ring=by('Fixed dry '+k+' metallic face surround');
  for(let i=0;i<=32;i++){m.displayPose({...REST,[k]:i/32});const c=f.localToWorld(xyz(x,-14.8,-.5));n+=rad(shaft,guide,c,U,V,32,.00035);
   const axial=c.clone().addScaledVector(U,.000213).addScaledVector(V,.000177),a=span(shaft,axial,N),b=span(cap,axial,N);near(a[1]-b[0],.0001,1e-7);
   const t=i/32;if(t>.2){const y=3.9-.7*t+.025;const q=f.localToWorld(xyz(x,-14.8,y));n+=rad(cap,ring,q,U,V,32,.00060)}
  }
 }assert.ok(n>3000);m.displayPose(REST)
});
test('Actual 4 blind capped front stations and true independent panel apertures and stepped axial seats',()=>{
 const f=m.parts.front,N=new T.Vector3(0,0,1).transformDirection(f.matrixWorld);
 for(const [i,x]of [-22.7,11.73,45.08,78.66].entries()){let a=i+1,q=f.localToWorld(xyz(x,-5.3,0));const plate=by('Fixed satin front panel actual display and six round seats');assert.equal(line(plate,q,N).length,0);
  const cap=by('Same retained photographed white faceted passive closure '+a),washer=by('Fixed brushed front retaining washer position '+a),gasket=by('Fixed source colored gasket face position '+a),collar=by('Fixed metallic faceted collar true central bore position '+a),rear=by('Same retained opaque cap rear seat position '+a);
  assert.equal(line(washer,q,N).length,0);assert.equal(line(collar,q,N).length,0);assert.equal(first(q.clone().addScaledVector(N,.05),N.clone().negate()).object,cap);
  for(const x of [-.007,.007]){let p=q.clone().add(new T.Vector3(x,0,0));intervalOverlap(plate,washer,p,N,0);intervalOverlap(washer,gasket,p,N,0);intervalOverlap(gasket,collar,p,N,0);intervalOverlap(collar,rear,p,N,0);intervalOverlap(rear,cap,p,N,0)}
 }
 const q=f.localToWorld(xyz(-72.8,9.5,0));assert.equal(line(by('Fixed satin front panel actual display and six round seats'),q,N).length,0);assert.equal(first(q.clone().addScaledVector(N,.05),N.clone().negate()).object,by('Fixed dark unpowered display face'));
});
test('Actual passive rear apertures, opaque blind fixed backing and source rocker pivot capture',()=>{
 const s=m.parts.rear,N=new T.Vector3(0,0,1).transformDirection(s.matrixWorld),p=by('Fixed rear white sheet actual four passive openings');
 for(const [x,y,n]of [[-91,2,'Rear metal inlet opaque recessed blind backing'],[79,11,'Rear black fixed slightly angled rocker face'],[78,-4.5,'Rear passive dark round blank recess base'],[32,-18,'Rear square interface opaque blind recessed back']]){const q=s.localToWorld(xyz(x,y,0));assert.equal(line(p,q,N).length,0);const h=first(q.clone().addScaledVector(N,.05),N.clone().negate());assert.equal(h.object.name,n)}
 const rocker=by('Rear black fixed slightly angled rocker face'),r=m.parts.rocker,xx=new T.Vector3(1,0,0).transformDirection(r.matrixWorld);
 for(const x of [-8,8]){const pin=by('Fixed concealed rocker retaining pivot seat '+x),q=r.localToWorld(xyz(0,0,1.2));intervalOverlap(pin,rocker,q,xx,.0005);intervalOverlap(pin,by('Rear passive rocker true inner bezel'),q,xx,.0005)}
});
test('Eight current source-owned plaques exact actual backing and foremost named camera geometry',()=>{
 const vs={'Front plain documentary manufacturer identity':'front','Front plain documentary model identity':'front','Rear documentary inactive rocker caption':'rearDetail','Rear documentary nameplate':'rearDetail'};let n=0;
 for(const p of [REST,{left:1,right:1}]){m.displayPose(p);for(const o of m.labels){let owner;const normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);for(const x of [-.45,-.225,0,.225,.45])for(const y of [-.35,0,.35]){const q=o.localToWorld(new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0)),h=first(q.clone().addScaledVector(normal,.00001),normal.clone().negate());owner??=h.object;assert.equal(h.object,owner,o.name);assert.ok(h.distance>.00001&&h.distance<.0005);for(const [w,h]of [...widths,[840,656]]){const c=camera(vs[o.name]??'outputs',w,h),v=q.clone().project(c),r=new T.Raycaster();assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1);r.near=c.near;r.far=c.far;r.setFromCamera(v,c);assert.equal(r.intersectObject(root,true)[0].object,o,[o.name,w,h]);n++}}}}assert.equal(n,1200);m.displayPose(REST)
});
test('Current four viewport source reciprocal true native component targets',()=>{
 for(const [w,h]of widths)for(const [view,name]of [['controls','Same retained dry left physical button cap'],['controls','Same retained dry right physical button cap'],['outputs','Same retained photographed white faceted passive closure 2'],['controls','Fixed dark unpowered display face'],['inlet','Rear metal inlet narrow passive cylindrical relief'],['switch','Rear black fixed slightly angled rocker face'],['usb','Rear square interface mounted metallic outer lip']])assert.ok(targetPoint(view,name,w,h),[view,name,w,h])
});
test('Canonical independent dry toggle, fixed original view admission and invalid input',()=>{
 assert.deepEqual(ACTIONS,['left','right']);assert.deepEqual(transition(REST,'left'),{left:1,right:0});assert.deepEqual(transition({left:1,right:0},'right'),{left:1,right:1});assert.deepEqual(transition({left:1,right:1},'left'),{left:0,right:1});assert.equal(transition(REST,'outside'),null);for(const p of [{left:-1,right:0},{left:0,right:NaN},{left:.5,right:1},{left:0,right:0,extra:1}])assert.throws(()=>transition(p,'left'));assert.throws(()=>viewPlan('overview',0,458));
 for(const k of Object.keys(VIEWS)){assert.ok(availableView(k,'physical',REST));assert.ok(availableView(k,'physical',{left:1,right:1}));assert.equal(availableView(k,'direct'),['overview','front','side','rear'].includes(k))}
});
test('Actual closed source conservative contact graph has only one grounded assembly, no detached detail',()=>{
 m.displayPose(REST);let bb=solid.map(bounds),seen=new Set(),q=[0];seen.add(0);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&bb[q[j]].clone().expandByScalar(.000001).intersectsBox(bb[k])){seen.add(k);q.push(k)}assert.equal(seen.size,solid.length,[...solid.filter((o,i)=>!seen.has(i)).map(o=>o.name)]);assert.ok(bb.some(o=>Math.abs(o.min.y)<EPS));
});
test('Whole matched source and original models actually fit each exact camera across CSS widths',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of widths){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v].outsideVertices])}
 for(const p of [REST,OPEN,{left:.5,right:.5}]){m.displayPose(p);for(const [w,h]of widths){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v].outsideVertices])}}m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','mfcs-physical-doc-root',p),s=make('SECTION','mfcs-physical-doc-section',r),f=make('DIV','mfcs-physical-doc-frame',s),cv=make('CANVAS','mfcs-physical-doc-canvas',f),label=make('DIV','mfcs-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',left:'BUTTON',right:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'mfcs-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','mfcs-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.left));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.left,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.left.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.left.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-07/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-07/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-07/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original cabinet and ruler'));assert.ok(old.includes('/simulations/equipment/06-07/review/'));assert.ok(old.includes('Detailed physical review'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN,initialView='overview'){
 const source=readFileSync('src/lib/equipment/06-07/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','initialView','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view=initialView,hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v;events.push(v)},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['left','right'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,initialView,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['left',1050,'left'],['right',1050,'right']]){
  const initial=OPEN,next=transition(initial,action);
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
  const a=motionHarness(initial);a.command('left');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.left<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('left');a.raf(2000);a.cancel();a.command('left');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('left');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('left');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('left');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,787.5);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.left===0).length,0);
 const e=motionHarness(initial);e.command('left');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});


test('Exactly both source picker and label occlusion use current camera clipping',()=>{
 const src=readFileSync('src/lib/equipment/06-07/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});



test('Actual folded front upper/lower return closure and indexed side/pan/top/frame butt seats',()=>{
 m.displayPose(REST);let hits=0,newHits=0;const rr=new T.Raycaster();
 for(const sign of [-1,1]){
  const seat=by('Concealed continuous folded front side return '+sign*110.25),cheek=by('Fixed dark sloping opaque side cheek '+sign*113.75),frame=by('Fixed dark outer front perimeter true frame'),pan=by('Fixed grounded dark bottom pan'),top=by('Fixed white front upper sloping shell return'),f=m.parts.front,N=new T.Vector3(0,0,1).transformDirection(f.matrixWorld),d=X.clone().multiplyScalar(sign);
  for(let i=0;i<37;i++){const x=i===36?112.49:108+i*.125;for(let j=0;j<240;j++){const y=3+j*.25;rr.set(xyz(sign*x,y,200),Z.clone().negate());const h=pickVisible(rr,root);assert.ok(h&&h.point.z>.065,[sign,x,y,h?.object.name,h?.point.z]);if(h.object===seat)newHits++;hits++}}
  for(const y of [-25,-20,-10,0,10,20,27,28]){const q=f.localToWorld(xyz(0,y,-2.4)),a=span(seat,q,d),b=span(cheek,q,d);near(a[1],b[0],2e-9);near(a[1]-a[0],.0045,2e-9)}
  for(const z of [76.5,77,77.5]){const q=xyz(sign*110.25,0,z),a=span(seat,q,Y),b=span(pan,q,Y);near(a[0],b[1],2e-9)}
  for(const z of [66.9,67.2,67.5,67.8,68.1,68.3]){const q=xyz(sign*110.25,0,z),a=span(seat,q,Y),b=span(top,q,Y);near(a[1],b[0],2e-9)}
  for(const y of [-20,-10,0,10,20]){const q=f.localToWorld(xyz(sign*110.25,y,0)),a=span(seat,q,N),b=span(frame,q,N);near(a[1],b[0],4e-9)}
 }
 assert.equal(hits,17760);assert.equal(newHits,388);
});

test('Actual concealed rear returns butt inner sheet and cheek, no exposed coplanar exterior or interpenetration',()=>{
 m.displayPose(REST);const sheet=by('Fixed rear white sheet actual four passive openings'),rr=new T.Raycaster();let n=0;
 for(const sign of [-1,1]){
  // Rear local X is mirrored under its retained 180-degree Y rotation.
  const seat=by('Fixed rear shell return corner seat '+(-sign*110)),cheek=by('Fixed dark sloping opaque side cheek '+sign*113.75);
  for(const x of [107.6,108,109,110,111,112,112.4,112.49])for(let y=7.1;y<55.9;y+=.5){
   const q=xyz(sign*x,y,0),a=span(sheet,q,Z),b=span(seat,q,Z);
   near(a[0],-.08,2e-9);near(a[1],-.078,2e-9);near(b[0],a[1],2e-9);near(b[1],-.074,2e-9);
   rr.set(xyz(sign*x,y,-200),Z);const h=pickVisible(rr,root);assert.equal(h.object,sheet,[sign,x,y,h?.object.name]);near(h.point.z,-.08,2e-9);n++;
  }
  for(const y of [7.1,12,20,31,40,50,55.7])for(const z of [-77.8,-76,-74.2]){
   const q=xyz(0,y,z),d=X.clone().multiplyScalar(sign),a=span(seat,q,d),b=span(cheek,q,d);near(a[0],.1075,2e-9);near(a[1],.1125,2e-9);near(b[0],a[1],2e-9);near(b[1],.115,2e-9);
  }
 }
 assert.equal(n,1568);
});
