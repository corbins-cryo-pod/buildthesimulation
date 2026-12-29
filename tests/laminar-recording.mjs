import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {SUBTYPES,createPopulation} from '../src/lib/laminar/population.js';
import {template,crossings,createSignals} from '../src/lib/laminar/signals.js';
import {screen,localCells} from '../src/lib/laminar/pulse.js';
import {loadFiniteContact} from '../src/lib/cortex/finite-contact.js';
import {recordingPanel} from '../src/lib/laminar/scope.js';

test('temporal alignment and charge conservation in every isolated template',()=>{
  for(let i=0;i<SUBTYPES.length;i++) {
    const {mv,currents,crossing}=template(i);
    assert.ok(crossing>0 && crossing<20 && mv[crossing]>=0 && mv[crossing-1]<0);
    assert.ok(mv.at(-1)<-40);
    for(const a of currents) assert.ok(Math.abs(a.reduce((s,x)=>s+x,0))<1e-12);
  }
});

test('a change to detection threshold never changes the waveform',()=>{
  const p=createPopulation({width:150,depth:160}),s=createSignals(p);
  const a={number:1,x:12,y:1010,z:10,threshold:-8};
  s.position(a);s.advance(2050);
  const before=s.read(a,2000);
  assert.ok(before.indices.length>0);
  a.threshold=-45;
  const after=s.read(a,2000);
  assert.deepEqual(before.samples,after.samples);
  assert.ok(after.indices.length<before.indices.length);
  assert.deepEqual(crossings([0,-8,1,-9,0],-8),[1]);
  const id=p.near(0,1000,0,60)[0];
  s.advance(2100);
  if(!p.evoke(id,s.event)) {s.advance(2103);assert.ok(p.evoke(id,s.event));}
  const onset=p.time;
  s.advance(p.time+10);
  assert.ok(s.events(id,onset-.1,onset+.1).includes(onset));
  a.x=50;s.position(a);s.advance(p.time+11);
  const moved=s.read(a,20);
  assert.ok(Number.isNaN(moved.samples[0]) && Number.isFinite(moved.samples.at(-1)));
  s.detach(a);assert.equal(s.probes.length,0);
});

test('long sweeps include spikes near the middle and at the right edge',()=>{
  const pts=[], ctx=new Proxy({lineTo(x,y){pts.push([x,y]);}},{get:(o,k)=>o[k]??(()=>{})});
  const canvas={clientWidth:650,clientHeight:640,getContext:()=>ctx};
  const p=createPopulation({width:100,depth:100});
  const s={probes:[{number:1,threshold:-10}],read:()=>({samples:new Float32Array(40000),indices:[]}),
    endMs:()=>2300,events:(id,start,end)=>[1300,2298].filter(t=>t>=start&&t<=end)};
  const previous=globalThis.window;globalThis.window={devicePixelRatio:1};
  try {
    recordingPanel(canvas,p,s,()=>{},()=>{})({id:0,ids:Array.from({length:32},(_,i)=>i),ms:2000});
    for(const x of [345,594.5])assert.ok(pts.filter(([px])=>Math.abs(px-x)<.6).length>500);
  } finally {if(previous)globalThis.window=previous;else delete globalThis.window;}
});

test('finite drive and no-pulse controls use identical cells and retain late exclusions',async()=>{
  const field=await loadFiniteContact(path=>readFile('public'+path));
  const cells=localCells(createPopulation(),{x:0,y:1020,z:0});
  const sample=cells.filter(c=>c.x**2+c.z**2<55**2);
  const settings={phaseUs:200,gapUs:100};
  const quiet=screen(field,sample,{...settings,amplitudeUa:0});
  const driven=screen(field,sample,{...settings,amplitudeUa:40});
  assert.deepEqual(quiet.ids,driven.ids);
  assert.equal(quiet.responses.length+quiet.invalid.length,0);
  assert.ok(driven.responses.length>0&&driven.excluded>0);
  assert.ok(driven.responses.every((r,i)=>r.ms>0&&r.ms<=8&&!driven.invalid.includes(r.id)
    &&(i===0||driven.responses[i-1].ms<=r.ms)));
});

test('individual contributions reproduce the mixture after removing sensor noise',()=>{
  // Two recordings have identical noise. Removing a single source from one
  // neighborhood isolates the corresponding contribution in the difference.
  const p=createPopulation({width:100,depth:115});
  const a=createSignals(p), b=createSignals(p);
  const probe={number:1,x:0,y:1100,z:0,threshold:-10};
  const pick=p.near(0,1100,0,40)[0];
  const other={...probe},exact=p.near;
  a.position(probe);
  p.near=(...args)=>exact(...args).filter(id=>id!==pick);
  b.position(other);
  p.near=exact;
  p.advance(30);
  for(const [id,ms] of [[pick,11],[probe.ids.find(i=>i!==pick),11.25],[pick,15]]) {
    a.event(id,ms);b.event(id,ms);
  }
  const single=a.contribution(probe,pick,25);
  const x=a.read(probe,25).samples,y=b.read(other,25).samples;
  assert.ok(single.some(v=>v!==0));
  assert.equal(b.contribution(other,pick,25),null);
  for(let i=0;i<x.length;i++)assert.ok(Math.abs(x[i]-y[i]-single[i])<1e-5);
});
