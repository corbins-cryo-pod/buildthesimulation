import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/06-12/spring.mjs';
import {ASSETS,SOLVER,decodeAsset} from '../public/equipment-prototypes/06-12/current/original-model.mjs';
import {buildRig,fixedView,ASSETS as VASSETS,VIEWS} from '../public/equipment-prototypes/06-12/current/rig.mjs';
import {comparison,RATIOS,STEPS} from '../public/equipment-prototypes/06-12/current/compliance.mjs';
import {renderPlates} from '../public/equipment-prototypes/06-12/current/charts.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/06-12/current/session.mjs';
const root=new URL('../public/',import.meta.url),read=p=>fs.readFileSync(new URL(p.slice(1),root)),json=p=>JSON.parse(read(p)),digest=b=>crypto.createHash('sha256').update(b).digest('hex'),inflate=b=>new Uint8Array(zlib.gunzipSync(b));
const identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,example:digest(read('/equipment/06-12/example-spring.json')),interaction:digest(read('/equipment/06-12/vr-station.json'))};
const codec=createCodec(solver,identity),append=(raw,action,value=null)=>codec.appendRaw(raw,{action,value}),state=raw=>codec.parseRaw(raw).state;
const nearly=(a,b,t=1e-12)=>assert(Math.abs(a-b)<=t,[a,b].join(' != '));
for(const ratio of RATIOS)test('independent equal load and stroke partition '+ratio,()=>{
 const rows=comparison(ratio,STEPS).samples;assert.equal(rows.length,21);
 for(let i=0;i<=STEPS;i++){let q=rows[i],u=i/STEPS,f=u/(1+1/ratio);nearly(q.spring,f);nearly(q.beam,f/ratio);nearly(q.load,f);nearly(q.balanceResidual,0);nearly(q.displacementResidual,0);assert.deepEqual(comparison(ratio,i).current,q);assert(q.spring>=0&&q.beam>=0)}
});
test('independent typed original and normalized state, exact example, overload and boundary',()=>{
 let raw=append(null,'run');assert.deepEqual(codec.legacyReport(state(raw)),json('/equipment/06-12/example-spring.json'));assert.equal(codec.legacyCSV(state(raw)),read('/equipment/06-12/example-spring.csv').toString());
 const d=state(raw).dry;assert.equal(d.preview.idealMn,2.4);assert.equal(d.preview.springCompressionUm,60);assert.equal(d.preview.beamDeflectionUm,15);
 raw=append(raw,'ratio',16);raw=append(raw,'step',20);assert.deepEqual(state(raw).dry,d);assert.throws(()=>append(raw,'advance'));
 raw=append(raw,'travel',25);assert.equal(state(raw).dry.preview.idealMn,0);raw=append(raw,'stiffness',.08);raw=append(raw,'travel',160);raw=append(raw,'run');assert.equal(state(raw).dry.result,null);assert(state(raw).dry.error.includes('ceiling'));assert.throws(()=>codec.legacyCSV(state(raw)));
 assert.equal(state(raw).step,20);assert.equal(state(raw).ratio,16);
});
test('exact canonical source identity, typed refusal and seal',()=>{
 let r=append(null,'ratio',4);assert.throws(()=>codec.parseRaw(r+' '));assert.throws(()=>codec.parseRaw(r.replace(identity.model,'f'.repeat(64))));assert.throws(()=>codec.parseRaw(r.replace('"ratio":4','"ratio":1')));
 for(const [a,v]of [['cabinet',null],['step',21],['ratio','4'],['run',1],['travel',160.1],['stiffness',.05],['advance',4]])assert.throws(()=>append(r,a,v));
 r=null;for(let i=0;i<LIMIT-1;i++)r=append(r,'togglePreview');assert.throws(()=>append(r,'run'));r=append(r,'seal');assert.equal(state(r).sequence,LIMIT);assert.equal(state(r).sealed,true);assert.throws(()=>append(r,'reset'));
});
test('canonical BOM-free source bytes and exact malformed forensic units',()=>{let r=append(null,'run'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);assert.throws(()=>canonicalUTF8(Uint8Array.from([239,187,191,...b])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xc0,0x81])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xed,0xa0,0x80])));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('single exclusive writer, stale consent and peer drift',()=>{const x=custody(),t=x.c.current();x.lease(false);assert.equal(x.c.apply({action:'run',value:null},t).ok,false);assert.equal(x.writes(),0);x.lease(true);assert(x.c.apply({action:'run',value:null},t).ok);assert.equal(x.writes(),1);assert.equal(x.c.replace(append(null,'ratio',4),t).ok,false);x.drift(null);assert.equal(x.c.current().known,false);assert.equal(x.writes(),1)});
test('trusted storage ABA invalidates even after exact raw restored; synthetic or session do not',()=>{const x=custody();x.c.relevant({trusted:false,area:'local',key:KEY});x.c.relevant({trusted:true,area:'session',key:KEY});assert(x.c.current().known);const t=x.c.current();x.drift(append(null,'ratio',4));x.drift(null);x.c.relevant({trusted:true,area:'local',key:KEY});assert.equal(x.c.current().known,false);assert.equal(x.c.apply({action:'run',value:null},t).ok,false);assert.equal(x.writes(),0)});
test('corrupt storage requires exact forensic receipt',()=>{const x=custody('invalid\ud800'),t=x.c.current();assert.equal(t.valid,false);assert.equal(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:'invalid'}).ok,false);assert.equal(x.writes(),0);assert(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:t.raw}).ok);assert.equal(x.writes(),1)});
test('storage denial not empty, denied write and readback fail closed',()=>{const d=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(d.begin().known,false);
 let raw=null,readable=true,writes=0;const x=createCustody({storage:{getItem(){if(!readable)throw Error('denial');return raw},setItem(){writes++;readable=false}},holds:()=>true});x.bind(codec,x.begin());assert(!x.apply({action:'run',value:null},x.current()).ok);assert.equal(writes,1);assert(!x.current().known);
 const y=createCustody({storage:{getItem:()=>null,setItem(){throw Error('quota')}},holds:()=>true});y.bind(codec,y.begin());assert(!y.apply({action:'run',value:null},y.current()).ok);assert.equal(y.current().raw,null);
});
test('exact source metric geometry, source owned rays, pivots and historical passivity',async()=>{
 assert.equal(digest(read(SOLVER.path)),SOLVER.sha256);const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);
 assert.deepEqual([d.nodes.length,d.draws,d.triangles],[57,52,8436]);assert.deepEqual([h.nodes.length,h.draws,h.triangles],[74,74,5698]);assert.deepEqual(h.rigidOffset,[.18,-.92,.505]);const r=buildRig(T,d,h,[]);
 assert.deepEqual([...r.direct.tags.values()].filter(x=>x.action).map(x=>[x.node,x.action]),[[55,'togglePreview'],[56,'run']]);assert([...r.historical.tags.values()].every(x=>x.action===null));assert.deepEqual(r.cabinet.size,[.56,.24,.14]);assert(r.stand.min[2]>r.cabinet.max[2]);for(const k of ['min','max'])assert(r.sourceBounds.history[k].every((v,i)=>Math.abs(v-r.cabinet[k][i])<1e-7));
 const hit=x=>r.nearest(new T.Raycaster(new T.Vector3(x,1,.127),new T.Vector3(0,-1,0)));assert.equal(hit(.039).action,'togglePreview');assert.equal(hit(.102).action,'run');assert.equal(hit(.039).nodeIndex,55);assert.equal(hit(.102).nodeIndex,56);
 const before=r.direct.groups.map(x=>x.matrixWorld.elements.slice());r.refresh(solver.point(100,.04));const by=r.direct.byName;
 nearly(by.get('Virtual_motor_datum').position.x,.183-100e-6);nearly(by.get('Virtual_follower').position.x,.162-85e-6);nearly(by.get('Virtual_spring_strip').position.x,.153-30e-6);nearly(by.get('Virtual_spring_strip').scale.x,1-60/15000);
 for(let i=0;i<before.length;i++)if(![45,46,47,48,51,52].includes(i))assert.deepEqual(r.direct.groups[i].matrixWorld.elements,before[i]);
 r.selectAsset('history');assert.equal(hit(.039),null);assert.equal(hit(.102),null);
 for(const v of VIEWS){assert(fixedView('direct',v));if(v!=='keys')assert.deepEqual(fixedView('history',v),fixedView('direct',v))}
 assert.throws(()=>fixedView('history','keys'));const bad=Uint8Array.from(read(ASSETS.direct.path));bad[100]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate));
});
test('exact SVG chart producer raw ideal and rounded point roster, no trace without current result',()=>{
 const doc={createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');return {tag,attrs:{},setAttribute(k,v){this.attrs[k]=v}}}};
 const plate=()=>({ownerDocument:doc,children:[],replaceChildren(){this.children=[]},appendChild(e){this.children.push(e)}});
 for(const raw of [null,append(null,'run'),append(append(null,'ratio',16),'step',20)]){const r=codec.report(state(raw)),projection=plate(),network=plate(),trace=plate();renderPlates({projection,network,trace},r);assert.equal(projection.children.filter(x=>x.tag==='path').length,2);assert.equal(network.children.filter(x=>x.tag==='circle').length,r.original.result?.rows.length??0);assert.equal(trace.children.filter(x=>x.tag==='path').length,2);assert.equal(trace.children.filter(x=>x.tag==='circle').length,2)}
});

// Deterministic modeled native-event fields; no real browser or OS focus claim.
// Extract the exact application listener-registration and act bodies rather
// than duplicating its selection logic; exercise actual pinned r182 and GLBs.
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/06-12/current/pointer.mjs';
const app=read('/equipment-prototypes/06-12/current/app.mjs').toString('utf8');
const section=(begin,end)=>{const a=app.indexOf(begin),b=app.indexOf(end,a);assert(a>=0&&b>a);return app.slice(a,b)};
const bindings=section(' retireDeparture=bindGestureDeparture',' function show()')+section(' const rectArray', " hide('Verifying");
const actualAct=section(' function act(action,value,a)',' function download');
const actualRetire=section(' function retireGesture()',' function clearSelection()');
const makeModeled=new Function('T','OrbitControls','rig','fixedView','trustedAt','pointerCanvasPoint','guardCanvasPointers','bindNativeOrbitPointers','bindGestureDeparture','sourceStorageEvent','nativeLoss','custody','keyX',`
 const listeners=new Map(),capture=o=>o===true||o?.capture===true;
 const evtarget=id=>({id,addEventListener(type,f,o){const key=id+':'+type,a=listeners.get(key)||[];if(!a.some(x=>x.f===f&&x.capture===capture(o)))listeners.set(key,[...a,{f,capture:capture(o)}])},removeEventListener(type,f,o){const key=id+':'+type;listeners.set(key,(listeners.get(key)||[]).filter(x=>x.f!==f||x.capture!==capture(o)))}});
 const document=evtarget('document'),window=evtarget('window');window.document=document;document.defaultView=window;document.visibilityState='visible';document.hidden=false;
 const captured=new Set(),canvas=Object.assign(evtarget('canvas'),{ownerDocument:document,isConnected:true,width:700,height:700,clientWidth:700,clientHeight:700,style:{},getRootNode:()=>document,
 getBoundingClientRect:()=>({left:0,top:0,right:700,bottom:700,width:700,height:700}),setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)});
 document.elementFromPoint=()=>canvas;const child={ownerDocument:document};
 const camera=new T.OrthographicCamera(-.09,.09,.09,-.09,.0001,20),f=fixedView('direct','keys');camera.position.fromArray(f.eye);
 const pointerTypes=['mouse','pen','touch'];let down=null,viewEpoch=0,asset='direct',view='keys',retireLayout,retireDeparture,feature='',pending=null,terminal=false,lostObserved=false,graphicsPaused=false,graphicsEpoch=0;
 let loss=false;const context={canvas,isContextLost:()=>loss};const storage={},session={},auth=custody.c;const gate=(a=null,w=false)=>{const current=auth.current();return !terminal&&!graphicsPaused&&current.known&&current.valid&&(!w||current.authority)&&(!a||auth.same(a,w))?current:null};
 const trusted=(e,target,w=false)=>trustedAt(e,target)&&e.target===target?gate(null,w):null;const readyViewport=()=>true;
 const fail=()=>{terminal=true;retireGesture();retireDeparture?.();auth.withdraw('Modeled departure')},parkGraphics=()=>{graphicsPaused=true;retireGesture()},checkContext=()=>!loss&&!graphicsPaused&&!terminal,refresh=()=>{},say=()=>{},setSelection=()=>{},$=()=>({}),draw=()=>{};let appliedPalette=null;
 ${actualRetire}${actualAct}${bindings}
 const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);orbit.target.set(keyX,.02,.127);orbit.update();orbit.addEventListener('change',orbitChanged);camera.updateMatrixWorld(true);
 const dispose=bindNativeOrbitPointers(orbit,canvas,retireUnheld);
 const emit=(owner,type,e,cap)=>{e.currentTarget=owner;for(const l of [...(listeners.get(owner.id+':'+type)||[])]){if(l.capture===cap&&!e.stopped)l.f(e)}};
 const event=(type,target,fields)=>({type,isTrusted:true,target,button:0,buttons:1,isPrimary:true,pointerId:7,pointerType:'mouse',clientX:350,clientY:350,pageX:350,pageY:350,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...fields});
 const dispatch=(owner,type,fields={})=>{const e=event(type,fields.target??owner,fields);emit(owner,type,e,true);emit(owner,type,e,false);return e};
 const point=(type,fields={})=>{const e=event(type,canvas,fields);emit(document,type,e,true);emit(canvas,type,e,true);emit(canvas,type,e,false);emit(document,type,e,false);return e};
 return {window,document,canvas,child,dispatch,point,down:()=>down,writes:custody.writes,raw:custody.raw,orbit,camera,loss:v=>{loss=v},visibility:s=>{document.visibilityState=s;document.hidden=s==='hidden'},close:()=>{retireDeparture();retireLayout();dispose();guard()},terminal:()=>terminal,graphicsPaused:()=>graphicsPaused,forceDepartureCleanup:()=>retireDeparture()};
`);
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);return buildRig(T,d,h,[])}
function model(rig,keyX=.039){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody(),keyX)}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert.equal(r.down()?.hit.originalName,'Preview_toggle_key');assert.equal(r.down()?.hit.nodeIndex,55);assert.equal(r.down()?.hit.action,'togglePreview');assert.equal(r.orbit._pointers.length,1)}
function release(r,pointerType='mouse'){r.point('pointerup',{pointerType,buttons:0});assert.equal(r.orbit._pointers.length,0)}
test('exact app source callback + pinned r182: trusted own Window blur retires mouse, pen and touch before same projection release',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);const projection=r.camera.matrixWorld.elements.slice();r.dispatch(r.window,'blur');assert.equal(r.down(),null);assert.deepEqual(r.camera.matrixWorld.elements,projection);assert.equal(r.writes(),0);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).dry.showPreview,true)}finally{r.close()}}
});
test('exact source callback preserves legitimate descendant blur, synthetic true-window blur, visible return and wrong owner',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){for(const kind of ['descendant','untrusted','visible','wrong-owner']){const r=model(rig);try{begin(r,pointerType);if(kind==='descendant')r.dispatch(r.window,'blur',{target:r.child});if(kind==='untrusted')r.dispatch(r.window,'blur',{isTrusted:false});if(kind==='visible')r.dispatch(r.document,'visibilitychange');if(kind==='wrong-owner')r.dispatch(r.document,'visibilitychange',{target:r.child});assert(r.down());release(r,pointerType);assert.equal(r.writes(),1)}finally{r.close()}}}
});
test('exact owner document visibility departure retires; synthetic/wrong-target hidden notices and terminal cleanup do not',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);r.visibility('hidden');r.dispatch(r.document,'visibilitychange',{isTrusted:false});assert(r.down());r.dispatch(r.document,'visibilitychange',{target:r.child});assert(r.down());r.dispatch(r.document,'visibilitychange');assert.equal(r.down(),null);r.visibility('visible');r.dispatch(r.document,'visibilitychange');release(r,pointerType);assert.equal(r.writes(),0);begin(r,pointerType);r.forceDepartureCleanup();r.dispatch(r.window,'blur');assert(r.down());release(r,pointerType);assert.equal(r.writes(),1)}finally{r.close()}}
});
test('actual r182 same-ID unheld mouse/pen cleanup retains projection, foreign movement does not interfere, held movement rotates',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen']){const r=model(rig);try{begin(r,pointerType);const before=r.camera.matrixWorld.elements.slice();r.point('pointermove',{pointerType,pointerId:99,buttons:0,clientX:410,pageX:410});assert(r.down());assert.deepEqual(r.camera.matrixWorld.elements,before);r.point('pointermove',{pointerType,buttons:0,clientX:410,pageX:410});assert.equal(r.down(),null);assert.equal(r.orbit._pointers.length,0);assert.equal(r.orbit.state,-1);assert.deepEqual(r.camera.matrixWorld.elements,before);assert.equal(r.writes(),0);begin(r,pointerType);r.point('pointermove',{pointerType,buttons:1,clientX:410,pageX:410});assert.equal(r.down(),null);assert.notDeepEqual(r.camera.matrixWorld.elements,before);release(r,pointerType);assert.equal(r.writes(),0)}finally{r.close()}}
});
test('actual r182 held touch retains vendor motion and no source append after drag',async()=>{const r=model(await actualRig());try{begin(r,'touch');const before=r.camera.matrixWorld.elements.slice();r.point('pointermove',{pointerType:'touch',buttons:0,clientX:410,pageX:410});assert.equal(r.orbit._pointers.length,1);assert.notDeepEqual(r.camera.matrixWorld.elements,before);assert.equal(r.down(),null);release(r,'touch');assert.equal(r.writes(),0)}finally{r.close()}});
test('actual app lifecycle callback preserves source journal on trusted pagehide and genuine native context loss (modeled)',async()=>{const rig=await actualRig();for(const kind of ['pagehide','contextloss']){const r=model(rig);try{begin(r);if(kind==='pagehide')r.dispatch(r.window,'pagehide');else{r.dispatch(r.canvas,'webglcontextlost',{isTrusted:false});assert(r.down());r.loss(true);r.dispatch(r.canvas,'webglcontextlost')}assert(kind==='pagehide'?r.terminal():r.graphicsPaused());assert.equal(r.down(),null);assert.equal(r.writes(),0);assert.equal(r.raw(),null)}finally{r.close()}}});


test('genuine native GL loss parks without write; synthetic restore inert, genuine vendor-ordered restore preserves raw and writer (modeled)',async()=>{const r=model(await actualRig());try{begin(r);release(r);const before=r.raw();r.loss(true);const lost=r.dispatch(r.canvas,'webglcontextlost');assert(lost.prevented);assert(r.graphicsPaused());assert(!r.terminal());r.dispatch(r.canvas,'webglcontextrestored',{isTrusted:false});assert(r.graphicsPaused());r.loss(false);r.dispatch(r.canvas,'webglcontextrestored');await new Promise(resolve=>setTimeout(resolve,0));assert(!r.graphicsPaused());assert.equal(r.raw(),before);assert.equal(r.writes(),1);begin(r);release(r);assert.equal(r.writes(),2)}finally{r.close()}});

// Exact production callback registration and a modeled native inter-listener
// checkpoint, not a claim that Node EventTarget behaves like a native browser.
test('GL restore waits for the later native vendor init task and rejects stale generations and retired custody',()=>{
 const fragment=section(" canvas.addEventListener('webglcontextlost'",' function show()'),vendor=read('/vendor/three/three.module.js').toString('utf8');
 assert(app.indexOf(" canvas.addEventListener('webglcontextrestored'")<app.indexOf('Reflect.construct(T.WebGLRenderer'));
 assert(vendor.includes("canvas.addEventListener( 'webglcontextrestored', onContextRestore, false );"));
 const v=vendor.slice(vendor.indexOf('function onContextRestore'));assert(v.indexOf('_isContextLost = false;')<v.indexOf('initGLContext();'));assert(vendor.includes('if ( _isContextLost === true ) return;'));
 const make=new Function('trustedAt','nativeLoss',`
 const handlers={},microtasks=[],tasks=[],calls=[];let actualLost=false,vendorLost=false,terminal=false,sourceKnown=true,graphicsPaused=false,lostObserved=false,graphicsEpoch=0,appliedPalette='old',reads=0,draws=0,refreshes=0;
 const canvas={addEventListener(type,cb,capture){if(capture!==true)throw Error('source capture required');handlers[type]=cb}},context={canvas,isContextLost:()=>actualLost};
 const auth={current(){reads++;return{known:sourceKnown}}};const checkContext=()=>!actualLost&&!terminal&&!graphicsPaused;const parkGraphics=()=>{graphicsPaused=true},refresh=()=>{refreshes++;calls.push(vendorLost?'premature':'draw');if(!vendorLost)draws++};
 const queueMicrotask=fn=>microtasks.push(fn),setTimeout=(fn,ms)=>{if(ms!==0)throw Error('expected next task');tasks.push(fn)};
 ${fragment}
 function capture(type,trusted=true){handlers[type]({type,isTrusted:trusted,target:canvas,currentTarget:canvas,preventDefault(){},stopImmediatePropagation(){}})}
 function loss(){actualLost=true;vendorLost=true;capture('webglcontextlost');}function restore(){actualLost=false;capture('webglcontextrestored');}
 function checkpoint(){while(microtasks.length)microtasks.shift()()}function vendor(){vendorLost=false}
 return{loss,restore,checkpoint,vendor,one:()=>tasks.shift()?.(),synthetic:()=>capture('webglcontextrestored',false),terminal:()=>terminal=true,unknown:()=>sourceKnown=false,state:()=>({graphicsPaused,reads,draws,refreshes,appliedPalette,calls:[...calls],queued:tasks.length})}
 `);
 const makeRig=()=>make(trustedAt,nativeLoss),r=makeRig();r.loss();r.synthetic();r.restore();r.checkpoint();assert.deepEqual(r.state(),{graphicsPaused:true,reads:0,draws:0,refreshes:0,appliedPalette:'old',calls:[],queued:1});r.vendor();r.one();assert.deepEqual(r.state(),{graphicsPaused:false,reads:1,draws:1,refreshes:1,appliedPalette:null,calls:['draw'],queued:0});
 // A second native loss/restore before the first callback cannot reuse it.
 const a=makeRig();a.loss();a.restore();a.checkpoint();a.vendor();a.loss();a.restore();a.checkpoint();a.vendor();a.one();assert.equal(a.state().reads,0);assert.equal(a.state().draws,0);assert.equal(a.state().graphicsPaused,true);a.one();assert.equal(a.state().draws,1);assert.equal(a.state().reads,1);
 const b=makeRig();b.loss();b.restore();b.vendor();b.loss();b.one();assert.equal(b.state().reads,0);assert.equal(b.state().draws,0);
 const c=makeRig();c.loss();c.restore();c.vendor();c.terminal();c.one();assert.equal(c.state().reads,0);assert.equal(c.state().draws,0);assert.equal(c.state().graphicsPaused,true);
 const d=makeRig();d.loss();d.restore();d.vendor();d.unknown();d.one();assert.equal(d.state().reads,1);assert.equal(d.state().draws,0);assert.equal(d.state().refreshes,0);
});

// Exact actual source chooser callbacks, modeled trusted File and DOM event fields.
const fileSource=section(' function showConsent(',' $(\'report\').addEventListener');
const createFileHarness=new Function('codec','trustedAt','canonicalUTF8','MAX_BYTES','custody',`
 const map=new Map(),target=()=>({handlers:new Map(),disabled:false,addEventListener(k,f){this.handlers.set(k,f)}});
 const file=target(),dialog={...target(),open:false,showModal(){this.open=true},close(){this.open=false}},plaque={},mapOfControls=['cancel','affirm','repair','consent-text','legacy-json','legacy-csv'];
 for(const k of mapOfControls)map.set(k,target());const $=id=>map.get(id),allControls=()=>[file,...map.values()],auth=custody.c;
 let pending=null,forensic=null,terminal=false,choice=null,arm=null,fileEpoch=0,status='';
 const gate=(token=null,w=false,valid=true)=>{const a=auth.current();return !terminal&&a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!token||auth.same(token,w))?a:null};
 const trusted=(e,target,w=false,valid=true)=>trustedAt(e,target)&&e.target===target&&!pending?gate(null,w,valid):null,retireGesture=()=>{},refresh=()=>{},say=s=>{status=s};
 ${fileSource}
 const dispatch=(o,type,fields={})=>o.handlers.get(type)?.({type,target:o,currentTarget:o,isTrusted:true,preventDefault(){},...fields});
 return {file,dialog,$,dispatch,pending:()=>pending,writes:custody.writes,raw:custody.raw,drift:custody.drift,lease:custody.lease,status:()=>status}
 `);
import {MAX_BYTES} from '../public/equipment-prototypes/06-12/current/session.mjs';
const newFileHarness=()=>createFileHarness(codec,trustedAt,canonicalUTF8,MAX_BYTES,custody());
const fileBytes=(raw)=>new TextEncoder().encode(raw);
function selected(h,bytes,hold=false){
 let resolve;const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const f={size:bytes.length,arrayBuffer:()=>hold?new Promise(r=>{resolve=r}):Promise.resolve(data)};
 h.file.files=[f];return {f,release:()=>resolve(data)}
}
async function choose(h,bytes){h.dispatch(h.file,'click');selected(h,bytes);h.dispatch(h.file,'input');await h.dispatch(h.file,'change')}
test('exact actual source native chooser confirmation, cancellation and synthetic input inert (modeled)',async()=>{
 const record=append(null,'ratio',4),h=newFileHarness();
 h.dispatch(h.file,'click',{isTrusted:false});selected(h,fileBytes(record));h.dispatch(h.file,'input');await h.dispatch(h.file,'change');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('affirm'),'click',{isTrusted:false});assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('cancel'),'click');assert(!h.dialog.open&&!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.dialog,'cancel');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.$('affirm'),'click');assert(!h.dialog.open);assert.equal(h.writes(),1);assert.equal(h.raw(),record);
 await choose(h,fileBytes(record));assert(!h.pending());assert.equal(h.writes(),1);assert.match(h.status(),/Identical/)
});
test('exact app chooser bytes reject BOM/malformed/noncanonical and stale file epochs/drift',async()=>{
 const record=append(null,'step',20);for(const bytes of [Uint8Array.from([239,187,191,...fileBytes(record)]),Uint8Array.from([0xed,0xa0,0x80]),fileBytes(record+' '),fileBytes('{}')]){const h=newFileHarness();await choose(h,bytes);assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0)}
 for(const mode of ['cancel','replacement','drift','lease']){
  const h=newFileHarness();h.dispatch(h.file,'click');const f=selected(h,fileBytes(record),true);h.dispatch(h.file,'input');const wait=h.dispatch(h.file,'change');
  if(mode==='cancel')h.dispatch(h.file,'cancel');
  if(mode==='replacement'){h.dispatch(h.file,'click');selected(h,fileBytes(append(null,'ratio',4)))}
  if(mode==='drift')h.drift('peer');if(mode==='lease')h.lease(false);
  f.release();await wait;assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0);
 }
 const h=newFileHarness();await choose(h,fileBytes(record));h.drift('peer');h.dispatch(h.$('affirm'),'click');assert.equal(h.writes(),0);assert.equal(h.raw(),'peer')
});
test('exact app source handler synthetic and foreign release do not grant action',async()=>{
 const r=model(await actualRig());try{r.point('pointerdown',{isTrusted:false});r.point('pointerup',{isTrusted:false,buttons:0});assert.equal(r.writes(),0);assert.equal(r.down(),null);begin(r);r.point('pointerup',{pointerId:99,buttons:0});assert(r.down());assert.equal(r.writes(),0);release(r);assert.equal(r.writes(),1)}finally{r.close()}
});

import {metricViewport} from '../public/equipment-prototypes/06-12/current/pointer.mjs';
test('fractional source CSS projection and native integer renderer sizing are separate',()=>{
 const host={clientWidth:826,clientHeight:648,getBoundingClientRect:()=>({width:825.578125,height:648})},canvas={hidden:true,clientWidth:0,clientHeight:0,getBoundingClientRect:()=>({width:0,height:0})};
 assert.deepEqual(metricViewport(host,canvas),{width:825.578125,height:648,clientWidth:826,clientHeight:648,aspect:825.578125/648});
 canvas.hidden=false;assert.equal(metricViewport(host,canvas),null);Object.assign(canvas,{clientWidth:826,clientHeight:648,getBoundingClientRect:host.getBoundingClientRect});assert.deepEqual(metricViewport(host,canvas),metricViewport(host,{hidden:true}));
 assert.match(app,/renderer\.setSize\(b\.clientWidth,b\.clientHeight,false\)/);assert.match(app,/resize\(\);theme\(\)/);assert.match(app,/const aspect=b\.aspect/);assert(!app.includes('Math.floor(b.width)'));
});

// Exact app presentation callbacks on modeled DOM/renderer dimensions. No browser,
// GL hardware or native visual assertion. Actual custody codec and camera projection.
import {FIXTURE} from '../public/equipment-prototypes/06-12/current/session.mjs';
const NAMES=[];
import {installOuterRender} from '../public/equipment-prototypes/06-12/current/pointer.mjs';
const vpSource=section(' function show()',' const viewportKey')+section(' const viewportKey',' function renderDrawings(')+section(' function configure(a)',' function download')+section(' const rectArray',' function retireProjection()')+section('  function theme()','  queue=deferredTheme');
const createViewportHarness=new Function('T','codec','FIXTURE','LIMIT','NAMES','STEPS','fixedView','metricViewport','installOuterRender','custody','rig',`
 const nodes=new Map(),node=id=>({id,textContent:'',hidden:false,dataset:{},removeAttribute(){},setAttribute(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)};
 const root={dataset:{},querySelectorAll:()=>[]},canvas=$('model'),host=$('host'),plaque=$('plaque');canvas.hidden=true;Object.assign(plaque,{offsetWidth:120,offsetHeight:25,style:{}});
 let dims={width:0,height:0,clientWidth:0,clientHeight:0};for(const e of [canvas,host])Object.assign(e,{getBoundingClientRect(){return {width:dims.width,height:dims.height}},get clientWidth(){return dims.clientWidth},get clientHeight(){return dims.clientHeight}});
 // Object.assign copies accessor values; retain live getters explicitly.
 for(const e of [canvas,host]){Object.defineProperty(e,'clientWidth',{get:()=>dims.clientWidth});Object.defineProperty(e,'clientHeight',{get:()=>dims.clientHeight})}
 let camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20),scene={background:{set(){}}},orbit={target:new T.Vector3(),enabled:false,update(){camera.lookAt(this.target);camera.updateMatrixWorld(true);draw()}};
 rig.root.visible=false;let renders=[],sizes=[],palette='#302f2d',appliedPalette=null,terminal=false,poseReady=false,cameraReady=false,lastViewport=null,viewEpoch=0,down=null,feature='',asset='direct',view='whole',fieldWidth=.78,baseWidth=.78,minimumHeight=.38,selection=null,pending=null,leaseStatus='read only',file=$('file');
 const renderer={getPixelRatio:()=>1.5,setSize(w,h,update){sizes.push([w,h,update]);canvas.width=Math.floor(w*1.5);canvas.height=Math.floor(h*1.5)},setClearColor(){},render(s,c){renders.push({width:canvas.width,height:canvas.height,projection:c.projectionMatrix.elements.slice(),view:c.matrixWorld.elements.slice()})}};
 const document={documentElement:{}},getComputedStyle=()=>({getPropertyValue:()=>palette}),auth=custody.c,gate=(token=null,w=false,valid=true)=>{const a=auth.current();return !terminal&&a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!token||auth.same(token,w))?a:null};
 const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(7)).toString():'—',allActions=['togglePreview','run','reset','advance','rewind','seal'],renderDrawings=()=>true,hide=()=>{},say=()=>{},fail=e=>{terminal=true;throw Error(e)},clearSelection=()=>{selection=null;plaque.hidden=true};
 ${actualRetire}${vpSource}
 installOuterRender(renderer,admitRender,e=>fail(e.message));
 return {resize,theme,draw,refresh,camera,canvas,renderer,scene,root,plaque,field:()=>$('field').textContent,selectAny:()=>{camera.updateMatrixWorld(true);for(const X of [.4,.2,0,-.2,-.4])for(const Y of [0,.1,-.1,.2]){const ray=new T.Raycaster();ray.setFromCamera({x:X,y:Y},camera);const h=rig.nearest(ray);if(h){setSelection(h);updatePlaque();if(!plaque.hidden)return h}}throw Error('No visible source surface')},poses:()=>({poseReady,cameraReady,viewEpoch,lastViewport,fieldWidth}),sizes:()=>sizes,renders:()=>renders,raw:custody.raw,writes:custody.writes,change:(action,value=null)=>act(action,value,gate()),dims:(x,y,w,h)=>{dims={width:x,height:y,clientWidth:w,clientHeight:h}},themeTo:v=>{palette=v;theme()}};
`);
test('exact source viewport callbacks: zero initial/collapsed layout suppresses action, theme and external render; positive resize restores',async()=>{
 const r=createViewportHarness(T,codec,FIXTURE,LIMIT,NAMES,STEPS,fixedView,metricViewport,installOuterRender,custody(),await actualRig());
 r.resize();r.theme();assert.equal(r.canvas.hidden,false);assert.equal(r.canvas.dataset.ready,undefined);assert.equal(r.poses().poseReady,true);assert.equal(r.poses().cameraReady,false);assert.equal(r.sizes().length,0);assert.equal(r.renders().length,0);
 r.renderer.render(r.scene,r.camera);r.change('togglePreview');r.themeTo('#e8dfce');assert.equal(r.writes(),1);assert.equal(r.renders().length,0);assert.equal(r.poses().lastViewport,null);assert.equal(r.root.dataset.viewport,'parked');
 r.dims(825.578125,648,826,648);r.resize();assert.equal(r.renders().length,1);assert.deepEqual(r.sizes(),[[826,648,false]]);assert.deepEqual(r.poses().lastViewport,[825.578125,648,826,648]);assert.equal(r.canvas.dataset.ready,'true');assert.equal(r.canvas.width,1239);assert.equal(r.canvas.height,972);assert(r.poses().cameraReady);assert.equal(r.root.dataset.viewport,'ready');
 const p=r.camera.projectionMatrix.elements.slice();nearly((r.camera.right-r.camera.left)/(r.camera.top-r.camera.bottom),825.578125/648);
 r.camera.zoom=1.5;r.camera.updateProjectionMatrix();const before=r.camera.position.toArray();r.dims(0,0,0,0);
 r.renderer.render(r.scene,r.camera);r.themeTo('#302f2d');r.change('advance');assert.equal(r.writes(),2);assert.equal(r.renders().length,1);assert.equal(r.sizes().length,1);assert.equal(r.canvas.dataset.ready,undefined);assert.equal(r.poses().cameraReady,false);assert.equal(r.poses().lastViewport,null);
 r.dims(825.578125,648,826,648);r.resize();assert.equal(r.renders().length,2);assert.deepEqual(r.sizes(),[[826,648,false],[826,648,false]]);assert.equal(r.camera.zoom,1.5);assert.deepEqual(r.camera.position.toArray(),before);assert.equal(r.writes(),2);assert.notDeepEqual(r.camera.projectionMatrix.elements,p);
 r.renderer.render({},r.camera);assert.equal(r.renders().length,2);
 // Backing is synchronized even if the shared viewer initiates render before ResizeObserver.
 r.dims(390.4,450,390,450);r.renderer.render(r.scene,r.camera);assert.equal(r.renders().length,3);assert.deepEqual(r.sizes().at(-1),[390,450,false]);nearly((r.camera.right-r.camera.left)/(r.camera.top-r.camera.bottom),390.4/450);assert.equal(r.writes(),2);
 r.canvas.width=7;r.renderer.render(r.scene,r.camera);assert.equal(r.renders().length,4);assert.equal(r.canvas.width,585);assert.deepEqual(r.sizes().at(-1),[390,450,false]);assert.equal(r.writes(),2);
});

test('exact renderer admission updates source field and anchored plaque before ResizeObserver without extra draw',async()=>{
 const r=createViewportHarness(T,codec,FIXTURE,LIMIT,NAMES,STEPS,fixedView,metricViewport,installOuterRender,custody(),await actualRig());
 r.dims(825.578125,648,826,648);r.resize();r.theme();
 assert.match(r.field(),/^780 mm common viewport field/);const hit=r.selectAny();assert(hit.sourceUUID&&r.plaque.hidden===false);const beforeX=r.plaque.style.left,beforeY=r.plaque.style.top,beforeDraws=r.renders().length,beforeSizes=r.sizes().length,raw=r.raw();
 r.dims(1200,400,1200,400);r.renderer.render(r.scene,r.camera);
 assert.match(r.field(),/^1140 mm common viewport field · 1140 mm current documentary field$/);assert.equal(r.renders().length,beforeDraws+1);assert.equal(r.sizes().length,beforeSizes+1);assert.equal(r.plaque.hidden,false);assert(beforeX!==r.plaque.style.left||beforeY!==r.plaque.style.top);
 const afterX=r.plaque.style.left,afterY=r.plaque.style.top,afterDraws=r.renders().length,afterSizes=r.sizes().length;r.resize();assert.equal(r.renders().length,afterDraws);assert.equal(r.sizes().length,afterSizes);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.raw(),raw);assert.equal(r.writes(),0);
 r.dims(0,0,0,0);r.renderer.render(r.scene,r.camera);assert(r.plaque.hidden);assert.match(r.field(),/Viewport unavailable/);assert.equal(r.renders().length,afterDraws);
 r.dims(1200,400,1200,400);r.resize();assert.match(r.field(),/^1140 mm/);assert.equal(r.plaque.hidden,false);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.renders().length,afterDraws+1);assert.equal(r.writes(),0);
});

test('actual app source callbacks and original green key run one exact virtual trace',async()=>{const r=model(await actualRig(),.102);try{r.point('pointerdown');assert.equal(r.down()?.hit.nodeIndex,56);assert.equal(r.down()?.hit.action,'run');release(r);assert.equal(r.writes(),1);assert.deepEqual(codec.legacyReport(state(r.raw())),json('/equipment/06-12/example-spring.json'))}finally{r.close()}});
test('source graphics gate pre-event and known lost do not read storage or admit render; genuine context identity required (modeled)',()=>{
 const actual=section(' function parkGraphics(){',' function say(s)');
 const make=new Function('trustedAt',`
 let terminal=false,sourceOK=true,graphicsPaused=false,loss=false,reads=0,parks=0,failed=0;
 const document={},canvas={isConnected:true,ownerDocument:document},context={canvas,isContextLost:()=>loss},renderer={domElement:canvas,getContext:()=>context};
 const auth={current(){reads++;return {known:true,valid:true,authority:true}},same:()=>true};
 const hide=()=>{parks++},fail=()=>{failed++;terminal=true};let pending=null;
 ${actual}
 return {gate,loss:v=>{loss=v},paused:()=>graphicsPaused,reads:()=>reads,parks:()=>parks,failed:()=>failed,restore:()=>{graphicsPaused=false},foreign:()=>{renderer.getContext=()=>({canvas})}}
 `);
 const r=make(trustedAt);assert(r.gate());assert.equal(r.reads(),1);r.loss(true);assert.equal(r.gate(),null);assert(r.paused());assert.equal(r.parks(),1);assert.equal(r.reads(),1);for(let i=0;i<5;i++)assert.equal(r.gate(),null);assert.equal(r.reads(),1);assert.equal(r.parks(),1);
 r.loss(false);assert.equal(r.gate(),null);assert.equal(r.reads(),1);r.restore();assert(r.gate());assert.equal(r.reads(),2);r.foreign();assert.equal(r.gate(),null);assert.equal(r.failed(),1);assert.equal(r.reads(),2);
});
test('source current HTML IDs and inherited link-only route, true narrow file maximum',()=>{
 const h=read('/equipment-prototypes/06-12/current/index.html').toString(),css=read('/equipment-prototypes/06-12/current/station.css').toString(),ids=[...h.matchAll(/id="mt0612-([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1]);assert.match(css,/#mt0612-file\{min-width:0;max-width:100%;width:100%\}/);assert.match(h,/µm/);assert.match(h,/Original direct model/);assert.match(h,/historical model is entirely passive/);
});

// Regression for the exact source lexical nesting of outer resize and boot.
// Do not inject a fake layoutChanged in the outer scope. Extract the
// unmodified production function bodies, and preserve declaration placement
// relative to the actual startup try block. The held V1 placement must fail.
test('exact production resize lexical boot scope and subsequent callback, held V1 placement fails',()=>{
 const bootNeedle=' try{\n  const b={};',layoutNeedle='const layoutChanged=',resizeNeedle=' function resize(){';
 const extract=(source,needle)=>{const start=source.indexOf(needle);assert(start>=0);const end=source.indexOf('\n',start);return source.slice(start,end)};
 const run=source=>{
  const bootAt=source.indexOf(bootNeedle),layoutAt=source.indexOf(layoutNeedle);assert(bootAt>=0&&layoutAt>=0);
  const resize=extract(source,resizeNeedle),layout=extract(source,layoutNeedle);
  // The declaration belongs to the precise outer or inner lexical scope
  // identified in the complete source, not merely the extracted resize body.
  const outer=layoutAt<bootAt?layout:'',inner=layoutAt>bootAt?layout:'';
  const callStart=source.indexOf('resize();theme();',bootAt);assert(callStart>bootAt);const bootCalls=source.slice(callStart,callStart+'resize();theme();'.length);
  const make=new Function(`
   let terminal=false,down=null,failures=[],draws=0,retired=0,themes=0,gateCalls=0;
   let canvas={hidden:false,getBoundingClientRect:()=>({width:300,height:200})};
   const gate=()=>{gateCalls++;return true},readyViewport=()=>false,syncViewport=()=>true,draw=()=>draws++,theme=()=>themes++,fail=s=>{terminal=true;failures.push(s)};
   const sameRect=(a,b)=>a.width===b.width&&a.height===b.height,sameProjection=(a,b)=>a===b,projectionWitness=()=>1,retireGesture=()=>{retired++;down=null};
   ${outer}
   ${resize}
   try { ${inner} ${bootCalls} } catch(e){fail(String(e))}
   const before={terminal,draws,gateCalls,themes,retired,failures:[...failures]};
   down={rect:{width:299,height:200},projection:1};
   resize();
   return {before,after:{terminal,draws,gateCalls,themes,retired,failures}};
  `);
  return make()
 };
 const actual=run(app);assert.deepEqual(actual.before,{terminal:false,draws:1,gateCalls:1,themes:1,retired:0,failures:[]});
 assert.deepEqual(actual.after,{terminal:false,draws:2,gateCalls:2,themes:1,retired:1,failures:[]});
 const declaration=extract(app,layoutNeedle),held=app.replace(declaration,'').replace('  resizeObserver=new ResizeObserver(resize);','  '+declaration+'\n  resizeObserver=new ResizeObserver(resize);');
 const previous=run(held);assert.equal(previous.before.terminal,true);assert.equal(previous.before.draws,0);assert.equal(previous.before.gateCalls,0);assert.deepEqual(previous.before.failures,['Original source viewport unavailable.']);
});
