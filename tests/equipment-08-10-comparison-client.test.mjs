import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import * as Three from 'three';
import * as solver from '../src/lib/equipment/08-10/comparison-ledger.mjs';
// Modeled lifecycle source tests. Not browser/native event evidence.
const source=readFileSync(new URL('../src/lib/equipment/08-10/comparison-client.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,'');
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
 new Function('solver','createRig','document','window','localStorage','navigator','const updateCharts=()=>{};const {key,initial,validate,encode,decode,decodeBytes,transition,solve,report,modes,amounts}=solver;'+source)(solver,createRig,document,window,localStorage,navigator);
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
 const b=delayed(),next=select(h,b.file);b.resolve(bytes(solver.transition(solver.initial(),'mode','left')));await next;
 assert.equal(h.get('consent').open,true);await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).mode,'left');
});
test('Modeled genuine exact-key B to A retires authority and releases before any later reset',async()=>{
 const h=await harness(),a=solver.encode(solver.initial());
 await h.peer(solver.encode(solver.transition(solver.initial(),'mode','left')));await h.peer(a);await tick();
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
 b.resolve(bytes(solver.transition(solver.initial(),'mode','left')));await second;assert.equal(h.get('consent').open,true);const status=h.get('status').textContent,note=h.get('import-note').textContent;
 a.reject(Error('stale rejected'));await first;assert.equal(h.get('status').textContent,status);assert.equal(h.get('import-note').textContent,note);
 await h.get('accept').emit('click');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).mode,'left');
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
 const h=await harness(),c=h.clears();await h.window.emit('blur',{target:h.get('mode')});await h.window.emit('blur',{isTrusted:false});assert.equal(h.clears(),c);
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
test('Native modeled mode, amount, apply and clear commit exactly once each; duplicate apply refused',async()=>{
 const h=await harness(),m=h.get('mode');m.value='left';await m.emit('change',{isTrusted:false});assert.equal(h.writes(),0);await m.emit('change');assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).mode,'left');
 const a=h.get('amount');a.value='3';await a.emit('change');assert.equal(h.writes(),2);assert.equal(solver.decode(h.raw()).amount,3);
 await h.get('apply').emit('click');assert.equal(h.writes(),3);assert.equal(solver.decode(h.raw()).applied,true);
 await h.get('apply').emit('click');assert.equal(h.writes(),3);await h.get('clear').emit('click');assert.equal(h.writes(),4);assert.equal(solver.decode(h.raw()).applied,false);
});
test('Malformed selector values never write or invent numeric zero',async()=>{
 const h=await harness(),r=solver.initial();for(const [id,values] of [['mode',['',' left','LEFT','left ',null,[]]],['amount',['',' ','0','0x1','1.0','+2','03','NaN',2]]]){const f=h.get(id);for(const v of values){f.value=v;await f.emit('change');assert.equal(h.writes(),0);assert.equal(f.value,String(r[id]))}}
});
test('Native modeled report export includes exact parent/provenance and does not write; counterfeit and drift refuse',async()=>{
 const h=await harness(),x=h.get('mode');x.value='left';await x.emit('change');const raw=h.raw();
 await h.get('report').emit('click',{isTrusted:false});assert.equal(h.downloads.length,0);
 await h.get('report').emit('click');assert.equal(h.downloads.length,1);assert.equal(h.downloads[0].name,'ultimus-fictional-allocation-report-1.json');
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
  await h.get('reset').emit('click');await tick();assert.equal(h.writes(),1);assert.equal(solver.decode(h.raw()).revision,1);assert.equal(reads,where==='setItem'?2:3);assert.equal(authority(h),'Read only');assert.equal(h.releases(),1);assert.match(h.get('status').textContent,/Write could not be confirmed/);assert.doesNotMatch(h.get('status').textContent,/Saved fictional allocation revision/);await h.get('reset').emit('click');assert.equal(h.writes(),1);
 }
});
