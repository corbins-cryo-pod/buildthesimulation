import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';
import {KEY,blankRaw,parseRaw,appendRaw,createCustody,encodeUnits,decodeUnits,MAX_BYTES,projectResult} from '../public/equipment/10-02/passive-session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes,guardCanvasPointers,bindNativeOrbitPointers,pointerCanvasPoint} from '../src/lib/equipment/10-02/passive-boundary.mjs';
const source=readFileSync(new URL('../src/lib/equipment/10-02/passive-client.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const sourceSection=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i);return source.slice(i,j)};
import * as Three from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildPassiveRig,POSES,displayFractions} from '../src/lib/equipment/10-02/passive-rig.mjs';
import * as solver from '../public/equipment/10-02/adc.mjs';
const archive=JSON.parse(readFileSync(new URL('../public/equipment/10-02/multiclamp-input.json',import.meta.url),'utf8'));
const A=appendRaw(null,{action:'power',value:null}),B=appendRaw(A,{action:'power',value:null});
function setup({begin=true}={}){
 let raw=A,reads=0,writes=0,underlying=0,lock=true,loss=false,cb=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',replaceChildren(){},setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){if(k==='hidden')this.hidden=false;else delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
 const $=id=>{if(!dom.has(id))dom.set(id,el(id));return dom.get(id)};
 const canvas=$('model');canvas.isConnected=true;canvas.hasAttribute=()=>false;
 const chart=$('chart'),visuals=[canvas,chart],file=$('file'),dialog=$('consent');dialog.open=false;dialog.close=()=>dialog.open=false;chart.replaceChildren=()=>{};
 const allButtons=[el('operation'),el('export'),el('import')],root={dataset:{}},rig={root:{visible:true}},orbit={enabled:true},resizeObserver={disconnect(){}};
 const context={canvas,isContextLost:()=>loss};
 const scene={background:{isColor:true,clone(){return {setStyle(){return this}}}},children:[]},camera={};
 const renderer={domElement:canvas,getContext:()=>context,getRenderTarget:()=>null,getScissorTest:()=>false,getClearAlpha:()=>1,dispose(){},render(s,c){assert.equal(s,scene);assert.equal(c,camera);underlying++}};
 const viewRoot={dataset:{theme:'light'}},document={documentElement:viewRoot};
 const win={addEventListener(type,handler){if(!themeHandlers.has(type))themeHandlers.set(type,[]);themeHandlers.get(type).push(handler)},removeEventListener(){},dispatchEvent(event){for(const h of themeHandlers.get(event.type)||[])h(event)}};
 const env={window:win,document,MutationObserver:class{constructor(f){this.f=f}observe(){}},getComputedStyle(){return {getPropertyValue(){return '#e2d6c0'}}},Event:class{constructor(type){this.type=type}},requestAnimationFrame:f=>{cb.push(f);return cb.length},cancelAnimationFrame(){}};
 vm.runInNewContext(shared,env);
 // Actual prior shared attach implementation, then exact candidate final outer gate.
 env.BTSViewer.attach(renderer);
 const install=sourceSection('  installOuterRender(renderer,','  const removePointerGuard').trim();
 const storageHandler=sourceSection(" window.addEventListener('storage'"," canvas.addEventListener('webglcontextlost'");
 const glHandlers=sourceSection(" canvas.addEventListener('webglcontextlost'"," function draw()");
 const candidate=new Function('d',`
 const {canvas,chart,visuals,file,dialog,root,rig,orbit,resizeObserver,context,renderer,scene,camera,storage,session,$,allButtons,window,document,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;
 let terminal=false,sourceOK=true,held=true,forensic=null,projected={},pending=null,choice=null,arm=null,down=null,lostObserved=false;
 let retireOrbitInput=()=>{},queue=null,observer=null,raf=null,busy=false,moveToken=0,release=()=>d.release();const allControls=()=>allButtons;const cancelAnimationFrame=()=>{};
 ${sourceSection(' function stopMove()',' function hide(')}
 ${sourceSection(' function state()',' function stopMove()')}
 ${sourceSection(' function hide(',' function withdraw(')}
 ${sourceSection(' function withdraw(',' const auth=')}
 const auth=createCustody({storage,holds:()=>held&&!terminal,onWithdraw:withdraw});if(d.begin)auth.begin();
 ${sourceSection(' function fail(',' function trusted(')}
 ${storageHandler}
 ${glHandlers}
 ${install}
 return {auth,gate,state,fail,setTheme(q,o){queue=q;observer=o},get terminal(){return terminal},get lostObserved(){return lostObserved},get stopped(){return moveToken}};
 `)({canvas,chart,visuals,file,dialog,root,rig,orbit,resizeObserver,context,renderer,scene,camera,storage,session,$,allButtons,window:win,document,begin,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,release:()=>lock=false});
 return {candidate,canvas,chart,visuals,root,rig,orbit,allButtons,renderer,scene,camera,storage,session,win,document,viewRoot,cb,listeners,
  peer:v=>raw=v,lost:v=>loss=v,get raw(){return raw},get reads(){return reads},get writes(){return writes},get underlying(){return underlying},get lock(){return lock}};
}
function neutral(h){assert.equal(h.root.dataset.authority,'false');assert.equal(h.root.dataset.phase,'unknown');assert.ok(h.visuals.every(c=>c.hidden&&c['aria-hidden']==='true'));assert.equal(h.rig.root.visible,false);assert.equal(h.orbit.enabled,false);assert.ok(h.allButtons.every(b=>b.disabled));assert.equal(h.lock,false)}
function event(target,trust=true,extras={}){return {isTrusted:trust,currentTarget:target,target,stopped:false,prevented:false,stopImmediatePropagation(){this.stopped=true},preventDefault(){this.prevented=true},...extras}}
test('actual old shared scheduled callback hits final candidate attached boundary and stale B never reaches raw draw',()=>{
 const h=setup();assert.equal(h.underlying,0);h.renderer.render(h.scene,h.camera);assert.equal(h.underlying,1);
 h.viewRoot.dataset.theme='dark';h.win.dispatchEvent({type:'bts:themechange'});assert.equal(h.cb.length,1);h.cb.shift()(12);assert.equal(h.underlying,2);
 h.viewRoot.dataset.theme='light';h.win.dispatchEvent({type:'bts:themechange'});assert.equal(h.cb.length,1);
 h.peer(B);const reads=h.reads;h.cb.shift()(13);assert.equal(h.underlying,2);assert.equal(h.writes,0);assert.equal(h.raw,B);assert.ok(h.reads>reads);neutral(h);
 const terminal=h.reads;h.renderer.render(h.scene,h.camera);assert.equal(h.underlying,2);assert.equal(h.reads,terminal);
});
test('actual native handler body distinguishes fake events and native pre-event loss; no durable process hold',()=>{
 let h=setup(),lost=h.listeners.get('model:webglcontextlost'),restore=h.listeners.get('model:webglcontextrestored');
 assert.equal(lost.capture,true);assert.equal(restore.capture,true);
 let fake=event(h.canvas,false);lost.h(fake);assert.equal(fake.stopped,true);assert.equal(h.candidate.terminal,false);
 fake=event(h.canvas,false);restore.h(fake);assert.equal(fake.stopped,true);assert.equal(h.candidate.terminal,false);h.renderer.render(h.scene,h.camera);assert.equal(h.underlying,1);
 h.lost(true);const original=h.raw;h.renderer.render(h.scene,h.camera);assert.equal(h.underlying,1);assert.equal(h.writes,0);assert.equal(h.raw,original);neutral(h);
 const actual=event(h.canvas,true);lost.h(actual);assert.equal(actual.prevented,true);assert.equal(h.candidate.lostObserved,true);assert.equal(h.writes,0);
 h=setup();h.lost(true);lost=h.listeners.get('model:webglcontextlost');const native=event(h.canvas,true);lost.h(native);assert.equal(native.prevented,true);assert.equal(h.candidate.lostObserved,true);assert.equal(h.writes,0);neutral(h);
});
test('actual captured source event handler rejects B→A/clear→A before source read; deferred theme native-task model cancels',()=>{
 for(const tuple of [[KEY,B],[null,null]]){
  const h=setup(),reads=h.reads;let scheduled=[],canceled=[],calls=0;
  const q=deferredTheme({schedule:cb=>{scheduled.push(cb);return 7},cancel:id=>canceled.push(id),apply:()=>{calls++;h.candidate.state();h.renderer.render(h.scene,h.camera)}});
  // Earlier global theme handler / mutation checkpoint can schedule before
  // later capture listener; source observer performs no authority or draw.
  q.request();q.request();assert.equal(scheduled.length,1);assert.equal(h.reads,reads);
  let disconnected=0;h.candidate.setTheme(q,{disconnect(){disconnected++}});
  h.win.dispatchEvent({type:'storage',isTrusted:true,currentTarget:h.win,storageArea:h.storage,key:tuple[0],newValue:tuple[1]});
  assert.equal(disconnected,1);assert.deepEqual(canceled,[7]);assert.equal(h.reads,reads);assert.equal(h.raw,A);assert.equal(h.writes,0);neutral(h);
  scheduled[0]();q.request();assert.equal(calls,0);assert.equal(h.reads,reads);
 }
 const h=setup(),reads=h.reads;for(const event of [{isTrusted:false,storageArea:h.storage,key:KEY,newValue:B},{isTrusted:true,storageArea:h.session,key:null,newValue:null},{isTrusted:true,storageArea:{},key:KEY,newValue:B}])h.win.dispatchEvent({type:'storage',currentTarget:h.win,...event});
 assert.equal(h.candidate.terminal,false);assert.equal(h.reads,reads);
});
test('actual captured trusted early current-key removal before first getter cannot adopt or grant writer',()=>{
 for(const events of [[{key:KEY,newValue:null}],[{key:null,newValue:null}],[{key:KEY,newValue:B},{key:KEY,newValue:A}]]){
  const h=setup({begin:false});h.peer(events.at(-1).newValue);for(const payload of events)h.win.dispatchEvent({type:'storage',isTrusted:true,currentTarget:h.win,storageArea:h.storage,...payload});
  assert.equal(h.reads,0);assert.equal(h.writes,0);neutral(h);
  const v=h.candidate.auth.begin();assert.equal(v.known,false);assert.equal(v.authority,false);
  assert.equal(h.candidate.auth.apply({action:'power',value:null},v).ok,false);
  h.renderer.render(h.scene,h.camera);assert.equal(h.underlying,0);assert.equal(h.reads,0);assert.equal(h.writes,0);assert.equal(h.raw,events.at(-1).newValue);
 }
});
test('actual native pagehide handler accepts only trusted Window currentTarget and Window/Document target',()=>{
 for(const targetType of ['window','document']){
  const h=setup(),a=h.candidate.auth.current(),reads=h.reads;let calls=0,canceled=[],disconnected=0,cb;
  const q=deferredTheme({schedule:f=>{cb=f;return 91},cancel:id=>canceled.push(id),apply:()=>calls++});h.candidate.setTheme(q,{disconnect(){disconnected++}});q.request();
  for(const bad of [{isTrusted:false,currentTarget:h.win,target:h.win},{isTrusted:true,currentTarget:h.win,target:{}},{isTrusted:true,currentTarget:{},target:h.document}]){h.win.dispatchEvent({type:'pagehide',...bad});assert.equal(h.candidate.terminal,false)}
  h.win.dispatchEvent({type:'pagehide',isTrusted:true,currentTarget:h.win,target:targetType==='window'?h.win:h.document});assert.equal(disconnected,1);assert.deepEqual(canceled,[91]);assert.equal(h.raw,A);assert.equal(h.writes,0);assert.equal(h.reads,reads);assert.equal(h.candidate.auth.same(a),false);neutral(h);
  cb();assert.equal(calls,0);
 }
});
test('exact verified source bytes fail before parser or import on same-length poison',async()=>{
 const bytes=Uint8Array.of(1,2,3),hash=createHash('sha256').update(bytes).digest('hex');let calls=0;
 const good=await verifiedBytes('/source',3,hash,async()=>{calls++;return {ok:true,arrayBuffer:async()=>bytes.buffer}});assert.deepEqual(new Uint8Array(good),bytes);assert.equal(calls,1);
 await assert.rejects(verifiedBytes('/source',3,hash,async()=>({ok:true,arrayBuffer:async()=>Uint8Array.of(1,2,4).buffer})),/hash mismatch/);
 assert.match(source,/solver=await import\(\/\* @vite-ignore \*\/ url\)/);assert.match(source,/finally\{URL.revokeObjectURL\(url\)\}/);
 assert.match(source,/new GLTFLoader\(\)\.parseAsync\(sourceBytes/);
});
test('actual native file and affirmative handler paths reject synthetic file and stale peer while awaiting bytes',async()=>{
 const h=setup();let listened={},choice=null,arm=null,pending=null,readCount=0,forensic=null,projected=null;const old=h.raw;
 const file={files:[],value:'x',addEventListener(t,f){listened[t]=f}},dialog={close(){}},affirm={addEventListener(t,f){listened.affirm=f}};
 const blob={size:encodeUnits(B).length,arrayBuffer:()=>{readCount++;return new Promise(resolve=>blob.resolve=resolve)}};
 const show=[],setPending=(kind,record,token)=>{show.push({kind,record,token});pending={kind,record,token}};
 const code=sourceSection(" $('affirm').addEventListener('click'"," for(const [id,make,type,ext]");
 const mount=new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,showConsent,projectResult,solver,archive}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function setPending(v){pending=v}
 ${code}
 return {setPending};`)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,showConsent:setPending,projectResult,solver,archive});
 file.files=[blob];listened.click(event(file,false));listened.input(event(file,false));await listened.change(event(file,false));assert.equal(readCount,0);assert.equal(show.length,0);
 listened.click(event(file));listened.input(event(file));const pendingRead=listened.change(event(file));assert.equal(readCount,1);h.peer(B);blob.resolve(encodeUnits(A).buffer);await pendingRead;assert.equal(show.length,0);assert.equal(h.raw,B);assert.equal(h.writes,0);
 const fresh=setup(),before=fresh.candidate.auth.current(); // exact affirmative native source branch is reused with an already prepared token
 const aff=new Function('d',`const {trustedAt,gate,auth,affirm,dialog,projectResult,parseRaw,solver,archive}=d;let pending=d.pending,forensic=null,projected=null,terminal=false;const $=()=>affirm;function refresh(){}function say(){}${sourceSection(" $('affirm').addEventListener('click'"," $('repair').addEventListener('click'")}`)({trustedAt,gate:fresh.candidate.gate,auth:fresh.candidate.auth,affirm,dialog,projectResult,parseRaw,solver,archive,pending:{kind:'import',record:B,token:before}});
 fresh.peer(B);listened.affirm(event(affirm));assert.equal(fresh.raw,B);assert.equal(fresh.writes,0);
});

test('actual extracted trusted file input/change and affirmative commit the exact bytes once; no synthetic consent',async()=>{
 const h=setup(),listened={},affirm={addEventListener(t,f){listened.affirm=f}},file={files:[],value:'',addEventListener(t,f){listened[t]=f}},dialog={close(){}},seen=[],blob={size:encodeUnits(B).length,async arrayBuffer(){seen.push('file');return encodeUnits(B).buffer}};
 const code=sourceSection(" $('affirm').addEventListener('click'"," for(const [id,make,type,ext]");
 new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,seen,projectResult,solver,archive}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function showConsent(kind,record,token){seen.push('consent');pending={kind,record,token}}
 ${code}
 `)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,seen,projectResult,solver,archive});
 file.files=[blob];listened.click(event(file));listened.input(event(file));await listened.change(event(file));assert.deepEqual(seen,['file','consent']);assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm,false));assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm));assert.equal(h.raw,B);assert.equal(h.writes,1);
});

test('actual extracted pointer path preserves real pending against synthetic and requires native exact canvas ownership, matching loss and current raw',()=>{
 function mount(){
  const h=setup(),listeners={},calls=[],canvas=h.canvas;canvas.addEventListener=(type,f)=>listeners[type]=f;
  const bounds={left:10,top:10,right:210,bottom:210,width:200,height:200};canvas.getBoundingClientRect=()=>bounds;
  let owner=canvas;const document={elementFromPoint(x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y));return owner}};canvas.ownerDocument=document;
  class Ray{setFromCamera(p){this.p=p}}
  const d={canvas,document,rig:{firstHit(ray){assert.deepEqual(ray.p,{x:0,y:0});return{action:'map',value:1,source:'AI1'}}},camera:{updateMatrixWorld(){}},T:{Raycaster:Ray},gate:h.candidate.gate,trustedAt,pointerCanvasPoint,fail:h.candidate.fail,modelAction:(hit,a)=>calls.push({hit,a})};
  new Function('d',`const{canvas,document,rig,camera,T,gate,trustedAt,pointerCanvasPoint,modelAction,fail}=d;let down=null,currentPose='bench';function trusted(e,t){return trustedAt(e,t)?gate():null}
  ${sourceSection(" const pointerRect=b=>"," hide('Verifying exact")}`)(d);
  return {h,canvas,listeners,calls,bounds,setOwner:o=>owner=o};
 }
 const p=(h,trust=true,id=4,xy=[110,110],extra={})=>event(h.canvas,trust,{pointerId:id,clientX:xy[0],clientY:xy[1],isPrimary:true,button:0,buttons:1,...extra});
 const up=(h,trust=true,id=4,xy=[110,110],extra={})=>p(h,trust,id,xy,{buttons:0,...extra});
 let h=mount();h.listeners.pointerdown(p(h,false));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
  h=mount();h.listeners.pointerdown(p(h));const reads=h.h.reads;
  h.listeners[type]((type==='pointerup'?up:p)(h,false));assert.equal(h.h.reads,reads);assert.equal(h.calls.length,0);
  h.listeners.pointerup(up(h));assert.equal(h.calls.length,1);
 }
 for(const type of ['pointercancel','lostpointercapture']){
  h=mount();h.listeners.pointerdown(p(h));const reads=h.h.reads;
  h.listeners[type](p(h,true,9));h.listeners[type](p(h,true,4,[110,110],{target:{}}));h.listeners[type](p(h,true,4,[110,110],{currentTarget:{}}));assert.equal(h.h.reads,reads);
  h.listeners.pointerup(up(h));assert.equal(h.calls.length,1);
  h=mount();h.listeners.pointerdown(p(h));const before=h.h.reads;h.listeners[type](p(h));assert.equal(h.h.reads,before);
  h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.reads,before);assert.equal(h.h.writes,0);
 }
 h=mount();h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,true,9));assert.equal(h.calls.length,0);h.listeners.pointerup(up(h));assert.equal(h.calls.length,1);
 h=mount();h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,true,4,[160,160]));assert.equal(h.calls.length,0);
 h=mount();h.setOwner({});const reads=h.h.reads;h.listeners.pointerdown(p(h));h.setOwner(h.canvas);h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.reads,reads);
 h=mount();h.listeners.pointerdown(p(h));h.setOwner({});h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);
 h=mount();h.listeners.pointerdown(p(h));h.h.peer(B);h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.writes,0);neutral(h.h);
 for(const invalid of [{isPrimary:false},{button:2,buttons:2},{button:1,buttons:4},{buttons:3},{buttons:0},{target:{}},{currentTarget:{}},{pointerId:NaN},{clientX:NaN},{clientY:Infinity},{clientX:9},{clientY:211}]){
  h=mount();const reads=h.h.reads;h.listeners.pointerdown(p(h,true,4,[110,110],invalid));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.reads,reads);assert.equal(h.h.writes,0);
 }
 for(const invalid of [{isPrimary:false},{button:2},{button:1},{buttons:1},{buttons:2},{target:{}},{currentTarget:{}},{clientX:NaN},{clientY:Infinity},{clientX:9},{clientY:211}]){
  h=mount();h.listeners.pointerdown(p(h));const reads=h.h.reads;h.listeners.pointerup(up(h,true,4,[110,110],invalid));assert.equal(h.calls.length,0);assert.equal(h.h.reads,reads);assert.equal(h.h.writes,0);
 }
 for(const prop of ['left','top','right','bottom','width','height']){h=mount();h.bounds[prop]=NaN;const reads=h.h.reads;h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.reads,reads)}
 for(const pointerType of ['mouse','touch','pen']){h=mount();h.listeners.pointerdown(p(h,true,4,[110,110],{pointerType}));h.listeners.pointerup(up(h,true,4,[110,110],{pointerType}));assert.equal(h.calls.length,1);assert.equal(h.calls[0].hit.source,'AI1')}
 h=mount();h.listeners.pointerdown(p(h));h.listeners.pointerdown(p(h,true,9,[110,110],{isPrimary:false,pointerType:'touch'}));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);
});
test('same real source semantic and exact viewport are required across pointer down/up; actual frozen bench-to-input repro refuses',async()=>{
 globalThis.ProgressEvent??=class ProgressEvent{constructor(type,init={}){Object.assign(this,{type},init)}};
 globalThis.self??=globalThis;
 globalThis.createImageBitmap??=async blob=>{const bytes=new Uint8Array(await blob.arrayBuffer());assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);assert.equal(d.getUint32(8),13);return {width:d.getUint32(16),height:d.getUint32(20),close(){}}};
 const dir=new URL('../public/equipment/10-02/',import.meta.url),bytes=readFileSync(new URL('digidata-1550b.glb',dir)),manifest=JSON.parse(readFileSync(new URL('xr-manifest.json',dir),'utf8'));
 async function mount(){
  const h=setup({begin:false});h.peer(null);h.candidate.auth.begin();const canvas=h.canvas,listeners={},box={left:0,top:0,right:600,bottom:450,width:600,height:450},parent={width:600,height:450},doc={elementFromPoint:()=>canvas};
  canvas.addEventListener=(t,f)=>listeners[t]=f;canvas.ownerDocument=doc;canvas.getBoundingClientRect=()=>box;canvas.parentElement={getBoundingClientRect:()=>parent};
  const donor=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene,rig=buildPassiveRig(donor,manifest),s=parseRaw(null).state;
  rig.pose(s,displayFractions(s),null);
  const camera=new Three.PerspectiveCamera(35,600/450,.003,5),orbit=new OrbitControls(camera),hits=[],failures=[],draw=()=>camera.updateMatrixWorld(true),gate=h.candidate.gate;
  const d={canvas,document:doc,rig,camera,orbit,T:Three,POSES,gate,trustedAt,pointerCanvasPoint,draw,modelAction(hit,a){hits.push(hit);assert.equal(h.candidate.auth.apply({action:hit.action,value:hit.value},a).ok,true)},fail:m=>failures.push(m),renderer:{setSize(){}},chart:{hidden:true},paintPlot(){throw Error('unexpected chart')}};
  const f=new Function('d',`const{canvas,document,rig,camera,orbit,T,POSES,gate,trustedAt,pointerCanvasPoint,draw,modelAction,fail,renderer,chart,paintPlot}=d;let down=null,currentPose='bench',projected=null,busy=false;function trusted(e,t){return trustedAt(e,t)?gate():null}
  ${sourceSection(' function pose(',' function download(')}
  ${sourceSection(' const pointerRect=b=>'," hide('Verifying exact")}
  ${sourceSection('  let previousViewport=null;','  const initialPose=')}
  return{pose,resize,hit: pointerHit,get pending(){return down}};`)(d);
  f.pose('bench',h.candidate.auth.current());f.resize();
  const xy=[334.3990308193527,264.8894482744858];
  const ptr=(type,at=xy,trust=true)=>event(canvas,trust,{pointerId:7,clientX:at[0],clientY:at[1],isPrimary:true,button:0,buttons:type==='pointerup'?0:1});
  function sourceHit(at=xy){return f.hit(ptr('pointerdown',at),box)}
  return {h,canvas,box,parent,camera,orbit,rig,f,hits,failures,xy,sourceHit,down(at=xy){listeners.pointerdown(ptr('pointerdown',at))},up(at=xy){listeners.pointerup(ptr('pointerup',at))},move(at=xy,trust=true){listeners.pointermove(ptr('pointermove',at,trust))}};
 }
 let h=await mount(),a=h.sourceHit();assert.equal(a.source,'AI4');assert.equal(a.faceIndex,4737);assert.equal(a.action,'map');assert.equal(a.value,4);
 h.down();assert.equal(h.f.pending.source,'AI4');assert.equal(h.h.writes,0);
 h.f.pose('inputs',h.h.candidate.auth.current());const b=h.sourceHit();assert.equal(b.source,'AI6');assert.equal(b.faceIndex,5030);assert.equal(b.action,'map');assert.equal(b.value,6);assert.equal(h.f.pending,null);h.up();assert.equal(h.h.writes,0);assert.equal(h.h.raw,null);assert.equal(h.hits.length,0);assert.deepEqual(h.failures,[]);
 // A->B->A explicit view also retires pending before source state changes.
 h=await mount();h.down();h.f.pose('inputs',h.h.candidate.auth.current());h.f.pose('bench',h.h.candidate.auth.current());assert.equal(h.sourceHit().source,'AI4');h.up();assert.equal(h.h.writes,0);
 // Camera movement without a pose command is permitted only if semantic identity agrees.
 h=await mount();h.down();const p=POSES.inputs;h.camera.position.fromArray(p.from);h.orbit.target.fromArray(p.target);h.orbit.update();h.camera.updateMatrixWorld(true);assert.equal(h.sourceHit().source,'AI6');assert.equal(h.f.pending.source,'AI4');h.up();assert.equal(h.h.writes,0);assert.equal(h.hits.length,0);
 // True viewport resize, even away then back, retires the gesture at its first native callback.
 h=await mount();h.down();h.parent.width=620;h.box.width=h.box.right=620;h.f.resize();assert.equal(h.f.pending,null);h.parent.width=600;h.box.width=h.box.right=600;h.f.resize();h.up();assert.equal(h.h.writes,0);
 h=await mount();h.down();h.box.left=1;h.box.right=601;h.up();assert.equal(h.h.writes,0);
 // Unchanged ResizeObserver delivery does not invalidate a genuine click.
 h=await mount();h.down();h.f.resize();assert.ok(h.f.pending);h.up();assert.equal(h.h.writes,1);assert.equal(parseRaw(h.h.raw).state.firstInput,4);
 // A drag returning to the starting pixel is not a click; synthetic drag is inert.
 h=await mount();h.down();h.move([h.xy[0]+6,h.xy[1]]);h.move(h.xy);h.up();assert.equal(h.h.writes,0);
 h=await mount();h.down();h.move([h.xy[0]+6,h.xy[1]],false);h.up();assert.equal(h.h.writes,1);assert.equal(parseRaw(h.h.raw).state.firstInput,4);
 // Small movement across a different original triangle on the same actual AI4
 // semantic remains valid; no arbitrary triangle-index hit requirement.
 h=await mount();const first=h.sourceHit();let next=null;
 for(const delta of [[.25,0],[-.25,0],[.5,0],[-.5,0],[0,.5],[0,-.5],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,-2],[3,0],[-3,0],[0,3],[0,-3],[4,0],[-4,0],[0,4],[0,-4]]){const at=[h.xy[0]+delta[0],h.xy[1]+delta[1]],hit=h.sourceHit(at);if(hit?.source===first.source&&hit.action===first.action&&hit.value===first.value&&hit.faceIndex!==first.faceIndex){next={at,hit};break}}
 assert.ok(next);h.down();h.move(next.at);h.up(next.at);assert.equal(h.h.writes,1);assert.equal(h.hits[0].source,'AI4');assert.equal(h.hits[0].faceIndex,next.hit.faceIndex);assert.notEqual(h.hits[0].faceIndex,first.faceIndex);assert.equal(parseRaw(h.h.raw).state.firstInput,4);
});
test('pinned installed Three r182 OrbitControls exact candidate guard blocks unknown and same-active synthetic input; genuine native-shaped mouse, touch and pen retain camera behavior',()=>{
 assert.equal(Three.REVISION,'182');
 function EventTarget(){
  const listeners=new Map();return {listeners,addEventListener(type,fn,options){const cap=options===true||options?.capture===true,a=listeners.get(type)||[];if(!a.some(x=>x.fn===fn&&x.cap===cap))a.push({fn,cap});listeners.set(type,a)},removeEventListener(type,fn,options){const cap=options===true||options?.capture===true;listeners.set(type,(listeners.get(type)||[]).filter(x=>x.fn!==fn||x.cap!==cap))},dispatch(type,e){e.currentTarget=this;for(const entry of [...(listeners.get(type)||[])].sort((a,b)=>Number(b.cap)-Number(a.cap))){if(e.stopped)break;entry.fn(e)}return e}};
 }
 function model(protectedInput){
  const document=EventTarget(),canvas=EventTarget(),active=new Set(),capture=[],release=[];
  Object.assign(canvas,{ownerDocument:document,getRootNode:()=>document,style:{},clientWidth:300,clientHeight:200,setPointerCapture(id){if(!active.has(id))throw Error('inactive pointer '+id);capture.push(id)},releasePointerCapture(id){release.push(id)}});
  const camera=new Three.PerspectiveCamera(35,1.5,.003,5);camera.position.set(0,0,2);
  const removeGuard=protectedInput?guardCanvasPointers(canvas):()=>{};
  const orbit=new OrbitControls(camera,canvas),dispose=protectedInput?bindNativeOrbitPointers(orbit,canvas):()=>orbit.dispose();let changes=0;orbit.addEventListener('change',()=>changes++);
  function input(node,type,trust,id,xy=[100,70],kind='mouse',extra={}){const e=event(node,trust,{target:node===canvas?canvas:canvas,pointerId:id,pointerType:kind,clientX:xy[0],clientY:xy[1],pageX:xy[0],pageY:xy[1],button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,ctrlKey:false,metaKey:false,shiftKey:false,...extra});if(trust&&type==='pointerdown')active.add(id);node.dispatch(type,e);if(trust&&(type==='pointerup'||type==='pointercancel'))active.delete(id);return e}
  return {document,canvas,camera,orbit,active,capture,release,input,close(){dispose();removeGuard()},get changes(){return changes}};
 }
 let old=model(false);assert.throws(()=>old.input(old.canvas,'pointerdown',false,123),/inactive pointer 123/);old.close();
 for(const kind of ['mouse','touch','pen']){
  old=model(false);old.input(old.canvas,'pointerdown',true,4,[100,70],kind);const before=old.camera.position.clone();old.input(old.document,'pointermove',false,4,[170,92],kind);assert.notDeepEqual(old.camera.position.toArray(),before.toArray());old.input(old.document,'pointerup',false,4,[170,92],kind);assert.deepEqual(old.orbit._pointers,[]);old.close();
  const h=model(true);const fake=h.input(h.canvas,'pointerdown',false,123);assert.equal(fake.stopped,true);assert.deepEqual(h.capture,[]);assert.deepEqual(h.orbit._pointers,[]);
  h.input(h.canvas,'pointerdown',true,4,[100,70],kind);assert.deepEqual(h.capture,[4]);assert.deepEqual(h.orbit._pointers,[4]);const start=h.camera.position.toArray(),changes=h.changes;
  h.input(h.document,'pointermove',false,4,[170,92],kind);h.input(h.document,'pointerup',false,4,[170,92],kind);h.input(h.canvas,'pointercancel',false,4,[170,92],kind);
  h.input(h.document,'pointermove',true,99,[170,92],kind);h.input(h.document,'pointerup',true,99,[170,92],kind);assert.deepEqual(h.orbit._pointers,[4]);assert.deepEqual(h.camera.position.toArray(),start);assert.equal(h.changes,changes);assert.deepEqual(h.release,[]);
  h.input(h.document,'pointermove',true,4,[170,92],kind);assert.notDeepEqual(h.camera.position.toArray(),start);assert.ok(h.changes>changes);h.input(h.document,'pointerup',true,4,[170,92],kind);assert.deepEqual(h.orbit._pointers,[]);assert.deepEqual(h.release,[4]);
  assert.equal((h.document.listeners.get('pointermove')||[]).length,0);assert.equal((h.document.listeners.get('pointerup')||[]).length,0);
  h.input(h.canvas,'pointerdown',true,5,[100,70],kind);h.input(h.canvas,'pointercancel',true,5,[100,70],kind);assert.deepEqual(h.orbit._pointers,[]);assert.deepEqual(h.release,[4,5]);
  h.input(h.canvas,'pointerdown',true,6,[100,70],kind);h.close();assert.equal((h.document.listeners.get('pointermove')||[]).length,0);assert.equal((h.document.listeners.get('pointerup')||[]).length,0);assert.equal((h.canvas.listeners.get('pointercancel')||[]).length,0);assert.equal((h.canvas.listeners.get('pointerdown')||[]).length,0);
 }
 assert.ok(source.indexOf('guardCanvasPointers(canvas)')<source.indexOf('new OrbitControls(camera,canvas)'));
 assert.ok(source.indexOf('new OrbitControls(camera,canvas)')<source.indexOf('bindNativeOrbitPointers(orbit,canvas)'));
});
test('actual extracted presentation move clamps retrograde RAF, exact three endpoints and no stale frame',()=>{
 const before={state:parseRaw(null).state},after={state:parseRaw(A).state};
 function mount(){
  let allowed=true,queue=[],poses=[],draws=0,refreshes=0,failures=0,raise=false;
  const d={gate:()=>allowed,fail(){failures++;allowed=false},rig:{pose(s,f){if(raise)throw Error('pose');poses.push(f.power)}},displayFractions:s=>({power:s.power?0:1}),mixFractions:(a,b,t)=>({power:t===0?a.power:t===1?b.power:a.power+(b.power-a.power)*t}),renderState(){},draw(){draws++},refresh(){refreshes++},requestAnimationFrame:f=>{queue.push(f);return queue.length}};
  const fn=new Function('d',`const{gate,rig,displayFractions,mixFractions,renderState,draw,refresh,requestAnimationFrame,fail}=d;let busy=false,raf=null,moveToken=0;${sourceSection(' function move(',' function act(')}return{move,get busy(){return busy}};`)(d);
  return{fn,poses,queue,deny:()=>allowed=false,raise:()=>raise=true,get draws(){return draws},get refreshes(){return refreshes},get failures(){return failures}};
 }
 let h=mount();h.fn.move(before,after);for(const ts of [100,90,210,320,320,540,540,760])h.queue.shift()(ts);
 assert.equal(h.fn.busy,false);assert.equal(h.refreshes,1);assert.equal(h.queue.length,0);assert.equal(h.poses[0],0);assert.equal(h.poses.at(-1),1);assert.ok(h.poses.every((v,i)=>i===0||v>=h.poses[i-1]));assert.ok(h.poses.includes(1/3)&&h.poses.includes(2/3));assert.equal(h.draws,8);
 h=mount();h.fn.move(before,after);h.queue.shift()(100);const at=h.poses.length,d=h.draws;h.deny();h.queue.shift()(300);assert.equal(h.poses.length,at);assert.equal(h.draws,d);assert.equal(h.queue.length,0);
 h=mount();h.fn.move(before,after);h.raise();h.queue.shift()(200);assert.equal(h.failures,1);assert.equal(h.queue.length,0);assert.equal(h.draws,0);
});
test('actual extracted preflight rejects invalid derived numerical receipt before any durable apply',()=>{
 let applied=0,preflight=0,notes=[];
 const d={gate:()=>true,auth:{apply(){applied++;throw Error('must not apply')}},parseRaw,appendRaw,projectResult(){preflight++;throw Error('source result invalid')},solver,archive,refresh(){},say:v=>notes.push(v),displayFractions:()=>({}),move(){}};
 const fn=new Function('d',`const{gate,auth,parseRaw,appendRaw,projectResult,solver,archive,refresh,say,displayFractions,move}=d;let busy=false,pending=null,terminal=false,projected=null;${sourceSection(' function act(',' function modelAction(')}return act`)(d);
 fn('run',null,{raw:null});assert.equal(preflight,1);assert.equal(applied,0);assert.match(notes[0],/source result invalid/);
});
test('source final renderer installed only after shared attach; author hidden canvas and chart explicit',()=>{
 assert.ok(source.indexOf('window.BTSViewer.attach(renderer)')<source.indexOf('installOuterRender(renderer,(s,c)'));
 assert.match(source,/if\(!trust(?:edAt)\(e,canvas\)/); // actual native context restore branch
 const css=readFileSync(new URL('../src/lib/equipment/10-02/passive.css',import.meta.url),'utf8');
 assert.match(css,/\.dd #pc-custody \[hidden\]\{display:none!important\}/);
 assert.match(source,/c\.setAttribute\('hidden',''\)/);assert.match(source,/c\.removeAttribute\('hidden'\)/);
});

test('actual extracted native lease offer cannot deliver stale or terminal acquisition',async()=>{
 function mount(){
  let callback,refreshes=0,failures=0,admitted=true;const initial={raw:A,epoch:1,known:true};
  const d={navigator:{locks:{request(key,opts,fn){assert.equal(key,KEY);assert.deepEqual(opts,{ifAvailable:true});callback=fn;return Promise.resolve()}}},KEY,state:()=>initial,gate:t=>admitted&&t===initial,refresh:()=>refreshes++,fail:()=>failures++};
  const x=new Function('d',`const{navigator,KEY,state,gate,refresh,fail}=d;let terminal=false,held=false,release=null,leaseStatus='';
  ${sourceSection('  if(!terminal&&navigator.locks?.request)',' }catch(e){fail(\'Exact source unavailable:')}
  return {retire(){terminal=true},get held(){return held},get release(){return release}};`)(d);
  return{x,offer:l=>callback(l),deny:()=>admitted=false,get refreshes(){return refreshes},get failures(){return failures}};
 }
 let h=mount();h.x.retire();await h.offer({name:KEY});assert.equal(h.x.held,false);assert.equal(h.x.release,null);assert.equal(h.refreshes,0);
 h=mount();h.deny();await h.offer({name:KEY});assert.equal(h.x.held,false);assert.equal(h.x.release,null);assert.equal(h.refreshes,0);
 h=mount();await h.offer(null);assert.equal(h.x.held,false);assert.equal(h.refreshes,1);
 h=mount();const p=h.offer({name:KEY});assert.equal(h.x.held,true);assert.equal(typeof h.x.release,'function');assert.equal(h.refreshes,1);h.x.release();await p;
});


test('exact startup preflight denies inaccessible storage before any source verifier, native context or writer; blank/corrupt only read',async()=>{
 const full=source.slice(source.indexOf('export async function startPassive(){')).replace('export async function','async function');
 async function run({mode,raw=null,events=null,drift=null}){
  const trace=[],els=new Map(),handlers=new Map();let reads=0,writes=0,contexts=0,locks=0,blob=0,digests=0,svg=0;const bodies=[];
  const control={disabled:false,addEventListener(){}},el=()=>({dataset:{},hidden:false,disabled:false,value:'',textContent:'',open:false,setAttribute(k,v){this[k]=k==='hidden'?true:v},replaceChildren(){svg++},addEventListener(){},getContext(){contexts++;throw Error('must not create context')},close(){this.open=false}});
  const root={dataset:{},querySelector(id){if(!els.has(id))els.set(id,el());return els.get(id)},querySelectorAll(){return [control]}};
  const storage={getItem(k){assert.equal(k,KEY);reads++;if(mode==='getItem')throw Error('denied');return raw},setItem(){writes++;throw Error('no boot writes')}};
  const session={};const window={get localStorage(){trace.push('accessor');if(mode==='accessor')throw Error('denied');return storage},sessionStorage:session,addEventListener(type,f,capture){handlers.set(type,{f,capture})}};
  const document={getElementById(){return root}};
  // Exact verifiedBytes body, controlled native-shaped fetch and digest models; no real browser claim.
  const boundary=readFileSync(new URL('../src/lib/equipment/10-02/passive-boundary.mjs',import.meta.url),'utf8');
  const start=boundary.indexOf('export async function verifiedBytes('),fn=boundary.slice(start).replace('export async function','async function');
  const bytes=Uint8Array.of(1,2,3),digest=createHash('sha256').update(bytes).digest();
  const mockFetch=async path=>{trace.push('fetch:'+path);return{ok:true,arrayBuffer(){trace.push('body:'+path);return new Promise(resolve=>bodies.push({path,resolve}))}}};
  const exactVerify=new Function('fetch','crypto',fn+';return verifiedBytes;')(mockFetch,{subtle:{async digest(algo,b){assert.equal(algo,'SHA-256');digests++;return digest.buffer.slice(digest.byteOffset,digest.byteOffset+digest.byteLength)}}});
  const verify=(path,size,hash,fetcher,admit)=>{trace.push('verify:'+path);assert.equal(typeof admit,'function');return exactVerify(path,3,digest.toString('hex'),mockFetch,admit)};
  const mount=new Function('window','document','createCustody','verifiedBytes','MODEL','SOLVER','MANIFEST','ARCHIVE','MODEL_SHA','SOLVER_SHA','MANIFEST_SHA','ARCHIVE_SHA','trustedAt','sourceStorageEvent','navigator','URL',full+';return startPassive()');
  const p=mount(window,document,createCustody,verify,'MODEL','SOLVER','MANIFEST','ARCHIVE','','','','',trustedAt,sourceStorageEvent,{locks:{request(){locks++;throw Error('no boot writer')}}},{createObjectURL(){blob++;throw Error('stop before Blob parser')}});
  if(mode==='accessor'||mode==='getItem'){await p;return{trace,reads,writes,contexts,locks,blob,digests,root,control,els}}
  // Real async body resolution boundary in extracted source; model both pending buffers.
  await Promise.resolve();assert.deepEqual(bodies.map(x=>x.path),['MODEL','SOLVER','MANIFEST','ARCHIVE']);assert.equal(handlers.get('storage').capture,true);
  const before={reads,writes,blob,digests};
  if(events)for(const {key,newValue,area='local',trust=true} of events){if(area==='local'&&trust)raw=newValue;handlers.get('storage').f({isTrusted:trust,currentTarget:window,storageArea:area==='local'?storage:area==='session'?session:area==='unreadable'?null:{},key,newValue})}
  if(drift!==null)raw=drift;
  const afterEvent={reads,writes,blob,digests};for(const b of bodies)b.resolve(bytes.buffer);
  await p;return{trace,reads,writes,contexts,locks,blob,digests,root,control,els,before,afterEvent,raw};
 }
 for(const mode of ['accessor','getItem']){const h=await run({mode});assert.deepEqual(h.trace,['accessor']);assert.equal(h.reads,mode==='getItem'?1:0);assert.equal(h.blob,0);assert.equal(h.digests,0);assert.equal(h.contexts,0);assert.equal(h.locks,0);assert.equal(h.writes,0);assert.equal(h.root.dataset.phase,'unknown');assert.equal(h.els.get('#pc-model').hidden,true);assert.equal(h.control.disabled,true);assert.match(h.els.get('#pc-status').textContent,/Storage unreadable/)}
 for(const raw of [null,A,'readable corrupt']){const h=await run({mode:'healthy',raw});assert.deepEqual(h.trace,['accessor','verify:MODEL','fetch:MODEL','verify:SOLVER','fetch:SOLVER','verify:MANIFEST','fetch:MANIFEST','verify:ARCHIVE','fetch:ARCHIVE','body:MODEL','body:SOLVER','body:MANIFEST','body:ARCHIVE']);assert.equal(h.digests,4);assert.equal(h.blob,1);assert.equal(h.contexts,0);assert.equal(h.writes,0);assert.equal(h.locks,0);assert.equal(h.raw,raw);assert.match(h.els.get('#pc-status').textContent,/stop before Blob parser/)}
 for(const events of [[{key:KEY,newValue:null}],[{key:null,newValue:null}],[{key:KEY,newValue:B},{key:KEY,newValue:A}],[{key:KEY,newValue:A}],[{key:KEY,newValue:A,area:'unreadable'}]]){const h=await run({mode:'healthy',raw:A,events});assert.deepEqual(h.before,h.afterEvent);assert.equal(h.reads,h.afterEvent.reads);assert.equal(h.digests,0);assert.equal(h.blob,0);assert.equal(h.writes,0);assert.equal(h.locks,0);assert.equal(h.contexts,0);assert.equal(h.root.dataset.phase,'unknown');assert.equal(h.raw,events.at(-1).newValue)}
 const drift=await run({mode:'healthy',raw:A,drift:B});assert.equal(drift.raw,B);assert.equal(drift.blob,0);assert.equal(drift.digests,0);assert.equal(drift.writes,0);assert.equal(drift.locks,0);assert.equal(drift.contexts,0);assert.equal(drift.root.dataset.phase,'unknown');assert.ok(drift.reads>drift.before.reads);
 const inert=await run({mode:'healthy',raw:A,events:[{key:KEY,newValue:B,trust:false},{key:null,newValue:null,area:'foreign'},{key:KEY,newValue:B,area:'session'}]});assert.equal(inert.raw,A);assert.deepEqual(inert.before,inert.afterEvent);assert.equal(inert.digests,4);assert.equal(inert.blob,1);assert.equal(inert.writes,0);
});


test('exact native-shaped source verifier retires during pending headers, body or digest without handing bytes to source',async()=>{
 const boundary=readFileSync(new URL('../src/lib/equipment/10-02/passive-boundary.mjs',import.meta.url),'utf8');
 const fn=boundary.slice(boundary.indexOf('export async function verifiedBytes(')).replace('export async function','async function');
 const bytes=Uint8Array.of(1,2,3),digest=createHash('sha256').update(bytes).digest(),expected=digest.toString('hex');
 for(const stage of ['headers','body','digest']){
  const seen=[];let live=true,finishHeaders,finishBody,finishDigest;
  const response={ok:true,arrayBuffer(){seen.push('body');return new Promise(resolve=>finishBody=resolve)}};
  const fetcher=()=>{seen.push('fetch');return new Promise(resolve=>finishHeaders=resolve)};
  const sha=()=>{seen.push('digest');return new Promise(resolve=>finishDigest=resolve)};
  const exact=new Function('fetch','crypto',fn+';return verifiedBytes;')(fetcher,{subtle:{digest:sha}});
  const p=exact('/source',3,expected,fetcher,()=>live),refused=assert.rejects(p,/Source verification retired/);
  if(stage==='headers')live=false;finishHeaders(response);await Promise.resolve();
  if(stage==='headers'){await refused;assert.deepEqual(seen,['fetch']);continue}
  assert.deepEqual(seen,['fetch','body']);if(stage==='body')live=false;finishBody(bytes.buffer);await Promise.resolve();
  if(stage==='body'){await refused;assert.deepEqual(seen,['fetch','body']);continue}
  assert.deepEqual(seen,['fetch','body','digest']);live=false;finishDigest(digest.buffer.slice(digest.byteOffset,digest.byteOffset+digest.byteLength));await refused;assert.deepEqual(seen,['fetch','body','digest']);
 }
});
