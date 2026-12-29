// Build-time artifacts use exactly the same meshes and coordinates as the viewer.
import {catalog,loadSpecimen,releaseSpecimen,modelGLB} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { deviceModels, exportGeometry } from '../src/lib/devices/catalog.js';
import { buildDeviceMesh, disposeDeviceMesh } from '../src/lib/devices/geometry.js';
import { exportDeviceGlb } from '../src/lib/devices/export.js';
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }).catch(error => this.onerror?.(error)); }
};
const directory = 'dist/models/devices';
await fs.mkdir(directory, {recursive:true});
const index = [];
// Primary microscope registrations replace older plate and crop downloads.
// Keep published filenames working, including the previous lead export URL.
const primary=new Set(catalog.filter(e=>e.primary).map(e=>e.id));
for(const deviceId of primary){
  const legacy=Object.values(deviceModels).find(m=>m.deviceId===deviceId);
  const spec=loadSpecimen(deviceId);
  try {
    const id=legacy?.id??deviceId;
    const bytes=new Uint8Array(await modelGLB(spec).arrayBuffer());
    const map=JSON.stringify({schemaVersion:1,units:'mm',deviceId,revision:spec.revision,
      coordinateSystem:spec.axes.join(', '),origin:spec.origin,poseUm:spec.pose,
      sites:spec.sites.map(s=>({id:s.id,terminal:s.terminal,part:s.part,positionMm:s.center.map(v=>v*.001),face:s.face,areaUm2:s.areaUm2??null}))});
    for(const name of new Set([id,deviceId])){
      await fs.writeFile(path.join(directory,name+'.glb'),bytes);
      await fs.writeFile(path.join(directory,name+'.json'),map);
    }
    index.push({id,deviceId,name:spec.title,revision:spec.revision,scope:spec.scope,
      glb:'/models/devices/'+id+'.glb',geometry:'/models/devices/'+id+'.json',
      preview:'/models/devices/'+id+'.webp',glbUnits:'meters',geometryUnits:'mm'});
  } finally {releaseSpecimen(deviceId)}
}
for (const model of Object.values(deviceModels)) {
  if (primary.has(model.deviceId)) continue;
  if (model.licensedGlb) {
    // Licensed mesh: ship the third-party GLB unchanged instead of a procedural export.
    const licensed = await fs.readFile(path.join('public', model.licensedGlb));
    await fs.writeFile(path.join(directory, `${model.id}.glb`), licensed);
    index.push({deviceId:model.deviceId, id:model.id, name:model.name, revision:model.revision, visualRevision:model.visualRevision ?? model.revision, scope:model.modeledScope ?? model.specs[0][1], glb:`/models/devices/${model.id}.glb`, geometry:null, preview:`/models/devices/${model.id}.webp`, glbUnits:'meters', licensed:{source:model.licensedModel.source, mesh:model.licensedModel.meshName, license:model.licensedModel.license, url:model.licensedModel.url}});
    continue;
  }
  const {group} = buildDeviceMesh(model);
  try {
    const bytes = await exportDeviceGlb(group);
    await fs.writeFile(path.join(directory, `${model.id}.glb`), new Uint8Array(bytes));
    await fs.writeFile(path.join(directory, `${model.id}.json`), JSON.stringify(exportGeometry(model), null, 2));
    index.push({deviceId:model.deviceId, id:model.id, name:model.name, revision:model.revision, visualRevision:model.visualRevision ?? model.revision, scope:model.modeledScope ?? model.specs[0][1], glb:`/models/devices/${model.id}.glb`, geometry:`/models/devices/${model.id}.json`, preview:`/models/devices/${model.id}.webp`, glbUnits:'meters', geometryUnits:'mm'});
  } finally { disposeDeviceMesh(group); }
}
await fs.writeFile(path.join(directory,'index.json'), JSON.stringify(index,null,2));
console.log(`Exported ${index.length} dimensioned implant GLBs and geometry JSON files.`);
