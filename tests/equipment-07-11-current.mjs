import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/07-11/chart.mjs';
import {ASSETS,SOLVER,decodeAsset} from '../public/equipment-prototypes/07-11/current/original-model.mjs';
import {buildRig,fixedView,viewAllowed} from '../public/equipment-prototypes/07-11/current/rig.mjs';
import {plate,ROWS,COLS,MAPS,CAPS,IDS} from '../public/equipment-prototypes/07-11/current/plate.mjs';
import {renderPlates,renderMonitor,renderTable} from '../public/equipment-prototypes/07-11/current/charts.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/07-11/current/session.mjs';
import {adaptStaticDocument} from '../scripts/viewer-publication.mjs';
const root=new URL('../public/',import.meta.url),read=p=>fs.readFileSync(new URL(p.slice(1),root)),json=p=>JSON.parse(read(p)),digest=b=>crypto.createHash('sha256').update(b).digest('hex'),inflate=b=>new Uint8Array(zlib.gunzipSync(b));
const identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,example:digest(read('/equipment/07-11/example-chart.json')),interaction:digest(read('/equipment/07-11/xr.json'))};
const codec=createCodec(solver,identity),append=(raw,action,value=null)=>codec.appendRaw(raw,{action,value}),state=raw=>codec.parseRaw(raw).state;
const values={P:[0,7,14,21,28,35,4,11,null,25,32,39,8,15,22,29,36,43,12,19,26,null,40,47],Q:[5,20,35,50,65,80,9,24,39,null,69,84,13,28,43,58,null,88,17,32,47,62,77,92],U:Array(24).fill(null)};
test('independently enumerate all 7560 exact coordinate scope, cap and selected-record states',()=>{
 let n=0;for(const map of MAPS)for(const cap of CAPS)for(const row of ['all',...ROWS])for(const col of [0,...COLS])for(const selected of IDS){
  const p=plate(map,cap,selected,row,col),ids=[],known=[],missing=[];let sum=0,display=0,above=0;
  for(let i=0;i<24;i++){const r='ABCD'[Math.floor(i/6)],c=i%6+1,id=r+c,v=values[map][i],member=(row==='all'||row===r)&&(col===0||col===c);assert.deepEqual(p.records[i],{id,row:r,column:c,source:v,display:v===null?null:Math.min(v,cap),above:v!==null&&v>cap,member});if(!member)continue;ids.push(id);if(v===null){missing.push(id);continue}known.push(id);sum+=v;display+=Math.min(v,cap);above+=Number(v>cap)}
  assert.deepEqual(p.memberIds,ids);assert.deepEqual(p.knownIds,known);assert.deepEqual(p.unknownIds,missing);assert.equal(p.count,ids.length);assert.equal(p.known,known.length);assert.equal(p.missing,missing.length);assert.equal(p.sourceSum,known.length?sum:null);assert.equal(p.displaySum,known.length?display:null);assert.equal(p.above,above);assert.deepEqual(p.sourceMean,known.length?{numerator:sum,denominator:known.length}:null);assert.equal(p.selected.id,selected);n++
 }assert.equal(n,7560)
});
test('zero not missing; absent and excluded coordinate no false sum or mean',()=>{const z=plate('P',50,'A1','A',1),m=plate('P',50,'B3','B',3);assert.deepEqual(z.sourceMean,{numerator:0,denominator:1});assert.equal(z.sourceSum,0);assert.equal(m.sourceSum,null);assert.equal(m.selected.source,null);assert.equal(m.known,0);assert.equal(m.missing,1);assert.equal(plate('U',25,'A1','all',0).missing,24)});
test('original source preserved and independent coordinate controls stay orthogonal',()=>{let q=append(null,'read','B');assert.deepEqual(codec.report(state(null)).original,json('/equipment/07-11/example-chart.json'));assert.deepEqual(codec.report(state(q)).original.authoredAu,[18,70,50,55]);assert.equal(codec.report(state(q)).original.meanAuthoredAu,48.25);assert.equal(codec.report(state(q)).original.aboveDisplayCount,2);
 const old=state(q).chart;for(const [a,v]of [['map','Q'],['cap',25],['row','C'],['col',4],['point','C4']])q=append(q,a,v);assert.deepEqual(state(q).chart,old);const p=codec.report(state(q)).plate;assert.equal(p.selected.source,58);assert.equal(p.selected.display,25);assert.deepEqual(p.sourceMean,{numerator:58,denominator:1});q=append(q,'read','U');assert.equal(codec.report(state(q)).original.authoredAu,null);assert.equal(codec.report(state(q)).original.meanAuthoredAu,null);assert.deepEqual(codec.report(state(q)).plate,p)});
test('strict canonical typed actions, journal replay and sealed limit',()=>{let r=append(null,'map','Q');for(const q of [r+' ',r.replace(identity.model,'f'.repeat(64)),r.replace('"map":"Q"','"map":"P"')])assert.throws(()=>codec.parseRaw(q));
 for(const [a,v]of [['instrument',null],['read','D'],['map','X'],['cap',12],['row','X'],['col',7],['col','1'],['point','A0'],['seal',1]])assert.throws(()=>append(r,a,v));r=null;for(let i=0;i<LIMIT-1;i++)r=append(r,'read','B');assert.throws(()=>append(r,'reset'));r=append(r,'seal');assert(state(r).sealed);assert.throws(()=>append(r,'reset'))});
test('canonical UTF8 and lossless malformed forensic code units',()=>{const r=append(null,'read','B'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);assert.throws(()=>canonicalUTF8(Uint8Array.from([239,187,191,...b])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xed,0xa0,0x80])));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('exclusive custody stale consent, storage denial, peer ABA and exact corrupt forensic',()=>{const x=custody(),t=x.c.current();x.lease(false);assert(!x.c.apply({action:'read',value:'B'},t).ok);x.lease(true);assert(x.c.apply({action:'read',value:'B'},t).ok);assert.equal(x.writes(),1);assert(!x.c.replace(append(null,'map','Q'),t).ok);x.drift(null);assert(!x.c.current().known);
 const a=custody();a.c.relevant({trusted:false,area:'local',key:KEY});a.c.relevant({trusted:true,area:'session',key:KEY});assert(a.c.current().known);a.drift(append(null,'map','Q'));a.drift(null);a.c.relevant({trusted:true,area:'local',key:KEY});assert(!a.c.current().known);
 const c=custody('invalid\ud800'),z=c.c.current();assert(!z.valid);assert(!c.c.replace(codec.blankRaw(),z,{repair:true,forensic:'invalid'}).ok);assert(c.c.replace(codec.blankRaw(),z,{repair:true,forensic:z.raw}).ok);assert.equal(c.writes(),1);
 const d=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert(!d.begin().known)});
test('checked storage write outcome, readback and live graphics denial fail closed',()=>{let raw=null,ok=true,writes=0;const c=createCustody({storage:{getItem(){return raw},setItem(k,v){writes++;raw=v;ok=false}},holds:()=>true,writeGate:()=>ok});c.bind(codec,c.begin());assert(!c.apply({action:'read',value:'B'},c.current()).ok);assert.equal(writes,1);assert(!c.current().known)});
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);assert.equal(d.draws,42);assert.equal(d.triangles,4703);assert.equal(h.draws,10);assert.equal(h.triangles,7276);return buildRig(T,d,h,new T.Texture(),()=>new T.Texture())}
test('original exact metric geometry, six detached direct source key surfaces, historical passive, fictional 24 source IDs',async()=>{const r=await actualRig();assert.equal(r.direct.tags.size,43);assert.equal(r.historical.tags.size,10);assert.equal([...r.direct.tags.values()].filter(t=>t.source&&t.action).length,6);assert.deepEqual([...r.historical.tags.values()].filter(t=>t.action),[]);
 const a=r.direct.meshes.filter(x=>r.direct.tags.get(x).source).map(x=>x.matrixWorld.elements.slice());r.refresh(codec.report(state(append(null,'map','Q'))));assert.deepEqual(r.direct.meshes.filter(x=>r.direct.tags.get(x).source).map(x=>x.matrixWorld.elements.slice()),a);
 for(const [i,x]of [.273,.365,.457].entries()){const ray=new T.Raycaster(new T.Vector3(x,.141,1),new T.Vector3(0,0,-1));const hit=r.nearest(ray);assert.equal(hit?.action,'read');assert.equal(hit.value,['A','B','U'][i]);assert(hit.source)}
 r.selectAsset('teaching');for(const [i,c]of r.cells.entries()){assert.equal(c.id,IDS[i]);const p=c.pad.position;const hit=r.nearest(new T.Raycaster(new T.Vector3(p.x,2,p.z),new T.Vector3(0,-1,0)));assert.equal(hit?.action,'point');assert.equal(hit.value,c.id);assert(hit.authored&&!hit.source)}assert.equal(r.cells.length,24);
 r.selectAsset('history');assert.equal(r.root.children.filter(x=>x.visible).length,1);assert(!viewAllowed('history','monitor'));assert(!viewAllowed('teaching','front'));assert.throws(()=>fixedView('history','monitor'));const bad=read(ASSETS.direct.path);bad[0]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate))});
test('linked native-style SVG record and summary plate exact integer source labels, real zero and missing distinct',()=>{const doc={createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');return{tag,attrs:{},setAttribute(k,v){this.attrs[k]=v}}}},newSvg=()=>({ownerDocument:doc,children:[],replaceChildren(){this.children=[]},appendChild(e){this.children.push(e)}});const a=newSvg(),b=newSvg(),c=newSvg();renderPlates({projection:a,network:b,trace:c},codec.report(state(null)));assert.equal(b.children.filter(x=>x.attrs['data-cell']).length,24);assert(b.children.some(x=>x.textContent==='0'&&x.attrs.class==='cell-label'));assert(b.children.some(x=>x.textContent==='—'));assert.equal(b.children.filter(x=>x.attrs.class==='unknown-cell').length,2);assert.equal(c.children.filter(x=>x.attrs.class==='unknown-cell').length,4)});
test('actual static publisher preserves station-owned background flag and exact two theme matte branches',()=>{const raw=read('/equipment-prototypes/07-11/current/index.html').toString(),result=adaptStaticDocument(raw,'equipment-prototypes/07-11/current/index.html').code;assert(result.includes('data-bts-preserve-backdrop'));const s=read('/equipment-prototypes/07-11/current/app.mjs').toString();assert(s.includes('scene.userData.preserveBackdrop=true'));assert(s.includes("document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce'"));assert(s.includes('renderer.setClearColor(matte(),1)'));const html=raw.match(/id="sp0711-[^"]+"/g);assert.equal(html.length,new Set(html).size);for(const id of ['model','host','status','records','raster','tile','trace','read','map','cap','row','col','point','consent','file'])assert(raw.includes('id="sp0711-'+id+'"'));assert(read('/equipment-prototypes/07-11/current/station.css').toString().includes('#sp0711-model[data-bts-preserve-backdrop]'))});

// Deterministic modeled native-event fields; no real browser or OS focus claim.
// Extract the exact application listener-registration and act bodies rather
// than duplicating its selection logic; exercise actual pinned r182 and GLBs.
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/07-11/current/pointer.mjs';
const app=read('/equipment-prototypes/07-11/current/app.mjs').toString('utf8');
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
 const camera=new T.OrthographicCamera(-.09,.09,.09,-.09,.0001,20),f=fixedView('direct','monitor');camera.position.set(.365,.141,.85);
 const pointerTypes=['mouse','pen','touch'];let down=null,viewEpoch=0,asset='direct',view='monitor',retireLayout,retireDeparture,feature='',pending=null,terminal=false,lostObserved=false,graphicsPaused=false,graphicsEpoch=0;
 let loss=false;const context={canvas,isContextLost:()=>loss};const storage={},session={},auth=custody.c;const gate=(a=null,w=false)=>{const current=auth.current();return !terminal&&!graphicsPaused&&current.known&&current.valid&&(!w||current.authority)&&(!a||auth.same(a,w))?current:null};
 const trusted=(e,target,w=false)=>trustedAt(e,target)&&e.target===target?gate(null,w):null;const readyViewport=()=>true;
 const fail=()=>{terminal=true;retireGesture();retireDeparture?.();auth.withdraw('Modeled departure')},parkGraphics=()=>{graphicsPaused=true;retireGesture()},checkContext=()=>!loss&&!graphicsPaused&&!terminal,refresh=()=>{},say=()=>{},setSelection=()=>{},$=()=>({}),draw=()=>{};let appliedPalette=null;
 ${actualRetire}${actualAct}${bindings}
 const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);orbit.target.set(keyX,.141,.189);orbit.update();orbit.addEventListener('change',orbitChanged);camera.updateMatrixWorld(true);
 const dispose=bindNativeOrbitPointers(orbit,canvas,retireUnheld);
 const emit=(owner,type,e,cap)=>{e.currentTarget=owner;for(const l of [...(listeners.get(owner.id+':'+type)||[])]){if(l.capture===cap&&!e.stopped)l.f(e)}};
 const event=(type,target,fields)=>({type,isTrusted:true,target,button:0,buttons:1,isPrimary:true,pointerId:7,pointerType:'mouse',clientX:350,clientY:350,pageX:350,pageY:350,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...fields});
 const dispatch=(owner,type,fields={})=>{const e=event(type,fields.target??owner,fields);emit(owner,type,e,true);emit(owner,type,e,false);return e};
 const point=(type,fields={})=>{const e=event(type,canvas,fields);emit(document,type,e,true);emit(canvas,type,e,true);emit(canvas,type,e,false);emit(document,type,e,false);return e};
 return {window,document,canvas,child,dispatch,point,down:()=>down,writes:custody.writes,raw:custody.raw,orbit,camera,loss:v=>{loss=v},visibility:s=>{document.visibilityState=s;document.hidden=s==='hidden'},close:()=>{retireDeparture();retireLayout();dispose();guard()},terminal:()=>terminal,graphicsPaused:()=>graphicsPaused,forceDepartureCleanup:()=>retireDeparture()};
`);
function model(rig,keyX=.365){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody(),keyX)}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert(['PICK_B','TAG_PICK_B'].includes(r.down()?.hit.originalName));assert([39,42].includes(r.down()?.hit.nodeIndex));assert.equal(r.down()?.hit.action,'read');assert.equal(r.down()?.hit.value,'B');assert.equal(r.orbit._pointers.length,1)}
function release(r,pointerType='mouse'){r.point('pointerup',{pointerType,buttons:0});assert.equal(r.orbit._pointers.length,0)}
test('exact app source callback + pinned r182: trusted own Window blur retires mouse, pen and touch before same projection release',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);const projection=r.camera.matrixWorld.elements.slice();r.dispatch(r.window,'blur');assert.equal(r.down(),null);assert.deepEqual(r.camera.matrixWorld.elements,projection);assert.equal(r.writes(),0);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).chart.tag,'B')}finally{r.close()}}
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
import {MAX_BYTES} from '../public/equipment-prototypes/07-11/current/session.mjs';
const newFileHarness=()=>createFileHarness(codec,trustedAt,canonicalUTF8,MAX_BYTES,custody());
const fileBytes=(raw)=>new TextEncoder().encode(raw);
function selected(h,bytes,hold=false){
 let resolve;const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const f={size:bytes.length,arrayBuffer:()=>hold?new Promise(r=>{resolve=r}):Promise.resolve(data)};
 h.file.files=[f];return {f,release:()=>resolve(data)}
}
async function choose(h,bytes){h.dispatch(h.file,'click');selected(h,bytes);h.dispatch(h.file,'input');await h.dispatch(h.file,'change')}
test('exact actual source native chooser confirmation, cancellation and synthetic input inert (modeled)',async()=>{
 const record=append(null,'cap',75),h=newFileHarness();
 h.dispatch(h.file,'click',{isTrusted:false});selected(h,fileBytes(record));h.dispatch(h.file,'input');await h.dispatch(h.file,'change');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('affirm'),'click',{isTrusted:false});assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('cancel'),'click');assert(!h.dialog.open&&!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.dialog,'cancel');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.$('affirm'),'click');assert(!h.dialog.open);assert.equal(h.writes(),1);assert.equal(h.raw(),record);
 await choose(h,fileBytes(record));assert(!h.pending());assert.equal(h.writes(),1);assert.match(h.status(),/Identical/)
});
test('exact app chooser bytes reject BOM/malformed/noncanonical and stale file epochs/drift',async()=>{
 const record=append(null,'map','Q');for(const bytes of [Uint8Array.from([239,187,191,...fileBytes(record)]),Uint8Array.from([0xed,0xa0,0x80]),fileBytes(record+' '),fileBytes('{}')]){const h=newFileHarness();await choose(h,bytes);assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0)}
 for(const mode of ['cancel','replacement','drift','lease']){
  const h=newFileHarness();h.dispatch(h.file,'click');const f=selected(h,fileBytes(record),true);h.dispatch(h.file,'input');const wait=h.dispatch(h.file,'change');
  if(mode==='cancel')h.dispatch(h.file,'cancel');
  if(mode==='replacement'){h.dispatch(h.file,'click');selected(h,fileBytes(append(null,'cap',75)))}
  if(mode==='drift')h.drift('peer');if(mode==='lease')h.lease(false);
  f.release();await wait;assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0);
 }
 const h=newFileHarness();await choose(h,fileBytes(record));h.drift('peer');h.dispatch(h.$('affirm'),'click');assert.equal(h.writes(),0);assert.equal(h.raw(),'peer')
});
test('exact app source handler synthetic and foreign release do not grant action',async()=>{
 const r=model(await actualRig());try{r.point('pointerdown',{isTrusted:false});r.point('pointerup',{isTrusted:false,buttons:0});assert.equal(r.writes(),0);assert.equal(r.down(),null);begin(r);r.point('pointerup',{pointerId:99,buttons:0});assert(r.down());assert.equal(r.writes(),0);release(r);assert.equal(r.writes(),1)}finally{r.close()}
});
import {metricViewport} from '../public/equipment-prototypes/07-11/current/pointer.mjs';
test('fractional source CSS projection and native integer renderer sizing are separate',()=>{
 const host={clientWidth:826,clientHeight:648,getBoundingClientRect:()=>({width:825.578125,height:648})},canvas={hidden:true,clientWidth:0,clientHeight:0,getBoundingClientRect:()=>({width:0,height:0})};
 assert.deepEqual(metricViewport(host,canvas),{width:825.578125,height:648,clientWidth:826,clientHeight:648,aspect:825.578125/648});
 canvas.hidden=false;assert.equal(metricViewport(host,canvas),null);Object.assign(canvas,{clientWidth:826,clientHeight:648,getBoundingClientRect:host.getBoundingClientRect});assert.deepEqual(metricViewport(host,canvas),metricViewport(host,{hidden:true}));
 assert.match(app,/renderer\.setSize\(b\.clientWidth,b\.clientHeight,false\)/);assert.match(app,/resize\(\);theme\(\)/);assert.match(app,/const aspect=b\.aspect/);assert(!app.includes('Math.floor(b.width)'));
});


test('actual pinned r182 station binding blocks synthetic wheel while trusted wheel retains camera zoom',async()=>{const r=model(await actualRig());try{const before=r.camera.projectionMatrix.elements.slice();r.dispatch(r.canvas,'wheel',{isTrusted:false,deltaY:120,deltaMode:0,ctrlKey:false});assert.deepEqual(r.camera.projectionMatrix.elements,before);r.dispatch(r.canvas,'wheel',{isTrusted:true,deltaY:120,deltaMode:0,ctrlKey:false});assert.notDeepEqual(r.camera.projectionMatrix.elements,before);assert.equal(r.writes(),0)}finally{r.close()}});
test('detached monitor draws exact light and dark source plate palettes rather than publisher-mandated surface',()=>{const calls=[],g={fillStyle:'',strokeStyle:'',font:'',textAlign:'',fillRect(){calls.push(this.fillStyle)},fillText(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};const c={width:660,height:450,getContext:()=>g};renderMonitor(c,codec.report(state(null)),false);assert.equal(calls[0],'#e8dfce');calls.length=0;renderMonitor(c,codec.report(state(null)),true);assert.equal(calls[0],'#302f2d')});
test('actual generated source pre-render boot verifies exact original bytes before binding, no storage writes',async()=>{const as=app.indexOf('const SOURCES='),ae=app.indexOf('\nimport {ASSETS,VIEWS',as),sources=new Function('ORIGINAL','SOLVER',app.slice(as,ae)+';return SOURCES')(ASSETS,SOLVER);assert.deepEqual(Object.keys(sources),['model','history','solver','example','interaction']);const boot=section('  const b={};','  context=canvas.getContext');const raw=new Function('return async function(SOURCES,verifiedBytes,bootCurrent,URL,Blob,createCodec,decodeAsset,buildRig,T,auth,initial,document,crypto,rig,capture,markerCanvas){let codec,monitorCanvas,monitorTexture;'+boot+';capture({codec,rig,monitorTexture});}')();const holder=custody(),verified=[];let bound;const g={fillRect(){},strokeRect(){},fillText(s){assert(IDS.includes(s))}};await raw(sources,async(path,bytes,sha)=>{const b=read(path);assert.equal(b.length,bytes);assert.equal(digest(b),sha);verified.push(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)},()=>true,{createObjectURL:()=>new URL('../public/equipment/07-11/chart.mjs',import.meta.url).href,revokeObjectURL(){}},Blob,createCodec,decodeAsset,buildRig,T,{bind(c,t){bound=c;assert.equal(t.raw,null)}},holder.c.current(),{createElement(tag){assert.equal(tag,'canvas');return{getContext:()=>g}},fonts:{async load(x){assert.equal(x,'32px BTS Gothic')}}},globalThis.crypto,null,q=>{assert.equal(q.codec,bound);assert.equal(q.rig.direct.tags.size,43);assert.equal(q.rig.historical.tags.size,10);assert(q.monitorTexture.isCanvasTexture);assert.equal(q.rig.root.visible,false)},(doc,id)=>{assert(doc&&IDS.includes(id));return{getContext:()=>g}});assert.equal(verified.length,5);assert.equal(holder.writes(),0)});
test('all source DOM lookup IDs exist and startup layout callback is in the outer lexical scope',()=>{const html=read('/equipment-prototypes/07-11/current/index.html').toString(),ids=[...html.matchAll(/id="sp0711-([^"]+)"/g)].map(m=>m[1]);for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert(ids.includes(m[1]),m[1]);assert(app.indexOf('const layoutChanged=')<app.indexOf(' try{\n  const b={};'));assert(app.includes('resize();theme();'));assert(app.includes('installOuterRender(renderer,admitRender'));assert(app.includes("canvas.addEventListener('webglcontextrestored'")&&app.indexOf("canvas.addEventListener('webglcontextrestored'")<app.indexOf('Reflect.construct(T.WebGLRenderer'))});
