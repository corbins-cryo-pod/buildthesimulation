import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {buildMicroscope} from '../scripts/build-microscopy.mjs';
import {catalog,loadSpecimen,releaseSpecimen,preset} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {getDeviceModel,getContactGeometry} from '../src/lib/devices/catalog.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';

const counts={
 'BTSD-0006':14,
 'BTSD-0001':100,'BTSD-0002':1024,'BTSD-0003':16,'BTSD-IMBCI-0010':421,
 'BTSD-ACAD-0051':1024,'BTSD-ACAD-0056':6144
};
test('The offline runtime and the controller compile together and contain a single renderer',()=>{
 const {html}=buildMicroscope();
 const scripts=Array.from(html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g),m=>m[1]);
 assert.equal(scripts.length,2);
 new Script(scripts.join('\n'));
 assert.equal(html.match(/function renderAtlas\(/g).length,1);
});
test('Device sheets and microscope share physical site identities, field links and coordinate transforms',()=>{
 for(const [id,count] of Object.entries(counts)){
  const [entry,...duplicates]=catalog.filter(row=>row.id===id&&row.device);
  assert(entry&&!duplicates.length,id);
  const model=getDeviceModel(id),spec=loadSpecimen(id),sites=getContactGeometry(model);
  assert(model.atlasSpecimen);
  assert.equal(getPlateRecord(id).id,id);
  assert.equal(sites.length,count);
  assert.equal(spec.sites.length,id==='BTSD-0006'?count+218:count);
  for(const mode of ['3d','light','sem','both']){
   const pose=preset(spec,mode==='3d'?entry.overview:entry.field,mode);
   assert([pose.span,pose.cx,pose.cy,pose.tilt,pose.focus].every(Number.isFinite),id+' '+mode);
  }
  for(const [index,t] of sites.entries()){
   const src=spec.sites[index];
   assert.equal(t.id,src.id);
   const [x,y,z]=src.center,mm=(model.kind==='stentrode'?[z,x,y]:src.center).map(v=>v*.001);
   assert(mm.every((v,j)=>Math.abs(v-t.positionMm[j])<1e-8),id+' '+t.id);
  }
  releaseSpecimen(id);
 }
 const original=loadSpecimen('BTSD-0004');
 releaseSpecimen(original.id);
 const next=loadSpecimen(original.id);
 assert.notEqual(next,original);
 assert.deepEqual(next.sites,original.sites);
});
