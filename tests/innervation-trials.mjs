import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {byCondition,checkReplay,matchPairs,parseTrials,replayInputs,summary} from '../src/lib/innervation/trial-pairs.js';
import {destination,documents,frames,groups,localRoute,root,sections} from '../src/lib/innervation/sections.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const designs=parseTrials(read('src/lib/innervation/compact-trials.csv'),190);
const links=parseTrials(read('public/innervation/paired-sensitivity.csv'),300);
const losses=parseTrials(read('src/lib/innervation/Day-90-Loss-Sensitivity.csv'),40);

test('All pairs match by seed and direction, including conditions with only the first five trials',()=>{
  for(const [dataset,expected] of [[designs,[14,14]],[links,[18,12]],[losses,[4,4]]]){
    for(const [i,side] of ['A','B'].entries()){
      const bins=byCondition(dataset,side);
      assert.equal(bins.size,expected[i]);
      const keys=[...bins.keys()];
      for(const a of keys) for(const b of keys){
        const pairs=matchPairs(bins,a,b);
        assert.ok([5,10].includes(pairs.length));
        assert.equal(pairs.length,Math.min(bins.get(a).size,bins.get(b).size));
        for(const {first,second,seed} of pairs) {
          assert.equal(first.side,side);
          assert.equal(second.side,side);
          assert.equal(first.seed,seed);
          assert.equal(second.seed,seed);
          assert.equal(first.seeded,second.seeded);
        }
      }
    }
  }
  assert.throws(()=>byCondition([...designs,designs[0]],'A'),/Repeated/);
  assert.throws(()=>parseTrials('a,b\n1',1),/incomplete/);
});

test('The paired viewer reproduces the published summary and swap reverses the mean difference',()=>{
  const bins=byCondition(designs,'A');
  const a='Tall 600 µm · offset', b='Compact 500 µm · centered';
  const result=summary(matchPairs(bins,a,b),'isolated');
  assert.equal(result.base,81.4);
  assert.equal(result.next.toFixed(1),'230.7');
  assert.equal(result.delta,149.3);
  assert.equal(result.up,10);
  assert.equal(summary(matchPairs(bins,b,a),'isolated').delta,-result.delta);
});

test('Every replay request restores geometry, electrode, cue, flow and conversion including zero',()=>{
  for(const row of [...designs,...links]){
    const {emitter,receiver,options}=replayInputs(row);
    assert.equal(row.side==='A'?emitter:receiver,row.key);
    assert.equal(options.seed,+row.seed);
    assert.equal(options.centered,row.pad==='centered');
    assert.equal(options.compact,row.layout==='compact');
    assert.equal(options.conversion,Number(row.p??0.25));
    assert.equal(options.alignment,+row.alignment);
    assert.equal(options.flow,Number(row.flow??1));
    if(row.depth_um&&row.side==='A')assert.equal(options.span,+row.depth_um);
    const day=Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Number(v)]));
    const run={series:{90:day}};
    assert.deepEqual(checkReplay(run,row).failed,[]);
    day.unique++;
    assert.deepEqual(checkReplay(run,row).failed,['unique']);
  }
});

test('The weighted archive balances for every seed, preserves matched controls and cannot enter the live solver',()=>{
  for(const row of losses){
    assert.equal(+row.loss_day90 + +row.alive_day90,+row.seeded);
    assert.equal(+row.early_injury_weighted_losses + +row.damage_weighted_losses,+row.loss_day90);
    assert.equal(row.model_commit,'284538a');
    assert.throws(()=>replayInputs(row),/separate/);
    if(row.scenario!=='Reference')continue;
    const peer=designs.find(r=>r.seed===row.seed && r.side===row.side && r.layout===row.layout &&
      r.key===row.window_or_port && !+r.alignment && +r.flow===1 &&
      r.pad===(row.layout==='prior'?'offset':'centered') &&
      (r.side==='B'||+r.depth_um===(row.layout==='prior'?600:500)));
    assert.ok(peer);
    assert.equal(peer.alive,row.alive_day90);
    assert.equal(peer.isolated,row.pass);
  }
});

test('Section, resource and legacy links resolve to their intended panels',()=>{
  for(const [heading,,links] of groups)for(const [id] of [[heading],...links]){
    assert.equal(localRoute(root,'#'+id),id);
    if(destination(id)==='growth')assert.ok(sections.growth.includes(id));
  }
  for(const [id,[,path]] of Object.entries({...documents,...frames}))assert.equal(localRoute(path),id);
  assert.equal(localRoute('/simulations/biohybrid-interface/','#growth'),'bridge-growth');
  assert.equal(localRoute('/simulations/biohybrid-axon-interface/','#studies'),'axon-studies');
  assert.equal(localRoute('/simulations/biohybrid-axon-interface/stage2/'),'modalities');
  assert.equal(localRoute('/simulations/biohybrid-axon-interface/methods/','#scope'),'axon-methods/scope');
  assert.equal(localRoute('/simulations/nerve-regeneration/'),'');
});
