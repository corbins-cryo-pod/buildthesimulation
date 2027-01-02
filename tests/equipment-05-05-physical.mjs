import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {PINS,DIMENSIONS,REST,STEP,FOCUS_TRAVEL,TURRET_ANGLE,HISTORY_CAMERA_OFFSET,VIEWS,ACTIONS,PARTS,buildPhysical,transition,poseValid,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/05-05/physical-detail.mjs';
import {loadSources,geometryRows,coverage} from '../scripts/equipment-models/05-05/source-geometry.mjs';
const mm=x=>x*.001,eps=2e-7,near=(a,b,e=eps)=>assert.ok(Math.abs(a-b)<=e,`${a} != ${b}`);
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const by=name=>{const x=all.find(o=>o.name===name);assert.ok(x,name);return x},xyz=(x,y,z)=>new T.Vector3(mm(x),mm(y),mm(z)),bounds=o=>new T.Box3().setFromObject(o,true),sha=x=>createHash('sha256').update(x).digest('hex');
function section(o,origin,dir){const old=o.material.side;o.material.side=T.DoubleSide;try{const ray=new T.Raycaster(origin,dir.clone().normalize());return ray.intersectObject(o,false).map(h=>h.point).filter((p,i,a)=>i===0||p.distanceTo(a[i-1])>1e-8)}finally{o.material.side=old}}
const ySection=(name,x,z)=>section(by(name),xyz(x,1000,z),new T.Vector3(0,-1,0)).map(p=>p.y);
const zSection=(name,x,y)=>section(by(name),xyz(x,y,1000),new T.Vector3(0,0,-1)).map(p=>p.z);
function seatY(below,above,x,z,y){const a=ySection(below,x,z),b=ySection(above,x,z);assert.ok(a.length>=2&&b.length>=2,[below,above,x,z]);near(a[0],mm(y));near(b.at(-1),mm(y))}
function overlapY(below,above,x,z,depth){const a=ySection(below,x,z),b=ySection(above,x,z);assert.ok(a.length>=2&&b.length>=2,[below,above,x,z]);assert.ok(Math.min(a[0],b[0])-Math.max(a.at(-1),b.at(-1))>=mm(depth)-eps,[below,above,a,b])}
function groupMeshes(o){const a=[];o.traverse(q=>{if(q.isMesh&&!q.userData.label)a.push(q)});return a}
const dir=new T.Vector3(.935,.271,.219).normalize(),sweepEps=.000025;
function wb(o){return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)}
function strictContains(b,v){return v.x>b.min.x+sweepEps&&v.x<b.max.x-sweepEps&&v.y>b.min.y+sweepEps&&v.y<b.max.y-sweepEps&&v.z>b.min.z+sweepEps&&v.z<b.max.z-sweepEps}
function inside(o,b,v){if(!strictContains(b,v))return false;const old=o.material.side;o.material.side=T.DoubleSide;
 try{const ray=new T.Raycaster(v,dir,sweepEps,10),h=ray.intersectObject(o,false);let last=-Infinity,n=0;for(const q of h){if(q.distance-last>1e-7){n++;last=q.distance}}return n%2===1}finally{o.material.side=old}}
function surfacePoints(o){const a=o.geometry.attributes.position,pts=[],seen=new Set(),idx=o.geometry.index;function add(v){const k=v.toArray().map(n=>n.toFixed(9)).join(',');if(!seen.has(k)){seen.add(k);pts.push(v)}}
 for(let i=0;i<a.count;i++)add(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
 // Actual sampled triangle centroids plus edge midpoints, not just AABB tests.
 const n=idx?.count??a.count,vi=k=>new T.Vector3().fromBufferAttribute(a,idx?idx.getX(k):k).applyMatrix4(o.matrixWorld);
 for(let i=0;i<n;i+=3){const x=vi(i),y=vi(i+1),z=vi(i+2);add(x.clone().add(y).add(z).multiplyScalar(1/3));add(x.clone().lerp(y,.5));add(y.clone().lerp(z,.5));add(z.clone().lerp(x,.5))}
 return pts}
function cross(A,B,scope){const bb=B.map(o=>[o,wb(o)]);for(const a of A){const aa=wb(a),cand=bb.filter(([o,b])=>aa.intersectsBox(b)&&[0,1,2].every(i=>Math.min(aa.max.getComponent(i),b.max.getComponent(i))-Math.max(aa.min.getComponent(i),b.min.getComponent(i))>sweepEps));if(!cand.length)continue;const vs=surfacePoints(a);for(const [b,bx]of cand){let q=vs.find(v=>inside(b,bx,v));if(!q)q=surfacePoints(b).find(v=>inside(a,aa,v));assert.equal(q,undefined,JSON.stringify([scope,a.name,b.name,q?.toArray()]))}}}


test('Exact immutable original F40 direct/history sources, native meshes and no embedded bitmap',async()=>{
 const d=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),h=gunzipSync(z);assert.equal(d.length,PINS.direct.bytes);assert.equal(sha(d),PINS.direct.sha);assert.equal(z.length,PINS.history.bytes);assert.equal(sha(z),PINS.history.sha);assert.equal(h.length,PINS.history.rawBytes);assert.equal(sha(h),PINS.history.rawSha);
 const s=await loadSources(),D=geometryRows(s.direct),H=geometryRows(s.history);assert.equal(D.length,150);assert.equal(H.length,188);assert.equal(D.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),14867);assert.equal(H.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0),17408);assert.equal(s.images.length,0);assert.ok(D.concat(H).every(q=>!Array.isArray(q.material)&&q.material.sourceImage===null));near(bounds(s.direct).min.y,0);near(bounds(s.history).min.y,.89);
});
test('Exact authored mesh, finite actual attributes, grounded host drawing and specimen dimensions',()=>{
 m.displayPose(REST);assert.equal(all.length,411);assert.equal(m.labels.length,20);assert.equal(new Set(all.map(o=>o.name)).size,all.length);let n=0;
 for(const o of all){assert.ok(Object.hasOwn(PARTS,o.userData.owner),o.name);const g=o.geometry,p=g.attributes.position;assert.ok(p.count>0&&g.attributes.normal.count===p.count&&[...p.array,...g.attributes.normal.array].every(Number.isFinite),o.name);n+=(g.index?.count??p.count)/3;if(g.index)assert.ok(Array.from(g.index.array).every(x=>Number.isInteger(x)&&x>=0&&x<p.count))}
 assert.equal(n,53296);const B=bounds(by('Continuous nominal 318×341 mm ivory base casting')),S=bounds(by('Actual rectangular manual dark specimen stage top plate with four screw relief bores')),C=bounds(by('Same inert 10 × 10 mm flat documentary film coupon')),L=bounds(by('Same inert 45 × 32 mm teaching slide'));
 near(bounds(root).min.y,0);near(B.max.x-B.min.x,DIMENSIONS.baseWidth);near(B.max.z-B.min.z,DIMENSIONS.baseDepth);near(S.max.y,DIMENSIONS.workingPlane);near(C.max.x-C.min.x,DIMENSIONS.couponWidth);near(C.max.z-C.min.z,DIMENSIONS.couponDepth);near(L.max.x-L.min.x,DIMENSIONS.slideWidth);near(L.max.z-L.min.z,DIMENSIONS.slideDepth);
 for(const p of [REST,{turret:1,focus:1,x:1,z:1},{turret:1,focus:1,x:-1,z:-1}]){m.displayPose(p);const rows=all.filter(o=>!o.userData.label),b=rows.map(o=>bounds(o)),unseen=new Set(rows.map((_,i)=>i)),queue=[0];unseen.delete(0);for(let i=0;i<queue.length;i++)for(const j of unseen)if(b[queue[i]].clone().expandByScalar(1e-7).intersectsBox(b[j])){unseen.delete(j);queue.push(j)}assert.deepEqual([...unseen].map(i=>rows[i].name),[]);}
 m.displayPose(REST)
});
test('True metric matched camera whole source views at four widths, never original asset transform',async()=>{
 const s=await loadSources();for(const p of [REST,{turret:1,focus:1,x:1,z:-1}]){m.displayPose(p);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]])for(const [o,a]of [[s.direct,'direct'],[s.history,'history'],[root,'physical']]){const c=coverage(o,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(c.views[v].outsideVertices,0,[p,w,h,a,v])}}
 for(const [w,h]of [[253,458],[1268,688]])for(const v of Object.keys(VIEWS)){const a=viewPlan(v,w,h,'physical'),b=viewPlan(v,w,h,'history');assert.deepEqual([a.left,a.right,a.top,a.bottom,a.near,a.far],[b.left,b.right,b.top,b.bottom,b.near,b.far]);for(const k of ['eye','target'])for(let i=0;i<3;i++)near(b[k][i]-a[k][i],HISTORY_CAMERA_OFFSET[i],1e-12)}
 m.displayPose(REST)
});
test('Actual grounded host/receiver support, guide and source case seat sections',()=>{
 m.displayPose(REST);const B='Continuous nominal 318×341 mm ivory base casting';
 for(const [x,z]of [[-34,50],[34,50],[-131,-213],[131,-213]])seatY('Grounded host black foot '+x+' '+z,B,x+1,z,4);
 seatY(B,'Continuous rounded-form rear ivory upright shell',0,-210,19);seatY(B,'Seated tapered front ivory chassis extension',0,0,19);
 for(const x of [-344,-208])for(const z of [-109,37])seatY('Grounded external receiver foot '+x+' '+z,'Seated external receiver lower ivory shell',x,z,6);
 for(const x of [-37,37]){const U=zSection('Continuous rounded-form rear ivory upright shell',x+1,156),A=zSection('Fixed focus guide mounting back '+x,x+1,156),B=zSection('Fixed vertical focus bearing rail '+x,x+1,156);assert.ok(U.length===2&&A.length===2&&B.length===2);near(U[0],A.at(-1));near(A[0],B.at(-1));}
 const fixed=by('Stationary-with-focus dark stage lower platform'),drive=by('Stage manual control seat bracket');overlapY(drive.name,fixed.name,-111,31,4.4);
 // Actual side external slots expose a backing separate from the solid cover.
 for(const s of [-1,1])for(let j=0;j<12;j++){const y=155-67+j*12,origin=xyz(s*1000,y,-218),dir=new T.Vector3(-s,0,0),o=by('Stationary external ivory side face with twelve recessed slot openings '+s),b=by('Stationary dark side slot backing '+s);assert.equal(section(o,origin,dir).length,0);assert.ok(section(b,origin,dir).length>=2);}
});
test('Actual moving guide bearing faces and same retained specimen across every bounded XY/focus source pose',()=>{
 const ids=all.map(o=>o.uuid),stage='Actual rectangular manual dark specimen stage top plate with four screw relief bores';
 for(let k=0;k<=4;k++)for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const f=k/4,x=i/4-1,z=j/4-1,p={...REST,focus:f,x,z};m.displayPose(p);const S=bounds(by(stage)),C=by('Same inert 10 × 10 mm flat documentary film coupon').getWorldPosition(new T.Vector3());near(S.max.y,.209-FOCUS_TRAVEL*f);near(C.y,.2101-FOCUS_TRAVEL*f);near(C.x,STEP*x);near(C.z,STEP*z);
 for(const a of [-37,37]){const G=zSection('Fixed vertical focus bearing rail '+a,a+.1,159-2*f),S=zSection('Moving focus guide actual bearing shoe '+a,a+.1,159-2*f);assert.ok(G.length===2&&S.length===2);near(G[0],S.at(-1));}
 for(const a of [-82,82])seatY('Longitudinal stage fixed bearing rail '+a,'Longitudinal stage moving fitted guide shoe '+a,a+.1,-9+25*z,199-2*f);
 for(const a of [-52,52])seatY('Transverse stage fixed bearing rail '+a,'Transverse stage moving fitted guide shoe '+a,25*x+.1,a+25*z,205-2*f);
 for(const [sx,sz] of [[0,0],[-12,-8],[12,8]])seatY(stage,'Same inert 45 × 32 mm teaching slide',25*x+sx,25*z+sz,209-2*f);
 for(const [sx,sz] of [[0,0],[-2,-2],[2,2]])seatY('Same inert 45 × 32 mm teaching slide','Same inert 10 × 10 mm flat documentary film coupon',25*x+sx,25*z+sz,209.8-2*f);
 }
 assert.deepEqual(all.map(o=>o.uuid),ids);m.displayPose(REST)
});
test('Real stage screw bores, recessed source screws and seated actual lower platform',()=>{
 m.displayPose(REST);seatY('Moving focus carriage seated stage mounting block','Stationary-with-focus dark stage lower platform',0,-78,186);
 const name='Actual rectangular manual dark specimen stage top plate with four screw relief bores';for(const x of [-108,108])for(const z of [-61,61]){assert.equal(ySection(name,x+.04,z+.04).length,0);for(const dx of [-3,3]){const a=ySection(name,x+dx,z);assert.equal(a.length,2);near(a[0],.209);near(a[1],.207)}const ss=ySection('Recessed manual stage screw '+x+' '+z,x+.1,z),b=ySection('Moving stage support edge pad '+x+' '+z,x+.1,z);assert.ok(ss.length===2&&b.length===2);near(ss.at(-1),b[0]);}
 for(const x of [-26,26])seatY(name,'Inert fitted slide holder side rail '+x,x,0,209);
});
test('Actual retained central axle and four objective shank socket sections through 33 source turret poses',()=>{
 const pin=by('Stationary nosepiece central retaining pin'),plate=by('Same retained revolving nosepiece with four actual objective socket holes'),lower=by('Stationary central nosepiece lower retaining cap');
 for(let i=0;i<=32;i++){const t=i/32;m.displayPose({...REST,turret:t});near(m.parts.turret.rotation.y,TURRET_ANGLE*t,1e-12);const P=xyz(0,261,-25);
 for(let j=0;j<32;j++){const a=j*Math.PI/16+.017,dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(pin,P,dir),B=section(plate,P,dir);assert.ok(A.length&&B.length>=2);assert.ok(B[0].distanceTo(P)-A[0].distanceTo(P)>.00018)}
 for(const [n,x,z]of [['5×',0,25],['10×',25,0],['50×',0,-25],['100×',-25,0]]){const shank=by(n+' inserted objective locating shank'),flange=by(n+' objective visible seating flange'),P=m.parts.turret.localToWorld(xyz(x,261,z));for(let j=0;j<24;j++){const a=j*Math.PI/12+.019,dir=new T.Vector3(Math.cos(a),0,Math.sin(a)),A=section(shank,P,dir),B=section(plate,P,dir);assert.ok(A.length&&B.length>=2,[i,n,j]);assert.ok(B[0].distanceTo(P)-A[0].distanceTo(P)>.00025);}
 // Actual axial shoulder on underside of carrier outside socket bore.
 const C=m.parts.turret.localToWorld(xyz(x+12.65,1000,z)),dir=new T.Vector3(0,-1,0),A=section(plate,C,dir),B=section(flange,C,dir);assert.ok(A.length>=2&&B.length>=2,[i,n]);near(A.at(-1).y,B[0].y);
 }
 const C=xyz(10,1000,-25),A=section(plate,C,new T.Vector3(0,-1,0)),B=section(lower,C,new T.Vector3(0,-1,0));assert.ok(A.length>=2&&B.length>=2);near(A.at(-1).y,B[0].y)
 }m.displayPose(REST)
});
test('Actual active source objective lens identity, true retained optical seat and dry clearance',()=>{
 const names=[['5×',37],['10×',39],['50×',40],['100×',41]];const ids=names.map(([n])=>by(n+' inert recessed objective glass').uuid);
 for(const t of [0,.5,1]){m.displayPose({...REST,turret:t});for(const [n,L]of names){const glass=by(n+' inert recessed objective glass'),shoulder=by(n+' internal true axial optical glass seating shoulder'),ring=by(n+' lower barrel actual recessed nose ring'),obj=glass.parent,lo=254-L;
 for(let j=0;j<16;j++){const a=j*Math.PI/8+.019,P=obj.localToWorld(xyz(6.5*Math.cos(a),1000,6.5*Math.sin(a))),dir=new T.Vector3(0,-1,0),A=section(shoulder,P,dir),B=section(glass,P,dir);assert.ok(A.length===2&&B.length===2,[n,j,A,B]);near(A.at(-1).y,B[0].y);near(B[0].y-B.at(-1).y,.001);}
 const center=obj.localToWorld(xyz(0,lo-1,0)),ray=new T.Raycaster(center,new T.Vector3(0,1,0));assert.equal(pickVisible(ray,root)?.object,glass);
 assert.ok(bounds(ring).min.y-bounds(m.parts.specimen).max.y>.0024,[n,t]);
 }}
 for(const t of [0,1]){m.displayPose({...REST,turret:t});const active=by((t?'10×':'5×')+' inert recessed objective glass'),q=active.getWorldPosition(new T.Vector3());near(q.x,0,1e-10);near(q.z,0,1e-10);const label=by((t?'10×':'5×')+' documentary objective identity'),n=new T.Vector3(0,0,1).transformDirection(label.matrixWorld);near(n.z,1,1e-10)}
 assert.deepEqual(names.map(([n])=>by(n+' inert recessed objective glass').uuid),ids);m.displayPose(REST)
});
test('Actual retained rotary, focus and nested stage surfaces clear all fixed source solids at finite dry positions',()=>{
 const moving=groupMeshes(m.parts.focus),R=groupMeshes(m.parts.turret),X=groupMeshes(m.parts.xslide),Z=groupMeshes(m.parts.zslide).filter(o=>!X.includes(o)),F=moving.filter(o=>!X.includes(o)&&!Z.includes(o)),stationary=all.filter(o=>!o.userData.label&&!moving.includes(o)&&!R.includes(o));
 for(let i=0;i<=32;i++){m.displayPose({...REST,turret:i/32});cross(R,stationary,['rotating carrier vs fixed source',i]);cross(R,moving,['rotating carrier vs seated same stage',i]);}
 for(let k=0;k<=4;k++)for(const x of [-1,1])for(const z of [-1,1]){m.displayPose({turret:1,focus:k/4,x,z});cross(moving,stationary,['focus and extreme nested stage',k,x,z]);cross(R,moving,['source lowest rotating lens clearance',k,x,z]);}
 for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){m.displayPose({...REST,x:i/4-1,z:j/4-1});cross(X,[...Z,...F],['nested X true indexed clearance',i,j]);cross(Z,F,['nested Z true indexed clearance',i,j]);}
 m.displayPose(REST)
});
test('Source cable closed indexed actual geometry, exact fitted endpoints and stationary routing clearance',()=>{
 m.displayPose(REST);
 const cable=[['Same external passive F40 curved fiber lead',[0,602,-48],[-216,72,-153],'F40 upper fiber strain relief','Receiver rear passive strain relief',new T.Vector3(0,1,0),new T.Vector3(0,0,-1)],
 ['Same passive side camera exterior cable',[121,527,-48],[55,116,-269],'Side camera passive cable socket','Host rear passive camera cable strain relief',new T.Vector3(1,0,0),new T.Vector3(0,0,-1)],
 ['Same passive rear lamphouse external cable',[38,307,-402],[-55,152,-267.5],'Lamp rear passive cable strain relief','Host rear lamp cable attached socket',new T.Vector3(0,0,-1),new T.Vector3(0,0,-1)]];
 for(const [name,A,B,a,b,da,db]of cable){const o=by(name),g=o.geometry,P=g.attributes.position;for(const [q,n,d]of [[A,a,da],[B,b,db]]){const C=xyz(...q),idxs=[];for(let i=0;i<P.count;i++){const V=new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);if(V.toArray().every((v,k)=>v===Math.fround(C.getComponent(k))))idxs.push(i)}assert.equal(idxs.length,1,[name,q,idxs.length]);assert.ok(Array.from(g.index.array).filter(v=>v===idxs[0]).length>=10,[name,q]);const hits=section(by(n),C.clone().addScaledVector(d,.02),d.clone().negate());assert.ok(hits.length>=2,[name,n]);near(hits[0].distanceTo(C),0,1e-6);}
 const other=all.filter(x=>!x.userData.label&&!groupMeshes(m.parts.cables).includes(x)&&!x.name.includes('strain relief')&&!x.name.includes('strain-relief')&&!['Side camera passive cable socket','Host rear lamp cable attached socket'].includes(x.name));cross([o],other,['closed source cable exterior clearance',name]);
 }
});
test('Actual mounted ocular casing and glass disks, C-mount, camera and passive lamphouse seat',()=>{
 m.displayPose(REST);for(const s of [-1,1]){const d=new T.Vector3(0,.6,.8),A=xyz(s*32,391,53),q=A.clone().addScaledVector(d,.088),U=new T.Vector3(1,0,0),V=d.clone().cross(U).normalize();const glass=by('Ocular inert recessed glass surface '+s),seat=by('Ocular actual internal glass axial seat '+s),rootTube=by('Ocular seated angled root barrel '+s);
 const insideOrigin=A.clone().addScaledVector(d,-.005);assert.ok(inside(by('Source-visible trapezoidal binocular head casting'),wb(by('Source-visible trapezoidal binocular head casting')),insideOrigin));
 for(let i=0;i<16;i++){const a=i*Math.PI/8+.011,o=q.clone().addScaledVector(d,-.01).addScaledVector(U,.0122*Math.cos(a)).addScaledVector(V,.0122*Math.sin(a)),S=section(seat,o,d),G=section(glass,o,d);assert.ok(S.length===2&&G.length===2,[s,i]);near(S.at(-1).distanceTo(o),G[0].distanceTo(o));}
 }
 for(const [a,b,x,y,z]of [['Source-visible trapezoidal binocular head casting','C-mount seated exterior silver microscope flange',0,415,-48],['C-mount seated exterior silver microscope flange','C-mount passive black attachment collar',0,423,-48],['C-mount passive black attachment collar','F40 lower passive vertical barrel',0,447,-48],['F40 lower passive vertical barrel','F40 tall sealed documentary optical adapter barrel',0,479,-48]])seatY(a,b,x,z,y);
 const xsec=(n,y,z)=>section(by(n),xyz(1000,y,z),new T.Vector3(-1,0,0)).map(p=>p.x);
 for(const [a,b]of [['Side camera actual mounted transverse optical collar','Side camera sealed horizontal mounting tube'],['Side camera sealed horizontal mounting tube','Side camera seated cylindrical exterior body'],['Side camera seated cylindrical exterior body','Side camera exterior connection cap']]){for(const [y,z]of [[527.15,-47.89],[531,-44],[521,-50]]){const A=xsec(a,y,z),B=xsec(b,y,z);assert.ok(A.length===2&&B.length===2,[a,b,y,z]);near(A[0],B.at(-1))}}
 for(const [a,b]of [['Continuous sealed reflected-light illuminator bridge','Lamphouse actual coaxial dark mounting flange'],['Lamphouse actual coaxial dark mounting flange','Lamphouse cylindrical neck seating collar'],['Lamphouse cylindrical neck seating collar','Source-visible closed black rear lamp housing']]){const A=zSection(a,0,322),B=zSection(b,0,322);assert.ok(A.length===2&&B.length===2);near(A.at(-1),B[0]);}
});
test('All twenty source physical plaque planes on their actual same native backing surfaces',()=>{
 const map={'Front documentary microscope identity':'Visible fitted dark front top cover','Right host documentary model identity':'Continuous rounded-form rear ivory upright shell','Passive front selector marks':'Passive mirror selector front backing','Upper documentary F40 identity':'F40 seated side identity relief backing','Documentary receiver manufacturer identity':'Receiver source-family front passive face','Documentary receiver legacy model':'Receiver source-family front passive face','Receiver passive switch legend':'Receiver source-family front passive face','Receiver rear passive identity POWER':'Receiver rear utility panel seated dark backing','Receiver rear passive identity HOST':'Receiver rear utility panel seated dark backing','Host rear passive service identity':'Continuous rounded-form rear ivory upright shell'};
 for(const s of [-1,1])for(const n of ['FS','AS','ND'])map['Passive side illuminator legend '+s+' '+n]='Continuous sealed reflected-light illuminator bridge';
 for(const n of ['5×','10×','50×','100×'])map[n+' documentary objective identity']=n+' upper objective metal barrel with fitted identity face';
 for(const p of [REST,{turret:1,focus:1,x:1,z:-1},{turret:.5,focus:.5,x:-.5,z:.5}]){m.displayPose(p);for(const l of m.labels){const spec=l.userData.label,M=l.matrixWorld,o=by(map[l.name]);for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){const q=new T.Vector3(spec.w*dx,spec.h*dy,0).applyMatrix4(M),n=new T.Vector3(0,0,1).transformDirection(M),h=section(o,q,n.clone().negate());assert.ok(h.length,[l.name,q.toArray()]);near(h[0].distanceTo(q),.00015,.000015)}}}
 m.displayPose(REST)
});
test('Passive receiver legend has no foremost obstruction from actual switch bezel or neighboring geometry',()=>{
 const l=by('Receiver passive switch legend'),back=by('Receiver source-family front passive face'),bezel=by('Receiver passive green switch bezel');
 const p=l.position.clone(),spec=l.userData.label;
 function inspect(){root.updateMatrixWorld(true);const M=l.matrixWorld,n=new T.Vector3(0,0,1).transformDirection(M),hits=[];
  // Actual source indexed pick from the outward normal; the whole label plane is checked, not only its backing. A second exact dense grid tests the historical overlap area.
  for(let iy=0;iy<=16;iy++)for(let ix=0;ix<=86;ix++){const q=new T.Vector3(spec.w*(ix/86-.5),spec.h*(iy/16-.5),0).applyMatrix4(M);const hit=pickVisible(new T.Raycaster(q.clone().addScaledVector(n,.012),n.clone().negate(),0,.02),root);hits.push([hit?.object,hit?.point.distanceTo(q)])}return hits;
 }
 for(const pose of [REST,{turret:1,focus:1,x:1,z:-1},{turret:.5,focus:.5,x:-.5,z:.5}]){m.displayPose(pose);const h=inspect();assert.ok(h.every(x=>x[0]===back),h.filter(x=>x[0]!==back).map(x=>x[0]?.name));for(const x of h)near(x[1],.00015,.000015);assert.ok(bounds(l).max.y<bounds(bezel).min.y);}
 m.displayPose(REST);try{l.position.y+=.003;const h=inspect();assert.ok(h.some(x=>x[0]===bezel),'Exact previous 24 mm label location must reproduce the genuine bezel occlusion');}finally{l.position.copy(p);root.updateMatrixWorld(true);m.displayPose(REST)}
});
test('Exact finite four dry source actions, original source passive and invalid pose rejected',()=>{
 assert.deepEqual(transition(REST,'turret'),{...REST,turret:1});assert.deepEqual(transition(REST,'focus'),{...REST,focus:1});assert.deepEqual(transition(REST,'x-plus'),{...REST,x:1});assert.deepEqual(transition(REST,'z-minus'),{...REST,z:-1});assert.equal(transition({...REST,x:1},'x-plus'),null);assert.equal(transition({...REST,z:-1},'z-minus'),null);assert.equal(transition(REST,'acquire'),null);
 for(const p of [{},{...REST,focus:1.2},{...REST,turret:NaN},{...REST,x:'0'},{...REST,z:Infinity},{...REST,laser:1}])assert.throws(()=>m.displayPose(p));assert.equal(availableView('lens','direct',REST),false);assert.equal(availableView('lens','physical',REST),true)
});
function camera(view,w,h,asset='physical'){const p=viewPlan(view,w,h,asset),c=new T.OrthographicCamera(p.left,p.right,p.top,p.bottom,p.near,p.far);c.position.fromArray(p.eye);c.lookAt(new T.Vector3(...p.target));c.updateMatrixWorld(true);return c}
function targetPoint(view,name,w,h){const o=by(name),c=camera(view,w,h),a=o.geometry.attributes.position,project=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);project.push([(v.x+1)*w/2,(1-v.y)*h/2])}const lo=[Math.min(...project.map(q=>q[0])),Math.min(...project.map(q=>q[1]))],hi=[Math.max(...project.map(q=>q[0])),Math.max(...project.map(q=>q[1]))],pts=[[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2]];for(let y=Math.ceil(lo[1]+1);y<=Math.floor(hi[1]-1);y+=2)for(let x=Math.ceil(lo[0]+1);x<=Math.floor(hi[0]-1);x+=2)pts.push([x,y]);const ray=new T.Raycaster(),f=(x,y)=>{ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(ray,root)?.object};for(const p of pts){const [x,y]=p;if(x<2||y<2||x>w-2||y>h-2||f(x,y)!==o)continue;let ok=true;for(let k=0;k<2;k++)for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(f((k?Math.round(x):x)+dx,(k?Math.round(y):y)+dy)!==o)ok=false;if(ok)return p}return null}
test('Actual reciprocal native-shaped source owner ray targets at four CSS viewport widths',()=>{
 const cases=[['stage','Same inert 10 × 10 mm flat documentary film coupon',REST,null],['stage','Actual rectangular manual dark specimen stage top plate with four screw relief bores',REST,null],['optics','Same retained revolving nosepiece with four actual objective socket holes',REST,'turret'],['lens','5× inert recessed objective glass',REST,null],['lens','10× inert recessed objective glass',{...REST,turret:1},null],['focus','Moving documentary coarse focus knob -1',REST,'focus'],['stageControls','Stage transverse documentary control wheel',REST,'x-plus'],['stageControls','Stage longitudinal documentary control wheel',REST,'z-plus'],['head','Side camera seated cylindrical exterior body',REST,null],['receiver','Receiver inactive dark green switch face',REST,null]];
 let n=0;for(const [view,name,p,act]of cases){m.displayPose(p);assert.equal(by(name).userData.action,act);for(const [w,h]of [[253,458],[323,458],[701,458],[1268,688]]){assert.ok(targetPoint(view,name,w,h),[view,name,w,h]);n+=18}}assert.equal(n,720);m.displayPose(REST)
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','f40-doc-root',p),s=make('SECTION','f40-doc-section',r),f=make('DIV','f40-doc-frame',s),cv=make('CANVAS','f40-doc-canvas',f),label=make('DIV','f40-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',turret:'BUTTON',focus:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'f40-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','f40-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.turret));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.turret,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.turret.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.turret.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/05-05/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/05-05/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/05-05/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(tick)','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original thin-film reflectometry simulation'));assert.ok(old.includes('/simulations/equipment/05-05/review/'));assert.ok(old.includes('How thickness is inferred'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});
