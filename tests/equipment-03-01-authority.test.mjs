import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three/three.module.js';
import {engine,empty,STORE,PINS,LIMIT,HARD_LIMIT,reserve,terminal} from '../public/equipment/03-01/current/state.mjs';
import {sha,store,corruptStore,forensicBytes,StorageReadDenied} from '../public/equipment/03-01/current/session.mjs';
import {loadRig,pose,applyPose,applyTransition,nodeAction,VIEWS} from '../public/equipment/03-01/current/rig.mjs';
import {makeExterior,firstVisibleHit,EXTERIOR_VIEWS} from '../public/equipment/03-01/current/exterior.mjs';
const base=new URL('../public/equipment/03-01/',import.meta.url);
const bytes=await readFile(new URL('bjd-1800-witness.glb',base)),src=await readFile(new URL('solver.mjs',base)),app=await readFile(new URL('current/app.mjs',base),'utf8');
assert.equal(await sha(bytes),PINS.modelSha256);assert.equal(await sha(src),PINS.solverSha256);
const model=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),solver=await import('data:text/javascript;base64,'+src.toString('base64')),e=engine(solver);
const go=(...types)=>types.reduce((j,type)=>e.append(j,{type}),empty()),mounted=e.serialize(go('cover','transfer','observe')),adv='invalid raw '+String.fromCharCode(0,0xd800,13,10,0xdc00)+' profile';
function memory(raw=null){let saved=raw,writes=0,reads=0,denied=false,denyAfterWrite=false,quota=false;
 return {getItem(k){assert.equal(k,STORE);reads++;if(denied)throw Error('Mock storage read denied');return saved},setItem(k,v){assert.equal(k,STORE);if(quota)throw Error('Mock quota');writes++;saved=v;if(denyAfterWrite)denied=true},
 get raw(){return saved},get reads(){return reads},get writes(){return writes},external:v=>saved=v,deny:v=>denied=v,denyAfterWrite:v=>denyAfterWrite=v,quota:v=>quota=v};
}
function fakeDOM(){
 const elements=new Map(),selectors={};
 function element(id=''){const x={id,textContent:'',innerHTML:'',dataset:{},hidden:false,disabled:false,value:'',placeholder:'',style:{},children:[],attrs:{},
   replaceChildren(){this.children=[];this.innerHTML=''},append(...nodes){this.children.push(...nodes)},setAttribute(k,v){this.attrs[k]=v;if(k==='hidden')this.hidden=true},removeAttribute(k){delete this.attrs[k];if(k==='hidden')this.hidden=false},classList:{toggle(){}},
   addEventListener(k,fn){this[k+'Handler']=fn},querySelector(sel){return get('form-button')},getBoundingClientRect(){return {x:0,y:0,width:900,height:675,toJSON(){return {x:0,y:0,width:900,height:675}}}}};return x}
 const get=id=>{if(!elements.has(id))elements.set(id,element(id));return elements.get(id)};
 const writers=['cover','transfer','observe','resume','recover','form-button'].map(get);
 const pockets=Array.from({length:6},(_,i)=>{const a=get('pocket'+(i+1));a.dataset.pocket=String(i+1);return a});
 const angles=[0,45,60].map(n=>{const a=get('angle'+n);a.dataset.angle=String(n);return a});
 const extras=['source','refined'].map(mode=>{const a=get('exterior-'+mode);a.dataset.exterior=mode;return a});
 const views=['overview','front','rear','side','quarter','carrier','top','cradle','optical','rack','module','cabinet','chamber'].map(mode=>{const a=get('view-'+mode);a.dataset.view=mode;return a});
 selectors['[data-write], [data-pocket], [data-angle]']=[...writers,...pockets,...angles];
 selectors['[data-exterior]']=extras;selectors['[data-view], #labels-toggle']=[...views,get('labels-toggle')];selectors['[data-pocket]']=pockets;selectors['[data-angle]']=angles;
 selectors['[data-pocket], [data-angle]']=[...pockets,...angles];selectors['[data-view]']=views;
 const canvas=get('canvas');canvas.width=900;canvas.height=675;
 return {get,query:sel=>selectors[sel]??[],document:{getElementById:get,querySelectorAll:sel=>selectors[sel]??[],createElement:()=>element()}};
}
const cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);assert.ok(i>=0&&j>i,a);return app.slice(i,j)};
const line=prefix=>{const l=app.split('\n').find(s=>s.startsWith(prefix));assert.ok(l,prefix);return l};
const startup=app.slice(app.lastIndexOf('(async()=>{')).trim().replace(/;$/,'');
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
// Execute exact app functions, exact startup IIFE and exact source-bound
// engine/rig/store with a minimal DOM/scene-render adapter. This is not browser QA.
const code=`
const $=x=>document.getElementById(x),all=x=>[...document.querySelectorAll(x)],canvas=$('canvas'),VIEWPOINTS={...VIEWS,...EXTERIOR_VIEWS};
${line('let e=null,session=null')}
const handlers={},window={addEventListener(n,h){handlers[n]=h}},confirm=()=>true;const downloads=[];const download=raw=>downloads.push({raw,forensic:false}),downloadForensic=raw=>downloads.push({raw,forensic:true});
const q=new T.Raycaster(),pointer=new T.Vector2();let leaseRequests=0,releases=0;const renders=[];
${cut('function authority(','function mm(')}
${cut('function mm(','function theme(')}
${cut('function setExterior(','let labelRects=')}
${cut("$('export').addEventListener(", "function applyImported(")}
${cut("$('repair-journal').addEventListener(", "window.addEventListener('pagehide'")}
${line("window.addEventListener('storage'")}
${cut('function auditTargets(','(async()=>{')}
function requestDraw(){}
async function acquire(){leaseRequests++;return grantLease?{release(){releases++}}:null}
async function initGraphics(b){rig=await loadRig(T,b);exterior=makeExterior(T,rig);rig.root.visible=false;grid=new T.GridHelper(4,40);grid.visible=false;exterior.setMode('refined');
 scene={background:new T.Color(0x777777)};camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);camera.position.fromArray(VIEWS.overview.p);camera.lookAt(new T.Vector3(...VIEWS.overview.t));camera.updateMatrixWorld(true);orbit={target:new T.Vector3(...VIEWS.overview.t)};
 renderer={render(){renders.push({s:s?.custody??null,unknownSaved,root:rig.root.visible,grid:grid.visible,canvas:canvas.style.visibility??''})},getContext(){return{isContextLost:()=>false,getError:()=>0,NO_ERROR:0}}};
}
await ${startup};
return {audit:()=>window.bts0301Audit(),action:c=>doCommand(c),storage:k=>handlers.storage({key:k}),repair:()=>$('repair-journal').clickHandler({isTrusted:true}),exportRaw:()=>$('export').clickHandler({isTrusted:true}),downloads,mode:m=>setExterior(m),renders,counts:()=>({leaseRequests,releases}),root:()=>({source:rig.root.visible,grid:grid.visible,canvas:canvas.style.visibility,mode:exterior.mode})};
`;
const runExact=new AsyncFunction('document','localStorage','grantLease','engine','empty','STORE','LIMIT','HARD_LIMIT','reserve','terminal','store','corruptStore','StorageReadDenied','loadPinnedSources','T','loadRig','makeExterior','firstVisibleHit','pose','applyPose','applyTransition','nodeAction','VIEWS','EXTERIOR_VIEWS',code);
async function launch(storage,grant=true){const dom=fakeDOM(),r=await runExact(dom.document,storage,grant,engine,empty,STORE,LIMIT,HARD_LIMIT,reserve,terminal,store,corruptStore,StorageReadDenied,()=>Promise.resolve([model,solver]),T,loadRig,makeExterior,firstVisibleHit,pose,applyPose,applyTransition,nodeAction,VIEWS,EXTERIOR_VIEWS);return {...r,dom}}
function unknown(r,{denied=false,repair=false,raw=null,mode='refined'}={}){
 const a=r.audit(),d=r.dom.get;
 assert.equal(a.unknownSaved,true);assert.equal(a.storageDenied,denied);assert.equal(a.writer,false);assert.equal(a.repairOnly,repair);
 assert.equal(a.state,null);assert.equal(a.source,null);assert.equal(a.exterior,null);assert.equal(a.inspection,null);assert.deepEqual(a.targets,{});assert.deepEqual(a.detailTargets,{});assert.equal(a.raw,raw);
 assert.deepEqual(r.root(),{source:false,grid:false,canvas:'hidden',mode});assert.equal(d('sequence').textContent,'REV —');
 assert.equal(d('custody-status').textContent,'Unknown');assert.equal(d('cover-status').textContent,'Unknown');assert.equal(d('sample').value,'');assert.equal(d('diameter').value,'');
 assert.equal(d('geometry').hidden,true);assert.equal(d('chart').hidden,true);assert.equal(d('geometry').innerHTML,'');assert.equal(d('chart').innerHTML,'');assert.equal(d('journal').children.length,0);assert.equal(d('labels').children.length,0);
 assert.equal(d('cells').textContent,'—');assert.equal(d('obs-id').textContent,'—');assert.equal(d('viewport-fault').hidden,false);
 for(const id of ['cover','transfer','observe','import','reset-journal','sample','diameter','exterior-refined','exterior-source','view-carrier','labels-toggle'])assert.equal(d(id).disabled,true,id);
 assert.equal(d('repair-journal').hidden,!repair);assert.equal(d('repair-journal').disabled,!repair);
 assert.equal(d('export').disabled,raw===null);
}
test('exact denied startup app branch keeps true mounted saved state inaccessible, no scene or export/writer/repair',async()=>{
 const m=memory(mounted);m.deny(true);const r=await launch(m);unknown(r,{denied:true});
 assert.deepEqual(r.counts(),{leaseRequests:0,releases:0});assert.equal(m.writes,0);assert.equal(m.raw,mounted);
 assert.ok(r.renders.every(x=>x.s===null&&!x.root&&!x.grid));
 m.deny(false);r.storage(null);unknown(r,{denied:true});assert.equal(m.writes,0);
 const reload=await launch(m);const a=reload.audit();assert.equal(a.raw,mounted);assert.equal(a.state.custody,'seated');assert.equal(a.state.cover,'open');assert.equal(a.state.sequence,3);assert.equal(a.writer,true);
 assert.equal(reload.root().source,true);assert.equal(reload.root().grid,true);assert.equal(reload.dom.get('chart').hidden,false)
});
test('exact readable corrupt startup is unknown repair-only, forensic code units preserved, quota refusal and explicit repair',async()=>{
 const m=memory(adv),r=await launch(m);unknown(r,{repair:true,raw:adv});assert.equal(m.writes,0);
 assert.equal(r.dom.get('export').textContent,'Export retained raw · UTF-16LE');
 assert.deepEqual(Array.from(forensicBytes(adv)),Array.from(Buffer.from(adv,'utf16le')));
 m.quota(true);r.repair();unknown(r,{repair:true,raw:adv});assert.equal(m.writes,0);assert.match(r.dom.get('action-status').textContent,/Repair refused/);
 m.quota(false);r.repair();const a=r.audit();assert.equal(a.writer,true);assert.equal(a.unknownSaved,false);assert.equal(a.state.sequence,0);assert.equal(a.state.custody,'parked');assert.equal(a.state.cover,'closed');assert.equal(a.raw,e.serialize(empty()));
 assert.equal(r.root().source,true);assert.equal(r.root().grid,true);assert.equal(r.dom.get('chart').hidden,false);assert.equal(m.writes,1);
});
test('exact active denied CAS releases writer, removes stale geometry/report/raw and recovers only on new readable reload',async()=>{
 const m=memory(mounted),r=await launch(m);assert.equal(r.audit().writer,true);r.mode('source');m.deny(true);r.action({type:'transfer'});
 unknown(r,{denied:true,mode:'source'});assert.equal(r.counts().releases,1);assert.equal(m.raw,mounted);assert.equal(m.writes,0);
 m.deny(false);r.storage(null);unknown(r,{denied:true,mode:'source'});const reload=await launch(m);assert.equal(reload.audit().raw,mounted);assert.equal(reload.audit().state.custody,'seated');assert.equal(reload.audit().state.sequence,3)
});
test('active denied corrupt repair drops its prior retained raw and repair authority until a fresh readable load',async()=>{
 const m=memory(adv),r=await launch(m);unknown(r,{repair:true,raw:adv});m.deny(true);r.repair();unknown(r,{denied:true});
 assert.equal(m.raw,adv);assert.equal(m.writes,0);assert.equal(r.counts().releases,1);
 m.deny(false);r.storage(null);unknown(r,{denied:true});const reload=await launch(m);unknown(reload,{repair:true,raw:adv});
});
test('export rechecks current accessible bytes, never exports a formerly readable cached raw after denial',async()=>{
 for(const [raw,grant,forensic] of [[mounted,true,false],[mounted,false,false],[adv,true,true]]){
  const m=memory(raw),r=await launch(m,grant);r.exportRaw();assert.deepEqual(r.downloads,[{raw,forensic}]);
  m.deny(true);r.exportRaw();unknown(r,{denied:true});assert.equal(r.downloads.length,1);assert.equal(m.writes,0);
 }
});
test('exact key-null clear event revokes writer and invalidates peer replay without stale export',async()=>{
 for(const grant of [true,false]){
  const m=memory(mounted),r=await launch(m,grant);assert.equal(r.audit().writer,grant);assert.equal(r.audit().state.custody,'seated');
  m.external(null);r.storage(null);unknown(r);assert.equal(m.writes,0);assert.equal(r.counts().releases,grant?1:0);
  const reload=await launch(m);assert.equal(reload.audit().state.sequence,0);assert.equal(reload.audit().state.custody,'parked');assert.equal(reload.audit().raw,null)
 }
 const m=memory(mounted),r=await launch(m);m.external(adv);r.storage(STORE);unknown(r,{raw:adv});assert.equal(r.audit().repairOnly,false);assert.equal(r.dom.get('export').disabled,false)
});
test('storage readback denial after actual successful set cannot claim a known commit; reload reveals exact underlying bytes',async()=>{
 const m=memory(mounted),r=await launch(m);m.denyAfterWrite(true);r.action({type:'transfer'});unknown(r,{denied:true});assert.equal(m.writes,1);
 const actual=e.replay(e.parse(m.raw));assert.equal(actual.sequence,4);assert.equal(actual.custody,'parked');assert.equal(actual.cover,'open');
 m.deny(false);m.denyAfterWrite(false);const reload=await launch(m);assert.equal(reload.audit().raw,m.raw);assert.equal(reload.audit().state.sequence,4)
});
test('forensic serializer is exact for NUL, lone high and low surrogates, CRLF; ordinary Blob normalizes',async()=>{
 const units=Array.from({length:adv.length},(_,i)=>adv.charCodeAt(i)),raw=forensicBytes(adv);
 const expected=new Uint8Array(units.flatMap(x=>[x&255,x>>>8]));assert.deepEqual(raw,expected);
 const normalized=new TextDecoder().decode(await new Blob([adv]).arrayBuffer());assert.notEqual(normalized,adv);assert.ok(units.includes(0xd800)&&units.includes(0xdc00));
 assert.deepEqual(new Uint8Array(await new Blob([raw]).arrayBuffer()),expected);assert.throws(()=>forensicBytes(null),/No retained/);
});
test('session and repair distinguish denied reads from readable conflict and keep exact bytes on ordinary quota',()=>{
 let m=memory(mounted),owner=store(e,m);m.deny(true);assert.throws(()=>owner.append({type:'transfer'}),StorageReadDenied);assert.equal(owner.readDenied(),true);assert.equal(owner.lost(),true);assert.equal(m.writes,0);
 m=memory(mounted);owner=store(e,m);m.external(null);assert.throws(()=>owner.current(),/changed/);assert.equal(owner.lost(),true);assert.equal(owner.readDenied(),false);
 m=memory(adv);const repair=corruptStore(e,m,adv);m.quota(true);assert.throws(()=>repair.repair(),/quota/);assert.equal(repair.raw(),adv);assert.equal(repair.lost(),false);assert.equal(repair.readDenied(),false);
 m.quota(false);m.deny(true);assert.throws(()=>repair.repair(),StorageReadDenied);assert.equal(repair.readDenied(),true);assert.equal(repair.lost(),true);assert.equal(m.writes,0);
 assert.throws(()=>store(e, {getItem(){throw Error('denied')}}),StorageReadDenied)
});
