
// Actual common native source geometry and optional single-scene camera.
// Not WebGL screenshots or a mounted specimen; those are separate gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/three.module.js';
import {createSourceInspection,SOURCE_INSPECTION_LAYER} from '../public/equipment-prototypes/08-02/current/pcb-inspection.mjs';
import {pcb64D} from '../public/simulations/foundry/cleanroom-64d-pcb-artwork.js';
import {nominal64DPlanPair,pcbToDisplayPlanUm} from '../public/simulations/foundry/cleanroom-64d-pcb-plan.js';

function make(){const scene=new T.Scene(),machine=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial()),picks=[];scene.add(machine);
 let invalidation=0;const view=createSourceInspection(T,scene,{onPick:p=>picks.push(p),invalidate:()=>invalidation++});
 return {scene,machine,view,picks,invalidations:()=>invalidation};}
const exact=(actual,expected)=>{for(const [k,v] of Object.entries(expected))assert.deepEqual(actual[k],v,k);};
function click(view,kind,id){
 const p=view.witnessPoint(kind,id);assert.ok(p,kind+' '+id);
 const pick=view.pickNDC(p.x,p.y);assert.ok(pick,kind+' '+id);return pick;
}
test('optional source view preserves one caller scene, native metres, independent layer and exact retained machine',()=>{
 const {scene,machine,view,invalidations}=make(),initial=machine.matrix.clone();
 assert.equal(scene.children.length,5);assert.equal(machine.layers.mask,1);assert.throws(()=>createSourceInspection(T,scene),/One source demonstration/);
 assert.equal(view.camera.layers.mask,1<<SOURCE_INSPECTION_LAYER);assert.equal(view.group.visible,false);
 assert.equal(view.group.scale.toArray().join(),'1,1,1');
 assert.equal(view.witnessPoint('landing',1),null);assert.equal(view.pickNDC(0,0),null);
 assert.equal(view.setActive(true),true);assert.equal(view.group.visible,true);
 view.group.traverse(o=>assert.equal(o.layers.mask,1<<SOURCE_INSPECTION_LAYER));
 for(const light of scene.children.filter(o=>o.isLight))assert.equal(light.layers.mask,1<<SOURCE_INSPECTION_LAYER);
 assert.equal(view.setActive(false),true);assert.equal(view.group.visible,false);assert.equal(machine.matrix.equals(initial),true);
 assert.equal(view.pickNDC(0,0),null);assert.ok(invalidations()>0);
 const owned=new Set();view.group.traverse(o=>{if(o.geometry)owned.add(o.geometry);if(o.material)owned.add(o.material);});
 const counts=new Map([...owned].map(o=>[o,0]));for(const o of owned)o.addEventListener('dispose',()=>counts.set(o,counts.get(o)+1));
 let borrowed=0;machine.geometry.addEventListener('dispose',()=>borrowed++);
 view.dispose();view.dispose();assert.equal(scene.children.length,1);assert.equal(scene.children[0],machine);
 assert.equal(borrowed,0);assert.ok([...counts.values()].every(n=>n===1));
 assert.equal(view.audit(),null);assert.equal(view.setActive(true),false);assert.equal(view.witnessPoint('landing',1),null);const next=createSourceInspection(T,scene);next.dispose();assert.equal(scene.children.length,1);
});
test('all128 author/face choices and actual D17 source surface rays follow shared nominal pair; no operation',()=>{
 const {view,picks}=make();view.setActive(true);view.viewport(744,605);view.setView('landing');
 for(const f of ['top','bottom'])for(let ch=1;ch<=64;ch++){
  assert.equal(view.setSelection(ch,f),true);const p=click(view,'landing',ch),expected=nominal64DPlanPair(ch,f);
  exact(p,expected);assert.equal(p.selectedLayer,'top');assert.equal(p.selectedSourceRole,'D17 intended landing');
  assert.equal(p.operationQualified,false);assert.equal(p.bondCreated,false);assert.equal(p.actualEndpointDeltaZUm,null);
  assert.equal(view.audit().lastPick,p);assert.equal(view.audit().channel,ch);
 }
 assert.equal(picks.length,128);view.setSelection(1,'top');assert.equal(view.audit().lastPick,null);
 // Real adjacent source ray updates selection without a data-state mutation.
 const q=click(view,'landing',2);assert.equal(q.channel,2);assert.equal(view.audit().channel,2);
 assert.equal(view.audit().lastPick,q);
 view.setView('top');assert.equal(view.pickNDC(0,.99),null);assert.equal(picks.at(-1),null);assert.equal(view.audit().lastPick,null);view.dispose();
});
test('actual top and bottom D11 copper rays for all128 choices and source mask scope',()=>{
 const {view}=make();view.setActive(true);view.setView('connector');
 for(const f of ['top','bottom'])for(let ch=1;ch<=64;ch++){
  view.setSelection(ch,f);const p=click(view,'connector',ch);exact(p,nominal64DPlanPair(ch,f));
  assert.equal(p.selectedLayer,f);assert.equal(p.selectedSourceRole,'D11 connector land');
 }
 assert.equal(view.setMask('bottom',false),true);assert.equal(view.audit().bottomMask,false);
 assert.equal(view.setMask('bottom',true),true);assert.equal(view.audit().bottomMask,true);
 assert.equal(view.setMask('wrong',true),false);assert.equal(view.setMask('top',1),false);
 view.dispose();
});
test('all 65 exact nominal drill openings from both actual source planes; no barrel hit, no edge',()=>{
 const {view}=make();view.setActive(true);view.viewport(744,605);view.setDrillOnly(true);
 for(const f of ['top','bottom']){
  view.setView(f);for(const d of pcb64D.sourceGeometry.drills){
   const p=click(view,'drill',d.id);assert.equal(p.kind,'source-dry-drill-opening');assert.equal(p.layer,f);assert.equal(p.sourceDrillId,d.id);
   assert.equal(p.diameterUm,d.diameterUm);assert.deepEqual(p.displayCenterUm,pcbToDisplayPlanUm(d.centerUm));
   assert.equal(p.channel===null,d.tool==='T02');if(d.tool==='T01'){const source=pcb64D.landings.find(l=>l.drillCenterUm.every((v,i)=>v===d.centerUm[i]));assert.equal(p.channel,source.side==='L'?source.row:65-source.row);}assert.equal(p.operationQualified,false);assert.equal(p.bondCreated,false);
   assert.equal(p.conductiveEdge,null);assert.equal(p.measuredElectricalContinuity,false);
  }
 }
 assert.equal(view.witnessPoint('connector',1),null);view.setDrillOnly(false);assert.equal(view.witnessPoint('drill','T02@65'),null);
 view.dispose();
});
test('source camera fit remains metric in all views and three aspect ratios; source overlay is a depth-labelled plan guide',()=>{
 const {view}=make();view.setActive(true);
 for(const dims of [[1300,985],[375,450],[800,800]]){
  view.viewport(...dims);
  for(const mode of ['top','bottom','oblique','landing','connector']){
   view.setSelection(64,'bottom');view.setView(mode);const a=view.audit(),[p,q]=a.fit.bounds;
   let maximum=0;for(const x of [p[0],q[0]])for(const y of [p[1],q[1]])for(const z of [p[2],q[2]]){const v=new T.Vector3(x,y,z).project(view.camera);maximum=Math.max(maximum,Math.abs(v.x),Math.abs(v.y));}
   assert.ok(maximum<=.8500001,[dims,mode,maximum]);assert.ok(Math.abs(a.fit.fieldWidthMm/a.fit.fieldHeightMm-dims[0]/dims[1])<1e-12);
   assert.equal(a.guideDisplayOffsetUm,2);assert.equal(a.actualRegisteredPose,null);assert.equal(a.actualEndpointDeltaZUm,null);assert.equal(a.bondCreated,false);
   assert.deepEqual(a.unitScale,[1,1,1]);
  }
 }
 assert.equal(view.viewport(0,10),false);assert.equal(view.viewport(NaN,10),false);assert.equal(view.setView('invalid'),false);assert.equal(view.setSelection(0,'top'),false);
 assert.equal(view.pickNDC(2,0),null);view.theme(true);view.theme(false);view.dispose();
});

import {registerHooks} from 'node:module';
import {createSessionStore,applyDurably,snapshotSession,acquireEditorLease,STORAGE_KEY} from '../public/equipment-prototypes/08-02/current/session.mjs';
class Memory{
 constructor(){this.values=new Map();this.writes=0;}
 get length(){return this.values.size;}key(i){return [...this.values.keys()][i]??null;}
 getItem(k){return this.values.get(k)??null;}setItem(k,v){this.values.set(k,v);this.writes++;}
}
test('actual app bridge refuses machine, specimen and imported operations while source read-only view is active; normal return keeps canonical history',async()=>{
 const storage=new Memory(),seed=createSessionStore(storage);let current=seed.initial,clock=0;
 for(const a of [{type:'power'},{type:'programKey',key:'plus'},{type:'programKey',key:'save'},{type:'programKey',key:'enter'},{type:'mount'},{type:'aim',index:0},{type:'press'},{type:'release',recordProgram:true},{type:'aim',index:1},{type:'press'},{type:'release',recordProgram:true},{type:'mount'}]){
  const r=applyDurably(current,{...a,now:clock+=1000},seed);assert.equal(r.ok,true,r.notice);current=r.session;
 }
 const raw=storage.getItem(STORAGE_KEY),writes=storage.writes,run=snapshotSession(current);
 assert.equal(current.device.assembly.revision,1);assert.equal(run.setup.mounted,false);
 // This test exercises actual app and durable state with an injected scene
 // adapter. Genuine WebGL/source ray and actual browser are separate tests.
 const base=new URL('../public/equipment-prototypes/08-02/current/',import.meta.url),app=new URL('app.mjs?source-inspection-test',base).href;
 const planUrl=new URL('../public/simulations/foundry/cleanroom-64d-pcb-plan.js',import.meta.url).href;
 const sceneSource='import {nominal64DPlanPair} from '+JSON.stringify(planUrl)+';export async function buildScene(){let active=false,pair=null;return {sync(){},restoreParkedPose(){},cyclePoseReady(){return true},setProgramMemory(){},checkGraphicsAvailable(){return true},sourceActive(){return active},openSource(ch,face){pair=nominal64DPlanPair(ch,face);active=true;return {ok:true,notice:"source demonstration"}},closeSource(){active=false;return true},sourceSelect(ch,face){pair=nominal64DPlanPair(ch,face);return true},audit(){return {sourceInspection:active?{mode:"top",face:pair.face,channel:pair.channel,pair,fit:{fieldWidthMm:25,fieldHeightMm:15,viewedLayer:"top"},topMask:true,bottomMask:true,drillOnly:false}:null}}}}';
 const hook=registerHooks({resolve(spec,ctx,next){return spec==='./scene.mjs'&&ctx.parentURL===app?{url:'data:text/javascript,'+encodeURIComponent(sceneSource),shortCircuit:true}:next(spec,ctx);}});
 const nodes=new Map(),ctx=new Proxy({},{get:()=>()=>{}});
 function node(id){if(!nodes.has(id))nodes.set(id,{value:id==='compat-channel'?'1':id==='compat-face'?'top':'',width:520,height:180,textContent:'',classList:{toggle(){}},setAttribute(){},replaceChildren(){},append(){},remove(){},scrollIntoView(){},getContext(){return ctx}});return nodes.get(id);}
 const savedGlobals=new Map(),set=(key,value)=>{savedGlobals.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,writable:true,configurable:true})};
 const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;let exported=null;
 const locks=navigator.locks??(()=>{let held=false;return {request(key,opts,fn){if(held)return Promise.resolve(fn(null));held=true;return Promise.resolve(fn({name:key})).finally(()=>{held=false});}}})();
 const oldLocks=Object.getOwnPropertyDescriptor(navigator,'locks');if(!navigator.locks)Object.defineProperty(navigator,'locks',{value:locks,configurable:true});
 const events=new Map();
 try{
  const keys=Object.fromEntries(['down','stitch','enter','escape','add'].map(k=>[k,{dataset:{programKey:k}}]));
  set('document',{getElementById:node,documentElement:{},querySelectorAll:selector=>selector==='[data-program-key]'?Object.values(keys):[],fonts:{ready:Promise.resolve()},createElement:()=>({click(){}})});
  set('window',globalThis);set('addEventListener',(k,f)=>events.set(k,f));set('getComputedStyle',()=>({getPropertyValue:()=>''}));set('Option',class{constructor(t,v){this.text=t;this.value=v}});set('localStorage',storage);
  URL.createObjectURL=blob=>{exported=blob;return 'blob:test-source';};URL.revokeObjectURL=()=>{};
  await import(app);
  for(let i=0;i<100&&!globalThis.wedgeAudit;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(globalThis.wedgeAudit().leaseOwner,true);
  node('source-open').onclick();assert.match(node('source-view-note').textContent,/SOURCE DESIGN · READ-ONLY/);
  assert.equal(node('source-open').disabled,true);
  node('source-channel').onchange({target:{value:'64'}});node('source-face').onchange({target:{value:'bottom'}});
  assert.match(node('compat-result').textContent,/author connector channel 64.*Intan acquisition channel 32/);
  assert.match(node('source-map').textContent,/Ch 64 · bottom.*PCB-R01/);
  node('power').onclick();assert.match(node('status').textContent,/read-only source demonstration/);
  node('load-example').onclick();assert.match(node('status').textContent,/Source demonstration is read-only/);
  let reads=0;const file={value:'other.json',files:[{size:1,text:async()=>{reads++;return '{}';}}]};
  await node('import').onchange({target:file});assert.equal(reads,0);
  node('trial').onclick();assert.match(node('status').textContent,/read-only source demonstration/);
  assert.equal(storage.getItem(STORAGE_KEY),raw);assert.equal(storage.writes,writes);assert.equal(storage.length,1);
  node('run-export').onclick();assert.deepEqual(JSON.parse(await exported.text()),run);
  node('source-close').onclick();assert.equal(globalThis.wedgeAudit().scene.sourceInspection,null);assert.match(node('source-pick').textContent,/Returned to the instrument/);
  node('power').onclick();assert.notEqual(storage.getItem(STORAGE_KEY),raw);assert.equal(storage.writes,writes+1);
  assert.equal(globalThis.wedgeAudit().revision,1);assert.equal(globalThis.wedgeAudit().accepted,1);
  // Ordinary accessible controls on a fresh teaching coupon, same actual
  // app and durable store. The injected scene is not a rendered witness.
  node('load-example').onclick();node('power').onclick();node('mount').onclick();
  const literal=()=>JSON.parse(storage.getItem(STORAGE_KEY));
  const audit=()=>globalThis.wedgeAudit(),bank=literal().programBank;
  const checkTrialOnly=(before,after)=>{
   const {events:oldEvents,...oldState}=before.activeRun,{events:newEvents,...newState}=after.activeRun;
   assert.deepEqual(after.programBank,before.programBank);
   assert.deepEqual(newState,oldState);
   assert.deepEqual(newEvents.slice(0,-1),oldEvents);
   assert.equal(newEvents.length,oldEvents.length+1);
   const event=newEvents.at(-1);
   assert.equal(event.action,'trial');assert.equal(event.payload.type,'trial');assert.equal(event.ok,true);
   assert.equal(event.phaseBefore,'reset');assert.equal(event.phaseAfter,'reset');
   assert.equal(event.revisionBefore,0);assert.equal(event.revisionAfter,0);
   assert.equal(event.notice,'Virtual route evaluated; the assembly is unchanged.');
   assert.deepEqual(snapshotSession(createSessionStore(storage).initial),after.activeRun);
  };
  assert.equal(audit().revision,0);assert.equal(audit().phase,'reset');
  assert.equal(node('trial').textContent,'Check clearance');
  node('trial').onclick();assert.match(node('result').textContent,/^Clearance passes · 26\.10 µm minimum gap/);
  assert.equal(audit().result.ok,true);
  const pair=audit().result;
  for(let i=0;i<3;i++)keys.down.onclick();
  keys.stitch.onclick();keys.enter.onclick();
  assert.equal(audit().program.config.wires[0].channels.length,3);
  assert.equal(node('trial').textContent,'Check selected pair');
  assert.match(node('result').textContent,/Full multi-wire\/stitch schedule not evaluated or executable/);
  let beforeTrial=literal();node('trial').onclick();checkTrialOnly(beforeTrial,literal());
  assert.deepEqual(audit().result,pair);
  assert.match(node('result').textContent,/^Two-pad teaching comparator passes · 26\.10 µm minimum gap.*Full multi-wire\/stitch schedule not evaluated or executable\.$/);
  node('apex').onchange({target:{valueAsNumber:120}});beforeTrial=literal();node('trial').onclick();checkTrialOnly(beforeTrial,literal());
  assert.equal(audit().result.ok,false);
  assert.match(node('result').textContent,/^Two-pad teaching comparator blocked · -12\.30 µm minimum gap.*Full multi-wire\/stitch schedule not evaluated or executable\.$/);
  node('apex').onchange({target:{valueAsNumber:160}});
  node('semi').onclick();assert.match(node('status').textContent,/multi-wire\/stitch schedules/i);
  assert.equal(audit().phase,'reset');assert.equal(audit().revision,0);assert.equal(audit().accepted,0);assert.equal(audit().pending,false);
  keys.escape.onclick();assert.equal(node('trial').textContent,'Check clearance');
  // Separate added wire is programming-only too, never a complete preview.
  assert.equal(audit().program.config.wires.length,1);
  keys.add.onclick();assert.equal(audit().program.config.wires.length,2);
  beforeTrial=literal();node('trial').onclick();checkTrialOnly(beforeTrial,literal());
  assert.match(node('result').textContent,/^Two-pad teaching comparator passes.*not evaluated or executable\.$/);
  node('semi').onclick();assert.match(node('status').textContent,/multi-wire\/stitch schedules/i);
  assert.equal(audit().revision,0);assert.equal(audit().accepted,0);assert.equal(audit().pending,false);
  assert.deepEqual(literal().programBank,bank);
  keys.escape.onclick();node('trial').onclick();
  assert.match(node('result').textContent,/^Clearance passes · 26\.10 µm minimum gap/);
  assert.equal(node('result').textContent.includes('not evaluated or executable'),false);
  node('apex').onchange({target:{valueAsNumber:120}});node('trial').onclick();
  assert.match(node('result').textContent,/^Route blocked · -12\.30 µm minimum gap/);
  assert.equal(node('result').textContent.includes('not evaluated or executable'),false);
  assert.deepEqual(literal().programBank,bank);
 }finally{
  events.get('pagehide')?.();hook.deregister();URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke;
  for(const k of ['wedgeAudit','wedgeControlPoint','wedgeInventoryWitness','wedgeSourcePoint','wedgeManualPressurePoint','wedgeFixturePoint','wedgeOpticalPoint','wedgeLCDGlyph'])delete globalThis[k];
  if(oldLocks)Object.defineProperty(navigator,'locks',oldLocks);else if(Object.hasOwn(navigator,'locks'))delete navigator.locks;
  for(const [k,d] of savedGlobals)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];
 }
});
