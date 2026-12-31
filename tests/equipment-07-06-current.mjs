import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/07-06/solver.mjs';
import {ASSETS,SOLVER,decodeAsset} from '../public/equipment-prototypes/07-06/current/original-model.mjs';
import {buildRig,fixedView,ASSETS as VASSETS,VIEWS} from '../public/equipment-prototypes/07-06/current/rig.mjs';
import {balance,fractions,SLOTS,RADII,MAX_TOKEN,POOL} from '../public/equipment-prototypes/07-06/current/balance.mjs';
import {renderPlates,cardinalCanvas} from '../public/equipment-prototypes/07-06/current/charts.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/07-06/current/session.mjs';
const root=new URL('../public/',import.meta.url),read=p=>fs.readFileSync(new URL(p.slice(1),root)),json=p=>JSON.parse(read(p)),digest=b=>crypto.createHash('sha256').update(b).digest('hex'),inflate=b=>new Uint8Array(zlib.gunzipSync(b));
const identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,example:digest(read('/equipment/07-06/diagram-example.json')),interaction:digest(read('/equipment/07-06/xr-manifest.json'))};
const codec=createCodec(solver,identity),append=(raw,action,value=null)=>codec.appendRaw(raw,{action,value}),state=raw=>codec.parseRaw(raw).state;

const nearly=(a,b,t=1e-12)=>assert(Math.abs(a-b)<=t,[a,b].join(' != '));
test('full finite point-mass domain, independent integer moments, rotation invariant',()=>{
 let cases=0;for(const r of RADII)for(let e=0;e<=6;e++)for(let n=0;n<=6;n++)for(let w=0;w<=6;w++)for(let s=0;s<=6;s++){
  const q=balance([e,n,w,s],r),v=[r*(e-w),r*(n-s)],total=e+n+w+s;
  assert.deepEqual(q.vector,v);assert.equal(q.total,total);assert.equal(q.normSquared,v[0]*v[0]+v[1]*v[1]);assert.equal(q.zeroVector,e===w&&n===s);
  assert.deepEqual(q.centroid,total?{numerator:v,denominator:total}:null);const z=balance([s,e,n,w],r);assert.deepEqual(z.vector,[-v[1]||0,v[0]]);assert.equal(z.normSquared,q.normSquared);cases++
 }assert.equal(cases,7203)
});
test('all 117 arbitrary two-tray allocations conserve each count, empty composition unknown',()=>{
 for(let a=0;a<=12;a++)for(let b=0;b<=8;b++){const q=fractions(a,b),[x,y]=q.trays;assert.deepEqual(q.residual,{ochre:0,slate:0,total:0});assert.equal(x.ochre+y.ochre,12);assert.equal(x.slate+y.slate,8);assert.deepEqual(x.ochreShare,x.total?{numerator:a,denominator:a+b}:null);assert.deepEqual(y.ochreShare,y.total?{numerator:12-a,denominator:20-a-b}:null)}
});
test('original report exact bytes and independent controls stay orthogonal',()=>{
 let q=append(null,'inspect');assert.deepEqual(codec.report(state(q)).original.report,json('/equipment/07-06/diagram-example.json'));const original=state(q).original;
 q=append(q,'E',6);q=append(q,'radius',3);q=append(q,'ochre',12);q=append(q,'slate',0);assert.deepEqual(state(q).original,original);
 assert.deepEqual(codec.report(state(q)).balance.vector,[12,0]);assert.deepEqual(codec.report(state(q)).fractions.trays[0],{id:'A',ochre:12,slate:0,total:12,ochreShare:{numerator:12,denominator:12}});
 q=append(q,'cycleE');assert.equal(state(q).masses[0],0);q=append(q,'cycle');assert.equal(state(q).original.mode,'nonzero');assert.equal(state(q).original.report,null);
 const a=state(q).masses;q=append(q,'resetFractions');assert.deepEqual(state(q).masses,a);q=append(q,'resetBalance');assert.deepEqual(state(q).masses,[2,2,2,2]);
});
test('strict canonical event limits and corrupt checkpoint denial',()=>{
 let r=append(null,'radius',3);for(const q of [r+' ',r.replace(identity.model,'f'.repeat(64)),r.replace('"radius":3','"radius":1')])assert.throws(()=>codec.parseRaw(q));
 for(const [a,v]of [['cabinet',null],['radius',4],['E',7],['N',-1],['ochre',13],['slate','4'],['cycleE',1],['inspect',1]])assert.throws(()=>append(r,a,v));
 for(const v of [NaN,Infinity,1.2,-1,7])assert.throws(()=>balance([0,1,2,v],1));assert.throws(()=>fractions(13,0));r=null;for(let i=0;i<LIMIT-1;i++)r=append(r,'cycle');assert.throws(()=>append(r,'inspect'));r=append(r,'seal');assert(state(r).sealed);assert.throws(()=>append(r,'reset'));
});
test('canonical BOM-free source bytes and exact malformed forensic units',()=>{let r=append(null,'inspect'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);assert.throws(()=>canonicalUTF8(Uint8Array.from([239,187,191,...b])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xc0,0x81])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xed,0xa0,0x80])));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('single exclusive writer, stale consent and peer drift',()=>{const x=custody(),t=x.c.current();x.lease(false);assert.equal(x.c.apply({action:'inspect',value:null},t).ok,false);assert.equal(x.writes(),0);x.lease(true);assert(x.c.apply({action:'inspect',value:null},t).ok);assert.equal(x.writes(),1);assert.equal(x.c.replace(append(null,'radius',3),t).ok,false);x.drift(null);assert.equal(x.c.current().known,false);assert.equal(x.writes(),1)});
test('trusted storage ABA invalidates even after exact raw restored; synthetic or session do not',()=>{const x=custody();x.c.relevant({trusted:false,area:'local',key:KEY});x.c.relevant({trusted:true,area:'session',key:KEY});assert(x.c.current().known);const t=x.c.current();x.drift(append(null,'radius',3));x.drift(null);x.c.relevant({trusted:true,area:'local',key:KEY});assert.equal(x.c.current().known,false);assert.equal(x.c.apply({action:'inspect',value:null},t).ok,false);assert.equal(x.writes(),0)});
test('corrupt storage requires exact forensic receipt',()=>{const x=custody('invalid\ud800'),t=x.c.current();assert.equal(t.valid,false);assert.equal(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:'invalid'}).ok,false);assert.equal(x.writes(),0);assert(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:t.raw}).ok);assert.equal(x.writes(),1)});
test('storage denial not empty, denied write and readback fail closed',()=>{const d=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(d.begin().known,false);
 let raw=null,readable=true,writes=0;const x=createCustody({storage:{getItem(){if(!readable)throw Error('denial');return raw},setItem(){writes++;readable=false}},holds:()=>true});x.bind(codec,x.begin());assert(!x.apply({action:'inspect',value:null},x.current()).ok);assert.equal(writes,1);assert(!x.current().known);
 const y=createCustody({storage:{getItem:()=>null,setItem(){throw Error('quota')}},holds:()=>true});y.bind(codec,y.begin());assert(!y.apply({action:'inspect',value:null},y.current()).ok);assert.equal(y.current().raw,null);
});

test('exact original geometry, historical passive source, independent rotor tags',async()=>{
 const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);
 assert.equal(d.draws,42);assert.equal(d.triangles,1400);assert.equal(h.draws,11);assert.equal(h.triangles,9389);assert.equal(h.meshes.filter(p=>p.some(v=>!v.indices)).length,5);
 const r=buildRig(T,d,h,new T.Texture(),()=>new T.Texture());assert.equal(r.direct.tags.size,43);assert.equal(r.historical.tags.size,11);assert.equal([...r.direct.tags.values()].filter(t=>t.source&&t.action).length,1);
 assert.deepEqual([...r.historical.tags.values()].filter(t=>t.action),[]);assert.equal(r.cabinet.size[0],.6999999955296516);
 const a=r.direct.meshes.filter(x=>r.direct.tags.get(x).source).map(x=>x.matrixWorld.elements.slice());r.refresh(codec.report(state(append(append(null,'S',6),'radius',3))));assert.deepEqual(r.direct.meshes.filter(x=>r.direct.tags.get(x).source).map(x=>x.matrixWorld.elements.slice()),a);
 r.selectAsset('teaching');for(const [i,c]of r.carriers.entries()){assert.equal(c.cells.filter(x=>x.visible).length,i===3?6:2);const v=c.g.position;assert(Math.abs(Math.hypot(v.x,v.z)-.33)<1e-12);const ray=new T.Raycaster(new T.Vector3(v.x,2,v.z),new T.Vector3(0,-1,0));const hit=r.nearest(ray);assert(hit?.authored&&!hit.source);assert.equal(hit.action,'cycle'+SLOTS[i])}
 r.selectAsset('history');assert.equal(r.root.children.filter(x=>x.visible).length,1);assert.equal(r.meshes.teaching.filter(x=>x.name.endsWith('cardinal label')).length,4);assert.throws(()=>fixedView('history','monitor'));assert.throws(()=>fixedView('teaching','front'));
 const bad=read(ASSETS.direct.path);bad[0]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate));
});
test('linked SVG plates produce exact counts and visible conservation values',()=>{
 const doc={createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');return{tag,attrs:{},setAttribute(k,v){this.attrs[k]=v}}}},plate=()=>({ownerDocument:doc,children:[],replaceChildren(){this.children=[]},appendChild(e){this.children.push(e)}});
 const a=plate(),b=plate(),c=plate();let raw=append(append(append(null,'E',6),'ochre',12),'slate',0);renderPlates({projection:a,network:b,trace:c},codec.report(state(raw)));
 assert.equal(b.children.filter(x=>x.attrs.class==='mass-dot').length,4);assert(b.children.some(x=>x.textContent==='Vector (8, 0) · total 12'));assert(c.children.some(x=>x.textContent==='Conservation residual: 0'));assert.equal(c.children.filter(x=>x.attrs.class==='ochre-bar').length,1);assert.equal(c.children.filter(x=>x.attrs.class==='slate-bar').length,1);
});
// Deterministic modeled native-event fields; no real browser or OS focus claim.
// Extract the exact application listener-registration and act bodies rather
// than duplicating its selection logic; exercise actual pinned r182 and GLBs.
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/07-06/current/pointer.mjs';
const app=read('/equipment-prototypes/07-06/current/app.mjs').toString('utf8');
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
 const camera=new T.OrthographicCamera(-.09,.09,.09,-.09,.0001,20),f=fixedView('direct','monitor');camera.position.set(.72,.30,.56);
 const pointerTypes=['mouse','pen','touch'];let down=null,viewEpoch=0,asset='direct',view='monitor',retireLayout,retireDeparture,feature='',pending=null,terminal=false,lostObserved=false,graphicsPaused=false,graphicsEpoch=0;
 let loss=false;const context={canvas,isContextLost:()=>loss};const storage={},session={},auth=custody.c;const gate=(a=null,w=false)=>{const current=auth.current();return !terminal&&!graphicsPaused&&current.known&&current.valid&&(!w||current.authority)&&(!a||auth.same(a,w))?current:null};
 const trusted=(e,target,w=false)=>trustedAt(e,target)&&e.target===target?gate(null,w):null;const readyViewport=()=>true;
 const fail=()=>{terminal=true;retireGesture();retireDeparture?.();auth.withdraw('Modeled departure')},parkGraphics=()=>{graphicsPaused=true;retireGesture()},checkContext=()=>!loss&&!graphicsPaused&&!terminal,refresh=()=>{},say=()=>{},setSelection=()=>{},$=()=>({}),draw=()=>{};let appliedPalette=null;
 ${actualRetire}${actualAct}${bindings}
 const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);orbit.target.set(keyX,.047,.126);orbit.update();orbit.addEventListener('change',orbitChanged);camera.updateMatrixWorld(true);
 const dispose=bindNativeOrbitPointers(orbit,canvas,retireUnheld);
 const emit=(owner,type,e,cap)=>{e.currentTarget=owner;for(const l of [...(listeners.get(owner.id+':'+type)||[])]){if(l.capture===cap&&!e.stopped)l.f(e)}};
 const event=(type,target,fields)=>({type,isTrusted:true,target,button:0,buttons:1,isPrimary:true,pointerId:7,pointerType:'mouse',clientX:350,clientY:350,pageX:350,pageY:350,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...fields});
 const dispatch=(owner,type,fields={})=>{const e=event(type,fields.target??owner,fields);emit(owner,type,e,true);emit(owner,type,e,false);return e};
 const point=(type,fields={})=>{const e=event(type,canvas,fields);emit(document,type,e,true);emit(canvas,type,e,true);emit(canvas,type,e,false);emit(document,type,e,false);return e};
 return {window,document,canvas,child,dispatch,point,down:()=>down,writes:custody.writes,raw:custody.raw,orbit,camera,loss:v=>{loss=v},visibility:s=>{document.visibilityState=s;document.hidden=s==='hidden'},close:()=>{retireDeparture();retireLayout();dispose();guard()},terminal:()=>terminal,graphicsPaused:()=>graphicsPaused,forceDepartureCleanup:()=>retireDeparture()};
`);
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);return buildRig(T,d,h,new T.Texture(),()=>new T.Texture())}
function model(rig,keyX=.614){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody(),keyX)}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert.equal(r.down()?.hit.originalName,'detached_statics_badge');assert.equal(r.down()?.hit.nodeIndex,43);assert.equal(r.down()?.hit.action,'cycle');assert.equal(r.orbit._pointers.length,1)}
function release(r,pointerType='mouse'){r.point('pointerup',{pointerType,buttons:0});assert.equal(r.orbit._pointers.length,0)}
test('exact app source callback + pinned r182: trusted own Window blur retires mouse, pen and touch before same projection release',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);const projection=r.camera.matrixWorld.elements.slice();r.dispatch(r.window,'blur');assert.equal(r.down(),null);assert.deepEqual(r.camera.matrixWorld.elements,projection);assert.equal(r.writes(),0);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).original.mode,'nonzero')}finally{r.close()}}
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
const fileSource=section(' function showConsent(',' $(\'legacy-json\').addEventListener');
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
import {MAX_BYTES} from '../public/equipment-prototypes/07-06/current/session.mjs';
const newFileHarness=()=>createFileHarness(codec,trustedAt,canonicalUTF8,MAX_BYTES,custody());
const fileBytes=(raw)=>new TextEncoder().encode(raw);
function selected(h,bytes,hold=false){
 let resolve;const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const f={size:bytes.length,arrayBuffer:()=>hold?new Promise(r=>{resolve=r}):Promise.resolve(data)};
 h.file.files=[f];return {f,release:()=>resolve(data)}
}
async function choose(h,bytes){h.dispatch(h.file,'click');selected(h,bytes);h.dispatch(h.file,'input');await h.dispatch(h.file,'change')}
test('exact actual source native chooser confirmation, cancellation and synthetic input inert (modeled)',async()=>{
 const record=append(null,'radius',3),h=newFileHarness();
 h.dispatch(h.file,'click',{isTrusted:false});selected(h,fileBytes(record));h.dispatch(h.file,'input');await h.dispatch(h.file,'change');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('affirm'),'click',{isTrusted:false});assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('cancel'),'click');assert(!h.dialog.open&&!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.dialog,'cancel');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.$('affirm'),'click');assert(!h.dialog.open);assert.equal(h.writes(),1);assert.equal(h.raw(),record);
 await choose(h,fileBytes(record));assert(!h.pending());assert.equal(h.writes(),1);assert.match(h.status(),/Identical/)
});
test('exact app chooser bytes reject BOM/malformed/noncanonical and stale file epochs/drift',async()=>{
 const record=append(null,'ochre',10);for(const bytes of [Uint8Array.from([239,187,191,...fileBytes(record)]),Uint8Array.from([0xed,0xa0,0x80]),fileBytes(record+' '),fileBytes('{}')]){const h=newFileHarness();await choose(h,bytes);assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0)}
 for(const mode of ['cancel','replacement','drift','lease']){
  const h=newFileHarness();h.dispatch(h.file,'click');const f=selected(h,fileBytes(record),true);h.dispatch(h.file,'input');const wait=h.dispatch(h.file,'change');
  if(mode==='cancel')h.dispatch(h.file,'cancel');
  if(mode==='replacement'){h.dispatch(h.file,'click');selected(h,fileBytes(append(null,'radius',3)))}
  if(mode==='drift')h.drift('peer');if(mode==='lease')h.lease(false);
  f.release();await wait;assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0);
 }
 const h=newFileHarness();await choose(h,fileBytes(record));h.drift('peer');h.dispatch(h.$('affirm'),'click');assert.equal(h.writes(),0);assert.equal(h.raw(),'peer')
});
test('exact app source handler synthetic and foreign release do not grant action',async()=>{
 const r=model(await actualRig());try{r.point('pointerdown',{isTrusted:false});r.point('pointerup',{isTrusted:false,buttons:0});assert.equal(r.writes(),0);assert.equal(r.down(),null);begin(r);r.point('pointerup',{pointerId:99,buttons:0});assert(r.down());assert.equal(r.writes(),0);release(r);assert.equal(r.writes(),1)}finally{r.close()}
});
import {metricViewport} from '../public/equipment-prototypes/07-06/current/pointer.mjs';
test('fractional source CSS projection and native integer renderer sizing are separate',()=>{
 const host={clientWidth:826,clientHeight:648,getBoundingClientRect:()=>({width:825.578125,height:648})},canvas={hidden:true,clientWidth:0,clientHeight:0,getBoundingClientRect:()=>({width:0,height:0})};
 assert.deepEqual(metricViewport(host,canvas),{width:825.578125,height:648,clientWidth:826,clientHeight:648,aspect:825.578125/648});
 canvas.hidden=false;assert.equal(metricViewport(host,canvas),null);Object.assign(canvas,{clientWidth:826,clientHeight:648,getBoundingClientRect:host.getBoundingClientRect});assert.deepEqual(metricViewport(host,canvas),metricViewport(host,{hidden:true}));
 assert.match(app,/renderer\.setSize\(b\.clientWidth,b\.clientHeight,false\)/);assert.match(app,/resize\(\);theme\(\)/);assert.match(app,/const aspect=b\.aspect/);assert(!app.includes('Math.floor(b.width)'));
});

// Exact app presentation callbacks on modeled DOM/renderer dimensions. No browser,
// GL hardware or native visual assertion. Actual custody codec and camera projection.
import {FIXTURE} from '../public/equipment-prototypes/07-06/current/session.mjs';
const NAMES=[];
import {installOuterRender} from '../public/equipment-prototypes/07-06/current/pointer.mjs';
const vpSource=section(' function show()',' const viewportKey')+section(' const viewportKey',' function renderDrawings(')+section(' function configure(a)',' function download')+section(' const rectArray',' function retireProjection()')+section('  function theme()','  queue=deferredTheme');
const createViewportHarness=new Function('T','codec','FIXTURE','LIMIT','NAMES','SLOTS','inputs','viewAllowed','fixedView','metricViewport','installOuterRender','custody','rig',`
 const nodes=new Map(),node=id=>({id,textContent:'',hidden:false,dataset:{},removeAttribute(){},setAttribute(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)};
 const root={dataset:{},querySelectorAll:()=>[]},canvas=$('model'),host=$('host'),plaque=$('plaque');canvas.hidden=true;Object.assign(plaque,{offsetWidth:120,offsetHeight:25,style:{}});
 let dims={width:0,height:0,clientWidth:0,clientHeight:0};for(const e of [canvas,host])Object.assign(e,{getBoundingClientRect(){return {width:dims.width,height:dims.height}},get clientWidth(){return dims.clientWidth},get clientHeight(){return dims.clientHeight}});
 // Object.assign copies accessor values; retain live getters explicitly.
 for(const e of [canvas,host]){Object.defineProperty(e,'clientWidth',{get:()=>dims.clientWidth});Object.defineProperty(e,'clientHeight',{get:()=>dims.clientHeight})}
 let camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20),scene={background:{set(){}}},orbit={target:new T.Vector3(),enabled:false,update(){camera.lookAt(this.target);camera.updateMatrixWorld(true);draw()}};
 rig.root.visible=false;let renders=[],sizes=[],palette='#302f2d',appliedPalette=null,terminal=false,poseReady=false,cameraReady=false,lastViewport=null,viewEpoch=0,down=null,feature='',asset='direct',view='whole',fieldWidth=1.36,baseWidth=1.36,minimumHeight=.69,selection=null,pending=null,leaseStatus='read only',file=$('file');
 const renderer={getPixelRatio:()=>1.5,setSize(w,h,update){sizes.push([w,h,update]);canvas.width=Math.floor(w*1.5);canvas.height=Math.floor(h*1.5)},setClearColor(){},render(s,c){renders.push({width:canvas.width,height:canvas.height,projection:c.projectionMatrix.elements.slice(),view:c.matrixWorld.elements.slice()})}};
 const checkContext=()=>!terminal,document={documentElement:{}},getComputedStyle=()=>({getPropertyValue:()=>palette}),auth=custody.c,gate=(token=null,w=false,valid=true)=>{const a=auth.current();return !terminal&&a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!token||auth.same(token,w))?a:null};
 const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(7)).toString():'—',allActions=['cycle','inspect','reset','resetBalance','resetFractions','seal'],renderDrawings=()=>true,hide=()=>{},say=()=>{},fail=e=>{terminal=true;throw Error(e)},clearSelection=()=>{selection=null;plaque.hidden=true};
 ${actualRetire}${vpSource}
 installOuterRender(renderer,admitRender,e=>fail(e.message));
 return {resize,theme,draw,refresh,camera,canvas,renderer,scene,root,plaque,field:()=>$('field').textContent,selectAny:()=>{camera.updateMatrixWorld(true);for(const X of [.4,.2,0,-.2,-.4])for(const Y of [0,.1,-.1,.2]){const ray=new T.Raycaster();ray.setFromCamera({x:X,y:Y},camera);const h=rig.nearest(ray);if(h){setSelection(h);updatePlaque();if(!plaque.hidden)return h}}throw Error('No visible source surface')},poses:()=>({poseReady,cameraReady,viewEpoch,lastViewport,fieldWidth}),sizes:()=>sizes,renders:()=>renders,raw:custody.raw,writes:custody.writes,change:(action,value=null)=>act(action,value,gate()),dims:(x,y,w,h)=>{dims={width:x,height:y,clientWidth:w,clientHeight:h}},themeTo:v=>{palette=v;theme()}};
`);
test('exact source viewport callbacks: zero initial/collapsed layout suppresses action, theme and external render; positive resize restores',async()=>{
 const r=createViewportHarness(T,codec,FIXTURE,LIMIT,NAMES,SLOTS,['select',...SLOTS,'radius','ochre','slate'],(a,v)=>true,fixedView,metricViewport,installOuterRender,custody(),await actualRig());
 r.resize();r.theme();assert.equal(r.canvas.hidden,false);assert.equal(r.canvas.dataset.ready,undefined);assert.equal(r.poses().poseReady,true);assert.equal(r.poses().cameraReady,false);assert.equal(r.sizes().length,0);assert.equal(r.renders().length,0);
 r.renderer.render(r.scene,r.camera);r.change('cycle');r.themeTo('#e8dfce');assert.equal(r.writes(),1);assert.equal(r.renders().length,0);assert.equal(r.poses().lastViewport,null);assert.equal(r.root.dataset.viewport,'parked');
 r.dims(825.578125,648,826,648);r.resize();assert.equal(r.renders().length,1);assert.deepEqual(r.sizes(),[[826,648,false]]);assert.deepEqual(r.poses().lastViewport,[825.578125,648,826,648]);assert.equal(r.canvas.dataset.ready,'true');assert.equal(r.canvas.width,1239);assert.equal(r.canvas.height,972);assert(r.poses().cameraReady);assert.equal(r.root.dataset.viewport,'ready');
 const p=r.camera.projectionMatrix.elements.slice();nearly((r.camera.right-r.camera.left)/(r.camera.top-r.camera.bottom),825.578125/648);
 r.camera.zoom=1.5;r.camera.updateProjectionMatrix();const before=r.camera.position.toArray();r.dims(0,0,0,0);
 r.renderer.render(r.scene,r.camera);r.themeTo('#302f2d');r.change('cycle');assert.equal(r.writes(),2);assert.equal(r.renders().length,1);assert.equal(r.sizes().length,1);assert.equal(r.canvas.dataset.ready,undefined);assert.equal(r.poses().cameraReady,false);assert.equal(r.poses().lastViewport,null);
 r.dims(825.578125,648,826,648);r.resize();assert.equal(r.renders().length,2);assert.deepEqual(r.sizes(),[[826,648,false],[826,648,false]]);assert.equal(r.camera.zoom,1.5);assert.deepEqual(r.camera.position.toArray(),before);assert.equal(r.writes(),2);assert.notDeepEqual(r.camera.projectionMatrix.elements,p);
 r.renderer.render({},r.camera);assert.equal(r.renders().length,2);
 // Backing is synchronized even if the shared viewer initiates render before ResizeObserver.
 r.dims(390.4,450,390,450);r.renderer.render(r.scene,r.camera);assert.equal(r.renders().length,3);assert.deepEqual(r.sizes().at(-1),[390,450,false]);nearly((r.camera.right-r.camera.left)/(r.camera.top-r.camera.bottom),390.4/450);assert.equal(r.writes(),2);
 r.canvas.width=7;r.renderer.render(r.scene,r.camera);assert.equal(r.renders().length,4);assert.equal(r.canvas.width,585);assert.deepEqual(r.sizes().at(-1),[390,450,false]);assert.equal(r.writes(),2);
});

test('exact renderer admission updates source field and anchored plaque before ResizeObserver without extra draw',async()=>{
 const r=createViewportHarness(T,codec,FIXTURE,LIMIT,NAMES,SLOTS,['select',...SLOTS,'radius','ochre','slate'],(a,v)=>true,fixedView,metricViewport,installOuterRender,custody(),await actualRig());
 r.dims(825.578125,648,826,648);r.resize();r.theme();
 assert.match(r.field(),/^1360 mm common viewport field/);const hit=r.selectAny();assert(hit.sourceUUID&&r.plaque.hidden===false);const beforeX=r.plaque.style.left,beforeY=r.plaque.style.top,beforeDraws=r.renders().length,beforeSizes=r.sizes().length,raw=r.raw();
 r.dims(1200,400,1200,400);r.renderer.render(r.scene,r.camera);
 assert.match(r.field(),/^2070 mm common viewport field · 2070 mm current documentary field$/);assert.equal(r.renders().length,beforeDraws+1);assert.equal(r.sizes().length,beforeSizes+1);assert.equal(r.plaque.hidden,false);assert(beforeX!==r.plaque.style.left||beforeY!==r.plaque.style.top);
 const afterX=r.plaque.style.left,afterY=r.plaque.style.top,afterDraws=r.renders().length,afterSizes=r.sizes().length;r.resize();assert.equal(r.renders().length,afterDraws);assert.equal(r.sizes().length,afterSizes);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.raw(),raw);assert.equal(r.writes(),0);
 r.dims(0,0,0,0);r.renderer.render(r.scene,r.camera);assert(r.plaque.hidden);assert.match(r.field(),/Viewport unavailable/);assert.equal(r.renders().length,afterDraws);
 r.dims(1200,400,1200,400);r.resize();assert.match(r.field(),/^2070 mm/);assert.equal(r.plaque.hidden,false);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.renders().length,afterDraws+1);assert.equal(r.writes(),0);
});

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
 const h=read('/equipment-prototypes/07-06/current/index.html').toString(),css=read('/equipment-prototypes/07-06/current/station.css').toString(),ids=[...h.matchAll(/id="ep0706-([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1]);assert.match(css,/#ep0706-file\{min-width:0;max-width:100%;width:100%\}/);assert.match(h,/700 × 608 × 345 mm/);assert.match(h,/Original direct model/);assert.match(h,/historical surfaces remain passive/);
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

test('exact production pre-render boot binds verified immutable inputs and constructs source geometry, no storage writes',async()=>{
 const as=app.indexOf('const SOURCES='),ae=app.indexOf('\nimport {ASSETS,VIEWS',as),rawDecl=app.slice(as,ae);
 const sources=new Function('ORIGINAL','SOLVER',rawDecl+';return SOURCES')(ASSETS,SOLVER);
 assert.deepEqual(Object.keys(sources),['model','history','solver','example','interaction']);
 const boot=section('  const b={};','  context=canvas.getContext');
 const raw=new Function('return async function(SOURCES,verifiedBytes,bootCurrent,URL,Blob,createCodec,decodeAsset,buildRig,T,auth,initial,document,crypto,rig,capture,cardinalCanvas){let codec,monitorCanvas,monitorTexture;'+boot+'; capture({codec,rig,monitorTexture});}')();
 const holder=custody(),verified=[];let bound;
 await raw(sources,async(path,bytes,sha)=>{const b=read(path);assert.equal(b.length,bytes);assert.equal(digest(b),sha);verified.push(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},()=>true,{createObjectURL:()=>new URL('../public/equipment/07-06/solver.mjs',import.meta.url).href,revokeObjectURL(){}},Blob,createCodec,decodeAsset,buildRig,T,{bind(c,t){bound=c;assert.equal(t.raw,null)}},holder.c.current(),{createElement(tag){assert.equal(tag,'canvas');return{getContext:()=>({fillRect(){},strokeRect(){},fillText(s,x,y){assert(['E','N','W','S'].includes(s))}})}},fonts:{async load(x){assert.equal(x,'32px BTS Gothic')}}},globalThis.crypto,null,q=>{assert.equal(q.codec,bound);assert.equal(q.rig.direct.tags.size,43);assert.equal(q.rig.historical.tags.size,11);assert.equal(q.monitorTexture.isCanvasTexture,true);assert.equal(q.rig.root.visible,false)},cardinalCanvas);
 assert.equal(verified.length,5);assert.equal(holder.writes(),0);
});

test('dense own point slots: sparse, inherited and invalid indices never become zero or omitted mass',()=>{
 const sparse=[1,,1,1];assert.throws(()=>balance(sparse,2));
 const inherited=[1,,1,1];const inheritedPrototype=Object.create(Array.prototype);Object.defineProperty(inheritedPrototype,'1',{value:4,configurable:true});Object.setPrototypeOf(inherited,inheritedPrototype);assert.equal(inherited[1],4);assert.throws(()=>balance(inherited,2));
 for(const bad of [[1,2,3],[1,2,3,4,5],new Array(4),[1,undefined,1,1],[1,null,1,1],[1,'2',1,1],[1,NaN,1,1]])assert.throws(()=>balance(bad,2));
 let accesses=0;const accessor=[1,0,1,1];Object.defineProperty(accessor,1,{get(){accesses++;return 2}});assert.throws(()=>balance(accessor,2));assert.equal(accesses,0);
 const valid=balance([1,0,1,1],2);assert.deepEqual(valid.vector,[0,-2]);assert.equal(valid.total,3);assert.deepEqual(valid.centroid,{numerator:[0,-2],denominator:3})
});

test('exact app callback and real original badge ray: matching foreign document down or canvas leave retires prior gesture',async()=>{
 const rig=await actualRig();
 for(const kind of ['foreign-down','leave'])for(const pointerType of ['mouse','pen','touch']){
  const r=model(rig);try{
   begin(r,pointerType);
   if(kind==='foreign-down'){
    r.dispatch(r.document,'pointerdown',{target:r.child,pointerType,pointerId:99});assert(r.down(),'foreign pointer ID does not invalidate');
    r.dispatch(r.document,'pointerdown',{target:r.child,pointerType,isTrusted:false});assert(r.down(),'synthetic matching foreign down does not invalidate');
    r.dispatch(r.document,'pointerdown',{target:r.child,pointerType});
   }else{
    r.point('pointerleave',{pointerType,pointerId:99});assert(r.down(),'foreign pointer leave does not invalidate');
    r.point('pointerleave',{pointerType,isTrusted:false});assert(r.down(),'synthetic matching leave does not invalidate');
    r.point('pointerleave',{pointerType});
   }
   assert.equal(r.down(),null);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);
   begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).original.mode,'nonzero')
  }finally{r.close()}
 }
});

test('exact source gate/act and actual custody: synchronous native context or identity loss on every prewrite storage read blocks durable writes',()=>{
 const liveSource=section(' function liveWriteGraphics(){',' const auth=createCustody'),gateSource=section(' function parkGraphics(){',' function say(s)');
 const factory=new Function('codec','createCustody','trustedAt',`
 let terminal=false,sourceOK=true,graphicsPaused=false,held=true,loss=false,reads=0,writes=0,writeReadIndex=null,raw=null,flipRead=null,flipMode='loss',flipWrite=false,parks=0,refreshes=0,withdrawals=0;
 const document={},canvas={isConnected:true,ownerDocument:document},context={canvas,isContextLost:()=>loss},renderer={domElement:canvas,getContext:()=>context};
 const trigger=()=>{if(flipMode==='loss')loss=true;else if(flipMode==='identity')renderer.getContext=()=>({canvas});else if(flipMode==='lease')held=false};
 const storage={getItem(){reads++;if(reads===flipRead)trigger();return raw},setItem(k,v){writes++;writeReadIndex=reads;raw=v;if(flipWrite)trigger()}};
 let pending=null;const hide=()=>parks++,refresh=()=>refreshes++,say=()=>{},retireGesture=()=>{};
 ${liveSource}
 const auth=createCustody({storage,holds:()=>held&&!terminal,writeGate:liveWriteGraphics,onWithdraw(){terminal=true;withdrawals++}});
 const fail=(s)=>auth.withdraw(s);
 ${gateSource}
 ${actualAct}
 auth.bind(codec,auth.begin());
 return {auth,act,before:()=>auth.current(),arm:(n,mode='loss')=>{flipRead=reads+n;flipMode=mode},armWrite:()=>{flipWrite=true},stats:()=>({reads,writes,writeReadIndex,raw,loss,terminal,graphicsPaused,parks,refreshes,withdrawals})}
 `);
 const make=()=>factory(codec,createCustody,trustedAt);
 const baseline=make(),token=baseline.before(),initialReads=baseline.stats().reads;baseline.act('radius',3,token);const healthy=baseline.stats();assert.equal(healthy.writes,1);assert.equal(healthy.refreshes,1);
 const n=healthy.writeReadIndex-initialReads;assert(n>=3);
 for(const mode of ['loss','identity','lease'])for(let i=1;i<=n;i++){
  const r=make(),before=r.before();r.arm(i,mode);r.act('radius',3,before);const q=r.stats();assert.equal(q.writes,0,mode+' read '+i);assert.equal(q.raw,null);if(mode==='loss')assert(q.graphicsPaused);if(mode==='identity')assert(q.terminal)
 }
 // Irreversible storage attempt can complete before contemporaneous native
 // loss; never pretend it was rolled back or publish success/read stale data.
 const atWrite=make(),writeToken=atWrite.before();atWrite.armWrite();atWrite.act('radius',3,writeToken);let q=atWrite.stats();assert.equal(q.writes,1);assert.equal(q.refreshes,0);assert.equal(q.reads,q.writeReadIndex);assert(q.terminal);assert.equal(state(q.raw).radius,3);
 const atReadback=make(),readToken=atReadback.before();atReadback.arm(n+1);atReadback.act('radius',3,readToken);q=atReadback.stats();assert.equal(q.writes,1);assert.equal(q.refreshes,0);assert(q.terminal);assert.equal(state(q.raw).radius,3);
});
