import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {atlasMount,atlasView,makeAtlasFixture,pickAtlasFixture} from '../src/lib/crystal-palace/neural-atlas-fixture.js';
import {createTableLayout} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {cupId,cupFootprint,cupView} from '../src/lib/crystal-palace/coffee-cup.js';
import {looseFootprints,handlingView} from '../src/lib/crystal-palace/palace-loose-items.js';

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const base='../public/models/crystal-palace-vr/';
const footprints=json(base+'equipment-footprints.json'),layout=json(base+'navigation.json');
Object.assign(footprints.stations,{[cupId]:cupFootprint},looseFootprints);
const stops=[...json('../src/lib/crystal-palace/control-viewpoints.json'),cupView,handlingView];
const benches=createTableLayout(footprints,layout,stops),nav=navigationFromData(layout,footprints,benches);
const fixture=makeAtlasFixture();fixture.updateMatrixWorld(true);
const from=new Vector3(atlasView.x,1.62,atlasView.z);
function aimAt(p,origin=from){return new Raycaster(origin,p.clone().sub(origin).normalize(),.001,18);}

test('surveyed atlas fixture rests entirely inside one existing worktop and leaves equipment untouched',()=>{
  const {x,y,z,width,depth,yaw}=atlasMount;
  assert.equal(y,.9);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
    x+Math.cos(yaw)*a*width/2+Math.sin(yaw)*b*depth/2,
    z-Math.sin(yaw)*a*width/2+Math.cos(yaw)*b*depth/2
  ]);
  assert.ok(benches.supportsOutline(corners));
  assert.equal(nav.floorAt(atlasView.x,atlasView.z,0),0);
  const radius=Math.hypot(width/2,depth/2);
  for(const [id,[cx,cz,w,d,rot]] of Object.entries(footprints.stations)){
    const dx=x-cx,dz=z-cz,u=dx*Math.cos(rot)-dz*Math.sin(rot),v=dx*Math.sin(rot)+dz*Math.cos(rot);
    assert.ok(Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d))>radius,'clear of '+id);
  }
  assert.ok(benches.tables.some(t=>t.id==='table-101' && t.polygon.length>4));
  assert.equal(fixture.userData.equipmentId,undefined);
});

test('desktop inspection viewpoint hits the actual atlas face, and rays independently identify all three physical samples',()=>{
  const yaw=atlasView.yaw,pitch=atlasView.pitch;
  const look=new Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  assert.ok(pickAtlasFixture(fixture,new Raycaster(from,look,.001,18),nav.blocksWallControl));
  for(const design of ['cuff','intrafascicular','microchannel']){
    const puck=fixture.getObjectByName('Inspect '+design);
    const p=puck.localToWorld(new Vector3(0,.029,.02));
    const screen=pickAtlasFixture(fixture,aimAt(p),nav.blocksWallControl);
    assert.equal(screen?.design,design,'desktop '+design);
    const controller=new Vector3(atlasView.x+.07,1.28,atlasView.z-.02);
    const xr=pickAtlasFixture(fixture,aimAt(p,controller),nav.blocksWallControl);
    assert.equal(xr?.design,design,'controller '+design);
    assert.ok(xr.distance<1.5);
    assert.equal(pickAtlasFixture(fixture,aimAt(p),()=>true),null);
    assert.equal(pickAtlasFixture(fixture,aimAt(p,new Vector3(0,8,0))),null);
  }
});
