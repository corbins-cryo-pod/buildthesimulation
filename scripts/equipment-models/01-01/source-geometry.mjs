// Renderable exact source geometry only. Original direct/installed assets are
// byte admitted and parsed unchanged. Browser/native/physical claims separate.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {ASSETS,originalRecord} from '../../../src/lib/equipment/01-01/documentary.mjs';
import {createPhysicalConsole,VIEWS} from '../../../src/lib/equipment/01-01/physical-model.mjs';
import {station} from '../../../public/equipment/01-01/layout.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),need=(v,m)=>{if(!v)throw Error(m)};
export async function loadSources(){
 const d=readFileSync('public'+ASSETS.direct.url),z=readFileSync('public'+ASSETS.history.url),raw=gunzipSync(z);
 need(d.length===ASSETS.direct.bytes&&sha(d)===ASSETS.direct.sha256&&z.length===ASSETS.history.bytes&&sha(z)===ASSETS.history.sha256&&raw.length===ASSETS.history.rawBytes&&sha(raw)===ASSETS.history.rawSha,'Exact original source bytes');
 const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n).toString()),bin=raw.subarray(28+n),images=j.images.map(im=>{const v=j.bufferViews[im.bufferView],p=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);need(im.mimeType==='image/png'&&p.toString('ascii',12,16)==='IHDR','Exact source PNG');return {bytes:p,sha256:sha(p),width:p.readUInt32BE(16),height:p.readUInt32BE(20)}});
 need(images.length===1&&images[0].sha256==='e56a139ed4740565a552e95262144003e321fedc3df57168f38a4a500e44c758','Exact historical embedded image');
 globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),i=images.findIndex(x=>x.bytes.equals(b));need(i>=0,'Exact original historical image');return {width:images[i].width,height:images[i].height,sourceImage:i,close(){}}};
 return {direct:originalRecord(await new GLTFLoader().parseAsync(ab(d),''),'direct'),history:originalRecord(await new GLTFLoader().parseAsync(ab(raw),''),'history'),enhanced:createPhysicalConsole(),images}
}
function field(p,fmt){if(!p)return null;const a=new Uint8Array(p.count*p.itemSize*4),v=new DataView(a.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'Finite actual geometry');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'Exact source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:a.length,sha256:sha(a)}}
function mat(m){return {name:m.name,color:m.color?.toArray()??[.5,.5,.5],hex:m.color?.getHexString()??'808080',metal:m.metalness??0,rough:m.roughness??.6,opacity:m.transparent?m.opacity:1,sourceImage:m.map?.image?.sourceImage??null,side:m.side}}
export function rows(record,full=false){const out=[];record.root.updateMatrixWorld(true);function walk(o,path,visible){if(o.isMesh){const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,ix=g.index;need(!Array.isArray(o.material),'Single exact source material expected');const x={path,name:o.name,part:record.owners.get(o),matrix:o.matrixWorld.elements.slice(),visible:o.visible&&visible,position:field(p,'f32'),normal:field(g.attributes.normal,'f32'),uv:field(uv,'f32'),index:field(ix,'u32'),material:mat(o.material),livePlan:o.name==='LIVE_PLAN_SURFACE'};
 if(full){x.positions=[];x.uvs=[];for(let i=0;i<p.count;i++){const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);x.positions.push(q.x,-q.z,q.y);if(uv)x.uvs.push(uv.getX(i),uv.getY(i))}x.indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i)}out.push(x)}o.children.forEach((c,i)=>walk(c,path.concat(i),visible&&o.visible))}
 walk(record.root,[],true);return out
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const {direct,history,enhanced,images}=await loadSources();const modes={direct:rows(direct,true),history:rows(history,true),enhanced:rows(enhanced,true)};
 enhanced.setPressed('RUN_CHECK',true);modes.enhancedPressed=rows(enhanced,true);
 const summary=Object.fromEntries(Object.entries(modes).map(([k,v])=>[k,{meshes:v.length,triangles:v.reduce((a,q)=>a+q.indices.length/3,0)}]));
 const views=Object.fromEntries(Object.entries(VIEWS).map(([k,v])=>[k,{p:v.position,t:v.target,span:v.span}]));
 const source={pins:ASSETS,summary,views,sourceImage:images.map(({bytes,...i})=>i),scope:'Actual authored source indexed triangle geometry and matched offline visual proof only. No native browser, physical hardware or fabrication claim.',manifest:Object.fromEntries(Object.entries(modes).map(([k,v])=>[k,v.map(({positions,uvs,indices,...q})=>q)]))};
 writeFileSync(process.argv[2],JSON.stringify(source));if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({models:modes,views,layout:station(),images:images.map(({bytes,...i})=>({...i,base64:bytes.toString('base64')}))}));console.log(JSON.stringify(summary))
}
