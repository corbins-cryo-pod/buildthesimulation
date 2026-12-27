import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {atlas} from '../src/lib/cell-atlas/catalog.mjs';
import {measure,parseSwc,sholl} from '../src/lib/cell-atlas/geometry.mjs';
import {examples,search,csv} from '../src/lib/cell-atlas/search.mjs';
import {modelRegistry} from '../src/lib/cortex/model-registry.js';

test('SWC units, out-of-order parents, forks, missing somas, and disconnected paths',()=>{
  const tree=parseSwc([
    '# 3-4-5 trunk, two extensions and a detached segment',
    '2 3 3 4 0 1 1','1 1 0 0 0 2 -1','3 3 3 7 0 1 2',
    '4 4 3 4 4 1 2','6 2 30 0 0 1 5','5 2 29 0 0 1 -1'
  ].join('\n'));
  const m=measure(tree);
  assert.equal(m.branches,1);
  assert.equal(m.tips,3);
  assert.equal(m.roots,2);
  assert.equal(m.length,13);
  assert.deepEqual(m.size,[30,7,4]);
  assert.deepEqual(m.soma,[0,0,0]);
  assert.equal(measure(parseSwc('1 2 1 0 0 1 -1\n2 2 2 0 0 1 1')).sholl,undefined);
  assert.throws(()=>parseSwc('1 3 2 3 4 1 4'),/parent/);
  assert.throws(()=>parseSwc('1 3 2 3 4 1 1'),/Cyclic/);
  assert.throws(()=>parseSwc('1 3 2 nan 4 1 -1'),/Malformed/);
});
test('Sholl counts both crossings of a chord and excludes soma contours',()=>{
  const points=[[-32,0,0],[32,0,0]];
  const profile=sholl([{points,role:3},{points,role:1}],[0,0,0]);
  assert.equal(profile.step,1);
  assert.deepEqual(profile.bins,Array(32).fill(2));
  const radial=sholl([{points:[[0,0,0],[16,0,0],[32,0,0]],role:2}],[0,0,0]);
  assert.deepEqual(radial.bins,Array(32).fill(1));
});
test('unique catalog, stable sources, local assets and matching electrical launches',()=>{
  const {records,geometry}=atlas();
  assert.equal(records.length,904);
  assert.equal(geometry.size,records.length);
  for(const k of ['id','accession','key'])assert.equal(new Set(records.map(r=>r[k])).size,records.length);
  assert.equal(new Set(records.map(r=>r.type)).size,126);
  const launches=records.filter(r=>r.launch);
  assert.deepEqual(launches.map(r=>r.id).sort(),modelRegistry.map(r=>r.id).sort());
  for(const r of records) {
    assert.ok(r.species&&r.region&&r.type&&r.dataset&&r.domain,r.id);
    assert.equal(!!r.launch,r.kind==='Electrical model');
    if (r.launch) assert.equal(new URL(r.launch,'https://buildthesimulation.com').searchParams.get('cell'),r.id);
    assert.match(r.source,/^https:\/\//);
    for(const path of [r.asset,r.derived].filter(Boolean)){
      if(path.startsWith('/'))assert.ok(existsSync('public'+path),path);
      else assert.equal(new URL(path).protocol,'https:');
    }
    if(r.id.startsWith('NMO_'))assert.ok(r.dois?.length||r.pmids?.length,r.id);
    if(r.physiology) {
      assert.ok(r.recording&&r.specimen);
      assert.equal(r.physiology.length,3);
      assert.ok(r.physiology.every(Number.isFinite));
    }
  }
  assert.equal(records.filter(r=>r.recording).length,668);
  assert.equal(records.filter(r=>r.dataset==='Allen · Finger Atlas'&&/frontal/i.test(r.area)).length,3);
  assert.equal(new Set(records.map(r=>r.species)).size,16);
  assert.ok(records.every(r=>!r.id.startsWith('worm-')&&!/elegans/i.test(r.species)&&r.dataset!=='OpenWorm c302'));
  assert.equal(records.filter(r=>r.kind==='EM skeleton').length,54);
  assert.equal(records.filter(r=>r.planar).length,7);
});
test('all packed drawings decode, match their content IDs and retain physical measurements',()=>{
  const {records,geometry}=atlas();
  for(const r of records) {
    assert.ok(r.size.every(x=>Number.isFinite(x)&&x>=0)&&Math.max(...r.size)>0,r.id);
    assert.ok(Number.isFinite(r.length)&&r.length>0,r.id);
    const data=geometry.get(r.key);
    assert.equal(createHash('sha256').update(data).digest('hex').slice(0,20),r.key);
    let i=0;
    while(i<data.length) {
      const role=data.readUInt16LE(i),count=data.readUInt16LE(i+2);
      assert.ok(role<=4&&count>=2,r.id);
      i+=4+count*6;
    }
    assert.ok(i>0&&i===data.length,r.id);
    if(r.sholl){
      assert.ok(r.soma&&r.nodes&&r.sholl.step>0);
      assert.equal(r.sholl.bins.length,32);
      assert.ok(r.sholl.bins.every(v=>Number.isInteger(v)&&v>=0));
    }
  }
  assert.equal(records.filter(r=>r.sholl).length,826);
});
test('presets, combined filters, sorting and CSV preserve specimen IDs and units',()=>{
  const {records}=atlas();
  for(const [,ids] of examples) {
    assert.ok(ids.length>=2&&ids.length<=4);
    for(const id of ids)assert.ok(records.some(r=>r.id===id),id);
  }
  assert.equal(search(records,{q:'PURKINJE'}).length,3);
  assert.equal(search(records,{q:'NMO_10069'})[0].id,'NMO_10069');
  const retina=search(records,{region:'Retina',species:'Human',sort:'length'});
  assert.equal(retina.length,84);
  assert.equal(retina.filter(r=>!r.sholl).length,2);
  assert.ok(retina.every((r,i)=>!i||retina[i-1].length>=r.length));
  const lines=csv(retina).split('\r\n');
  assert.equal(lines.length,85);
  assert.match(lines[0],/x_um,y_um,z_um,length_um/);
  assert.ok(lines[1].includes(retina[0].id));
});
