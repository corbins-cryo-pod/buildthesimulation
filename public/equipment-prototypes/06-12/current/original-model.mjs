// Exact retained direct and historical geometry. No newly invented cabinet.
const fail=s=>{throw new Error(s)},ok=(x,s)=>{if(!x)fail(s)};
export const ASSETS=Object.freeze({
 direct:Object.freeze({path:'/equipment/06-12/microtester-g2.glb',bytes:38424,sha256:'80a2a7feff072e13b0ceb572bb0ebcd30d01fecc3fcc3b74371d3ce89603b0c9',nodes:57,meshes:17,draws:52,triangles:8436}),
 history:Object.freeze({path:'/simulations/crystal-palace/working-models/06-12.glb.gz',bytes:39039,sha256:'4ae329645f68f0604518721ef228be5ad927cf84d08ea39f36aa35db5fd582bc',decodedBytes:409512,decodedSHA256:'c52a24449b8971a90f36693395adc0931d2491e6046f0ae917fc7c34f519b10a',nodes:74,meshes:74,draws:74,triangles:5698})
});
export const SOLVER=Object.freeze({path:'/equipment/06-12/spring.mjs',bytes:3383,sha256:'032c155ed6dfefa3a0c7779bb59baadc62200f86732f0555df2968df475af1f5'});
const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
const idx=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
export async function verifyBytes(bytes,spec,digest){
 ok(bytes instanceof Uint8Array&&bytes.length===spec.bytes&&typeof digest==='function'&&await digest(bytes)===spec.sha256,'Original immutable source checksum differs.');return bytes
}
export async function decodeAsset(asset,bytes,digest,inflate){
 const s=ASSETS[asset];ok(s,'Unknown original source.');await verifyBytes(bytes,s,digest);
 if(asset==='history'){ok(typeof inflate==='function','Historical gzip decoder unavailable.');bytes=await inflate(bytes);await verifyBytes(bytes,{bytes:s.decodedBytes,sha256:s.decodedSHA256},digest)}
 const model=parseGLB(asset,bytes);

 return model
}
export function parseGLB(asset,bytes){
 const s=ASSETS[asset];ok(s&&bytes instanceof Uint8Array&&bytes.byteLength===(s.decodedBytes??s.bytes),'Invalid original GLB length.');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=i=>d.getUint32(i,true);
 ok(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.length,'Bad GLB header.');
 const jl=u(12),bo=20+jl,bin=bo+8;ok(jl%4===0&&u(16)===0x4e4f534a&&bin<=bytes.length&&u(bo+4)===0x004e4942&&bin+u(bo)===bytes.length,'Bad GLB chunks.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,bo)));
 ok(j.asset?.version==='2.0'&&j.buffers?.length===1&&j.buffers[0].byteLength<=u(bo)&&u(bo)-j.buffers[0].byteLength<=3&&!j.buffers[0].uri&&j.nodes.length===s.nodes&&j.meshes.length===s.meshes&&j.scenes.length===1,'Original GLB structure differs.');
 const bsize=j.buffers[0].byteLength,roots=j.scenes[j.scene??0].nodes;
 function bounds(v){ok(idx(v,j.bufferViews.length),'Invalid original buffer view.');const r=j.bufferViews[v],start=r.byteOffset??0,len=r.byteLength;ok(r.buffer===0&&Number.isInteger(start)&&start>=0&&Number.isInteger(len)&&len>0&&start+len<=bsize,'Original view out of bounds.');return {r,start,len}}
 function access(i,type,ct){
  ok(idx(i,j.accessors.length),'Missing original accessor.');const a=j.accessors[i];ok(a.type===type&&a.componentType===ct&&!a.sparse&&!a.normalized&&Number.isInteger(a.count)&&a.count>0,'Original source accessor differs.');
  const {r,start,len}=bounds(a.bufferView),dim={SCALAR:1,VEC2:2,VEC3:3}[type],unit=ct===5126?4:2,stride=r.byteStride??dim*unit,delta=a.byteOffset??0;
  ok(Number.isInteger(delta)&&delta>=0&&Number.isInteger(stride)&&stride>=dim*unit&&stride%unit===0&&delta+(a.count-1)*stride+dim*unit<=len,'Original accessor out of range.');
  const out=ct===5126?new Float32Array(a.count*dim):new Uint16Array(a.count*dim);
  for(let k=0;k<a.count;k++)for(let v=0;v<dim;v++){const off=bin+start+delta+k*stride+v*unit,q=ct===5126?d.getFloat32(off,true):d.getUint16(off,true);ok(Number.isFinite(q),'Nonfinite original data.');out[k*dim+v]=q}
  return out
 }
 const images=[];ok(!j.images&&!j.textures&&!j.extensionsUsed,'Unexpected original texture.');
 const mats=j.materials.map((m,i)=>{
  const p=m.pbrMetallicRoughness,tex=p.baseColorTexture,unlit=!!m.extensions?.KHR_materials_unlit,rgba=p.baseColorFactor??[1,1,1,1];
  ok(finite(rgba,4)&&Number.isFinite(p.metallicFactor)&&Number.isFinite(p.roughnessFactor)&&!p.metallicRoughnessTexture&&!m.normalTexture&&!m.occlusionTexture&&!m.emissiveTexture&&!tex,'Original material differs.');
  ok(!unlit,'Unexpected original unlit surface.');return {name:m.name??'Original embedded label',rgba,metal:p.metallicFactor,rough:p.roughnessFactor,double:m.doubleSided===true,blend:m.alphaMode==='BLEND',texture:tex?.index??null,unlit}
 });
 const meshes=j.meshes.map(m=>m.primitives.map((p,i)=>{
  ok((p.mode??4)===4&&idx(p.material,mats.length)&&!p.targets,'Invalid original triangle primitive.');
  const pos=access(p.attributes.POSITION,'VEC3',5126),norm=p.attributes.NORMAL===undefined?null:access(p.attributes.NORMAL,'VEC3',5126),uv=p.attributes.TEXCOORD_0===undefined?null:access(p.attributes.TEXCOORD_0,'VEC2',5126),indices=access(p.indices,'SCALAR',5123);
  ok((!norm||norm.length===pos.length)&&(!uv||uv.length===pos.length/3*2)&&indices.length%3===0&&indices.every(v=>v<pos.length/3)&&(mats[p.material].texture===null||uv),'Original geometry differs.');
  return {i,pos,norm,uv,indices,material:p.material}
 }));
 const nodes=j.nodes.map((n,i)=>{
  const name=n.name;
  ok(typeof name==='string'&&name&&(!n.children||Array.isArray(n.children)&&n.children.every(v=>idx(v,s.nodes)))&&(n.mesh===undefined||idx(n.mesh,s.meshes)),'Invalid original node.');
  let matrix=null,translation=null,rotation=null,scale=null;
  if(n.matrix){ok(finite(n.matrix,16)&&!n.translation&&!n.rotation&&!n.scale,'Invalid original matrix.');matrix=[...n.matrix]}
  else {translation=n.translation??[0,0,0];rotation=n.rotation??[0,0,0,1];scale=n.scale??[1,1,1];ok(finite(translation,3)&&finite(rotation,4)&&finite(scale,3),'Invalid original TRS.')}
  return {i,name,children:n.children??[],mesh:n.mesh,matrix,translation,rotation,scale}
 });
 const visited=new Set();function visit(i){ok(idx(i,s.nodes)&&!visited.has(i),'Original hierarchy is not a tree.');visited.add(i);nodes[i].children.forEach(visit)}
 ok(Array.isArray(roots),'Missing original scene roots.');roots.forEach(visit);ok(visited.size===nodes.length,'Original node roster incomplete.');
 const draws=nodes.reduce((n,x)=>n+(x.mesh===undefined?0:meshes[x.mesh].length),0),triangles=nodes.reduce((n,x)=>n+(x.mesh===undefined?0:meshes[x.mesh].reduce((a,p)=>a+p.indices.length/3,0)),0);
 ok(draws===s.draws&&triangles===s.triangles,'Original geometry counts differ.');
 if(asset==='direct')ok(nodes[0].name==='Device'&&nodes[53].name==='Detached_virtual_key_pad'&&nodes[45].name==='Virtual_motor_datum'&&nodes[47].name==='Virtual_follower'&&nodes[51].name==='Virtual_spring_strip'&&nodes[55].name==='Preview_toggle_key'&&nodes[56].name==='Run_virtual_trace_key','Original source action and movement roster differs.');
 else ok(nodes.every(n=>n.matrix)&&JSON.stringify(j.scenes[0].extras?.equipmentBounds)==='[-0.4600000011920929,0.92,-0.5750000002980232,0.1000000011920929,1.159999994635582,-0.4349999997019768]','Historical exact placement datum differs.');
 return {asset,roots,nodes,meshes,mats,images,draws,triangles,rigidOffset:asset==='history'?[.18,-.92,.505]:[0,0,0]}
}
const LABELS={Preview_toggle_key:'Original detached gold key: toggle dry virtual preview',Run_virtual_trace_key:'Original detached green key: compute dry virtual trace',Virtual_sensor_position:'Inert datum block; original dry teaching motion',Fictional_probe_tip_block:'Original virtual follower; not an OEM probe',Synthetic_spring_strip:'Original fictitious dry spring; not a biological specimen',No_live_optics_face:'Opaque dormant optical face; no imaging model',Camera_focus_collar_silhouette:'Passive optical collar silhouette',Dry_guard_floor:'Dry transparent guard, no fluid model',Raised_right_protective_column:'Original right actuator tower exterior, passive'};
export function sourceGeometry(T,m,textures=[]){
 ok(m&&textures.length===m.images.length&&textures.every(t=>t.isTexture),'Missing verified original label textures.');
 const root=new T.Group();root.name='Original_MicroTesterG2_'+m.asset;root.position.set(...m.rigidOffset);
 const mats=m.mats.map(q=>{
  const [r,g,b,a]=q.rgba,params={name:q.name,color:new T.Color().setRGB(r,g,b,T.LinearSRGBColorSpace),side:q.double?T.DoubleSide:T.FrontSide,opacity:a,transparent:q.blend,depthWrite:!q.blend};
  return q.unlit?new T.MeshBasicMaterial({...params,map:textures[q.texture],toneMapped:false}):new T.MeshStandardMaterial({...params,metalness:q.metal,roughness:q.rough})
 });
 const groups=m.nodes.map(n=>{const g=new T.Group();g.name=n.name;
  if(n.matrix){g.matrix.fromArray(n.matrix);g.matrixAutoUpdate=false}
  else{g.position.fromArray(n.translation);g.quaternion.fromArray(n.rotation);g.scale.fromArray(n.scale)}
  return g});
 const tags=new Map(),byName=new Map(),geos=new Map(),flat=new Map();
 for(const n of m.nodes){const g=groups[n.i];byName.set(n.name,g);n.children.forEach(i=>g.add(groups[i]));
  if(n.mesh!==undefined)for(const p of m.meshes[n.mesh]){
   const key=n.mesh+':'+p.i;let geometry=geos.get(key);if(!geometry){geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(p.pos,3));if(p.norm)geometry.setAttribute('normal',new T.BufferAttribute(p.norm,3));if(p.uv)geometry.setAttribute('uv',new T.BufferAttribute(p.uv,2));geometry.setIndex(new T.BufferAttribute(p.indices,1));if(!p.norm)geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();geos.set(key,geometry)}
   let material=mats[p.material];if(!p.norm&&material.isMeshStandardMaterial){if(!flat.has(p.material)){const c=material.clone();c.flatShading=true;flat.set(p.material,c)}material=flat.get(p.material)}
   const mesh=new T.Mesh(geometry,material);mesh.name=n.name+' / '+p.i;g.add(mesh);tags.set(mesh,Object.freeze({asset:m.asset,node:n.i,primitive:p.i,name:n.name,source:true,authored:false,action:m.asset==='direct'?(n.i===55?'togglePreview':n.i===56?'run':null):null,label:LABELS[n.name]??n.name.replaceAll('_',' ')+' · original source geometry'}))
  }
 }
 m.roots.forEach(i=>root.add(groups[i]));root.updateMatrixWorld(true);
 return {root,tags,byName,groups,draws:m.draws,triangles:m.triangles}
}
