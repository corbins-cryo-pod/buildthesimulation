import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import * as solver from '../public/equipment/07-05/graphic.mjs';
import {mask,summarize,series,WELLS,GROUPS,POLICIES,STEPS} from '../public/equipment-prototypes/07-05/current/masks.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/07-05/current/session.mjs';
import {ASSETS,SOLVER,decodeAsset} from '../public/equipment-prototypes/07-05/current/original-model.mjs';
import {buildRig,fixedView,VIEWS} from '../public/equipment-prototypes/07-05/current/rig.mjs';
const read=p=>readFileSync(new URL('../public'+p,import.meta.url)),digest=async b=>createHash('sha256').update(b).digest('hex'),inflate=async b=>gunzipSync(b);
const ex=JSON.parse(read('/equipment/07-05/example-review.json')),identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,masks:'87b2defac6b09e5cee2a006480030a750c831c9239d2a4e958efb741ef86786a',example:'c36c9c1fb0446bc376c4d499fb0558ee22b7dd6f0f908c93784ec8b735703db8',interaction:'96660c8250ecdfaa80c947fda4c2fb79e09642c57e2a0fb2d5562c4c2ea128a9'},codec=createCodec(solver,ex,identity);
const append=(r,a,v=null)=>codec.appendRaw(r,{action:a,value:v}),state=r=>codec.parseRaw(r).state;
const counts=[[16,28,0,42],[24,20,8,null],[32,0,16,48],[40,36,null,56],[null,48,32,64],[24,40,40,null],[16,24,48,16]];
for(const policy of POLICIES)test('all authored mask points and exact complete-domain summaries '+policy,()=>{
 for(let f=0;f<=STEPS;f++)for(const selection of GROUPS){
  const r=summarize(f,selection,policy),chosen=selection==='all'?WELLS:[selection];
  const n=chosen.map(w=>policy==='withhold-W4'&&w==='W4'?null:counts[f][WELLS.indexOf(w)]),known=n.filter(x=>x!==null),obs=known.length*64,total=chosen.length*64,marked=known.reduce((a,b)=>a+b,0);
  assert.deepEqual([r.total,r.observed,r.unobserved,r.marked,r.occupied,r.coverage,r.lower,r.upper,r.complete],[total,obs,total-obs,obs?marked:null,obs?marked/obs:null,obs/total,marked/total,(marked+total-obs)/total,total===obs]);
  for(let j=0;j<4;j++){const w=WELLS[j],m=mask(f,w,policy),k=policy==='withhold-W4'&&w==='W4'?null:counts[f][j];assert.equal(m===null,k===null);assert.equal(r.wells[j].marked,k);if(m){assert.equal(m.length,64);assert(m.every(x=>x===0||x===1));assert.equal(m.reduce((a,b)=>a+b,0),k);assert(Object.isFrozen(m));for(let x=0;x<64;x++)assert.equal(m[x],Number((13*x+f*11+j*17)%64<k))}}
  assert.deepEqual(series(selection,policy)[f],{frame:f,occupied:r.occupied,coverage:r.coverage,lower:r.lower,upper:r.upper,observed:r.observed,total:r.total,marked:r.marked});
 }
});
test('known zero, missing and deliberate withholding stay distinct',()=>{assert.equal(summarize(0,'W3').occupied,0);assert.equal(summarize(0,'W3').coverage,1);assert.equal(summarize(1,'W4').occupied,null);assert.equal(summarize(1,'W4').coverage,0);assert.equal(summarize(0,'W4','withhold-W4').marked,null);assert.deepEqual([summarize(0,'W4','withhold-W4').lower,summarize(0,'W4','withhold-W4').upper],[0,1]);for(const p of POLICIES)for(const w of GROUPS)assert.equal(series(w,p).length,7)});
test('strict frame and selector domain; no array/string coercion',()=>{for(const f of [-1,7,1.25,'1',NaN,Infinity,[1]])assert.throws(()=>summarize(f));for(const w of ['W5',['W1'],null,{},'ALL'])assert.throws(()=>summarize(0,w));for(const p of [['provided'],'other',true])assert.throws(()=>summarize(0,'all',p));assert.throws(()=>mask(0,'all'))});
test('original A/B/U graphic unchanged and independent selections do not alter it',()=>{for(const w of ['A','B','U']){const r=append(null,'review',w);let z=r;for(const [a,v]of [['frame',6],['well','W4'],['policy','withhold-W4']])z=append(z,a,v);assert.deepEqual(codec.report(state(r)).original,solver.review({region:w}));assert.deepEqual(codec.report(state(z)).original,codec.report(state(r)).original)}assert.deepEqual(solver.review(solver.station()),ex)});
test('exact canonical journal typed replay, reset, limit and seal',()=>{let raw=append(null,'review','U');raw=append(raw,'frame',6);raw=append(raw,'well','W2');raw=append(raw,'policy','withhold-W4');assert.deepEqual(state(raw),{sequence:4,sealed:false,region:'U',frame:6,well:'W2',policy:'withhold-W4'});assert.throws(()=>append(raw,'advance'));assert.deepEqual(state(append(raw,'reset')),{sequence:5,sealed:false,region:'A',frame:0,well:'all',policy:'provided'});assert.throws(()=>append(append(raw,'seal'),'rewind'));let q=null;for(let i=0;i<LIMIT-1;i++)q=append(q,'reset');assert.throws(()=>append(q,'reset'));assert.equal(state(append(q,'seal')).sequence,LIMIT);for(const [a,v]of [['review',['A']],['well',['W4']],['policy',['provided']],['frame','1'],['reset',0],['unknown',null]])assert.throws(()=>append(null,a,v));assert.throws(()=>codec.parseRaw(raw+' '));let bad=JSON.parse(raw);bad.checkpoint.frame=0;assert.throws(()=>codec.parseRaw(JSON.stringify(bad)));bad=JSON.parse(raw);bad.flags.biological=true;assert.throws(()=>codec.parseRaw(JSON.stringify(bad)))});
test('canonical UTF8 and forensic UTF16 exact',()=>{const r=append(null,'review','U'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);for(const q of [Uint8Array.from([239,187,191,...b]),Uint8Array.from([0xc0,0x81]),Uint8Array.from([0xed,0xa0,0x80])])assert.throws(()=>canonicalUTF8(q));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('single writer, stale consent and peer drift',()=>{const x=custody(),t=x.c.current();x.lease(false);assert.equal(x.c.apply({action:'review',value:'B'},t).ok,false);assert.equal(x.writes(),0);x.lease(true);assert(x.c.apply({action:'review',value:'B'},t).ok);assert.equal(x.writes(),1);assert.equal(x.c.replace(append(null,'frame',4),t).ok,false);x.drift(null);assert.equal(x.c.current().known,false);assert.equal(x.writes(),1)});
test('trusted storage ABA even when exact raw restored',()=>{const x=custody(),t=x.c.current();x.drift(append(null,'frame',4));x.drift(null);x.c.relevant({trusted:true,area:'local',key:KEY});assert.equal(x.c.current().known,false);assert.equal(x.c.apply({action:'review',value:'B'},t).ok,false);assert.equal(x.writes(),0)});
test('untrusted and session events do not mutate',()=>{const x=custody();for(const e of [{trusted:false,area:'local',key:KEY},{trusted:true,area:'session',key:KEY},{trusted:true,area:'local',key:'unrelated'}])x.c.relevant(e);assert(x.c.current().known);assert.equal(x.writes(),0)});
test('corrupt storage requires exact forensic receipt',()=>{const x=custody('invalid\ud800'),t=x.c.current();assert.equal(t.valid,false);assert.equal(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:'invalid'}).ok,false);assert.equal(x.writes(),0);assert(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:t.raw}).ok);assert.equal(x.writes(),1)});
test('storage denial and write readback failure cannot invent custody',()=>{const c=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(c.begin().known,false);let writes=0;const d=createCustody({storage:{getItem:()=>null,setItem:()=>writes++},holds:()=>true});d.bind(codec,d.begin());assert.equal(d.apply({action:'review',value:'B'},d.current()).ok,false);assert.equal(writes,1);assert.equal(d.current().known,false)});
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);return buildRig(T,d,h)}
const close=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-7);
test('exact source bytes, retained dimensions, native-scale separate source models and ownership',async()=>{const r=await actualRig();assert.equal(r.direct.draws,85);assert.equal(r.historical.draws,411);assert.equal(r.direct.triangles,8966);assert.equal(r.historical.triangles,19937);
 assert(close(r.microscope.size,[.45,.32,.48175]));assert(close(r.controller.size,[.432,.14,.583]));assert(close(r.microscopeDatum.size,[.45,.3095,.478]));assert(close(r.controllerDatum.size,[.432,.134,.577]));assert(close(r.sourceBounds.history.min,[-.602,.92,-.9675]));assert(close(r.sourceBounds.history.max,[.344,1.24,-.3905]));
 const keys=[...r.direct.tags.values()].filter(x=>x.action);assert.equal(keys.length,6);assert.deepEqual(keys.map(x=>x.value),['A','B','U','A','B','U']);assert([...r.historical.tags.values()].every(x=>!x.action));
 for(const [i,w]of ['A','B','U'].entries()){const hit=r.nearest(new T.Raycaster(new T.Vector3(.618+i*.106,.137,1),new T.Vector3(0,0,-1)));assert.equal(hit?.value,w);assert.equal(hit?.action,'review');assert(hit.source&&!hit.authored)}
 const pass=r.nearest(new T.Raycaster(new T.Vector3(-.248,.16,1),new T.Vector3(0,0,-1)));assert(pass&&pass.action===null);r.selectAsset('history');assert(r.historical.root.visible&&!r.direct.root.visible);assert.equal(r.nearest(new T.Raycaster(new T.Vector3(.724,.137,1),new T.Vector3(0,0,-1))),null);
 const bad=read(ASSETS.direct.path);bad[30]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate));
});
test('exact fixed views fit entire intended original geometry at six aspect ratios',async()=>{const r=await actualRig();for(const asset of ['direct','history'])for(const v of VIEWS){if(asset==='history'&&['microscope','controller','detached'].includes(v))continue;const f=fixedView(asset,v),q=asset==='history'?r.historical.root:v==='microscope'?r.direct.byName.get('S3_DORMANT_MICROSCOPE'):v==='controller'?r.direct.byName.get('S3_DORMANT_CONTROLLER'):v==='detached'?r.direct.byName.get('DETACHED_STATIC_GRAPHIC_READER'):r.direct.root;const box=new T.Box3().setFromObject(q,true);for(const aspect of [.65,.8,1,1.3,1.6,2.2]){const w=Math.max(f.width,f.height*aspect),c=new T.OrthographicCamera(-w/2,w/2,w/aspect/2,-w/aspect/2,f.near,f.far);c.position.fromArray(f.eye);c.lookAt(...f.target);c.updateMatrixWorld(true);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new T.Vector3(x,y,z).project(c);assert(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=1,asset+' '+v+' '+aspect)}}}});

import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/07-05/current/pointer.mjs';
const app=read('/equipment-prototypes/07-05/current/app.mjs').toString('utf8');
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
 const dispose=bindNativeOrbitPointers(orbit,canvas,retireUnheld);const pos=new T.Vector3(.724,.137,.1775).project(camera),keyX=(pos.x+1)*350,keyY=(1-pos.y)*350;
 const emit=(owner,type,e,cap)=>{e.currentTarget=owner;for(const l of [...(listeners.get(owner.id+':'+type)||[])]){if(l.capture===cap&&!e.stopped)l.f(e)}};
 const event=(type,target,fields)=>({type,isTrusted:true,target,button:0,buttons:1,isPrimary:true,pointerId:7,pointerType:'mouse',clientX:keyX,clientY:keyY,pageX:keyX,pageY:keyY,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...fields});
 const dispatch=(owner,type,fields={})=>{const e=event(type,fields.target??owner,fields);emit(owner,type,e,true);emit(owner,type,e,false);return e};
 const point=(type,fields={})=>{const e=event(type,canvas,fields);emit(document,type,e,true);emit(canvas,type,e,true);emit(canvas,type,e,false);emit(document,type,e,false);return e};
 return {window,document,canvas,child,dispatch,point,down:()=>down,writes:custody.writes,raw:custody.raw,orbit,camera,loss:v=>{loss=v},visibility:s=>{document.visibilityState=s;document.hidden=s==='hidden'},close:()=>{retireDeparture();retireLayout();dispose();guard()},terminal:()=>terminal,forceDepartureCleanup:()=>retireDeparture()};
`);
function model(rig){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody())}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert.match(r.down()?.hit.originalName,/^(?:MARK_)?REVIEW_B$/);assert.equal(r.down()?.hit.value,'B');assert.equal(r.down()?.hit.action,'review');assert.equal(r.orbit._pointers.length,1)}
function release(r,pointerType='mouse'){r.point('pointerup',{pointerType,buttons:0});assert.equal(r.orbit._pointers.length,0)}
test('exact app source callback + pinned r182: trusted own Window blur retires mouse, pen and touch before same projection release',async()=>{
 const rig=await actualRig();for(const pointerType of ['mouse','pen','touch']){const r=model(rig);try{begin(r,pointerType);const projection=r.camera.matrixWorld.elements.slice();r.dispatch(r.window,'blur');assert.equal(r.down(),null);assert.deepEqual(r.camera.matrixWorld.elements,projection);assert.equal(r.writes(),0);release(r,pointerType);assert.equal(r.writes(),0);assert.equal(r.raw(),null);begin(r,pointerType);release(r,pointerType);assert.equal(r.writes(),1);assert.equal(state(r.raw()).region,'B')}finally{r.close()}}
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
import {MAX_BYTES} from '../public/equipment-prototypes/07-05/current/session.mjs';
const newFileHarness=()=>createFileHarness(codec,trustedAt,canonicalUTF8,MAX_BYTES,custody());
const fileBytes=(raw)=>new TextEncoder().encode(raw);
function selected(h,bytes,hold=false){
 let resolve;const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const f={size:bytes.length,arrayBuffer:()=>hold?new Promise(r=>{resolve=r}):Promise.resolve(data)};
 h.file.files=[f];return {f,release:()=>resolve(data)}
}
async function choose(h,bytes){h.dispatch(h.file,'click');selected(h,bytes);h.dispatch(h.file,'input');await h.dispatch(h.file,'change')}
test('exact actual source native chooser confirmation, cancellation and synthetic input inert (modeled)',async()=>{
 const record=append(null,'frame',4),h=newFileHarness();
 h.dispatch(h.file,'click',{isTrusted:false});selected(h,fileBytes(record));h.dispatch(h.file,'input');await h.dispatch(h.file,'change');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('affirm'),'click',{isTrusted:false});assert(h.dialog.open&&h.pending());assert.equal(h.writes(),0);
 h.dispatch(h.$('cancel'),'click');assert(!h.dialog.open&&!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.dialog,'cancel');assert(!h.pending());assert.equal(h.writes(),0);
 await choose(h,fileBytes(record));h.dispatch(h.$('affirm'),'click');assert(!h.dialog.open);assert.equal(h.writes(),1);assert.equal(h.raw(),record);
 await choose(h,fileBytes(record));assert(!h.pending());assert.equal(h.writes(),1);assert.match(h.status(),/Identical/)
});
test('exact app chooser bytes reject BOM/malformed/noncanonical and stale file epochs/drift',async()=>{
 const record=append(null,'frame',6);for(const bytes of [Uint8Array.from([239,187,191,...fileBytes(record)]),Uint8Array.from([0xed,0xa0,0x80]),fileBytes(record+' '),fileBytes('{}')]){const h=newFileHarness();await choose(h,bytes);assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0)}
 for(const mode of ['cancel','replacement','drift','lease']){
  const h=newFileHarness();h.dispatch(h.file,'click');const f=selected(h,fileBytes(record),true);h.dispatch(h.file,'input');const wait=h.dispatch(h.file,'change');
  if(mode==='cancel')h.dispatch(h.file,'cancel');
  if(mode==='replacement'){h.dispatch(h.file,'click');selected(h,fileBytes(append(null,'frame',4)))}
  if(mode==='drift')h.drift('peer');if(mode==='lease')h.lease(false);
  f.release();await wait;assert(!h.pending()&&!h.dialog.open);assert.equal(h.writes(),0);
 }
 const h=newFileHarness();await choose(h,fileBytes(record));h.drift('peer');h.dispatch(h.$('affirm'),'click');assert.equal(h.writes(),0);assert.equal(h.raw(),'peer')
});
test('exact app source handler synthetic and foreign release do not grant action',async()=>{
 const r=model(await actualRig());try{r.point('pointerdown',{isTrusted:false});r.point('pointerup',{isTrusted:false,buttons:0});assert.equal(r.writes(),0);assert.equal(r.down(),null);begin(r);r.point('pointerup',{pointerId:99,buttons:0});assert(r.down());assert.equal(r.writes(),0);release(r);assert.equal(r.writes(),1)}finally{r.close()}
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
  let terminal=false,down=null,viewEpoch=0,resizeObserver,layoutObserver,chartObserver,retireLayout,queue,observer,appliedPalette=null;
  let syncs=0,draws=0,refreshes=0,clears=0,message='',rect={left:0,top:0,right:700,bottom:500,width:700,height:500};
  const root={},host={},tile={},trace={},resizePlates=()=>{},canvas={hidden:true,width:700,height:500,getBoundingClientRect:()=>rect},camera=new T.OrthographicCamera(-.95,.95,.625,-.625,.0001,20);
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

import {metricViewport} from '../public/equipment-prototypes/07-05/current/pointer.mjs';
test('fractional CSS projection and backing size are separate; missing viewport fails closed',()=>{
 const doc={},host={clientWidth:320,clientHeight:400,isConnected:true,ownerDocument:doc,getBoundingClientRect:()=>({left:4,top:8,right:324.5,bottom:408.25,width:320.5,height:400.25})},canvas={clientWidth:320,clientHeight:400,isConnected:true,ownerDocument:doc,getBoundingClientRect:host.getBoundingClientRect};
 const q=metricViewport(host,canvas);assert.equal(q.aspect,320.5/400.25);assert.equal(q.clientWidth,320);assert.equal(q.clientHeight,400);canvas.getBoundingClientRect=()=>({left:4,top:8,right:4,bottom:8,width:0,height:0});assert.equal(metricViewport(host,canvas),null);
});
import {renderGraphic,renderWells,renderSeries} from '../public/equipment-prototypes/07-05/current/charts.mjs';
test('linked original graphic, exact per-unit grid and coverage/occupancy traces including missing gaps',()=>{
 const prev=globalThis.document;const create=tag=>({tag,attrs:{},style:{},children:[],textContent:'',setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]}});
 globalThis.document={createElementNS:(ns,tag)=>create(tag)};
 try{
  let r=codec.report(state(append(append(null,'well','W4'),'policy','withhold-W4'))),tile=create('svg'),trace=create('svg');
  renderWells(tile,r);renderSeries(trace,r);assert.equal(tile.children.filter(x=>x.tag==='rect').length,260);assert.equal(tile.children.filter(x=>x.tag==='line').length,64);assert.equal(trace.children.filter(x=>x.tag==='circle').length,0);assert.equal(trace.children.filter(x=>x.tag==='rect').length,7);
  tile.clientWidth=300;trace.clientWidth=300;renderWells(tile,r);renderSeries(trace,r);assert.equal(tile.attrs.viewBox,'0 0 320 1000');assert.equal(trace.attrs.viewBox,'0 0 320 396');assert.equal(Math.max(...tile.children.filter(x=>x.tag==='rect').map(x=>Number(x.attrs.x)+Number(x.attrs.width))),305);assert(trace.children.some(x=>x.textContent==='Not elapsed time'));tile.clientWidth=600;trace.clientWidth=600;
  const lines=trace.children.filter(x=>x.tag==='line');assert.equal(lines.filter(x=>x.attrs['stroke-dasharray']==='8 5').length,6);assert.equal(lines.filter(x=>x.attrs.stroke==='var(--accent)'&&x.attrs['stroke-width']==='3').length,0);
  r=codec.report(state(append(null,'well','W4')));renderSeries(trace,r);assert.equal(trace.children.filter(x=>x.tag==='circle').length,5);assert.equal(trace.children.filter(x=>x.tag==='line'&&x.attrs.stroke==='var(--accent)'&&x.attrs['stroke-width']==='3').length,2);
  const calls=[];const ctx=new Proxy({},{set(o,k,v){o[k]=v;return true},get(o,k){return o[k]??((...a)=>calls.push([k,o.fillStyle,...a]))}});
  renderGraphic({getContext:()=>ctx},r,false);assert.equal(calls.filter(x=>x[0]==='fillRect'&&x[4]===12&&x[5]===12).length,960);assert.equal(calls.filter(x=>x[0]==='fillRect'&&x[1]==='#805327'&&x[4]===12&&x[5]===12).length,48);
  r=codec.report(state(append(null,'review','U')));calls.length=0;renderGraphic({getContext:()=>ctx},r,true);assert(calls.some(x=>x[0]==='setLineDash'&&JSON.stringify(x[2])==='[9,5]'));
 }finally{globalThis.document=prev}
});

test('all source identities bind exact source bytes including the independent mask fixture',async()=>{
 const pins={model:ASSETS.direct,history:ASSETS.history,solver:SOLVER,masks:{path:'/equipment-prototypes/07-05/current/masks.mjs',bytes:2710,sha256:identity.masks},example:{path:'/equipment/07-05/example-review.json',bytes:568,sha256:identity.example},interaction:{path:'/equipment/07-05/xr.json',bytes:2525,sha256:identity.interaction}};
 const expr=app.match(/^const SOURCES=.*$/m)[0];const actual=new Function('ORIGINAL','SOLVER',expr+';return SOURCES')(ASSETS,SOLVER);assert.deepEqual(actual,pins);
 for(const [k,s]of Object.entries(pins)){const b=read(s.path);assert.equal(b.length,s.bytes);assert.equal(await digest(b),identity[k])}
 assert.deepEqual(codec.parseRaw(null).record.sources,identity);
});
test('detached display overlay is passive and exact original keys remain available',async()=>{
 const r=await actualRig();const raw={width:608,height:400};r.addGraphic(raw);
 const hit=r.nearest(new T.Raycaster(new T.Vector3(.724,.262,1),new T.Vector3(0,0,-1)));assert.equal(hit?.name,'Original detached graphic display overlay');assert.equal(hit.action,null);assert.equal(hit.source,false);assert.equal(hit.authored,true);assert.equal(hit.nodeIndex,76);
 for(const [i,w]of ['A','B','U'].entries()){const h=r.nearest(new T.Raycaster(new T.Vector3(.618+i*.106,.137,1),new T.Vector3(0,0,-1)));assert.equal(h.value,w);assert(h.source&&!h.authored)}
 assert.throws(()=>r.addGraphic(raw));r.updateGraphic();r.selectAsset('history');assert(!r.direct.root.visible);assert(!r.nearest(new T.Raycaster(new T.Vector3(.724,.262,1),new T.Vector3(0,0,-1))));
});
test('exact source chart-resize handler recomputes only a live admitted width change',()=>{
 const source=section(' function resizePlates',' function configure'),probe=new Function('codec','source',`
 let terminal=false,visible=true,plateWidth=[300,300],draws=0,plates=0,failures=0;const tile={clientWidth:300},trace={clientWidth:300},a={state:codec.initial()};
 const gate=()=>terminal?null:a,$=()=>({hidden:!visible}),draw=()=>draws++,fail=()=>{terminal=true;failures++},renderDrawings=(t,r)=>{plates++;plateWidth=[tile.clientWidth,trace.clientWidth];return !!gate()};
 ${source}
 return {run:resizePlates,width:(x,y)=>{tile.clientWidth=x;trace.clientWidth=y},hide:()=>{visible=false},terminal:()=>{terminal=true},counts:()=>[plates,draws,failures]}
 `)(codec,source);
 probe.run();assert.deepEqual(probe.counts(),[0,0,0]);probe.width(500,300);probe.run();assert.deepEqual(probe.counts(),[1,1,0]);probe.run();assert.deepEqual(probe.counts(),[1,1,0]);probe.width(0,300);probe.run();assert.deepEqual(probe.counts(),[1,1,0]);probe.width(300,300);probe.hide();probe.run();assert.deepEqual(probe.counts(),[1,1,0]);probe.terminal();probe.run();assert.deepEqual(probe.counts(),[1,1,0]);
});

// Exact pinned OpenType horizontal advances; no browser screenshot is inferred.
// Read cmap format 4 and hmtx from the same bundled Gothic source.
function gothicNominalAdvance(text,size){
 const b=read('/fonts/urw-base35/URWGothic-Demi.otf'),u16=p=>b.readUInt16BE(p),u32=p=>b.readUInt32BE(p),s16=p=>b.readInt16BE(p),tabs={};
 for(let i=0;i<u16(4);i++){const p=12+16*i;tabs[b.toString('ascii',p,p+4)]=u32(p+8)}
 const units=u16(tabs.head+18),nh=u16(tabs.hhea+34),c=tabs.cmap;let sub;
 for(let i=0;i<u16(c+2);i++){const p=c+4+i*8,q=c+u32(p+4);if(u16(q)===4&&u16(p)===3&&u16(p+2)===1)sub=q}
 assert(sub);const n=u16(sub+6)/2,end=sub+14,start=end+n*2+2,delta=start+n*2,range=delta+n*2;
 function glyph(cp){for(let i=0;i<n;i++)if(cp>=u16(start+2*i)&&cp<=u16(end+2*i)){const r=u16(range+2*i),d=s16(delta+2*i);if(!r)return (cp+d)&65535;const g=u16(range+2*i+r+2*(cp-u16(start+2*i)));return g?(g+d)&65535:0}return 0}
 return [...text].reduce((a,ch)=>{const g=glyph(ch.codePointAt(0));assert(g>0);return a+u16(tabs.hmtx+4*Math.min(g,nh-1))*size/units},0)
}
test('exact bundled Gothic nominal widths preserve narrow axis and readable raster labels without moving original grid',()=>{
 const prev=globalThis.document;const create=tag=>({tag,attrs:{},style:{},children:[],textContent:'',setAttribute(k,v){this.attrs[k]=v},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]}});
 globalThis.document={createElementNS:(ns,tag)=>create(tag)};
 try{
  const r=codec.report(state(append(null,'review','U'))),svg=create('svg');svg.clientWidth=283;renderSeries(svg,r);
  const labels=svg.children.filter(x=>x.tag==='text'&&x.attrs['text-anchor']==='end');assert.equal(labels.length,5);
  for(const l of labels){const x=Number(l.attrs.x),size=parseFloat(l.style.fontSize),w=gothicNominalAdvance(l.textContent,size);assert.equal(x,60);assert.equal(size,20);assert(x-w>=8,l.textContent+' nominal extent '+(x-w))}
  assert(svg.children.some(x=>x.tag==='line'&&Number(x.attrs.x1)===72));assert(svg.children.some(x=>x.tag==='line'&&Number(x.attrs.x2)===288));
  const fills=[],words=[];const g={font:'',fillStyle:'',fillRect(...x){fills.push(x)},strokeRect(){},setLineDash(){},fillText(text,x,y){words.push({text,x,y,font:this.font})}};
  renderGraphic({getContext:()=>g},r,false);
  assert.deepEqual(fills.filter(x=>x[2]===12&&x[3]===12).length,960);assert(fills.some(x=>x.join(',')==='64,45,12,12'));assert(fills.some(x=>x.join(',')==='532,321,12,12'));assert(fills.some(x=>x.join(',')==='64,375,48,3'));
  const expected=[['Original printed graphic',64,32],['Region U · mask absent',64,357],['1 mm / 4 px',122,389],['Origin at upper left',341,389]];
  assert.deepEqual(words.map(x=>[x.text,x.x,x.y]),expected);
  for(const l of words){assert.equal(l.font,'28px S3 Gothic, sans-serif');assert(l.x+gothicNominalAdvance(l.text,28)<608);assert(28*283/608>=13)}
  // Independently pinned 28-pixel Gothic glyph baseline bounds are -21..+6
  // for these exact retained labels (scale label descender +5). Preserve the
  // complete 40 × 24 pixel rectangle and do not place caption ink on it.
  assert(32+6<45);assert(357-21>45+24*12);assert(357+6<375);assert(389-21>357+6);assert(389+6<400);
 }finally{globalThis.document=prev}
});
