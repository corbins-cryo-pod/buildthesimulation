import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const f=read('../public/models/crystal-palace-vr/equipment-footprints.json'), n=read('../public/models/crystal-palace-vr/navigation.json'), controls=read('../src/lib/crystal-palace/control-viewpoints.json'), saved=read('../src/lib/crystal-palace/approved-furniture-layout.json');
const p=createApprovedPalaceLayout(f,n,controls,saved);
test('owner layout retains all 199 registered instruments and exactly 14 tables',()=>{assert.equal(p.audit.totalStations,199);assert.equal(p.audit.tables,14);assert.equal(p.audit.supportStands,3);assert.equal(p.tables.length,17);assert.equal(p.audit.permanentCustomTables,10);for(const r of saved.tables.filter(r=>r.kind==='device'&&r.source!=='atrium-workstation')){const q=p.revisedFootprints.stations[r.source];assert.equal(q[0],r.x);assert.equal(q[1],r.z);assert.equal(q[6],r.y);assert.equal(q[4],f.stations[r.source][4]+r.yaw);}});
test('permanent furniture includes cabinetry and articulated lamp bays',()=>{for(const t of p.tables.filter(t=>t.id.startsWith('custom:'))){assert.ok(t.modules.some(m=>m.cabinet),t.id);assert.ok(t.polygon.length>=4);assert.ok(t.collisionBoxes.length);}assert.ok(p.audit.lamps>0);assert.ok(navigationFromData(n,p.sourceFootprints,p,p.revisedFootprints.stations).spawn);});

test('culture cabinet rests on a dedicated, collision-aware steel top',()=>{
  const [x,z,w,d,yaw,,bottom]=p.revisedFootprints.stations['07-01'];
  const table=p.tables.find(t=>t.id==='support-07-01');
  assert.equal(bottom,.9);
  assert.deepEqual(table.row,[x,z,w+.025,d+.025,yaw,bottom,0]);
  assert.ok(p.extensions.includes(table.row));
  assert.ok(p.supportsOutline(table.polygon));
});
