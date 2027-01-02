import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS as D,REST as zero,VIEWS,viewPlan,buildPhysical,transition,needPose,pickVisible,availableView} from '../src/lib/equipment/06-04/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/06-04/source-geometry.mjs';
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
 for(const [i,q] of path.entries()){model.apply(q);for(const o of moving){const b=bound(o);let eligible=false;for(const z of fixedBounds.values()){broadPairs++;if(Math.min(...['x','y','z'].map(k=>Math.min(z.max[k],b.max[k])-Math.max(z.min[k],b.min[k])))>eps)eligible=true;else broadSeparated++}if(!eligible)continue;
  for(const a of actualTriangles(o)){const near=new Set();cells(a.b,k=>{for(const h of grid.get(k)??[])near.add(h)});for(const z of near){const bb=fixedBounds.get(z.o);if(!a.b.intersectsBox(z.b)||Math.min(...['x','y','z'].map(k=>Math.min(bb.max[k],b.max[k])-Math.max(bb.min[k],b.min[k])))<=eps)continue;comparisons++;if(cross(a,z)){count++;const key=o.name+' ↔ '+z.o.name;pairs[key]=(pairs[key]??0)+1;if(hits.length<40)hits.push([i,o.name,z.o.name])}}}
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


test('Original exact immutable direct and historical geometry, historical sole source PNG',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const x=rawGlb(a),y=rawGlb(c);assert.deepEqual([x.nodes.length,x.meshes.length,x.images?.length??0,y.nodes.length,y.meshes.length,y.images?.length??0],[46,45,0,62,32,1]);const n=r=>r.reduce((a,q)=>a+(q.index?.count??q.position.count)/3,0),j=geometryRows(S.direct),k=geometryRows(S.history);
 assert.deepEqual([j.length,n(j),k.length,n(k)],[45,796,62,12178]);
 assert.deepEqual(S.images.map(q=>[q.width,q.height,q.bytes.length,q.sha256]),[[580,100,6828,'305daa55cc3e728b24c8ef86b0d6e1c666424c2e3eaf47d62b973c7a3e27f0d7']]);assert.deepEqual(k.filter(q=>q.material.sourceImage!==null).map(q=>[q.path,q.name,q.material.sourceImage]),[[[61],'mesh_31',0]]);
});
test('Closed nominal physical Form 4 envelope excludes only backed text decals, grounded metric open extent',()=>{
 model.apply(zero);assert.equal(model.meshCount,meshes.length);assert.equal(new Set(meshes.map(o=>o.name)).size,meshes.length);assert(meshes.every(o=>typeof o.userData.owner==='string'&&o.geometry.attributes.position.array.every(Number.isFinite)&&o.geometry.attributes.normal.array.every(Number.isFinite)));
 const all=new T.Box3();for(const o of solid)all.union(bound(o));const dims=all.getSize(v());close(all.min.y,0);close(dims.x,D.width);close(dims.y,D.height);close(dims.z,D.depth);assert.deepEqual(connected().map(c=>c.length),[solid.length]);
 model.apply({hood:1,platform:0});const motionBounds=new T.Box3();for(const o of solid)motionBounds.union(bound(o));close(motionBounds.max.y,.8445,'documentary cover open aspect');model.apply(zero);
 console.log('Actual source census',meshes.length,meshes.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),model.labels.length,model.glazing.length);
});
test('Four physical grounded feet and continuous attached lower cabinet indexed loads',()=>{
 model.apply(zero);for(const x of [-145,145])for(const z of [-126,126]){const a=section('Grounded passive circular bench foot '+x+' '+z,'y',x/1000,z/1000),b=section('Continuous dark recessed lower foot plate','y',x/1000,z/1000);close(a[0],0);seat(a,b,0,.001)}
 for(const x of [-130,0,130])for(const z of [-110,0,110]){const a=section('Continuous dark recessed lower foot plate','y',x/1000,z/1000),b=section('Closed lower neutral wrap main body','y',x/1000,z/1000);seat(a,b,0,.001);}
});
test('Actual true rear filter apertures through source plate with independent blind backing and opaque front control',()=>{
 model.apply(zero);const grille=byName('Rear actual perforated passive mesh filter plate'),back=byName('Rear blind mesh-filter backing'),outer=byName('Rear lower continuous charcoal external wrap with true recessed apertures');let n=0;
 for(let i=0;i<21;i++)for(let j=0;j<8;j++){const q=[(i-10)*.0102,(81+(j-3.5)*9.2)/1000,-.22];assert.equal(rayHits(grille,q,[0,0,1],.06).length,0);assert.equal(rayHits(outer,q,[0,0,1],.06).length,0);assert(rayHits(back,q,[0,0,1],.06).length>0);n++}assert.equal(n,168);
 assert(rayHits(grille,[.0051,.081,-.22],[0,0,1],.06).length>0);
 const screen=byName('Right front blank passive touchscreen face');for(const x of [.04,.101,.15])for(const y of [.055,.09,.126])assert.equal(pickVisible(new T.Raycaster(v(x,y,.30),v(0,0,-1),0,.2),model.root)?.object,screen);
});
test('True transparent amber source shape, retained shell lip and continuous front seating in closed pose',()=>{
 model.apply(zero);assert.equal(model.glazing.length,2);assert(model.glazing.every(o=>o.material.transparent&&o.material.side===T.DoubleSide&&o.material.depthWrite===false&&o.material.opacity===.49));
 const walls=model.glazing[0],roof=model.glazing[1];
 for(const x of [-.15,0,.15])for(const y of [.24,.35,.48]){const z=section(walls,'z',x,y);assert.equal(z.length,2,JSON.stringify(z));close(z[0],.1797);close(z[1],.1835)}
 for(const z of [-.1,0,.10])for(const y of [.24,.35,.48]){const a=section(walls,'x',y,z);assert.equal(a.length,4,JSON.stringify(a));close(a[0],-.199);close(a[1],-.1952);close(a[2],.1952);close(a[3],.199)}
 for(const x of [-.13,0,.13])for(const z of [-.08,0,.10]){const y=section(roof,'y',x,z);assert.equal(y.length,2);close(y[0],.550);close(y[1],.554)}
 for(const x of [-.135,0,.135]){const a=section('Same retained dark lower hood edge and passive front hand hold','y',x,.181),b=section('Fixed front lower hood lip seating return','y',x,.181);assert.equal(a.length,2);assert.equal(b.length,2);close(a[0],b[1],'closed actual butt');close(a[1],.189)}
 for(const x of [-.10,0,.10])assert.equal(section(roof,'y',x,-.145).length,0,'actual rear roof notch');
});
test('Same physical hood bearing sleeve around fixed retained pin, measured indexed radial clearance and finite axial seat',()=>{
 let n=0;
 for(let i=0;i<=12;i++){model.apply({hood:i/12,platform:0});for(const x of [-153,153]){
  const sleeve=byName('Same rear cover hinge bearing sleeve '+x),axle=byName('Stationary retained upper hinge axle '+(x<0?-137:137)),arm=byName('Same hinge sleeve to side shell structural return '+x);
  const a=bound(axle),b=bound(sleeve),c=bound(arm);assert(Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>.012);assert(Math.min(b.max.x,c.max.x)-Math.max(b.min.x,c.min.x)>.00049);assert(Math.max(a.min.x,c.min.x)-Math.min(a.max.x,c.max.x)>.00049);
  for(let j=0;j<24;j++){const t=2*Math.PI*(j+.37)/24,dir=v(0,Math.cos(t),Math.sin(t)),o=v(x/1000,.520,-.141);const sh=rayHits(sleeve,o.toArray(),dir.toArray(),.02),ah=rayHits(axle,o.toArray(),dir.toArray(),.02),dist=z=>Array.from(new Set(z.map(h=>Math.round(h.distance*1e8)/1e8))).sort((a,b)=>a-b);const sr=dist(sh),ar=dist(ah);assert(sr.length>=2&&ar.length>=1);assert(sr[0]-ar[0]>.00015,'actual rotating sleeve bore clearance '+JSON.stringify([sr,ar]));n++}
 }}assert.equal(n,624);model.apply(zero);
});
test('Illustrative dry tank has a true open top: indexed side walls, physically seated dry film and exact authored external measure',()=>{
 model.apply(zero);const ns=['Same real empty resin tank outer perimeter frame','Same lower dry film retaining frame','Same rear dry tank raised spout shoulder'],B=new T.Box3();for(const n of ns)B.union(bound(byName(n)));const b=B.getSize(v());close(b.x,D.tankWidth);close(b.z,D.tankDepth);close(b.y,D.tankHeight);
 const rim=byName(ns[0]),film=byName('Inert empty tank bottom documentary film surface');
 for(const x of [-.10,0,.10])for(const z of [-.045,.02,.090]){const p=[x,.31,z];assert.equal(rayHits(rim,p,[0,-1,0],.17).length,0);const hit=rayHits(film,p,[0,-1,0],.17);assert(hit.length>0);close(hit[0].point.y,.195)}
 for(const x of [-.147,.147]){const q=section(rim,'y',x,.02);assert.equal(q.length,2);close(q[0],.189);close(q[1],.243)}
 const F=section(ns[1],'y',0,.02),f=section(film,'y',0,.02);seat(F,f,0,.000001);
 const blade=byName('Same inert retained dry mixer blade');assert(bound(blade).min.y-bound(film).max.y>.0039);
});
test('Same illustrative standard build platform external plate and passive latch dimensions, exact authored retained layer fit',()=>{
 model.apply({hood:1,platform:0});const n=['Same inert standard build platform lower metal plate','Same standard platform upper charcoal perimeter frame','Same platform black front face','Same platform metal lateral upward folded support -108','Same platform metal lateral upward folded support 108','Same platform retained passive latch pad -108','Same platform retained passive latch pad 108','Same platform upper retained transverse bracket','Same central build platform mount latch housing','Same passive central upper latch cap','Same central latch stationary gold-colored tactile strip'];const B=new T.Box3();for(const q of n)B.union(bound(byName(q)));const ds=B.getSize(v());close(ds.x,D.platformWidth);close(ds.y,D.platformHeight);close(ds.z,D.platformDepth);
 const plate=byName(n[0]),frame=byName(n[1]);for(const x of [-.08,0,.08])for(const z of [-.025,.03,.09])seat(section(plate,'y',x,z),section(frame,'y',x,z),0,.001);
 const film=byName('Inert empty tank bottom documentary film surface');for(let i=0;i<=30;i++){model.apply({hood:1,platform:i/30});close(bound(plate).min.y,.380-D.platformIllustrativeTravel*i/30);assert(bound(plate).min.y-bound(film).max.y>.12)}
 model.apply(zero);
});
test('Indexed retained C-guide source channel has clearance, same moving shoe front cap and fixed rail backing',()=>{
 for(let i=0;i<=30;i++){model.apply({hood:1,platform:i/30});for(const x of [-10,10]){
  const rail=byName('Fixed central vertical guide rail '+x),left=byName('Same retained rail shoe side '+x+' -4.3'),right=byName('Same retained rail shoe side '+x+' 4.3'),front=byName('Same retained rail shoe front cross cap '+x),link=byName('Same physically retained guide shoe forward link '+x),back=byName('Fixed continuous central guide rail backing '+x);
  const y=.454-D.platformIllustrativeTravel*i/30,L=section(left,'x',y,-.113),R=section(right,'x',y,-.113),r=section(rail,'x',y,-.113);assert.equal(L.length,2);assert.equal(R.length,2);assert.equal(r.length,2);close(r[0]-L[1],.0003);close(R[0]-r[1],.0003);
  const a=section(rail,'z',x/1000,y),b=section(front,'z',x/1000,y),c=section(link,'z',x/1000,y),d=section(back,'z',x/1000,y);close(b[0]-a[1],.0005);seat(a,d,0,.0002);seat(b,c,0,.0003);
 }}model.apply(zero);
});
test('Complete actual indexed hood sweep at both platform terminals and platform sweep under retained open hood, no crossing',()=>{
 for(const [k,other]of [['hood',0],['hood',1],['platform',1]]){const moving=solid.filter(o=>descendants(o,model.parts[k])),p=Array.from({length:91},(_,i)=>k==='hood'?{hood:i/90,platform:other}:{hood:other,platform:i/90});model.apply(p[0]);const a=indexedSweep(moving,solid.filter(o=>!moving.includes(o)),p);assert.equal(a.count,0,JSON.stringify(a));assert(a.broadPairs>100000);if(k==='hood')assert(a.comparisons>100000);console.log(k,other,a.comparisons,a.broadPairs,a.broadSeparated);}
});
test('Mutable source pose changes only retained hood/platform transforms, same exact geometry and inverse',()=>{
 model.apply(zero);const before=geometryRows(model.root);const moving=meshes.filter(o=>descendants(o,model.parts.hood)||descendants(o,model.parts.platform));const staticNames=new Set(meshes.filter(o=>!moving.includes(o)).map(o=>o.name));model.apply({hood:1,platform:1});const after=geometryRows(model.root);
 assert.equal(before.length,after.length);for(let i=0;i<before.length;i++){const a=before[i],b=after[i];assert.deepEqual({...a,matrix:null},{...b,matrix:null});if(staticNames.has(a.name))assert.deepEqual(a.matrix,b.matrix)}
 model.apply(zero);assert.deepEqual(geometryRows(model.root),before);
 assert.equal(transition(zero,'platform'),null);assert.deepEqual(transition(zero,'hood'),{hood:1,platform:0});assert.deepEqual(transition({hood:1,platform:0},'platform'),{hood:1,platform:1});assert.deepEqual(transition({hood:1,platform:1},'platform'),{hood:1,platform:0});assert.equal(transition(zero,'print'),null);
 for(const p of [{hood:0,platform:NaN},{hood:.5,platform:0},{hood:0,platform:0,print:1},{hood:2,platform:0}])assert.throws(()=>needPose(p));
});
test('All six source plaques normal ray physically backs each actual surface at both retained poses',()=>{
 const expected={'Formlabs Form 4 documentary manufacturer family':'Observed neutral left front case wrap','Inactive control identification':'Right front blank passive touchscreen face','Rear documentary product designation':'Rear lower continuous charcoal external wrap with true recessed apertures','Dry cartridge family identity':'Same passive cartridge upper identification top','Dry platform documentary identity':'Same platform black front face','Stationary rear mast documentary identity':'Fixed black rear standing shroud'};
 let n=0;for(const p of [zero,{hood:1,platform:1}]){model.apply(p);assert.equal(model.labels.length,6);
 for(const l of model.labels){const s=l.userData.label,norm=v(0,0,1).transformDirection(l.matrixWorld);assert.equal(l.material.transparent,true);for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){const q=v(dx*s.w,dy*s.h,0).applyMatrix4(l.matrixWorld);const ray=new T.Raycaster(q.clone().addScaledVector(norm,.001),norm.clone().negate(),0,.01);const hit=ray.intersectObject(model.root,true).find(h=>!h.object.userData.label&&!h.object.material.transparent);assert.equal(hit?.object.name,expected[l.name]);assert(hit.distance-.001>=.000149&&hit.distance-.001<=.000201);n++}}
 }assert.equal(n,108);model.apply(zero);
});
test('Exact matched whole cameras cover every actual source geometry vertex across four native dimensions and retained poses',()=>{
 let n=0;for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [asset,r,p]of [['direct',S.direct,null],['history',S.history,null],['physical',model.root,zero],['physical',model.root,{hood:1,platform:0}],['physical',model.root,{hood:1,platform:1}]]){if(p)model.apply(p);const q=coverage(r,w,h,asset);
 for(const a of ['overview','front','side','rear']){assert.equal(q.views[a].outsideVertices,0,JSON.stringify({w,h,asset,p,a}));n++}for(const a of Object.keys(VIEWS)){const camera=q.views[a].camera;assert.equal(camera.near,.001);assert.equal(camera.far,12);assert(camera.matrix.every(Number.isFinite)&&camera.projection.every(Number.isFinite));}
 }assert.equal(n,80);model.apply(zero);
 for(const a of Object.keys(VIEWS))assert.equal(availableView(a,'direct'),['overview','front','side','rear'].includes(a));
});

test('Actual current source named-camera pointer targets have independent 3×3 reciprocal selected and visible surface rays at all four widths',()=>{
 const sizes=[[253,458],[323,458],[701,458],[1268,688]];
 const rows=[
 ['controls','Right front blank passive touchscreen face',zero,[[80,172],[100,156],[260,124],[500,184]],null],
 ['grip','Same retained dark lower hood edge and passive front hand hold',zero,[[97,227],[132,227],[321,226],[604,340]],'hood'],
 ['tank','Same real empty resin tank outer perimeter frame',{hood:1,platform:0},[[80,156],[100,136],[264,96],[508,140]],null],
 ['mixer','Same inert retained dry mixer blade',{hood:1,platform:0},[[56,282],[71,291],[223,315],[437,478]],null],
 ['platform','Same inert standard build platform lower metal plate',{hood:1,platform:0},[[40,244],[48,248],[188,252],[388,376]],'platform'],
 ['platform','Same central build platform mount latch housing',{hood:1,platform:0},[[100,192],[132,180],[316,156],[584,232]],'platform'],
 ['rearPorts','Rear actual perforated passive mesh filter plate',zero,[[76,240],[68,240],[216,240],[432,360]],null],
 ['bay','Fixed attached camera external black housing',{hood:1,platform:0},[[116,220],[148,216],[308,204],[564,304]],null]
 ];let n=0;for(const[view,name,p,pts,action]of rows){model.apply(p);for(let i=0;i<sizes.length;i++){const[w,h]=sizes[i],[x,y]=pts[i],plan=viewPlan(view,w,h),c=new T.OrthographicCamera(plan.left,plan.right,plan.top,plan.bottom,plan.near,plan.far);c.position.fromArray(plan.eye);c.lookAt(v(...plan.target));c.updateMatrixWorld(true);const ray=new T.Raycaster();ray.near=c.near;ray.far=c.far;for(const dx of [-2,0,2])for(const dy of [-2,0,2]){ray.setFromCamera(new T.Vector2((x+dx)/w*2-1,1-(y+dy)/h*2),c);const q=pickVisible(ray,model.root),actual=ray.intersectObject(model.root,true)[0];assert.equal(q?.object.name,name);assert.equal(actual?.object,q.object);assert.equal(q.object.userData.action,action);assert(q.distance>=c.near&&q.distance<=c.far);n++}}}assert.equal(n,288);model.apply(zero);
});
test('Source client exact actual source lifecycle guard and source camera clipping remain local to documentary review',()=>{
 const c=readFileSync('src/lib/equipment/06-04/physical-client.mjs','utf8'),p=readFileSync('src/pages/simulations/equipment/06-04/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-04/simulator.astro','utf8');
 for(const s of ['ray.near=camera.near;ray.far=camera.far;ray.setFromCamera','new T.OrthographicCamera(-1,1,1,-1,.001,12)','requestAnimationFrame(now=>tick(now,p))','p.presented===null?0:Math.min(now-p.presented,p.duration/4)','if(!draw()){cancel();return}','const a=e.currentTarget.value;if(trusted(e)&&currentFrame())use(a)','await sha(b)!==p.sha','await sha(b)!==p.rawSha','webglcontextlost','webglcontextrestored','visibilitychange','pagehide','currentStationControls','currentPhysicalOwner'])assert(c.includes(s),s);
 for(const s of ['form4-doc-hood','form4-doc-platform','form4-doc-canvas','form4-doc-label','form4-doc-asset','form4-doc-views','form4-doc-status','form4-doc-part','form4-doc-reset'])assert(p.includes(s),s);assert(old.includes('/simulations/equipment/06-04/review/'));assert(p.includes('No resin, exposure, printing, curing, slicing, hardware control'));
});
