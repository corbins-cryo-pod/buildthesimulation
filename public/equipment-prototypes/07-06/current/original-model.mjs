// Exact retained direct and historical geometry. No newly invented cabinet.
const fail=s=>{throw new Error(s)},ok=(x,s)=>{if(!x)fail(s)};
export const ASSETS=Object.freeze({
 direct:Object.freeze({path:'/equipment/07-06/eppendorf-5810r-static.glb',bytes:111020,sha256:'f177f0e6cc871c7f369509c5a868e281469e3efe5c2a9759e2b40613b2ec85a2',nodes:44,meshes:42,draws:42,triangles:1400}),
 history:Object.freeze({path:'/simulations/crystal-palace/working-models/07-06.glb.gz',bytes:91015,sha256:'a3ea84ac1a65070d01d2d773d82db8d0578cc8157b9846b9c8a576217ff4315a',decodedBytes:606876,decodedSHA256:'e119b4acc79126ab8df33c15125b89ae5e33663b3c7ee201aa6739b7248356f4',nodes:11,meshes:11,draws:11,triangles:9389})
});
export const SOLVER=Object.freeze({path:'/equipment/07-06/solver.mjs',bytes:1686,sha256:'7c5a3bfecfccfcecd572a906e9b04a8d5b8c7ecabf9970bbfb4ec828f2db21a2'});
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
  const pos=access(p.attributes.POSITION,'VEC3',5126),norm=p.attributes.NORMAL===undefined?null:access(p.attributes.NORMAL,'VEC3',5126),uv=p.attributes.TEXCOORD_0===undefined?null:access(p.attributes.TEXCOORD_0,'VEC2',5126),indices=p.indices===undefined?null:access(p.indices,'SCALAR',5123);
  ok((!norm||norm.length===pos.length)&&(!uv||uv.length===pos.length/3*2)&&(indices?indices.length%3===0&&indices.every(v=>v<pos.length/3):pos.length%9===0)&&(mats[p.material].texture===null||uv),'Original geometry differs.');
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
 const draws=nodes.reduce((n,x)=>n+(x.mesh===undefined?0:meshes[x.mesh].length),0),triangles=nodes.reduce((n,x)=>n+(x.mesh===undefined?0:meshes[x.mesh].reduce((a,p)=>a+(p.indices?p.indices.length/3:p.pos.length/9),0)),0);
 ok(draws===s.draws&&triangles===s.triangles,'Original geometry counts differ.');
 if(asset==='direct')ok(nodes[37].name==='instrument_anchor'&&nodes[42].name==='detached_statics_screen_anchor'&&nodes[43].name==='detached_statics_badge'&&nodes[37].children.length===37&&meshes.every(ps=>ps.every(p=>p.indices)),'Original closed body and separate teaching monitor roster differs.');
 else ok(nodes.every(n=>n.matrix)&&JSON.stringify(j.scenes[0].extras?.equipmentBounds)==='[-0.3499999940395355,0.9205,-1.5539999902248383,0.3499999940395355,1.2654999988079072,-0.9451799984018554]'&&meshes.filter(ps=>ps.some(p=>!p.indices)).length===5,'Historical exact installed placement datum differs.');
 return {asset,roots,nodes,meshes,mats,images,draws,triangles,rigidOffset:asset==='history'?[0,-.9205,1.25]:[0,0,0]}
}
const LABELS={instrument_anchor:'Original closed cabinet',closed_left_lid_opaque:'Original opaque fixed lid. No access or internal geometry.',console_display_blank:'Inactive original console. No controls or readouts.',right_lower_refrigerated_variant_shell:'Wider 5810 R right exterior. Refrigeration not modeled.',detached_statics_badge:'Original detached teaching badge: switch the separate static card.',detached_monitor_glass:'Original passive monitor glass, unrelated to device.',closed_opaque_lid_insert:'Inert cosmetic lid insert.'};
export function sourceGeometry(T,m,textures=[]){
 ok(m&&textures.length===m.images.length&&textures.every(t=>t.isTexture),'Missing verified original label textures.');
 const root=new T.Group();root.name='Original_Eppendorf5810R_'+m.asset;root.position.set(...m.rigidOffset);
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
   const key=n.mesh+':'+p.i;let geometry=geos.get(key);if(!geometry){geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(p.pos,3));if(p.norm)geometry.setAttribute('normal',new T.BufferAttribute(p.norm,3));if(p.uv)geometry.setAttribute('uv',new T.BufferAttribute(p.uv,2));if(p.indices)geometry.setIndex(new T.BufferAttribute(p.indices,1));if(!p.norm)geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();geos.set(key,geometry)}
   let material=mats[p.material];if(!p.norm&&material.isMeshStandardMaterial){if(!flat.has(p.material)){const c=material.clone();c.flatShading=true;flat.set(p.material,c)}material=flat.get(p.material)}
   const mesh=new T.Mesh(geometry,material);mesh.name=n.name+' / '+p.i;g.add(mesh);tags.set(mesh,Object.freeze({asset:m.asset,node:n.i,primitive:p.i,name:n.name,source:true,authored:false,action:m.asset==='direct'?(n.i===43?'cycle':null):null,label:LABELS[n.name]??n.name.replaceAll('_',' ')+' · original source geometry'}))
  }
 }
 m.roots.forEach(i=>root.add(groups[i]));root.updateMatrixWorld(true);
 return {root,tags,byName,groups,draws:m.draws,triangles:m.triangles}
}
