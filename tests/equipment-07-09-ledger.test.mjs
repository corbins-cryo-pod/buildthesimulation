import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as L from '../src/lib/equipment/07-09/ledger.mjs';
import {parts,partById,poses,fitFov,sourceNodeNames,resolveSourceNodes} from '../src/lib/equipment/07-09/documentary.mjs';
import {deskGeometry,deskViews,deskFov} from '../src/lib/equipment/07-09/ledger-rig.mjs';
import {createGesture,pickFrontmost} from '../src/lib/equipment/07-09/gesture.mjs';
import * as D from '../public/equipment/07-09/solver.mjs';
const raw=p=>readFileSync(new URL('../'+p,import.meta.url)),json=p=>JSON.parse(raw(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const direct=raw('public/equipment/07-09/lonza-core-x.glb'),historical=gunzipSync(raw('public/simulations/crystal-palace/working-models/07-09.glb.gz'));
const gltf=b=>JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
const counts=b=>{const g=gltf(b);return [g.nodes.length,g.meshes.length,g.nodes.reduce((sum,n)=>sum+(n.mesh===undefined?0:g.meshes[n.mesh].primitives.reduce((k,p)=>k+g.accessors[p.indices].count/3,0)),0)]};
test('Original metric and installed documentary captures remain exact; original source identifiers resolve',()=>{
 assert.equal(direct.length,204544);assert.equal(sha(direct),'f899607de22fe86eb9b73c21ec4e3f457c25a2f1c87061541d68e99b41a078c5');assert.deepEqual(counts(direct),[22,17,3213]);
 assert.equal(historical.length,251772);assert.equal(sha(historical),'24dac7b12245d9d69f3e87c8fd5d7adf38bf939224f0ea685ee0ebb3e967a6fd');assert.deepEqual(counts(historical),[31,31,3707]);
 const names=gltf(direct).nodes.map(n=>n.name);for(const p of parts){assert.equal(partById(p.id),p);for(const n of p.nodes)assert.equal(names.filter(x=>x===n).length,1)}
 assert.equal(partById('unknown'),null);const m=json('public/equipment/07-09/interaction.json');assert.deepEqual(m.ports,[]);assert.deepEqual(m.actions.map(a=>[a.node,a.action,a.mode]),[['detached_outline_panel','next','read-only']]);
});
test('Original fixed drawing archive remains unchanged and missing base stays unknown',()=>{
 const f=D.validate(json('public/equipment/07-09/drawing-archive.json')),a=D.info(f,D.initial()),b=D.info(f,D.act(f,D.initial(),'next').state);
 assert.deepEqual(a.results,{widthMm:70,upperHeightMm:25,lowerHeightMm:15,totalHeightMm:40,heightCoverage:'both exterior edges visible'});
 assert.deepEqual(b.results,{widthMm:70,upperHeightMm:25,lowerHeightMm:null,totalHeightMm:null,heightCoverage:'unknown: base clipped'});assert.deepEqual([a,b],json('public/equipment/07-09/example-review.json'));assert.equal(D.act(f,D.initial(),'foreign').ok,false);
 assert.ok(json('public/equipment/07-09/verification.json').rows.every(r=>r.pass));
});
test('Exactly six immutable fictional condition/item/record keys, one null, no fabricated outcome',()=>{
 assert.equal(L.records.length,6);assert.ok(Object.isFrozen(L.records)&&L.records.every(Object.isFrozen));
 for(const k of ['recordId','conditionId','fictionalItemId'])assert.equal(new Set(L.records.map(r=>r[k])).size,6);
 assert.deepEqual(L.records.filter(r=>r.observation===null).map(r=>r.conditionId),['C04']);const r=L.solve(L.initial());assert.deepEqual(r.counts,{declared:6,reported:5,unknown:1});assert.equal(r.comparison,null);assert.equal(r.pair[1].observation,null);
 assert.equal(r.measured,false);assert.equal(r.prediction,false);assert.equal(r.calibrated,false);
});
test('Every distinct ordered pair preserves supplied provenance; nominal equality never ranks',()=>{
 let n=0;for(const left of L.conditions)for(const right of L.conditions){if(left===right)continue;for(const focus of ['left','right'])for(const view of ['labels','provenance']){
  const s={...L.initial(),left,right,focus,view},q=L.solve(s);assert.equal(q.pair[0],L.records.find(r=>r.conditionId===left));assert.equal(q.pair[1],L.records.find(r=>r.conditionId===right));
  assert.equal(q.comparison,q.pair.some(r=>r.observation===null)?null:q.pair[0].observation===q.pair[1].observation?'Same supplied label':'Different supplied labels');n++;
 }}assert.equal(n,120);
});
test('Typed selection into active slot auto-swaps distinct existing pair; explicit swap/reset exact revision',()=>{
 let s=L.initial();s=L.transition(s,'condition','C04');assert.deepEqual([s.left,s.right,s.revision],['C04','C01',1]);
 s=L.transition(s,'focus','right');s=L.transition(s,'condition','C02');s=L.transition(s,'view','provenance');s=L.transition(s,'swap');assert.deepEqual([s.left,s.right,s.focus,s.view,s.revision],['C02','C04','right','provenance',5]);assert.deepEqual(L.transition(s,'reset'),{...L.initial(),revision:6});
 for(const [k,v] of [['condition','__proto__'],['focus',['left']],['view','bad'],['condition',['C01']],['swap','unexpected'],['reset',1],['foreign',null]])assert.throws(()=>L.transition(s,k,v));
 assert.throws(()=>L.transition({...s,revision:Number.MAX_SAFE_INTEGER},'swap'));
});
test('Strict exact canonical state and native file bytes refuse domain/type/order/encoding changes',()=>{
 const s=L.initial(),r=L.encode(s);assert.deepEqual(L.decode(r),s);assert.deepEqual(L.decodeBytes(new TextEncoder().encode(r)),s);
 for(const bad of [{...s,left:'toString'},{...s,right:s.left},{...s,left:['C01']},{...s,focus:['left']},{...s,view:['labels']},{...s,revision:-1},{...s,revision:1.5},{...s,revision:Infinity},{...s,equipment:'other'},{...s,more:1}])assert.throws(()=>L.encode(bad));
 for(const bad of [r+' ',r.replace('"revision":0','"revision":0,"revision":0'),JSON.stringify({equipment:s.equipment,...s}),JSON.stringify({...s,revision:1e20})])assert.throws(()=>L.decode(bad));
 for(const b of [new Uint8Array([255]),new Uint8Array(2049),new TextEncoder().encode('\ufeff'+r)])assert.throws(()=>L.decodeBytes(b));
});
test('Report retains exact item/condition/source observation, null and nonimportable schema',()=>{
 const q=L.report(L.initial());assert.equal(q.parentId,L.parentId);assert.equal(q.right.observation,null);assert.equal(q.right.fictionalItemId,'ITEM-04');assert.equal(q.comparison,null);assert.equal(q.left.observation,'Label K');assert.deepEqual(q.records,L.records);assert.throws(()=>L.decode(JSON.stringify(q)));assert.equal(q.measured,false);assert.equal(q.prediction,false);assert.equal(q.calibrated,false);
});
test('Only authored record card and selector keys map to exact typed opaque state',()=>{
 assert.equal(deskGeometry.cards.length,6);assert.equal(Object.keys(L.targets).length,11);
 for(const c of deskGeometry.cards){assert.deepEqual(L.targets['Record_'+c.id],['condition',c.id]);assert.ok(Math.abs(c.x)+.119<.49&&Math.abs(c.z)+.087<.35)}
 for(const k of Object.keys(L.targets)){const s=L.transition(L.initial(),...L.targets[k]);assert.equal(s.revision,1);assert.notEqual(s.left,s.right)}
 assert.equal(L.targets['x_sealed_drawer_outline'],undefined);assert.equal(L.targets['core_static_blank_display'],undefined);
});
test('Exact r182 adaptive detached tray preset fits full source bounding envelope at actual narrow and wide CSS widths',()=>{
 for(const width of [225,242,312,327,600])for(const [id,[p,t]] of Object.entries(deskViews)){
  const f=deskFov(id,width/300),cam=new T.PerspectiveCamera(f,width/300,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
  for(const x of [-.49,.49])for(const y of [0,.089])for(const z of [-.35,.35]){const v=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(v.x)<=.900000001&&Math.abs(v.y)<=.900000001)}
  if(width===600)assert.equal(f,42);
 }assert.equal(deskFov('unknown',1),null);assert.equal(deskFov('overview',0),null);
});
const model=async()=>{const a=await new GLTFLoader().parseAsync(direct.buffer.slice(direct.byteOffset,direct.byteOffset+direct.byteLength),'');a.scene.updateMatrixWorld(true);return a};
test('Actual pinned GLTFLoader sanitized object names bind exact source parser index and raw name',async()=>{const a=await model(),get=resolveSourceNodes(a);assert.equal(get('Core black frame').name,'Core_black_frame');for(const [i,n]of sourceNodeNames.entries()){const o=get(n);assert.equal(a.parser.associations.get(o).nodes,i);assert.equal(o.userData.name,n)}const o=get('Core black frame');o.userData.name='forged';assert.throws(()=>resolveSourceNodes(a),/association mismatch/);o.userData.name='Core black frame';a.parser.associations.set(o,{nodes:6});assert.throws(()=>resolveSourceNodes(a),/association mismatch/)});
test('Exact documentary GLB closed group and drawing preset fit original source bounds across actual narrow and desktop CSS aspects',async()=>{
 const a=await model(),get=resolveSourceNodes(a),box=n=>new T.Box3().setFromObject(get(n)),bounds={bts_bench_anchor:box('bts_bench_anchor'),stack:box('lonza_core_closed_module').union(box('lonza_x_closed_module')),detached_outline_exhibit:box('detached_outline_exhibit')};
 for(const width of [225,242,312,327,600])for(const [id,pose]of Object.entries(poses)){
  const b=bounds[pose[2]],f=fitFov(pose,b,width/320),c=new T.PerspectiveCamera(f,width/320,.016,15);c.position.fromArray(pose[0]);c.lookAt(new T.Vector3(...pose[1]));c.updateMatrixWorld();
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new T.Vector3(x,y,z).project(c);assert.ok(Math.abs(v.x)<=.850000001&&Math.abs(v.y)<=.850000001,id+' '+width)}
 }
});
test('Actual original model ray sees only detached drawing ownership, not machine surface imperatively',async()=>{
 const a=await model(),m=a.scene,get=resolveSourceNodes(a),panel=get('detached_outline_panel'),drawer=get('x_sealed_drawer_outline'),owners=new Map([[panel,'next']]),ray=new T.Raycaster();
 for(const [mesh,action] of [[panel,'next'],[drawer,null]]){
  const c=new T.Box3().setFromObject(mesh).getCenter(new T.Vector3());ray.set(new T.Vector3(c.x,c.y,c.z+1),new T.Vector3(0,0,-1));const hits=ray.intersectObject(m,true);assert.ok(hits.length);assert.equal(pickFrontmost(hits,owners),action);
 }
 assert.equal(pickFrontmost([{object:drawer},{object:panel}],owners),null);
});
function gestureHarness(){
 const canvas={},other={},v={box:{x:10,y:20,width:200,height:100},camera:[0],projection:[1],backing:[200,100],zoom:1,revision:0};let actions=0,on=true;
 const g=createGesture(canvas,()=>v,()=>actions++,()=>on),event=(patch={})=>({isTrusted:true,target:canvas,isPrimary:true,pointerId:1,pointerType:'mouse',button:0,buttons:1,clientX:50,clientY:50,...patch});
 return {g,canvas,other,v,event,count:()=>actions,disable:()=>on=false};
}
test('Trusted paired desktop mouse, pen and touch only; view and revision changes retire source gesture',()=>{
 for(const type of ['mouse','pen','touch']){const h=gestureHarness();h.g.down(h.event({pointerType:type}));h.g.up(h.event({pointerType:type,buttons:0}));assert.equal(h.count(),1)}
 for(const mutate of [h=>h.g.move(h.event({clientX:60})),h=>h.g.move(h.event({buttons:0})),h=>h.g.guard(h.event({type:'pointerdown',pointerId:2})),h=>h.g.guard(h.event({type:'pointercancel'})),h=>h.g.wheel(h.event()),h=>h.v.revision++,h=>h.v.projection[0]++,h=>h.disable()]){
  const h=gestureHarness();h.g.down(h.event());mutate(h);h.g.up(h.event({buttons:0}));assert.equal(h.count(),0)
 }
 const h=gestureHarness();h.g.down(h.event({isTrusted:false}));h.g.up(h.event({buttons:0}));assert.equal(h.count(),0);
});
test('Separate documentary and fictional comparison presentation retains source disclosure and no operational form',()=>{
 const page=raw('src/pages/simulations/equipment/07-09/simulator.astro').toString(),desk=raw('src/components/equipment/LonzaRecordDesk.astro').toString();
 assert.match(page,/Closed Core and X/);assert.match(page,/base stays unknown|total height stays unknown/);assert.match(desk,/one unknown observation/i);assert.match(desk,/No device program, material, sample, setup or operating procedure/);assert.match(desk,/Export fictional report/);
 assert.doesNotMatch(desk,/<input[^>]+type="number"/);assert.doesNotMatch(page,/<input[^>]+type="number"/);
});
