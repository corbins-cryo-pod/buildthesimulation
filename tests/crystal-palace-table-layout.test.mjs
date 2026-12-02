import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTableLayout} from '../src/lib/crystal-palace/table-layout.js';
import {cupFootprint,cupId,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
const load = path => JSON.parse(readFileSync(new URL(path,import.meta.url)));
const base='../public/models/crystal-palace-vr/';
const footprints=load(base+'equipment-footprints.json'), nav=load(base+'navigation.json');
footprints.stations[cupId]=cupFootprint;
const stops=[...load('../src/lib/crystal-palace/control-viewpoints.json'),cupView];
const layout=createTableLayout(footprints,nav,stops);

function locationInBox(x,z,[cx,cz,w,d,yaw]){
  const dx=x-cx,dz=z-cz, u=dx*Math.cos(yaw)-dz*Math.sin(yaw),v=dx*Math.sin(yaw)+dz*Math.cos(yaw);
  return Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d));
}

test('every authored table and supported instrument remains on its original row',()=>{
  const modules=layout.tables.flatMap(t=>t.modules);
  assert.equal(new Set(modules.map(m=>m.index)).size,footprints.benches.length);
  assert.equal(modules.length,footprints.benches.length);
  assert.equal(new Set(modules.map(m=>m.stationId)).size,modules.length);
  for(const m of modules){
    const [x,z,w,d,yaw,h]=footprints.benches[m.index];
    assert.deepEqual([m.x,m.z,m.width,m.depth,m.yaw],[x,z,2*w,2*d,yaw]);
    const station=footprints.stations[m.stationId];
    assert.ok(Math.abs(station[6]-h)<.015);
    const corners=[];
    for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      corners.push([x+w*sx*Math.cos(yaw)+d*sz*Math.sin(yaw),z-w*sx*Math.sin(yaw)+d*sz*Math.cos(yaw)]);
    }
    assert.ok(layout.supportsOutline(corners),'complete source footprint '+m.id);
  }
});

test('new worktops form continuous arcs with usable wide work bays, beside clear approaches',()=>{
  assert.ok(layout.tables.some(t=>t.modules.length>=5));
  assert.ok(layout.tables.some(t=>{
    const radii=t.polygon.map(p=>Math.hypot(...p));
    return t.modules.length>=2 && Math.max(...radii)-Math.min(...radii)>=1.5;
  }));
  assert.ok(layout.tables.some(t=>t.accessory));
  const stations=Object.values(footprints.stations);
  for(const t of layout.tables){
    if(t.accessory) assert.ok(stations.every(s=>locationInBox(t.accessory.x,t.accessory.z,s)>.54));
  }
  for(const box of layout.extensions){
    assert.equal(box[5],.9);
    for(const p of [...stops,...nav.landmarks].filter(p=>!p.y)){
      assert.ok(locationInBox(p.x,p.z,box)>=.28);
    }
  }
  assert.equal(layout.supportsOutline([[0,0],[.1,0],[.1,.1],[0,.1]]),false);
});
