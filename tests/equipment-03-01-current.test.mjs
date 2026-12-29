import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import * as T from '../public/vendor/three/three.module.js';
import {engine,empty,SCHEMA,STORE,PINS,LIMIT,HARD_LIMIT,reserve,terminal} from '../public/equipment/03-01/current/state.mjs';
import {sha,verified,loadSolver,store,acquire,corruptStore,captureReplacement,validateReplacement} from '../public/equipment/03-01/current/session.mjs';
import {loadRig,pose,applyPose,applyTransition,nodeAction,VIEWS} from '../public/equipment/03-01/current/rig.mjs';
const root=new URL('../public/equipment/03-01/',import.meta.url);
const source=await readFile(new URL('solver.mjs',root)),model=await readFile(new URL('bjd-1800-witness.glb',root));
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
assert.equal(await sha(source),PINS.solverSha256);
const solver=await import('data:text/javascript;base64,'+source.toString('base64'));
const e=engine(solver);
const go=(...actions)=>actions.reduce((j,c)=>e.append(j,typeof c==='string'?{type:c}:c),empty());
const cfg=(sampleId,diameterMm)=>({type:'configure',sampleId,diameterMm});
const seq=(j,...actions)=>actions.reduce((x,c)=>e.append(x,typeof c==='string'?{type:c}:c),j);
const action=(type,props={})=>({type,...props});
const memory=(raw=null)=>{let writes=0;return{getItem:key=>(assert.equal(key,STORE),raw),setItem:(key,value)=>{assert.equal(key,STORE);raw=value;writes++},get value(){return raw},get writes(){return writes},external:v=>raw=v}};
test('original solver and exact original GLB, thirteen named parts plus optical card',async()=>{
 assert.equal(await sha(model),PINS.modelSha256);
 const rig=await loadRig(T,bytes(model));assert.equal(rig.nodes.length,14);assert.equal(rig.triangles,7484);assert.equal(rig.nodes.filter(n=>n.name==='witness').length,1);
 for(const name of ['bench','intake_rack','static_panels','chamber_base','carrier','display_cover','witness','optical_card',...Array.from({length:6},(_,i)=>'recess_'+(i+1))])assert.equal(rig.node(name).name,name);
 assert.throws(()=>rig.node('invented_oem_controller'));assert.equal(nodeAction(rig.node('static_panels').children[0],rig.root),null);
 for(const [name,a]of [['display_cover','cover'],['witness','transfer'],['optical_card','observe'],['recess_2','pocket:2']])assert.equal(nodeAction(rig.node(name).children[0],rig.root),a);
});
test('source mismatch fails before execution or geometry construction',async()=>{
 const bad=Buffer.from(model);bad[60]^=1;await assert.rejects(loadRig(T,bytes(bad)),/integrity/);
 globalThis.__badSolverExecuted=false;const fake=new Response('globalThis.__badSolverExecuted=true;export default 0;');
 await assert.rejects(loadSolver(fake),/integrity/);assert.equal(globalThis.__badSolverExecuted,false);
 await assert.rejects(verified(new Response('error',{status:404}),PINS.modelSha256,'model'),/fetch failed/);
});
test('controlled delayed second fetch reproduces old unhandled rejection; new source pair attaches both handlers immediately',()=>{
 const sessionUrl=new URL('../public/equipment/03-01/current/session.mjs',import.meta.url).href,stateUrl=new URL('../public/equipment/03-01/current/state.mjs',import.meta.url).href;
 const child=`import {verified,loadSolver,loadPinnedSources} from ${JSON.stringify(sessionUrl)};
import {PINS} from ${JSON.stringify(stateUrl)};
const events={old:[],modelFirst:[],solverFirst:[]},caught={};let phase='old',resolveOld;
const observedOld=new Promise(r=>resolveOld=r);
process.on('unhandledRejection',error=>{events[phase].push(error.message);if(phase==='old')resolveOld()});
process.on('rejectionHandled',()=>{});
const badModel=()=>new Response('tampered model'),badSolver=()=>new Response('globalThis.__badSourceRan=true;export const x=1;');
let releaseOld;const delayedOld=()=>new Promise(r=>releaseOld=()=>r(badSolver()));
async function original(){try{await Promise.all([verified(await Promise.resolve(badModel()),PINS.modelSha256,'Original model'),loadSolver(await delayedOld())])}catch(ex){caught.old=ex.message}}
const oldWork=original();let timer;
await Promise.race([observedOld,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Old timing reproduction did not emit unhandled rejection')),3000))]);clearTimeout(timer);
releaseOld();await oldWork;await new Promise(r=>setImmediate(r));
for(const [name,first] of [['modelFirst','model'],['solverFirst','solver']]){
 phase=name;let release;const calls=[];
 const fetcher=(url,opts)=>{if(opts.cache!=='no-store')throw Error('Source cache guard changed');const kind=url.endsWith('.glb')?'model':'solver';calls.push(kind);
  const response=kind==='model'?badModel:badSolver;
  return kind===first?Promise.resolve(response()):new Promise(r=>release=()=>r(response()))
 };
 const p=loadPinnedSources(fetcher).catch(ex=>{caught[name]=ex.message});
 await p;if(calls.join(',')!=='model,solver'||typeof release!=='function')throw Error('Both tasks were not started before aggregate rejection');
 release();await new Promise(r=>setImmediate(r));
}
process.once('beforeExit',()=>{console.log(JSON.stringify({events,caught,unverified:globalThis.__badSourceRan??false}))});
`;
 const result=spawnSync(process.execPath,['--input-type=module','-e',child],{encoding:'utf8',timeout:10000});
 assert.equal(result.status,0,result.stderr);const evidence=JSON.parse(result.stdout.trim());
 assert.deepEqual(evidence.events.old,['Original model integrity mismatch.']);
 assert.deepEqual(evidence.events.modelFirst,[]);assert.deepEqual(evidence.events.solverFirst,[]);
 assert.equal(evidence.caught.modelFirst,'Original model integrity mismatch.');assert.equal(evidence.caught.solverFirst,'Original solver integrity mismatch.');
 assert.equal(evidence.unverified,false)
});
test('one immutable source-bound journal, original numeric checks retained',()=>{
 const initial=empty(),j=go('cover',action('pocket',{pocket:4}),'transfer','observe',action('angle',{angleDeg:60}),'observe',action('angle',{angleDeg:0}),'observe','transfer','cover');
 assert.equal(initial.events.length,0);assert.ok(Object.isFrozen(j)&&Object.isFrozen(j.events)&&Object.isFrozen(j.events[1].command));
 const s=e.replay(j);assert.equal(s.cover,'closed');assert.equal(s.custody,'parked');assert.equal(s.observationRevision,3);assert.equal(s.receipt,null);
 const states=[4,6,8].map(n=>e.replay({...j,events:j.events.slice(0,n)}));
 assert.deepEqual(states.map(x=>x.receipt.original.lightShadow.shadowCells),[4,7,0]);
 assert.deepEqual(states.map(x=>x.receipt.original.lightShadow.rasterLengthMm),[.1,7*.025,0]);
 for(const [i,x]of states.entries()){assert.deepEqual(x.receipt.original,solver.shadow(x.configuration,i));for(const k of ['materialChanged','measurementPerformed','calibrated','toolOperated'])assert.equal(x.receipt[k],false)}
 assert.equal(e.serialize(e.parse(e.serialize(j))),e.serialize(j));assert.deepEqual(e.replay(e.parse(e.serialize(j))),s);
});
test('unsafe/unavailable transfers and sample changes do not mutate journal',()=>{
 const j=empty(),a=go('cover',cfg('oversized',105)),b=go('cover','transfer');
 assert.throws(()=>e.append(j,{type:'transfer'}),/Lift/);assert.throws(()=>e.append(j,{type:'observe'}),/Seat/);
 assert.equal(e.replay(a).fit.clearanceMm,-.5);assert.throws(()=>e.append(a,{type:'transfer'}),/Oversized/);
 assert.throws(()=>e.append(b,{type:'cover'}),/Park/);assert.throws(()=>e.append(b,cfg('new',100)),/Park/);
 assert.throws(()=>e.append(b,{type:'pocket',pocket:2}),/park/);
 assert.throws(()=>e.append(j,{type:'angle',angleDeg:30}),/offered/);
 assert.throws(()=>e.append(j,cfg('x',NaN)),/offered/);assert.throws(()=>e.append(j,cfg('',100)),/witness ID/);
 assert.throws(()=>e.append(j,cfg('x',Infinity)),/offered/);
 assert.equal(a.events.length,2);assert.equal(b.events.length,2);
 const exact=go('cover',cfg('edge',104),'transfer');assert.equal(e.replay(exact).fit.clearanceMm,0);assert.equal(e.replay(exact).custody,'seated');
});
test('recovery event pauses committed custody; explicit resume only',()=>{
 const j=go('cover','transfer','observe','hold');const s=e.replay(j);
 assert.equal(s.hold,true);assert.equal(s.custody,'seated');assert.equal(s.receipt.original.revision,1);
 assert.throws(()=>e.append(j,{type:'transfer'}),/Resume/);assert.throws(()=>e.append(empty(),{type:'hold'}),/No open/);
 const resumed=seq(j,'resume','transfer','cover');assert.equal(e.replay(resumed).hold,false);assert.equal(e.replay(resumed).cover,'closed');
});
function filled(custody){let j=go('cover',...(custody==='seated'?['transfer']:[]));
 while(j.events.length<LIMIT){const s=e.replay(j);j=e.append(j,{type:'angle',angleDeg:s.configuration.angleDeg===45?0:45})}return j}
test('ordinary capacity leaves same-body manual return and closure available for seated and parked',()=>{
 for(const custody of ['seated','parked']){
  let j=filled(custody);assert.equal(j.events.length,LIMIT);assert.equal(e.replay(j).custody,custody);
  assert.throws(()=>e.append(j,{type:'angle',angleDeg:e.replay(j).configuration.angleDeg===45?0:45}),/Ordinary journal limit/);
  if(custody==='seated'){assert.throws(()=>e.append(j,{type:'observe'}),/Ordinary journal limit/);j=seq(j,'transfer')}
  else assert.throws(()=>e.append(j,{type:'transfer'}),/Ordinary journal limit/);
  assert.equal(e.replay(j).custody,'parked');j=seq(j,'cover');assert.ok(terminal(e.replay(j)));assert.throws(()=>e.append(j,{type:'cover'}),/Ordinary journal limit/);
  assert.equal(e.serialize(e.parse(e.serialize(j))),e.serialize(j));
 }
});
test('bounded repeated hold/resume cannot strand either seated or parked; recovery is always reachable',()=>{
 for(const custody of ['seated','parked']){
  let j=filled(custody),cycles=0;
  while(true){j=seq(j,'hold');assert.ok(e.replay(j).hold);assert.ok(j.events.length+reserve(e.replay(j))<=HARD_LIMIT);
   const saved=j;try{j=seq(j,'resume');cycles++}catch(ex){assert.match(ex.message,/Recovery reserve/);assert.equal(j,saved);break}
   if(cycles>HARD_LIMIT)throw Error('Unbounded recovery cycles');
  }
  assert.ok(cycles>=3);assert.ok(e.replay(j).hold);assert.throws(()=>e.append(j,{type:'transfer'}),/Resume/);
  const final=seq(j,'recover');assert.ok(terminal(e.replay(final)));assert.ok(final.events.length<=HARD_LIMIT);assert.equal(e.replay(final).configuration.sampleId,e.replay(j).configuration.sampleId);
  assert.equal(e.serialize(e.parse(e.serialize(final))),e.serialize(final));
 }
 assert.throws(()=>seq(empty(),'recover'),/requires paused/);
});
test('near-hard-limit resumed seated custody can still use ordinary safe return and closure',()=>{
 let j=filled('seated');while(j.events.length+2+3<=HARD_LIMIT)j=seq(j,'hold','resume');
 assert.ok(j.events.length>=HARD_LIMIT-4);assert.equal(e.replay(j).custody,'seated');assert.ok(!e.replay(j).hold);assert.ok(j.events.length+reserve(e.replay(j))<=HARD_LIMIT);
 const end=seq(j,'transfer','cover');assert.ok(terminal(e.replay(end)));assert.ok(end.events.length<=HARD_LIMIT);
});
test('noncanonical, out of order, source substitutions and unsafe descriptors rejected',()=>{
 const good=go('cover'),raw=e.serialize(good);assert.throws(()=>e.parse(' '+raw),/Noncanonical/);
 assert.throws(()=>e.parse(raw.replace(PINS.solverSha256,'0'.repeat(64))),/mismatch/);
 assert.throws(()=>e.parse(raw.replace('"sequence":1','"sequence":2')),/order/);
 assert.throws(()=>e.parse(raw.replace('"type":"cover"','"type":"cover","extra":1')),/shape/);
 assert.throws(()=>e.parse(raw.replace('"type":"cover"','"type":"cover","type":"cover"')),/Noncanonical/);
 assert.throws(()=>e.append(empty(),{type:'constructor'}),/Unknown/);
 let getter=false, malicious={type:'configure',sampleId:'test',get diameterMm(){getter=true;return 100}};
 assert.throws(()=>e.append(empty(),malicious),/descriptor/);assert.equal(getter,false);
 assert.throws(()=>e.append(empty(),Object.create({type:'cover'})),/Unknown/);
});
test('canonical persistence, source-bound replacement, exclusive storage refusal',()=>{
 const m=memory(),a=store(e,m);assert.equal(m.writes,0);const j=a.append({type:'cover'});assert.equal(m.value,e.serialize(j));assert.equal(m.writes,1);
 const peer=store(e,m);a.append({type:'transfer'});const raw=m.value;
 assert.throws(()=>peer.append({type:'angle',angleDeg:0}),/changed/);assert.equal(peer.lost(),true);assert.equal(m.value,raw);
 assert.throws(()=>a.replace(raw.replace(SCHEMA,'invalid')),/mismatch/);assert.equal(m.value,raw);
 a.replace(e.serialize(empty()));assert.equal(a.current().events.length,0);
 const again=store(e,m);assert.equal(again.current().events.length,0);
});
test('quota preserves original raw; read failures revoke; mismatch never claims write',()=>{
 const m=memory(),a=store(e,m);a.append({type:'cover'});const before=m.value;
 m.setItem=()=>{throw Error('Mock quota')};assert.throws(()=>a.append({type:'transfer'}),/quota/);assert.equal(m.value,before);assert.equal(a.lost(),false);
 m.getItem=()=>{throw Error('Mock access denied')};assert.throws(()=>a.current(),/denied/);assert.equal(a.lost(),true);
 const n=memory(),b=store(e,n);n.setItem=()=>{};assert.throws(()=>b.append({type:'cover'}),/readback/);assert.equal(b.lost(),true);assert.equal(n.value,null);
});
test('import snapshot rejects held/open/seated and stale same-tab raw, epoch, lease and context',()=>{
 const m=memory(),owner=store(e,m),lease={};let auth={allowed:true,lease,session:owner,epoch:1,state:e.replay(owner.current())};const read=()=>auth;
 const token=captureReplacement(read);assert.equal(token.raw,null);assert.ok(Object.isFrozen(token));
 owner.append({type:'cover'});owner.append({type:'cover'});auth={...auth,epoch:2,state:e.replay(owner.current())};
 assert.ok(terminal(auth.state));assert.throws(()=>validateReplacement(read,token),/changed/);
 const t2=captureReplacement(read);auth={...auth,epoch:3};assert.throws(()=>validateReplacement(read,t2),/changed/);
 const t3=captureReplacement(read);auth={...auth,lease:{}};assert.throws(()=>validateReplacement(read,t3),/changed/);
 const t4=captureReplacement(read);auth={...auth,allowed:false};assert.throws(()=>validateReplacement(read,t4),/changed/);
 for(const held of [go('cover'),go('cover','transfer'),go('cover','transfer','hold')]){
  auth={...auth,allowed:true,state:e.replay(held)};assert.throws(()=>captureReplacement(read),/terminal/);
 }
 auth={...auth,state:e.replay(owner.current())};const t5=captureReplacement(read);const raw=e.serialize(go('cover','transfer','hold'));const validated=validateReplacement(read,t5);validated.replace(raw);
 auth={...auth,epoch:auth.epoch+1,state:e.replay(owner.current())};assert.ok(auth.state.hold);assert.throws(()=>captureReplacement(read),/terminal/);
});
test('guard rejects unexpected storage raw; terminal reset starts fresh with explicit validated replacement',()=>{
 const m=memory(),owner=store(e,m);owner.append({type:'angle',angleDeg:0});let auth={allowed:true,lease:{},session:owner,epoch:1,state:e.replay(owner.current())};const read=()=>auth,token=captureReplacement(read);
 const next=e.serialize(empty());validateReplacement(read,token).replace(next);auth={...auth,epoch:2,state:e.replay(owner.current())};assert.equal(m.value,next);
 const stale=captureReplacement(read);m.external(e.serialize(go('cover')));assert.throws(()=>validateReplacement(read,stale),/Stored journal changed/);assert.equal(owner.lost(),true);
});
test('corrupt raw is retained and exact explicit repair rejects valid raw, changed raw, quota and readback failures',()=>{
 const raw='unreadable journal ⚠',m=memory(raw),repair=corruptStore(e,m,raw);assert.equal(repair.raw(),raw);assert.equal(m.writes,0);
 assert.throws(()=>store(e,m));assert.throws(()=>corruptStore(e,m,'different raw'),/changed/);
 const valid=e.serialize(empty());assert.throws(()=>corruptStore(e,m,valid),/valid/);
 m.setItem=()=>{throw Error('quota')};assert.throws(()=>repair.repair(),/quota/);assert.equal(m.value,raw);assert.equal(repair.lost(),false);
 const wrong=memory(raw),r2=corruptStore(e,wrong,raw);wrong.external('newer raw');assert.throws(()=>r2.repair(),/changed/);assert.equal(wrong.value,'newer raw');assert.ok(r2.lost());
 const noWrite=memory(raw),r3=corruptStore(e,noWrite,raw);noWrite.setItem=()=>{};assert.throws(()=>r3.repair(),/readback/);assert.equal(noWrite.value,raw);assert.ok(r3.lost());
 const unavailable=memory(raw),r4=corruptStore(e,unavailable,raw);unavailable.getItem=()=>{throw Error('actual storage read failure')};assert.throws(()=>r4.repair(),/read failure/);assert.ok(r4.lost());
 const n=memory(raw),good=corruptStore(e,n,raw),restored=good.repair();assert.equal(n.value,valid);assert.equal(n.writes,1);assert.equal(restored.raw(),valid);assert.ok(terminal(e.replay(restored.current())));
});
test('exclusive browser lock acquires one writer then releases',async()=>{
 let held=false;const locker={request:async(key,options,cb)=>{assert.equal(key,STORE);assert.deepEqual(options,{mode:'exclusive',ifAvailable:true});if(held)return cb(null);held=true;await cb({});held=false}};
 const first=await acquire(locker);assert.ok(first);assert.equal(await acquire(locker),null);
 first.release();await new Promise(r=>setTimeout(r,0));const next=await acquire(locker);assert.ok(next);next.release();
 assert.equal(await acquire({}),null);assert.equal(await acquire({request:()=>Promise.reject(Error('failure'))}),null);
});
test('same witness object, exact original seat poses and bounded inert animation',async()=>{
 const rig=await loadRig(T,bytes(model)),body=rig.witness;
 let j=go('cover'),s=e.replay(j);applyPose(rig,pose(rig,s));assert.equal(rig.cover.position.y,rig.coverBase.y+.3);
 for(let pocket=1;pocket<=6;pocket++){
  if(pocket>1)j=e.append(j,{type:'pocket',pocket});
  const a=pose(rig,e.replay(j));j=e.append(j,{type:'transfer'});const b=pose(rig,e.replay(j));
  for(let i=0;i<=10;i++){applyTransition(rig,a,b,i/10);const wb=new T.Box3().setFromObject(body),cb=new T.Box3().setFromObject(rig.cover);assert.ok(!wb.intersectsBox(cb),'source cover and body clear in sampled teaching pose');assert.equal(rig.witness,body)}
  applyPose(rig,b);assert.ok(Math.abs(body.position.x-rig.pockets[pocket-1].position.x)<1e-12);assert.ok(Math.abs(body.position.z-rig.pockets[pocket-1].position.z)<1e-12);assert.equal(body.position.y,rig.seatY);
  j=e.append(j,{type:'transfer'});applyPose(rig,pose(rig,e.replay(j)));assert.equal(body.position.distanceTo(rig.park),0)
 }
 assert.equal(rig.root.children.filter(n=>n.name==='witness').length,1);
 const closed=go(cfg('larger',120));applyPose(rig,pose(rig,e.replay(closed)));assert.equal(body.scale.x,1.2);
 assert.ok(!new T.Box3().setFromObject(body).intersectsBox(new T.Box3().setFromObject(rig.cover)));
});
test('held recovery keeps source cover lifted until the exact same body is parked',async()=>{
 const rig=await loadRig(T,bytes(model)),body=rig.witness,held=go('cover',action('pocket',{pocket:4}),'transfer','hold'),end=seq(held,'recover');
 const a=pose(rig,e.replay(held)),b=pose(rig,e.replay(end)),mid={...a,body:b.body,seated:false};
 for(let i=0;i<=10;i++){applyTransition(rig,a,mid,i/10);assert.equal(rig.witness,body);assert.equal(rig.cover.position.y,rig.coverBase.y+.30)}
 assert.equal(body.position.distanceTo(rig.park),0);
 for(let i=0;i<=10;i++){applyTransition(rig,mid,b,i/10);assert.equal(body.position.distanceTo(rig.park),0);assert.ok(!new T.Box3().setFromObject(body).intersectsBox(new T.Box3().setFromObject(rig.cover)))}
 assert.equal(rig.cover.position.y,rig.coverBase.y);assert.ok(terminal(e.replay(end)))
});
test('all source pocket controls have low-angle camera ray visibility while open',async()=>{
 const rig=await loadRig(T,bytes(model));applyPose(rig,pose(rig,e.replay(go('cover'))));const v=VIEWS.carrier;
 const camera=new T.OrthographicCamera(-.6,.6,.45,-.45,.01,30);camera.position.fromArray(v.p);camera.lookAt(new T.Vector3(...v.t));camera.updateMatrixWorld(true);
 const ray=new T.Raycaster();for(const p of rig.pockets){const a=p.position.clone();a.y+=.003;const screen=a.project(camera);ray.setFromCamera(new T.Vector2(screen.x,screen.y),camera);
  const hit=ray.intersectObject(rig.root,true)[0];assert.ok(hit);assert.equal(nodeAction(hit.object,rig.root),'pocket:'+p.name.slice(-1),p.name)
 }
});
