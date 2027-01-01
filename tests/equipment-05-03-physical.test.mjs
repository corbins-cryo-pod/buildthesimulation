import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS as D,REST as zero,WITNESS as W,VIEWS as views,HISTORY_OFFSET,validPose,nextPose,createPhysical,fit,pickVisible,MAX_HATCH} from '../src/lib/equipment/05-03/physical-detail.mjs';
import {loadSources,geometryRows} from '../scripts/equipment-models/05-03/source-geometry.mjs';
const S=await loadSources(),model=S.physical,meshes=[...model.owners.keys()],eps=2e-7,v=(...a)=>new T.Vector3(...a),byName=n=>{const o=model.root.getObjectByName(n);assert(o,n);return o},bound=o=>new T.Box3().setFromObject(o,true);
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
test('Exact original direct and compressed/decoded history including one original embedded bitmap and separate station datum',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const j=rawGlb(a),k=rawGlb(c);assert.deepEqual([j.nodes.length,j.meshes.length,k.nodes.length,k.meshes.length,k.images.length],[221,214,229,229,1]);
 assert.deepEqual([S.images.length,S.images[0].bytes.length,S.images[0].width,S.images[0].height,S.images[0].sha256],[1,14856,512,296,'66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b']);
 const x=S.direct.getObjectByName('ISOLATION_DECK'),y=S.history.getObjectByName('05-03_·_ISOLATION_DECK')??S.history.getObjectByName('05-03_·_ISOLATION_DECK'.replaceAll(' ','_'));assert(x&&y,'exact original deck correspondence');
 const a0=x.getWorldPosition(v()),b0=y.getWorldPosition(v());assert(a0.distanceTo(b0)<1e-7);
 const history=geometryRows(S.history);assert.equal(S.originalHistory.length,229);
 for(let i=0;i<history.length;i++){const h=history[i],old=S.originalHistory[i];assert.deepEqual(h.path,[0,...old.path]);for(const k of ['position','normal','uv','index','material'])assert.deepEqual(h[k],old[k]);for(let n=0;n<16;n++)close(h.matrix[n],old.matrix[n]+(n>=12&&n<=14?HISTORY_OFFSET[n-12]:0),'rigid unchanged source history coordinate',1e-8)}
});
test('Complete uniquely owned actual source geometry, opaque and transparent material roster',()=>{
 model.apply(zero);const rows=geometryRows(model.root),count=r=>r.reduce((a,q)=>a+(q.index?.count??q.position.count)/3,0);assert.deepEqual([geometryRows(S.direct).length,count(geometryRows(S.direct)),geometryRows(S.history).length,count(geometryRows(S.history))],[214,20317,229,22679]);
 assert.equal(rows.length,meshes.length);assert.equal(new Set(meshes.map(o=>o.name)).size,meshes.length);assert.equal(model.labels.length,9);assert.equal(model.glazing.size,1);assert.equal(model.parts.specimen.name,'Same inert 18 x 12 mm coupon');assert(meshes.every(o=>model.owners.get(o).owner===o.userData.owner&&o.geometry.attributes.position.count>2));console.log('Actual source census',rows.length,count(rows),model.labels.length);
});
test('Exact AVH housing and deck nominal envelope, isolation pad and SPM external datum',()=>{
 const b=n=>bound(byName(n));model.apply(zero);const deck=b('Isolation table stationary upper deck'),side=b('Fixed five-sided acoustic side sheet -448.2'),roof=b('Fixed horizontal roof'),base=b('Exact SPM lower front-shape plinth'),top=b('Legacy rounded upper bridge housing'),pad=b('Documented 25.4 mm silicone isolation mat');
 close(deck.max.x-deck.min.x,D.hoodW);close(deck.max.z-deck.min.z,D.hoodD);close(deck.max.y,D.deck);close(roof.max.y,D.hoodH);close(side.min.x,-D.hoodW/2);close(side.max.y,D.hoodH);
 close(base.max.x-base.min.x,D.spmW);close(base.max.z-base.min.z,D.spmD);close(top.max.y-base.min.y,D.spmH);close(pad.max.y-pad.min.y,D.pad);close(pad.min.y,deck.max.y);close(pad.max.y,base.min.y);
 for(const x of [-355.6,355.6])for(const z of [-342.9,342.9]){const k=x+' '+z,X=x/1000,Z=z/1000;close(b('Leveling foot rubber grounded '+k).min.y,0);seat(section('Leveling foot rubber grounded '+k,'y',X,Z),section('Leveling foot connecting boss '+k,'y',X,Z),0,.000001);seat(section('Leveling foot connecting boss '+k,'y',X,Z),section('Observed hollow-look rectangular isolation leg '+k,'y',X,Z),0,.002001);seat(section('Observed hollow-look rectangular isolation leg '+k,'y',X,Z),section('Passive mount lower seat '+k,'y',X,Z),0,.000001);seat(section('Passive mount lower seat '+k,'y',X,Z),section('Inferred isolation seat body '+k,'y',X,Z),0,.000001);seat(section('Inferred isolation seat body '+k,'y',X,Z),section('Upper isolation deck contact '+k,'y',X,Z),0,.000001);close(seat(section('Upper isolation deck contact '+k,'y',X,Z),section('Isolation table structural lower plate','y',X,Z),.005297,.005299),.005298,'exact intended isolation seat overlap')}
});
test('True lower facade opening, actual transparent window and physically captive glazing edge; no opaque fake',()=>{
 model.apply(zero);const g=byName('Moving actual documented clear window'),b=bound(g);close(b.max.x-b.min.x,D.windowW);close(b.max.y-b.min.y,D.windowH);assert(g.material.transparent&&g.material.opacity===.26&&!g.material.depthWrite);
 for(const x of [-.12,0,.12])for(const y of [.91,1.035,1.15]){assert.equal(section(g,'z',x,y).length,2);for(const n of ['Fixed front aperture cheek -1','Fixed front aperture cheek 1','Fixed front aperture lower panel','Fixed front aperture upper panel'])assert.deepEqual(section(n,'z',x,y),[])}
 for(const x of [-.1617,.1617]){const s=x<0?-162.5:162.5;seat(section(g,'z',x,1.035),section('Moving hidden glazing capture rail '+s,'z',x,1.035),.0049,.0051)}
 for(const x of [-.163,.163]){const s=x<0?-162.5:162.5,frame=x<0?-173:173;seat(section('Moving hidden glazing capture rail '+s,'z',x,1.035),section('Moving window frame upright '+frame,'z',x,1.035),.0059,.0061)}
});
test('Real coaxial hatch barrel clearance and actual shared dry pose identity at 41 angles',()=>{
 const h=model.parts.hatch,uid=h.uuid,grip=byName('Moving right access hatch latch grip');const p=grip.parent.uuid;for(let i=0;i<=40;i++){model.apply({...zero,hatch:i/40});assert.equal(h.uuid,uid);assert.equal(grip.parent.uuid,p);close(h.rotation.y,-MAX_HATCH*i/40);
  for(const y of [918,1152]){
   const pin=section('Stationary captive window hinge pin '+y,'x',y/1000,0,h),ring=section('Moving central window hinge knuckle '+y,'x',y/1000,0,h);assert.equal(pin.length,2);assert.equal(ring.length,4);assert(pin[0]-ring[1]>.00023&&ring[2]-pin[1]>.00023);
   const lo=bound(byName('Stationary outer window hinge knuckle '+y+' -12')),hi=bound(byName('Stationary outer window hinge knuckle '+y+' 12')),m=bound(byName('Moving central window hinge knuckle '+y));assert(m.min.y-lo.max.y>.0014&&hi.min.y-m.max.y>.0014);
  }
 }model.apply(zero);
});
test('Actual indexed hatch swing against fixed enclosure, no triangle crossing at 101 source poses',()=>{
 const moving=solid.filter(o=>descendants(o,model.parts.hatch)),fixed=solid.filter(o=>!descendants(o,model.parts.hatch)&&!descendants(o,model.parts.workstation));
 model.apply(zero);const inv=model.parts.hatch.matrixWorld.clone().invert(),rotMin=(A,B)=>{const angles=[0,MAX_HATCH];for(const k of [-1,0,1]){const a=Math.atan2(A,B)+k*Math.PI;if(a>0&&a<MAX_HATCH)angles.push(a)}return Math.min(...angles.map(a=>A*Math.sin(a)+B*Math.cos(a)))};let minZ=Infinity,minSashX=Infinity;
 for(const o of moving){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const q=v().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);minZ=Math.min(minZ,W.hatchAxis[2]+rotMin(q.x,q.z));if(!o.name.includes('hinge'))minSashX=Math.min(minSashX,W.hatchAxis[0]+rotMin(-q.z,q.x));}}
 assert(minZ>=.4089-eps,'actual continuous front clearance '+minZ);assert(minSashX>-.195,'actual continuous sash clearance to fixed hinge leaf '+minSashX);
 const q=indexedSweep(moving,fixed,Array.from({length:101},(_,i)=>({...zero,hatch:i/100})));console.log('actual indexed hatch sweep',JSON.stringify(q));assert(q.comparisons>0);assert.equal(q.count,0,JSON.stringify(q));
});
test('Same supported coarse stage, true-size chip/cantilever and stable positive noncontact clearance',()=>{
 const specimen=model.parts.specimen,uid=specimen.uuid,beam=byName('Metric RTESP-300 rectangular cantilever 125 x 40 x 3.4 micrometres'),tip=byName('Metric schematic 15 micrometre silicon tip'),chip=byName('Same inert silicon substrate chip'),clip=byName('Same lower probe retaining clip');
 model.apply(zero);const bb=bound(beam),bt=bound(tip);close(bb.max.x-bb.min.x,D.beamWidth,'metric beam width',1e-10);close(bb.max.y-bb.min.y,D.beamThickness,'metric beam thickness',1e-10);close(bb.max.z-bb.min.z,D.beamLength,'metric beam length',1e-10);close(bt.max.y-bt.min.y,D.tipHeight,'metric tip height',1e-10);close(bt.min.y-bound(specimen).max.y,.008,'rest separated 8 mm');close(bb.max.z,bound(chip).min.z,'true beam chip root',1e-10);close(bound(chip).max.y-bound(clip).min.y,1e-7,'chip retained finite seat',2e-9);close(bt.max.y,bb.min.y,'tip attachment',1e-9);
 const tube=byName('Same lower scanner tube'),sleeve=byName('Scanner exterior tube upper sleeve'),lens=byName('Passive tracking lens visible conceptual disc');assert.deepEqual(section(tube,'y',-.02,.110),[]);assert.deepEqual(section(sleeve,'y',-.02,.110),[]);assert.equal(section(lens,'y',-.02,.110).length,2);seat(section(tube,'y',-.02+.0072,.110),section(lens,'y',-.02+.0072,.110),.0009,.0011);seat(section(tube,'y',-.02+.009,.110),section(sleeve,'y',-.02+.009,.110),.0004,.0006);
 const chuck=byName('Exact nominal 200 mm same chuck'),cab=bound(chuck);close(cab.max.x-cab.min.x,D.chuck);close(cab.max.z-cab.min.z,D.chuck);
 for(const head of [0,1])for(const x of head?[0,1]:[0])for(const z of head?[0,1]:[0]){
  model.apply({...zero,head,x,z});assert.equal(specimen.uuid,uid);assert.equal(specimen.parent,model.parts.x);const q=specimen.getWorldPosition(v());close(q.x,-.02+W.xShift*x);close(q.z,.110+W.zShift*z);close(bound(tip).min.y-bound(specimen).max.y,.008+W.headRetract*head);seat(section(chuck,'y',q.x,q.z),section(specimen,'y',q.x,q.z),0,.000001);
  for(const zz of [.065,.155]){const Z=zz+W.zShift*z;seat(section('Supported transverse X rail '+Math.round(zz*1000),'y',-.02+W.xShift*x,Z),section('Same transverse guide shoe '+Math.round(zz*1000),'y',-.02+W.xShift*x,Z),0,.000001)}
  for(const xx of [-.099,.059])seat(section('Fixed lower guide rail bright top '+Math.round(xx*1000),'y',xx,.110+W.zShift*z),section('Captive carriage longitudinal slide shoe '+Math.round(xx*1000),'y',xx,.110+W.zShift*z),0,.000001);
 }model.apply(zero);
 assert(!nextPose(zero,'x')&&!nextPose(zero,'z'));assert(nextPose(zero,'head'));assert(!nextPose({...zero,head:1,x:1},'head'));assert(!validPose({...zero,head:.5,x:.5}));assert.throws(()=>model.apply({...zero,x:1}));
});
test('Actual same stage and moving head indexed noncontact sweeps with separate unchanged housing',()=>{
 const inGroup=(o,g)=>descendants(o,g),stage=solid.filter(o=>inGroup(o,model.parts.z)),head=solid.filter(o=>inGroup(o,model.parts.head)),wire=solid.filter(o=>inGroup(o,model.parts.wire));
 const fixed=solid.filter(o=>!stage.includes(o)&&!head.includes(o)&&!wire.includes(o)&&inGroup(o,model.parts.spm));
 for(const x of [-48,8]){const rail=bound(byName('Stationary vertical head guide rail '+x)),shoe=bound(byName('Moving vertical guide capture shoe '+x)),left=bound(byName('Moving actual guide capture side lip '+x+' -1')),right=bound(byName('Moving actual guide capture side lip '+x+' 1'));close(shoe.min.z-rail.max.z,.0003,'actual axial shoe gap');close(rail.min.x-left.max.x,.0002,'actual left guide bore gap');close(right.min.x-rail.max.x,.0002,'actual right guide bore gap');}
 const h=indexedSweep(head,fixed.concat(stage),Array.from({length:61},(_,i)=>({...zero,head:i/60})));console.log('Actual head indexed sweep',JSON.stringify(h));assert.equal(h.count,0,JSON.stringify(h));
 const swept=(moving,stationary,a,b)=>{model.apply(a);const X=moving.map(o=>bound(o));const F=stationary.map(o=>bound(o));model.apply(b);let n=0,min=Infinity;for(const [i,o]of moving.entries()){const A=X[i].union(bound(o));for(const B of F){const d=Math.hypot(...['x','y','z'].map(k=>Math.max(0,B.min[k]-A.max[k],A.min[k]-B.max[k])));assert(d>0,'actual exact continuous translational fixed clearance '+o.name);min=Math.min(min,d);n++}}return {n,min}};
 const headSweep=swept(head,fixed.concat(stage),zero,{...zero,head:1});const xSweep=swept(stage,fixed.concat(head),{...zero,head:1},{...zero,head:1,x:1}),zSweep=swept(stage,fixed.concat(head),{...zero,head:1,x:1},{...zero,head:1,x:1,z:1});console.log('exact continuous linear clearance',JSON.stringify({headSweep,xSweep,zSweep}));model.apply(zero);
 const path=[...Array.from({length:41},(_,i)=>({...zero,head:1,x:i/40})),...Array.from({length:41},(_,i)=>({...zero,head:1,x:1,z:i/40}))];
 const q=indexedSweep(stage,fixed.concat(head),path);console.log('Actual stage indexed sweep',JSON.stringify(q));assert.equal(q.count,0,JSON.stringify(q));assert(h.broadPairs>1000&&q.broadPairs>1000);
});
test('Actual independent workstation body nominal width, source-supported legs, keyboard, monitor, controller shelves and louver rails',()=>{
 model.apply(zero);const desk=bound(byName('Nominal broad Corian black desktop')),cab=bound(byName('Stationary broad workstation base plinth'));close(desk.max.x-desk.min.x,D.deskW);close(desk.max.z-desk.min.z,D.deskD);close(cab.max.x-cab.min.x,D.deskBaseW);close(cab.max.z-cab.min.z,D.deskBaseD);
 assert.deepEqual(section('Nominal broad Corian black desktop','y',1.22+.12*D.deskW/2,.56),[],'true concave source front silhouette exposes former rectangular-wing air');for(const x of [1.22-.62*D.deskW/2,1.22+.62*D.deskW/2]){assert.equal(section('Nominal broad Corian black desktop','y',x,.58).length,2,'actual documented broad side wings');seat(section('Nominal broad Corian black desktop','y',x,.40),section('Satin thin desktop perimeter lower trim','y',x,.40),0,.000001);}
 seat(section('Nominal broad Corian black desktop','y',1.065,-.108),section('Grounded monitor desk foot','y',1.065,-.108),0,.000001);
 seat(section('Grounded monitor desk foot','y',1.065,-.135),section('Monitor mounted pedestal','y',1.065,-.135),0,.0031);seat(section('Monitor mounted pedestal','y',1.065,-.112),section('Unpowered monitor exterior case','y',1.065,-.112),0,.0021);
 seat(section('Nominal broad Corian black desktop','y',1.065,.247),section('Passive keyboard body feet seated on desk','y',1.065,.247),0,.000001);
 for(let i=0;i<3;i++){const x=1.22+(i-1)*.3512;for(const y of [.062,.3765,.691]){const ray=new T.Raycaster(v(x,y+.008,2),v(0,0,-1));assert(ray.intersectObject(byName('Recessed dark workstation louver backing '+i),false).length>0);}}
 for(const [i,y]of [[0,.515],[1,.380]])for(const x of [1.263,1.677])seat(section('Passive controller shelf '+i,'y',x,-.26),section('Stationary controller shelf support upright '+(x<1.3?1260:1680)+' -260','y',x,-.26),.009,.011);
});
test('Actual source jacket segments are finite, continuous overlapping and terminate at supported sockets',()=>{
 for(let i=0;i<=20;i++){model.apply({...zero,head:i/20});const rows=model.wireSegments;assert.equal(rows.length,16);for(let k=1;k<rows.length;k++)assert(bound(rows[k-1]).intersectsBox(bound(rows[k])));assert(bound(rows[0]).intersectsBox(bound(byName('Moving scanner jacket socket seated on head'))));assert(bound(rows.at(-1)).intersectsBox(bound(byName('Fixed scanner jacket socket seated on bridge'))));}model.apply(zero);
});
test('Actual supported latch, detector knobs and full stationary dovetail physical seats, one connected source assembly',()=>{
 model.apply(zero);for(const y of [989,1081])close(seat(section('Moving latch grip base '+y,'z',.172,y/1000),section('Moving window frame upright 173','z',.172,y/1000),.000099,.000101),.0001,'actual supported latch base');
 for(const y of [991.698,1012.698]){close(seat(section('Detector knob fitted collar '+y,'x',y/1000,.09),section('True separate scanner side skin -37','x',y/1000,.09),.000099,.000101),.0001,'actual detector collar seat');}
 const plate='Fixed full height rear dovetail support backplate';close(seat(section(plate,'y',-.02,-.119),section('SPM rear fixed lower gantry mounting deck','y',-.02,-.119),.00199,.00201),.002,'lower plate seat');close(seat(section(plate,'y',-.02,-.119),section('Legacy rounded upper bridge housing','y',-.02,-.119),.00199,.00201),.002,'upper plate seat');
 for(const x of [-48,8])seat(section(plate,'z',x/1000,1.013698),section('Fixed rear head guide rail bracket '+x,'z',x/1000,1.013698),0,.000001);
 const a=solid.map(o=>[o,bound(o)]),seen=new Set([0]),queue=[0];for(let i=0;i<queue.length;i++){const b=a[queue[i]][1].clone().expandByScalar(8e-7);for(let j=0;j<a.length;j++)if(!seen.has(j)&&b.intersectsBox(a[j][1])){seen.add(j);queue.push(j)}}assert.equal(seen.size,a.length,JSON.stringify(a.filter((_,i)=>!seen.has(i)).map(([o])=>o.name)));
 for(const [k,w]of Object.entries(model.parts)){assert(w.isObject3D,k);assert(descendants(w,model.root))}
});
test('Same exact named whole world camera fits actual immutable models and current source, four widths, no rescaling',()=>{
 for(const [w,h]of [[253,458],[323,458],[701,458],[1358,738]])for(const [r,p]of [[S.direct,zero],[S.history,zero],[model.root,zero],[model.root,{...zero,hatch:1}]])for(const view of ['overview','front','side','rear']){
  model.apply(p);const cam=new T.OrthographicCamera();fit(cam,view,w/h);r.updateMatrixWorld(true);r.traverse(o=>{if(!o.isMesh)return;for(let a=o;a;a=a.parent)if(!a.visible)return;const q=o.geometry.attributes.position;for(let i=0;i<q.count;i++){const t=v().fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld).project(cam);assert(Math.max(Math.abs(t.x),Math.abs(t.y),Math.abs(t.z))<=1.000001,[view,w,o.name,t.toArray()].join(' '))}})
 }model.apply(zero)
});
test('Actual independently reciprocated native-style owner ray locators at four CSS widths, including metric cantilever macro',()=>{
 const cases=[['hatch','Moving right access hatch latch grip',zero],['stand','Observed hollow-look rectangular isolation leg 355.6 342.9',zero],['stage','Exact nominal 200 mm same chuck',{...zero,cut:1}],['head','Observed scanner front silver cover',{...zero,cut:1}],['optics','Conceptual four quadrant detector element -1 1',{...zero,cut:2}],['probe','Metric RTESP-300 rectangular cantilever 125 x 40 x 3.4 micrometres',{...zero,cut:2}],['probe','Metric schematic 15 micrometre silicon tip',{...zero,cut:2}],['workstation','Unpowered monitor exterior case',zero]];
 for(const [view,name,p]of cases)for(const [w,h]of [[253,458],[323,458],[701,458],[1358,738]]){model.apply(p);const c=new T.OrthographicCamera();fit(c,view,w/h);const o=byName(name),r=new T.Raycaster(undefined,undefined,c.near,c.far),a=o.geometry.attributes.position,ix=o.geometry.index,count=ix?.count??a.count;let ok=false;for(let i=0;i+2<count&&!ok;i+=Math.max(3,Math.floor(count/180/3)*3)){const q=v();for(let j=0;j<3;j++)q.add(v().fromBufferAttribute(a,ix?ix.getX(i+j):i+j));q.multiplyScalar(1/3).applyMatrix4(o.matrixWorld).project(c);const X=Math.round((q.x+1)*w/2),Y=Math.round((1-q.y)*h/2);if(X<2||Y<2||X>w-2||Y>h-2)continue;ok=true;for(const dx of [-1,0,1])for(const dy of [-1,0,1]){r.setFromCamera(new T.Vector2((X+dx)/w*2-1,1-(Y+dy)/h*2),c);if(pickVisible(r,model.root,model.glazing)?.object!==o)ok=false}}assert(ok,[view,name,w].join(' '))}
 model.apply(zero);
});
test('Actual literal source ownership guard, source selector and lifecycle remain current',()=>{
 const s=readFileSync('src/lib/equipment/05-03/physical-client.mjs','utf8');assert(s.includes("cv.ownerDocument!==document")&&s.includes("doc.getElementById(id)===o")&&s.includes("renderer.getContext().isContextLost()")&&s.includes("e.currentTarget.value=asset")&&s.includes("cancel();invalidate('Native graphics lost.")&&s.includes("e.isTrusted===true")&&s.includes("await sha(b)!==p.sha")&&!s.includes("localStorage."));
 const slice=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b));const functions=new Function('views',slice('function currentPhysicalOwner','const $=')+'return {currentPhysicalOwner,currentPhysicalControl,currentStationControls}')(views);
 const doc={hidden:false},ids=new Map();doc.getElementById=id=>ids.get(id);function node(tag,id,parent=null){const o={tagName:tag,id,parentElement:parent,ownerDocument:doc,isConnected:true,getRootNode:()=>doc,children:[],contains(n){for(let p=n;p;p=p.parentElement)if(p===this)return true;return false}};if(parent)parent.children.push(o);if(id)ids.set(id,o);return o}
 const host=node('MAIN','host'),root=node('ARTICLE','icon-doc-root',host),section=node('SECTION','',root),frame=node('DIV','icon-doc-frame',section),cv=node('CANVAS','icon-doc-canvas',frame),label=node('SPAN','icon-doc-label',frame);
 const records=Object.fromEntries([['asset','SELECT'],['labels','INPUT'],['hatch','BUTTON'],['head','BUTTON'],['x','BUTTON'],['z','BUTTON'],['views','DIV'],['status','P'],['part','P']].map(([k,t])=>[k,node(t,'icon-doc-'+k,section)])),buttons=Object.keys(views).map(k=>Object.assign(node('BUTTON','',records.views),{dataset:{view:k}}));const own=()=>functions.currentPhysicalOwner(doc,root,host,section,frame,cv,label)&&functions.currentStationControls(doc,root,section,records,buttons);assert(own());ids.set(cv.id,{...cv});assert(!own());ids.set(cv.id,cv);cv.parentElement=host;assert(!own());cv.parentElement=frame;assert(own());records.head.parentElement=host;assert(!own());records.head.parentElement=section;assert(own());buttons.reverse();assert(!own());
});
