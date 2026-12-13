import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
import {release} from '../src/lib/crystal-palace/validation/device.js';

const root='public/models/cortex/';
const evidence=name=>JSON.parse(readFileSync(root+'validation/'+name+'.json'));
const study=evidence('design');
const rows=new Map(study.rows.map(row=>[row.id,row]));
const specimens=[571654895,601927090,508378649];
const replays=specimens.map(id=>JSON.parse(gunzipSync(
  readFileSync(root+'propagation/replay-'+id+'-20-0.005.json.gz'))));
const commands=['00','10','01','11'];
const poses=[[0,0],[-5,0],[5,0],[0,-5],[0,5]];

test('the published IDs map to the released masks and fixed reference specimens',()=>{
  assert.deepEqual(study.config,DEFAULT_CONFIG);
  assert.deepEqual(study.settings,{drive:20,gap:10,range:20,dx:20,dt:.005});
  assert.equal(study.passiveStep,.02);
  assert.deepEqual(study.sources,replays.map(r=>({id:r.id,hashes:r.sources})));
  assert.deepEqual(study.anchors,[[128,170],[192,170],[256,170]]);
  assert.deepEqual(study.rejected,[]);
  let n=0;
  for(const pitch of [64,56,72])for(const opening of [36,24,48]){
    const config={...DEFAULT_CONFIG,pitchUm:pitch,openingDiameterUm:opening};
    const {sites}=release({schema:'microfabrication-1',stage:9,config});
    const areas=sites.map(site=>site.exposedAreaUm2);
    for(const x of [0,-20,20])for(const y of [0,-20,20]){
      for(const mode of ['single','outer','cross','paired']){
        const id='D'+String(++n).padStart(3,'0'),row=rows.get(id);
        assert.ok(row,id);
        assert.deepEqual([row.pitch,row.opening,row.x,row.y,row.mode,row.areas],
          [pitch,opening,x,y,mode,areas],id);
      }
    }
  }
  assert.equal(study.rows.length,n);
});

test('the nominal leader loses contrast at offsets and no finalist stays positive',()=>{
  assert.deepEqual(study.poses,poses);
  assert.equal(study.baselineId,'D001');
  assert.equal(study.bestId,'D248');
  assert.deepEqual(study.rows.filter(row=>row.margin>0).map(row=>row.id),['D200']);
  assert.deepEqual(study.finalists,['D248','D312','D320','D024','D284','D200','D096','D152','D001']);
  for(const id of study.finalists)assert.ok(rows.get(id).worst<0,id);
  // Pin the signed XY order and the displayed millivolt values separately from the solver.
  for(const [id,rank,margins] of [
    ['D001',242,[-19.358600,-25.702639,-10.871074,-24.754719,-13.622562]],
    ['D200',1,[.746731,-2.285051,2.451793,-4.905319,.312698]],
    ['D248',2,[-.974467,-3.723684,1.170792,-.245915,-3.488028]]
  ]){
    const row=rows.get(id);
    assert.equal(row.rank,rank,id);
    assert.deepEqual(row.margins.map(x=>Number(x.toFixed(6))),margins,id);
  }
});

test('gap and cell permutations reproduce both original scores and a rank reversal',()=>{
  const s=evidence('design-sensitivity');
  assert.equal(s.schema,'palace-design-sensitivity/1');
  assert.deepEqual(s.specimens,specimens);
  assert.deepEqual(s.orders,['ABC','ACB','BAC','BCA','CAB','CBA']);
  assert.deepEqual(s.gaps,[5,10,20,40]);
  assert.deepEqual([s.drive,s.dx,s.passiveStep],[study.settings.drive,study.settings.dx,study.passiveStep]);
  assert.deepEqual(s.designs.map(d=>d.id),[study.baselineId,study.bestId]);
  const nominal=s.gaps.indexOf(study.settings.gap);
  for(const d of s.designs){
    const row=rows.get(d.id);
    assert.equal(d.margins.length,s.gaps.length);
    assert.equal(d.commands.length,s.gaps.length);
    for(const m of d.margins)assert.ok(m.length===s.orders.length&&m.every(Number.isFinite));
    for(const c of d.commands)assert.ok(c.length===s.orders.length&&c.every(k=>commands.slice(1).includes(k)));
    assert.ok(Math.abs(d.margins[nominal][0]-row.margin)<1e-9);
    assert.equal(d.commands[nominal][0],row.command);
  }
  const [base,best]=s.designs.map(d=>d.margins);
  assert.ok(best[nominal][0]>base[nominal][0]&&best[nominal][1]<base[nominal][1]);
  const reference=base.flat();
  assert.equal(best.flat().filter((v,i)=>v>reference[i]).length,17);
  assert.ok(best.flat().every(v=>v<0));
});

const metrics=['tips','uncertainTips','axon','uncertainAxon','somaPeakMv'];
const pathCode={outward:'1',inward:'1',uncertain:'?',silent:'0',failed:'!'};
const somaCode={event:'1',uncertain:'?',silent:'0'};

function compareReplay(check,j,i){
  const trial=replays[i].cases[j];
  assert.equal(trial.command,commands[j]);
  assert.equal(check.soma[j][i],somaCode[trial.readings[0].status]);
  assert.equal(check.direction[j][i],trial.direction);
  assert.equal(check.somaPeakMv[j][i],Math.max(...trial.traces[0]));
  assert.equal(check.tips[j][i],trial.tips);
  assert.equal(check.uncertainTips[j][i],trial.unknownTips);
  assert.equal(check.axon[j][i],trial.arrivals.filter(t=>t!==null&&t>=0).length);
  assert.equal(check.uncertainAxon[j][i],trial.arrivals.filter(t=>t===-1).length);
}

for(const [name,id] of [['design-D001',study.baselineId],['design-best',study.bestId]]){
  test(name+' preserves all poses, failure states, off-target counts and matching propagation replays',()=>{
    const report=evidence(name);
    assert.equal(report.id,id);
    assert.deepEqual(report.specimens,specimens);
    assert.deepEqual(report.commands,commands);
    assert.deepEqual(report.checks.map(c=>c.pose),poses);
    for(const r of replays){
      assert.deepEqual(r.config,study.config);
      for(const key of ['dx','dt','drive','gap']){
        assert.equal(report[key],study.settings[key]);
        assert.equal(report[key],r[key]);
      }
    }
    for(const [p,check] of report.checks.entries()){
      for(const key of ['soma','path','outside','direction',...metrics])assert.equal(check[key].length,4,key);
      const failures=[];
      for(const [j,command] of commands.entries()){
        assert.match(check.soma[j],/^[01?!]{3}$/);
        assert.match(check.path[j],/^[01?!]{3}$/);
        for(const key of ['direction',...metrics])assert.equal(check[key][j].length,3,key);
        let outside=0;
        for(const [i,replay] of replays.entries()){
          // The unloaded trial is invariant to the layout. Only the unshifted
          // starting array also shares the E02/E03 drive with these replays.
          if(j===0||(p===0&&id===study.baselineId))compareReplay(check,j,i);
          const direction=check.direction[j][i],requested=command[i]==='1';
          assert.equal(check.path[j][i],pathCode[direction]);
          assert.equal(check.soma[j][i]==='!',direction==='failed');
          if(direction==='failed'){
            for(const key of metrics)assert.equal(check[key][j][i],null,key);
            failures.push([command,'ABC'[i]]);
            if(!requested)outside=null;
            continue;
          }
          const [tips,unknown,axon,uncertain,mv]=metrics.map(key=>check[key][j][i]);
          assert.ok(Number.isFinite(mv));
          assert.ok([tips,unknown,axon,uncertain].every(x=>Number.isInteger(x)&&x>=0));
          assert.ok(tips<=axon&&unknown<=uncertain&&tips+unknown<=replay.terminals);
          assert.ok(axon+uncertain<=replay.cases[j].arrivals.length);
          if(!requested&&outside!==null)outside+=axon+uncertain;
        }
        assert.equal(check.outside[j],outside);
      }
      assert.deepEqual(check.errors.map(e=>[e.command,e.cell]),failures);
      for(const error of check.errors)assert.match(error.reason,/voltage domain|intracellular calcium/);
    }
  });
}
