import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as solver from '../public/equipment/10-02/adc.mjs';
import {KEY,SCHEMA,FIXTURE,MODEL_SHA,SOLVER_SHA,MANIFEST_SHA,ARCHIVE_SHA,LIMIT,MAX_BYTES,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,projectResult,profileInput,createCustody} from '../public/equipment/10-02/passive-session.mjs';
import {plotSpec} from '../src/lib/equipment/10-02/passive-plot.mjs';
const dir=new URL('../public/equipment/10-02/',import.meta.url),archive=JSON.parse(readFileSync(new URL('multiclamp-input.json',dir),'utf8'));
const e=(action,value=null)=>({action,value}),record=(...ev)=>ev.reduce((raw,x)=>appendRaw(raw,x),null),state=raw=>parseRaw(raw).state,project=raw=>projectResult(solver,state(raw),archive);
const A=record(e('power')),B=record(e('power'),e('power'));
function h(raw=A){let v=raw,reads=0,writes=0,held=true,denyRead=false,denyWrite=false,withdrawals=0;const storage={getItem(k){assert.equal(k,KEY);reads++;if(denyRead)throw Error('denied');return v},setItem(k,n){assert.equal(k,KEY);if(denyWrite)throw Error('quota');writes++;v=n}};const c=createCustody({storage,holds:()=>held,onWithdraw(){held=false;withdrawals++}});return {c,storage,read:()=>reads,writes:()=>writes,raw:()=>v,peer:n=>v=n,denyRead:()=>denyRead=true,denyWrite:()=>denyWrite=true,release:()=>held=false,withdrawals:()=>withdrawals}}
test('exact original source, ADC, manifest and synthetic archive bytes',()=>{
 for(const [n,d] of [['digidata-1550b.glb',MODEL_SHA],['adc.mjs',SOLVER_SHA],['xr-manifest.json',MANIFEST_SHA],['multiclamp-input.json',ARCHIVE_SHA]])assert.equal(createHash('sha256').update(readFileSync(new URL(n,dir))).digest('hex'),d);
 const b=parseRaw(blankRaw());assert.equal(b.record.schema,SCHEMA);assert.equal(b.state.fixture,FIXTURE);assert.equal(b.record.sourceManifest,MANIFEST_SHA);assert.equal(b.record.sourceArchive,ARCHIVE_SHA);assert.deepEqual(b.state,state(null));assert.throws(()=>parseRaw(''));assert.throws(()=>parseRaw(' '+blankRaw()));assert.throws(()=>parseRaw(blankRaw().replace(ARCHIVE_SHA,'0'.repeat(64))));
});
test('signed original ramp, true ideal codes and flags, exact 13 supplied points and clock',()=>{
 const s=state(record(e('run'))),r=project(record(e('run')));assert.deepEqual(r,solver.acquire(solver.state()));assert.equal(s.capture.sourceRevision,0);assert.equal(s.capture.outputRevision,1);assert.equal(r.channels[0].codes.length,13);assert.equal(r.channels[0].codes[6],0);assert.deepEqual(r.channels[0].overload,[-1,0,0,0,0,0,0,0,0,0,0,0,1]);assert.equal(r.dtS,.001);
 assert.equal(r.channels[0].samples[0],-10);assert.equal(r.channels[0].samples.at(-1),32767*solver.LSB);assert.equal(r.provenance.type,'simulated');
 const raw=record(e('run'),e('run'));assert.equal(state(raw).acquisitions,2);assert.equal(project(raw).revision,1);assert.equal(state(raw).capture.outputRevision,1);
});
test('two original reference source knots share the exact ideal clock and mapping',()=>{
 const raw=record(e('profile','dual'),e('map',6),e('rate',2000),e('run')),r=project(raw);assert.equal(r.channels.length,2);assert.deepEqual(r.channels.map(c=>c.terminal),['AI6','AI7']);assert.equal(r.t0S,2);assert.equal(r.dtS,.0005);assert.equal(r.channels[0].codes.length,9);
 assert.ok(Math.abs(r.channels[0].samples[1]-.5)<=solver.LSB/2);assert.ok(Math.abs(r.channels[1].samples[1]+.5)<=solver.LSB/2);assert.deepEqual(r.channels.map(c=>c.overload),[Array(9).fill(0),Array(9).fill(0)]);
 assert.equal(state(appendRaw(raw,e('map',7))).capture,null);const blocked=appendRaw(appendRaw(raw,e('map',7)),e('run'));assert.equal(state(blocked).last,'blocked-map');assert.equal(project(blocked),null);
});
test('archived original ideal circuit input file and output replay exact original, no hardware claim',()=>{
 const raw=record(e('profile','archive'),e('run')),r=project(raw),s=solver.state();solver.act(s,'source',archive);const want=solver.act(s,'run');assert.deepEqual(r,want);assert.equal(r.parentRevision,1);assert.equal(r.revision,2);assert.equal(r.provenance.sourceProvenance.type,'simulated');assert.equal(r.channels[0].codes.length,131);assert.equal(solver.scopeReplay(r),readFileSync(new URL('scope-replay.csv',dir),'utf8'));const frozen=profileInput(solver,'archive',archive);assert.ok(Object.isFrozen(frozen)&&Object.isFrozen(frozen.channels[0].samples));assert.throws(()=>frozen.channels[0].samples[0]=9);assert.throws(()=>profileInput(solver,'archive',{...archive,sampleId:'wrong'}));assert.throws(()=>profileInput(solver,'arbitrary',archive));
});
test('virtual off/host/source state refuses without a stale report and valid path resumes',()=>{
 for(const [action,status]of [['power','blocked-power'],['usb','blocked-usb'],['connected','blocked-source']]){let raw=record(e('run'),e(action));assert.equal(project(raw),null);raw=appendRaw(raw,e('run'));assert.equal(state(raw).last,status);assert.equal(state(raw).acquisitions,1);assert.equal(project(raw),null);raw=appendRaw(appendRaw(raw,e(action)),e('run'));assert.equal(state(raw).acquisitions,2);assert.ok(project(raw))}
});
test('invalid map/rate/profile and forged output state never enter canonical raw',()=>{
 for(const x of [e('map',8),e('map',1.1),e('rate',0),e('rate',Infinity),e('rate','1000'),e('profile','uploaded'),e('run',0),{action:'run',value:null,extra:1}])assert.throws(()=>appendRaw(null,x));
 const raw=record(e('run'));let p=parseRaw(raw);assert.ok(Object.isFrozen(p.state)&&Object.isFrozen(p.state.capture));assert.throws(()=>p.state.capture.outputRevision=9);const forged=JSON.parse(raw);forged.checkpoint.capture.outputRevision=9;assert.throws(()=>parseRaw(JSON.stringify(forged)));assert.throws(()=>projectResult({...solver,acquire:()=>({...project(raw),revision:9})},state(raw),archive));
});
test('cap127 exact reserved inert park, no fake active process or overwrite',()=>{
 let raw=null;for(let i=0;i<LIMIT-1;i++)raw=appendRaw(raw,e('power'));assert.equal(state(raw).revision,127);
 for(const x of [e('run'),e('profile','dual'),e('map',1)])assert.throws(()=>appendRaw(raw,x),/reserve/);
 let end=appendRaw(raw,e('park'));let s=state(end);assert.equal(s.revision,128);assert.equal(s.last,'parked');assert.equal(s.power||s.usb||s.connected,false);assert.equal(s.capture,null);assert.throws(()=>appendRaw(end,e('park')),/full/);assert.equal(decodeUnits(encodeUnits(end)),end);
});
test('exact malformed UTF16 code units and BOM refusal',()=>{
 const units=[65,0,13,10,55296,55357,56832,56320,90],s=String.fromCharCode(...units);assert.deepEqual([...new Uint16Array(encodeUnits(s).buffer)],units);assert.equal(decodeUnits(encodeUnits(s)),s);assert.throws(()=>parseRaw(s));assert.throws(()=>decodeUnits(Uint8Array.of(255,254,65,0)));assert.throws(()=>decodeUnits(Uint8Array.of(65)));assert.throws(()=>parseRaw('x'.repeat(MAX_BYTES)));
});
test('exact custody immutable view, same current raw and native writer only',()=>{
 const t=h(),a=t.c.begin();assert.ok(a.authority);assert.ok(Object.isFrozen(a.state));assert.throws(()=>a.state.power=true);const q=t.c.apply(e('power'),a);assert.ok(q.ok);assert.equal(t.raw(),B);assert.equal(t.writes(),1);assert.equal(t.c.apply(e('power'),a).ok,false);t.release();assert.equal(t.c.apply(e('power'),q.view).ok,false);assert.equal(t.writes(),1);
});
test('trusted captured B→A and clear→A sticky withdrawal before own getter; foreign/session/synthetic inert',()=>{
 for(const payload of [{key:KEY,newValue:B},{key:null,newValue:null}]){const t=h(),a=t.c.begin(),n=t.read();t.c.relevant({trusted:true,area:'local',...payload});assert.equal(t.read(),n);assert.equal(t.c.current().known,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),A)}
 const t=h(),a=t.c.begin(),n=t.read();for(const p of [{trusted:false,area:'local',key:KEY,newValue:B},{trusted:true,area:'session',key:null,newValue:null},{trusted:true,area:'foreign',key:KEY,newValue:B},{trusted:true,area:'local',key:'other',newValue:B}])t.c.relevant(p);assert.equal(t.read(),n);assert.ok(t.c.same(a,true));
});
test('early key/null/unreadable area before any first read never adopts or grants writer',()=>{
 for(const p of [{area:'local',key:KEY,newValue:null},{area:'local',key:null,newValue:null},{area:'unreadable',key:KEY,newValue:A},{area:'local',key:KEY,newValue:B}]){const t=h();t.c.relevant({trusted:true,...p});assert.equal(t.read(),0);const a=t.c.begin();assert.equal(a.known,false);assert.equal(a.authority,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.read(),0);assert.equal(t.writes(),0)}
});
test('storage read denied distinct from readable corrupt and blank, exact forensic repair only',()=>{
 let t=h();t.denyRead();assert.equal(t.c.begin().known,false);assert.equal(t.c.current().raw,null);assert.equal(t.writes(),0);
 t=h('bad\ud800\u0000');const a=t.c.begin();assert.equal(a.known,true);assert.equal(a.valid,false);assert.equal(a.raw,t.raw());assert.equal(t.c.replace(blankRaw(),a,{repair:true,forensic:'different'}).ok,false);assert.equal(t.c.replace(blankRaw(),a,{repair:true,forensic:a.raw}).ok,true);assert.equal(t.writes(),1);
 t=h(null);const b=t.c.begin();assert.equal(b.valid,true);assert.equal(b.raw,null);
});
test('stale exact raw before notification and real quota failure preserve prior raw',()=>{
 let t=h(),a=t.c.begin();t.peer(B);assert.equal(t.c.current().known,false);assert.equal(t.c.apply(e('run'),a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),B);
 t=h();a=t.c.begin();t.denyWrite();assert.equal(t.c.apply(e('power'),a).ok,false);assert.equal(t.raw(),A);assert.equal(t.c.current().raw,A);assert.equal(t.writes(),0);
});
test('exact prepared consent/replacement rejects stale peer, succeeds once',()=>{
 let t=h(),a=t.c.begin();t.peer(B);assert.equal(t.c.replace(B,a).ok,false);assert.equal(t.writes(),0);assert.equal(t.raw(),B);
 t=h();a=t.c.begin();assert.equal(t.c.replace(B,a).ok,true);assert.equal(t.raw(),B);assert.equal(t.writes(),1);assert.equal(t.c.replace(A,a).ok,false);
});
test('all chart widths preserve exact original sampled volts and flags, no hidden generated values',()=>{
 for(const raw of [record(e('run')),record(e('profile','dual'),e('rate',2000),e('run')),record(e('profile','archive'),e('run'))]){const r=project(raw);
  for(const width of [220,253,293,323,419,420,600,700]){const p=plotSpec(r,width);assert.equal(p.frame.width,width);assert.equal(p.duration,(r.channels[0].codes.length-1)*r.dtS*1000);
   p.channels.forEach((c,i)=>{assert.equal(c.id,r.channels[i].id);assert.deepEqual(c.points.map(v=>v.volts),r.channels[i].samples);assert.deepEqual(c.points.map(v=>v.over),r.channels[i].overload);assert.ok(c.points.every(v=>v.x>=p.frame.left-1e-12&&v.x<=p.frame.right+1e-12&&v.y>=p.frame.top-1e-12&&v.y<=p.frame.bottom+1e-12))});
  }
 }assert.equal(plotSpec(null,320),null);
});
