import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {paths} from '../public/simulations/foundry/probe-checks.js';
import {controls,simulate} from '../public/simulations/foundry/physics-films.js';
import {network,readout} from '../public/simulations/foundry/physics-ac.js';

function run(key,p={}){
 const line=resolve(key);
 return simulate(line,p,paths(line));
}
const row=(key,p,i=1)=>run(key,p).channels[i-1];
const opens=(key,p)=>run(key,p).channels.filter(c=>c.open).map(c=>c.channel);

for(const line of lines.filter(x=>['04','10','11','15','17'].includes(x.id))){
 test(line.key+' · routed controls match native stage and path identity',()=>{
  const knobs=controls(line),native=paths(line),base=simulate(line,{},native);
  assert.ok(knobs.length);
  assert.equal(new Set(knobs.map(k=>k.key)).size,knobs.length);
  assert.deepEqual(base.channels.map(c=>c.channel),native.map(c=>c.channel));
  assert.equal(base.holds.length,0);
  assert.ok(base.channels.every(c=>!c.open&&!c.flags.length&&c.area===1));
  for(const k of knobs){
   assert.ok(k.stage>=1&&k.stage<=line.total&&k.step>0&&k.note);
   assert.ok(k.min<=k.nominal&&k.nominal<=k.max);
   const pos=(k.nominal-k.min)/k.step;
   assert.ok(Math.abs(pos-Math.round(pos))<1e-6);
  }
  for(const end of ['min','max']){
   const p=Object.fromEntries(knobs.map(k=>[k.key,k[end]]));
   p.targets=Object.fromEntries(knobs.filter(k=>k.local).map(k=>[k.key,native.length]));
   const out=simulate(line,p,native);
   for(const c of out.channels){
    assert.ok(c.area>=0&&c.area<=1&&Number.isFinite(c.seriesOhm));
    assert.ok(Object.values(c.detail).every(Number.isFinite));
    assert.ok(!c.bridgeTo||c.bridgeTo!==c.channel&&native[c.bridgeTo-1]&&c.bridgeOhm>0);
    assert.ok(c.flags.every(v=>typeof v==='string'));
   }
   assert.doesNotMatch(JSON.stringify(out.metrics),/NaN|Infinity/);
  }
 });
}

test('ECoG · island release, tapered transitions, joint statistics and local vs shared return',()=>{
 const base=row('04-rigid',{});
 assert.equal(run('04-rigid',{rear:295}).holds[0].stage,12);
 assert.equal(run('04-rigid',{base:6}).holds[0].stage,9);
 assert.ok(row('04-rigid',{plate:0}).detail.transitionOhm>base.detail.transitionOhm);
 assert.equal(row('04-rigid',{plate:0}).detail.goldOhm,base.detail.goldOhm);
 assert.ok(row('04-rigid',{cuts:2}).seriesOhm>base.seriesOhm);
 assert.deepEqual(opens('04-poly',{cuts:3,targets:{cuts:38}}),[38]);
 assert.equal(opens('04-poly',{lot:3}).length,108);
 assert.equal(opens('04-rigid',{lot:3}).length,12);
 const local=run('04-poly',{returnLoss:1}).channels;
 assert.equal(local.filter(c=>c.detail.referenceLost).length,31);
 assert.equal(local[31].kind,'reference');
 assert.ok(!row('04-poly',{returnLoss:1,shared:1}).detail.referenceLost);
 assert.ok(row('04-poly',{returnLoss:4,shared:1}).detail.referenceLost);
 assert.ok(row('04-poly',{scale:1}).area<1);
});

test('PtNR · parallel path recovery, contact loss and reader group isolation',()=>{
 const key='10-square',base=row(key);
 assert.ok(row(key,{cutA:1}).seriesOhm>base.seriesOhm);
 assert.equal(row(key,{cutA:1,cutB:2}).detail.spansRestored,1);
 assert.ok(row(key,{cutA:1,cutB:1}).open);
 assert.ok(row(key,{cutA:1,overlay:5}).open);
 assert.equal(row(key,{overlay:7}).bridgeTo,2);
 assert.equal(row(key,{top:3.2}).area,0);
 assert.ok(row(key,{porosity:0}).z1k>base.z1k);
 assert.equal(run(key,{stuck:1}).holds[0].stage,14);
 assert.deepEqual(opens('10-narrow',{reader:1,targets:{reader:65}}),Array.from({length:64},(_,i)=>65+i));
});

test('Mesh · central pin population, rail pair, coupling to connector position',()=>{
 const key='11-16';
 assert.equal(row(key).detail.pin,9);
 assert.equal(row(key,{flip:1}).detail.readPin,24);
 assert.deepEqual(opens(key,{fracture:1,targets:{fracture:10}}),[9,10]);
 assert.equal(row(key,{zip:200}).detail.pinContactPct,50);
 assert.equal(row(key,{zip:500}).detail.readPin,8);
 assert.equal(row(key,{zip:500}).open,false);
 assert.ok(row('11-32',{zip:500}).open);
 assert.equal(row('11-32',{zip:250}).detail.readPin,0);
 assert.equal(row(key,{seat:0}).open,true);
 assert.equal(run(key,{nickel:10}).holds[0].stage,7);
 assert.ok(row('11-32',{platinum:5}).area<1);
});

test('AC fixture · nominal anchors, partial exposure, lost returns and lateral crosstalk',()=>{
 const read=(key,p,ch=1)=>readout(network(run(key,p).channels),ch);
 const mesh=read('11-32',{},16);
 assert.ok(Math.abs(mesh.point.impedanceOhm-1.3e6)<1);
 assert.ok(Math.abs(mesh.point.phaseDeg+80)<.001);
 const pt=read('10-square',{});
 assert.ok(Math.abs(pt.point.impedanceOhm-11000)<2000);
 assert.ok(read('10-square',{porosity:0}).point.impedanceOhm>pt.point.impedanceOhm);
 const crossed=read('10-square',{overlay:7});
 assert.equal(crossed.component.length,32);
 assert.ok(crossed.point.coupling>0);
 assert.equal(read('10-narrow',{overlay:7},16).component.length,16);
 assert.equal(read('04-poly',{returnLoss:1}).point.gain,0);
 assert.ok(read('04-poly',{returnLoss:1,shared:1}).point.gain>0);
 assert.equal(read('15-passive',{polymer:0}).point.gain,0);
 assert.equal(read('15-oect',{}),null);
 assert.equal(read('17-clear',{}),null);
});

test('NeuroGrid · passive PEDOT, Pt continuity under absent Au and shunt leakage',()=>{
 const key='15-passive';
 const base=row(key),damaged=row(key,{polymer:50,shift:5,breach:100,au:0});
 assert.equal(damaged.area,.25);
 assert.equal(damaged.leakOhm,1e4);
 assert.ok(damaged.seriesOhm>base.seriesOhm&&!damaged.open);
 assert.equal(row(key,{polymer:0}).area,0);
 assert.equal(row(key,{bias:-3}).bridgeTo,2);
});

test('OECT · signed drain current, derivative, independent leakage, absent contacts and bypass',()=>{
 const key='15-oect',at=p=>row(key,p).detail;
 const base=at({});
 const finiteDifference=(at({vg:.4}).drainUa-at({vg:.3}).drainUa)/.1;
 assert.ok(base.drainUa<0&&base.gmUs>0&&Math.abs(finiteDifference/base.gmUs-1)<.05);
 assert.ok(at({gateLeak:1}).gateNa>base.gateNa);
 assert.equal(at({gateLeak:1}).drainUa,base.drainUa);
 assert.equal(at({lostGate:1}).gmUs,0);
 assert.equal(at({sever:1,targets:{sever:2}}).drainUa,0);
 assert.equal(at({dx:2}).drainUa,0);
 assert.equal(at({gap:0,polymer:0}).gmUs,0);
 assert.ok(at({gap:0,polymer:0}).drainUa<0);
});

test('Graphene · dry path redundancy and optical footprint are distinct',()=>{
 const key='17-clear',base=row(key),torn=row(key,{tear2:1});
 assert.equal(base.detail.sheetOhm,76);
 assert.ok(torn.seriesOhm>base.seriesOhm);
 assert.equal(torn.detail.transmissionPct,base.detail.transmissionPct);
 assert.ok(row(key,{tear1:1,tear2:1,tear3:1,tear4:1}).open);
 assert.equal(row(key,{shift:100}).detail.transmissionPct,0);
 assert.equal(run(key,{tether:1}).holds[0].stage,10);
 const d='17-delft';
 assert.ok(!row(d,{crack:1}).open);
 assert.ok(row(d,{crack:1,mo:0}).open);
 assert.equal(row(d,{opaque:100}).detail.transmissionPct,0);
 assert.equal(row(d,{opaque:100}).seriesOhm,row(d).seriesOhm);
 assert.ok(row(d,{diameter:50,shift:5}).area>row(d,{diameter:10,shift:5}).area);
});
