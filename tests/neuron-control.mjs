import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plan,template,evaluate} from '../public/simulations/neuron-selectivity/control/pilot.js';
import {validate,groupScore,pass,size,timingPairs} from '../public/simulations/neuron-selectivity/control/model.js';

const dir='public/simulations/neuron-selectivity/control/';
const read=path=>readFileSync(path,'utf8');
const outcomes={none:'000',A:'100',B:'010',AB:'110'};
function fill(fn){
  return template.trim().split('\n').map((line,i)=>{
    if(!i)return line;
    const [condition,command,id]=line.split(',');
    return [condition,command,id,...fn(outcomes[command],command,Number(id))].join(',');
  }).join('\n');
}

test('One statistical implementation and links to the main investigation',()=>{
  assert.equal(read(dir+'command-study.js'),read('src/lib/crystal-palace/validation/command-study.js'));
  assert.ok(read('src/pages/simulations/neuron-selectivity/index.astro').includes('id="control"'));
  assert.ok(read('src/lib/neuron-selectivity/control.html').includes('href="#lab-joint_trials"'));
});
test('Balanced locked four-command test rejects missing, reordered assignments and unlabeled observations',()=>{
  const lines=template.trim().split('\n').slice(1);
  assert.equal(lines.length,8192);
  for(let n=0;n<lines.length;n+=4){
    assert.deepEqual(lines.slice(n,n+4).map(l=>l.split(',')[1]).sort(),Object.keys(outcomes).sort());
  }
  const valid=fill(x=>x);
  assert.equal(evaluate(valid).report.comparisons,32);
  assert.throws(()=>evaluate(template));
  assert.throws(()=>evaluate(valid.split('\n').slice(0,-1).join('\n')));
  assert.throws(()=>evaluate(valid.replace(plan.id,'different')));
  assert.throws(()=>evaluate(valid.replace(',1,',',2,')));
  assert.throws(()=>evaluate(valid+'\n'+valid.split('\n')[1]));
});
test('Pilot distinguishes accuracy, cross-talk and ambiguous evidence',()=>{
  const ok=evaluate(fill(s=>s));
  assert.equal(ok.verdict,'within');
  assert.equal(ok.contrasts.length,4);
  assert.ok(Math.abs(ok.contrasts[0].band[1]-(1-(.025/32)**(1/2048)))<1e-11);
  assert.equal(evaluate(fill(()=>'???')).verdict,'uncertain');
  assert.equal(evaluate(fill(()=>'000')).verdict,'miss');
  assert.equal(evaluate(fill(s=>s.slice(0,2)+'1')).verdict,'miss');
  let n=0;
  const spill=evaluate(fill((s,command)=>command==='A'&&++n<=245?'110':s));
  assert.equal(spill.report.conditions[0].status,'within');
  assert.equal(spill.contrasts[0].status,'miss');
  assert.equal(spill.verdict,'miss');
});
test('Largest group means all submasks including silence, not just all on',()=>{
  const rows=Array.from({length:256},(_,m)=>[m,[],[],0]);
  rows[3][1]=[999];
  assert.equal(groupScore([{rows}]).n,7);
  assert.deepEqual(groupScore([{rows}]).best,[253,254]);
  rows[0][1]=[999];
  assert.equal(groupScore([{rows}]).n,-1);
  assert.throws(()=>groupScore([{rows:rows.slice(1)}]));
});
test('Enumerated responses reproduce archived masks, SCALING_EVENTS outcomes and branch flags',()=>{
  const raw=validate(JSON.parse(read(dir+'results.json')));
  const old=JSON.parse(read('public/models/cortex/validation/culture/reach/study.json'));
  const bank=JSON.parse(read('scripts/active-culture/reach/frozen-eight.json'));
  const csv=read(dir+'trials.csv').trimEnd().split('\n').slice(1);
  let i=0,seen=0;
  for(const [index,c] of raw.cultures.entries()){
    const orig=old.cultures[index];
    assert.deepEqual(c.ids,orig.group);assert.equal(c.seed,orig.seed);
    assert.equal(c.available,10000-orig.omitted.length);
    assert.deepEqual(bank.groups[c.seed].map(r=>r.id),c.ids);
    const nominal=c.tests.filter(t=>t.gain===100);
    assert.equal(groupScore(nominal).exact,c.nominal.exact);
    for(const test of c.tests){
      const {mesh,gain,rows}=test;
      for(const [m,r] of rows.entries()){
        const [hits,extra,hidden,branches,both,weak,tx,tips]=r;
        assert.equal(tips.length,8);
        tips.forEach((tick,k)=>assert.ok((hits>>k)&1?tick>=51&&tick<=1500:tick===0));
        assert.equal(hits&~m,0);assert.equal(branches&~hits,0);assert.equal(both&~branches,0);
        assert.ok(hidden.every(v=>extra.includes(v)));
        assert.ok([...extra,...weak].every(v=>!orig.omitted.includes(v)));
        const ref=gain===100&&(mesh==='5'?orig.grid8['m'+m]:orig.masks[m]);
        if(ref){
          seen++;assert.deepEqual([size(hits),extra.length,hidden.length,size(m)-size(hits)],ref);
        }
        const list=bits=>c.ids.filter((_,j)=>bits>>j&1);
        assert.equal(csv[i++],[c.name,c.seed,mesh,gain,m,+!!ref,+pass(r,m),list(m).join(' '),list(hits).sort((x,y)=>x-y).join(' '),
          list(m&~hits).sort((x,y)=>x-y).join(' '),extra.join(' '),hidden.join(' '),list(both).join(' '),weak.join(' '),tx,tips.join(' ')].join(','));
      }
    }
    for(const spare of [false,true]){
      const scores=groupScore(c.tests,spare);
      const bad=Array.from({length:256},(_,m)=>m).filter(m=>c.tests.some(t=>!pass(t.rows[m],m,spare)));
      const all=Array.from({length:256},(_,m)=>m).filter(m=>!bad.some(b=>(b&m)===b));
      assert.deepEqual(scores.best,all.filter(m=>size(m)===Math.max(...all.map(size))));
    }
  }
  assert.equal(i,csv.length);assert.equal(i,4608);assert.equal(seen,416);
});
test('Timing comparison holds one target on and toggles a different one',()=>{
  const rows=Array.from({length:256},(_,m)=>[m,[],[],m,m,[],0,Array.from({length:8},(_,i)=>m>>i&1?170+(m&1):0)]);
  const result=timingPairs(rows);
  assert.equal(result.total,8*7*64);assert.equal(result.shifted,7*64);
  assert.equal(result.max,1);assert.equal(result.example[1],0);
});
test('Published decision planning uses the same observation count as the schedule',()=>{
  const {sizes,repetitions}=JSON.parse(read('scripts/active-culture/reach/pair-planning.json'));
  const page=read('src/lib/neuron-selectivity/control.html');
  const threshold=.90*repetitions;
  let first=null;
  for(const [n,item] of Object.entries(sizes)){
    const percent=k=>(100*k/repetitions).toFixed(k%repetitions?2:0)+'%';
    const a=item.independent_05.within,b=item.spill_12.miss;
    assert.ok(page.includes('<td>'+percent(a)+'</td><td>'+percent(b)+'</td>'));
    assert.equal(item.independent_05.miss,0);assert.equal(item.spill_12.within,0);
    if(first===null&&Math.min(a,b)>=threshold)first=Number(n);
  }
  assert.equal(plan.repeats,first);
});
