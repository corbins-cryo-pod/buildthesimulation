import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {rods,scaffold,DEFAULT_KERNEL,compile,simulate,centerUm,validateDesign,append,parseRaw,blankRaw,createAuthority,CAP,KEY} from '../public/equipment/06-01/voxel.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const mock=(initial=null)=>{
 let value=initial,deny=false,writeDeny=false,writes=0,owns=true;
 const storage={getItem(k){assert.equal(k,KEY);if(deny)throw Error('denied');return value;},setItem(k,v){assert.equal(k,KEY);if(writeDeny)throw Error('quota');value=v;writes++;}};
 const a=createAuthority({storage,owns:()=>owns});a.load();a.graphics(true);
 return {a,storage,get value(){return value},get writes(){return writes},set value(v){value=v},denyRead:()=>deny=true,denyWrite:()=>writeDeny=true,release:()=>owns=false};
};
const ordered=x=>Array.isArray(x)?x.map(ordered):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])])):x;
const encode=x=>JSON.stringify(ordered(x));

test('exact immutable documentary donor body, source ruler separate',()=>{
 const b=readFileSync(new URL('../public/equipment/06-01/gt2-documentary.glb',import.meta.url));
 assert.equal(b.length,36676);assert.equal(hash(b),'b3895f614a75e5544dc7c5c322dd922113d6497a84ad14b08e710302711e73e2');
 const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(g.nodes.find(x=>x.name==='Cabinet'));assert.ok(g.nodes.find(x=>x.name==='Closed_right_upper_hood'));assert.ok(g.nodes.find(x=>x.name==='Detached_illustration'));
});
test('default rods separate at 3 µm, exact centroid errors zero and monotonic count',()=>{
 for(let i=1;i<=5;i++){const r=simulate(rods(i),DEFAULT_KERNEL);assert.equal(r.metrics.componentCount,i<=2?1:2);assert.equal(r.metrics.separationUm,i<=2?null:i);assert.equal(r.metrics.unresolved,i<=2);assert.equal(r.metrics.clipped,false);assert.equal(r.metrics.missedTargetCells,0);assert.equal(r.metrics.volumeUm3,r.metrics.cells/8);}
});
test('independent direct occupancy predicate matches each default rod cell',()=>{
 const k=DEFAULT_KERNEL;
 for(let distance of [1,2,3,4,5]){
  const r=simulate(rods(distance),k);const centers=[];
  for(let bx=6;bx<26;bx++)for(const by of [10,10+2*distance])centers.push([bx,by,4]);
  for(let z=0;z<16;z++)for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const expected=centers.some(([a,b,c])=>9*((a-x)**2+(b-y)**2)+4*(c-z)**2<=36);
   assert.equal(r.voxels[x+32*(y+32*z)],Number(expected));
  }
 }
});
test('scaffold layer union grows monotonically, exact quarter-turn transforms spacing',()=>{
 const d=scaffold(),c=compile(d,DEFAULT_KERNEL);
 assert.ok(c.layers.length>3);let prior=0;
 for(let i=0;i<=c.layers.length;i++){const r=simulate(d,DEFAULT_KERNEL,i);assert.ok(r.metrics.cells>=prior);prior=r.metrics.cells;}
 const a=rods(4);a.transform={quarterTurns:1,offsetCells:[1,-1,0]};assert.equal(simulate(a,DEFAULT_KERNEL).metrics.separationUm,4);
});
test('finite bounded design, no invented arbitrary mesh or out-of-grid transforms',()=>{
 const d=rods();d.boxes[0].minUm[0]=NaN;assert.throws(()=>validateDesign(d));assert.throws(()=>validateDesign({schema:'stl',boxes:[]}));const e=rods();e.boxes[0].minUm[0]=-8;e.transform.offsetCells=[-2,0,0];assert.throws(()=>compile(e,DEFAULT_KERNEL),/leaves/);assert.throws(()=>compile(rods(),{...DEFAULT_KERNEL,xyRadiusCells:Infinity}));
});
test('ordered deterministic journal, complete geometry and exact roundtrip',()=>{
 let r=null;for(const [action,payload]of [['design',scaffold()],['mount',null],['begin',null]])r=append(r,action,payload);
 const layers=compile(scaffold(),DEFAULT_KERNEL).layers;
 for(const l of layers)r=append(r,'step');let s=parseRaw(r).state;assert.equal(s.revision,1);assert.equal(s.phase,'complete');assert.equal(s.result.volumeUm3,simulate(scaffold(),DEFAULT_KERNEL).metrics.volumeUm3);
 r=append(r,'eject');s=parseRaw(r).state;assert.equal(s.phase,'empty');assert.equal(s.revision,1);assert.ok(s.result);
 assert.equal(append(append(null,'mount'),'recover'),append(append(null,'mount'),'recover'));assert.throws(()=>parseRaw(r+'\n'));assert.throws(()=>parseRaw(r.replace('"seq":1','"seq":2')));assert.throws(()=>append(r,'step'));assert.throws(()=>append(r,'fake'));assert.throws(()=>append(null,'mount',{fake:1}));
});
test('exact one terminal recovery slot after repeat mounted/held histories',()=>{
 const d=JSON.parse(blankRaw());for(let i=0;i<31;i++)for(const action of ['mount','begin','hold','recover'])d.events.push({seq:d.events.length+1,action,payload:null});
 for(const action of ['mount','begin','hold'])d.events.push({seq:d.events.length+1,action,payload:null});
 const raw=encode(d);assert.equal(d.events.length,127);assert.equal(parseRaw(raw).state.phase,'held');assert.throws(()=>append(raw,'mount'));const recovered=append(raw,'recover');assert.equal(parseRaw(recovered).doc.events.length,CAP);assert.equal(parseRaw(recovered).state.phase,'empty');assert.throws(()=>append(recovered,'mount'));
 const e=JSON.parse(blankRaw());for(let i=0;i<63;i++)for(const action of ['mount','recover'])e.events.push({seq:e.events.length+1,action,payload:null});
 let mounted=append(encode(e),'mount');assert.throws(()=>append(mounted,'begin'),/reserve/);mounted=append(mounted,'recover');assert.equal(parseRaw(mounted).state.phase,'empty');
});
test('native exclusive authority, exact peer drift, graphics gate and explicit recovery',()=>{
 const x=mock(),{a}=x;a.act('mount');a.act('begin');const prior=x.value;a.quarantine();assert.equal(x.value,prior);a.lost({trusted:true,sameCanvas:true,actualLost:true});assert.equal(parseRaw(x.value).state.phase,'held');assert.notEqual(x.value,prior);assert.equal(a.current().authority,false);
 a.graphics(true);const held=x.value;a.act('step');assert.equal(x.value,held);assert.equal(a.current().authority,false);x.release();const successor=mock(held);successor.a.act('recover');assert.equal(parseRaw(successor.value).state.phase,'empty');
 const token=successor.a.token(),other=append(null,'design',rods(4));successor.value=other;successor.a.observedDrift();successor.a.acceptImport(token,blankRaw());assert.equal(successor.value,other);assert.equal(successor.a.current().authority,false);
 const y=mock(prior);assert.equal(y.a.current().recoveryOnly,true);y.a.act('step');assert.equal(y.value,prior);y.a.act('recover');assert.equal(parseRaw(y.value).state.phase,'empty');y.release();const before=y.value;y.a.act('mount');assert.equal(y.value,before);
});
test('quota+genuine simulated graphics loss retains previous raw, no false durable hold, successor recovers',()=>{
 const x=mock();x.a.act('mount');x.a.act('begin');const before=x.value,w=x.writes;x.denyWrite();x.a.quarantine();x.a.lost({trusted:true,sameCanvas:true,actualLost:true});assert.equal(x.value,before);assert.equal(x.writes,w);assert.equal(parseRaw(before).state.phase,'writing');assert.equal(x.a.current().authority,false);
 const y=mock(before);assert.equal(y.a.current().recoveryOnly,true);y.a.act('recover');assert.equal(parseRaw(y.value).state.phase,'empty');
 const z=mock();z.denyRead();z.a.act('mount');assert.equal(z.value,null);assert.equal(z.a.current().authority,false);
});
test('async token stale after graphics epoch or released writer; invalid replacement and exact repair',()=>{
 const x=mock();const t=x.a.token();x.a.graphics(false);x.a.graphics(true);x.a.acceptImport(t,blankRaw());assert.equal(x.value,null);assert.match(x.a.current().message,/Stale/);
 const t2=x.a.token();x.release();x.a.acceptImport(t2,blankRaw());assert.equal(x.value,null);
 const y=mock('literal damaged \u00b5');assert.equal(y.a.current().raw,'literal damaged \u00b5');assert.equal(y.a.current().valid,false);const t3=y.a.token(true);y.value='different external raw';y.a.acceptImport(t3,blankRaw());assert.equal(y.value,'different external raw');
 const z=mock('literal damaged \u00b5');z.a.acceptImport(z.a.token(true),blankRaw());assert.equal(z.value,blankRaw());assert.equal(z.a.current().valid,true);
 const w=mock();w.a.acceptImport(w.a.token(),append(null,'mount'));assert.equal(w.value,null);assert.match(w.a.current().message,/parked/);
});
