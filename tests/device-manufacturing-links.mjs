import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {deviceRoutes} from '../src/lib/device-routes.js';
import {equipmentRoutes} from '../src/lib/equipment-routes.mjs';
import {lines} from '../public/simulations/foundry/probe-catalog.js';
import {nativeStep} from '../public/simulations/foundry/probe-native-map.js';
import {artwork64D,channelMapping64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';

const dir = new URL('../src/data/foundry-atlas/lanes/',import.meta.url);
const profiles = readdirSync(dir).filter(f=>f.endsWith('.json') && f!=='equipment.json')
  .flatMap(f=>{const lane=JSON.parse(readFileSync(new URL(f,dir)));return lane.profiles ?? lane;});
const zones = new URL('../src/data/equipment/zones/',import.meta.url);
const ids = new Set(readdirSync(zones).filter(f=>f.endsWith('.json')).flatMap(f=>
  JSON.parse(readFileSync(new URL(f,zones))).map(e=>e.id)));

test('device profiles cite existing records, instruments, variants and sources',()=>{
  assert.equal(profiles.length,new Set(profiles.map(p=>p.id)).size);
  for(const p of profiles) {
    for(const slug of p.devices) assert.ok(['md','mdx'].some(ext=>existsSync(new URL('../src/content/designs/'+slug+'.'+ext,import.meta.url))),slug);
    for(const step of p.steps) {
      for(const id of step.tools) assert.ok(ids.has(id),id);
      for(const id of [...(step.only??[]),...(step.varies??[])]) assert.ok(p.variants.some(v=>v.id===id),id);
      for(const id of step.sourceIds??[]) assert.ok(p.sources.some(s=>s.id===id && s.url.startsWith('https://')),id);
    }
  }
});

test('every linked device uses an exact workbench key and every station links back to its step',async()=>{
  const {byStation}=await equipmentRoutes();
  assert.equal(new Set(deviceRoutes.map(r=>r.key)).size, deviceRoutes.length);
  for(const r of deviceRoutes) {
    assert.ok(lines.some(l=>l.key===r.key),r.key);
    assert.ok(profiles.some(p=>p.devices.includes(r.slug)) || existsSync(new URL('../src/pages/devices/'+r.slug+'.astro',import.meta.url)),r.slug);
  }
  for(const line of lines) for(const step of line.steps) {
    const {id, kind}=nativeStep(step);
    assert.ok(ids.has(id),id);
    const route=byStation.get(id).find(r=>r.key===line.key);
    assert.equal(route.device?.slug,deviceRoutes.find(r=>r.key===line.key)?.slug);
    assert.ok(route.stops.some(s=>s.number===step.ordinal && s.kind===kind && s.title===step.title));
  }
  assert.equal(deviceRoutes.find(r=>r.key==='01').slug,'01-utah-microelectrode-array');
  assert.equal(deviceRoutes.find(r=>r.key==='02').slug,'04-neuropixels-probe');
  assert.equal(deviceRoutes.find(r=>r.key==='03').slug,'masmanidis-64d');
});

test('both connector faces retain the original reticle site and bond pad',()=>{
  assert.equal(artwork64D.metalPolysUm.length,64);
  for(const face of ['top','bottom']) {
    const rows=artwork64D.sitesUm.map((site,i)=>{
      const m=channelMapping64D(i+1,face);
      assert.deepEqual(m.siteUm,site);
      assert.deepEqual(m.bondUm,artwork64D.bondPadCentersUm[i]);
      return m;
    });
    assert.equal(new Set(rows.map(m=>m.connectorPin)).size,64);
    assert.equal(new Set(rows.map(m=>m.amplifierZero)).size,64);
  }
});
