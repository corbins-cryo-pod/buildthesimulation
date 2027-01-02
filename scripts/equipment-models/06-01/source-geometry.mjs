// Exact pinned original sources, Node geometry-only decoder; browser imagery is separately qualified.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {PINS,buildPhysical,VIEWS,viewPlan,REST} from '../../../src/lib/equipment/06-01/physical-detail.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const sha=b=>createHash('sha256').update(b).digest('hex'),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),need=(q,m)=>{if(!q)throw Error(m)};
function glb(b){need(b.length>=28&&b.readUInt32LE(0)===0x46546c67&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length,'Exact original GLB envelope');const n=b.readUInt32LE(12);need(n>0&&n%4===0&&24+n<=b.length&&b.readUInt32LE(16)===0x4e4f534a&&b.readUInt32LE(24+n)===0x004e4942,'Exact original GLB JSON/BIN chunks');const m=b.readUInt32LE(20+n),bin=b.subarray(28+n,28+n+m),j=JSON.parse(b.subarray(20,20+n).toString());need(28+n+m===b.length&&bin.length===m&&j.buffers.length===1&&!j.buffers[0].uri&&j.buffers[0].byteLength<=m&&m-j.buffers[0].byteLength<4,'Exact original local binary buffer');return {j,bin}}
export async function loadSources(){
 const a=readFileSync('public'+PINS.direct.url),z=readFileSync('public'+PINS.history.url);
 need(a.length===PINS.direct.bytes&&sha(a)===PINS.direct.sha&&z.length===PINS.history.bytes&&sha(z)===PINS.history.sha,'Exact direct and compressed original admitted before decoding');const raw=gunzipSync(z);
 need(a.length===PINS.direct.bytes&&sha(a)===PINS.direct.sha&&z.length===PINS.history.bytes&&sha(z)===PINS.history.sha&&raw.length===PINS.history.rawBytes&&sha(raw)===PINS.history.rawSha,'Exact pinned source bytes');
 const A=glb(a),H=glb(raw);
 const known=[['cdaf325ab969f0706452f291adf7a9f099ceca0f62577d2b211be7bbbfd6c32f',12924,620,100],['201cb6157d2d23a736729deb43fa87dfe72e57d7471b5486f3dd1ba6d8c4fed8',9040,610,100]];
 need(A.j.nodes.length===57&&H.j.nodes.length===129&&!A.j.images?.length&&H.j.images?.length===2,'Exact original two source node/image rosters');
 const images=H.j.images.map((im,n)=>{const b=H.j.bufferViews[im.bufferView],off=b.byteOffset??0,p=H.bin.subarray(off,off+b.byteLength);need(im.mimeType==='image/png'&&!im.uri&&b.buffer===0&&off>=0&&p.length===b.byteLength&&p.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&p.toString('ascii',12,16)==='IHDR','Exact original embedded PNG');return {asset:'history',sourceIndex:n,bytes:p,sha256:sha(p),width:p.readUInt32BE(16),height:p.readUInt32BE(20),mimeType:im.mimeType}});
 need(images.length===known.length&&images.every((x,i)=>JSON.stringify([x.sha256,x.bytes.length,x.width,x.height])===JSON.stringify(known[i])),'Exact original two historical embedded PNG bodies');
 const assigned=new Set();
 globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),i=images.findIndex(x=>x.bytes.equals(b));need(i>=0,'Exact original embedded image');assigned.add(i);return {width:images[i].width,height:images[i].height,sourceImage:i,close(){}}};
 const direct=(await new GLTFLoader().parseAsync(ab(a),'')).scene,history=(await new GLTFLoader().parseAsync(ab(raw),'')).scene;
 need(assigned.size===2&&known.every((_,i)=>assigned.has(i)),'Every exact original embedded image consumed');return {direct,history,images,physical:buildPhysical()}
}
function field(p,fmt){if(!p)return null;const a=new Uint8Array(p.count*p.itemSize*4),v=new DataView(a.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite actual geometry');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'exact index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:a.length,sha256:sha(a)}}
function mat(m){return {name:m.name,color:(m.color?.toArray()??[.5,.5,.5]).map(v=>Math.round(v*1e12)/1e12),hex:m.color?.getHexString()??'808080',metal:m.metalness??0,rough:m.roughness??.6,opacity:m.transparent?m.opacity:1,sourceImage:m.map?.image?.sourceImage??null,flipY:m.map?.flipY??null,side:m.side,transparent:m.transparent,depthWrite:m.depthWrite,unlit:m.isMeshBasicMaterial===true}}
function wire(a,type){const b=Buffer.alloc(a.length*(type==='f64'?8:4));for(let i=0;i<a.length;i++){need(Number.isFinite(a[i]),'finite exact decoded world source');if(type==='f64')b.writeDoubleLE(a[i],i*8);else{need(Number.isInteger(a[i])&&a[i]>=0&&a[i]<=4294967295,'exact indexed source triangle member');b.writeUInt32LE(a[i],i*4)}}return {type,count:a.length,base64:b.toString('base64')}}

function traverse(root,full=false){const rows=[];root.updateMatrixWorld(true);function walk(o,path,visible){if(o.isMesh){const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,ix=g.index,m=o.material;
 const rec={path,name:o.name,part:o.userData.owner??null,action:o.userData.action??null,matrix:o.matrixWorld.elements.slice(),visible:o.visible&&visible,position:field(p,'f32'),normal:field(g.attributes.normal,'f32'),uv:field(uv,'f32'),index:field(ix,'u32'),material:Array.isArray(m)?m.map(mat):mat(m)};
 if(full){rec.positions=[];rec.normals=[];rec.uvs=[];const na=g.attributes.normal,nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);rec.positions.push(v.x,-v.z,v.y);if(na){const d=new T.Vector3().fromBufferAttribute(na,i).applyNormalMatrix(nm);rec.normals.push(d.x,-d.z,d.y)}if(uv)rec.uvs.push(uv.getX(i),uv.getY(i))}rec.indices=ix?Array.from(ix.array):Array.from({length:p.count},(_,i)=>i);const l=o.userData.label;rec.label=l?{...l,physicalW:l.w,physicalH:l.h,w:l.width,h:l.height,initialFontSize:Math.max(8,Math.floor(l.height/(l.lines.length*1.30))),maxWidth:.92*l.width}:null;for(const k of ['positions','normals','uvs'])rec[k]=wire(rec[k],'f64');rec.indices=wire(rec.indices,'u32')}
 rows.push(rec)}o.children.forEach((ch,i)=>walk(ch,path.concat(i),visible&&o.visible))}walk(root,[],true);return rows}
export function geometryRows(root){return traverse(root,false)}
// Camera coverage uses every exact visible indexed source vertex, not an
// adjusted per-asset bounding-box fit or a render-derived reconstruction.
// Named macro views intentionally crop; whole matched views report exact
// clipping independently and no source model is scaled/recentered.
export function coverage(root,w,h,asset="physical"){
 let vertices=[],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];root.updateMatrixWorld(true);
 const v=new T.Vector3();root.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent){if(!p.visible)return;if(p===root)break}
  const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const q=v.toArray();vertices.push(q);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}}});
 const result={};for(const name of Object.keys(VIEWS)){const plan=viewPlan(name,w,h,asset),c=new T.OrthographicCamera(plan.left,plan.right,plan.top,plan.bottom,plan.near,plan.far);c.position.fromArray(plan.eye);c.lookAt(new T.Vector3(...plan.target));c.updateMatrixWorld(true);const L=[Infinity,Infinity,Infinity],U=[-Infinity,-Infinity,-Infinity];let outside=0;for(const q of vertices){v.fromArray(q).project(c);const a=v.toArray();for(let k=0;k<3;k++){L[k]=Math.min(L[k],a[k]);U[k]=Math.max(U[k],a[k])}if(a.some(x=>Math.abs(x)>1+1e-10))outside++}result[name]={camera:{eye:c.position.toArray(),target:plan.target,orthographicWidth:c.right-c.left,orthographicHeight:c.top-c.bottom,near:c.near,far:c.far,matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice()},projectedBounds:[L,U],outsideVertices:outside,vertices:vertices.length}}
 return {worldBounds:[lo,hi],views:result}
}
if(process.argv[1]&&import.meta.url===new URL('file://'+process.argv[1]).href){
 const {direct,history,physical:p,images}=await loadSources(),wanted=new Set((process.argv[4]||'direct,history,enhanced,enhancedOpen,enhancedTilted,enhancedExtended').split(',')),models={},manifest={},counts={},cameraProof={},w=+(process.env.BTS_SOURCE_WIDTH||1100),h=+(process.env.BTS_SOURCE_HEIGHT||850);
 need(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0,'exact offline matched camera dimensions');
 function add(name,root,asset='physical'){const rs=traverse(root,false);manifest[name]=rs.map(row=>({...row,material:Array.isArray(row.material)?row.material.map(m=>({...m,color:undefined})):{...row.material,color:undefined}}));counts[name]={meshes:rs.length,triangles:rs.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0)};cameraProof[name]=coverage(root,w,h,asset);if(process.argv[3]&&wanted.has(name))models[name]=traverse(root,true)}
 add('direct',direct,'direct');add('history',history,'history');add('enhanced',p.root);p.displayPose({...REST,lid:1});add('enhancedOpen',p.root);p.displayPose({...REST,lid:1,tilt:1});add('enhancedTilted',p.root);p.displayPose({...REST,lid:1,holder:1});add('enhancedExtended',p.root);
 const sourceImageOwners=['direct','history'].flatMap(asset=>manifest[asset].filter(q=>!Array.isArray(q.material)&&q.material.sourceImage!==null).map(q=>({asset,path:q.path,name:q.name,image:q.material.sourceImage})));
 need(counts.direct.meshes===54&&counts.direct.triangles===5068&&counts.history.meshes===129&&counts.history.triangles===21036&&sourceImageOwners.length===2&&sourceImageOwners.every((q,i)=>q.asset==='history'&&q.image===i&&q.path.length===1&&q.path[0]===127+i),'exact immutable direct/history geometry and exact two historical embedded images');
 const meta={pins:PINS,counts,images:images.map(({bytes,...i})=>({...i,bytes:bytes.length})),views:VIEWS,manifest,sourceImageOwners,cameraSize:[w,h],cameraProof,labels:p.labels.map(l=>({name:l.name,...l.userData.label})),scope:'Pinned original source and actual authored geometry only; no native browser, actual machine process, calibration, Palace or headset claim.'};
 writeFileSync(process.argv[2],JSON.stringify(meta));if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({models,views:VIEWS,cameraSize:[w,h],cameraProof,sourceImageOwners,images:images.map(({bytes,...i})=>({...i,base64:bytes.toString('base64'),bytes:bytes.length}))}));console.log(JSON.stringify({counts,sourceImageOwners,cameraSize:[w,h],whole:Object.fromEntries(Object.entries(cameraProof).map(([k,v])=>[k,{bounds:v.worldBounds,overview:v.views.overview.outsideVertices,front:v.views.front.outsideVertices}]))}))
}
