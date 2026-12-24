import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {GET} from '../src/pages/simulations/equipment/model-index.json.js';
import {extendHistory} from '../src/lib/crystal-palace/register/catalogue.mjs';
import {activity,changes,inventoryCSV,matches,readSnapshot,routeCount,searchTerms,snapshot} from '../src/lib/crystal-palace/register/records.js';

const data=await (await GET()).json(),items=data.items;
const unit=id=>items.find(r=>r.id===id);
const history=JSON.parse(readFileSync('src/data/equipment-model-history.json','utf8'));
const stops=items.flatMap(r=>r.visits);
test('every station has independently loadable simulator and installed geometry',()=>{
  assert.equal(items.length,199);
  assert.equal(new Set(items.map(i=>i.id)).size,199);
  for(const r of items){
    assert.equal(r.simulator,'/simulations/equipment/'+r.id+'/simulator/');
    assert.ok(r.releases.some(s=>s.type==='preview'));
    assert.ok(r.installed.path.endsWith('/'+r.id+'.glb.gz'));
    const versions=new Set();
    for(const a of [r.original,r.installed]){
      assert.ok(a.path.startsWith('public/'));
      assert.ok(a.bytes>0&&a.meshes>0&&a.nodes>0,r.id);
      assert.match(a.sha256,/^[a-f0-9]{64}$/);
      assert.equal(a.blob,a.history.at(-1).blob);
      for(const h of a.history){
        assert.match(h.blob,/^[a-f0-9]{40}$/);
        versions.add(h.blob);
      }
    }
    assert.equal(r.versions,versions.size);
  }
  assert.equal(unit('04-01').original.path,'public/equipment-assets/04-01/instrument.gltf');
  assert.match(unit('10-13').original.path,/neuropixels-shank\.glb$/);
  assert.equal(Object.values(history.assets).filter(a=>a.original.length>1).length,5);
  assert.equal(Object.values(history.assets).filter(a=>a.installed.length>1).length,5);
});
test('revision discovery ignores other assets, preserves history and allows returning to prior content',()=>{
  const ledger=structuredClone(history),item=ledger.assets['02-01'];
  const next='a'.repeat(40),first=item.original[0].blob;
  const result=extendHistory(ledger,()=>[
    '@'+next+' 2026-12-22 Change geometry',
    ':100644 100644 '+first+' '+next+' M\t'+item.path,
    ':100644 100644 '+first+' '+next+' M\tpublic/equipment/readme.md',
    '@'+first+' 2026-12-23 Restore previous file',
    ':100644 100644 '+next+' '+first+' M\t'+item.path
  ].join('\n'));
  assert.ok(result);
  assert.deepEqual(item.original.map(e=>e.blob),[first,next,first]);
  assert.equal(item.installed.length,1);
  assert.equal(extendHistory(ledger,()=>{throw Error('shallow checkout');}),false);
});
test('original receivers, fixtures, reviews and camera links are independently attributed',()=>{
  assert.equal(new Set(stops.filter(v=>v.kind==='phase').map(v=>v.key)).size,22);
  const probes=stops.filter(v=>v.group==='Foundry');
  assert.equal(new Set(probes.map(v=>v.key)).size,29);
  assert.deepEqual(['native','fixture','record'].map(k=>probes.filter(v=>v.kind===k).length),[120,111,115]);
  assert.equal(new Set(probes.map(v=>v.key+'/'+v.stop)).size,346);
  for(const s of stops){
    assert.ok(s.title&&s.task&&s.stop>=1&&s.stop<=s.total);
    if(s.group==='Foundry')assert.ok(s.href.endsWith('route=probes&probe='+s.key));
    else assert.ok(s.href.endsWith('route='+s.key+'&stop='+s.stop));
  }
  const aligner=unit('02-01');
  assert.ok(aligner.program.some(([phase,key])=>phase==='load'&&key==='mask'));
  assert.equal(aligner.visits.find(v=>v.key==='03').kind,'native');
  const wire=unit('08-02').visits.find(v=>v.key==='03');
  assert.equal(wire.kind,'native');assert.match(wire.mount,/K&S dry XY workholder/);
  assert.equal(unit('08-10').visits.find(v=>v.key==='03').mount,'Phase III fixture');
  assert.ok(routeCount(aligner)<aligner.visits.length);
});
test('snapshots detect per-station changes separately, without lab data',()=>{
  const raw=JSON.stringify(snapshot(items)),b=readSnapshot(raw),r=unit('02-01');
  assert.ok(!raw.includes('events')&&!raw.includes('serial'));
  assert.deepEqual(changes(r,b),[]);
  b.stations[r.id].controls='b'.repeat(20);
  b.stations[r.id].workflows='e'.repeat(20);
  assert.deepEqual(changes(r,b),['controls','workflows']);
  assert.equal(items.filter(i=>changes(i,b).length).length,1);
  assert.throws(()=>readSnapshot('{"stations":[]}'));
  b.stations[r.id].controls='invalid';
  assert.throws(()=>readSnapshot(JSON.stringify(b)));
});
test('search and export preserve route-specific roles and filters',()=>{
  const r=unit('02-01'),row={...r,terms:searchTerms(r),events:[],changes:[]};
  assert.ok(matches(row,{q:'süss 02-01',route:'03',show:'native'}));
  assert.ok(!matches(row,{q:'02-01',route:'03',show:'record'}));
  assert.ok(matches(row,{q:'masmanidis'}));
  assert.ok(!matches(row,{q:'05-07'}));
  assert.ok(!matches(row,{show:'activity'}));
  const csv=inventoryCSV([{...row,name:'=1+"xyz"'}]);
  assert.ok(csv.includes("'=1+")&&csv.includes('""xyz""'));
  assert.equal(csv.trim().split('\r\n').length,2);
});
test('activity reads only retained, attributable events and leaves lab saves untouched',()=>{
  const order={version:1,key:'03',serial:'CP-X',history:[{serial:'CP-X',id:'02-01',title:'Align windows',
    instrument:{station:'02-01',kind:'native',seated:true,exercise:'Original receiver',
      actions:[{phase:'lock',caption:'Vacuum',input:'hand'}]}}]};
  const values={'palace.probe.1.03':JSON.stringify(order),'palace.probe.1.02':'{',
    'palace.foundry.1':JSON.stringify({history:[{kind:'interface',id:'10-11',op:'control',serial:'CP-X'}]}),
    'palace.bench.v1.01-01':JSON.stringify({events:[[1,'part',0],[2,'release',0,true]]})};
  const log=activity(items,{getItem:key=>values[key]});
  assert.equal(log.invalid,1);
  assert.equal(log.indexed.get('02-01')[0].lines[0],'lock · Vacuum · hand');
  assert.equal(log.indexed.get('10-11')[0].serial,'CP-X');
  assert.equal(log.indexed.get('01-01')[0].count,1);
  assert.equal(activity(items,null).unavailable,true);
});

test('search includes controls registered by the working geometry and preserves shared stations',()=>{
  const phaseUnits=items.filter(r=>Object.keys(r.benches).length>0);
  assert.equal(phaseUnits.length,154);
  const assemblies=phaseUnits.flatMap(r=>Object.values(r.benches));
  assert.equal(assemblies.length,160);
  for(const targets of assemblies){
    assert.ok(targets.length>0);
    assert.ok(targets.every(([type,label])=>label&&['item','control','screen','slot'].includes(type)));
  }
  const r=unit('02-01');
  assert.ok(matches({...r,terms:searchTerms(r)},{q:'register x',route:'Phase II'}));
  assert.ok(r.benches['Phase II'].some(([kind,label,key])=>kind==='control'&&key==='dx:02-01'));
  assert.deepEqual(Object.keys(unit('03-03').benches).sort(),['Phase I','Phase II']);
  const bench=JSON.stringify({history:[{kind:'action',control:'revision',seq:10}]});
  const log=activity(items,{getItem:key=>key==='palace.foundry.1'?bench:null});
  assert.equal(log.indexed.get('01-01').length,1);
});

test('Phase IX filter shows only the five upgraded instruments and exposes handling limits',()=>{
  const subset=items.filter(r=>matches({...r,terms:searchTerms(r)},{show:'phase-ix'}));
  assert.deepEqual(subset.map(r=>r.id),['03-01','03-08','03-12','04-06','05-07']);
  const visits=subset.flatMap(r=>r.visits.filter(v=>v.group==='Foundry'));
  assert.equal(visits.filter(v=>v.receiver).length,48);
  assert.equal(visits.filter(v=>v.restricted).length,18);
  assert.ok(visits.every(v=>v.kind==='record'?!v.receiver&&!v.restricted:v.kind==='native'?!!v.receiver:v.restricted));
});
