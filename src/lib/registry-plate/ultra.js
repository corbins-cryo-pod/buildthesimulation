import {loadSpecimen,assembly} from '../crystal-palace/imaging/atlas/loader.mjs';
// Three registry uses mm, +Z toward the base, −Y out of the device.
// Transform the parent exactly once. Keep vertices local for feature zoom.
export function makeUltra(T){
 const s=loadSpecimen('BTSD-ACAD-0056'),root=new T.Group();
 root.rotation.x=Math.PI/2;root.scale.setScalar(.001);root.position.y=-.012;
 const materials=new Map(s.materials.map(m=>[m.id,new T.MeshStandardMaterial({
  name:m.name,color:new T.Color(...m.optical.rgb),roughness:m.optical.roughness,metalness:m.optical.metal
 })]));
 const cache=new Map();
 for(const {part,obj,standard:g,site} of assembly(s).items){
  // Keep the existing registry instancer. A batch per 16 rows allows frustum
  // culling on close-ups; instance ids stay in ascending order within a batch.
  const key=site?'block'+Math.floor(site.index/128):part.id;
  if(!cache.has(key)){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(g.v,3));geo.setAttribute('normal',new T.BufferAttribute(g.normal,3));
   geo.setIndex(new T.BufferAttribute(g.idx,1));if(site)geo.userData.firstSite=site.index;
   cache.set(key,geo);
  }
  const m=new T.Mesh(cache.get(key),materials.get(part.faces.all));
  m.position.fromArray(obj.at);
  if(obj.rotation)m.rotation.set(...obj.rotation.map(a=>a*Math.PI/180),'ZYX');
  m.name=site?.id??obj.id;m.userData.registryPart=part.registry;
  if(site)m.userData.featureSamples=[{point:[0,0,site.center[2]],size:[5,5,.22]}];
  root.add(m);
 }
 return root;
}
