// Exact MLA150 original donor and authored dry source geometry exporter.
// Offline matched source render input only, not a native/physical qualification.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {PINS,METRIC,createPhysical,views,fit} from '../../../src/lib/equipment/02-03/physical-detail.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),need=(v,m)=>{if(!v)throw Error(m)};
export async function loadSources(){
 const a=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url);
 need(a.length===PINS.direct.bytes&&sha(a)===PINS.direct.sha&&z.length===PINS.history.bytes&&sha(z)===PINS.history.sha,'Exact original direct and compressed historic source before parsing');
 const raw=gunzipSync(z);need(raw.length===PINS.history.rawBytes&&sha(raw)===PINS.history.rawSha,'Exact original decoded historical source before parsing');
 need(raw.readUInt32LE(0)===0x46546c67&&raw.readUInt32LE(4)===2&&raw.readUInt32LE(8)===raw.length&&raw.readUInt32LE(16)===0x4e4f534a,'Historical GLB header');
 const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n).toString()),bn=raw.readUInt32LE(20+n),bin=raw.subarray(28+n,28+n+bn),dj=JSON.parse(a.toString());
 need(raw.readUInt32LE(24+n)===0x004e4942&&bin.length===bn&&28+n+bn===raw.length,'Exact GLB raw BIN chunk');
 need(dj.nodes.length===132&&dj.meshes.length===15&&(dj.images??[]).length===0&&j.nodes.length===148&&j.meshes.length===22&&j.images.length===3,'Exact original source node, mesh definitions and image roster');
 const images=j.images.map(im=>{const b=j.bufferViews[im.bufferView],p=bin.subarray(b.byteOffset??0,(b.byteOffset??0)+b.byteLength);need(im.mimeType==='image/png'&&p.length===b.byteLength&&p.toString('hex',0,8)==='89504e470d0a1a0a'&&p.toString('ascii',12,16)==='IHDR','Exact source original embedded PNG');return {bytes:p,sha256:sha(p),width:p.readUInt32BE(16),height:p.readUInt32BE(20)}});
 const opened=[];
 globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),i=images.findIndex(x=>x.bytes.equals(b));need(i>=0,'Exact admitted historical embedded PNG');opened.push(i);return {width:images[i].width,height:images[i].height,sourceImage:i,close(){}}};
 const direct=(await new GLTFLoader().parseAsync(ab(a),'')).scene,stored=(await new GLTFLoader().parseAsync(ab(raw),'')).scene;
 need(opened.length===3&&new Set(opened).size===3,'Exact decoded historical image roster');
 const history=new T.Group();history.name='Exact historical rigid placement wrapper';history.position.z=METRIC.historyOffsetZ;history.add(stored);history.updateMatrixWorld(true);
 return {direct,history,originalHistory:stored,images,physical:createPhysical()};
}
function field(p,fmt){if(!p)return null;const a=new Uint8Array(p.count*p.itemSize*4),v=new DataView(a.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'Finite exact source geometry');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'Exact integer source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:a.length,sha256:sha(a)}}
function material(m){
 need(m&&!Array.isArray(m),'Exact single authored/native donor material per actual mesh');
 const map=m.map;
 if(map)need(Number.isInteger(map.image?.sourceImage)&&map.image.sourceImage>=0&&map.image.sourceImage<3,'Exact original source map identity');
 return {name:m.name,color:m.color?.toArray()??[.5,.5,.5],hex:m.color?.getHexString()??'808080',metal:m.metalness??0,rough:m.roughness??.6,opacity:m.transparent?m.opacity:1,transparent:!!m.transparent,side:m.side,flat:!!m.flatShading,sourceImage:map?.image?.sourceImage??null,map:map?{flipY:map.flipY,offset:map.offset.toArray(),repeat:map.repeat.toArray(),center:map.center.toArray(),rotation:map.rotation}:null};
}
const worldToBlender=v=>[v.x,-v.z,v.y];
function traverse(root,full=false){
 const rows=[];root.updateMatrixWorld(true);
 function walk(o,path,ancestorVisible){
  const shown=ancestorVisible&&o.visible;
  if(o.isMesh){
   const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,ix=g.index;
   const rec={path,name:o.name,parent:o.parent?.name??null,part:o.userData.part??null,matrix:o.matrixWorld.elements.slice(),visible:shown,position:field(p,'f32'),normal:field(n,'f32'),uv:field(uv,'f32'),index:field(ix,'u32'),material:material(o.material)};
   if(full){
    rec.positions=[];rec.normals=[];rec.uvs=[];const nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    for(let i=0;i<p.count;i++){
     rec.positions.push(...worldToBlender(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)));
     if(n)rec.normals.push(...worldToBlender(new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(nm).normalize()));
     if(uv)rec.uvs.push(uv.getX(i),uv.getY(i));
    }
    rec.indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i);
    need(rec.indices.length%3===0&&rec.positions.every(Number.isFinite)&&rec.normals.every(Number.isFinite)&&rec.uvs.every(Number.isFinite),'Exact finite actual source indexed or nonindexed triangles');
   }
   rows.push(rec);
  }
  o.children.forEach((ch,i)=>walk(ch,path.concat(i),shown));
 }
 walk(root,[],true);return rows;
}
export function geometryRows(root){return traverse(root,false)}
export function cameraRows(aspect){return Object.fromEntries(Object.keys(views).map(key=>{const cam=new T.OrthographicCamera(-1,1,1,-1,.01,30);fit(cam,key,aspect);return [key,{position:cam.position.toArray(),target:views[key].t,near:cam.near,far:cam.far,width:cam.right-cam.left,height:cam.top-cam.bottom,matrix:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),cut:views[key].cut===true}]}))}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {direct,history,physical:p,images}=await loadSources();
 p.apply({cut:false,x:0,z:0});const modes={direct:traverse(direct,true),history:traverse(history,true),enhanced:traverse(p.root,true)};
 p.apply({cut:true,x:0,z:0});modes.enhancedCut=traverse(p.root,true);p.apply({cut:false,x:0,z:0});
 const manifest=Object.fromEntries(Object.entries(modes).map(([k,rs])=>[k,rs.map(({positions,normals,uvs,indices,...r})=>({...r,material:{...r.material,color:undefined}}))]));
 const counts=Object.fromEntries(Object.entries(modes).map(([k,rs])=>[k,{meshes:rs.length,triangles:rs.reduce((v,r)=>v+r.indices.length/3,0),visibleMeshes:rs.filter(r=>r.visible).length,visibleTriangles:rs.filter(r=>r.visible).reduce((v,r)=>v+r.indices.length/3,0)}]));
 const camera=cameraRows(1050/820),photo=readFileSync('public'+PINS.photo.url);need(photo.length===PINS.photo.bytes&&sha(photo)===PINS.photo.sha,'Exact locally archived NIST reference picture');
 const meta={pins:PINS,counts,images:images.map(({bytes,...r})=>r),historyPlacement:{translation:[0,0,METRIC.historyOffsetZ],sourceUnmodified:true},views,camera,manifest,scope:'Exact source geometry and original assets; offline matched studio only. No physical optics, operation, calibration, native or headset claim.'};
 need(process.argv[2],'Specify exact geometry manifest path');writeFileSync(process.argv[2],JSON.stringify(meta));
 if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({schema:'bts.mla150.world-source-render.v1',models:modes,views,camera,historyPlacement:meta.historyPlacement,images:images.map(({bytes,...i})=>({...i,base64:bytes.toString('base64')}))}));
 console.log(JSON.stringify(counts));
}
