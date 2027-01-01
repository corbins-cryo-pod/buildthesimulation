import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createPhysical,D,zero,holderPose,views,fit,pickVisible,PINS,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/03-02/physical-detail.mjs';
import {loadSources} from '../scripts/equipment-models/03-02/source-geometry.mjs';
const model=createPhysical(),eps=2e-7,v=(...a)=>new T.Vector3(...a),byName=n=>{const o=model.root.getObjectByName(n);assert(o,n);return o},bound=o=>new T.Box3().setFromObject(o,true);
const sha=b=>createHash('sha256').update(b).digest('hex');
function glb(b){assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())}
function descendants(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false}
function actualTriangles(o){
 const p=o.geometry.attributes.position,ind=o.geometry.index,c=ind?.count??p.count,out=[];
 for(let i=0;i<c;i+=3){const a=[0,1,2].map(j=>v().fromBufferAttribute(p,ind?ind.getX(i+j):i+j).applyMatrix4(o.matrixWorld)),e=a[1].clone().sub(a[0]),f=a[2].clone().sub(a[0]),n=e.clone().cross(f);if(n.lengthSq()<1e-22)continue;out.push({a,edges:[e,a[2].clone().sub(a[1]),a[0].clone().sub(a[2])],n:n.normalize(),b:new T.Box3().setFromPoints(a),o})}
 return out
}
function cross(a,b){
 // Exact world indexed triangle separation. Exclude coplanar/tangent contact; nonzero sidedness is required on both actual planes.
 if(!a.b.intersectsBox(b.b))return false;
 const side=(A,B)=>{const vals=B.a.map(z=>z.clone().sub(A.a[0]).dot(A.n));return Math.min(...vals)<-eps&&Math.max(...vals)>eps};
 if(!side(a,b)||!side(b,a))return false;
 for(const e of a.edges)for(const f of b.edges){const ax=e.clone().cross(f);if(ax.lengthSq()<1e-22)continue;ax.normalize();const x=a.a.map(z=>z.dot(ax)),y=b.a.map(z=>z.dot(ax));if(Math.max(...x)<Math.min(...y)-eps||Math.max(...y)<Math.min(...x)-eps)return false}
 return true
}
const step=.018;
function cells(b,fn){for(let x=Math.floor(b.min.x/step);x<=Math.floor(b.max.x/step);x++)for(let y=Math.floor(b.min.y/step);y<=Math.floor(b.max.y/step);y++)for(let z=Math.floor(b.min.z/step);z<=Math.floor(b.max.z/step);z++)fn(x+','+y+','+z)}
function indexedSweep(groups,path){
 const moving=o=>groups.some(g=>descendants(o,g));const motion=model.parts.filter(moving),fixed=model.parts.filter(o=>!moving(o));
 model.apply(path[0]);const grid=new Map(),fixedBounds=new Map();
 for(const o of fixed){fixedBounds.set(o,bound(o));for(const t of actualTriangles(o))cells(t.b,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)})}
 let count=0,comparisons=0;const hits=[],pairs={};
 for(const [i,q] of path.entries()){model.apply(q);for(const o of motion){const b=bound(o);if(![...fixedBounds.values()].some(x=>x.intersectsBox(b)))continue;
   for(const a of actualTriangles(o)){const near=new Set();cells(a.b,k=>{for(const h of grid.get(k)??[])near.add(h)});for(const z of near){if(!a.b.intersectsBox(z.b))continue;comparisons++;if(cross(a,z)){count++;const key=o.name+' ↔ '+z.o.name;pairs[key]=(pairs[key]??0)+1;if(hits.length<30)hits.push([i,o.name,z.o.name])}}}
 }}
 model.apply({...zero});return {count,comparisons,hits,pairs};
}

test('Exact original direct and compressed/decompressed historical bytes, distinct source models',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const x=glb(a),y=glb(c);assert.equal(x.nodes.length,84);assert.equal(x.images?.length??0,0);assert.equal(y.nodes.length,97);assert.equal(y.images.length,1);
 assert.deepEqual(x.nodes.find(n=>n.name==='Deck_880x595').scale,[.880,.018,.595]);
 assert.deepEqual(x.nodes.find(n=>n.name==='Coupon_L').translation,[-.280,1.205,-.068]);assert.deepEqual(x.nodes.find(n=>n.name==='Coupon_R').translation,[-.160,1.205,-.068]);
 assert(y.nodes.some(n=>n.name==='Rising_hoist_collar')&&y.nodes.some(n=>n.name==='Holder_plate_224mm')&&y.nodes.some(n=>n.name==='Witness_staging_inset'));
});
const close=(a,b,m)=>assert(Math.abs(a-b)<eps,[m,a,b].join(' '));
test('Owned actual indexed geometry, OEM envelope, pierced front vent, seated static support',()=>{
 model.apply(zero);const deck=bound(byName('Upper deck rounded edge 880 x 595'));close(deck.max.x-deck.min.x,D.width,'upper width');close(deck.max.z-deck.min.z,D.depth,'upper depth');close(deck.max.y,D.deck,'deck');close(bound(model.root).min.y,0,'floor');
 assert.equal(model.parts.length,model.owners.size);assert(model.parts.length>=250);assert(model.glazing.size===2);assert.equal(model.labels.length,10);console.log('geometry census',model.parts.length,model.parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0));
 for(const o of model.parts){assert.equal(model.owners.get(o),o.userData.part);assert(o.geometry.attributes.position.count>0);assert([...o.matrixWorld.elements].every(Number.isFinite));assert(bound(o).min.toArray().every(Number.isFinite))}
 const front=byName('Upper front sheet with 35 actual open relief holes'),back=byName('Dark recessed ventilation back plate');for(let i=0;i<7;i++)for(let j=0;j<5;j++){const ray=new T.Raycaster(v(-.412+.011*i,.765+.010*j,.35),v(0,0,-1),0,.15);assert.equal(ray.intersectObject(front).length,0);assert(ray.intersectObject(back).length)}
 for(const x of [-.388,.128])for(const z of [-.226,.224])close(bound(byName('Recessed grounded foot '+x+':'+z)).max.y,bound(byName('Recessed floor plinth')).min.y,'foot/plinth');
 close(bound(byName('Raised cream chamber pedestal')).min.y,deck.max.y,'stand on upper deck');
 const fixed=byName('Fixed raised silver seating land'),bottom=byName('Moving outer guard lower retaining rim');close(bound(fixed).max.y,bound(bottom).min.y,'guard seat');
 const glass=byName('Moving glass bottom retained annular collar');close(bound(glass).min.y,bound(fixed).max.y,'glass seat');
 for(const i of [0,1,2]){const cap=byName('Inert fixture holder resting cap '+i),plate=byName('Inert 224mm carrier plate'),p=cap.getWorldPosition(v()),down=new T.Raycaster(v(p.x,1.25,p.z),v(0,-1,0),0,.12),up=new T.Raycaster(v(p.x,1.15,p.z),v(0,1,0),0,.12);const a=down.intersectObject(cap),b=up.intersectObject(plate);assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'actual indexed holder three cap support');close(a[0].point.y,bound(cap).max.y,'cap upper actual surface')}
 for(const x of [-.065,.065])for(const z of [.005,.075]){const f=byName('Receiving support foot '+x+':'+z),o=byName('Receiving tray grounded upright '+x+':'+z),tray=byName('Raised receiving tray circular underplate');close(bound(f).min.y,deck.max.y,'receiving support feet on deck');close(bound(f).max.y,bound(o).min.y,'receiving support foot/column');close(bound(o).max.y,bound(tray).min.y,'receiving tray column contact');}
 for(const o of model.coupons)close(bound(o).min.y,bound(byName('Inert 224mm carrier plate')).max.y,'coupon seated to same plate');
 assert.deepEqual(model.coupons.map(o=>o.position.x),[-.060,.060]);assert(model.coupons.every(o=>o.parent===model.holder));
 const f=byName('Fixed hollow telescoping guide barrel'),r=byName('Moving inner telescoping shaft');
 const ray=new T.Raycaster(v(D.guideX,1.20,D.guideZ),v(0,1,0),0,.15);assert.equal(ray.intersectObject(f).length,0);assert(bound(r).min.y>bound(f).min.y);
 assert(bound(byName('Guard attached upper lift retaining pad')).intersectsBox(bound(byName('Moving chamber yoke shoulder'))),'retained yoke contact');
 for(const i of [0,1,24]){const pin=byName('Door continuous hinge pin'),leaf=byName((i%2===0?'Fixed':'Moving')+' hinge leaf '+i),knuckle=byName('Door alternating hinge knuckle '+i),y=.376-.286+i*.0238,x=i%2===0?.001:.0035,z=i%2===0?-.004:.0025,ray=new T.Raycaster(v(D.doorX+x,y+.025,D.doorZ+z),v(0,-1,0),0,.06);assert(ray.intersectObject(leaf).length&&ray.intersectObject(knuckle).length,'leaf and annular knuckle actual shared supported footprint');assert.equal(ray.intersectObject(pin).length,0,'annular wall attachment outside pin');}
 close(bound(byName('Inert lock slot')).min.z,bound(byName('Door lock recessed dark bottom')).max.z,'blind lock relief seated');
 const panel=byName('Black face supported by cream wedge');for(const name of ['Lower inactive display identity','Upper blank display identity']){const ob=byName(name),point=ob.getWorldPosition(v()),normal=v(0,0,1).transformDirection(ob.matrixWorld),ray=new T.Raycaster(point.clone().addScaledVector(normal,.02),normal.clone().negate(),0,.04),hit=ray.intersectObject(panel);assert(hit.length);assert(Math.abs(hit[0].distance-.02-.0002)<eps,'printed legend seated exact panel normal');}
 const lower=byName('Recessed black door lock bezel'),opening=byName('Cream access door with circular lock opening');const lockRay=new T.Raycaster(v(D.doorX+.560,.396,.390),v(0,0,-1),0,.15);assert.equal(lockRay.intersectObject(opening).length,0);assert(lockRay.intersectObject(byName('Door lock recessed dark bottom')).length);
 model.apply({chamber:1,holder:1,door:0});const tray=byName('Receiving tray dark circular carrier resting surface');close(bound(tray).max.y,bound(byName('Inert 224mm carrier plate')).min.y,'staged carrier true support');const p=tray.getWorldPosition(v()),a=new T.Raycaster(v(p.x,1.12,p.z),v(0,-1,0),0,.12).intersectObject(tray),b=new T.Raycaster(v(p.x,1.02,p.z),v(0,1,0),0,.12).intersectObject(byName('Inert 224mm carrier plate'));assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'actual indexed staged carrier support');assert(bound(byName('Moving inner telescoping shaft')).min.y<bound(byName('Fixed guide upper bearing collar')).max.y,'guide retained full travel');
 model.apply(zero);
});
test('Moving chamber and telescoping shaft actual sampled world indexed sweep against all fixed geometry',()=>{
 const q=indexedSweep([model.chamber,model.slide],Array.from({length:51},(_,i)=>({chamber:i/50,holder:0,door:0})));console.log('chamber indexed',JSON.stringify(q));assert.equal(q.count,0,JSON.stringify(q.hits));
});
test('Same carrier dry transfer and lower documentary door exact transformed indexed sweeps',()=>{
 const ts=new Set([0,.25,.72,1]);for(let i=0;i<=80;i++)ts.add(i/80);
 const stage=indexedSweep([byName('Illustrative grounded dry carrier receiving support')],[zero]);console.log('static receiving support indexed',JSON.stringify(stage));assert.equal(stage.count,0,JSON.stringify(stage.hits));
 const a=indexedSweep([model.holder],[...ts].sort((x,y)=>x-y).map(holder=>({chamber:1,holder,door:0})));console.log('carrier indexed',JSON.stringify(a));assert.equal(a.count,0,JSON.stringify(a.hits));
 const b=indexedSweep([model.door],Array.from({length:41},(_,i)=>({chamber:1,holder:1,door:i/40})));console.log('door indexed',JSON.stringify(b));assert.equal(b.count,0,JSON.stringify(b.hits));
});
test('Same exact source meshes and parent/transform custody across all admitted dry states',()=>{
 model.apply(zero);const rows=model.parts.map(o=>[o.uuid,o.parent.uuid,o.matrixWorld.elements.slice()]),source=model.coupons.map(o=>o.uuid);
 for(const p of [{chamber:1,holder:0,door:0},{chamber:1,holder:1,door:0},{chamber:1,holder:1,door:1},{chamber:1,holder:0,door:1},{chamber:0,holder:0,door:1},zero])model.apply(p);
 assert.deepEqual(model.parts.map(o=>[o.uuid,o.parent.uuid,o.matrixWorld.elements.slice()]),rows);assert.deepEqual(model.coupons.map(o=>o.uuid),source);
 for(const p of [{chamber:.5,holder:1,door:0},{chamber:0,holder:.1,door:0},{chamber:1,holder:0,door:NaN},{chamber:0,holder:0,door:-1},{...zero,x:3}])assert.throws(()=>model.apply(p));
 for(const t of [-1,1.1,NaN,Infinity])assert.throws(()=>holderPose(t));
});
test('Current exact source named cameras, reciprocal visible owner choices and both original assets',async()=>{
 const {direct,history,physical}=await loadSources();assert.equal(history.children.length,97);assert.equal(direct.children.length,1);
 const sizes=[[1328,680],[255,460],[325,460],[703,460]];for(const [w,h]of sizes){for(const [name,q]of Object.entries(views)){const c=new T.OrthographicCamera(-1,1,1,-1,.003,30);fit(c,name,w/h);assert(c.matrixWorld.elements.every(Number.isFinite)&&c.projectionMatrix.elements.every(Number.isFinite));assert(Math.abs(v(...q.t).project(c).x)<eps)}
  for(const r of [direct,history,physical.root]){const c=new T.OrthographicCamera(-1,1,1,-1,.003,30);fit(c,'overview',w/h);r.updateMatrixWorld(true);let max=0;r.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const q=v().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(c);max=Math.max(max,Math.abs(q.x),Math.abs(q.y));assert(Number.isFinite(q.z))}});assert(max<=.96,[r.name,w,max].join(' '))}
  for(const q of [{chamber:1,holder:0,door:0},{chamber:1,holder:1,door:0},{chamber:1,holder:1,door:1}]){model.apply(q);const c=new T.OrthographicCamera(-1,1,1,-1,.003,30);fit(c,'overview',w/h);for(const o of model.parts){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const z=v().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);assert(Math.max(Math.abs(z.x),Math.abs(z.y))<=.96,[w,o.name,z.x,z.y].join(' '));}}}
  for(const [name,part,pose]of [['chamber','chamber',zero],['hoist','hoist',zero],['holder','holder',{chamber:1,holder:0,door:0}],['stage','stage',{chamber:1,holder:1,door:0}],['door','door',zero],['controls','controls',zero]]){model.apply(pose);const c=new T.OrthographicCamera(-1,1,1,-1,.003,30);fit(c,name,w/h);const ray=new T.Raycaster();let n=0;for(let y=0;y<25;y++)for(let x=0;x<25;x++){ray.setFromCamera(new T.Vector2(-.96+1.92*x/24,-.96+1.92*y/24),c);if(model.owners.get(pickVisible(ray,model.root)?.object)===part)n++}assert(n>=1,[name,part,w,n].join(' '))}
 }model.apply(zero);
});
test('Exact current source ownership and native action boundary, original solver remains separate',()=>{
 const ids=new Map(),doc={getElementById:id=>ids.get(id)??null};function n(id,tagName,parentElement){const o={id,tagName,parentElement,ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(q){for(let p=q;p;p=p.parentElement)if(p===this)return true;return false}};if(id)ids.set(id,o);return o}
 const p=n('','MAIN',null),root=n('edv-doc-root','ARTICLE',p),s=n('edv-doc-section','SECTION',root),f=n('edv-doc-frame','DIV',s),c=n('edv-doc-canvas','CANVAS',f),l=n('edv-doc-label','SPAN',f),foreign=n('','SECTION',p),tags={asset:'SELECT',labels:'INPUT',chamber:'BUTTON',holder:'BUTTON',door:'BUTTON',views:'DIV',status:'P',part:'P'};
 const owns=()=>currentPhysicalOwner(doc,root,p,s,f,c,l),records=Object.fromEntries(Object.entries(tags).map(([k,t])=>[k,n('edv-doc-'+k,t,s)]));const vv=Object.keys(views).map(k=>{const a=n('edv-doc-view-'+k,'BUTTON',records.views);a.dataset={view:k};return a});records.views.children=vv;
 const all=()=>currentStationControls(doc,root,s,records,vv);assert(owns()&&all());
 for(const a of [root,s,f,c,l]){const old=a.parentElement;a.parentElement=foreign;assert(!owns());a.parentElement=old;assert(owns());ids.set(a.id,{...a});assert(!owns());ids.set(a.id,a)}
 for(const a of [...Object.values(records),...vv]){const old=a.parentElement;a.parentElement=foreign;assert(!all());a.parentElement=old;assert(all());ids.set(a.id,{...a});assert(!all());ids.set(a.id,a)}
 const client=readFileSync('src/lib/equipment/03-02/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/03-02/review.astro','utf8');assert.match(client,/e\.isTrusted===true&&!departed&&!document\.hidden/);assert.match(client,/await sha\(b\)!==p\.rawSha/);assert.match(client,/camera\.matrixWorld\.elements\.slice\(\)/);assert.doesNotMatch(client,/localStorage|sessionStorage|indexedDB/);assert.match(page,/Original synthetic paired-map comparison/);assert.match(page,/no.*vacuum|No vacuum/);
});
