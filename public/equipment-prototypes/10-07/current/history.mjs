import {HISTORICAL,fetchExact,verifyBytes} from './identity.mjs';
const req=(x,m)=>{if(!x)throw Error(m)};
export async function decodeHistorical(T,bytes,canContinue=()=>true,decodeImage=blob=>createImageBitmap(blob,{imageOrientation:'none'})){
 await verifyBytes(bytes,HISTORICAL.decoded);if(!canContinue())return null;
 const d=new DataView(bytes),len=d.getUint32(12,true);
 req(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.byteLength&&len===61592&&d.getUint32(16,true)===0x4e4f534a&&d.getUint32(20+len,true)===HISTORICAL.binary.bytes&&d.getUint32(24+len,true)===0x004e4942,'Unexpected original historical container.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.slice(20,20+len))),bin=bytes.slice(28+len);await verifyBytes(bin,HISTORICAL.binary);if(!canContinue())return null;
 req(j.asset.version==='2.0'&&j.nodes.length===54&&j.meshes.length===54&&j.materials.length===20&&j.accessors.length===183&&j.buffers.length===1&&j.buffers[0].byteLength===bin.byteLength&&j.scenes.length===1&&j.scenes[0].nodes.length===54&&j.images.length===1&&j.textures.length===1&&j.samplers.length===1&&j.images[0].mimeType==='image/png'&&j.images[0].bufferView===183&&j.textures[0].source===0&&j.textures[0].sampler===0&&JSON.stringify(j.extensionsUsed)==='["KHR_materials_unlit"]','Unexpected separate installed source topology.');
 const img=j.bufferViews[j.images[0].bufferView],png=bin.slice(img.byteOffset??0,(img.byteOffset??0)+img.byteLength);await verifyBytes(png,HISTORICAL.texture);if(!canContinue())return null;
 const bitmap=await decodeImage(new Blob([png],{type:'image/png'}));if(!canContinue()){bitmap.close?.();return null}req(bitmap.width===HISTORICAL.texture.width&&bitmap.height===HISTORICAL.texture.height,'Historical original texture size mismatch.');
 const texture=new T.Texture(bitmap);texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
 const mats=j.materials.map((m,i)=>{const p=m.pbrMetallicRoughness??{},co=p.baseColorFactor??[1,1,1,1],common={name:m.name??'Historical material '+i,color:new T.Color(...co.slice(0,3)),opacity:co[3],transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide,map:p.baseColorTexture?texture:null};return m.extensions?.KHR_materials_unlit?new T.MeshBasicMaterial(common):new T.MeshStandardMaterial({...common,metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1})});
 const attr=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],offset=(v.byteOffset??0)+(a.byteOffset??0);req(v.buffer===0&&!a.sparse&&!a.normalized&&(a.byteOffset??0)===0,'Unexpected installed accessor.');if(a.componentType===5123&&a.type==='SCALAR'&&!v.byteStride){const pad=v.byteLength-a.count*2;req(pad===0||([68,119].includes(i)&&pad===2&&new DataView(bin).getUint16(offset+a.count*2,true)===0),'Unexpected installed index padding.');return new T.BufferAttribute(new Uint16Array(bin,offset,a.count),1)};const n=a.type==='VEC3'?3:a.type==='VEC2'?2:0;req(a.componentType===5126&&n&&v.byteStride===n*4&&v.byteLength===a.count*n*4,'Unexpected installed float attributes.');return new T.BufferAttribute(new Float32Array(bin,offset,a.count*n),n)};
 const historical=new T.Group();historical.name='Separate original installed static MP-285/T geometry';let triangles=0,draws=0;
 for(const i of j.scenes[0].nodes){const n=j.nodes[i];req(n.matrix?.length===16&&!n.children?.length&&Number.isInteger(n.mesh),'Unexpected original installed rigid hierarchy.');const g=new T.Group();g.name=n.name??'Historical original node '+i;g.userData={historical:true,sourceNode:g.name};g.matrix.fromArray(n.matrix);g.matrixAutoUpdate=false;
  for(const p of j.meshes[n.mesh].primitives){req((p.mode??4)===4&&p.attributes.POSITION!==undefined&&p.attributes.NORMAL!==undefined,'Unexpected original installed primitive.');const geo=new T.BufferGeometry();geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));if(p.attributes.TEXCOORD_0!==undefined)geo.setAttribute('uv',attr(p.attributes.TEXCOORD_0));if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mats[p.material]);mesh.name=g.name+' · original';mesh.userData={original:false,historical:true,sourceName:g.name,sourcePrimitive:0};g.add(mesh);draws++;triangles+=(geo.index?.count??geo.attributes.position.count)/3}historical.add(g)}
 req(draws===54&&triangles===28458,'Installed original exact draw/triangle mismatch.');historical.updateMatrixWorld(true);return {group:historical,texture,draws,triangles,originalBounds:new T.Box3().setFromObject(historical)}
}
export async function loadHistorical(T,fetcher=fetch,canContinue=()=>true){
 const raw=await fetchExact(HISTORICAL.gzip,fetcher);if(!canContinue())return null;
 const decoded=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(!canContinue())return null;
 return decodeHistorical(T,decoded,canContinue)
}
export function alignHistorical(T,history,direct){
 const a=history.originalBounds,b=new T.Box3().setFromObject(direct),ac=a.getCenter(new T.Vector3()),bc=b.getCenter(new T.Vector3());
 // Translation only: common home-model center X/Z and floor datum Y. No
 // scale, fitted bounding box, orientation correction, or mesh graft.
 const translation=[bc.x-ac.x,b.min.y-a.min.y,bc.z-ac.z];history.group.position.fromArray(translation);history.group.updateMatrixWorld(true);
 return {translation,originalBounds:[a.min.toArray(),a.max.toArray()],alignedBounds:[...(()=>{const q=new T.Box3().setFromObject(history.group);return [q.min.toArray(),q.max.toArray()]})()],scale:[1,1,1],rotation:[0,0,0,1],draws:history.draws,triangles:history.triangles,textureSize:[HISTORICAL.texture.width,HISTORICAL.texture.height]}
}
