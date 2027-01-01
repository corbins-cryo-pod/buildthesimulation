import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createPhysical,D,zero,lidPose,views,fit,pickVisible,PINS,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/04-01/physical-detail.mjs';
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
test('Exact original metric glTF and compressed/decoded historical bytes, untouched solver inputs',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);const x=JSON.parse(a),y=glb(c);assert.equal(x.nodes.length,79);assert.equal(x.meshes.length,17);assert.equal(y.nodes.length,90);assert.equal(y.meshes.length,20);assert.equal(y.images.length,2);assert(x.nodes.some(n=>n.name==='wafer'));assert(x.nodes.some(n=>n.name==='hoist-pivot'));
});
test('Exact source family cabinet body and lower/upper stepped height, source-owned complete physical geometry',()=>{
 model.apply(zero);assert.equal(model.parts.length,272);assert.equal(model.parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),65590);assert.equal(model.parts.length,model.owners.size);assert.equal(new Set(model.parts.map(o=>o.name)).size,model.parts.length);assert.equal(model.labels.length,17);assert.equal(model.glazing.size,0);
 const deck=bound(model.deck),upper=bound(byName('Upper equipment top cream closure'));close(deck.min.x,-D.width/2,'nominal family left');close(deck.max.x,D.width/2,'nominal family right');close(deck.max.z,.350,'top deck ends at visible sloped strip');close(bound(byName('Outer side skin with 180 genuine ventilation slits 1')).max.z,D.depth/2,'nominal bare cabinet body front');close(deck.min.z,-D.depth/2,'nominal body rear');close(deck.max.y,D.deck,'nominal deck');close(upper.max.y,D.height,'nominal family closed top');close(bound(byName('Lower cover continuous upper closure')).max.y,D.lowerCoverTop,'lower cover nominal top');
 const b=bound(model.root);close(b.min.y,0,'support floor');console.log('actual geometry census',model.parts.length,model.parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),model.labels.length,'actual extents',b.min.toArray(),b.max.toArray());
 for(const o of model.parts){assert.equal(model.owners.get(o),o.userData.part);assert(o.geometry.attributes.position.count>0);assert([...o.matrixWorld.elements].every(Number.isFinite));assert(bound(o).min.toArray().every(Number.isFinite))}
});
test('All 360 side and 10 matching-cover slots actual perforations, recessed seated blind backing',()=>{
 model.apply(zero);let n=0;
 for(const side of [-1,1]){const f=byName('Outer side skin with 180 genuine ventilation slits '+side),b=byName('Recessed blind ventilation backing '+side);
  for(let j=0;j<36;j++)for(let i=0;i<5;i++){const x=-.136+i*.068,y=.469+.046+(j-17.5)*.0074,z=-x,start=[side*.41,y,z],dir=[-side,0,0];assert.equal(exactHit(f,start,dir,.10).length,0);assert(exactHit(b,start,dir,.10).length);n++}
  const upper=byName('Upper cover side with genuine recessed vent slits '+side),blind=byName('Upper side recessed blind vent backing '+side);for(let j=0;j<5;j++){const p=upper.localToWorld(v(-.106,-.068+j*.009,0)),d=v(0,0,side).transformDirection(upper.matrixWorld),start=p.clone().addScaledVector(d,.06);assert.equal(exactHit(upper,start.toArray(),d.clone().negate().toArray(),.12).length,0);assert(exactHit(blind,start.toArray(),d.clone().negate().toArray(),.12).length);n++}
 }assert.equal(n,370);
});
test('Actual indexed cabinet and workstation supports, electrode pedestal, same wafer seated',()=>{
 model.apply(zero);const pan=byName('Grounded lower cabinet pan');for(const x of [-.32,.32])for(const z of [-.394,.394]){const f=byName('Fixed recessed leveling foot '+x+':'+z),stem=byName('Seated leveling stem '+x+':'+z);close(bound(f).max.y,bound(stem).min.y,'grounded foot to stem');close(bound(stem).max.y,bound(pan).min.y,'stem to pan');for(const o of [f,stem,pan])assert(exactHit(o,[x,.10,z],[0,-1,0]).length)}
 const work=byName('Independent stainless worktop');for(const x of [-.272,.272])for(const z of [-.284,.284]){const global=[x-1.02,z+.015],leg=byName('Stainless workstation tubular support '+x+':'+z),foot=byName('Seated workstation leveling foot '+x+':'+z);close(bound(foot).max.y,bound(leg).min.y,'workstation foot');close(bound(leg).max.y,bound(work).min.y,'leg supports worktop');for(const o of [leg,foot,work])assert(exactHit(o,[global[0],.90,global[1]],[0,-1,0],1).length)}
 const base=byName('Seated lower chamber foundation'),stem=byName('Lower electrode seated inert cylindrical pedestal'),p=model.lower,w=model.wafer;
 close(bound(base).max.y,bound(stem).min.y,'pedestal base');close(bound(stem).max.y,bound(p).min.y,'electrode supported');close(bound(p).max.y,D.platenTop,'platen height');close(bound(w).min.y,bound(p).max.y,'same wafer seat');close(bound(w).max.x-bound(w).min.x,D.waferDiameter,'actual wafer diameter');close(bound(p).max.x-bound(p).min.x,D.platenDiameter,'actual family nominal electrode diameter');
 for(const [x,z]of [[0,D.centerZ],[.04,D.centerZ+.03],[-.035,D.centerZ-.025]]){const a=exactHit(p,[x,1.18,z],[0,-1,0]),b=exactHit(w,[x,1.00,z],[0,1,0]);assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'actual indexed wafer/support contact')}
 for(const n of ['Independent monitor foot on worktop','Independent keyboard enclosure seated on desk','Independent inert mouse body']){const o=byName(n);close(bound(o).min.y,bound(work).max.y,'station desktop supports '+n)}
});
test('Actual same telescoping upper group shaft, bore and supported source arm, all motion poses',()=>{
 model.apply(zero);const rod=model.movingRod,sleeve=model.sleeve,wafer=model.wafer,wp=wafer.parent,wpos=wafer.getWorldPosition(v()).toArray(),lid=model.lid;
 const flange=model.movingSeal,track=byName('Documentary dark annular seating track');close(bound(flange).min.y,bound(track).max.y,'true closed annular seating contact');
 const a=exactHit(flange,[.166,.99,D.centerZ],[0,1,0]),b=exactHit(track,[.166,1.05,D.centerZ],[0,-1,0]);assert(a.length&&b.length);close(a[0].point.y,b[0].point.y,'indexed mating annulus');
 // Exact actual bore rays: axial axis passes sleeve void, and cylindrical separation is positive.
 const axial=[D.pivotX,1.15,D.pivotZ];assert.equal(exactHit(sleeve,axial,[0,-1,0],.20).length,0,'genuine open annular bore');
 for(const q of [model.sleeve,model.movingRod])assert(q.geometry.attributes.position.count>=64);
 const rodRadius=(bound(rod).max.x-bound(rod).min.x)/2;close(rodRadius,.019,'actual rod exterior radius');const bore=Array.from({length:sleeve.geometry.attributes.position.count},(_,i)=>Math.hypot(sleeve.geometry.attributes.position.getX(i),sleeve.geometry.attributes.position.getY(i))).sort((a,b)=>a-b)[0];close(bore,.021,'actual sleeve bore');assert(bore-rodRadius>.00199);
 const arm=byName('Integral supported inferred horizontal chamber arm'),head=byName('Rotating supported upper pivot head');assert(bound(arm).intersectsBox(bound(head)));
 const sourceChildren=lid.children.slice(),poses=Array.from({length:101},(_,i)=>i/100);
 for(const t of poses){model.apply({lid:t});const q=lidPose(t);close(model.hoist.position.y,q.lift,'current retained group actual lift');close(model.hoist.rotation.y,q.angle,'current retained group actual rotation');close(rod.getWorldPosition(v()).x,D.pivotX,'coaxial actual rod x');close(rod.getWorldPosition(v()).z,D.pivotZ,'coaxial actual rod z');
  const r=bound(rod),s=bound(sleeve);assert(Math.min(r.max.y,s.max.y)-Math.max(r.min.y,s.min.y)>.07,'actual positive retained shaft sleeve engagement');assert(wafer.parent===wp&&wafer.getWorldPosition(v()).distanceTo(v(...wpos))<eps);assert(lid.children.every((o,i)=>o===sourceChildren[i]));if(t<=.43)close(q.angle,0,'raise prior to rotation');if(t>=.43)close(q.lift,D.lift,'rotate only full illustrative lift');
 }model.apply(zero);
 for(const bad of [{lid:-1},{lid:1.01},{lid:NaN},{lid:0,foreign:1}])assert.throws(()=>model.apply(bad));
});
test('Continuous actual indexed triangle sweep of same physically linked chamber and rod against all fixed source',()=>{
 const path=Array.from({length:101},(_,i)=>({lid:i/100}));const z=indexedSweep([model.hoist],path);console.log('actual linked chamber indexed sweep',JSON.stringify(z));assert(z.comparisons>0);assert.equal(z.count,0,JSON.stringify(z));
});
test('Passive front circular viewport is a real aperture with supported dark pane, not a painted circle',()=>{
 model.apply(zero);const f=byName('Lower chamber cream front cover with actual viewport hole'),p=byName('Dark inert recessed circular viewport blind glass');const o=[0,1.0755,D.centerZ+.34];assert.equal(exactHit(f,o,[0,0,-1],.12).length,0);assert(exactHit(p,o,[0,0,-1],.12).length);
 const ring=byName('Photographed round front viewport satin outer bezel'),b=bound(ring),c=bound(f);assert(b.min.z<c.max.z&&b.max.z>c.max.z);for(const q of [p,ring])assert(q.geometry.attributes.position.count>=64);
});
test('Actual rear blind inserts and circular front pane have true supported hidden seat, no disconnected disk',()=>{
 model.apply(zero);const panel=byName('Blind rear removable service panel');
 for(const x of [-.22,-.145,-.07,.005]){const d=byName('Blind recessed rear face '+x),p=exactHit(panel,[x,.205,-.50],[0,0,1]),q=exactHit(d,[x,.205,-.45],[0,0,-1]);assert(p.length&&q.length);close(q[0].point.z-p[0].point.z,.001,'actual rear blind insert seats into service backing');close(bound(d).min.z,-.4739,'visible outer face remains unchanged')}
 const pane=byName('Dark inert recessed circular viewport blind glass'),lip=byName('Round viewport black recessed inner ring'),center=pane.getWorldPosition(v());for(let i=0;i<8;i++){const a=i*Math.PI/4+.047,p=[center.x+.01425*Math.cos(a),center.y+.01425*Math.sin(a),center.z+.05],x=exactHit(pane,p,[0,0,-1]),y=exactHit(lip,p,[0,0,-1]);assert(x.length&&y.length,'actual eight overlapping radial pane/ring sections');assert(x[0].point.z>bound(lip).min.z+eps&&x[0].point.z<bound(lip).max.z-eps)}
});
test('Exact source named cameras and current real surface reciprocal owner rays at four view sizes',()=>{
 const targets=[['overview','cabinet',0],['controls','console',0],['lid','lid',0],['hoist','hoist',1],['chamber','chamber',1],['platen','wafer',1],['upper','chamber',1],['rear','rear',0],['workstation','workstation',0]];
 let seen=0;for(const [w,h] of [[1328,740],[255,460],[325,460],[703,408]])for(const [view,owner,pose]of targets){model.apply({lid:pose});const c=new T.OrthographicCamera(-1,1,1,-1,.00003,30);fit(c,view,w/h);let n=0;const ray=new T.Raycaster;for(let j=1;j<15;j++)for(let i=1;i<17;i++){ray.setFromCamera(new T.Vector2(i/17*2-1,1-j/15*2),c);const h=pickVisible(ray,model.root);if(h&&model.owners.get(h.object)===owner)n++}assert(n>0,[view,owner,w,n].join(' '));seen++}assert.equal(seen,36);model.apply(zero);
});
test('Top deck has real front console clearance and five physically visible passive controls with actual seated sloped wedge',()=>{
 model.apply(zero);const console=byName('Photo-informed diagonal front control strip'),body=byName('Supported cream console wedge relief'),wedge=byName('Grounded continuous sloping console support wedge');const a=bound(model.deck);assert(a.max.z<.351,'source deck stops before real controls');
 const normal=v(0,1,0).transformDirection(console.matrixWorld);let seen=0;
 for(const x of [-.287,-.177,0,.175,.305]){const p=console.localToWorld(v(x,.034,0)),ray=new T.Raycaster(p.clone().addScaledVector(normal,.18),normal.clone().negate(),0,.25);const h=pickVisible(ray,model.root);assert(h&&model.owners.get(h.object)==='console'&&/pointer|center cap|cap center|cap/.test(h.object.name),[x,h?.object?.name]);seen++}assert.equal(seen,5);
 const yNear=console.localToWorld(v(0,0,-.05)).y,yFar=console.localToWorld(v(0,0,.05)).y;assert(yNear>yFar+.035,'actual operator strip slopes downward toward front, not hidden under deck');
 for(const x of [-.25,0,.25])for(const z of [-.03,0,.03]){const p=console.localToWorld(v(x,-.0135,z)),r=exactHit(wedge,[p.x,p.y+.10,p.z],[0,-1,0]),s=exactHit(body,[p.x,p.y-.05,p.z],[0,1,0]);assert(r.length&&s.length);close(s[0].point.y,p.y,'actual console underside');close(r[0].point.y-p.y,.0005,'actual indexed seated wedge overlap')}
});
test('Display support stays behind actual inactive visible glass while seated on workstation base',()=>{
 model.apply(zero);const stem=byName('Passive monitor support neck'),base=byName('Independent monitor foot on worktop'),screen=byName('Recessed monitor blue-gray inactive glass'),body=byName('Independent inert monitor housing');close(bound(stem).min.y,bound(base).max.y,'monitor stem seat');assert(bound(stem).max.z<bound(screen).min.z-.01,'support behind inactive glass');assert(bound(stem).intersectsBox(bound(body)),'actual support seats into monitor rear');for(const y of [1.021,1.039,1.045]){const p=[-1.02,y,.015-.147],h=pickVisible(new T.Raycaster(v(p[0],p[1],p[2]+.1),v(0,0,-1),0,.2),model.root);assert(h?.object===screen,[y,h?.object?.name].join(' '))}
});
test('Actual upper electrode face is independently visible in the open named inspection camera',()=>{
 model.apply({lid:1});for(const [w,h]of [[1328,740],[255,460],[325,460],[703,408]]){const c=new T.OrthographicCamera(-1,1,1,-1,.00003,30);fit(c,'upper',w/h);const ray=new T.Raycaster;let n=0;for(let j=1;j<15;j++)for(let i=1;i<17;i++){ray.setFromCamera(new T.Vector2(i/17*2-1,1-j/15*2),c);if(pickVisible(ray,model.root)?.object===model.upper)n++}assert(n>=68,[w,n].join(' '))}
 const c=new T.OrthographicCamera(-1,1,1,-1,.00003,30);fit(c,'upper',840/656);const ray=new T.Raycaster;let n=0,count=0;const names=new Set;for(let j=0;j<=20;j++)for(let i=0;i<=26;i++){ray.setFromCamera(new T.Vector2(i/26*2-1,1-j/20*2),c);const h=pickVisible(ray,model.root);assert(h&&descendants(h.object,model.lid),'upper macro unrelated fixed source surface '+h?.object?.name);if(h.object===model.upper)n++;names.add(h.object.name);count++}assert.equal(count,567);assert(n>=185&&names.has(model.movingSeal.name)&&names.has(model.chamberWall.name));model.apply(zero);
});
test('All non-decal physical source meshes have at least one actual adjoining source bounding candidate; painted accents are physically seated',()=>{
 model.apply(zero);const physical=model.parts.filter(o=>!model.labels.includes(o)),all=model.parts.map(o=>[o,bound(o)]),gap=(a,b)=>Math.hypot(...['x','y','z'].map(k=>Math.max(0,a.min[k]-b.max[k],b.min[k]-a.max[k])));
 for(const o of physical){const b=bound(o);assert(all.some(([q,c])=>q!==o&&gap(b,c)<eps),'isolated physical source mesh '+o.name)}
 for(const [accent,face]of [['Cabinet narrow red documentary accent','Upper removable cream front door'],['Upper narrow red front documentary accent','Upper equipment front cream skin']]){const a=byName(accent),b=byName(face),p=a.getWorldPosition(v());close(bound(a).min.z,bound(b).max.z,'accent source seat');const x=exactHit(a,[p.x,p.y,p.z-.04],[0,0,1]),y=exactHit(b,[p.x,p.y,p.z+.04],[0,0,-1]);assert(x.length&&y.length);close(x[0].point.z,y[0].point.z,'actual indexed accent physical contact')}
});
test('All source labels have position and real first visible physical surface where unobscured; passive controls do not command mechanics',()=>{
 model.apply(zero);for(const n of model.labels){assert(n.userData.label.lines.every(t=>typeof t==='string'&&t.length));assert(n.userData.label.w>0&&n.userData.label.h>0);assert(!n.userData.action)}
 assert(model.parts.filter(o=>o.userData.action).every(o=>o.userData.action==='lid'&&descendants(o,model.hoist)));assert(model.parts.filter(o=>o.userData.action).length>=5);for(const n of model.parts.filter(o=>model.owners.get(o)==='console'||model.owners.get(o)==='workstation'))assert(!n.userData.action);
 for(const name of ['Cabinet photographed navy manufacturer band','Cabinet photographic model legend','Upper front photographed rectangular dark navy band','Upper front photograph model name','Rear passive documentary label']){const q=byName(name),p=q.getWorldPosition(v()),n=v(0,0,1).transformDirection(q.matrixWorld),hit=pickVisible(new T.Raycaster(p.clone().addScaledVector(n,.05),n.clone().negate(),0,.1),model.root);assert(hit?.object===q,[name,hit?.object?.name].join(' '));}
});
test('Current same owner control/source records only, reject foreign or replaced canvas/label/section/control',()=>{
 const doc={map:new Map,getElementById(id){return this.map.get(id)}},n=(id,tag,parent=null)=>{const q={id,tagName:tag,parentElement:parent,ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false}};doc.map.set(id,q);return q};
 const outer=n('outer','MAIN'),r=n('rie-doc-root','ARTICLE',outer),s=n('rie-doc-section','SECTION',r),f=n('rie-doc-frame','DIV',s),c=n('rie-doc-canvas','CANVAS',f),l=n('rie-doc-label','SPAN',f);const current=()=>currentPhysicalOwner(doc,r,outer,s,f,c,l);
 assert(current());c.parentElement=outer;assert(!current());c.parentElement=f;l.parentElement=s;assert(!current());l.parentElement=f;s.isConnected=false;assert(!current());s.isConnected=true;doc.map.set(c.id,{});assert(!current());doc.map.set(c.id,c);assert(current());
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',views:'DIV',status:'P',part:'P'},records=Object.fromEntries(Object.entries(tags).map(([k,t])=>[k,n('rie-doc-'+k,t,s)]));const buttons=Object.keys(views).map(k=>Object.assign(n('rie-doc-view-'+k,'BUTTON',records.views),{dataset:{view:k}}));records.views.children=buttons;const valid=()=>currentStationControls(doc,r,s,records,buttons);assert(valid());records.lid.parentElement=outer;assert(!valid());assert(!currentPhysicalControl(doc,r,records.lid));records.lid.parentElement=s;assert(valid());records.views.children=[...buttons].reverse();assert(!valid());records.views.children=buttons;assert(valid());doc.map.set(records.lid.id,{});assert(!valid());
});
