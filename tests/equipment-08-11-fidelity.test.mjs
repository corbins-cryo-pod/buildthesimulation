import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createEnhancedModel,enhancedParts,nominal,dryPose} from '../src/lib/equipment/08-11/enhanced-model.mjs';
import {viewPlan,visibleAnchor,frontmost,resolveNodes,documentaryOwners,directParts,installedParts,previewPose,visibleMesh} from '../src/lib/equipment/08-11/documentary.mjs';
import {inspect} from '../public/equipment/08-11/solver.mjs';
const A=JSON.parse(fs.readFileSync(new URL('../public/equipment/08-11/example-artwork.json',import.meta.url)));
const m=createEnhancedModel(A),record={...m,gltf:{scene:m.scene}},find=n=>{const rows=[...m.owners.keys()].filter(o=>o.name.split(' / ')[1]===n);assert.equal(rows.length,1,n);return rows[0]};
const V=(x,y,z)=>new T.Vector3(x,y,z);
const reset=()=>m.apply({hood:false,head:false,coupon:false});
const eps=2e-6;
// Independent ray/triangle intervals through the actual mesh (not a
// reconstruction of assumed primitive dimensions or AABB contact).
function span(o,axis,p){
 const d=V(...[0,1,2].map(i=>i===axis?1:0)),origin=V(...p).addScaledVector(d,-2),ray=new T.Ray(origin,d),g=o.geometry,attr=g.attributes.position,idx=g.index,n=idx?idx.count:attr.count,out=[],at=i=>new T.Vector3().fromBufferAttribute(attr,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
 for(let i=0;i<n;i+=3){const hit=ray.intersectTriangle(at(i),at(i+1),at(i+2),false,new T.Vector3());if(hit)out.push(hit.getComponent(axis))}
 assert(out.length>=2,o.name+' reciprocal mesh surfaces');return[Math.min(...out),Math.max(...out)]
}
function seats(lo,hi,axis,p){const a=span(find(lo),axis,p),b=span(find(hi),axis,p);assert(a[0]<b[1]&&a[1]+eps>=b[0],JSON.stringify({lo,hi,a,b}));assert(b[1]>a[0]);}
test('immutable nominal envelope and distinct actual source surfaces',()=>{reset();const q=new T.Box3().setFromObject(m.scene),d=q.getSize(V(0,0,0));assert.equal(enhancedParts.length,20);assert.equal(new Set(enhancedParts.map(x=>x.id)).size,20);assert(Math.abs(d.x-nominal.width)<.00001);assert(Math.abs(d.y-nominal.height)<.001);assert(Math.abs(d.z-nominal.depth)<.003);assert(q.min.y>=-eps);assert(m.owners.size>350);for(const p of enhancedParts)assert([...m.owners.values()].includes(p.id));for(const [o,id]of m.owners){assert.equal(o.userData.partId,id);assert(o.geometry.attributes.position.count>=3);assert(o.material.name);assert(o.matrixWorld.elements.every(Number.isFinite))}});
test('actual lower supports and seated precision platform mesh contacts',()=>{reset();for(const x of [-.254,.254])for(const z of [-.287,.287]){seats('Elastomer support foot '+x+' '+z,'Foot metal seat '+x+' '+z,1,[x,0,z]);seats('Foot metal seat '+x+' '+z,'Inner lower support plinth',1,[x,0,z])}
 for(const x of [-.135,.135]){seats('Dark granite support block','Fixed longitudinal guide '+x,1,[x,0,.056]);seats('Fixed longitudinal guide '+x,'Guide running land '+x,1,[x,0,.056]);for(const z of [-.070,.182]){seats('Fixed longitudinal guide '+x,'Table support saddle '+x+' '+z,1,[x,0,z]);seats('Table support saddle '+x+' '+z,'Table carriage underside',1,[x,0,z<0?-.058:z])}}
 seats('Table carriage underside','Ceramic vacuum table perimeter',1,[0,0,.061]);seats('Ceramic vacuum table perimeter','Pale sinter plate visual land',1,[0,0,.061]);seats('Pale sinter plate visual land','Illustrative laminated display panel substrate',1,[0,0,.082]);seats('Illustrative laminated display panel substrate','Illustrative copper foil background',1,[0,0,.082]);m.apply({hood:true,head:false,coupon:true});seats('Pale sinter plate visual land','Literal example top-layer board outline',1,[0,0,.082]);for(const r of A.rectangles){const [a,b,c,d]=r.boundsMm;seats('Literal example top-layer board outline','Literal inert copper '+r.id,1,[(a+c-60)*.0005,0,.082-(b+d-45)*.0005])}});
test('gantry, head and fixed carrier actually seated through both dry positions',()=>{for(const head of [false,true]){m.apply({hood:true,head,coupon:true});const x=head?dryPose.headOffset:0;for(const u of [-.237,.237]){seats('Dark granite support block','Gantry base seat '+u,1,[u,0,-.160]);seats('Gantry base seat '+u,'Granite upright support '+u,1,[u,0,-.160]);seats('Granite upright support '+u,'Brushed upright cap '+u,1,[u,0,-.160]);seats('Brushed upright cap '+u,'Rigid horizontal gantry beam',1,[u,0,-.160])}
 seats('Rigid horizontal gantry beam','Fixed carrier mounting riser',1,[-.230,0,-.175]);seats('Fixed carrier mounting riser','Fixed carrier end bracket',1,[-.230,0,-.175]);
 seats('Rear carriage support block','White upper head enclosure',1,[x,0,-.100]);
 seats('Head lower external cover','Stationary spindle upper collar',1,[x,0,-.021]);
 seats('External spindle barrel','Stationary spindle upper collar',1,[x,0,-.021]);
 seats('Empty dark lower collar','External spindle barrel',1,[x,0,-.021]);
 const q=span(find('Stationary collar bevel'),1,[x+.009,0,-.021]);assert(q[0]-dryPose.couponTop>dryPose.tipClearance);
 const fixed=span(find('Fixed carrier end bracket'),1,[-.230,0,-.175]);assert(fixed[0]<.448&&fixed[1]+.002>=.448);
 const moving=span(find('Moving carrier end bracket'),2,[x-.039,.464,0]);assert(moving[0]<-.131&&moving[1]>-.131);
 const curve=m.chain.geometry.parameters.path;for(let i=0;i<m.links.length;i++){const p=curve.getPointAt(i/(m.links.length-1));assert(p.distanceTo(m.links[i].position)<1e-12);const q=new T.Box3().setFromObject(m.links[i]);assert(q.containsPoint(p))}
 }});
test('literal artwork scale/identity and independent unchanged geometric comparisons',()=>{m.apply({hood:true,head:false,coupon:true});for(const r of A.rectangles){const q=new T.Box3().setFromObject(find('Literal inert copper '+r.id)),d=q.getSize(V(0,0,0)),[x,y,X,Y]=r.boundsMm;assert(Math.abs(d.x-(X-x)*.001)<1e-8);assert(Math.abs(d.z-(Y-y)*.001)<1e-8);assert(Math.abs(q.max.y-dryPose.couponTop)<1e-8)}assert(!m.displayRoot.visible&&m.couponRoot.visible);for(const [diameter,status]of [[.25,'width-available'],[.35,'zero-margin'],[.8,'too-narrow']]){const r=inspect(A,diameter);assert.equal(r.crossNetPairs[0].clearanceMm,.35);assert.equal(r.crossNetPairs[0].status,status);assert(r.netChecks.every(n=>n.status==='connected'))}});
test('one actual hood pivot and reversible geometry with continuous bellows carrier',()=>{reset();const refs=[m.hood,m.head,m.chain,...m.links,...m.bellows],baseline=refs.map(x=>x.matrixWorld.elements.slice()),old=m.bellows.map(o=>Array.from(o.geometry.attributes.position.array));assert.throws(()=>m.apply({hood:false,head:true,coupon:false}));m.apply({hood:true,head:true,coupon:true});assert.equal(m.hood.rotation.x,dryPose.hoodAngle);assert.equal(m.head.position.x,dryPose.headOffset);assert.notDeepEqual(old,m.bellows.map(o=>Array.from(o.geometry.attributes.position.array)));reset();assert.deepEqual(refs.map(x=>x.matrixWorld.elements.slice()),baseline);assert.deepEqual(m.bellows.map(o=>Array.from(o.geometry.attributes.position.array)),old)});
test('clear shell sweep stays outside granite, rear housing and every internal opaque source broad bounds',()=>{reset();const shell=find('Continuous curved clear protective cover'),p=shell.geometry.attributes.position;const fixed=[...m.owners].filter(([o,id])=>['1105','1106','1107','1108','1109','1110','1111','1112','1113','1114','1115'].includes(id)||o.name.includes('Rounded rear housing')).map(([o])=>[o,new T.Box3().setFromObject(o)]);
 const vertices=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i)),idx=shell.geometry.index,points=[...vertices];for(let j=0;j<idx.count;j+=3){const [a,b,c]=[0,1,2].map(i=>vertices[idx.getX(j+i)]);points.push(a.clone().lerp(b,.5),b.clone().lerp(c,.5),c.clone().lerp(a,.5),a.clone().add(b).add(c).multiplyScalar(1/3))}
 for(let j=0;j<=20;j++){m.hood.rotation.x=dryPose.hoodAngle*j/20;m.scene.updateMatrixWorld(true);for(let i=0;i<points.length;i++){const v=points[i].clone().applyMatrix4(shell.matrixWorld);for(const [o,b]of fixed)assert(!b.containsPoint(v),o.name+' sweep point '+j+':'+i)}}reset()});
async function original(a){let b=fs.readFileSync(new URL(a==='direct'?'../public/equipment/08-11/protomat-s104.glb':'../public/simulations/crystal-palace/working-models/08-11.glb.gz',import.meta.url));if(a==='history')b=gunzipSync(b);const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const nodes=resolveNodes(gltf,a);return{gltf,nodes,owners:documentaryOwners(nodes,a)}}
test('all original and enhanced named part presets produce genuine reciprocal owner rays at four viewport sizes',async()=>{for(const [a,ps]of [['enhanced',enhancedParts],['direct',directParts],['history',installedParts]]){const r=a==='enhanced'?record:await original(a);if(a==='direct'){assert.equal(r.nodes.size,129);assert.equal(r.owners.size,126)}if(a==='history'){assert.equal(r.nodes.size,261);assert.equal(r.owners.size,261)}for(const p of ps){const internal=['bed','head','gantry','rack','coupon'].includes(p.view);if(a==='enhanced')m.apply({hood:internal,head:false,coupon:p.id==='1116'});if(a==='direct')previewPose(r.nodes,a,internal);for(const [w,h]of [[255,340],[325,340],[703,361],[1328,680]]){const aspect=w/h,v=viewPlan(a,p.view,aspect),cam=new T.PerspectiveCamera(v.fov,aspect,.006,15);cam.position.set(...v.position);cam.lookAt(...v.target);cam.updateMatrixWorld(true);const x=visibleAnchor(r,p.id,cam);assert(x,a+' '+p.id+' '+w);const q=x.clone().project(cam),ray=new T.Raycaster();ray.setFromCamera(q,cam);const hit=frontmost(ray.intersectObject(r.gltf.scene,true),r.owners,p.id);assert.equal(r.owners.get(hit.object),p.id)}}}reset()});

test('new front and rear perforated sheets and manufacturer-shaped external faces are seated on actual source triangles',()=>{
 reset();for(const [x,y]of [[0,.027],[-.10,.028],[.10,.028],[0,.064]])seats('Recessed opaque front grille surround','Representative perforated dark front grille',2,[x,y,0]);
 for(const x of [-.25,.25])for(const z of [-.29,.27])seats('Dark granite support block','Bed edge cap '+x+' '+z+' flush cap',1,[x,0,z]);
 for(const x of [-.310,.310])seats('Molded rear lower side return '+x,'Rounded main molded lower shell',2,[x,.096,0]);
 seats('Rear exterior light service plate','Rounded main molded lower shell',2,[0,.070,0]);
 seats('Dark rear exterior lower transition panel','Rounded main molded lower shell',2,[0,.143,0]);
 seats('Blind rear elbow mounting flange','Rear exterior light service plate',2,[.175,.107,0]);
 seats('Dark bent exterior elbow silhouette','Blind rear elbow mounting flange',0,[0,.118,-.376]);
 seats('Blind lower elbow end collar','Dark bent exterior elbow silhouette',0,[0,.0925,-.383]);
 seats('Central rear grille dark backing','Rear exterior light service plate',2,[0,.074,0]);
 for(const [x,y]of [[0,.047],[-.03,.047],[.03,.047],[0,.101]])seats('Rear central perforated grille','Central rear grille dark backing',2,[x,y,0]);
 for(const [i,y]of [.058,.092].entries()){seats('Stacked round rear surround '+i,'Rear exterior light service plate',2,[-.118,y,0]);seats('Stacked blind round rear face '+i,'Stacked round rear surround '+i,2,[-.118,y,0])}
 seats('Narrow vertical rear rectangular surround','Rear exterior light service plate',2,[-.165,.074,0]);seats('Blind narrow rectangular rear inset','Narrow vertical rear rectangular surround',2,[-.165,.074,0]);
 seats('Rear dark rocker-shaped surround','Rear exterior light service plate',2,[-.278,.087,0]);seats('Static green rear face inset','Rear dark rocker-shaped surround',2,[-.278,.087,0]);
 seats('Small raised upper rear collar','Dark rear exterior lower transition panel',2,[-.224,.131,0]);seats('Blind upper rear cap','Small raised upper rear collar',2,[-.224,.131,0]);
 for(const [i,x]of [-.031,.002,.034].entries()){
  seats('Brushed head lower faceplate','Faceplate passive circular seat '+i,2,[x,.413,0]);seats('Faceplate passive circular seat '+i,'Faceplate blind passive circular face '+i,2,[x,.413,0])
 }
 const shell=find('Fixed opaque molded rear shoulder shell');assert.equal(shell.material.transparent,false);assert.equal(shell.material.name,'rearGray');
 seats('Fixed dark lower perimeter gasket','Fixed opaque molded rear shoulder shell',1,[0,0,-.376]);
 for(const [o]of m.owners)if(o.name.includes('Rear shell mounted seam cap')){
  const axis=V(0,1,0).transformDirection(o.matrixWorld),C=o.getWorldPosition(V(0,0,0)),ray=new T.Raycaster(C.clone().addScaledVector(axis,.006),axis.clone().negate());
  const hit=ray.intersectObject(shell,false)[0];assert(hit&&Math.abs(hit.distance-.0068)<1e-6,o.name+' actual seated cap ray')
 }
});

test('actual fixed opaque rear shell and moving clear front shell/side support meshes do not cross during the dry opening',()=>{
 reset();const fixed=find('Fixed opaque molded rear shoulder shell'),moving=[...m.owners.keys()].filter(o=>/Continuous curved clear|Transparent molded side shoulder|Actual moving side hinge arm|Continuous moving dark hood perimeter/.test(o.name));assert.equal(moving.length,6);
 function features(o){
  const p=o.geometry.attributes.position,I=o.geometry.index,V=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)),n=I?I.count:p.count,tri=[],edges=new Map(),bounds=new T.Box3().setFromPoints(V);
  for(let i=0;i<n;i+=3){const k=[0,1,2].map(j=>I?I.getX(i+j):i+j),v=k.map(j=>V[j]);tri.push({v,box:new T.Box3().setFromPoints(v)});for(let j=0;j<3;j++){let a=k[j],b=k[(j+1)%3];if(a>b)[a,b]=[b,a];edges.set(a+':'+b,[a,b])}}
  return {tri,edges:[...edges.values()].map(([a,b])=>[V[a],V[b]]),bounds}
 }
 const F=features(fixed),ray=new T.Ray(),point=V(0,0,0),shared=V(0,.560,-.101);
 function noCross(E,F0,j,name){if(!E.bounds.intersectsBox(F0.bounds))return;
  for(const [A,B]of E.edges){const box=new T.Box3().setFromPoints([A,B]),L=A.distanceTo(B);if(L<1e-8||!box.intersectsBox(F0.bounds))continue;
   ray.set(A,B.clone().sub(A).normalize());for(const t of F0.tri){if(!box.intersectsBox(t.box))continue;const h=ray.intersectTriangle(...t.v,false,point);
    if(!h||h.distanceTo(A)<=1e-7||h.distanceTo(A)>=L-1e-7)continue;
    // Closed source patches have the exact same crown endpoint. Float32
    // local/world transformation creates sub-micrometre shared-tip contacts
    // (not an allowed crossing elsewhere, or after opening).
    assert(j===0&&name.includes('Continuous curved clear')&&h.distanceTo(shared)<=2e-6,name+' crossing '+j+' at '+h.toArray())
  }}
 }
 for(let j=0;j<=20;j++){m.hood.rotation.x=dryPose.hoodAngle*j/20;m.scene.updateMatrixWorld(true);
  for(const o of moving){const Q=features(o);noCross(Q,F,j,o.name);noCross(F,Q,j,o.name)}
 }reset();
});
