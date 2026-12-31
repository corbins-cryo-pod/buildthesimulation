// Exact immutable direct and historical source geometry, no generated shells.
export const ASSETS=Object.freeze({
 direct:Object.freeze({path:'/equipment/12-03/lsm980-static.glb',bytes:129168,sha256:'04c851f8b758a419de0a7856152c2308c0359e8bf0260c3a6a1cfc5d5ed568d7',git:'3aff0357fe6ffe92b9a49fc7cecfb7915126346a',nodes:58,primitives:57,triangles:1452}),
 history:Object.freeze({path:'/simulations/crystal-palace/working-models/12-03.glb.gz',bytes:79659,sha256:'3d51e060db8d5991be39618717cac2b4e396bec4d836e5770e943bfe3008108f',git:'80e8606887be4297b37a3595858c14bcc62e8116',decodedBytes:579528,decodedSHA256:'c8c9bcd1ca656c6349550468cda4ca0491edf673ad16a4a5a67c6f801bffaf77',nodes:120,primitives:120,triangles:9947})
});
const fail=s=>{throw Error(s)};
const ok=(c,s)=>{if(!c)fail(s)};
const finite=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
const typed=(a,n)=>Number.isInteger(a)&&a>=0&&a<n;
const hex=x=>Array.from(new Uint8Array(x),z=>z.toString(16).padStart(2,'0')).join('');
export async function verifyBytes(bytes,expected,digest){
 ok(bytes instanceof Uint8Array&&bytes.length===expected.bytes,'Wrong source length.');
 ok(typeof digest==='function'&&await digest(bytes)===expected.sha256,'Wrong source SHA-256.');
 return bytes;
}
export async function decodeAsset(asset,bytes,digest,inflateGzip){
 const spec=ASSETS[asset];ok(!!spec,'Unknown asset.');await verifyBytes(bytes,spec,digest);
 if(asset==='history'){
  ok(typeof inflateGzip==='function','Historical source decoder unavailable.');
  bytes=await inflateGzip(bytes);await verifyBytes(bytes,{bytes:spec.decodedBytes,sha256:spec.decodedSHA256},digest);
 }
 return parseGLB(asset,bytes);
}
function shape(n){
 ok(!(n.children?.length),'Unexpected hierarchy.');
 if(n.matrix){ok(finite(n.matrix,16)&&!n.translation&&!n.rotation&&!n.scale,'Invalid source matrix.');return {matrix:[...n.matrix]}}
 let t=n.translation??[0,0,0],q=n.rotation??[0,0,0,1],s=n.scale??[1,1,1];
 ok(finite(t,3)&&finite(q,4)&&finite(s,3),'Invalid source transform.');
 return {translation:[...t],rotation:[...q],scale:[...s]};
}
export function transformPoint(p,n){
 if(n.matrix){let m=n.matrix;return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
 let [x,y,z]=p.map((v,i)=>v*n.scale[i]),[qx,qy,qz,qw]=n.rotation;
 let tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);
 return [x+qw*tx+qy*tz-qz*ty,y+qw*ty+qz*tx-qx*tz,z+qw*tz+qx*ty-qy*tx].map((v,i)=>v+n.translation[i]);
}
function bounds(positions,transform){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i+=3){const p=transformPoint([positions[i],positions[i+1],positions[i+2]],transform);for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}}
 return {min,max};
}
export function parseGLB(asset,bytes){
 const spec=ASSETS[asset];ok(spec&&bytes instanceof Uint8Array&&bytes.byteLength===(spec.decodedBytes??spec.bytes),'Unexpected asset bytes.');
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=i=>dv.getUint32(i,true);
 ok(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.byteLength,'Invalid GLB header.');
 const jlen=u(12),bo=20+jlen;
 ok(u(16)===0x4e4f534a&&jlen%4===0&&bo+8<=bytes.byteLength&&u(bo+4)===0x004e4942&&bo+8+u(bo)===bytes.byteLength,'Invalid GLB chunks.');
 const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,bo)));
 const bin=bo+8,blen=u(bo);
 ok(j.asset?.version==='2.0'&&j.buffers?.length===1&&typed(j.scene,j.scenes.length)&&j.scenes[j.scene].nodes.length===spec.nodes&&j.nodes.length===spec.nodes&&j.buffers[0].byteLength<=blen&&blen-j.buffers[0].byteLength<=3&&!j.buffers[0].uri,'Wrong source model structure.');
 ok(new Set(j.scenes[j.scene].nodes).size===spec.nodes&&j.scenes[j.scene].nodes.every(x=>typed(x,spec.nodes)),'Unexpected scene roster.');
 function accessor(i,type,ct){
  ok(typed(i,j.accessors.length),'Missing source accessor.');let a=j.accessors[i];ok(a.type===type&&a.componentType===ct&&!a.sparse&&!a.normalized&&typed(a.bufferView,j.bufferViews.length)&&Number.isInteger(a.count)&&a.count>0,'Invalid source accessor.');
  let v=j.bufferViews[a.bufferView],dims={SCALAR:1,VEC2:2,VEC3:3}[type],unit=ct===5126?4:2,stride=v.byteStride??dims*unit,start=(v.byteOffset??0)+(a.byteOffset??0),stop=start+(a.count-1)*stride+dims*unit;
  ok(v.buffer===0&&Number.isInteger(stride)&&stride>=dims*unit&&stride%unit===0&&Number.isInteger(start)&&start>=0&&stop<=(v.byteOffset??0)+v.byteLength&&stop<=j.buffers[0].byteLength,'Out-of-bounds source accessor.');
  let arr=ct===5126?new Float32Array(a.count*dims):new Uint16Array(a.count*dims);
  for(let n=0;n<a.count;n++)for(let d=0;d<dims;d++){let off=bin+start+n*stride+d*unit,z=ct===5126?dv.getFloat32(off,true):dv.getUint16(off,true);ok(Number.isFinite(z),'Nonfinite source data.');arr[n*dims+d]=z}
  return arr;
 }
 const material=j.materials.map(m=>{
  let p=m.pbrMetallicRoughness;ok(p&&finite(p.baseColorFactor,4)&&Number.isFinite(p.metallicFactor)&&Number.isFinite(p.roughnessFactor)&&!p.baseColorTexture&&!m.normalTexture&&!m.occlusionTexture&&!m.emissiveTexture,'Unexpected source material.');
  return {name:m.name,baseColorFactor:[...p.baseColorFactor],metallicFactor:p.metallicFactor,roughnessFactor:p.roughnessFactor,doubleSided:m.doubleSided===true};
 });
 let primitives=0,triangles=0;
 const nodes=j.nodes.map((n,i)=>{
  ok(typeof n.name==='string'&&!!n.name,'Missing source node name.');
  const tr=shape(n),parts=[];
  if(n.mesh!==undefined){
   ok(typed(n.mesh,j.meshes.length),'Invalid source mesh.');
   for(let [k,p] of j.meshes[n.mesh].primitives.entries()){
    ok((p.mode??4)===4&&typed(p.material,material.length)&&!p.targets,'Invalid source primitive.');
    let pos=accessor(p.attributes.POSITION,'VEC3',5126),norm=accessor(p.attributes.NORMAL,'VEC3',5126),uv=p.attributes.TEXCOORD_0===undefined?null:accessor(p.attributes.TEXCOORD_0,'VEC2',5126),idx=accessor(p.indices,'SCALAR',5123);
    ok(norm.length===pos.length&&(!uv||uv.length===pos.length/3*2)&&idx.length%3===0&&idx.every(x=>x<pos.length/3),'Invalid primitive topology.');
    primitives++;triangles+=idx.length/3;
    parts.push({index:k,positions:pos,normals:norm,uv,indices:idx,material:p.material,bounds:bounds(pos,tr)});
   }
  }
  return {asset,index:i,name:n.name,transform:tr,parts,action:asset==='direct'&&n.name==='plane_select_overlay'?'cycle':null};
 });
 ok(primitives===spec.primitives&&triangles===spec.triangles,'Original source primitive/triangle roster differs.');
 const name=asset==='direct'?'large_active_tabletop':'12-03_·_large_active_tabletop',table=nodes.filter(n=>n.name===name);
 ok(table.length===1&&table[0].parts.length===1,'Missing metric source anchor.');
 const tab=table[0].parts[0].bounds;
 const dims=tab.max.map((v,i)=>v-tab.min[i]);ok(Math.abs(dims[0]-1.2)<1e-5&&Math.abs(dims[2]-.9)<1e-5&&Math.abs(tab.max[1]-.86)<1e-5,'Metric table anchor differs.');
 const center=[(tab.min[0]+tab.max[0])/2,0,(tab.min[2]+tab.max[2])/2];
 return {asset,nodes,material,primitives,triangles,table:tab,tableCenter: center,rigidOffset:asset==='history'?[-center[0],0,-center[2]]:[0,0,0]};
}
