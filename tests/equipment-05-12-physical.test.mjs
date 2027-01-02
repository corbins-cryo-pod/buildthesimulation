import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS as D,REST as zero,DOOR_TRAVEL,ANGLE0,ANGLE_TRAVEL,VIEWS,viewPlan,buildPhysical,transition,needPose,pickVisible,availableView} from '../src/lib/equipment/05-12/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-12/source-geometry.mjs';
const S=await loadSources(),model=S.physical,meshes=[];model.root.traverse(o=>{if(o.isMesh)meshes.push(o)});
const eps=2e-7,v=(...a)=>new T.Vector3(...a),byName=n=>{const o=model.root.getObjectByName(n);assert(o,n);return o},bound=o=>new T.Box3().setFromObject(o,true);
const close=(a,b,m='',e=eps)=>assert(Math.abs(a-b)<e,[m,a,b].join(' '));
const sha=b=>createHash('sha256').update(b).digest('hex');
function rawGlb(b){assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())}
function descendants(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false}
function actualTriangles(o){
 const p=o.geometry.attributes.position,ind=o.geometry.index,c=ind?.count??p.count,out=[];
 for(let i=0;i<c;i+=3){const a=[0,1,2].map(j=>v().fromBufferAttribute(p,ind?ind.getX(i+j):i+j).applyMatrix4(o.matrixWorld)),e=a[1].clone().sub(a[0]),f=a[2].clone().sub(a[0]),n=e.clone().cross(f);if(n.lengthSq()<1e-22)continue;out.push({a,edges:[e,a[2].clone().sub(a[1]),a[0].clone().sub(a[2])],n:n.normalize(),b:new T.Box3().setFromPoints(a),o})}
 return out
}
function cross(a,b){
 if(!a.b.intersectsBox(b.b))return false;
 const side=(A,B)=>{const vals=B.a.map(z=>z.clone().sub(A.a[0]).dot(A.n));return Math.min(...vals)<-eps&&Math.max(...vals)>eps};
 if(!side(a,b)||!side(b,a))return false;
 for(const e of a.edges)for(const f of b.edges){const ax=e.clone().cross(f);if(ax.lengthSq()<1e-22)continue;ax.normalize();const x=a.a.map(z=>z.dot(ax)),y=b.a.map(z=>z.dot(ax));if(Math.max(...x)<Math.min(...y)-eps||Math.max(...y)<Math.min(...x)-eps)return false}
 return true
}
const step=.018;
function cells(b,fn){for(let x=Math.floor(b.min.x/step);x<=Math.floor(b.max.x/step);x++)for(let y=Math.floor(b.min.y/step);y<=Math.floor(b.max.y/step);y++)for(let z=Math.floor(b.min.z/step);z<=Math.floor(b.max.z/step);z++)fn(x+','+y+','+z)}
function indexedSweep(moving,fixed,path){
 model.apply(path[0]);const grid=new Map(),fixedBounds=new Map();
 for(const o of fixed){fixedBounds.set(o,bound(o));for(const t of actualTriangles(o))cells(t.b,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)})}
 let count=0,comparisons=0,broadPairs=0,broadSeparated=0;const hits=[],pairs={};
 for(const [i,q] of path.entries()){model.apply(q);for(const o of moving){const b=bound(o);let eligible=false;for(const z of fixedBounds.values()){broadPairs++;if(z.intersectsBox(b))eligible=true;else broadSeparated++}if(!eligible)continue;
  for(const a of actualTriangles(o)){const near=new Set();cells(a.b,k=>{for(const h of grid.get(k)??[])near.add(h)});for(const z of near){if(!a.b.intersectsBox(z.b))continue;comparisons++;if(cross(a,z)){count++;const key=o.name+' ↔ '+z.o.name;pairs[key]=(pairs[key]??0)+1;if(hits.length<40)hits.push([i,o.name,z.o.name])}}}
 }}model.apply(zero);return {count,comparisons,broadPairs,broadSeparated,hits,pairs};
}
function section(n,axis,a,b,frame=null,tolerance=1e-8){const o=typeof n==='string'?byName(n):n,origin=axis==='y'?[a,-8,b]:axis==='x'?[-8,a,b]:[a,b,-8],d=axis==='y'?[0,1,0]:axis==='x'?[1,0,0]:[0,0,1],p=v(...origin),dir=v(...d),old=o.material;
 if(frame){p.applyMatrix4(frame.matrixWorld);dir.transformDirection(frame.matrixWorld)}o.material=new T.MeshBasicMaterial({side:T.DoubleSide});try{const hits=new T.Raycaster(p,dir).intersectObject(o,false),out=[];for(const q of hits){const x=(frame?frame.worldToLocal(q.point.clone()):q.point)[axis];if(!out.some(y=>Math.abs(x-y)<tolerance))out.push(x)}return out.sort((a,b)=>a-b)}finally{o.material.dispose();o.material=old}}
function seat(a,b,lo=0,hi=.010,tol=eps){assert.equal(a.length,2,JSON.stringify(a));assert.equal(b.length,2,JSON.stringify(b));const q=Math.min(a[1],b[1])-Math.max(a[0],b[0]);assert(q>=lo-tol&&q<=hi+tol,'Actual indexed seating overlap '+q+' '+JSON.stringify({a,b,lo,hi}));return q}

const solid=meshes.filter(o=>!o.userData.label);
function overlap(a,b){return ['x','y','z'].map(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]))}
function connected(){const list=solid.map(o=>({o,b:bound(o)}));let seen=new Set(),out=[];for(let i=0;i<list.length;i++)if(!seen.has(i)){let q=[i],c=[];seen.add(i);while(q.length){const k=q.pop(),a=list[k];c.push(a.o);const b=a.b.clone().expandByScalar(8e-7);for(let j=0;j<list.length;j++)if(!seen.has(j)&&b.intersectsBox(list[j].b)){seen.add(j);q.push(j)}}out.push(c)}return out.sort((a,b)=>b.length-a.length)}
function rayHits(o,start,dir,far=4){const old=o.material;o.material=new T.MeshBasicMaterial({side:T.DoubleSide});try{return new T.Raycaster(v(...start),v(...dir).normalize(),0,far).intersectObject(o,false)}finally{o.material.dispose();o.material=old}}
function radialSection(o,y,rdir,frame){const q=v(0,y,0).applyMatrix4(frame.matrixWorld),d=v(...rdir).transformDirection(frame.matrixWorld),h=rayHits(o,q.toArray(),d.toArray(),.1),out=[];for(const x of h)if(!out.some(y=>Math.abs(x.distance-y)<1e-8))out.push(x.distance);return out.sort((a,b)=>a-b)}
function movingAudit(moving,path){const union=new T.Box3();for(const p of path){model.apply(p);for(const o of moving)union.union(bound(o))}model.apply(zero);const fixed=solid.filter(o=>!moving.includes(o)&&union.clone().expandByScalar(.001).intersectsBox(bound(o)));return indexedSweep(moving,fixed,path)}
test('Exact historical and original pinned source geometry immutable, nominal source placement only',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const x=rawGlb(a),y=rawGlb(c);assert.deepEqual([x.nodes.length,x.meshes.length,x.images?.length??0,y.nodes.length,y.meshes.length,y.images?.length??0],[152,18,0,214,96,0]);
 const n=r=>r.reduce((a,q)=>a+(q.index?.count??q.position.count)/3,0),j=geometryRows(S.direct),k=geometryRows(S.history);assert.deepEqual([j.length,n(j),k.length,n(k)],[144,6732,214,13436]);assert.equal(S.images.length,0);
});
test('All actual typed geometry has unique named owner, two physically grounded observed assemblies only',()=>{
 model.apply(zero);assert.equal(model.meshCount,meshes.length);assert.equal(new Set(meshes.map(o=>o.name)).size,meshes.length);assert(meshes.every(o=>typeof o.userData.owner==='string'&&o.geometry.attributes.position.array.every(Number.isFinite)&&o.geometry.attributes.normal.array.every(Number.isFinite)));
 const c=connected();assert.equal(c.length,2,JSON.stringify(c.map(z=>z.map(o=>o.name))));assert(c[0].every(o=>!descendants(o,model.parts.auxiliary)));assert(c[1].every(o=>descendants(o,model.parts.auxiliary)));console.log('Physical source census',meshes.length,meshes.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),model.labels.length,model.glazing.length,c.map(x=>x.length));
 const main=bound(model.parts.base),aux=bound(model.parts.auxiliary);close(main.min.y,0);close(main.max.y,D.height);close(aux.min.y,0);assert(main.min.x-aux.max.x>.03,'separate actual grounded auxiliary cabinet');
});
test('Grounded main and auxiliary pads actual indexed footing and seated plinth sections',()=>{
 model.apply(zero);
 for(const x of [-530,530])for(const z of [-295,295]){const o=byName('Main cabinet physically grounded rubber pad '+x+' '+z),p=byName('Continuous closed black lower plinth'),a=section(o,'y',x/1000,z/1000),b=section(p,'y',x/1000,z/1000);assert.equal(a.length,2);close(a[0],0);seat(a,b,0,.004);}
 for(const x of [-135,135])for(const z of [-230,230]){const o=byName('Auxiliary seated grounded isolation pad '+x+' '+z),p=byName('Auxiliary lower black plinth return'),a=section(o,'y',x/1000,z/1000,model.parts.auxiliary),b=section(p,'y',x/1000,z/1000,model.parts.auxiliary);assert.equal(a.length,2);close(a[0],0);seat(a,b,0,.003);}
});
test('Actual cut ventilation openings independently ray-cast, backed blind source relief no functional connector',()=>{
 model.apply(zero);const a=byName('Observed auxiliary lower true perforation grille'),b=byName('Auxiliary recess blind dark back');let n=0;
 for(let y=-100;y<=100;y+=20)for(let x=-120;x<=120;x+=20){const q=v(x/1000,(215+y)/1000,.40).applyMatrix4(model.parts.auxiliary.matrixWorld).toArray();assert.equal(rayHits(a,q,[0,0,-1],.2).length,0);assert(rayHits(b,q,[0,0,-1],.2).length>0);n++}
 assert.equal(n,143);const z=byName('Rear actual cut rectangular ventilation relief'),w=byName('Rear dark blind ventilator backing');let m=0;
 for(let i=0;i<12;i++)for(let j=0;j<3;j++){const q=[(-355+(i-5.5)*24)/1000,(525+52-j*52)/1000,-.47];assert.equal(rayHits(z,q,[0,0,1],.15).length,0);assert(rayHits(w,q,[0,0,1],.15).length>0);m++}assert.equal(m,36);
 assert(rayHits(a,v(.009,.225,.40).applyMatrix4(model.parts.auxiliary.matrixWorld).toArray(),[0,0,-1],.2).length>0);
});
test('Actual four smoke sheets complete perimeter seats; two independent tracks and retained front guide shoes',()=>{
 model.apply(zero);assert.equal(model.glazing.length,4);assert(model.glazing.every(o=>o.material.transparent===true&&o.material.opacity===.2&&o.material.depthWrite===false));
 for(const x of [-610,610]){const p=byName('Fixed smoked side documentary sheet '+x);for(const z of [-344,344]){const k=byName('Side vertical glazing retaining channel '+x+' '+z);assert(overlap(bound(p),bound(k)).every(a=>a>eps))}}
 for(const n of ['Left front fixed panel','Right front sliding panel']){
  const k=n.startsWith('Left')?model.parts.leftPanel:model.parts.door;
  const p=byName(n+' retained smoke-transparent pane');for(const x of [-274,274]){const g=byName(n+' vertical gasket lip '+x);assert(overlap(bound(p),bound(g)).every(a=>a>eps))}
  for(const y of [1055,1839]){const g=byName(n+' horizontal gasket lip '+y);assert(overlap(bound(p),bound(g)).every(a=>a>eps))}
 }
 const fixed=byName('Fixed front track seated floor/roof rail 371 1038'),left=byName('Left front fixed panel retained dark passive grip'),right=byName('Right front sliding panel retained smoke-transparent pane');assert(bound(right).min.z-bound(left).max.z>.004);
 for(let i=0;i<=80;i++){model.apply({...zero,door:i/80});for(const x of [-210,210]){const q=byName('Right front sliding panel retained lower guide glide shoe '+x),b=bound(q),xx=(b.min.x+b.max.x)/2,zz=(b.min.z+b.max.z)/2;const a=section(q,'y',xx,zz),z=section(fixed,'y',xx,zz);assert.equal(a.length,2);assert.equal(z.length,2);close(a[0],z[1],'indexed exact seated sliding glide and fixed rail');assert(overlap(b,bound(fixed))[1]<eps);}}
 model.apply(zero);
});
test('Actual source door slider continuous swept AABB and finite indexed triangle checks against fixed geometry',()=>{
 const g=model.parts.door,moving=solid.filter(o=>descendants(o,g)),path=Array.from({length:81},(_,i)=>({...zero,door:i/80}));const first=new T.Box3().setFromObject(g,true);model.apply({...zero,door:1});const last=new T.Box3().setFromObject(g,true);close(first.min.x-last.min.x,DOOR_TRAVEL);close(first.max.x-last.max.x,DOOR_TRAVEL);close(first.min.y,last.min.y);close(first.min.z,last.min.z);
 const swept=new T.Box3();model.apply(zero);for(const o of moving){const b0=bound(o),b1=b0.clone().translate(v(-DOOR_TRAVEL,0,0));b0.union(b1);for(const f of solid.filter(q=>!moving.includes(q))){const a=overlap(b0,bound(f));assert(a.some(z=>z<=eps),'continuous translational swept volume '+o.name+' vs '+f.name+' '+a)}}
 const q=movingAudit(moving,path);console.log('actual door indexed sweep',q);assert.equal(q.count,0,JSON.stringify(q.pairs));assert(q.broadPairs>0&&q.broadSeparated===q.broadPairs);
});
test('Actual independently mounted sample and receiver concentric radial bores and axial support face seats',()=>{
 model.apply(zero);const A=model.parts.axis,shaft=byName('Fixed same central stationary lower axle'),sleeve=byName('Same central sample carrier sleeve'),sampleSeat=byName('Fixed central sample axial bearing collar'),fixedSeat=byName('Fixed lower concentric passive bearing seat'),rotor=byName('Same independently supported dry receiver carrier annulus');
 for(let i=0;i<16;i++){const t=Math.PI*2*i/16,d=[Math.cos(t),0,Math.sin(t)];const h=radialSection(shaft,-.013,d,A),s=radialSection(sleeve,-.013,d,A);assert.equal(h.length,1);assert.equal(s.length,2);assert(s[0]-h[0]>.0006,'true indexed static shaft and same rotating sleeve bore gap');assert(s[1]-s[0]>.0049);
  const x=.020*Math.cos(t),z=.020*Math.sin(t),a=section(sampleSeat,'y',x,z,A),b=section(sleeve,'y',x,z,A);close(a[1],b[0],'actual sample axial support collar seat');
  const xx=.035*Math.cos(t),zz=.035*Math.sin(t),f=section(fixedSeat,'y',xx,zz,A),r=section(rotor,'y',xx,zz,A);close(f[1],r[0],'actual receiver rotor shared stationary support seat face');}
});
test('Same flat retained sample lies on documentary common axis plane and both inert cap centers retain 185mm reference radius',()=>{
 const A=model.parts.axis,p=model.parts.sample,r=model.parts.receiver,holder=byName('Same inert flat vertical documentary specimen'),sc=byName('Fixed inert blind end cap at documentary reference'),rc=byName('Same passive opaque receiver cap at documentary radius');let ids=[holder.uuid,sc.uuid,rc.uuid];
 for(let i=0;i<=80;i++){const a=i/80;model.apply({...zero,angle:a});close(p.rotation.y,-(ANGLE0+ANGLE_TRAVEL*a));close(r.rotation.y,-2*(ANGLE0+ANGLE_TRAVEL*a));assert.deepEqual([holder.uuid,sc.uuid,rc.uuid],ids);
  const l=A.worldToLocal(holder.getWorldPosition(v())),x=A.worldToLocal(sc.getWorldPosition(v())),y=A.worldToLocal(rc.getWorldPosition(v()));
  close(Math.hypot(x.x,x.z),D.documentedReferenceRadius);close(Math.hypot(y.x,y.z),D.documentedReferenceRadius);close(x.y,l.y);close(y.y,l.y);
  const center=holder.localToWorld(v(0,0,.0015)),q=p.worldToLocal(center.clone());close(q.z,0,'vertical flat same retained documentary face passes through dry rotation axis');
 }
 model.apply(zero);
});
test('Both linked angle moving assemblies versus fixed geometry at eighty-one actual indexed poses',()=>{
 const a=model.parts.sample,b=model.parts.receiver,moving=solid.filter(o=>descendants(o,a)||descendants(o,b)),path=Array.from({length:81},(_,i)=>({...zero,angle:i/80}));const q=movingAudit(moving,path);console.log('actual angle indexed stationary sweep',q.count,q.comparisons,q.broadPairs,q.broadSeparated,q.pairs);assert(q.comparisons>0&&q.broadSeparated>0);assert.equal(q.count,0,JSON.stringify(q.pairs));
});
test('Same real co-moving sample versus receiver indexed sweep, relative angular source transforms retained',()=>{
 const A=solid.filter(o=>descendants(o,model.parts.sample)),B=solid.filter(o=>descendants(o,model.parts.receiver));let count=0,comparisons=0,pairs={};
 for(let i=0;i<=80;i++){model.apply({...zero,angle:i/80});for(const x of A){const bx=bound(x);let T0=null;for(const y of B){if(!bx.intersectsBox(bound(y)))continue;T0??=actualTriangles(x);const T1=actualTriangles(y);for(const t of T0)for(const z of T1)if(t.b.intersectsBox(z.b)){comparisons++;if(cross(t,z)){count++;let k=x.name+' ↔ '+y.name;pairs[k]=(pairs[k]??0)+1}}}}}
 model.apply(zero);console.log('actual linked relative co-motion exact comparisons',comparisons,pairs);assert.equal(count,0,JSON.stringify(pairs));
});
test('Bounded canonical dry source poses and reversible visual section never alter underlying geometry identity',()=>{
 const before=geometryRows(model.root).map(({name,position,normal,uv,index})=>[name,position,normal,uv,index]);assert.deepEqual(transition(zero,'door'),{...zero,door:1});assert.deepEqual(transition(zero,'angle'),{...zero,angle:1});assert.equal(transition({...zero,cut:1},'door'),null);assert.equal(transition(zero,'radiation'),null);
 for(const bad of [{},null,{...zero,angle:NaN},{...zero,cut:.5},{...zero,door:true}])assert.throws(()=>needPose(bad));
 model.apply({...zero,cut:1});assert.equal(model.parts.frame.visible,false);assert(model.parts.axis.visible);assert.deepEqual(geometryRows(model.root).map(({name,position,normal,uv,index})=>[name,position,normal,uv,index]),before);
 model.apply(zero);assert(model.parts.frame.visible);assert.equal(model.parts.door.position.x,.2925);
});
test('Named matched source camera whole views encompass exact actual original/source vertices at all current viewport widths',()=>{
 model.apply(zero);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){
  for(const [asset,q]of [['physical',model.root],['direct',S.direct],['history',S.history]]){const r=coverage(q,w,h,asset);for(const name of ['overview','front','side','rear'])assert.equal(r.views[name].outsideVertices,0,JSON.stringify([asset,w,h,name,r.views[name].projectedBounds]));}
  for(const k of Object.keys(VIEWS)){const q=viewPlan(k,w,h);assert(q.left<q.right&&q.bottom<q.top&&q.near===.001&&q.far===12)}
 }
});
function nearSource(w,h,view,p,predicate){model.apply(p);const q=viewPlan(view,w,h),c=new T.OrthographicCamera(q.left,q.right,q.top,q.bottom,q.near,q.far);c.position.fromArray(q.eye);c.lookAt(v(...q.target));c.updateMatrixWorld(true);const candidates=[];for(const o of solid.filter(predicate)){const b=bound(o);const C=b.getCenter(v());candidates.push(C);for(let j=1;j<5;j++)for(let i=1;i<5;i++)for(let k=1;k<3;k++)candidates.push(v(T.MathUtils.lerp(b.min.x,b.max.x,i/5),T.MathUtils.lerp(b.min.y,b.max.y,j/5),T.MathUtils.lerp(b.min.z,b.max.z,k/3)))}
 for(const world of candidates){const e=world.clone().project(c);if(Math.max(Math.abs(e.x),Math.abs(e.y),Math.abs(e.z))>=.96)continue;const x=(e.x+1)*w/2,y=(1-e.y)*h/2;let ok=true;for(const [a,b]of [[x,y],[Math.round(x),Math.round(y)]])for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const r=new T.Raycaster();r.near=c.near;r.far=c.far;r.setFromCamera(new T.Vector2((a+dx)/w*2-1,1-(b+dy)/h*2),c);const h0=pickVisible(r,model.root);if(!h0||!predicate(h0.object)){ok=false;break}}if(ok)return [x,y]}
 return null}
test('Actual source native-style exact reciprocal selected component rays, all four current widths',()=>{
 for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [view,p,pred]of [['enclosure',zero,o=>o.name==='Right front sliding panel retained dark passive grip'],['controls',zero,o=>o.userData.owner==='controls'&&!o.userData.action],['sample',{...zero,cut:1},o=>o.name==='Same inert flat vertical documentary specimen'],['receiver',{...zero,cut:1},o=>o.name==='Same sealed point-detector external charcoal case'],['source',{...zero,cut:1},o=>o.userData.owner==='source'],['auxiliary',zero,o=>o.userData.owner==='auxiliary']]){const pos=nearSource(w,h,view,p,pred);assert(pos,[w,h,view].join(' '));console.log('source genuine reciprocal',w,h,view,pos)}
 model.apply(zero)
});
test('Exact actual authored source label plane bounds, source metadata and actual native rendering guard source syntax',()=>{
 model.apply(zero);for(const o of model.labels){const q=o.userData.label;assert(q.width>=160&&q.height>=40&&q.lines.every(s=>s.length>0)&&o.material.transparent&&o.material.depthWrite===false);assert(o.geometry.attributes.position.array.every(Number.isFinite));}
 const raw=readFileSync('src/lib/equipment/05-12/physical-client.mjs','utf8');assert(raw.includes('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera')&&raw.includes('Math.min(now-p.presented,p.duration/4)')&&raw.includes('if(!draw()){cancel();return}')&&raw.includes('p.presented=now;p.elapsed=elapsed')&&raw.includes("if(action==='cut'){model.displayPose(next);pose=next;if(!draw()){model.displayPose(old);pose=old;")&&raw.includes("if(b.byteLength!==p.bytes||await sha(b)!==p.sha)"));
 assert(!availableView('constructor','physical')&&!availableView('sample','direct')&&availableView('overview','history'));
});

test('Every one of seven authored source decal planes is physically seated to its actual same backing in both dry terminal poses',()=>{
 const rows={
  'Passive right fascia documentary status':['Observed darker right passive control cluster panel',.0014],
  'Main documentary source family':['Blank passive charcoal access insert -415',.0008],
  'Rear passive external connection documentary legend':['Rear sealed external passive connector surround',.0002],
  'Front viewing panel documentary status':['Right front sliding panel retained smoke-transparent pane',.0004],
  'Auxiliary cabinet documentary identity':['Auxiliary opaque upper front inset',.0007],
  'Sealed source housing documentary legend':['Fixed passive source front side enclosure plate',.0006],
  'Receiver documentary exterior identity':['Same sealed point-detector external charcoal case',.001]
 };assert.equal(model.labels.length,Object.keys(rows).length);let count=0;
 for(const p of [zero,{...zero,door:1,angle:1}]){model.apply(p);for(const o of model.labels){const spec=o.userData.label,n=v(0,0,1).transformDirection(o.matrixWorld),want=rows[o.name];assert(want);for(const i of [-.35,0,.35])for(const j of [-.35,0,.35]){
  const q=o.localToWorld(v(spec.w*i,spec.h*j,0)),start=q.clone().addScaledVector(n,.004),r=new T.Raycaster(start,n.clone().negate(),0,.012);const hit=r.intersectObjects(solid,false).find(h=>{for(let k=h.object;k;k=k.parent)if(!k.visible)return false;return true});
  assert(hit&&hit.object.name===want[0],o.name+' '+JSON.stringify(hit?.object?.name));const gap=hit.distance-.004;assert(gap>0&&gap<=want[1]+.00006&&gap>=want[1]-.00006,'actual independently indexed source decal backing offset '+o.name+' '+gap);count++;
 }}}
 model.apply(zero);assert.equal(count,126);
});

test('Four upper cream frame rails actual indexed roof butt, no coplanar exterior band or open seam',()=>{
 model.apply(zero);const roof=byName('Continuous closed top ivory roof');
 for(const [name,x,z]of [['Cream enclosure horizontal perimeter return 1872 -365',0,-.365],['Cream enclosure horizontal perimeter return 1872 365',0,.365],['Cream enclosure lateral cross return 1872 -611',-.611,0],['Cream enclosure lateral cross return 1872 611',.611,0]]){
  const rail=byName(name),A=section(rail,'y',x,z),B=section(roof,'y',x,z);assert.equal(A.length,2);assert.equal(B.length,2);close(A[0],1.858);close(A[1],1.886);close(B[0],1.886);close(B[1],1.9);close(A[1],B[0],'actual indexed butt roof closure');assert(Math.min(A[1],B[1])-Math.max(A[0],B[0])<eps,'no positive coplanar exterior overlap');
 }
});
