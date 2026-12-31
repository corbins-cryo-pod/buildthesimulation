import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/06-11/solver.mjs';
import {ASSETS,SOLVER,decodeAsset} from '../public/equipment-prototypes/06-11/current/original-model.mjs';
import {buildRig,fixedView,ASSETS as VASSETS,VIEWS} from '../public/equipment-prototypes/06-11/current/rig.mjs';
import {compare,transient,topology,MODES,CAPACITIES,STEPS} from '../public/equipment-prototypes/06-11/current/thermal.mjs';
import {cellColor,renderPlates} from '../public/equipment-prototypes/06-11/current/charts.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/06-11/current/session.mjs';
const root=new URL('../public/',import.meta.url),read=p=>fs.readFileSync(new URL(p.slice(1),root)),json=p=>JSON.parse(read(p)),digest=b=>crypto.createHash('sha256').update(b).digest('hex'),inflate=b=>new Uint8Array(zlib.gunzipSync(b));
const drawing=json('/equipment/06-11/exhibit.json'),example=json('/equipment/06-11/example-projection.json'),identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,drawing:digest(read('/equipment/06-11/exhibit.json')),example:digest(read('/equipment/06-11/example-projection.json')),interaction:digest(read('/equipment/06-11/interaction.json'))};
const codec=createCodec(solver,drawing,example,identity),append=(raw,action,value=null)=>codec.appendRaw(raw,{action,value}),state=raw=>codec.parseRaw(raw).state;
const nearly=(a,b,t=1e-12)=>assert(Math.abs(a-b)<=t,[a,b].join(' != '));
const neighbors=[[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4,6],[5]];
// Independent matrix update derived by each node separately, not by the producer edge loop.
for(const mode of MODES)for(const C of CAPACITIES)test('normalized conservative matrix '+mode+' C='+C,()=>{
 const a=transient(mode,C,STEPS),cap=[1,1,1,1,1,1,C],w=mode==='weak'?1/16:1/8;
 assert.equal(a.trace.length,STEPS+1);assert.deepEqual(a.trace[0].values,Array(7).fill(0));let x=Array(7).fill(0),input=0;
 for(let n=1;n<=STEPS;n++){
  const q=neighbors.map((ns,i)=>ns.reduce((s,j)=>s+(i===6||j===6?1/8:w)*(x[j]-x[i]),0)+(i===0||i===3?(1-x[i])/8:0));
  for(const [i,ns]of neighbors.entries())assert(ns.reduce((s,j)=>s+(i===6||j===6?1/8:w),0)+(i===0||i===3?1/8:0)<=cap[i]);
  input+=(2-x[0]-x[3])/8;const y=x.map((v,i)=>v+q[i]/cap[i]),t=a.trace[n];
  t.values.forEach((v,i)=>{nearly(v,y[i]);assert(v>=x[i]-1e-14&&v>=0&&v<=1)});
  nearly(t.energy,t.values.reduce((s,v,i)=>s+v*cap[i],0));nearly(t.injected,input);nearly(t.residual,0);nearly(t.zoneMean,t.values.slice(0,6).reduce((s,v)=>s+v,0)/6);assert.equal(t.specimen,t.values[6]);assert.equal(t.zoneSpread,Math.max(...t.values.slice(0,6))-Math.min(...t.values.slice(0,6)));x=y;
  assert.deepEqual(transient(mode,C,n).current,t);
 }
});
test('same normalized source and graph, independent capacities and modes',()=>{
 const a=topology('weak',1),b=topology('strong',4);assert.deepEqual(a.reservoirLinks,b.reservoirLinks);assert.equal(a.source,b.source);assert.equal(a.links.length,8);assert.equal(a.links[7].g,b.links[7].g);
 for(let n=0;n<=STEPS;n++){const l=compare(1,n),h=compare(4,n);assert.equal(l.physicalClaim,false);assert.equal(l.step,n);assert.equal(h.step,n);for(const [i,m]of l.comparison.entries())assert(m.current.specimen>=h.comparison[i].current.specimen)}
 for(const bad of [-1,33,1.1,NaN,'1',null])assert.throws(()=>compare(1,bad));assert.throws(()=>compare(2,1));assert.throws(()=>transient('fan-speed',1,1));
});
test('original card projections exactly preserved; independent normalized changes do not change them',()=>{
 let raw=null;assert.deepEqual(codec.report(state(raw)).original.cards.map(x=>x.displaySizeMm),[[40,30],[40,30]]);
 raw=append(raw,'next');assert.deepEqual(codec.report(state(raw)).original,example);
 const before=codec.report(state(raw)).thermal;raw=append(raw,'capacity',4);raw=append(raw,'step',0);assert.deepEqual(codec.report(state(raw)).original,example);
 assert.notDeepEqual(codec.report(state(raw)).thermal,before);raw=append(raw,'advance');assert.equal(state(raw).step,1);raw=append(raw,'rewind');assert.equal(state(raw).step,0);assert.throws(()=>append(raw,'rewind'));
 const t=codec.report(state(raw)).thermal;raw=append(raw,'reset');assert.equal(state(raw).view,0);assert.deepEqual(codec.report(state(raw)).thermal,t);raw=append(raw,'step',32);assert.throws(()=>append(raw,'advance'));
});
test('exact journal replay source binding, typed refusal and seal',()=>{
 let r=append(null,'capacity',4);assert.equal(state(r).capacity,4);
 assert.throws(()=>codec.parseRaw(r+' '));assert.throws(()=>codec.parseRaw(r.replace(identity.model,'f'.repeat(64))));assert.throws(()=>codec.parseRaw(r.replace('"capacity":4','"capacity":1')));
 for(const [a,v]of [['cabinet',null],['temperature',200],['step',33],['capacity','4'],['next',1],['advance',4]])assert.throws(()=>append(r,a,v));
 r=null;for(let i=0;i<LIMIT-1;i++)r=append(r,'next');assert.throws(()=>append(r,'next'));r=append(r,'seal');assert.equal(state(r).sequence,LIMIT);assert.equal(state(r).sealed,true);assert.throws(()=>append(r,'reset'));
});
test('canonical BOM-free native bytes and exact malformed forensic units',()=>{const r=append(null,'next'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);assert.throws(()=>canonicalUTF8(Uint8Array.from([239,187,191,...b])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xc0,0x81])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xed,0xa0,0x80])));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('single writer, stale consent and peer drift',()=>{const x=custody(),t=x.c.current();x.lease(false);assert.equal(x.c.apply({action:'next',value:null},t).ok,false);assert.equal(x.writes(),0);x.lease(true);assert(x.c.apply({action:'next',value:null},t).ok);assert.equal(x.writes(),1);assert.equal(x.c.replace(append(null,'capacity',4),t).ok,false);x.drift(null);assert.equal(x.c.current().known,false);assert.equal(x.writes(),1)});
test('trusted storage ABA even when exact raw restored',()=>{const x=custody(),t=x.c.current();x.drift(append(null,'capacity',4));x.drift(null);x.c.relevant({trusted:true,area:'local',key:KEY});assert.equal(x.c.current().known,false);assert.equal(x.c.apply({action:'next',value:null},t).ok,false);assert.equal(x.writes(),0)});
test('untrusted and session events do not mutate',()=>{const x=custody();x.c.relevant({trusted:false,area:'local',key:KEY});x.c.relevant({trusted:true,area:'session',key:KEY});x.c.relevant({trusted:true,area:'local',key:'unrelated'});assert(x.c.current().known);assert.equal(x.writes(),0)});
test('corrupt storage requires exact forensic receipt',()=>{const x=custody('invalid\ud800'),t=x.c.current();assert.equal(t.valid,false);assert.equal(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:'invalid'}).ok,false);assert.equal(x.writes(),0);assert(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:t.raw}).ok);assert.equal(x.writes(),1)});
test('storage denial is not empty journal',()=>{const c=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(c.begin().known,false);assert.equal(c.current().valid,false)});
test('readback failure and denied write cannot invent or expose a record',()=>{
 let raw=null,readable=true,writes=0;
 const x=createCustody({storage:{getItem(){if(!readable)throw Error('denial');return raw},setItem(){writes++;readable=false}},holds:()=>true});x.bind(codec,x.begin());assert.equal(x.apply({action:'next',value:null},x.current()).ok,false);assert.equal(writes,1);assert(!x.current().known);
 const y=createCustody({storage:{getItem:()=>null,setItem(){throw Error('quota')}},holds:()=>true});y.bind(codec,y.begin());assert.equal(y.apply({action:'next',value:null},y.current()).ok,false);assert.equal(y.current().raw,null);assert(y.current().valid)
});
test('source exact bytes, native-scale direct and historical geometry, real ray ownership',async()=>{
 for(const [p,n,h]of [['/equipment/06-11/exhibit.json',508,identity.drawing],['/equipment/06-11/example-projection.json',825,identity.example],['/equipment/06-11/interaction.json',650,identity.interaction],[SOLVER.path,SOLVER.bytes,SOLVER.sha256]]){const b=read(p);assert.equal(b.length,n);assert.equal(digest(b),h)}
 const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);
 assert.deepEqual([d.nodes.length,d.draws,d.triangles],[22,18,4859]);assert.deepEqual([h.nodes.length,h.draws,h.triangles],[51,51,25960]);assert.deepEqual(h.rigidOffset,[0,0,0]);
 const r=buildRig(T,d,h,[]);assert.equal(r.direct.tags.size,18);assert.equal(r.historical.tags.size,51);assert.equal([...r.direct.tags.values()].filter(x=>x.action!==null).length,1);assert([...r.historical.tags.values()].every(x=>x.action===null));
 assert(r.cabinet.size.every((v,i)=>Math.abs(v-[.657,.870,.692][i])<1e-7));assert(r.stand.max[0]<r.cabinet.min[0]);for(const k of ['min','max'])assert(r.sourceBounds.history[k].every((v,i)=>Math.abs(v-r.cabinet[k][i])<1e-7));
 const hit=(x,y)=>r.nearest(new T.Raycaster(new T.Vector3(x,y,2),new T.Vector3(0,0,-1)));
 const direct=hit(-.64,.529);assert.equal(direct.action,'next');assert.equal(direct.originalName,'detached_projection_panel');assert.equal(direct.nodeIndex,1);assert.equal(hit(.33,.45).action,null);
 r.selectAsset('history');assert.equal(hit(-.64,.529),null);assert(hit(.33,.45)&&hit(.33,.45).action===null);r.root.visible=false;assert.equal(hit(.33,.45),null);
 for(const v of VIEWS){assert(fixedView('direct',v));if(v!=='detached')assert.deepEqual(fixedView('history',v),fixedView('direct',v))}
 assert.throws(()=>fixedView('history','detached'));assert.throws(()=>fixedView('fake','whole'));
 const bad=Uint8Array.from(read(ASSETS.direct.path));bad[100]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate));
});
test('SVG plates derived from the current exact report with stable same axes and contrast',()=>{
 const doc={createElementNS(ns,tag){assert.equal(ns,'http://www.w3.org/2000/svg');return {tag,attrs:{},setAttribute(k,v){this.attrs[k]=v}}}};
 const plate=()=>({ownerDocument:doc,children:[],replaceChildren(){this.children=[]},appendChild(e){this.children.push(e)}});
 for(const dark of [false,true])for(let n=0;n<=100;n++){
  const {bg,fg}=cellColor(n/100,dark),v=bg.match(/\d+/g).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);const l=.2126*v[0]+.7152*v[1]+.0722*v[2];assert((fg==='#000'?(l+.05)/.05:1.05/(l+.05))>=4.5)
 }
 for(const raw of [null,append(append(null,'next'),'step',32),append(null,'step',0)]){
  const r=codec.report(state(raw)),projection=plate(),network=plate(),trace=plate();renderPlates({projection,network,trace},r,true);
  const cards=projection.children.filter(x=>x.tag==='rect');assert.deepEqual(cards.map(x=>Number(x.attrs.width)),r.original.cards.map(x=>x.displaySizeMm[0]*4.5));
  const cells=network.children.filter(x=>x.tag==='rect');assert.equal(cells.length,14);
  const texts=network.children.filter(x=>x.attrs.class==='cell-label');assert.equal(texts.length,28);
  assert.deepEqual(texts.filter((_,i)=>i%2).map(x=>x.textContent),r.thermal.comparison.flatMap(m=>m.current.values.map(q=>q.toFixed(3))));
  const paths=trace.children.filter(x=>x.tag==='path');assert.equal(paths.length,4);
  for(const x of paths)assert.equal(x.attrs.d.split('L ').length,r.thermal.step+1);
 }
});

// Deterministic modeled native-event fields; no real browser or OS focus claim.
// Extract the exact application listener-registration and act bodies rather
// than duplicating its selection logic; exercise actual pinned r182 and GLBs.
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/06-11/current/pointer.mjs';
const app=read('/equipment-prototypes/06-11/current/app.mjs').toString('utf8');
const section=(begin,end)=>{const a=app.indexOf(begin),b=app.indexOf(end,a);assert(a>=0&&b>a);return app.slice(a,b)};
const bindings=section(' retireDeparture=bindGestureDeparture',' function show()')+section(' const rectArray', " hide('Verifying");
const actualAct=section(' function act(action,value,a)',' function download');
const actualRetire=section(' function retireGesture()',' function clearSelection()');
const makeModeled=new Function('T','OrbitControls','rig','fixedView','trustedAt','pointerCanvasPoint','guardCanvasPointers','bindNativeOrbitPointers','bindGestureDeparture','sourceStorageEvent','nativeLoss','custody',`
 const listeners=new Map(),capture=o=>o===true||o?.capture===true;
 const evtarget=id=>({id,addEventListener(type,f,o){const key=id+':'+type,a=listeners.get(key)||[];if(!a.some(x=>x.f===f&&x.capture===capture(o)))listeners.set(key,[...a,{f,capture:capture(o)}])},removeEventListener(type,f,o){const key=id+':'+type;listeners.set(key,(listeners.get(key)||[]).filter(x=>x.f!==f||x.capture!==capture(o)))}});
 const document=evtarget('document'),window=evtarget('window');window.document=document;document.defaultView=window;document.visibilityState='visible';document.hidden=false;
 const captured=new Set(),canvas=Object.assign(evtarget('canvas'),{ownerDocument:document,isConnected:true,width:700,height:700,clientWidth:700,clientHeight:700,style:{},getRootNode:()=>document,
 getBoundingClientRect:()=>({left:0,top:0,right:700,bottom:700,width:700,height:700}),setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)});
 document.elementFromPoint=()=>canvas;const child={ownerDocument:document};
 const camera=new T.OrthographicCamera(-.35,.35,.35,-.35,.0001,20),f=fixedView('direct','detached');camera.position.fromArray(f.eye);
 const pointerTypes=['mouse','pen','touch'];let down=null,viewEpoch=0,asset='direct',view='detached',retireLayout,retireDeparture,feature='',pending=null,terminal=false,lostObserved=false;
 let loss=false;const context={canvas,isContextLost:()=>loss};const storage={},session={},auth=custody.c;const gate=(a=null,w=false)=>{const current=auth.current();return !terminal&&current.known&&current.valid&&(!w||current.authority)&&(!a||auth.same(a,w))?current:null};
 const trusted=(e,target,w=false)=>trustedAt(e,target)&&e.target===target?gate(null,w):null;const readyViewport=()=>true;
 const fail=()=>{terminal=true;retireGesture();retireDeparture?.();auth.withdraw('Modeled departure')},refresh=()=>{},say=()=>{},setSelection=()=>{},$=()=>({}),draw=()=>{};
 ${actualRetire}${actualAct}${bindings}
 const guard=guardCanvasPointers(canvas),orbit=new OrbitControls(camera,canvas);orbit.target.fromArray(f.target);orbit.update();orbit.addEventListener('change',orbitChanged);camera.updateMatrixWorld(true);
 const dispose=bindNativeOrbitPointers(orbit,canvas,retireUnheld);
 const emit=(owner,type,e,cap)=>{e.currentTarget=owner;for(const l of [...(listeners.get(owner.id+':'+type)||[])]){if(l.capture===cap&&!e.stopped)l.f(e)}};
 const event=(type,target,fields)=>({type,isTrusted:true,target,button:0,buttons:1,isPrimary:true,pointerId:7,pointerType:'mouse',clientX:350,clientY:350,pageX:350,pageY:350,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...fields});
 const dispatch=(owner,type,fields={})=>{const e=event(type,fields.target??owner,fields);emit(owner,type,e,true);emit(owner,type,e,false);return e};
 const point=(type,fields={})=>{const e=event(type,canvas,fields);emit(document,type,e,true);emit(canvas,type,e,true);emit(canvas,type,e,false);emit(document,type,e,false);return e};
 return {window,document,canvas,child,dispatch,point,down:()=>down,writes:custody.writes,raw:custody.raw,orbit,camera,loss:v=>{loss=v},visibility:s=>{document.visibilityState=s;document.hidden=s==='hidden'},close:()=>{retireDeparture();retireLayout();dispose();guard()},terminal:()=>terminal,forceDepartureCleanup:()=>retireDeparture()};
`);
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);return buildRig(T,d,h,[])}
function model(rig){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody())}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert.equal(r.down()?.hit.originalName,'detached_projection_panel');assert.equal(r.down()?.hit.nodeIndex,1);assert.equal(r.down()?.hit.action,'next');assert.equal(r.orbit._pointers.length,1)}
function release(r,pointerType='mouse'){r.point('pointerup',{pointerType,buttons:0});assert.equal(r.orbit._pointers.length,0)}
test('exact app source callback + pinned r182: trusted own Window blur retires mouse, pen and touch before same projection release',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);const projection=r.camera.matrixWorld.elements.slice();r.dispatch(r.window,'blur');assert.equal(r.down(),null);assert.deepEqual(r.camera.matrixWorld.elements,projection);assert.equal(r.writes(),0);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).view,1)}finally{r.close()}}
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
test('actual app lifecycle callback preserves source journal on trusted pagehide and genuine native context loss (modeled)',async()=>{const rig=await actualRig();for(const kind of ['pagehide','contextloss']){const r=model(rig);try{begin(r);if(kind==='pagehide')r.dispatch(r.window,'pagehide');else{r.dispatch(r.canvas,'webglcontextlost',{isTrusted:false});assert(r.down());r.loss(true);r.dispatch(r.canvas,'webglcontextlost')}assert(r.terminal());assert.equal(r.down(),null);assert.equal(r.writes(),0);assert.equal(r.raw(),null)}finally{r.close()}}});

// Exact actual source chooser callbacks, modeled trusted File and DOM event fields.
const fileSource=section(' function showConsent(',' $(\'report\').addEventListener');
const createFileHarness=new Function('codec','trustedAt','canonicalUTF8','MAX_BYTES','custody',`
 const map=new Map(),target=()=>({handlers:new Map(),disabled:false,addEventListener(k,f){this.handlers.set(k,f)}});
 const file=target(),dialog={...target(),open:false,showModal(){this.open=true},close(){this.open=false}},plaque={},mapOfControls=['cancel','affirm','repair','consent-text'];
 for(const k of mapOfControls)map.set(k,target());const $=id=>map.get(id),allControls=()=>[file,...map.values()],auth=custody.c;
 let pending=null,forensic=null,terminal=false,choice=null,arm=null,fileEpoch=0,status='';
 const gate=(token=null,w=false,valid=true)=>{const a=auth.current();return !terminal&&a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!token||auth.same(token,w))?a:null};
 const trusted=(e,target,w=false,valid=true)=>trustedAt(e,target)&&e.target===target&&!pending?gate(null,w,valid):null,retireGesture=()=>{},refresh=()=>{},say=s=>{status=s};
 ${fileSource}
 const dispatch=(o,type,fields={})=>o.handlers.get(type)?.({type,target:o,currentTarget:o,isTrusted:true,preventDefault(){},...fields});
 return {file,dialog,$,dispatch,pending:()=>pending,writes:custody.writes,raw:custody.raw,drift:custody.drift,lease:custody.lease,status:()=>status}
 `);
import {MAX_BYTES} from '../public/equipment-prototypes/06-11/current/session.mjs';
const newFileHarness=()=>createFileHarness(codec,trustedAt,canonicalUTF8,MAX_BYTES,custody());
const fileBytes=(raw)=>new TextEncoder().encode(raw);
function selected(h,bytes,hold=false){
 let resolve;const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const f={size:bytes.length,arrayBuffer:()=>hold?new Promise(r=>{resolve=r}):Promise.resolve(data)};
 h.file.files=[f];return {f,release:()=>resolve(data)}
}
async function choose(h,bytes){h.dispatch(h.file,'click');selected(h,bytes);h.dispatch(h.file,'input');await h.dispatch(h.file,'change')}
test('exact actual source native chooser confirmation, cancellation and synthetic input inert (modeled)',async()=>{
 const record=append(null,'capacity',4),h=newFileHarness();
 h.dispatch(h.file,'click',{isTrusted:false});selected(h,fileBytes(record));h.dispatch(h.file,'input');await h.dispatch(h.file,'change');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('affirm'),'click',{isTrusted:false});assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('cancel'),'click');assert(!h.dialog.open&&!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.dialog,'cancel');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.$('affirm'),'click');assert(!h.dialog.open);assert.equal(h.writes(),1);assert.equal(h.raw(),record);
 await choose(h,fileBytes(record));assert(!h.pending());assert.equal(h.writes(),1);assert.match(h.status(),/Identical/)
});
test('exact app chooser bytes reject BOM/malformed/noncanonical and stale file epochs/drift',async()=>{
 const record=append(null,'step',32);for(const bytes of [Uint8Array.from([239,187,191,...fileBytes(record)]),Uint8Array.from([0xed,0xa0,0x80]),fileBytes(record+' '),fileBytes('{}')]){const h=newFileHarness();await choose(h,bytes);assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0)}
 for(const mode of ['cancel','replacement','drift','lease']){
  const h=newFileHarness();h.dispatch(h.file,'click');const f=selected(h,fileBytes(record),true);h.dispatch(h.file,'input');const wait=h.dispatch(h.file,'change');
  if(mode==='cancel')h.dispatch(h.file,'cancel');
  if(mode==='replacement'){h.dispatch(h.file,'click');selected(h,fileBytes(append(null,'capacity',4)))}
  if(mode==='drift')h.drift('peer');if(mode==='lease')h.lease(false);
  f.release();await wait;assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0);
 }
 const h=newFileHarness();await choose(h,fileBytes(record));h.drift('peer');h.dispatch(h.$('affirm'),'click');assert.equal(h.writes(),0);assert.equal(h.raw(),'peer')
});
test('exact app source handler synthetic and foreign release do not grant action',async()=>{
 const r=model(await actualRig());try{r.point('pointerdown',{isTrusted:false});r.point('pointerup',{isTrusted:false,buttons:0});assert.equal(r.writes(),0);assert.equal(r.down(),null);begin(r);r.point('pointerup',{pointerId:99,buttons:0});assert(r.down());assert.equal(r.writes(),0);release(r);assert.equal(r.writes(),1)}finally{r.close()}
});
import {metricViewport} from '../public/equipment-prototypes/06-11/current/pointer.mjs';
test('fractional source CSS projection and native integer renderer sizing are separate',()=>{
 const host={clientWidth:826,clientHeight:648,getBoundingClientRect:()=>({width:825.578125,height:648})},canvas={hidden:true,clientWidth:0,clientHeight:0,getBoundingClientRect:()=>({width:0,height:0})};
 assert.deepEqual(metricViewport(host,canvas),{width:825.578125,height:648,clientWidth:826,clientHeight:648,aspect:825.578125/648});
 canvas.hidden=false;assert.equal(metricViewport(host,canvas),null);Object.assign(canvas,{clientWidth:826,clientHeight:648,getBoundingClientRect:host.getBoundingClientRect});assert.deepEqual(metricViewport(host,canvas),metricViewport(host,{hidden:true}));
 assert.match(app,/renderer\.setSize\(b\.clientWidth,b\.clientHeight,false\)/);assert.match(app,/resize\(\);theme\(\)/);assert.match(app,/const aspect=b\.aspect/);assert(!app.includes('Math.floor(b.width)'));
});

// Exact app presentation callbacks on modeled DOM/renderer dimensions. No browser,
// GL hardware or native visual assertion. Actual custody codec and camera projection.
import {FIXTURE} from '../public/equipment-prototypes/06-11/current/session.mjs';
import {NAMES} from '../public/equipment-prototypes/06-11/current/thermal.mjs';
import {installOuterRender} from '../public/equipment-prototypes/06-11/current/pointer.mjs';
const vpSource=section(' function show()',' const viewportKey')+section(' const viewportKey',' function renderDrawings(')+section(' function configure(a)',' function download')+section('  function theme()','  queue=deferredTheme');
const createViewportHarness=new Function('T','codec','FIXTURE','LIMIT','NAMES','STEPS','fixedView','metricViewport','installOuterRender','custody','rig',`
 const nodes=new Map(),node=id=>({id,textContent:'',hidden:false,dataset:{},removeAttribute(){},setAttribute(){}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)};
 const root={dataset:{},querySelectorAll:()=>[]},canvas=$('model'),host=$('host'),plaque=$('plaque');canvas.hidden=true;Object.assign(plaque,{offsetWidth:120,offsetHeight:25,style:{}});
 let dims={width:0,height:0,clientWidth:0,clientHeight:0};for(const e of [canvas,host])Object.assign(e,{getBoundingClientRect(){return {width:dims.width,height:dims.height}},get clientWidth(){return dims.clientWidth},get clientHeight(){return dims.clientHeight}});
 // Object.assign copies accessor values; retain live getters explicitly.
 for(const e of [canvas,host]){Object.defineProperty(e,'clientWidth',{get:()=>dims.clientWidth});Object.defineProperty(e,'clientHeight',{get:()=>dims.clientHeight})}
 let camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20),scene={},orbit={target:new T.Vector3(),enabled:false,update(){camera.lookAt(this.target);camera.updateMatrixWorld(true);draw()}};
 rig.root.visible=false;let renders=[],sizes=[],palette='#302f2d',appliedPalette=null,terminal=false,poseReady=false,cameraReady=false,lastViewport=null,viewEpoch=0,down=null,feature='',asset='direct',view='whole',fieldWidth=1.9,baseWidth=1.9,minimumHeight=1.25,selection=null,pending=null,leaseStatus='read only',file=$('file');
 const renderer={getPixelRatio:()=>1.5,setSize(w,h,update){sizes.push([w,h,update]);canvas.width=Math.floor(w*1.5);canvas.height=Math.floor(h*1.5)},setClearColor(){},render(s,c){renders.push({width:canvas.width,height:canvas.height,projection:c.projectionMatrix.elements.slice(),view:c.matrixWorld.elements.slice()})}};
 const document={documentElement:{}},getComputedStyle=()=>({getPropertyValue:()=>palette}),auth=custody.c,gate=(token=null,w=false,valid=true)=>{const a=auth.current();return !terminal&&a.known&&(!w||a.authority)&&(!valid||a.valid)&&(!token||auth.same(token,w))?a:null};
 const fmt=x=>String(x),allActions=['next','reset','advance','rewind','seal'],renderDrawings=()=>true,hide=()=>{},say=()=>{},fail=e=>{terminal=true;throw Error(e)},layoutChanged=()=>{},clearSelection=()=>{selection=null;plaque.hidden=true};
 ${actualRetire}${vpSource}
 installOuterRender(renderer,admitRender,e=>fail(e.message));
 return {resize,theme,draw,refresh,camera,canvas,renderer,scene,root,plaque,field:()=>$('field').textContent,selectAny:()=>{camera.updateMatrixWorld(true);for(const X of [.4,.2,0,-.2,-.4])for(const Y of [0,.1,-.1,.2]){const ray=new T.Raycaster();ray.setFromCamera({x:X,y:Y},camera);const h=rig.nearest(ray);if(h){setSelection(h);updatePlaque();if(!plaque.hidden)return h}}throw Error('No visible source surface')},poses:()=>({poseReady,cameraReady,viewEpoch,lastViewport,fieldWidth}),sizes:()=>sizes,renders:()=>renders,raw:custody.raw,writes:custody.writes,change:(action,value=null)=>act(action,value,gate()),dims:(x,y,w,h)=>{dims={width:x,height:y,clientWidth:w,clientHeight:h}},themeTo:v=>{palette=v;theme()}};
`);
test('exact source viewport callbacks: zero initial/collapsed layout suppresses action, theme and external render; positive resize restores',async()=>{
 const r=createViewportHarness(T,codec,FIXTURE,LIMIT,NAMES,STEPS,fixedView,metricViewport,installOuterRender,custody(),await actualRig());
 r.resize();r.theme();assert.equal(r.canvas.hidden,false);assert.equal(r.canvas.dataset.ready,undefined);assert.equal(r.poses().poseReady,true);assert.equal(r.poses().cameraReady,false);assert.equal(r.sizes().length,0);assert.equal(r.renders().length,0);
 r.renderer.render(r.scene,r.camera);r.change('next');r.themeTo('#e8dfce');assert.equal(r.writes(),1);assert.equal(r.renders().length,0);assert.equal(r.poses().lastViewport,null);assert.equal(r.root.dataset.viewport,'parked');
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
 assert.match(r.field(),/^1900 mm common viewport field/);const hit=r.selectAny();assert(hit.sourceUUID&&r.plaque.hidden===false);const beforeX=r.plaque.style.left,beforeY=r.plaque.style.top,beforeDraws=r.renders().length,beforeSizes=r.sizes().length,raw=r.raw();
 r.dims(1200,400,1200,400);r.renderer.render(r.scene,r.camera);
 assert.match(r.field(),/^3750 mm common viewport field · 3750 mm current documentary field$/);assert.equal(r.renders().length,beforeDraws+1);assert.equal(r.sizes().length,beforeSizes+1);assert.equal(r.plaque.hidden,false);assert(beforeX!==r.plaque.style.left||beforeY!==r.plaque.style.top);
 const afterX=r.plaque.style.left,afterY=r.plaque.style.top,afterDraws=r.renders().length,afterSizes=r.sizes().length;r.resize();assert.equal(r.renders().length,afterDraws);assert.equal(r.sizes().length,afterSizes);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.raw(),raw);assert.equal(r.writes(),0);
 r.dims(0,0,0,0);r.renderer.render(r.scene,r.camera);assert(r.plaque.hidden);assert.match(r.field(),/Viewport unavailable/);assert.equal(r.renders().length,afterDraws);
 r.dims(1200,400,1200,400);r.resize();assert.match(r.field(),/^3750 mm/);assert.equal(r.plaque.hidden,false);assert.equal(r.plaque.style.left,afterX);assert.equal(r.plaque.style.top,afterY);assert.equal(r.renders().length,afterDraws+1);assert.equal(r.writes(),0);
});

test('exact source lexical boot viewport observer and resize closure are admitted before first refresh',()=>{
 // The actual startup invokes resize in the inner verified-source try. Preserve
 // the real lexical placement of its layoutChanged dependency in this modeled
 // startup probe, not a flattened concatenation that would hide a scope bug.
 const layout=app.match(/^ +const layoutChanged=.*$/m)?.[0];
 assert.ok(layout&&app.match(/const layoutChanged=/g).length===1,'one exact source layout binding');
 const bootAt=app.indexOf(" try{\n  const b={};"),layoutAt=app.indexOf(layout),resizeAt=app.indexOf(' function resize(){');
 assert.ok(bootAt>resizeAt&&resizeAt>=0&&layoutAt>=0,'exact source lexical startup anchors');
 const resizeSource=section(' function resize(){',' function setCamera');
 const projectionSource=section(' const rectArray',' function retireProjection').replace(layout,'');
 const startup=section('  resizeObserver=new ResizeObserver(resize);','  // Read-only current source inspection');
 const outer=layoutAt<bootAt?layout:'',inner=layoutAt<bootAt?'':layout;
 const probe=new Function('T',`
  let terminal=false,down=null,viewEpoch=0,resizeObserver,layoutObserver,retireLayout,queue,observer,appliedPalette=null;
  let syncs=0,draws=0,refreshes=0,clears=0,message='',rect={left:0,top:0,right:700,bottom:500,width:700,height:500};
  const root={},host={},canvas={hidden:true,width:700,height:500,getBoundingClientRect:()=>rect},camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20);
  const listeners=new Map(),window={addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k,f)=>{if(listeners.get(k)===f)listeners.delete(k)}};
  const document={documentElement:{}},getComputedStyle=()=>({getPropertyValue:()=> '#e8dfce'});
  const ResizeObserver=class{constructor(f){this.f=f}observe(t){this.target=t}},MutationObserver=class{constructor(f){this.f=f}observe(){}};
  const deferredTheme=({apply})=>({request:apply}),renderer={setClearColor(){clears++}},removeDocGuard=()=>{};
  const gate=()=>!terminal,readyViewport=()=>null,syncViewport=()=>{syncs++;return rect},draw=()=>draws++,refresh=()=>{if(!terminal)refreshes++},fail=m=>{terminal=true;message=m};
  ${actualRetire}
  ${projectionSource}
  ${outer}
  ${resizeSource}
  function boot(){try{${inner}\n${startup}}catch(e){terminal=true;message=e.message}}
  return {boot,status:()=>({terminal,message,syncs,draws,refreshes,clears,viewEpoch}),resizeTarget:()=>resizeObserver.target===host,gesture:()=>{down={rect:rectArray(rect),projection:projectionWitness()}},gestureActive:()=>!!down,scroll:()=>listeners.get('scroll')(),changeRect:()=>{rect={...rect,right:701,width:701}},visible:()=>{canvas.hidden=false},resize:()=>resizeObserver.f()};
 `)(T);
 probe.boot();
 assert.equal(probe.status().terminal,false,probe.status().message);
 assert.equal(probe.resizeTarget(),true);assert.equal(probe.status().syncs,1);assert.equal(probe.status().draws,0);assert.equal(probe.status().clears,1);assert.equal(probe.status().refreshes,2);
 probe.gesture();probe.scroll();assert.equal(probe.gestureActive(),true);probe.changeRect();probe.scroll();assert.equal(probe.gestureActive(),false);assert.equal(probe.status().viewEpoch,1);
 probe.visible();probe.resize();assert.equal(probe.status().syncs,2);assert.equal(probe.status().draws,1);assert.equal(probe.status().terminal,false);
});
