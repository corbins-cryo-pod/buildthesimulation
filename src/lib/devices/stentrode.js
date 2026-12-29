import * as T from 'three';
import {loadSpecimen,assembly} from '../crystal-palace/imaging/atlas/loader.mjs';
// Atlas microns -> viewer millimetres. Preserve the native disk +Y convention
// for contact highlighting and existing downstream geometry tests.
export function installStentrode(bodies,contacts){
 const s=loadSpecimen('BTSD-0003'),geos=new Map();
 const materials=new Map(s.materials.map(m=>{
  const o=m.optical;
  const material=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...o.rgb),metalness:o.metal,roughness:o.roughness,side:T.DoubleSide});
  material.userData={optical:o,illustrative:true};
  return [m.id,material];
 }));
 for(const {obj,part,site,standard:g,rot:r,at} of assembly(s).items){
  if(!geos.has(part.id)){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(g.v.slice(),3));
   geo.setAttribute('normal',new T.BufferAttribute(g.normal.slice(),3));
   geo.setIndex(new T.BufferAttribute(g.idx.slice(),1));
   if(site)geo.translate(0,0,-part.shape.height/2).rotateX(-Math.PI/2);
   geo.scale(.001,.001,.001);
   geos.set(part.id,geo);
  }
  const mesh=new T.Mesh(geos.get(part.id),materials.get(part.faces.all));
  const matrix=new T.Matrix4().set(r[6],r[7],r[8],at[2]*.001,r[0],r[1],r[2],at[0]*.001,r[3],r[4],r[5],at[1]*.001,0,0,0,1);
  if(site)matrix.multiply(new T.Matrix4().makeTranslation(0,0,part.shape.height*.0005)).multiply(new T.Matrix4().makeRotationX(Math.PI/2));
  if(part.id.startsWith('strip_')||part.id.startsWith('ins-')||part.id.startsWith('core-'))mesh.geometry=mesh.geometry.clone().applyMatrix4(matrix);
  else mesh.applyMatrix4(matrix);
  mesh.name=site?.id??(part.id.startsWith('strip_')?'scaffold-strut':part.id==='collar'?'contact-mount':part.id==='lead'?'schematic-lead-stub':obj.id);
  mesh.userData={instance:obj.id,part:part.id,registryPart:part.registryPart,site:site?.id,terminal:site?.terminal,centerUm:site?.center};
  (site?contacts:bodies).add(mesh);
 }
}
