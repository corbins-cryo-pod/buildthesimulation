import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';
import {KEY,blankRaw,parseRaw,appendRaw,createCustody,encodeUnits,decodeUnits,MAX_BYTES} from '../public/equipment/07-03/micrometer-session.mjs';
import {trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,deferredTheme,verifiedBytes} from '../src/lib/equipment/07-03/micrometer-boundary.mjs';
const source=readFileSync(new URL('../src/lib/equipment/07-03/micrometer-client.mjs',import.meta.url),'utf8'),shared=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
const sourceSection=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert.ok(i>=0&&j>i);return source.slice(i,j)};
const A=appendRaw(null,{action:'seat',value:null}),B=appendRaw(A,{action:'index',value:null});
function setup({begin=true}={}){
 let raw=A,reads=0,writes=0,underlying=0,lock=true,loss=false,cb=[],listeners=new Map(),themeHandlers=new Map(),dom=new Map();
 const storage={getItem(k){assert.equal(k,KEY);reads++;return raw},setItem(k,v){assert.equal(k,KEY);writes++;raw=v}},session={};
 const el=id=>({id,dataset:{},hidden:false,disabled:false,value:'',textContent:'',setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},addEventListener(type,h,capture){listeners.set(id+':'+type,{h,capture})}});
 const $=id=>{if(!dom.has(id))dom.set(id,el(id));return dom.get(id)};
 const canvas=$('model');canvas.isConnected=true;canvas.hasAttribute=()=>false;
 const field=$('field'),ten=$('ten'),twenty=$('twenty'),visuals=[canvas,field,ten,twenty],file=$('file'),dialog=$('consent');dialog.open=false;dialog.close=()=>dialog.open=false;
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
 const storageHandler=sourceSection(" window.addEventListener('storage'"," // Capture before Three");
 const glHandlers=sourceSection(" canvas.addEventListener('webglcontextlost'"," function draw()");
 const candidate=new Function('d',`
 const {canvas,field,ten,twenty,visuals,file,dialog,root,rig,orbit,resizeObserver,context,renderer,scene,camera,storage,session,$,allButtons,window,document,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender}=d;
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
 `)({canvas,field,ten,twenty,visuals,file,dialog,root,rig,orbit,resizeObserver,context,renderer,scene,camera,storage,session,$,allButtons,window:win,document,begin,createCustody,trustedAt,sourceStorageEvent,nativeLoss,installOuterRender,release:()=>lock=false});
 return {candidate,canvas,field,visuals,root,rig,orbit,allButtons,renderer,scene,camera,storage,session,win,document,viewRoot,cb,listeners,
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
  assert.equal(h.candidate.auth.apply({action:'index',value:null},v).ok,false);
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
 assert.match(source,/optics=await import\(\/\* @vite-ignore \*\/ url\)/);assert.match(source,/finally\{URL.revokeObjectURL\(url\)\}/);
 assert.match(source,/new GLTFLoader\(\)\.parseAsync\(sourceBytes/);
});
test('actual native file and affirmative handler paths reject synthetic file and stale peer while awaiting bytes',async()=>{
 const h=setup();let listened={},choice=null,arm=null,pending=null,readCount=0,forensic=null,projected=null;const old=h.raw;
 const file={files:[],value:'x',addEventListener(t,f){listened[t]=f}},dialog={close(){}},affirm={addEventListener(t,f){listened.affirm=f}};
 const blob={size:encodeUnits(B).length,arrayBuffer:()=>{readCount++;return new Promise(resolve=>blob.resolve=resolve)}};
 const show=[],setPending=(kind,record,token)=>{show.push({kind,record,token});pending={kind,record,token}};
 const code=sourceSection(" $('affirm').addEventListener('click'"," $('report').addEventListener('click'");
 const mount=new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,showConsent}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function setPending(v){pending=v}
 ${code}
 return {setPending};`)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,showConsent:setPending});
 file.files=[blob];listened.click(event(file,false));listened.input(event(file,false));await listened.change(event(file,false));assert.equal(readCount,0);assert.equal(show.length,0);
 listened.click(event(file));listened.input(event(file));const pendingRead=listened.change(event(file));assert.equal(readCount,1);h.peer(B);blob.resolve(encodeUnits(A).buffer);await pendingRead;assert.equal(show.length,0);assert.equal(h.raw,B);assert.equal(h.writes,0);
 const fresh=setup(),before=fresh.candidate.auth.current(); // exact affirmative native source branch is reused with an already prepared token
 const aff=new Function('d',`const {trustedAt,gate,auth,affirm,dialog}=d;let pending=d.pending,forensic=null,projected=null,terminal=false;const $=()=>affirm;function refresh(){}function say(){}${sourceSection(" $('affirm').addEventListener('click'"," $('repair').addEventListener('click'")}`)({trustedAt,gate:fresh.candidate.gate,auth:fresh.candidate.auth,affirm,dialog,pending:{kind:'import',record:B,token:before}});
 fresh.peer(B);listened.affirm(event(affirm));assert.equal(fresh.raw,B);assert.equal(fresh.writes,0);
});

test('actual extracted trusted file input/change and affirmative commit the exact bytes once; no synthetic consent',async()=>{
 const h=setup(),listened={},affirm={addEventListener(t,f){listened.affirm=f}},file={files:[],value:'',addEventListener(t,f){listened[t]=f}},dialog={close(){}},seen=[],blob={size:encodeUnits(B).length,async arrayBuffer(){seen.push('file');return encodeUnits(B).buffer}};
 const code=sourceSection(" $('affirm').addEventListener('click'"," $('report').addEventListener('click'");
 new Function('d',`const {file,dialog,affirm,trustedAt,gate,auth,parseRaw,decodeUnits,MAX_BYTES,seen}=d;
 let pending=null,choice=null,arm=null,forensic=null,projected=null,terminal=false;
 const $=n=>n==='affirm'?affirm:{addEventListener(){}};function refresh(){}function say(){}function trusted(e,t,w,v=true){return trustedAt(e,t)?gate(null,w,v):null}
 function showConsent(kind,record,token){seen.push('consent');pending={kind,record,token}}
 ${code}
 `)({file,dialog,affirm,trustedAt,gate:h.candidate.gate,auth:h.candidate.auth,parseRaw,decodeUnits,MAX_BYTES,seen});
 file.files=[blob];listened.click(event(file));listened.input(event(file));await listened.change(event(file));assert.deepEqual(seen,['file','consent']);assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm,false));assert.equal(h.raw,A);assert.equal(h.writes,0);
 listened.affirm(event(affirm));assert.equal(h.raw,B);assert.equal(h.writes,1);
});
