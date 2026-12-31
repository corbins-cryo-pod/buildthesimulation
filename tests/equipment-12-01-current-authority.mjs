import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import * as solver from '../public/equipment/12-01/solver.mjs';
import {KEY,FIXTURE,SOURCES,LIMIT,MAX_BYTES,createCodec,encodeUnits,canonicalUTF8,createCustody} from '../public/equipment-prototypes/12-01/current/session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from '../public/equipment-prototypes/12-01/current/pointer.mjs';
import {buildRig,ASSETS,VIEWS,fixedView} from '../public/equipment-prototypes/12-01/current/rig.mjs';
const source=readFileSync(new URL('../public/equipment-prototypes/12-01/current/app.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,[a,b]);return source.slice(i,j)};
const bytes=k=>readFileSync(new URL('../public'+SOURCES[k].path,import.meta.url)),codec=createCodec(solver,JSON.parse(bytes('plan')),JSON.parse(bytes('archive')),JSON.parse(bytes('verification')));
const A=codec.appendRaw(null,{action:'cycle',value:null}),B=codec.appendRaw(A,{action:'cycle',value:null}),ids=['fixture','revision','ideal-field','spacing','scale','disparity','floor','point','sequence','source','field','lease-label','feature'];
function event(target,trust=true,extra={}){return{isTrusted:trust,target,currentTarget:target,stopped:false,prevented:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra}}
function setup({begin=true,ready=true,raw=A,owner=true}={}){
 let reads=0,writes=0,draws=0,lock=owner,loss=false;const callbacks=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',replaceChildren(){},setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){if(k==='hidden')this.hidden=false;else delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
 const $=id=>{if(!dom.has(id))dom.set(id,el(id));return dom.get(id)};
 const canvas=$('model'),chart=$('chart'),file=$('file'),dialog=$('consent'),docRoot={dataset:{theme:'light'}},document={documentElement:docRoot};canvas.isConnected=true;canvas.ownerDocument=document;canvas.hasAttribute=()=>false;
 dialog.open=false;dialog.close=()=>dialog.open=false;
 const svg=[$('left'),$('right')],visuals=[canvas,chart],all=[el('operation'),el('export'),el('import')],root={dataset:{}},rig={root:{visible:true}},orbit={enabled:true},context={canvas,isContextLost:()=>loss},scene={background:{isColor:true,clone(){return{setStyle(){return this}}}},children:[]},camera={};
 const renderer={domElement:canvas,getContext:()=>context,getRenderTarget:()=>null,getScissorTest:()=>false,getClearAlpha:()=>1,dispose(){},render(s,c){assert.equal(s,scene);assert.equal(c,camera);draws++}};
 const win={addEventListener(type,fn){if(!themeHandlers.has(type))themeHandlers.set(type,[]);themeHandlers.get(type).push(fn)},removeEventListener(){},dispatchEvent(e){for(const f of themeHandlers.get(e.type)||[])f(e)}};
 const env={window:win,document,MutationObserver:class{constructor(f){this.f=f}observe(){}},getComputedStyle(){return{getPropertyValue(){return '#e4d9c4'}}},Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>{callbacks.push(f);return callbacks.length},cancelAnimationFrame(){}};
 vm.runInNewContext(shared,env);win.BTSViewer=env.BTSViewer;
 const d={canvas,chart,svg,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window:win,$,all,ids,ready,begin,owner,createCustody,codec,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,release:()=>lock=false};
 const candidate=new Function('d',`const {canvas,chart,svg,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window,$,all,ids,createCustody,codec,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;let terminal=false,sourceOK=d.ready,held=d.owner,release=()=>d.release(),forensic=null,projected={},pending=null,choice=null,arm=null,down=null,chartDown=null,viewEpoch=0,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;let retireOrbit=()=>{},retireLayout=()=>{},feature="";const allControls=()=>all;
 ${part(' function releaseWriter()',' const auth=createCustody')}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});if(d.begin){const t=auth.begin();auth.bind(codec,t);}
 ${part(' function fail(',' function say(')}
 ${part(" window.addEventListener('storage'"," function show(")}
 ${part('  window.BTSViewer.attach(renderer);','  const removeGuard=')}
 return{auth,gate,grant(){held=true},setTheme(q,o){queue=q;observer=o},get terminal(){return terminal},get lostObserved(){return lostObserved}};`)(d);
 return{candidate,canvas,chart,visuals,root,rig,orbit,all,renderer,scene,camera,storage,session,win,document,docRoot,callbacks,listeners,peer:v=>raw=v,lost:x=>loss=x,get reads(){return reads},get writes(){return writes},get draws(){return draws},get lock(){return lock},get raw(){return raw}};
}
function neutral(h){assert.equal(h.root.dataset.authority,'false');assert.equal(h.root.dataset.phase,'unknown');assert.ok(h.visuals.every(c=>c.hidden&&c['aria-hidden']==='true'));assert.equal(h.rig.root.visible,false);assert.equal(h.orbit.enabled,false);assert.ok(h.all.every(b=>b.disabled));assert.equal(h.lock,false)}
test('actual extracted final attached renderer, original shared RAF healthy and stale pre-notification B never draws/writes',()=>{
 const h=setup();h.renderer.render(h.scene,h.camera);assert.equal(h.draws,1);h.docRoot.dataset.theme='dark';h.win.dispatchEvent({type:'bts:themechange'});assert.equal(h.callbacks.length,1);h.callbacks.shift()(12);assert.equal(h.draws,2);
 h.docRoot.dataset.theme='light';h.win.dispatchEvent({type:'bts:themechange'});h.peer(B);h.callbacks.shift()(13);assert.equal(h.draws,2);assert.equal(h.writes,0);assert.equal(h.raw,B);neutral(h);let before=h.reads;h.renderer.render(h.scene,h.camera);assert.equal(h.reads,before);assert.equal(h.draws,2);
});
test('actual extracted native loss handler blocks synthetic events before vendor, real pre-event context loss immediately retires with no write',()=>{
 let h=setup(),lost=h.listeners.get('model:webglcontextlost'),restore=h.listeners.get('model:webglcontextrestored');assert.equal(lost.capture,true);assert.equal(restore.capture,true);let e=event(h.canvas,false);lost.h(e);assert.equal(e.stopped,true);assert.equal(h.candidate.terminal,false);
 e=event(h.canvas,false);restore.h(e);assert.equal(e.stopped,true);h.renderer.render(h.scene,h.camera);assert.equal(h.draws,1);h.lost(true);h.renderer.render(h.scene,h.camera);assert.equal(h.draws,1);assert.equal(h.writes,0);assert.equal(h.raw,A);neutral(h);e=event(h.canvas);lost.h(e);assert.equal(e.prevented,true);assert.equal(h.candidate.lostObserved,true);
 h=setup();h.lost(true);lost=h.listeners.get('model:webglcontextlost');e=event(h.canvas);lost.h(e);assert.equal(e.prevented,true);assert.equal(h.writes,0);neutral(h);
});
test('actual extracted capture storage early A→null, clear, B→A retire before any own getter and deferred theme native task canceled',()=>{
 for(const opts of [{begin:false,ready:false},{begin:true,ready:true}])for(const p of [{key:KEY,newValue:null},{key:null,newValue:null},{key:KEY,newValue:B}]){
  const h=setup(opts);let q=[],canceled=[],paint=0;const deferred=deferredTheme({schedule:cb=>{q.push(cb);return 4},cancel:id=>canceled.push(id),apply:()=>{paint++;h.renderer.render(h.scene,h.camera)}});h.candidate.setTheme(deferred,{disconnect(){}});const reads=h.reads;deferred.request();deferred.request();assert.equal(q.length,1);assert.equal(h.reads,reads);
  h.win.dispatchEvent({type:'storage',isTrusted:true,currentTarget:h.win,storageArea:h.storage,...p});neutral(h);assert.equal(h.reads,reads);assert.equal(h.writes,0);assert.deepEqual(canceled,[4]);q[0]();deferred.request();assert.equal(paint,0);assert.equal(h.reads,reads);assert.equal(h.candidate.auth.begin().known,false);
 }
 const h=setup(),n=h.reads;for(const e of [{isTrusted:false,storageArea:h.storage,key:null,newValue:null},{isTrusted:true,storageArea:h.session,key:KEY,newValue:B},{isTrusted:true,storageArea:{},key:KEY,newValue:B}])h.win.dispatchEvent({type:'storage',currentTarget:h.win,...e});assert.equal(h.reads,n);assert.equal(h.candidate.terminal,false);
});
test('actual pagehide exact native current Window and Window or Document target only',()=>{
 for(const [good,extra]of [[false,{isTrusted:false}],[false,{target:{}}],[false,{currentTarget:{}}],[true,{}],[true,{documentTarget:true}]]){
  const h=setup();const target=extra.documentTarget?h.document:h.win;h.win.dispatchEvent({type:'pagehide',isTrusted:true,currentTarget:h.win,target,...extra});assert.equal(h.candidate.terminal,good);if(good)neutral(h);assert.equal(h.writes,0);
 }
});
test('exact original verified source bytes and same-length mutation refusal before returned source authority',async()=>{
 const v=SOURCES.solver,b=bytes('solver');let reads=0;const payload=await verifiedBytes(v.path,v.bytes,v.sha256,async(path,opt)=>{assert.equal(path,v.path);assert.deepEqual(opt,{credentials:'same-origin',cache:'no-store'});reads++;return new Response(b) });assert.equal(reads,1);assert.deepEqual(Buffer.from(payload),b);
 const poison=Buffer.from(b);poison[poison.length-1]^=1;await assert.rejects(verifiedBytes(v.path,v.bytes,v.sha256,async()=>new Response(poison)),/hash mismatch/);
 let resolve,live=true;const held=verifiedBytes(v.path,v.bytes,v.sha256,async()=>({ok:true,arrayBuffer:()=>new Promise(r=>resolve=r)}),()=>live);await Promise.resolve();live=false;resolve(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));await assert.rejects(held,/retired/);
});
test('exact extracted startup storage accessor/getItem denied before any source request, early event while actual modeled native body held',async()=>{
 const full=source.slice(source.indexOf('export async function startV12(){')).replace('export async function','async function').replace("if(typeof document!=='undefined')startV12();",'');
 async function mount(mode,early){
  let reads=0,writes=0,requests=0,context=0,blob=0,locks=0,raw=A;const dom=new Map(),handlers=new Map(),pending=[];
  const node=()=>({dataset:{},hidden:false,disabled:false,value:'',textContent:'',open:false,setAttribute(){},removeAttribute(){},replaceChildren(){},addEventListener(){},close(){this.open=false},getContext(){context++;throw Error('unexpected renderer')}});
  const root={dataset:{},querySelector(k){if(!dom.has(k))dom.set(k,node());return dom.get(k)},querySelectorAll(){return []}},storage={getItem(){reads++;if(mode==='getItem')throw Error('denied');return raw},setItem(){writes++;throw Error('unexpected write')}},session={};
  const window={get localStorage(){if(mode==='accessor')throw Error('denied');return storage},sessionStorage:session,addEventListener(k,f,c){handlers.set(k,{f,c})}},document={getElementById:()=>root,addEventListener(){},removeEventListener(){}};
  const nativeVerify=(path,size,hash,fetcher,admit)=>verifiedBytes(path,size,hash,async()=>{requests++;return{ok:true,arrayBuffer:()=>new Promise(r=>pending.push({path,r}))}},admit);
  const fn=new Function('window','document','KEY','SOURCES','ids','svgIds','allActions','createCustody','trustedAt','sourceStorageEvent','verifiedBytes','navigator','URL',full+';return startV12()');
  const p=fn(window,document,KEY,SOURCES,ids,['left','right'],['cycle','view','center','reset','seal'],createCustody,trustedAt,sourceStorageEvent,nativeVerify,{locks:{request(){locks++;throw Error('unexpected lock')}}},{createObjectURL(){blob++;throw Error('unexpected Blob')}});
  if(mode==='accessor'||mode==='getItem'){await p;assert.equal(requests,0);assert.equal(context,0);assert.equal(blob,0);assert.equal(locks,0);assert.equal(writes,0);assert.equal(root.dataset.phase,'unknown');return}
  await Promise.resolve();assert.equal(pending.length,1);assert.equal(handlers.get('storage').c,true);
  if(mode==='silent'||mode==='depart'){if(mode==='silent'){raw=B;const held=pending[0],v=bytes(Object.keys(SOURCES).find(k=>SOURCES[k].path===held.path));held.r(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength));await p;assert.equal(raw,B)}else{handlers.get('pagehide').f({isTrusted:true,currentTarget:window,target:window});const held=pending[0],v=bytes(Object.keys(SOURCES).find(k=>SOURCES[k].path===held.path));held.r(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength));await p;assert.equal(raw,A)}assert.equal(requests,1);assert.equal(blob,0);assert.equal(context,0);assert.equal(locks,0);assert.equal(writes,0);assert.equal(root.dataset.phase,'unknown');return}
  const before=reads;
  handlers.get('storage').f({isTrusted:true,currentTarget:window,storageArea:storage,key:early.key,newValue:early.newValue});assert.equal(reads,before);assert.equal(root.dataset.phase,'unknown');
  for(const b of pending){const k=Object.keys(SOURCES).find(k=>SOURCES[k].path===b.path),v=bytes(k);b.r(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))}await p;
  assert.equal(blob,0);assert.equal(context,0);assert.equal(locks,0);assert.equal(writes,0);assert.equal(raw,A);assert.equal(reads,before);
 }
 await mount('accessor');await mount('getItem');await mount('silent');await mount('depart');for(const e of [{key:KEY,newValue:null},{key:null,newValue:null},{key:KEY,newValue:B}])await mount('normal',e);
});
test('actual extracted trusted File input/change and nonblocking consent, asynchronous stale raw and stale affirmative never overwrite',async()=>{
 function mount(){
  let raw=A,writes=0,terminal=false;const fields=new Map(),handlers=new Map(),messages=[],dialog={open:false,showModal(){this.open=true},close(){this.open=false},contains(){return false},addEventListener(k,f){handlers.set('consent:'+k,f)}};
  const file={value:'',files:[],addEventListener(k,f){handlers.set('file:'+k,f)}};
  const $=id=>{if(id==='file')return file;if(!fields.has(id))fields.set(id,{disabled:false,textContent:'',focus(){},addEventListener(k,f){handlers.set(id+':'+k,f)}});return fields.get(id)};
  const storage={getItem:()=>raw,setItem(k,v){writes++;raw=v}},auth=createCustody({storage,holds:()=>!terminal,onWithdraw(){terminal=true}});const t=auth.begin();auth.bind(codec,t);
  const gate=(t=null,w=false,valid=true)=>{if(terminal)return null;const a=auth.current();return a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!t||auth.same(t,w))?a:null};
  const d={file,dialog,$,allControls:()=>[],gate,auth,codec,canonicalUTF8,MAX_BYTES,trustedAt,refresh(){},say:x=>messages.push(x),rig:{pose(){}},setCamera(){},retireGesture(){},fail(){terminal=true}};
  const f=new Function('d',`const{file,dialog,$,allControls,gate,auth,codec,canonicalUTF8,MAX_BYTES,trustedAt,refresh,say,rig,setCamera,retireGesture,fail}=d;let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;function trusted(e,t,w=false,v=true){return trustedAt(e,t)&&e.target===t&&!pending?gate(null,w,v):null}
  ${part(' function showConsent('," $('report').addEventListener")}
  return{get pending(){return pending}};`)(d);
  let waiting;const target=chainRaw(B);function chainRaw(x){const u=new TextEncoder().encode(x);return new class extends File{constructor(){super([u],"exact.json")}arrayBuffer(){return new Promise(resolve=>waiting=()=>resolve(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)))}}}
  function choose(trust=true,selected=target){file.files=[selected];handlers.get('file:click')(event(file,trust));handlers.get('file:input')(event(file,trust));return handlers.get('file:change')(event(file,trust))}
  return{f,file,dialog,choose,release:()=>waiting?.(),peer:v=>raw=v,affirm:trust=>handlers.get('affirm:click')(event($('affirm'),trust)),cancel:()=>handlers.get('cancel:click')(event($('cancel'))),get writes(){return writes},get raw(){return raw},waiting:()=>!!waiting};
 }
 let h=mount();await h.choose(false);assert.equal(h.waiting(),false);assert.equal(h.writes,0);
 h=mount();let wait=h.choose();assert.ok(h.waiting());h.peer(B);h.release();await wait;assert.equal(h.dialog.open,false);assert.equal(h.writes,0);assert.equal(h.raw,B);
 h=mount();wait=h.choose();h.release();await wait;assert.equal(h.dialog.open,true);h.affirm(false);assert.equal(h.writes,0);h.peer(B);h.affirm(true);assert.equal(h.writes,0);assert.equal(h.raw,B);
 h=mount();wait=h.choose();h.release();await wait;h.cancel();assert.equal(h.writes,0);assert.equal(h.raw,A);assert.equal(h.dialog.open,false);
 h=mount();wait=h.choose();h.release();await wait;h.affirm(true);assert.equal(h.writes,1);assert.equal(h.raw,B);
 for(const raw of [new Uint8Array([239,187,191,...new TextEncoder().encode(B)]),new Uint8Array([0xc3,0x28]),new TextEncoder().encode(' '+B),new TextEncoder().encode(B.replace('"schema":','"schema":"wrong","schema":'))]){h=mount();await h.choose(true,new File([raw],'exact.json'));assert.equal(h.dialog.open,false);assert.equal(h.writes,0);assert.equal(h.raw,A)}
 h=mount();await h.choose(true,new File([new TextEncoder().encode(B)],'exact.json'));assert.equal(h.dialog.open,true);h.affirm(true);assert.equal(h.raw,B);assert.equal(h.writes,1);
});
test('actual extracted native lock offer after retirement or stale bootstrap cannot grant writer',async()=>{
 function mount(){let callback,refresh=0,eligible=true;const d={KEY,navigator:{locks:{request(k,o,f){assert.equal(k,KEY);assert.deepEqual(o,{mode:'exclusive',ifAvailable:true});callback=f;return Promise.resolve()}}},bootCurrent:()=>eligible,checkContext:()=>eligible,refresh:()=>refresh++};
 const f=new Function('d',`const{KEY,navigator,bootCurrent,checkContext,refresh}=d;let terminal=false,held=false,release=null,leaseStatus='';${part('  if(!terminal&&navigator.locks?.request)',' }catch{if(!terminal)fail(')}return{retire(){terminal=true},get held(){return held},get release(){return release}};`)(d);return{f,offer:x=>callback(x),deny:()=>eligible=false,get refresh(){return refresh}}}
 let h=mount();h.f.retire();await h.offer({name:KEY});assert.equal(h.f.held,false);assert.equal(h.f.release,null);
 h=mount();h.deny();await h.offer({name:KEY});assert.equal(h.f.held,false);assert.equal(h.f.release,null);
 h=mount();await h.offer(null);assert.equal(h.f.held,false);h=mount();const p=h.offer({name:KEY});assert.equal(h.f.held,true);assert.equal(typeof h.f.release,'function');h.f.release();await p;
});
test('exact pinned original OrbitControls native per-instance tracked event type and compatible modality admission, genuine sequential mouse, pen and multi-touch preserved',()=>{
 assert.equal(T.REVISION,'182');
 function Target(){const listeners=new Map();return {listeners,addEventListener(type,fn,options){const cap=options===true||options?.capture===true,a=listeners.get(type)||[];if(!a.some(v=>v.fn===fn&&v.cap===cap))a.push({fn,cap});listeners.set(type,a)},removeEventListener(type,fn,options){const cap=options===true||options?.capture===true;listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn||x.cap!==cap))},dispatch(type,e){e.type=type;e.currentTarget=this;for(const v of [...(listeners.get(type)||[])].sort((a,b)=>Number(b.cap)-Number(a.cap))){if(e.stopped)break;v.fn(e)}return e}}}
 function fixture(protectedInput){
  const doc=Target(),canvas=Target(),active=new Set(),capture=[],release=[];Object.assign(canvas,{ownerDocument:doc,isConnected:true,getRootNode:()=>doc,style:{},clientWidth:300,clientHeight:200,setPointerCapture(id){if(!active.has(id))throw Error('inactive pointer '+id);capture.push(id)},releasePointerCapture(id){release.push(id)},hasPointerCapture(id){return active.has(id)&&capture.includes(id)&&!release.includes(id)}});
  const cam=new T.PerspectiveCamera(35,1.5,.003,5);cam.position.set(0,0,2);
  const remove=protectedInput?guardCanvasPointers(canvas):()=>{},o=new OrbitControls(cam,canvas),dispose=protectedInput?bindNativeOrbitPointers(o,canvas):()=>o.dispose();
  function input(node,type,trust,id,kind='mouse',xy=[100,70]){const e=event(node,trust,{target:canvas,pointerId:id,pointerType:kind,clientX:xy[0],clientY:xy[1],pageX:xy[0],pageY:xy[1],button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,ctrlKey:false,metaKey:false,shiftKey:false});if(trust&&type==='pointerdown')active.add(id);node.dispatch(type,e);if(trust&&['pointerup','pointercancel'].includes(type))active.delete(id);return e}
  return {canvas,doc,o,cam,active,capture,release,input,close(){dispose();remove()}};
 }
 let h=fixture(false);assert.throws(()=>h.input(h.canvas,'pointerdown',false,123),/inactive pointer/);h.close();
 for(const k of ['mouse','pen','touch']){
  h=fixture(true);assert.equal(h.input(h.canvas,'pointerdown',false,123,k).stopped,true);h.input(h.canvas,'pointerdown',true,1,k);assert.deepEqual(h.o._pointers,[1]);const a=h.cam.position.toArray();
  h.input(h.doc,'pointermove',false,1,k,[150,90]);h.input(h.doc,'pointerup',false,1,k);h.input(h.doc,'pointerup',true,1,k==='mouse'?'pen':'mouse');assert.deepEqual(h.cam.position.toArray(),a);assert.deepEqual(h.o._pointers,[1]);
  h.input(h.doc,'pointermove',true,1,k,[150,90]);assert.notDeepEqual(h.cam.position.toArray(),a);h.input(h.doc,'pointerup',true,1,k);assert.deepEqual(h.o._pointers,[]);assert.deepEqual(h.release,[1]);h.close();
 }
 for(const competing of ['touch','pen','mouse']){
  h=fixture(true);h.input(h.canvas,'pointerdown',true,1,'mouse');const a=h.cam.position.toArray();h.input(h.canvas,'pointerdown',true,2,competing);assert.deepEqual(h.o._pointers,[1]);h.input(h.doc,'pointermove',true,2,competing,[130,100]);h.input(h.doc,'pointerup',true,2,competing);assert.deepEqual(h.o._pointers,[1]);assert.deepEqual(h.cam.position.toArray(),a);h.input(h.doc,'pointerup',true,1,'mouse');assert.deepEqual(h.o._pointers,[]);
  h.input(h.canvas,'pointerdown',true,3,'pen');h.input(h.canvas,'pointercancel',true,3,'pen');assert.deepEqual(h.o._pointers,[]);h.close();
 }
 h=fixture(true);h.input(h.canvas,'pointerdown',true,1,'touch',[100,70]);h.input(h.canvas,'pointerdown',true,2,'touch',[130,90]);assert.deepEqual(h.o._pointers,[1,2]);const before=h.cam.position.toArray();h.input(h.doc,'pointermove',true,2,'touch',[165,103]);assert.notDeepEqual(h.cam.position.toArray(),before);h.input(h.doc,'pointerup',true,2,'touch');assert.deepEqual(h.o._pointers,[1]);h.input(h.canvas,'pointercancel',true,1,'touch');assert.deepEqual(h.o._pointers,[]);h.close();
 h=fixture(true);const wheelStart=h.cam.position.toArray();const fakeWheel=event(h.canvas,false,{deltaY:-100,deltaMode:0,clientX:150,clientY:100,ctrlKey:false});h.canvas.dispatch('wheel',fakeWheel);assert.equal(fakeWheel.stopped,true);assert.deepEqual(h.cam.position.toArray(),wheelStart);const nativeWheel=event(h.canvas,true,{deltaY:-100,deltaMode:0,clientX:150,clientY:100,ctrlKey:false});h.canvas.dispatch('wheel',nativeWheel);assert.notDeepEqual(h.cam.position.toArray(),wheelStart);h.close();
 assert.ok(source.indexOf('guardCanvasPointers(canvas)')<source.indexOf('new OrbitControls(camera,canvas)')&&source.indexOf('new OrbitControls(camera,canvas)')<source.indexOf('bindNativeOrbitPointers(orbit,canvas,retireUnheld)'));
});

test('actual pinned instance native wheel/Control and cleanup-only unheld mouse/pen, synthetic keyboard/direct-wheel refused; native paths equivalent to raw r182',()=>{
 function Target(){const listeners=new Map();return {listeners,addEventListener(type,fn,options){const cap=options===true||options?.capture===true,a=listeners.get(type)||[];if(!a.some(v=>v.fn===fn&&v.cap===cap))a.push({fn,cap});listeners.set(type,a)},removeEventListener(type,fn,options){const cap=options===true||options?.capture===true;listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn||x.cap!==cap))},dispatch(type,e){e.type=type;e.currentTarget=this;for(const v of [...(listeners.get(type)||[])].sort((a,b)=>Number(b.cap)-Number(a.cap))){if(e.stopped)break;v.fn(e)}return e}}}
 function fixture(protectedInput){const doc=Target(),canvas=Target();let capture=false;let retired=[];Object.assign(canvas,{ownerDocument:doc,isConnected:true,getRootNode:()=>doc,style:{},clientWidth:300,clientHeight:200,setPointerCapture(){capture=true},releasePointerCapture(){capture=false},hasPointerCapture(){return capture}});const c=new T.OrthographicCamera(-.2,.2,.15,-.15,.001,5);c.position.set(.326,.30,.34);const guard=protectedInput?guardCanvasPointers(canvas):()=>{},o=new OrbitControls(c,canvas);o.target.set(.326,.02,.082);o.update();const dispose=protectedInput?bindNativeOrbitPointers(o,canvas,e=>retired.push([e.pointerId,e.pointerType,e.buttons])):()=>o.dispose();const snapshot=()=>{c.updateMatrixWorld(true);return {p:c.position.toArray(),q:c.quaternion.toArray(),zoom:c.zoom,m:c.matrixWorld.toArray()}};
 const key=(type,trust=true,extra={})=>doc.dispatch(type,event(doc,trust,{type,key:'Control',target:canvas,...extra}));const wheel=(trust=true,extra={})=>canvas.dispatch('wheel',event(canvas,trust,{deltaY:-100,deltaMode:0,clientX:150,clientY:100,ctrlKey:true,...extra}));const pointer=(node,type,kind='mouse',extra={})=>node.dispatch(type,event(node,true,{target:canvas,pointerId:7,pointerType:kind,isPrimary:true,clientX:type==='pointerdown'?100:130,clientY:type==='pointerdown'?70:90,pageX:type==='pointerdown'?100:130,pageY:type==='pointerdown'?70:90,button:type==='pointerdown'?0:-1,buttons:type==='pointerdown'?1:0,ctrlKey:false,metaKey:false,shiftKey:false,...extra}));
 return {doc,canvas,c,o,key,wheel,pointer,snapshot,retired,lose(){capture=false},close(){dispose();guard()}}}
 let raw=fixture(false),safe=fixture(true);const start=safe.snapshot();safe.key('keydown',false);assert.equal(safe.o._controlActive,false);safe.o._interceptControlDown(event(safe.doc,false,{type:'keydown',key:'Control',target:safe.canvas}));assert.equal(safe.o._controlActive,false);safe.o._onMouseWheel(event(safe.canvas,false,{type:'wheel',deltaY:-100,deltaMode:0,clientX:150,clientY:100,ctrlKey:true}));assert.deepEqual(safe.snapshot(),start);safe.key('keydown',true,{target:{ownerDocument:{}}});assert.equal(safe.o._controlActive,false);
 raw.key('keydown');safe.key('keydown');assert.equal(safe.o._controlActive,true);assert.equal(raw.o._controlActive,true);safe.key('keyup',false);assert.equal(safe.o._controlActive,true);raw.wheel();safe.wheel();assert.deepEqual(safe.snapshot(),raw.snapshot());raw.key('keyup');safe.key('keyup');assert.equal(safe.o._controlActive,false);raw.wheel();safe.wheel();assert.deepEqual(safe.snapshot(),raw.snapshot());assert.notDeepEqual(safe.snapshot(),start);raw.close();safe.key('keydown');assert.equal(safe.o._controlActive,true);const foreign=()=>{};safe.doc.addEventListener('keyup',foreign,true);safe.close();assert.equal(safe.o._controlActive,false);assert.equal(safe.doc.listeners.get('keyup').length,1);assert.equal(safe.doc.listeners.get('keyup')[0].fn,foreign);assert.equal(safe.doc.listeners.get('keydown').length,0);
 for(const kind of ['mouse','pen']){safe=fixture(true);const a=safe.snapshot();safe.pointer(safe.canvas,'pointerdown',kind);safe.lose();safe.pointer(safe.doc,'pointermove',kind,{pointerId:8});assert.deepEqual(safe.snapshot(),a);assert.deepEqual(safe.o._pointers,[7]);safe.pointer(safe.doc,'pointermove',kind,{pointerType:kind==='mouse'?'pen':'mouse'});assert.deepEqual(safe.o._pointers,[7]);safe.pointer(safe.doc,'pointermove',kind);assert.deepEqual(safe.snapshot(),a);assert.deepEqual(safe.retired,[[7,kind,0]]);assert.deepEqual(safe.o._pointers,[]);assert.equal(safe.o.state,-1);safe.pointer(safe.canvas,'pointerdown',kind);safe.lose();safe.pointer(safe.doc,'pointermove',kind,{buttons:1});assert.notDeepEqual(safe.snapshot(),a);safe.pointer(safe.doc,'pointerup',kind,{button:0});safe.close()}
 safe=fixture(true);const a=safe.snapshot();safe.pointer(safe.canvas,'pointerdown','touch');safe.pointer(safe.doc,'pointermove','touch');assert.notDeepEqual(safe.snapshot(),a);assert.deepEqual(safe.retired,[]);safe.pointer(safe.doc,'pointerup','touch',{button:0});safe.close();
});


test('actual integrated original V12 zoom selector plus pinned guarded r182: unchanged touch succeeds, pinch and mixed-button ABA retire source without extra draws or up reads',async()=>{
 function Target(o){const listeners=new Map();return Object.assign(o,{listeners,addEventListener(type,fn,options){const cap=options===true||options?.capture===true,a=listeners.get(type)||[];if(!a.some(v=>v.fn===fn&&v.cap===cap))a.push({fn,cap});listeners.set(type,a)},removeEventListener(type,fn,options){const cap=options===true||options?.capture===true;listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn||x.cap!==cap))},dispatch(type,e){e.type=type;e.currentTarget=this;for(const v of [...(listeners.get(type)||[])].sort((a,b)=>Number(b.cap)-Number(a.cap))){if(e.stopped)break;v.fn(e)}return e}})}
 async function mount(){
  const h=setup({raw:null}),canvas=Target(h.canvas),doc=Target(h.document),rect={left:0,top:0,right:600,bottom:450,width:600,height:450},host={getBoundingClientRect:()=>({width:rect.width,height:rect.height})},captured=new Set();doc.elementFromPoint=()=>canvas;Object.assign(canvas,{ownerDocument:doc,isConnected:true,style:{},clientWidth:600,clientHeight:450,width:600,height:450,getRootNode:()=>doc,getBoundingClientRect:()=>rect,setPointerCapture(id){captured.add(id)},hasPointerCapture:id=>captured.has(id),releasePointerCapture(id){captured.delete(id)}});
  const db=bytes('model'),hb=gunzipSync(bytes('history')),rig=buildRig(T,db,hb,JSON.parse(bytes('interaction'))),camera=new T.OrthographicCamera(-.25,.25,.25,-.25,.001,5);
  const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas),calls=[],fields=new Map();let enabled=false,cameraDraws=0,retire;
  const $=id=>{if(!fields.has(id))fields.set(id,{textContent:''});return fields.get(id)},d={canvas,host,document:doc,T,rig,camera,orbit,fixedView,gate:h.candidate.gate,trusted:(e,t,w=false)=>trustedAt(e,t)&&e.target===t?h.candidate.gate(null,w):null,trustedAt,pointerCanvasPoint,pointerTypes:['mouse','pen','touch'],draw(){if(!enabled)return;camera.updateMatrixWorld(true);if(h.candidate.gate()){cameraDraws++;h.renderer.render(h.scene,h.camera)}},fail:m=>{throw Error(m)},act(action,value,a){calls.push([action,value]);assert.equal(h.candidate.auth.apply({action,value},a).ok,true)},$,renderer:{setSize(w,z){canvas.width=w;canvas.height=z}}};
  const f=new Function('d',`const {canvas,host,document,T,rig,camera,orbit,fixedView,gate,trusted,trustedAt,pointerCanvasPoint,pointerTypes,draw,fail,act,$,renderer}=d;let down=null,chartDown=null,viewEpoch=0,asset='direct',view='controls',fieldWidth=.14,lastViewport=null,terminal=false,cameraReady=false,feature='';${part(' function retireGesture()',' function hide(')}${part(' function cameraProjection()',' function configure(')}${part(' const rectArray=',' // Separate inert SVG coordinate input.')}${part('  const layoutChanged=','  const resize=')}${part('  const resize=','  resizeObserver=')}return{setCamera,resize,hit,orbitChanged,retireUnheld,get pending(){return down}};`)(d);
  // In product source the source canvas handlers precede OrbitControls' bubble
  // callbacks. Move only these observed modeled listener slots into that order.
  for(const type of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture']){const a=canvas.listeners.get(type)||[];const vendor=[orbit._onPointerDown,orbit._onPointerUp,orbit._onPointerMove];a.sort((x,y)=>Number(vendor.includes(x.fn))-Number(vendor.includes(y.fn)))}
  retire=bindNativeOrbitPointers(orbit,canvas,f.retireUnheld);orbit.enableDamping=false;orbit.enablePan=true;orbit.addEventListener('change',f.orbitChanged);f.setCamera(h.candidate.auth.current(),'direct','controls');f.resize();camera.updateMatrixWorld(true);enabled=true;
  const marker=rig.direct.nodes[10],bb=new T.Box3().setFromObject(marker,true),p=bb.getCenter(new T.Vector3());p.z=bb.max.z;const n=p.project(camera),mid=[(n.x+1)*300,(1-n.y)*225];
  const probe=xy=>f.hit(event(canvas,true,{pointerId:3,pointerType:'touch',clientX:xy[0],clientY:xy[1]}),rect);
  let xy=null;for(let radius=0;radius<=35&&!xy;radius++)for(let dx=-radius;dx<=radius&&!xy;dx++)for(let dy=-radius;dy<=radius&&!xy;dy++){const q=[mid[0]+dx,mid[1]+dy],h=probe(q);if(h?.nodeIndex===10&&h.action==='cycle'&&[-.4,0,.4].every(x=>[-.4,0,.4].every(y=>probe([q[0]+x,q[1]+y])?.sourceUUID===h.sourceUUID)))xy=q}
  assert.ok(xy,'actual robust original zoom primitive');
  const snapshot=()=>({zoom:camera.zoom,m:camera.projectionMatrix.elements.slice()}),sameProjection=(a,b)=>Object.is(a.zoom,b.zoom)&&a.m.every((v,i)=>Object.is(v,b.m[i]));
  function fire(type,id,at,extra={}){const target=canvas,e=event(target,true,{target,type,pointerId:id,pointerType:'touch',isPrimary:id===3,clientX:at[0],clientY:at[1],pageX:at[0],pageY:at[1],button:type==='pointerdown'||type==='pointerup'?0:-1,buttons:type==='pointerup'||type==='pointercancel'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,...extra});canvas.dispatch(type,e);if(['pointermove','pointerup'].includes(type)&&!e.stopped)doc.dispatch(type,e);return e}
  const hit=()=>f.hit(event(canvas,true,{pointerId:3,pointerType:'touch',clientX:xy[0],clientY:xy[1]}),rect);const primary=()=>fire('pointerdown',3,xy),second=[xy[0]+35,xy[1]+25],moved=[xy[0]+37,xy[1]+26];
  return {h,canvas,doc,camera,orbit,f,calls,xy,second,moved,primary,fire,hit,snapshot,sameProjection,loseCapture(id){captured.delete(id)},get cameraDraws(){return cameraDraws},close(){retire();guard()}};
 }
 let a=await mount(),before=a.snapshot(),sourceHit=a.hit();assert.equal(sourceHit.index,10);a.primary();a.fire('pointerup',3,a.xy);assert.deepEqual(a.calls,[['cycle',null]]);assert.equal(a.h.writes,1);assert.equal(a.cameraDraws,0);assert.ok(a.sameProjection(before,a.snapshot()));a.close();
 a=await mount();before=a.snapshot();a.primary();let reads=a.h.reads;const press=a.f.pending;a.fire('pointerdown',4,a.second);assert.deepEqual(a.orbit._pointers,[3,4]);assert.equal(a.h.reads,reads);assert.equal(a.f.pending,press);a.fire('pointerup',4,a.second);assert.equal(a.f.pending,press);assert.ok(a.sameProjection(before,a.snapshot()));a.fire('pointerup',3,a.xy);assert.deepEqual(a.calls,[['cycle',null]]);assert.equal(a.h.writes,1);assert.equal(a.cameraDraws,0);a.close();
 for(const aba of [false,true]){a=await mount();before=a.snapshot();sourceHit=a.hit();a.primary();reads=a.h.reads;a.fire('pointerdown',4,a.second);assert.equal(a.h.reads,reads);assert.ok(a.f.pending);a.fire('pointermove',4,a.moved);assert.notEqual(a.camera.zoom,1);assert.equal(a.cameraDraws,1);assert.equal(a.f.pending,null);assert.equal(a.h.writes,0);let now=a.hit();assert.equal(now.index,10);assert.equal(now.sourceUUID,sourceHit.sourceUUID);assert.equal(a.sameProjection(before,a.snapshot()),false);
  if(aba){a.fire('pointermove',4,a.second);assert.equal(a.camera.zoom,1);assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.cameraDraws,2);now=a.hit();assert.equal(now.index,10);assert.equal(now.sourceUUID,sourceHit.sourceUUID);assert.equal(a.f.pending,null)}
  reads=a.h.reads;a.fire('pointerup',4,aba?a.second:a.moved);a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.deepEqual(a.calls,[]);assert.equal(a.h.writes,0);assert.equal(a.h.raw,null);assert.equal(a.cameraDraws,aba?2:1);assert.deepEqual(a.orbit._pointers,[]);a.close();
 }
 // Genuine-shaped non-touch mixed-mask movement retires source immediately,
 // including a documented callback path when capture is absent in the model.
 // The latter intentionally does not deliver lostpointercapture: no native
 // event ordering is established by this controlled extracted-path test.
 for(const kind of ['mouse','pen'])for(const route of ['canvas','document']){
  a=await mount();before=a.snapshot();sourceHit=a.hit();assert.equal(sourceHit.index,10);a.fire('pointerdown',3,a.xy,{pointerType:kind});const held=a.f.pending;assert.equal(held.hit.index,10);reads=a.h.reads;const unchangedRaw=a.h.raw;
  const other=kind==='mouse'?'pen':'mouse',foreign={ownerDocument:{}},local={ownerDocument:a.doc};
  function docMove(target,extra={}){const e=event(target,true,{target,pointerId:3,pointerType:kind,isPrimary:true,clientX:a.xy[0],clientY:a.xy[1],pageX:a.xy[0],pageY:a.xy[1],button:2,buttons:3,ctrlKey:false,metaKey:false,shiftKey:false,...extra});a.doc.dispatch('pointermove',e);return e}
  docMove(local,{pointerId:8});docMove(local,{pointerType:other});docMove(local,{isTrusted:false});docMove(foreign);assert.equal(a.f.pending,held);assert.equal(a.h.reads,reads);assert.equal(a.cameraDraws,0);
  if(route==='document')a.loseCapture(3);
  const move=buttons=>route==='canvas'?a.fire('pointermove',3,a.xy,{pointerType:kind,button:2,buttons}):docMove(local,{buttons});
  move(3);assert.equal(a.f.pending,null);assert.deepEqual(a.orbit._pointers,[3]);assert.equal(a.h.reads,reads);assert.equal(a.cameraDraws,0);
  move(1);assert.equal(a.f.pending,null);assert.equal(a.h.reads,reads);assert.equal(a.cameraDraws,0);assert.ok(a.sameProjection(before,a.snapshot()));
  a.fire('pointerup',3,a.xy,{pointerType:kind});assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.h.raw,unchangedRaw);assert.deepEqual(a.calls,[]);assert.equal(a.cameraDraws,0);assert.deepEqual(a.orbit._pointers,[]);a.close();
 }
 // Retiring source custody must not swallow the already-tracked native
 // vendor camera movement when a non-exclusive held mask moves.
 for(const kind of ['mouse','pen']){
  a=await mount();a.fire('pointerdown',3,a.xy,{pointerType:kind});const position=a.camera.position.toArray();
  a.fire('pointermove',3,[a.xy[0]+.25,a.xy[1]],{pointerType:kind,button:2,buttons:3});assert.equal(a.f.pending,null);assert.deepEqual(a.orbit._pointers,[3]);assert.notDeepEqual(a.camera.position.toArray(),position);assert.equal(a.cameraDraws,1);assert.equal(a.h.writes,0);
  reads=a.h.reads;a.fire('pointerup',3,[a.xy[0]+.25,a.xy[1]],{pointerType:kind});assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.cameraDraws,1);assert.deepEqual(a.orbit._pointers,[]);a.close();
 }
 // The native vendor still tracks and delivers an actual-shaped held primary
 // movement; same original source remains eligible when the tiny move does not
 // change projection or nearest original source ownership.
 for(const kind of ['mouse','pen']){
  a=await mount();before=a.snapshot();a.fire('pointerdown',3,a.xy,{pointerType:kind});const original=a.f.pending.hit;
  a.fire('pointermove',3,[a.xy[0]+.1,a.xy[1]],{pointerType:kind,buttons:1,button:-1});assert.ok(a.f.pending);assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.hit().sourceUUID,original.sourceUUID);assert.equal(a.cameraDraws,1);
  a.fire('pointerup',3,[a.xy[0]+.1,a.xy[1]],{pointerType:kind});assert.deepEqual(a.calls,[['cycle',null]]);assert.equal(a.h.writes,1);a.close();
 }
 // Up-time witness rejects direct genuine-layout-like backing or projection
 // differences even if no Orbit change notification was observed in this model.
 for(const changed of [a=>a.canvas.width++,a=>{a.camera.zoom=1.001;a.camera.updateProjectionMatrix()},a=>{a.camera.projectionMatrix.elements[8]=.0001}]){a=await mount();a.primary();reads=a.h.reads;changed(a);a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.cameraDraws,0);a.close()}
 // A changed backing observed by the existing genuine Orbit change callback
 // retires the same owner even if the backing and projection later return.
 a=await mount();before=a.snapshot();a.primary();a.canvas.width++;a.fire('pointermove',3,[a.xy[0]+.1,a.xy[1]],{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.f.pending,null);assert.equal(a.cameraDraws,1);a.canvas.width--;a.fire('pointermove',3,a.xy,{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.f.pending,null);reads=a.h.reads;a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.cameraDraws,2);a.close();
 // Existing actual-shaped tiny orientation at unchanged projection remains
 // eligible when the same nearest original mesh/semantic still owns the hit.
 a=await mount();before=a.snapshot();a.primary();a.fire('pointermove',3,[a.xy[0]+.1,a.xy[1]],{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.ok(a.f.pending);assert.equal(a.hit().index,10);assert.equal(a.cameraDraws,1);a.fire('pointerup',3,[a.xy[0]+.1,a.xy[1]]);assert.equal(a.h.writes,1);a.close();
});


test('actual extracted independent SVG pointer semantic, sticky observed layout ABA, exact current raw and primary owner only',()=>{
 function mount(raw=A){
  const h=setup({raw}),doc=h.document,hs=new Map(),receipts=[],rect={left:27,top:47,right:387,bottom:287,width:360,height:240};
  const z=id=>({id,ownerDocument:doc,isConnected:true,getBoundingClientRect:()=>rect,addEventListener(k,f){hs.set(id+':'+k,f)}});
  const left=z('left'),right=z('right'),svg=[left,right];let owner=left;doc.elementFromPoint=()=>owner;doc.addEventListener=(k,f)=>hs.set('doc:'+k,f);doc.removeEventListener=(k,f)=>hs.delete('doc:'+k);
  const d={svg,document:doc,gate:h.candidate.gate,trustedAt,pointerCanvasPoint,act(action,value,a){const r=h.candidate.auth.apply({action,value},a);assert.ok(r.ok);receipts.push([action,value])}};
  const f=new Function('d',`const {svg,document,gate,trustedAt,pointerCanvasPoint,act}=d;let down=null,chartDown=null,viewEpoch=0,retireLayout=null;const pointerTypes=['mouse','pen','touch'];const trusted=(e,t,w=false)=>trustedAt(e,t)&&e.target===t?gate(null,w):null;${part(' function retireGesture()',' function hide(')}${part(' const rectArray=',' function projectionWitness()')}${part(' const invalidHeldMask=',' const retireUnheld=')}${part(' const chartOwn=',' hide(\'Verifying exact')}${part('  const layoutChanged=','  const resize=')}return{layoutChanged,retireGesture,get pending(){return chartDown}};`)(d);
  const fire=(target,k,extra={})=>hs.get(target.id+':'+k)(event(target,true,{type:k,pointerId:7,pointerType:'mouse',button:k==='pointerdown'||k==='pointerup'?0:-1,buttons:k==='pointerup'?0:1,isPrimary:true,clientX:207,clientY:167,...extra}));
  const docFire=(k,extra={})=>hs.get('doc:'+k)(event(left,true,{type:k,currentTarget:doc,pointerId:7,pointerType:'mouse',buttons:1,isPrimary:true,clientX:207,clientY:167,...extra}));
  return {h,left,right,rect,fire,docFire,f,receipts,own:x=>owner=x};
 }
 for(const kind of ['mouse','pen','touch']){const a=mount();a.fire(a.left,'pointerdown',{pointerType:kind});assert.ok(a.f.pending);a.fire(a.left,'pointerup',{pointerType:kind,clientX:208});assert.deepEqual(a.receipts,[['point',[241,160]]]);assert.equal(a.h.writes,1);assert.deepEqual(codec.parseRaw(a.h.raw).state.pointer,[241,160]);}
 for(const mutate of [a=>a.f.retireGesture(),a=>{a.rect.width+=1;a.rect.right+=1;a.f.layoutChanged();a.rect.width-=1;a.rect.right-=1;a.f.layoutChanged()},a=>{a.rect.width++;a.rect.right++},a=>a.fire(a.left,'pointermove',{buttons:3}),a=>a.docFire('pointermove',{buttons:3}),a=>a.docFire('pointermove',{target:{ownerDocument:a.h.document,isConnected:true}}),a=>a.fire(a.left,'pointercancel'),a=>a.fire(a.left,'lostpointercapture'),a=>a.fire(a.left,'pointerleave'),a=>{a.own(a.right);a.fire(a.right,'pointerdown',{pointerId:8,pointerType:'touch',isPrimary:false});a.own(a.left)},a=>a.own(a.right)]){const a=mount();a.fire(a.left,'pointerdown');assert.ok(a.f.pending);mutate(a);const before=a.h.reads;a.fire(a.left,'pointerup');assert.equal(a.h.writes,0);assert.equal(a.h.raw,A);assert.deepEqual(a.receipts,[]);assert.equal(a.h.reads,before);}
 for(const wrong of [{isTrusted:false},{target:{}},{currentTarget:{}},{pointerId:8},{pointerType:'pen'}]){const a=mount();a.fire(a.left,'pointerdown');const old=a.f.pending,before=a.h.reads;a.fire(a.left,'pointerup',wrong);assert.equal(a.f.pending,old);assert.equal(a.h.reads,before);assert.equal(a.h.writes,0);a.fire(a.left,'pointerup');assert.equal(a.h.writes,1);}
 const a=mount();a.fire(a.left,'pointerdown');a.h.peer(B);a.fire(a.left,'pointerup');assert.equal(a.h.writes,0);assert.equal(a.h.raw,B);assert.equal(a.h.candidate.terminal,true);neutral(a.h);
});

test('actual extracted original journal/diagnostic exports require exact native ownership and live raw, forensic downloads preserve code units',()=>{
 function mount(raw=A){
  const h=setup({raw}),handlers=new Map(),fields=new Map(),receipts=[];
  const $=k=>{if(!fields.has(k))fields.set(k,{addEventListener(t,f){handlers.set(k+':'+t,f)}});return fields.get(k)};
  const d={$,gate:h.candidate.gate,trustedAt,codec,encodeUnits,download(data,name,mime){receipts.push({data,name,mime})}};
  const f=new Function('d',`const {$,gate,trustedAt,codec,encodeUnits,download}=d;let forensic=null,terminal=false;const trusted=(e,t,w=false,v=true)=>trustedAt(e,t)&&e.target===t?gate(null,w,v):null;function refresh(){}function say(){};${part(" $('download').addEventListener",' function showConsent(')}${part(" $('report').addEventListener",' const card=')}return{get forensic(){return forensic}};`)(d);
  const click=(k,trust=true,extra={})=>handlers.get(k+':click')(event($(k),trust,extra));return{h,receipts,f,click};
 }
 let a=mount();a.click('download',false);a.click('report',false);a.click('download',true,{currentTarget:{}});assert.equal(a.receipts.length,0);a.click('download');assert.equal(a.receipts[0].name,'12-01-inert-diagram-journal.json');assert.equal(new TextDecoder().decode(a.receipts[0].data),A);a.click('report');assert.equal(JSON.parse(a.receipts[1].data).authoritative,false);assert.equal(a.h.writes,0);
 for(const k of ['download','report']){a=mount();a.h.peer(B);a.click(k);assert.equal(a.receipts.length,0);assert.equal(a.h.raw,B);assert.equal(a.h.writes,0);neutral(a.h);}
 const bad='A\0\ud800B\udc00\r\n';a=mount(bad);a.click('report');assert.equal(a.receipts.length,0);a.click('download');assert.equal(a.receipts[0].name,'12-01-unvalidated-exact.utf16le');assert.deepEqual([...a.receipts[0].data],[65,0,0,0,0,216,66,0,0,220,13,0,10,0]);assert.equal(a.f.forensic,bad);assert.equal(a.h.writes,0);
});
