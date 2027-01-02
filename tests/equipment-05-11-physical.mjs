import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,COVER_ANGLE,PRESSURE_TRAVEL,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-11/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/05-11/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={lid:1,pressure:0},LOWER={lid:0,pressure:1},BOTH={lid:1,pressure:1};
const poses=[REST,OPEN,LOWER,BOTH,{lid:.35,pressure:.65}],widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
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
test('Exact current original source bytes, direct and Palace geometry placement and no embedded source images',async()=>{
 const S=await loadSources();assert.deepEqual(S.images,[]);
 for(const [r,n,t,c0]of [[S.direct,31,15932,[-.2109692543745,.2127500064671,-.0000200086734]],[S.history,39,17400,[-.0309692543745,1.1027500064671,-.7800200085585]]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t]);bounds(r).getCenter(new T.Vector3()).toArray().forEach((x,i)=>near(x,c0[i],2e-9))}
});
test('Source nominal main footprint, complete finite actual mesh geometry, independent grounded host and stable same source identity',()=>{
 assert.equal(m.meshCount,262);assert.equal(m.labels.length,15);let tri=0;const names=new Set();
 for(const o of all){assert.ok(!names.has(o.name),o.name);names.add(o.name);const g=o.geometry;for(const k of ['position','normal'])assert.ok(g.attributes[k].array.every(Number.isFinite),o.name+' '+k);tri+=(g.index?.count??g.attributes.position.count)/3}assert.equal(tri,36826);
 const ids=all.map(o=>o.uuid);for(const p of poses){m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);assert.ok(all.every(o=>o.matrixWorld.elements.every(Number.isFinite)));const b=bounds(root);near(b.min.y,0);near(bounds(by('Fixed charcoal molded lower continuous instrument shell')).getSize(new T.Vector3()).x,DIMENSIONS.width);near(bounds(by('Fixed charcoal molded lower continuous instrument shell')).getSize(new T.Vector3()).z,DIMENSIONS.depth);near(bounds(by('Fixed low non ABX broad upper enclosure cover')).max.y,DIMENSIONS.height);assert.ok(bounds(m.parts.host).max.x<bounds(m.parts.base).min.x-.05)}
 m.displayPose(REST);
 // Conservative connected component graph catches actual detached complete
 // shells/reliefs; independent indexed sections below prove actual seats.
 const bb=solid.map(o=>bounds(o));const seen=new Set,gs=[];
 const touch=(a,b)=>[0,1,2].every(i=>a.min.getComponent(i)<=b.max.getComponent(i)+1e-6&&b.min.getComponent(i)<=a.max.getComponent(i)+1e-6);
 for(let i=0;i<solid.length;i++)if(!seen.has(i)){const q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&touch(bb[q[j]],bb[k])){q.push(k);seen.add(k)}gs.push(q)}
 assert.deepEqual(gs.map(g=>g.length).sort((a,b)=>a-b),[11,236]);assert.ok(gs.every(g=>g.some(i=>Math.abs(bb[i].min.y)<EPS)));
});
test('Actual source closed opaque panel and rear recessed ventilation: each hole and adjacent ligament independently indexed',()=>{
 m.displayPose(REST);let holes=0,ligaments=0;
 for(const y of [-29,-19,-9])for(let i=0;i<23;i++){
  const x=17+(i-11)*14,a=first(xyz(x,150+y,-1000),Z),b=first(xyz(x+4.5,150+y,-1000),Z);
  assert.equal(a?.object.name,'Fixed rear passive opaque vent backing plate',[x,y,a?.object.name]);assert.equal(b?.object.name,'Fixed rear dark connector plate actual passive vent apertures',[x,y,b?.object.name]);holes++;ligaments++;
 }
 assert.deepEqual([holes,ligaments],[69,69]);
 for(const z of [-250,-100,50,100,230,350])for(const y of [99,150,210])for(const sign of [-1,1])assert.ok(first(xyz(sign*1000,y,z),X.clone().multiplyScalar(-sign))?.point.x*sign>0.28,[z,y,sign]);
});
test('Real actual source rear top reliefs, passive status caps and blind connector rim seated to their parent surfaces',()=>{
 m.displayPose(REST);const upper=by('Fixed low non ABX broad upper enclosure cover'),rear=by('Fixed rear dark connector plate actual passive vent apertures');
 for(let i=0;i<25;i++){const a=by('Fixed seated rear top molded ventilation ridge '+i);for(const dz of [-.008,0,.008])intervalOverlap(a,upper,center(a).add(new T.Vector3(0,0,dz)),Y,.0001)}
 for(const x of [-198,-183]){const a=by('Fixed rear top inactive status indicator '+x);intervalOverlap(a,upper,center(a),Y,.0001)}
 const rim=by('Fixed rear passive round connector rim');for(const x of [-.008,.008])intervalOverlap(rim,rear,center(rim).add(new T.Vector3(x,0,0)),Z,.0001);
});
test('Actual source cover fixed and moving hinge barrels retained around same pin with positive radial, axial and rear support sections',()=>{
 const pin=by('Fixed continuous main cover steel hinge pin');let n=0;
 for(let i=0;i<=64;i++){
  m.displayPose({lid:i/64,pressure:0});for(let j=0;j<2;j++){
   const r=by('Same moving main cover hinge sleeve '+j),f=by('Fixed main cover outer hinge barrel '+j);n+=rad(pin,r,center(r),Y,Z);n+=rad(pin,f,center(f),Y,Z);
   const a=bounds(r),b=bounds(f);assert.ok((j===0?a.min.x-b.max.x:b.min.x-a.max.x)>.009,[a,b])
  }
 }
 assert.equal(n,65*4*28);m.displayPose(REST);
 for(let j=0;j<2;j++){
  const f=by('Fixed main cover outer hinge barrel '+j),b=by('Fixed main cover hinge positive rear mounting plate '+j),rear=by('Fixed nominal rear sealed light gray enclosure');
  intervalOverlap(f,b,center(f),Z,.0005);intervalOverlap(b,rear,center(b),Z,.001);
  const r=by('Same moving main cover hinge sleeve '+j),l=by('Same moving cover positive hinge leaf seat '+j),cover=by('Same main cover formed broad upper plate');
  intervalOverlap(r,l,center(r).add(new T.Vector3(0,.0025,0)),Z,.0005);intervalOverlap(l,cover,center(l).add(new T.Vector3(0,0,.003)),Y,.0005);
 }
});
test('Captured dry ATR pressure sleeve, upper knob, fixed mounting collar and positive foot-to-sample gap throughout continuum',()=>{
 const shaft=by('Fixed ATR retained vertical stainless guide shaft'),sleeve=by('Same ATR moving retained pressure sleeve'),skirt=by('Same ATR moving large ribbed thumbhead outer skirt'),foot=by('Same ATR moving short captive pressure foot'),sample=by('Same retained passive ATR coupon substrate');let n=0;
 for(let i=0;i<=48;i++){
  m.displayPose({lid:0,pressure:i/48});n+=rad(shaft,sleeve,center(sleeve),X,Z);n+=rad(shaft,skirt,xyz(237,332.5,125),X,Z);
  const f=bounds(foot),q=bounds(sample);assert.ok(f.min.y-q.max.y>=.0016,[i,f.min.y,q.max.y]);assert.ok(bounds(sleeve).min.y>bounds(by('Fixed ATR guide lower seating washer')).max.y+.001);
  assert.ok(bounds(by('Same ATR moving pressure arm back seated block')).min.y>bounds(by('Fixed ATR guide lower seating washer')).max.y+.001);
  const shaftBounds=bounds(shaft);for(const n of ['Same ATR moving pressure arm back seated block','Same ATR moving positive arm seat extension','Same ATR moving silver forward arm bridge']){const b=bounds(by(n));assert.ok(b.max.x<=shaftBounds.min.x-.0005||b.min.z>=shaftBounds.max.z+.0005,[n,b,shaftBounds]);}
 }
 assert.equal(n,49*56);m.displayPose(REST);
 const collar=by('Fixed seated ATR column mounting collar'),shoulder=by('Fixed right stepped and sloping integrated ATR shoulder');for(const dx of [-.006,0,.006])intervalOverlap(collar,shoulder,center(collar).add(new T.Vector3(dx,0,0)),Y,0);
 const bridge=by('Same ATR moving positive arm seat extension'),nose=by('Same ATR moving pressure foot nose housing'),back=by('Same ATR moving pressure arm back seated block');
 intervalOverlap(bridge,nose,xyz(205,310,170),Z,.003);intervalOverlap(bridge,back,xyz(211,310,135),Z,.003);
 intervalOverlap(sleeve,back,xyz(222,310,132),X,.002);
});
test('Same actual flush ATR sample support and no contact force, and separate central slide real aperture and finite passive retained edges',()=>{
 for(const p of poses){m.displayPose(p);const disk=by('Fixed passive documentary diamond crystal flush insert'),ring=by('Fixed flush round ATR specimen plate actual central hole'),coupon=by('Same retained passive ATR coupon substrate');
  near(bounds(disk).max.y,bounds(ring).max.y);near(bounds(coupon).min.y,bounds(disk).max.y);
  for(const dx of [-.009,0,.009])for(const dz of [-.005,0,.005]){const q=xyz(200+dx*1000,267,178+dz*1000);const h=first(q.clone().add(new T.Vector3(0,.1,0)),Y.clone().negate()); /* pressure arm may be above; source support uses exact isolated mesh sections */ const s=line(coupon,q,Y);assert.equal(s.length,2);const R=line(disk,q,Y),B=line(ring,q,Y);assert.ok(R.length||B.length,[dx,dz]);const top=Math.max(...R,...B);near(s[0],top)}
  const slide=by('Same main compartment inert rectangular teaching slide'),frame=by('Fixed main bay slide holder real rectangular opening');
  const pos=center(slide);const a=line(frame,pos,X);assert.equal(a.length,0,'actual central frame aperture is open');for(const z of [-26,26])intervalOverlap(slide,frame,xyz(3.9,170,162+z),X,0);
  for(const z of [-29.5,29.5])intervalOverlap(slide,by('Fixed main bay slide holder side guide '+z),xyz(3.9,170,162+z),Z,0);
  intervalOverlap(slide,by('Fixed main holder lower passive sample seat'),xyz(3.9,145,162),Y,0);
 }
 m.displayPose(REST)
});
test('Every authored physical source plaque actually backed by same source surface in both dry poses',()=>{
 const names=new Map();for(const p of [REST,BOTH]){m.displayPose(p);for(const L of m.labels){const a=L.userData.label,n=new T.Vector3(0,0,1).transformDirection(L.matrixWorld),supports=new Set;for(let y=-2;y<=2;y++)for(let x=-4;x<=4;x++){const q=new T.Vector3(a.w*x*.1125,a.h*y*.225,0).applyMatrix4(L.matrixWorld),o=q.clone().addScaledVector(n,.001),h=first(o,n.clone().negate());assert.ok(h,L.name);near(h.distance-.001,.00015,3e-7);supports.add(h.object.name)}assert.equal(supports.size,1,L.name);const k=[...supports][0];if(names.has(L.name))assert.equal(k,names.get(L.name));else names.set(L.name,k)}}
 assert.equal(names.size,15);m.displayPose(REST)
});
test('All source camera whole views fit exact actual original and every physical dry pose at four CSS widths',async()=>{
 const S=await loadSources();for(const [asset,o]of [['direct',S.direct],['history',S.history]])for(const [w,h]of widths){const r=coverage(o,w,h,asset);for(const v of ['overview','front','side','rear'])assert.equal(r.views[v].outsideVertices,0,[asset,v,w,h])}
 for(const p of poses){m.displayPose(p);for(const [w,h]of widths){const r=coverage(root,w,h,'physical');for(const v of ['overview','front','side','rear'])assert.equal(r.views[v].outsideVertices,0,[p,v,w,h])}}
 m.displayPose(REST)
});
test('Actual reciprocal native-shaped source owner targets at every supported width',()=>{
 const cases=[
 ['instrument','Same main cover shaped front lower fascia',REST,'lid'],
 ['cover','Same underside dark cover reinforcing face',OPEN,'lid'],
 ['pressure','Same ATR moving thumbhead inactive black top face',REST,'pressure'],
 ['pressure','Same ATR moving pressure foot nose housing',LOWER,'pressure'],
 ['crystal','Fixed flush round ATR specimen plate actual central hole',REST,null],
 ['crystal','Same retained passive ATR coupon substrate',REST,null],
 ['holder','Same main compartment inert rectangular teaching slide',OPEN,null],
 ['rearPorts','Fixed rear blind connector dark face 0',REST,null],
 ['host','Host passive blank dark display insert',REST,null]];
 for(const [view,name,p,act]of cases){m.displayPose(p);assert.equal(by(name).userData.action,act);for(const [w,h]of widths)assert.ok(targetPoint(view,name,w,h),[view,name,w,h])}m.displayPose(REST)
});
test('Bounded only dry source cover and pressure display, valid poses and source view admission',()=>{
 assert.deepEqual(transition(REST,'lid'),OPEN);assert.deepEqual(transition(REST,'pressure'),LOWER);assert.deepEqual(transition(BOTH,'lid'),LOWER);assert.deepEqual(transition(BOTH,'pressure'),OPEN);assert.equal(transition(REST,'acquire'),null);
 assert.equal(availableView('holder','physical',REST),false);assert.equal(availableView('holder','physical',OPEN),true);assert.equal(availableView('atr','direct',REST),false);
 for(const q of [{},{lid:Infinity,pressure:0},{lid:0,pressure:1.01},{lid:'1',pressure:0},{lid:0,pressure:0,power:1}])assert.throws(()=>m.displayPose(q));m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','nicolet-doc-root',p),s=make('SECTION','nicolet-doc-section',r),f=make('DIV','nicolet-doc-frame',s),cv=make('CANVAS','nicolet-doc-canvas',f),label=make('DIV','nicolet-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',lid:'BUTTON',pressure:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'nicolet-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','nicolet-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.lid));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.lid,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.lid.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.lid.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-11/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-11/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-11/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original FTIR simulation'));assert.ok(old.includes('/simulations/equipment/05-11/review/'));assert.ok(old.includes('An ideal spectrum is turned into a two-sided, real interferogram'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});



// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN){
 const source=readFileSync('src/lib/equipment/05-11/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','transition','model',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view='overview',hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['lid','pressure'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,transition,buildPhysical());
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['lid',1700,'lid'],['pressure',1250,'pressure']]){
  const initial=REST,next=transition(initial,action);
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
  const a=motionHarness(initial);a.command('lid');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.lid<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('lid');a.raf(2000);a.cancel();a.command('lid');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('lid');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('lid');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('lid');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,1275);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.lid===0).length,0);
 const e=motionHarness(initial);e.command('lid');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});


test('Exactly both source picker and label occlusion use current camera clipping',()=>{
 const src=readFileSync('src/lib/equipment/05-11/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});

test('Actual dry cover swept radial clearance and positive pressure assembly exclusion from unrelated fixed source solids',()=>{
 function clip(poly,axis,v,sign){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a.getComponent(axis)-v)*sign,db=(b.getComponent(axis)-v)*sign;if(da>=0)out.push(a);if((da>=0)!==(db>=0))out.push(a.clone().lerp(b,da/(da-db)))}return out}
 function clearTriangleBox(a,box){const p=a.geometry.attributes.position,ix=a.geometry.index?.array??Array.from({length:p.count},(_,i)=>i);for(let j=0;j<ix.length;j+=3){let poly=Array.from(ix.slice(j,j+3),k=>new T.Vector3().fromBufferAttribute(p,k).applyMatrix4(a.matrixWorld));for(let k=0;k<3&&poly.length;k++){poly=clip(poly,k,box.min.getComponent(k),1);if(poly.length)poly=clip(poly,k,box.max.getComponent(k),-1)}let area=0;for(let k=1;k<poly.length-1;k++)area+=poly[k].clone().sub(poly[0]).cross(poly[k+1].clone().sub(poly[0])).length()/2;assert.ok(area<1e-12,[a.name,j,area])}}
 const moving=(part)=>solid.filter(o=>descendant(o,m.parts[part])),fixed=part=>solid.filter(o=>!descendant(o,m.parts[part])),pivot=xyz(0,263,53);
 let checks=0;
 for(let i=0;i<=64;i++){
  m.displayPose({lid:i/64,pressure:0});
  for(const o of moving('lid')){
   if(o.name.startsWith('Same moving main cover hinge sleeve'))continue;const a=o.geometry.attributes.position;
   // All moving local meshes are confined to one radial half-plane in
   // the rest frame. Exact triangle convex radial minimum is bounded
   // by local z minimum, preserved under the rigid hinge rotation.
   const local=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);
   assert.ok(local.min.z>=.00399999,[o.name,local.min.z]);checks++;
  }
  const boxes=new Map(solid.map(o=>[o,bounds(o)]));
  for(const a of moving('lid'))for(const b of fixed('lid')){
   const d=boxes.get(a).clone().intersect(boxes.get(b)).getSize(new T.Vector3());
   if(Math.min(...d.toArray())<=.00005)continue;
   if(a.name==='Same main cover shaped front lower fascia'&&b.name.startsWith('Fixed front seated opaque side liner return')){clearTriangleBox(a,boxes.get(b));continue}
   if(a.name.startsWith('Same moving main cover hinge sleeve')||a.name.startsWith('Same moving cover positive hinge leaf seat'))assert.equal(b.name,'Fixed continuous main cover steel hinge pin');
   else{assert.equal(a.name,'Same main cover formed broad upper plate');assert.match(b.name,/Fixed main cover outer hinge barrel|Fixed retained hinge end shaft cap/)}
  }
 }
 assert.ok(checks>1000);
 for(let i=0;i<=48;i++){
  m.displayPose({lid:0,pressure:i/48});
  const boxes=new Map(solid.map(o=>[o,bounds(o)]));
  for(const a of moving('pressure'))for(const b of fixed('pressure')){
   const d=boxes.get(a).clone().intersect(boxes.get(b)).getSize(new T.Vector3());
   if(Math.min(...d.toArray())<=.00005)continue;
   if(b.name==='Fixed ATR retained vertical stainless guide shaft'){assert.match(a.name,/Same ATR moving retained pressure sleeve|Same ATR moving upper sleeve thumbhead seat|Same ATR moving large ribbed thumbhead outer skirt/);continue}
   assert.equal(b.name,'Fixed right stepped and sloping integrated ATR shoulder');
   // Shoulder is an actual tapered indexed source solid: at each moving
   // vertex and each triangle centroid test the actual upper section.
   const g=a.geometry,at=g.attributes.position,ix=g.index?.array??Array.from({length:at.count},(_,i)=>i);
   function check(q){const v=q.clone().applyMatrix4(a.matrixWorld),s=line(b,v,Y);assert.ok(s.length===0||Math.max(...s)<=.0000002,[a.name,v.toArray(),s])}
   for(let j=0;j<at.count;j++)check(new T.Vector3().fromBufferAttribute(at,j));
   for(let j=0;j<ix.length;j+=3)check(new T.Vector3().fromBufferAttribute(at,ix[j]).add(new T.Vector3().fromBufferAttribute(at,ix[j+1])).add(new T.Vector3().fromBufferAttribute(at,ix[j+2])).multiplyScalar(1/3));
  }
 }
 m.displayPose(REST);
});

test('Closed lid source opaque side returns close all previous through ray holes with true finite seats',()=>{
 m.displayPose(REST);let n=0;
 for(const sign of [-1,1]){
  const x=sign*107.124,returnPart=by('Fixed front seated opaque side liner return '+x),liner=by('Fixed inner main sample compartment side liner '+x),shoulder=by('Fixed '+(sign<0?'left stepped and sloping detector shoulder':'right stepped and sloping integrated ATR shoulder'));
  for(const y of [243,249,255,257.5,259.5,261])for(const z of [280,309,325,345,350]){
   const h=first(xyz(sign*900,y,z),X.clone().multiplyScalar(-sign));assert.ok(h&&h.point.x*sign>.1,[y,z,sign,h?.object.name]);n++;
  }
  for(const y of [240,248,257])intervalOverlap(returnPart,liner,xyz(x,y,304),Z,.0009);
  for(const z of [310,330,350])intervalOverlap(returnPart,shoulder,xyz(sign*109,235,z),Y,.001);
  near(bounds(returnPart).max.y,.2615);near(bounds(returnPart).max.z,.3543);
 }
 assert.equal(n,60);
});
test('Exact stepped opaque bay pane flange and host display recess have true indexed butt seats and no interpenetration',()=>{
 m.displayPose(REST);
 for(const sign of [-1,1]){
  const x=sign*107.124,front=by('Fixed main bay sealed window retaining ring '+x),rear=by('Fixed main bay stepped rear window retaining ring '+x),disk=by('Fixed inert opaque main bay window disc '+x),liner=by('Fixed inner main sample compartment side liner '+x),dir=X.clone().multiplyScalar(sign),c=xyz(sign*102.4,169,178.24);
  for(let i=0;i<16;i++){const theta=(i+.23)*Math.PI/8;const off=r=>c.clone().addScaledVector(Y,r*Math.cos(theta)).addScaledVector(Z,r*Math.sin(theta));
   const inner=off(.012),a=span(disk,inner,dir),l=span(liner,inner,dir);near(a[1],l[0]);assert.equal(line(front,inner,dir).length,0);assert.equal(line(rear,inner,dir).length,0);
   const flank=off(.0187),d=span(disk,flank,dir),f=span(front,flank,dir);near(d[0],f[1]);assert.equal(line(rear,flank,dir).length,0);assert.ok(d[1]-d[0]>.0007);
   const wall=off(.020);assert.equal(line(disk,wall,dir).length,0);const F=span(front,wall,dir),R=span(rear,wall,dir);near(F[1],R[0]);intervalOverlap(rear,liner,wall,dir,.00015);
  }
 }
 const casePart=by('Host unpowered display opaque outer case'),front=by('Host actual front monitor bezel opening'),rear=by('Host stepped rear monitor bezel retaining shoulder'),pane=by('Host passive blank dark display insert');
 for(const dy of [-92.2,92.2])for(const dx of [-100,0,100]){
  const p=xyz(-550+dx,315+dy,95.5),a=span(pane,p,Z),b=span(front,p,Z),c=span(casePart,p,Z);near(c[1],a[0]);near(a[1],b[0]);assert.equal(line(rear,p,Z).length,0);
 }
 for(const dx of [-161,161])for(const dy of [-60,0,60]){const p=xyz(-550+dx,315+dy,95.5),a=span(rear,p,Z),b=span(front,p,Z),c=span(casePart,p,Z);near(c[1],a[0]);near(a[1],b[0]);assert.equal(line(pane,p,Z).length,0)}
});
