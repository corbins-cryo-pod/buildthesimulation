import * as THREE from 'three';
import {loadSpecimen,assembly} from '../crystal-palace/imaging/atlas/loader.mjs';

// Millimetre adapter for both Three inspectors. Never export these transforms
// through the metre-calibrated shared writer a second time.
export function buildN1(bodies,marks){
  const spec=loadSpecimen('BTSD-0002'),cache=new Map();
  const materials=new Map(spec.materials.map(m=>{
    const o=m.optical;
    const material=new THREE.MeshStandardMaterial({name:m.name,color:new THREE.Color(...o.rgb),
      roughness:o.roughness,metalness:o.metal,transparent:o.transmission>0,opacity:1-o.transmission,depthWrite:true});
    return [m.id,material];
  }));
  for(const {part,obj,standard:g,at,rot,sites} of assembly(spec).items){
    if(!cache.has(g)){
      const geom=new THREE.BufferGeometry();
      geom.setAttribute('position',new THREE.BufferAttribute(g.v.map(v=>v*.001),3));
      geom.setAttribute('normal',new THREE.BufferAttribute(g.normal.slice(),3));
      geom.setIndex(new THREE.BufferAttribute(g.idx.slice(),1));
      cache.set(g,geom);
    }
    const mesh=new THREE.Mesh(cache.get(g),materials.get(part.faces.all));
    mesh.name=obj.marks??obj.id;
    const [a,b,c,d,e,f,h,i,j]=rot;
    mesh.setRotationFromMatrix(new THREE.Matrix4().set(a,b,c,0,d,e,f,0,h,i,j,0,0,0,0,1));
    mesh.position.fromArray(at.map(v=>v*.001));
    mesh.userData={instance:obj.id,registryPart:part.registryPart,marks:obj.marks,locationIds:sites.map(q=>q.id)};
    (part.annotation?marks:bodies).add(mesh);
  }
}
