import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three/three.module.js';
import {engine,empty,PINS} from '../public/equipment/03-01/current/state.mjs';
import {sha} from '../public/equipment/03-01/current/session.mjs';
import {loadRig,pose,applyPose,applyTransition,nodeAction,VIEWS} from '../public/equipment/03-01/current/rig.mjs';
import {makeExterior,firstVisibleHit,actuallyVisible,EXTERIOR_VIEWS,EXTERIOR_REV,PHOTO_EVIDENCE} from '../public/equipment/03-01/current/exterior.mjs';
const base=new URL('../public/equipment/03-01/',import.meta.url);
const model=await readFile(new URL('bjd-1800-witness.glb',base)),source=await readFile(new URL('solver.mjs',base));
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
assert.equal(await sha(model),PINS.modelSha256);assert.equal(await sha(source),PINS.solverSha256);
const solver=await import('data:text/javascript;base64,'+source.toString('base64')),e=engine(solver);
const cmd=(type,fields={})=>({type,...fields}),seq=(j,...xs)=>xs.reduce((r,x)=>e.append(r,typeof x==='string'?cmd(x):x),j),go=(...xs)=>seq(empty(),...xs),state=j=>e.replay(j);
const box=o=>new T.Box3().setFromObject(o),union=meshes=>meshes.reduce((b,m)=>b.union(box(m)),new T.Box3());
const cameraFor=v=>{const h=v.span,w=h*4/3,c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,30);c.position.fromArray(v.p);c.lookAt(new T.Vector3(...v.t));c.updateProjectionMatrix();c.updateMatrixWorld(true);return c};
const rayAt=(r,v,point)=>{const c=cameraFor(v),s=point.clone().project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(s.x,s.y),c);return firstVisibleHit(ray,r.root)};
const actionAt=(r,v,point)=>{const h=rayAt(r,v,point);return h?nodeAction(h.object,r.root):null};
async function setup(){const r=await loadRig(T,ab(model)),fx=makeExterior(T,r);applyPose(r,pose(r,state(empty())));return{r,fx}}
const digestMesh=async m=>Promise.all([sha(m.geometry.attributes.position.array),sha(m.geometry.attributes.normal.array),sha(m.geometry.index.array)]);
test('exact original mesh bytes/materials and named body remain reversible source comparator',async()=>{
 const r=await loadRig(T,ab(model));applyPose(r,pose(r,state(empty())));
 const old=r.nodes.flatMap(g=>g.children.filter(n=>n.isMesh)),snap=[];
 for(const m of old)snap.push({m,material:m.material,hash:await digestMesh(m),color:m.material.color.getHexString(),visible:m.visible,parent:m.parent});
 const originalBounds=union(old).min.toArray().concat(union(old).max.toArray()),body=r.witness;
 const fx=makeExterior(T,r);assert.equal(fx.mode,'source');assert.equal(r.hash,PINS.modelSha256);assert.equal(r.triangles,7484);assert.equal(r.nodes.length,14);
 assert.equal(fx.all.length,174);assert.equal(fx.summary().triangleCount,15660);
 for(const m of fx.all)assert.equal(actuallyVisible(m,r.root),false);
 assert.ok(old.every(m=>actuallyVisible(m,r.root)));
 fx.setMode('refined');assert.equal(fx.checks.length,11);assert.ok(fx.checks.every(c=>!c.node.visible));assert.ok(fx.all.every(m=>actuallyVisible(m,r.root)));
 assert.equal(r.witness,body);assert.equal(r.nodes.filter(n=>n.name==='witness').length,1);
 fx.setMode('source');assert.ok(fx.all.every(m=>!actuallyVisible(m,r.root)));assert.ok(old.every(m=>actuallyVisible(m,r.root)));
 for(const a of snap){assert.equal(a.m.parent,a.parent);assert.equal(a.m.visible,a.visible);assert.equal(a.m.material,a.material);assert.equal(a.m.material.color.getHexString(),a.color);assert.deepEqual(await digestMesh(a.m),a.hash)}
 assert.deepEqual(union(old).min.toArray().concat(union(old).max.toArray()),originalBounds);assert.throws(()=>fx.setMode('unknown'),/Unknown exterior mode/);
});
test('refined feature semantics are static, provenance and source bounds explicit; no duplicate rendered panels',async()=>{
 const {r,fx}=await setup();fx.setMode('refined');const a=fx.summary();assert.equal(a.revision,EXTERIOR_REV);
 assert.equal(a.features.length,14);assert.ok(a.features.every(f=>f.operation===false&&f.kind&&f.placement));assert.deepEqual(a.sourceLinks,{...PHOTO_EVIDENCE});assert.equal(a.operation,false);
 assert.equal(r.root.children.filter(n=>n.name==='witness').length,1);
 const staticParts=fx.all.filter(m=>m.parent===fx.fixed),mobileParts=fx.all.filter(m=>m.parent===fx.mobile);
 assert.ok(staticParts.length>120&&mobileParts.length>=10);
 for(const m of staticParts)assert.equal(nodeAction(m,r.root),null,m.name);
 for(const m of mobileParts)assert.equal(nodeAction(m,r.root),'cover',m.name);
 assert.ok(a.replacedSourcePrimitives.every(x=>x.visible===false));
 // Every cover trim lies inside the inherited closed original cover bounds;
 // only the bench's authored fixed flange/latch projects forward.
 const orig=union(fx.checks.filter(x=>x.parent==='display_cover').map(x=>x.node)),decor=union(mobileParts),tol=1e-7;
 assert.ok(orig.clone().expandByScalar(tol).containsBox(decor),[orig,decor]);
 assert.ok(Math.abs(a.authoredBounds[5]-.4055)<1e-7);
 assert.ok(Math.abs(r.bounds.max.z-.3715)<1e-7);
 assert.equal(fx.features.find(f=>f.id==='round-port').operation,false);
});
test('both source and refined first actual visible intersections preserve every original named control',async()=>{
 const {r,fx}=await setup();
 for(const mode of ['source','refined','source','refined']){
  fx.setMode(mode);applyPose(r,pose(r,state(empty())));
  assert.equal(actionAt(r,VIEWS.overview,r.cover.position.clone().add(new T.Vector3(0,.205,0))),'cover',mode);
  applyPose(r,pose(r,state(go('cover'))));
  for(const p of r.pockets)assert.equal(actionAt(r,VIEWS.carrier,p.position.clone().add(new T.Vector3(0,.003,0))),'pocket:'+p.name.slice(-1),mode+' '+p.name);
  assert.equal(actionAt(r,VIEWS.cradle,r.witness.position.clone().add(new T.Vector3(0,.002,0))),'transfer',mode+' parked');
  assert.equal(actionAt(r,VIEWS.optical,r.card.position.clone().add(new T.Vector3(0,.012,0))),'observe',mode+' optical');
  applyPose(r,pose(r,state(go('cover',cmd('pocket',{pocket:4}),'transfer'))));
  assert.equal(actionAt(r,VIEWS.carrier,r.witness.position.clone().add(new T.Vector3(0,.002,0))),'transfer',mode+' seated');
  assert.equal(r.witness.position.distanceTo(new T.Vector3(.34,.979,-.188)),0);
 }
});
test('static front and rack details are first-hit, never controls; cover boss is same source cover only',async()=>{
 const {r,fx}=await setup();fx.setMode('refined');
 for(const [k,v] of [['bay','cabinet'],['port','cabinet'],['latch','cabinet'],['monitor','module'],['boss','chamber'],['housing','overview']]){
  const t=fx.targets[k],p=t.node.localToWorld(t.point.clone()),hit=rayAt(r,EXTERIOR_VIEWS[v]??VIEWS[v],p);
  assert.ok(hit,k);assert.equal(hit.object.userData.btsExterior,true,k+' '+hit.object.name);
  assert.equal(nodeAction(hit.object,r.root),t.expectedAction,k+' '+hit.object.name);
 }
 fx.setMode('source');const t=fx.targets.monitor,hit=rayAt(r,EXTERIOR_VIEWS.module,t.node.localToWorld(t.point.clone()));
 assert.ok(hit);assert.equal(hit.object.userData.btsExterior,undefined);assert.equal(nodeAction(hit.object,r.root),null);
});
test('all six sampled same-body paths, return and recover preserve source cover envelope and avoid added fixed details',async()=>{
 const {r,fx}=await setup(),body=r.witness;fx.setMode('refined');
 const sourceCover=()=>union(fx.checks.filter(c=>c.parent==='display_cover').map(c=>c.node)),coverDetail=()=>union(fx.all.filter(m=>m.parent===fx.mobile));
 const staticBoxes=fx.all.filter(m=>m.parent===fx.fixed).map(box),tol=1e-7;
 function verify(label){
  const wb=box(body),orig=sourceCover(),newCover=coverDetail();
  assert.equal(r.witness,body);assert.ok(orig.clone().expandByScalar(tol).containsBox(newCover),label+' cover envelope');
  assert.ok(!wb.intersectsBox(newCover),label+' witness/new cover clearance');
  assert.ok(staticBoxes.every(b=>!wb.intersectsBox(b)),label+' witness/new fixed details clearance');
 }
 for(let pocket=1;pocket<=6;pocket++){
  let j=go('cover',...(pocket===1?[]:[cmd('pocket',{pocket})]));
  const a=pose(r,state(j));j=seq(j,'transfer');const b=pose(r,state(j));
  for(let i=0;i<=20;i++){applyTransition(r,a,b,i/20);verify('seat '+pocket+':'+i)}
  assert.ok(body.position.distanceTo(new T.Vector3(r.pockets[pocket-1].position.x,r.seatY,r.pockets[pocket-1].position.z))<1e-12);
  for(let i=0;i<=20;i++){applyTransition(r,b,a,i/20);verify('return '+pocket+':'+i)}
  assert.ok(body.position.distanceTo(r.park)<1e-12);
  const hold=seq(j,'hold'),final=seq(hold,'recover'),held=pose(r,state(hold)),end=pose(r,state(final)),mid={...held,body:end.body,seated:false};
  for(let i=0;i<=20;i++){applyTransition(r,held,mid,i/20);verify('recover return '+pocket+':'+i);assert.equal(r.cover.position.y,r.coverBase.y+.3)}
  for(let i=0;i<=20;i++){applyTransition(r,mid,end,i/20);verify('recover cover '+pocket+':'+i);assert.equal(body.position.distanceTo(r.park),0)}
 }
 // Largest virtual parked declaration still stays clear while cover closes.
 const closed=pose(r,state(go(cmd('configure',{sampleId:'oversized',diameterMm:120})))),open={...closed,cover:.3};
 for(let i=0;i<=20;i++){applyTransition(r,open,closed,i/20);verify('oversize park closure '+i)}
});
test('same exact metric camera frame, authored macro viewpoints and unchanged virtual optical result',async()=>{
 const {r,fx}=await setup();
 for(const v of ['front','rear','side','quarter']){const c=cameraFor(VIEWS[v]);assert.equal(c.top-c.bottom,1.90);assert.ok(Math.abs(c.right-c.left-1.90*4/3)<1e-12)}
 assert.equal(EXTERIOR_VIEWS.rack.span,1.45);assert.equal(EXTERIOR_VIEWS.module.span,.3375);assert.equal(EXTERIOR_VIEWS.cabinet.span,.85);assert.equal(EXTERIOR_VIEWS.chamber.span,.60);
 const j=go('cover',cmd('pocket',{pocket:4}),'transfer','observe',cmd('angle',{angleDeg:60}),'observe',cmd('angle',{angleDeg:0}),'observe'),raw=e.serialize(j);
 for(const mode of ['source','refined']){
  fx.setMode(mode);applyPose(r,pose(r,state(j)));
  for(const [i,n] of [[4,4],[6,7],[8,0]]){const rec=state({...j,events:j.events.slice(0,i)}).receipt;assert.equal(rec.original.lightShadow.shadowCells,n);for(const key of ['materialChanged','measurementPerformed','calibrated','toolOperated'])assert.equal(rec[key],false)}
  assert.equal(e.serialize(j),raw);assert.equal(r.witness.position.distanceTo(new T.Vector3(.34,.979,-.188)),0);
 }
});
