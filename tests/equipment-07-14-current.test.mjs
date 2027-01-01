import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as S from '../src/lib/equipment/07-14/archive-ledger.mjs';
import * as D from '../src/lib/equipment/07-14/documentary.mjs';
import {slotPosition,deskFov,deskViews,plaqueRasterSize,plaqueRegions,fitPlaqueLine} from '../src/lib/equipment/07-14/archive-rig.mjs';
import {pickFrontmost,createGesture} from '../src/lib/equipment/07-14/gesture.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=p=>readFileSync(new URL('../'+p,import.meta.url));
const direct=load('public/equipment/07-14/tsx60086a-documentary.glb'),history=load('public/simulations/crystal-palace/working-models/07-14.glb.gz');
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const raw=b=>JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
test('Exact immutable original direct and installed archive bytes and true raw source associations',async()=>{
 assert.equal(direct.length,48140);assert.equal(history.length,109503);
 assert.equal(sha(direct),'3a754049e2626c0988dd5311d7b12b099435def36e059f70d1c38ed3881876f3');
 assert.equal(sha(history),'f805cf5f8cb4e57a634219c911a4471a1917e1f5fcb8943c225c5a20df46a93b');
 for(const [asset,b,roster,n,triangleCount]of [['direct',direct,D.directNodes,46,3404],['history',gunzipSync(history),D.installedNodes,80,16205]]){
  const json=raw(b);assert.equal(json.nodes.length,n);assert.deepEqual(json.nodes.map(x=>x.name),roster);assert.equal(json.animations,undefined);
  const gltf=await parse(b),nodes=D.resolveNodes(gltf,asset);assert.equal(nodes.size,n);
  let triangles=0;gltf.scene.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});assert.equal(triangles,triangleCount);
  if(asset==='direct'){const owners=D.documentaryOwners(nodes);assert.equal(owners.size,2);assert.deepEqual([...owners.values()],['cycle','rotate']);for(const [o,a]of owners)assert.ok(o===nodes.get(a==='cycle'?44:45));}
  else assert.ok(json.nodes.every(x=>!x.extras?.action));
 }
});
test('Exactly one source action at first visible original hit; intervening passive geometry prevents delegation',async()=>{
 const gltf=await parse(direct);gltf.scene.updateMatrixWorld(true);const nodes=D.resolveNodes(gltf,'direct'),owners=D.documentaryOwners(nodes),ray=new T.Raycaster();
 for(const i of [44,45]){const p=new T.Box3().setFromObject(nodes.get(i)).getCenter(new T.Vector3());ray.set(new T.Vector3(p.x,p.y,3),new T.Vector3(0,0,-1));const hits=ray.intersectObject(gltf.scene,true);assert.equal(pickFrontmost(hits,owners),i===44?'cycle':'rotate');}
 const p=new T.Box3().setFromObject(nodes.get(26)).getCenter(new T.Vector3());ray.set(new T.Vector3(p.x,p.y,3),new T.Vector3(0,0,-1));assert.equal(pickFrontmost(ray.intersectObject(gltf.scene,true),owners),null);
 assert.equal(pickFrontmost([{object:{}},{object:nodes.get(44)}],owners),null);
});
test('All listed view plans contain their own declared extent at narrow and wide aspects without changing model',()=>{
 for(const [asset,views,bounds]of [['direct',D.directViews,D.directBounds],['history',D.historyViews,null]])for(const [name]of Object.entries(views))for(const aspect of [.35,.6,1,2.5]){
  const plan=D.viewPlan(asset,name,aspect),cam=new T.PerspectiveCamera(plan.fov,aspect,.002,15);cam.position.set(...plan.position);cam.lookAt(...plan.target);cam.updateMatrixWorld(true);
  const b=bounds?.[name]??D.historicalBounds;for(const x of [b[0][0],b[1][0]])for(const y of [b[0][1],b[1][1]])for(const z of [b[0][2],b[1][2]]){const p=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(p.x)<=.88000001&&Math.abs(p.y)<=.88000001,name)}
 }
 for(const v of [0,-1,NaN,Infinity])assert.equal(D.viewPlan('direct','whole',v),null);
 assert.equal(D.viewPlan('history','chart',1),null);
});
test('All 96 exact slot/card choices conserve identity, occupancy and four empty positions; only vacant destination moves',()=>{
 const start=S.initial(),base=S.encode(start);
 for(let i=0;i<8;i++)for(let j=0;j<12;j++){
  const s=S.transition(S.transition(start,'item',S.items[i].id),'slot',S.slots[j]),before=S.encode(s),r=S.solve(s);
  assert.deepEqual(r.counts,{declared:8,occupied:8,empty:4,slots:12});assert.equal(r.canMove,j>=8);
  if(j<8)assert.throws(()=>S.transition(s,'move'),/occupied/);
  else {const n=S.transition(s,'move'),q=S.solve(n);assert.equal(n.revision,3);assert.equal(n.locations[i],S.slots[j]);assert.equal(q.cells[j].item,S.items[i].id);assert.ok(q.empty.includes(S.slots[i]));for(let k=0;k<8;k++)if(k!==i)assert.equal(n.locations[k],s.locations[k]);assert.deepEqual(q.rows.map(({id,origin,category})=>({id,origin,category})),S.items);assert.equal(S.encode(S.decode(S.encode(n))),S.encode(n));}
  assert.equal(S.encode(s),before);
 }
 assert.equal(S.encode(start),base);
});
test('Repeated relocation uses actual current locations, rejects collision, preserves immutable parent and exact portable bytes',()=>{
 let s=S.transition(S.initial(),'move');assert.equal(s.locations[0],'S09');s=S.transition(s,'slot','S01');s=S.transition(s,'move');assert.deepEqual(s.locations,S.initial().locations);
 const bytes=new TextEncoder().encode(S.encode(s));assert.deepEqual(S.decodeBytes(bytes),s);
 assert.deepEqual(S.report(s).rows,S.solve(s).rows);assert.throws(()=>S.decode(JSON.stringify(S.report(s))));assert.equal(S.report(s).measured,false);assert.equal(S.report(s).prediction,false);assert.equal(S.report(s).calibrated,false);
});
test('Malformed schema, sparse or inherited members, collisions and invalid transport refuse',()=>{
 const s=S.initial(),sparse=s.locations.slice();delete sparse[2];
 for(const x of [{...s,locations:sparse},{...s,locations:['S01','S01',...s.locations.slice(2)]},{...s,locations:[...s.locations,'S11']},{...s,selected:'CARD-99'},{...s,destination:'real'},{...s,revision:NaN},{...s,revision:-1},{...s,extra:1},Object.create(s)])assert.throws(()=>S.validate(x));
 assert.throws(()=>S.transition({...s,revision:Number.MAX_SAFE_INTEGER},'move'));assert.throws(()=>S.transition(s,'move','extra'));assert.throws(()=>S.transition(s,'reset','extra'));assert.throws(()=>S.transition(s,'bad'));assert.throws(()=>S.decode(S.encode(s)+'\n'));assert.throws(()=>S.decodeBytes(new Uint8Array([255])));assert.throws(()=>S.decodeBytes(new TextEncoder().encode('\ufeff'+S.encode(s))));
});
test('Source archive tray positions unique and all authored envelope corners visible in both presets',()=>{
 const points=S.slots.map(slotPosition);assert.equal(new Set(points.map(p=>p.x+','+p.z)).size,12);
 for(const [name,[p,t]]of Object.entries(deskViews))for(const aspect of [.35,.6,1,2.5]){
  const cam=new T.PerspectiveCamera(deskFov(name,aspect),aspect,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld(true);
  for(const x of [-.53,.53])for(const y of [0,.17])for(const z of [-.48,.48]){const p=new T.Vector3(x,y,z).project(cam);assert.ok(Math.abs(p.x)<=.88000001&&Math.abs(p.y)<=.88000001)}
 }
 assert.equal(deskFov('overview',0),null);assert.throws(()=>slotPosition('Not a slot'));
});
test('Source 3D single gesture accepts only native held matching owner, rejects unheld touch, drag, stale camera, passive obstruction',()=>{
 const canvas={},fires=[];let pose=1;const g=createGesture(canvas,()=>({box:{x:0,y:0,width:100,height:100},pose}),(e,w)=>fires.push(w),()=>true);
 const e=(o={})=>({isTrusted:true,target:canvas,pointerId:1,pointerType:'touch',isPrimary:true,button:0,buttons:1,clientX:10,clientY:10,...o});
 g.down(e({buttons:0}));g.up(e({buttons:0}));assert.equal(fires.length,0);
 g.down(e());g.move(e({buttons:0}));g.up(e({buttons:0}));assert.equal(fires.length,0);
 g.down(e());g.move(e({clientX:20}));g.up(e({buttons:0}));assert.equal(fires.length,0);
 g.down(e());pose++;g.up(e({buttons:0}));assert.equal(fires.length,0);
 g.down(e());g.up(e({buttons:0,isTrusted:false}));assert.equal(fires.length,0);g.clear();
 g.down(e());g.up(e({buttons:0}));assert.equal(fires.length,1);
});

test('Aspect-exact per-face plaque raster and largest integer native ink fit, independent modeled metrics',()=>{
 const faces=[['title',.92,.056,['FICTIONAL DRY CARDS / NO SAMPLE'],[1884,115]],['slot',.105,.034,['S01'],[215,70]],['card',.162,.091,['CARD-01','CLASS K'],[332,186]],['move',.45,.070,['MOVE SELECTED CARD'],[922,143]]];
 const ctx={font:'',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:-.02*n,actualBoundingBoxRight:text.length*.57*n,actualBoundingBoxAscent:.73*n,actualBoundingBoxDescent:.04*n}}};
 for(const [id,w,d,lines,expected]of faces){
  const raster=plaqueRasterSize(w,d);assert.deepEqual(raster,expected,id);
  assert.ok(Math.abs(raster[0]/2048-w)<=.5/2048&&Math.abs(raster[1]/2048-d)<=.5/2048,id);
  const regions=plaqueRegions(...raster,lines.length);assert.equal(regions.length,lines.length);
  for(const [i,reg] of regions.entries()){
   const text=lines[i],fit=fitPlaqueLine(ctx,text,reg),m=ctx.measureText(text);
   assert.equal(ctx.textAlign,'left');assert.equal(ctx.textBaseline,'alphabetic');
   assert.ok(fit.inkWidth<=reg.width&&fit.inkHeight<=reg.height,id);
   assert.ok(Math.abs((fit.x-m.actualBoundingBoxLeft+fit.x+m.actualBoundingBoxRight)/2-(reg.x+reg.width/2))<1e-10,id);
   assert.ok(Math.abs((fit.y-m.actualBoundingBoxAscent+fit.y+m.actualBoundingBoxDescent)/2-(reg.y+reg.height/2))<1e-10,id);
   ctx.font='bold '+(fit.fontSize+1)+'px Twentieth Century';const next=ctx.measureText(text);
   assert.ok(next.actualBoundingBoxLeft+next.actualBoundingBoxRight>reg.width||next.actualBoundingBoxAscent+next.actualBoundingBoxDescent>reg.height,id);
  }
  if(regions.length===2)assert.ok(regions[0].y+regions[0].height<regions[1].y,id);
 }
 for(const values of [[0,.2],[.2,Infinity],[-.1,.2],[5,1]])assert.throws(()=>plaqueRasterSize(...values));
 assert.throws(()=>plaqueRegions(215,70,3));assert.throws(()=>fitPlaqueLine({measureText:()=>({})},'S01',{x:0,y:0,width:10,height:10}));
});
// Execute the actual rig body with Three geometry, not a simplified toy clone.
test('Actual archive geometry places all eight immutable labeled card meshes in their source slots, then moves exactly one to empty S12',()=>{
 const source=load('src/lib/equipment/07-14/archive-rig.mjs').toString('utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 const canvas={width:800,height:600,getBoundingClientRect:()=>({x:0,y:0,width:800,height:600})};let scene,cam,fire,actualAction=null,witness;
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>false}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,h){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(h*this.ratio)}setClearColor(){}render(s,c){scene=s;cam=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}dispose(){}}
 class Controls{constructor(c){this.cam=c;this.target=new T.Vector3()}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({font:'bold 42px Twentieth Century',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.58,actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.06}}},{get:(o,k)=>k in o?o[k]:()=>{}})})};
 const build=new Function('T','OrbitControls','slots','items','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',source+'\nreturn createRig')({...T,WebGLRenderer:Renderer},Controls,S.slots,S.items,S.targets,(_c,w,f)=>{witness=w;fire=f;return{clear(){},install(){},dispose(){}}},pickFrontmost,()=>()=>{},(c,_e,clear)=>({retire:clear,dispose(){c.dispose()}}),doc,{devicePixelRatio:1},class{observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const rig=build(canvas,(...args)=>actualAction=args,()=>true,()=>true),initial=S.initial();rig.update(initial,S.solve(initial));rig.setView('cards');
 const checkPlaque=(name,w,d)=>{const object=scene.getObjectByName(name),c=object.material.map.image;assert.deepEqual([c.width,c.height],plaqueRasterSize(w,d),name);assert.deepEqual([object.geometry.parameters.width,object.geometry.parameters.height],[w,d],name);assert.equal(object.material.toneMapped,false);return new T.Box3().setFromObject(object)};
 const title=checkPlaque('Tray identity',.92,.056),base=new T.Box3().setFromObject(scene.getObjectByName('Fictional dry archive base'));
 assert.ok(title.min.x>=base.min.x&&title.max.x<=base.max.x&&title.min.z>=base.min.z&&title.max.z<=base.max.z);
 for(const id of S.slots){checkPlaque('Slot identifier '+id,.105,.034);const rail=new T.Box3().setFromObject(scene.getObjectByName('Back rail '+id));assert.ok(title.max.z<rail.min.z)}
 for(const item of S.items)checkPlaque('Card identifier '+item.id,.162,.091);checkPlaque('Move key',.45,.070);
 const coords=()=>Object.fromEntries(S.items.map(r=>[r.id,scene.getObjectByName('Item_'+r.id).position.toArray()]));const original=coords();
 for(const [i,r]of S.items.entries()){const p=slotPosition(initial.locations[i]);assert.deepEqual(original[r.id],[p.x,.075,p.z-.018]);assert.ok(scene.getObjectByName('Card identifier '+r.id));}
 const move=S.transition(S.transition(initial,'slot','S12'),'move');rig.update(move,S.solve(move));const after=coords();for(const r of S.items){if(r.id==='CARD-01'){const p=slotPosition('S12');assert.deepEqual(after[r.id],[p.x,.075,p.z-.018])}else assert.deepEqual(after[r.id],original[r.id]);}
 function tap(object,target){const p=new T.Box3().setFromObject(scene.getObjectByName(object)).getCenter(new T.Vector3());const q=p.project(cam),w=witness();fire({clientX:(q.x+1)*w.box.width/2,clientY:(1-q.y)*w.box.height/2},w);assert.deepEqual(actualAction,target,object);actualAction=null}
 tap('Card identifier CARD-01',['item','CARD-01']);tap('Slot identifier S01',['slot','S01']);tap('Move key',['move']);
 rig.dispose();
});
