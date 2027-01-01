import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createPhysical,D,zero,doorPose,trayPose,PIVOT,ARM_LENGTH,views,fit,pickVisible,PINS,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/03-10/physical-detail.mjs';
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
 let count=0,comparisons=0,broadPairs=0,broadSeparated=0;const hits=[],pairs={};
 for(const [i,q] of path.entries()){model.apply(q);for(const o of motion){const b=bound(o);let eligible=false;for(const z of fixedBounds.values()){broadPairs++;if(z.intersectsBox(b))eligible=true;else broadSeparated++}if(!eligible)continue;
   for(const a of actualTriangles(o)){const near=new Set();cells(a.b,k=>{for(const h of grid.get(k)??[])near.add(h)});for(const z of near){if(!a.b.intersectsBox(z.b))continue;comparisons++;if(cross(a,z)){count++;const key=o.name+' ↔ '+z.o.name;pairs[key]=(pairs[key]??0)+1;if(hits.length<30)hits.push([i,o.name,z.o.name])}}}
 }}
 model.apply({...zero});return {count,comparisons,broadPairs,broadSeparated,hits,pairs};
}

const close=(a,b,m)=>assert(Math.abs(a-b)<eps,[m,a,b].join(' '));
function exactHit(o,origin,direction,far=.5){return new T.Raycaster(v(...origin),v(...direction),0,far).intersectObject(o,false)}
test('Exact immutable original metric and historical raw sources',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const x=glb(a),y=glb(c);assert.equal(x.nodes.length,11);assert.equal(x.meshes.length,11);assert.equal(x.images?.length??0,0);assert.equal(y.nodes.length,168);assert.equal(y.meshes.length,16);assert.equal(y.images.length,1);
 assert.equal(x.nodes[6].name,'visual_door');assert.equal(x.nodes[7].name,'shelf');assert.equal(x.nodes[10].name,'dry_tray');assert.equal(y.nodes[0].name,'Nominal_610mm_width_lower_plinth');
});
test('Owned actual typed/indexed source physical geometry and exact plain 1750 nominal dimensions',()=>{
 model.apply(zero);const b=bound(model.root);close(b.min.x,-D.width/2,'left');close(b.max.x,D.width/2,'right');close(b.min.z,-D.depth/2,'rear');close(b.max.z,D.depth/2,'front');close(b.min.y,0,'floor');close(b.max.y,D.closedHeight,'closed nominal height');
 model.apply({door:1,tray:0});close(bound(model.root).max.y,D.openHeight,'open nominal height');
 assert.equal(model.parts.length,model.owners.size);assert(model.parts.length>=250);assert.equal(model.labels.length,27);assert.equal(model.glazing.size,0);assert.equal(new Set(model.parts.map(o=>o.name)).size,model.parts.length);
 console.log('actual geometry census',model.parts.length,model.parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),model.labels.length);
 for(const o of model.parts){assert.equal(model.owners.get(o),o.userData.part);assert(o.geometry.attributes.position.count>0);assert([...o.matrixWorld.elements].every(Number.isFinite));assert(bound(o).min.toArray().every(Number.isFinite))}
 const f=bound(byName('Nominal seated ceramic floor tray')),ce=bound(byName('Nominal ceramic roof slab'));close(f.max.y,D.cavityFloor,'cavity floor');close(ce.min.y,D.cavityCeil,'cavity ceiling');close(ce.min.y-f.max.y,D.cavity[1],'internal height');close(bound(byName('Ivory refractory aperture lip')).max.z-bound(byName('Nominal cold rear insulating plane')).max.z,D.cavity[2],'nominal inner depth from opening to rear surface');const l=bound(byName('Documentary refractory vertical side ridge -1:10')),r=bound(byName('Documentary refractory vertical side ridge 1:10'));close(r.min.x-l.max.x,D.cavity[0],'nominal clear width');
 model.apply(zero);
});
test('All actual side and moving-door visible grille holes and recessed blind backings',()=>{
 model.apply(zero);let count=0;for(const side of [-1,1])for(let i=0;i<48;i++){const z=-.003-(-.194+i*.0082),o=[side*.34,.079,z],d=[-side,0,0],front=byName('True lower side cooling grille '+side),back=byName('Recessed blind side grille interior '+side);assert.equal(exactHit(front,o,d,.08).length,0);assert(exactHit(back,o,d,.08).length);count++}
 const d=model.door;for(let i=0;i<78;i++){const x=-.276+i*.00715,z=.08,o=d.localToWorld(v(x,.001,z)).toArray(),dir=v(0,0,-1).transformDirection(d.matrixWorld).toArray();assert.equal(exactHit(byName('Continuous lower door front true vertical grille'),o,dir,.15).length,0);assert(exactHit(byName('Recessed blind moving door grille backing'),o,dir,.15).length);count++}assert.equal(count,174);
});
test('Actual support contacts from floor to base, ceramic floor, shelf legs, shelf and same tray',()=>{
 model.apply(zero);const base=byName('Grounded lower folded pan');for(const x of [-.254,.254])for(const z of [-.206,.197]){const f=byName('Rubber supporting foot '+x+':'+z);close(bound(f).max.y,bound(base).min.y,'actual foot top/base bottom');const a=exactHit(f,[x,.1,z],[0,-1,0]),b=exactHit(base,[x,0,z],[0,1,0]);assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'indexed foot contact')}
 const bed=byName('Supported lower refractory foundation'),lower=byName('Lower cabinet continuous top ledge'),floor=byName('Nominal seated ceramic floor tray'),slab=byName('Supported 310 by 270mm ceramic shelf plate'),tray=byName('Same empty dry tray bottom');
 close(bound(bed).min.y,bound(lower).max.y,'foundation on base');close(bound(floor).min.y,bound(bed).max.y,'floor tile seated');
 for(const x of [-.127,.127])for(const z of [D.shelfZ-.105,D.shelfZ+.105]){const l=byName('Ceramic floor-to-shelf support '+x+':'+z);const a=exactHit(floor,[x,.26,z],[0,-1,0]),b=exactHit(l,[x,.16,z],[0,1,0]),c=exactHit(l,[x,.27,z],[0,-1,0]),d=exactHit(slab,[x,.18,z],[0,1,0]);assert(a.length&&b.length&&c.length&&d.length);close(a[0].point.y,b[0].point.y,'actual floor support footprint');close(c[0].point.y,d[0].point.y,'actual shelf underside support footprint')}
 for(const t of [0,1]){model.apply({door:1,tray:t});for(const x of [-.07,.07])for(const z of [D.shelfZ-.06,D.shelfZ+.06]){const a=exactHit(slab,[x,.27,z],[0,-1,0]),b=exactHit(tray,[x,.20,z],[0,1,0]);assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'same tray fully seated both terminal orientations')}}
 close(D.cavityCeil-bound(slab).max.y,.195,'same original shelf nominal headroom');model.apply(zero);
});
test('Actual side grille blind backings and U-grip bridge now have true supported intersecting contact',()=>{
 model.apply(zero);const pan=byName('Grounded lower folded pan');for(const s of [-1,1]){const back=byName('Recessed blind side grille interior '+s);const x=s*.290,z=0;const A=exactHit(pan,[x,.08,z],[0,-1,0]),B=exactHit(back,[x,.02,z],[0,1,0]);assert(A.length&&B.length);assert(A[0].point.y-B[0].point.y>.00049&&A[0].point.y-B[0].point.y<.00051,'actual pan-to-blind backing seated overlap')}
 const bridge=byName('Centered low black bridge U grip'),face=byName('Large textured charcoal door exterior face');for(const x of [-.039,.039]){const foot=byName('Rectangular U grip anchored foot '+x),y=model.door.position.y+.052;const a=exactHit(foot,[x,y,.30],[0,0,-1]),b=exactHit(bridge,[x,y,.24],[0,0,1]),c=exactHit(foot,[x,y,.23],[0,0,1]),d=exactHit(face,[x,y,.30],[0,0,-1]);assert(a.length&&b.length&&c.length&&d.length);assert(a[0].point.z-b[0].point.z>.00019,'actual foot-to-grip overlap');assert(d[0].point.z-c[0].point.z>.00069,'actual foot-to-door face overlap')}
});
test('Exact bilateral fixed-length actual indexed side links and nominal door closure/opening',()=>{
 const pinLocal=v(0,ARM_LENGTH,0),fixedCenter=v(0,0,0);
 for(let i=0;i<=100;i++){const t=i/100;model.apply({door:t,tray:0});const q=doorPose(t);
  for(const [j,s]of [-1,1].entries()){const o=model.links[j],a=o.localToWorld(fixedCenter.clone()),b=o.localToWorld(pinLocal.clone()),target=model.door.localToWorld(v(s*D.armX,0,0));close(a.x,s*D.armX,'link fixed physical x');close(a.y,PIVOT.y,'link fixed y');close(a.z,PIVOT.z,'link fixed z');close(b.distanceTo(target),0,'same fixed-length link actual moving pin');close(a.distanceTo(b),ARM_LENGTH,'constant actual arm length');close(b.y,q.y,'actual endpoint y');close(b.z,q.z,'actual endpoint z')}
  assert(bound(model.door).max.y<=D.openHeight+eps);
 }
 model.apply(zero);close(bound(model.backing).min.z,bound(byName('Ivory refractory aperture lip')).max.z,'closed actual insulation lip mating plane');
 for(const s of [-1,1]){const y=PIVOT.y,z=PIVOT.z;assert.equal(exactHit(byName('Full rigid paired side lift arm '+s),[s*.33,y,z],[-s,0,0],.06).length,0,'actual annular source link hole');assert(exactHit(byName('Fixed retained side pivot pin '+s),[s*.33,y,z],[-s,0,0],.06).length,'retained pivot through source annular hole')}
 const a=exactHit(model.backing,[.184,.302,.16],[0,0,1],.10),b=exactHit(byName('Ivory refractory aperture lip'),[.184,.302,.24],[0,0,-1],.10);assert(a.length&&b.length);close(a[0].point.z,b[0].point.z,'actual indexed closed mating surface at refractory lip');
});
test('Continuous indexed dry rollback door and both retained side arms clear fixed source throughout',()=>{
 for(const tray of [0,1]){const path=Array.from({length:61},(_,i)=>({door:i/60,tray}));const data=indexedSweep([model.door,...model.links],path);console.log('door actual indexed sweep',tray,JSON.stringify(data));assert(data.comparisons>0);assert.equal(data.count,0,JSON.stringify(data))}
});
test('Actual outer shroud is seated, contains a true exposed fixed washer opening, and clears both moving arms axially',()=>{
 for(const s of [-1,1]){model.apply(zero);const cover=byName('Outer charcoal side shroud with actual pivot washer clearance '+s),washer=byName('Fixed outer pivot captive washer '+s),arm=byName('Full rigid paired side lift arm '+s);
  const a=bound(cover),b=bound(arm);close(s>0?a.max.x:-a.min.x,D.width/2,'actual nominal outer side shroud');const gap=s>0?a.min.x-b.max.x:b.min.x-a.max.x;assert(gap>.00039&&gap<.00041);
  const top=bound(byName('Short seated upper side shroud return with linkage relief '+s)),roof=bound(byName('Upper charcoal roof panel'));close(s>0?top.min.x:top.max.x,s>0?roof.max.x:roof.min.x,'roof side return seated on central roof');close(s>0?top.max.x:top.min.x,s>0?a.min.x:a.max.x,'roof side return seated on shroud');assert(top.max.z<.166,'actual forward linkage relief');
  const rayStart=[s*.33,PIVOT.y,PIVOT.z],rayDir=[-s,0,0];assert.equal(exactHit(cover,rayStart,rayDir,.08).length,0,'true shroud opening around fixed washer');assert(exactHit(washer,rayStart,rayDir,.08).length,'actual retained washer within aperture');
  for(const y of [.172,.492])for(const z of [-.205,.050]){const sp=byName('Actual seated side shroud spacer '+s+':'+y+':'+z),f=byName('Folded upper side sheet '+s),v=bound(sp),u=bound(f);close(s>0?v.min.x:v.max.x,s>0?u.max.x:u.min.x,'actual inner panel spacer contact');close(s>0?v.max.x:v.min.x,s>0?a.min.x:a.max.x,'actual spacer outer seat')}
  for(let i=0;i<=60;i++){model.apply({door:i/60,tray:0});const q=bound(arm);close(s>0?a.min.x-q.max.x:q.min.x-a.max.x,gap,'actual rotating arm constant positive outboard clearance')}
 }
 model.apply(zero);
});
test('Actual moving pin and both rigid link holes remain mutually clear throughout dry rollback',()=>{
 let pairs=0,comp=0,hits=[];
 for(let i=0;i<=60;i++){model.apply({door:i/60,tray:0});for(const link of model.links){const arm=link.children[0],grid=new Map();for(const a of actualTriangles(arm))cells(a.b,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(a)});
   for(const o of model.parts.filter(o=>descendants(o,model.door))){if(!bound(arm).intersectsBox(bound(o)))continue;pairs++;for(const b of actualTriangles(o)){const near=new Set;cells(b.b,k=>{for(const a of grid.get(k)??[])near.add(a)});for(const a of near){if(!a.b.intersectsBox(b.b))continue;comp++;if(cross(a,b))hits.push([i,arm.name,o.name])}}}
 }}
 assert(pairs>=122&&comp>0,'actual moving pin/link triangle near witnesses');assert.equal(hits.length,0,JSON.stringify(hits.slice(0,20)));console.log('actual moving linkage pair sweep',pairs,comp,hits.length);model.apply(zero);
});
test('Actual same supported empty tray lifts and rotates through 81 indexed source poses, no penetration',()=>{
 const ids=model.tray.children.slice();const path=Array.from({length:81},(_,i)=>({door:1,tray:i/80}));const data=indexedSweep([model.tray],path);console.log('tray actual indexed sweep',JSON.stringify(data));assert(data.broadPairs>=81*model.tray.children.length*(model.parts.length-model.tray.children.length));assert.equal(data.count,0,JSON.stringify(data));
 for(const q of path){model.apply(q);const b=bound(model.tray);assert(b.min.x>=-.18-eps&&b.max.x<=.18+eps&&b.min.z>=D.cavityRear-eps&&b.max.z<=D.cavityFront+eps&&b.min.y>=D.shelfTop-eps&&b.max.y<=D.cavityCeil-eps);assert(model.tray.children.every((o,i)=>o===ids[i]));const down=exactHit(byName('Supported 310 by 270mm ceramic shelf plate'),[0,.40,D.shelfZ],[0,-1,0]),up=exactHit(byName('Same empty dry tray bottom'),[0,.19,D.shelfZ],[0,1,0]);assert(down.length&&up.length);close(up[0].point.y-down[0].point.y,trayPose(q.tray).y-D.shelfTop,'actual indexed shelf-to-same-tray gap');if(q.tray>0&&q.tray<1)assert(trayPose(q.tray).y>=D.shelfTop)}
 model.apply(zero);for(const q of [{door:0,tray:.5},{door:2,tray:0},{door:1,tray:NaN},{door:1,tray:-1},{door:1,tray:0,foreign:1}])assert.throws(()=>model.apply(q));model.apply({door:0,tray:1});model.apply(zero);
});
test('Source named cameras finite and visible reciprocal actual owner witnesses at four CSS widths',()=>{
 const targets=[['overview','cabinet',{door:0,tray:0}],['controls','controls',{door:0,tray:0}],['door','door',{door:0,tray:0}],['link','link',{door:1,tray:0}],['chamber','muffle',{door:1,tray:0}],['shelf','tray',{door:1,tray:0}],['rear','rear',{door:0,tray:0}],['exhaust','exhaust',{door:0,tray:0}]];
 let seen=0;
 for(const [w,h] of [[1328,740],[255,460],[325,460],[703,408]])for(const [view,owner,pose] of targets){model.apply(pose);const c=new T.OrthographicCamera(-1,1,1,-1,.00003,30);fit(c,view,w/h);let n=0;const ray=new T.Raycaster;
  for(let y=1;y<14;y++)for(let x=1;x<16;x++){ray.setFromCamera(new T.Vector2(x/16*2-1,1-y/14*2),c);const hit=pickVisible(ray,model.root);if(hit&&model.owners.get(hit.object)===owner)n++}
  assert(n>0,[view,owner,w,n].join(' '));seen++;
 }assert.equal(seen,32);model.apply(zero);
});
test('Actual passive rear documentary plaques overlay their seated supports without coplanar z-fight',()=>{
 model.apply(zero);for(const [name,back]of [['Documentary rear model plaque','Rear model legend seated backing'],['Rear passive caution identity','Rear caution legend seated backing']]){const o=byName(name),b=byName(back),p=o.getWorldPosition(v());close(bound(b).min.z-p.z,.0001,'source decal positive outward separation');for(const x of [-.30,0,.30])for(const y of [-.30,0,.30]){const pos=o.localToWorld(v(x*o.userData.label.w,y*o.userData.label.h,0)),ray=new T.Raycaster(v(pos.x,pos.y,pos.z-.05),v(0,0,1),0,.1);const hit=pickVisible(ray,model.root);assert(hit&&hit.object===o,[name,x,y,hit?.object?.name])}}
});
test('Actual passive keypad relief and graphic have no coplanar or penetrating adjacent features',()=>{
 model.apply(zero);const q=model.parts.filter(o=>/Passive membrane key|LCD surrounding bezel|Passive printed step segment|Unlit documentary step marker/.test(o.name));let pairs=0;
 for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const a=q[i],b=q[j];if(!/Passive membrane key/.test(a.name)&&!/Passive membrane key/.test(b.name))continue;pairs++;const A=bound(a),B=bound(b),o=A.clone().intersect(B);if(!o.isEmpty()){const d=o.getSize(v());assert(!(d.x>eps&&d.y>eps&&d.z>eps),a.name+' overlaps '+b.name)}}
 assert(pairs>250);const bezel=bound(byName('Dark dormant LCD surrounding bezel'));for(const t of ['TEMP','TIME','PROG'])assert(bound(byName('Passive LCD header '+t)).min.y>bezel.max.y);
});
test('Current same owner control/source records only, reject foreign or replaced canvas/label/section/control',()=>{
 const doc={map:new Map,getElementById(id){return this.map.get(id)}},n=(id,tag,parent=null)=>{const q={id,tagName:tag,parentElement:parent,ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false}};doc.map.set(id,q);return q};
 const outer=n('outer','MAIN'),r=n('vul-doc-root','ARTICLE',outer),s=n('vul-doc-section','SECTION',r),f=n('vul-doc-frame','DIV',s),c=n('vul-doc-canvas','CANVAS',f),l=n('vul-doc-label','SPAN',f);const current=()=>currentPhysicalOwner(doc,r,outer,s,f,c,l);
 assert(current());c.parentElement=outer;assert(!current());c.parentElement=f;l.parentElement=s;assert(!current());l.parentElement=f;s.isConnected=false;assert(!current());s.isConnected=true;doc.map.set(c.id,{});assert(!current());doc.map.set(c.id,c);assert(current());
 const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',tray:'BUTTON',views:'DIV',status:'P',part:'P'},records=Object.fromEntries(Object.entries(tags).map(([k,t])=>[k,n('vul-doc-'+k,t,s)]));const buttons=Object.keys(views).map(k=>Object.assign(n('vul-doc-view-'+k,'BUTTON',records.views),{dataset:{view:k}}));records.views.children=buttons;const valid=()=>currentStationControls(doc,r,s,records,buttons);assert(valid());records.tray.parentElement=outer;assert(!valid());assert(!currentPhysicalControl(doc,r,records.tray));records.tray.parentElement=s;assert(valid());records.views.children=[...buttons].reverse();assert(!valid());records.views.children=buttons;assert(valid());doc.map.set(records.door.id,{});assert(!valid());
});
