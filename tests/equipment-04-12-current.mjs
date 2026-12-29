import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import {HTML_SHA,SOURCE_SHA,MAX_EVENTS,WAFERS,CASES,projection,fresh,step,restore,serialized,receipt,safeTerminal,SOURCE_POSE,ZERO} from '../public/equipment-prototypes/04-12/current/state.mjs';
import {decodeSource,loadRig,poseOf,interpolated,applyPose,sha,nodeAction} from '../public/equipment-prototypes/04-12/current/rig.mjs';
import {createSessionStore,STORAGE_KEY} from '../public/equipment-prototypes/04-12/current/session.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const send=(s,...cmds)=>cmds.reduce((a,c)=>{const r=step(a,typeof c==='string'?{type:c}:c);assert.ok(r.accepted,r.reason);return r.session},s);
const pair=()=>send(fresh(),'LOWER_SEAT','UPPER_SEAT');
const near=(a,b)=>assert.ok(a.distanceTo(new T.Vector3(...b))<1e-7,[a.toArray(),b].join(' '));
test('authored full/half with optional known exclusion: exact projected areas',()=>{
 assert.equal(projection('square',ZERO,false).areasMm2.overlap,100);assert.equal(projection('square',ZERO,true).areasMm2.available,94);
 const h={xUm:5000,yUm:0,quarterTurns:0};assert.deepEqual(projection('square',h,true).areasMm2,{lower:100,upper:100,overlap:50,excluded:6,available:44});
 assert.equal(projection('square',{xUm:10000,yUm:0,quarterTurns:0},true).areasMm2.available,0);assert.equal(projection('square',{xUm:-5000,yUm:0,quarterTurns:0},true).areasMm2.available,50);
});
test('asymmetric quarter turns, clipped exclusion, signed coordinates and integer area',()=>{
 assert.deepEqual(projection('rectangle',{xUm:5000,yUm:0,quarterTurns:1},true).areasMm2,{lower:100,upper:60,overlap:30,excluded:3,available:27});
 assert.equal(projection('rectangle',{xUm:5000,yUm:0,quarterTurns:0},false).areasMm2.overlap,30);assert.equal(projection('rectangle',{xUm:6000,yUm:0,quarterTurns:0},false).areasMm2.overlap,24);assert.equal(projection('rectangle',{xUm:6000,yUm:0,quarterTurns:1},false).areasMm2.overlap,20);assert.doesNotThrow(()=>projection('square',{xUm:12000,yUm:16000,quarterTurns:0},false));
 assert.equal(projection('rectangle',{xUm:0,yUm:5000,quarterTurns:0},false).areasMm2.overlap,30);
 assert.equal(projection('rectangle',{xUm:0,yUm:5000,quarterTurns:1},false).areasMm2.overlap,30);
 const r=projection('square',{xUm:4999,yUm:1,quarterTurns:0},true);assert.equal(r.areasUm2.overlap,5001*9999);
 assert.ok(Object.isFrozen(r.rectanglesUm)&&Object.isFrozen(r.rectanglesUm.lower));
});
test('two immutable original parent identities; custody order guarded',()=>{
 let s=fresh();assert.equal(step(s,{type:'UPPER_SEAT'}).accepted,false);s=send(s,'LOWER_SEAT');assert.equal(step(s,{type:'REVIEW'}).accepted,false);s=send(s,'UPPER_SEAT');assert.equal(step(s,{type:'LOWER_RECOVER'}).accepted,false);assert.equal(step(s,{type:'SELECT',caseId:'rectangle'}).accepted,false);
 s=send(s,'HALF',{type:'MASK',enabled:true},'REVIEW');assert.equal(receipt(s).areasMm2.available,44);assert.deepEqual(receipt(s).parents,WAFERS);assert.ok(Object.isFrozen(s.state.wafers.lower));for(const k of ['physical','measured','calibrated','operationQualified','materialRevisionChanged','bondCreated'])assert.equal(receipt(s)[k],false);
 s=send(s,'UPPER_RECOVER','LOWER_RECOVER');assert.ok(safeTerminal(s.state));assert.equal(s.state.lower,'recovered');assert.equal(s.state.upper,'recovered');assert.equal(s.state.activeObservation,null);assert.equal(receipt(s).completedSeq,5);
});
test('stale projection retained visibly, canonical state and invalid commands',()=>{
 const s=send(pair(),'REVIEW','HALF');assert.equal(s.state.activeObservation,null);assert.equal(receipt(s).areasMm2.overlap,100);assert.throws(()=>{s.state.pose.xUm=50},TypeError);
 for(const c of [{type:'POSE',xUm:20001,yUm:0,quarterTurns:0},{type:'POSE',xUm:20000,yUm:20000,quarterTurns:0},{type:'POSE',xUm:1.5,yUm:0,quarterTurns:0},{type:'POSE',xUm:-0,yUm:0,quarterTurns:0},{type:'POSE',xUm:0,yUm:0,quarterTurns:4},{type:'HEAT'},{type:'ALIGN',extra:true},{get type(){throw Error('getter executed')}}])assert.equal(step(s,c).accepted,false);
 assert.equal(step({...s},{type:'REVIEW'}).accepted,false);
});
test('hold at seated lower or pair, invalid order and exact recovery',()=>{
 let s=send(fresh(),'LOWER_SEAT',{type:'HOLD',reason:'graphics-loss'});assert.equal(step(s,{type:'UPPER_SEAT'}).accepted,false);s=send(s,'RESUME','UPPER_SEAT','HALF',{type:'HOLD',reason:'page-interruption'},'RESUME','REVIEW','UPPER_RECOVER','LOWER_RECOVER');const raw=serialized(s),r=restore(raw);assert.equal(serialized(r),raw);assert.deepEqual(receipt(r),receipt(s));assert.throws(()=>restore(raw+'\n'),/Noncanonical/);const d=JSON.parse(raw);d.events[1].to=['recovered','recovered'];assert.throws(()=>restore(JSON.stringify(d)),/falsified/);
});
test('bounded reserve allows safe terminal recovery after saturation',()=>{
 let s=pair();for(let i=2;i<MAX_EVENTS-8;i++)s=send(s,'ALIGN');assert.equal(step(s,{type:'REVIEW'}).accepted,false);s=send(s,{type:'HOLD',reason:'graphics-loss'},'RESUME','UPPER_RECOVER','LOWER_RECOVER');assert.ok(safeTerminal(s.state));assert.equal(serialized(restore(serialized(s))),serialized(s));assert.equal(step(s,{type:'LOWER_SEAT'}).accepted,false)
});
function fake(){let val=null,fail=false;return {getItem:k=>val,setItem(k,v){if(fail)throw Error('quota test');val=v},raw:()=>val,replace:v=>val=v,fail:v=>fail=v}}
test('lease and context gate, storage CAS, failed write preserves raw and state',()=>{
 const f=fake(),a=createSessionStore(f);a.read();assert.equal(a.action({type:'LOWER_SEAT'}).accepted,false);a.setWriter(true);assert.equal(a.action({type:'LOWER_SEAT'}).accepted,false);a.setHealthy(true);assert.equal(a.action({type:'LOWER_SEAT'}).accepted,true);
 const raw=f.raw();const before=a.view().session;f.fail(true);assert.equal(a.action({type:'HOLD',reason:'graphics-loss'}).accepted,false);assert.equal(f.raw(),raw);assert.equal(a.view().session,before);assert.ok(a.view().fault);assert.equal(a.action({type:'LOWER_RECOVER'}).accepted,false);
});
test('late async import, corrupt raw and explicit repair',async()=>{
 const f=fake(),a=createSessionStore(f);a.read();a.setWriter(true);a.setHealthy(true);let release;const p=a.importWithAuthority(a.capture(),()=>new Promise(r=>release=r));a.setHealthy(false);release(serialized(fresh()));assert.equal((await p).accepted,false);assert.equal(f.raw(),null);a.setHealthy(true);f.replace('broken');a.read();assert.equal(a.view().canRepair,true);assert.equal((await a.importWithAuthority(a.capture(),async()=>serialized(fresh()))).accepted,false);assert.equal(f.raw(),'broken');assert.equal((await a.importWithAuthority(a.capture(),async()=>serialized(fresh()),true)).accepted,true);assert.equal(f.raw(),serialized(fresh()));
});
test('asynchronous import refuses seated authority even valid raw',async()=>{
 const f=fake(),a=createSessionStore(f);a.setWriter(true);a.setHealthy(true);assert.ok(a.action({type:'LOWER_SEAT'}).accepted);const b=f.raw();assert.equal((await a.importWithAuthority(a.capture(),async()=>serialized(fresh()))).accepted,false);assert.equal(f.raw(),b);
});
test('exact historical donor and named source body hierarchy',async()=>{
 const html=readFileSync(new URL('../public/equipment-prototypes/04-12/index.html',import.meta.url));assert.equal(await sha(html),HTML_SHA);const g=await decodeSource(html);assert.equal(g.byteLength,1015528);assert.equal(await sha(g),SOURCE_SHA);
 const rig=await loadRig(T,g);assert.equal(rig.nodes.length,387);assert.equal(rig.triangles,56016);assert.equal(rig.uniqueTriangles,25536);assert.equal(rig.meshNodes,366);
 assert.equal(rig.lower.parent,rig.fixture);assert.equal(rig.upper.parent,rig.fixture);assert.equal(nodeAction(rig.lower.children[0],rig.root),'lower');assert.equal(nodeAction(rig.upper.children[0],rig.root),'upper');assert.equal(nodeAction(rig.node('Fixed_red_cap_no_action').children[0],rig.root),null);
 let biased=0;rig.upper.traverse(q=>{if(q.isMesh&&q.material.transparent){assert.ok(q.material.polygonOffset&&q.material.polygonOffsetUnits===-4);biased++}});assert.ok(biased>0);const p=poseOf(send(pair(),'HALF').state);applyPose(T,rig,p);near(rig.lower.position,SOURCE_POSE.seatLower);near(rig.upper.position,[.005,.02555,0]);
 const s=send(send(pair(),'HALF'),'UPPER_RECOVER','LOWER_RECOVER');applyPose(T,rig,poseOf(s.state));near(rig.lower.position,SOURCE_POSE.homeLower);near(rig.upper.position,SOURCE_POSE.homeUpper);
 const a=poseOf(fresh().state),b=poseOf(send(fresh(),'LOWER_SEAT').state);const shown=interpolated(a,b,.5,'lower');assert.ok(Math.abs(shown.lower[1]-.085)<1e-8);assert.deepEqual(interpolated(a,b,1,'lower'),b);
 const corrupted=Buffer.from(html);corrupted[0]^=1;await assert.rejects(decodeSource(corrupted),/integrity mismatch/);
});
