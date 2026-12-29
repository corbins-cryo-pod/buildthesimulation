import { geometryLabel } from "../src/lib/device-model-labels.js";
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { deviceModels, getContactGeometry, exportGeometry } from '../src/lib/devices/catalog.js';
import { buildDeviceMesh, disposeDeviceMesh } from '../src/lib/devices/geometry.js';
import { exportDeviceGlb } from '../src/lib/devices/export.js';
// Texture-free GLTFExporter only needs FileReader's Blob -> ArrayBuffer operation.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }); }
};
const close = (a,b) => assert(Math.abs(a-b)<Math.max(1e-6, Math.abs(b)*1e-7), `${a} != ${b}`);
for (const model of Object.values(deviceModels)) {
  const sites = getContactGeometry(model);
  assert.equal(sites.length, model.physicalSites);
  assert.equal(new Set(sites.map(s=>s.id)).size, sites.length);
  assert(sites.every(s=>s.channel === null && s.positionMm.every(Number.isFinite)));
  const {group,contacts} = buildDeviceMesh(model);
  assert.equal(contacts.children.reduce((n,o)=>n+(o.isInstancedMesh?o.count:1),0), model.physicalSites);
  const bounds = new Box3().setFromObject(group);
  if (model.kind === 'chip-envelope') {
    close(bounds.max.x - bounds.min.x, model.width); close(bounds.max.y - bounds.min.y, model.length); close(bounds.max.z - bounds.min.z, model.thickness);
    assert.equal(sites.length, 0);
  }
  if (model.kind === 'carbon-row') {
    close(sites[1].positionMm[0] - sites[0].positionMm[0], .1537); close(bounds.max.z, 4.5);
    close(bounds.max.x - bounds.min.x, 7 * .1537 + .0084);
    assert(sites.every(s => s.contactAreaMm2 === null));
  }
  if (model.kind === 'surface-grid') {
    if (model.columns > 1) close(sites[1].positionMm[0] - sites[0].positionMm[0], (model.columnPitch ?? model.pitch));
    if (model.rows > 1) close(sites[model.columns].positionMm[1] - sites[0].positionMm[1], (model.rowPitch ?? model.pitch));
    if(model.atlasGrid){close(bounds.max.x,266);close(bounds.min.x,-17.5);assert(bounds.max.z>1)}
    else {close(bounds.max.x - bounds.min.x, model.width); close(bounds.max.z - bounds.min.z, model.thickness + (model.siteDepth ? 0 : .00001));}
    const area = model.siteShape === 'circle' ? Math.PI * (model.siteSize / 2) ** 2 : model.siteSize ** 2;
    assert(sites.every(s => s.positionMm[2] === (model.siteDepth ? -model.siteDepth : 0) && (model.contactAreaKnown === false ? s.contactAreaMm2 === null : Math.abs(s.contactAreaMm2 - area) < 1e-9)));
    if (model.id === 'ptnrgrid-1024-recording-patch') { close(model.siteDepth, .002); close(model.thickness, .0066); assert.equal(sites.length, 1024); }
  }
  if (model.id === 'neuropixels-opto-electrical-window') {
    assert.equal(sites.length, 960); assert.equal(model.simultaneousChannels, 384);
    close(sites[1].positionMm[0] - sites[0].positionMm[0], .048);
    close(sites[2].positionMm[1] - sites[0].positionMm[1], .02);
    close(bounds.max.x - bounds.min.x, .07); close(bounds.max.y - bounds.min.y, 9.6);
    close(bounds.max.z - bounds.min.z, .03301);
    close(Math.max(...sites.map(s=>s.positionMm[0])) - Math.min(...sites.map(s=>s.positionMm[0])) + model.siteSize, .06);
    close(Math.max(...sites.map(s=>s.positionMm[1])) - Math.min(...sites.map(s=>s.positionMm[1])) + model.siteSize, 9.592);
    assert(sites.every(s=>s.channel === null));
    assert.match(model.notes, /optical emitters.*omitted/);
  }
  if (model.kind === 'ultra') {
    assert.equal(sites.length, 6144); assert.equal(model.simultaneousChannels, 384);
    close(model.pitch, .006); close(model.siteSize, .005);
    close(bounds.max.x - bounds.min.x, 13.2); close(bounds.max.y - bounds.min.y, 78.33);
    close(bounds.min.z, -.024);close(sites[8].positionMm[1]-sites[0].positionMm[1],.006);
    close(Math.max(...sites.map(s=>s.positionMm[0])) - Math.min(...sites.map(s=>s.positionMm[0])) + model.siteSize, .047);
    assert(sites.every(s=>s.channel === null));
  }
  if (model.kind === 'utah') {
    close(sites[1].positionMm[0] - sites[0].positionMm[0], .4);
    close(sites[10].positionMm[1] - sites[0].positionMm[1], .4);
    close(Math.min(...sites.map(s=>s.positionMm[2])), model.minLength);
    close(Math.max(...sites.map(s=>s.positionMm[2])), model.maxLength);
    close(bounds.min.x, -2); close(bounds.max.x, 2);
    close(bounds.min.z, model.deviceId === "BTSD-0001" ? -.20134 : -.2); close(bounds.max.z, model.maxLength);
    // The photographed basal flare narrows continuously: a spline must not
    // double back in height or swell again between the source-guided samples.
    for (const shaft of group.children[0].children.filter(m=>m.geometry.type === 'LatheGeometry')) {
      const profile = shaft.geometry.parameters.points;
      for(let i=1;i<profile.length;i++) {
        assert(profile[i].y > profile[i-1].y, 'taper never folds back toward substrate');
        assert(profile[i].x <= profile[i-1].x, 'taper narrows continuously');
      }
    }
  } else if (model.kind === 'neuropixels') {
    close(sites[0].positionMm[2] - sites[2].positionMm[2], .02);
    close(sites[1].positionMm[0] - sites[0].positionMm[0], .032);
    close(sites[2].positionMm[0] - sites[0].positionMm[0], .016);
    close(bounds.max.z, 10); close(bounds.max.x-bounds.min.x, .07);
    close(model.tipLength,.175);
    for (const site of sites) {
      assert(Math.abs(site.positionMm[0]) + model.siteSize / 2 < model.width / 2);
      assert(site.positionMm[2] > 0 && site.positionMm[2] < 10);
      close(site.contactAreaMm2, .000144);
    }
  }
  if (model.kind === 'planar-probe' && model.tipBevelAngle) {
    const blade=group.children[0].children[0].geometry.attributes.position;
    const start=model.length-model.thickness/Math.tan(model.tipBevelAngle*Math.PI/180);
    const atStart=[],atTip=[];
    for(let i=0;i<blade.count;i++) {
      if(Math.abs(blade.getZ(i)-start)<1e-5)atStart.push(blade.getY(i));
      if(Math.abs(blade.getZ(i)-model.length)<1e-5)atTip.push(blade.getY(i));
    }
    assert(atStart.length && atTip.length);
    close(Math.max(...atStart),model.thickness/2);
    close(Math.max(...atTip),-model.thickness/2);
    close(Math.min(...atTip),-model.thickness/2);
  }
  if (model.kind === 'stentrode') {
    assert.equal(sites.length, 16);
    assert(Math.abs(bounds.min.z + 12) < 1e-4); assert(bounds.max.z <= 40.05);
    assert(bounds.max.x - bounds.min.x > 8 && bounds.max.x - bounds.min.x < 8.3);
    assert.equal(group.children[0].children.filter(m=>m.name === 'scaffold-strut').length, model.latticeRows * model.latticeColumns * 2);
    assert.equal(group.children[0].children.filter(m=>m.name === 'contact-mount').length, 16);
    assert(group.getObjectByName('schematic-lead-stub'));
    const scaffoldBounds = new Box3();
    group.children[0].children.filter(m=>m.name === 'scaffold-strut').forEach(m=>scaffoldBounds.expandByObject(m));
    assert(scaffoldBounds.min.z > -.05 && scaffoldBounds.max.z < 40.05);
    for (const [i, site] of sites.entries()) {
      close(Math.hypot(...site.normal), 1);
      close(Math.hypot(site.positionMm[0], site.positionMm[1]), 4.07);
      close(site.contactAreaMm2, Math.PI * .25 ** 2);
      assert(site.positionMm[2] > 0 && site.positionMm[2] < 40);
      // Disk's local +Y must point outward; exported coordinates identify its outer face.
      const disk = contacts.children[i];
      const normal = new Vector3(0,1,0).applyQuaternion(disk.quaternion);
      close(normal.dot(new Vector3(...site.normal)), 1);
      const face = disk.position.clone().addScaledVector(normal, model.contactThickness / 2);
      close(face.distanceTo(new Vector3(...site.positionMm)), 0);
      if(i % 2 === 1) {
        const spacing = new Vector3(...site.positionMm).distanceTo(new Vector3(...sites[i-1].positionMm));
        close(spacing, 2 * 4.07 * Math.sin(Math.PI / 8));
      }
    }
  }
  if (model.kind === 'connexus') {
    assert.equal(sites.length, 421);
    close(bounds.min.x, -5); close(bounds.max.x, 10); // lead crop
    close(bounds.min.y,-5); close(bounds.max.y,5);
    close(bounds.min.z,-2.30); close(bounds.max.z,1.5);
    const points = new Set(sites.map(s=>s.latticeIndex.join(',')));
    for (const site of sites) {
      close(site.positionMm[2], 1.5);
      assert.equal(site.contactAreaMm2, null);
      assert(points.has(site.latticeIndex.map(n=>-n).join(',')), 'Reconstructed footprint must be centered');
      const nearest = Math.min(...sites.filter(s=>s!==site).map(s=>new Vector3(...site.positionMm).distanceTo(new Vector3(...s.positionMm))));
      close(nearest, .3);
      assert(Math.hypot(site.positionMm[0], site.positionMm[1]) + model.shaftDiameter / 2 < model.ceramicDiameter / 2);
    }
  }
  if (model.kind === 'neuralink') {
    assert.equal(sites.length, 1024);
    // Each ribbon carries 16 location annotations on the curved upper film.
    assert.equal(group.children[0].children.filter(m=>m.userData.locationIds?.length===16).length, 64);
    close(bounds.min.z, -.61);close(bounds.max.z, 8.55);
    for (let thread=0;thread<64;thread++) {
      const row=sites.filter(t=>t.threadIndex===thread);
      assert.equal(row.length,16);
      close(row.at(-1).sMm-row[0].sMm,3);
      for(const [i,site] of row.entries()){
        assert.equal(site.contactAreaMm2,null);
        close(Math.hypot(...site.normal),1);
        if(i)close(site.sMm-row[i-1].sMm,.2);
        assert.equal(contacts.children[thread*16+i].userData.marks,site.id);
      }
    }
    assert.match(exportGeometry(model).coordinateSystem, /not an implanted pose/);
  }
  group.traverse(object => {
    if (!object.geometry) return;
    for (const key of ['position', 'normal']) assert([...object.geometry.attributes[key].array].every(Number.isFinite), `${model.id}: finite ${key}`);
    const normals=object.geometry.attributes.normal;
    for(let i=0;i<normals.count;i++) assert(Math.abs(Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i))-1)<.001, `${model.id}: unit surface normal`);
  });
  const exported = JSON.parse(JSON.stringify(exportGeometry(model)));
  assert.equal(exported.units,'mm'); assert.deepEqual(exported.sites,sites);
  group.children[0].visible = false;
  const glb = await exportDeviceGlb(group);
  const bytes = new DataView(glb);
  assert.equal(bytes.getUint32(0,true),0x46546c67);
  assert.equal(bytes.getUint32(8,true),glb.byteLength);
  const jsonLength = bytes.getUint32(12,true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb,20,jsonLength)));
  if(model.atlasSpecimen){
    const root=json.nodes[0];
    assert.deepEqual(root.scale,[1e-6,1e-6,1e-6]);
    assert.equal(root.extras.id,model.deviceId);
    const ids=json.nodes.flatMap(({extras:e})=>e?.locations?.map(t=>t.id)??(e?.site?[e.site]:[]));
    const exportedFaces=model.kind==='time4h'?[...sites,...exported.returns]:sites;
    assert.deepEqual(ids.sort(),exportedFaces.map(t=>t.id).sort());
  }else{
  const root = json.nodes.find(n=>n.name === model.id);
  close(root.matrix[0],.001); close(root.matrix[5],.001); close(root.matrix[10],.001);
  assert.equal(root.extras.units,'meters');
  assert(json.nodes.some(n=>n.name==='substrate-and-shanks'));
  assert.equal(json.nodes.filter(n=>n.name?.startsWith(['utah','surface-grid'].includes(model.kind)?'r':'site-') && n.mesh !== undefined).length,model.physicalSites);
  }
  assert.equal(group.children[0].visible,false, 'Export must not mutate the viewer');
  disposeDeviceMesh(group);
}
console.log('Device geometry: counts, pitch, stagger, extents, area, JSON and binary GLB (meters, complete mesh) verified.');

// Surface-grid is a rendering primitive, not an anatomical classification.
for (const id of ['BTSD-ACAD-0068']) {
  assert.equal(geometryLabel(deviceModels[id]), 'Intracortical recording window', id);
}
assert.equal(geometryLabel(deviceModels['BTSD-ACAD-0056']), 'CMOS recording probe');
assert.equal(geometryLabel(deviceModels['BTSD-0006']), 'Folded intrafascicular array');
assert.equal(geometryLabel(deviceModels['BTSD-ACAD-0051']), 'Surface contact patch');

for (const model of Object.values(deviceModels).filter(m=>m.kind === 'surface-grid'&&!m.atlasGrid)) {
  const exported = exportGeometry(model);
  assert.match(exported.coordinateSystem, /rows \+Y, columns \+X, face normal \+Z/);
  assert.match(exported.coordinateSystem, /not a shank insertion axis/);
  assert.match(exported.origin, /substrate occupies negative Z/);
  assert(!exported.sites.some(site=>site.positionMeaning.includes('film')));
}
