import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {analyze,parseStudy,modelScreen,illustration,exactBand,header,limits} from '../src/lib/crystal-palace/validation/command-study.js';
import {recordings} from '../src/lib/crystal-palace/validation/joint-view.js';

const fixture=name=>JSON.parse(readFileSync('public/models/cortex/validation/'+name+'.json'));
const data=fixture('optotagging');
const close=(x,y,tol=1e-9)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);

test('exact binomial intervals agree with independent SciPy beta quantiles at the supported limits',()=>{
  for(const [k,n,m,l,h] of [
    [1,13,126,.000015263913106539723,.586941788987513],
    [3,13,126,.009055508738950583,.737229621099623],
    [905,1000,32,.8722912266554675,.9319251473331485],
    [50000,100000,1,.4968960624918004,.5031039375081996],
    [99997,100000,800,.9998268729110477,.9999994192795019],
    [1,100000,800,3.12504882865398e-10,.00013012731619536667],
    [50,100,1,.39832112950330095,.601678870496699],
    [90,100,8,.7911593492508767,.9642926438483496]]){
    const b=exactBand(k,n,m);close(b[0],l);close(b[1],h);
  }
  assert.equal(exactBand(0,12)[0],0);assert.equal(exactBand(13,13)[1],1);
  assert.throws(()=>exactBand(1,0));
});

test('separate decisions for silent targets, correlated errors, faithful commands and high bystander rates',()=>{
  const calc=name=>analyze(parseStudy(illustration(name)));
  const quiet=calc('quiet'),dependent=calc('coupled'),ok=calc('independent');
  assert.ok(quiet.results.every(r=>r.delta===0));
  assert.equal(quiet.conditions[0].status,'miss');
  assert.equal(dependent.conditions[0].status,'miss');
  assert.ok(dependent.results.every(r=>r.correct.band[0]>.8&&r.c.band[1]<.05));
  assert.ok(dependent.results.every(r=>r.band[0]>.05||r.band[1]<-.05));
  assert.equal(ok.conditions[0].status,'within');
  const groups=parseStudy(illustration('independent'));
  assert.equal(analyze(groups,{...limits,off:.1}).conditions[0].status,'miss');
  assert.equal(analyze(groups,{...limits,correct:91}).conditions[0].status,'uncertain');
  assert.throws(()=>analyze(groups,{...limits,correct:NaN}));
});

test('silent conditioning, missing commands, unobserved trials and observational-only groups never qualify',()=>{
  const g=parseStudy(header+'\ns,A,1,1,0,0\ns,B,1,0,1,0\nb,none,1,0,0,0\nb,AB,1,1,1,0');
  const r=analyze(g);
  assert.equal(r.comparisons,32);
  assert.deepEqual(r.conditions.map(c=>c.status),['incomplete','incomplete']);
  assert.deepEqual(r.conditions[0].missing,['none','AB']);
  const obs=analyze(parseStudy('condition,trial,A,B,C\nz,1,1,1,0\nz,2,0,0,0'));
  assert.equal(obs.conditions[0].status,'descriptive');
  assert.equal(obs.results[0].delta,.25);
  assert.equal(obs.results[0].correct,null);
  assert.equal(analyze(parseStudy(header+'\ns,A,1,1,0,0')).results[0].status,'uncertain');
});

test('unknown markers are bounded over completions and preserve known bits',()=>{
  const calc=line=>analyze(parseStudy(header+'\na,A,1,'+line+'\na,A,2,1,0,0')).results[0];
  const q=calc('?,0,?');
  assert.equal(q.n,2);assert.equal(q.unresolved,1);
  assert.equal(q.a.rate,null);assert.equal(q.b.rate,0);
  assert.equal(q.correct.min,1);assert.equal(q.correct.max,2);
  for(const a of [0,1])for(const c of [0,1]){
    const r=calc(a+',0,'+c);
    for(const key of ['a','b','c','ab','correct']){
      assert.ok(q[key].band[0]<=r[key].band[0]&&q[key].band[1]>=r[key].band[1]);
    }
    assert.ok(q.band[0]<=r.band[0]&&q.band[1]>=r.band[1]);
  }
});

test('command parser preserves row identity, rejects invalid and unsafe values, and handles BOM and CRLF',()=>{
  const first='s,A,1,1,0,0';
  assert.equal(parseStudy('\uFEFF'+header+'\r\n'+first+'\r\n')[0].n,1);
  for(const x of [first,'<x>,B,2,1,1,1','s,AB,,1,1,1','s,11,2,1,0,0','s,A,3,1,0,2','x,A,2,1,0','s,A,2,1,?,1,0'])
    assert.throws(()=>parseStudy(header+'\n'+first+'\n'+x));
  assert.throws(()=>parseStudy(header+'\n'+Array.from({length:101},(_,i)=>i+',A,1,0,0,0').join('\n')));
});

test('pinned pulse recording has a clean holdout split, matched timestamps, three probes and binary outcomes',()=>{
  const {later,csv,report}=recordings(data);
  assert.equal(new Set(data.pulses.map(p=>p.id)).size,75);
  assert.equal(later.length,39);assert.equal(report.comparisons,126);
  assert.deepEqual(data.units.map(u=>u.id),[951131589,951141065,951132224]);
  for(const [j,v] of [1.3,1.7,2].entries()){
    const all=data.pulses.filter(p=>p.level===v);
    assert.ok(all.every((p,i)=>p.selection===(i<12)));
    const g=report.results.find(g=>g.condition===v+'-AB-post');
    assert.deepEqual([g.a.min,g.b.min,g.c.min],[13,[7,11,12][j],[7,13,13][j]]);
    assert.equal(g.delta,0);assert.equal(g.status,'descriptive');
  }
  for(const p of data.pulses)for(const [w,lo,hi] of [['pre',-10000,-2000],['post',1000,9000]]){
    assert.equal(p[w],p.spikesUs.map(line=>Number(line.some(t=>t>=lo&&t<hi))).join(''));
  }
  const replay=parseStudy(csv);assert.equal(replay.length,6);
  for(const g of replay)assert.equal(g.n,13);
  assert.throws(()=>recordings({...data,pulses:data.pulses.slice(1)}));
});

test('the original array and axon handoffs preserve outcomes and exclude soma controls from statistical inference',()=>{
  const short=fixture('array');
  const traced={schema:'palace-axon-panel/1',cells:short.specimens.map(id=>
    JSON.parse(gunzipSync(readFileSync('public/models/cortex/propagation/replay-'+id+'-20-0.005.json.gz'))))};
  for(const [source,path,n] of [[short,false,2],[traced,true,1],[traced,false,1]]){
    const g=analyze(modelScreen(source,path),limits,'model');
    assert.equal(g.results.length,4);
    assert.equal(g.results.reduce((s,g)=>s+g.correct.min,0),n);
    assert.ok(g.results.every(g=>g.band===null&&g.correct.band===null&&g.status==='descriptive'));
  }
  traced.cells[0].cases[1].direction='uncertain';
  assert.equal(modelScreen(traced,true)[1].patterns['?00'],1);
});

test('ideal planning threshold is both sufficient and necessary for a balanced error-free study',async()=>{
  const {idealRepeats,blankSchedule}=await import('../src/lib/crystal-palace/validation/command-study.js');
  const n=idealRepeats(limits);
  assert.equal(n,140);
  assert.equal(idealRepeats({...limits,off:0}),null);
  assert.equal(idealRepeats({...limits,correct:100}),null);
  const sheet=blankSchedule(n,17);
  assert.equal(sheet,blankSchedule(n,17));
  assert.notEqual(sheet,blankSchedule(n,18));
  assert.throws(()=>parseStudy(sheet));
  assert.throws(()=>blankSchedule(-1,3));
  for(const rows of [n,n-1]){
    const lines=blankSchedule(rows,17).split('\n');
    assert.equal(lines.length,4*rows+1);
    for(let j=1;j<lines.length;j+=4){
      assert.equal(new Set(lines.slice(j,j+4).map(s=>s.split(',')[1])).size,4);
    }
    const filled=lines.map((line,i)=>i?line.slice(0,-2)+({A:'1,0,0',B:'0,1,0',AB:'1,1,0',none:'0,0,0'})[line.split(',')[1]]:line);
    assert.equal(analyze(parseStudy(filled.join('\n'))).conditions[0].status,rows===n?'within':'uncertain');
  }
});
