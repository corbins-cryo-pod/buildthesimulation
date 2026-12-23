import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {simulationIndexGroups} from '../src/data/simulations.js';
import {fromSearch,placement,probes,defaultPose} from '../src/lib/crystal-palace/fields/geometry.js';
import {parseSetup,arrangePopulation} from '../src/lib/crystal-palace/fields/selectivity-model.js';
import {readExperiment,updateExperiment,experimentQuery,passiveSetup,activeSetup,
  supportsTrials,trialKey} from '../src/lib/crystal-palace/fields/experiment.js';
import {loadCell} from '../src/lib/crystal-palace/fields/cells.js';
import {simulate} from '../src/lib/crystal-palace/fields/solve.js';
import {preparePattern} from '../src/lib/crystal-palace/fields/patterns.js';
import example from '../src/lib/crystal-palace/fields/selectivity-example.json' with {type:'json'};

test('one directory entry and one field editor serve the unified laboratory',async()=>{
  const paths=['/cortex/','/simulations/crystal-palace/fields/','/simulations/crystal-palace/selectivity/'];
  const entries=simulationIndexGroups.flatMap(g=>g.entries).filter(e=>paths.includes(e.href));
  assert.equal(entries.length,1);
  assert.equal(entries[0].href,'/cortex/');
  const page=await readFile('src/components/CortexLaboratory.jsx','utf8')+
    await readFile('src/components/InterfaceFields.astro','utf8');
  for(const key of ['data-scene','data-plot','name="cell"','name="device"','name="site"','name="ref"'])
    assert.equal(page.split(key).length,2,key);
});

test('old field, selectivity and verification URLs restore the original experiment and fragment',async()=>{
  const fields='/simulations/crystal-palace/fields/';
  const selectivity='/simulations/crystal-palace/selectivity/';
  const verification='/simulations/neuron-selectivity/verification/';
  const experimentKeys=[...Object.keys(readExperiment('')),'anatomy','drive'];
  for (const [path,query,mode] of [
    [fields,'','selectivity'],
    [fields,'?utm_source=atlas','selectivity'],
    [fields,'?anatomy=retina&frame=2#cell','stim'],
    [fields,'?device=BTSD-0006&target=4&drive=3&phase=260','stim'],
    [fields,'?mode=record&cell=nerve&input=2','record'],
    [fields,'?mode=selectivity&pattern=switch&other=571654895','selectivity'],
    [fields,'?mode=verification&stage=2#donors','verification'],
    [selectivity,'?mode=stim&amp=55&pattern=split#experiment','selectivity'],
    [verification,'?study=placement&sigma=0.35#protocol','verification'],
    [verification+'phase-2/','?donor=3#confirmation','verification']
  ]) {
    const source=await readFile('src/pages'+path+'index.astro','utf8');
    assert.doesNotMatch(source,/data-fields|data-scene|data-verification/);
    const script=source.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
    const original=new URL(path+query,'https://buildthesimulation.com');
    const expected=new URL(original);
    expected.pathname='/cortex/';
    expected.searchParams.set('mode',mode);
    if(path.endsWith('phase-2/')) expected.searchParams.set('stage','2');
    let result;
    runInNewContext(script,{URL,experimentKeys,location:{href:original.href,replace:href=>{result=href}}});
    assert.equal(result,expected.href,path+query);
  }
});

test('existing field and recording links still generate their original solver inputs',()=>{
  for(const q of ['','anatomy=retina&mode=record&input=3&target=2&neighbor=87&frame=46',
    'cell=nerve&drive=0&phase=440&x=72&spin=27&layer=membrane',
    'device=BTSD-ACAD-0056&ref=4&site=4&sigma=0.65','cell=cochlea&layer=field&tilt=-30']){
    const state=readExperiment(q);
    assert.deepEqual(passiveSetup(state),fromSearch(q));
    assert.deepEqual(readExperiment(experimentQuery(state)),state);
  }
});

test('old active links and the original example use their exact active parameters',()=>{
  const q='mode=selectivity&angle=32&spacing=68&count=4&other=571654895&pattern=switch&dt=0.0025&amp=81&drive=1';
  const active=readExperiment(q);
  assert.equal(trialKey(readExperiment('mode=selectivity')),trialKey(example.state));
  assert.equal(trialKey(active),trialKey(parseSetup(q)));
  const passive=updateExperiment(active,{mode:'stim'});
  assert.equal(passiveSetup(passive).drive,20);
  assert.equal(passiveSetup(passive).neighbor,68);
  assert.deepEqual(readExperiment(experimentQuery(passive)),passive);
  assert.deepEqual(updateExperiment(passive,{mode:'selectivity'}),active);
  assert.equal(updateExperiment(passive,{amp:7}).amp,7);
});

test('one placement and one nominal biphasic stimulus reach both solvers',async()=>{
  const fields=readExperiment('x=-52&y=12&tilt=10&spin=63&target=4&drive=4.5&phase=370&neighbor=80&layer=membrane');
  const active=updateExperiment(fields,{mode:'selectivity'});
  const passive=passiveSetup(fields),setup=activeSetup(active);
  assert.equal(setup.layer,'voltage');
  assert.equal(updateExperiment(active,{mode:'record'}).layer,'membrane');
  assert.equal(setup.spacing,80);
  assert.deepEqual(placement(passive).matrix.elements,placement(setup).matrix.elements);
  const cell=await loadCell(setup.cell);
  const group=arrangePopulation(setup,cell,cell);
  const pulse=preparePattern(setup,group);
  const run=simulate(cell,placement(passive),passive);
  for(const [phase,frame] of [[0,21],[1,58]]){
    assert.equal(pulse.phases[phase].durationUs,370);
    assert.ok(Math.abs(pulse.phases[phase].fields[0][run.target]*setup.amp-run.potential[frame])<1e-10);
  }
});

test('only changes to the active experiment invalidate the trial record',()=>{
  const state=readExperiment('mode=selectivity');
  for(const patch of [{layer:'field'},{slice:40},{mode:'record'},{input:2},{frame:6}])
    assert.equal(trialKey(updateExperiment(state,patch)),trialKey(state));
  for(const patch of [{site:3},{ref:12},{x:40},{amp:15},{phase:210},{spacing:90},{angle:90},
    {other:'571654895'},{pattern:'switch'},{reverse:1},{target:3},{dt:.0025},{sigma:.56}])
    assert.notEqual(trialKey(updateExperiment(state,patch)),trialKey(state));
  const other=updateExperiment(state,{device:probes[1].id});
  const pose=defaultPose(probes[1]);
  for(const k of Object.keys(pose))assert.equal(other[k],pose[k]);
  assert.equal(updateExperiment(other,{ref:other.site}).ref,-1);
});

test('noncortical models remain passive and do not silently switch specimens',()=>{
  for(const cell of ['retina','nerve','cochlea']){
    const state=readExperiment('cell='+cell);
    assert.equal(supportsTrials(cell),false);
    assert.throws(()=>updateExperiment(state,{mode:'selectivity'}),/fitted cortical/);
    assert.equal(updateExperiment(state,{mode:'record'}).cell,cell);
  }
});

test('zero passive drive survives a visit to the active solver with its positive minimum',()=>{
  const state=readExperiment('drive=0');
  const active=updateExperiment(state,{mode:'selectivity'});
  assert.equal(activeSetup(active).amp,.01);
  assert.equal(passiveSetup(updateExperiment(active,{mode:'stim'})).drive,0);
  assert.equal(readExperiment('mode=selectivity&cell=retina').mode,'stim');
});
