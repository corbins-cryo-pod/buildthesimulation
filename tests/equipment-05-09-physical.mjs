import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS,REST,DIMENSIONS,ACTIONS,VIEWS,buildPhysical,poseValid,transition,viewPlan,availableView,pickVisible,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-09/physical-detail.mjs';
import {loadSources,coverage,geometryRows} from '../scripts/equipment-models/05-09/source-geometry.mjs';
const eps=8e-8,close=(a,b,e=eps)=>assert.ok(Math.abs(a-b)<=e,a+' vs '+b);
const part=(o,g)=>{for(let q=o;q;q=q.parent)if(q===g)return true;return false};
const bounds=o=>new T.Box3().setFromObject(o),allMeshes=p=>{const a=[];p.root.traverse(o=>{if(o.isMesh&&!o.userData.label)a.push(o)});return a};
let shared=null,orig=null;function model(){if(!shared)shared=buildPhysical();shared.root.traverse(o=>{o.visible=true});shared.displayPose(REST);return shared}
async function sources(){if(!orig)orig=await loadSources();return orig}
function named(p,n){const a=p.root.getObjectByName(n);assert.ok(a,n);return a}
function line(o,q,d){const old=o.material.side;o.material.side=T.DoubleSide;try{const a=new T.Raycaster(new T.Vector3(...q),new T.Vector3(...d),0,15).intersectObject(o,false).map(v=>v.point);return a.filter((v,i)=>!i||v.distanceTo(a[i-1])>1e-7).map(v=>v.toArray())}finally{o.material.side=old}}
const vertical=(p,n,x,z)=>line(named(p,n),[x,2.2,z],[0,-1,0]).map(v=>v[1]);
function butt(p,lower,upper,x,z,y){const a=vertical(p,lower,x,z),b=vertical(p,upper,x,z);assert.equal(a.length,2,lower);assert.equal(b.length,2,upper);close(a[0],y);close(b[1],y)}
function worldVertices(o){const p=o.geometry.attributes.position,a=[];for(let i=0;i<p.count;i++)a.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));return a}
function actualCrossRadius(o,x,y,z){
 const v=worldVertices(o),idx=o.geometry.index?.array??Array.from({length:v.length},(_,i)=>i);let low=Infinity,n=0;const center=new T.Vector2(y,z);
 for(let k=0;k<idx.length;k+=3){const tri=Array.from({length:3},(_,j)=>v[idx[k+j]]),points=[];
  for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],d=b.x-a.x;if(Math.abs(d)<1e-12)continue;const t=(x-a.x)/d;if(t>=-1e-10&&t<=1+1e-10){const q=new T.Vector2(a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);if(!points.some(p=>p.distanceTo(q)<1e-10))points.push(q)}}
  if(points.length===2){const [a,b]=points,D=b.clone().sub(a),t=Math.max(0,Math.min(1,center.clone().sub(a).dot(D)/D.lengthSq()));low=Math.min(low,a.clone().addScaledVector(D,t).distanceTo(center));n++}
 }
 assert.ok(n>=24&&Number.isFinite(low),o.name+' actual indexed through-section');return low
}
function overlapDepth(a,b){return Math.min(...['x','y','z'].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])))}
test('exact original direct and historical binary source and independently decoded topology',async()=>{
 const h=b=>createHash('sha256').update(b).digest('hex'),a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),raw=gunzipSync(b);
 assert.deepEqual([a.length,h(a),b.length,h(b),raw.length,h(raw)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const q=await sources(),D=geometryRows(q.direct),H=geometryRows(q.history);assert.equal(D.length,45);assert.equal(H.length,250);assert.equal(q.images.length,0);assert.equal(D.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),8792);assert.equal(H.reduce((n,x)=>n+(x.index?.count??x.position.count)/3,0),28668);
});
test('all new source mesh identities and finite actual indexed/nonindexed triangles remain present at every dry pose',()=>{
 const p=model(),M=allMeshes(p);assert.equal(p.meshCount,582);assert.equal(p.labels.length,12);assert.equal(M.length,p.meshCount-p.labels.length);assert.equal(new Set(M.map(x=>x.name)).size,M.length);
 for(const q of [REST,{...REST,cover:1},{...REST,cut:1},{...REST,cut:1,transfer:1}]){p.displayPose(q);assert.deepEqual(p.state,q);for(const o of M){const a=o.geometry.attributes.position,i=o.geometry.index?.array??Array.from({length:a.count},(_,i)=>i);assert.ok(i.length%3===0&&i.every(k=>k>=0&&k<a.count));assert.ok(o.matrixWorld.elements.every(Number.isFinite));assert.ok(a.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));assert.ok(o.userData.owner)}}
});
test('documented nominal holder geometry, real two through-openings, notch and two seated witness faces',()=>{
 const p=model(),b=named(p,'Same holder bottom annular grooved flange'),box=bounds(b);close(box.max.z-box.min.z,.025);close(box.max.x-box.min.x,.025);
 for(const z of [.1285,.1415])assert.deepEqual(vertical(p,'Same 25 mm holder top plate two real witness holes and edge notch',.64,z),[]);
 assert.equal(vertical(p,'Same 25 mm holder top plate two real witness holes and edge notch',.64,.135).length,2);
 assert.equal(vertical(p,'Same 25 mm holder top plate two real witness holes and edge notch',.6282,.135).length,0);assert.equal(vertical(p,'Same 25 mm holder top plate two real witness holes and edge notch',.6518,.135).length,2);
 butt(p,'Same 25 mm holder top plate two real witness holes and edge notch','Same inert square specimen witness A',.637,.135,1.127);
 butt(p,'Same 25 mm holder top plate two real witness holes and edge notch','Same inert small metallic witness B',.643,.135,1.127)
});
test('same retained carrier and true fork groove seats, physically separated from waist',()=>{
 const p=model(),parts=[p.parts.transfer,p.parts.carrier],ids=parts.map(x=>x.uuid),meshIds=allMeshes(p).filter(o=>part(o,p.parts.transfer)).map(o=>o.uuid);
 for(const f of [0,.25,.5,.75,1]){p.displayPose({...REST,cut:1,transfer:f});assert.deepEqual(parts.map(x=>x.uuid),ids);assert.deepEqual(allMeshes(p).filter(o=>part(o,p.parts.transfer)).map(o=>o.uuid),meshIds);const x=.64-.410*f;
  for(const sign of [-1,1]){const z=.135+sign*.0116;butt(p,'Same holder bottom annular grooved flange','Same fork retaining prong '+sign,x,z,1.121);assert.deepEqual(vertical(p,'Same holder visible cylindrical waist with rear cavity',x,z),[])}
  close(p.parts.transfer.position.x,-DIMENSIONS.transferTravel*f);
 }
 butt(p,'Fixed stage upper documentary face','Same holder bottom annular grooved flange',.23,.1466,1.117)
});
test('same removable cover supported by real fixed gasket, actual inner ledge and parked positive seat',()=>{
 const p=model(),id=p.parts.cover.uuid;
 butt(p,'Intro cover passive black recessed seating gasket','Same removable intro cover stainless outer ring',.72,.135,1.318);
 butt(p,'Same removable cover inner ledge supporting glass','Same removable clear documentary cover disk',.708,.135,1.322);
 assert.equal(vertical(p,'Intro chamber actual top plate with circular through-opening',.64,.135).length,0);
 assert.equal(vertical(p,'Intro chamber actual open top access neck',.64,.135).length,0);
 p.displayPose({...REST,cover:1});assert.equal(p.parts.cover.uuid,id);butt(p,'Cover parking padded supported seating ring','Same removable intro cover stainless outer ring',.88,.4,.872);
 close(p.parts.cover.position.x,.160);close(p.parts.cover.position.y,-.446);close(p.parts.cover.position.z,.265)
});
test('continuous cover sweep: exact actual tight mesh boxes, no positive-volume collision on any of three linear segments',()=>{
 const p=model(),a=allMeshes(p),moving=a.filter(o=>part(o,p.parts.cover)).map(o=>[o,bounds(o)]),fixed=a.filter(o=>!part(o,p.parts.cover)).map(o=>[o,bounds(o)]);
 const q=[[0,0,0],[0,.245,0],[.160,.245,.265],[.160,-.446,.265]];
 for(let j=0;j<3;j++)for(const [o,A]of moving)for(const [z,B]of fixed){
  let lo=0,hi=1;
  for(const [i,k]of ['x','y','z'].entries()){const d=q[j+1][i]-q[j][i],a=A.min[k]+q[j][i],b=A.max[k]+q[j][i],l=B.min[k]+1e-7-b,h=B.max[k]-1e-7-a;
   if(Math.abs(d)<1e-15){if(!(l<0&&h>0)){lo=1;hi=0;break}}else{const t1=l/d,t2=h/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2))}}
  assert.ok(hi<=lo+1e-12,o.name+' collides '+z.name+' segment '+j)
 }
});
test('continuous transfer sweep: all overlapping fixed boxes are actual indexed hollow passages and true radial clearance',()=>{
 const p=model(),a=allMeshes(p),moving=a.filter(o=>part(o,p.parts.transfer)),fixed=a.filter(o=>!part(o,p.parts.transfer));
 const bores=new Map([
  ['Actual hollow central main cylindrical envelope',[.23,1.13,.135]],['Main cylinder thick end flange 434',[.434,1.13,.135]],['Main enclosure right reducing plate true central passage',[.446,1.13,.135]],['Main to intro joined hollow transition tube',[.496,1.13,.135]],['Joined transfer collar 454',[.454,1.13,.135]],['Joined transfer collar 538',[.538,1.13,.135]],['Intro chamber true axial passage side 544',[.544,1.151,.135]],['Intro chamber side fitted true bore flange 544',[.536,1.151,.135]],['Intro chamber true axial passage side 736',[.736,1.151,.135]],['Intro chamber side fitted true bore flange 736',[.744,1.151,.135]],['Fixed true external transfer bearing sleeve',[.8,1.13,.135]],['Fixed bearing sleeve end flange 753',[.753,1.13,.135]],['Fixed bearing sleeve end flange 847',[.847,1.13,.135]]
 ]);
 let proof=0;const used=new Set();
 for(const o of moving){const A=bounds(o),swept=A.clone();swept.min.x-=DIMENSIONS.transferTravel;const verts=worldVertices(o);
  for(const z of fixed){if(overlapDepth(swept,bounds(z))<=1e-7)continue;
   const q=bores.get(z.name);assert.ok(q,o.name+' potential physical collision '+z.name);
   const B=bounds(z),R=Math.min(...[B.min.x+(B.max.x-B.min.x)*.1,q[0],B.max.x-(B.max.x-B.min.x)*.1].map(x=>actualCrossRadius(z,x,q[1],q[2])));
   const radial=Math.max(...verts.map(v=>Math.hypot(v.y-q[1],v.z-q[2])));
   assert.ok(R-radial>.0018,o.name+' true bore clearance '+z.name+' '+(R-radial));proof++;used.add(z.name)
  }
 }
 assert.equal(used.size,bores.size);assert.ok(proof>80)
});
test('grounded cabinet, rack and host have complete attached broad assembly graph; no isolated source relief',()=>{
 const p=model(),a=allMeshes(p).map(o=>[o,bounds(o)]),parent=a.map((_,i)=>i),find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
 for(let i=0;i<a.length;i++)for(let j=0;j<i;j++){const A=a[i][1],B=a[j][1],d=Math.hypot(...['x','y','z'].map(k=>Math.max(0,A.min[k]-B.max[k],B.min[k]-A.max[k])));if(d<=1e-6)parent[find(i)]=find(j)}
 const groups=new Map();a.forEach(([o,b],i)=>{const k=find(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push([o,b])});assert.equal(groups.size,3);for(const rows of groups.values()){assert.ok(rows.length>100);close(Math.min(...rows.map(q=>q[1].min.y)),0)}
});
test('actual indexed grounded cabinet post, foot, deck, passive rack relief and specimen stage contacts',()=>{
 const p=model();
 for(const x of [-316,892])for(const z of [-250,421]){butt(p,'Grounded cabinet rubber foot '+x+' '+z,'Cabinet foot fitted metal threaded collar '+x+' '+z,x/1000,z/1000,.020);butt(p,'Cabinet foot fitted metal threaded collar '+x+' '+z,'Cabinet lower structural plinth',x/1000,z/1000,.040)}
 for(const x of [-331,907])for(const z of [-266,436])butt(p,'Fixed vertical cabinet corner support '+x+' '+z,'Continuous brushed cabinet instrument tabletop',x/1000,z/1000,.8335);
 for(const [i,x]of [-970,-906,-851,-800,-751,-700,-649,-600].entries())if(i>0){const a=line(named(p,'Rack observed passive control seated bezel '+i),[x/1000+.0065,.85,.8],[0,0,-1]),b=line(named(p,'Rack passive indicator or relief face '+i),[x/1000+.0065,.85,.8],[0,0,-1]);assert.equal(a.length,2);assert.equal(b.length,2);close(a[0][2],b[1][2])}
 for(let i=0;i<3;i++){const b=named(p,'Closed passive column housing '+i),c=named(p,'Sealed flat passive crown insert '+i),q=bounds(b).max.y,x=b.position.x,z=b.position.z;butt(p,b.name,c.name,x,z,q);close(bounds(c).max.y,q+.007)}
 butt(p,'Fixed stage lower supported pedestal','Fixed stage upper passive support body',.23,.135,1.043);
 butt(p,'Fixed stage upper passive support body','Fixed stage upper documentary face',.23,.135,1.101)
});
test('actual sealed exterior windows have rear axial seat and positive radial gasket clearance',()=>{
 const p=model();
 for(const [n,x,y,z,r]of [['Front sealed observed viewport',.230,1.130,.401,126],['Intro sealed side inspection window',.640,1.147,.260,59]]){
  const window=named(p,n+' dark sealed documentary window'),ledge=named(p,n+' concealed axial window support ledge'),gasket=named(p,n+' seated dark gasket rim');
  for(let k=0;k<36;k++){const a=(k+.173)*Math.PI/18,X=x+.00053*r*Math.cos(a),Y=y+.00053*r*Math.sin(a),w=line(window,[X,Y,1],[0,0,-1]),l=line(ledge,[X,Y,1],[0,0,-1]);assert.equal(w.length,2);assert.equal(l.length,2);close(w[1][2],z+.0055);close(l[0][2],w[1][2]);
   const q=[x,y,z+.007],D=[Math.cos(a),Math.sin(a),0],W=line(window,q,D),G=line(gasket,q,D);assert.ok(W.length&&G.length);const gap=Math.hypot(G[0][0]-x,G[0][1]-y)-Math.hypot(W[0][0]-x,W[0][1]-y);assert.ok(gap>.000035,n+' actual radial clearance '+gap)
  }
 }
});
test('rack lower documentary printed plate has immediate physical backing',()=>{
 const p=model();const label=named(p,'Rack passive lower bank legend'),back=named(p,'Seated passive rack module face 6');for(const x of [-.875,-.789,-.703])for(const y of [.655,.662,.669]){const hits=line(back,[x,y,.5],[0,0,-1]);assert.equal(hits.length,2);close(label.position.z-hits[0][2],.0001)}
});
test('conforming exterior front/column collars follow actual indexed curved hull at their rear rim vertices',()=>{
 const p=model(),h=named(p,'Actual hollow central main cylindrical envelope');
 for(const [name,axis]of [['Front actual conforming viewport collar',2],['Inferred exterior source conforming mounting shoulder 0',1],['Inferred exterior source conforming mounting shoulder 1',1],['Inferred exterior source conforming mounting shoulder 2',1]]){
  const o=named(p,name),vs=[...new Map(worldVertices(o).map(v=>[v.toArray().map(q=>q.toFixed(10)).join(','),v])).values()],D=[0,0,0];D[axis]=-1;let seat=0;
  for(const v of vs){const q=v.toArray(),origin=[...q];origin[axis]+=1;const hit=line(h,origin,D);assert.ok(hit.length>=2);const delta=hit[0][axis]-q[axis];if(Math.abs(delta-.00012)<2e-7)seat++;else assert.ok(delta<.00013,name+' collar penetrates beyond tiny inferred seat')}
  assert.ok(seat>=128,name+' actual formed indexed rear contact '+seat)
 }
});
test('exact named whole matched camera coverage through desktop and all narrow dimensions, preserving original positions',async()=>{
 const {direct,history,physical:p}=await sources(),states=[['direct',direct],['history',history],['physical',p.root]];
 for(const [asset,o]of states){o.updateMatrixWorld(true);const verts=[];o.traverse(q=>{if(q.isMesh)for(const v of worldVertices(q))verts.push(v)});
  for(const [w,h]of [[1358,738],[253,458],[323,458],[701,408]])for(const v of ['overview','front','side','rear']){const plan=viewPlan(v,w,h,asset),c=new T.OrthographicCamera(plan.left,plan.right,plan.top,plan.bottom,plan.near,plan.far);c.position.fromArray(plan.eye);c.lookAt(new T.Vector3(...plan.target));c.updateMatrixWorld(true);let outside=0;const q=new T.Vector3();for(const p of verts){q.copy(p).project(c);if(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))>1+1e-10)outside++}assert.equal(outside,0,asset+' '+v+' '+w)}
 }
 assert.equal(viewPlan('overview',840,656,'history').eye[0]-viewPlan('overview',840,656,'direct').eye[0]<0,true);
});
test('bounded dry presentation transitions and original passive views are separate from original solver',()=>{
 for(const p of [null,{}, {...REST,cover:NaN},{...REST,transfer:2},{...REST,cut:.3},{cover:1,transfer:1,cut:1}])assert.equal(poseValid(p),false);
 assert.deepEqual(transition(REST,'cover'),{...REST,cover:1});assert.equal(transition(REST,'transfer'),null);assert.equal(transition({...REST,cover:1,cut:1},'transfer'),null);
 const s=transition(REST,'cut'),t=transition(s,'transfer');assert.deepEqual(t,{...REST,cut:1,transfer:1});assert.equal(transition(t,'cover'),null);assert.equal(transition(t,'cut'),null);assert.deepEqual(transition(t,'transfer'),s);
 assert.equal(transition(REST,'unknown'),null);assert.equal(availableView('holder','history'),false);assert.equal(availableView('overview','direct'),true);
 const p=model();assert.throws(()=>p.displayPose({cover:1,transfer:1,cut:0}));assert.deepEqual(p.state,REST);p.displayPose({...REST,cut:1});assert.equal(p.parts.cutaway.visible,false);assert.equal(p.parts.introCut.visible,false);assert.equal(p.parts.cover.visible,true);assert.equal(p.parts.transfer.visible,true);p.displayPose(REST);assert.equal(p.parts.cutaway.visible,true)
});
test('exact source pointer ray honors visible ancestry and ignores label/transparent glass, never manufactures anchors',()=>{
 const p=model(),gl=named(p,'Same removable clear documentary cover disk'),ring=named(p,'Same removable intro cover stainless outer ring');const ray=new T.Raycaster(new T.Vector3(.64,1.6,.215),new T.Vector3(0,-1,0));assert.equal(pickVisible(ray,p.root)?.object?.uuid,ring.uuid);
 const center=new T.Raycaster(new T.Vector3(.64,1.6,.135),new T.Vector3(0,-1,0));assert.notEqual(pickVisible(center,p.root)?.object?.uuid,gl.uuid);p.parts.cover.visible=false;assert.notEqual(pickVisible(ray,p.root)?.object?.uuid,ring.uuid)
});
test('canonical source DOM ownership and exact controls fail stale, replaced and foreign owners',()=>{
 const nodes=new Map(),doc={getElementById(id){return nodes.get(id)}};
 function make(tag,id,parent=null){const n={tagName:tag,id,isConnected:true,ownerDocument:doc,parentElement:parent,children:[],getRootNode(){return doc},contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false}};nodes.set(id,n);if(parent)parent.children.push(n);return n}
 const parent=make('DIV','parent'),root=make('ARTICLE','vp-doc-root',parent),sec=make('SECTION','vp-doc-section',root),frame=make('DIV','vp-doc-frame',sec),cv=make('CANVAS','vp-doc-canvas',frame),label=make('DIV','vp-doc-label',frame);
 const R={};for(const [k,t]of Object.entries({asset:'SELECT',labels:'INPUT',cover:'BUTTON',transfer:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))R[k]=make(t,'vp-doc-'+k,sec);
 const vv=Object.keys(VIEWS).map(v=>Object.assign(make('BUTTON','vp-doc-view-'+v,R.views),{dataset:{view:v}}));assert.ok(currentPhysicalOwner(doc,root,parent,sec,frame,cv,label));assert.ok(currentStationControls(doc,root,sec,R,vv));
 let foreign=make('CANVAS','vp-doc-canvas',frame);assert.equal(currentPhysicalOwner(doc,root,parent,sec,frame,cv,label),false);nodes.set(cv.id,cv);assert.ok(currentPhysicalOwner(doc,root,parent,sec,frame,cv,label));
 make('BUTTON','vp-doc-cover',sec);assert.equal(currentPhysicalControl(doc,root,R.cover),false);assert.equal(currentStationControls(doc,root,sec,R,vv),false);nodes.set(R.cover.id,R.cover);R.views.children.reverse();assert.equal(currentStationControls(doc,root,sec,R,vv),false)
});
