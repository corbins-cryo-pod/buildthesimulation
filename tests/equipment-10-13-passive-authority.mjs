import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as solver from '../public/equipment/10-13/solver.mjs';
import {adaptThreeSource,nativeViewerTheme} from '../scripts/viewer-publication.mjs';
import {KEY,SOURCES,LIMIT,MAX_BYTES,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,createCustody,projectResult,initial} from '../public/equipment/10-13/passive-session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from '../src/lib/equipment/10-13/passive-boundary.mjs';
import {buildRig,ASSETS,VIEWS,fixedView,preserveHistoryMatrices} from '../src/lib/equipment/10-13/passive-rig.mjs';
const source=readFileSync(new URL('../src/lib/equipment/10-13/passive-client.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,[a,b]);return source.slice(i,j)};
const A=appendRaw(null,{action:'site',value:7}),B=appendRaw(A,{action:'site',value:8}),ids=['fixture','bank-label','site-label','local','world','revision','result','source','field','lease-label'];
const bytes=k=>readFileSync(new URL('../public'+SOURCES[k].path,import.meta.url)),map=solver.parseMap(bytes('map').toString()),archive=JSON.parse(bytes('fixture').toString());
function event(target,trust=true,extra={}){return{isTrusted:trust,target,currentTarget:target,stopped:false,prevented:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra}}
function setup({begin=true,ready=true,raw=A,owner=true}={}){
 let reads=0,writes=0,draws=0,lock=owner,loss=false;const callbacks=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',replaceChildren(){},setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){if(k==='hidden')this.hidden=false;else delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
 const $=id=>{if(!dom.has(id))dom.set(id,el(id));return dom.get(id)};
 const canvas=$('model'),chart=$('chart'),file=$('file'),dialog=$('consent'),docRoot={dataset:{theme:'light'}},document={documentElement:docRoot};canvas.isConnected=true;canvas.ownerDocument=document;canvas.hasAttribute=()=>false;
 dialog.open=false;dialog.close=()=>dialog.open=false;
 const visuals=[canvas,chart],all=[el('operation'),el('export'),el('import')],root={dataset:{}},rig={root:{visible:true}},orbit={enabled:true},context={canvas,isContextLost:()=>loss},scene={background:{isColor:true,clone(){return{setStyle(){return this}}}},children:[]},camera={};
 const renderer={domElement:canvas,getContext:()=>context,getRenderTarget:()=>null,getScissorTest:()=>false,getClearAlpha:()=>1,dispose(){},render(s,c){assert.equal(s,scene);assert.equal(c,camera);draws++}};
 const win={addEventListener(type,fn){if(!themeHandlers.has(type))themeHandlers.set(type,[]);themeHandlers.get(type).push(fn)},removeEventListener(){},dispatchEvent(e){for(const f of themeHandlers.get(e.type)||[])f(e)}};
 const env={window:win,document,MutationObserver:class{constructor(f){this.f=f}observe(){}},getComputedStyle(){return{getPropertyValue(){return '#e4d9c4'}}},Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>{callbacks.push(f);return callbacks.length},cancelAnimationFrame(){}};
 vm.runInNewContext(shared,env);win.BTSViewer=env.BTSViewer;
 const d={canvas,chart,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window:win,$,all,ids,ready,begin,owner,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,release:()=>lock=false};
 const candidate=new Function('d',`const {canvas,chart,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window,$,all,ids,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;let terminal=false,sourceOK=d.ready,held=d.owner,release=()=>d.release(),forensic=null,projected={},pending=null,choice=null,arm=null,down=null,viewEpoch=0,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;let retireOrbit=()=>{},retireLayout=()=>{};const allControls=()=>all;
 ${part(' function releaseWriter()',' const auth=createCustody')}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});if(d.begin)auth.begin();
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
 const full=source.slice(source.indexOf('export async function startPassive(){')).replace('export async function','async function');
 async function mount(mode,early){
  let reads=0,writes=0,requests=0,context=0,blob=0,locks=0,raw=A;const dom=new Map(),handlers=new Map(),pending=[];
  const node=()=>({dataset:{},hidden:false,disabled:false,value:'',textContent:'',open:false,setAttribute(){},removeAttribute(){},replaceChildren(){},addEventListener(){},close(){this.open=false},getContext(){context++;throw Error('unexpected renderer')}});
  const root={dataset:{},querySelector(k){if(!dom.has(k))dom.set(k,node());return dom.get(k)},querySelectorAll(){return []}},storage={getItem(){reads++;if(mode==='getItem')throw Error('denied');return raw},setItem(){writes++;throw Error('unexpected write')}},session={};
  const window={get localStorage(){if(mode==='accessor')throw Error('denied');return storage},sessionStorage:session,addEventListener(k,f,c){handlers.set(k,{f,c})}},document={getElementById:()=>root};
  const nativeVerify=(path,size,hash,fetcher,admit)=>verifiedBytes(path,size,hash,async()=>{requests++;return{ok:true,arrayBuffer:()=>new Promise(r=>pending.push({path,r}))}},admit);
  const fn=new Function('window','document','KEY','SOURCES','ids','createCustody','trustedAt','sourceStorageEvent','verifiedBytes','navigator','URL',full+';return startPassive()');
  const p=fn(window,document,KEY,SOURCES,ids,createCustody,trustedAt,sourceStorageEvent,nativeVerify,{locks:{request(){locks++;throw Error('unexpected lock')}}},{createObjectURL(){blob++;throw Error('unexpected Blob')}});
  if(mode==='accessor'||mode==='getItem'){await p;assert.equal(requests,0);assert.equal(context,0);assert.equal(blob,0);assert.equal(locks,0);assert.equal(writes,0);assert.equal(root.dataset.phase,'unknown');return}
  await Promise.resolve();assert.equal(pending.length,Object.keys(SOURCES).length);assert.equal(handlers.get('storage').c,true);const before=reads;
  handlers.get('storage').f({isTrusted:true,currentTarget:window,storageArea:storage,key:early.key,newValue:early.newValue});assert.equal(reads,before);assert.equal(root.dataset.phase,'unknown');
  for(const b of pending){const k=Object.keys(SOURCES).find(k=>SOURCES[k].path===b.path),v=bytes(k);b.r(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))}await p;
  assert.equal(blob,0);assert.equal(context,0);assert.equal(locks,0);assert.equal(writes,0);assert.equal(raw,A);assert.equal(reads,before);
 }
 await mount('accessor');await mount('getItem');for(const e of [{key:KEY,newValue:null},{key:null,newValue:null},{key:KEY,newValue:B}])await mount('normal',e);
});
test('actual extracted trusted File input/change and nonblocking consent, asynchronous stale raw and stale affirmative never overwrite',async()=>{
 function mount(){
  let raw=A,writes=0,terminal=false;const fields=new Map(),handlers=new Map(),messages=[],dialog={open:false,showModal(){this.open=true},close(){this.open=false},contains(){return false},addEventListener(k,f){handlers.set('consent:'+k,f)}};
  const file={value:'',files:[],addEventListener(k,f){handlers.set('file:'+k,f)}};
  const $=id=>{if(id==='file')return file;if(!fields.has(id))fields.set(id,{disabled:false,textContent:'',focus(){},addEventListener(k,f){handlers.set(id+':'+k,f)}});return fields.get(id)};
  const storage={getItem:()=>raw,setItem(k,v){writes++;raw=v}},auth=createCustody({storage,holds:()=>!terminal,onWithdraw(){terminal=true}});auth.begin();
  const gate=(t=null,w=false,valid=true)=>{if(terminal)return null;const a=auth.current();return a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!t||auth.same(t,w))?a:null};
  const d={file,dialog,$,allControls:()=>[],gate,auth,parseRaw,blankRaw,decodeUnits,projectResult,solver,map,archive,MAX_BYTES,trustedAt,refresh(){},say:x=>messages.push(x),rig:{pose(){}},setCamera(){},retireGesture(){},fail(){terminal=true}};
  const f=new Function('d',`const{file,dialog,$,allControls,gate,auth,parseRaw,blankRaw,decodeUnits,projectResult,solver,map,archive,MAX_BYTES,trustedAt,refresh,say,rig,setCamera,retireGesture,fail}=d;let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;function trusted(e,t,w=false,v=true){return trustedAt(e,t)&&e.target===t&&!pending?gate(null,w,v):null}
  ${part(' function showConsent(',' for(const [id,make,type,ext]')}
  return{get pending(){return pending}};`)(d);
  let waiting;const target=chainRaw(B);function chainRaw(x){const u=encodeUnits(x);return {size:u.length,arrayBuffer:()=>new Promise(resolve=>waiting=()=>resolve(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)))}}
  function choose(trust=true){file.files=[target];handlers.get('file:click')(event(file,trust));handlers.get('file:input')(event(file,trust));return handlers.get('file:change')(event(file,trust))}
  return{f,file,dialog,choose,release:()=>waiting?.(),peer:v=>raw=v,affirm:trust=>handlers.get('affirm:click')(event($('affirm'),trust)),cancel:()=>handlers.get('cancel:click')(event($('cancel'))),get writes(){return writes},get raw(){return raw},waiting:()=>!!waiting};
 }
 let h=mount();await h.choose(false);assert.equal(h.waiting(),false);assert.equal(h.writes,0);
 h=mount();let wait=h.choose();assert.ok(h.waiting());h.peer(B);h.release();await wait;assert.equal(h.dialog.open,false);assert.equal(h.writes,0);assert.equal(h.raw,B);
 h=mount();wait=h.choose();h.release();await wait;assert.equal(h.dialog.open,true);h.affirm(false);assert.equal(h.writes,0);h.peer(B);h.affirm(true);assert.equal(h.writes,0);assert.equal(h.raw,B);
 h=mount();wait=h.choose();h.release();await wait;h.cancel();assert.equal(h.writes,0);assert.equal(h.raw,A);assert.equal(h.dialog.open,false);
 h=mount();wait=h.choose();h.release();await wait;h.affirm(true);assert.equal(h.writes,1);assert.equal(h.raw,B);
});
test('actual extracted native lock offer after retirement or stale bootstrap cannot grant writer',async()=>{
 function mount(){let callback,refresh=0,eligible=true;const d={KEY,navigator:{locks:{request(k,o,f){assert.equal(k,KEY);assert.deepEqual(o,{mode:'exclusive',ifAvailable:true});callback=f;return Promise.resolve()}}},bootCurrent:()=>eligible,checkContext:()=>eligible,refresh:()=>refresh++};
 const f=new Function('d',`const{KEY,navigator,bootCurrent,checkContext,refresh}=d;let terminal=false,held=false,release=null,leaseStatus='';${part('  if(!terminal&&navigator.locks?.request)',' }catch(e){if(!terminal)fail(')}return{retire(){terminal=true},get held(){return held},get release(){return release}};`)(d);return{f,offer:x=>callback(x),deny:()=>eligible=false,get refresh(){return refresh}}}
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
test('pinned r182 original actual-shaped unheld move reproduces the retained RED camera, corrected exact owner retirement preserves camera and other modalities',()=>{
 // Retained JSON has two unsigned zeros; the exact CPU camera's initial
 // composition produces -0 at those entries. Preserve both signed zeros in
 // the corrected before/after model; native JSON cannot certify their sign.
 const before={position:[.000023999999999999997,.00026000000000000003,.001],quaternion:[-2.7434265498114992e-17,0,0,1],world:[1,0,-0,0,-0,1,-5.4868530996229984e-17,0,0,5.4868530996229984e-17,1,0,.000023999999999999997,.00026000000000000003,.001,1]};
 const observed={position:[.0006587777670614901,.0009165656965633637,-.0003649916080507544],quaternion:[-.17584561796705878,.8123198541142008,.30895315373424775,.46234480861293237],world:[-.5106311931809084,-5.551115123125783e-17,-.8597998514483717,0,-.5713715469344907,.747252534878891,.3393349443702476,0,.6424876184832896,.664540178707858,-.3815704534926667,0,.0006587777670614901,.0009165656965633637,-.0003649916080507544,1]};
 function make(protectedInput,kind='mouse'){
  const listeners=new Map(),doc={addEventListener(type,fn){listeners.set(type,fn)},removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type)}};
  let capture=false,invalidRelease=false,changes=0,ends=0;const release=[],retired=[],canvas={ownerDocument:doc,isConnected:true,style:{},clientHeight:510,clientWidth:676,addEventListener(){},removeEventListener(){},getRootNode(){return doc},setPointerCapture(){capture=true},releasePointerCapture(id){release.push(id);if(invalidRelease)throw Object.assign(Error('gone'),{name:'NotFoundError'});assert.equal(capture,true);capture=false},hasPointerCapture(){return capture}};
  const camera=new T.OrthographicCamera(-9.285723039215685e-5,9.285723039215685e-5,7e-5,-7e-5,1e-6,.25),guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);
  const pending={id:1,type:kind,siteId:7},sourcePress=new Function('pending',`let down=pending;${part(' const retireUnheld=',' canvas.addEventListener(\'pointermove\'')}return {retireUnheld,get pending(){return down}}`)(pending);
  const dispose=protectedInput?bindNativeOrbitPointers(orbit,canvas,e=>{retired.push([e.pointerId,e.pointerType,e.buttons]);sourcePress.retireUnheld(e)}):()=>orbit.dispose();
  const view=fixedView('shank','site',map[7],0);camera.position.fromArray(view.eye);orbit.target.fromArray(view.target);orbit.update();camera.position.fromArray(before.position);camera.quaternion.fromArray(before.quaternion);camera.updateMatrixWorld(true);
  const state=()=>({position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),world:camera.matrixWorld.toArray()});assert.deepEqual(state(),before);
  orbit.addEventListener('change',()=>changes++);orbit.addEventListener('end',()=>ends++);
  const target={ownerDocument:doc},input=(type,overrides={})=>event(type==='pointerdown'?canvas:doc,true,{type,target:type==='pointerdown'?canvas:target,pointerId:1,pointerType:kind,isPrimary:true,clientX:type==='pointerdown'?421:1270,clientY:type==='pointerdown'?744:803,pageX:type==='pointerdown'?421:1270,pageY:type==='pointerdown'?744:803,button:type==='pointerdown'?0:-1,buttons:type==='pointerdown'?1:0,ctrlKey:false,metaKey:false,shiftKey:false,...overrides});
  const down=()=>orbit._onPointerDown(input('pointerdown'));
  const move=(overrides={})=>{listeners.get('pointermove')?.(input('pointermove',overrides));camera.updateMatrixWorld(true)};
  const up=()=>listeners.get('pointerup')?.(input('pointerup',{button:0}));
  down();assert.deepEqual(orbit._pointers,[1]);assert.equal(capture,true);
  return {orbit,doc,canvas,listeners,state,release,retired,sourcePress,pending,down,move,up,lose:()=>capture=false,invalid:()=>invalidRelease=true,allow:()=>invalidRelease=false,get changes(){return changes},get ends(){return ends},close(){dispose();guard()}};
 }
 // Exact actual original r182 camera state from retained 52839056493
 // layout ABA: native same-ID mouse buttons0 event after lost capture.
 let f=make(false);f.lose();f.move();assert.deepEqual(f.state(),observed);assert.deepEqual(f.orbit._pointers,[1]);f.close();
 for(const k of ['mouse','pen']){
  f=make(true,k);f.lose();
  for(const other of [{isTrusted:false},{pointerId:2},{pointerType:k==='mouse'?'pen':'mouse'},{target:{ownerDocument:{}}},{currentTarget:{}}]){
   f.move(other);assert.deepEqual(f.state(),before);assert.deepEqual(f.orbit._pointers,[1]);assert.deepEqual(f.retired,[]);assert.equal(f.sourcePress.pending,f.pending)}
  f.move();assert.deepEqual(f.state(),before);assert.deepEqual(f.orbit._pointers,[]);assert.equal(f.orbit.state,-1);assert.deepEqual(f.retired,[[1,k,0]]);assert.equal(f.sourcePress.pending,null);assert.deepEqual(f.release,[]);assert.equal(f.ends,1);assert.equal(f.changes,0);assert.equal(f.listeners.has('pointermove'),false);assert.equal(f.listeners.has('pointerup'),false);f.up();assert.equal(f.ends,1);
  f.down();f.move({buttons:1});assert.notDeepEqual(f.state(),before);assert.equal(f.changes,1);assert.deepEqual(f.orbit._pointers,[1]);f.up();assert.deepEqual(f.orbit._pointers,[]);f.close();
  f=make(true,k);f.move();assert.deepEqual(f.state(),before);assert.deepEqual(f.release,[1]);assert.equal(f.ends,1);assert.deepEqual(f.orbit._pointers,[]);f.close();
  f=make(true,k);f.invalid();f.move();assert.deepEqual(f.state(),before);assert.deepEqual(f.release,[1]);assert.equal(f.ends,1);assert.deepEqual(f.orbit._pointers,[]);assert.equal(f.listeners.has('pointermove'),false);f.close();
 }
 // A genuine held move after explicit capture loss is still an ordinary
 // camera movement, not the above unheld cleanup. Touch buttons0 is delegated.
 f=make(true);f.lose();f.move({buttons:1});assert.deepEqual(f.state(),observed);assert.deepEqual(f.retired,[]);assert.deepEqual(f.orbit._pointers,[1]);f.close();
 f=make(true,'touch');f.move();assert.notDeepEqual(f.state(),before);assert.deepEqual(f.retired,[]);assert.deepEqual(f.orbit._pointers,[1]);f.close();
});
globalThis.self??=globalThis;globalThis.ProgressEvent??=class ProgressEvent{constructor(a,b={}){Object.assign(this,b)}};globalThis.createImageBitmap??=async b=>{const a=new Uint8Array(await b.arrayBuffer()),d=new DataView(a.buffer);assert.deepEqual([...a.slice(0,8)],[137,80,78,71,13,10,26,10]);return{width:d.getUint32(16),height:d.getUint32(20),close(){}}};
async function parse(b,history=false){const a=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=await new GLTFLoader().parseAsync(a,'');return history?preserveHistoryMatrices(g,a):g.scene}
test('actual original source geometry and extracted pointer ownership, stale view A→B→A, viewport/scroll/layout ABA, source target, raw and genuine native gestures',async()=>{
 async function mount(readonly=false){
  const h=setup({raw:null,owner:!readonly}),canvas=h.canvas,listeners={},human={left:0,top:0,right:600,bottom:450,width:600,height:450},host={getBoundingClientRect:()=>({width:human.width,height:human.height})},doc=h.document;doc.elementFromPoint=()=>canvas;canvas.getBoundingClientRect=()=>human;canvas.addEventListener=(k,f)=>listeners[k]=f;
  const [shank,assembly,history]=await Promise.all([parse(bytes('shank')),parse(bytes('assembly')),parse(gunzipSync(bytes('history')),true)]),rig=buildRig(shank,assembly,history,map),camera=new T.OrthographicCamera(-.001,.001,.001,-.001,.000001,3),orbit=new OrbitControls(camera);rig.pose(initial(),map);
  const calls=[],d={canvas,host,document:doc,T,rig,camera,orbit,ASSETS,VIEWS,LIMIT,fixedView,selected:s=>map[s.bank*384+s.channel],gate:h.candidate.gate,trusted:(e,t,w=false)=>trustedAt(e,t)&&e.target===t?h.candidate.gate(null,w):null,trustedAt,pointerCanvasPoint,pointerTypes:['mouse','pen','touch'],draw(){camera.updateMatrixWorld(true)},fail:m=>{throw Error(m)},act(action,value,a){calls.push([action,value]);assert.equal(h.candidate.auth.apply({action,value},a).ok,true)},renderer:{setSize(){}},chart:{hidden:true},paintPlot(){throw Error('unexpected plot')}};
  const f=new Function('d',`const {canvas,host,document,T,rig,camera,orbit,ASSETS,VIEWS,LIMIT,fixedView,selected,gate,trusted,trustedAt,pointerCanvasPoint,pointerTypes,draw,fail,act,renderer,chart,paintPlot}=d;let down=null,viewEpoch=0,asset='shank',view='site',fieldHeight=.00014,lastViewport=null,projected=null;
  ${part(' function retireGesture()',' function hide(')}
  ${part(' function cameraProjection()',' function configure(')}
  ${part(' const rectArray=',' hide(\'Verifying exact')}
  ${part('  const resize=','  resizeObserver=')}
  ${part('  const layoutChanged=','  layoutObserver=')}
  return{setCamera,resize,layoutChanged,hit,get pending(){return down}};`)(d);
  f.setCamera(h.candidate.auth.current());f.resize();
  function p(type,at=[300,225],trust=true,extra={}){return event(canvas,trust,{pointerId:3,pointerType:'mouse',clientX:at[0],clientY:at[1],isPrimary:true,button:0,buttons:type==='pointerup'?0:1,...extra})}
  return {h,canvas,doc,human,f,calls,camera,orbit,rig,xy:[300,225],p,fire(type,at,trust,extra){listeners[type](p(type,at,trust,extra))},source(at=[300,225]){return f.hit(p('pointerdown',at),human)}};
 }
 let a=await mount();assert.equal(a.source()?.siteId,7);
 a.fire('pointerdown');assert.equal(a.f.pending.siteId,7);a.fire('pointerup');assert.deepEqual(a.calls,[['site',7]]);
 for(const k of ['mouse','pen','touch']){a=await mount();a.fire('pointerdown',undefined,true,{pointerType:k});a.fire('pointerup',undefined,true,{pointerType:k});assert.equal(a.h.writes,1)}
 a=await mount();a.fire('pointerdown');const reads=a.h.reads;for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel'])a.fire(kind,[300,225],false);assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);a.fire('pointerup');assert.equal(a.h.writes,1);
 for(const kind of ['pointercancel','lostpointercapture']){a=await mount();a.fire('pointerdown');a.fire(kind,undefined,true,{pointerId:9});assert.ok(a.f.pending);a.fire(kind);assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.writes,0)}
 for(const bad of [{button:1,buttons:4},{button:2,buttons:2},{buttons:0},{isPrimary:false},{pointerType:'unknown'},{clientX:NaN},{clientY:Infinity},{target:{}},{currentTarget:{}}]){a=await mount();const reads=a.h.reads;a.fire('pointerdown',undefined,true,bad);a.fire('pointerup');assert.equal(a.h.writes,0);assert.equal(a.h.reads,reads)}
 a=await mount();a.fire('pointerdown');a.f.setCamera(a.h.candidate.auth.current(),'assembly','whole');a.f.setCamera(a.h.candidate.auth.current(),'shank','site');assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');a.human.width=620;a.human.right=620;a.f.resize();a.human.width=600;a.human.right=600;a.f.resize();a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');a.fire('wheel');assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');a.f.layoutChanged();a.f.layoutChanged();a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');a.fire('pointermove',[306,225]);a.fire('pointermove',[300,225]);a.fire('pointerup');assert.equal(a.h.writes,0);
 // A genuine matching unheld mouse/pen hover retires the source press even at
 // the identical point, before any new authority read or virtual write.
 for(const k of ['mouse','pen']){
  a=await mount();a.fire('pointerdown',undefined,true,{pointerType:k});const pending=a.f.pending,n=a.h.reads;
  a.fire('pointermove',undefined,true,{pointerId:6,pointerType:k,buttons:0});a.fire('pointermove',undefined,false,{pointerType:k,buttons:0});assert.equal(a.f.pending,pending);assert.equal(a.h.reads,n);
  a.fire('pointermove',undefined,true,{pointerType:k,buttons:0});assert.equal(a.f.pending,null);assert.equal(a.h.reads,n);a.fire('pointerup',undefined,true,{pointerType:k});assert.equal(a.h.writes,0);
 }
 a=await mount();a.fire('pointerdown',undefined,true,{pointerType:'touch'});const touchPending=a.f.pending;a.fire('pointermove',undefined,true,{pointerType:'touch',buttons:0});assert.equal(a.f.pending,touchPending);a.fire('pointerup',undefined,true,{pointerType:'touch'});assert.equal(a.h.writes,1);
 // Competing native-shaped IDs/modalities must neither retire nor acquire
 // the genuine pending original site owner (mouse3 at exact source site7).
 for(const other of [{pointerId:6,pointerType:'pen'},{pointerId:6,pointerType:'touch'},{pointerId:3,pointerType:'pen'},{pointerId:3,pointerType:'touch'},{pointerId:6,pointerType:'mouse'},{pointerId:6,pointerType:'touch',isPrimary:false}]){
  a=await mount();a.fire('pointerdown');const old=a.f.pending,n=a.h.reads;assert.equal(old.siteId,7);
  for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){a.fire(kind,undefined,true,other);assert.equal(a.f.pending,old);assert.equal(a.h.reads,n);assert.equal(a.h.writes,0)}
  a.fire('pointerup');assert.deepEqual(a.calls,[['site',7]]);assert.equal(a.h.writes,1);
 }
 // A second compatible touch does not steal source ownership; a genuine
 // original owner's drag or changed nearest source still retires it.
 a=await mount();a.fire('pointerdown',undefined,true,{pointerType:'touch'});const touchOwner=a.f.pending,touchReads=a.h.reads;
 a.fire('pointerdown',undefined,true,{pointerId:6,pointerType:'touch',isPrimary:false});assert.equal(a.f.pending,touchOwner);assert.equal(a.h.reads,touchReads);
 a.fire('pointermove',[306,225],true,{pointerType:'touch'});a.fire('pointerup',undefined,true,{pointerType:'touch'});assert.equal(a.h.writes,0);
 // Existing same-owner invalid button still retires the owner's pending click.
 a=await mount();a.fire('pointerdown');const sameReads=a.h.reads;a.fire('pointerdown',undefined,true,{button:2,buttons:2});assert.equal(a.f.pending,null);assert.equal(a.h.reads,sameReads);a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount(true);a.fire('pointerdown');assert.equal(a.f.pending,null);a.h.candidate.grant();a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.f.setCamera(a.h.candidate.auth.current(),'history','whole');const histReads=a.h.reads;a.fire('pointerdown');assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.reads,histReads);assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');a.h.peer(B);a.fire('pointerup');assert.equal(a.h.writes,0);assert.equal(a.h.raw,B);
 a=await mount();a.fire('pointerdown');a.camera.position.x-=.000032;a.orbit.target.x-=.000032;a.orbit.update();a.camera.updateMatrixWorld(true);assert.notEqual(a.source()?.siteId,7);a.fire('pointerup');assert.equal(a.h.writes,0);
 a=await mount();a.fire('pointerdown');const target=a.source();let next=null;for(const d of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0]]){const pt=[300+d[0],225+d[1]],h=a.source(pt);if(h?.siteId===target.siteId&&h.faceIndex!==target.faceIndex){next=pt;break}}assert.ok(next);a.fire('pointermove',next);a.fire('pointerup',next);assert.equal(a.h.writes,1);
});
test('author source hidden graphics CSS, exact source identity boot and shared attachment order',()=>{
 const css=readFileSync(new URL('../src/lib/equipment/10-13/passive.css',import.meta.url),'utf8');assert.match(css,/#nc-custody \[hidden\]\{display:none!important\}/);assert.match(source,/c\.setAttribute\('hidden',''\)/);assert.match(source,/c\.removeAttribute\('hidden'\)/);
 assert.ok(source.indexOf('if(storageDenied)')<source.indexOf('verifiedBytes(v.path')&&source.indexOf('window.BTSViewer.attach(renderer)')<source.indexOf('installOuterRender(renderer,'));
 assert.ok(source.indexOf('solver=await import')<source.indexOf('canvas.getContext')&&source.indexOf('historyBytes.byteLength')<source.indexOf('loader.parseAsync(historyBytes'));
});

test('actual extracted station dark matte wraps only native inner draw, shared theme/RAF and original outer custody remain intact',()=>{
 const css=readFileSync(new URL('../src/lib/equipment/10-13/passive.css',import.meta.url),'utf8'),sharedCSS=readFileSync(new URL('../public/styles/viewer-theme.css',import.meta.url),'utf8');
 assert.match(css,/html\[data-theme="dark"\] #nc-custody\{[^}]*--nc-native-dark-matte:#1a1917\}/);assert.match(css,/html\[data-theme="dark"\] #nc-custody #nc-model\[data-bts-3d\]\{background-color:var\(--nc-native-dark-matte\)!important\}/);
 assert.match(sharedCSS,/:root\s*\{\s*--viewer-bg: #e8dfce;/);assert.match(sharedCSS,/html\[data-theme="dark"\]\s*\{\s*--viewer-bg: #302f2d;/);
 assert.match(source,/installDarkMatte\(renderer,root,document\);\s*window\.BTSViewer\.attach\(renderer\);installOuterRender\(renderer,/);
 const root={},docRoot={dataset:{theme:'light'}},document={documentElement:docRoot},frames=[],handlers=new Map(),reads=[],draws=[],denials=[],scene={background:null,children:[]},camera={},normal=new T.Color('#123456');
 let live=true,throws=false,mode=0;const getComputedStyle=node=>({getPropertyValue(name){reads.push([node,name]);if(node===docRoot&&name==='--viewer-bg')return docRoot.dataset.theme==='dark'?'#302f2d':'#e8dfce';if(node===root&&name==='--nc-native-dark-matte')return '#1a1917';throw Error('Unexpected style access')}});
 const window={addEventListener(type,fn){const list=handlers.get(type)||[];list.push(fn);handlers.set(type,list)},removeEventListener(){},dispatchEvent(e){for(const fn of handlers.get(e.type)||[])fn(e)}};
 const env={window,document,MutationObserver:class{constructor(f){this.f=f}observe(){}},getComputedStyle,Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>{frames.push(f);return frames.length},cancelAnimationFrame(){}};
 vm.runInNewContext(shared,env);window.BTSViewer=env.BTSViewer;
 function makeRenderer(name,canvas={dataset:{},isConnected:true,setAttribute(){},hasAttribute(){return false}}){let clear=normal.clone(),alpha=.625;
  return{domElement:canvas,xr:{isPresenting:false},getRenderTarget(){return mode?{}:null},getScissorTest(){return false},getClearAlpha(){return alpha},getClearColor(c){return c.copy(clear)},setClearColor(c,a){clear.set(c);alpha=a},dispose(){},render(s,c){assert.equal(this.domElement,canvas);assert.equal(s,scene);assert.equal(c,camera);draws.push([name,clear.getHexString(),alpha]);if(throws)throw Error('original render');return name}}
 }
 const renderer=makeRenderer('station'),other=makeRenderer('other');
 const install=new Function('T','getComputedStyle',part('function installDarkMatte(','export async function startPassive')+';return installDarkMatte')(T,getComputedStyle);
 install(renderer,root,document);window.BTSViewer.attach(renderer);installOuterRender(renderer,()=>live,e=>denials.push(e.message));window.BTSViewer.attach(other);
 const restored=r=>{assert.equal(r.getClearColor(new T.Color()).getHexString(),'123456');assert.equal(r.getClearAlpha(),.625)};
 assert.equal(renderer.render(scene,camera),'station');assert.equal(other.render(scene,camera),'other');assert.deepEqual(draws.splice(0),[['station','e8dfce',.625],['other','e8dfce',.625]]);restored(renderer);restored(other);assert.equal(reads.filter(x=>x[0]===root).length,0);
 docRoot.dataset.theme='dark';window.dispatchEvent({type:'bts:themechange'});assert.equal(frames.length,2);frames.shift()(1);frames.shift()(1);
 assert.deepEqual(draws.splice(0),[['station','1a1917',.625],['other','302f2d',.625]]);restored(renderer);restored(other);assert.equal(window.BTSViewer.color(),'#302f2d');
 // Genuine modeled original inner failure is restored by both finally blocks and denied by the outer guard.
 throws=true;assert.equal(renderer.render(scene,camera),undefined);assert.deepEqual(draws.splice(0),[['station','1a1917',.625]]);assert.deepEqual(denials,['original render']);restored(renderer);throws=false;
 // Renderer offscreen path is unchanged, and no stale original scheduled draw reaches the station.
 mode=1;assert.equal(renderer.render(scene,camera),'station');assert.deepEqual(draws.splice(0),[['station','123456',.625]]);restored(renderer);mode=0;
 docRoot.dataset.theme='light';window.dispatchEvent({type:'bts:themechange'});assert.equal(frames.length,2);frames.shift()(2);frames.shift()(2);
 assert.deepEqual(draws.splice(0),[['station','e8dfce',.625],['other','e8dfce',.625]]);restored(renderer);restored(other);
 docRoot.dataset.theme='dark';window.dispatchEvent({type:'bts:themechange'});assert.equal(frames.length,2);live=false;const before=reads.filter(x=>x[0]===root).length;frames.shift()(3);frames.shift()(3);
 assert.deepEqual(draws.splice(0),[['other','302f2d',.625]]);assert.equal(reads.filter(x=>x[0]===root).length,before);restored(renderer);restored(other);
 // Run the actual registered Astro pre-transform on both constructor forms
 // (the old natural run's emitted constructor was autoattached). The station
 // still uses exactly the same raw constructor options, now attaching once
 // explicitly in the intended order. No real GPU/browser in this source test.
 const build=readFileSync(new URL('../astro.config.mjs',import.meta.url),'utf8');
 assert.match(build,/plugins: \[nativeViewerTheme\(/);
 const oldCtor='new T.WebGLRenderer({canvas,context,alpha:false,antialias:true})',newCtor='Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}])';
 assert.ok(source.includes('renderer='+newCtor+';'));const oldSource=source.replace(newCtor,oldCtor);
 const plugin=nativeViewerTheme('/root/'),id='/root/src/lib/equipment/10-13/passive-client.mjs';
 assert.equal(plugin.transform(source,id),undefined);assert.equal(adaptThreeSource(source),source);
 const oldTransformed=plugin.transform(oldSource,id).code;assert.equal(oldTransformed,adaptThreeSource(oldSource));assert.match(oldTransformed,/new \(globalThis\.BTSViewer\?\.constructorFor\(T\.WebGLRenderer\) \?\? T\.WebGLRenderer\)/);
 const ctorCalls=[],nativeCanvas={dataset:{},isConnected:true,setAttribute(){},hasAttribute(){return false}},context={canvas:nativeCanvas};
 let name;
 class NativeRenderer{constructor(options){ctorCalls.push(options);const r=makeRenderer(name,nativeCanvas);return r}}
 const make=(code,n)=>{name=n;const expr=code.match(/renderer=(.*?);renderer\.setPixelRatio/)[1];return new Function('T','canvas','context','globalThis','return '+expr)({WebGLRenderer:NativeRenderer},nativeCanvas,context,window)};
 const old=make(oldTransformed,'old-autoattached');install(old,root,document);window.BTSViewer.attach(old);installOuterRender(old,()=>true,e=>{throw e});assert.equal(old.render(scene,camera),'old-autoattached');assert.deepEqual(draws.splice(0),[['old-autoattached','302f2d',.625]]);restored(old);
 const next=make(source,'new-explicit');install(next,root,document);window.BTSViewer.attach(next);installOuterRender(next,()=>true,e=>{throw e});assert.equal(next.render(scene,camera),'new-explicit');assert.deepEqual(draws.splice(0),[['new-explicit','1a1917',.625]]);restored(next);
 assert.equal(ctorCalls.length,2);for(const args of ctorCalls)assert.deepEqual(args,{canvas:nativeCanvas,context,alpha:false,antialias:true});
 old.dispose();next.dispose();
});
