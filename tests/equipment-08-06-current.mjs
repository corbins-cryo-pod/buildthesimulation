import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import * as solver from '../public/equipment/08-06/pull.mjs';
import {ORIGINAL,KEY,LIMIT,SAMPLE,verifyBytes,fetchExact} from '../public/equipment-prototypes/08-06/current/identity.mjs';
import {createModel,terminal,terminalSteps,terminalAction,heldTerminalOnly} from '../public/equipment-prototypes/08-06/current/state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from '../public/equipment-prototypes/08-06/current/controller.mjs';
import {decodeOriginal,createRig,command,AUTHORED} from '../public/equipment-prototypes/08-06/current/rig.mjs';
import {layoutLabels,projectFeatureGroup,overlap} from '../public/equipment-prototypes/08-06/current/labels.mjs';
const root=new URL('../public/',import.meta.url),read=spec=>readFileSync(new URL(spec.path.slice(1),root)),ref=JSON.parse(read(ORIGINAL.reference)),example=JSON.parse(read(ORIGINAL.example)),model=createModel(solver,ref,example);
const buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),sha=b=>createHash('sha256').update(b).digest('hex'),close=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t, a+' vs '+b);
const raw=e=>model.serialize(e),apply=e=>model.replay(e).snapshot,full=[{type:'engage'},{type:'replay'}],engaged=[{type:'engage'}],rest=[{type:'seat',seated:false}];
const selected=b=>b==='B1'?[]:[{type:'select',bondId:b}];
async function rigFor(){return createRig(T,await decodeOriginal(T,buffer(read(ORIGINAL.geometry))),solver,{canvasFactory:null})}
function cameraFor(p,t,w,h,width){const c=new T.OrthographicCamera(-width/2,width/2,width*h/w/2,-width*h/w/2,.00015,20);c.position.fromArray(p);c.lookAt(new T.Vector3().fromArray(t));c.updateMatrixWorld(true);return c}
const common={overall:[[.95,.90,1.35],[0,.335,0],1.45],front:[[0,.335,1.7],[0,.335,0],1.45],rear:[[0,.335,-1.7],[0,.335,0],1.45],left:[[-1.7,.335,0],[0,.335,0],1.45],right:[[1.7,.335,0],[0,.335,0],1.45]};
const macros={microscope:[[-.55,.67,.78],[.055,.478,.13],.38],hook:[[.39,.30,.62],[0,.236,.053],.28],stage:[[.39,.27,.63],[0,.144,.049],.34],leftControl:[[-.42,.30,.54],[-.174,.105,.13],.21],rightControl:[[.42,.30,.54],[.174,.105,.13],.21]};
function visibleHits(r,c,w=1560,h=1010){
 const out={};for(const [kind,ps] of Object.entries(r.anchorCandidates()))for(const p of ps){const v=p.clone().project(c);if(Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1)continue;const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),c);const hit=r.hit(ray);if(hit?.kind===kind){out[kind]={kind,x:(v.x+1)*w/2,y:(1-v.y)*h/2,hit};break}}return out
}
test('all original exact direct/solver/example/reference/schema/action/historical bytes and same-length negative',async()=>{
 for(const spec of Object.values(ORIGINAL)){const b=read(spec);assert.equal(b.length,spec.bytes);assert.equal(sha(b),spec.sha256);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),spec.git);await verifyBytes(buffer(b),spec);const c=Buffer.from(b);c[3]^=1;await assert.rejects(()=>verifyBytes(buffer(c),spec),/digest mismatch/)}
 assert.ok(Object.isFrozen(ORIGINAL.example));assert.equal((await fetchExact(ORIGINAL.reference,async()=>({ok:true,arrayBuffer:async()=>buffer(read(ORIGINAL.reference))}))).byteLength,756)
});
test('original metric direct source, topology, same single board and hidden source fragments',async()=>{
 const r=await rigFor(),s=model.initial();r.project(s);const i=r.inspect(s);
 assert.deepEqual(i.topology,{nodes:105,meshes:15,draws:98,triangles:19232,materials:23,sourceNormals:false});assert.deepEqual(i.rootScale,[1,1,1]);assert.deepEqual(i.sourceEnvelope.envelopeM,[.425,.67,.73]);
 assert.equal(i.bodyCount,1);assert.equal(i.specimenParent,'Stage_X');assert.equal(i.boardParent,'Specimen');assert.equal(i.sourceEnvelope.hookParent,'Assembly');assert.equal(i.sampleId,SAMPLE.sampleId);close(i.boardBottomM,i.seatTopM);
 assert.ok(i.connections.every(c=>c.intactVisible&&c.fragmentsVisible.every(x=>!x)&&c.parent==='Specimen'));
 for(const b of ['B1','B2','B3']){const mesh=r.root.getObjectByName('Bond_'+b+'__source_0');assert.equal(mesh.userData.originalMaterial,'joint');assert.equal(mesh.material.name,'Authored_nonconductive_teaching_region')}
 assert.equal(i.measured,false);assert.equal(i.physicalContactModeled,false);assert.equal(i.clearanceCertified,false)
});
test('same original fixture stage moves exactly ±15 mm and hook retains original illustrative projected overlap',async()=>{
 const r=await rigFor(),o=r.specimen;for(const id of ['B1','B2','B3']){
  let s=apply(selected(id));r.project(s);const a=r.inspect(s);close(a.stageOffsetM,-solver.fixture.bonds.find(x=>x.id===id).xMm/1000);close(a.hookOffsetM,0);close(a.tipToOriginalLoopAABBVerticalGapM,.01967634719);assert.equal(a.illustrativeHookLoopAABBOverlapM,null);
  s=model.apply(s,{type:'engage'});r.project(s);const b=r.inspect(s);assert.equal(r.specimen,o);close(b.hookOffsetM,-.024);close(b.tipToOriginalLoopAABBVerticalGapM,-.00432365281);close(b.illustrativeHookLoopAABBOverlapM[0],.0009);close(b.illustrativeHookLoopAABBOverlapM[1],.00432365281);close(b.illustrativeHookLoopAABBOverlapM[2],.0059986833);assert.equal(b.physicalContactModeled,false)
 }
});
test('source same body visible custody transfer to authored rest and exact reverse without hook movement',async()=>{
 const r=await rigFor(),o=r.specimen,board=r.board;for(const id of ['B1','B2','B3']){
  const a=apply(selected(id)),b=model.apply(a,{type:'seat',seated:false});r.project(a);const start=r.inspect(a);
  for(let k=0;k<=1;k+=.1){r.animateFrom(a,b,k);const i=r.inspect(b);assert.equal(r.specimen,o);assert.equal(r.board,board);assert.equal(i.bodyCount,1);close(i.hookOffsetM,0);if(k<=.5)close(i.boardBottomM,start.boardBottomM);if(k>=.6){close(i.boardCenterM[0],0);close(i.boardCenterM[2],AUTHORED.trayCenterM[2]);assert.ok(i.boardBottomM>=AUTHORED.trayTopM-1e-8)}}
  r.project(b);const end=r.inspect(b);close(end.boardBottomM,end.restTopM);close(end.boardCenterM[0],0);close(end.boardCenterM[2],.215);
  const back=model.apply(b,{type:'seat',seated:true});for(let k=0;k<=1;k+=.1){r.animateFrom(b,back,k);const i=r.inspect(back);assert.equal(r.specimen,o);close(i.hookOffsetM,0);if(k<=.5){close(i.boardCenterM[0],0);close(i.boardCenterM[2],.215)}if(k>=.6)close(i.boardBottomM,start.boardBottomM)}
  r.project(back);assert.deepEqual(r.inspect(back).boardCenterM,start.boardCenterM)
 }
});
test('original true source nearest rays for all ten named actions and occupied authored rest grip; no through-click',async()=>{
 const r=await rigFor();for(const e of [[],engaged,selected('B2'),selected('B3')]){
  const s=apply(e);r.project(s);const [p,t,w]=common.overall,c=cameraFor(p,t,1560,1010,w),hits=visibleHits(r,c);for(const k of ['seat','tray','hook','run','previous','next','focus','B1','B2','B3'])assert.ok(hits[k],k);
  assert.match(hits.run.hit.name,/^Joystick_run__/);assert.match(hits.hook.hit.name,/^Hook_shaft__/);assert.match(hits.focus.hit.name,/^Focus_knob_/);assert.match(hits.previous.hit.name,/^Joystick_knob_-174/);assert.match(hits.next.hit.name,/^Joystick_knob_174/);
  const rear=cameraFor(...common.rear.slice(0,2),1560,1010,1.45),hidden=visibleHits(r,rear);assert.equal(hidden.hook,undefined);assert.equal(hidden.run,undefined)
 }
 const s=apply(rest);r.project(s);const c=cameraFor(...common.overall.slice(0,2),1560,1010,1.45),hits=visibleHits(r,c);assert.match(hits.tray.hit.name,/^Authored_inert_rest_side_grip$/);assert.deepEqual(command('tray',s),{type:'seat',seated:true});assert.equal(command('focus',s),null)
});
test('original joystick stem/knob move as temporary teaching tilt and exact endpoint restores original pose',async()=>{
 const r=await rigFor(),a=apply([]),b=apply(selected('B2'));r.project(a);const knob=r.root.getObjectByName('Joystick_knob_174'),stem=r.root.getObjectByName('Joystick_stem_174'),p=knob.position.toArray(),q=knob.quaternion.toArray(),sp=stem.position.toArray();
 r.animateFrom(a,b,.5);assert.notDeepEqual(knob.position.toArray(),p);assert.notDeepEqual(stem.position.toArray(),sp);r.project(b);assert.deepEqual(knob.position.toArray(),p);assert.deepEqual(knob.quaternion.toArray(),q);assert.deepEqual(stem.position.toArray(),sp);close(r.inspect(b).stageOffsetM,0)
});
test('original fixed eight sample event and exact B1 example; targeted B1/B2/B3 only R0→R1',()=>{
 for(const id of ['B1','B2','B3']){
  const s=apply([...selected(id),...full]),d=model.diagnostic(s.receipt),e=d.event;
  assert.equal(s.assembly.revision,1);assert.equal(s.assembly.parentRevision,0);assert.equal(s.receipt.bondId,id);assert.equal(s.engaged,false);assert.deepEqual(e.trace.samples,solver.template);assert.equal(e.peak.forceN,.32);assert.equal(e.peak.forceMilliN,320);assert.equal(e.peak.displacementUm,140);assert.equal(e.peak.timeS,.4);assert.equal(e.classification,'wire-break');assert.equal(e.provenance.measured,false);
  assert.deepEqual(e.preTest,solver.initial());assert.ok(s.assembly.bonds.every(b=>b.state===(b.id===id?'invalidated':'connected')));assert.deepEqual(e.postTest,s.assembly);assert.equal(d.mechanicalStrengthQualified,false);assert.equal(d.materialModified,false);assert.equal(d.physicalBondCreated,false);
  assert.equal(model.reportCSV(s.receipt),solver.csv(e));if(id==='B1')assert.deepEqual(e,example);
  assert.throws(()=>model.apply(s,{type:'engage'}));assert.throws(()=>model.apply(s,{type:'replay'}))
 }
});
test('real source only targeted loop replaced by original two fragments, all other loops and pads same',async()=>{
 const r=await rigFor(),spec=r.specimen;for(const id of ['B1','B2','B3']){
  const a=apply([...selected(id),{type:'engage'}]),b=model.apply(a,{type:'replay'});r.project(a);assert.ok(r.inspect(a).connections.every(c=>c.intactVisible));
  r.animateFrom(a,b,.25);assert.equal(r.inspect(b).connections.find(c=>c.id===id).intactVisible,false);r.project(b);const x=r.inspect(b);
  assert.equal(r.specimen,spec);assert.equal(x.bodyCount,1);close(x.hookOffsetM,0);assert.equal(x.fixtureRevision,1);
  for(const c of x.connections){assert.equal(c.intactVisible,c.id!==id);assert.deepEqual(c.fragmentsVisible,[c.id===id,c.id===id]);assert.equal(c.pads.length,2);assert.equal(c.parent,'Specimen')}
 }
});
test('fixed replay one per new exact session, parked/seated/select interlocks and view-only focus',()=>{
 let s=apply([]);assert.throws(()=>model.apply(s,{type:'replay'}));assert.equal(command('previous',s),null);assert.deepEqual(command('next',s),{type:'select',bondId:'B2'});
 s=apply(rest);assert.throws(()=>model.apply(s,{type:'engage'}));assert.throws(()=>model.apply(s,{type:'select',bondId:'B2'}));assert.throws(()=>model.apply(s,{type:'replay'}));
 s=apply(engaged);assert.throws(()=>model.apply(s,{type:'seat',seated:false}));assert.throws(()=>model.apply(s,{type:'select',bondId:'B2'}));assert.throws(()=>model.apply(s,{type:'engage'}));assert.ok(model.permitted(s,{type:'park'}));
 s=apply(full);const other=model.apply(s,{type:'select',bondId:'B2'});assert.equal(other.receipt.bondId,'B1');assert.throws(()=>model.apply(other,{type:'engage'}));assert.equal(command('focus',other),null)
});
test('canonical journal typed action exact source input and assembly only; rejects trace injection, raw/source/receipt tamper, accessors and holes',()=>{
 const s=apply(full),r=raw(full);assert.equal(model.serialize(model.parse(r).events),r);assert.equal(s.receipt.trace,'original eight fixed samples');assert.ok(!r.includes('forceGramForce'));assert.ok(!r.includes('samples":[['));assert.throws(()=>model.apply(s,{type:'replay',trace:[[0,0,0]]}));assert.throws(()=>model.apply(model.initial(),{type:'select',bondId:'B4'}));assert.throws(()=>model.apply(model.initial(),{type:'seat',seated:1}));assert.throws(()=>model.replay(new Array(1)));assert.throws(()=>model.apply(model.initial(),{get type(){throw Error('getter must not execute')}}),/Missing action type/);
 const o=JSON.parse(r);o.snapshot.assembly.bonds[1].state='invalidated';assert.throws(()=>model.parse(JSON.stringify(o)),/Canonical/);const t=JSON.parse(r);t.exampleSHA256='0'.repeat(64);assert.throws(()=>model.parse(JSON.stringify(t)),/Wrong source/);assert.throws(()=>model.diagnostic({...s.receipt,bondId:'B2'}));assert.throws(()=>model.parse(' '+r),/Canonical/)
});
const nearcap=()=>[...Array.from({length:156},(_,i)=>({type:'seat',seated:i%2===1})),{type:'engage'}];
test('dynamic journal reserve: engaged r157→actual host loss r158→park r159→recover r160 without replay',()=>{
 const e=nearcap(),a=apply(e);assert.equal(a.revision,157);assert.ok(a.engaged);assert.equal(terminalSteps(a),1);
 let s=apply([...e,{type:'lost'}]);assert.equal(s.revision,158);assert.ok(heldTerminalOnly(s));assert.throws(()=>model.apply(s,{type:'recover'}));assert.throws(()=>model.apply(s,{type:'replay'}));assert.deepEqual(terminalAction(s),{type:'park'});
 s=model.apply(s,{type:'park'});assert.ok(s.hold);s=model.apply(s,{type:'recover'});assert.equal(s.revision,160);assert.ok(terminal(s));assert.equal(s.assembly.revision,0)
});
test('held active pose explicit recovery preserves original coupon, no replay or silent mutation',()=>{
 const s=apply([...engaged,{type:'lost'}]);assert.ok(s.hold&&s.engaged);assert.throws(()=>model.apply(s,{type:'replay'}));const r=model.apply(s,{type:'recover'});assert.equal(r.hold,false);assert.equal(r.engaged,true);assert.equal(r.assembly.revision,0);assert.ok(model.permitted(r,{type:'replay'}))
});
class Memory{
 constructor(raw=null){this.raw=raw;this.writes=0;this.reads=0;this.denyRead=false;this.denyWrite=false;this.afterWrite=null}
 getItem(k){assert.equal(k,KEY);this.reads++;if(this.denyRead)throw Error('read denied');return this.raw}
 setItem(k,v){assert.equal(k,KEY);if(this.denyWrite)throw Error('quota');this.writes++;this.raw=v;this.afterWrite?.()}
}
class Locks{held=false;async request(key,opts,fn){assert.equal(key,KEY);assert.equal(opts.ifAvailable,true);if(this.held)return fn(null);this.held=true;try{await fn({name:key})}finally{this.held=false}}}
const tick=()=>new Promise(r=>setImmediate(r));
async function controller(store=new Memory(),locks=new Locks(),probe=()=>true){const c=createController({model,storage:store,locks,probe});await c.rendered();return c}
test('exclusive same key actual controller peer cannot write, successor exact raw and original replay input',async()=>{
 const st=new Memory(),locks=new Locks(),a=await controller(st,locks),b=await controller(st,locks);assert.equal(a.view().writer,true);assert.equal(b.view().writer,false);assert.ok(a.dispatch(engaged[0]).ok);const old=st.raw;assert.equal(b.dispatch(full[1]).ok,false);b.observeStorage({key:KEY,newValue:old});assert.equal(b.export(),old);a.close();await tick();assert.ok(await b.retry());assert.equal(b.export(),old);assert.ok(b.dispatch(full[1]).ok);assert.equal(b.view().session.snapshot.assembly.revision,1);b.close()
});
test('no locks and initial denied read fail closed without fabricated current state',async()=>{
 const st=new Memory(),a=await controller(st,null);assert.equal(a.view().writer,false);assert.equal(a.dispatch(engaged[0]).ok,false);assert.equal(st.writes,0);a.close();st.denyRead=true;const b=await controller(st);assert.equal(b.view().session.unknown,true);assert.equal(b.view().session.snapshot,null);assert.equal(b.verifyCurrentForExport(),false);assert.equal(st.writes,0)
});
test('actual pre-event GL loss blocks replay and records only host hold; explicit recovery and successor',async()=>{
 const st=new Memory(),locks=new Locks();let ok=true;const a=await controller(st,locks,()=>ok);assert.ok(a.dispatch(engaged[0]).ok);ok=false;assert.equal(a.dispatch(full[1]).ok,false);assert.deepEqual(JSON.parse(st.raw).events,[...engaged,{type:'lost'}]);assert.equal(JSON.parse(st.raw).snapshot.assembly.revision,0);assert.equal(a.view().writer,false);
 await tick();ok=true;assert.equal(await a.rendered(),false);const b=await controller(st,locks);assert.ok(b.view().writer);assert.equal(b.dispatch(full[1]).ok,false);assert.ok(b.dispatch({type:'recover'}).ok);assert.ok(b.dispatch(full[1]).ok);assert.equal(b.view().session.snapshot.assembly.revision,1);b.close();a.close()
});
test('loss after committed replay retains exact source lineage and no second event, restore does not auto claim',async()=>{
 const st=new Memory(),locks=new Locks();let ok=true;const a=await controller(st,locks,()=>ok);for(const x of full)assert.ok(a.dispatch(x).ok);const prior=JSON.parse(st.raw).snapshot;ok=false;a.loss();const held=JSON.parse(st.raw).snapshot;assert.deepEqual(held.receipt,prior.receipt);assert.deepEqual(held.assembly,prior.assembly);assert.equal(a.view().writer,false);await tick();ok=true;assert.equal(await a.rendered(),false);assert.ok(await a.retry());assert.ok(a.dispatch({type:'recover'}).ok);assert.equal(a.dispatch(full[1]).ok,false);a.close()
});
test('current parked terminal only replacement, exact incoming nonterminal restoration, stale consent CAS',async()=>{
 const st=new Memory(),c=await controller(st);assert.ok(c.dispatch(engaged[0]).ok);assert.throws(()=>c.importToken(),/terminal/);assert.ok(c.dispatch({type:'park'}).ok);const token=c.importToken();assert.ok(c.dispatch(rest[0]).ok);const seen=st.raw;assert.equal(c.replace(raw(engaged),token,true).ok,false);assert.equal(st.raw,seen);
 const t=c.importToken();assert.ok(c.replace(raw(engaged),t,true).ok);assert.equal(st.raw,raw(engaged));assert.equal(c.view().session.snapshot.engaged,true);c.close()
});
test('async replacement peer raw change after consent faults unknown, no writes or adoption',async()=>{
 const st=new Memory(raw([])),c=await controller(st),t=c.importToken();st.raw=raw(full);assert.equal(c.replace(raw(engaged),t,true).ok,false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null);assert.equal(st.raw,raw(full));assert.equal(st.writes,0)
});
test('known malformed exact UTF16LE forensic and separate repair; oversize forensic only',async()=>{
 const bad='x\x00\ud800\r\n',st=new Memory(bad),c=await controller(st);assert.equal(c.view().session.invalid,true);assert.ok(c.verifyCurrentForExport());assert.deepEqual([...forensicUTF16LE(c.export())],[120,0,0,0,0,216,13,0,10,0]);assert.throws(()=>c.importToken(),/Separate/);const t=c.importToken({repairInvalid:true});assert.ok(c.replace(raw([]),t,true).ok);assert.equal(st.raw,raw([]));c.close();
 const huge=new Memory('x'.repeat(LIMIT.rawChars+1)),d=await controller(huge);assert.equal(d.view().session.oversize,true);assert.throws(()=>d.importToken({repairInvalid:true}));assert.ok(d.verifyCurrentForExport());d.close()
});
test('active read denied during replace faults unknown and releases lease, no writes',async()=>{
 const st=new Memory(raw([])),c=await controller(st),t=c.importToken();st.denyRead=true;assert.equal(c.replace(raw(full),t,true).ok,false);assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null);assert.equal(st.writes,0)
});
test('live export read denial or same-tab raw drift, no cached report or writes',async()=>{
 for(const mode of ['drift','denied']){const st=new Memory(raw(full)),c=await controller(st),n=st.reads;if(mode==='drift')st.raw=raw([]);else st.denyRead=true;assert.equal(c.verifyCurrentForExport(),false);assert.ok(st.reads>n);assert.equal(st.writes,0);assert.equal(c.view().session.snapshot,null);assert.equal(c.view().writer,false)}
});
test('quota known confirmed raw only until subsequent trusted clear; post-write unconfirmed raw unknown',async()=>{
 const st=new Memory(raw([])),c=await controller(st);st.denyWrite=true;assert.equal(c.dispatch(engaged[0]).ok,false);assert.equal(c.export(),raw([]));assert.equal(c.view().writer,false);assert.equal(st.writes,0);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.view().session.unknown,true);assert.equal(c.verifyCurrentForExport(),false);
 const other=new Memory(raw([])),a=await controller(other);other.afterWrite=()=>{other.raw=null};assert.equal(a.dispatch(engaged[0]).ok,false);assert.equal(a.view().session.unknown,true);assert.equal(a.export(),null)
});
test('trusted area discrimination and postfault peer clear revoke exact display/export',async()=>{
 const st=new Memory(raw([])),c=await controller(st),area={};assert.equal(localStorageEvent({isTrusted:true,storageArea:area},area),true);assert.equal(localStorageEvent({isTrusted:false,storageArea:area},area),false);assert.equal(localStorageEvent({isTrusted:true,storageArea:{}},area),false);c.observeStorage({key:'bts_theme',newValue:null});assert.equal(c.view().writer,true);st.raw=raw(full);c.observeStorage({key:KEY,newValue:st.raw});assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);st.raw=null;c.observeStorage({key:null,newValue:null});assert.equal(c.export(),null)
});
test('eight portable exact histories and original solver diagnostics independent of canonical replay',()=>{
 const f=JSON.parse(readFileSync(new URL('./fixtures/equipment-08-06-portable.json',import.meta.url)));assert.equal(f.schema,'bts.08-06.exact-portable-fixtures.v1');assert.equal(f.records.length,8);
 for(const x of f.records){assert.equal(sha(x.raw),x.sha256);const q=model.parse(x.raw);assert.equal(model.serialize(q.events),x.raw);assert.equal(JSON.stringify(q),x.raw);if(q.snapshot.receipt)assert.equal(model.diagnostic(q.snapshot.receipt).event.peak.forceN,.32)}
});

const appSource=readFileSync(new URL('../public/equipment-prototypes/08-06/current/app.mjs',import.meta.url),'utf8');
function sourceBetween(start,end){const a=appSource.indexOf(start),b=appSource.indexOf(end,a);assert.ok(a>=0&&b>a,'Exact app boundaries');return appSource.slice(a,b)}
test('actual app storage listener with denied localStorage getter withdraws state/plot/labels/reports, other area ignored',async()=>{
 const {runInNewContext}=await import('node:vm');
 for(const scenario of ['captured-local','captured-key','captured-change','unknown-area','permitted-clear','changed-area']){
  const st=new Memory(raw(full)),locks=new Locks(),area={},other={},dom=new Map(),element=id=>{if(!dom.has(id))dom.set(id,{hidden:false,disabled:false,checked:true,dataset:{},children:['stale'],replaceChildren(){this.children=[]}});return dom.get(id)};
  const visibleLabels=[{hidden:false}],labels={hidden:false,querySelectorAll:()=>visibleLabels},canvas={hidden:false},plot={hidden:false},rig={root:{visible:true}};
  let denied=!['permitted-clear','changed-area'].includes(scenario),listener=null;
  const win={addEventListener:(type,fn)=>{assert.equal(type,'storage');listener=fn}};
  Object.defineProperty(win,'localStorage',{get(){if(denied)throw Error('browser storage getter denied');return scenario==='changed-area'?other:area}});
  const ctx={ctrl:null,capturedStorageArea:scenario==='unknown-area'?null:area,KEY,localStorageEvent,window:win,consentedGeneration:null,importConsent:null,forensicSaved:null,model,LIMIT,motion:{old:true},playback:{old:true},lastSnapshot:model.initial(),lastRay:{old:true},lastAction:{old:true},rig,canvas,plot,labels,labelLayout:{old:true},graphicsOK:()=>true,
   $:element,text:(id,value)=>{element(id).textContent=value},command,terminalAction,terminalSteps,known:()=>ctx.ctrl?.view().session.snapshot??null,stopMotion:()=>{ctx.motion=null},stopPlayback:()=>{ctx.playback=null}};
  runInNewContext(sourceBetween('function sync(v){','function trusted('),ctx);runInNewContext(sourceBetween('function handleStorage(e){',"window.addEventListener('pagehide'"),ctx);
  const c=createController({model,storage:st,locks,probe:()=>true,notify:v=>{if(v.session.unknown)ctx.sync(v)}});ctx.ctrl=c;assert.ok(await c.rendered());const reads=st.reads,prior=st.raw;
  listener({isTrusted:false,key:null,storageArea:area,newValue:null});listener({isTrusted:true,key:'bts_theme',storageArea:area,newValue:null});assert.equal(st.reads,reads);assert.equal(c.export(),prior);assert.equal(c.view().writer,true);
  if(scenario!=='unknown-area'){listener({isTrusted:true,key:null,storageArea:other,newValue:null});assert.equal(c.view().writer,true)}
  st.raw=scenario==='captured-change'?raw([]):null;const key=['captured-key','captured-change'].includes(scenario)?KEY:null;listener({isTrusted:true,key,storageArea:scenario==='unknown-area'?null:area,newValue:st.raw});
  assert.equal(c.view().session.unknown,true);assert.equal(c.view().writer,false);assert.equal(c.export(),null);assert.equal(c.verifyCurrentForExport(),false);assert.equal(st.writes,0);
  assert.equal(canvas.hidden,true);assert.equal(plot.hidden,true);assert.equal(labels.hidden,true);assert.equal(ctx.labelLayout,null);assert.equal(rig.root.visible,false);assert.equal(visibleLabels[0].hidden,true);assert.deepEqual(element('bonds').children,[]);assert.deepEqual(element('samples').children,[]);assert.equal(element('report-summary').textContent,'No current report projection.');assert.equal(element('export-raw').disabled,true);assert.equal(element('report-json').disabled,true);assert.equal(element('report-csv').disabled,true);assert.equal(ctx.lastRay,null);assert.equal(ctx.lastAction,null);assert.equal(ctx.motion,null);assert.equal(ctx.playback,null);c.close()
 }
});
test('actual app motion scheduler stale callbacks, negative timestamp clamping, monotonic endpoint and no mutation',async()=>{
 const {runInNewContext}=await import('node:vm');
 let now=100,next=1,healthy=true,knownState=true;const callbacks=new Map(),cancelled=[],events=[],rig={root:{visible:true},project(s){events.push(['project',s.id])},animateFrom(a,b,k){events.push(['animate',a.id,b.id,k])}};
 const ctx={motion:null,raf:0,performance:{now:()=>now},rig,drawLabels:()=>{},render:()=>{},graphicsOK:()=>healthy,known:()=>knownState,viewName:'overall',snapView:()=>{},sync:()=>events.push(['sync']),ctrl:{view:()=>({})},requestAnimationFrame:cb=>{const id=next++;callbacks.set(id,cb);return id},cancelAnimationFrame:id=>cancelled.push(id)};
 runInNewContext(sourceBetween('function scheduleMotion(from,to){','function stopPlayback(){'),ctx);
 const A={id:'A'},B={id:'B'},C={id:'C'},D={id:'D'};
 ctx.scheduleMotion(A,B);const initial=ctx.raf,old=callbacks.get(initial);old(90);assert.deepEqual(events.at(-1),['animate','A','B',0]);const step=callbacks.get(ctx.raf);step(360);assert.equal(events.at(-1)[3],.5);
 const regression=callbacks.get(ctx.raf);regression(150);assert.equal(events.at(-1)[3],.5);
 const stale=callbacks.get(ctx.raf),staleId=ctx.raf;ctx.stopMotion();assert.ok(cancelled.includes(staleId));now=400;ctx.scheduleMotion(C,D);const token=ctx.motion,active=ctx.raf,n=events.length;stale(1000);old(1000);assert.equal(ctx.motion,token);assert.equal(ctx.raf,active);assert.equal(events.length,n);
 callbacks.get(active)(390);assert.deepEqual(events.at(-1),['animate','C','D',0]);callbacks.get(ctx.raf)(999);assert.deepEqual(events.slice(-3),[['animate','C','D',1],['project','D'],['sync']]);assert.equal(ctx.motion,null);assert.equal(ctx.raf,0);assert.equal(events.filter(x=>x[0]==='project'&&x[1]==='B').length,0);
 now=1200;ctx.scheduleMotion(D,A);const interrupted=callbacks.get(ctx.raf),n2=events.length;healthy=false;interrupted(1500);assert.equal(ctx.motion,null);assert.equal(events.length,n2);
 healthy=true;knownState=false;ctx.scheduleMotion(A,B);const unknown=callbacks.get(ctx.raf),n3=events.length;unknown(2000);assert.equal(ctx.motion,null);assert.equal(events.length,n3)
});
test('actual app fixed eight-sample passive playback is monotonic, stale callbacks inert, unknown/loss/receipt change cancel without state work',async()=>{
 const {runInNewContext}=await import('node:vm');let now=100,next=1,healthy=true,current={receipt:{id:'A'}},calls=[];const callbacks=new Map(),cancelled=[];
 const ctx={playback:null,playRAF:0,performance:{now:()=>now},drawGraph:(s,n)=>calls.push([s.receipt?.id,n]),graphicsOK:()=>healthy,plot:{hidden:false},known:()=>current,requestAnimationFrame:cb=>{const id=next++;callbacks.set(id,cb);return id},cancelAnimationFrame:id=>cancelled.push(id)};
 runInNewContext(sourceBetween('function stopPlayback(){','function drawGraph('),ctx);
 ctx.schedulePlayback(current);assert.deepEqual(calls.at(-1),['A',1]);const old=callbacks.get(ctx.playRAF);old(90);assert.deepEqual(calls.at(-1),['A',1]);callbacks.get(ctx.playRAF)(800);assert.deepEqual(calls.at(-1),['A',4]);callbacks.get(ctx.playRAF)(200);assert.deepEqual(calls.at(-1),['A',4]);
 const stale=callbacks.get(ctx.playRAF),staleId=ctx.playRAF;ctx.stopPlayback();assert.ok(cancelled.includes(staleId));now=1000;current={receipt:{id:'B'}};ctx.schedulePlayback(current);const token=ctx.playback,id=ctx.playRAF,n=calls.length;stale(5000);old(5000);assert.equal(ctx.playback,token);assert.equal(ctx.playRAF,id);assert.equal(calls.length,n);
 callbacks.get(id)(999);assert.deepEqual(calls.at(-1),['B',1]);callbacks.get(ctx.playRAF)(2500);assert.deepEqual(calls.at(-1),['B',8]);assert.equal(ctx.playback,null);
 ctx.schedulePlayback(current);const interrupted=callbacks.get(ctx.playRAF),n2=calls.length;healthy=false;ctx.plot.hidden=true;interrupted(2700);assert.equal(ctx.playback,null);assert.equal(calls.length,n2);
 healthy=true;ctx.plot.hidden=false;ctx.schedulePlayback(current);const changed=callbacks.get(ctx.playRAF);current={receipt:{id:'C'}};changed(3000);assert.equal(ctx.playback,null);assert.deepEqual(calls.at(-1),['C',undefined])
});
function assertLayout(l,items,avoid,w,h){
 assert.deepEqual(l.omitted,[]);assert.equal(l.placed.length,items.length);
 for(const [i,b] of l.placed.entries()){assert.ok(b.left>=0&&b.top>=0&&b.right<=w&&b.bottom<=h);for(const p of l.placed.slice(0,i))assert.equal(overlap(b,p,3),false);for(const a of avoid)assert.equal(overlap(b,a,3),false);for(const a of items)assert.equal(overlap(b,{left:a.x-4,top:a.y-4,right:a.x+4,bottom:a.y+4},3),false);const p=items.find(a=>a.kind===b.kind);assert.equal(b.anchorX,p.x);assert.equal(b.anchorY,p.y)}
}
test('actual source common camera projections fit all original model vertices at fixed metric width and tags avoid narrow overlap',async()=>{
 const r=await rigFor();r.project(model.initial());const widths={seat:78,tray:98,hook:78,run:64,previous:108,next:86,focus:90,B1:86,B2:86,B3:86};
 for(const [w,h,rail] of [[1560,1010,false],[350,315,true],[350,612,true]]){
  for(const [name,[p,t,width]]of Object.entries(common)){
   const c=cameraFor(p,t,w,h,width);let count=0;r.root.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(c);assert.ok(Math.abs(v.x)<=1&&Math.abs(v.y)<=1,name);count++}});assert.ok(count>1000);
   const hits=visibleHits(r,c,w,h),items=Object.values(hits).map(x=>({...x,width:widths[x.kind],height:19})),avoid=[{left:8,top:h-34,right:155,bottom:h-8},{left:w-65,top:h-34,right:w-8,bottom:h-8}],l=layoutLabels({width:w,height:h,items,avoid,rail});assertLayout(l,items,avoid,w,h);
   if(rail&&name==='overall'){assert.ok(items.some(x=>x.kind==='seat')&&items.some(x=>x.kind==='hook')&&items.some(x=>x.kind==='run'));assert.ok(l.placed.every(b=>b.bottom<Math.min(...items.filter(x=>['seat','run','B1','B2','B3'].includes(x.kind)).map(x=>x.y))-6))}
  }
 }
});
test('actual same-body detail projected pad/wire source vertices protected from selected margin tag; no leader across features',async()=>{
 const r=await rigFor();for(const s of [model.initial(),apply(full),apply(rest)]){
  r.project(s);const center=r.board.getWorldPosition(new T.Vector3()),w=1560,h=1010,c=cameraFor(center.clone().add(new T.Vector3(.07,.095,.15)).toArray(),center.toArray(),w,h,.10),group=projectFeatureGroup(T,r.specimen,c,w,h);
  assert.ok(group);assert.equal(group.features.length,s.assembly.revision===0?21:18);assert.equal(group.features.filter(x=>x.name.startsWith('Pad_')).length,6);
  const hits=visibleHits(r,c,w,h),selected=hits[s.selected];assert.ok(selected);const items=[{...selected,width:92,height:19}],l=layoutLabels({width:w,height:h,items,featureBounds:group.bounds,micro:true});assertLayout(l,items,[group.bounds],w,h);assert.equal(l.placed[0].leader,null);assert.ok(l.placed[0].top<=10)
 }
});
test('actual app starts all projections hidden and never renders unknown before current state, or on loss',async()=>{
 const {runInNewContext}=await import('node:vm'),html=readFileSync(new URL('../public/equipment-prototypes/08-06/current/index.html',import.meta.url),'utf8');
 assert.match(html,/<canvas hidden id="model"/);assert.match(html,/<canvas hidden id="plot"/);assert.match(html,/<div hidden id="labels"/);
 assert.match(appSource,/rig=createRig\(T,root,science.solver\);rig.root.visible=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true/);
 let knownState=false,healthy=true,calls=0;const ctx={graphicsOK:()=>healthy,known:()=>knownState,rig:{root:{visible:true}},canvas:{hidden:false},renderer:{render(){calls++}},scene:{},camera:{},drawLabels:()=>calls++};
 runInNewContext(sourceBetween('function render(){','function scheduleMotion('),ctx);
 ctx.render();assert.equal(calls,0);knownState=true;ctx.render();assert.equal(calls,2);healthy=false;ctx.render();assert.equal(calls,2);healthy=true;ctx.canvas.hidden=true;ctx.render();assert.equal(calls,2)
});
test('actual app all four download handlers share live raw verification; denied read invokes no export callback',async()=>{
 const {runInNewContext}=await import('node:vm');let read=false,called=0,status='';const ctx={ctrl:{verifyCurrentForExport:()=>read,view:()=>({session:{raw:'exact'}})},text:(id,v)=>{status=v}};
 runInNewContext(sourceBetween('function guardedExport(fn){',"trusted('export-raw'"),ctx);ctx.guardedExport(()=>called++);assert.equal(called,0);assert.match(status,/refused/);read=true;ctx.guardedExport(s=>{assert.equal(s.raw,'exact');called++});assert.equal(called,1);
 for(const id of ['export-raw','export-forensic','report-json','report-csv'])assert.ok(appSource.includes("trusted('"+id+"',()=>guardedExport("))
});

test('healthy graphics cannot create synthetic host hold or revoke exact current writer',async()=>{
 const st=new Memory(raw(full)),c=await controller(st),before=c.view(),old=st.raw;
 c.loss();assert.deepEqual(c.view(),before);assert.equal(st.raw,old);assert.equal(st.writes,0);assert.equal(c.view().writer,true);c.close()
});
test('previous owner lost-context raw drift before redraw, before retry, or observed external event stays sticky unknown, no adoption',async()=>{
 for(const path of ['redraw','retry','observe','denied']){
  let ok=true;const st=new Memory(raw(full)),locks=new Locks(),observed=[],c=createController({model,storage:st,locks,probe:()=>ok,notify:v=>observed.push(v)});assert.ok(await c.rendered());
  ok=false;c.loss();assert.equal(st.writes,1);const held=st.raw;assert.equal(model.parse(held).snapshot.hold,true);assert.equal(c.view().writer,false);
  await tick();const next=raw([...selected('B3'),...full]);
  if(path==='retry'){ok=true;assert.equal(await c.rendered(),false);assert.equal(c.view().healthy,true);assert.equal(c.export(),held)}
  const index=observed.length;st.raw=next;if(path==='denied')st.denyRead=true;
  if(path==='observe')c.observeStorage({key:KEY,newValue:next});else if(path==='retry')assert.equal(await c.retry(),false);else {ok=true;assert.equal(await c.rendered(),false)}
  assert.ok(observed.length>index);assert.ok(observed.slice(index).every(v=>v.session.unknown&&v.session.snapshot===null&&!v.writer));
  assert.equal(c.view().session.unknown,true);assert.equal(c.view().session.snapshot,null);assert.equal(c.export(),null);assert.equal(c.verifyCurrentForExport(),false);assert.equal(st.writes,1);assert.equal(st.raw,next);
  ok=true;st.denyRead=false;c.observeStorage({key:KEY,newValue:next});assert.equal(await c.retry(),false);assert.equal(await c.rendered(),false);assert.equal(c.view().session.unknown,true);
  await tick();const fresh=await controller(st,locks,()=>true);assert.equal(fresh.view().writer,true);assert.equal(fresh.export(),next);assert.equal(fresh.view().session.snapshot.selected,'B3');assert.equal(st.writes,1);fresh.close();c.close()
 }
});
test('never writer can inspect explicitly observed peer changes but exact raw is required on first or pending lease',async()=>{
 const st=new Memory(raw([])),locks=new Locks(),owner=await controller(st,locks),peer=await controller(st,locks);assert.equal(peer.view().writer,false);
 assert.ok(owner.dispatch({type:'select',bondId:'B2'}).ok);peer.observeStorage({key:KEY,newValue:st.raw});assert.equal(peer.view().session.snapshot.selected,'B2');assert.equal(peer.export(),st.raw);assert.equal(peer.view().writer,false);
 owner.close();await tick();const previous=st.writes,other=raw(selected('B3'));st.raw=other;assert.equal(await peer.retry(),false);assert.equal(peer.view().session.unknown,true);assert.equal(peer.export(),null);assert.equal(st.writes,previous);
 await tick();const fresh=await controller(st,locks);assert.ok(fresh.view().writer);assert.equal(fresh.export(),other);fresh.close();peer.close();
 let grant;const pendingStore=new Memory(raw([])),pendingLocks={request(key,opts,fn){return new Promise(r=>{grant=()=>{r(fn({name:key}))}})}},pending=createController({model,storage:pendingStore,locks:pendingLocks,probe:()=>true});
 const waiting=pending.rendered();await tick();assert.equal(pending.view().waiting,true);pendingStore.raw=other;grant();assert.equal(await waiting,false);assert.equal(pending.view().session.unknown,true);assert.equal(pending.export(),null);assert.equal(pendingStore.writes,0);pending.close()
});
test('actual extracted app GL guards precede Three and synthetic events never reach its context callbacks, trigger a hold, or restore',async()=>{
 const {runInNewContext}=await import('node:vm');const captured=appSource.indexOf("canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true)"),construct=appSource.indexOf('renderer=new T.WebGLRenderer'),normal=appSource.indexOf("canvas.addEventListener('webglcontextlost',onGraphicsLost)");
 assert.ok(captured>=0&&captured<construct&&construct<normal);assert.match(appSource,/canvas.addEventListener\('webglcontextrestored',guardGraphicsEvent,true\)/);
 let lost=false,draws=0,internal=0,stoppedMotion=0,stoppedPlayback=0,status='',lastVisible=null;const st=new Memory(raw(full)),locks=new Locks();
 const c=createController({model,storage:st,locks,probe:()=>!lost,notify:v=>{lastVisible=v.healthy&&!!v.session.snapshot;if(lastVisible)draws++}});
 assert.ok(await c.rendered());const ctx={renderer:{getContext:()=>({isContextLost:()=>lost})},graphicsOK:()=>!lost,ctrl:c,observedGraphicsLoss:false,stopMotion:()=>stoppedMotion++,stopPlayback:()=>stoppedPlayback++,text:(id,v)=>{status=v}};
 runInNewContext(sourceBetween('function guardGraphicsEvent(e){','async function start(){'),ctx);
 async function deliver(type,isTrusted){
  let stopped=false,prevented=false;const e={type,isTrusted,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}};ctx.guardGraphicsEvent(e);
  if(!stopped){internal++;await (type==='webglcontextlost'?ctx.onGraphicsLost(e):ctx.onGraphicsRestored(e))}return {stopped,prevented}
 }
 const before=st.raw,priorDraw=draws;assert.deepEqual(await deliver('webglcontextlost',false),{stopped:true,prevented:false});assert.deepEqual(await deliver('webglcontextrestored',false),{stopped:true,prevented:false});
 assert.deepEqual(await deliver('webglcontextlost',true),{stopped:true,prevented:false});assert.deepEqual(await deliver('webglcontextrestored',true),{stopped:true,prevented:false});assert.equal(internal,0);assert.equal(st.writes,0);assert.equal(st.raw,before);assert.equal(c.view().writer,true);assert.equal(draws,priorDraw);assert.equal(stoppedMotion,0);assert.equal(stoppedPlayback,0);
 lost=true;assert.deepEqual(await deliver('webglcontextlost',false),{stopped:true,prevented:false});assert.equal(st.raw,before);assert.deepEqual(await deliver('webglcontextlost',true),{stopped:false,prevented:true});assert.equal(st.writes,1);assert.equal(ctx.observedGraphicsLoss,true);assert.equal(lastVisible,false);assert.equal(stoppedMotion,1);assert.equal(stoppedPlayback,1);
 assert.deepEqual(await deliver('webglcontextrestored',true),{stopped:true,prevented:false});await tick();
 const other=raw([...selected('B3'),...full]);st.raw=other;lost=false;const priorRestore=draws;
 assert.deepEqual(await deliver('webglcontextrestored',false),{stopped:true,prevented:false});assert.equal(lastVisible,false);assert.equal(ctx.observedGraphicsLoss,true);assert.deepEqual(await deliver('webglcontextrestored',true),{stopped:false,prevented:false});
 assert.equal(ctx.observedGraphicsLoss,false);assert.equal(lastVisible,false);assert.equal(draws,priorRestore);assert.equal(c.view().session.unknown,true);assert.equal(c.export(),null);assert.equal(st.raw,other);assert.equal(st.writes,1);assert.doesNotMatch(status,/Graphics restored/);assert.equal(await c.retry(),false);assert.deepEqual(await deliver('webglcontextrestored',true),{stopped:true,prevented:false});assert.equal(internal,2);c.close()
});
test('actual extracted app real loss and exact matching restore requires manual lease and recovery, no extra hold or synthetic restoration',async()=>{
 const {runInNewContext}=await import('node:vm');let lost=false;const st=new Memory(raw(engaged)),locks=new Locks(),c=await controller(st,locks,()=>!lost);
 let status='';const ctx={renderer:{getContext:()=>({isContextLost:()=>lost})},graphicsOK:()=>!lost,ctrl:c,observedGraphicsLoss:false,stopMotion:()=>{},stopPlayback:()=>{},text:(id,v)=>{status=v}};
 runInNewContext(sourceBetween('function guardGraphicsEvent(e){','async function start(){'),ctx);
 const e=type=>({type,isTrusted:true,stopImmediatePropagation(){throw Error('valid event blocked')},preventDefault(){}});
 lost=true;ctx.guardGraphicsEvent(e('webglcontextlost'));ctx.onGraphicsLost(e('webglcontextlost'));const held=st.raw;assert.equal(st.writes,1);assert.equal(model.parse(held).snapshot.hold,true);assert.equal(c.view().writer,false);await tick();
 lost=false;ctx.guardGraphicsEvent(e('webglcontextrestored'));await ctx.onGraphicsRestored(e('webglcontextrestored'));assert.match(status,/explicit recovery/);assert.equal(c.export(),held);assert.equal(c.view().writer,false);assert.equal(c.view().healthy,true);assert.equal(st.writes,1);
 assert.ok(await c.retry());assert.equal(c.export(),held);assert.equal(st.writes,1);assert.equal(c.dispatch({type:'replay'}).ok,false);assert.ok(c.dispatch({type:'recover'}).ok);assert.equal(st.writes,2);assert.equal(c.view().session.snapshot.engaged,true);c.close()
});

test('actual graph generator moves only force unit into saved right header, retaining exact original ticks, curve and passive data',async()=>{
 const {runInNewContext}=await import('node:vm'),state=model.replay(full).snapshot;
 const record=(theme,receipt,count)=>{
  let current={font:'initial',textAlign:'start',fillStyle:'',strokeStyle:'',lineWidth:0},stack=[],events=[];
  const context={save(){stack.push({...current});events.push(['save'])},restore(){current=stack.pop();events.push(['restore'])},fillText(s,x,y){events.push(['text',s,x,y,current.font,current.textAlign,current.fillStyle])}};
  for(const key of ['font','textAlign','fillStyle','strokeStyle','lineWidth'])Object.defineProperty(context,key,{get:()=>current[key],set:v=>{current[key]=v}});
  for(const key of ['fillRect','beginPath','moveTo','lineTo','stroke','arc','fill'])context[key]=(...args)=>events.push([key,...args]);
  const style={getPropertyValue:k=>theme+':'+k},plot={hidden:false,width:1056,height:480,getContext:k=>{assert.equal(k,'2d');return context}};
  const c={model,plot,document:{documentElement:{}},getComputedStyle:()=>style,Math};runInNewContext(sourceBetween('function drawGraph(s,count=8){','function tableRows('),c);
  c.drawGraph(receipt?state:model.initial(),count);return {events,current,stack};
 };
 for(const theme of ['light','dark'])for(const count of [1,4,8]){
  const {events,current,stack}=record(theme,true,count),texts=events.filter(x=>x[0]==='text'),unit=texts.find(x=>x[1]==='Pull force (N)'),title=texts.find(x=>x[1]==='Fixed synthetic source trace · no sensor measurement'),topTick=texts.find(x=>x[1]==='0.35');
  assert.deepEqual(unit,['text','Pull force (N)',1032,30,'700 17px Century,sans-serif','right',theme+':--ink']);assert.deepEqual(title,['text','Fixed synthetic source trace · no sensor measurement',24,30,'700 20px Century, sans-serif','start',theme+':--ink']);
  assert.deepEqual(topTick,['text','0.35',18,480-70-(7*.05)/.35*(480-120)+5,'700 17px Century,sans-serif','start',theme+':--ink']);assert.equal(events.filter(x=>x[0]==='save').length,1);assert.equal(events.filter(x=>x[0]==='restore').length,1);assert.equal(stack.length,0);assert.equal(current.textAlign,'start');
  assert.equal(texts.filter(x=>x[1]==='Pull force (N)').length,1);assert.ok(texts.filter(x=>x!==unit).every(x=>x[5]==='start'));
  const X=v=>82+v/200*(1056-125),Y=v=>480-70-v/.35*(480-120);
  for(let x=0;x<=200;x+=50)assert.ok(texts.some(t=>t[1]===String(x)&&t[2]===X(x)-11&&t[3]===Y(0)+26));
  for(let i=0;i<=7;i++){const y=i*.05;assert.ok(texts.some(t=>t[1]===y.toFixed(2)&&t[2]===18&&t[3]===Y(y)+5))}
  assert.ok(texts.some(t=>t[1]==='Vertical displacement (µm)'&&t[2]===418&&t[3]===467));
  const pointArcs=events.filter(x=>x[0]==='arc');assert.deepEqual(pointArcs,solver.template.slice(0,count).map(p=>['arc',X(p[1]),Y(p[2]),5,0,Math.PI*2]));
  const lastGridStroke=events.map(x=>x[0]).lastIndexOf('stroke'),traceStart=events.findLastIndex((x,i)=>x[0]==='beginPath'&&i<lastGridStroke);
  assert.deepEqual(events.slice(traceStart+1,lastGridStroke),solver.template.slice(0,count).map((p,i)=>[i?'lineTo':'moveTo',X(p[1]),Y(p[2])]));
  const annotation=texts.find(x=>x[1]==='0.32 N at 140 µm');if(count>4)assert.deepEqual(annotation,['text','0.32 N at 140 µm',X(140)-150,Y(.32)-12,'700 17px Century,sans-serif','start',theme+':--ink']);else assert.equal(annotation,undefined);
 }
 const empty=record('light',false,8);assert.ok(empty.events.some(x=>x[0]==='text'&&x[1]==='No saved synthetic replay.'));assert.equal(empty.events.filter(x=>x[0]==='arc').length,0);assert.equal(empty.current.textAlign,'start');
});

test('actual responsive graph generator uses CSS logical coordinates, capped backing ratios and exact normalized fixed data, then restores identical desktop draw',async()=>{
 const {runInNewContext}=await import('node:vm'),state=model.replay(full).snapshot;let visibleWidth=720,ratio=1,backW=1056,backH=480,hidden=false,events=[],stack=[],resizes=[];
 const initialState=()=>({font:'initial',textAlign:'start',textBaseline:'alphabetic',fillStyle:'',strokeStyle:'',lineWidth:0,transform:[1,0,0,1,0,0]});
 let current=initialState();const context={save(){stack.push({...current});events.push(['save'])},restore(){current=stack.pop();events.push(['restore'])},setTransform(...v){current.transform=v;events.push(['transform',...v])},fillText(s,x,y){events.push(['text',s,x,y,current.font,current.textAlign,current.textBaseline,current.fillStyle])}};
 for(const key of ['font','textAlign','textBaseline','fillStyle','strokeStyle','lineWidth'])Object.defineProperty(context,key,{get:()=>current[key],set:v=>{current[key]=v}});
 for(const key of ['fillRect','beginPath','moveTo','lineTo','stroke','arc','fill'])context[key]=(...a)=>events.push([key,...a]);
 const plot={style:{height:''},get hidden(){return hidden},get clientWidth(){return visibleWidth},get clientHeight(){return this.style.height==='300px'?298:Math.round(visibleWidth*480/1056)},get width(){return backW},set width(v){backW=v;resizes.push(['width',v]);current=initialState()},get height(){return backH},set height(v){backH=v;resizes.push(['height',v]);current=initialState()},getContext(k){assert.equal(k,'2d');return context}};
 const scope={model,plot,document:{documentElement:{}},getComputedStyle:()=>({getPropertyValue:k=>'theme:'+k}),Math};Object.defineProperty(scope,'devicePixelRatio',{get:()=>ratio});runInNewContext(sourceBetween('function drawNarrowGraph(ctx,w,h,s,count){','function tableRows('),scope);
 function run(s=state,count=8){events=[];resizes=[];scope.drawGraph(s,count);assert.equal(stack.length,0);return {events:events.slice(),resizes:resizes.slice()}}
 const desktop=run();assert.equal(plot.style.height,'');assert.equal(plot.width,1056);assert.equal(plot.height,480);assert.deepEqual(desktop.resizes,[]);
 function checkNarrow(w,dpr,count=8){
  visibleWidth=w;ratio=dpr;const result=run(state,count),text=result.events.filter(x=>x[0]==='text'),height=298,compact=w<300,left=52,right=22,top=compact?82:60,bottom=height-63,X=v=>left+v/200*(w-left-right),Y=v=>bottom-v/.35*(bottom-top),scale=Math.max(1,Math.min(2,dpr));
  assert.equal(plot.style.height,'300px');assert.equal(plot.width,Math.round(w*scale));assert.equal(plot.height,Math.round(height*scale));
  assert.deepEqual(result.events.find(x=>x[0]==='transform'),['transform',plot.width/w,0,0,plot.height/height,0,0]);assert.deepEqual(result.events.find(x=>x[0]==='fillRect'),['fillRect',0,0,w,height]);
  assert.deepEqual(text.find(x=>x[1]==='Fixed synthetic source trace'),['text','Fixed synthetic source trace',10,19,'700 15px Century, sans-serif','left','alphabetic','theme:--ink']);
  assert.equal(text.find(x=>x[1]==='· no sensor measurement')[3],39);const unit=text.find(x=>x[1]==='Pull force (N)');assert.deepEqual(unit,['text','Pull force (N)',w-10,compact?59:39,'700 15px Century, sans-serif','right','alphabetic','theme:--ink']);
  for(let i=0;i<=7;i++){const y=i*.05;assert.ok(text.some(t=>t[1]===y.toFixed(2)&&t[2]===6&&t[3]===Y(y)+5&&t[4]==='700 17px Century,sans-serif'&&t[5]==='left'))}
  for(let x=0;x<=200;x+=50)assert.ok(text.some(t=>t[1]===String(x)&&t[2]===X(x)&&t[3]===Y(0)+19&&t[4]==='700 17px Century,sans-serif'&&t[5]==='center'));
  assert.ok(text.some(t=>t[1]==='Vertical displacement (µm)'&&t[2]===w/2&&t[3]===height-9&&t[5]==='center'));
  assert.deepEqual(result.events.filter(x=>x[0]==='arc'),solver.template.slice(0,count).map(p=>['arc',X(p[1]),Y(p[2]),3,0,Math.PI*2]));
  const stroke=result.events.map(x=>x[0]).lastIndexOf('stroke'),start=result.events.findLastIndex((x,i)=>x[0]==='beginPath'&&i<stroke);
  assert.deepEqual(result.events.slice(start+1,stroke),solver.template.slice(0,count).map((p,i)=>[i?'lineTo':'moveTo',X(p[1]),Y(p[2])]));
  const peak=text.find(t=>t[1]==='0.32 N at 140 µm');if(count>4)assert.deepEqual(peak,['text','0.32 N at 140 µm',Math.max(left+126,Math.min(w-10,X(140)-8)),Y(.32)-8,'700 15px Century,sans-serif','right','alphabetic','theme:--ink']);else assert.equal(peak,undefined);
  assert.deepEqual(current.transform,[1,0,0,1,0,0]);assert.equal(current.textAlign,'start');return result
 }
 const one=checkNarrow(348,1),two=checkNarrow(348,2);assert.deepEqual(one.events.filter(x=>x[0]!=='transform'),two.events.filter(x=>x[0]!=='transform'));
 checkNarrow(270,2.5,4);assert.equal(plot.width,540);assert.equal(plot.height,596);
 const empty=run(model.initial());assert.ok(empty.events.some(x=>x[0]==='text'&&x[1]==='No saved synthetic replay.'));assert.equal(empty.events.filter(x=>x[0]==='arc').length,0);
 hidden=true;visibleWidth=0;const hiddenResult=run();assert.deepEqual(hiddenResult.events,[]);assert.deepEqual(hiddenResult.resizes,[]);assert.equal(plot.height,596);hidden=false;const zero=run();assert.deepEqual(zero.events,[]);assert.deepEqual(zero.resizes,[]);
 visibleWidth=720;ratio=1;const restored=run();assert.equal(plot.style.height,'');assert.equal(plot.width,1056);assert.equal(plot.height,480);assert.deepEqual(restored.events,desktop.events);assert.deepEqual(restored.resizes,[['width',1056],['height',480]]);
 assert.match(appSource,/new ResizeObserver\(\(\)=>\{const w=plot\.clientWidth;if\(w===lastPlotWidth\)return;lastPlotWidth=w;const s=known\(\);if\(w>0&&s&&!plot\.hidden\)drawGraph\(s,playback\?\.shown\?\?8\)\}\)\.observe\(plot\)/);
});
