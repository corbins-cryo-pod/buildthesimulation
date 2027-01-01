// Exact pinned original sources, Node geometry-only decoder; browser imagery is separately qualified.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS,createPhysical,views,maxDoor,zero} from '../../../src/lib/equipment/03-06/physical-detail.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),need=(q,m)=>{if(!q)throw Error(m)};
export async function loadSources(){
 const a=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url),raw=gunzipSync(z);
 need(a.length===PINS.direct.bytes&&sha(a)===PINS.direct.sha&&z.length===PINS.history.bytes&&sha(z)===PINS.history.sha&&raw.length===PINS.history.rawBytes&&sha(raw)===PINS.history.rawSha,'Exact pinned source bytes');
 need(raw.readUInt32LE(0)===0x46546c67&&raw.readUInt32LE(4)===2&&raw.readUInt32LE(8)===raw.length,'Historical GLB');
 const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n).toString()),bin=raw.subarray(28+n),images=(j.images??[]).map(im=>{const b=j.bufferViews[im.bufferView],p=bin.subarray(b.byteOffset??0,(b.byteOffset??0)+b.byteLength);need(im.mimeType==='image/png'&&p.toString('ascii',12,16)==='IHDR','exact source PNG');return {bytes:p,sha256:sha(p),width:p.readUInt32BE(16),height:p.readUInt32BE(20)}});
 need(j.nodes.length===233&&JSON.parse(a.subarray(20,20+a.readUInt32LE(12)).toString()).nodes.length===95&&images.length===3,'Exact source node/image roster');
 globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),i=images.findIndex(x=>x.bytes.equals(b));need(i>=0,'Exact historical embedded image');return {width:images[i].width,height:images[i].height,sourceImage:i,close(){}}};
 const direct=(await new GLTFLoader().parseAsync(ab(a),'')).scene,history=(await new GLTFLoader().parseAsync(ab(raw),'')).scene;
 return {direct,history,images,physical:createPhysical()}
}
function field(p,fmt){if(!p)return null;const a=new Uint8Array(p.count*p.itemSize*4),v=new DataView(a.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite actual geometry');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'exact index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:a.length,sha256:sha(a)}}
function mat(m){return {name:m.name,color:m.color?.toArray()??[.5,.5,.5],hex:m.color?.getHexString()??'808080',metal:m.metalness??0,rough:m.roughness??.6,opacity:m.transparent?m.opacity:1,sourceImage:m.map?.image?.sourceImage??null,side:m.side}}
function traverse(root,full=false){const rows=[];root.updateMatrixWorld(true);function walk(o,path,visible){if(o.isMesh){const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,ix=g.index,m=o.material;
 const rec={path,name:o.name,part:o.userData.owner??null,action:o.userData.action??null,matrix:o.matrixWorld.elements.slice(),visible:o.visible&&visible,position:field(p,'f32'),normal:field(g.attributes.normal,'f32'),uv:field(uv,'f32'),index:field(ix,'u32'),material:Array.isArray(m)?m.map(mat):mat(m)};
 if(full){rec.positions=[];rec.normals=[];rec.uvs=[];const na=g.attributes.normal,nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);rec.positions.push(v.x,-v.z,v.y);if(na){const d=new T.Vector3().fromBufferAttribute(na,i).applyNormalMatrix(nm);rec.normals.push(d.x,-d.z,d.y)}if(uv)rec.uvs.push(uv.getX(i),uv.getY(i))}rec.indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i);rec.label=o.userData.label??null}
 rows.push(rec)}o.children.forEach((ch,i)=>walk(ch,path.concat(i),visible&&o.visible))}walk(root,[],true);return rows}
export function geometryRows(root){return traverse(root,false)}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const {direct,history,physical:p,images}=await loadSources(),wanted=new Set((process.argv[4]||'direct,history,enhanced,enhancedOpen').split(',')),models={},manifest={},counts={};
 function add(name,root){const rs=traverse(root,false);manifest[name]=rs.map(row=>({...row,material:Array.isArray(row.material)?row.material.map(m=>({...m,color:undefined})):{...row.material,color:undefined}}));counts[name]={meshes:rs.length,triangles:rs.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0)};if(process.argv[3]&&wanted.has(name))models[name]=traverse(root,true)}
 add('direct',direct);add('history',history);add('enhanced',p.root);p.apply({door:maxDoor});add('enhancedOpen',p.root);
 const meta={pins:PINS,counts,images:images.map(({bytes,...i})=>i),views,manifest,labels:p.labels.map(l=>({name:l.mesh.name,...l.mesh.userData.label})),scope:'Pinned original source and actual authored geometry only; no native browser, actual machine process, calibration, Palace or headset claim.'};writeFileSync(process.argv[2],JSON.stringify(meta));if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({models,views,images:images.map(({bytes,...i})=>({...i,base64:bytes.toString('base64')}))}));console.log(JSON.stringify(counts))
}
