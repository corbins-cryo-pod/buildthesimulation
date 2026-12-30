import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as solver from '../public/equipment/09-01/solver.mjs';
import {KEY,SCHEMA,FIXTURE,MODEL_SHA,SOLVER_SHA,LIMIT,MAX_BYTES,CONTACTS,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,projectResult,profileConfig,createCustody} from '../public/equipment/09-01/passive-session.mjs';
import {plotSpec} from '../src/lib/equipment/09-01/passive-plot.mjs';
const e=(action,value=null)=>({action,value}),record=(...ev)=>ev.reduce((raw,x)=>appendRaw(raw,x),null),state=raw=>parseRaw(raw).state;
const A=record(e('lead:WE')),B=record(e('lead:WE'),e('lead:WE'));
function h(raw=A){let value=raw,reads=0,writes=0,holds=true,deniedRead=false,deniedWrite=false,withdrawals=0;
 const storage={getItem(k){assert.equal(k,KEY);reads++;if(deniedRead)throw Error('denied');return value},setItem(k,v){assert.equal(k,KEY);if(deniedWrite)throw Error('quota');writes++;value=v}};
 const c=createCustody({storage,holds:()=>holds,onWithdraw(){holds=false;withdrawals++}});
 return {c,storage,read:()=>reads,writes:()=>writes,raw:()=>value,peer:v=>value=v,denyRead:()=>deniedRead=true,denyWrite:()=>deniedWrite=true,release:()=>holds=false,withdrawals:()=>withdrawals}
}
test('exact original donor, both complete original solver copies and canonical identity',()=>{
 const hash=p=>createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex');
 assert.equal(hash('../public/equipment/09-01/reference-600-plus.glb'),MODEL_SHA);assert.equal(hash('../public/equipment/09-01/solver.mjs'),SOLVER_SHA);assert.equal(hash('../src/lib/equipment/09-01/solver.mjs'),SOLVER_SHA);
 const b=parseRaw(blankRaw());assert.equal(b.record.schema,SCHEMA);assert.equal(b.state.fixture,FIXTURE);assert.equal(b.record.sourceModel,MODEL_SHA);assert.equal(b.record.sourceSolver,SOLVER_SHA);assert.equal(b.state.revision,0);assert.equal(b.state.capture,null);
 assert.deepEqual(b.state,state(null));assert.throws(()=>parseRaw(''));assert.throws(()=>parseRaw(' '+blankRaw()));assert.throws(()=>parseRaw(blankRaw().replace(MODEL_SHA,'0'.repeat(64))));
});
test('original ideal solver exact math, safe nominal capture receipt and signed data; no measured claim',()=>{
 let raw=record(e('run')),s=state(raw),r=projectResult(solver,s);
 assert.equal(s.acquisitions,1);assert.deepEqual(s.capture,{profile:'parallel',inputRevision:0,resultRevision:1});assert.deepEqual(r,solver.solve(profileConfig(solver,'parallel'),0));assert.equal(r.provenance.measuredOnHardware,false);
 const [re,im]=solver.impedance(0,1000,1e-6,1/(2*Math.PI*1000*1e-6));assert.ok(Math.abs(re-500)<1e-8&&Math.abs(im+500)<1e-8&&Math.abs(Math.hypot(re,im)-1000/Math.sqrt(2))<1e-8);
 assert.deepEqual(r,projectResult(solver,state(raw)));
 raw=appendRaw(raw,e('profile','capacitor'));assert.equal(state(raw).capture,null);raw=appendRaw(raw,e('run'));
 r=projectResult(solver,state(raw));assert.equal(r.revision,2);assert.deepEqual(r,solver.solve(profileConfig(solver,'capacitor'),1));assert.ok(r.points.some(p=>p.currentA===2.2e-7)&&r.points.some(p=>p.currentA===-2.2e-7));assert.equal(solver.waveform(r).kind,'simulated');
 raw=appendRaw(raw,e('profile','overload'));raw=appendRaw(raw,e('run'));r=projectResult(solver,state(raw));
 assert.equal(r.revision,3);assert.equal(r.overloadCount,r.points.length);assert.ok(r.points.every(p=>p.overload&&p.magnitudeOhm===null&&p.phaseDeg===null));
 assert.equal(plotSpec(r).empty,true);assert.throws(()=>projectResult({...solver,solve:()=>({...r,provenance:{measuredOnHardware:true}})},state(raw)));
});
test('all four source terminal states, virtual connector and power refuse before any nominal acquisition',()=>{
 for(const x of [e('power'),e('connector'),...CONTACTS.map(k=>e('lead:'+k))]){
  let raw=record(x,e('run')),s=state(raw);assert.equal(s.acquisitions,0);assert.equal(s.capture,null);assert.match(s.last,/^blocked-/);assert.equal(projectResult(solver,s),null);
  raw=appendRaw(raw,x);raw=appendRaw(raw,e('run'));assert.equal(state(raw).acquisitions,1);assert.ok(projectResult(solver,state(raw)));
 }
 const raw=record(e('lead:WE'),e('lead:CE'),e('run'));assert.equal(state(raw).last,'blocked-open:WE,CE');assert.equal(state(raw).capture,null);
});
test('canonical state is frozen, action journal exact, acquisition cleared on every state change',()=>{
 const raw=record(e('run'));let q=parseRaw(raw);assert.ok(Object.isFrozen(q.state)&&Object.isFrozen(q.state.leads)&&Object.isFrozen(q.state.capture));assert.throws(()=>{q.state.leads.WE=false});
 assert.equal(state(appendRaw(raw,e('lead:WE'))).capture,null);assert.throws(()=>appendRaw(raw,e('profile','actual specimen')));assert.throws(()=>appendRaw(raw,e('run',0)));assert.throws(()=>appendRaw(raw,{action:'run',value:null,extra:1}));
 const forged=JSON.parse(raw);forged.checkpoint.capture.inputRevision=500;assert.throws(()=>parseRaw(JSON.stringify(forged)));assert.throws(()=>parseRaw(raw.replace('"sourceSolver"','"sourceSolvex"')));
});
test('exact reserve at 127: only inert park remains, no active process or fabricated hold',()=>{
 let raw=null;for(let i=0;i<LIMIT-1;i++)raw=appendRaw(raw,e('power'));
 assert.equal(state(raw).revision,LIMIT-1);assert.throws(()=>appendRaw(raw,e('run')),/reserve/);assert.throws(()=>appendRaw(raw,e('lead:WE')),/reserve/);assert.throws(()=>appendRaw(raw,e('profile','capacitor')),/reserve/);
 const end=appendRaw(raw,e('park'));let s=state(end);assert.equal(s.revision,LIMIT);assert.equal(s.power,false);assert.equal(s.cable,false);assert.ok(CONTACTS.every(k=>s.leads[k]===false));assert.equal(s.capture,null);assert.equal(s.last,'parked');assert.throws(()=>appendRaw(end,e('park')),/full/);
 assert.equal(parseRaw(end).raw,end);assert.equal(decodeUnits(encodeUnits(end)),end);
});
test('exact malformed forensic UTF16LE code units, no Unicode replacement or silent normalization',()=>{
 const units=[65,0,13,10,55296,55357,56832,56320,90],x=String.fromCharCode(...units);assert.deepEqual([...new Uint16Array(encodeUnits(x).buffer)],units);assert.equal(decodeUnits(encodeUnits(x)),x);assert.throws(()=>parseRaw(x));assert.throws(()=>decodeUnits(Uint8Array.of(255,254,65,0)));assert.throws(()=>decodeUnits(Uint8Array.of(65)));assert.throws(()=>parseRaw('x'.repeat(MAX_BYTES)));
});
test('custody returns defensive immutable copies, same exact raw only and native writer required',()=>{
 let t=h(),a=t.c.begin();assert.ok(a.authority);assert.ok(Object.isFrozen(a.state.leads));assert.throws(()=>{a.state.leads.CE=false});let q=t.c.apply(e('lead:WE'),a);assert.ok(q.ok);assert.equal(t.raw(),B);assert.equal(t.writes(),1);assert.ok(Object.isFrozen(q.view.state));assert.equal(t.c.apply(e('power'),a).ok,false);t.release();assert.equal(t.c.apply(e('power'),q.view).ok,false);assert.equal(t.writes(),1)
});
test('trusted captured B→A and clear→A withdraw before own read, foreign/session/synthetic inert',()=>{
 for(const payload of [{key:KEY,newValue:B},{key:null,newValue:null}]){const t=h(),a=t.c.begin(),r=t.read();t.c.relevant({trusted:true,area:'local',...payload});assert.equal(t.read(),r);assert.equal(t.c.current().known,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),A)}
 const t=h(),a=t.c.begin(),r=t.read();for(const p of [{trusted:false,area:'local',key:KEY,newValue:B},{trusted:true,area:'session',key:null,newValue:null},{trusted:true,area:'foreign',key:KEY,newValue:B},{trusted:true,area:'local',key:'else',newValue:B}])t.c.relevant(p);assert.equal(t.read(),r);assert.ok(t.c.same(a,true));
});
test('early removal/null/unknown-area trusted event prevents first read or later writer adoption',()=>{
 for(const p of [{area:'local',key:KEY,newValue:null},{area:'local',key:null,newValue:null},{area:'unreadable',key:KEY,newValue:A},{area:'local',key:KEY,newValue:B}]){const t=h();t.c.relevant({trusted:true,...p});assert.equal(t.read(),0);const a=t.c.begin();assert.equal(a.known,false);assert.equal(a.authority,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.read(),0);assert.equal(t.writes(),0)}
});
test('first source read denial distinct from readable corrupt and blank',()=>{
 let t=h();t.denyRead();assert.equal(t.c.begin().known,false);assert.equal(t.c.current().raw,null);assert.equal(t.writes(),0);
 t=h('bad\ud800\u0000');const a=t.c.begin();assert.equal(a.known,true);assert.equal(a.valid,false);assert.equal(a.raw,t.raw());assert.equal(t.c.replace(blankRaw(),a,{repair:true,forensic:'different'}).ok,false);assert.equal(t.c.replace(blankRaw(),a,{repair:true,forensic:a.raw}).ok,true);assert.equal(t.writes(),1);
 t=h(null);const b=t.c.begin();assert.equal(b.valid,true);assert.equal(b.raw,null);
});
test('stale exact raw before notification and quota denial preserve prior bytes, no false re-adoption',()=>{
 let t=h(),a=t.c.begin();t.peer(B);assert.equal(t.c.current().known,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),B);
 t=h();a=t.c.begin();t.denyWrite();const result=t.c.apply(e('lead:WE'),a);assert.equal(result.ok,false);assert.equal(t.raw(),A);assert.equal(t.writes(),0);assert.equal(t.c.current().raw,A);
});
test('exact prepared import token rejects peer drift and stale affirmative; exact success once',()=>{
 let t=h(),a=t.c.begin();t.peer(B);assert.equal(t.c.replace(B,a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),B);
 t=h();a=t.c.begin();assert.equal(t.c.replace(B,a).ok,true);assert.equal(t.raw(),B);assert.equal(t.writes(),1);assert.equal(t.c.replace(A,a).ok,false);
});
test('narrow scientific plot keeps actual signed original values, no overload trace, proper distinct units',()=>{
 const r=projectResult(solver,state(record(e('run')))),p=plotSpec(r,280);
 assert.equal(p.frame.width,280);assert.equal(p.xTicks.length,3);assert.equal(p.labels.x,"Z′ (Ω)");assert.equal(p.labels.y,"−Z″ (Ω)");assert.deepEqual(p.rows[0],[r.points[0].reOhm,-r.points[0].imOhm]);assert.ok(p.points.filter(Boolean).every(([x,y])=>x>=p.frame.left-1e-12&&x<=p.frame.right+1e-12&&y>=p.frame.top-1e-12&&y<=p.frame.bottom+1e-12));
 const c=projectResult(solver,state(record(e('profile','capacitor'),e('run')))),z=plotSpec(c,700);assert.equal(z.labels.y,'Nominal current (µA)');assert.ok(z.rows.some(p=>p[1]>0)&&z.rows.some(p=>p[1]<0));
});
