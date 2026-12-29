import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../public/vendor/three/three.module.js';
import {engine,empty,terminal,reserve,PINS,STORE,LIMIT,HARD_LIMIT,MAX_RAW} from '../public/equipment/05-01/current/state.mjs';
import {sha,verified,loadSolver,loadPinnedSources,forensicBytes,store,corruptStore,captureReplacement,validateReplacement,acquire} from '../public/equipment/05-01/current/session.mjs';
import {loadRig,pose,applyPose,mixPose,scanPose,recoveryPoses,nodeAction,pickSource,VIEWS} from '../public/equipment/05-01/current/rig.mjs';
const dir=new URL('../public/equipment/05-01/',import.meta.url),source=await readFile(new URL('solver.mjs',dir)),model=await readFile(new URL('dektakxt.glb',dir)),fixture=await readFile(new URL('ionmill-input-example.json',dir));
const buf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
assert.equal(await sha(source),PINS.solverSha256);const solver=await import('data:text/javascript;base64,'+source.toString('base64')),e=engine(solver);
const act=(type,props={})=>({type,...props}),seq=(j,...commands)=>commands.reduce((x,c)=>e.append(x,typeof c==='string'?act(c):c),j),go=(...a)=>seq(empty(),...a),state=j=>e.replay(j),setting=(key,value)=>act('settings',{key,value});
const ready=()=>go('power','hood','load','hood','tower');
const lower=(j)=>seq(j,'load','hood','tower');
function memory(raw=null){let writes=0;return{getItem:k=>(assert.equal(k,STORE),raw),setItem:(k,v)=>{assert.equal(k,STORE);raw=v;writes++},get raw(){return raw},get writes(){return writes},external:v=>raw=v}}
test('exact GLB/solver/fixture, all source action IDs and one coupon/stylus datum',async()=>{
 assert.equal(await sha(model),PINS.modelSha256);assert.equal(await sha(fixture),PINS.exampleSha256);
 const r=await loadRig(T,buf(model));assert.equal(r.nodes.length,34);assert.equal(r.triangles,5613);assert.equal(r.nodes.filter(n=>n.name==='coupon_anchor').length,1);
 assert.ok(r.seat.distanceTo(r.tip.getWorldPosition(new T.Vector3()))<2e-7);
 for(const [name,action] of [['hood_handle','hood'],['front_power_button','power'],['sample_action','load'],['station_start','scan'],['Drive and sensor head','tower']])assert.equal(nodeAction(r.node(name).children[0],r.root),action);
 for(const name of ['port_host','port_power','port_service','display_anchor','scan_stage','coupon_body','coupon_face','stylus_tip'])assert.ok(r.node(name));
 const tampered=Buffer.from(model);tampered[100]^=1;await assert.rejects(loadRig(T,buf(tampered)),/integrity/);
});
test('tampered source never executes unchecked bytes; immediate rejection chains',async()=>{
 globalThis.__bad05=false;await assert.rejects(loadSolver(new Response('globalThis.__bad05=true;')),/integrity/);assert.equal(globalThis.__bad05,false);
 await assert.rejects(verified(new Response('not found',{status:404}),PINS.modelSha256,'model'),/fetch failed/);
 const events=[],fetcher=(url,opts)=>{assert.equal(opts.cache,'no-store');events.push(url);return url.endsWith('.glb')?Promise.resolve(new Response('bad original')):new Promise(r=>setTimeout(()=>r(new Response('globalThis.__bad05=true;')),30))};
 await assert.rejects(loadPinnedSources(fetcher),/Original model integrity mismatch/);await new Promise(r=>setTimeout(r,60));assert.equal(events.length,2);assert.equal(globalThis.__bad05,false)
});
test('safe cold start, exact source numerical result and journal replay',()=>{
 const initial=state(empty());assert.ok(terminal(initial));assert.equal(initial.sample.sampleId,'SHV2318-IDEAL');
 const q=ready(),pre=state(q);assert.ok(pre.power&&pre.loaded&&pre.down&&!pre.hood);
 const v=seq(q,'scan'),s=state(v);assert.equal(s.receipt.original.meanStepUm,solver.scan(pre).result.meanStepUm);assert.ok(Math.abs(s.receipt.original.meanStepUm-9.993)<1e-10);
 assert.deepEqual(s.receipt.original,solver.scan(pre).result);
 assert.equal(s.receipt.original.classification,'simulated');for(const k of ['measurementPerformed','calibrated','materialChanged'])assert.equal(s.receipt[k],false);
 assert.equal(s.receipt.original.runs[0].trace[0].x,-550);assert.equal(s.receipt.original.runs[1].trace[0].x,550);assert.equal(s.receipt.original.runs[1].trace.at(-1).time,4.4);
 assert.equal(s.receipt.original.referenceExpandedUm,.029);assert.equal(s.receipt.original.calibrationId,'VIRTUAL-LVDT-LINEAR-1');
 assert.ok(e.csv(s.receipt.original).startsWith('sampleId,sampleRevision,scanRevision,calibrationId,direction'));
 const end=seq(v,'tower','hood','load','hood','power');assert.ok(terminal(state(end)));assert.equal(state(end).priorReceipt.original.scanRevision,1);
 assert.equal(e.serialize(e.parse(e.serialize(end))),e.serialize(end));assert.ok(Object.isFrozen(end)&&Object.isFrozen(end.events[3].command))
});
test('exact original 04-04 simulated surface map import and two-run trace',()=>{
 const raw=JSON.parse(fixture),profile=e.prepareSample(raw);assert.equal(profile.sampleId,'AU-STEP-TRANSFER');assert.equal(profile.revision,raw.sample.revision);assert.equal(profile.map.row,8);
 const declared=go('power','hood',act('declare',{profile,example:true})),park=state(declared);assert.equal(park.loaded,false);assert.equal(park.range,6.5);
 const pre=lower(declared),done=state(seq(pre,'scan')),res=done.receipt.original;
 const base=solver.step({...solver.initial(),hood:true},'import',{raw,example:true}).state;
 const original=solver.scan({...base,hood:false,power:true,down:true,loaded:true}).result;
 assert.deepEqual(res,original);assert.ok(Math.abs(res.runs[0].signedStepUm+.06)<1e-10);
 assert.equal(res.sourceProfile.map.row,8);assert.equal(res.referenceExpandedUm,null);assert.equal(res.sampleRevision,raw.sample.revision);
});
test('explicit interlocks refuse unsafe handling and scan settings without mutating prior journal',()=>{
 const j=empty(),r=ready(),a=go('power','hood');
 for(const command of ['load','tower','scan'])assert.throws(()=>seq(j,command));
 assert.throws(()=>seq(r,'hood'),/Raise/);assert.throws(()=>seq(r,'power'),/Raise/);assert.throws(()=>seq(r,'load'),/Raise/);
 assert.throws(()=>seq(r,'standard'),/Park/);assert.throws(()=>seq(a,'tower'),/Power on, close hood/);
 assert.throws(()=>seq(r,setting('radius',3)),/outside/);assert.throws(()=>seq(r,setting('points',NaN)),/outside/);
 const small=seq(r,setting('range',6.5));assert.throws(()=>seq(small,'scan'),/range/);assert.equal(state(small).sequence,0);
 const short=seq(r,setting('length',100));assert.throws(()=>seq(short,'scan'),/plateau/);assert.equal(state(short).sequence,0);
 const tilt=seq(r,setting('tilt',2));assert.ok(Math.abs(state(seq(tilt,'scan')).receipt.original.meanStepUm-9.993)<.0015);
});
test('import canonical structure refuses arbitrary reference claims and accessor schema',()=>{
 assert.throws(()=>e.prepareSample({...solver.standard(),segments:[[-700,0,0],[0,700,8]]}),/Reserved reference/);
 let evaluated=false;const malicious={get schema(){evaluated=true;return 'bts.ionmill.result.v1'},sample:{}};
 assert.throws(()=>e.prepareSample(malicious));assert.equal(evaluated,false);
 assert.throws(()=>e.prepareSample(JSON.parse(fixture),-1),/row/);
 assert.throws(()=>e.prepareSample({...solver.standard(),map:{schema:'bts.ionmill.sample.v1',row:8,yFromLowerEdgeUm:10}}),/Reserved/);
 const p={schema:solver.SCHEMA,sampleId:'custom',revision:1,segments:[[-100,0,0],[0,100,.2]],edgeUm:0};assert.equal(e.prepareSample(p).sampleId,'custom');
 const q=go('hood',act('declare',{profile:e.prepareSample(p),example:false}));assert.equal(state(q).sample.sampleId,'custom');
 assert.equal(state(q).loaded,false);
});
function full(active){let j=active;while(j.events.length<LIMIT)j=seq(j,setting('tilt',state(j).tilt===0?1:0));return j}
test('ordinary cap preserves explicit same-body cleanup and repeated held recovery capacity',()=>{
 for(const base of [go('power','hood'),ready()]){
  const j=full(base);assert.throws(()=>seq(j,setting('tilt',2)),/Ordinary/);
  let manual=j;if(state(manual).down)manual=seq(manual,'tower');if(state(manual).loaded&&!state(manual).hood)manual=seq(manual,'hood');if(state(manual).loaded)manual=seq(manual,'load');if(state(manual).hood)manual=seq(manual,'hood');if(state(manual).power)manual=seq(manual,'power');assert.ok(terminal(state(manual)));
  let cyc=j,cycles=0;while(true){cyc=seq(cyc,'hold');assert.ok(cyc.events.length+reserve(state(cyc))<=HARD_LIMIT);try{cyc=seq(cyc,'resume');cycles++}catch(ex){assert.match(ex.message,/Recovery reserve/);break}if(cycles>HARD_LIMIT)throw Error('unbounded')}
  assert.ok(cycles>=3);assert.ok(terminal(state(seq(cyc,'recover'))));
 }
});
test('raw byte reserve protects terminal recovery and trace budget blocks excessive acquisition',()=>{
 let j=go('hood'),rejected=false;for(let i=0;i<30;i++){const segments=Array.from({length:1000},(_,v)=>[v-500,v-499,Math.sin(v)]),profile=e.prepareSample({schema:solver.SCHEMA,sampleId:'large-'+i,revision:i,segments,edgeUm:0});
  try{j=seq(j,act('declare',{profile,example:false}))}catch(ex){assert.match(ex.message,/byte recovery reserve/);rejected=true;break}}
 assert.ok(rejected);assert.ok(e.serialize(j).length<MAX_RAW);assert.ok(terminal(state(seq(j,'hood'))));let h=seq(j,'hold');assert.ok(terminal(state(seq(h,'recover'))));
 let s=seq(ready(),setting('points',1601),setting('repeats',6));for(let i=0;i<8;i++)s=seq(s,'scan');assert.throws(()=>seq(s,'scan'),/trace budget/);assert.ok(terminal(state(seq(s,'tower','hood','load','hood','power'))))
});
test('noncanonical/raw source tampering and exclusive store/repair safety',()=>{
 const j=ready(),raw=e.serialize(j);assert.throws(()=>e.parse(' '+raw),/Noncanonical/);assert.throws(()=>e.parse(raw.replace(PINS.solverSha256,'0'.repeat(64))),/mismatch/);
 const m=memory(),a=store(e,m);a.append(act('power'));const p=store(e,m);a.append(act('hood'));assert.throws(()=>p.append(act('load')),/changed/);assert.equal(p.lost(),true);
 const original=m.raw;m.setItem=()=>{throw Error('quota')};assert.throws(()=>a.append(act('load')),/quota/);assert.equal(m.raw,original);assert.equal(a.lost(),false);
 const bad=memory('broken'),repair=corruptStore(e,bad,'broken');assert.equal(repair.raw(),'broken');assert.equal(repair.repair().raw(),e.serialize(empty()));
});
test('terminal replacement and open/parked declaration snapshots reject stale async authority',()=>{
 const m=memory(),owner=store(e,m),lease={};let auth={allowed:true,lease,session:owner,epoch:1,state:state(owner.current())};const read=()=>auth;
 const token=captureReplacement(read);owner.append(act('hood'));owner.append(act('hood'));auth={...auth,epoch:2,state:state(owner.current())};assert.throws(()=>validateReplacement(read,token),/changed/);
 owner.append(act('hood'));auth={...auth,epoch:3,state:state(owner.current())};assert.throws(()=>captureReplacement(read),/safe/);
 const safe=x=>x.hood&&!x.loaded&&!x.down&&!x.hold,t2=captureReplacement(read,safe);owner.append(act('load'));auth={...auth,epoch:4,state:state(owner.current())};assert.throws(()=>validateReplacement(read,t2,safe),/changed/);
 owner.append(act('load'));auth={...auth,epoch:5,state:state(owner.current())};const t3=captureReplacement(read,safe);auth={...auth,lease:{}};assert.throws(()=>validateReplacement(read,t3,safe),/changed/);
});
test('exclusive lease only one writer, exact release',async()=>{
 let held=false;const locks={request:async(k,opts,cb)=>{assert.equal(k,STORE);assert.deepEqual(opts,{mode:'exclusive',ifAvailable:true});if(held)return cb(null);held=true;await cb({});held=false}};
 const a=await acquire(locks);assert.ok(a);assert.equal(await acquire(locks),null);a.release();await new Promise(r=>setTimeout(r,0));const b=await acquire(locks);assert.ok(b);b.release()
});
test('same coupon and exact rig scan body/stage travel, sampled open hood clearance',async()=>{
 const rig=await loadRig(T,buf(model)),body=rig.coupon,hood=rig.hood;
 const before=pose(rig,state(go('power','hood'))),after=pose(rig,state(go('power','hood','load')));
 for(let i=0;i<=20;i++){mixPose(rig,before,after,i/20);assert.equal(rig.coupon,body);assert.ok(!new T.Box3().setFromObject(body).intersectsBox(new T.Box3().setFromObject(hood)),'sampled open hood clearance')}
 assert.ok(body.position.distanceTo(rig.seat)<1e-10);
 const s=state(seq(ready(),'scan')),tr=s.receipt.original.runs[0].trace;
 for(let i=0;i<=10;i++){const index=scanPose(rig,s,tr,i/10),delta=(tr[index].x-(tr[0].x+tr.at(-1).x)/2)/1e6;assert.ok(Math.abs(rig.stage.position.z-rig.stageBase.z-delta)<1e-12);assert.ok(Math.abs(body.position.z-rig.seat.z-delta)<1e-12)}
 applyPose(rig,pose(rig,s));assert.equal(rig.coupon,body);assert.ok(body.position.distanceTo(rig.seat)<1e-12)
});
test('held recovery orders tower raise, hood opening, same body park, hood close and indicator off',async()=>{
 const rig=await loadRig(T,buf(model)),held=state(seq(ready(),'hold')),done=state(seq(seq(ready(),'hold'),'recover')),poses=recoveryPoses(rig,held,done);assert.equal(poses.length,6);
 assert.equal(poses[0].tower,0);assert.equal(poses[1].tower,.044);assert.equal(poses[2].hood,-64*Math.PI/180);assert.equal(poses[3].loaded,false);assert.ok(poses[3].body.distanceTo(rig.park)<1e-12);assert.equal(poses[4].hood,0);assert.equal(poses[5].power,false);
 for(let j=0;j<poses.length-1;j++)for(let i=0;i<=10;i++){mixPose(rig,poses[j],poses[j+1],i/10);if(j===2)assert.ok(!new T.Box3().setFromObject(rig.coupon).intersectsBox(new T.Box3().setFromObject(rig.hood)))}
 assert.ok(rig.coupon.position.distanceTo(rig.park)<1e-12);assert.ok(terminal(done));
});
test('actual source rays identify cover, power, scan, coupon and tower from appropriate views',async()=>{
 const r=await loadRig(T,buf(model)),world=(n,y=0)=>n.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,y,0));
 const cases=[['overview',go(),[['hood','hood'],['power','power'],['scan','scan'],['coupon','load']]],['front',go('power'),[['tower','tower']]],['cradle',go('power','hood'),[['coupon','load']]],['display',ready(),[['scan','scan']]]];
 for(const [name,j,targets]of cases){applyPose(r,pose(r,state(j)));const v=VIEWS[name],h=v.span,w=h*1.4,c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.005,30);c.position.fromArray(v.p);c.lookAt(new T.Vector3(...v.t));c.updateMatrixWorld(true);
 const pts={hood:world(r.node('hood_handle')),coupon:world(r.coupon,.001),tower:world(r.node('Drive and sensor head')),power:world(r.node('status_lamp')),scan:world(r.node('station_start'),.003)};
 for(const [key,want]of targets){const p=pts[key].project(c),q=new T.Raycaster();q.setFromCamera(new T.Vector2(p.x,p.y),c);assert.equal(pickSource(q,r)?.action,want,key)}}
});
test('forensic raw export preserves exact UTF-16LE NUL, lone surrogates and CRLF',async()=>{
 const raw='A'+String.fromCharCode(0,0xd800,13,10,0xdc00)+'Z';
 const expected=[65,0,0,0,0,216,13,0,10,0,0,220,90,0];const bytes=forensicBytes(raw);
 assert.deepEqual([...bytes],expected);const blob=new Blob([bytes],{type:'application/octet-stream'});assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())],expected);
 const view=new DataView(bytes.buffer);const recovered=Array.from({length:raw.length},(_,i)=>String.fromCharCode(view.getUint16(i*2,true))).join('');assert.equal(recovered,raw);
 assert.notDeepEqual([...new Uint8Array(await new Blob([raw]).arrayBuffer())],expected);
});
test('denied saved custody read never writes or fabricates a session, runtime read denial distinguished',()=>{
 const mounted=e.serialize(ready());let writes=0;
 const denied={getItem(){throw Error('SecurityError: denied journal read')},setItem(){writes++}};
 assert.throws(()=>store(e,denied),/denied/);assert.equal(writes,0);
 assert.throws(()=>corruptStore(e,denied,'corrupt'),/denied/);assert.equal(writes,0);
 const m=memory(mounted),owner=store(e,m);assert.ok(owner.current());assert.equal(owner.readDenied(),false);
 m.getItem=()=>{throw Error('SecurityError: denied during current read')};
 assert.throws(()=>owner.append(act('scan')),/denied/);assert.equal(owner.readDenied(),true);assert.equal(owner.lost(),true);assert.equal(m.raw,mounted);assert.equal(m.writes,0);
 const bad=memory('bad'+String.fromCharCode(0xd800)),rep=corruptStore(e,bad,bad.raw);bad.getItem=()=>{throw Error('denied repair read')};
 assert.throws(()=>rep.repair(),/denied/);assert.equal(rep.readDenied(),true);assert.equal(rep.lost(),true);assert.equal(bad.writes,0)
});
