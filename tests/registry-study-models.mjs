import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {getPlateRecord, dedicatedPoster} from '../src/lib/registry-plate/records.js';
import {studies} from '../src/lib/registry-plate/study-records.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';

test('every published device has an indexed viewer and a local preview',()=>{
  const ids=new Set();
  for (const file of readdirSync('src/content/designs').filter(f=>f.endsWith('.md'))) {
    const meta=readFileSync('src/content/designs/'+file,'utf8').split('---')[1];
    if (/^draft:\s*true/m.test(meta))continue;
    const id=meta.match(/^device_id:\s*["']?([^"'\s]+)/m)?.[1];
    assert.ok(id && !ids.has(id),file);
    ids.add(id);
    const r=getPlateRecord(id);
    assert.ok(r?.scope && r.sources.length && (r.parts?.length || r.poster),file);
    assert.ok(existsSync('public'+dedicatedPoster(id)),file);
  }
  const numbers=new Set();
  for(const [id,r] of Object.entries(studies)){
    assert.ok(ids.has(id) && !numbers.has(r.study),id);
    numbers.add(r.study);
    assert.ok(r.documented && r.assumptions && r.sources.every(s=>s.label && s.url.startsWith('https://')),id);
    if (r.unscaled) assert.match(r.scope,/unscaled/);
    if (r.external) assert.match(r.documented,/no implant/i);
  }
});

async function verify(n,check){
  const [id]=Object.entries(studies).find(([,r])=>r.study===n);
  const g=await loadPlateGeometry(getPlateRecord(id));
  try{check(Object.fromEntries(g.parts.map(p=>[p.id,p])))}finally{g.dispose()}
}
const size=part=>part.bounds.getSize(new Vector3()).toArray();
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`);

test('study geometry separates physical surfaces from drive and recording channel counts',async()=>{
  await verify(225,p=>{assert.equal(p.contacts.count,64);near(size(p.contacts)[0],21.9)});
  await verify(226,p=>{assert.equal(p.sensor.count,12);assert.equal(p.reference.count,12);near(p.reference.bounds.min.y-p.sensor.bounds.min.y,5)});
  await verify(229,p=>{assert.equal(p.contacts.count,32);assert.equal(p.led.count,16)});
  await verify(230,p=>{near(size(p.case)[0],48);near(size(p.case)[2],7.6)});
  await verify(245,p=>assert.equal(p.contacts.count,8));
  await verify(252,p=>{assert.equal(p.contacts.count,28);assert.equal(p.bands.count,2)});
  await verify(254,p=>{assert.equal(p.first.count,1);assert.equal(p.second.count,1);near(size(p.case)[2],9)});
  await verify(259,p=>{assert.equal(p.pickups.count,2);near(size(p.contacts)[1],2);near(size(p.film)[1],20)});
  await verify(262,p=>assert.equal(p.contacts.count,60));
  await verify(265,p=>{assert.equal(p.contacts.count,14);near(size(p.contacts)[0],36.05);near(p.contacts.bounds.max.z,5);near(p.contacts.bounds.min.z,3.3)});
  await verify(272,p=>{assert.equal(p.contacts.count,16);assert.equal(p.aux.count,2);assert.equal(p.shank.count,18)});
  await verify(273,p=>{assert.equal(p.contacts.count,65);assert.equal(p.returns.count,65);near(size(p.contacts)[2],.026)});
  await verify(277,p=>{assert.equal(p.led.count,10);near(size(p.led)[0],.22);near(size(p.led)[1],2.97);assert.equal(p.contacts,undefined)});
});
