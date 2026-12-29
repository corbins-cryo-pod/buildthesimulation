// Ordinary viewers use mm positions. Keep the shared atlas in µm until
// this boundary. Every repeated solid has its own stable node identity.
import * as THREE from 'three';
import {assembly,loadSpecimen} from '../crystal-palace/imaging/atlas/loader.mjs';
export function buildConnexus(bodies,contacts){
  const spec=loadSpecimen('BTSD-IMBCI-0010'),geos=new Map(),mats=new Map();
  for(const m of spec.materials){
    const o=m.optical,params={color:new THREE.Color(...o.linearRGB),metalness:o.metal,roughness:o.roughness,name:m.name};
    mats.set(m.id,o.transmission?new THREE.MeshPhysicalMaterial({...params,transmission:o.transmission}):new THREE.MeshStandardMaterial(params));
  }
  for(const {part,obj,faces,standard:g,at,site} of assembly(spec).items){
    if(!geos.has(part.id)){
      const geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.BufferAttribute(g.v.map(x=>x*.001),3));
      geom.setAttribute('normal',new THREE.BufferAttribute(g.normal,3));
      geom.setIndex(new THREE.BufferAttribute(g.idx,1));geos.set(part.id,geom);
    }
    const mesh=new THREE.Mesh(geos.get(part.id),mats.get(faces[0].id));
    mesh.position.fromArray(at).multiplyScalar(.001);
    mesh.name=site?.id??obj.id;
    mesh.userData={instance:obj.id,part:part.id,registryPart:part.registryPart,site:site?.id,
      terminal:site?.terminal??(part.id==='case'?'CASE':undefined),sourceOffsetUm:at,siteIndex:obj.siteIndex,
      atlasRevision:spec.revision,exposedIndices:site?[0,g.top]:undefined};
    (site?contacts:bodies).add(mesh);
  }
}
