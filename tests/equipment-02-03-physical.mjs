import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS,METRIC,DEFAULT,views,fit,validPose,createPhysical,pickVisible,descriptions} from '../src/lib/equipment/02-03/physical-detail.mjs';
import {createGesture} from '../src/lib/equipment/02-03/gesture.mjs';
const m=createPhysical(),mesh=n=>{const o=m.root.getObjectByName(n);assert(o,n);return o},V=a=>new T.Vector3(...a),near=(a,b,e=2e-7)=>assert(Math.abs(a-b)<=e,a+' != '+b),bounds=o=>new T.Box3().setFromObject(o),sha=b=>createHash('sha256').update(b).digest('hex');
const ray=new T.Raycaster(),Y=[0,1,0];
function interval(o,at,axis=1){
 const a=at.clone(),b=at.clone(),d=new T.Vector3();a.setComponent(axis,-5);b.setComponent(axis,5);d.setComponent(axis,1);ray.set(a,d);const lo=ray.intersectObject(o,false)[0];ray.set(b,d.negate());const hi=ray.intersectObject(o,false)[0];
 assert(lo&&hi,o.name+' actual solid section at '+at.toArray());return [lo.point.getComponent(axis),hi.point.getComponent(axis)]
}
function seats(a,b,p,axis=1,gapMax=2e-7,embedMax=.006){const A=interval(a,p,axis),B=interval(b,p,axis),gap=Math.max(A[0],B[0])-Math.min(A[1],B[1]);assert(gap<=gapMax&&gap>=-embedMax,a.name+' / '+b.name+' gap '+gap);return gap}
function point(o,x=0,y=0,z=0){return o.localToWorld(new T.Vector3(x,y,z))}
function sameGeometry(o){return [o.uuid,o.parent.uuid,o.geometry.uuid,o.geometry.attributes.position.count,o.geometry.index?.count??0]}
function actualVertexSpan(o){const b=new T.Box3();const a=o.geometry.attributes.position;for(let j=0;j<a.count;j++)b.expandByPoint(new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld));return b}
function inside(o,p){
 const prior=o.material.side;o.material.side=T.DoubleSide;try{ray.set(p,V([.813,.331,.479]).normalize());const hs=ray.intersectObject(o,false),d=[];for(const h of hs)if(h.distance>1e-9&&!d.some(x=>Math.abs(x-h.distance)<1e-8))d.push(h.distance);return d.length%2===1}finally{o.material.side=prior}
}
// Geometry-only source parser fixture. Never substitute or claim a genuine native
// embedded image decoder; exact image bytes are already inside the pinned donors.
async function source(kind){const p=PINS[kind];let b=readFileSync('public'+p.url);assert.equal(b.length,p.bytes);assert.equal(sha(b),p.sha);if(kind==='history'){b=gunzipSync(b);assert.equal(b.length,p.rawBytes);assert.equal(sha(b),p.rawSha)}
 const old={self:globalThis.self,ProgressEvent:globalThis.ProgressEvent,createImageBitmap:globalThis.createImageBitmap};
 try{globalThis.self=globalThis;globalThis.ProgressEvent=class{};globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene}
 finally{for(const [k,v]of Object.entries(old))if(v===undefined)delete globalThis[k];else globalThis[k]=v}
}
test('Both exact original metric and historical donors are preserved; original manual solver and controller never changed',async()=>{
 const [direct,history]=[await source('direct'),await source('history')];
 const counts=o=>{let n=0,t=0;o.traverse(x=>{if(x.isMesh){n++;t+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});return [n,t]};
 assert.deepEqual(counts(direct),[123,7056]);assert.deepEqual(counts(history),[148,10566]);
 const a=bounds(direct),raw=bounds(history);near(raw.min.z,a.min.z-METRIC.historyOffsetZ);near(raw.max.z,a.max.z-METRIC.historyOffsetZ);near(a.max.y,METRIC.height);near(raw.max.y,METRIC.height);
 const before=history.matrixWorld.toArray();const w=new T.Group();w.position.z=METRIC.historyOffsetZ;w.add(history);w.updateMatrixWorld(true);const after=bounds(w);near(after.min.z,a.min.z);near(after.max.z,a.max.z);assert.deepEqual(history.matrix.toArray(),new T.Matrix4().toArray());assert.equal(before[14],0);
 const hashes={'src/lib/equipment/02-03/solver.mjs':'ba9117971567e9ae9e3468c774607f7de27c5dcf7b04cf21dd952499e9edb7c9','public/equipment/02-03/solver.mjs':'ba9117971567e9ae9e3468c774607f7de27c5dcf7b04cf21dd952499e9edb7c9','src/lib/equipment/02-03/client.mjs':'ada6fefa2cc92e2eac9f06bd78c40b6e95ecb80afe29fc0dfc2fc1530f4d035d','public/equipment/02-03/model-source.mjs':'92a1d6d7163f815587e466ae2a586b71d706098884c3ca7ec439bde32893063e','tests/equipment-02-03.mjs':'8ecb2388cb18cb2cf6c5ba0c44f033dd7047914bc5e9e62505810971a6ed50d5'};
 for(const [p,h]of Object.entries(hashes))assert.equal(sha(readFileSync(p)),h,p);
 const photo=readFileSync('public'+PINS.photo.url);assert.equal(photo.length,PINS.photo.bytes);assert.equal(sha(photo),PINS.photo.sha);
});
test('Enhanced physical source has exact independent indexed mesh/material/part census and closed shell dimensions',()=>{
 m.apply({...DEFAULT});assert.equal(m.parts.length,579);assert.equal(m.owners.size,579);assert.equal(new Set(m.parts.map(o=>o.name)).size,579);let tris=0;
 for(const o of m.parts){const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;assert(p&&n&&p.count===n.count&&p.itemSize===3&&n.itemSize===3);assert(Array.from(p.array).every(Number.isFinite));assert(Array.from(n.array).every(Number.isFinite));const idx=o.geometry.index;if(idx){assert(Array.from(idx.array).every(i=>i>=0&&i<p.count));tris+=idx.count/3}else{assert.equal(p.count%3,0);tris+=p.count/3}assert(descriptions[m.owners.get(o)],o.name);assert(o.material?.name)}
 assert.equal(tris,119554);const c=bounds(mesh('Main lithography cabinet full lower chassis rail')),roof=bounds(mesh('Main lithography cabinet roof')),l=bounds(mesh('NIST automatic handling enclosure full lower chassis rail'));near(c.max.x-c.min.x,METRIC.width);near(c.max.z-c.min.z,METRIC.depth);near(roof.max.y,METRIC.height);near(l.max.x-l.min.x,METRIC.loaderWidth);
 const b=bounds(m.root);near(b.min.y,0);near(b.max.y,METRIC.height);
 assert.equal(m.glazing.size,2);assert(m.glazing.has(mesh('Main lithography cabinet amber documentary viewing pane')));assert(m.glazing.has(mesh('NIST automatic handling enclosure amber documentary viewing pane')));
});
test('All 62 declared structural seats are reciprocal actual solid triangle sections, not box-only draw claims',()=>{
 m.apply({...DEFAULT});assert.equal(m.support.length,62);let count=0,largest=0;
 for(const s of m.support){const a=mesh(s.a),b=mesh(s.b);assert(s.points.length>0);for(const local of s.points){const p=a.parent.localToWorld(V(local));const d=seats(a,b,p);largest=Math.max(largest,d);count++}}
 assert.equal(count,64);assert(largest<2e-7);
 // Independent named support sections beyond authored relationship metadata.
 const base=mesh('Isolation support structural deck'),main=mesh('Polished massive main unit plate');
 for(const x of [-.46,.46])for(const z of [-.40,.40]){const beam=mesh('Frame crossbar X 0.739:'+z);seats(beam,base,V([x,.7665,z]));}
 for(const x of [-.398,.398]){const pillar=mesh('Same-material optics side support '+x);seats(pillar,mesh('Exposure housing lower rim'),V([x,1.35,-.182]));}
});
test('True model ground and passive workstation joints seat on actual surfaces; external jackets terminate in real covers',()=>{
 m.apply({...DEFAULT});
 for(const o of m.parts.filter(o=>o.name.includes('caster tire')||o.name.includes('leveling foot pad'))){const w=o.getWorldPosition(new T.Vector3());const A=interval(o,w);near(A[0],0)}
 const desk=mesh('Workstation pale seated desktop'),rack=mesh('Workstation bottom support chassis');
 for(const x of [-.31,.31]){const wall=mesh('Rack side wall '+x),center=wall.getWorldPosition(new T.Vector3());seats(wall,rack,center);seats(wall,desk,center);}
 for(const n of ['Keyboard supported angled-looking shell','Mouse seated body','Monitor stand broad desktop foot']){const o=mesh(n);seats(o,desk,o.getWorldPosition(new T.Vector3()))}
 for(const n of ['Physical keyboard key 0:0','Physical keyboard key 4:14','Physical keyboard space bar']){const o=mesh(n);seats(o,mesh('Keyboard supported angled-looking shell'),o.getWorldPosition(new T.Vector3()))}
 const cable=mesh('Passive exterior cable loop'),curve=cable.geometry.parameters.path;
 assert(inside(mesh('External visible cable passive covered exit'),curve.getPoint(0).add(V([-.001,0,0]))));
 assert(inside(mesh('Workstation exterior jacket terminating cover'),curve.getPoint(1).add(V([.001,0,0]))));
 for(const y of [1.135,1.46]){const c=mesh('Monitor exterior passive cable '+y),q=c.geometry.parameters.path,body=mesh('Monitor body '+y);assert(inside(body,c.localToWorld(q.getPoint(0).add(V([0,0,.001])))));assert(inside(mesh('Rack rear passive covered cable entry'),c.localToWorld(q.getPoint(1).add(V([0,0,.001])))))}
});
test('Source V3 structural returns and grounded rack fronts have true reciprocal triangle seats',()=>{
 m.apply({...DEFAULT});
 for(const [name,cx,W] of [['Main lithography cabinet',0,.65],['NIST automatic handling enclosure',METRIC.loaderX,.31]]){
  for(const sign of [-1,1]){
   const bracket=mesh(name+' structural front return '+sign),side=mesh(name+' full vertical structural stile '+(sign*(W-.012)));
   seats(bracket,side,V([cx,.736,.608]),0);
   for(const [panel,y] of [[name+' below-window metallic control strip',.736],[name+' upper front fascia',1.688],[name+' lower front service fascia',.366],[name+' black front jamb '+(sign*((W*2-.06-(W>.5?.121:.068))/2)),1.151]]) {
    seats(bracket,mesh(panel),V([cx+sign*(W-.044),y,.616]),2)
   }
  }
 }
 const rack=m.groups.workstation,at=(x,y,z)=>rack.localToWorld(V([x,y,z]));
 const backing=mesh('Rack dark safe blank backing');
 seats(backing,mesh('Workstation bottom support chassis'),at(0,.121,.270));
 seats(backing,mesh('Workstation pale seated desktop'),at(0,.871,.270));
 for(const x of [-.31,.31]){
  seats(backing,mesh('Rack side wall '+x),at(0,.496,.270),0);
  const front=mesh('Rack front rail '+x);
  for(const y of [.18,.382,.583,.795])seats(mesh('Rack horizontal front cross rail '+y),front,at(0,y,.327),0);
  for(let j=0;j<25;j++)seats(mesh('Rack seated front ventilation bar '+j),front,at(0,.202+j*.022,.327),0);
  for(const y of [.205,.82])seats(mesh('Rack front panel fixing '+x+':'+y),front,at(x,y+.0003,.34),2)
 }
 // Actual observed jamb plaques are flush with their distinct dark jamb
 // surface, not the slightly farther-forward adjacent metallic skin.
 for(const [plateName,jamb,x,y]of [
 ['Main left window warning','Main lithography cabinet black front jamb -0.5595',-.541,1.338],
 ['Loader upper warning','NIST automatic handling enclosure black front jamb 0.24600000000000002',METRIC.loaderX+.244,1.321],
 ['Loader lower warning','NIST automatic handling enclosure black front jamb 0.24600000000000002',METRIC.loaderX+.244,.945]]) {
  const a=mesh(plateName+' yellow blank warning plaque'),b=mesh(jamb);seats(a,b,V([x,y,.649]),2)
 }
 seats(mesh('Passive interior push button bezel'),mesh('Operator panel blank inset face'),V([.316,1.044,.347]));
 for(const y of [1.135,1.46]){const surface=mesh('Monitor neutral authored blank screen '+y);for(const name of ['Monitor neutral field line '+y+':-0.23','Monitor neutral field line '+y+':0.23','Monitor neutral border '+y+':-0.105','Monitor neutral border '+y+':0.105']){const o=mesh(name);seats(o,surface,o.getWorldPosition(new T.Vector3()),2)}}
});
test('All 70 true source keyboard key bodies bear on keyboard shell and no two actual transformed vertex bounds interpenetrate',()=>{
 m.apply({...DEFAULT});const base=mesh('Keyboard supported angled-looking shell'),keys=m.parts.filter(o=>o.name.startsWith('Physical keyboard key ')||o.name==='Physical keyboard space bar');assert.equal(keys.length,70);
 for(const o of keys)seats(o,base,o.getWorldPosition(new T.Vector3()));
 const boxes=keys.map(actualVertexSpan);
 for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
  const a=boxes[i],b=boxes[j],overlap=['x','y','z'].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]));assert(overlap.some(v=>v<-1e-6),keys[i].name+' overlaps '+keys[j].name)
 }
});
test('Both passive clamp jaw lips touch chuck top without solid interpenetration over all source dry positions',()=>{
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  m.apply({cut:true,x:i,z:j});
  for(const sign of [-1,1]){
   const jaw=mesh('Passive chuck clamp jaw '+(sign*.117)),chuck=m.chuck,p=m.groups.xMove.localToWorld(V([sign*.100,1.137,.017]));
   seats(jaw,chuck,p);near(actualVertexSpan(jaw).min.y,actualVertexSpan(chuck).max.y,2e-7);
   const prior=p.clone();prior.y=1.134;assert(inside(chuck,prior)&&!inside(jaw,prior),'prior volume overlap must be gone');
   const seat=mesh('Chuck retention seat '+(sign*.117)),j0=actualVertexSpan(jaw),s0=actualVertexSpan(seat);assert(j0.max.y>s0.min.y&&j0.min.y<s0.max.y&&j0.max.x>s0.min.x&&j0.min.x<s0.max.x,'same fixed jaw remains seated to clamp support')
  }
 }m.apply({...DEFAULT});
});
test('Orthogonal actual guides retain bearing contact across 441 bounded source poses with wafer seated and fixed barrier clearance',()=>{
 const before=m.parts.map(sameGeometry);const wafer=m.wafer,origin=wafer.getWorldPosition(new T.Vector3()),chuck=m.chuck;let probes=0;
 const fixedGuideX=[-.158,.158],fixedGuideZ=[-.107,.107];const left=actualVertexSpan(mesh('Same-material optics side support -0.398')),right=actualVertexSpan(mesh('Operator panel seated enclosure')),head=actualVertexSpan(mesh('Opaque optical face no active beam'));
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const x=i/10,z=j/10;m.apply({cut:true,x,z});
  const wp=wafer.getWorldPosition(new T.Vector3());near(wp.x,origin.x+x*METRIC.stepX);near(wp.z,origin.z+z*METRIC.stepZ);near(wp.y,origin.y);
  for(const gx of fixedGuideX)for(const gz of [-.098,.098]){const b=mesh('Z carriage bearing block '+gx+':'+gz),p=b.getWorldPosition(new T.Vector3());seats(b,mesh('Z linear guide crown '+gx),p);probes++}
  for(const gx of [-.090,.090])for(const gz of fixedGuideZ){const b=mesh('X slide bearing block '+gx+':'+gz),p=b.getWorldPosition(new T.Vector3());seats(b,mesh('X guide crown '+gz),p);probes++}
  for(const [dx,dz]of [[0,0],[.025,0],[0,.025]]){const wp=point(wafer,dx,0,dz);seats(wafer,chuck,wp);probes++}
  // Source separation witnesses use actual transformed indexed vertices:
  // stage carriage is right of left optics support and left of operator
  // panel, and the dry wafer upper face remains below the closed head.
  const lower=actualVertexSpan(mesh('Orthogonal lower carriage plate')),upper=actualVertexSpan(mesh('Exchange chuck support plate')),w=actualVertexSpan(wafer);
  assert(lower.min.x>left.max.x&&upper.min.x>left.max.x);assert(lower.max.x<right.min.x&&upper.max.x<right.min.x);assert(w.max.y<head.min.y);
  assert(m.groups.xMove.parent===m.groups.zMove&&wafer.parent===m.groups.xMove&&chuck.parent===m.groups.xMove)
 }
 assert.equal(probes,4851);assert.deepEqual(m.parts.map(sameGeometry),before);m.apply({...DEFAULT});
 for(const p of [null,[],{cut:true,x:NaN,z:0},{cut:true,x:1.1,z:0},{cut:1,x:0,z:0},{cut:true,x:0,z:0,extra:1},{cut:true,x:0,z:Infinity}]){assert.equal(validPose(p),false);assert.throws(()=>m.apply(p));}
 assert.deepEqual(m.parts.map(sameGeometry),before)
});
test('Inspection skin mask only changes explicitly occluding parts and attached visible legends, no physical door transforms or source motion',()=>{
 m.apply({...DEFAULT});const before=m.parts.map(o=>o.matrixWorld.toArray());const visible=m.parts.map(o=>o.visible);m.apply({cut:true,x:0,z:0});
 assert.deepEqual(m.parts.map(o=>o.matrixWorld.toArray()),before);assert.deepEqual(m.parts.filter((o,i)=>o.visible!==visible[i]),m.parts.filter(o=>m.cutaways.includes(o)));assert(m.cutaways.every(o=>o.visible===false));assert(m.parts.filter(o=>o.userData.part==='controls'||o.userData.part==='stage'||o.userData.part==='wafer').every(o=>o.visible));m.apply({...DEFAULT});assert.deepEqual(m.parts.map(o=>o.visible),visible);
});
test('Actual named source reciprocal rays find intended visible mesh at four responsive widths, including passive E-stop and wafer',()=>{
 const cam=new T.OrthographicCamera(-1,1,1,-1,.01,30),targets={front:'Main emergency cap passive lens or cap',left:'NIST automatic handling enclosure amber documentary viewing pane',chamber:'Polished massive main unit plate',optics:'Closed exposure optics housing',stage:'Exchange chuck support plate',wafer:'Seated illustrative 100 mm wafer',loader:'Cassette lower support slab',controls:'Main emergency cap passive lens or cap',underside:'Isolation pod top flange -0.37:0.31',workstation:'Monitor neutral authored blank screen 1.46'};
 let count=0;for(const [view,name]of Object.entries(targets)){const o=mesh(name);for(const [w,h]of [[255,460],[325,460],[703,560],[1328,680]]){
  m.apply({cut:views[view].cut===true,x:0,z:0});fit(cam,view,w/h);const b=bounds(o),c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),ps=[c];for(const x of [-.4,0,.4])for(const y of [-.4,0,.4])for(const z of [-.4,0,.4])ps.push(c.clone().add(V([x*size.x,y*size.y,z*size.z])));
  let hit=false;for(const p of ps){const q=p.clone().project(cam);if(Math.abs(q.x)>.98||Math.abs(q.y)>.98||Math.abs(q.z)>1)continue;ray.setFromCamera(new T.Vector2(q.x,q.y),cam);const a=pickVisible(ray,m.root);if(a?.object===o){hit=true;break}}
  assert(hit,view+' '+name+' width '+w);count++
 }}assert.equal(count,40);m.apply({...DEFAULT})
});
test('Wafer macro view clears the fixed front retaining rail and shows the true unobstructed specimen surface',()=>{
 const cam=new T.OrthographicCamera(-1,1,1,-1,.01,30),o=m.wafer;let count=0;
 // Independent actual surface lattice lies inside the source round wafer, not
 // a projected bounding box. Every ray must return this same foremost body.
 for(const [w,h]of [[255,460],[325,460],[703,560],[1328,680]]){
  m.apply({cut:true,x:0,z:0});fit(cam,'wafer',w/h);
  let n=0;for(let i=0;i<11;i++)for(let j=0;j<11;j++){
   const x=(i-5)*.009,z=(j-5)*.009;if(Math.hypot(x,z)>.047)continue;
   const p=o.localToWorld(new T.Vector3(x,.00025,z)).project(cam);assert(Math.abs(p.x)<.98&&Math.abs(p.y)<.98&&Math.abs(p.z)<1);
   ray.setFromCamera(new T.Vector2(p.x,p.y),cam);assert.equal(pickVisible(ray,m.root)?.object,o,'wafer surface occluded by unrelated foreground');n++
  }assert.equal(n,89);count+=n
 }assert.equal(count,356);m.apply({...DEFAULT})
});
const src=readFileSync('src/lib/equipment/02-03/physical-client.mjs','utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,a+' '+b);return src.slice(i,j)};
test('Actual source current-frame scroll translation refresh admits click, stale size, mid-gesture relocation and physical foreign overlay reject',()=>{
 const doc={hidden:false},win={document:doc},box={x:7,y:12,width:300,height:460},cv={isConnected:true,ownerDocument:doc,getRootNode:()=>doc,width:300,height:460,getBoundingClientRect:()=>box},gl={held:false,isContextLost(){return this.held}};
 const renderer={domElement:cv,getContext:()=>gl},camera={updateMatrixWorld(){},matrixWorld:new T.Matrix4(),projectionMatrix:new T.Matrix4()};
 const q=new Function('document','cv','renderer','camera','devicePixelRatio',cut('const same=','function viewport()')+cut('function viewport(){','function hide()')+cut('function currentFrame(){','function go(')+'let departed=false,lost=false,active={uuid:"S"},lastFrame=null,asset="physical",view="overview",serial=0,pose={cut:false,x:0,z:0},draws=0,invalidations=0;function draw(){draws++;lastFrame=viewport();return !!lastFrame}function invalidate(){invalidations++;lastFrame=null}return{viewport,witness,draws:()=>draws,invalidations:()=>invalidations,set(k,v){if(k==="lastFrame")lastFrame=v;if(k==="lost")lost=v;if(k==="departed")departed=v}}')(doc,cv,renderer,camera,1);
 q.set('lastFrame',q.viewport());assert(q.witness());box.y-=32;assert.equal(q.witness().box.y,-20);assert.equal(q.draws(),1);box.width=301;assert.equal(q.witness(),null);box.width=300;q.set('lastFrame',q.viewport());gl.held=true;assert.equal(q.witness(),null);gl.held=false;q.set('lastFrame',q.viewport());doc.hidden=true;assert.equal(q.witness(),null);doc.hidden=false;q.set('lastFrame',q.viewport());cv.isConnected=false;assert.equal(q.witness(),null);cv.isConnected=true;assert.equal(q.invalidations(),4);q.set('lastFrame',q.viewport());
 const oldD=globalThis.document,oldW=globalThis.window;doc.defaultView=win;let owner=cv;doc.elementFromPoint=()=>owner;globalThis.document=doc;globalThis.window=win;let activations=0;
 try{const g=createGesture(cv,q.witness,()=>activations++,()=>!!q.witness());const e=buttons=>({isTrusted:true,target:cv,isPrimary:true,button:0,buttons,pointerId:1,pointerType:'mouse',clientX:125,clientY:160});g.down(e(1));g.up(e(0));assert.equal(activations,1);g.down(e(1));box.y-=16;g.up(e(0));assert.equal(activations,1);g.down(e(1));g.up(e(0));assert.equal(activations,2);g.down(e(1));owner={};g.up(e(0));assert.equal(activations,2);owner=cv;g.down({...e(1),isTrusted:false});g.up(e(0));assert.equal(activations,2)}finally{if(oldD===undefined)delete globalThis.document;else globalThis.document=oldD;if(oldW===undefined)delete globalThis.window;else globalThis.window=oldW}
});
test('Actual source dry commands bound discrete motion, require current witness/cut inspection and rollback failed current draw',()=>{
 const q=new Function('model',cut('const same=','function viewport()')+cut('function command(action){','function hit(')+'let asset="physical",pose={cut:false,x:0,z:0},serial=0,ok=true,drawOK=true,cleared=0,retired=0;const inputs={retire(){retired++}};function witness(){return ok?{}:null}function clear(){cleared++}function draw(){return drawOK}function invalidate(){}return{command,pose:()=>({...pose}),set(k,v){if(k==="ok")ok=v;if(k==="draw")drawOK=v;if(k==="asset")asset=v},counts:()=>[cleared,retired]};')(m);
 m.apply({...DEFAULT});q.command('x-plus');assert.deepEqual(q.pose(),DEFAULT);q.command('cut');q.command('x-plus');assert.equal(q.pose().x,1);q.command('x-plus');assert.equal(q.pose().x,1);q.command('z-minus');assert.equal(q.pose().z,-1);q.set('draw',false);q.command('x-minus');assert.equal(q.pose().x,1);near(m.groups.xMove.position.x,METRIC.stepX);q.set('draw',true);q.set('ok',false);q.command('park');assert.equal(q.pose().x,1);q.set('ok',true);q.set('asset','direct');q.command('park');assert.equal(q.pose().x,1);q.set('asset','physical');q.command('park');assert.equal(q.pose().x,0);assert.equal(q.pose().z,0);q.command('cut');assert.deepEqual(q.pose(),DEFAULT);assert(q.counts().every(n=>n>0))
});
test('Source native graphics unavailable and retirement paths preserve verified state; no storage, network control or old solver mutation',()=>{
 assert(src.includes('renderer.getContext().isContextLost()')&&src.includes('if(!same(v,viewport())')&&src.includes('e.isTrusted')&&src.includes('crypto.subtle.digest')&&src.includes('bindNativeOrbitPointers')&&src.includes('visibilitychange')&&src.includes("renderer?.dispose()"));assert(!/localStorage|sessionStorage|navigator\.locks|expose\(|WebSocket|XMLHttpRequest|\.send\(/.test(src));
 const route=readFileSync('src/pages/simulations/equipment/02-03/review.astro','utf8');assert(route.includes('data-bts-preserve-backdrop="true"'));assert(route.includes(':global(body:has(#mla-doc) .pageTitle)'));assert(route.includes('PINS.photo.url'));assert(route.includes('Original numerical simulator'));
 const nav=readFileSync('src/pages/simulations/equipment/02-03/simulator.astro','utf8');assert(nav.includes('/simulations/equipment/02-03/review/'));
});
