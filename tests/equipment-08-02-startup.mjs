import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import * as T from '../public/vendor/three/three.module.js';
import {createStartupScope,disposeOwnedGraph} from '../public/equipment-prototypes/08-02/current/startup-resources.mjs';
import {detailedModel} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {createSessionStore,applyDurably,assemblyReceipt,snapshotSession,acquireEditorLease,STORAGE_KEY} from '../public/equipment-prototypes/08-02/current/session.mjs';

test('startup lifetime removes input before any cleanup, retires resources in safe order, continues after failure and is idempotent',()=>{
 const life=createStartupScope(),target=new EventTarget(),order=[];let inputs=0;
 life.listen(target,'test',()=>inputs++);target.dispatchEvent(new Event('test'));assert.equal(inputs,1);
 life.defer(40,'renderer',()=>order.push('renderer'));
 life.defer(60,'scene',()=>order.push('scene'));
 life.defer(70,'rig',()=>{order.push('rig');throw Error('injected cleanup fault')});
 life.defer(100,'stop',()=>{target.dispatchEvent(new Event('test'));order.push('stop')});
 const failures=life.dispose();assert.deepEqual(order,['stop','rig','scene','renderer']);
 assert.deepEqual(failures,[{resource:'rig',message:'injected cleanup fault'}]);assert.equal(inputs,1);
 assert.deepEqual(life.dispose(),failures);assert.equal(order.length,4);assert.throws(()=>life.defer(1,'late',()=>{}),/ownership/);
});

test('private failed donor/scene graph disposes shared exact resources once, including unattached staged texture/material',()=>{
 const root=new T.Group(),g=new T.BoxGeometry(),tex=new T.Texture(),mt=new T.MeshStandardMaterial({map:tex}),extra=new T.MeshBasicMaterial(),loose=new T.Texture();
 const counts=new Map();for(const v of [g,tex,mt,extra,loose]){counts.set(v,0);v.addEventListener('dispose',()=>counts.set(v,counts.get(v)+1));}
 root.add(new T.Mesh(g,mt),new T.Mesh(g,[mt,mt]));
 disposeOwnedGraph(root,{materials:[mt,extra],textures:[tex,loose]});
 assert.deepEqual([...counts.values()],[1,1,1,1,1]);
});

test('actual source loader rejects honest HTTP failure before parse and retires a privately loaded invalid donor hierarchy',async()=>{
 let parsed=0;const loader={parseAsync:async()=>{parsed++;throw Error('unexpected parse')}};
 await assert.rejects(detailedModel(loader,{fetchAsset:async()=>new Response('unavailable',{status:503})}),/Detailed original asset unavailable \(503\)/);
 assert.equal(parsed,0);
 const html=readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8');
 const invalid=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshStandardMaterial();invalid.add(new T.Mesh(g,m));let freed=0;
 g.addEventListener('dispose',()=>freed++);m.addEventListener('dispose',()=>freed++);
 await assert.rejects(detailedModel({parseAsync:async()=>({scene:invalid})},{fetchAsset:async()=>new Response(html)}),/Missing required source mechanism/);
 assert.equal(freed,2);
});

class Memory{
 constructor(){this.values=new Map();}
 get length(){return this.values.size;} key(i){return [...this.values.keys()][i]??null;}
 getItem(k){return this.values.get(k)??null;}setItem(k,v){this.values.set(k,v);}
}
// Execute the same exact app module and actual detailedModel 503 path in
// a minimal DOM harness to prove the app's catch/lease/export bridge.
// Actual WebGL/browser resource cleanup and real Chromium Web Locks are
// separate runtime assertions in the headful browser verification.
test('actual app initialization catch retires editor on source 503, preserves accepted run and bank, and a successor can acquire',async()=>{
 const storage=new Memory(),seed=createSessionStore(storage),go=(current,a,time)=>{const r=applyDurably(current,{...a,now:time},seed);assert.equal(r.ok,true,r.notice);return r.session;};
 let current=seed.initial,clock=0;
 for(const a of [{type:'power'},{type:'programKey',key:'plus'},{type:'programKey',key:'save'},{type:'programKey',key:'enter'},{type:'mount'},{type:'aim',index:0},{type:'press'},{type:'release',recordProgram:true},{type:'aim',index:1},{type:'press'},{type:'release',recordProgram:true},{type:'mount'}])current=go(current,a,clock+=1000);
 const raw=storage.getItem(STORAGE_KEY),receipt=assemblyReceipt(current),run=snapshotSession(current);assert.equal(receipt.revision,1);assert.equal(JSON.parse(raw).programBank.revision,1);assert.equal(run.setup.mounted,false);
 const base=new URL('../public/equipment-prototypes/08-02/current/',import.meta.url),app=new URL('app.mjs?startup-test',base).href,asset=new URL('model-asset.mjs',base).href;
 const source='import {detailedModel} from '+JSON.stringify(asset)+';export async function buildScene(){return detailedModel({parseAsync(){throw Error("unexpected parse")}},{fetchAsset:async()=>{await globalThis.__startupSourceGate;return new Response("offline",{status:503});}});}';
 const replacement='data:text/javascript,'+encodeURIComponent(source);
 const hook=registerHooks({resolve(spec,ctx,next){return spec==='./scene.mjs'&&ctx.parentURL===app?{url:replacement,shortCircuit:true}:next(spec,ctx);}});
 const nodes=new Map(),ctx=new Proxy({},{get:()=>()=>{}});
 function node(id){if(!nodes.has(id))nodes.set(id,{value:id==='compat-channel'?'1':id==='compat-face'?'top':'',width:520,height:180,textContent:'',classList:{toggle(){}},setAttribute(){},replaceChildren(){},append(){},getContext(){return ctx}});return nodes.get(id)}
 const savedGlobals=new Map(),set=(key,value)=>{savedGlobals.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,writable:true,configurable:true})};
 const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;let exported=null,owner=null,releaseAsset;const assetGate=new Promise(resolve=>releaseAsset=resolve);
 // Node versions without native Web Locks still verify the same exclusive
 // lease protocol with an injected deterministic service. The browser
 // gate performs real Chromium same-origin lock transfer.
 const locks=navigator.locks??(()=>{let held=false;return {request(key,opts,fn){if(held)return Promise.resolve(fn(null));held=true;return Promise.resolve(fn({name:key})).finally(()=>{held=false});}}})();
 const oldLocks=Object.getOwnPropertyDescriptor(navigator,'locks');if(!navigator.locks)Object.defineProperty(navigator,'locks',{value:locks,configurable:true});
 try{
  set('document',{getElementById:node,documentElement:{},querySelectorAll:()=>[],fonts:{ready:Promise.resolve()},createElement:()=>({click(){}})});
  set('__startupSourceGate',assetGate);set('window',globalThis);set('addEventListener',()=>{});set('getComputedStyle',()=>({getPropertyValue:()=>''}));set('Option',class{constructor(t,v){this.text=t;this.value=v}});set('localStorage',storage);
  URL.createObjectURL=blob=>{exported=blob;return 'blob:test-startup';};URL.revokeObjectURL=()=>{};
  await import(app);
  // The source-design comparison stays readable and cannot change the
  // canonical workpiece or bank even before the checked model has arrived.
  assert.match(node('compat-result').textContent,/author connector channel 64.*cannot fit/);
  assert.match(node('compat-board').textContent,/PCB-L01.*203\.2 × 50\.8 µm.*connector row 32/);
  node('compat-channel').value='64';node('compat-channel').onchange();
  node('compat-face').value='bottom';node('compat-face').onchange();
  assert.match(node('compat-result').textContent,/author connector channel 64.*Intan acquisition channel 32 \(zero-based\)/);
  assert.match(node('compat-board').textContent,/PCB-R01.*measured continuity remain unverified/);
  assert.match(node('compat-round').textContent,/344\.753 µm planar span.*3\.547 µm.*101\.6 µm.*Round stock is not enabled/);
  assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(storage.length,1);
  // The actual source request is still held. Unseated canonical custody
  // would permit a normal-ready handoff, so refusal here specifically
  // exercises the new initialization gate.
  assert.equal(globalThis.wedgeAudit,undefined);node('load-example').onclick();
  assert.match(node('status').textContent,/Wait for the checked detailed instrument model/);
  let fileReads=0;const importInput={value:'attempted.json',files:[{size:1,text:async()=>{fileReads++;return '{}';}}]};
  await node('import').onchange({target:importInput});assert.equal(fileReads,0);assert.equal(importInput.value,'');
  assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(storage.length,1);
  node('run-export').onclick();assert.deepEqual(JSON.parse(await exported.text()),run);
  releaseAsset();
  for(let i=0;i<100&&!globalThis.wedgeAudit;i++)await new Promise(r=>setTimeout(r,5));
  const a=globalThis.wedgeAudit();assert.match(a.startupFailure,/Detailed original asset unavailable \(503\)/);
  assert.equal(a.scene,null);assert.equal(a.graphicsLost,false);assert.equal(a.leaseOwner,false);assert.equal(a.storageBlocked,true);
  assert.equal(a.programMemory.revision,1);assert.equal(a.revision,1);assert.deepEqual(a.startupCleanup,[]);assert.equal(storage.getItem(STORAGE_KEY),raw);
  assert.match(node('loading').textContent,/Machine view unavailable/);assert.equal(node('vr').disabled,true);assert.equal(node('run-export').disabled,false);
  node('export').onclick();assert.deepEqual(JSON.parse(await exported.text()),receipt);
  node('run-export').onclick();assert.deepEqual(JSON.parse(await exported.text()),run);
  node('power').onclick();assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(globalThis.wedgeAudit().revision,1);
  owner=await acquireEditorLease(locks,STORAGE_KEY);assert.equal(owner.held(),true);owner.release();owner=null;
 }finally{
  releaseAsset();owner?.release();hook.deregister();URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;
  delete globalThis.wedgeAudit;
  if(oldLocks)Object.defineProperty(navigator,'locks',oldLocks);else if(Object.hasOwn(navigator,'locks'))delete navigator.locks;
  for(const [k,d] of savedGlobals)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];
 }
});
