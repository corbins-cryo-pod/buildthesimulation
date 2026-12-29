import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {extraPlateRecords,getPlateRecord,hasPlate} from '../src/lib/registry-plate/records.js';
import {makeIndexRecord} from '../src/lib/registry-plate/symbols.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {deviceModels} from '../src/lib/devices/catalog.js';
const matCount=(p)=>p.group.children.reduce((a,m)=>a+(m.isInstancedMesh?m.count:1),0);
test('every physical plate has distinct science scope, evidence, actual named geometry, surface anchors, and finite millimetre bounds',async()=>{
 const ids=new Set([...Object.keys(extraPlateRecords),...Object.keys(deviceModels),'BTSD-ACAD-0015']);
 assert.ok(ids.size>48);
 for(const id of ids){
  const r=getPlateRecord(id);assert.ok(hasPlate(id),id);assert.ok(r&&r.sources?.length&&r.scope?.length>10&&r.parts?.length,id);
  if(r.glb)continue; // browser test loads the canonical GLBs over HTTP
  const geo=await loadPlateGeometry(r);assert.equal(geo.parts.length,r.parts.length,id);
  for(const p of geo.parts){assert.ok(p.samples.length&&matCount(p)>0,id+' / '+p.id);assert.ok(p.bounds.getSize(new T.Vector3()).length()>0);for(const s of p.samples)assert.ok(s.p.toArray().every(Number.isFinite));}
  geo.dispose();
 }
});
test('independently check configuration counts, length, diameter and terminal spacing',async()=>{
 const check=async(id,cb)=>{const geo=await loadPlateGeometry(getPlateRecord(id));try{cb(Object.fromEntries(geo.parts.map(p=>[p.id,p])),new T.Box3().setFromObject(geo.root));}finally{geo.dispose();}};
 const near=(x,y,e=1e-4)=>assert.ok(Math.abs(x-y)<e,`${x} vs ${y}`);
 await check('BTSD-FDA-0021',(p,b)=>{assert.equal(matCount(p.contacts),8);near(b.max.z-b.min.z,52);});
 await check('BTSD-FDA-0014',(p,b)=>{const z=b.getSize(new T.Vector3());near(z.x,13);near(z.y,30);near(z.z,3.5);near(p.short.bounds.getSize(new T.Vector3()).y,1.7);near(p.long.bounds.getSize(new T.Vector3()).y,4);});
 await check('BTSD-STUP-0004',p=>assert.equal(matCount(p.pixels),378));
 await check('BTSD-FDA-0016',p=>{assert.equal(matCount(p.contacts),60);near(p.contacts.bounds.max.x-p.contacts.bounds.min.x,9*.525+.20);});
 await check('BTSD-FDA-0019',p=>{assert.equal(matCount(p.single),5);assert.equal(matCount(p.pairs),14);});
 await check('BTSD-ACAD-0056',p=>{assert.equal(matCount(p.contacts),6144);assert.ok(p.contacts.group.children[0].geometry.index.count>100);near(p.shank.bounds.max.z-p.shank.bounds.min.z,10);assert.ok(p.contacts.samples[0].bounds.getSize(new T.Vector3()).length()<.009);});
 await check('BTSD-ACAD-0050',p=>{assert.equal(p.contacts.group.children[0].geometry.index.count/6,65536);assert.ok(p.contacts.samples.every(s=>s.bounds.getSize(new T.Vector3()).length()<.021));});
});
test('symbolic indexes do not imply a verified device-specific mesh, metric scale or wiring',async()=>{
 const id='no-such-device';assert.equal(getPlateRecord(id),null);assert.equal(makeIndexRecord(id,'test',[]),null);
 const rec=makeIndexRecord(id,'test',[{name:'Optical emitter',role:'Illuminates tissue.'},{name:'Recording electrodes',role:'Measure potential.'}]);
 assert.equal(rec.unscaled,true);assert.equal(rec.conceptual,true);assert.equal(hasPlate(id),false);
 const geo=await loadPlateGeometry(rec);assert.deepEqual(geo.parts.map(p=>p.title),['Optical emitter','Recording electrodes']);geo.dispose();
});
