import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,LID_ANGLE,STAGE_ANGLE,HOLDER_TRAVEL,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-01/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-01/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={lid:1,tilt:0,holder:0},TILTED={lid:1,tilt:1,holder:0},EXTENDED={lid:1,tilt:0,holder:1};
const poses=[REST,OPEN,TILTED,EXTENDED,{lid:.35,tilt:0,holder:0},{lid:1,tilt:.65,holder:0},{lid:1,tilt:0,holder:.35}],widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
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
test('Exact direct detached ruler and historical source original bytes, shapes, positions and PNG custody',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,620,100,12924,'cdaf325ab969f0706452f291adf7a9f099ceca0f62577d2b211be7bbbfd6c32f'],['history',1,610,100,9040,'201cb6157d2d23a736729deb43fa87dfe72e57d7471b5486f3dd1ba6d8c4fed8']]);
 for(const [r,n,t,c0]of [[S.direct,54,5068,[.35725,.71,0]],[S.history,129,21036,[0,.71,0]]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t]);bounds(r).getCenter(new T.Vector3()).toArray().forEach((x,i)=>near(x,c0[i],1e-8))}
 assert.ok(S.direct.getObjectByName('Detached_illustration'));assert.ok(S.direct.getObjectByName('Ruler_pair_button'));assert.ok(S.direct.getObjectByName('Ruler_reverse_button'));
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[127,'mesh_57',0],[128,'mesh_58',1]]);
});
test('Full actual finite physical geometry and legacy scale without optional host, grounded three independent supported assemblies',()=>{
 assert.equal(m.meshCount,371);assert.equal(m.labels.length,14);let tri=0;const names=new Set();
 for(const o of all){assert.ok(!names.has(o.name),o.name);names.add(o.name);const g=o.geometry;for(const k of ['position','normal'])assert.ok(g.attributes[k].array.every(Number.isFinite),o.name+' '+k);tri+=(g.index?.count??g.attributes.position.count)/3}assert.equal(tri,47896);
 const ids=all.map(o=>o.uuid);for(const p of poses){m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));near(bounds(root).min.y,0);const d=bounds(by('Fixed silver full depth isolation deck')).getSize(new T.Vector3());near(d.x,DIMENSIONS.width);near(d.z,DIMENSIONS.depth);assert.ok(bounds(m.parts.host).max.x<bounds(m.parts.frame).min.x-.05)}
 m.displayPose(REST);near(bounds(by('Same top lid broad black upper cover plate')).max.y,DIMENSIONS.height);
 const bb=solid.map(o=>bounds(o)),seen=new Set,gs=[],touch=(a,b)=>[0,1,2].every(i=>a.min.getComponent(i)<=b.max.getComponent(i)+1e-6&&b.min.getComponent(i)<=a.max.getComponent(i)+1e-6);
 for(let i=0;i<solid.length;i++)if(!seen.has(i)){const q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&touch(bb[q[j]],bb[k])){q.push(k);seen.add(k)}gs.push(q)}
 assert.deepEqual(gs.map(g=>g.length).sort((a,b)=>a-b),[28,106,223]);assert.ok(gs.every(g=>g.some(i=>Math.abs(bb[i].min.y)<EPS)));
});
test('Actual grounded posts, feet, cross-brace sockets and passive rack source slots, independent supported workstation',()=>{
 m.displayPose(REST);for(const x of [-390,390])for(const z of [-360,360]){
  const id=x+' '+z,foot=by('Fixed grounded dark leveling foot '+id),column=by('Fixed seated stainless leveling column '+id),socket=by('Fixed positive foot socket '+id),post=by('Fixed grounded vertical square isolation post '+id),top=by('Fixed isolation post upper plate '+id);
  for(const dx of [-.01,0,.01]){
   const o=xyz(x+dx*1000,30,z);intervalOverlap(foot,column,o,Y,0);intervalOverlap(column,socket,o,Y,.001);intervalOverlap(socket,post,o,Y,.001);intervalOverlap(post,top,o,Y,0);intervalOverlap(top,by('Fixed silver full depth isolation deck'),o,Y,0);
  }
 }
 for(const x of [-390,390])for(const y of [215,605])for(const z of [-302,302]){
  const a=by('Fixed slotted side structural brace '+x+' '+y),k=by('Fixed side brace positive socket plate '+x+' '+y+' '+z),p=xyz(Math.sign(x)*429,y,z);intervalOverlap(a,k,p,X,.004);
 }
 let holes=0,ligaments=0;for(let j=0;j<4;j++)for(let i=0;i<19;i++){
  const x=27+(i-9)*22,y=430+(j-1.5)*34;
  const a=first(xyz(x,y,-1000),Z),b=first(xyz(x+9,y,-1000),Z);assert.equal(a?.object.name,'Fixed rack rear opaque slot backing');assert.equal(b?.object.name,'Fixed rack rear passive recessed panel actual slots');holes++;ligaments++
 }assert.deepEqual([holes,ligaments],[76,76]);
 for(const x of [-480,480])for(const z of [-255,255]){
  const q=xyz(-1070+x,50,18+z);intervalOverlap(by('Independent workstation foot '+x+' '+z),by('Independent grounded workstation leg '+x+' '+z),q,Y,0);intervalOverlap(by('Independent grounded workstation leg '+x+' '+z),by('Fixed grounded workstation table upper desktop'),q,Y,0);
 }
});
test('Actual source lid and stage both retained at stationary indexed hinge bores with true positive radial and axial margin',()=>{
 const lidPin=by('Fixed continuous top lid hinge pin'),stagePin=by('Fixed stage tilt actual continuous pin');
 let nr=0;for(let i=0;i<=64;i++)for(let j=0;j<2;j++){
  m.displayPose({...REST,lid:i/64});
  const a=by('Same top lid moving hinge sleeve '+j),b=by('Fixed outer top lid hinge barrel '+j);nr+=rad(lidPin,a,center(a),Y,Z,28,.00045);nr+=rad(lidPin,b,center(b),Y,Z,28,.00045);
  const A=bounds(a),B=bounds(b);assert.ok((j===0?A.min.x-B.max.x:B.min.x-A.max.x)>.03);
  m.displayPose({...OPEN,tilt:i/64});
  const r=by('Same moving stage tilt hinge sleeve '+j),s=by('Fixed outer stage hinge barrel '+j);nr+=rad(stagePin,r,center(r),Y,Z,28,.00045);nr+=rad(stagePin,s,center(s),Y,Z,28,.00045);
  const R=bounds(r),S=bounds(s);assert.ok((j===0?R.min.x-S.max.x:S.min.x-R.max.x)>.003);
 }assert.equal(nr,65*8*28);m.displayPose(REST);
 for(let j=0;j<2;j++){
  const x=j?91:-91,r=by('Same top lid moving hinge sleeve '+j),l=by('Same top lid positive moving hinge leaf '+j),b=by('Same top lid lower rear hinge frame tie '+j);
  intervalOverlap(r,l,xyz(145+x,1166,-324),Z,.001);intervalOverlap(l,b,xyz(145+x,1173,-307),Z,.006);
  const f=by('Fixed outer top lid hinge barrel '+j),s=by('Fixed top lid rear positive hinge support '+j);intervalOverlap(f,s,center(f).add(new T.Vector3(0,-.006,0)),Z,.001);intervalOverlap(s,by('Fixed opaque observation cabinet back closure'),xyz(145+(j?210:-210),1144,-324),Z,.006);
  const u=by('Same moving stage tilt hinge sleeve '+j),v=by('Same stage hinge positive leaf-seat '+j),w=by('Same stage solid frame actual central opening');
  intervalOverlap(u,v,xyz(145+(j?78:-78),1124,-105),Z,.001);intervalOverlap(v,w,xyz(145+(j?78:-78),1125,-85),Z,.001);const stat=by('Fixed outer stage hinge barrel '+j),pod=by('Fixed stage side pedestal '+(j?285:5));intervalOverlap(stat,pod,xyz(145+(j?125:-125),1115,-105),Z,.004);
 }
});
test('Same inert 25 mm coupon true apertures and seated retained holder through all actual captured dry translations',()=>{
 for(let i=0;i<=44;i++){
  m.displayPose({...OPEN,holder:i/44});const z=HOLDER_TRAVEL*i/44,holder=by('Same retained black nine-aperture sample holder'),coupon=by('Same inert 25 mm nominal square coupon'),stage=by('Same stage solid frame actual central opening');
  const h=bounds(holder),q=bounds(coupon);near(q.getSize(new T.Vector3()).x,.025);near(q.getSize(new T.Vector3()).z,.025);near(q.getSize(new T.Vector3()).y,.0007);near(q.min.y,h.max.y);
  for(const x of [-46,0,46])for(const dz of [-48,0,48]){const p=xyz(145+x,1138,20+dz+z*1000);assert.equal(line(holder,p,Y).length,0,[x,dz,i])}
  for(const dx of [-11.8,11.8])for(const dz of [-9,0,9]){const p=xyz(145+dx,1142,20+dz+z*1000),A=span(coupon,p,Y),B=span(holder,p,Y);near(A[0],B[1])}
  for(const dx of [-92,92])for(const dz of [-65,0,65]){const p=xyz(145+dx,1138,20+dz+z*1000),A=span(holder,p,Y),B=span(stage,p,Y);near(A[0],B[1])}
  for(const x of [-99.5,99.5]){
   const g=by('Same stage holder passive durable side guide '+x),lip=by('Same retained stage holder guide upper lip '+x),B=bounds(g),L=bounds(lip);assert.ok((x<0?h.min.x-B.max.x:B.min.x-h.max.x)>=.00049);near(L.min.y-h.max.y,.0002);
   intervalOverlap(g,lip,xyz(145+x,1142,20),Y,.00009);
  }
 }
 m.displayPose(OPEN);
 const d=by('Fixed objective inactive dark lens insert'),b=by('Fixed objective tapered shoulder base'),lip=by('Fixed objective upper metal lip actual central bore');near(bounds(d).min.y,bounds(b).max.y);near(bounds(d).max.y,bounds(lip).max.y);
 const q=by('Same inert 25 mm nominal square coupon');assert.ok(bounds(q).min.y-bounds(d).max.y>.0289);
});
test('Actual all fourteen source plaques have own exact continuous backing and source normal across all admitted dry poses',()=>{
 let n=0;for(const p of [REST,OPEN,TILTED,EXTENDED]){
  m.displayPose(p);
  for(const o of m.labels){const normal=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);let owner;
   for(const x of [-.44,-.33,-.22,-.11,0,.11,.22,.33,.44])for(const y of [-.4,-.2,0,.2,.4]){
    const v=new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0).applyMatrix4(o.matrixWorld),ray=new T.Raycaster(v.clone().addScaledVector(normal,.00005),normal.clone().negate(),0,.002),h=pickVisible(ray,root);assert.ok(h,o.name);owner??=h.object;assert.equal(h.object,owner);near(h.distance,.0002,.0000004);n++;
   }
  }
 }assert.equal(n,4*14*45);
});
test('Actual original and physical whole source camera vertices fit four responsive widths and all admitted source poses',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of widths){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v]])}
 for(const p of poses){m.displayPose(p);for(const [w,h]of widths){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v]])}}
});
test('Exact source-native shaped reciprocal named source owners at all four responsive widths',()=>{
 let n=0;const targets=[
 ['controls','Fixed mushroom passive red cap',REST,null],
 ['lid','Same full width top lid passive silver horizontal handgrip',REST,'lid'],
 ['stage','Same stage front structural hand relief',OPEN,'tilt'],
 ['holder','Same retained holder passive front pull tab',OPEN,'holder'],
 ['holder','Same inert 25 mm nominal square coupon',EXTENDED,null],
 ['objective','Fixed objective upper metal lip actual central bore',TILTED,null],
 ['rack','Fixed lower white forward electronics rack panel',REST,null],
 ['console','Fixed joystick passive capped knob',REST,null],
 ['host','Workstation fixed dark blank screen pane',REST,null],['focus','Fixed passive focus display opaque insert',REST,null]];
 for(const [v,name,p,a]of targets){m.displayPose(p);const o=by(name);assert.equal(o.userData.action,a);for(const [w,h]of widths){assert.ok(targetPoint(v,name,w,h),[v,name,w,h,p]);n++}}
 assert.equal(n,40);
});
test('Source canonical dry poses and source view constraints, never a live instrument process',()=>{
 assert.deepEqual(transition(REST,'lid'),OPEN);assert.equal(transition(REST,'tilt'),null);assert.equal(transition(REST,'holder'),null);assert.deepEqual(transition(OPEN,'tilt'),TILTED);assert.deepEqual(transition(OPEN,'holder'),EXTENDED);assert.equal(transition(TILTED,'lid'),null);assert.equal(transition(TILTED,'holder'),null);assert.equal(transition(EXTENDED,'lid'),null);assert.equal(transition(EXTENDED,'tilt'),null);
 assert.deepEqual(transition(TILTED,'tilt'),OPEN);assert.deepEqual(transition(EXTENDED,'holder'),OPEN);assert.deepEqual(transition(OPEN,'lid'),REST);
 for(const q of [{},{lid:0,tilt:1,holder:0},{lid:1,tilt:1,holder:1},{lid:Infinity,tilt:0,holder:0},{lid:'1',tilt:0,holder:0}])assert.throws(()=>m.displayPose(q));
 assert.ok(!availableView('bay','physical',REST));assert.ok(availableView('bay','physical',OPEN));assert.ok(!availableView('objective','physical',OPEN));assert.ok(availableView('objective','physical',TILTED));assert.ok(!availableView('holder','physical',TILTED));assert.ok(availableView('holder','physical',EXTENDED));assert.ok(!availableView('holder','history',OPEN));m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','gt2-physical-doc-root',p),s=make('SECTION','gt2-physical-doc-section',r),f=make('DIV','gt2-physical-doc-frame',s),cv=make('CANVAS','gt2-physical-doc-canvas',f),label=make('DIV','gt2-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',lid:'BUTTON',tilt:'BUTTON',holder:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'gt2-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','gt2-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.lid));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.lid,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.lid.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.lid.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-01/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-01/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-01/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original exterior and ruler'));assert.ok(old.includes('/simulations/equipment/06-01/review/'));assert.ok(old.includes('A → B: 50 µm.'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN){
 const source=readFileSync('src/lib/equipment/06-01/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view='overview',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['lid','stage','holder'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['lid',1800,'lid'],['tilt',1450,'tilt'],['holder',1050,'holder']]){
  const initial=action==='lid'?REST:OPEN,next=transition(initial,action);
  const a=motionHarness(initial);a.command(action);assert.equal(a.state().motion.start,100);
  const first=100+duration+400;a.raf(first);assert.deepEqual(a.frames[0].pose,initial);assert.equal(a.state().motion.elapsed,0);
  for(let j=1;j<=4;j++){a.raf(first+j*duration*3);assert.deepEqual(a.frames[j].canonical,initial);const t=j/4,k=t*t*(3-2*t);near(a.frames[j].pose[axis],initial[axis]+(next[axis]-initial[axis])*k,1e-12);if(j<4){assert.ok(a.state().motion);assert.equal(a.state().motion.elapsed,j*duration/4)}}
  assert.equal(a.frames.filter(f=>f.moving&&f.pose[axis]!==initial[axis]&&f.pose[axis]!==next[axis]).length,3);
  assert.deepEqual(a.state().pose,next);assert.equal(a.state().motion,null);assert.equal(a.queue.length,0);
  const part=axis==='tilt'?'stage':axis;assert.equal(new Set(a.frames.slice(0,5).map(f=>JSON.stringify(f.transforms[part]))).size,5);
  const b=motionHarness(initial);b.command(action);b.raf(110);for(let j=1;j<=10;j++)b.raf(110+j*duration/10);
  assert.equal(b.state().motion,null);assert.deepEqual(b.state().pose,next);assert.equal(b.frames.filter(f=>f.moving).length,11);
 }
});
test('Exact source presentation clock never advances on failed, noncurrent, hidden or lost frames and stale queued RAF cannot advance a new command',()=>{
 const initial=OPEN;
 for(const condition of [{drawOK:false},{hidden:true},{lost:true},{owner:false},{generation:1}]){
  const a=motionHarness(initial);a.command('lid');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.lid<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('lid');a.raf(2000);a.cancel();a.command('lid');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('lid');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('lid');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('lid');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,1350);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.lid===0).length,0);
 const e=motionHarness(initial);e.command('lid');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});


test('Exactly both source picker and label occlusion use current camera clipping',()=>{
 const src=readFileSync('src/lib/equipment/06-01/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});

test('Actual indexed source dry sweep excludes all unrelated fixed solids; only proved rotational radial lever and shaft bounding intersections',()=>{
 const moving=part=>solid.filter(o=>descendant(o,m.parts[part])),fixed=part=>solid.filter(o=>!descendant(o,m.parts[part]));
 function restRadius(o,g){const a=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);return Math.hypot(Math.max(0,a.min.y,-a.max.y),Math.max(0,a.min.z,-a.max.z))}
 m.displayPose(REST);
 for(const j of [0,1]){assert.ok(restRadius(by('Same top lid positive moving hinge leaf '+j),m.parts.lid)>.0055);assert.ok(restRadius(by('Same stage hinge positive leaf-seat '+j),m.parts.stage)>.0045)}
 assert.ok(restRadius(by('Same upper lid rear opaque shell'),m.parts.lid)>.011);
 let n=0;
 for(const part of ['lid','stage','holder'])for(let i=0;i<=64;i++){
  m.displayPose(part==='lid'?{...REST,lid:i/64}:part==='stage'?{...OPEN,tilt:i/64}:{...OPEN,holder:i/64});
  const boxes=new Map(solid.map(o=>[o,bounds(o)]));
  for(const a of moving(part))for(const b of fixed(part)){
   const d=boxes.get(a).clone().intersect(boxes.get(b)).getSize(new T.Vector3());
   if(Math.min(...d.toArray())<=.00005)continue;
   if(part==='lid'){
    if(a.name.startsWith('Same top lid moving hinge sleeve')||a.name.startsWith('Same top lid positive moving hinge leaf'))assert.equal(b.name,'Fixed continuous top lid hinge pin');
    else{assert.equal(a.name,'Same upper lid rear opaque shell');assert.match(b.name,/Fixed continuous top lid hinge pin|Fixed outer top lid hinge barrel|Fixed retained top lid end pin cap/)}
   }else if(part==='stage'){assert.match(a.name,/Same moving stage tilt hinge sleeve|Same stage hinge positive leaf-seat/);assert.equal(b.name,'Fixed stage tilt actual continuous pin')}
   else assert.fail([part,a.name,b.name,d.toArray(),i]);
   n++;
  }
 }
 assert.ok(n>250);m.displayPose(REST);
});

test('Closed source physical bay front and rear side returns prevent false through apertures with actual indexed seats',()=>{
 m.displayPose(REST);let n=0;for(const y of [1085,1105,1125,1140,1156])for(const x of [-95,0,145,290,395]){const h=first(xyz(x,y,1500),Z.clone().negate());assert.ok(h&&h.point.z>.28,[x,y,h?.object.name]);n++}
 for(const sign of [-1,1])for(const y of [1090,1125,1148,1156])for(const z of [-333,-320,-200,0,250]){const h=first(xyz(sign*1500,y,z),X.clone().multiplyScalar(-sign));assert.ok(h&&(sign>0?h.point.x>.4:h.point.x<-.12),[sign,y,z,h?.object.name]);n++}
 assert.equal(n,65);
 const f=by('Fixed front opaque chamber seated closure infill'),p=by('Fixed opaque front chamber shallow closure rail'),b=by('Fixed dark observation chamber bottom deck');
 for(const x of [0,145,290]){const o=xyz(x,1107,291);intervalOverlap(f,b,o,Y,0);intervalOverlap(f,p,o,Y,0)}
 for(const x of [-131,421]){
  const r=by('Fixed rear corner opaque seated folded side return '+x),w=by('Fixed opaque observation bay lateral inner wall '+x);for(const y of [1090,1125,1148])intervalOverlap(r,w,xyz(x,y,-327),Z,.003);
 }
});

test('Actual supported lid joints and tray grips have no coplanar overlapping exposed face; source positive physical seat retained',()=>{
 m.displayPose(REST);
 const plate=by('Same top lid broad black upper cover plate'),front=by('Same main black top lid front fascia'),rear=by('Same upper lid rear opaque shell'),fr=by('Same lid concealed front-to-roof continuous upper fitted rail');
 for(const sign of [-1,1]){
  const x=sign*284,side=by('Same retained pale lid lateral side sheet '+x),rail=by('Same lid side-to-upper actual fitted continuous rail '+x);
  near(bounds(side).max.y,bounds(plate).min.y);near(bounds(side).max.z,bounds(front).min.z);
  assert.ok(Math.max(sign*(bounds(rail).max.x-.145),sign*(bounds(rail).min.x-.145))<.283001);
  for(const z of [-200,0,200]){const q=xyz(145+x,1408,z),a=span(side,q,Y),b=span(plate,q,Y);near(a[1],b[0]);}
  for(const y of [1200,1270,1360]){const q=xyz(145+x,y,308),a=span(side,q,Z),b=span(front,q,Z);near(a[1],b[0]);}
  for(const z of [-200,0,200]){const q=xyz(145+sign*280,1408,z);intervalOverlap(side,rail,q,Y,.0099);intervalOverlap(plate,rail,q,Y,.0059)}
  // Independent exposed outside-ray census: exact old side/roof and
  // side/fascia simultaneous opaque hits are now impossible away from
  // the explicit butt line, with concealed structural rail still present.
  for(const y of [1409,1412,1413])for(const z of [-200,0,200]){
   const ray=new T.Raycaster(xyz(145+sign*1000,y,z),X.clone().multiplyScalar(-sign),0,3);
   const hp=ray.intersectObject(plate,false),hs=ray.intersectObject(side,false);assert.ok(hp.length&&hs.length===0,[sign,y,z]);
  }
  for(const y of [1200,1270,1360])for(const z of [309,311,312]){
   const ray=new T.Raycaster(xyz(145+sign*1000,y,z),X.clone().multiplyScalar(-sign),0,3);
   assert.ok(ray.intersectObject(front,false).length&&ray.intersectObject(side,false).length===0,[sign,y,z]);
  }
 }
 near(bounds(front).max.y,bounds(plate).min.y);for(const x of [60,145,230])for(const z of [309,311,313]){
  const q=xyz(x,1408,z),a=span(front,q,Y),b=span(plate,q,Y);near(a[1],b[0]);intervalOverlap(front,fr,q,Y,.0099);intervalOverlap(plate,fr,q,Y,.0059);
 }
 assert.ok(bounds(fr).max.z<bounds(front).max.z-.0039);assert.ok(bounds(plate).max.y-bounds(rear).max.y>.0059);
 m.displayPose(OPEN);const tray=by('Same retained black nine-aperture sample holder'),tab=by('Same retained holder passive front pull tab'),stage=by('Same stage solid frame actual central opening'),grip=by('Same stage front structural hand relief');assert.ok(bounds(tray).max.y-bounds(tab).max.y>.00039);assert.ok(bounds(stage).max.y-bounds(grip).max.y>.00029);
 intervalOverlap(tray,tab,xyz(145,1137,109),Z,.006);intervalOverlap(stage,grip,xyz(145,1130,137),Z,.007);
 for(let i=0;i<=44;i++){m.displayPose({...OPEN,holder:i/44});assert.ok(bounds(tab).min.y-bounds(grip).max.y>.00029)}
});
test('Separate host screen and angled focus pane have actual supported true recessed source seats',()=>{
 m.displayPose(REST);
 const c=by('Fixed focus display positive rear cradle'),b=by('Fixed angled focus display opaque housing');
 for(const z of [-135,-130,-125])for(const dx of [-.025,0,.025])intervalOverlap(c,b,new T.Vector3(-.748+dx,.84,z/1000),Y,.002);
 const fp=by('Fixed passive focus display opaque insert'),fr=by('Fixed passive focus display aperture bezel'),norm=new T.Vector3(0,1,0).transformDirection(fp.matrixWorld);
 for(const dx of [-.04,0,.04])for(const dz of [-.025,0,.025]){
  const q=fp.localToWorld(new T.Vector3(dx,0,dz)),a=span(fp,q,norm),v=span(b,q,norm);near(a[0],v[1]);assert.equal(line(fr,q,norm).length,0);
 }
 const monitor=by('Workstation fixed dark blank screen pane'),bezel=by('Workstation front display bezel actual opening'),rear=by('Workstation rear display stepped bezel shoulder'),case0=by('Workstation passive display opaque case');for(const dx of [-.15,0,.15])for(const dy of [-.1255,.1255]){
  const q=center(monitor).add(new T.Vector3(dx,dy,0)),a=span(monitor,q,Z),bb=span(bezel,q,Z),k=span(case0,q,Z);near(k[1],a[0]);near(a[1],bb[0]);assert.equal(line(rear,q,Z).length,0)
 }
});
