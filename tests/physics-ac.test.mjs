import test from 'node:test';
import assert from 'node:assert/strict';
import {electrical,gain1k,loadDefaults,network,readout,sweepHz,terminal} from '../public/simulations/foundry/physics-ac.js';

// Independent analytic solutions. All electrodes in the resistive fixtures
// have alpha = 0, so an arbitrary frequency should give the DC limit.
const resistor=(channel,r,fields={})=>({channel,area:1,z1k:r,alpha:0,parasiticPf:0,...fields});
const parallel=(a,b)=>a*b/(a+b);
const degrees=180/Math.PI;
const kB=1.380649e-23;
const input={inputMeg:1,inputPf:0};
function near(value,expected,rtol=1e-9,atol=1e-10){
  assert.ok(Number.isFinite(value)&&Math.abs(value-expected)<=atol+rtol*Math.abs(expected),
    'Expected '+expected+' within tolerance, got '+value);
}

test('Series, leak and instrument loads give different unloaded impedance and loaded gain',()=>{
  const net=network([resistor(1,60000,{seriesOhm:40000,leakOhm:200000})]);
  const result=readout(net,1,1234,input);
  const unwired=parallel(100000,200000);
  const loaded=parallel(unwired,1e6);
  const expectedGain=loaded/100000;
  assert.equal(result.point.hz,1234);
  near(result.point.impedanceOhm,unwired);
  near(result.point.gain,expectedGain);
  near(result.point.phaseDeg,0);
  near(result.point.lagDeg,0);
  near(result.point.coupling,0);
  assert.equal(result.point.partner,null);
  near(result.transferUv,100*expectedGain);
  near(gain1k(net,1),readout(net,1).point.gain);
  // The fixture excludes noise generated within the input resistor itself.
  const thermalOhm=loaded**2/unwired;
  const noiseUv=Math.sqrt(4*kB*loadDefaults.temperatureK*thermalOhm*(7000-300))*1e6;
  const totalUv=Math.hypot(noiseUv,loadDefaults.ampRmsUv);
  near(result.point.thermalOhm,thermalOhm);
  near(result.noiseUv,noiseUv);
  near(result.totalUv,totalUv);
  near(result.snrDb,20*Math.log10(100*expectedGain/totalUv));
  const scale=4*kB*loadDefaults.temperatureK*6700*1e12;
  const budget=result.noiseBudgetUv;
  near(budget.interface**2,scale*expectedGain**2*60000);
  near(budget.series**2,scale*expectedGain**2*40000);
  near(budget.leakage**2,scale*loaded**2/200000);
  near(Math.hypot(...Object.values(budget)),totalUv);
});

test('Parallel RC area, phase and thermal band integral agree with the analytic one-pole solution',()=>{
  const area=.4,r=100000,c=5e-9;
  const src=1/r,load=1/1e6,cin=12e-12,cap=c+cin;
  const net=network([{channel:1,area,rctOhm:r*area,cdlNf:c*1e9/area,parasiticPf:0}]);
  const result=readout(net,1,3000,{...input,inputPf:12});
  for(const v of [...result.curve,result.point]){
    const w=2*Math.PI*v.hz;
    const sourceMagnitude=Math.hypot(src,w*c);
    const totalMagnitude=Math.hypot(src+load,w*cap);
    near(v.impedanceOhm,1/sourceMagnitude);
    near(v.phaseDeg,-Math.atan(w*c/src)*degrees);
    near(v.gain,sourceMagnitude/totalMagnitude);
    near(v.lagDeg,(Math.atan(w*c/src)-Math.atan(w*cap/(src+load)))*degrees);
    near(v.thermalOhm,src/totalMagnitude**2);
  }
  // Integrate G / ((G+Gin)² + (2πfC)²) exactly to bound quadrature error.
  const pole=(src+load)/(2*Math.PI*cap);
  const integral=src/(src+load)**2*pole*(Math.atan(7000/pole)-Math.atan(300/pole));
  near(result.noiseUv,1e6*Math.sqrt(4*kB*loadDefaults.temperatureK*integral),.00001);
});

test('CPE follows constant phase, fractional area and a logarithmic 10 Hz to 100 kHz sweep',()=>{
  const net=network([{channel:1,z1k:50000,alpha:.75,area:.25,parasiticPf:0}]);
  const {curve,point}=readout(net,1);
  assert.equal(sweepHz.length,25);
  assert.equal(curve.length,25);
  assert.equal(point.hz,1000);
  for(const [i,v] of curve.entries()){
    near(v.hz,10*10000**(i/24));
    near(v.impedanceOhm,200000*(1000/v.hz)**.75);
    near(v.phaseDeg,-67.5);
  }
});

test('Reciprocal reports produce a single bridge with correct mixed sources and resistor noise',()=>{
  const bridge=20000,ra=40000,rb=160000;
  const net=network([
    resistor(1,ra,{bridgeTo:2,bridgeOhm:bridge}),
    resistor(2,rb,{bridges:[{to:1,ohm:2*bridge},{to:1,ohm:bridge},{to:2,ohm:1},{to:9,ohm:1}]})
  ]);
  assert.deepEqual(net.edges,[{i:1,j:2,g:1/bridge}]);
  const a=parallel(ra,1e6),b=parallel(rb,1e6);
  const z11=parallel(a,bridge+b),z12=a*b/(a+b+bridge);
  const p=readout(net,1,1000,input).point;
  const q=readout(net,2,1000,input).point;
  assert.equal(p.partner,2);
  assert.equal(q.partner,1);
  near(p.impedanceOhm,parallel(ra,bridge+rb));
  near(q.impedanceOhm,parallel(rb,bridge+ra));
  near(p.gain,z11/ra);
  near(p.coupling,z12/rb);
  near(q.coupling,z12/ra);
  near(p.thermalOhm,z11**2/ra+z12**2/rb+(z11-z12)**2/bridge);
});

test('A capacitive two-node bridge separates into common and differential modes',()=>{
  const bridge=80000,r=150000,cap=3e-9;
  const net=network([1,2].map(channel=>({
    channel,area:1,rctOhm:r,cdlNf:cap*1e9,parasiticPf:0,
    bridgeTo:3-channel,bridgeOhm:bridge
  })));
  for(const p of readout(net,1,1000,input).curve){
    const y=1/r+1e-6,b=1/bridge,wc=2*Math.PI*p.hz*cap;
    const source=Math.hypot(1/r,wc);
    // |Z11| = |Y+B| / |Y(Y+2B)|, |Z12| = B / |Y(Y+2B)|.
    const denom=Math.hypot(y,wc)*Math.hypot(y+2*b,wc);
    near(p.gain,source*Math.hypot(y+b,wc)/denom);
    near(p.coupling,source*b/denom);
  }
});

test('Mutual C couples traces below contact without a DC short or spurious thermal loss',()=>{
  const r=80000,pf=75,y=1/r+1e-6;
  for(const ohm of [null,20000]){
    const net=network([1,2].map(channel=>resistor(channel,r,{
      mutual:[{to:3-channel,pf}],
      ...(ohm?{bridgeTo:3-channel,bridgeOhm:ohm}:{})
    })));
    assert.equal(net.edges.length,ohm?1:0);
    assert.equal(net.adj[0].length,ohm?1:0);
    const result=readout(net,1,1000,input);
    for(const p of result.curve){
      const g=ohm?1/ohm:0,b=2*Math.PI*p.hz*pf*1e-12;
      const differential=Math.hypot(y+2*g,2*b);
      const self=Math.hypot(y+g,b)/(y*differential);
      const mutual=Math.hypot(g,b)/(y*differential);
      near(p.gain,self/r);
      near(p.coupling,mutual/r);
      assert.equal(p.partner,2);
      near(p.thermalOhm,(self**2+mutual**2)/r+g/differential**2);
    }
    assert.equal(result.noiseBudgetUv.bridge>0,!!ohm);
    near(Math.hypot(...Object.values(result.noiseBudgetUv)),result.totalUv);
  }
});

test('A wet opening follows its own phase and frequency law, even on a covered electrode',()=>{
  const wet=readout(network([resistor(1,100,{area:0,leakOhm:1e6,leakAlpha:.8})]),1,1000,input);
  for(const p of wet.curve){
    const g=(p.hz/1000)**.8*1e-6,real=g*Math.cos(.4*Math.PI);
    near(p.impedanceOhm,1/g);
    near(p.phaseDeg,-72);
    near(p.thermalOhm,real/(g*g+2*real*1e-6+1e-12));
    assert.equal(p.gain,0);
  }
  assert.equal(wet.noiseBudgetUv.interface,0);
  near(wet.noiseBudgetUv.leakage,wet.noiseUv);
});

test('A branching tree of loads reduces to the parallel combination of its branches',()=>{
  const rows=[resistor(1,1e5,{bridges:[{to:2,ohm:500},{to:3,ohm:2000}]}),
    resistor(2,8e4,{bridgeTo:4,bridgeOhm:3000}),resistor(3,2e5),resistor(4,3e5)];
  const second=parallel(8e4,3000+3e5);
  const p=readout(network(rows),1,1000,input).point;
  near(p.impedanceOhm,parallel(1e5,parallel(500+second,2000+2e5)));
  const fromLeaf=readout(network(rows),4,1000,input).point;
  near(fromLeaf.impedanceOhm,parallel(3e5,3000+parallel(8e4,500+parallel(1e5,2000+2e5))));
});

test('Four-way ring exercises sparse fill, reciprocal coupling and isolated components',()=>{
  const r=60000,bridge=9000;
  const ring=Array.from({length:4},(_,i)=>resistor(i+1,r,{bridgeTo:1+(i+1)%4,bridgeOhm:bridge}));
  const net=network([...ring,resistor(5,500)]);
  // Eigenvalues of the four-node ring Laplacian are 0, 2, 4 and 2.
  const y=1/r+1/1e6,g=1/bridge;
  const self=(1/y+2/(y+2*g)+1/(y+4*g))/4;
  const adjacent=(1/y-1/(y+4*g))/4;
  const opposite=(1/y-2/(y+2*g)+1/(y+4*g))/4;
  for(let i=1;i<=4;i++){
    const {component,point}=readout(net,i,1000,input);
    assert.deepEqual(component.slice().sort(),[1,2,3,4]);
    assert.ok([1,3].includes(Math.abs(i-point.partner)));
    near(point.gain,self/r);
    near(point.coupling,adjacent/r);
    near(point.thermalOhm,self-(self**2+2*adjacent**2+opposite**2)/1e6);
  }
  assert.deepEqual(readout(net,5).component,[5]);
});

test('Local return adds its own impedance and a missing return suppresses transfer',()=>{
  const active=resistor(1,80000,{returnChannel:2});
  const ref=resistor(2,40000,{area:.5,seriesOhm:5000});
  const pair=readout(network([active,ref]),1,1000,input);
  near(pair.point.impedanceOhm,165000);
  near(pair.point.gain,1e6/1165000);
  near(pair.noiseBudgetUv.return**2/pair.noiseBudgetUv.interface**2,85000/80000);
  for(const rows of [[active,{...ref,open:true}],[active,{...ref,area:0}],[active],
    [{...active,detail:{referenceLost:true}},ref]]){
    const result=readout(network(rows),1,1000,input);
    assert.equal(result.point.gain,0);
    assert.equal(result.snrDb,null);
    assert.equal(result.point.impedanceOhm,null);
    near(result.noiseUv,0);
    near(result.totalUv,loadDefaults.ampRmsUv);
  }
});

test('An open terminal retains its shunts and can pick up an intact neighbor',()=>{
  const net=network([resistor(1,100,{open:true,leakOhm:1e6,bridgeTo:2,bridgeOhm:5000}),resistor(2,50000)]);
  const {point,snrDb}=readout(net,1,1000,input);
  const a=parallel(1e6,1e6),b=parallel(50000,1e6);
  near(point.impedanceOhm,parallel(1e6,55000));
  near(point.coupling,(a*b/(a+b+5000))/50000);
  assert.equal(point.partner,2);
  assert.equal(point.gain,0);
  assert.equal(snrDb,null);
  const floating=readout(network([resistor(1,40000,{area:0,parasiticPf:10})]),1,1000,input);
  near(floating.point.impedanceOhm,1/(2*Math.PI*1000*10e-12));
  near(floating.point.phaseDeg,-90);
  near(floating.point.gain,0);
});

test('A sweep is available only for electrode contacts',()=>{
  const net=network(['electrode','symbolic','pixel','logic','wire','duct'].map((kind,i)=>resistor(i+1,10,{kind})));
  assert.ok(electrical(net.rows[0]));
  for(const index of [0,2,3,4,5,6,7]){
    assert.equal(electrical(net.rows[index-1]),false);
    assert.equal(readout(net,index),null);
  }
});

test('An empirical cuff scales its impedance while preserving the tabulated phase',()=>{
  const net=network([{channel:1,cuffFactor:1.5,area:.5,parasiticPf:0}]);
  const {point}=readout(net,1,1000,input);
  near(point.impedanceOhm,3*4092.57529);
  near(point.phaseDeg,-26.82575);
});

test('Invalid physical inputs are rejected and a noise-free fixture never reports infinite SNR',()=>{
  const net=network([resistor(1,5000)]);
  assert.deepEqual(terminal(net,1),readout(net,1).point);
  for(const hz of [0,-1,NaN,Infinity]){
    assert.throws(()=>readout(net,1,hz),RangeError);
    assert.throws(()=>terminal(net,1,hz),RangeError);
    assert.throws(()=>terminal(net,1,1000,hz),RangeError);
  }
  for(const load of [{inputMeg:0},{inputMeg:NaN},{inputPf:-1},{temperatureK:-1},{ampRmsUv:Infinity}]){
    assert.throws(()=>readout(net,1,1000,load),RangeError);
  }
  const noiseless=readout(net,1,1000,{temperatureK:0,ampRmsUv:0});
  assert.equal(noiseless.totalUv,0);
  assert.equal(noiseless.snrDb,null);
  const capacitor=network([resistor(1,5000,{alpha:1,leakAlpha:1,leakOhm:5e6})]);
  assert.equal(readout(capacitor,1).noiseUv,0);
});
