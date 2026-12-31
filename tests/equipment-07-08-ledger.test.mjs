import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {initial,validate,encode,decode,decodeBytes,transition,solve,report,fixtures,groups,targets} from '../src/lib/equipment/07-08/ledger.mjs';
import {createGesture,pickFrontmost} from '../src/lib/equipment/07-08/gesture.mjs';
import {parts,partById} from '../src/lib/equipment/07-08/documentary.mjs';
import * as T from 'three';
import {deskGeometry,deskViews,deskFov} from '../src/lib/equipment/07-08/ledger-rig.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const local=p=>readFileSync(new URL('../'+p,import.meta.url));
const glb=b=>{assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))};
test('Original 41-node closed exterior, detached plaque, historical installed and named labels remain exact',()=>{
 const raw=local('public/equipment/07-08/octo-documentary.glb'),g=glb(raw);
 assert.equal(raw.length,36728);assert.equal(sha(raw),'f8b04b844dc333dd214b829d130eeb381f0961256ca1871ad06a5aa37cdd95ad');
 assert.equal(g.nodes.length,41);assert.equal(g.meshes.length,15);assert.deepEqual(g.scenes[0].nodes,[0,34]);
 const tri=g.nodes.reduce((s,n)=>s+(n.mesh===undefined?0:g.meshes[n.mesh].primitives.reduce((u,p)=>u+g.accessors[p.indices].count/3,0)),0);assert.equal(tri,4236);
 assert.equal(g.nodes[0].name,'Outer_house');assert.equal(g.nodes[34].name,'Detached_geometry');
 assert.equal(parts.filter(p=>p.id.startsWith('cover-')).length,8);
 for(const p of parts)for(const name of p.nodes)assert.equal(g.nodes.filter(n=>n.name===name).length,1,name);
 assert.equal(partById('__proto__'),null);
 const h=gunzipSync(local('public/simulations/crystal-palace/working-models/07-08.glb.gz'));assert.equal(h.length,295888);assert.equal(sha(h),'bb076ea735bca446de85c5cdd3510026c6f0825f51e926b6f2694ff12b6708ed');assert.equal(glb(h).nodes.length,39);
});
test('Complete fixture preserves reported labels and explicit unclassified entries without missing records',()=>{
 const f=solve(initial()).summary;assert.equal(f.declared,32);assert.equal(f.recorded,32);assert.equal(f.missing,0);assert.ok(f.unclassified>0);assert.equal(f.A+f.B+f.unclassified,32);assert.equal(f.bounds.A[0],f.A);assert.equal(f.bounds.A[1],f.A+f.unclassified);
});
test('Incomplete fictional fixture distinguishes absent records and explicit unclassified labels',()=>{
 const r=solve(transition(initial(),'fixture','gaps')),f=r.summary;assert.equal(f.declared,32);assert.equal(f.recorded,19);assert.equal(f.missing,13);assert.equal(f.unclassified,4);assert.equal(f.unresolved,17);
 assert.equal(f.A+f.B+f.unclassified+f.missing,f.declared);assert.equal(f.records.length,19);assert.equal(new Set(f.records.map(x=>x.id)).size,19);
 assert.equal(r.byGroup[4].declared,4);assert.equal(r.byGroup[4].records.length,0);assert.equal(r.byGroup[4].missing,4);
});
test('No source records never fabricates zero declared or a measured prediction',()=>{
 const r=solve(transition(initial(),'fixture','none'));assert.equal(r.summary.declared,32);assert.equal(r.summary.recorded,0);assert.equal(r.summary.unclassified,0);assert.equal(r.summary.missing,32);assert.deepEqual(r.summary.bounds,{A:[0,32],B:[0,32]});assert.equal(r.measured,false);assert.equal(r.prediction,false);assert.equal(r.calibrated,false);
});
test('All fixed fixtures and group scopes conserve source records and group records',()=>{
 for(const id of Object.keys(fixtures))for(const group of ['all',...groups])for(const view of ['reported','bounds']){
  const n=transition(transition(transition(initial(),'fixture',id),'group',group),'view',view),r=solve(n),f=r.summary;
  assert.equal(f.A+f.B+f.unclassified+f.missing,f.declared);assert.equal(f.recorded,f.records.length);assert.equal(f.A+f.B+f.unclassified,f.recorded);
  for(const k of ['A','B'])assert.deepEqual(f.bounds[k],[f[k],f[k]+f.unclassified+f.missing]);
  assert.ok(f.records.every(x=>x.source==='fictional reported label'));assert.equal(f.declared,group==='all'?32:4);assert.ok(r.parentId.startsWith('FICTIONAL-'));
  assert.equal(r.byGroup.reduce((sum,g)=>sum+g.declared,0),r.all.declared);assert.ok(Object.isFrozen(fixtures[id])&&Object.isFrozen(fixtures[id].groups)&&Object.isFrozen(fixtures[id].groups[0].records));
 }
});
test('Strict canonical state, revision, reset and no unknown/counterfeit input',()=>{
 const n=transition(transition(initial(),'fixture','gaps'),'group','H');assert.equal(n.revision,2);assert.deepEqual(decode(encode(n)),n);assert.deepEqual(decodeBytes(new TextEncoder().encode(encode(n))),n);
 assert.equal(transition(n,'reset').revision,3);assert.equal(transition(n,'reset').fixture,'complete');
 for(const bad of [' '+encode(n),encode(n)+'\n','\ufeff'+encode(n),encode(n).replace('"revision":2','"revision":2,"revision":2'),JSON.stringify({...n,extra:0}),JSON.stringify({revision:n.revision,...n})])assert.throws(()=>decode(bad));
 for(const [a,b]of [['fixture','__proto__'],['fixture',['gaps']],['group','I'],['view','physical'],['temperature',32],['unknown',0]])assert.throws(()=>transition(n,a,b));
 for(const bad of [null,[],{...n,revision:-1},{...n,revision:1.1},{...n,revision:NaN},{...n,equipment:'07-09'},{...n,view:'bad'}])assert.throws(()=>validate(bad));
 assert.throws(()=>transition({...n,revision:Number.MAX_SAFE_INTEGER},'reset'));
 assert.throws(()=>decodeBytes(new Uint8Array([0xff])));assert.throws(()=>decodeBytes(new Uint8Array(2049)));
});
test('Fictional report preserves parent record IDs, exact counts and arithmetic bounds, and is not an importable state',()=>{
 const n=transition(transition(initial(),'fixture','gaps'),'group','A'),p=report(n),r=solve(n);
 assert.equal(p.parentId,'FICTIONAL-GAPS');assert.equal(p.revision,n.revision);assert.deepEqual(p.reported,r.summary);
 assert.deepEqual(p.all,r.all);assert.deepEqual(p.byGroup,r.byGroup);assert.equal(p.reported.records.length,3);
 assert.equal(p.reported.missing,1);assert.equal(p.reported.unclassified,1);assert.equal(p.measured,false);assert.equal(p.prediction,false);
 assert.throws(()=>decode(JSON.stringify(p)));assert.deepEqual(decode(encode(n)),n);
});
test('Detached authored desk layout and each action target bound to exact typed state',()=>{
 assert.equal(deskGeometry.groups.length,8);assert.equal(Object.keys(targets).length,14);
 for(const g of deskGeometry.groups){assert.ok(Math.abs(g.x)+.098<deskGeometry.width/2);assert.ok(Math.abs(g.z)+.077<deskGeometry.depth/2);assert.deepEqual(targets['Ledger_group_'+g.id],['group',g.id])}
 for(const a of deskGeometry.groups)for(const b of deskGeometry.groups)if(a!==b)assert.ok(Math.abs(a.x-b.x)>.196||Math.abs(a.z-b.z)>.154);
 for(const a of Object.values(targets))assert.doesNotThrow(()=>transition(initial(),...a));
 const passive={},owned={};const owners=new Map([[owned,['group','A']]]);assert.equal(pickFrontmost([{object:passive},{object:owned}],owners),null);assert.deepEqual(pickFrontmost([{object:owned}],owners),['group','A']);
});
function harness(){
 const canvas={},other={},v={box:{x:10,y:20,width:200,height:100},camera:[0],projection:[1],backing:[200,100],zoom:1};let actions=0,on=true;
 const g=createGesture(canvas,()=>structuredClone(v),()=>actions++,()=>on);
 const ev=(type,extra={})=>({type,isTrusted:true,target:canvas,isPrimary:true,pointerType:'mouse',pointerId:1,button:0,buttons:type==='pointerup'?0:1,clientX:80,clientY:60,...extra});
 return {g,ev,canvas,other,v,actions:()=>actions,disable:()=>on=false};
}
test('Desktop mouse, pen and touch primary exact source gesture',()=>{
 for(const pointerType of ['mouse','pen','touch']){const h=harness();h.g.down(h.ev('pointerdown',{pointerType}));h.g.up(h.ev('pointerup',{pointerType}));assert.equal(h.actions(),1)}
});
test('Pending source gesture cancellation: motion, foreign, unheld, mismatched camera, primary and synthetic',()=>{
 const cases=[
 h=>h.g.move(h.ev('pointermove',{clientX:86})),
 h=>h.g.move(h.ev('pointermove',{buttons:0})),
 h=>h.g.move(h.ev('pointermove',{target:h.other})),
 h=>h.g.guard(h.ev('pointercancel',{target:h.other})),
 h=>h.g.guard(h.ev('pointerdown',{pointerId:2})),
 h=>h.g.wheel(h.ev('wheel')),
 h=>h.v.camera[0]=2,
 h=>h.v.box.x=14,
 h=>h.v.revision=1,
 h=>h.disable(),
 h=>h.g.clear()
 ];
 for(const cancel of cases){const h=harness();h.g.down(h.ev('pointerdown'));cancel(h);h.g.up(h.ev('pointerup'));assert.equal(h.actions(),0)}
 for(const bad of [{isTrusted:false},{isPrimary:false},{button:1},{buttons:0},{target:{}},{clientX:500},{clientY:NaN},{pointerType:'other'}]){const h=harness();h.g.down(h.ev('pointerdown',bad));h.g.up(h.ev('pointerup'));assert.equal(h.actions(),0)}
 const h=harness();h.g.down(h.ev('pointerdown'));h.g.up(h.ev('pointerup',{isTrusted:false}));assert.equal(h.actions(),0);h.g.up(h.ev('pointerup'));assert.equal(h.actions(),1);
});
test('Genuine window blur or hidden Document clears, descendant blur and synthetic do not',()=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document;globalThis.window={};globalThis.document={hidden:false};
 try{
  const h=harness();h.g.down(h.ev('pointerdown'));h.g.blur({isTrusted:true,target:{}});h.g.blur({isTrusted:false,target:window});h.g.up(h.ev('pointerup'));assert.equal(h.actions(),1);
  h.g.down(h.ev('pointerdown'));h.g.blur({isTrusted:true,target:window});h.g.up(h.ev('pointerup'));assert.equal(h.actions(),1);
  h.g.down(h.ev('pointerdown'));document.hidden=true;h.g.visibility({isTrusted:true,target:document});h.g.up(h.ev('pointerup'));assert.equal(h.actions(),1);
 }finally{if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument}
});
test('Source formatting scoped and no real operational controls',()=>{
 const s=local('src/components/equipment/OctoRecordDesk.astro').toString(),a=local('src/pages/simulations/equipment/07-08/simulator.astro').toString();
 assert.ok(s.includes('grid-template-columns:minmax(0,1fr)'));assert.ok(s.includes('No measured specimen'));
 assert.ok(a.includes('<OctoRecordDesk/>'));assert.ok(a.includes(':global(body.equipment-instrument:has(article#octo0708) .hero h1.pageTitle){overflow-wrap:anywhere'));
 assert.doesNotMatch(s,/overflow(?:-x)?\s*:\s*(?:hidden|clip)\b/);
});

test('Preset all-corner conservative desk frame at classic/narrow and desktop sizes',()=>{
 for(const width of [227.4,242.4,312.4,327.4,600])for(const view of ['overview','records']){
  const aspect=width/300,fov=deskFov(view,aspect),[p,t]=deskViews[view];
  const cam=new T.PerspectiveCamera(fov,aspect,.01,8);
  cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
  assert.ok(Number.isFinite(fov)&&fov>=42&&fov<100);
  // Slab and every source key corner are contained by this envelope.
  for(const x of [-.49,.49])for(const y of [0,.089])for(const z of [-.35,.35]){
   const q=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(q.x)<=.900000000001&&Math.abs(q.y)<=.900000000001,view+' '+width);assert.ok(q.z>=-1&&q.z<=1)
  }
  const centers=[...deskGeometry.groups.map(g=>[g.x,.061,g.z]),...[-.3,0,.3].flatMap(x=>[[x,.062,-.217],[x,.062,.266]])];
  assert.equal(centers.length,14);for(const center of centers){const q=new T.Vector3(...center).project(cam);assert.ok(Math.abs(q.x)<.9&&Math.abs(q.y)<.9)}
 }
 assert.equal(deskFov('overview',2),42);assert.equal(deskFov('records',2),42);
 assert.equal(deskFov('overview',0),null);assert.equal(deskFov('records',NaN),null);
});
