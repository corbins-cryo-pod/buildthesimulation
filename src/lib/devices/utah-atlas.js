import * as T from 'three';
import {loadSpecimen,assembly} from '../crystal-palace/imaging/atlas/loader.mjs';
// Convert once, in vertex coordinates, for both mm-based display paths.
// Instancing is handled by the registry plate after mapping the site IDs.
export function buildUtah(bodies,contacts){
  const spec=loadSpecimen('BTSD-0001'),geometries=new Map(),materials=new Map();
  for(const {part,obj,standard,faces,site} of assembly(spec).items){
    const {id}=part,m=faces[0],o=m.optical;
    if(!geometries.has(id)){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(standard.v.map(n=>n*.001),3));
      g.setAttribute('normal',new T.BufferAttribute(standard.normal,3));
      g.setIndex(new T.BufferAttribute(standard.idx,1));
      geometries.set(id,g);
    }
    if(!materials.has(m.id)){
      const mat=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...o.rgb).convertSRGBToLinear(),metalness:o.metal,roughness:o.roughness});
      mat.userData={atlasId:m.id,transmission:o.transmission,appearance:'Opaque preview of coated surface'};
      materials.set(m.id,mat);
    }
    const mesh=new T.Mesh(geometries.get(id),materials.get(m.id));
    mesh.name=site?.id??obj.id;mesh.position.fromArray(obj.at).multiplyScalar(.001);
    const registryPart=site?'contacts':id==='island'?'base':id.startsWith('glass')?'glass':
      ['ohmic','barrier','bond'].includes(id)?'pads':id==='sheath'?'sheath':'shanks';
    mesh.userData={registryPart,instance:obj.id,part:id,siteId:obj.siteId,revision:spec.revision};
    if(site)Object.assign(mesh.userData,{site:site.id,terminal:site.terminal,mask:site.mask,wetAreaUm2:site.wetAreaUm2});
    (site?contacts:bodies).add(mesh);
  }
}
