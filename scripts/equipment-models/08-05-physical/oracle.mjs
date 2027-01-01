// Focused current physical FL300 source oracle. Actual canonical source
// scene construction; no detached registration solver or raster benchmark.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createEnhancedModel,enhancedParts,enhancedViews,enhancedBounds,enhancedPreview,enhancedViewPlan,previewEnhanced,visibleEnhancedAnchor} from '../../../src/lib/equipment/08-05/enhanced-model.mjs';
import {directParts,installedParts,directViews,historyViews,directBounds,historicalBounds,documentaryOwners,resolveNodes,previewPose,viewPlan} from '../../../src/lib/equipment/08-05/documentary.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-05/fl300.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-05.glb.gz'),history=gunzipSync(gz);
need(original.length===490040&&sha(original)==='9977e0a4d69bca4f1f69af406b7cef5cadd97e28d398c5206ef8ecd57b898402'&&gz.length===153355&&sha(gz)==='b96bbb59a0a6c972b48b29ea50a881b239360e02e402630d836715b39a3e731f'&&history.length===1412872&&sha(history)==='20de89cd739d4ee8b5feef49b255c63255c8f4c21b5210d4a8c60562f7ab9086','exact original source bytes');
const jn=history.readUInt32LE(12),meta=JSON.parse(history.subarray(20,20+jn)),bin=history.subarray(28+jn);
const embedded=meta.images.map((im,i)=>{const v=meta.bufferViews[im.bufferView],b=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);return {i,owner:[64,66][i].toString(),bytes:b.length,sha256:sha(b),mime:im.mimeType,width:b.readUInt32BE(16),height:b.readUInt32BE(20)}});
need(JSON.stringify(embedded.map(p=>[p.bytes,p.sha256,p.mime]))===JSON.stringify([[27244,'4ba558044cde05c3ab8bd9d20514517fbf059faa924e2c942181f0927169f52e','image/png'],[13932,'fd7de859eb389db5beb11745e0bd6d5ca76ad5c02805e6cc343325ac8baa99e6','image/png']]),'exact original history PNGs');
globalThis.createImageBitmap=async b=>{const x=Buffer.from(await b.arrayBuffer());need(x.subarray(0,8).toString('hex')==='89504e470d0a1a0a','only exact embedded PNG material image');return {width:x.readUInt32BE(16),height:x.readUInt32BE(20),close(){}}};
const a=await new GLTFLoader().parseAsync(original.buffer.slice(original.byteOffset,original.byteOffset+original.length),'');
const h=await new GLTFLoader().parseAsync(history.buffer.slice(history.byteOffset,history.byteOffset+history.length),'');
const dnodes=resolveNodes(a,'direct'),hnodes=resolveNodes(h,'history'),r=createEnhancedModel();
const records={enhanced:r,direct:{scene:a.scene,nodes:dnodes,owners:documentaryOwners(dnodes,'direct')},history:{scene:h.scene,nodes:hnodes,owners:documentaryOwners(hnodes,'history')}};
const parts={enhanced:enhancedParts,direct:directParts,history:installedParts};
const vec=a=>a.toArray();
const field=(p,fmt)=>{if(!p)return null;const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite exact source coordinate');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'finite exact source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}
 return {count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:sha(A)}};
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
function pose(asset,pick,carrier){
 need(typeof pick==='boolean'&&typeof carrier==='boolean'&&Object.hasOwn(records,asset),'exact source dry pose');
 if(asset==='enhanced')need(previewEnhanced(records.enhanced,pick,carrier),'enhanced source preview');
 else if(asset==='direct')need(previewPose(dnodes,'direct',carrier,pick),'original legacy visual preview');
 else need(!pick&&!carrier,'historical passive only');
}
function meshRows(asset,staticFields=true){const q=records[asset],out=[];q.scene.updateMatrixWorld(true);
 function walk(m,path){if(m.isMesh){const z={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,owner:q.owners.get(m)??null,matrix:m.matrixWorld.elements.slice(),visible:m.visible};if(staticFields)Object.assign(z,{position:field(m.geometry.attributes.position,'f32'),normal:field(m.geometry.attributes.normal,'f32'),uv:field(m.geometry.attributes.uv,'f32'),index:field(m.geometry.index,'u32'),material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)});out.push(z)}m.children.forEach((c,i)=>walk(c,path.concat(i)))}
 walk(q.scene,[]);return out;
}
function plan(asset,view,aspect,carrier=false){return asset==='enhanced'?enhancedViewPlan(view,aspect):viewPlan(asset,view,aspect,carrier)}
function cam(asset,view,w,h,carrier=false){const p=plan(asset,view,w/h,carrier);need(p,'exact source view');const c=new T.PerspectiveCamera(p.fov,w/h,.006,15);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
function camReceipt(c){return {position:vec(c.position),matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),inverse:c.projectionMatrixInverse.elements.slice(),fov:c.fov,aspect:c.aspect,zoom:c.zoom}}
function hit(asset,c,x,y,w,h){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const q=records[asset],hits=ray.intersectObject(q.scene,true),fr=hits[0];return {origin:vec(ray.ray.origin),direction:vec(ray.ray.direction),hit:fr?{name:fr.object.name,owner:q.owners.get(fr.object)??null,face:fr.faceIndex,distance:fr.distance,world:vec(fr.point)}:null}}
function locate(asset,view,owner,w,h,pick=false,carrier=false){pose(asset,pick,carrier);const c=cam(asset,view,w,h,carrier);need(asset==='enhanced','source enhanced owned point request');const point=visibleEnhancedAnchor(r,owner,c);need(point,'actual source nearest foreground owner accessible');const q=point.clone().project(c),X=(q.x+1)*w/2,Y=(1-q.y)*h/2;
 for(const dx of [0,1,-1,2,-2])for(const dy of [0,1,-1,2,-2]){const x=Math.round(X)+dx,y=Math.round(Y)+dy,z=hit(asset,c,x,y,w,h);if(z.hit?.owner===String(owner))return {asset,view,owner:String(owner),x,y,width:w,height:h,pose:[pick,carrier],camera:camReceipt(c),...z}}
 throw Error('No true source foreground owner pixel near verified source anchor')
}
const argv=process.argv.slice(2);
if(argv[0]==='--locate'){const [,asset,view,owner,w,h,p='0',c='0']=argv;console.log(JSON.stringify(locate(asset,view,owner,+w,+h,p==='1',c==='1')))}
else if(argv[0]==='--ray'||argv[0]==='--rays'){const v=JSON.parse(readFileSync(0,'utf8'));pose(v.asset,...v.pose);const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrixWorld.fromArray(v.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();console.log(JSON.stringify(argv[0]==='--ray'?hit(v.asset,c,v.x,v.y,v.width,v.height):v.points.map(([x,y])=>hit(v.asset,c,x,y,v.width,v.height))))}
else if(argv[0]==='--camera'){const [,asset,view,w,h,carrier='0']=argv;console.log(JSON.stringify(camReceipt(cam(asset,view,+w,+h,carrier==='1'))))}
else{
 const geometry={},poses={};for(const asset of ['enhanced','direct','history']){pose(asset,false,false);geometry[asset]=meshRows(asset);poses[asset]={};for(const p of [false,true])for(const c of [false,true]){if(asset==='history'&&(p||c))continue;pose(asset,p,c);poses[asset][String(+p)+String(+c)]=meshRows(asset,false)}pose(asset,false,false)}
 need(geometry.enhanced.length===544&&geometry.direct.length===23&&geometry.history.length===183,'exact three physical asset mesh rosters');
 const extent=new T.Box3().setFromObject(r.scene);let triangles=geometry.enhanced.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0);need(triangles===50904,'exact enhanced source triangle count');
 console.log(JSON.stringify({schema:'bts.fl300.physical-native-oracle.v1',three:T.REVISION,source:{direct:{bytes:original.length,sha256:sha(original)},history:{bytes:gz.length,sha256:sha(gz),rawBytes:history.length,rawSha:sha(history)},embedded},geometry,poses,parts:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.map(p=>({id:p.id,label:p.label,view:p.view,note:p.note}))])),views:{enhanced:enhancedViews,direct:directViews,history:historyViews},bounds:{enhanced:enhancedBounds,direct:directBounds,history:historicalBounds},enhancedExtent:[vec(extent.min),vec(extent.max)],triangles,preview:enhancedPreview}))
}
