import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,DOOR_ANGLE,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-06/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-06/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={door:1};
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
test('Exact immutable original ruler, direct cabinet and two historical retained source images',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,513,109,6676,'5c2c8d4f239e85a82d49b16f00908781390bfb4a687131e88ffd21f53273cf18'],['history',1,557,110,8340,'c694251a7c8412271464998349bfdfa468fc3ba2e21315ed99c222f5fe8a7af0']]);
 for(const [r,n,t]of [[S.direct,15,6320],[S.history,140,20452]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t]);}
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[138,'mesh_50',0],[139,'mesh_51',1]]);
 near(bounds(S.history).min.y,0);near(bounds(S.history).max.y,2.053);const cabinet=S.direct.getObjectByName('nslab_dormant_cabinet'),ruler=S.direct.getObjectByName('detached_abstract_drawing_stand');assert.ok(cabinet&&ruler);assert.ok(bounds(ruler).max.x<bounds(cabinet).min.x);near(bounds(cabinet).getCenter(new T.Vector3()).x,.49);near(bounds(cabinet).getSize(new T.Vector3()).x,DIMENSIONS.width);
});
test('Actual grounded closed OEM nominal envelope, same retained meshes and no changing stationary part through 65 dry poses',()=>{
 m.displayPose(REST);const B=bounds(root),s=B.getSize(new T.Vector3());near(s.x,DIMENSIONS.width);near(s.y,DIMENSIONS.height);near(s.z,DIMENSIONS.depth);near(B.min.y,0);
 const ids=all.map(o=>o.uuid),names=new Set();for(const o of all){assert.ok(!names.has(o.name),o.name);names.add(o.name);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));assert.ok(o.material)}
 assert.deepEqual(Object.keys(m.parts),['base','shell','ports','controls','hinge','door','chamber','collector','module','specimen']);
 const stationary=Object.fromEntries(Object.entries(m.parts).filter(([k])=>k!=='door').map(([k,o])=>[k,o.matrixWorld.elements.slice()]));
 for(let i=0;i<=64;i++){const p={door:i/64};m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));near(m.parts.door.rotation.y,-DOOR_ANGLE*p.door,1e-12);for(const [k,a]of Object.entries(stationary))assert.deepEqual(m.parts[k].matrixWorld.elements,a);assert.ok(bounds(m.parts.door).min.z>=.4699997)}
 assert.ok(bounds(m.parts.door).max.z>1.4);m.displayPose(REST);
});
test('Actual indexed grounded profile foot, spindle, post and top rail/cabinet support, exact butt seats',()=>{
 m.displayPose(REST);let n=0;
 for(const x of [-575,575])for(const z of [-470,470]){
  const c=xyz(x,0,z),a=by('Grounded round elastomer leveler pad '+x+' '+z),b=by('Visible stationary metal leveling spindle '+x+' '+z),p=by('Grounded metal foot seating plate '+x+' '+z),leg=by('Genuine open slotted upright '+x+' '+z);
  near(span(a,c,Y)[0],0);near(span(a,c,Y)[1],span(b,c,Y)[0]);near(span(b,c,Y)[1],span(p,c,Y)[0]);near(span(p,c,Y)[1],span(leg,c,Y)[0]);
  for(const dx of [-18,18]){const v=xyz(x+dx,0,z+Math.sign(z)*11),rail=by('Nominal width supported upper crossrail '+Math.sign(z)*497.5);const R=line(rail,v,Y);assert.equal(R.length,4);assert.ok(R[1]-R[0]>.005&&R[3]-R[2]>.005);near(span(leg,v,Y)[1],R[0]);n++}
 }
 for(const z of [-476,476])for(const x of [-200,200]){const v=xyz(x,0,z),rail=by('Nominal width supported upper crossrail '+Math.sign(z)*497.5);const R=line(rail,v,Y);assert.equal(R.length,4);assert.ok(R[1]-R[0]>.005&&R[3]-R[2]>.005);near(R.at(-1),span(by('Fixed cabinet bottom supported floor skin'),v,Y)[0]);n++}
 assert.equal(n,12);
});
test('Actual indexed front and right viewing apertures, clear source pane thickness and moving dry optical path',()=>{
 m.displayPose(REST);const front=by('Fixed front sheet with actual chamber and both control apertures'),side=by('Fixed right sheet with actual rectangular observation aperture'),glass=by('Same moving clear front safety observation pane'),sideGlass=by('Fixed right actual clear glass observation pane');
 for(const x of [-150,0,150])for(const y of [1330,1455,1580]){const v=xyz(x,y,0);assert.equal(line(front,v,Z).length,0);const g=span(glass,v,Z);near(g[1]-g[0],.004);assert.equal(first(xyz(x,y,1000),Z.clone().negate()).object,glass)}
 for(const z of [-140,-21,100])for(const y of [1370,1480,1590]){const v=xyz(0,y,z);assert.equal(line(side,v,X).length,0);const g=span(sideGlass,v,X);near(g[1]-g[0],.004)}
 const h=first(xyz(0,1455,2000),Z.clone().negate());assert.equal(h.object,glass);m.displayPose(OPEN);const k=first(xyz(0,1455,2000),Z.clone().negate());assert.ok(k&&k.object!==glass&&!k.object.material.transparent);assert.equal(k.object.userData.owner,'chamber');m.displayPose(REST);
});
test('Every actual hinge sleeve retained coaxially around immutable pin through 65 source poses, no panel collision',()=>{
 let n=0;for(let i=0;i<=64;i++){m.displayPose({door:i/64});for(const y of [1200,1710]){
  const pin=by('Fixed left immutable hinge pin '+y),s=by('Same moving seated hinge middle sleeve '+y);n+=rad(pin,s,xyz(-500,y,490),X,Z,12,.00031);
  for(const d of [-23,23]){const q=by('Fixed hinge outer sleeve '+y+' '+d);if(d<0)assert.ok(bounds(q).max.y<bounds(s).min.y-.001);else assert.ok(bounds(q).min.y>bounds(s).max.y+.001)}
 }}assert.equal(n,65*2*12);m.displayPose(REST);
});
test('Actual source recessed display shoulder, mounting flange and lower readout positive physical support',()=>{
 const v=xyz(367.5,1010,0),fl=by('Upper screen actual rear retaining flange butt to satin plate'),plate=by('Upper seated satin control plate actual screen aperture');near(span(fl,v,Z)[1],span(plate,v,Z)[0]);
 const q=xyz(359,1010,0),back=by('Upper screen passive recessed opaque plastic back'),bridge=by('Upper screen actual inset bezel rear support shoulder'),bezel=by('Upper screen seated charcoal bezel true aperture');near(span(back,q,Z)[1],span(bridge,q,Z)[0]);near(span(bridge,q,Z)[1],span(bezel,q,Z)[0]);
 const u=xyz(-25,812,0),low=by('Lower recessed opaque readout tray backing'),returnPad=by('Lower readout true opaque support behind inset face'),face=by('Lower blank inactive black readout face');near(span(low,u,Z)[1],span(returnPad,u,Z)[0]);near(span(returnPad,u,Z)[1],span(face,u,Z)[0]);
});
test('Actual indexed stationary upper roll bore and immutable shaft, actual coupon and support seats, no dry electrode claim',()=>{
 m.displayPose(REST);const r=by('Same inert retained upper roller continuous shaft');
 for(const x of [-380,380])rad(r,by('Visible fixed upper dark bearing arm true bore '+x),xyz(x,1605,-95),Y,Z,24,.0012);
 for(const z of [-130,-100])for(const x of [-60,60]){const c=xyz(x,1205,z),tray=by('Fixed lower source visible supported horizontal metal tray'),seat=by('Fixed lower visible specimen support seat'),coupon=by('Same neutral inert substrate comparison strip');near(span(tray,c,Y)[1],span(seat,c,Y)[0]);near(span(seat,c,Y)[1],span(coupon,c,Y)[0])}
});
test('Actual closed source conservative contact graph has only one grounded assembly, no detached detail',()=>{
 m.displayPose(REST);let bb=solid.map(bounds),seen=new Set(),q=[0];seen.add(0);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&bb[q[j]].clone().expandByScalar(.000001).intersectsBox(bb[k])){seen.add(k);q.push(k)}assert.equal(seen.size,solid.length,[...solid.filter((o,i)=>!seen.has(i)).map(o=>o.name)]);assert.ok(bb.some(o=>Math.abs(o.min.y)<EPS));
});
test('Actual closed indexed external hanging cable sample surfaces never enter stand, shell, hinge, control solids',()=>{
 m.displayPose(REST);let c=by('Observed unpowered exterior hanging cable silhouette'),a=c.geometry.attributes.position,ix=c.geometry.index,points=[],dir=new T.Vector3(.912,.32,.254).normalize();
 for(let i=0;i<a.count;i++)points.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(c.matrixWorld));
 for(let i=0;i<ix.count;i+=3){let p=new T.Vector3();for(let j=0;j<3;j++)p.add(new T.Vector3().fromBufferAttribute(a,ix.getX(i+j)));points.push(p.multiplyScalar(1/3).applyMatrix4(c.matrixWorld))}
 assert.ok(points.length>1000);for(const o of solid.filter(o=>['base','shell','hinge','controls'].includes(o.userData.owner))){const b=bounds(o);for(const v of points)if(b.containsPoint(v)){const H=section(o,v,dir).filter(p=>p.distanceTo(v)>1e-7);assert.equal(H.length%2,0,[o.name,v.toArray()])}}
});
test('All nine actual source plaques exact single underlying backing through both door poses and visible source-camera foreground at each width',()=>{
 const vs={'Front documentary maker identity':'front','Right documentary model family identity':'side','Upper display inert documentary legend':'controls','Lower readout documentary nonoperation label':'controls','Fixed lower left documentary warning plaque':'front','Fixed lower right documentary warning plaque':'front','Fixed door side documentary caution':'front','Lower chamber documentary nonoperation plaque':'module','Same inert specimen documentary identity':'specimen'};assert.equal(m.labels.length,9);let n=0;
 for(const p of [REST,OPEN]){m.displayPose(p);for(const o of m.labels){const normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);let owner;for(const x of [-.4,-.2,0,.2,.4])for(const y of [-.35,0,.35]){const v=new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0).applyMatrix4(o.matrixWorld),r=new T.Raycaster(v.clone().addScaledVector(normal,.00005),normal.clone().negate(),0,.002),h=pickVisible(r,root);assert.ok(h,o.name);owner??=h.object;assert.ok(h.object===owner,[o.name,h.object.name,owner.name]);assert.ok(h.distance>.00005&&h.distance<.0005,[o.name,h.distance]);n++}}}assert.equal(n,270)
 let visible=0;for(const o of m.labels){const view=vs[o.name],p=['module','specimen'].includes(view)?OPEN:REST;m.displayPose(p);for(const [w,h]of [...widths,[840,656]]){const c=camera(view,w,h);for(const x of [-.4,-.2,0,.2,.4])for(const y of [-.35,0,.35]){const v=new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1,[o.name,view,w,h,v.toArray()]);const rr=new T.Raycaster();rr.near=c.near;rr.far=c.far;rr.setFromCamera(v,c);const hit=rr.intersectObject(root,true).find(h=>h.object.visible);assert.equal(hit?.object,o,[o.name,view,w,h,hit?.object.name]);visible++}}}assert.equal(visible,675);m.displayPose(REST);
});
test('Whole matched source and original models actually fit each exact camera across CSS widths',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of widths){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v].outsideVertices])}
 for(const p of [REST,OPEN,{door:.5}]){m.displayPose(p);for(const [w,h]of widths){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v].outsideVertices])}}m.displayPose(REST);
});
test('Current clipped source native reciprocal targets 7 exact owners and 4 CSS widths',()=>{
 const targets=[['door','Same retained right source door grip',REST,'door'],['controls','Upper display blank dark inactive insert',REST,null],['ports','Right passive red mushroom marker',REST,null],['collector','Observed upper inactive dark cylindrical roll body',OPEN,null],['module','Same source visible white central inert lower enclosure body',OPEN,null],['specimen','Same neutral inert substrate comparison strip',OPEN,null],['frame','Grounded round elastomer leveler pad 575 470',REST,null]];
 for(const [v,name,p,a]of targets){m.displayPose(p);assert.equal(by(name).userData.action,a);for(const [w,h]of widths)assert.ok(targetPoint(v,name,w,h),[v,name,w,h]);}m.displayPose(REST)
});
test('Only one bounded canonical dry door transition and source named-view fallback admissibility',()=>{
 assert.deepEqual(transition(REST,'door'),OPEN);assert.deepEqual(transition(OPEN,'door'),REST);assert.equal(transition(REST,'collector'),null);assert.equal(transition(REST,'start'),null);
 for(const p of [{},{door:2},{door:Infinity},{door:'1'},{door:0,stage:1}])assert.throws(()=>m.displayPose(p));assert.throws(()=>transition({door:.5},'door'));assert.ok(availableView('chamber','physical',OPEN));assert.ok(!availableView('chamber','physical',REST));assert.ok(!availableView('collector','history',OPEN));assert.ok(availableView('instrument','physical',REST));
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','nslab-physical-doc-root',p),s=make('SECTION','nslab-physical-doc-section',r),f=make('DIV','nslab-physical-doc-frame',s),cv=make('CANVAS','nslab-physical-doc-canvas',f),label=make('DIV','nslab-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',door:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'nslab-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','nslab-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.door));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.door,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.door.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.door.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-06/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-06/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-06/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original cabinet and ruler'));assert.ok(old.includes('/simulations/equipment/06-06/review/'));assert.ok(old.includes('Read-only drawing ruler'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN,initialView='overview'){
 const source=readFileSync('src/lib/equipment/06-06/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','initialView','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view=initialView,hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v;events.push(v)},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['door'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,initialView,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['door',1800,'door']]){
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
 const src=readFileSync('src/lib/equipment/06-06/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});


test('Exact source direct close from open bay publishes automatic instrument view before first native RAF',()=>{
 const a=motionHarness(OPEN,'chamber');a.command('door');assert.deepEqual(a.events,['instrument']);assert.equal(a.queue.length,1);a.raf(3000);assert.deepEqual(a.frames[0].pose,OPEN);for(let i=1;i<=4;i++)a.raf(3000+i*2000);assert.deepEqual(a.state().pose,REST)
});

test('Actual open chamber source macro stays between physical deck and ceiling in named vertical span',()=>{
 m.displayPose(OPEN);const deck=by('Fixed supported pale interior chamber deck'),roof=by('Fixed upper chamber interior pale ceiling');let n=0;
 for(const [w,h]of [...widths,[840,656]]){const c=camera('chamber',w,h);near(c.top-c.bottom,.68,1e-12);
  for(const y of [-.99,-.5,0,.5,.99]){const rr=new T.Raycaster();rr.near=c.near;rr.far=c.far;rr.setFromCamera(new T.Vector2(0,y),c);assert.ok(rr.ray.origin.y>bounds(deck).max.y&&rr.ray.origin.y<bounds(roof).min.y,[w,h,y,rr.ray.origin.y]);const hit=pickVisible(rr,root);assert.ok(hit&&['chamber','collector','module','specimen'].includes(hit.object.userData.owner),[w,h,y,hit?.object.name]);n++}
 }assert.equal(n,25);m.displayPose(REST)
});

test('Exact actual closed indexed cable strips have separated nonadjacent surfaces and retained return-path clearance',()=>{
 m.displayPose(REST);const cable=by('Observed unpowered exterior hanging cable silhouette'),a=cable.geometry.attributes.position,N=10,K=184;assert.equal(a.count,(K+1)*(N+1)+2*(N+1));
 const rings=[],center=[],radius=[];for(let i=0;i<=K;i++){const v=[];for(let j=0;j<N;j++)v.push(new T.Vector3().fromBufferAttribute(a,i*(N+1)+j).applyMatrix4(cable.matrixWorld));const p=v.reduce((x,y)=>x.add(y),new T.Vector3()).divideScalar(N);rings.push(v);center.push(p);radius.push(Math.max(...v.map(x=>x.distanceTo(p))))}
 // Each indexed strip triangle is contained in the convex hull of its two
 // actual vertex rings. The ring centres' segment enlarged by radius
 // bounds that hull. For close local bands, an exact vertex separating
 // plane proves the actual indexed triangles disjoint without approximation.
 function ptSeg(p,a,b){const v=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(v)/v.lengthSq()));return p.distanceTo(a.clone().addScaledVector(v,t))}
 function segDist(a,b,c,d){const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),den=A*C-B*B;
  let best=Math.min(ptSeg(a,c,d),ptSeg(b,c,d),ptSeg(c,a,b),ptSeg(d,a,b));
  if(den>1e-18){const s=(B*E-C*D)/den,t=(A*E-B*D)/den;if(s>=0&&s<=1&&t>=0&&t<=1)best=Math.min(best,a.clone().addScaledVector(u,s).distanceTo(c.clone().addScaledVector(v,t)))}return best
 }
 let pairs=0,local=0,least=Infinity;for(let i=0;i<K;i++)for(let j=i+2;j<K;j++){
  const bound=segDist(center[i],center[i+1],center[j],center[j+1])-Math.max(radius[i],radius[i+1])-Math.max(radius[j],radius[j+1]);
  if(bound<.00015){
   const d=center[j].clone().sub(center[i+1]).normalize(),L=[...rings[i],...rings[i+1]].map(x=>x.dot(d)),R=[...rings[j],...rings[j+1]].map(x=>x.dot(d)),gap=Math.min(...R)-Math.max(...L);
   assert.ok(gap>.001,[i,j,gap,bound]);least=Math.min(least,gap);local++
  }else assert.ok(bound>=.00015);pairs++
 }assert.equal(pairs,(K-1)*(K-2)/2);assert.ok(local>0&&least>.001);
 // Independent actual indexed sections cover the old self-intersection
 // witnesses as well as lower and upper visible return branches.
 for(const y of [230,300,405,505,535,543]){const x=line(cable,xyz(550,y,466),X);assert.equal(x.length,4,[y,x]);assert.ok(x[2]-x[1]>.012,[y,x]);assert.ok(x[1]-x[0]>.006&&x[3]-x[2]>.006)}
 near(center[0].x,.505,1e-6);near(center[0].y,1.133,1e-6);near(center[0].z,.481,1e-6);
 near(center.at(-1).x,.594,1e-6);near(center.at(-1).y,.555,1e-6);near(center.at(-1).z,.476,1e-6);
});
