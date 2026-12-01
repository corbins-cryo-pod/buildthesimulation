import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { navigationFromData } from '../src/lib/crystal-palace/palace-navigation.js';

const assets = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const [layout, stations] = await Promise.all(['navigation.json', 'obstacles.json'].map(async file =>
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
