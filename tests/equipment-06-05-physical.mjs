import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,DOOR_ANGLE,DRUM_ANGLE,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-05/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-05/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={door:1,drum:0},ALTERNATE={door:1,drum:1};
const poses=[REST,OPEN,ALTERNATE,{door:.35,drum:0},{door:1,drum:.65}],widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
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

test('Exact immutable original rectangle stand and solver assets, direct metric and historical source PNG bodies',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,555,90,6596,'a23081b9fc1ba1f7570e69e4cb4fc68975f8d9cf63b3586af57d2c89b8c5ea2f'],['history',1,588,110,6248,'64a38559ce32e1162db8b2dd07e5619eac932a1637c630316c72b66a24e60314']]);
 for(const [r,n,t]of [[S.direct,53,8823],[S.history,97,15636]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t])}
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[49,'mesh_22',0],[96,'mesh_35',1]]);near(bounds(S.history).min.y,.72);assert.ok(S.direct.getObjectByName('Offline_gold_rect'));
});
test('Nominal OEM external body vs documented small protruding details; all source actual finite indexed same meshes',()=>{
 m.displayPose(REST);const roof=by('Nominal broad gray roof cover'),main=by('Opaque continuous sloping lower cabinet'),s= bounds(roof).getSize(new T.Vector3());near(s.x,DIMENSIONS.width);near(bounds(root).min.y,0);near(bounds(root).max.y,DIMENSIONS.height);near(bounds(main).getSize(new T.Vector3()).z,DIMENSIONS.depth);
 assert.equal(m.meshCount,159);assert.equal(m.labels.length,13);const ids=all.map(o=>o.uuid),names=new Set();for(const o of all){assert.ok(!names.has(o.name),o.name);names.add(o.name);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))}
 for(const p of poses){m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));near(m.parts.door.rotation.x,p.door*DOOR_ANGLE);near(m.parts.drum.rotation.x,p.drum*DRUM_ANGLE);near(center(m.parts.drum).y,.805)}
});
test('Actual true front and side aperture sections, retained clear panes and seat gaskets; no solid optical impostor',()=>{
 for(const p of [REST,OPEN,ALTERNATE]){m.displayPose(p);const door=m.parts.door,D=by('Same gray front access frame with genuine viewing aperture'),G=by('Same captive front dark window retaining gasket'),P=by('Same transparent front documentary window'),d=X.clone().transformDirection(door.matrixWorld),normal=Z.clone().transformDirection(door.matrixWorld);
  for(const yy of [-450,-306,-160]){const c=xyz(-14,yy,0).applyMatrix4(door.matrixWorld),F=line(D,c,d),R=line(G,c,d),A=span(P,c,d);assert.equal(F.length,4);assert.equal(R.length,4);near(F[1],R[0]);near(R[1],A[0]);near(A[1],R[2]);near(R[3],F[2]);assert.equal(line(D,c,normal).length,0);assert.equal(line(G,c,normal).length,0);assert.equal(line(P,c,normal).length,2);}
  for(const side of [-1,1])for(const y of [480,622,760]){const c=xyz(side*381,y,-84),F=line(by('Fixed '+(side<0?'left':'right')+' silver side wall true window aperture'),c,Z),R=line(by('Fixed seated smoked side window retaining gasket '+side),c,Z),A=span(by('Fixed side smoked clear glass '+side),c,Z);assert.equal(F.length,4);assert.equal(R.length,4);near(F[1],R[0]);near(R[1],A[0]);near(A[1],R[2]);near(R[3],F[2]);}
 }
});
test('True indexed stationary hinge pins, hollow moving/fixed barrels, axial separation and full sash/roof clearance across 41 retained dry poses',()=>{
 let n=0;for(let i=0;i<=40;i++){m.displayPose({...REST,door:i/40});const roof=by('Nominal broad gray roof cover');for(const x of [-319,319]){
 const pin=by('Fixed hinge pin '+x),moving=by('Same moving hollow hinge center sleeve '+x);n+=rad(pin,moving,xyz(x,955,302),Y,Z,16,.00013);
 for(const dx of [-16,16]){const fixed=by('Fixed hollow hinge barrel '+x+' '+dx);n+=rad(pin,fixed,xyz(x+dx,955,302),Y,Z,8,.00013);assert.ok(bounds(fixed).min.x>bounds(pin).min.x&&bounds(fixed).max.x<bounds(pin).max.x);assert.ok(dx<0?bounds(moving).min.x-bounds(fixed).max.x>.0019:bounds(fixed).min.x-bounds(moving).max.x>.0019)}
 for(const o of solid.filter(o=>descendant(o,m.parts.door)))assert.ok(bounds(o).max.y<bounds(roof).min.y-.003,[i,o.name,bounds(o).max.y]);
 }}assert.equal(n,41*2*(16+2*8));
 m.displayPose(REST);for(const x of [-319,319]){
 const leaf=by('Same moving hinge leaf seated in sash '+x),sash=by('Same gray front access frame with genuine viewing aperture'),sleeve=by('Same moving hollow hinge center sleeve '+x);
 intervalOverlap(leaf,sash,xyz(x,945,302),Y,.006);intervalOverlap(leaf,sleeve,xyz(x,947.5,302),Y,.0008);
 for(const dx of [-16,16]){const a=by('Fixed hinge leaf to structural roof seam '+x+' '+dx);intervalOverlap(a,by('Fixed hollow hinge barrel '+x+' '+dx),xyz(x+dx,962,302),Y,.0008);intervalOverlap(a,by('Nominal broad gray roof cover'),xyz(x+dx,968,302),Y,.0029);}
 }
});
test('Actual exact passive silver horizontal pull captured by shaped black bracket and closed source sash',()=>{
 m.displayPose(REST);const handle=by('Same full width captured silver horizontal pull'),s=span(handle,xyz(0,345,331),X);near(s[0],-.301);near(s[1],.301);
 for(const x of [-316,316]){const o=by('Same shaped passive black handle bracket '+x),c=xyz(0,345,331),A=span(o,c,X);near(x<0?A[1]:A[0],x<0?s[0]:s[1]);const p=xyz(x,345,308),B=span(o,p,Z),D=span(by('Same gray front access frame with genuine viewing aperture'),p,Z);near(B[0],D[1]);}
});
test('Actual indexed retained drum and fixed true support bores, positive clearance, axial capture through 41 inert orientations',()=>{
 let n=0;for(let i=0;i<=40;i++){m.displayPose({door:1,drum:i/40});for(const x of [-102,102]){const s=Math.sign(x),axis=by('Same passive captured axle '+(s<0?'left':'right')+' profile'),bracket=by('Fixed true bored collector external support drop bracket '+x),collar=by('Fixed exterior bored collar seat '+x),cap=by('Same passive retained axle end stop '+(s*118));
 n+=rad(axis,bracket,xyz(x,805,-55),Y,Z,16,.00027);n+=rad(axis,collar,xyz(x+s*13,805,-55),Y,Z,12,.00027);assert.ok(bounds(cap).min.x>bounds(collar).max.x||bounds(cap).max.x<bounds(collar).min.x);
 const p=xyz(0,807,-55),a=span(axis,p,X),D=span(by('Same seated external drum end cap '+(s*74)),p,X),E=span(cap,p,X);near(s<0?a[1]:a[0],s<0?D[0]:D[1]);near(s<0?a[0]:a[1],s<0?E[1]:E[0]);
 const f=span(by('Fixed collector overhead documentary cross support'),xyz(x,930,-55),Y),B=line(bracket,xyz(x,930,-55),Y);near(B.at(-1),f[0]);
 }const body=by('Same inert nominal 100 by 150 millimetre drum body');near(bounds(body).getSize(new T.Vector3()).x,.146);near(bounds(m.parts.drum).max.x,.119);near(bounds(m.parts.drum).min.x,-.119);
 const axisBody=span(body,xyz(0,807,-55),X);for(const x of [-74,74]){const A=span(by('Same seated external drum end cap '+x),xyz(0,807,-55),X);near(x<0?A[1]:A[0],x<0?axisBody[0]:axisBody[1]);}
 }assert.equal(n,41*2*(16+12));m.displayPose(OPEN);for(const x of [-110,110]){const c=xyz(x,953,-55),S=span(by('Fixed seated upper collector support post '+x),c,Y),R=span(by('Nominal broad gray roof cover'),c,Y),C=span(by('Fixed collector overhead documentary cross support'),c,Y);near(S[0],C[1]);near(S[1],R[0]);}
});
test('True fixed pale support post feet, top deck, roof dome and passive external side cap butt seats',()=>{
 m.displayPose(REST);for(const x of [-147,147]){const c=xyz(x,400,-74),f=span(by('Fixed passive post lower foot '+x),c,Y),p=span(by('Fixed passive support post '+x),c,Y),t=span(by('Fixed pale upper documentary support deck'),c,Y),b=span(by('Fixed pale mounting plinth'),c,Y);near(f[0],b[1]);near(p[0],f[1]);near(p[1],t[0]);}
 for(let i=0;i<7;i++){const c=xyz(390,270,-202+i*62),a=span(by('Fixed closed exterior connector seating collar '+i),c,X),b=span(by('Fixed opaque exterior capped connector '+i),c,X),d=span(by('Fixed closed connector visible external face '+i),c,X),s=span(by('Fixed right side connector mounting strip'),c,X);near(a[0],s[1]);near(a[1],b[0]);near(b[1],d[0]);}
 const c=xyz(155,1000,-189),roof=span(by('Nominal broad gray roof cover'),c,Y),base=span(by('Fixed beacon external steel mounting disk'),c,Y),rim=span(by('Fixed beacon lower dark retaining ring'),c,Y),band=span(by('Fixed amber inactive beacon cylindrical housing'),c,Y);near(roof[1],base[0]);near(base[1],rim[0]);near(rim[1],band[0]);near(bounds(by('Fixed amber inactive beacon upper dome')).min.y,bounds(by('Fixed amber inactive beacon cylindrical housing')).max.y);near(bounds(root).max.y,1.04);
});
test('All authored source plaque planes have actual single indexed physical backing along finite 15-point source rays in all retained poses',()=>{
 let n=0;for(const p of [REST,OPEN,ALTERNATE]){m.displayPose(p);for(const o of m.labels){const normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);let owner;for(const x of [-.4,-.2,0,.2,.4])for(const y of [-.35,0,.35]){const v=new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0).applyMatrix4(o.matrixWorld),r=new T.Raycaster(v.clone().addScaledVector(normal,.00005),normal.clone().negate(),0,.002),h=pickVisible(r,root);assert.ok(h,o.name);owner??=h.object;assert.ok(h.object===owner,[o.name,h.object.name,owner.name]);assert.ok(h.distance>.00005&&h.distance<.0004,[o.name,h.distance]);n++}}}assert.equal(n,3*m.labels.length*15);
});
test('Whole matched views fit actual indexed original direct/history and retained dry poses at four source viewport widths plus matched proof',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of [...widths,[840,656]]){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v].outsideVertices])}
 for(const p of [REST,OPEN,ALTERNATE]){m.displayPose(p);for(const [w,h]of [...widths,[840,656]]){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v].outsideVertices])}}
});
test('Current source owner and native reciprocally visible actual target in each named view all four widths',()=>{
 const targets=[['door','Same transparent front documentary window',REST,'door'],['drum','Same inert nominal 100 by 150 millimetre drum body',OPEN,'drum'],['controls','Passive large red emergency-form silhouette',REST,null],['ports','Fixed opaque exterior capped connector 3',REST,null],['support','Fixed pale upper documentary support deck',OPEN,null],['beacon','Fixed amber inactive beacon upper dome',REST,null]];
 for(const [v,name,p,a]of targets){m.displayPose(p);assert.equal(by(name).userData.action,a);for(const [w,h]of widths)assert.ok(targetPoint(v,name,w,h),[v,name,w,h]);}
});
test('Exact source bounded documentary pose constraints and reciprocal inverse (no operational settings)',()=>{
 assert.deepEqual(transition(REST,'door'),OPEN);assert.equal(transition(REST,'drum'),null);assert.deepEqual(transition(OPEN,'drum'),ALTERNATE);assert.equal(transition(ALTERNATE,'door'),null);assert.deepEqual(transition(ALTERNATE,'drum'),OPEN);assert.deepEqual(transition(OPEN,'door'),REST);assert.equal(transition(REST,'invalid'),null);
 for(const q of [{},{door:0,drum:1},{door:Infinity,drum:0},{door:'1',drum:0}])assert.throws(()=>m.displayPose(q));assert.ok(!availableView('chamber','physical',REST));assert.ok(availableView('chamber','physical',OPEN));assert.ok(!availableView('drum','history',OPEN));m.displayPose(REST);
});
test('Conservative closed source graph no disconnected nondecal physical island; every component grounded independently by exact source contacts above',()=>{
 m.displayPose(REST);const bb=solid.map(bounds),seen=new Set(),groups=[],touch=(a,b)=>[0,1,2].every(i=>a.min.getComponent(i)<=b.max.getComponent(i)+1e-6&&b.min.getComponent(i)<=a.max.getComponent(i)+1e-6);
 for(let i=0;i<solid.length;i++)if(!seen.has(i)){const q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&touch(bb[q[j]],bb[k])){q.push(k);seen.add(k)}groups.push(q)}
 assert.equal(groups.length,1,groups.map(g=>g.map(i=>solid[i].name)));assert.ok(groups[0].some(i=>Math.abs(bb[i].min.y)<EPS));
});
test('Interior named cameras truly start inside open aperture, not clipping lifted pane or roof',()=>{
 for(const p of [OPEN,ALTERNATE]){m.displayPose(p);for(const [w,h]of [...widths,[840,656]])for(const view of ['chamber','drum','support']){const c=camera(view,w,h);near(c.top-c.bottom,VIEWS[view].height,1e-12);for(const nx of [-1,0,1])for(const ny of [-1,1]){const v=new T.Vector3(nx,ny,-1).unproject(c);assert.ok(v.y>.295&&v.y<.967&&v.z<.296,[view,w,h,v.toArray()]);}}}
});

test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','ne200-physical-doc-root',p),s=make('SECTION','ne200-physical-doc-section',r),f=make('DIV','ne200-physical-doc-frame',s),cv=make('CANVAS','ne200-physical-doc-canvas',f),label=make('DIV','ne200-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',door:'BUTTON',drum:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'ne200-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','ne200-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.door));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.door,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.door.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.door.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-05/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-05/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-05/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original exterior and rectangle comparison'));assert.ok(old.includes('/simulations/equipment/06-05/review/'));assert.ok(old.includes('Fixed-area rectangle comparison'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN){
 const source=readFileSync('src/lib/equipment/06-05/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view='overview',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['door','drum'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['door',1800,'door'],['drum',1250,'drum']]){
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
 const src=readFileSync('src/lib/equipment/06-05/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});


test('Every documentary plaque is actual foremost at its named source view, all four widths and matched figure, both retained drum poses where relevant',()=>{
 const labels=m.labels.map(o=>[o,o.parent===m.parts.door?'door':o.parent===m.parts.controls?'controls':o.parent===m.parts.collectorSupport?'drum':o.parent===m.parts.support?'support':'rearDetail']);
 for(const [o,view]of labels)for(const p of ['drum','support'].includes(view)?[OPEN,ALTERNATE]:[REST]){m.displayPose(p);for(const [w,h]of [...widths,[840,656]]){const c=camera(view,w,h);for(const u of [-.4,-.2,0,.2,.4])for(const v of [-.35,0,.35]){const q=o.userData.label,z=new T.Vector3(q.w*u,q.h*v,0).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.abs(z.x)<1&&Math.abs(z.y)<1&&Math.abs(z.z)<1,[o.name,view,w,h,p,u,v,z.toArray()]);const rr=new T.Raycaster();rr.near=c.near;rr.far=c.far;rr.setFromCamera(new T.Vector2(z.x,z.y),c);assert.equal(rr.intersectObject(root,true)[0]?.object,o,[o.name,view,w,h,p,u,v]);}}}
});

test('Photo-informed distinct gray front and roof surround, lower sloped casing, pale fixed sides and inactive amber dome',()=>{
 const expected=[['Nominal broad gray roof cover','photoSashGray','82848a'],['Same gray front access frame with genuine viewing aperture','photoSashGray','82848a'],['Opaque continuous sloping lower cabinet','photoLowerGray','696d74'],['Fixed left silver side wall true window aperture','ivory','d5d8db'],['Fixed right silver side wall true window aperture','ivory','d5d8db'],['Fixed tilted metallic frontage','ivory','d5d8db'],['Fixed amber inactive beacon cylindrical housing','photoBeaconAmber','d8a52a'],['Fixed amber inactive beacon upper dome','photoBeaconAmber','d8a52a']];
 for(const [name,mat,hex]of expected){const q=by(name).material;assert.equal(q.name,mat);assert.equal(q.color.getHexString(),hex);assert.equal(q.emissive.getHex(),0)}
});
