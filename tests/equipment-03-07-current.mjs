import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {base,example,ideal,apply,session,parse,normalizePair,report,STROKE_MM,LIMIT} from '../public/equipment-prototypes/03-07/current/state.mjs';
const move={type:'hoist',left:true,right:true},step=(s,a)=>apply(s,a);
function open(s){if(s.direction!=='up')s=step(s,{type:'direction',value:'up'});while(s.hoodMm!==STROKE_MM)s=step(s,move);return s}
function close(s){if(s.direction!=='down')s=step(s,{type:'direction',value:'down'});while(s.hoodMm!==0)s=step(s,move);return s}
function transfer(s,k){
 s=open(s);s=step(s,{type:'pickup',slot:k});s=step(s,{type:'place',slot:k,xUm:1000,zUm:-1000});s=close(s);s=open(s);return step(s,{type:'retrieve',slot:k})
}
function inspect(s,k){for(const type of ['load','seat','read','recoverCoupon'])s=step(s,{type,slot:k});return s}
function run(name){let s=base(example(name));for(const k of ['A','B'])s=inspect(transfer(s,k),k);return step(s,{type:'compare'})}
test('Pinned donor exact HTML/GLB and source nodes/materials/triangles',()=>{
 const html=fs.readFileSync(new URL('../public/equipment-prototypes/03-07/index.html',import.meta.url));
 const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
 assert.equal(html.length,2097272);assert.equal(sha(html),'9a5576058b26d8096b153843381577dbff07d8c3379640f7717f1c8d87e48b81');
 const b=Buffer.from(html.toString().match(/__OXFORD_GLB__="([A-Za-z0-9+/=]+)"/)[1],'base64');
 assert.equal(b.length,871724);assert.equal(sha(b),'44bee0ef060e121eb98402d2222955e07893552ebdd9c16e5ad70523de68f966');
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));assert.equal(j.nodes.length,121);assert.equal(j.materials.length,20);
 assert.equal(j.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+j.accessors[p.indices].count/3,0),16536);
 for(const k of ['Inspection_cutaway_shell','HoistLeft','HoistRight','HoistUpDown','InertStop','PlatenSeat','WitnessCouponA','WitnessCouponB','InspectionNest','ProbeCarriage','ProbeTip','ElectrodeA','ElectrodeB','MeasureKey','ReturnKey'])assert(j.nodes.some(n=>n.name===k));
 assert.equal(j.nodes.find(n=>n.name==='ProbeCarriage').extras.stroke_mm,35);
});
test('Ideal uniform twin formula and exact 2:1 comparison',()=>{
 const s=run('twins');assert.equal(s.measurements.A.capacitanceMicroPf,354167513);assert.equal(s.measurements.B.capacitanceMicroPf,177083756);assert.equal(s.comparison.ratioMicro,'2000000');
 const r=report(s);assert.equal(r.measurements.A.sampleId,'DRY-A');assert.equal(r.measurements.A.sourceRevision,0);assert.equal(r.custody.A.phase,'recovered');assert.equal(r.physicalMeasurement,false);assert.equal(r.materialModified,false);assert.equal(r.operationQualified,false)
});
test('Uneven map sums parallel tiles with exact ratio 1.75',()=>{
 const s=run('tiled');assert.equal(s.comparison.ratioMicro,'1750000');assert.equal(s.measurements.A.partials.length,2);assert.equal(s.measurements.A.capacitanceMicroPf,309896574)
});
test('Single hoist input, ending position and partial access refused',()=>{
 let s=base();assert.throws(()=>step(s,{type:'hoist',left:true,right:false}),/distinct controls/);
 s=step(s,move);assert.equal(s.hoodMm,30);assert.throws(()=>step(s,{type:'pickup',slot:'A'}),/Open fully/);
 s=open(s);assert.throws(()=>step(s,move),/endpoint/);
});
test('Single body, center target, hand-carry and exact chamber traversal',()=>{
 let s=open(base());s=step(s,{type:'pickup',slot:'A'});assert.throws(()=>step(s,{type:'pickup',slot:'B'}),/one parked/);
 assert.throws(()=>step(s,{type:'place',slot:'A',xUm:2000,zUm:1}),/centering/);
 assert.throws(()=>step(s,{type:'place',slot:'A',xUm:NaN,zUm:0}),/range/);
 s=step(s,{type:'direction',value:'down'});assert.throws(()=>step(s,move),/Park/);
 s=step(s,{type:'place',slot:'A',xUm:1200,zUm:1600});assert.equal(s.coupons.A.phase,'platen');
 assert.throws(()=>step(s,{type:'retrieve',slot:'A'}),/Close on/);s=step(s,move);assert.equal(s.hoodMm,240);assert.equal(s.coupons.A.visit,false);
 s=close(s);assert(s.coupons.A.visit);assert.throws(()=>step(s,{type:'retrieve',slot:'A'}),/reopen fully/);
 s=open(s);s=step(s,{type:'retrieve',slot:'A'});assert.equal(s.coupons.A.phase,'retrieved');assert.equal(s.pair.coupons.A.sampleId,'DRY-A')
});
test('Oversize receiver refuses and can be returned unread',()=>{
 let s=transfer(base(example('oversize')),'A');assert.throws(()=>step(s,{type:'load',slot:'A'}),/receiving envelope/);
 s=step(s,{type:'returnRack',slot:'A'});assert.equal(s.coupons.A.phase,'rack');assert.equal(s.measurements.A,null)
});
test('Thin body cannot seat beyond source stroke',()=>{
 const p=JSON.parse(JSON.stringify(example()));p.coupons.A.bodyMm.height=.9;let s=transfer(base(p),'A');s=step(s,{type:'load',slot:'A'});assert.throws(()=>step(s,{type:'seat',slot:'A'}),/probe stroke/);
});
test('Stop and loss retain exact pose and custody; no action while held',()=>{
 let s=open(base());s=step(s,{type:'pickup',slot:'A'});s=step(s,{type:'place',slot:'A',xUm:20,zUm:30});s=step(s,{type:'direction',value:'down'});s=step(s,move);
 const h=step(s,{type:'lost'});assert(h.hold);assert.equal(h.hoodMm,s.hoodMm);assert.deepEqual(h.coupons,s.coupons);assert.throws(()=>step(h,move),/Held/);
 const r=step(h,{type:'recoverHold'});assert.equal(r.hoodMm,s.hoodMm);assert.deepEqual(r.coupons,s.coupons);assert(!r.hold)
});
test('Input schema refuses malformed, nonfinite, accessor, duplicate and fraction mismatch',()=>{
 let p=JSON.parse(JSON.stringify(example()));p.coupons.A.bodyMm.width=Infinity;assert.throws(()=>normalizePair(p),/finite/);
 p=JSON.parse(JSON.stringify(example()));p.coupons.B.sampleId=p.coupons.A.sampleId;assert.throws(()=>normalizePair(p),/distinct/);
 p=JSON.parse(JSON.stringify(example('tiled')));p.coupons.A.thickness.tiles[0].fraction=.24;assert.throws(()=>normalizePair(p),/total/);
 p=JSON.parse(JSON.stringify(example()));let touched=false;Object.defineProperty(p,'pairId',{enumerable:true,get(){touched=true;return 'ignored'}});assert.throws(()=>normalizePair(p),/non-data/);assert(!touched)
});
test('Canonical replay, frozen views and input alias prevention',()=>{
 let raw=null,lock=true;const e=session({authority:()=>lock,write:(v,prev)=>{assert.equal(prev,raw);raw=v}});
 const p=JSON.parse(JSON.stringify(example('tiled')));e.replace(p,true);p.coupons.A.thickness.tiles[0].fraction=.8;
 assert.equal(e.view().pair.coupons.A.thickness.tiles[0].fraction,.25);assert.throws(()=>{e.view().pair.coupons.A.bodyMm.width=99},TypeError);
 const a={type:'hoist',left:true,right:true};e.dispatch(a);a.left=false;
 assert.equal(e.view().events[0].left,true);assert.equal(parse(raw).snapshot.hoodMm,30);assert.equal(session({raw,authority:()=>false,write:()=>assert.fail()}).export(),raw);
 const before=raw;lock=false;assert.throws(()=>e.dispatch({type:'stop'}),/Inspection only/);assert.equal(raw,before)
});
test('Mismatched replay and malformed stored bytes are preserved, explicit valid replacement only',()=>{
 let raw='corrupt',writes=0;const e=session({raw,authority:()=>true,write:(v,prev)=>{assert.equal(raw,prev);raw=v;writes++}});
 assert(e.view().readOnly);assert.equal(e.view().raw,'corrupt');assert.throws(()=>e.dispatch(move),/Inspection only/);assert.throws(()=>e.replace('{}'),/Unexpected/);assert.equal(writes,0);
 e.replace(example(),true);assert.equal(writes,1);assert.equal(e.view().readOnly,false);
 const x=JSON.parse(raw);x.snapshot.hoodMm=270;assert.throws(()=>parse(JSON.stringify(x)),/mismatched/);assert.throws(()=>parse(raw+'\n'),/Noncanonical/)
});
test('Failed hold persistence cannot advertise a stored hold or permit further replacement',()=>{
 let raw=null,fail=false;const e=session({authority:()=>true,write:(v,p)=>{assert.equal(p,raw);if(fail)throw Error('quota');raw=v}});
 e.dispatch(move);const prior=raw;fail=true;const h=e.lose();assert(h.failed&&h.readOnly&&!h.snapshot.hold);assert.equal(raw,prior);assert.throws(()=>e.replace(example(),true),/reload/);
});
test('Capacity reserves room for a hold and recovery without extra motion',()=>{
 let s=base();for(let i=0;i<LIMIT.normal;i++)s=apply(s,{type:'direction',value:s.direction==='up'?'down':'up'});
 assert.throws(()=>apply(s,move),/near capacity/);s=apply(s,{type:'lost'});assert(s.hold);s=apply(s,{type:'recoverHold'});assert(!s.hold);assert.equal(s.revision,LIMIT.normal+2)
});
test('No measurement or comparison before required physical custody',()=>{
 let s=base();assert.throws(()=>step(s,{type:'read',slot:'A'}),/Seat/);assert.throws(()=>step(s,{type:'compare'}),/recover both/);
 s=transfer(s,'A');s=step(s,{type:'load',slot:'A'});assert.throws(()=>step(s,{type:'read',slot:'A'}),/Seat/);s=step(s,{type:'seat',slot:'A'});s=step(s,{type:'read',slot:'A'});assert.throws(()=>report(s),/Complete/);assert.equal(s.measurements.A.physicalMeasurement,false)
});
