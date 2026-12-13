import {cellAsset} from '../src/lib/crystal-palace/validation/cell-asset.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {activeModelData,loadActiveModel} from '../src/lib/cortex/model-library.js';
import {modelRegistry} from '../src/lib/cortex/model-registry.js';
import {DEFAULT_CONFIG,SCENARIOS} from '../src/lib/microfabrication/model.js';
import {validate} from '../public/equipment/10-02/adc.mjs';
import {Box3,Vector3} from 'three';
import {compare,analog,engine,sweeps,metrics,primary,runClamp,modelKey} from '../src/lib/crystal-palace/validation/experiment.js';
import {release,field,simulatePair} from '../src/lib/crystal-palace/validation/device.js';
import {pairedTrials} from '../src/lib/crystal-palace/validation/trials.js';
import {projectCell} from '../src/lib/crystal-palace/validation/xr.js';

const fixture=name=>JSON.parse(readFileSync('public/models/cortex/validation/'+name+'.json'));
const recipe={config:DEFAULT_CONFIG,schema:'microfabrication-1',stage:9};
test('eight time-aligned NWB windows retain observed disagreement and reproduce native NEURON events',()=>{
  const counts=[];
  for(const sweep of sweeps){
    const p=fixture('sweep-'+sweep),r=fixture('replay-'+sweep);
    assert.equal(r.engine,engine);
    assert.equal(p.specimen,primary);
    assert.equal(p.sweep,sweep);
    assert.equal(p.sourceSha256,'6f03d3f64902cc538dfe4885d3e08c040bbe6aa88604ab1f235a68526faed479');
    for(const v of [p.raw,p.native,r.branched,r.soma]){
      assert.equal(v.length,(p.start+p.duration+p.tail)/p.sampleMs+1);
      assert.ok(v.every(Number.isFinite));
    }
    const m=compare(p,r.branched);
    assert.ok(m.nativeRmse<1e-4);
    assert.equal(m.native.count,m.sim.count);
    assert.equal(m.measured[0],p.raw[0]-14);
    assert.equal(compare(p,r.branched,0).measured[0],p.raw[0]);
    counts.push([m.bio.count,m.sim.count]);
    const signal=validate(analog(p,r.branched));
    assert.equal(signal.dtS,p.sampleMs/1000);
    assert.equal(signal.channels[0].samples[0],r.branched[0]/1000);
  }
  assert.deepEqual(counts,[[1,0],[0,0],[1,0],[0,0],[0,0],[3,3],[2,3],[12,12]]);
});
test('live clamp replays the cached short response and the isolated soma ablation',()=>{
  const p=fixture('sweep-15'),r=fixture('replay-15');
  assert.deepEqual(runClamp(activeModelData,p),r.branched);
  assert.deepEqual(runClamp(activeModelData,p,true),r.soma);
  assert.throws(()=>runClamp(activeModelData,{...p,specimen:0}));
  assert.throws(()=>runClamp(activeModelData,{...p,dt:0}));
  const m=metrics(p.raw.map(x=>x-14),p);
  assert.ok(m.latency>3&&m.latency<4);
  assert.equal(m.rate,0,'delayed event is outside the step rate window');
});
test('all cortical models load and project from raw gzip or HTTP-decoded bytes',async()=>{
  for(const m of modelRegistry){
    assert.equal(m.id,modelKey(m.specimenId));
    for(const dx of [40,20]){
      const cell=await loadActiveModel(m.id,dx,path=>{
        const bytes=readFileSync('public'+path);
        return cellAsset(path,async()=>new Response(dx===40?bytes:gunzipSync(bytes)));
      });
      const nodes=cell.variants[dx];
      assert.ok(nodes.length>1);
      const live=projectCell(nodes);
      const size=new Box3().setFromObject(live.root).getSize(new Vector3());
      assert.ok(Math.abs(Math.max(...size.toArray())-1)<1e-5);
      live.dispose();
    }
  }
});
test('fabrication uses released masks and rejects faults despite forged measurements',()=>{
  const {sites}=release(recipe);
  assert.deepEqual(sites.map(s=>s.points.length*4),[1072,1072,1072,1072]);
  assert.throws(()=>release({...recipe,stage:8}));
  assert.throws(()=>release({...recipe,config:{}}));
  for(const id of ['open','bridge','underetch','liftoff','overetch']){
    const config={...DEFAULT_CONFIG,...SCENARIOS.find(s=>s.id===id).config};
    assert.throws(()=>release({...recipe,config,channels:sites}),/blocked/);
  }
  const n=activeModelData.variants[40];
  const close=field(n,sites[1],sites[1],10),far=field(n,sites[1],sites[1],40);
  assert.ok(close.every((x,i)=>Number.isFinite(x)&&x>far[i]&&far[i]>0));
});
test('four commands start at a common rest state and retain off-target responses',async()=>{
  const a=fixture('array');
  assert.deepEqual(a.cases.map(r=>[r.command,r.pattern]),[['00','000'],['10','010'],['01','010'],['11','010']]);
  const models=await Promise.all(a.specimens.map(id=>loadActiveModel(modelKey(id),40,path=>readFileSync('public'+path))));
  assert.throws(()=>simulatePair(models,recipe,{...a,gap:0}));
  assert.throws(()=>simulatePair(models.map(()=>models[0]),recipe,a));
  assert.deepEqual(simulatePair(models,recipe,a),a);
});
test('simultaneous events stay stratified and duplicate or malformed trials are rejected',()=>{
  const h='condition,trial,A,B,C\n';
  const [balanced,coupled]=pairedTrials(h+'x,1,0,0,0\nx,2,1,1,0\nx,3,1,0,1\nx,4,0,1,0\ny,1,1,1,1\ny,2,0,0,0');
  assert.equal(balanced.delta,0);
  assert.equal(balanced.c,.25);
  assert.equal(coupled.delta,.25);
  assert.deepEqual(coupled.hist,[1,0,0,0,0,0,0,1]);
  assert.ok(balanced.low<=0&&balanced.high>=0);
  assert.throws(()=>pairedTrials(h+'x,1,1,1,0\nx,1,0,0,0'));
  assert.throws(()=>pairedTrials(h+'x,1,0,2,0'));
  assert.throws(()=>pairedTrials(h+'<mark>,1,1,0,0'));
});
