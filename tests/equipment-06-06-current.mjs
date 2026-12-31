import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/06-06/solver.mjs';
import {ASSETS,TEXTURES,SOLVER,decodeAsset} from '../public/equipment-prototypes/06-06/current/original-model.mjs';
import {buildRig,fixedView,ASSETS as VASSETS,VIEWS} from '../public/equipment-prototypes/06-06/current/rig.mjs';
import {sheet,ROWS,ORIENTATIONS} from '../public/equipment-prototypes/06-06/current/sheet.mjs';
import {createCodec,createCustody,KEY,LIMIT,canonicalUTF8,encodeUnits,decodeUnits} from '../public/equipment-prototypes/06-06/current/session.mjs';
const root=new URL('../public/',import.meta.url),read=p=>fs.readFileSync(new URL(p.slice(1),root)),json=p=>JSON.parse(read(p)),digest=b=>crypto.createHash('sha256').update(b).digest('hex'),inflate=b=>new Uint8Array(zlib.gunzipSync(b));
const drawing=json('/equipment/06-06/drawing.json'),example=json('/equipment/06-06/example-ruler.json'),identity={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,drawing:digest(read('/equipment/06-06/drawing.json')),example:digest(read('/equipment/06-06/example-ruler.json')),interaction:digest(read('/equipment/06-06/interaction.json'))};
const codec=createCodec(solver,drawing,example,identity),append=(raw,action,value=null)=>codec.appendRaw(raw,{action,value}),state=raw=>codec.parseRaw(raw).state;
for(const n of ROWS)for(const o of ORIENTATIONS)test('independent exact line tile '+n+' '+o,()=>{
 const a=sheet(n,o);assert.equal(a.count,n);assert.equal(a.segments.length,n);assert.equal(a.physicalClaim,false);
 const centers=new Set(),hist=[0,0,0,0];let cos=0,sin=0;
 for(const [i,s]of a.segments.entries()){assert.equal(s.id,i+1);const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],theta=Math.atan2(dy,dx);assert.equal((Math.round(theta*180/Math.PI)+180)%180,s.axis);hist[s.axis/45]++;cos+=Math.cos(2*theta);sin+=Math.sin(2*theta);assert(s.a.concat(s.b).every(v=>Number.isInteger(v)&&v>=0&&v<=160));centers.add(s.a.map((v,j)=>(v+s.b[j])/2).join(','))}
 assert.equal(centers.size,n);assert.deepEqual(a.histogram.map(x=>x.count),hist);assert.equal(a.relativeCount.numerator/a.relativeCount.denominator,n/16);assert(Math.abs(a.axialOrder.magnitude-Math.hypot(cos,sin)/n)<1e-14);assert.equal(a.axialOrder.magnitude,['balanced','crossed'].includes(o)?0:1);
 assert.deepEqual(hist,o==='balanced'?[n/4,n/4,n/4,n/4]:o==='parallel'?[n,0,0,0]:o==='crossed'?[n/2,0,n/2,0]:[0,n,0,0]);assert.deepEqual(sheet(n,o),a)
});
test('exact ruler all pairs both fixed orientations',()=>{let raw=null;for(const [i,p]of ['AB','AC','BC'].entries()){raw=append(raw,'pair',p);for(let v=0;v<2;v++){const a=codec.report(state(raw));assert.equal(a.original.viewId,v?'R90':'BASE');assert.equal(a.original.distanceMm,[10,8,6][i]);raw=append(raw,'next')}}});
test('ruler reset and line tile independence',()=>{let raw=append(null,'orientation','diagonal');raw=append(raw,'count',64);raw=append(raw,'pair','BC');raw=append(raw,'next');const first=codec.report(state(raw));raw=append(raw,'reset');const r=codec.report(state(raw));assert.deepEqual(r.sheet,first.sheet);assert.deepEqual(r.original,example);assert.equal(r.authoritative,false);assert.equal(state(raw).sequence,5)});
test('journal exact replay and source binding',()=>{const raw=append(null,'count',32),a=codec.parseRaw(raw);assert.equal(a.state.count,32);assert.throws(()=>codec.parseRaw(raw+' '));assert.throws(()=>codec.parseRaw(raw.replace(identity.model,'f'.repeat(64))));assert.throws(()=>codec.parseRaw(raw.replace('"count":32','"count":64')));assert.throws(()=>append(raw,'cabinet',null));assert.throws(()=>append(raw,'orientation','real-setting'));assert.throws(()=>append(raw,'count',33));assert.throws(()=>append(raw,'next',1))});
test('seal and hard event limit',()=>{let raw=null;for(let i=0;i<LIMIT-1;i++)raw=append(raw,'next');assert.throws(()=>append(raw,'next'));raw=append(raw,'seal');assert.equal(state(raw).sequence,LIMIT);assert.equal(state(raw).sealed,true);assert.throws(()=>append(raw,'reset'))});
test('canonical BOM-free native bytes and exact malformed forensic units',()=>{const r=append(null,'next'),b=new TextEncoder().encode(r);assert.equal(canonicalUTF8(b),r);assert.throws(()=>canonicalUTF8(Uint8Array.from([239,187,191,...b])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xc0,0x81])));assert.throws(()=>canonicalUTF8(Uint8Array.from([0xed,0xa0,0x80])));assert.equal(decodeUnits(encodeUnits('a\ud800\u0000')),'a\ud800\u0000')});
function custody(raw=null){let writes=0,held=true;const storage={getItem:k=>{assert.equal(k,KEY);return raw},setItem:(k,v)=>{assert.equal(k,KEY);writes++;raw=v}},c=createCustody({storage,holds:()=>held});c.bind(codec,c.begin());return {c,drift:v=>{raw=v},lease:v=>{held=v},writes:()=>writes,raw:()=>raw}}
test('single writer, stale consent and peer drift',()=>{const x=custody(),t=x.c.current();x.lease(false);assert.equal(x.c.apply({action:'next',value:null},t).ok,false);assert.equal(x.writes(),0);x.lease(true);assert(x.c.apply({action:'next',value:null},t).ok);assert.equal(x.writes(),1);assert.equal(x.c.replace(append(null,'count',64),t).ok,false);x.drift(null);assert.equal(x.c.current().known,false);assert.equal(x.writes(),1)});
test('trusted storage ABA even when exact raw restored',()=>{const x=custody(),t=x.c.current();x.drift(append(null,'count',64));x.drift(null);x.c.relevant({trusted:true,area:'local',key:KEY});assert.equal(x.c.current().known,false);assert.equal(x.c.apply({action:'next',value:null},t).ok,false);assert.equal(x.writes(),0)});
test('untrusted and session events do not mutate',()=>{const x=custody();x.c.relevant({trusted:false,area:'local',key:KEY});x.c.relevant({trusted:true,area:'session',key:KEY});x.c.relevant({trusted:true,area:'local',key:'unrelated'});assert(x.c.current().known);assert.equal(x.writes(),0)});
test('corrupt storage requires exact forensic receipt',()=>{const x=custody('invalid\ud800'),t=x.c.current();assert.equal(t.valid,false);assert.equal(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:'invalid'}).ok,false);assert.equal(x.writes(),0);assert(x.c.replace(codec.blankRaw(),t,{repair:true,forensic:t.raw}).ok);assert.equal(x.writes(),1)});
test('storage denial is not empty journal',()=>{const c=createCustody({storage:{getItem(){throw Error('denied')}},holds:()=>true});assert.equal(c.begin().known,false);assert.equal(c.current().valid,false)});
test('immutable sources and actual geometry fixture ray ownership',async()=>{
 for(const [p,n,h]of [['/equipment/06-06/drawing.json',501,identity.drawing],['/equipment/06-06/example-ruler.json',645,identity.example],['/equipment/06-06/interaction.json',636,identity.interaction],[SOLVER.path,SOLVER.bytes,SOLVER.sha256]]){const b=read(p);assert.equal(b.length,n);assert.equal(digest(b),h)}
 const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);
 assert.deepEqual([d.nodes.length,d.draws,d.triangles],[19,15,6320]);assert.deepEqual([h.nodes.length,h.draws,h.triangles],[140,140,20452]);assert.deepEqual(h.images.map(digest),TEXTURES.map(x=>x.sha256));assert.deepEqual(h.rigidOffset,[.49000000953674316,0,0]);
 const r=buildRig(T,d,h,h.images.map(()=>new T.Texture()));assert.equal(r.direct.tags.size,15);assert.equal(r.historical.tags.size,140);assert.equal([...r.direct.tags.values()].filter(x=>x.action!==null).length,1);assert([...r.historical.tags.values()].every(x=>x.action===null));
 assert(r.cabinet.size.every((v,i)=>Math.abs(v-[1.295,2.053,1.045][i])<1e-7));assert(r.stand.max[0]<r.cabinet.min[0]);for(const k of ['min','max'])assert(r.sourceBounds.history[k].every((v,i)=>Math.abs(v-r.cabinet[k][i])<1e-7));
 const action=r.nearest(new T.Raycaster(new T.Vector3(-1.02,1.07,2),new T.Vector3(0,0,-1)));assert.equal(action.action,'next');assert.equal(action.originalName,'detached_drawing_panel');assert.equal(r.nearest(new T.Raycaster(new T.Vector3(.79,.915,2),new T.Vector3(0,0,-1))).action,null);
 r.selectAsset('history');assert.equal(r.nearest(new T.Raycaster(new T.Vector3(-1.02,1.07,2),new T.Vector3(0,0,-1))),null);const passive=r.nearest(new T.Raycaster(new T.Vector3(.49,1.5,2),new T.Vector3(0,0,-1)));assert(passive&&passive.asset==='history'&&passive.action===null);r.root.visible=false;assert.equal(r.nearest(new T.Raycaster(new T.Vector3(.49,1.5,2),new T.Vector3(0,0,-1))),null);
 for(const v of VIEWS){assert(fixedView('direct',v));if(v!=='detached')assert.deepEqual(fixedView('history',v),fixedView('direct',v))}
 assert.throws(()=>fixedView('history','detached'));assert.throws(()=>fixedView('fake','whole'));
 const bad=Uint8Array.from(read(ASSETS.direct.path));bad[100]^=1;await assert.rejects(decodeAsset('direct',bad,digest,inflate))
});

// Deterministic modeled native-event fields; no real browser or OS focus claim.
// Extract the exact application listener-registration and act bodies rather
// than duplicating its selection logic; exercise actual pinned r182 and GLBs.
import {OrbitControls} from '../public/vendor/three/OrbitControls.js';
import {trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss} from '../public/equipment-prototypes/06-06/current/pointer.mjs';
const app=read('/equipment-prototypes/06-06/current/app.mjs').toString('utf8');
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
 const trusted=(e,target,w=false)=>trustedAt(e,target)&&e.target===target?gate(null,w):null;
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
async function actualRig(){const d=await decodeAsset('direct',read(ASSETS.direct.path),digest,inflate),h=await decodeAsset('history',read(ASSETS.history.path),digest,inflate);return buildRig(T,d,h,h.images.map(()=>new T.Texture()))}
function model(rig){return makeModeled(T,OrbitControls,rig,fixedView,trustedAt,pointerCanvasPoint,guardCanvasPointers,bindNativeOrbitPointers,bindGestureDeparture,sourceStorageEvent,nativeLoss,custody())}
function begin(r,pointerType='mouse'){r.point('pointerdown',{pointerType});assert.equal(r.down()?.hit.originalName,'detached_drawing_panel');assert.equal(r.down()?.hit.nodeIndex,1);assert.equal(r.down()?.hit.action,'next');assert.equal(r.orbit._pointers.length,1)}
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

test('nested native chooser is independently bounded by its flex label without hiding horizontal overflow (modeled layout)',()=>{
 const css=read('/equipment-prototypes/06-06/current/station.css').toString(),html=read('/equipment-prototypes/06-06/current/index.html').toString();
 assert.match(html,/<label>Choose exact journal <input type="file" id="nslab-file" accept="\.json,application\/json"><\/label>/);
 const sourceRule=text=>{const m=text.match(/#nslab-file\s*\{([^}]*)\}/);if(!m)return null;return Object.fromEntries(m[1].split(';').filter(Boolean).map(s=>s.trim().split(':').map(v=>v.trim())))};
 const check=text=>{const r=sourceRule(text);assert.deepEqual(r,{'min-width':'0','max-width':'100%'});assert.match(text,/\*\{box-sizing:border-box\}/);return r};
 check(css);assert.throws(()=>check(css.replace('#nslab-file{min-width:0;max-width:100%}','#nslab-file{min-width:0;max-width:none}')));assert.throws(()=>check(css.replace('#nslab-file{min-width:0;max-width:100%}','#nslab-file{overflow:hidden}')));
 // Exact previous native 320 viewport witness: 305 client, 285 label at
 // x=10, and 337 document extent. Model the intrinsic 327px child and
 // its specified border-box percentage limit rather than claiming browser reflow.
 const client=305,labelWidth=285,labelX=10,intrinsic=327;
 assert.equal(labelX+intrinsic,337);assert(labelX+intrinsic>client);
 const bounded=Math.min(intrinsic,labelWidth);assert.equal(labelX+bounded,295);assert(labelX+bounded<=client);
});
