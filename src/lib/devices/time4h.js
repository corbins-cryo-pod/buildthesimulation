// Thin adapter for the conventional Three.js viewer, registry and field desk.
// Geometry, transforms and aperture IDs come from the shared physical record.
import * as T from 'three';
import { assembly } from '../crystal-palace/imaging/atlas/geometry.mjs';
import { time4h } from '../crystal-palace/imaging/atlas/specimens/time4h.mjs';
let cached;
export function buildTime4h(model){
  const s=cached??=time4h();
  const group=new T.Group(),bodies=new T.Group(),contacts=new T.Group();
  group.name=model.id;group.userData={atlasSpecimen:true,units:'mm',deviceId:s.id,revision:s.revision,terminals:s.terminals,notes:model.notes};
  bodies.name='substrate-and-shanks';contacts.name='contact-surfaces';group.add(bodies,contacts);
  const materials=new Map(s.materials.map(({id,name,optical:o})=>{
    const mat=new T.MeshStandardMaterial({color:new T.Color(...o.rgb),roughness:o.roughness,metalness:o.metal,
      transparent:o.transmission>0,opacity:1-o.transmission,depthWrite:!o.transmission});
    mat.name=name;
    return [id,mat];
  }));
  const geoms=new Map();
  for(const {obj,standard:g,part,site,at,rot} of assembly(s).items){
    if(!geoms.has(g)){
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.BufferAttribute(g.v.map(v=>v*.001),3));
      geom.setAttribute('normal',new T.BufferAttribute(g.normal,3));
      geom.setIndex(new T.BufferAttribute(g.idx,1));
      if(part.faces.wall){
        geom.addGroup(0,g.top,0);geom.addGroup(g.top,g.bottom-g.top,1);geom.addGroup(g.bottom,g.idx.length-g.bottom,0);
      }
      geoms.set(g,geom);
    }
    const mat=materials.get(part.faces.all);
    const m=new T.Mesh(geoms.get(g),part.faces.wall?[mat,materials.get(part.faces.wall)]:mat);
    m.position.set(...at.map(a=>a*.001));
    m.quaternion.setFromRotationMatrix(new T.Matrix4().set(...rot.slice(0,3),0,...rot.slice(3,6),0,...rot.slice(6),0,0,0,0,1));
    const active=site?.role==='drive';
    m.name=active?'site-'+site.id:obj.id;
    m.userData={instance:obj.id,part:part.id,site:site?.id,terminal:site?.terminal,net:obj.net,
      registryPart:site?(active?'active':'ground'):part.group,centerUm:site?.center,siteIndex:site?.index,normal:site?.normal};
    if(part.faces.all==='pi')m.renderOrder=3;
    (active?contacts:bodies).add(m);
  }
  return {group,bodies,contacts};
}
