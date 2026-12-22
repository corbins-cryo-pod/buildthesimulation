import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {paths} from '../public/simulations/foundry/probe-checks.js';
import {controls,simulate} from '../public/simulations/foundry/physics-silicon.js';
import {network,readout} from '../public/simulations/foundry/physics-ac.js';

const cards=lines.filter(l=>['01','02','09','13','16'].includes(l.id));
function run(key,overrides={},targets={}){
  const line=resolve(key),dials=controls(line);
  const p=Object.fromEntries(dials.map(c=>[c.key,c.nominal]));
  return simulate(line,{...p,...overrides,targets},paths(line));
}
function near(a,b,tol=1e-8){assert.ok(Math.abs(a-b)<tol,a+' vs '+b);}

test('Each silicon variant has valid staged controls, stable path IDs and finite results even at extremes',()=>{
  assert.equal(cards.length,8);
  for(const line of cards){
    const dials=controls(line),ids=paths(line).map(x=>x.channel);
    assert.equal(new Set(dials.map(c=>c.key)).size,dials.length);
    for(const d of dials){
      assert.ok(d.label&&d.note&&d.stage>0&&d.stage<=line.total);
      assert.ok(d.step>0&&d.min<=d.nominal&&d.nominal<=d.max);
      near((d.nominal-d.min)/d.step,Math.round((d.nominal-d.min)/d.step));
    }
    for(const setting of ['nominal','min','max']){
      const p=Object.fromEntries(dials.map(c=>[c.key,c[setting]]));
      const targets=Object.fromEntries(dials.filter(c=>c.local).map(c=>[c.key,ids.at(-1)]));
      const {channels,holds,metrics}=run(line.key,p,targets);
      assert.deepEqual(channels.map(c=>c.channel),ids);
      for(const row of channels){
        assert.ok(row.area>=0&&row.area<=1);
        assert.ok([row.seriesOhm,row.z1k,...Object.values(row.detail)].every(Number.isFinite));
        if(setting==='nominal')assert.deepEqual(row.flags,[]);
      }
      assert.doesNotMatch(JSON.stringify(metrics),/NaN|Infinity/);
      if(setting==='nominal')assert.deepEqual(holds,[]);
    }
  }
});

test('Opposing Utah cuts distinguish touching faces, web connections and loss of support',()=>{
  const datum=run('01').channels[0].detail;
  assert.equal(datum.capUm,300);
  assert.equal(datum.depthMarginUm,100);
  const touch=run('01',{offsetX:50});
  assert.ok(touch.channels.every(c=>c.flags.includes('Tangent cut boundary')&&!c.detail.webCount));
  const web=run('01',{offsetX:55});
  assert.equal(web.metrics[0][1],'90 / 180');
  assert.ok(web.channels.every(c=>c.detail.componentSize===10));
  const through=run('01',{floor:0});
  assert.equal(through.holds[0].stage,3);
  assert.ok(through.channels.every(c=>!c.detail.webCount));
  const local=run('01',{void:1,tipLoss:1},{void:5,tipLoss:11});
  assert.deepEqual(local.channels.filter(c=>!c.detail.capUm).map(c=>c.channel),[5,6]);
  assert.deepEqual(local.channels.filter(c=>!c.detail.crownAreaUm2).map(c=>c.channel),[11]);
  assert.equal(readout(network(web.channels),1),null);
});

test('Slant interpolates tip heights independently of base geometry and accounts for parked corners',()=>{
  const flat=run('16-flat').channels,slant=run('16-slant').channels;
  assert.equal(flat.length,96);
  assert.equal(slant[0].detail.heightUm,750);
  assert.equal(slant.at(-1).detail.heightUm,1500);
  assert.ok(flat.every((c,i)=>c.detail.heightUm===1500&&c.detail.depthMarginUm===slant[i].detail.depthMarginUm));
  const web=run('16-slant',{floor:260});
  assert.equal(web.metrics[0][1],'180 / 180');
  assert.ok(web.channels.every(c=>c.detail.componentSize===100));
  const tilt=run('16-flat',{floorSlope:20});
  assert.ok(tilt.channels.some(c=>c.detail.webCount>0));
  assert.ok(tilt.channels.some(c=>c.detail.webCount===0));
});

test('Physical via, coating and address faults are distinct on a 960-site shank',()=>{
  const base=run('02').channels;
  assert.equal(base.length,960);
  assert.equal(base.reduce((sum,c)=>sum+c.detail.selected,0),384);
  near(base[0].detail.viaAreaUm2,10.4**2,.00001);
  const defect=run('02',{shadow:100,obscured:100,disabled:1,bank:1},{shadow:800,obscured:801,disabled:802}).channels;
  assert.equal(defect.filter(c=>c.open).length,1);
  assert.ok(defect[799].open);
  assert.equal(defect[800].open,false);
  assert.equal(defect[800].area,0);
  assert.equal(defect[801].area,base[801].area);
  assert.equal(defect[801].detail.responseUv,0);
  assert.ok(defect[802].detail.responseUv>0);
  assert.equal(defect[0].detail.selected,0);
  const measure=c=>readout(network(c),1).point;
  near(base[0].detail.responseUv,100*measure(base).gain*base[0].detail.gmRatio);
  near(measure(base).impedanceOhm,149000,6000);
  const muted=run('02',{input:0}).channels[0];
  assert.equal(muted.detail.enabled,1);
  assert.equal(muted.detail.responseUv,0);
  assert.ok(measure(run('02',{overlay:6}).channels).impedanceOhm>measure(base).impedanceOhm);
  assert.ok(measure(run('02',{metalWidth:1.4}).channels).coupling>.4);
  assert.ok(measure(run('02',{tin:.6}).channels).impedanceOhm>measure(base).impedanceOhm);
  assert.equal(run('02',{viaCover:.4}).channels.filter(c=>c.open).length,960);
});

test('CMP, stress and opposing silicon etches change separate witnesses',()=>{
  const first=p=>run('02',p).channels[0].detail;
  near(first({}).thicknessUm,24.2);
  near(first({}).clearanceUm,2.8);
  assert.ok(first({polish:.65}).gmRatio<first({}).gmRatio);
  near(first({stress:.5}).bowUm,-first({stress:1.5}).bowUm);
  assert.equal(run('02',{frontEtch:.5}).holds[0].stage,16);
  assert.equal(run('02',{grind:1.05}).holds[0].stage,16);
  assert.deepEqual(run('02',{metalWidth:1.6}).holds,[]);
});

test('Digital loopback distinguishes missing, swapped and unallocated identities',()=>{
  const swapped=run('09',{swap:1,bank:1},{swap:5120});
  assert.equal(swapped.channels.length,5120);
  assert.equal(swapped.channels.filter(c=>c.detail.observed>0).length,384);
  assert.equal(swapped.channels.filter(c=>c.flags.length).length,2);
  assert.equal(swapped.channels.at(-1).detail.observed,swapped.channels.at(-2).detail.expected);
  assert.equal(swapped.channels[0].detail.observed,0);
  assert.equal(readout(network(swapped.channels),1),null);
  const parked=run('09',{drop:1,badShank:4},{drop:5120});
  assert.equal(parked.channels.filter(c=>c.flags.length).length,0);
  const interrupted=run('09',{lostLink:1});
  assert.equal(interrupted.channels.filter(c=>c.flags.length).length,384);
});

test('Published single-diode slopes anchor the optical model separately from loaded strings',()=>{
  for(const [branch,slope] of [['70',.36],['140',.4],['280',.33]]){
    const first=p=>run('13-'+branch,p).channels[0].detail;
    const base=first({});
    near(base.oneDiodeUa,50*slope);
    const highR=first({contact:200});
    near(highR.oneDiodeUa,base.oneDiodeUa);
    near(highR.openCircuitV,base.openCircuitV);
    assert.ok(highR.shortCircuitUa<base.shortCircuitUa);
    assert.notEqual(first({nitride:0}).transmissionPct,base.transmissionPct);
    const dark=first({power:0});
    assert.equal(dark.openCircuitV+dark.shortCircuitUa,0);
  }
  const local=run('13',{linkOpen:1,shade:50},{linkOpen:4,shade:5}).channels;
  assert.equal(local[3].detail.shortCircuitUa,0);
  near(local[3].detail.oneDiodeUa,20);
  near(local[4].detail.oneDiodeUa,10);
  assert.equal(readout(network(local),1),null);
});

test('Pixel dry transfer solves nearest-neighbor coupling independently of illumination',()=>{
  const base=run('13').channels;
  near(base[1].detail.transferPct,100/10001);
  const bridge=run('13',{residue:1,power:0},{residue:3}).channels;
  assert.ok(bridge[2].detail.transferPct>90);
  near(bridge[1].detail.transferPct,bridge[3].detail.transferPct);
  assert.ok(bridge[1].detail.transferPct>bridge[5].detail.transferPct);
  assert.equal(run('13',{clear:0}).holds[0].stage,11);
  assert.equal(run('13',{handle:2}).holds[0].stage,13);
  assert.ok(run('13',{depth:29}).channels[1].detail.transferPct>99);
});
