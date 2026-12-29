import {buildUtah} from './utah-atlas.js';
import {buildConnexus} from './connexus.js';
import {buildN1} from './n1-mesh.js';
import {buildGrid} from './ptnr-adapter.js';
import { installStentrode } from './stentrode.js';
import { implantedKinds } from './implant-contacts.js';
import { makeUltra } from '../registry-plate/ultra.js';
import { buildImplantPrimitive } from './implant-primitives.js';
import * as THREE from 'three';
import { getContactGeometry } from './catalog.js';
import { createDeviceMaterial, createDeviceMaterials } from './materials.js';

// Closed rectangular ribbon along sampled centers, with an explicit surface normal.
// Width follows the surface, thickness follows the normal (both in mm).
function ribbonGeometry(points, widthAt, thickness, normalAt) {
  const vertices = [], indices = [], frames = [];
  points.forEach((point, i) => {
    const tangent = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
    const normal = normalAt(point).normalize();
    const across = tangent.clone().cross(normal).normalize();
    const corners = [[-1,-1],[1,-1],[-1,1],[1,1]].map(([side,face]) => point.clone()
      .addScaledVector(across,side*widthAt(i/(points.length-1))/2).addScaledVector(normal,face*thickness/2));
    frames.push(corners);
    // Each cross-section face has its own vertices. Normals are smooth along
    // a curved ribbon, while its top/side edges retain their actual sharpness.
    for (const [j,k] of [[0,1],[1,3],[3,2],[2,0]]) vertices.push(...corners[j].toArray(),...corners[k].toArray());
    if (i) for (let face=0;face<4;face++) {
      const a=(i-1)*8+face*2,b=i*8+face*2;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  });
  const startCap=vertices.length/3;
  frames[0].forEach(p=>vertices.push(...p.toArray()));
  const endCap=vertices.length/3;
  frames.at(-1).forEach(p=>vertices.push(...p.toArray()));
  indices.push(startCap,startCap+1,startCap+2,startCap+1,startCap+3,startCap+2,
    endCap,endCap+2,endCap+1,endCap+1,endCap+2,endCap+3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

// Renderer and exporters consume this same mm-scale mesh.
import {buildTime4h} from './time4h.js';
export function buildDeviceMesh(model,individual=false) {
  if(model.kind==='time4h')return buildTime4h(model);
  const group = new THREE.Group();
  group.name = model.id;
  group.userData = { atlasSpecimen:model.atlasSpecimen, units: 'mm', revision: model.revision, visualRevision: model.visualRevision ?? model.revision, deviceId: model.deviceId, physicalSites: model.physicalSites, modeledScope: model.modeledScope ?? null, fidelity: model.fidelity ?? null, appearance: model.appearance ?? null, sourceDimensionUnits: 'mm', notes: model.notes, sources: model.sources.map(source => source.url) };
  const { substrate: silicon, contact: metal } = createDeviceMaterials(model);
  const bodies = new THREE.Group(); bodies.name = 'substrate-and-shanks';
  const contacts = new THREE.Group(); contacts.name = 'contact-surfaces';
  group.add(bodies, contacts);
  if(model.kind==='ultra'){
    silicon.dispose();metal.dispose();
    const probe=makeUltra(THREE);
    // Keep the atlas axes here. Only the plate rotates the shank for display.
    for(const mesh of [...probe.children]){
      mesh.position.multiplyScalar(.001);
      mesh.scale.setScalar(.001);
      (mesh.userData.registryPart==='contacts'?contacts:bodies).add(mesh);
    }
    return {group,bodies,contacts};
  }
  if(model.atlasGrid){silicon.dispose();metal.dispose();return buildGrid(group,bodies,contacts,individual)}
  const sites = getContactGeometry(model);
  if (implantedKinds.has(model.kind)) {
    buildImplantPrimitive(model, sites, bodies, contacts);
    silicon.dispose(); metal.dispose();
  } else if (model.kind === 'chip-envelope') {
    const top = createDeviceMaterial(model.appearance?.surface ?? 'gold', { roughness: 0.48 });
    bodies.add(new THREE.Mesh(new THREE.BoxGeometry(model.width, model.length, model.thickness), [silicon,silicon,silicon,silicon,top,silicon]));
  } else if (model.kind === 'carbon-row') {
    const fiberMaterial = createDeviceMaterial('carbon');
    const coating = createDeviceMaterial('parylene');
    // Distinguish the documented carbon core from its 800 nm radial coating.
    // Open core cylinders leave the cut face to the contact mesh, avoiding a
    // coplanar cap and keeping that face at its exact nominal location.
    const coreGeometry = new THREE.CylinderGeometry(model.coreDiameter / 2, model.coreDiameter / 2, model.length, 32, 1, true);
    const sleeveGeometry = new THREE.CylinderGeometry(model.diameter / 2, model.diameter / 2, model.length, 32, 1, true);
    const endGeometry = new THREE.RingGeometry(model.coreDiameter / 2, model.diameter / 2, 32);
    for (const site of sites) {
      for (const [geometry, material] of [[coreGeometry, fiberMaterial], [sleeveGeometry, coating]]) {
        const shaft = new THREE.Mesh(geometry, material); shaft.rotation.x = Math.PI / 2;
        shaft.position.set(site.positionMm[0], 0, model.length / 2); bodies.add(shaft);
      }
      const annulus = new THREE.Mesh(endGeometry, coating); annulus.position.fromArray(site.positionMm); bodies.add(annulus);
      const pad = new THREE.Mesh(new THREE.CircleGeometry(model.coreDiameter / 2, 32), metal);
      pad.position.fromArray(site.positionMm); pad.name = site.id; contacts.add(pad);
    }
    silicon.dispose();
  } else if (model.kind === 'surface-grid') {
    const filmMaterial = silicon;
    if (model.siteDepth) {
      // A perforated film surface lets recessed contact faces remain visible.
      // Local well sidewalls are schematic; no nanorod or perfusion-hole mask is inferred.
      const shape = new THREE.Shape();
      shape.moveTo(-model.width / 2, -model.length / 2);
      shape.lineTo(model.width / 2, -model.length / 2);
      shape.lineTo(model.width / 2, model.length / 2);
      shape.lineTo(-model.width / 2, model.length / 2); shape.closePath();
      for (const site of sites) {
        const hole = new THREE.Path();
        hole.absarc(site.positionMm[0], site.positionMm[1], model.siteSize / 2, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
      const top = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: model.siteDepth, bevelEnabled: false, curveSegments: 12 }), filmMaterial);
      top.position.z = -model.siteDepth; bodies.add(top);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(model.width, model.length, model.thickness - model.siteDepth), filmMaterial);
      lower.position.z = -(model.thickness + model.siteDepth) / 2; bodies.add(lower);
    } else {
      // BISC's surface coating is visible in the source SEM. Use a face finish,
      // without inventing a separate coating thickness or changing its bound.
      const surfaceFinish = model.appearance?.surface ? createDeviceMaterial(model.appearance.surface, { opacity: 1, transparent: false, depthWrite: true }) : null;
      const film = new THREE.Mesh(new THREE.BoxGeometry(model.width, model.length, model.thickness), surfaceFinish ? [filmMaterial,filmMaterial,filmMaterial,filmMaterial,surfaceFinish,filmMaterial] : filmMaterial);
      film.position.z = -model.thickness / 2; bodies.add(film);
    }
    // Depth bias is a rendering setting, not an added physical layer.
    const surfaceMetal = metal;
    const padGeometry = model.siteShape === 'circle' ? new THREE.CircleGeometry(model.siteSize / 2, 24) : new THREE.PlaneGeometry(model.siteSize, model.siteSize);
    for (const site of sites) {
      const pad = new THREE.Mesh(padGeometry, surfaceMetal); pad.position.fromArray(site.positionMm); pad.position.z += 0.00001; pad.userData = {visualizationOffsetMm: 0.00001, note: 'Display separation only; nominal coordinates remain in geometry JSON'}; pad.name = site.id; contacts.add(pad);
    }
  } else if (model.deviceId === 'BTSD-0001') {
    buildUtah(bodies,contacts);
    silicon.dispose();metal.dispose();
  } else if (model.kind === 'utah') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(model.baseWidth, model.baseWidth, model.baseThickness), silicon);
    base.position.z = -model.baseThickness / 2;
    bodies.add(base);
    for (const site of sites) {
      const [x, y, length] = site.positionMm;
      const h = length - model.tipLength, R = model.shaftRadius;
      // Source photographs show a flared foot and a continuous etched taper.
      // These profile samples describe that silhouette; only the documented
      // base, pitch and selected lengths are asserted as measured dimensions.
      const curve = new THREE.CatmullRomCurve3([[R,0],[.82*R,.025*h],[.65*R,.08*h],[.43*R,.5*h],[.22*R,h]].map(([r,z])=>new THREE.Vector3(r,z,0)),false,'centripetal');
      // The root meets the substrate; an internal cap is unnecessary and would
      // pull smooth taper normals down across the visible basal flare.
      const profile = curve.getPoints(32).map(p=>new THREE.Vector2(p.x,p.y));
      const shaftGeometry = new THREE.LatheGeometry(profile,32); shaftGeometry.normalizeNormals();
      const shaft = new THREE.Mesh(shaftGeometry, silicon);
      shaft.rotation.x = Math.PI / 2; shaft.position.set(x,y,0);
      bodies.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(model.shaftRadius * 0.22, model.tipLength, 32), metal);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(x, y, length - model.tipLength / 2);
      tip.name = site.id;
      contacts.add(tip);
    }
  } else if (model.kind === 'neuropixels') {
    const shape = new THREE.Shape();
    shape.moveTo(-model.width / 2, 0); shape.lineTo(model.width / 2, 0);
    shape.lineTo(model.width / 2, model.length - model.tipLength);
    shape.lineTo(0, model.length); shape.lineTo(-model.width / 2, model.length - model.tipLength); shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: model.thickness, bevelEnabled: false });
    // shape X/Y -> model X/Z, extrusion -> negative Y.
    geom.rotateX(Math.PI / 2); geom.translate(0, model.thickness / 2, 0);
    bodies.add(new THREE.Mesh(geom, silicon));
    const contactShape = new THREE.PlaneGeometry(model.siteSize, model.siteSize);
    contactShape.rotateX(Math.PI / 2);
    for (const site of sites) {
      const pad = new THREE.Mesh(contactShape, metal);
      pad.position.fromArray(site.positionMm); pad.position.y -= 0.00001;
      pad.userData = { visualizationOffsetMm: 0.00001 };
      pad.name = site.id; contacts.add(pad);
    }
  } else if (model.kind === 'connexus') {
    silicon.dispose(); metal.dispose();
    buildConnexus(bodies,contacts);
  } else if (model.kind === 'neuralink') {
    silicon.dispose();metal.dispose();
    buildN1(bodies,contacts);
    contacts.children.sort((a,b)=>Number(a.name.slice(5))-Number(b.name.slice(5)));
  } else if (model.kind === 'stentrode') {
    silicon.dispose(); metal.dispose();
    installStentrode(bodies,contacts);
  }
  return { group, bodies, contacts };
}

export function disposeDeviceMesh(group) {
  const geometries = new Set(), materials = new Set();
  group.traverse((object) => {
    if(object.isInstancedMesh)object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(m => materials.add(m));
  });
  geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose());
}
