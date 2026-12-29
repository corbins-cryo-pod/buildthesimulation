import {ORIGINAL,fetchExact,verifyBytes} from './identity.mjs';
import {PRIMARY,cellAtPixel} from './display.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
export async function decodeOriginal(T,buffer){
 await verifyBytes(buffer,ORIGINAL.geometry);
 const v=new DataView(buffer),n=v.getUint32(12,true),start=20+n+8;
 req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength&&v.getUint32(16,true)===0x4e4f534a&&v.getUint32(20+n+4,true)===0x004e4942,'Unexpected source GLB structure.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(buffer,20,n)));
 req(j.nodes.length===51&&j.meshes.length===49&&j.materials.length===8&&j.buffers.length===1&&j.scenes[0].nodes.length===51&&!j.images?.length&&!j.animations?.length&&!j.extensionsUsed?.length,'Unexpected source topology.');
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),opacity:p.baseColorFactor[3],metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];req(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected exact source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 let tris=0,draws=0;const root=new T.Group();root.name='Original Connectomics console 01-04';
 for(const i of j.scenes[0].nodes){const d=j.nodes[i];req(!d.children?.length&&!d.matrix,'Unexpected source hierarchy.');let o;
  if(d.mesh===undefined)o=new T.Group();else{
   const parts=j.meshes[d.mesh].primitives.map((p,k)=>{req((p.mode??4)===4&&Object.keys(p.attributes).sort().join(',')==='NORMAL,POSITION,TEXCOORD_0','Unexpected source primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setAttribute('uv',attr(p.attributes.TEXCOORD_0));g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();tris+=g.index.count/3;draws++;const m=new T.Mesh(g,mats[p.material]);m.name=d.name+'_primitive_'+k;return m});
   if(parts.length===1)o=parts[0];else{o=new T.Group();o.add(...parts)}
  }
  o.name=d.name;o.position.fromArray(d.translation??[0,0,0]);o.quaternion.fromArray(d.rotation??[0,0,0,1]);o.scale.fromArray(d.scale??[1,1,1]);root.add(o)
 }
 req(tris===2324&&draws===50,'Unexpected exact source draw/triangle count.');root.updateMatrixWorld(true);return root
}
export async function loadOriginal(T,fetcher=fetch){return decodeOriginal(T,await fetchExact(ORIGINAL.geometry,fetcher))}
const SPECS=Object.freeze({primary_texture_anchor:[.720,.407],side_texture_anchor:[.445,.279]});
export const SOURCE_NAMES=Object.freeze(['desk_top','left_display','right_display','primary_texture_anchor','side_texture_anchor','zoom_trackball','annotation_key','keyboard_shell','compute_tower','video_cable_0']);
const targets=Object.freeze({zoom_trackball:'zoom',annotation_key:'add',primary_live_display:'select',side_live_display:'inspect'});
export function createRig(T,root,manifest,canvases){
 const nodes=Object.fromEntries(SOURCE_NAMES.map(k=>[k,root.getObjectByName(k)]));req(Object.values(nodes).every(Boolean)&&manifest.metrics.bytes===ORIGINAL.geometry.bytes,'Missing original named source geometry.');
 const sourceMeshes=[];root.traverse(o=>{if(o.isMesh){o.userData.original=true;sourceMeshes.push(o)}});req(sourceMeshes.length===50,'Exact source mesh draw structure required.');
 const textures=canvases.map(c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t});
 const planes={};Object.entries(SPECS).forEach(([id,[w,h]],i)=>{const key=i===0?'primary_live_display':'side_live_display',m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:textures[i],toneMapped:false}));m.name=key;m.userData.authoredLiveTexture=true;nodes[id].add(m);planes[key]=m});
 const sourceNameOf=o=>{for(let n=o;n&&n!==root;n=n.parent)if(SOURCE_NAMES.includes(n.name))return n.name;return o.name};
 const kindOf=o=>{for(let n=o;n&&n!==root;n=n.parent)if(targets[n.name])return n.name;return null};
 function hit(ray){if(!root.visible)return null;root.updateMatrixWorld(true);const h=ray.intersectObject(root,true).find(v=>{for(let o=v.object;o;o=o.parent)if(!o.visible)return false;return true});if(!h)return null;const kind=kindOf(h.object);return {name:h.object.name,kind,sourceName:kind??sourceNameOf(h.object),original:!!h.object.userData.original,authoredTexture:!!h.object.userData.authoredLiveTexture,point:h.point.toArray(),distance:h.distance,uv:h.uv?.toArray()??null}}
 function command(hit,s,model){if(!hit?.kind)return null;switch(targets[hit.kind]){case 'zoom':return {type:'zoom'};case 'add':return {type:'add'};case 'select':{if(!hit.uv)return null;const w=cellAtPixel(model,s,hit.uv[0]*PRIMARY.width,(1-hit.uv[1])*PRIMARY.height);return w?{type:'select',worldNm:w}:null}default:return null}}
 function anchorCandidates(){const out={};for(const [id,o] of Object.entries({...nodes,...planes})){if(!['zoom_trackball','annotation_key','primary_live_display','side_live_display','desk_top','keyboard_shell','compute_tower'].includes(id))continue;
  const points=[],box=new T.Box3().setFromObject(o),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  for(const [x,y,z] of [[0,.5,0],[0,0,.5],[0,0,0],[.25,0,.5],[-.25,0,.5],[0,.3,.5],[0,-.3,.5]])points.push(center.clone().add(new T.Vector3(x*size.x,y*size.y,z*size.z)));
  out[id]=points
 }return out}
 function update(){for(const t of textures)t.needsUpdate=true}
 function inspect(){root.updateMatrixWorld(true);return {sourceUUID:root.uuid,sourceVisible:root.visible,sourceMeshes:sourceMeshes.length,screenUUIDs:Object.fromEntries(Object.entries(planes).map(([k,v])=>[k,v.uuid])),screenWorld:Object.fromEntries(Object.entries(planes).map(([k,v])=>[k,v.getWorldPosition(new T.Vector3()).toArray()])),textureBindings:planes.primary_live_display.material.map.image===canvases[0]&&planes.side_live_display.material.map.image===canvases[1],anchors:Object.fromEntries(Object.entries(nodes).map(([k,v])=>[k,v.getWorldPosition(new T.Vector3()).toArray()])),originalDimensions:Object.fromEntries(['desk_top','zoom_trackball','annotation_key'].map(k=>[k,new T.Box3().setFromObject(nodes[k]).getSize(new T.Vector3()).toArray()])),sourceTransforms:sourceMeshes.map(m=>({uuid:m.uuid,name:m.name,matrix:m.matrixWorld.toArray()}))}}
 return Object.freeze({root,nodes,planes,textures,sourceMeshes,hit,command,anchorCandidates,update,inspect})
}
