import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';

const source = new URL('../src/lib/tactile-nerve/physiology.js', import.meta.url);
const window = {};
compileFunction(readFileSync(source,'utf8'), ['window'], {filename: source.pathname})(window);
const {run, params, stimuli, types} = window.NerveModel;

test('The four comparison fibers and 1,200 ms trial are stable across population sizes', () => {
  const baseline = run({count:128});
  assert.equal(baseline.duration,1200);
  assert.deepEqual(Array.from(baseline.fibers.slice(0,4),f=>f.type),['SA1','FA1','SA2','FA2']);
  assert.deepEqual(run({count:128}).fibers,baseline.fibers);
  for (const count of [512,2048]) {
    const sample = run({count});
    assert.equal(sample.fibers.length,count);
    assert.deepEqual(sample.fibers.slice(0,128),baseline.fibers);
    assert.equal(new Set(sample.fibers.map(f=>f.id)).size,count);
  }
  assert.notDeepEqual(run({seed:13,count:128}).fibers,baseline.fibers);
});

test('Arrival times obey conduction delay, ordered spacing and the recording window', () => {
  for (const {id:stimulus} of stimuli) for (const speed of [.5,1,1.5]) {
    const config = {stimulus,count:32,speed,amplitude:1.5,angle:37};
    const near = run({...config,distance:50});
    const far = run({...config,distance:800});
    for (const [i,f] of far.fibers.entries()) {
      assert.equal(f.id,i+1);
      assert.ok(Object.hasOwn(types,f.type));
      assert.ok(f.velocity>=36 && f.velocity<=73);
      assert.ok(f.diameter>0 && f.radius>0);
      assert.ok(f.subfields.every(p=>p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1));
      assert.deepEqual(f.emitted,near.fibers[i].emitted);
      assert.equal(f.delay,800/f.velocity);
      assert.equal(f.emitted.length,f.spikes.length);
      assert.equal(f.rate,f.spikes.length*1000/far.duration);
      for (const [j,t] of f.spikes.entries()) {
        assert.ok(t>=params.onset && t<far.duration);
        assert.ok(Math.abs(f.emitted[j]+f.delay-t)<1e-7);
        if (j) assert.ok(t-f.spikes[j-1]>=params.refractory-1e-7);
      }
    }
  }
});

test('Zero input is quiet, pressure holds distinguish fast and slow adaptation', () => {
  for (const {id:stimulus} of stimuli) {
    const off = run({stimulus,amplitude:0});
    assert.ok(off.fibers.every(f=>f.spikes.length===0));
    assert.equal(Math.abs(off.stimulusAt(555).value),0);
  }
  const {fibers,stimulusAt} = run();
  assert.ok(fibers.slice(0,4).every(f=>f.spikes.length>0));
  for (const i of [1,3]) assert.ok(fibers[i].spikes.every(t=>t<205 || t>880));
  for (const i of [0,2]) assert.ok(fibers[i].spikes.some(t=>t>220 && t<850));
  assert.equal(stimulusAt(0).value,0);
  assert.equal(stimulusAt(400).value,1);
  assert.equal(stimulusAt(1199).value,0);
});

test('Moving the contact or reversing the edge changes which fibers respond first', () => {
  const forward = run({stimulus:'edge'}), backward = run({stimulus:'edge',angle:180});
  assert.ok(forward.stimulusAt(400).x<.5 && backward.stimulusAt(400).x>.5);
  const left = forward.fibers.filter(f=>f.x<.4 && f.spikes.length && backward.fibers[f.id-1].spikes.length);
  assert.ok(left.length>0);
  assert.ok(left.every(f=>f.spikes[0]<backward.fibers[f.id-1].spikes[0]));
  assert.ok(run({cx:.02,cy:.02}).fibers[0].spikes.length<run().fibers[0].spikes.length);
});

test('Illustrative tuning favors different classes for stretch, flutter and vibration', () => {
  for (const [stimulus,expected,hz] of [['stretch','SA2',null],['flutter','FA1',30],['vibration','FA2',200]]) {
    const sample=run({stimulus});
    const activity=Object.fromEntries(Object.keys(types).map(k=>[k,0]));
    for (const f of sample.fibers) activity[f.type]+=f.spikes.length;
    assert.ok(activity[expected]>0);
    assert.equal(activity[expected],Math.max(...Object.values(activity)));
    assert.equal(sample.frequency,hz);
    if (hz) assert.equal(run({stimulus,speed:.5}).frequency,hz/2);
  }
  const stretch=n=>run({stimulus:'stretch',angle:n}).fibers[2].spikes.length;
  assert.ok(stretch(0)>stretch(180));
});

const json = name => JSON.parse(readFileSync(new URL(name,source),'utf8'));

test('Each synthetic fiber lies inside its recorded profile and keeps its location when resampled', () => {
  const section=json('../../../public/innervation/nerve.json');
  const bundleFile=new URL('nerve.js',source);
  const canvas={getContext:()=>({}),addEventListener:()=>{}};
  const dom={getElementById:()=>({}),createElement:()=>canvas};
  compileFunction(readFileSync(bundleFile,'utf8'),['window','document'])(window,dom);
  const model=window.makeNerve(canvas,section,()=>{});
  const places=(count)=>{
    const state=run({count});
    model.init(state,1,()=>{});
    return state.fibers.map(({px,py,bundle})=>[px,py,bundle]);
  };
  const sites=places(2048);
  assert.deepEqual(sites.slice(0,128),places(128));
  assert.deepEqual(sites.slice(0,512),places(512));
  assert.equal(new Set(sites.map(a=>a[2])).size,section.fascicles.length);
  const contains=(poly,x,y)=>poly.reduce((inside,[a,b],i)=>{
    const [c,d]=poly[(i+1)%poly.length];
    return (b>y)!==(d>y) && (x<a+(y-b)*(c-a)/(d-b)) ? !inside : inside;
  },false);
  for(const [x,y,id] of sites){
    assert.ok(contains(section.outer,x,y));
    assert.ok(contains(section.fascicles.find(p=>p.id===id).points,x,y));
  }
});

test('Measured trials preserve time ordering, force alignment and the pre-slide example', () => {
  const tip=json('fingertip.json'),arm=json('recordings.json');
  for(const [d,n] of [[tip,6],[arm,18]]) {
    assert.equal(d.records.length,n);
    assert.equal(d.license,'CC BY 4.0');
    for(const r of d.records){
      assert.equal(r.spikesMs.length,r.count);
      assert.ok(r.spikesMs.every((t,i,a)=>t>=0 && t<=d.durationMs && (!i||t>a[i-1])));
      if(d===tip){
        assert.equal(r.normalN.length,r.tangentialN.length);
        assert.equal((r.normalN.length-1)*d.forceStepMs,d.durationMs);
        assert.ok(r.contactMs<=800 && r.forwardMs>=1700);
      }else assert.equal(r.spikesMs[0],0);
    }
  }
  const plate=tip.records.filter(r=>r.gesture==='Radial · plain');
  assert.deepEqual(Object.fromEntries(plate.map(r=>[r.type,r.spikesMs.filter(t=>t>=800&&t<1700).length])),{'SA-I':22,'FA-I':0});
});
