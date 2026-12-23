import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changes,inventoryCSV,matches,priorityOrder,probeStops,readSnapshot,snapshot,stopsCSV} from '../src/lib/crystal-palace/register/records.js';
import {workflowIndex} from '../src/lib/crystal-palace/register/workflows.mjs';

const fixture={
  id:'02-01',name:'Contact mask aligner',model:'Gen 4',priority:'P1',evidence:'A',
  visits:[],changes:[],events:[{serial:'PRIVATE-LOG'}],releases:[],benches:{},
  definition:{assembly:'phase'},original:{sha256:'a'.repeat(64)},installed:{sha256:'b'.repeat(64)},
  audit:{status:'record',record:2,fixture:3,packageValid:null,findings:['=Formula','"Quote"']},
  tracking:Object.fromEntries(['original','installed','releases','controls','workflows','record','definition','audit']
    .map(k=>[k,'e'.repeat(20)]))
};
test('old snapshots remain comparable, with new audit and station fields validated if present',()=>{
  const saved=readSnapshot(JSON.stringify(snapshot([fixture])));
  const values=saved.stations[fixture.id];
  values.definition='c'.repeat(20);values.audit='a'.repeat(20);
  assert.deepEqual(changes(fixture,saved),['audit','definition']);
  values.audit='invalid';
  assert.throws(()=>readSnapshot(JSON.stringify(saved)));
  delete values.audit;delete values.definition;
  assert.deepEqual(changes(fixture,readSnapshot(JSON.stringify(saved))),[]);
  delete values.controls;
  assert.throws(()=>readSnapshot(JSON.stringify(saved)));
});

test('review sorting, station filters and CSV distinguish primary findings and assembly types',()=>{
  const rows=['linked','record','unverified','error','standalone','fixture','record'].map((status,i)=>({
    ...fixture,id:'00-0'+i,terms:'',audit:{...fixture.audit,status,record:1+i}
  })).sort(priorityOrder);
  assert.deepEqual(rows.map(r=>r.id),['00-03','00-02','00-06','00-01','00-05','00-04','00-00']);
  assert.equal(rows.filter(r=>matches(r,{show:'audit-record'})).length,2);
  assert.ok(matches(rows[0],{show:'assembly-phase'}));
  assert.ok(!matches(rows[0],{show:'assembly-hybrid'}));
  const output=inventoryCSV([fixture]);
  assert.match(output,/Phase assembly/);
  assert.match(output,/Unavailable/);
  assert.ok(output.includes("'=Formula")&&output.includes('""Quote""'));
  assert.ok(!output.includes('PRIVATE-LOG'));
  const [header,row]=output.trim().split('\r\n');
  assert.equal(header.split('","').length,row.split('","').length);
});

test('probe export orders the reference workflow, including return visits to the same station',()=>{
  const items=[...workflowIndex()].map(([id,visits])=>({id,visits,name:'Instrument',events:fixture.events}));
  const stops=probeStops(items),reference=stops.filter(v=>v.key==='03');
  assert.deepEqual(reference.map(v=>v.stop),Array.from({length:18},(_,i)=>i+1));
  assert.equal(reference.filter(v=>v.id==='04-01').length,3);
  assert.ok(stops.every(v=>v.group==='Foundry'&&['native','fixture','record'].includes(v.kind)));
  const csv=stopsCSV(reference);
  assert.equal(csv.trim().split('\r\n').length,19);
  assert.match(csv,/Masmanidis 64D/);
  assert.match(csv,/\?route=probes&probe=03/);
  assert.ok(!csv.includes('PRIVATE-LOG'));
});
