import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from '../public/simulations/foundry/probe-catalog.js';
import {paths} from '../public/simulations/foundry/probe-checks.js';
import {controls,referenceCuff,simulate} from '../public/simulations/foundry/physics-peripheral.js';
import {network,readout} from '../public/simulations/foundry/physics-ac.js';
import {blank,hold,view} from '../public/simulations/foundry/physics.js';

function make(key,values={},targets={}){
 const line=resolve(key),p={targets:{}};
 for(const k of controls(line)){
   p[k.key]=values[k.key]??k.nominal;
   if(k.local)p.targets[k.key]=targets[k.key]??1;
 }
 return simulate(line,p,paths(line));
}
const at=(key,values,targets={},channel=1)=>make(key,values,targets).channels[channel-1];
const measure=(key,values,targets={},channel=1)=>readout(network(make(key,values,targets).channels),channel);
const near=(x,y,tolerance=1e-8)=>assert.ok(Math.abs(x-y)<=tolerance,x+' ≠ '+y);

const counts={'05-3':4,'05-28':29,'06':8,'07':16,'12-wire150':8,'12-g100':84,
 '12-g150':59,'12-g50':143,'12-open50':143,'12-counter84':8};
for(const [key,n] of Object.entries(counts)){
 test(key+' · native identity, stage limits and finite control extremes',()=>{
   const line=resolve(key),knobs=controls(line);
   assert.equal(line.key,key);
   assert.ok(knobs.length);
   assert.equal(new Set(knobs.map(k=>k.key)).size,knobs.length);
   for(const k of knobs){
     assert.ok(k.stage>=1&&k.stage<=line.total&&k.step>0&&k.note);
     assert.ok(k.min<=k.nominal&&k.nominal<=k.max);
     const steps=(k.nominal-k.min)/k.step;
     near(steps,Math.round(steps));
   }
   const model=make(key);
   assert.equal(model.holds.length,0);
   assert.deepEqual(model.channels.map(c=>c.channel),Array.from({length:n},(_,i)=>i+1));
   assert.ok(model.channels.every(c=>!c.open&&!c.flags.length));
   const s={physics:blank(line)};
   assert.deepEqual(view(line,s).model.channels,model.channels);
   for(const side of ['min','max']){
     const values=Object.fromEntries(knobs.map(k=>[k.key,k[side]]));
     const targets=Object.fromEntries(knobs.filter(k=>k.local).map(k=>[k.key,n]));
     const result=make(key,values,targets);
     assert.doesNotMatch(JSON.stringify(result.metrics),/NaN|Infinity/);
     for(const c of result.channels){
       assert.ok(c.area>=0&&c.area<=1&&Number.isFinite(c.seriesOhm)&&c.seriesOhm>=0);
       assert.ok(Object.values(c.detail).every(v=>typeof v!=='number'||Number.isFinite(v)));
       assert.ok(!c.bridgeTo||c.bridgeTo!==c.channel&&c.bridgeTo>0&&c.bridgeTo<=n);
     }
   }
 });
}

test('Cuff · reference spectrum, log interpolation and endpoint clamping',()=>{
 const ref=referenceCuff(1000);
 near(ref.ohms,4092.57529);
 near(ref.sd,412.51418);
 near(ref.deg,-26.82575);
 const other=referenceCuff(1258.92542),mid=referenceCuff(Math.sqrt(1000*1258.92542));
 near(mid.ohms,Math.sqrt(ref.ohms*other.ohms));
 near(mid.deg,(ref.deg+other.deg)/2);
 assert.deepEqual(referenceCuff(1),referenceCuff(10));
 assert.deepEqual(referenceCuff(1e6),referenceCuff(1e5));
 const key='05-28';
 const normal=measure(key),bare=measure(key,{coverage:0});
 assert.ok(normal.curve.every((v,i,a)=>!i||v.impedanceOhm<a[i-1].impedanceOhm));
 assert.ok(bare.point.impedanceOhm>10*normal.point.impedanceOhm);
 assert.equal(at(key,{coverage:0},{},2).cuffFactor,1);
});

test('Cuff · release, actuator, mandrel fit and FFC bridge are distinct',()=>{
 const key='05-3',base=make(key);
 const actuator=v=>make(key,v).channels.at(-1);
 assert.equal(base.channels.at(-1).kind,'actuator');
 assert.equal(measure(key,{}, {},4),null);
 near(actuator({}).detail.freeRadiusMm,.47333);
 near(actuator({drive:50}).detail.freeRadiusMm,.94666);
 assert.notEqual(make(key,{mandrel:.6}).metrics[1][1],base.metrics[1][1]);
 assert.equal(actuator({drive:0}).detail.curvaturePerMm,0);
 assert.equal(actuator({trim:40}).open,true);
 assert.equal(at(key,{trim:40}).open,false);
 assert.equal(make(key,{tether:10}).holds[0].stage,7);
 assert.equal(actuator({tether:10}).detail.curvaturePerMm,0);
 const bridged=measure(key,{ffc:45});
 assert.deepEqual(bridged.component,[1,2,3,4]);
 assert.ok(bridged.point.coupling>0&&bridged.point.gain<.5);
 assert.equal(actuator({ffc:45}).detail.curvaturePerMm,0);
 assert.equal(measure(key,{ffc:100}).point.gain,0);
 const rotated=make('05-28',{tilt:.4}).channels;
 assert.ok(rotated[0].area<rotated[14].area);
 assert.equal(rotated[14].area,1);
 assert.equal(rotated.at(-1).area,1);
});

test('Scaffold · geometric disc shadow, dry disconnect and grounded leakage',()=>{
 const key='06',base=at(key),c=at(key,{shift:-375,cover:50});
 near(c.area,.25);
 near(c.detail.areaMm2,Math.PI*.375**2/4);
 assert.equal(c.seriesOhm,base.seriesOhm);
 assert.equal(at(key,{cover:100}).open,false);
 assert.equal(measure(key,{cover:100}).point.gain,0);
 assert.ok(at(key,{joint:75}).seriesOhm>base.seriesOhm);
 assert.equal(at(key,{joint:100}).open,true);
 assert.equal(measure(key,{nick:100}).point.gain,0);
 assert.ok(measure(key,{leak:20}).point.gain<measure(key).point.gain);
 assert.ok(at(key,{diameter:5,slack:0}).detail.strainPct>0);
 assert.equal(at(key,{diameter:5,slack:35}).detail.strainPct,0);
 assert.ok(at(key,{diameter:5,slack:0}).seriesOhm>base.seriesOhm);
 assert.equal(make(key,{joint:100},{joint:8}).channels.filter(c=>c.open).length,1);
});

test('TIME · each face uses its own grouped return, independent of active coating',()=>{
 const key='07',normal=make(key).channels;
 assert.equal(normal[0].returnChannel,8);
 assert.equal(normal[8].returnChannel,16);
 assert.equal(normal[7].detail.holes,109);
 assert.equal(normal[15].detail.holes,109);
 assert.equal(at(key,{finish:0}).z1k,5*normal[0].z1k);
 assert.equal(at(key,{finish:0},{},8).z1k,normal[7].z1k);
 assert.ok(measure(key,{blocked:108}).point.impedanceOhm>measure(key).point.impedanceOhm);
 const lost=make(key,{blocked:109},{blocked:11}).channels;
 assert.deepEqual(lost.filter(c=>c.detail.referenceLost).map(c=>c.channel),[9,10,11,12,13,14,15]);
 const net=network(lost);
 assert.equal(readout(net,9).point.gain,0);
 assert.ok(readout(net,1).point.gain>0);
 assert.equal(measure(key,{joint:100},{joint:8},7).point.gain,0);
 assert.ok(measure(key,{joint:100},{joint:8},9).point.gain>0);
});

test('TIME · strained metal stays connected until independently cracked',()=>{
 const key='07',base=at(key),bent=at(key,{radius:.5});
 near(base.detail.strainPct,.6);
 near(bent.detail.strainPct,1.2);
 assert.ok(bent.seriesOhm>base.seriesOhm&&!bent.open);
 assert.equal(at(key,{offset:80}).area,0);
 assert.equal(at(key,{offset:80}).open,false);
 assert.equal(make(key,{crack:100}).holds.length,0);
 assert.equal(at(key,{crack:100}).open,true);
 assert.ok(at(key,{crack:90}).seriesOhm>base.seriesOhm);
 assert.equal(make(key,{tether:10}).holds[0].stage,8);
});

test('TIME · leakage at a return changes active-path impedance only on its own face',()=>{
 const key='07',normal=network(make(key).channels);
 const leak=network(make(key,{leak:20},{leak:8}).channels);
 const point=(net,i)=>readout(net,i).point;
 for(const i of [1,7]){
   assert.notEqual(point(leak,i).impedanceOhm,point(normal,i).impedanceOhm);
 }
 assert.equal(point(leak,9).impedanceOhm,point(normal,9).impedanceOhm);
 const cut=network(make(key,{leak:20,joint:100},{leak:8,joint:8}).channels);
 assert.equal(point(cut,1).gain,0);
});

test('Rolled channels · rectangular flow, free-area correction and unconfined strip',()=>{
 const key='12-g100',flow=(v,i=1)=>at(key,v,{},i).detail.flowNlS;
 // Square duct conductance is approximately a⁴ / (28.454 μ L).
 near(flow({}),100*(100e-6)**4/(28.454*.001*.003)*1e12,.01);
 near(flow({pressure:200}),2*flow({}));
 near(flow({plug:50}),flow({})/4);
 assert.equal(flow({pressure:0}),0);
 assert.equal(flow({plug:100}),0);
 assert.equal(flow({residue:100}),0);
 assert.equal(flow({residue:100},2),flow({}));
 assert.ok(flow({sag:30})<flow({})&&flow({squeeze:30})<flow({}));
 assert.ok(at('12-g50').detail.flowNlS<flow({})&&at('12-g150').detail.flowNlS>flow({}));
 assert.equal(at('12-g50',{bias:25}).detail.widthUm,0);
 assert.equal(at('12-open50').detail.flowNlS,null);
 assert.ok(!controls(resolve('12-open50')).some(k=>['pressure','wire','plug','sag'].includes(k.key)));
 assert.equal(measure(key),null);
});

test('Rolled wires · thicker conductors displace fluid and interference holds assembly only at placement',()=>{
 const key='12-wire150',line=resolve(key),base=at(key),wide=at(key,{wire:90});
 assert.equal(base.kind,'wire');
 assert.ok(wide.seriesOhm<base.seriesOhm);
 assert.ok(wide.detail.flowNlS<base.detail.flowNlS);
 assert.equal(measure(key),null);
 assert.equal(at(key,{nick:100}).open,true);
 assert.equal(at(key,{nick:100}).detail.flowNlS,base.detail.flowNlS);
 assert.equal(at(key,{leak:20}).leakOhm,50000);
 const blocked=make(key,{height:50});
 assert.equal(blocked.channels[0].detail.flowNlS,0);
 assert.equal(blocked.holds[0].stage,13);
 const s={index:11,physics:{...blank(line),values:{height:50}}};
 assert.equal(hold(line,s),undefined);
 s.index++;
 assert.ok(hold(line,s));
 s.physics.values.wire=40;
 assert.equal(hold(line,s),undefined);
 const counter=make('12-counter84').channels;
 assert.ok(resolve('12-counter84').hypothetical);
 assert.equal(new Set(counter.map(c=>c.detail.lumen)).size,8);
 assert.ok(counter.every(c=>c.detail.widthUm===100&&c.detail.lumen<=84));
 assert.ok(counter[0].detail.flowNlS<base.detail.flowNlS);
});
