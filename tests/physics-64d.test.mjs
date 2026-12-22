import assert from 'node:assert/strict';
import test from 'node:test';
import {resolve} from '../public/simulations/foundry/probe-catalog.js';
import {paths} from '../public/simulations/foundry/probe-checks.js';
import {simulate,controls,contact64} from '../public/simulations/foundry/physics-64d.js';
import {artwork64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {network,readout} from '../public/simulations/foundry/physics-ac.js';

const line=resolve('03');
const model=(p={},face='top')=>simulate(line,p,paths(line,face));
const baseline=model();
const ch=(p,i=32)=>model(p).channels[i-1];
const ref=baseline.channels[31];
const close=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<=tol,x+' expected '+y);
test('64D nominal trace, pad and site geometry derived from each original ring',()=>{
  assert.equal(baseline.holds.length,0);
  assert.equal(baseline.channels.length,64);
  assert.deepEqual(baseline,model({},'bottom'));
  for(const c of baseline.channels){
    assert.deepEqual(c.flags,[]);
    assert.equal(c.open,false);
    assert.equal(c.area,1);
    assert.equal(c.z1k,2e5);
    close(c.detail.padFraction,1);
    const i=c.channel-1;
    const end=artwork64D.sitesUm[i][1]-5;
    const start=Math.max(...artwork64D.bondOpeningPolysUm[i].map(p=>p[1]));
    assert.ok(c.detail.lengthUm>=end-start);
    assert.ok(c.detail.widthUm>.33&&c.detail.widthUm<.61);
    assert.ok(c.seriesOhm>1000&&c.seriesOhm<2000);
  }
  assert.ok(new Set(baseline.channels.map(c=>c.detail.traceOhm.toFixed(2))).size>40);
  close(ref.detail.sheetOhm,1/(100/24.4+20/420));
});
test('Effective film resistivity and thickness affect the trace independently of the bond',()=>{
  const twice=ch({filmFactor:2}),thin=ch({goldNm:50});
  close(twice.detail.traceOhm/ref.detail.traceOhm,2);
  close(twice.detail.bondOhm,ref.detail.bondOhm);
  close(thin.detail.traceOhm/ref.detail.traceOhm,(100/24.4+20/420)/(50/24.4+20/420));
  assert.ok(ch({biasUm:-.10}).seriesOhm>ref.seriesOhm);
  assert.ok(ch({biasUm:.10}).seriesOhm<ref.seriesOhm);
  assert.ok(ch({bottomNm:200}).parasiticPf>ref.parasiticPf);
});
test('Center alone does not predict window area, unintended access and dry conduction',()=>{
  const offset=model({dxUm:5});
  const half=offset.channels[31];
  close(half.detail.exposedUm2,50);close(half.area,.5);
  assert.equal(half.open,false);
  const glass=contact64({dxUm:5},32);
  assert.ok(glass.neighbors.length>0&&glass.metal.length>0);
  close(glass.areaUm2,50);
  assert.ok(offset.channels.some(x=>x.leakOhm&&x.flags.includes('Stray window access')));
  const miss=ch({dxUm:12});
  close(miss.area,0);assert.equal(miss.open,false);
  assert.ok(ch({dose:.65,blurUm:1.4}).area<ch({dose:.65,blurUm:.3}).area);
  const over=ch({dose:1.6});
  close(over.detail.exposedUm2,contact64({dose:1.6},32).areaUm2);
  assert.ok(over.area===1&&over.flags.includes('Excess wet area')&&over.leakOhm>0);
  assert.equal(contact64({dose:.4},32).clear,false);
  assert.notEqual(ch({dzUm:-10}).area,ch({dzUm:10}).area);
});
test('Blanket dielectric, local residue, perforation and assembly leaks are separate modes',()=>{
  const wet=ch({siteFilmNm:20});
  assert.equal(wet.open,false);assert.equal(wet.area,0);
  assert.equal(contact64({siteFilmNm:20},32).clear,false);
  assert.equal(ch({siteFilmNm:20},31).area,1);
  assert.equal(ch({etchNm:375}).open,true);
  assert.equal(ch({etchNm:375}).detail.residueNm,25);
  assert.equal(ch({etchNm:400}).open,false);
  assert.ok(ch({pinholeUm:1}).leakOhm>0);
  assert.equal(ch({pinholeUm:1},2).leakOhm,undefined);
  close(ch({wetPct:25}).leakOhm,2*ch({wetPct:50}).leakOhm);
});
test('A circular pinhole intersects the selected strip and reaches separate neighbors at larger radii',()=>{
  close(ch({pinholeUm:.2}).detail.pinholeUm2,Math.PI*.2**2);
  const rows=model({pinholeUm:1}).channels;
  const hit=rows.filter(c=>c.detail.pinholeUm2>0);
  assert.deepEqual(hit.map(c=>c.channel),[31,32,33]);
  const arc=x=>x*Math.sqrt(1-x*x)+Math.asin(x);
  close(rows[31].detail.pinholeUm2,2*arc(.3));
  close(rows[30].detail.pinholeUm2,Math.PI/2-arc(.9));
  close(rows[32].detail.pinholeUm2,rows[30].detail.pinholeUm2);
  for(const c of hit){
    close(c.leakOhm*c.detail.pinholeUm2,c.z1k*100);
    assert.equal(c.leakAlpha,c.alpha);
    assert.ok(c.flags.includes('Passivation pinhole'));
  }
  const result=readout(network(rows),32);
  assert.ok(result.noiseBudgetUv.leakage>0);
  assert.equal(result.noiseReference,undefined);
});
test('Local notches and lifted wires follow the selected physical ID across connector faces',()=>{
  const p={neckUm:.6,targets:{neckUm:4}};
  for(const face of ['top','bottom']){
    const isolated=model(p,face).channels.filter(c=>c.open);
    assert.equal(isolated.length,1);assert.equal(isolated[0].channel,4);
  }
  const bond=ch({liftPct:100});
  assert.equal(bond.open,true);
  assert.equal(bond.detail.traceOhm,ref.detail.traceOhm);
  assert.equal(bond.detail.platingPct,0);
  assert.ok(ch({dieUm:25}).detail.padFraction<1);
  assert.ok(ch({dieUm:60}).open);
  assert.ok(ch({chipUm:15},1).open);
  assert.equal(ch({chipUm:15},64).open,false);
  assert.ok(model({sideUm:12}).channels.some(c=>c.flags.includes('Edge severed')));
});
test('The closest routed conductors bridge only after both edges consume their measured gap',()=>{
  assert.ok(model({biasUm:.19}).channels.every(c=>!c.bridgeTo));
  const touched=model({biasUm:.2}).channels;
  assert.ok(touched.some(c=>c.bridges.length>1));
  assert.ok(touched.some(c=>!c.bridges.length));
  const more=model({biasUm:.25}).channels;
  for(const c of touched)for(const {to,ohm} of c.bridges){
    assert.notEqual(to,c.channel);assert.ok(ohm>0);
    assert.equal(touched[to-1].bridges.find(b=>b.to===c.channel).ohm,ohm);
    assert.ok(more[c.channel-1].bridges.find(b=>b.to===to).ohm<ohm);
  }
});
test('The reticle couples adjacent straight runs before a conductive bridge forms',()=>{
  const net=network(baseline.channels),measured=readout(net,32);
  assert.equal(net.edges.length,0);
  assert.ok(net.adj.every(list=>!list.length));
  assert.deepEqual(ref.mutual.map(m=>m.to),[31,33]);
  // 2310 µm run, 120 nm sidewall, 600 nm separation in nitride.
  const side=8.8541878128e-12*7.5*(2310e-6*120e-9)/600e-9*1e12;
  close(ref.detail.mutualPf,2*side);
  close(ch({biasUm:.1}).detail.mutualPf,3*side);
  close(ch({goldNm:40}).detail.mutualPf,side);
  assert.ok(measured.point.coupling>0&&measured.point.coupling<.0001);
  assert.ok([31,33].includes(measured.point.partner));
  const lifted=model({liftPct:100}).channels;
  assert.ok(lifted.every(c=>c.mutual.every(m=>m.to!==32)));
  assert.equal(readout(network(lifted),32).point.coupling,0);
});

test('The pooled bare noise mismatch is visible and cannot be removed by muting the input floor',()=>{
  const bare=network(model({plating:0}).channels);
  const a=readout(bare,32),b=readout(network(baseline.channels),32);
  for(const [v,mean,sd] of [[a,4.5,.4],[b,3.5,.6]]){
    close(v.noiseReference.meanUv,mean);
    close(v.noiseReference.sdUv,sd);
    close(v.noiseReference.residualUv,v.totalUv-mean);
    close(v.noiseReference.phaseDeg,-73.8);
    close(Math.hypot(...Object.values(v.noiseBudgetUv)),v.totalUv);
  }
  const quiet=readout(bare,32,1000,{ampRmsUv:0});
  assert.ok(quiet.noiseBudgetUv.interface>a.noiseReference.meanUv);
  assert.ok(quiet.totalUv>a.noiseReference.meanUv);
  const changed=model({plating:0,cpeAlpha:.96}).channels;
  close(changed[31].z1k,bare.rows[31].z1k);
  assert.ok(readout(network(changed),32).noiseBudgetUv.interface<a.noiseBudgetUv.interface);
  for(const p of [{plating:50},{dxUm:5},{liftPct:100}]){
    assert.equal(ch(p).noiseReference,undefined);
  }
});
test('A lifted joint isolates the fixture from a damaged, bridged die',()=>{
  const biasUm=.25,cablePf=40;
  const {channel}=model({biasUm}).channels.find(c=>c.bridges.length);
  const p={biasUm,cablePf,liftPct:100,wetPct:15,targets:{liftPct:channel,wetPct:channel}};
  const {channels}=model(p);
  const c=channels[channel-1];
  assert.ok(c.open&&c.flags.includes('Metal bridge')&&c.flags.includes('Seal leak'));
  assert.equal(c.parasiticPf,cablePf);
  assert.equal(c.leakOhm,undefined);
  assert.deepEqual(c.bridges,[]);
  assert.ok(channels.every(x=>x.bridges.every(b=>b.to!==channel)));
  assert.ok(ch({wetPct:10,dxUm:10}).leakOhm!==undefined);
  assert.equal(ch({wetPct:10,etchNm:300}).detail.unwantedUm2,0);
});
test('The area-normalized plating anchors do not change buried trace resistance',()=>{
  const initial=ch({plating:0}),middle=ch({plating:50});
  close(initial.z1k,4.8e6);close(ref.z1k,.2e6);
  close(middle.z1k,Math.sqrt(initial.z1k*ref.z1k));
  close(initial.detail.traceOhm,ref.detail.traceOhm);
  close(ch({missPct:100}).z1k,initial.z1k);
  close(ch({missPct:100},1).z1k,ref.z1k);
});
test('Independent structural gates and the elastic support witness',()=>{
  for(const [p,stage] of [[{siliconUm:22},8],[{supportPct:0},9],[{handlePct:99},10],[{boxPct:99},11],[{releasePct:99},12]]){
    assert.deepEqual(model(p).holds.map(x=>x.stage),[stage]);
  }
  assert.equal(model({siliconUm:22,depthUm:22}).holds.length,0);
  const a=ch({supportPct:60,loadUN:10}).detail,b=ch({supportPct:60,loadUN:20}).detail;
  assert.ok(a.deflectionUm>ref.detail.deflectionUm);
  close(b.deflectionUm,2*a.deflectionUm);close(b.stressMPa,2*a.stressMPa);
});
test('Every numerical dial has finite outputs at both extremes',()=>{
  const options=controls(line);
  assert.equal(new Set(options.map(o=>o.key)).size,options.length);
  for(const o of options){
    assert.ok(o.stage>=1&&o.stage<=18&&o.min<=o.nominal&&o.nominal<=o.max&&o.step>0);
    for(const v of [o.min,o.max])for(const c of model({[o.key]:v}).channels){
      assert.ok(c.area>=0&&c.area<=1);
      assert.ok([c.seriesOhm,c.z1k,c.parasiticPf,...Object.values(c.detail)].every(Number.isFinite),o.key);
    }
  }
});
