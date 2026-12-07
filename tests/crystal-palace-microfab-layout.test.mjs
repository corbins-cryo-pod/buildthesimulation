import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRevisedPalaceLayout,inMicrofabSector} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const f=load('../public/models/crystal-palace-vr/equipment-footprints.json');
const n=load('../public/models/crystal-palace-vr/navigation.json');
const controls=load('../src/lib/crystal-palace/control-viewpoints.json');
const p=createRevisedPalaceLayout(f,n,controls);
test('all 50 cleanroom stations remain, with their IDs and physical dimensions',()=>{
  assert.equal(p.audit.sectorStations,50);assert.equal(p.audit.floorStations,31);assert.equal(p.audit.benchtopStations,19);
  assert.deepEqual(Object.keys(p.revisedFootprints.stations).sort(),Object.keys(f.stations).sort());
  for(const [id,row] of Object.entries(f.stations)){
    const moved=p.revisedFootprints.stations[id];
    assert.deepEqual([moved[2],moved[3],moved[5],moved[6]],[row[2],row[3],row[5],row[6]]);
    if(!inMicrofabSector(row))assert.deepEqual(moved,row);
    else assert.ok(p.defaultPoses[id]);
  }
});
test('one horseshoe and one clear workstation replace nineteen small benches',()=>{
  const t=p.tables.filter(t=>t.id.startsWith('microfab-'));
  assert.equal(t.length,2);assert.equal(p.audit.oldBenches,19);
  assert.ok(t[0].modules.length>=12);assert.ok(t[0].modules.some(m=>m.lamp));assert.ok(t[1].modules.every(m=>m.lamp));
  for(const [id,r] of Object.entries(p.revisedFootprints.stations)){
    if(!p.defaultPoses[id]||r[6]<.89)continue;
    const [x,z,w,d,a]=r;
    const outline=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
    assert.ok(p.supportsOutline(outline),id);
  }
  const nav=navigationFromData(n,p.sourceFootprints,p,p.revisedFootprints.stations);
  assert.notEqual(nav.floorAt(-4.37,-4.37,0),null);
});
