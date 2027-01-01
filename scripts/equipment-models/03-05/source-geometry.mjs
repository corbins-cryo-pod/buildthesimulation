// Exact pinned original sources, Node geometry-only decoder; browser imagery is separately qualified.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS,createPhysical,views} from '../../../src/lib/equipment/03-05/physical-detail.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),need=(q,m)=>{if(!q)throw Error(m)};
export async function loadSources(){
 const a=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),raw=gunzipSync(z);
 need(a.length===PINS.direct.bytes&&sha(a)===PINS.direct.sha&&z.length===PINS.history.bytes&&sha(z)===PINS.history.sha&&raw.length===PINS.history.rawBytes&&sha(raw)===PINS.history.rawSha,'Exact pinned source bytes');
 need(raw.readUInt32LE(0)===0x46546c67&&raw.readUInt32LE(4)===2&&raw.readUInt32LE(8)===raw.length,'Historical GLB');
 const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n).toString()),bin=raw.subarray(28+n),images=(j.images??[]).map(im=>{const b=j.bufferViews[im.bufferView],p=bin.subarray(b.byteOffset??0,(b.byteOffset??0)+b.byteLength);need(im.mimeType==='image/png'&&p.toString('ascii',12,16)==='IHDR','exact source PNG');return {bytes:p,sha256:sha(p),width:p.readUInt32BE(16),height:p.readUInt32BE(20)}});
 need(j.nodes.length===165&&JSON.parse(a.subarray(20,20+a.readUInt32LE(12)).toString()).nodes.length===12&&images.length===2,'Exact source node/image roster');
 globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),i=images.findIndex(x=>x.bytes.equals(b));need(i>=0,'Exact historical embedded image');return {width:images[i].width,height:images[i].height,sourceImage:i,close(){}}};
 const direct=(await new GLTFLoader().parseAsync(ab(a),'')).scene,history=(await new GLTFLoader().parseAsync(ab(raw),'')).scene;
 const physical=createPhysical();physical.attachIdentity(history);return {direct,history,images,physical}
}
function field(p,fmt){if(!p)return null;const a=new Uint8Array(p.count*p.itemSize*4),v=new DataView(a.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite actual geometry');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'exact index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:a.length,sha256:sha(a)}}
function mat(m){return {name:m.name,color:m.color?.toArray()??[.5,.5,.5],hex:m.color?.getHexString()??'808080',metal:m.metalness??0,rough:m.roughness??.6,opacity:m.transparent?m.opacity:1,sourceImage:m.map?.image?.sourceImage??null,side:m.side}}
function traverse(root,full=false){const rows=[];root.updateMatrixWorld(true);function walk(o,path,visible){if(o.isMesh){const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,ix=g.index,m=o.material;
 const rec={path,name:o.name,part:o.userData.part??null,action:o.userData.action??null,matrix:o.matrixWorld.elements.slice(),visible:o.visible&&visible,position:field(p,'f32'),normal:field(g.attributes.normal,'f32'),uv:field(uv,'f32'),index:field(ix,'u32'),material:Array.isArray(m)?m.map(mat):mat(m)};
 if(full){rec.positions=[];rec.uvs=[];for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);rec.positions.push(v.x,-v.z,v.y);if(uv)rec.uvs.push(uv.getX(i),uv.getY(i))}rec.indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i);rec.label=o.userData.label??null}
 rows.push(rec)}o.children.forEach((ch,i)=>walk(ch,path.concat(i),visible&&o.visible))}walk(root,[],true);return rows}
export function geometryRows(root){return traverse(root,false)}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const {direct,history,physical:p,images}=await loadSources(),closed={...p.state};const modes={direct:traverse(direct,true),history:traverse(history,true),enhanced:traverse(p.root,true)};p.apply({...closed,guard:1});modes.enhancedParked=traverse(p.root,true);p.apply({...closed,guard:1,lid:1});modes.enhancedOpen=traverse(p.root,true);p.apply({...closed,door:1});modes.enhancedDoor=traverse(p.root,true);
 const manifest=Object.fromEntries(Object.entries(modes).map(([k,rs])=>[k,rs.map(({positions,uvs,indices,label,...row})=>({...row,material:Array.isArray(row.material)?row.material.map(m=>({...m,color:undefined})):{...row.material,color:undefined},label}))]));const counts=Object.fromEntries(Object.entries(modes).map(([k,rs])=>[k,{meshes:rs.length,triangles:rs.reduce((n,q)=>n+q.indices.length/3,0)}]));
 const meta={pins:PINS,counts,images:images.map(({bytes,...i})=>i),views,manifest,scope:'Pinned source and actual source geometry only; no native, physical, process, calibration or headset claim.'};writeFileSync(process.argv[2],JSON.stringify(meta));if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({models:modes,views,images:images.map(({bytes,...i})=>({...i,base64:bytes.toString('base64')}))}));console.log(JSON.stringify(counts))
}
