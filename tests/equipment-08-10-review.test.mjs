import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as D from '../src/lib/equipment/08-10/documentary.mjs';
import * as S from '../src/lib/equipment/08-10/comparison-ledger.mjs';
import {sceneCell,deskViews,deskFov} from '../src/lib/equipment/08-10/comparison-rig.mjs';
import {chartGeometry} from '../src/lib/equipment/08-10/comparison-charts.mjs';
globalThis.self=globalThis;
globalThis.ProgressEvent=class extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex');
const parse=async name=>{const a=D.assets[name],raw=readFileSync(new URL('../public'+a.url,import.meta.url));assert.equal(raw.length,a.bytes);assert.equal(sha(raw),a.sha256);const b=name==='history'?gunzipSync(raw):raw;if(name==='history'){assert.equal(b.length,a.rawBytes);assert.equal(sha(b),a.rawSHA)}return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
const donors=await Promise.all(['direct','history'].map(parse));
function camera(asset,view,aspect){const p=D.viewPlan(asset,view,aspect);assert.ok(p);const c=new T.PerspectiveCamera(p.fov,aspect,.003,8);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
const point=(a,b,c)=>new T.Vector3(a,b,c);
test('Exact original documentary source bytes, all raw node indices and all source meshes',()=>{
 for(const [j,n]of ['direct','history'].entries()){const g=donors[j],nodes=D.resolveNodes(g,n),own=D.documentaryOwners(nodes,n);assert.equal(nodes.size,D.assets[n].nodes);assert.equal(own.owners.size,D.assets[n].meshes);let tris=0;for(const o of own.owners.keys())tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.equal(tris,D.assets[n].triangles);assert.equal(own.glazing.size,1);assert.equal(new Set(D[n==='direct'?'directParts':'installedParts'].flatMap(p=>p.indices)).size,nodes.size)}
});
test('Exact donor geometry is untouched while enhanced controller, 19 blind keys and passive accessory switch independently',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),base=[...n].map(([i,m])=>[i,m.geometry,m.material,m.position.toArray(),m.quaternion.toArray(),m.scale.toArray(),m.visible]);
 const d=D.addCoverDetails(g,o.owners);let added=0;d.group.traverse(x=>{if(x.isMesh)added++});assert.ok(added>=97);assert.equal(d.keys.size,19);assert.deepEqual([...d.keys.keys()].sort(),[...D.pressable].sort());assert.ok(D.previewPose(n,d,true,null));assert.equal(d.group.visible,true);
 const bounds=new T.Box3().setFromObject(d.group);assert.ok(Math.abs(bounds.min.x+.1125)<1e-7&&Math.abs(bounds.max.x-.1125)<1e-7);
 for(const k of D.pressable){const q=d.keys.get(k),z=q.position.z;assert.ok(D.previewPose(n,d,true,k));assert.ok(Math.abs(q.position.z-z+.0003)<1e-12);assert.ok(D.previewPose(n,d,true,null));assert.equal(q.position.z,z)}
 const quat=n.get(1).quaternion.toArray();assert.ok(D.previewPose(n,d,true,'0'));assert.notDeepEqual(n.get(1).quaternion.toArray(),quat);assert.equal(D.previewPose(n,d,false,'0'),false);assert.ok(D.previewPose(n,d,false,null));assert.equal(d.group.visible,false);
 for(const [i,geometry,material,p,q,s,v]of base){const m=n.get(i);assert.equal(m.geometry,geometry);assert.equal(m.material,material);assert.deepEqual(m.position.toArray(),p);assert.deepEqual(m.quaternion.toArray(),q);assert.deepEqual(m.scale.toArray(),s);assert.equal(m.visible,v)}
});
test('Enhanced front 19 control surfaces and rear ports yield independent reciprocal source hits at narrow and desktop aspect',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners);D.previewPose(n,d,true,null);
 for(const aspect of [255/340,325/340,1.6,2.8])for(const [view,ids]of [['front',[...D.pressable,'68','71','67','esd']],['rear',['26','56','72','76','69','20','rear-cap']]]){
  const cam=camera('direct',view,aspect);for(const id of ids){const p=D.visiblePartPoint(g.scene,cam,o.owners,o.glazing,id);assert.ok(p,view+' '+id+' '+aspect);const q=p.clone().project(cam),ray=new T.Raycaster();ray.setFromCamera(q,cam);assert.equal(D.pickDocumentary(ray.intersectObject(g.scene,true),o.owners,o.glazing),id)}
 }
});
test('Exact camera fits original entire direct and historical geometry without rescaling, across representative widths',()=>{
 for(const [j,name]of ['direct','history'].entries())for(const aspect of [255/340,325/340,1.6,2.8]){
  const g=donors[j],cam=camera(name,'whole',aspect),b=new T.Box3().setFromObject(g.scene);for(const x of [b.min.x,b.max.x])for(const y of[b.min.y,b.max.y])for(const z of[b.min.z,b.max.z]){const p=point(x,y,z).project(cam);assert.ok(Math.abs(p.x)<.92&&Math.abs(p.y)<.92,name+' '+aspect+' '+p.toArray())}
 }
});
for(const mode of S.modes)for(const amount of S.amounts)test('Exact integer budget and four open masks '+mode+' / '+amount,()=>{
 for(const applied of [false,true]){
  const s={...S.initial(),mode,amount,applied},q=S.solve(s);assert.equal(q.cells.length,96);assert.equal(q.active,mode==='all'?92:46);assert.equal(q.proposed,92*amount);assert.equal(q.assigned+q.unassigned,q.proposed);assert.equal(q.covered,applied?q.active:0);assert.equal(q.open,4);assert.equal(q.cells.filter(c=>c.masked).every(c=>c.units===0&&!c.selected),true);assert.equal(q.rows.reduce((a,b)=>a+b.assigned,0),q.assigned);assert.equal(q.rows.reduce((a,b)=>a+b.masked,0),4);
  const graph=chartGeometry(q);assert.equal(graph.cells.length,96);assert.equal(graph.cells.filter(c=>c.kind==='masked').length,4);assert.equal(graph.bars[0].v,graph.bars[1].v+graph.bars[2].v);assert.ok(graph.cells.every(c=>c.x>=0&&c.y>=0&&c.x+c.w<=320&&c.y+c.h<=300));assert.equal(new Set(q.cells.map(c=>sceneCell(c.i,c.j).join())).size,96);
  assert.deepEqual(S.decodeBytes(new TextEncoder().encode(S.encode(s))),s);assert.equal(S.report(s).physical,false);assert.equal(S.report(s).calibrated,false)
 }
});
test('Strict canonical state rejects untrusted coercion and malformed portability',()=>{
 const s=S.initial();for(const patch of [{mode:['all']},{amount:'1'},{amount:0},{amount:NaN},{applied:1},{revision:-0},{revision:1.5},{schema:'other'},{equipment:'08-09'},{extra:1}])assert.throws(()=>S.validate({...s,...patch}));
 for(const raw of [' '+S.encode(s),S.encode(s)+'\n','{"schema":"bts.ultimusv.allocation-review.v1","schema":"bts.ultimusv.allocation-review.v1","equipment":"08-10","revision":0,"mode":"all","amount":1,"applied":false}'])assert.throws(()=>S.decode(raw));
 for(const b of [new Uint8Array([255]),new TextEncoder().encode('\ufeff'+S.encode(s)),new Uint8Array(2049)])assert.throws(()=>S.decodeBytes(b));
 assert.throws(()=>S.transition(s,'mode',['all']));assert.throws(()=>S.transition(s,'apply',1));assert.throws(()=>S.transition(s,'clear'));assert.throws(()=>S.transition(s,'reset',true));assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'apply'));
 const a=S.transition(s,'apply'),b=S.transition(a,'mode','right');assert.equal(a.revision,1);assert.equal(a.applied,true);assert.equal(b.applied,false);assert.equal(b.revision,2)
});
test('Detached desk camera fits board and physical key faces at narrow and desktop aspects',()=>{
 for(const [view,[p,t]]of Object.entries(deskViews))for(const aspect of [255/360,325/360,1.6,2.8]){const c=new T.PerspectiveCamera(deskFov(view,aspect),aspect,.01,8);c.position.set(...p);c.lookAt(...t);c.updateMatrixWorld(true);for(const x of [-.62,.62])for(const y of [0,.135])for(const z of [-.58,.52]){const q=point(x,y,z).project(c);assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1,view+' '+aspect+' '+q.toArray())}}
});

// Independently intersect actual indexed/nonindexed triangles in world
// coordinates. AABB overlap alone cannot prove any mounting contact.
function triangleSection(mesh,x,y){
 mesh.updateWorldMatrix(true,false);
 const a=mesh.geometry.attributes.position,idx=mesh.geometry.index,count=idx?.count??a.count,ray=new T.Ray(point(x,y,-1),point(0,0,1)),z=[];
 const v=new T.Vector3(),p=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 for(let i=0;i<count;i+=3){for(let j=0;j<3;j++)p[j].fromBufferAttribute(a,idx?idx.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);const r=ray.intersectTriangle(...p,false,v);if(r)z.push(v.z)}
 z.sort((a,b)=>a-b);return z.filter((v,i)=>i===0||Math.abs(v-z[i-1])>1e-8)
}
const sectionOverlap=(a,b)=>Math.min(a.at(-1),b.at(-1))-Math.max(a[0],b[0]);
test('Actual triangle section of every movable membrane cap and fixed seat is continuous to the fascia at both poses, with cap clearance',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners),face=d.group.getObjectByName('Front white fascia');
 for(const [id,cap]of d.keys){
  const label=cap.name.slice('Nominal key face '.length),seat=id==='74'?d.group.getObjectByName('Power rocker surround'):d.group.getObjectByName('Nominal membrane seat '+label),shell=cap.children[0];assert.ok(seat?.isMesh&&shell?.isMesh);assert.equal(o.owners.get(seat),id);assert.equal(o.owners.get(shell),id);
  for(const pressed of [null,id]){
   assert.ok(D.previewPose(n,d,true,pressed));
   for(const [dx,dy]of [[0,0],[-.001,-.0005],[.001,.0005]]){
    const x=cap.position.x+dx,y=cap.position.y+dy,fa=triangleSection(face,x,y),se=triangleSection(seat,x,y),ca=triangleSection(shell,x,y);
    assert.equal(fa.length,2,id+' fascia');assert.equal(se.length,2,id+' seat');assert.equal(ca.length,2,id+' cap');
    assert.ok(sectionOverlap(fa,se)>1e-5,id+' seat/fascia '+sectionOverlap(fa,se));assert.ok(sectionOverlap(se,ca)>1e-5,id+' seat/cap '+sectionOverlap(se,ca));
    assert.ok(ca[0]-fa[1]>1e-5,id+' moving cap collides with fascia '+(ca[0]-fa[1]));
   }
  }
 }
 D.previewPose(n,d,false,null);assert.equal(d.group.visible,false);
});
test('Actual triangles of seven rear and three front blind connector seat chains stay connected to the correct fascia',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners),front=d.group.getObjectByName('Front white fascia'),rear=d.group.getObjectByName('Rear metal fascia');
 const chains=[['26',rear,['AIR IN mounted hex flange','AIR IN collar','AIR IN blind recess','AIR IN closed core']],['56',rear,['EXHAUST mounted hex flange','EXHAUST collar','EXHAUST blind recess','EXHAUST closed core']],['72',rear,['Pedal connector vertical blind surround','Pedal connector closed face']],['76',rear,['RS-232 mounted metal flange','RS-232 D-shaped closed surround','RS-232 D-shaped blind inset']],['69',rear,['I/O mounted metal flange','I/O D-shaped closed surround','I/O D-shaped blind inset']],['20',rear,['Mains connector blind surround','Mains closed blank']],['rear-cap',rear,['Rear circular cap mounted body','Rear circular blind cap face']],['68',front,['Front serial mounted metal flange','Front serial D-shaped closed surround','Front serial D-shaped blind inset']],['67',front,['Front output collar','Front output capped center','Front output blind plug']],['esd',front,['Lower jack collar','Lower jack blind cap']]];
 for(const [id,face,names]of chains){const parts=names.map(name=>d.group.getObjectByName(name));assert.ok(parts.every(m=>m?.isMesh&&o.owners.get(m)===id));const {x,y}=parts[0].position;
  for(const [dx,dy]of [[0,0],[-.0005,-.0005],[.0005,.0005]]){
   const sections=[face,...parts].map(m=>triangleSection(m,x+dx,y+dy));assert.ok(sections.every(s=>s.length===2),id+' '+JSON.stringify(sections));
   for(let i=1;i<sections.length;i++)assert.ok(sectionOverlap(sections[i-1],sections[i])>1e-5,id+' '+names[i-1]+' '+sectionOverlap(sections[i-1],sections[i]));
  }
 }
 for(const [id,label,count]of [['68','Front serial',9],['76','RS-232',9],['69','I/O',15]]){const shell=d.group.getObjectByName(label+' D-shaped closed surround');assert.equal(shell.geometry.type,'ExtrudeGeometry');assert.equal(d.group.children.filter(o=>o.name.startsWith(label+' blind contact relief ')).length,count);assert.equal(o.owners.get(shell),id)}
});


test('Original pedal label travels rigidly with rocker only during optional preview and restores exact donor pose',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners),rocker=n.get(1),label=n.get(2);
 assert.equal(rocker.parent,label.parent);
 const original={p:label.position.toArray(),q:label.quaternion.toArray(),s:label.scale.toArray(),rq:rocker.quaternion.toArray()};
 function relative(){g.scene.updateMatrixWorld(true);return rocker.matrixWorld.clone().invert().multiply(label.matrixWorld).elements}
 const a=relative();assert.ok(D.previewPose(n,d,true,'0'));const b=relative();assert.notDeepEqual(label.position.toArray(),original.p);assert.notDeepEqual(label.quaternion.toArray(),original.q);// The immutable GLTF rocker quaternion length is 1.000000018565;
 // source float32 nonunit norm yields a measured 2.076e-9 rotation residual.
 assert.ok(b.every((v,i)=>Math.abs(v-a[i])<3e-9));
 assert.ok(D.previewPose(n,d,true,null));assert.deepEqual(label.position.toArray(),original.p);assert.deepEqual(label.quaternion.toArray(),original.q);assert.deepEqual(rocker.quaternion.toArray(),original.rq);
 assert.ok(D.previewPose(n,d,true,'0'));assert.ok(D.previewPose(n,d,false,null));assert.deepEqual(label.position.toArray(),original.p);assert.deepEqual(label.quaternion.toArray(),original.q);assert.deepEqual(label.scale.toArray(),original.s);assert.deepEqual(rocker.quaternion.toArray(),original.rq);
});

test('All three rear pedal blind relief discs and both mains screw heads physically intersect their own seated source parent',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners);
 for(const [id,relief,parent,count]of [['72','Pedal connector blind contact outline','Pedal connector closed face',3],['20','Mains captive fastener','Mains connector blind surround',2]]){
  const support=d.group.getObjectByName(parent),meshes=d.group.children.filter(m=>m.name===relief);assert.equal(meshes.length,count);assert.equal(o.owners.get(support),id);
  for(const m of meshes){assert.equal(o.owners.get(m),id);for(const [dx,dy]of [[0,0],[-.00025,0],[.00025,0],[0,-.00025],[0,.00025]]){
   const x=m.position.x+dx,y=m.position.y+dy,a=triangleSection(support,x,y),b=triangleSection(m,x,y);assert.equal(a.length,2);assert.equal(b.length,2);assert.ok(sectionOverlap(a,b)>.00005,relief+' attachment');assert.ok(b[0]<a[0],relief+' visible relief');
  }}
 }
});

test('Both triangular adjustment seats are entirely inset inside the matching nominal cap outline, at both poses',async()=>{
 const g=await parse('direct'),n=D.resolveNodes(g,'direct'),o=D.documentaryOwners(n,'direct'),d=D.addCoverDetails(g,o.owners);
 for(const id of ['22','23']){
  const row=D.facePlan.find(r=>r[0]===id),[_,label,,,pw,ph]=row,w=.225*pw/858,h=.095*ph/322,cap=d.keys.get(id),seat=d.group.getObjectByName('Nominal membrane seat '+label);
  const points=(id==='22'?[[-.5,-.46],[.5,-.46],[0,.5]]:[[-.5,.46],[0,-.5],[.5,.46]]).map(([x,y])=>[x*w,y*h]);
  for(const pose of [null,id]){
   assert.ok(D.previewPose(n,d,true,pose));seat.updateWorldMatrix(true,false);cap.updateWorldMatrix(true,false);assert.equal(seat.geometry.type,'ExtrudeGeometry');const a=seat.geometry.attributes.position;
   for(let i=0;i<a.count;i++){const q=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(seat.matrixWorld).applyMatrix4(cap.matrixWorld.clone().invert());for(let j=0;j<3;j++){const [x,y]=points[j],[xx,yy]=points[(j+1)%3],len=Math.hypot(xx-x,yy-y),dist=((xx-x)*(q.y-y)-(yy-y)*(q.x-x))/len;assert.ok(dist>.0003,id+' seat extends beyond cap or lacks margin: '+dist)}}
  }
 }
});
