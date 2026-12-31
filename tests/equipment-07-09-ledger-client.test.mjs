import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as Three from 'three';
import {GLTFLoader as ActualGLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {initial as drawingInitial,act as drawingAct,validate as drawingValidate} from '../public/equipment/07-09/solver.mjs';
import {parts,partById,poses,fitFov,resolveSourceNodes} from '../src/lib/equipment/07-09/documentary.mjs';
import * as solver from '../src/lib/equipment/07-09/ledger.mjs';
// Modeled lifecycle source tests. Not browser/native event evidence.
const source=readFileSync(new URL('../src/lib/equipment/07-09/ledger-client.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
const tick=()=>new Promise(r=>setImmediate(r));
// Exact pinned r182 vendor context handlers and render refusal; browser APIs
// are modeled, while handler control flow is executed from installed source.
const vendor=readFileSync(new URL('../node_modules/three/src/renderers/WebGLRenderer.js',import.meta.url),'utf8');
const section=(a,b)=>vendor.slice(vendor.indexOf(a),vendor.indexOf(b,vendor.indexOf(a)));
const vendorLoss=section('function onContextLost(', 'function onContextRestore('),vendorRestore=section('function onContextRestore(', 'function onContextCreationError(');
const renderGuard=vendor.match(/if \( _isContextLost === true \) return;/)?.[0];assert.ok(renderGuard);
assert.ok(vendor.includes("canvas.addEventListener( 'webglcontextlost', onContextLost, false );"));
assert.ok(vendor.includes("canvas.addEventListener( 'webglcontextrestored', onContextRestore, false );"));
const makeVendor=new Function('canvas','nativeLost','log',`
 let _isContextLost=false,draws=0,inits=0,attempts=0,info={autoReset:true},shadowMap={enabled:false,autoUpdate:true,needsUpdate:false,type:0};
 const initGLContext=()=>{inits++};
 ${vendorLoss}
 ${vendorRestore}
 canvas.addEventListener('webglcontextlost',onContextLost,false);canvas.addEventListener('webglcontextrestored',onContextRestore,false);
 const render=()=>{attempts++;if(nativeLost())return;${renderGuard} draws++;return true};
 return {render,state:()=>({vendorLost:_isContextLost,draws,inits,attempts})};
`);
function target(){return {handlers:{},textContent:'',value:'',files:[],open:false,disabled:false,
 addEventListener(k,f,capture=false){(this.handlers[k]??=[]).push({f,capture:!!capture})},emit(k,v={}){const e={isTrusted:true,target:this,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...v};const promises=[];for(const x of [...(this.handlers[k]??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;promises.push(x.f(e))}return Promise.all(promises)},
 querySelector(){return this.opt??={}},replaceChildren(){},append(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false;void this.emit('close')}}}
async function harness(hook){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,target());return elements.get(id)};
 const downloads=[];const document=Object.assign(target(),{hidden:false,getElementById:id=>get(id.slice(13)),createElement:tag=>{const t=target();if(tag==='a')t.click=()=>downloads.push({href:t.href,name:t.download});return t}}),window=target();
 let raw=null,writes=0,clears=0,releases=0,nativeLost=false,vendorRig,width=600,height=400,backing=[600,400];
 const localStorage={getItem(){return raw},setItem(k,v){raw=v;writes++}};
 if(hook)hook(localStorage,window,v=>nativeLost=v);
 const navigator={locks:{request:async(k,opts,fn)=>{await fn({name:k});releases++}}};
 const createRig=()=>{vendorRig=makeVendor(get('model'),()=>nativeLost,()=>{});return {nativeLost:()=>nativeLost,update(){if(vendorRig.render()&&(backing[0]!==width||backing[1]!==height))backing=[width,height]},setView(){},clearPointer(){clears++},dispose(){}}};
 new Function('solver','createRig','document','window','localStorage','navigator','const {key,initial,validate,encode,decode,decodeBytes,transition,solve,report}=solver;'+source)(solver,createRig,document,window,localStorage,navigator);
 await tick();
 return {get,window,document,localStorage,downloads,graphics:()=>({nativeLost,...vendorRig.state(),backing:[...backing]}),setNativeLost:v=>{nativeLost=v},resize:(w,h)=>{width=w;height=h},raw:()=>raw,writes:()=>writes,clears:()=>clears,releases:()=>releases,setRaw:x=>raw=x,peer:async(x,old=null)=>{raw=x;await window.emit('storage',{storageArea:localStorage,key:solver.key,oldValue:old,newValue:x})}};
}
const bytes=s=>new TextEncoder().encode(solver.encode(s)).buffer;
function delayed(){let resolve,reject;const p=new Promise((r,j)=>{resolve=r;reject=j});return {file:{size:256,arrayBuffer:()=>p},resolve,reject}}
function select(h,file){const f=h.get('file');f.files=[file];return f.emit('change')}
const authority=h=>h.get('authority').textContent;
test('Native modeled chooser cancel invalidates delayed read; fresh selection can commit',async()=>{
 const h=await harness(),a=delayed(),first=select(h,a.file);
 await h.get('file').emit('cancel');a.resolve(bytes(solver.initial()));await first;
 assert.equal(h.get('consent').open,false);await h.get('accept').emit('click');assert.equal(h.writes(),0);
 const b=delayed(),next=select(h,b.file);b.resolve(bytes(solver.transition(solver.initial(),'condition','C02')));await next;
 assert.equal(h.get('consent').open,true);await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).left,'C02');
});
test('Modeled genuine exact-key B to A retires authority and releases before any later reset',async()=>{
 const h=await harness(),a=solver.encode(solver.initial());
 await h.peer(solver.encode(solver.transition(solver.initial(),'condition','C02')));await h.peer(a);await tick();
 assert.equal(authority(h),'Read only');assert.equal(h.get('claim').disabled,true);assert.ok(h.releases()>=1);assert.ok(h.clears()>=1);
 await h.get('claim').emit('click');await h.get('reset').emit('click');assert.equal(h.writes(),0);assert.equal(h.raw(),a);
});
test('Undelivered drift retires at native action and stays retired after raw restores',async()=>{
 const h=await harness();h.setRaw(solver.encode(solver.initial()));await h.get('reset').emit('click');h.setRaw(null);await h.get('claim').emit('click');await h.get('reset').emit('click');await tick();
 assert.equal(authority(h),'Read only');assert.equal(h.writes(),0);assert.equal(h.releases(),1);
});
const task=()=>new Promise(r=>setTimeout(r,15));
test('Untrusted/wrong-target/non-native modeled graphics events cannot alter vendor state',async()=>{
 const h=await harness(),a=h.graphics();
 await h.get('model').emit('webglcontextlost',{isTrusted:false});await h.get('model').emit('webglcontextrestored',{isTrusted:false});
 await h.get('model').emit('webglcontextlost');await h.get('model').emit('webglcontextrestored');
 h.setNativeLost(true);await h.get('model').emit('webglcontextlost',{target:h.get('other')});h.setNativeLost(false);
 assert.equal(authority(h),'Exclusive writer');assert.equal(h.clears(),0);assert.deepEqual(h.graphics(),a);
 await h.get('reset').emit('click');assert.equal(h.writes(),1);assert.ok(h.graphics().draws>a.draws)
});
test('Genuine modeled native loss holds writes; restore task follows vendor initialization and resizes without new observer',async()=>{
 const h=await harness(),a=h.graphics();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');
 assert.equal(authority(h),'Read only');assert.equal(h.graphics().vendorLost,true);assert.ok(h.clears()>=1);h.resize(255,280);await h.get('reset').emit('click');assert.equal(h.writes(),0);assert.equal(h.graphics().draws,a.draws);
 await h.get('model').emit('webglcontextrestored',{isTrusted:false});assert.equal(h.graphics().inits,0);assert.equal(authority(h),'Read only');
 h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');assert.equal(h.graphics().inits,1);assert.equal(h.graphics().vendorLost,false);assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);
 await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.graphics().draws,a.draws+1);assert.deepEqual(h.graphics().backing,[255,280]);assert.equal(h.writes(),0);await h.get('reset').emit('click');assert.equal(h.writes(),1)
});
test('Queued native restore is invalidated by a later loss generation',async()=>{
 const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');h.setNativeLost(true);await h.get('model').emit('webglcontextlost');await task();
 assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);assert.equal(h.writes(),0);h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.graphics().draws,a.draws+1)
});
test('Queued native restore cannot revive authority after trusted pagehide or retirement',async()=>{
 for(const kind of ['depart','peer']){const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');
 if(kind==='depart')await h.window.emit('pagehide');else await h.peer(solver.encode(solver.initial()));
 await task();assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);assert.equal(h.writes(),0);assert.equal(h.releases(),1)}
});
test('Native restore task detects raw drift even before peer event delivery',async()=>{
 const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');h.setRaw(solver.encode(solver.initial()));await task();
 assert.equal(authority(h),'Read only');assert.equal(h.get('claim').disabled,true);assert.equal(h.graphics().draws,a.draws);assert.equal(h.writes(),0);assert.equal(h.releases(),1)
});
test('Stale modeled read rejection cannot overwrite B modal/status; B retains sole consent',async()=>{
 const h=await harness(),a=delayed(),b=delayed(),first=select(h,a.file),second=select(h,b.file);
 b.resolve(bytes(solver.transition(solver.initial(),'condition','C02')));await second;assert.equal(h.get('consent').open,true);const status=h.get('status').textContent,note=h.get('import-note').textContent;
 a.reject(Error('stale rejected'));await first;assert.equal(h.get('status').textContent,status);assert.equal(h.get('import-note').textContent,note);
 await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).left,'C02');
});
test('Untrusted chooser cancellation does not invalidate current selected input',async()=>{
 const h=await harness(),a=delayed(),first=select(h,a.file);await h.get('file').emit('cancel',{isTrusted:false});a.resolve(bytes(solver.initial()));await first;assert.equal(h.get('consent').open,true);await h.get('accept').emit('click');assert.equal(h.writes(),1);
});

test('Actual modeled native loss before event blocks reset, export, chooser and direct import; true event and task restore recover',async()=>{
 for(const id of ['reset','save','report','file']){
  const h=await harness(),a=h.graphics();h.setNativeLost(true);
  if(id==='file'){let reads=0;h.get('file').files=[{size:100,arrayBuffer(){reads++;return Promise.resolve(bytes(solver.initial()))}}];await h.get('file').emit('click');await h.get('file').emit('change');assert.equal(reads,0)}
  else await h.get(id).emit('click');
  assert.equal(authority(h),'Read only');assert.equal(h.get('claim').disabled,true);assert.equal(h.get('controls').disabled,true);assert.equal(h.get('save').disabled,true);assert.equal(h.get('file').disabled,true);assert.equal(h.get('consent').open,false);assert.equal(h.writes(),0);assert.equal(h.raw(),null);assert.equal(h.graphics().draws,a.draws);assert.ok(h.clears()>0);
  await h.get('model').emit('webglcontextlost');assert.equal(h.graphics().vendorLost,true);h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.graphics().draws,a.draws+1);await h.get('reset').emit('click');assert.equal(h.writes(),1)
 }
});
test('Native loss before event invalidates delayed selected file and blocks already open affirmative modal',async()=>{
 for(const mode of ['delayed','modal']){
  const h=await harness(),a=delayed(),first=select(h,a.file);
  if(mode==='modal'){a.resolve(bytes(solver.initial()));await first;assert.equal(h.get('consent').open,true)}
  const before=h.graphics();h.setNativeLost(true);
  if(mode==='delayed'){a.resolve(bytes(solver.initial()));await first}else await h.get('accept').emit('click');
  assert.equal(h.get('consent').open,false);assert.equal(authority(h),'Read only');assert.equal(h.writes(),0);assert.equal(h.graphics().draws,before.draws);
  await h.get('model').emit('webglcontextlost');h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.writes(),0)
 }
});

test('Genuine Window blur retires pending source gesture; descendant and counterfeit blur do not',async()=>{
 const h=await harness(),c=h.clears();await h.window.emit('blur',{target:h.get('condition')});await h.window.emit('blur',{isTrusted:false});assert.equal(h.clears(),c);
 await h.window.emit('blur');assert.equal(h.clears(),c+1);assert.equal(h.writes(),0);
});
test('Genuine document hiding cancels delayed import and parks controls without inventing a write',async()=>{
 const h=await harness(),a=delayed(),first=select(h,a.file);h.document.hidden=true;
 await h.document.emit('visibilitychange');assert.equal(authority(h),'Read only');a.resolve(bytes(solver.initial()));await first;assert.equal(h.get('consent').open,false);assert.equal(h.writes(),0);
 h.document.hidden=false;await h.document.emit('visibilitychange');assert.equal(authority(h),'Exclusive writer');await h.get('reset').emit('click');assert.equal(h.writes(),1);
});
test('Exact malformed UTF8 and BOM are refused before any replacement modal or write',async()=>{
 const h=await harness();for(const data of [new Uint8Array([255]).buffer,new TextEncoder().encode('\ufeff'+solver.encode(solver.initial())).buffer]){
  await select(h,{size:data.byteLength,arrayBuffer:async()=>data});assert.equal(h.get('consent').open,false);assert.equal(h.writes(),0);assert.ok(h.get('status').textContent.includes('Import refused'))
 }
});
test('Native modeled condition/focus/view changes write only exact typed fictional record state',async()=>{
 const h=await harness();for(const [id,value]of [['condition','C02'],['focus','right'],['view','provenance']]){const x=h.get(id);x.value=value;await x.emit('change')}
 assert.equal(h.writes(),3);let state=solver.decode(h.raw());assert.equal(state.left,'C02');assert.equal(state.focus,'right');assert.equal(state.view,'provenance');assert.equal(state.revision,3);
 const x=h.get('condition');x.value='C05';await x.emit('change',{isTrusted:false});assert.equal(h.writes(),3);assert.equal(solver.decode(h.raw()).left,'C02');
});

test('Native modeled report export includes exact parent/provenance and does not write; counterfeit and drift refuse',async()=>{
 const h=await harness(),x=h.get('condition');x.value='C02';await x.emit('change');const raw=h.raw();
 await h.get('report').emit('click',{isTrusted:false});assert.equal(h.downloads.length,0);
 await h.get('report').emit('click');assert.equal(h.downloads.length,1);assert.equal(h.downloads[0].name,'lonza-fictional-report-1.json');
 const b=await fetch(h.downloads[0].href);assert.deepEqual(await b.json(),solver.report(solver.decode(raw)));
 assert.equal(h.raw(),raw);assert.equal(h.writes(),1);
 h.setRaw(solver.encode(solver.initial()));await h.get('report').emit('click');assert.equal(h.downloads.length,1);assert.equal(authority(h),'Read only');
});

const docSource=readFileSync(new URL('../src/lib/equipment/07-09/client.mjs',import.meta.url),'utf8');
const modelSource=docSource.slice(docSource.indexOf('async function model(){'),docSource.indexOf("window.addEventListener('pagehide'"));
const glb=readFileSync(new URL('../public/equipment/07-09/lonza-core-x.glb',import.meta.url));
async function documentaryHarness(){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,Object.assign(target(),{dataset:{},width:480,height:336,getBoundingClientRect:()=>({width,height,x:0,y:0}),getContext:()=>new Proxy({},{get:()=>()=>{}})}));return elements.get(id)};
 let width=600,height=400,lost=false,disposed=0,cleared=0,backing=null,v,resolve,observer,orbit,gestureWitness,gestureEnabled;const rendered=[];
 const loaded=new Promise(r=>resolve=r),canvas=get('canvas'),asset=await new ActualGLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');
 class Renderer{constructor(){v=makeVendor(canvas,()=>lost,()=>{})}getContext(){return {isContextLost:()=>lost}}setPixelRatio(n){this.ratio=n}getPixelRatio(){return this.ratio}setSize(w,h){canvas.width=Math.floor(w);canvas.height=Math.floor(h);backing=[w,h]}setClearColor(){}render(scene,cam){if(v.render())rendered.push({backing:[canvas.width,canvas.height],aspect:cam.aspect,projection:cam.projectionMatrix.elements.slice()})}dispose(){disposed++}}
 class Controls{constructor(){this.target=new Three.Vector3();orbit=this}update(){this.change?.()}addEventListener(k,cb){this.change=cb}dispose(){}}
 const document={createElement:()=>get('paper'+elements.size),querySelectorAll:()=>[]};
 const data=drawingValidate(JSON.parse(readFileSync(new URL('../public/equipment/07-09/drawing-archive.json',import.meta.url),'utf8')));
 const top={querySelectorAll:()=>[]};
 const env=new Function('T','OrbitControls','GLTFLoader','el','data','drawingInitial','drawingAct','dark','draw','parts','partById','poses','fitFov','resolveSourceNodes','createGesture','pickFrontmost','document','window','ResizeObserver','top',`let departed=false,dispose=()=>{},repaint=()=>{},s=drawingInitial();const src='/equipment/07-09/';function dispatch(a){s=drawingAct(data,s,a).state;return repaint()} ${modelSource}
 const done=model();return {done,depart(){departed=true;dispose()},redraw(){return repaint()},shape(){return dispatch('next')}}`)({...Three,WebGLRenderer:Renderer},Controls,class {loadAsync(){return loaded}},get,data,drawingInitial,drawingAct,()=>false,()=>{},parts,partById,poses,fitFov,resolveSourceNodes,(canvas,witness,fire,enabled)=>{gestureWitness=witness;gestureEnabled=enabled;return {clear(){cleared++},install(){},dispose(){}}},()=>null,document,{devicePixelRatio:1},class {constructor(cb){observer=cb}observe(){}disconnect(){}},top);
 return {canvas,asset:get('model'),finish:async()=>{resolve(asset);await env.done},depart:env.depart,lose:async()=>{lost=true;await canvas.emit('webglcontextlost')},restore:async()=>{lost=false;await canvas.emit('webglcontextrestored')},state:()=>({...v.state(),disposed,cleared,backing,rendered:[...rendered]}),size:(w,h)=>{width=w;height=h},resize:()=>observer(),redraw:env.redraw,shape:env.shape,orbit:()=>orbit.change(),witness:()=>gestureWitness(),enabled:()=>gestureEnabled(),nativeLost:()=>{lost=true}};
}
test('Documentary exact delayed GLB: native restore before load never reaches premature readiness',async()=>{
 const h=await documentaryHarness();await h.lose();await h.restore();await task();
 assert.equal(h.canvas.dataset.ready,undefined);assert.equal(h.state().inits,1);assert.equal(h.state().draws,0);
 h.size(227.4,300);await h.finish();assert.equal(h.canvas.dataset.ready,'true');assert.ok(h.state().draws>0);assert.deepEqual(h.state().backing,[227.4,300]);assert.match(h.asset.textContent,/Metric GLB loaded/);
});
test('Documentary exact delayed GLB can finish held; only latest genuine vendor restore draws',async()=>{
 const h=await documentaryHarness();await h.lose();await h.restore();await h.lose();await h.finish();await task();
 assert.equal(h.canvas.dataset.ready,undefined);assert.equal(h.state().draws,0);assert.equal(h.state().vendorLost,true);assert.match(h.asset.textContent,/graphics held/);
 h.size(242.4,300);await h.restore();assert.equal(h.state().draws,0);await task();assert.equal(h.canvas.dataset.ready,'true');assert.ok(h.state().draws>0);assert.deepEqual(h.state().backing,[242.4,300]);
});
test('Documentary exact delayed GLB departure invalidates queued restoration and asset completion',async()=>{
 const h=await documentaryHarness();await h.lose();await h.restore();h.depart();await task();await h.finish();
 assert.equal(h.state().disposed,1);assert.equal(h.canvas.dataset.ready,undefined);assert.equal(h.state().draws,0);
});

test('Documentary exact resize observer recovers a zero-sized pending restore',async()=>{
 // The actual source observer must await a positive backing rectangle.
 const h=await documentaryHarness();h.size(0,0);await h.lose();await h.restore();await task();await h.finish();
 assert.equal(h.canvas.dataset.ready,undefined);assert.equal(h.state().draws,0);assert.match(h.asset.textContent,/awaiting a visible canvas/);
 h.size(242.4,300);h.resize();assert.equal(h.canvas.dataset.ready,'true');assert.deepEqual(h.state().backing,[242.4,300]);assert.ok(h.state().draws>0);
});
test('Actual detached desk rig preserves user orbit and rederives frame after a held resize',()=>{
 const rigSource=readFileSync(new URL('../src/lib/equipment/07-09/ledger-rig.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 let width=600,height=300,healthy=true,camera,ro,controls,draws=0;
 const canvas={width:0,height:0,getBoundingClientRect:()=>({x:0,y:0,width,height})};
 class Renderer{getContext(){return{isContextLost:()=>!healthy}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,h){canvas.width=Math.floor(w);canvas.height=Math.floor(h)}setClearColor(){}render(scene,cam){cam.updateMatrixWorld();camera=cam;draws++}dispose(){}}
 class Controls{constructor(cam){this.cam=cam;this.target=new Three.Vector3();controls=this}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 const rig=new Function('T','OrbitControls','conditions','records','targets','createGesture','pickFrontmost','document','window','ResizeObserver','MutationObserver',rigSource+'\nreturn createRig;')({...Three,WebGLRenderer:Renderer},Controls,solver.conditions,solver.records,solver.targets,()=>({install(){},clear(){},dispose(){}}),()=>null,doc,{devicePixelRatio:1},class{constructor(cb){ro=cb}observe(){}disconnect(){}},class{observe(){}disconnect(){}});
 const x=rig(canvas,()=>{},()=>true,()=>healthy),state=solver.initial();x.update(state,solver.solve(state));assert.equal(camera.fov,42);
 x.setView('cards');assert.equal(camera.fov,42);controls.cam.position.x+=.1;controls.update();const orbit=controls.cam.position.toArray();assert.equal(camera.fov,42);assert.deepEqual(camera.position.toArray(),orbit);
 healthy=false;width=0;height=0;const n=draws;ro();assert.equal(draws,n);width=227.4;height=300;ro();assert.equal(draws,n);healthy=true;x.update(state,solver.solve(state));
 assert.ok(camera.fov>42);assert.deepEqual(camera.position.toArray(),orbit);assert.deepEqual([canvas.width,canvas.height],[227,300]);const f=camera.fov;ro();assert.equal(camera.fov,f);assert.deepEqual(camera.position.toArray(),orbit);x.setView('cards');
 for(const x of [-.49,.49])for(const y of [0,.089])for(const z of [-.35,.35]){const p=new Three.Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<=.900000000001&&Math.abs(p.y)<=.900000000001)}
 x.dispose();
});

test('Documentary exact common render gate: delayed restored zero canvas denies theme/shape/orbit and source witness, positive pre-observer draw recovers',async()=>{
 const h=await documentaryHarness();h.size(0,0);await h.lose();await h.restore();await task();await h.finish();const before=h.state();
 assert.equal(h.canvas.dataset.ready,undefined);assert.equal(before.draws,0);
 h.redraw();h.shape();h.orbit();assert.equal(h.witness(),null);assert.equal(h.enabled(),false);
 assert.equal(h.state().draws,0);assert.equal(h.state().attempts,before.attempts);assert.equal(h.state().backing,null);assert.equal(h.canvas.dataset.ready,undefined);assert.match(h.asset.textContent,/awaiting a visible canvas/);
 h.size(242.4,300);h.redraw();assert.equal(h.canvas.dataset.ready,'true');assert.equal(h.state().draws,1);assert.deepEqual(h.state().backing,[242.4,300]);
 const q=h.witness();assert.equal(q.drawing,1);assert.deepEqual(q.backing,[242,300]);assert.equal(q.box.width,242.4);assert.deepEqual(h.state().rendered.at(-1).projection,q.projection);
});
test('Documentary exact shape/theme/orbit source draws independently resync fractional backing before ResizeObserver',async()=>{
 for(const trigger of ['shape','redraw','orbit']){
  const h=await documentaryHarness();await h.finish();const initial=h.state(),n=initial.draws;assert.deepEqual(initial.backing,[600,400]);
  h.size(242.4,300);h[trigger]();const next=h.state();assert.equal(next.draws,n+1);assert.deepEqual(next.backing,[242.4,300]);assert.deepEqual(next.rendered.at(-1).backing,[242,300]);assert.equal(next.rendered.at(-1).aspect,242.4/300);assert.notDeepEqual(next.rendered.at(-1).projection,initial.rendered.at(-1).projection);
  // Fractional CSS size change with the same integer backing still changes
  // source projection and clears the old hit witness.
  h.size(242.8,300);h[trigger]();const v=h.state();assert.deepEqual(v.backing,[242.8,300]);assert.deepEqual(v.rendered.at(-1).backing,[242,300]);assert.equal(v.rendered.at(-1).aspect,242.8/300);assert.equal(h.canvas.dataset.ready,'true');
 }
});
test('Documentary exact collapse and native pre-event loss invalidate readiness on every source redraw',async()=>{
 for(const trigger of ['shape','redraw','orbit']){
  const h=await documentaryHarness();await h.finish();const n=h.state().draws;
  h.size(0,0);h[trigger]();assert.equal(h.state().draws,n);assert.equal(h.canvas.dataset.ready,undefined);assert.match(h.asset.textContent,/awaiting a visible canvas/);assert.equal(h.enabled(),false);
  h.size(227.4,300);h[trigger]();assert.equal(h.state().draws,n+1);assert.deepEqual(h.state().backing,[227.4,300]);assert.equal(h.canvas.dataset.ready,'true');
  h.nativeLost();h[trigger]();assert.equal(h.state().draws,n+1);assert.equal(h.canvas.dataset.ready,undefined);assert.match(h.asset.textContent,/graphics held/);assert.equal(h.witness(),null);
  await h.lose();h.size(242.4,300);h[trigger]();assert.equal(h.state().draws,n+1);
  await h.restore();assert.equal(h.state().draws,n+1);await task();assert.equal(h.state().draws,n+2);assert.equal(h.canvas.dataset.ready,'true');assert.deepEqual(h.state().backing,[242.4,300]);
 }
});
test('Documentary exact gesture witness denies zero viewport and rederives positive stale backing, without observer',async()=>{
 const h=await documentaryHarness();await h.finish();const old=h.witness(),n=h.state().draws;h.size(242.4,300);
 assert.equal(h.enabled(),true);const q=h.witness();assert.deepEqual(q.backing,[242,300]);assert.equal(q.box.width,242.4);assert.notDeepEqual(q.projection,old.projection);assert.equal(h.state().draws,n+1);assert.deepEqual(q.projection,h.state().rendered.at(-1).projection);
 h.size(0,300);assert.equal(h.enabled(),false);assert.equal(h.witness(),null);assert.equal(h.state().draws,n+1);assert.equal(h.canvas.dataset.ready,undefined);
});

test('Exact reviewer synchronous native loss in storage admission blocks reset, save and report before write or download',async()=>{
 for(const id of ['reset','save','report']){
  const h=await harness(),before=h.graphics(),original=h.localStorage.getItem.bind(h.localStorage);let reads=0;
  h.localStorage.getItem=k=>{reads++;if(reads===(id==='reset'?2:1))h.setNativeLost(true);return original(k)};
  await h.get(id).emit('click');
  assert.equal(reads,id==='reset'?2:1);assert.equal(h.writes(),0);assert.equal(h.downloads.length,0);assert.equal(h.raw(),null);assert.equal(authority(h),'Read only');assert.equal(h.get('save').disabled,true);assert.equal(h.get('report').disabled,true);assert.equal(h.graphics().draws,before.draws);
  h.localStorage.getItem=original;await h.get('model').emit('webglcontextlost');h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Exclusive writer');await h.get('reset').emit('click');assert.equal(h.writes(),1);
 }
});
test('Actual modeled trusted pagehide or native loss during second startup read releases late granted lease exactly once',async()=>{
 for(const mode of ['depart','native-loss']){
  let n=0;const h=await harness((storage,win,lose)=>{const get=storage.getItem.bind(storage);storage.getItem=k=>{if(++n===2){if(mode==='depart')void win.emit('pagehide');else lose(true)}return get(k)}});
  await tick();assert.equal(n,2);assert.equal(h.releases(),1);assert.equal(authority(h),'Read only');assert.equal(h.writes(),0);assert.equal(h.get('claim').disabled,true);
  if(mode==='depart'){await h.window.emit('pagehide');await h.get('claim').emit('click');await h.get('reset').emit('click');assert.equal(h.releases(),1);assert.equal(n,2);assert.equal(h.writes(),0)}
  else {await h.get('model').emit('webglcontextlost');h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Read only');assert.equal(h.get('claim').disabled,false);await h.get('claim').emit('click');await tick();assert.equal(authority(h),'Exclusive writer');await h.get('reset').emit('click');assert.equal(h.writes(),1)}
 }
});
test('Trusted departure during active synchronous storage reads cannot admit write or download after release',async()=>{
 for(const id of ['reset','save','report']){
  const h=await harness(),get=h.localStorage.getItem.bind(h.localStorage);let reads=0;
  h.localStorage.getItem=k=>{reads++;if(reads===(id==='reset'?2:1))void h.window.emit('pagehide');return get(k)};
  await h.get(id).emit('click');await tick();assert.equal(h.writes(),0);assert.equal(h.downloads.length,0);assert.equal(h.releases(),1);assert.equal(authority(h),'Read only');const n=reads;await h.get(id).emit('click');assert.equal(reads,n);
 }
});
test('Native loss during previously admitted write or its readback never falsely confirms durable success',async()=>{
 for(const where of ['setItem','readback']){
  const h=await harness(),get=h.localStorage.getItem.bind(h.localStorage),set=h.localStorage.setItem.bind(h.localStorage);let reads=0;
  h.localStorage.setItem=(k,v)=>{set(k,v);if(where==='setItem')h.setNativeLost(true)};
  h.localStorage.getItem=k=>{reads++;if(where==='readback'&&reads===3)h.setNativeLost(true);return get(k)};
  await h.get('reset').emit('click');await tick();assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).revision,1);assert.equal(reads,where==='setItem'?2:3);assert.equal(authority(h),'Read only');assert.equal(h.releases(),1);assert.match(h.get('status').textContent,/Write could not be confirmed/);assert.doesNotMatch(h.get('status').textContent,/Saved fictional record revision/);await h.get('reset').emit('click');assert.equal(h.writes(),1);
 }
});
test('Actual record tray source witness synchronizes positive layout before RO, rejects subpixel/invalid backing across redraw paths',()=>{
 const rigSource=readFileSync(new URL('../src/lib/equipment/07-09/ledger-rig.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 let width=600,height=400,healthy=true,camera,ro,mo,controls,draws=0,gestureWitness,gestureEnabled,clears=0,backing=null;
 const canvas={width:600,height:400,getBoundingClientRect:()=>({x:0,y:0,width,height})};
 class Renderer{constructor(){this.ratio=1}getContext(){return{isContextLost:()=>!healthy}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n}setSize(w,h){canvas.width=Math.floor(w*this.ratio);canvas.height=Math.floor(h*this.ratio);backing=[w,h]}setClearColor(){}render(scene,cam){cam.updateMatrixWorld();camera=cam;draws++}dispose(){}}
 class Controls{constructor(cam){this.cam=cam;this.target=new Three.Vector3();controls=this}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
 const rig=new Function('T','OrbitControls','conditions','records','targets','createGesture','pickFrontmost','document','window','ResizeObserver','MutationObserver',rigSource+'\nreturn createRig;')({...Three,WebGLRenderer:Renderer},Controls,solver.conditions,solver.records,solver.targets,(c,w,fire,en)=>{gestureWitness=w;gestureEnabled=en;return {install(){},clear(){clears++},dispose(){}}},()=>null,doc,{devicePixelRatio:1},class{constructor(cb){ro=cb}observe(){}disconnect(){}},class{constructor(cb){mo=cb}observe(){}disconnect(){}});
 const x=rig(canvas,()=>{},()=>true,()=>healthy),state=solver.initial();x.update(state,solver.solve(state));const before=gestureWitness(),n=draws,oldClears=clears;
 width=300;height=500;const pre=gestureWitness();assert.deepEqual(pre.box,{x:0,y:0,width:300,height:500});assert.deepEqual(pre.backing,[300,500]);assert.notDeepEqual(pre.projection,before.projection);assert.equal(draws,n+1);assert.ok(clears>oldClears);assert.equal(camera.aspect,.6);assert.equal(gestureEnabled(),true);
 ro();const after=gestureWitness();assert.deepEqual(after.projection,pre.projection);assert.deepEqual(after.backing,pre.backing);
 width=300.25;controls.change();assert.deepEqual(backing,[300.25,500]);assert.deepEqual(gestureWitness().backing,[300,500]);assert.equal(camera.aspect,300.25/500);assert.notDeepEqual(gestureWitness().projection,pre.projection);
 const orbit=controls.cam.position.toArray();const old=draws;
 for(const [w,h]of [[.25,.25],[0,500],[NaN,400],[400,Infinity]]){width=w;height=h;ro();mo();controls.change();x.update(state,solver.solve(state));assert.equal(gestureEnabled(),false);assert.equal(gestureWitness(),null);assert.equal(draws,old)}
 width=242.4;height=300;assert.equal(gestureEnabled(),true);assert.deepEqual(gestureWitness().backing,[242,300]);assert.deepEqual(controls.cam.position.toArray(),orbit);assert.equal(draws,old+1);
 healthy=false;width=227.4;ro();assert.equal(gestureWitness(),null);assert.equal(draws,old+1);healthy=true;mo();assert.deepEqual(gestureWitness().backing,[227,300]);assert.equal(draws,old+2);x.dispose();
});

test('Exact standard publisher RAF cannot bypass either station-owned viewport gate or own light/dark matte',()=>{
 const text=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
 const markup=[
  ['lonza09-canvas',readFileSync(new URL('../src/pages/simulations/equipment/07-09/simulator.astro',import.meta.url),'utf8'),readFileSync(new URL('../src/lib/equipment/07-09/client.mjs',import.meta.url),'utf8')],
  ['lonza-record-model',readFileSync(new URL('../src/components/equipment/LonzaRecordDesk.astro',import.meta.url),'utf8'),readFileSync(new URL('../src/lib/equipment/07-09/ledger-rig.mjs',import.meta.url),'utf8')]
 ];
 const root={dataset:{theme:'light'}},listeners=new Map(),raf=[],globals={};let observe;
 const win={addEventListener(k,f){const q=listeners.get(k)||[];q.push(f);listeners.set(k,q)},removeEventListener(k,f){listeners.set(k,(listeners.get(k)||[]).filter(x=>x!==f))},dispatchEvent(e){for(const f of listeners.get(e.type)||[])f(e)}};
 const theme=mode=>{root.dataset.theme=mode;observe();while(raf.length)raf.shift()()};
 new Function('globalThis','document','window','Event','MutationObserver','getComputedStyle','requestAnimationFrame','cancelAnimationFrame',text)(globals,{documentElement:root},win,class{constructor(type){this.type=type}},class{constructor(cb){observe=cb}observe(){}},()=>({getPropertyValue:()=>root.dataset.theme==='dark'?'#302f2d':'#e8dfce'}),f=>(raf.push(f),raf.length),()=>{});
 const make=(attrs=[])=>{const set=new Set(attrs),draws=[],c={dataset:{},isConnected:true,width:598,height:480,css:[598,480],setAttribute:n=>set.add(n),hasAttribute:n=>set.has(n)};let matte='#e8dfce';
  class Renderer{constructor(){this.domElement=c}getRenderTarget(){return null}getScissorTest(){return false}getClearAlpha(){return 1}getClearColor(out){return out.copy(new Three.Color(matte))}setClearColor(v){matte=typeof v==='string'?v:'#'+v.getHexString()}render(){draws.push({css:c.css.slice(),backing:[c.width,c.height],matte})}dispose(){}}
  const R=globals.BTSViewer.constructorFor(Renderer),r=new R(),scene={background:null,userData:{},children:[]},camera={};
  return{c,r,draws,sourceDraw(){const [w,h]=c.css,ww=Math.floor(w),hh=Math.floor(h);if(!Number.isFinite(w)||!Number.isFinite(h)||ww<=0||hh<=0)return;c.width=ww;c.height=hh;r.setClearColor(root.dataset.theme==='dark'?'#302f2d':'#e8dfce');r.render(scene,camera)}};
 };
 // Execute the exact inherited publisher, not a simplified copy. Without
 // pre-construction opt-out, its cached-scene RAF bypasses local admission.
 for(const invalid of [[0,0],[.25,.25]]){const generic=make();generic.sourceDraw();generic.c.css=invalid;theme('dark');assert.equal(generic.draws.length,2);assert.deepEqual(generic.draws[1],{css:invalid,backing:[598,480],matte:'#302f2d'});generic.r.dispose();theme('light')}
 for(const [id,html,source]of markup){
  const tag=html.match(new RegExp('<canvas\\b[^>]*\\bid="'+id+'"[^>]*>'))?.[0];assert.ok(tag);assert.match(tag,/\bdata-bts-preserve-backdrop\b/);
  assert.match(source,/setClearColor\([^\n;]*'#302f2d'\s*:\s*'#e8dfce'/);assert.match(source,/v\.w<=0\|\|v\.h<=0/);assert.match(source,/attributeFilter:\['data-theme'\]/);
  const a=make(['data-bts-preserve-backdrop']);a.sourceDraw();assert.deepEqual(a.draws,[{css:[598,480],backing:[598,480],matte:'#e8dfce'}]);
  a.c.css=[0,0];theme('dark');a.sourceDraw();assert.equal(a.draws.length,1);
  a.c.css=[242.4,300];a.sourceDraw();assert.deepEqual(a.draws[1],{css:[242.4,300],backing:[242,300],matte:'#302f2d'});
  a.c.css=[.25,.25];theme('light');a.sourceDraw();assert.equal(a.draws.length,2);
  a.c.css=[242.8,300];a.sourceDraw();assert.deepEqual(a.draws[2],{css:[242.8,300],backing:[242,300],matte:'#e8dfce'});
  theme('dark');a.sourceDraw();assert.deepEqual(a.draws[3],{css:[242.8,300],backing:[242,300],matte:'#302f2d'});assert.equal(a.draws.length,4);a.r.dispose();theme('light')
 }
 const drawing=markup[0][1].match(/<canvas\b[^>]*\bid="lonza09-diagram"[^>]*>/)?.[0];assert.ok(drawing);assert.doesNotMatch(drawing,/\bdata-bts-preserve-backdrop\b/);
});
