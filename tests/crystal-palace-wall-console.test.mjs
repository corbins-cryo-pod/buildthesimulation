import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Vector3} from 'three';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';

const base = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const data = async name => JSON.parse(await readFile(new URL(name, base), 'utf8'));
const layout = await data('navigation.json');
const footprints = await data('equipment-footprints.json');

test('the south entrance and console approach remain accessible at standing and seated ray heights', () => {
  const nav = navigationFromData(layout, footprints);
  const stop = nav.landmarks.find(p => p.id === 'control-center');
  assert.ok(stop);
  for (const z of [13.55,14,14.6,15.2,15.8,16.4]) assert.equal(nav.floorAt(0,z,0),0);
  for (const y of [1.1,1.65]) {
    const eye = new Vector3(stop.x,y,stop.z);
    for (const x of [.95,1.95]) for (const h of [1.01,1.85]) {
      const aim = new Vector3(x,h,14.82).sub(eye);
      const distance = aim.length();
      assert.ok(distance < 2.6);
      assert.equal(nav.blocksWallControl(eye, aim.normalize(), distance),false);
    }
  }
  const equipment = footprints.stations['13-03'];
  const blockedEye = new Vector3(equipment[0],1.5,equipment[1]);
  const aim = new Vector3(1.45,1.43,14.82).sub(blockedEye);
  const distance = aim.length();
  assert.ok(nav.blocksWallControl(blockedEye,aim.normalize(),distance));
});
