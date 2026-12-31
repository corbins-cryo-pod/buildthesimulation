import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as solver from '../public/equipment/11-01/solver.mjs';
import {adaptThreeSource,nativeViewerTheme,adaptStaticScript} from '../scripts/viewer-publication.mjs';
import {KEY,FIXTURE,SOURCES,LIMIT,MAX_BYTES,createCodec,encodeUnits,decodeUnits,createCustody} from '../public/equipment/11-01/passive-session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from '../src/lib/equipment/11-01/passive-boundary.mjs';
import {buildRig,ASSETS,VIEWS,fixedView} from '../src/lib/equipment/11-01/passive-rig.mjs';
const source=readFileSync(new URL('../src/lib/equipment/11-01/passive-client.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i,[a,b]);return source.slice(i,j)};
const bytes=k=>readFileSync(new URL('../public'+SOURCES[k].path,import.meta.url)),codec=createCodec(solver,JSON.parse(bytes('archive')),JSON.parse(bytes('example')));
const A=codec.appendRaw(null,{action:'next',value:null}),B=codec.appendRaw(A,{action:'next',value:null}),ids=['fixture','card-name','total','circle-count','square-count','diamond-count','circle-share','square-share','diamond-share','revision','sequence','source','field','lease-label','feature'];
function event(target,trust=true,extra={}){return{isTrusted:trust,target,currentTarget:target,stopped:false,prevented:false,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra}}
function setup({begin=true,ready=true,raw=A,owner=true,matte=false,autoAttach=false,initialMode='light'}={}){
 let reads=0,writes=0,draws=0,lock=owner,loss=false;const callbacks=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',replaceChildren(){},setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){if(k==='hidden')this.hidden=false;else delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
 const $=id=>{if(!dom.has(id))dom.set(id,el(id));return dom.get(id)};
 const canvas=$('model'),chart=$('chart'),file=$('file'),dialog=$('consent'),docRoot={dataset:{theme:'light'}},document={documentElement:docRoot};canvas.isConnected=true;canvas.ownerDocument=document;canvas.hasAttribute=()=>false;
 dialog.open=false;dialog.close=()=>dialog.open=false;
 const visuals=[canvas,chart],all=[el('operation'),el('export'),el('import')],root={dataset:{}},rig={root:{visible:true}},orbit={enabled:true},context={canvas,isContextLost:()=>loss},scene={background:{isColor:true,clone(){return{setStyle(){return this}}}},children:[]},camera={};
 let savedMode=initialMode,clearColor=new T.Color('#262523'),clearAlpha=.63;const clears=[],paints=[],clearReturn={nativeReturn:true};
 let renderer={domElement:canvas,getContext:()=>context,getRenderTarget:()=>null,getScissorTest:()=>false,getClearAlpha:()=>matte?clearAlpha:1,getClearColor(target){return target.copy(clearColor)},setClearColor(...args){clears.push({receiver:this,args});if(this===renderer){clearColor.set(args[0]);clearAlpha=args.length===2?args[1]:1}return clearReturn},dispose(){},render(s,c){assert.equal(s,scene);assert.equal(c,camera);draws++;paints.push([clearColor.getHexString(),clearAlpha])}};
 if(matte)scene.background=null;
 const win={addEventListener(type,fn){if(!themeHandlers.has(type))themeHandlers.set(type,[]);themeHandlers.get(type).push(fn)},removeEventListener(){},dispatchEvent(e){for(const f of themeHandlers.get(e.type)||[])f(e)}};
 const env={window:win,document,MutationObserver:class{constructor(f){this.f=f}observe(){}},getComputedStyle(){return{getPropertyValue(name){if(!matte)return '#e4d9c4';assert.equal(name,'--viewer-bg');return docRoot.dataset.theme==='dark'?'#302f2d':'#e8dfce'}}},Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>{callbacks.push(f);return callbacks.length},cancelAnimationFrame(){}};
 if(matte){
  win.matchMedia=()=>({matches:false,addEventListener(){}});document.querySelectorAll=()=>[];document.addEventListener=()=>{};env.localStorage={getItem(k){assert.equal(k,'bts_theme');return savedMode}};
  vm.runInNewContext(readFileSync(new URL('../public/scripts/theme.js',import.meta.url),'utf8'),env);assert.equal(docRoot.dataset.theme,initialMode);
 }
 vm.runInNewContext(shared,env);win.BTSViewer=env.BTSViewer;
 if(matte){assert.equal(win.BTSViewer.color(),initialMode==='dark'?'#302f2d':'#e8dfce');if(autoAttach){env.fixture=renderer;const adapted=adaptStaticScript('class NativeFixture{constructor(){this.isWebGLRenderer=true;Object.assign(this,fixture)}}globalThis.construct=()=>Reflect.construct(NativeFixture,[])','modeled-published.js');assert.equal(adapted.bundled,1);assert.ok(adapted.code.includes(';globalThis.BTSViewer?.attach(this);'));vm.runInNewContext(adapted.code,env);renderer=env.construct()}}
 const d={canvas,chart,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window:win,$,all,ids,ready,begin,owner,createCustody,codec,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,release:()=>lock=false};
 const candidate=new Function('d',`const {canvas,chart,visuals,file,dialog,root,rig,orbit,context,renderer,scene,camera,storage,session,document,window,$,all,ids,createCustody,codec,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;let terminal=false,sourceOK=d.ready,held=d.owner,release=()=>d.release(),forensic=null,projected={},pending=null,choice=null,arm=null,down=null,viewEpoch=0,observer=null,queue=null,resizeObserver=null,layoutObserver=null,lostObserved=false;let retireOrbit=()=>{},retireLayout=()=>{},feature="";const allControls=()=>all;
 ${part(' function releaseWriter()',' const auth=createCustody')}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});if(d.begin){const t=auth.begin();auth.bind(codec,t);}
 ${part(' function fail(',' function say(')}
 ${part(" window.addEventListener('storage'"," function show(")}
 ${part('  const originalClear=renderer.setClearColor;','  const removeGuard=')}
 return{auth,gate,grant(){held=true},setTheme(q,o){queue=q;observer=o},get terminal(){return terminal},get lostObserved(){return lostObserved}};`)(d);
 return{candidate,canvas,chart,visuals,root,rig,orbit,all,renderer,scene,camera,storage,session,win,document,docRoot,callbacks,listeners,clears,paints,clearReturn,get clear(){return [clearColor.getHexString(),clearAlpha]},setMode(mode){savedMode=mode;win.dispatchEvent({type:'storage',key:'bts_theme',newValue:mode,isTrusted:true,currentTarget:win,storageArea:storage})},peer:v=>raw=v,lost:x=>loss=x,get reads(){return reads},get writes(){return writes},get draws(){return draws},get lock(){return lock},get raw(){return raw}};
}
function neutral(h){assert.equal(h.root.dataset.authority,'false');assert.equal(h.root.dataset.phase,'unknown');assert.ok(h.visuals.every(c=>c.hidden&&c['aria-hidden']==='true'));assert.equal(h.rig.root.visible,false);assert.equal(h.orbit.enabled,false);assert.ok(h.all.every(b=>b.disabled));assert.equal(h.lock,false)}
test('actual extracted final attached renderer, original shared RAF healthy and stale pre-notification B never draws/writes',()=>{
 const h=setup();h.renderer.render(h.scene,h.camera);assert.equal(h.draws,1);h.docRoot.dataset.theme='dark';h.win.dispatchEvent({type:'bts:themechange'});assert.equal(h.callbacks.length,1);h.callbacks.shift()(12);assert.equal(h.draws,2);
 h.docRoot.dataset.theme='light';h.win.dispatchEvent({type:'bts:themechange'});h.peer(B);h.callbacks.shift()(13);assert.equal(h.draws,2);assert.equal(h.writes,0);assert.equal(h.raw,B);neutral(h);let before=h.reads;h.renderer.render(h.scene,h.camera);assert.equal(h.reads,before);assert.equal(h.draws,2);
});
test('exact station-only clear seam keeps original shared cached matte, native restore, RAF and outer authority in explicit and modeled autoattached paths',()=>{
 const originalCSS=readFileSync(new URL('../public/styles/viewer-theme.css',import.meta.url),'utf8');assert.match(originalCSS,/:root\s*\{\s*--viewer-bg: #e8dfce;/);assert.match(originalCSS,/html\[data-theme="dark"\]\s*\{\s*--viewer-bg: #302f2d;/);
 const layout=readFileSync(new URL('../src/layouts/Layout.astro',import.meta.url),'utf8');assert.ok(layout.indexOf('/scripts/theme.js?v=3')<layout.indexOf('/scripts/viewer-theme.js')&&layout.indexOf('/scripts/viewer-theme.js')<layout.indexOf('<slot name="head"'));
 const raw=readFileSync(new URL('../public/vendor/three/three.module.js',import.meta.url),'utf8'),published=adaptStaticScript(raw,'vendor/three/three.module.js');assert.equal(published.bundled,1);assert.equal(published.code.replace(';globalThis.BTSViewer?.attach(this);',''),raw);
 assert.match(shared,/renderer\.setClearColor\(color\(\),alpha\);/);assert.match(shared,/if \(!matte && originalClear\) renderer\.setClearColor\(originalClear,alpha\);/);
 for(const autoAttach of [false,true])for(const initialMode of ['light','dark']){
  const h=setup({matte:true,autoAttach,initialMode}),r=h.renderer,c=h.scene,cam=h.camera;
  assert.equal(h.win.BTSViewer.color(),initialMode==='dark'?'#302f2d':'#e8dfce');assert.equal(h.clears.length,0);assert.equal(h.draws,0);
  const before=h.reads;r.render(c,cam);assert.equal(h.reads,before+1);assert.equal(h.draws,1);assert.equal(h.writes,0);assert.deepEqual(h.clear,['262523',.63]);assert.deepEqual(h.paints,[[initialMode==='dark'?'10100f':'e8dfce',.63]]);
  assert.equal(h.clears.length,2);assert.equal(h.clears[0].receiver,r);assert.deepEqual(h.clears[0].args,[initialMode==='dark'?'#10100f':'#e8dfce',.63]);assert.equal(h.clears[1].receiver,r);assert.equal(h.clears[1].args[0].isColor,true);assert.equal(h.clears[1].args[0].getHexString(),'262523');assert.equal(h.clears[1].args[1],.63);
  // Both real original shared deferred callbacks remain scheduled, preserving native clear and restore once each.
  for(const mode of [initialMode==='dark'?'light':'dark',initialMode]){
   const reads=h.reads,draws=h.draws,calls=h.clears.length;h.setMode(mode);assert.equal(h.callbacks.length,1);assert.equal(h.reads,reads);assert.equal(h.draws,draws);
   h.callbacks.shift()(12);assert.equal(h.reads,reads+1);assert.equal(h.draws,draws+1);assert.equal(h.clears.length,calls+2);assert.deepEqual(h.paints.at(-1),[mode==='dark'?'10100f':'e8dfce',.63]);assert.deepEqual(h.clear,['262523',.63]);assert.equal(h.raw,A);assert.equal(h.writes,0);assert.equal(h.lock,true);
  }
  // Dark cached palette, wrong receiver, other original strings, one-argument station palette and Color identity are untouched.
  if(h.docRoot.dataset.theme!=='dark'){h.setMode('dark');h.callbacks.shift()(20)}
  let k=h.clears.length,reads=h.reads,draws=h.draws;const foreign={},color=new T.Color('#302f2d');
  assert.equal(r.setClearColor.call(foreign,'#302f2d',.35),h.clearReturn);assert.equal(h.clears[k].receiver,foreign);assert.deepEqual(h.clears[k++].args,['#302f2d',.35]);
  assert.equal(r.setClearColor('#302f2d'),h.clearReturn);assert.deepEqual(h.clears[k++].args,['#302f2d']);
  assert.equal(r.setClearColor('#302F2D',.4),h.clearReturn);assert.deepEqual(h.clears[k++].args,['#302F2D',.4]);
  assert.equal(r.setClearColor('#262523',.63),h.clearReturn);assert.deepEqual(h.clears[k++].args,['#262523',.63]);
  assert.equal(r.setClearColor(color,.72),h.clearReturn);assert.equal(h.clears[k].args[0],color);assert.equal(h.clears[k++].args[1],.72);assert.equal(h.reads,reads);assert.equal(h.draws,draws);assert.equal(h.writes,0);
  h.setMode('light');assert.equal(h.callbacks.length,1);const lightCalls=h.clears.length;assert.equal(r.setClearColor('#302f2d',.72),h.clearReturn);assert.deepEqual(h.clears[lightCalls].args,['#302f2d',.72]);assert.equal(h.reads,reads);assert.equal(h.draws,draws);h.peer(B);reads=h.reads;draws=h.draws;const count=h.clears.length;h.callbacks.shift()(21);assert.equal(h.reads,reads+1);assert.equal(h.draws,draws);assert.equal(h.clears.length,count);assert.equal(h.raw,B);assert.equal(h.writes,0);neutral(h);
 }
});
test('file input alone can shrink its native replaced control without hiding page or changing its format',()=>{
 const css=readFileSync(new URL('../src/lib/equipment/11-01/passive.css',import.meta.url),'utf8'),astro=readFileSync(new URL('../src/pages/simulations/equipment/11-01/simulator.astro',import.meta.url),'utf8');
 assert.match(css,/#doric-custody \.doric-file\{display:grid;gap:\.25rem;font-size:\.8rem;min-width:0;max-width:100%;overflow-wrap:anywhere\}/);
 assert.match(css,/#doric-custody #doric-file\{width:100%;min-width:0;box-sizing:border-box\}/);
 assert.equal(css.match(/#doric-custody #doric-file\{/g).length,1);assert.doesNotMatch(css,/(?:html|body|#doric-custody)\s*\{[^}]*overflow\s*:\s*hidden/);
 assert.match(astro,/<label class="doric-file">Import exact journal<input id="doric-file" type="file" accept="\.utf16le,application\/octet-stream" disabled \/><\/label>/);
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
  const d={file,dialog,$,allControls:()=>[],gate,auth,codec,decodeUnits,MAX_BYTES,trustedAt,refresh(){},say:x=>messages.push(x),rig:{pose(){}},setCamera(){},retireGesture(){},fail(){terminal=true}};
  const f=new Function('d',`const{file,dialog,$,allControls,gate,auth,codec,decodeUnits,MAX_BYTES,trustedAt,refresh,say,rig,setCamera,retireGesture,fail}=d;let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;function trusted(e,t,w=false,v=true){return trustedAt(e,t)&&e.target===t&&!pending?gate(null,w,v):null}
  ${part(' function showConsent('," $('report').addEventListener")}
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

test('exact source publication transformer leaves one raw native constructor before explicit shared then outer authority, and author hidden CSS survives',()=>{
 assert.equal(adaptThreeSource(source),source);const plugin=nativeViewerTheme('/pin/');assert.equal(plugin.transform(source,'/pin/src/lib/equipment/11-01/passive-client.mjs'),undefined);
 const raw=source.indexOf('renderer=Reflect.construct(T.WebGLRenderer'),attach=source.indexOf('window.BTSViewer.attach(renderer);'),outer=source.indexOf('installOuterRender(renderer,',attach);assert.ok(raw>0&&raw<attach&&attach<outer);assert.equal(source.match(/Reflect\.construct\(T\.WebGLRenderer/g).length,1);assert.equal(source.match(/window\.BTSViewer\.attach\(renderer\)/g).length,1);assert.match(readFileSync(new URL('../src/lib/equipment/11-01/passive.css',import.meta.url),'utf8'),/#doric-custody \[hidden\]\{display:none!important\}/);assert.match(readFileSync(new URL('../src/pages/simulations/equipment/11-01/simulator.astro',import.meta.url),'utf8'),/id="doric-model"[^>]* hidden aria-hidden="true"/);
});

globalThis.self??=globalThis;globalThis.ProgressEvent??=class ProgressEvent{};
const fakeCanvas=()=>({getContext:()=>new Proxy({}, {get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)})});
const parse=b=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
test('actual original geometry and extracted source gesture require same native pointer owner, source mesh/projection/rect/raw; static read-only never writes',async()=>{
 async function mount(){const h=setup({raw:null}),canvas=h.canvas,listeners={},human={left:0,top:0,right:600,bottom:450,width:600,height:450},host={getBoundingClientRect:()=>({width:human.width,height:human.height})},doc=h.document;doc.elementFromPoint=()=>canvas;canvas.getBoundingClientRect=()=>human;canvas.width=600;canvas.height=450;canvas.addEventListener=(k,f)=>listeners[k]=f;
 const db=bytes('model'),hb=gunzipSync(bytes('history')),direct=await parse(db),history=await parse(hb),rig=buildRig(direct,history,db,hb,JSON.parse(bytes('interaction')),fakeCanvas),camera=new T.OrthographicCamera(-.25,.25,.25,-.25,.001,5),orbit=new OrbitControls(camera);rig.pose(codec.report(codec.initial()));
 const fields=new Map(),$=id=>{if(!fields.has(id))fields.set(id,{textContent:''});return fields.get(id)},calls=[],d={canvas,host,document:doc,T,rig,camera,orbit,ASSETS,VIEWS,fixedView,gate:h.candidate.gate,trusted:(e,t,w=false)=>trustedAt(e,t)&&e.target===t?h.candidate.gate(null,w):null,trustedAt,pointerCanvasPoint,pointerTypes:['mouse','pen','touch'],draw(){camera.updateMatrixWorld(true)},fail:m=>{throw Error(m)},act(action,value,a){calls.push([action,value]);assert.equal(h.candidate.auth.apply({action,value},a).ok,true)},$: $,renderer:{setSize(){}}};
 const f=new Function('d',`const {canvas,host,document,T,rig,camera,orbit,fixedView,gate,trusted,trustedAt,pointerCanvasPoint,pointerTypes,draw,fail,act,$,renderer}=d;let down=null,viewEpoch=0,asset='direct',view='card',fieldWidth=.18,lastViewport=null,terminal=false,cameraReady=false,feature='';${part(' function retireGesture()',' function hide(')}${part(' function cameraProjection()',' function configure(')}${part(' const rectArray=',' hide(\'Verifying exact')}${part('  const resize=','  resizeObserver=')}${part('  const layoutChanged=','layoutObserver=new MutationObserver')}return{setCamera,resize,layoutChanged,hit,get pending(){return down}};`)(d);
 f.setCamera(h.candidate.auth.current(),'direct','card');f.resize();const o=direct.scene.getObjectByName('detached_count_card_panel'),bb=new T.Box3().setFromObject(o,true),point=bb.getCenter(new T.Vector3());point.z=bb.max.z;const n=point.project(camera),xy=[(n.x+1)*300,(1-n.y)*225];
 function p(type,at=xy,trust=true,extra={}){return event(canvas,trust,{type,pointerId:3,pointerType:'mouse',clientX:at[0],clientY:at[1],isPrimary:true,button:0,buttons:type==='pointerup'?0:1,...extra})}
 return {h,canvas,doc,human,f,calls,camera,rig,xy,$,source:(at=xy)=>f.hit(p('pointerdown',at),human),fire:(type,at,trust,extra)=>listeners[type](p(type,at,trust,extra))};}
 let a=await mount();assert.equal(a.source().originalName,'detached_count_card_panel');a.fire('pointerdown');assert.equal(a.f.pending.hit.originalName,'detached_count_card_panel');const reads=a.h.reads;for(const extra of [{pointerId:6,pointerType:'pen'},{pointerId:3,pointerType:'pen'},{pointerId:6,pointerType:'touch'}])a.fire('pointerdown',undefined,true,extra);for(const k of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel'])a.fire(k,undefined,false);assert.equal(a.h.reads,reads);assert.ok(a.f.pending);a.fire('pointerup');assert.deepEqual(a.calls,[['next',null]]);assert.equal(a.h.writes,1);
 for(const k of ['mouse','pen','touch']){a=await mount();a.fire('pointerdown',undefined,true,{pointerType:k});a.fire('pointerup',undefined,true,{pointerType:k});assert.equal(a.h.writes,1)}
 for(const k of ['pointercancel','lostpointercapture']){a=await mount();a.fire('pointerdown');a.fire(k,undefined,true,{pointerId:9});assert.ok(a.f.pending);a.fire(k);assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.writes,0)}
 for(const bad of [{button:2,buttons:2},{isPrimary:false},{button:1,buttons:4}]){a=await mount();a.fire('pointerdown',undefined,true,bad);assert.equal(a.f.pending,null);a.fire('pointerup');assert.equal(a.h.writes,0)}
 a=await mount();a.fire('pointerdown');const t=a.h.candidate.auth.current();a.f.setCamera(t,'history','whole');a.f.setCamera(t,'direct','card');a.fire('pointerup');assert.equal(a.h.writes,0);a=await mount();a.fire('pointerdown');a.human.width--;a.human.right--;a.f.resize();a.human.width++;a.human.right++;a.f.resize();a.fire('pointerup');assert.equal(a.h.writes,0);a=await mount();a.fire('pointerdown');a.f.layoutChanged();a.f.resize();a.fire('pointerup');assert.equal(a.h.writes,1);
 a=await mount();a.fire('pointerdown');a.h.peer(B);a.fire('pointerup');assert.equal(a.h.raw,B);assert.equal(a.h.writes,0);a=await mount();a.f.setCamera(a.h.candidate.auth.current(),'history','front');const ctr=[300,225];assert.equal(a.source(ctr).kind,'historical-static');a.fire('pointerdown',ctr);a.fire('pointerup',ctr);assert.equal(a.h.writes,0);assert.match(a.$('feature').textContent,/historical cabinet surface/);
});

test('actual integrated original detached panel plus pinned guarded r182: unchanged touch succeeds, pinch and mixed-button ABA retire source without extra draws or up reads',async()=>{
 function Target(o){const listeners=new Map();return Object.assign(o,{listeners,addEventListener(type,fn,options){const cap=options===true||options?.capture===true,a=listeners.get(type)||[];if(!a.some(v=>v.fn===fn&&v.cap===cap))a.push({fn,cap});listeners.set(type,a)},removeEventListener(type,fn,options){const cap=options===true||options?.capture===true;listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn||x.cap!==cap))},dispatch(type,e){e.type=type;e.currentTarget=this;for(const v of [...(listeners.get(type)||[])].sort((a,b)=>Number(b.cap)-Number(a.cap))){if(e.stopped)break;v.fn(e)}return e}})}
 async function mount(){
  const h=setup({raw:null}),canvas=Target(h.canvas),doc=Target(h.document),rect={left:0,top:0,right:600,bottom:450,width:600,height:450},host={getBoundingClientRect:()=>({width:rect.width,height:rect.height})},captured=new Set();doc.elementFromPoint=()=>canvas;Object.assign(canvas,{ownerDocument:doc,isConnected:true,style:{},clientWidth:600,clientHeight:450,width:600,height:450,getRootNode:()=>doc,getBoundingClientRect:()=>rect,setPointerCapture(id){captured.add(id)},hasPointerCapture:id=>captured.has(id),releasePointerCapture(id){captured.delete(id)}});
  const db=bytes('model'),hb=gunzipSync(bytes('history')),direct=await parse(db),history=await parse(hb),rig=buildRig(direct,history,db,hb,JSON.parse(bytes('interaction')),fakeCanvas),camera=new T.OrthographicCamera(-.25,.25,.25,-.25,.001,5);rig.pose(codec.report(codec.initial()));
  const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas),calls=[],fields=new Map();let enabled=false,cameraDraws=0,retire;
  const $=id=>{if(!fields.has(id))fields.set(id,{textContent:''});return fields.get(id)},d={canvas,host,document:doc,T,rig,camera,orbit,fixedView,gate:h.candidate.gate,trusted:(e,t,w=false)=>trustedAt(e,t)&&e.target===t?h.candidate.gate(null,w):null,trustedAt,pointerCanvasPoint,pointerTypes:['mouse','pen','touch'],draw(){if(!enabled)return;camera.updateMatrixWorld(true);if(h.candidate.gate()){cameraDraws++;h.renderer.render(h.scene,h.camera)}},fail:m=>{throw Error(m)},act(action,value,a){calls.push([action,value]);assert.equal(h.candidate.auth.apply({action,value},a).ok,true)},$,renderer:{setSize(w,z){canvas.width=w;canvas.height=z}}};
  const f=new Function('d',`const {canvas,host,document,T,rig,camera,orbit,fixedView,gate,trusted,trustedAt,pointerCanvasPoint,pointerTypes,draw,fail,act,$,renderer}=d;let down=null,viewEpoch=0,asset='direct',view='card',fieldWidth=.18,lastViewport=null,terminal=false,cameraReady=false,feature='';${part(' function retireGesture()',' function hide(')}${part(' function cameraProjection()',' function configure(')}${part(' const rectArray=',' hide(\'Verifying exact')}${part('  const resize=','  resizeObserver=')}return{setCamera,resize,hit,orbitChanged,retireUnheld,get pending(){return down}};`)(d);
  // In product source the source canvas handlers precede OrbitControls' bubble
  // callbacks. Move only these observed modeled listener slots into that order.
  for(const type of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture']){const a=canvas.listeners.get(type)||[];const vendor=[orbit._onPointerDown,orbit._onPointerUp,orbit._onPointerMove];a.sort((x,y)=>Number(vendor.includes(x.fn))-Number(vendor.includes(y.fn)))}
  retire=bindNativeOrbitPointers(orbit,canvas,f.retireUnheld);orbit.enableDamping=false;orbit.enablePan=true;orbit.addEventListener('change',f.orbitChanged);f.setCamera(h.candidate.auth.current(),'direct','card');f.resize();camera.updateMatrixWorld(true);enabled=true;
  const marker=direct.scene.getObjectByName('detached_count_card_panel'),bb=new T.Box3().setFromObject(marker,true),p=bb.getCenter(new T.Vector3());p.z=bb.max.z;const n=p.project(camera),xy=[(n.x+1)*300,(1-n.y)*225];assert.ok(xy.every(Number.isFinite));
  const snapshot=()=>({zoom:camera.zoom,m:camera.projectionMatrix.elements.slice()}),sameProjection=(a,b)=>Object.is(a.zoom,b.zoom)&&a.m.every((v,i)=>Object.is(v,b.m[i]));
  function fire(type,id,at,extra={}){const target=canvas,e=event(target,true,{target,type,pointerId:id,pointerType:'touch',isPrimary:id===3,clientX:at[0],clientY:at[1],pageX:at[0],pageY:at[1],button:type==='pointerdown'||type==='pointerup'?0:-1,buttons:type==='pointerup'||type==='pointercancel'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,...extra});canvas.dispatch(type,e);if(['pointermove','pointerup'].includes(type)&&!e.stopped)doc.dispatch(type,e);return e}
  const hit=()=>f.hit(event(canvas,true,{pointerId:3,pointerType:'touch',clientX:xy[0],clientY:xy[1]}),rect);const primary=()=>fire('pointerdown',3,xy),second=[xy[0]+35,xy[1]+25],moved=[xy[0]+37,xy[1]+26];
  return {h,canvas,doc,camera,orbit,f,calls,xy,second,moved,primary,fire,hit,snapshot,sameProjection,loseCapture(id){captured.delete(id)},get cameraDraws(){return cameraDraws},close(){retire();guard()}};
 }
 let a=await mount(),before=a.snapshot(),sourceHit=a.hit();assert.equal(sourceHit.index,1);a.primary();a.fire('pointerup',3,a.xy);assert.deepEqual(a.calls,[['next',null]]);assert.equal(a.h.writes,1);assert.equal(a.cameraDraws,0);assert.ok(a.sameProjection(before,a.snapshot()));a.close();
 a=await mount();before=a.snapshot();a.primary();let reads=a.h.reads;const press=a.f.pending;a.fire('pointerdown',4,a.second);assert.deepEqual(a.orbit._pointers,[3,4]);assert.equal(a.h.reads,reads);assert.equal(a.f.pending,press);a.fire('pointerup',4,a.second);assert.equal(a.f.pending,press);assert.ok(a.sameProjection(before,a.snapshot()));a.fire('pointerup',3,a.xy);assert.deepEqual(a.calls,[['next',null]]);assert.equal(a.h.writes,1);assert.equal(a.cameraDraws,0);a.close();
 for(const aba of [false,true]){a=await mount();before=a.snapshot();sourceHit=a.hit();a.primary();reads=a.h.reads;a.fire('pointerdown',4,a.second);assert.equal(a.h.reads,reads);assert.ok(a.f.pending);a.fire('pointermove',4,a.moved);assert.notEqual(a.camera.zoom,1);assert.equal(a.cameraDraws,1);assert.equal(a.f.pending,null);assert.equal(a.h.writes,0);let now=a.hit();assert.equal(now.index,1);assert.equal(now.sourceUUID,sourceHit.sourceUUID);assert.equal(a.sameProjection(before,a.snapshot()),false);
  if(aba){a.fire('pointermove',4,a.second);assert.equal(a.camera.zoom,1);assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.cameraDraws,2);now=a.hit();assert.equal(now.index,1);assert.equal(now.sourceUUID,sourceHit.sourceUUID);assert.equal(a.f.pending,null)}
  reads=a.h.reads;a.fire('pointerup',4,aba?a.second:a.moved);a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.deepEqual(a.calls,[]);assert.equal(a.h.writes,0);assert.equal(a.h.raw,null);assert.equal(a.cameraDraws,aba?2:1);assert.deepEqual(a.orbit._pointers,[]);a.close();
 }
 // Genuine-shaped non-touch mixed-mask movement retires source immediately,
 // including a documented callback path when capture is absent in the model.
 // The latter intentionally does not deliver lostpointercapture: no native
 // event ordering is established by this controlled extracted-path test.
 for(const kind of ['mouse','pen'])for(const route of ['canvas','document']){
  a=await mount();before=a.snapshot();sourceHit=a.hit();assert.equal(sourceHit.index,1);a.fire('pointerdown',3,a.xy,{pointerType:kind});const held=a.f.pending;assert.equal(held.hit.index,1);reads=a.h.reads;const unchangedRaw=a.h.raw;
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
  a.fire('pointerup',3,[a.xy[0]+.1,a.xy[1]],{pointerType:kind});assert.deepEqual(a.calls,[['next',null]]);assert.equal(a.h.writes,1);a.close();
 }
 // Up-time witness rejects direct genuine-layout-like backing or projection
 // differences even if no Orbit change notification was observed in this model.
 for(const changed of [a=>a.canvas.width++,a=>{a.camera.zoom=1.001;a.camera.updateProjectionMatrix()},a=>{a.camera.projectionMatrix.elements[8]=.0001}]){a=await mount();a.primary();reads=a.h.reads;changed(a);a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.cameraDraws,0);a.close()}
 // A changed backing observed by the existing genuine Orbit change callback
 // retires the same owner even if the backing and projection later return.
 a=await mount();before=a.snapshot();a.primary();a.canvas.width++;a.fire('pointermove',3,[a.xy[0]+.1,a.xy[1]],{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.f.pending,null);assert.equal(a.cameraDraws,1);a.canvas.width--;a.fire('pointermove',3,a.xy,{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.equal(a.f.pending,null);reads=a.h.reads;a.fire('pointerup',3,a.xy);assert.equal(a.h.reads,reads);assert.equal(a.h.writes,0);assert.equal(a.cameraDraws,2);a.close();
 // Existing actual-shaped tiny orientation at unchanged projection remains
 // eligible when the same nearest original mesh/semantic still owns the hit.
 a=await mount();before=a.snapshot();a.primary();a.fire('pointermove',3,[a.xy[0]+.1,a.xy[1]],{buttons:1});assert.ok(a.sameProjection(before,a.snapshot()));assert.ok(a.f.pending);assert.equal(a.hit().index,1);assert.equal(a.cameraDraws,1);a.fire('pointerup',3,[a.xy[0]+.1,a.xy[1]]);assert.equal(a.h.writes,1);a.close();
});

test('actual source theme applies latest palette only after existing authority and is idempotent at same mode',()=>{
 const calls=[];let palette='#e4d9c4',terminal=false,valid=true,reads=0,draws=0;const d={palette:()=>palette,isTerminal:()=>terminal,gate(){reads++;return valid},renderer:{setClearColor(c){calls.push(c)}},draw(){draws++},fail(){throw Error('unexpected theme fault')},getComputedStyle(){return {getPropertyValue:()=>palette}},document:{documentElement:{}}};const fn=new Function('d',`const{gate,renderer,draw,fail,getComputedStyle,document}=d;let terminal=false,appliedPalette=null; ${part('  function theme(){','  queue=deferredTheme')}return{theme,retire(){terminal=true}};`)(d);
 fn.theme();assert.deepEqual(calls,['#e4d9c4']);assert.equal(reads,1);assert.equal(draws,1);fn.theme();fn.theme();assert.equal(reads,1);assert.equal(draws,1);palette='#302c29';fn.theme();assert.deepEqual(calls,['#e4d9c4','#302c29']);assert.equal(reads,2);assert.equal(draws,2);valid=false;palette='#ffefc0';fn.theme();assert.equal(reads,3);assert.equal(draws,2);fn.retire();fn.theme();assert.equal(reads,3);
});

test('actual raw/report export handlers revalidate exact current custody before native download; untrusted or stale peer bytes never export',()=>{
 function mount(raw=A){let current=raw,denied=false,reads=0,downloads=[],listeners={},known=true;const fields={};const $=id=>fields[id]??=( {addEventListener(k,f){listeners[id+':'+k]=f}} );const storage={getItem(){reads++;if(denied)throw Error('denied');return current},setItem(){throw Error('unexpected write')}};const auth=createCustody({storage,holds:()=>known,onWithdraw(){known=false}}),t=auth.begin();auth.bind(codec,t);function gate(token=null,w=false,v=true){const a=auth.current();return a.known&&(!v||a.valid)&&(!token||auth.same(token,w))?a:null}
 const d={$,trustedAt,gate,encodeUnits,codec,download(data,name,mime){downloads.push({data,name,mime})},refresh(){},say(){},auth};
 const f=new Function('d',`const{$,trustedAt,gate,encodeUnits,codec,download,refresh,say}=d;let pending=null,terminal=false,forensic=null;function trusted(e,t,w=false,v=true){return trustedAt(e,t)&&e.target===t&&!pending?gate(null,w,v):null} ${part(" $('download').addEventListener",' function showConsent(')}${part(" $('report').addEventListener",' const card=')}return {get forensic(){return forensic}};`)(d);
 return {f,downloads,peer:x=>current=x,deny:()=>denied=true,click:(id,trust=true)=>listeners[id+':click'](event($(id),trust)),get reads(){return reads},get known(){return known}};
 }
 for(const id of ['download','report']){let h=mount();let n=h.reads;h.click(id,false);assert.equal(h.reads,n);assert.equal(h.downloads.length,0);h.peer(B);h.click(id);assert.equal(h.known,false);assert.equal(h.downloads.length,0);h=mount();h.deny();h.click(id);assert.equal(h.known,false);assert.equal(h.downloads.length,0);h=mount();h.click(id);assert.equal(h.downloads.length,1);if(id==='download')assert.equal(decodeUnits(h.downloads[0].data),A);else assert.deepEqual(JSON.parse(h.downloads[0].data),codec.report(codec.parseRaw(A).state));}
 const malformed='x\0\ud800\r\n',h=mount(malformed);h.click('report');assert.equal(h.downloads.length,0);h.click('download');assert.deepEqual([...h.downloads[0].data],[120,0,0,0,0,216,13,0,10,0]);assert.equal(h.f.forensic,malformed);
});

test('actual configure restores first fixed camera before showing exact repaired original source, never stale chart while corrupt',()=>{
 const order=[],fields=new Map(),$=id=>{if(!fields.has(id))fields.set(id,{textContent:'',value:'',style:{},disabled:true,hidden:false,setAttribute(){},removeAttribute(){}});return fields.get(id)},root={dataset:{},querySelectorAll(){return []}};
 let current={known:true,valid:false,authority:true,raw:'x\0\ud800'},d={root,$,codec,LIMIT,FIXTURE,fmt:x=>String(x),orbit:{enabled:false},rig:{root:{visible:false},pose(r){assert.equal(r.archiveId,FIXTURE);order.push('pose')}},camera:{zoom:1},gate(a=null,w=false,v=true){return current.known&&(!v||current.valid)&&(!w||current.authority)?current:null},hide(){order.push('hide');$('chart').hidden=true},say(){},draw(){order.push('draw')},valid(){return current.valid}};
 const f=new Function('d',`const{root,$,codec,LIMIT,FIXTURE,fmt,orbit,rig,camera,gate,hide,say,draw}=d;let asset='direct',view='whole',fieldWidth=.50,cameraReady=false,feature='',artwork=true,leaseStatus='',pending=null,forensic=null,file=$('file');function setCamera(){order.push('preset');cameraReady=true}function show(){assert.equal(cameraReady,true);order.push('show')}function fail(m){throw Error(m)}const order=d.order,assert=d.assert;${part(' function configure(',' function refresh()')}return {configure};`)({...d,order,assert});
 f.configure(current);assert.deepEqual(order,['hide']);assert.equal($('chart').hidden,true);assert.equal(d.rig.root.visible,false);
 current={known:true,valid:true,authority:true,raw:codec.blankRaw(),state:codec.initial()};f.configure(current);assert.deepEqual(order,['hide','pose','preset','show','draw']);assert.equal($('chart').hidden,false);assert.equal(d.rig.root.visible,true);assert.equal($('card-name').textContent,'REFERENCE');assert.equal($('total').textContent,'8');
});

test('Doric technical text strengthening stays within the original station roles and changes ink only',()=>{
 const css=readFileSync(new URL('../src/lib/equipment/11-01/passive.css',import.meta.url),'utf8');
 const roles=['#doric-custody #doric-field','#doric-custody .series','#doric-custody #doric-sequence','#doric-custody .refs figcaption','#doric-custody .tablewrap :is(th,td)','#doric-custody .doric-chart-row > strong'];
 const rule=roles.join(',\n')+' {\n  -webkit-text-stroke: .6px currentColor;\n}';
 const boundary='/* Improve the legibility of residual small punctuation in the three measured roles. */';
 const parts=css.split(boundary);assert.equal(parts.length,2);
 assert.ok(parts[0].trimEnd().endsWith(rule));
 assert.equal((parts[0].match(/text-stroke/g)||[]).length,1);
 assert.equal((css.match(/-webkit-text-stroke: \.6px currentColor;/g)||[]).length,1);
 const markup=readFileSync(new URL('../src/pages/simulations/equipment/11-01/simulator.astro',import.meta.url),'utf8');
 for(const id of ['doric-field','doric-sequence','doric-circle-count','doric-square-count','doric-diamond-count'])assert.equal((markup.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.equal((markup.match(/class="doric-chart-row"/g)||[]).length,3);
 assert.equal((markup.match(/class="tablewrap"/g)||[]).length,2);
 assert.ok(markup.includes('class="series"')&&markup.includes('class="refs"')&&markup.includes('<figcaption>'));
});

test('Doric residual punctuation legibility changes only the three measured roles',()=>{
 const css=readFileSync(new URL('../src/lib/equipment/11-01/passive.css',import.meta.url),'utf8');
 const roles=['#doric-custody #doric-field','#doric-custody .refs figcaption','#doric-custody .refs + .tablewrap tbody td:nth-child(3)'];
 const tail='\n/* Improve the legibility of residual small punctuation in the three measured roles. */\n'+roles.join(',\n')+' {\n  font-size: 1rem;\n  -webkit-text-stroke: 1px currentColor;\n}\n';
 assert.ok(css.endsWith(tail));
 assert.equal(createHash('sha256').update(css.slice(0,-tail.length)).digest('hex'),'1183c16e6998439dc96ca805a6f5822b079b8b3a27a9513be8781379d2710c02');
 assert.equal((css.match(/text-stroke/g)||[]).length,2);
 assert.equal((css.match(/-webkit-text-stroke: 1px currentColor;/g)||[]).length,1);
 const markup=readFileSync(new URL('../src/pages/simulations/equipment/11-01/simulator.astro',import.meta.url),'utf8');
 assert.equal(createHash('sha256').update(markup).digest('hex'),'e0728d3241d4807c59b974b9e21124f69200bce70a563f9059932c76e5a6f01e');
 assert.equal((markup.match(/id="doric-field"/g)||[]).length,1);
 assert.match(markup,/<div class="refs">[\s\S]*?<figcaption>[\s\S]*?<\/figcaption>[\s\S]*?<\/div>\s*<div class="tablewrap"><table><thead><tr><th>Property<\/th><th>Value<\/th><th>Evidence \/ role<\/th><\/tr><\/thead><tbody>/);
 const body=markup.split('<th>Evidence / role</th></tr></thead><tbody>')[1].split('</tbody>')[0];
 const rows=[...body.matchAll(/<tr>(.*?)<\/tr>/gs)];
 assert.equal(rows.length,3);
 for(const row of rows)assert.equal((row[1].match(/<td>/g)||[]).length,3);
});
