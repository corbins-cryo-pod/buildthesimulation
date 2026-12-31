import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as S from '../src/lib/equipment/07-10/point-ledger.mjs';
import {createGesture,pickFrontmost} from '../src/lib/equipment/07-10/point-gesture.mjs';
import {directNodes,installedNodes,directParts,installedParts,directViews,historyViews,directBounds,historicalBounds,viewPlan,resolveNodes,documentaryOwners} from '../src/lib/equipment/07-10/documentary.mjs';
import {xMap,zMap,deskFov,deskViews} from '../src/lib/equipment/07-10/point-rig.mjs';
import {plotX,plotY,drawPlot} from '../src/lib/equipment/07-10/point-chart.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const path=p=>new URL('../'+p,import.meta.url);
const direct=readFileSync(path('public/equipment/07-10/bd-facsaria-ii.glb')),gzip=readFileSync(path('public/simulations/crystal-palace/working-models/07-10.glb.gz')),historical=gunzipSync(gzip);
const parse=async b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const roster=b=>JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,[a,b].join(' vs '));
test('Exact original and installed documentary bytes, native metric frame and independent source node ownership',async()=>{
 assert.equal(direct.length,103416);assert.equal(hash(direct),'602625c0aca389c5b3c2885f23b9b727ddca5123647f8e0b37341758511fc61c');
 assert.equal(gzip.length,93626);assert.equal(hash(gzip),'03baf425e1620ce381f630a43f1380dd64b3fc5d75e0cad4ba5cdb00c183965b');
 assert.equal(historical.length,902760);assert.equal(hash(historical),'7d61ad11cf23d879aedccfa8a370fc3493d03bba0a10e943e70ebb83d51107bc');
 for(const [kind,b,expected,count]of [['direct',direct,directNodes,1580],['history',historical,installedNodes,13067]]){
  const j=roster(b);assert.deepEqual(j.nodes.map(n=>n.name),expected);
  assert.equal(j.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+j.accessors[p.indices??p.attributes.POSITION].count/3,0),count);
  const gltf=await parse(b),nodes=resolveNodes(gltf,kind);assert.equal(nodes.size,expected.length);
  const box=new T.Box3().setFromObject(gltf.scene),want=kind==='direct'?directBounds.bench:historicalBounds;
  box.min.toArray().forEach((v,i)=>near(v,want[0][i]));box.max.toArray().forEach((v,i)=>near(v,want[1][i]));
  if(kind==='direct'){
   const owners=documentaryOwners(nodes);assert.equal(owners.size,8);assert.deepEqual([...new Set(owners.values())],['view','select:AB','select:BC','select:CA']);
   for(const i of [0,1,2,3,4])nodes.get(i).traverse(o=>assert.equal(owners.has(o),false));
   for(const p of directParts)assert.ok(directNodes.includes(p.id));
  }else{
   assert.throws(()=>documentaryOwners(nodes));assert.ok(j.nodes.every(n=>!n.extras?.action));for(const p of installedParts)assert.ok(nodes.has(p.index));
  }
 }
});
test('Original camera framing covers exact selected model geometry across narrow and wide actual projection',()=>{
 for(const [kind,views]of [['direct',directViews],['history',historyViews]])for(const name of Object.keys(views))for(const aspect of [.25,.55,.8,1,1.4,2.2]){
  const p=viewPlan(kind,name,aspect);assert.ok(p&&p.fov>=35&&p.fov<180);
  const camera=new T.PerspectiveCamera(p.fov,aspect,.006,15);camera.position.set(...p.position);camera.lookAt(...p.target);camera.updateMatrixWorld();
  const b=kind==='direct'?directBounds[name]:historicalBounds;
  for(const x of [b[0][0],b[1][0]])for(const y of [b[0][1],b[1][1]])for(const z of [b[0][2],b[1][2]]){
   const q=new T.Vector3(x,y,z).project(camera);assert.ok(Math.abs(q.x)<=.88000000001&&Math.abs(q.y)<=.88000000001);
  }
 }assert.equal(viewPlan('history','desk',1),null);assert.equal(viewPlan('direct','bench',0),null);assert.equal(viewPlan('direct','desk',1.4).fov,35);assert.ok(viewPlan('direct','desk',.5).fov>35);
});
const fixed=[[0,0],[0,6],[1,2],[2,4],[2,8],[3,3],[3,8],[4,5],[4,8],[5,2],[5,5],[5,8],[6,3],[6,6],[6,6],[7,4],[7,9],[8,2],[8,5],[8,8],[9,6],[10,3],[10,10],[12,12]];
const independentRegions={W:[0,6,2,8],E:[6,12,2,8],C:[3,9,3,9],N:[2,10,6,12],S:[2,10,0,6]};
const lattice=Object.fromEntries(Object.entries(independentRegions).map(([id,[x0,x1,y0,y1]])=>[id,new Set(Array.from({length:(x1-x0+1)*(y1-y0+1)},(_,i)=>(x0+i%(x1-x0+1))+','+(y0+Math.floor(i/(x1-x0+1)))))]));
const pid=i=>'P'+String(i+1).padStart(2,'0');
test('Independent exhaustive lattice membership, closed boundaries and conservation for every configuration',()=>{
 assert.deepEqual(S.points.map(p=>[p.x,p.y]),fixed);
 let cases=0;
 for(const a of Object.keys(lattice))for(const b of Object.keys(lattice))for(const focus of ['left','right'])for(const mode of S.modes)for(let k=0;k<fixed.length;k++){
  const state={...S.initial(),left:a,right:b,focus,view:mode,selected:pid(k)},r=S.solve(state);assert.equal(S.encode(S.decode(S.encode(state))),S.encode(state));
  const A=[],B=[],U=[],I=[],Ao=[],Bo=[],N=[];
  fixed.forEach((p,i)=>{const id=pid(i),aa=lattice[a].has(p.join(',')),bb=lattice[b].has(p.join(','));if(aa)A.push(id);if(bb)B.push(id);if(aa||bb)U.push(id);if(aa&&bb)I.push(id);else if(aa)Ao.push(id);else if(bb)Bo.push(id);else N.push(id)});
  const expect={A,B,union:U,intersection:I,'A-only':Ao,'B-only':Bo,neither:N};assert.deepEqual(r.ids,expect);assert.deepEqual(r.activeIds,expect[mode]);assert.equal(r.selected.id,pid(k));assert.equal(r.counts.union,r.counts.A+r.counts.B-r.counts.intersection);assert.equal(r.counts.neither+r.counts.union,24);assert.equal(new Set(r.activeIds).size,r.activeIds.length);cases++;
 }assert.equal(cases,4800);
});
test('Manual independent boundary and overlap cases including coincident distinct records',()=>{
 const r=S.solve({...S.initial(),left:'W',right:'E'});
 assert.deepEqual(r.ids.intersection,['P13','P14','P15']);
 assert.ok(r.ids.A.includes('P02')&&r.ids.A.includes('P03')&&r.ids.A.includes('P05')&&r.ids.B.includes('P20'));
 assert.ok(!r.ids.union.includes('P01')&&!r.ids.union.includes('P24'));
 const q=S.solve({...S.initial(),left:'C',right:'C'});assert.deepEqual(q.ids.A,q.ids.B);assert.deepEqual(q.ids.union,q.ids.intersection);assert.equal(q.counts['A-only'],0);assert.equal(q.counts['B-only'],0);
 const boundary=S.solve({...S.initial(),left:'N',right:'S'});assert.deepEqual(boundary.ids.intersection,['P14','P15','P21']);assert.ok(boundary.ids.union.includes('P14')&&boundary.ids.union.includes('P15'));
});
test('Canonical state rejects foreign, duplicate, sparse, reordered, malformed or noncanonical inputs',()=>{
 const a=S.initial(),raw=S.encode(a);
 for(const v of [null,[],Object.create(a),{...a,selected:'P25'},{...a,left:'__proto__'},{...a,view:'unknown'},{...a,focus:'bad'},{...a,revision:Infinity},{...a,revision:-1},{...a,extra:true}])assert.throws(()=>S.validate(v));
 for(const v of [raw+' ',raw.replace('"revision":0','"revision":0,"revision":0'),raw.replace('"equipment":"07-10",','').replace('{','{"equipment":"07-10",'),JSON.stringify(S.report(a))])assert.throws(()=>S.decode(v));
 assert.throws(()=>S.decodeBytes(new Uint8Array([0xff])));assert.throws(()=>S.decodeBytes(new TextEncoder().encode('\ufeff'+raw)));assert.throws(()=>S.decodeBytes(new Uint8Array(2049)));
 assert.throws(()=>S.transition({...a,revision:Number.MAX_SAFE_INTEGER},'reset'));assert.throws(()=>S.transition(a,'condition','bad'));assert.throws(()=>S.transition(a,'point','P00'));assert.throws(()=>S.transition(a,'swap',0));
});
test('Point selection, independent viewport geometry, export provenance and immutable source records',()=>{
 const a=S.initial(),b=S.transition(a,'point','P15'),c=S.transition(b,'focus','right'),d=S.transition(c,'condition','N'),e=S.transition(d,'swap');
 assert.equal(b.selected,'P15');assert.equal(c.focus,'right');assert.equal(d.right,'N');assert.equal(e.left,'N');assert.equal(e.right,'W');assert.equal(e.revision,4);
 assert.equal(S.report(e).derivedRecord.parentId,S.parentId);assert.deepEqual(S.report(e).derivedRecord.ids,S.solve(e).activeIds);assert.equal(S.report(e).measured,false);assert.equal(S.report(e).prediction,false);
 assert.throws(()=>{S.points[0].x=3},TypeError);assert.throws(()=>{S.gates[0].x0=7},TypeError);assert.equal(xMap(12)-xMap(0),.6000000000000001);near(zMap(0)-zMap(12),.6);assert.equal(plotX(0),50);assert.equal(plotY(12),15);
 for(const view of Object.keys(deskViews))for(const a of [.25,.6,1,2])assert.ok(deskFov(view,a)>=42&&deskFov(view,a)<180);
});
test('Actual source SVG builds 23 distinct fixed coordinate groups and distinguishes coincident stable IDs',()=>{
 const prev=globalThis.document;globalThis.document={createElementNS:(ns,tag)=>({tag,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(...x){this.children.push(...x)}})};
 try{
  const svg={replaceChildren(...v){this.children=v}},s=S.initial(),r=S.solve(s);drawPlot(svg,r,s.selected);
  const groups=svg.children.filter(x=>x.tag==='g');assert.equal(groups.length,23);const merged=groups.find(x=>x.attrs['aria-label'].includes('P14 and P15'));assert.ok(merged);assert.equal(merged.attrs['data-point'],'P14');assert.equal(merged.children.length,3);
  const q=S.transition(s,'point','P15');drawPlot(svg,S.solve(q),q.selected);assert.equal(svg.children.find(x=>x.tag==='g'&&x.attrs['aria-label'].includes('P14 and P15')).attrs['data-point'],'P15');
  assert.equal(svg.children.filter(x=>x.attrs.class==='point-gate-a').length,1);assert.equal(svg.children.filter(x=>x.attrs.class==='point-gate-b').length,1);
 }finally{globalThis.document=prev}
});
test('Native gesture helper refuses synthetic/foreign/unheld/stale and passive frontmost shielding',()=>{
 const canvas={},win={},doc={},oldW=globalThis.window,oldD=globalThis.document;globalThis.window=win;globalThis.document=doc;
 let revision=0,enabled=true,count=0;const w=()=>({box:{x:0,y:0,width:100,height:100},revision});const g=createGesture(canvas,w,()=>count++,()=>enabled);
 const e=(type,extra={})=>({type,target:canvas,isTrusted:true,isPrimary:true,pointerId:1,pointerType:'mouse',button:0,buttons:type==='pointerup'?0:1,clientX:20,clientY:20,...extra});
 try{
  g.down(e('pointerdown'));g.up(e('pointerup'));assert.equal(count,1);
  for(const alter of [()=>g.move(e('pointermove',{buttons:0})),()=>g.move(e('pointermove',{clientX:40})),()=>g.guard(e('pointerdown',{target:{}})),()=>g.guard(e('pointercancel')),()=>g.blur({isTrusted:true,target:win}),()=>{revision++},()=>{enabled=false}]){
   g.down(e('pointerdown'));alter();g.up(e('pointerup'));assert.equal(count,1);enabled=true;
  }
  g.down(e('pointerdown',{isTrusted:false}));g.up(e('pointerup'));assert.equal(count,1);
  const owned={},passive={};assert.equal(pickFrontmost([{object:passive},{object:owned}],new Map([[owned,'view']])),null);assert.equal(pickFrontmost([{object:owned}],new Map([[owned,'view']])),'view');
 }finally{globalThis.window=oldW;globalThis.document=oldD}
});


test('Actual source 3D tray geometry, independent coordinate mapping and nearest owned selector rays',()=>{
 const rigSource=readFileSync(path('src/lib/equipment/07-10/point-rig.mjs'),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 let scene,camera,witness,fire;const calls=[],canvas={width:0,height:0,getBoundingClientRect:()=>({x:0,y:0,width:800,height:600})};
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>false}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,h){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(h*this.ratio)}setClearColor(){}render(s,c){scene=s;camera=c;s.updateMatrixWorld(true);c.updateMatrixWorld(true)}dispose(){}}
 class Controls{constructor(c){this.cam=c;this.target=new T.Vector3()}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 const build=new Function('T','OrbitControls','gates','points','modes','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',rigSource+'\nreturn createRig;')({...T,WebGLRenderer:Renderer},Controls,S.gates,S.points,S.modes,S.targets,(c,w,f)=>{witness=w;fire=f;return {install(){},clear(){},dispose(){}}},pickFrontmost,()=>()=>{},(c,canvas,clear)=>({retire:clear,dispose(){c.dispose()}}),doc,{devicePixelRatio:1},class{observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const rig=build(canvas,(...v)=>calls.push(v),()=>true,()=>true),s=S.initial();rig.update(s,S.solve(s));rig.setView('cards');
 for(const p of S.points){const m=scene.getObjectByName('Point_'+p.id);near(m.position.x,xMap(p.x));near(m.position.z,zMap(p.y));}
 const A=scene.getObjectByName('Point_P14'),B=scene.getObjectByName('Point_P15');near(B.position.y-A.position.y,.026);near(A.position.x,B.position.x);near(A.position.z,B.position.z);
 const edge=scene.getObjectByName('Gate A edge 0');near(edge.position.x,xMap(3));near(edge.position.z,zMap(2));near(edge.scale.x,30);
 const s2=S.transition(s,'condition','N');rig.update(s2,S.solve(s2));near(edge.position.x,xMap(6));near(edge.position.z,zMap(6));near(edge.scale.x,40);
 const p=scene.getObjectByName('Control Gate_W');const v=p.getWorldPosition(new T.Vector3()).project(camera),w=witness();fire({clientX:(v.x+1)*400,clientY:(1-v.y)*300},w);assert.deepEqual(calls.at(-1),['condition','W']);
 const hit=scene.getObjectByName('Point_P24').getWorldPosition(new T.Vector3()).project(camera);fire({clientX:(hit.x+1)*400,clientY:(1-hit.y)*300},witness());assert.deepEqual(calls.at(-1),['point','P24']);
 const n=calls.length;const passive=scene.getObjectByName('Current abstract record plaque').getWorldPosition(new T.Vector3()).project(camera);fire({clientX:(passive.x+1)*400,clientY:(1-passive.y)*300},witness());assert.equal(calls.length,n);rig.dispose();
});

