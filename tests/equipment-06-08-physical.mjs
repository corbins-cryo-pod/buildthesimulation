import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {PINS,DIMENSIONS,REST,ACTIONS,VIEWS,CAP_TRAVEL,DIAL_TRAVEL,DIAL_ANGLE,buildPhysical,poseValid,transition,pickVisible,viewPlan,availableView,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/06-08/physical-detail.mjs';
import {loadSources,coverage} from '../scripts/equipment-models/06-08/source-geometry.mjs';
const m=buildPhysical(),root=m.root,all=[];root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();all.push(o)}});
const solid=all.filter(o=>!o.userData.label),ray=new T.Raycaster(),X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),EPS=2e-7,OPEN={dial:1,press:1,left:1,right:1,upper:1};
const widths=[[253,458],[323,458],[701,458],[1268,688]],xyz=(x,y,z)=>new T.Vector3(x/1000,y/1000,z/1000);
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
test('Exact immutable original direct and historical models and three retained embedded map owners',async()=>{
 const S=await loadSources();assert.deepEqual(S.images.map(q=>[q.asset,q.sourceIndex,q.width,q.height,q.bytes.length,q.sha256]),[['history',0,661,105,6212,'e99188b97663f2a8f75aad7ff852e5f80e5093e98d7841150d0cd572cc842bad'],['history',1,661,105,5176,'06e8ff185ae20557fd9026fbf380208f3efeb2e134abe1e39ec8097a035e56a2'],['history',2,661,105,4364,'c8d07d69bbd05b6875a5cb64336341d8779640cf04fa6881fbaaa19318f883ca']]);
 for(const [r,n,t]of [[S.direct,23,1640],[S.history,40,6394]]){let count=0,tri=0;r.traverse(o=>{if(o.isMesh){count++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert.deepEqual([count,tri],[n,t])}
 assert.deepEqual(S.history.children.filter(o=>o.material?.map).map(o=>[S.history.children.indexOf(o),o.name,o.material.map.image.sourceImage]),[[37,'mesh_33',0],[38,'mesh_34',1],[39,'mesh_35',2]]);
 const body=S.direct.getObjectByName('body'),desk=S.direct.getObjectByName('desk');assert.ok(body&&desk&&bounds(desk).min.x>bounds(body).max.x);
 near(bounds(S.history).min.y,0);near(bounds(S.history).max.y,.131);
});
test('Actual grounded overall OEM hardware envelope and five independent dry poses preserving all fixed geometry',()=>{
 m.displayPose(REST);const B=new T.Box3();for(const o of solid)B.union(bounds(o));const s=B.getSize(new T.Vector3());near(s.x,DIMENSIONS.width);near(s.y,DIMENSIONS.height);near(s.z,DIMENSIONS.depth);near(B.min.y,0);
 assert.equal(all.length,99);assert.equal(new Set(all.map(o=>o.name)).size,all.length);assert.equal(m.labels.length,5);
 assert.deepEqual(Object.keys(m.parts),['shell','side','top','front','display','caps','left','right','upper','dialMount','press','dial','interfaces','ends']);
 const stationary=solid.filter(o=>!ACTIONS.some(k=>descendant(o,m.parts[k]))).map(o=>[o,o.matrixWorld.elements.slice()]),ids=all.map(o=>o.uuid),at=Object.fromEntries(ACTIONS.map(k=>[k,center(m.parts[k])]));
 for(const k of ACTIONS)for(let i=0;i<=32;i++){const p={...REST,[k]:i/32};m.displayPose(p);assert.deepEqual(all.map(o=>o.uuid),ids);for(const [o,a]of stationary)assert.deepEqual(o.matrixWorld.elements,a);for(const a of ['left','right','upper'])near(center(m.parts[a]).z-at[a].z,-CAP_TRAVEL*p[a],1e-12);near(center(m.parts.press).z-at.press.z,-DIAL_TRAVEL*p.press,1e-12);near(m.parts.dial.rotation.z,-DIAL_ANGLE*p.dial,1e-12);near(center(m.parts.dial).z-at.dial.z,-DIAL_TRAVEL*p.press,1e-12)}
 m.displayPose(REST);
});
test('Actual indexed rounded source shell joins, common cheek/corner butt and ground pads',()=>{
 const side1=by('Fixed rounded blue cheek actual interface and fastener apertures 1'),side2=by('Fixed rounded blue cheek actual interface and fastener apertures -1');
 for(const [name,sy,sz]of [['Fixed silver upper front curved casing return',1,1],['Fixed silver upper rear curved casing return',1,-1],['Fixed silver lower front curved casing return',-1,1],['Fixed blue lower rear curved casing return',-1,-1]]){
  const o=by(name),cy=sy===1?119.7:8.9,cz=sz*33.6;
  for(let i=1;i<12;i++){const a=i*Math.PI/24,q=xyz(0,cy+sy*5.6*Math.sin(a),cz+sz*5.6*Math.cos(a));const A=span(o,q,X),L=span(side2,q,X),R=span(side1,q,X);near(A[0],L[1],4e-9);near(A[1],R[0],4e-9)}
 }
 const top=by('Fixed silver upper end skin actual two openings'),bot=by('Fixed grounded lower flat casing skin'),rear=by('Fixed opaque blue rear skin'),fr0=by('Fixed brushed silver lower plate true dial aperture'),fr1=by('Fixed silver narrow upper front continuation');
 for(const x of [-21,-17,17,21]){
  for(const [plane,wrap,y,s]of [[top,'Fixed silver upper front curved casing return',125.35,1],[top,'Fixed silver upper rear curved casing return',125.35,-1],[bot,'Fixed silver lower front curved casing return',3.25,1],[bot,'Fixed blue lower rear curved casing return',3.25,-1]]){const q=xyz(x,y,0),d=Z.clone().multiplyScalar(s),A=span(plane,q,d),B=span(by(wrap),q,d);near(A[1],B[0],4e-9)}
  for(const [plane,wrap,z,sy]of [[fr0,'Fixed silver lower front curved casing return',39.25,-1],[fr1,'Fixed silver upper front curved casing return',39.25,1],[rear,'Fixed blue lower rear curved casing return',-39.25,-1],[rear,'Fixed silver upper rear curved casing return',-39.25,1]]){
   const q=xyz(x,0,z),d=Y.clone().multiplyScalar(sy),A=span(plane,q,d),B=span(by(wrap),q,d);near(A[1],B[0],4e-9)}
 }
 for(const x of [-19,19])for(const z of [-25,25]){const q=xyz(x,0,z),a=span(by('Grounded seated rubber pad '+x+' '+z),q,Y),b=span(bot,q,Y);near(a[0],0);near(a[1],b[0],4e-9)}
});
test('Actual finite front/back/side/top/bottom source shell closure, no through to far wall',()=>{
 let n=0;const check=(q,d,min,axis)=>{const h=first(q,d);assert.ok(h&&h.point[axis]*(-d[axis])>min,[q.toArray(),d.toArray(),h?.object.name,h?.point.toArray()]);n++};
 for(let x=-25;x<=25;x+=2.5)for(let y=3.5;y<=125;y+=2.5){check(xyz(x,y,200),Z.clone().negate(),.031,'z');check(xyz(x,y,-200),Z,.031,'z')}
 for(let y=9;y<=119;y+=3)for(let z=-39;z<=39;z+=3){check(xyz(200,y,z),X.clone().negate(),.024,'x');check(xyz(-200,y,z),X,.024,'x')}
 for(let x=-25;x<=25;x+=2.5)for(let z=-33;z<=33;z+=3){check(xyz(x,200,z),Y.clone().negate(),.123,'y');check(xyz(x,-200,z),Y,-.004,'y')}
 assert.ok(n>4500);
});
test('Actual indexed three dry guide shaft/cap radial sections and blind backing seats at 33 retained poses',()=>{
 let n=0;for(const k of ['left','right','upper']){
  const upper=k==='upper',shaft=by(upper?'Same retained dry upper cap shaft':'Same retained dry captured shaft '+k),cap=by(upper?'Same retained dry upper square cap face':'Same retained dry blue cap '+k),guide=by(upper?'Fixed upper square concealed guide plate true bore':'Fixed inner dry circular guide true bore '+k),ring=by(upper?'Fixed pale upper cap edge surround true aperture':'Fixed pale fine circular aperture ring '+k),back=by(upper?'Fixed upper square opaque blind guide rear plate':'Fixed opaque guide blind rear seat '+k),g=m.parts[k].parent;
  for(let i=0;i<=32;i++){m.displayPose({...REST,[k]:i/32});const q=g.localToWorld(xyz(0,0,-1.5));n+=rad(shaft,guide,q,X,Y,32,.00025);n+=rad(cap,ring,g.localToWorld(xyz(0,0,.4)),X,Y,32,.00025);
   const a=g.localToWorld(xyz(.213,.177,0)),A=span(shaft,a,Z),B=span(back,a,Z);assert.ok(A[0]-B[1]>.00030);const C=span(cap,a,Z);assert.ok(A[1]-C[0]>.0008);
   const b=g.localToWorld(xyz(upper?4.7:4.9,0,0)),D=line(guide,b,Z),E=span(back,b,Z);near(D[0],E[1],4e-9)
  }
 }assert.equal(n,6336);m.displayPose(REST)
});
test('Actual source dial shaft radial guide, knurl triangles and simultaneous press/turn finite axial clearance',()=>{
 const rod=by('Same captured dry dial shaft'),sleeve=by('Fixed dial rear retained true guide bore'),washer=by('Fixed brushed dial mounting washer true bore'),rear=by('Fixed opaque dial guide blind rear seat'),knurl=by('Same retained silver physically faceted knurled crown'),face=by('Same retained blank pale circular dial face'),g=m.parts.dialMount;let n=0;
 const pos=knurl.geometry.attributes.position,radial=new Set();for(let i=0;i<pos.count;i++)if(pos.getZ(i)>.004&&pos.getZ(i)<.010)radial.add(Math.round(Math.hypot(pos.getX(i),pos.getY(i))*1000000));assert.ok(radial.has(18750)&&radial.has(19350));assert.equal(knurl.geometry.index.count,4032);
 for(let i=0;i<=32;i++)for(const turn of [0,i/32,1]){m.displayPose({...REST,press:i/32,dial:turn});n+=rad(rod,sleeve,g.localToWorld(xyz(0,0,-1.2)),X,Y,32,.00055);
  const q=g.localToWorld(xyz(.213,.177,0)),A=span(rod,q,Z),B=span(rear,q,Z),C=span(knurl,q,Z),D=span(face,q,Z);assert.ok(A[0]-B[1]>.00045);assert.ok(A[1]-C[0]>.0015);near(C[1],D[0],4e-9);
  const u=g.localToWorld(xyz(15,0,0)),E=span(washer,u,Z),F=span(knurl,u,Z);assert.ok(F[0]-E[1]>.00019);
 }
 assert.equal(n,3168);m.displayPose(REST)
});
test('Actual source blind side connectors, nine recessed holes and top-end family closures',()=>{
 const rr=new T.Raycaster(),side=sign=>by('Fixed rounded blue cheek actual interface and fastener apertures '+sign);
 const pick=(g,x,y)=>{const q=g.localToWorld(xyz(x,y,0)),N=Z.clone().transformDirection(g.matrixWorld);rr.set(q.clone().addScaledVector(N,.06),N.clone().negate());return pickVisible(rr,root)};
 for(const sign of [-1,1]){
  const h=by('Fixed molded blue circular side boss true bore '+sign).parent,N=Z.clone().transformDirection(h.matrixWorld),q=h.localToWorld(xyz(0,0,0));assert.equal(line(side(sign),q,N).length,0);assert.equal(pick(h,0,0).object.name,'Fixed circular side opaque blind backing '+sign);
  const j=by('Fixed lower metal dock outer seated flange '+sign).parent;
  for(const [x,ys]of [[-1.45,[-5.6,-2.8,0,2.8,5.6]],[1.45,[-4.2,-1.4,1.4,4.2]]])for(const y of ys){const u=j.localToWorld(xyz(x,y,0)),V=Z.clone().transformDirection(j.matrixWorld);assert.equal(line(side(sign),u,V).length,0);assert.equal(pick(j,x,y).object.name,'Fixed lower modular dock opaque backing '+sign)}
 }
 const r=by('Fixed upper end rectangular retaining lip').parent,c=by('Fixed upper circular source metal mounting ring').parent,p=by('Fixed silver upper end skin actual two openings');for(const [g,name]of [[r,'Fixed upper end rectangular opaque blind back'],[c,'Fixed upper circular opaque blind rear']]){const q=g.localToWorld(xyz(0,0,0));assert.equal(line(p,q,Y).length,0);assert.equal(pick(g,0,0).object.name,name)}
});
test('Five source typography surfaces have exact actual backing and clear named camera projections all widths',()=>{
 const vs={'Plain documentary Flow EZ family identity':'controls','Plain documentary manufacturer identity':'controls','Upper physical source marking P=0, inactive':'controls','Plain documentary side LineUp family mark':'rightSide','Rear documentary scope nameplate':'rearDetail'};let n=0;
 for(const p of [REST,OPEN]){m.displayPose(p);for(const o of m.labels){let owner;const normal=Z.clone().transformDirection(o.matrixWorld);for(const x of [-.45,-.225,0,.225,.45])for(const y of [-.35,0,.35]){const q=o.localToWorld(new T.Vector3(o.userData.label.w*x,o.userData.label.h*y,0)),h=first(q.clone().addScaledVector(normal,.00001),normal.clone().negate());owner??=h.object;assert.equal(h.object,owner,o.name);assert.ok(h.distance>.00001&&h.distance<.0005);for(const [w,h]of [...widths,[840,656]]){const c=camera(vs[o.name],w,h),v=q.clone().project(c),r=new T.Raycaster();assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1);r.near=c.near;r.far=c.far;r.setFromCamera(v,c);assert.equal(r.intersectObject(root,true)[0].object,o,[o.name,w,h]);n++}}}}assert.equal(n,750);m.displayPose(REST)
});
test('Current four viewport true source reciprocal native-shaped mechanical and passive targets',()=>{
 for(const [w,h]of widths)for(const [view,name]of [['controls','Same retained dry blue cap left'],['controls','Same retained dry blue cap right'],['controls','Same retained dry upper square cap face'],['controls','Fixed dark smoked display insert face'],['dial','Same retained blank pale circular dial face'],['upperSide','Fixed circular side outer dark fine ring 1'],['dock','Fixed lower metal dock outer seated flange 1'],['top','Fixed upper circular source metal mounting ring']])assert.ok(targetPoint(view,name,w,h),[view,name,w,h])
});
test('Canonical five independent dry state toggles and original passive views only',()=>{
 assert.deepEqual(ACTIONS,['dial','press','left','right','upper']);let p={...REST};for(const k of ACTIONS){let q=transition(p,k);assert.deepEqual(q,{...p,[k]:1});p=q}assert.deepEqual(p,OPEN);
 for(const k of ACTIONS){let q=transition(p,k);assert.deepEqual(q,{...p,[k]:0});p=q}assert.deepEqual(p,REST);assert.equal(transition(REST,'outside'),null);
 for(const q of [{...REST,dial:-1},{...REST,upper:NaN},{...REST,press:.5},{...REST,extra:1}])assert.throws(()=>transition(q,'left'));assert.throws(()=>viewPlan('overview',0,458));
 for(const k of Object.keys(VIEWS)){assert.ok(availableView(k,'physical',REST));assert.ok(availableView(k,'physical',OPEN));assert.equal(availableView(k,'direct'),['overview','front','side','rear'].includes(k))}
});
test('Actual closed source conservative contact graph has only one grounded assembly, no detached detail',()=>{
 m.displayPose(REST);let bb=solid.map(bounds),seen=new Set(),q=[0];seen.add(0);for(let j=0;j<q.length;j++)for(let k=0;k<solid.length;k++)if(!seen.has(k)&&bb[q[j]].clone().expandByScalar(.000001).intersectsBox(bb[k])){seen.add(k);q.push(k)}assert.equal(seen.size,solid.length,[...solid.filter((o,i)=>!seen.has(i)).map(o=>o.name)]);assert.ok(bb.some(o=>Math.abs(o.min.y)<EPS));
});
test('Whole matched source and original models actually fit each exact camera across CSS widths',async()=>{
 const S=await loadSources();for(const [r,a]of [[S.direct,'direct'],[S.history,'history']])for(const [w,h]of widths){const q=coverage(r,w,h,a);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[a,v,w,h,q.views[v].outsideVertices])}
 for(const p of [REST,OPEN,{dial:.5,press:.5,left:.5,right:.5,upper:.5}]){m.displayPose(p);for(const [w,h]of widths){const q=coverage(root,w,h);for(const v of ['overview','front','side','rear'])assert.equal(q.views[v].outsideVertices,0,[p,v,w,h,q.views[v].outsideVertices])}}m.displayPose(REST);
});
test('exact current DOM source ownership rejects detached, moved and replaced controls and canvas',()=>{
 const doc={nodes:new Map(),getElementById(id){return this.nodes.get(id)}};function make(tag,id,parent=null){const q={tagName:tag,id,parentElement:parent,children:[],ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(v){while(v){if(v===this)return true;v=v.parentElement}return false}};if(id)doc.nodes.set(id,q);parent?.children.push(q);return q}
 const p=make('MAIN','p'),r=make('ARTICLE','flowez-physical-doc-root',p),s=make('SECTION','flowez-physical-doc-section',r),f=make('DIV','flowez-physical-doc-frame',s),cv=make('CANVAS','flowez-physical-doc-canvas',f),label=make('DIV','flowez-physical-doc-label',f);
 const records={};for(const [key,tag]of Object.entries({asset:'SELECT',labels:'INPUT',dial:'BUTTON',press:'BUTTON',left:'BUTTON',right:'BUTTON',upper:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'}))records[key]=make(tag,'flowez-physical-doc-'+key,s);const views=Object.keys(VIEWS).map(k=>{let q=make('BUTTON','flowez-physical-doc-view-'+k,records.views);q.dataset={view:k};return q});
 assert.ok(currentPhysicalOwner(doc,r,p,s,f,cv,label));assert.ok(currentStationControls(doc,r,s,records,views));assert.ok(currentPhysicalControl(doc,r,records.left));for(const o of [f,cv,label]){const q=o.parentElement;o.parentElement=p;assert.equal(currentPhysicalOwner(doc,r,p,s,f,cv,label),false);o.parentElement=q;}
 for(const o of [cv,records.left,views[0]]){doc.nodes.set(o.id,make(o.tagName,'foreign',o.parentElement));assert.equal(currentPhysicalControl(doc,r,o),false);doc.nodes.set(o.id,o);}
 records.left.parentElement=p;assert.equal(currentStationControls(doc,r,s,records,views),false);records.left.parentElement=s;views[0].dataset.view='front';assert.equal(currentStationControls(doc,r,s,records,views),false);
});
test('actual client byte-before-loader guard and same canonical source control/camera ownership; no process coupling',async()=>{
 const source=readFileSync('src/lib/equipment/06-08/physical-client.mjs','utf8'),page=readFileSync('src/pages/simulations/equipment/06-08/review.astro','utf8'),old=readFileSync('src/pages/simulations/equipment/06-08/simulator.astro','utf8');
 for(const k of ['await sha(b)!==p.sha','await sha(b)!==p.rawSha','currentPhysicalOwner(document,root,rootParent,section,frame,cv,label)','currentStationControls(document,root,section,sourceRecords,sourceViews)','labelOn=true','placed=label.getBoundingClientRect()','pickVisible(ray,active)','e.isTrusted===true','requestAnimationFrame(now=>tick(now,p))','requestAnimationFrame(next=>tick(next,p))','motion!==p','model.displayPose','renderer.getContext().isContextLost()','currentFrame()','if(departed||!owns())return'])assert.ok(source.includes(k),k);
 assert.ok(!/(setForce|setPressure|applyVoltage|websocket|startProcess|vacuumCommand)/i.test(source));assert.ok(page.includes('data-bts-preserve-backdrop="true"'));assert.ok(page.includes('Original cabinet and detached comparison'));assert.ok(old.includes('/simulations/equipment/06-08/review/'));assert.ok(old.includes('Detailed physical review'));
 const fragment=source.slice(source.indexOf('async function sha('),source.indexOf('function paint(')),fn=new Function('PINS','fetch','GLTFLoader','Response','Blob','DecompressionStream','crypto','owns','departed',fragment+';return checked;');
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),ab=x=>x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength);let decodes=0;class Loader{async parseAsync(x){decodes++;return {scene:{bytes:x.byteLength}}}}
 const make=(f,p=PINS,own=()=>true)=>fn(p,async url=>({ok:true,arrayBuffer:async()=>ab(f(url))}),Loader,Response,Blob,DecompressionStream,globalThis.crypto,own,false);
 const good=make(url=>url===PINS.direct.url?a:b);assert.deepEqual(await good('direct'),{bytes:PINS.direct.bytes});assert.deepEqual(await good('history'),{bytes:PINS.history.rawBytes});assert.equal(decodes,2);
 const changed=Buffer.from(a);changed[changed.length-4]^=1;await assert.rejects(make(()=>changed)('direct'),/byte mismatch/);const gz=Buffer.from(b);gz[gz.length-10]^=1;await assert.rejects(make(()=>gz)('history'),/byte mismatch/);await assert.rejects(make(()=>b,{...PINS,history:{...PINS.history,rawSha:'0'.repeat(64)}})('history'),/Historical raw mismatch/);assert.equal(decodes,2);
});




// Exercise the exact source command/cancel/tick functions with queued callback
// timestamps and actual model transforms. No real browser scheduling claim.
function motionHarness(initial=OPEN,initialView='overview'){
 const source=readFileSync('src/lib/equipment/06-08/physical-client.mjs','utf8');
 const fragment=source.slice(source.indexOf('function cancel()'),source.indexOf('function hit('));
 const run=new Function('initial','initialView','transition','model','availableView',`
 let pose={...initial},motion=null,serial=0,generation=0,departed=false,asset='physical',view=initialView,hidden=false,lost=false,owner=true,drawOK=true,clock=100;
 const queue=[],frames=[],events=[],displayPose=model.displayPose.bind(model);
 let displayed={...initial};model.displayPose=q=>{displayPose(q);displayed={...q}};model.displayPose(pose);
 const viewport=()=>!hidden&&!lost&&owner&&!departed?{}:null,witness=()=>viewport()&&!motion;
 const go=v=>{view=v;events.push(v)},performance={now:()=>clock},requestAnimationFrame=f=>queue.push(f),clear=()=>{},inputs={retire(){}},controls=()=>{},invalidate=m=>events.push(m);
 function draw(){if(!drawOK||!viewport())return false;frames.push({pose:{...displayed},canonical:{...pose},moving:!!motion,transforms:Object.fromEntries(['dial','press','left','right','upper'].map(k=>[k,model.parts[k].matrixWorld.elements.slice()]))});return true}
 ${fragment}
 return {command,cancel,queue,frames,events,
  raf(now){const f=queue.shift();if(!f)throw Error('no source RAF');f(now)},
  set(o){if('hidden'in o)hidden=o.hidden;if('lost'in o)lost=o.lost;if('owner'in o)owner=o.owner;if('drawOK'in o)drawOK=o.drawOK;if('generation'in o)generation=o.generation;if('departed'in o)departed=o.departed},
  state(){return {pose:{...pose},displayed:{...displayed},motion:motion&&{...motion}}}
 }`);
 return run(initial,initialView,transition,buildPhysical(),availableView);
}
test('Exact source presentation clock preserves nominal dry duration and visible intermediate transforms after delayed first and sparse later callbacks',()=>{
 for(const [action,duration,axis]of [['dial',1050,'dial'],['press',1050,'press'],['left',1050,'left'],['right',1050,'right'],['upper',1050,'upper']]){
  const initial=OPEN,next=transition(initial,action);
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
  const a=motionHarness(initial);a.command('left');a.raf(2000);a.raf(2500);assert.ok(a.state().displayed.left<1);a.set(condition);a.raf(9000);
  assert.deepEqual(a.state().pose,initial);assert.deepEqual(a.state().displayed,initial);assert.equal(a.state().motion,null);assert.equal(a.frames.length,2);assert.equal(a.queue.length,0);
 }
 const a=motionHarness(initial);a.command('left');a.raf(2000);a.cancel();a.command('left');assert.equal(a.queue.length,2);
 a.raf(5000);assert.equal(a.frames.length,1);assert.equal(a.state().motion.presented,null);a.raf(5001);assert.equal(a.frames.length,2);assert.deepEqual(a.state().displayed,initial);
 a.raf(5000);assert.equal(a.state().motion,null);assert.deepEqual(a.state().displayed,initial);
 const b=motionHarness(initial);b.command('left');b.raf(NaN);assert.equal(b.state().motion,null);assert.equal(b.frames.length,0);
 const c=motionHarness(initial);c.command('left');c.set({drawOK:false});c.raf(2000);assert.equal(c.state().motion,null);assert.deepEqual(c.state().displayed,initial);assert.equal(c.frames.length,0);
 const d=motionHarness(initial);d.command('left');d.raf(2000);d.raf(2000);assert.equal(d.state().motion.elapsed,0);assert.deepEqual(d.state().displayed,initial);
 for(let j=1;j<=3;j++)d.raf(2000+j*500);assert.equal(d.state().motion.elapsed,787.5);d.set({drawOK:false});d.raf(4000);assert.equal(d.state().motion,null);assert.deepEqual(d.state().pose,initial);assert.deepEqual(d.state().displayed,initial);assert.equal(d.frames.filter(f=>f.pose.left===0).length,0);
 const e=motionHarness(initial);e.command('left');e.raf(2000);e.raf(2500);e.cancel();e.set({departed:true,generation:1});e.raf(9000);assert.equal(e.frames.length,2);assert.deepEqual(e.state().displayed,initial);assert.equal(e.state().motion,null);
});


test('Exactly both source picker and label occlusion use current camera clipping',()=>{
 const src=readFileSync('src/lib/equipment/06-08/physical-client.mjs','utf8');assert.equal(src.split('ray.setFromCamera(').length-1,2);assert.equal(src.split('ray.near=camera.near;ray.far=camera.far;ray.setFromCamera(').length-1,2);
});




test('Actual concealed fascia seam and side fastener backing close exact finite look-throughs',()=>{
 const returnSeat=by('Fixed concealed upper fascia horizontal seam return'),blue=by('Fixed deep blue fascia actual display and three cap openings'),silver=by('Fixed silver narrow upper front continuation');
 for(let i=0;i<103;i++){const x=-25.5+i*.5,q=xyz(x,116.5,0),h=first(q.clone().addScaledVector(Z,.2),Z.clone().negate());assert.equal(h.object,returnSeat);near(h.point.z,.0385,3e-9);
  for(const [y,plate]of [[116,blue],[117,silver]]){const u=xyz(x,y,0),a=span(returnSeat,u,Z),b=span(plate,u,Z);near(a[1],b[0],3e-9)}
 }
 for(const sign of [-1,1])for(const [y,z]of [[11,-27],[11,27],[115,-27]]){
  const back=by('Fixed concealed opaque fastener back plate '+sign+' '+y+' '+z),side=by('Fixed rounded blue cheek actual interface and fastener apertures '+sign),d=X.clone().multiplyScalar(sign);
  for(const dy of [-1.5,-1,-.5,0,.5,1,1.5])for(const dz of [-1.5,-1,-.5,0,.5,1,1.5]){const h=first(xyz(sign*200,y+dy,z+dz),d.clone().negate());assert.ok(h&&h.point.x*sign>.0255,[sign,y,z,dy,dz,h?.object.name])}
  const q=xyz(0,y+2.9,z+2.9),a=span(back,q,d),b=span(side,q,d);near(a[1],b[0],3e-9)
 }
});

test('Actual oblique dial inspection retains every dial vertex, same face and actual knurled crown native reciprocal targets',()=>{
 m.displayPose(REST);const cn='Same retained silver physically faceted knurled crown',fn='Same retained blank pale circular dial face',wn='Fixed brushed dial mounting washer true bore';let seen=[];
 for(const [w,h]of [...widths,[840,656]]){const c=camera('dial',w,h),rr=new T.Raycaster(),counts={},anchors={};
  for(const o of m.parts.dial.children){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<1,[w,h,o.name])}}
  const f=(x,y)=>{rr.near=c.near;rr.far=c.far;rr.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);return pickVisible(rr,root)?.object.name};
  for(let i=0;i<37;i++)for(let j=0;j<31;j++){const x=(i+.5)*w/37,y=(j+.5)*h/31,n=f(x,y);counts[n]=(counts[n]??0)+1;if((n===cn||n===fn)&&!anchors[n]){let ok=true;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let p of [0,1])if(f((p?Math.round(x):x)+dx,(p?Math.round(y):y)+dy)!==n)ok=false;if(ok)anchors[n]=true}}
  assert.ok(anchors[cn]&&anchors[fn]);seen.push([counts[cn],counts[fn],counts[wn]]);
 }
 assert.deepEqual(seen,[[45,145,8],[62,182,9],[58,170,7],[52,139,6],[69,201,9]]);
 for(const p of [{...REST,dial:1},{...REST,press:1},OPEN]){m.displayPose(p);for(const [w,h]of widths){const c=camera('dial',w,h);for(const o of m.parts.dial.children){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){const q=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y),Math.abs(q.z))<1)}}}}
 m.displayPose(REST)
});

test('Actual six recessed screw heads seat on concealed coaxial shanks and fixed casing back plates',()=>{
 m.displayPose(REST);let n=0;
 for(const sign of [-1,1])for(const [y,z]of [[11,-27],[11,27],[115,-27]]){
  const head=by('Fixed recessed opaque screw head '+sign+' '+y+' '+z),shank=by('Fixed concealed seated fastener shank '+sign+' '+y+' '+z),back=by('Fixed concealed opaque fastener back plate '+sign+' '+y+' '+z),d=X.clone().multiplyScalar(sign);
  for(const radius of [.35,.65,1.0])for(let i=0;i<16;i++){const a=(i+.137)*Math.PI*2/16,q=xyz(0,y+radius*Math.cos(a),z+radius*Math.sin(a)),A=span(back,q,d),B=span(shank,q,d),C=span(head,q,d);near(A[1],B[0],2e-9);near(B[1],C[0],2e-9);near(B[0],.0256,2e-9);near(B[1],.0268,2e-9);near(C[1],.0284,2e-9);n++}
  for(let i=0;i<16;i++){const a=(i+.137)*Math.PI*2/16,q=xyz(sign*26.2,y,z),d=Y.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z,Math.sin(a)),B=span(shank,q,d);assert.ok(B[0]<-.00118&&B[1]>.00118&&B[0]>-.001201&&B[1]<.001201)}
 }
 assert.equal(n,288)
});
