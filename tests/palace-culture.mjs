import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {population,simulate,summary} from '../public/models/cortex/validation/culture/model.js';

const cell=(x,y,q=1,z=5,angle=0)=>({x,y,q,z,angle});
const coarse={pitch:50};
const codes=run=>Array.from(run.status);

test('seeded sheets are reproducible and malformed inputs are rejected',()=>{
  const cells=population(24,777);
  assert.deepEqual(cells,population(24,777));
  assert.notDeepEqual(cells,population(24,778));
  assert.throws(()=>population(0));
  assert.throws(()=>population(50001));
  assert.throws(()=>population(24,NaN));
  for(const invalid of [{pitch:0},{w:20},{h:0},{strength:1.1},{uncertainty:-0.1},{radius:NaN},{length:-1}])
    assert.throws(()=>simulate(cells,invalid));
  for(const invalid of [{q:0},{z:-1},{x:3851},{y:NaN},{angle:Infinity}])
    assert.throws(()=>simulate([{...cells[0],...invalid}]));
  const report=summary(simulate(cells));
  assert.equal(report.n,cells.length);
  assert.equal(report.sites,26400);
  assert.equal('cells' in report,false);
  assert.equal('status' in report,false);
});

test('the reference sheet centers all 26,400 sites and uses row-major site identifiers',()=>{
  const run=simulate([cell(8.75,8.75),cell(3841.25,2091.25)]);
  assert.deepEqual([run.cols,run.rows,run.ox,run.oy],[220,120,8.75,8.75]);
  assert.deepEqual(codes(run),[3,3]);
  assert.deepEqual(Array.from(run.selected),[0,26399]);
  assert.deepEqual([run.reach,run.solo,run.robust,run.nearest],[2,2,2,2]);
});

test('the drive cap is inclusive and uncertainty can disqualify a reachable target',()=>{
  const run=simulate([cell(25,25),cell(89,25),cell(139.01,25)],coarse);
  assert.deepEqual(codes(run),[3,2,0]);
  assert.deepEqual([run.reach,run.solo,run.robust],[2,2,1]);
  assert.equal(run.selected[2],-1);
  assert.deepEqual(codes(simulate([cell(39,25)],{...coarse,uncertainty:0})),[3]);
});

test('equal thresholds block single-cell access and close rivals narrow the available margin',()=>{
  for(const [ratio,expected] of [[1,[1,1]],[1.15,[2,1]],[1.5,[3,1]]]){
    const cells=[cell(25,25),cell(25,25,ratio)];
    assert.deepEqual(codes(simulate(cells,coarse)),expected);
    assert.deepEqual(codes(simulate(cells.reverse(),coarse)),expected.slice().reverse());
  }
  // A competitor just above the nominal cap can cross it after variation.
  assert.deepEqual(codes(simulate([cell(38.2,25),cell(39.1,25)],coarse)),[2,0]);
});

test('an alternate electrode can recover a target that shares its nearest site',()=>{
  const run=simulate([cell(8.75,8.75),cell(15.25,8.75)]);
  assert.deepEqual(codes(run),[3,3]);
  assert.deepEqual(Array.from(run.selected),[0,1]);
  assert.equal(run.nearest,1);
  assert.equal(run.robust,2);
});

test('the optional area constraint changes the usable drive independently of site spacing',()=>{
  const cells=[cell(25,25),cell(85,25)],o={...coarse,w:3,h:5};
  assert.deepEqual(codes(simulate(cells,o)),[3,3]);
  assert.deepEqual(codes(simulate(cells,{...o,areaLimit:true})),[3,0]);
  assert.deepEqual(codes(simulate([cell(40,25)],{...coarse,w:8,h:10,areaLimit:true})),[0]);
});

test('passing axons can spoil selectivity without making their owners reachable at an AIS',()=>{
  const cells=[cell(86,25),cell(40,25)];
  assert.deepEqual(codes(simulate(cells,coarse)),[3,0]);
  assert.deepEqual(codes(simulate(cells,{...coarse,length:30})),[3,0]);
  assert.deepEqual(codes(simulate(cells,{...coarse,length:32})),[1,0]);
  assert.deepEqual(codes(simulate(cells,{...coarse,length:90})),[1,0]);
  assert.deepEqual(codes(simulate([cell(25,25)],{...coarse,length:90,strength:0.95})),[3]);
});

test('a single amplitude cannot serve disjoint threshold windows, and ties choose the first level',()=>{
  const run=simulate([cell(25,25),cell(25,25,3),cell(87,25)],coarse);
  assert.deepEqual(codes(run),[3,1,3]);
  assert.equal(run.nearest,2);
  assert.equal(run.common,1);
  assert.equal(run.commonNear,1);
  assert.equal(run.bestLevel,.2);
});

// Enumerate the entire sheet independently of any spatial search window. A
// cell's proximal site and its passing segment count as one competing cell.
function verifyExhaustive(cells,opts){
  const {pitch,w,h,radius,uncertainty:u,length,strength,areaLimit}=opts;
  const cols=Math.floor(3850/pitch),rows=Math.floor(2100/pitch);
  const cap=areaLimit?Math.min(1,w*h/45):1;
  const den=radius**2+25+106/12;
  const transform=v=>opts.law==='linear'?Math.sqrt(v):v;
  const run=simulate(cells,opts);
  const n=cells.length,rank=new Uint8Array(n),picked=new Uint8Array(n);
  const nearest=new Uint8Array(n),distance=new Float64Array(n).fill(Infinity);
  const nearestSite=new Uint32Array(n),stable=new Uint8Array(n);
  const all=Array.from({length:20},()=>new Set()),near=all.map(()=>new Set());
  const windows=[];
  const thresholds=new Float64Array(n),rivals=new Float64Array(n),d2=new Float64Array(n);
  for(let site=0;site<cols*rows;site++){
    const x=1925+(site%cols-(cols-1)/2)*pitch;
    const y=1050+(Math.floor(site/cols)-(rows-1)/2)*pitch;
    for(let i=0;i<n;i++){
      const c=cells[i],dx=x-c.x,dy=y-c.y;
      const offset=c.z**2+(w**2+h**2)/12;
      d2[i]=dx**2+dy**2;
      thresholds[i]=rivals[i]=c.q*transform((d2[i]+offset)/den);
      if(length>0&&strength>0){
        const a=Math.cos(c.angle),b=Math.sin(c.angle);
        const t=Math.max(0,Math.min(length,a*dx+b*dy));
        const segment=(dx-t*a)**2+(dy-t*b)**2;
        rivals[i]=Math.min(rivals[i],c.q*transform((segment+offset)/den)/strength);
      }
    }
    for(let i=0;i<n;i++){
      let rival=Infinity;
      for(let j=0;j<n;j++)if(i!==j)rival=Math.min(rival,rivals[j]);
      const t=thresholds[i];
      const cls=t>cap?0:t>=rival?1:(1+u)*t<=cap&&(1+u)*t<(1-u)*rival?3:2;
      rank[i]=Math.max(rank[i],cls);
      if(site===run.selected[i]){
        picked[i]=cls;
        assert.ok(Math.abs(run.bestT[i]-t)<1e-10);
        if(rival<=cap/(1-u))assert.ok(Math.abs(run.rivals[i]-rival)<1e-10);
      }
      if(cls===3)windows.push({site,i,low:t*(1+u),high:rival*(1-u)});
      if(d2[i]<distance[i]){
        distance[i]=d2[i];nearestSite[i]=site;
        stable[i]=t*(1+u)<=cap?1:0;
        nearest[i]=cls===3?1:0;
      }
    }
  }
  assert.deepEqual(codes(run),[...rank]);
  assert.deepEqual([...picked],[...rank]);
  for(const [key,lvl] of [['reach',1],['solo',2],['robust',3]])
    assert.equal(run[key],rank.filter(s=>s>=lvl).length,key);
  assert.equal(run.nearest,nearest.reduce((a,b)=>a+b,0));
  assert.equal(run.stableReach,stable.reduce((a,b)=>a+b,0));
  for(const {site,i,low,high} of windows)for(let j=0;j<20;j++){
    const amp=cap*(j+1)/20;
    if(low<=amp&&amp<high){
      all[j].add(i);
      if(site===nearestSite[i])near[j].add(i);
    }
  }
  assert.equal(run.common,Math.max(...all.map(s=>s.size)));
  assert.equal(run.commonNear,Math.max(...near.map(s=>s.size)));
  assert.equal(run.bestLevel,cap*(all.findIndex(s=>s.size===run.common)+1)/20);
  const sites=Array.from(run.selected).filter((_,i)=>rank[i]>=2);
  assert.equal(new Set(sites).size,sites.length);
}

test('small seeded fields agree with exhaustive competition at every possible target site',()=>{
  let seed=132587;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const pitch of [13.5,17.5,35,50]){
    const cells=Array.from({length:12},(_,i)=>{
      const x=rand()*65,y=rand()*55;
      return cell(i%3===0?3850-x:x,i%3===0?2100-y:y,0.48+1.4*rand(),2+rand()*7,2*Math.PI*rand());
    });
    verifyExhaustive(cells,{pitch,w:5,h:9,radius:14,uncertainty:0.1,length:0,strength:0.3,areaLimit:false});
    verifyExhaustive(cells,{law:'linear',pitch,w:5,h:9,radius:14,uncertainty:.15,length:100,strength:.65,areaLimit:false});
    verifyExhaustive(cells,{pitch,w:4,h:7,radius:17,uncertainty:0.2,length:47,strength:0.6,areaLimit:true});
  }
});

test('diagonal segments spanning many grid squares compete even with distant owners',()=>{
  const origin=cell(2,2,1,5,Math.PI/4),target=cell(1036,1025,1,5,-Math.PI/2);
  const active={pitch:50,w:5,h:9,radius:14,uncertainty:.1,length:1500,strength:.3,areaLimit:false};
  assert.deepEqual(codes(simulate([origin,target],{...active,strength:0})),[0,3]);
  assert.deepEqual(codes(simulate([origin,target],active)),[0,1]);
  verifyExhaustive([origin,target],active);
  verifyExhaustive([target,origin],active);
});

test('benchmark separates selection and evaluation cultures and preserves factorial contributions',()=>{
  const study=JSON.parse(readFileSync('public/models/cortex/validation/culture/study.json'));
  assert.deepEqual(study.pick,{pitch:10,w:9,h:9});
  assert.equal(study.selectionSeeds.length,8);
  assert.equal(study.evaluationSeeds.length,24);
  assert.equal(new Set([...study.selectionSeeds,...study.evaluationSeeds]).size,32);
  const {pitch,w,h}=study.training.toSorted((a,b)=>b.objective-a.objective)[0];
  assert.deepEqual({pitch,w,h},study.pick);
  for(const row of study.rows){
    assert.ok(row.robust.mean<=row.solo.mean&&row.solo.mean<=row.reach.mean);
    assert.ok(row.nearest.mean<=row.robust.mean&&row.common.mean<=row.robust.mean);
    assert.ok(row.stableReach.mean<=row.reach.mean&&row.stableReach.mean>=row.robust.mean);
    assert.ok(row.commonNear.mean<=row.nearest.mean&&row.commonNear.mean<=row.common.mean);
    assert.ok(row.completeRobust<=row.completeReach);
  }
  for(const {length,values,effects} of study.contributions){
    const row=study.rows.find(r=>r.group==='layout'&&r.pitch===pitch&&r.w===w&&r.length===length);
    assert.equal(values[15],row.robust.mean);
    assert.equal(row.completeReach,24);
    assert.equal(row.completeRobust,0);
    assert.ok(Math.abs(values[15]-values[0]-effects.reduce((a,b)=>a+b,0))<.003);
    // Independently average over every acquisition order.
    const totals=[0,0,0,0];
    function visit(mask){
      if(mask===15)return;
      for(let j=0;j<4;j++)if(!(mask&(1<<j))){
        const next=mask|(1<<j),remaining=4-mask.toString(2).split('1').length;
        totals[j]+=(values[next]-values[mask])*[1,1,2,6][remaining]/24;
        visit(next);
      }
    }
    visit(0);
    effects.forEach((n,i)=>assert.ok(Math.abs(n-totals[i])<.001));
  }
});

test('the projected grid reproduces the reference seed and never assigns a site to two isolated targets',()=>{
  const cells=population();
  const run=simulate(cells,{pitch:10,w:9,h:9,length:300});
  assert.deepEqual([run.reach,run.solo,run.robust,run.nearest,run.common,run.commonNear],[10000,9597,8875,8313,6353,5871]);
  assert.equal(new Set(run.selected.filter((_,i)=>run.status[i]===3)).size,run.robust);
  const alt=simulate(cells,{pitch:10,w:9,h:9,length:300,law:'linear'});
  assert.notEqual(run.robust,alt.robust);
});

test('published geometry and alternative assumptions remain separate from the projected design',()=>{
  const {rows}=JSON.parse(readFileSync('public/models/cortex/validation/culture/study.json'));
  assert.equal(rows.length,83);
  const find=(group,pitch,w,length=300)=>rows.find(r=>r.group===group&&r.pitch===pitch&&r.w===w&&r.length===length);
  const first=find('layout',17.5,5);
  assert.deepEqual([first.sites,first.completeReach,first.robust.mean],[26400,0,4928.833]);
  assert.equal(find('layout',13.5,3).sites,44175);
  assert.equal(find('layout',13.5,3).completeReach,17);
  assert.equal(find('layout',10,9,0).robust.mean,9567.25);
  assert.equal(find('layout',10,9).robust.mean,8866.417);
  assert.equal(find('distance',10,9).robust.mean,8536.958);
  for(const r of rows)assert.equal(r.law,r.group==='distance'?'linear':'squared');
  for(const group of ['layout','distance']){
    const best=rows.filter(r=>r.group===group&&r.length===300).sort((a,b)=>b.robust.mean-a.robust.mean)[0];
    assert.equal(best.pitch,10);
    assert.equal(best.w,group==='layout'?9:3);
  }
  assert.deepEqual(rows.filter(r=>r.group==='susceptibility'&&r.pitch===10).map(r=>r.robust.mean),[9547,5729.667]);
});
