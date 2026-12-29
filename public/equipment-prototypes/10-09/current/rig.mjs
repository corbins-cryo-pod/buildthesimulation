import {ORIGINAL,PORTS,SAMPLE,fetchExact,verifyBytes} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
const keys=['face','rear','rack','feet','port_A','port_B','port_C','port_D','head_A','red_lead_A','head_B','red_lead_B','head_C','red_lead_C'];
export const CONTROLS=Object.freeze([...['A','B','C','D'].map(k=>'port_'+k),...['A','B','C'].flatMap(k=>['head_'+k,'red_lead_'+k])]);
export async function decodeOriginal(T,buffer){
 await verifyBytes(buffer,ORIGINAL.geometry);
 const v=new DataView(buffer),n=v.getUint32(12,true),start=20+n+8;
 req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength&&v.getUint32(16,true)===0x4e4f534a&&v.getUint32(20+n+4,true)===0x004e4942,'Unexpected exact source GLB structure.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 req(j.nodes.length===14&&j.meshes.length===14&&j.materials.length===14&&j.buffers.length===1&&!j.images?.length&&!j.animations?.length&&!j.extensionsUsed?.length&&j.nodes.map(n=>n.name).join(',')===keys.join(','),'Unexpected exact source topology.');
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,a=p.baseColorFactor[3];return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor,opacity:a,transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,SCALAR:1}[a.type];req(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 let draws=0,triangles=0;
 const nodes=j.nodes.map(d=>{const o=new T.Group();o.name=d.name;o.userData.sourceNode=true;o.userData.originalExtras=d.extras??null;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);
  if(d.mesh!==undefined)for(const [i,p]of j.meshes[d.mesh].primitives.entries()){
   req((p.mode===undefined||p.mode===4)&&Object.keys(p.attributes).join(',')==='POSITION,NORMAL'&&p.indices!==undefined,'Unexpected original primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('normal',attr(p.attributes.NORMAL));g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[p.material]);mesh.name=d.name+'__source_'+i;mesh.userData.original=true;o.add(mesh);draws++;triangles+=g.index.count/3
  }return o});
 for(const [i,d] of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);
 const root=new T.Group();root.name='Intan_RHS_M4200_source_10-09';for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 req(draws===46&&triangles===4748,'Original indexed topology mismatch.');
 root.userData.original=Object.freeze({nodes:nodes.length,meshes:j.meshes.length,draws,triangles,materials:materials.length,sourceNormals:true});return root
}
export async function loadOriginal(T,fetcher=fetch){return decodeOriginal(T,await fetchExact(ORIGINAL.geometry,fetcher))}
export function createRig(T,root,manifest,{canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const nodes=Object.fromEntries(keys.map(k=>{const m=root.children.filter(o=>o.name===k&&o.userData.sourceNode);req(m.length===1,'Missing or ambiguous original node '+k);return [k,m[0]]}));
 const box=o=>new T.Box3().setFromObject(o);root.updateMatrixWorld(true);
 const sourceBounds=box(root),sourceEnvelope={min:sourceBounds.min.toArray(),max:sourceBounds.max.toArray(),size:sourceBounds.getSize(new T.Vector3()).toArray()};
 for(const [k,v] of Object.entries(manifest.anchors)){const node=nodes[k];req(node&&node.position.toArray().every((x,i)=>x===v.at[i])&&node.userData.originalExtras.action===v.action,'Original anchor mismatch '+k)}
 const sourceTransforms=Object.fromEntries(keys.map(k=>[k,{position:nodes[k].position.toArray(),quaternion:nodes[k].quaternion.toArray(),scale:nodes[k].scale.toArray()}]));
 const plaques=[];
 // Small authored removable teaching legends, not a reproduced manufacturer
 // serial label. The plaque above each front port leaves its source aperture.
 function plaque(name,text,w,h,at,top=false){
  if(!canvasFactory)return;
  const c=canvasFactory();c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');
  req(ctx,'Teaching label canvas unavailable.');ctx.fillStyle='#292824';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#e8dcc2';ctx.font='bold '+Math.floor(c.height*.58)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));p.position.fromArray(at);if(top)p.rotation.x=-Math.PI/2;p.name='Authored_'+name;p.userData.authored=true;root.add(p);plaques.push(p)
 }
 plaque('instrument_ID','Intan RHS M4200 · virtual',.175,.019,[0,.0482,.018],true);
 for(const k of 'ABCD')plaque('port_'+k+'_legend','RHS '+k,.025,.007,[nodes['port_'+k].position.x,.0433,.1055]);
 // View-only selection outlines, not hardware LEDs, not electrical state.
 const outlines=Object.fromEntries(CONTROLS.map(k=>{const b=box(nodes[k]),h=new T.Box3Helper(b,0xc49a57);h.name='Authored_selection_outline_'+k;h.userData.presentation=true;h.visible=false;root.add(h);return [k,h]}));
 function project(s){for(const [k,h] of Object.entries(outlines))h.visible=k.endsWith('_'+s.selected[0]);root.updateMatrixWorld(true)}
 function controlOf(o){for(let p=o;p&&p!==root;p=p.parent)if(p.userData.sourceNode&&CONTROLS.includes(p.name))return p.name;return null}
 function hit(ray){const h=ray.intersectObject(root,true).find(h=>{if(!h.object.isMesh)return false;for(let p=h.object;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false});return h?{name:h.object.name,kind:controlOf(h.object),distance:h.distance}:null}
 // Candidates are vertices/triangle centers from the source mesh, not a
 // broad hidden activation proxy. The actual whole-rig nearest hit is final.
 const points={};for(const k of CONTROLS){
  const list=[];nodes[k].traverse(o=>{if(!o.isMesh||!o.userData.original)return;const p=o.geometry.attributes.position,index=o.geometry.index,step=Math.max(3,Math.ceil(index.count/84/3)*3);
   for(let i=0;i+2<index.count;i+=step){const a=new T.Vector3().fromBufferAttribute(p,index.getX(i)),b=new T.Vector3().fromBufferAttribute(p,index.getX(i+1)),c=new T.Vector3().fromBufferAttribute(p,index.getX(i+2));a.add(b).add(c).multiplyScalar(1/3);list.push(o.localToWorld(a))}
  });points[k]=list;
 }
 function anchorCandidates(){return Object.fromEntries(Object.entries(points).map(([k,v])=>[k,v.map(p=>p.clone())]))}
 function inspect(s){
  root.updateMatrixWorld(true);return {topology:root.userData.original,sourceSHA256:ORIGINAL.geometry.sha256,sourceEnvelope,rootScale:root.scale.toArray(),sampleId:SAMPLE.sampleId,sourceBodyCount:root.children.filter(o=>o.userData.sourceNode).length,sourceTransforms:Object.fromEntries(keys.map(k=>[k,{position:nodes[k].position.toArray(),quaternion:nodes[k].quaternion.toArray(),scale:nodes[k].scale.toArray()}])),sourceUnmoved:JSON.stringify(sourceTransforms)===JSON.stringify(Object.fromEntries(keys.map(k=>[k,{position:nodes[k].position.toArray(),quaternion:nodes[k].quaternion.toArray(),scale:nodes[k].scale.toArray()}]))),connections:[...'ABCD'].map(k=>({portId:'RHS-'+k,portNode:nodes['port_'+k].name,headstageId:PORTS[k]?.headstageId??null,headstageNode:nodes['head_'+k]?.name??null,leadNode:nodes['red_lead_'+k]?.name??null,capacity:PORTS[k]?.capacity??0,sourcePortUUID:nodes['port_'+k].uuid,sourceHeadUUID:nodes['head_'+k]?.uuid??null,sourceLeadUUID:nodes['red_lead_'+k]?.uuid??null,selected:s.selected[0]===k,physicalConnected:false})),selected:s.selected,hardwareConnected:false,stimulationDelivered:false,measuredBiology:false,sourceConnectorCosmetic:true,sourceCableLengthIllustrative:true,authoredPlaques:plaques.map(p=>p.name)}
 }
 return Object.freeze({root,nodes,project,inspect,hit,anchorCandidates,sourceBounds})
}
export function command(kind){return CONTROLS.includes(kind)?{type:'select',channelId:kind.slice(-1)+'-01'}:null}
