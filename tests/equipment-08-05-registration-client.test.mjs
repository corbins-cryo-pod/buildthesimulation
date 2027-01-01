import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as Three from 'three';
import * as solver from '../src/lib/equipment/08-05/registration-ledger.mjs';
// Modeled lifecycle source tests. Not browser/native event evidence.
const source=readFileSync(new URL('../src/lib/equipment/08-05/registration-client.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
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
function target(){return {handlers:{},dataset:{},textContent:'',value:'',files:[],open:false,disabled:false,
 addEventListener(k,f,capture=false){(this.handlers[k]??=[]).push({f,capture:!!capture})},emit(k,v={}){const e={isTrusted:true,target:this,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...v};const promises=[];for(const x of [...(this.handlers[k]??[])].sort((a,b)=>Number(b.capture)-Number(a.capture))){if(e.stopped)break;promises.push(x.f(e))}return Promise.all(promises)},
 querySelectorAll(){return []},querySelector(){return this.opt??={}},replaceChildren(){},append(){},setAttribute(){},showModal(){this.open=true},close(){this.open=false;void this.emit('close')}}}
async function harness(hook,denyFirst=false){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,target());return elements.get(id)};
 const downloads=[];const document=Object.assign(target(),{hidden:false,getElementById:id=>get(id.slice(8)),createElement:tag=>{const t=target();if(tag==='a')t.click=()=>downloads.push({href:t.href,name:t.download});return t}}),window=target();
 let raw=null,writes=0,clears=0,releases=0,nativeLost=false,vendorRig,width=600,height=400,backing=[600,400],invalidations=0;
 const localStorage={getItem(){return raw},setItem(k,v){raw=v;writes++}};
 if(hook)hook(localStorage,window,v=>nativeLost=v);
 let requests=0;const navigator={locks:{request:async(k,opts,fn)=>{requests++;if(denyFirst&&requests===1){await fn(null);return}await fn({name:k});releases++}}};
 const createRig=()=>{vendorRig=makeVendor(get('model'),()=>nativeLost,()=>{});return {nativeLost:()=>nativeLost,update(){if(vendorRig.render()&&(backing[0]!==width||backing[1]!==height))backing=[width,height]},setView(){},invalidateGraphics(){assert.equal(nativeLost,false);assert.equal(vendorRig.state().vendorLost,false);assert.ok(vendorRig.state().inits>invalidations);invalidations++},clearPointer(){clears++},dispose(){}}};
 new Function('solver','createRig','document','window','localStorage','navigator','const updateCharts=()=>{};const {key,initial,validate,encode,decode,decodeBytes,transition,solve,report,offsets,angles,ports}=solver;'+source)(solver,createRig,document,window,localStorage,navigator);
 await tick();
 return {get,window,document,localStorage,downloads,graphics:()=>({nativeLost,...vendorRig.state(),backing:[...backing],invalidations}),setNativeLost:v=>{nativeLost=v},resize:(w,h)=>{width=w;height=h},raw:()=>raw,writes:()=>writes,clears:()=>clears,releases:()=>releases,setRaw:x=>raw=x,peer:async(x,old=null)=>{raw=x;await window.emit('storage',{storageArea:localStorage,key:solver.key,oldValue:old,newValue:x})}};
}
const bytes=s=>new TextEncoder().encode(solver.encode(s)).buffer;
function delayed(){let resolve,reject;const p=new Promise((r,j)=>{resolve=r;reject=j});return {file:{size:256,arrayBuffer:()=>p},resolve,reject}}
function select(h,file){const f=h.get('file');f.files=[file];return f.emit('change')}
const authority=h=>h.get('authority').textContent;
test('Native modeled chooser cancel invalidates delayed read; fresh selection can commit',async()=>{
 const h=await harness(),a=delayed(),first=select(h,a.file);
 await h.get('file').emit('cancel');a.resolve(bytes(solver.initial()));await first;
 assert.equal(h.get('consent').open,false);await h.get('accept').emit('click');assert.equal(h.writes(),0);
 const b=delayed(),next=select(h,b.file);b.resolve(bytes(solver.transition(solver.initial(),'selected','A')));await next;
 assert.equal(h.get('consent').open,true);await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).selected,'A');
});
test('Modeled genuine exact-key B to A retires authority and releases before any later reset',async()=>{
 const h=await harness(),a=solver.encode(solver.initial());
 await h.peer(solver.encode(solver.transition(solver.initial(),'selected','A')));await h.peer(a);await tick();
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
 h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');assert.equal(h.graphics().inits,1);assert.equal(h.graphics().vendorLost,false);assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);assert.equal(h.graphics().invalidations,a.invalidations);
 await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.graphics().draws,a.draws+1);assert.deepEqual(h.graphics().backing,[255,280]);assert.equal(h.graphics().invalidations,a.invalidations+1);assert.equal(h.writes(),0);await h.get('reset').emit('click');assert.equal(h.writes(),1)
});
test('Queued native restore is invalidated by a later loss generation',async()=>{
 const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');h.setNativeLost(true);await h.get('model').emit('webglcontextlost');await task();
 assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);assert.equal(h.graphics().invalidations,a.invalidations);assert.equal(h.writes(),0);h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');await task();assert.equal(authority(h),'Exclusive writer');assert.equal(h.graphics().draws,a.draws+1)
});
test('Queued native restore cannot revive authority after trusted pagehide or retirement',async()=>{
 for(const kind of ['depart','peer']){const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');
 if(kind==='depart')await h.window.emit('pagehide');else await h.peer(solver.encode(solver.initial()));
 await task();assert.equal(authority(h),'Read only');assert.equal(h.graphics().draws,a.draws);assert.equal(h.graphics().invalidations,a.invalidations);assert.equal(h.writes(),0);assert.equal(h.releases(),1)}
});
test('Native restore task detects raw drift even before peer event delivery',async()=>{
 const h=await harness();h.setNativeLost(true);await h.get('model').emit('webglcontextlost');const a=h.graphics();h.setNativeLost(false);await h.get('model').emit('webglcontextrestored');h.setRaw(solver.encode(solver.initial()));await task();
 assert.equal(authority(h),'Read only');assert.equal(h.get('claim').disabled,true);assert.equal(h.graphics().draws,a.draws);assert.equal(h.writes(),0);assert.equal(h.releases(),1)
});
test('Stale modeled read rejection cannot overwrite B modal/status; B retains sole consent',async()=>{
 const h=await harness(),a=delayed(),b=delayed(),first=select(h,a.file),second=select(h,b.file);
 b.resolve(bytes(solver.transition(solver.initial(),'selected','A')));await second;assert.equal(h.get('consent').open,true);const status=h.get('status').textContent,note=h.get('import-note').textContent;
 a.reject(Error('stale rejected'));await first;assert.equal(h.get('status').textContent,status);assert.equal(h.get('import-note').textContent,note);
 await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).selected,'A');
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
 const h=await harness(),c=h.clears();await h.window.emit('blur',{target:h.get('selected')});await h.window.emit('blur',{isTrusted:false});assert.equal(h.clears(),c);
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
test('Native modeled discrete coordinate, turn and source selection writes exactly once; boundary refusal and counterfeit inert',async()=>{
 const h=await harness(),x=h.get('x');x.value='6';await x.emit('change');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).x,6);
 await h.get('x-plus').emit('click');assert.equal(h.writes(),1);assert.match(h.get('status').textContent,/coordinate limit/);
 await h.get('x-minus').emit('click');assert.equal(h.writes(),2);assert.equal(solver.decode(h.raw()).x,3);
 const y=h.get('y');y.value='0';await y.emit('change');assert.equal(h.writes(),3);assert.equal(solver.decode(h.raw()).y,0);
 const angle=h.get('angle');angle.value='30';await angle.emit('change');assert.equal(h.writes(),4);assert.equal(solver.decode(h.raw()).angle,30);
 const sel=h.get('selected');sel.value='A';await sel.emit('change',{isTrusted:false});assert.equal(h.writes(),4);await sel.emit('change');assert.equal(h.writes(),5);assert.equal(solver.decode(h.raw()).selected,'A');
});
test('Unknown and noncanonical native SELECT options cannot become numeric zero or advance registration',async()=>{
 const h=await harness();const initial=solver.initial(),reading=h.get('reading').textContent;
 for(const [id,invalid]of [['x',['',' ','0x0','-0','+0','0.0','03','-3 ','00','NaN',0]],['y',['',' ','0x0','+0','3.0','6e0']],['angle',['',' ','-0','+0','0.0','3e1','030']],['selected',['',' A','B ','b','C\n',null]]]){
  const field=h.get(id);for(const v of invalid){field.value=v;await field.emit('change');assert.equal(h.writes(),0,id+' '+String(v));assert.equal(h.raw(),null);assert.equal(field.value,String(initial[id]));assert.equal(h.get('reading').textContent,reading)}
 }
 assert.match(h.get('status').textContent,/Unknown or invalid source option/);
 for(const [id,v]of [['x','0'],['y','-6'],['angle','30'],['selected','C']]){const f=h.get(id);f.value=v;await f.emit('change')}
 assert.equal(h.writes(),4);assert.deepEqual(solver.decode(h.raw()),{...initial,revision:4,x:0,y:-6,angle:30,selected:'C'});
 const prior=h.raw(),field=h.get('x');field.value='';await field.emit('change');assert.equal(h.writes(),4);assert.equal(h.raw(),prior);assert.equal(field.value,'0');
});
test('Native modeled report export includes exact parent/provenance and does not write; counterfeit and drift refuse',async()=>{
 const h=await harness(),x=h.get('selected');x.value='A';await x.emit('change');const raw=h.raw();
 await h.get('report').emit('click',{isTrusted:false});assert.equal(h.downloads.length,0);
 await h.get('report').emit('click');assert.equal(h.downloads.length,1);assert.equal(h.downloads[0].name,'ficontec-fictional-registration-report-1.json');
 const b=await fetch(h.downloads[0].href);assert.deepEqual(await b.json(),solver.report(solver.decode(raw)));
 assert.equal(h.raw(),raw);assert.equal(h.writes(),1);
 h.setRaw(solver.encode(solver.initial()));await h.get('report').emit('click');assert.equal(h.downloads.length,1);assert.equal(authority(h),'Read only');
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
  await h.get('reset').emit('click');await tick();assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).revision,1);assert.equal(reads,where==='setItem'?2:3);assert.equal(authority(h),'Read only');assert.equal(h.releases(),1);assert.match(h.get('status').textContent,/Write could not be confirmed/);assert.doesNotMatch(h.get('status').textContent,/Saved fictional registration revision/);await h.get('reset').emit('click');assert.equal(h.writes(),1);
 }
});
test('Actual record tray source witness synchronizes positive layout before RO, rejects subpixel/invalid backing across redraw paths',()=>{
 const rigSource=readFileSync(new URL('../src/lib/equipment/08-05/registration-rig.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'').replace(/export /g,'');
 let width=600,height=400,healthy=true,camera,ro,mo,controls,draws=0,gestureWitness,gestureEnabled,clears=0,backing=null,viewport=null,sizeCalls=0;
 const canvas={width:600,height:400,getBoundingClientRect:()=>({x:0,y:0,width,height})};
 const setSize=section('this.setSize = function (','this.getDrawingBufferSize = function (');
 const setViewport=section('this.setViewport = function (','this.getScissor = function (');
 assert.match(setSize,/canvas.width = Math.floor/);assert.match(setViewport,/multiplyScalar\( _pixelRatio \).round\(\)/);
 const pinnedSizing=new Function('canvas','T','sample',`let _width=canvas.width,_height=canvas.height,_pixelRatio=1,_viewport=new T.Vector4(),_currentViewport=new T.Vector4();const xr={isPresenting:false},output={setSize(){}},state={viewport:v=>sample(v.toArray())};this.xr=xr;${setSize}
${setViewport}
return {setSize:this.setSize.bind(this),setViewport:this.setViewport.bind(this),setRatio:v=>_pixelRatio=v}`);
 class Renderer{constructor(){this.ratio=1;this.sizing=pinnedSizing.call({},canvas,Three,v=>{viewport=v})}getContext(){return{isContextLost:()=>!healthy}}getPixelRatio(){return this.ratio}setPixelRatio(n){this.ratio=n;this.sizing.setRatio(n)}setSize(w,h){this.sizing.setSize(w,h,false);sizeCalls++;backing=[w,h]}setClearColor(){}render(scene,cam){cam.updateMatrixWorld();camera=cam;draws++}dispose(){}}
 class Controls{constructor(cam){this.cam=cam;this.target=new Three.Vector3();controls=this}addEventListener(k,f){this.change=f}removeEventListener(){}update(){this.cam.lookAt(this.target);this.change?.()}dispose(){}}
 const doc={documentElement:{dataset:{}},createElement:()=>({getContext:()=>new Proxy({font:'bold 42px Twentieth Century',measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*n*.58,actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.06}}},{get:(o,k)=>k in o?o[k]:()=>{}})})};
 const rig=new Function('T','OrbitControls','ports','offsets','angles','targets','createGesture','pickFrontmost','guardCanvasPointers','bindNativeOrbitPointers','document','window','ResizeObserver','MutationObserver',rigSource+'\nreturn createRig;')({...Three,WebGLRenderer:Renderer},Controls,solver.ports,solver.offsets,solver.angles,solver.targets,(c,w,fire,en)=>{gestureWitness=w;gestureEnabled=en;return {install(){},clear(){clears++},dispose(){}}},()=>null,()=>()=>{},(c,canvas,clear)=>({retire:clear,dispose(){c.dispose()}}),doc,{devicePixelRatio:1},class{constructor(cb){ro=cb}observe(){}disconnect(){}},class{constructor(cb){mo=cb}observe(){}disconnect(){}});
 const x=rig(canvas,()=>{},()=>true,()=>healthy),state=solver.initial();x.update(state,solver.solve(state));const before=gestureWitness(),n=draws,oldClears=clears;
 width=300;height=500;const pre=gestureWitness();assert.deepEqual(pre.box,{x:0,y:0,width:300,height:500});assert.deepEqual(pre.backing,[300,500]);assert.notDeepEqual(pre.projection,before.projection);assert.equal(draws,n+1);assert.ok(clears>oldClears);assert.equal(camera.aspect,.6);assert.equal(gestureEnabled(),true);
 ro();const after=gestureWitness();assert.deepEqual(after.projection,pre.projection);assert.deepEqual(after.backing,pre.backing);
 width=300.25;controls.change();assert.deepEqual(backing,[300.25,500]);assert.deepEqual(gestureWitness().backing,[300,500]);assert.equal(camera.aspect,300.25/500);assert.notDeepEqual(gestureWitness().projection,pre.projection);
 const orbit=controls.cam.position.toArray();const old=draws;
 for(const [w,h]of [[.25,.25],[0,500],[NaN,400],[400,Infinity]]){width=w;height=h;ro();mo();controls.change();x.update(state,solver.solve(state));assert.equal(gestureEnabled(),false);assert.equal(gestureWitness(),null);assert.equal(draws,old)}
 width=242.4;height=300;assert.equal(gestureEnabled(),true);assert.deepEqual(gestureWitness().backing,[242,300]);assert.deepEqual(controls.cam.position.toArray(),orbit);assert.equal(draws,old+1);
 healthy=false;width=227.4;ro();assert.equal(gestureWitness(),null);assert.equal(draws,old+1);healthy=true;mo();assert.deepEqual(gestureWitness().backing,[227,300]);assert.equal(draws,old+2);
 // Exact official actual2 same-layout desk case: native GL restores the full
 // floored drawing buffer; cached fractional CSS still requires setSize.
 width=570.8125;height=504;ro();const preRestore=gestureWitness(),beforeSize=sizeCalls,beforeDraw=draws;
 assert.deepEqual(preRestore.backing,[570,504]);assert.deepEqual(viewport,[0,0,571,504]);
 healthy=false;assert.equal(gestureWitness(),null);viewport=[0,0,canvas.width,canvas.height];
 healthy=true;x.invalidateGraphics();assert.equal(draws,beforeDraw);assert.equal(sizeCalls,beforeSize);assert.deepEqual(viewport,[0,0,570,504]);
 x.update(state,solver.solve(state));assert.equal(draws,beforeDraw+1);assert.equal(sizeCalls,beforeSize+1);assert.deepEqual(viewport,[0,0,571,504]);assert.deepEqual(gestureWitness().projection,preRestore.projection);assert.deepEqual(gestureWitness().camera,preRestore.camera);assert.deepEqual(gestureWitness().backing,preRestore.backing);
 x.update(state,solver.solve(state));assert.equal(sizeCalls,beforeSize+1);x.dispose();
});

test('Exact successful initial and denied-to-claim native lease status is truthful',async()=>{
 const h=await harness();assert.equal(authority(h),'Exclusive writer');assert.equal(h.get('status').textContent,'Exclusive writer ready; fictional registration loaded.');
 const peer=await harness(undefined,true);assert.equal(authority(peer),'Read only');assert.match(peer.get('status').textContent,/No exclusive lock/);
 await peer.get('claim').emit('click');await tick();assert.equal(authority(peer),'Exclusive writer');assert.equal(peer.get('status').textContent,'Exclusive writer ready; fictional registration loaded.');assert.equal(peer.writes(),0);
});

test('Invalid or inaccessible startup has no fabricated current geometry, no writes or exports',async()=>{
 for(const mode of ['corrupt','denied']){
  const h=await harness(storage=>{storage.getItem=()=>{if(mode==='denied')throw Error('Storage denied');return '{broken'}});
  assert.equal(authority(h),'Read only');assert.equal(h.get('reading').textContent,'No verified registration record.');assert.equal(h.get('comparison').textContent,'Current comparison unknown.');
  assert.equal(h.get('selection').textContent,'No current source marker selection.');assert.equal(h.get('x-minus').disabled,true);assert.equal(h.get('angle-plus').disabled,true);assert.equal(h.get('controls').disabled,true);
  assert.equal(h.get('save').disabled,true);assert.equal(h.get('report').disabled,true);assert.equal(h.get('file').disabled,true);assert.equal(h.get('model').hidden,true);assert.equal(h.get('x').value,'');assert.equal(h.get('angle').value,'');assert.equal(h.get('selected').value,'');assert.equal(h.graphics().draws,0);
  await h.get('x-minus').emit('click');await h.get('save').emit('click');await h.get('report').emit('click');assert.equal(h.writes(),0);assert.equal(h.downloads.length,0);
 }
});
test('Previously verified registration becomes explicitly last verified after corrupt peer, not current geometry',async()=>{
 const h=await harness();assert.match(h.get('reading').textContent,/^X -3 · Y 3 · turn 0° · revision 0$/);assert.equal(h.get('model').hidden,false);
 const before=h.graphics().draws;await h.peer('{invalid');await tick();
 assert.equal(authority(h),'Read only');assert.match(h.get('reading').textContent,/^Last verified snapshot, not current · X -3/);assert.match(h.get('comparison').textContent,/^Last verified snapshot, not current/);assert.match(h.get('selection').textContent,/^Last verified snapshot, not current/);assert.equal(h.get('chart-note').textContent,'Last verified geometry only; current record unknown.');assert.equal(h.get('model').hidden,false);
 assert.equal(h.get('x-minus').disabled,true);assert.equal(h.get('save').disabled,true);assert.equal(h.get('report').disabled,true);assert.equal(h.get('file').disabled,true);await h.get('x-minus').emit('click');await h.get('report').emit('click');assert.equal(h.writes(),0);assert.equal(h.downloads.length,0);assert.equal(h.graphics().draws,before);
});
test('Read-only peer invalidation labels last-known geometry; verified newer peer can update without writing',async()=>{
 const h=await harness(undefined,true);assert.equal(authority(h),'Read only');assert.match(h.get('reading').textContent,/^X -3 · Y 3 · turn 0° · revision 0$/);
 await h.peer('{bad');assert.match(h.get('reading').textContent,/^Last verified snapshot, not current/);
 const n=solver.transition(solver.initial(),'x',6);await h.peer(solver.encode(n));assert.equal(h.get('reading').textContent,'X 6 · Y 3 · turn 0° · revision 1');assert.match(h.get('selection').textContent,/Source B · nearest receiver/);assert.equal(authority(h),'Read only');assert.equal(h.writes(),0);
});
