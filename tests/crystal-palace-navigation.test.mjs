import test from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4 } from 'three';
import { readFile } from 'node:fs/promises';
import { navigationFromData } from '../src/lib/crystal-palace/palace-navigation.js';

const assets = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const [layout, stations] = await Promise.all(['navigation.json', 'equipment-footprints.json'].map(async file =>
  JSON.parse(await readFile(new URL(file, assets), 'utf8'))
));
const nav = navigationFromData(layout, stations);

test('every named destination can accept the visitor at its authored floor height', () => {
  assert.equal(nav.landmarks.length, layout.landmarks.length);
  for (const pose of nav.landmarks) {
    assert.equal(nav.floorAt(pose.x, pose.z, pose.y), pose.y, pose.label);
  }
  assert.equal(nav.spawn.id, 'hall');
});

test('the balcony rail stops movement over the edge without excluding the floor below', () => {
  const balcony = nav.landmarks.find(p => p.id === 'gallery');
  assert.ok(balcony);
  const end = nav.move(balcony, 0, -6);
  assert.ok(end.z > layout.balconyInner);
  assert.equal(end.y, layout.balconyY);
  assert.equal(nav.floorAt(0, 0, layout.balconyY), null);
  assert.equal(nav.floorAt(0, 0, layout.groundY), layout.groundY);
});

test('all 199 instruments have individual footprints and fitted worktops stay fixed', () => {
  assert.equal(Object.keys(stations.stations).length, 199);
  assert.equal(stations.benches.length, 122);
  assert.equal(stations.doorways.length, 8); // Two atrium entrances and three per radial return.
  const hall = navigationFromData(layout, stations);
  const home = stations.stations['01-01'];
  assert.equal(hall.floorAt(home[0], home[1]), null);
  hall.setStationPose('01-01', null, new Matrix4(), 'begin');
  assert.equal(hall.floorAt(home[0], home[1]), 0);
  hall.setStationPose('01-01', null, new Matrix4(), 'cancel');
  assert.equal(hall.floorAt(home[0], home[1]), null);

  const seated = stations.stations['05-01'];
  hall.setStationPose('05-01', null, new Matrix4(), 'begin');
  assert.equal(hall.floorAt(seated[0], seated[1]), null, 'bench still occupies its footprint');
});

test('a released station occupies its new floor position and clears its original location', () => {
  const sample = navigationFromData({...layout, walls: [], roofPanels: []}, {
    benches: [[2,0,1,1,0,.9,0]],
    stations: {mobile:[-2,0,.2,.1,0,.5,0], other:[4,1,.2,.2,0,.5,0]},
  });
  const point={x:1,y:0,z:-2};
  sample.setStationPose('mobile', null, new Matrix4(), 'begin');
  const offered=new Matrix4().makeTranslation(4,.2,0);
  const pose=sample.constrainStationPlacement('mobile', null, offered, point);
  assert.equal(pose.elements[13],.9, 'snaps onto worktop');
  assert.equal(offered.elements[13],.2, 'leaves hand pose intact');
  sample.setStationPose('mobile', null, pose, 'release');
  assert.equal(sample.floorAt(-2,0),0);

  sample.setStationPose('mobile', null, pose, 'begin');
  const moved=sample.constrainStationPlacement('mobile', null, new Matrix4().makeTranslation(1,.5,2),point);
  assert.equal(moved.elements[13],0);
  sample.setStationPose('mobile', null, moved, 'release');
  assert.equal(sample.floorAt(-1,2),null);
  assert.equal(sample.floorAt(2,0),null, 'worktop remains');
  assert.equal(sample.constrainStationPlacement('mobile',null,new Matrix4().makeTranslation(6,0,1),point),false, 'another instrument blocks release');
  assert.equal(sample.constrainStationPlacement('mobile',null,new Matrix4().makeTranslation(3,0,-2),point),false, 'cannot drop into visitor');
  sample.setStationPose('mobile', null, null, 'reset');
  assert.equal(sample.floorAt(-1,2),0);
  assert.equal(sample.floorAt(-2,0),null);
});

test('grab rays respect glazing, open gaps, the cleanroom ceiling, and the gallery deck', () => {
  const barrier = navigationFromData({...layout, walls:[[1,0,1,2,3.9,.012]],
    roofY:4, roofPanels:[[[0,4,0],[2,4,0],[2,4,2],[0,4,2]]]}, []);
  const east={x:1,y:0,z:0}, down={x:0,y:-1,z:0};
  assert.equal(barrier.blocksGrab({x:0,y:1.6,z:1},east,2),true);
  assert.equal(barrier.blocksGrab({x:0,y:1.6,z:-1},east,2),false);
  assert.equal(barrier.blocksGrab({x:0,y:1.6,z:1},east,.8),false);
  assert.equal(barrier.blocksGrab({x:.7,y:5,z:1},down,2),true);
  assert.equal(barrier.blocksGrab({x:0,y:12,z:12},down,4),true);
  assert.equal(barrier.blocksGrab({x:0,y:12,z:0},down,4),false);
});

test('each instrument fits an unobstructed nearby release pose and can be put back at home', () => {
  const hall = navigationFromData(layout, stations);
  for (const id of Object.keys(stations.stations)) {
    hall.setStationPose(id, null, new Matrix4(), 'begin');
    assert.ok(hall.constrainStationPlacement(id,null,new Matrix4(),null), id + ' home');
    let nearby = false;
    for (const distance of [.5,1,1.5,2,3]) {
      for (let step=0;step<24;step++) {
        const yaw = step * Math.PI/12;
        const proposed = new Matrix4().makeTranslation(distance*Math.cos(yaw),1,distance*Math.sin(yaw));
        if (hall.constrainStationPlacement(id,null,proposed,null)) { nearby = true; break; }
      }
      if (nearby) break;
    }
    assert.ok(nearby,id + ' within 3 metres');
    hall.setStationPose(id, null, null, 'reset');
  }
});

test('the elevated vault blocks rays above the old flat ceiling and leaves the atrium open', () => {
  const hall = navigationFromData(layout, {stations:{}, benches:[], doorways:[]});
  const radial = (radius, y) => ({x:-radius / Math.SQRT2, y, z:-radius / Math.SQRT2});
  const down = {x:0,y:-1,z:0};
  assert.equal(hall.blocksGrab(radial(7.88,5.45),down,.65),true);
  assert.equal(hall.blocksGrab(radial(7.88,4.75),down,.50),false);
  assert.equal(hall.blocksGrab(radial(2,5.45),down,2),false);
  for (const id of ['atrium-vault','atrium-entry']) assert.ok(hall.landmarks.some(p=>p.id===id));
});
