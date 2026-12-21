import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultDesign,electrical,makePattern} from '../src/lib/crystal-palace/foundry/pattern.js';
import {
  createMeters,getChannel,impedance,lcrPoint,operateMeter,readCell,readMeter,sourcePoint,
  terminalPair,twoPort,wireOhms
} from '../src/lib/crystal-palace/assembly/network.js';

function rig(fault='none'){
  return {
    locations:{board:'09-03',hi:'tp1',lo:'tp2',scopeProbe:'scopeCH1'},
    assembly:{
      attached:true,routed:true,mounted:true,pattern:makePattern(defaultDesign(),{fault}),
      serial:'PKG-01',rev:2,meters:createMeters(),cell:{down:true,re:true,we:true,ce:true},
      bonds:[0,1,2,3].map(pad=>({pad,net:pad,height:2,broken:false,type:'08-01'}))
    }
  };
}
function leads(s,fixture){
  s.locations.hi=fixture+'1';
  s.locations.lo=fixture+'2';
}
function near(actual,expected,tolerance=1e-9){
  assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<tolerance,`${actual} != ${expected}`);
}

test('the package retains the fabricated sheet, with series resistance for each intact bond',()=>{
  const s=rig(),p=s.assembly;
  const sheet=electrical(p.pattern,0,1).ohms;
  const lead=wireOhms(p.bonds[0])+wireOhms(p.bonds[1]);
  near(readMeter(s,'09-03').ohms,sheet+lead);
  assert.equal(terminalPair(p,0,3).status,'open');
  const lower=terminalPair(p,2,3);
  p.pattern.nm*=2;
  near(terminalPair(p,0,1).ohms,sheet/2+lead);
  p.pattern.nm/=2;
  for(let i=0;i<4;i++){
    p.bonds[i].broken=true;
    const a=i<2?0:2,b=2-a;
    assert.deepEqual(terminalPair(p,a,a+1),{status:'open',ohms:null});
    near(terminalPair(p,b,b+1).ohms,b?lower.ohms:sheet+lead);
    p.bonds[i].broken=false;
  }
  p.bonds[1].height=3;
  assert.ok(readMeter(s,'09-03').ohms>sheet+lead);
  p.bonds[1]=null;
  assert.equal(readMeter(s,'09-03').status,'open');
  for(const field of ['attached','mounted','routed']){
    p[field]=false;
    assert.equal(readMeter(s,'09-03').status,'invalid');
    p[field]=true;
  }
});

test('mask defects, crossed wires, duplicate terminal and floating net produce distinct circuits',()=>{
  const gap=rig('open').assembly,bridge=rig('short').assembly;
  assert.equal(terminalPair(gap,0,1).status,'open');
  assert.equal(terminalPair(gap,2,3).status,'ok');
  assert.equal(terminalPair(bridge,0,2).status,'short');
  assert.ok(terminalPair(bridge,0,2).ohms>0);
  const p=rig().assembly;
  p.bonds[1].net=2;
  p.bonds[2].net=1;
  assert.equal(terminalPair(p,0,1).status,'open');
  assert.equal(terminalPair(p,0,2).status,'short');
  p.bonds[1].net=1;
  p.bonds[2].net=0;
  // P1 and P3 share N1, bridging both traces even when N1 itself floats.
  assert.equal(terminalPair(p,0,2).status,'open');
  const expected=electrical(p.pattern,0,1).ohms+electrical(p.pattern,2,3).ohms+
    p.bonds.reduce((sum,w)=>sum+wireOhms(w),0);
  near(terminalPair(p,1,3).ohms,expected);
  near(terminalPair(p,3,1).ohms,expected);
  p.bonds[2].broken=true;
  assert.equal(terminalPair(p,1,3).status,'open');
  const before=terminalPair(bridge,1,3).ohms;
  bridge.bonds[2].net=0;
  const after=terminalPair(bridge,1,3).ohms;
  assert.ok(after>0&&after<before,'parallel path reduces effective resistance');
});

test('only matching, unheld contacts complete a fixture, including the independent scope plug',()=>{
  const s=rig();
  for(const id of ['hi','lo','board'])assert.equal(readMeter(s,'09-03',[id]).status,'invalid');
  s.locations.lo='tp1';
  assert.equal(readMeter(s,'09-03').status,'invalid');
  s.locations.lo='open2';
  assert.equal(readMeter(s,'09-03').status,'invalid');
  s.locations.hi='open1';
  assert.equal(readMeter(s,'09-03').status,'open');
  s.locations.board='stock';
  leads(s,'load');
  assert.equal(readMeter(s,'09-03',['board']).ohms,1000);
  assert.equal(readMeter(s,'09-04',['scopeProbe']).status,'invalid');
  s.locations.scopeProbe='scopeRest';
  assert.equal(readMeter(s,'09-04').status,'invalid');
  assert.equal(readMeter(s,'09-03').status,'ok');
  leads(s,'tp');
  assert.equal(readMeter(s,'09-03').status,'invalid');
});

test('compliance limits actual voltage and current in both polarities and for ideal standards',()=>{
  assert.deepEqual(sourcePoint(1000,-1000,.5),{mv:-500,ma:-.5,limited:true});
  assert.deepEqual(sourcePoint(null,500,.1),{mv:500,ma:0,limited:false});
  assert.deepEqual(sourcePoint(0,10,.1),{mv:0,ma:.1,limited:true});
  assert.deepEqual(sourcePoint(0,0,.1),{mv:0,ma:0,limited:false});
  const s=rig();
  leads(s,'load');
  for(const id of ['09-02','09-03','09-09']){
    const q=readMeter(s,id);
    near(q.mv/q.ma,1000);
    for(const pt of q.curve)near(pt.mv,1000*pt.y);
  }
  s.assembly.meters['09-03'].indices=[8,1];
  const q=readMeter(s,'09-03');
  assert.equal(q.limited,true);
  near(q.ma,.5);
  near(q.mv,500);
  near(q.curve[0].mv,-500);
  leads(s,'short');
  assert.equal(readMeter(s,'09-09').mv,0);
  assert.equal(readMeter(s,'09-09').ma,20);
});

test('scope trigger, loading, clipping, timebase and preamp saturation follow the physical settings',()=>{
  const s=rig();
  leads(s,'load');
  const q=readMeter(s,'09-04');
  near(q.mv,100/Math.hypot(1+50*(1/1000+1/1e7),50*2*Math.PI*1000*1e-11));
  near(q.curve[q.triggerIndex].y,0);
  assert.ok(q.curve[q.triggerIndex+1].y>0);
  s.assembly.meters['09-04'].indices=[0,4];
  const clipped=readMeter(s,'09-04');
  assert.equal(clipped.clipped,true);
  assert.equal(Math.max(...clipped.curve.map(pt=>pt.y)),4);
  near(clipped.curve.at(-1).x-clipped.curve[0].x,10);
  near(readMeter(s,'09-10').mv,100*1000/1050);
  s.assembly.meters['09-10'].indices=[4,5];
  assert.equal(readMeter(s,'09-10').clipped,true);
  assert.equal(readMeter(s,'09-10').mv,1000);
  leads(s,'short');
  assert.equal(readMeter(s,'09-04').triggerIndex,null);
  assert.equal(readMeter(s,'09-10').mv,0);
});

test('open/short de-embedding, scattering limits and synchronous quadrature have known analytic responses',()=>{
  for(const f of [10,1000,100000]){
    near(lcrPoint(0,f,false).re,.25);
    assert.ok(lcrPoint(null,f,false).im<0);
    assert.equal(lcrPoint(null,f).mag,null);
    near(lcrPoint(0,f).mag,0);
    near(lcrPoint(1000,f).mag,1000);
    near(lcrPoint(1000,f).phase,0);
  }
  assert.deepEqual(twoPort(null,1e6,1),{s11:1,s21:0,phase:null});
  const thru=twoPort(0,100e6,1);
  assert.equal(thru.s21,1);
  near(thru.phase,-36);
  near(twoPort(1000,100e6,1).s21,1/11);
  const s=rig();
  leads(s,'load');
  const q=readMeter(s,'09-11');
  near(q.X,1/1.05);near(q.Y,0);
  s.assembly.meters['09-11'].indices[1]=6;
  const shifted=readMeter(s,'09-11');
  near(shifted.X,0);near(shifted.Y,q.X);near(shifted.mv,q.mv);
});

test('cell requires three contacts and working bond, with a separately selectable RC reference',()=>{
  const s=rig(),p=s.assembly;
  assert.equal(readCell(s).status,'invalid');
  s.locations.board='09-12';
  assert.equal(readCell(s,['board']).status,'invalid');
  for(const field of ['we','ce','re','down']){
    p.cell[field]=false;
    assert.equal(readCell(s).status,'invalid');
    p.cell[field]=true;
  }
  const q=readCell(s);
  assert.equal(q.status,'ok');
  near(q.solution,10);
  near(q.mag,Math.hypot(q.re,q.im));
  assert.ok(q.curve.every((pt,i,a)=>!i||pt.mag<a[i-1].mag));
  operateMeter(s,'bench:09-12:0');
  near(readCell(s).series,q.series-5);
  p.pattern.design.shape='square';
  near(readCell(s).capacitance,q.capacitance*4/Math.PI);
  p.bonds[0].net=1;
  assert.equal(readCell(s).status,'invalid');
  p.bonds[0].net=0;p.bonds[0].broken=true;
  assert.equal(readCell(s).status,'invalid');
  operateMeter(s,'bench:09-12:1');
  s.locations.board='stock';
  const ref=readCell(s);
  near(ref.mag,1000/Math.hypot(1,2*Math.PI*ref.f*.001));
  operateMeter(s,'bench:09-01:1');
  const phase=readMeter(s,'09-01');
  assert.ok(phase.curve.every(pt=>pt.y===pt.phase));
  const corner=impedance(1/(2*Math.PI*.001),0,1000,1e-6);
  near(corner.re,500);near(corner.im,-500);near(corner.phase,-45);
});

test('controls detent, wrap and store compact, independent snapshots only for valid fixtures',()=>{
  const s=rig(),id='09-03';
  const {dials,key}=getChannel(s,id);
  assert.deepEqual(getChannel(null,id),getChannel(s,id));
  assert.equal(operateMeter(s,key.id,1,['hi']).ok,false);
  assert.equal(getChannel(s,id).key.on,false);
  assert.equal(operateMeter(s,key.id).ok,true);
  const saved=readMeter(s,id).saved;
  assert.equal(saved.serial,s.assembly.serial);
  assert.equal(saved.revision,s.assembly.rev);
  assert.equal('curve' in saved||'saved' in saved,false);
  assert.equal(getChannel(s,id).key.on,true);
  assert.equal(getChannel(s,'09-02').key.on,false);
  for(let i=0;i<dials[0].count;i++)operateMeter(s,dials[0].id);
  assert.equal(getChannel(s,id).dials[0].index,dials[0].index);
  operateMeter(s,dials[0].id,-1);
  assert.equal(getChannel(s,id).dials[0].index,dials[0].index-1);
  assert.equal(saved.indices[0],dials[0].index);
  leads(s,'open');
  assert.equal(readMeter(s,id).ohms,null);
  assert.ok(readMeter(s,id).saved.ohms>0);
  assert.equal(operateMeter(s,'bench:09-03:no').ok,false);
  assert.equal(operateMeter(s,'bench:09-05:key').ok,false);
});

test('every detent combination and fixture yields displayable finite samples and JSON-safe results',()=>{
  const s=rig();
  for(const id of Object.keys(s.assembly.meters)){
    const cell=['09-01','09-12'].includes(id);
    s.locations.board=cell?'09-12':'09-03';
    const [a,b]=getChannel(s,id).dials;
    for(const kind of cell?['tp']:['tp','load','open','short']){
      leads(s,kind);
      for(let i=0;i<a.count;i++)for(let j=0;j<b.count;j++){
        s.assembly.meters[id].indices=[i,j];
        const q=readMeter(s,id);
        const context=id+' '+kind+' '+i+' '+j;
        assert.notEqual(q.status,'invalid',context);
        assert.ok(q.value.length<16&&q.detail.length<52,context+' '+q.value+' '+q.detail);
        assert.ok(q.curve.length<=256,context);
        assert.ok(q.curve.every(pt=>Number.isFinite(pt.x)&&Number.isFinite(pt.y)),context);
        for(const x of Object.values(q))if(typeof x==='number')assert.ok(Number.isFinite(x),context);
      }
    }
  }
});
