import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import * as optics from '../public/equipment/07-03/optics.mjs';
import {KEY,SCHEMA,FIXTURE,LIMIT,blankRaw,parseRaw,appendRaw,encodeUnits,decodeUnits,createCustody,compareFrames,frameFor} from '../public/equipment/07-03/micrometer-session.mjs';
const e=(action,value=null)=>({action,value}),run=(...events)=>events.reduce((r,v)=>appendRaw(r,v),null);
const A=run(e('seat')),B=run(e('seat'),e('index')),C=run(e('seat'),e('focus',1));
function harness(raw=null,{held=true,denied=false,quota=false}={}){
 let actual=raw,reads=0,writes=[],faults=[],owner=held,deny=denied,full=quota;
 const storage={getItem(k){assert.equal(k,KEY);reads++;if(deny)throw Error('denied');return actual},setItem(k,v){assert.equal(k,KEY);if(full)throw Error('quota');actual=v;writes.push(v)}};
 const authority=createCustody({storage,holds:()=>owner,onWithdraw:m=>{faults.push(m);owner=false}});
 return {authority,storage,peer:v=>actual=v,deny:v=>deny=v,hold:v=>owner=v,quota:v=>full=v,get actual(){return actual},get reads(){return reads},get writes(){return [...writes]},get faults(){return [...faults]}};
}
test('canonical fixed inert identity, replay exact and immutable detached views',()=>{
 const a=parseRaw(null);assert.equal(a.state.fixture,FIXTURE);assert.equal(a.state.location,'tray');assert.equal(a.state.revision,0);
 assert.equal(blankRaw(),JSON.stringify(a.record));assert.throws(()=>a.state.location='holder',TypeError);
 const raw=run(e('seat'),e('capture'),e('index'),e('capture'),e('return'));
 const r=parseRaw(raw);assert.deepEqual([r.state.location,r.state.objective,r.state.revision],['tray',20,5]);assert.deepEqual([r.state.captures[10].revision,r.state.captures[20].revision],[2,4]);
 assert.throws(()=>r.record.events[0].action='return',TypeError);assert.throws(()=>r.state.captures[10].objective=20,TypeError);
 assert.equal(encodeUnits(raw).length,raw.length*2);assert.equal(decodeUnits(encodeUnits(raw)),raw);
 for(const x of [JSON.stringify({...r.record,fixture:'anything'}),JSON.stringify({...r.record,checkpoint:{...r.state,revision:1}}),raw+'\n',JSON.stringify({...r.record,events:[{value:null,action:'seat'},...r.record.events.slice(1)]})])assert.throws(()=>parseRaw(x));
 assert.throws(()=>appendRaw(null,e('capture')),/Seat/);assert.throws(()=>appendRaw(A,e('seat')),/already/);assert.throws(()=>appendRaw(null,e('return')),/already/);
 assert.throws(()=>appendRaw(A,e('focus',NaN)));assert.throws(()=>appendRaw(A,e('stageX',11)));assert.throws(()=>appendRaw(A,{action:'index',value:null,hidden:'bad'}));
});
test('same slide actual original 10/20x raster and nominal measured 10µm, not invented output',()=>{
 const raw=run(e('seat'),e('capture'),e('index'),e('capture'));
 const s=parseRaw(raw).state,{ten,twenty,sameInputs,physicalPitchUm}=compareFrames(optics,s);
 assert.equal(sameInputs,true);assert.equal(physicalPitchUm,10);
 for(const [m,f] of [[10,ten],[20,twenty]]){
  const expected=optics.acquire({...optics.makeExample(),sampleId:FIXTURE,objective:m,parentRevision:s.captures[m].revision-1});
  assert.deepEqual(f.pixels,expected.pixels);assert.deepEqual(f.metadata,expected.metadata);assert.equal(f.width,384);assert.equal(f.height,256);
  assert.equal(f.metadata.pixelSizeUm,2.4/(.63*m));assert.ok(Math.abs(f.metadata.measurement.pitchUm-10)<=f.metadata.pixelSizeUm);
 }
 assert.ok(Math.abs(twenty.metadata.measurement.pitchPx/ten.metadata.measurement.pitchPx-2)<.03);
 let p=raw;for(let n=0;n<15;n++)p=appendRaw(p,e('stageY',10));p=appendRaw(p,e('capture'));const f=compareFrames(optics,parseRaw(p).state);assert.equal(f.sameInputs,false);assert.equal(f.twenty.metadata.measurement,null);
 const j=JSON.parse(raw);assert.ok(!JSON.stringify(j).includes('pixelSizeUm'),'No host-dependent solver values in durable journal');
});
test('cap reserves real fixture return and never traps an occupied slide',()=>{
 let raw=A;while(parseRaw(raw).state.revision<127)raw=appendRaw(raw,e('index'));
 assert.equal(parseRaw(raw).state.location,'holder');assert.throws(()=>appendRaw(raw,e('capture')),/reserve/);
 const final=appendRaw(raw,e('return'));assert.equal(parseRaw(final).state.revision,LIMIT);assert.equal(parseRaw(final).state.location,'tray');
 assert.throws(()=>appendRaw(final,e('index')),/Journal full/);
 let parked=null;for(let i=0;i<127;i++)parked=appendRaw(parked,e('index'));assert.throws(()=>appendRaw(parked,e('seat')),/reserve/);assert.equal(parseRaw(appendRaw(parked,e('index'))).state.location,'tray');
});
test('read-only owner, exact CAS, deferred import and storage denial never stale-adopt',()=>{
 const h=harness(A,{held:false});let a=h.authority.begin();assert.equal(a.valid,true);assert.equal(a.authority,false);assert.equal(h.authority.apply(e('index'),a).ok,false);assert.equal(h.writes.length,0);
 h.hold(true);assert.equal(h.authority.same(a,true),true);const committed=h.authority.apply(e('index'),a);assert.equal(committed.ok,true);assert.equal(h.actual,B);assert.equal(h.writes.length,1);assert.throws(()=>committed.view.state.objective=10,TypeError);
 const prepared=h.authority.current();h.peer(C);assert.equal(h.authority.replace(A,prepared).ok,false);assert.equal(h.actual,C);assert.equal(h.writes.length,1);assert.equal(h.authority.current().known,false);assert.equal(h.faults.length,1);
 h.peer(B);const n=h.reads;assert.equal(h.authority.current().known,false);assert.equal(h.reads,n);
 const deny=harness(A,{denied:true});assert.equal(deny.authority.begin().known,false);assert.equal(deny.faults.length,1);deny.deny(false);assert.equal(deny.authority.current().known,false);assert.equal(deny.writes.length,0);
});
test('captured trusted B→A and clear→A withdraw without own source read; foreign/session/synthetic inert',()=>{
 for(const [key,newValue] of [[KEY,B],[null,null]]){const h=harness(A),a=h.authority.begin(),reads=h.reads;h.peer(A);h.authority.relevant({trusted:true,area:'local',key,newValue});assert.equal(h.authority.current().known,false);assert.equal(h.reads,reads);assert.equal(h.writes.length,0);assert.equal(h.actual,A);assert.equal(h.authority.same(a),false)}
 const h=harness(A),a=h.authority.begin(),reads=h.reads;
 for(const q of [{trusted:false,area:'local',key:KEY,newValue:B},{trusted:true,area:'foreign',key:KEY,newValue:B},{trusted:true,area:'session',key:null,newValue:null},{trusted:true,area:'local',key:'other',newValue:B}])assert.equal(h.authority.relevant(q).known,true);
 assert.equal(h.reads,reads);assert.equal(h.authority.same(a,true),true);assert.equal(h.writes.length,0);
 h.authority.relevant({trusted:true,area:'unreadable',key:KEY,newValue:A});assert.equal(h.authority.current().known,false);
});
test('early trusted removal, clear, transient B→A and ambiguous area cannot silently adopt on first begin or lease',()=>{
 const cases=[
  [{trusted:true,area:'local',key:KEY,newValue:null}],
  [{trusted:true,area:'local',key:null,newValue:null}],
  [{trusted:true,area:'local',key:KEY,newValue:B},{trusted:true,area:'local',key:KEY,newValue:A}],
  [{trusted:true,area:'unreadable',key:KEY,newValue:null}],
  [{trusted:true,area:'unreadable',key:null,newValue:null}]
 ];
 for(const events of cases){
  const h=harness(A,{held:false});h.peer(events.at(-1).newValue);for(const q of events)assert.equal(h.authority.relevant(q).known,false);
  assert.equal(h.reads,0);assert.equal(h.writes.length,0);assert.equal(h.faults.length,1);h.hold(true);
  const offered=h.authority.begin();assert.equal(offered.known,false);assert.equal(offered.authority,false);assert.equal(offered.state,null);
  assert.equal(h.authority.apply(e('index'),offered).ok,false);assert.equal(h.reads,0);assert.equal(h.writes.length,0);
  assert.equal(h.actual,events.at(-1).newValue);
 }
 const blank=harness(null,{held:false});
 for(const q of [{trusted:false,area:'local',key:KEY,newValue:null},{trusted:true,area:'foreign',key:KEY,newValue:B},{trusted:true,area:'session',key:null,newValue:null},{trusted:true,area:'local',key:'unrelated',newValue:B}])assert.equal(blank.authority.relevant(q).known,false);
 assert.equal(blank.reads,0);assert.deepEqual(blank.faults,[]);const v=blank.authority.begin();assert.equal(v.known,true);assert.equal(v.valid,true);assert.equal(v.authority,false);assert.equal(v.state.location,'tray');assert.equal(blank.reads,1);assert.equal(blank.writes.length,0);
});
test('quota refusal keeps exact prior and repeated capacity journal; exact corrupt UTF16 export/repair',()=>{
 const h=harness(A,{quota:true}),a=h.authority.begin();assert.equal(h.authority.apply(e('index'),a).ok,false);assert.equal(h.actual,A);assert.equal(h.writes.length,0);assert.equal(h.authority.current().known,true);
 h.quota(false);assert.equal(h.authority.apply(e('index'),h.authority.current()).ok,true);assert.equal(h.actual,B);
 const units=[65,0,13,10,55296,55357,56832,56320,90],corrupt=String.fromCharCode(...units),raw=harness(corrupt),v=raw.authority.begin();
 assert.equal(v.known,true);assert.equal(v.valid,false);assert.equal(v.raw,corrupt);assert.deepEqual([...encodeUnits(corrupt)],[65,0,0,0,13,0,10,0,0,216,61,216,0,222,0,220,90,0]);assert.equal(decodeUnits(encodeUnits(corrupt)),corrupt);
 assert.equal(raw.authority.replace(blankRaw(),v,{repair:true,forensic:null}).ok,false);assert.equal(raw.actual,corrupt);assert.equal(raw.writes.length,0);
 assert.equal(raw.authority.replace(blankRaw(),v,{repair:true,forensic:corrupt}).ok,true);assert.equal(raw.actual,blankRaw());
 assert.throws(()=>decodeUnits(Uint8Array.of(255,254,65,0)));assert.throws(()=>decodeUnits(Uint8Array.of(65)));
});
test('all exact source package bytes and unchanged original solver binding',()=>{
 const sha=p=>createHash('sha256').update(readFileSync(new URL('../'+p,import.meta.url))).digest('hex');
 assert.equal(sha('public/equipment/07-03/microscope.glb'),'5ce30cffdfffd88fbe3633ba137c4771399266bf3a80dfd6ce0dfcaedc612691');
 assert.equal(sha('public/equipment/07-03/optics.mjs'),'fdc39017b85962dfb3c6c9d6bcbae4f59a04b3c29a5d30824e5ee00a096f4478');
 assert.equal(sha('public/equipment/07-03/handoff.mjs'),'def824cd0143ff6480772b49ef2dfd19d690d92186e4b8bc1fc379b7d81e5b92');
 assert.equal(sha('public/equipment/07-03/png-metadata.mjs'),'c02c74b96a55d5d56e72032e8510bda676b85220bfaa2699bc10e000be5c88a1');
 assert.equal(sha('public/simulations/crystal-palace/working-models/07-03.glb.gz'),'6fbe6ef63eb67baf6dd11b0dd1695689068dd90afbe502f8fec1101a8aa31f13');
});
