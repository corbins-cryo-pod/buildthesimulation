import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActiveResponse} from '../src/lib/crystal-palace/fields/active-response.js';
import {placement} from '../src/lib/crystal-palace/fields/geometry.js';
import {patterns} from '../src/lib/crystal-palace/fields/patterns.js';
import {fieldAt} from '../src/lib/crystal-palace/fields/solve.js';
import {
  defaults,parseSetup,population,intersections,shifts,shifted,designFor,outcome,summarize,experiment
} from '../src/lib/crystal-palace/fields/selectivity-model.js';

const asset=path=>readFile('public'+path);
const cells=await population(defaults,asset);
const other='571654895';
const response=status=>({status,fired:status==='unresolved'?null:status==='ap'});
const row=(amp,...statuses)=>({amp,overlap:[],cells:statuses.map(response)});
const quiet=row(0,'quiet','quiet','quiet');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);

test('study URLs accept bounded controls and restrict the population to fitted cortical cells',()=>{
  assert.deepEqual(parseSetup(''),defaults);
  const valid={other,pattern:'switch',spacing:20,angle:-180,amp:.01,count:4,dt:.0025,x:45,phase:370};
  assert.deepEqual(parseSetup(new URLSearchParams(valid)),{...defaults,...valid});
  assert.deepEqual(parseSetup('spacing=1000&angle=180&amp=100&count=1'),
    {...defaults,spacing:1000,angle:180,amp:100,count:1});
  for(const query of [
    'cell=retina&other=cochlea&mode=record&neighbor=35&frame=1&layer=membrane',
    'count=3&spacing=19.9&angle=-181&amp=0&pattern=unknown&dt=0.01',
    'count=0&spacing=1001&angle=181&amp=101&dt=0.001',
    'spacing=NaN&angle=&amp=Infinity&other=unknown',
    'cell=invalid&ref=none&phase=no&x=no'
  ])assert.deepEqual(parseSetup(query),defaults);
});

test('neighbors share morphology data and occupy independent world positions',async()=>{
  const offsets=group=>group.map(c=>c.offset.map(v=>v||0)); // Treat -0 as zero.
  assert.deepEqual(offsets(cells),[[0,0,0],[150,0,0],[-150,0,0]]);
  assert.ok(cells.every(c=>c.cell===cells[0].cell));
  const group=await population({...defaults,other,count:4,angle:90,spacing:75},asset);
  assert.deepEqual(offsets(group),[[0,0,0],[0,75,0],[-75,0,0],[0,-75,0],[75,0,0]]);
  assert.equal(group[0].cell.info.id,defaults.cell);
  assert.ok(group.slice(1).every(c=>c.cell.info.id===other));
  assert.deepEqual(intersections(cells,placement(defaults)),[]);
  const probe=placement({...defaults,z:0});
  const translated=[0,1,2].map(i=>({cell:cells[0].cell,offset:[0,0,(i-1)*500]}));
  assert.deepEqual(intersections(translated,probe),[1]);
});

test('placement error moves the pads and recomputes fields with the nominal return shares frozen',()=>{
  const state={...defaults,pattern:'steer'},delta=[-5,0,0];
  const nominal=designFor(state,cells,'steer');
  const moved=designFor(state,cells,'steer',delta,nominal);
  const actual=shifted(state,delta);
  assert.deepEqual(actual,{...state,x:-5});
  // A fresh optimization at this position would choose different shares.
  assert.notDeepEqual(designFor(actual,cells,'steer').phases[0].weights,nominal.phases[0].weights);
  assert.deepEqual(moved.contacts.map(c=>c.index),nominal.contacts.map(c=>c.index));
  const pads=nominal.contacts.map(c=>placement({...actual,site:c.index,ref:-1}).site);
  pads.forEach((pad,i)=>pad.center.forEach((v,j)=>close(moved.contacts[i].center[j],v)));
  moved.phases.forEach(({durationUs,weights,fields},k)=>{
    assert.equal(durationUs,nominal.phases[k].durationUs);
    assert.deepEqual(weights,nominal.phases[k].weights);
    const sources=pads.flatMap((pad,i)=>pad.samples.map(s=>({...s,weight:s.weight*weights[i]})));
    cells.forEach(({cell,offset},i)=>{
      const n=cell.nodes[cell.focus];
      const position=n.centerUm.map((v,j)=>v+offset[j]);
      close(fields[i][cell.focus],fieldAt(position,sources,state.sigma,n.diameterUm/2)[0]);
      assert.notEqual(fields[i][cell.focus],nominal.phases[k].fields[i][cell.focus]);
    });
  });
});

test('outcomes distinguish local events, off-target APs and missing evidence',()=>{
  for(const [label,...statuses] of [
    ['quiet','quiet','quiet'],['local','quiet','local'],['target','ap','quiet'],
    ['branch','ap','local'],['miss','local','ap'],['shared','ap','quiet','ap'],
    ['unknown','unresolved','ap'],['unknown','ap','unresolved']
  ])assert.equal(outcome(row(1,...statuses)),label);
  assert.equal(outcome({...row(1,'ap','unresolved'),overlap:[1]}),'overlap');
});

test('threshold brackets use sorted samples and preserve right censoring',()=>{
  const a=row(2,'local','quiet','quiet'),b=row(4,'ap','local','quiet');
  const c=row(7,'ap','local','quiet'),d=row(9,'ap','local','ap');
  const samples=[d,b,a,quiet,c];
  const {target,neighbor,gap}=summarize(samples);
  assert.deepEqual([target.lo,target.hi,neighbor.lo,neighbor.hi],[2,4,7,9]);
  assert.deepEqual(gap,[3,7]);
  assert.equal(samples[0],d);
  const censored=summarize([quiet,a,b,c]);
  assert.deepEqual(censored.neighbor,{lo:7,hi:null});
  assert.equal(censored.gap,null);
  const miss=summarize([quiet,row(5,'quiet','ap','quiet')]);
  assert.deepEqual(miss.target,{lo:5,hi:null});
  assert.equal(miss.gap,null);
});

test('an invalid control, overlap, uncertainty or reversal in any soma prevents estimation',()=>{
  const a=row(1,'ap','ap','quiet');
  for(const samples of [
    [a,row(2,'ap','ap','ap')],[row(0,'local','quiet','quiet'),a],
    [quiet,{...a,overlap:[2]}],[quiet,row(1,'ap','unresolved','quiet')],
    [quiet,a,row(2,'quiet','ap','quiet')],
    // A different neighbor fires, hiding the first neighbor's reversal in a pooled response.
    [quiet,a,row(2,'ap','quiet','ap')]
  ])assert.ok(summarize(samples).error);
});

function mockSolvers(group,simulate){
  return new Map(group.map(({cell})=>[cell.info.id,{trial(options){
    if(options.amplitude===0)assert.deepEqual(options.phases,[]);
    for(const phase of options.phases)assert.equal(phase.field.length,cell.nodes.length);
    return response(simulate(options.amplitude,cell.info.id));
  }}]));
}

test('a sweep samples ten intervals plus the quarter points, then refines both first-event brackets',async()=>{
  const state={...defaults,other,count:1,amp:20};
  const pair=await population(state,asset);
  const solvers=mockSolvers(pair,(amp,id)=>amp>=(id===other?14.1:5.8)?'ap':'quiet');
  const emitted=[];
  const rows=experiment(state,pair,solvers,'sweep',r=>emitted.push(r));
  assert.deepEqual(rows,emitted);
  assert.deepEqual(rows.slice(0,13).map(r=>r.amp),[0,2,4,5,6,8,10,12,14,15,16,18,20]);
  assert.ok(rows.length<=17);
  assert.equal(new Set(rows.map(r=>r.amp)).size,rows.length);
  const {target,neighbor}=summarize(rows);
  assert.deepEqual([target.lo,target.hi,neighbor.lo,neighbor.hi],[5.75,6,14,14.25]);
});

test('comparison and placement trials reuse a quiet control and stop on a nonquiet control',()=>{
  let controls=0;
  const solvers=mockSolvers(cells,amp=>{if(!amp)controls++;return 'quiet';});
  const compare=experiment(defaults,cells,solvers,'compare');
  assert.deepEqual(compare.slice(1).map(r=>r.design.id),patterns.map(p=>p.id));
  const jitter=experiment({...defaults,pattern:'steer'},cells,solvers,'jitter');
  assert.equal(controls,1);
  assert.equal(jitter.length,8);
  assert.deepEqual(jitter.slice(1).map(r=>r.delta),shifts);
  for(const r of jitter.slice(1)){
    assert.deepEqual(r.design.phases,jitter[0].design.phases);
    const at=placement(shifted(defaults,r.delta)).site.center;
    r.design.contacts[0].center.forEach((v,j)=>close(v,at[j]));
  }
  const stopped=experiment(defaults,cells,mockSolvers(cells,()=> 'local'),'sweep');
  assert.deepEqual(stopped.map(r=>r.amp),[0]);
});

test('the default active study produces one post-pulse somatic event and two quiet neighbors',()=>{
  const {cell}=cells[0];
  const solvers=new Map([[cell.info.id,createActiveResponse(cell)]]);
  const [control,trial]=experiment(defaults,cells,solvers,'single');
  assert.equal(outcome(control),'quiet');
  assert.equal(outcome(trial),'target');
  assert.deepEqual(trial.cells.map(c=>c.status),['ap','quiet','quiet']);
  assert.equal(trial.cells[0].duringDrive,false);
  assert.ok(Math.abs(trial.cells[0].apCrossingMs-2.566)<.002);
});

test('time step check distinguishes a latency shift from a changed classification',async()=>{
  const {summary}=await import('../src/lib/crystal-palace/fields/selectivity-report.js');
  const a=row(1,'ap','quiet','quiet'),b=structuredClone(a);
  a.cells[0].apCrossingMs=2.5;
  b.cells[0].apCrossingMs=2;
  const report=()=>summary([quiet,a,quiet,b],'check');
  assert.match(report(),/0.500 ms/);
  b.cells[1]=response('local');
  assert.match(report(),/unresolved/);
  b.cells[1]=response('unresolved');
  assert.match(report(),/Inconclusive/);
});
