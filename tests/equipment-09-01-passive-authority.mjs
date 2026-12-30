import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';
import {KEY,blankRaw,parseRaw,appendRaw,createCustody,encodeUnits,decodeUnits,MAX_BYTES,projectResult} from '../public/equipment/09-01/passive-session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes} from '../src/lib/equipment/09-01/passive-boundary.mjs';
const source=readFileSync(new URL('../src/lib/equipment/09-01/passive-client.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const sourceSection=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i);return source.slice(i,j)};
import * as solver from '../public/equipment/09-01/solver.mjs';
const A=appendRaw(null,{action:'lead:WE',value:null}),B=appendRaw(A,{action:'lead:WE',value:null});
function setup({begin=true}={}){
 let raw=A,reads=0,writes=0,underlying=0,lock=true,loss=false,cb=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',setAttribute(k,v){this[k]=k==='hidden'?true:v},removeAttribute(k){if(k==='hidden')this.hidden=false;else delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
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
 const install=sourceSection('  installOuterRender(renderer,','  orbit=new OrbitControls').trim();
 const storageHandler=sourceSection(" window.addEventListener('storage'"," canvas.addEventListener('webglcontextlost'");
 const glHandlers=sourceSection(" canvas.addEventListener('webglcontextlost'"," function draw()");
 const candidate=new Function('d',`
 const {canvas,chart,visuals,file,dialog,root,rig,orbit,resizeObserver,context,renderer,scene,camera,storage,session,$,allButtons,window,document,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;
 let terminal=false,sourceOK=true,held=true,forensic=null,projected={},pending=null,choice=null,arm=null,down=null,lostObserved=false;
 let queue=null,observer=null,raf=null,busy=false,moveToken=0,release=()=>d.release();const allControls=()=>allButtons;const cancelAnimationFrame=()=>{};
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
 const mount=new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,showConsent,projectResult,solver}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function setPending(v){pending=v}
 ${code}
 return {setPending};`)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,showConsent:setPending,projectResult,solver});
 file.files=[blob];listened.click(event(file,false));listened.input(event(file,false));await listened.change(event(file,false));assert.equal(readCount,0);assert.equal(show.length,0);
 listened.click(event(file));listened.input(event(file));const pendingRead=listened.change(event(file));assert.equal(readCount,1);h.peer(B);blob.resolve(encodeUnits(A).buffer);await pendingRead;assert.equal(show.length,0);assert.equal(h.raw,B);assert.equal(h.writes,0);
 const fresh=setup(),before=fresh.candidate.auth.current(); // exact affirmative native source branch is reused with an already prepared token
 const aff=new Function('d',`const {trustedAt,gate,auth,affirm,dialog,projectResult,parseRaw,solver}=d;let pending=d.pending,forensic=null,projected=null,terminal=false;const $=()=>affirm;function refresh(){}function say(){}${sourceSection(" $('affirm').addEventListener('click'"," $('repair').addEventListener('click'")}`)({trustedAt,gate:fresh.candidate.gate,auth:fresh.candidate.auth,affirm,dialog,projectResult,parseRaw,solver,pending:{kind:'import',record:B,token:before}});
 fresh.peer(B);listened.affirm(event(affirm));assert.equal(fresh.raw,B);assert.equal(fresh.writes,0);
});

test('actual extracted trusted file input/change and affirmative commit the exact bytes once; no synthetic consent',async()=>{
 const h=setup(),listened={},affirm={addEventListener(t,f){listened.affirm=f}},file={files:[],value:'',addEventListener(t,f){listened[t]=f}},dialog={close(){}},seen=[],blob={size:encodeUnits(B).length,async arrayBuffer(){seen.push('file');return encodeUnits(B).buffer}};
 const code=sourceSection(" $('affirm').addEventListener('click'"," for(const [id,make,type,ext]");
 new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,seen,projectResult,solver}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function showConsent(kind,record,token){seen.push('consent');pending={kind,record,token}}
 ${code}
 `)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,seen,projectResult,solver});
 file.files=[blob];listened.click(event(file));listened.input(event(file));await listened.change(event(file));assert.deepEqual(seen,['file','consent']);assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm,false));assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm));assert.equal(h.raw,B);assert.equal(h.writes,1);
});

test('actual extracted pointer path requires both trusted events, same pointer, owned canvas, exact current raw',()=>{
 function mount(){
  const h=setup(),listeners={},calls=[],canvas=h.canvas;canvas.addEventListener=(type,f)=>listeners[type]=f;
  canvas.getBoundingClientRect=()=>({left:10,top:10,right:210,bottom:210,width:200,height:200});
  let owner=canvas;const document={elementFromPoint(){return owner}};
  class Ray{setFromCamera(p){this.p=p}}
  const d={canvas,document,rig:{firstHit(ray){assert.deepEqual(ray.p,{x:0,y:0});return{action:'lead:WE',source:'lead_WE'}}},camera:{},T:{Raycaster:Ray},gate:h.candidate.gate,trustedAt,fail:h.candidate.fail,modelAction:(hit,a)=>calls.push({hit,a})};
  new Function('d',`const{canvas,document,rig,camera,T,gate,trustedAt,modelAction,fail}=d;let down=null;function trusted(e,t){return trustedAt(e,t)?gate():null}
  ${sourceSection(" canvas.addEventListener('pointerdown'"," hide('Verifying exact")}`)(d);
  return {h,canvas,listeners,calls,setOwner:o=>owner=o};
 }
 const p=(h,trust=true,id=4,xy=[110,110],extra={})=>event(h.canvas,trust,{pointerId:id,clientX:xy[0],clientY:xy[1],isPrimary:true,button:0,buttons:1,...extra});
 const up=(h,trust=true,id=4,xy=[110,110],extra={})=>p(h,trust,id,xy,{buttons:0,...extra});
 let h=mount();h.listeners.pointerdown(p(h,false));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);
 h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,false));assert.equal(h.calls.length,0);
 h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,true,9));assert.equal(h.calls.length,0);
 h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,true,4,[160,160]));assert.equal(h.calls.length,0);
 h.setOwner({});h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);
 h.setOwner(h.canvas);h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h));assert.equal(h.calls.length,1);assert.equal(h.calls[0].hit.source,'lead_WE');
 h=mount();h.listeners.pointerdown(p(h));h.h.peer(B);h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.writes,0);neutral(h.h);
 for(const invalid of [{isPrimary:false},{button:2,buttons:2},{button:1,buttons:4},{buttons:3},{buttons:0},{target:{}}]){h=mount();h.listeners.pointerdown(p(h,true,4,[110,110],invalid));h.listeners.pointerup(up(h));assert.equal(h.calls.length,0);assert.equal(h.h.writes,0)}
 for(const invalid of [{isPrimary:false},{button:2},{button:1},{buttons:1},{buttons:2},{target:{}}]){h=mount();h.listeners.pointerdown(p(h));h.listeners.pointerup(up(h,true,4,[110,110],invalid));assert.equal(h.calls.length,0);assert.equal(h.h.writes,0)}
 for(const pointerType of ['mouse','touch','pen']){h=mount();h.listeners.pointerdown(p(h,true,4,[110,110],{pointerType}));h.listeners.pointerup(up(h,true,4,[110,110],{pointerType}));assert.equal(h.calls.length,1);assert.equal(h.calls[0].hit.source,'lead_WE')}
});
test('actual extracted presentation move clamps retrograde RAF, exact three endpoints and no stale frame',()=>{
 const before={state:parseRaw(null).state},after={state:parseRaw(A).state};
 function mount(){
  let allowed=true,queue=[],poses=[],draws=0,refreshes=0,failures=0,raise=false;
  const d={gate:()=>allowed,fail(){failures++;allowed=false},rig:{pose(s,f){if(raise)throw Error('pose');poses.push(f.WE)}},displayFractions:s=>({WE:s.leads.WE?0:1}),mixFractions:(a,b,t)=>({WE:t===0?a.WE:t===1?b.WE:a.WE+(b.WE-a.WE)*t}),renderState(){},draw(){draws++},refresh(){refreshes++},requestAnimationFrame:f=>{queue.push(f);return queue.length}};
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
 const d={gate:()=>true,auth:{apply(){applied++;throw Error('must not apply')}},parseRaw,appendRaw,projectResult(){preflight++;throw Error('source result invalid')},solver,refresh(){},say:v=>notes.push(v),displayFractions:()=>({}),move(){}};
 const fn=new Function('d',`const{gate,auth,parseRaw,appendRaw,projectResult,solver,refresh,say,displayFractions,move}=d;let busy=false,pending=null,terminal=false,projected=null;${sourceSection(' function act(',' function modelAction(')}return act`)(d);
 fn('run',null,{raw:null});assert.equal(preflight,1);assert.equal(applied,0);assert.match(notes[0],/source result invalid/);
});
test('source final renderer installed only after shared attach; author hidden canvas and chart explicit',()=>{
 assert.ok(source.indexOf('window.BTSViewer.attach(renderer)')<source.indexOf('installOuterRender(renderer,(s,c)'));
 assert.match(source,/if\(!trust(?:edAt)\(e,canvas\)/); // actual native context restore branch
 const css=readFileSync(new URL('../src/lib/equipment/09-01/passive.css',import.meta.url),'utf8');
 assert.match(css,/#rx #pc-custody \[hidden\]\{display:none!important\}/);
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
  const boundary=readFileSync(new URL('../src/lib/equipment/09-01/passive-boundary.mjs',import.meta.url),'utf8');
  const start=boundary.indexOf('export async function verifiedBytes('),fn=boundary.slice(start).replace('export async function','async function');
  const bytes=Uint8Array.of(1,2,3),digest=createHash('sha256').update(bytes).digest();
  const mockFetch=async path=>{trace.push('fetch:'+path);return{ok:true,arrayBuffer(){trace.push('body:'+path);return new Promise(resolve=>bodies.push({path,resolve}))}}};
  const exactVerify=new Function('fetch','crypto',fn+';return verifiedBytes;')(mockFetch,{subtle:{async digest(algo,b){assert.equal(algo,'SHA-256');digests++;return digest.buffer.slice(digest.byteOffset,digest.byteOffset+digest.byteLength)}}});
  const verify=(path,size,hash,fetcher,admit)=>{trace.push('verify:'+path);assert.equal(typeof admit,'function');return exactVerify(path,3,digest.toString('hex'),mockFetch,admit)};
  const mount=new Function('window','document','createCustody','verifiedBytes','MODEL','SOLVER','MODEL_SHA','SOLVER_SHA','trustedAt','sourceStorageEvent','navigator','URL',full+';return startPassive()');
  const p=mount(window,document,createCustody,verify,'MODEL','SOLVER','','',trustedAt,sourceStorageEvent,{locks:{request(){locks++;throw Error('no boot writer')}}},{createObjectURL(){blob++;throw Error('stop before Blob parser')}});
  if(mode==='accessor'||mode==='getItem'){await p;return{trace,reads,writes,contexts,locks,blob,digests,root,control,els}}
  // Real async body resolution boundary in extracted source; model both pending buffers.
  await Promise.resolve();assert.deepEqual(bodies.map(x=>x.path),['MODEL','SOLVER']);assert.equal(handlers.get('storage').capture,true);
  const before={reads,writes,blob,digests};
  if(events)for(const {key,newValue,area='local',trust=true} of events){if(area==='local'&&trust)raw=newValue;handlers.get('storage').f({isTrusted:trust,currentTarget:window,storageArea:area==='local'?storage:area==='session'?session:area==='unreadable'?null:{},key,newValue})}
  if(drift!==null)raw=drift;
  const afterEvent={reads,writes,blob,digests};for(const b of bodies)b.resolve(bytes.buffer);
  await p;return{trace,reads,writes,contexts,locks,blob,digests,root,control,els,before,afterEvent,raw};
 }
 for(const mode of ['accessor','getItem']){const h=await run({mode});assert.deepEqual(h.trace,['accessor']);assert.equal(h.reads,mode==='getItem'?1:0);assert.equal(h.blob,0);assert.equal(h.digests,0);assert.equal(h.contexts,0);assert.equal(h.locks,0);assert.equal(h.writes,0);assert.equal(h.root.dataset.phase,'unknown');assert.equal(h.els.get('#pc-model').hidden,true);assert.equal(h.control.disabled,true);assert.match(h.els.get('#pc-status').textContent,/Storage unreadable/)}
 for(const raw of [null,A,'readable corrupt']){const h=await run({mode:'healthy',raw});assert.deepEqual(h.trace,['accessor','verify:MODEL','fetch:MODEL','verify:SOLVER','fetch:SOLVER','body:MODEL','body:SOLVER']);assert.equal(h.digests,2);assert.equal(h.blob,1);assert.equal(h.contexts,0);assert.equal(h.writes,0);assert.equal(h.locks,0);assert.equal(h.raw,raw);assert.match(h.els.get('#pc-status').textContent,/stop before Blob parser/)}
 for(const events of [[{key:KEY,newValue:null}],[{key:null,newValue:null}],[{key:KEY,newValue:B},{key:KEY,newValue:A}],[{key:KEY,newValue:A}],[{key:KEY,newValue:A,area:'unreadable'}]]){const h=await run({mode:'healthy',raw:A,events});assert.deepEqual(h.before,h.afterEvent);assert.equal(h.reads,h.afterEvent.reads);assert.equal(h.digests,0);assert.equal(h.blob,0);assert.equal(h.writes,0);assert.equal(h.locks,0);assert.equal(h.contexts,0);assert.equal(h.root.dataset.phase,'unknown');assert.equal(h.raw,events.at(-1).newValue)}
 const drift=await run({mode:'healthy',raw:A,drift:B});assert.equal(drift.raw,B);assert.equal(drift.blob,0);assert.equal(drift.digests,0);assert.equal(drift.writes,0);assert.equal(drift.locks,0);assert.equal(drift.contexts,0);assert.equal(drift.root.dataset.phase,'unknown');assert.ok(drift.reads>drift.before.reads);
 const inert=await run({mode:'healthy',raw:A,events:[{key:KEY,newValue:B,trust:false},{key:null,newValue:null,area:'foreign'},{key:KEY,newValue:B,area:'session'}]});assert.equal(inert.raw,A);assert.deepEqual(inert.before,inert.afterEvent);assert.equal(inert.digests,2);assert.equal(inert.blob,1);assert.equal(inert.writes,0);
});


test('exact native-shaped source verifier retires during pending headers, body or digest without handing bytes to source',async()=>{
 const boundary=readFileSync(new URL('../src/lib/equipment/09-01/passive-boundary.mjs',import.meta.url),'utf8');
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
