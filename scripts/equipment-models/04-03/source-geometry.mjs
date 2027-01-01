import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const repo=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const T=await import(pathToFileURL(repo+'/node_modules/three/build/three.module.js'));const {GLTFLoader}=await import(pathToFileURL(repo+'/node_modules/three/examples/jsm/loaders/GLTFLoader.js'));
const {PINS,buildPhysical,VIEWS,viewPlan,REST}=await import(pathToFileURL(repo+'/src/lib/equipment/04-03/physical-detail.mjs'));
const sha=b=>createHash('sha256').update(b).digest('hex');const images=[],assignedImages=new Set();globalThis.self=globalThis;
if(!globalThis.ProgressEvent)globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(type,q={}){super(type);Object.assign(this,q)}};
function parseGLB(b){if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length)throw Error('Exact original decoded GLB envelope');const n=b.readUInt32LE(12);if(b.readUInt32LE(16)!==0x4e4f534a||b.readUInt32LE(24+n)!==0x004e4942)throw Error('Exact GLB JSON/BIN chunks');return {j:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n,28+n+b.readUInt32LE(20+n))}}
function imageDimensions(b){if(b.length<24||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.subarray(12,16).toString()!=='IHDR')throw Error('Exact original PNG envelope');return [b.readUInt32BE(16),b.readUInt32BE(20)]}
globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),h=sha(b);const index=images.findIndex(x=>x.sha256===h);if(index<0)throw Error('Unadmitted original embedded image');assignedImages.add(index);const im=images[index];return {width:im.width,height:im.height,sourceIndex:index,sha256:h,close(){}}};
async function checked(k){
 const p=PINS[k],original=fs.readFileSync(repo+'/public'+p.url);if(original.length!==p.bytes||sha(original)!==p.sha)throw Error('Original byte mismatch');let input;
 if(k==='direct'){const j=JSON.parse(original.toString('utf8'));if(j.images?.length||!Array.isArray(j.buffers)||j.buffers.some(q=>!/^data:application\/(?:octet-stream|gltf-buffer);base64,/.test(q.uri)||Buffer.from(q.uri.split(',')[1],'base64').length!==q.byteLength))throw Error('Exact original self-contained glTF buffer roster');input=original.toString('utf8')}
 else if(k==='binary'){const {j}=parseGLB(original);if(j.images?.length)throw Error('Unexpected original binary embedded image');input=original.buffer.slice(original.byteOffset,original.byteOffset+original.byteLength)}
 else if(k==='history'){const b=gunzipSync(original);if(b.length!==p.rawBytes||sha(b)!==p.rawSha)throw Error('Original raw mismatch');const {j,bin}=parseGLB(b);if(j.images?.length!==1)throw Error('Original one embedded PNG roster');for(const im of j.images){const v=j.bufferViews[im.bufferView],off=v.byteOffset??0;if(im.mimeType!=='image/png'||v.buffer!==0||off<0||off+v.byteLength>bin.length)throw Error('Original embedded PNG range');const bytes=bin.subarray(off,off+v.byteLength);const [width,height]=imageDimensions(bytes);images.push({mime:im.mimeType,width,height,sha256:sha(bytes),base64:bytes.toString('base64')})}if(new Set(images.map(x=>x.sha256)).size!==1)throw Error('Exact one historical texture identity');input=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
 else throw Error('Exact original asset');
 const r=await new GLTFLoader().parseAsync(input,'');return r.scene;
}
function pathOf(o,root){const p=[];while(o!==root){if(!o.parent)throw Error('Foreign source mesh');p.unshift(o.parent.children.indexOf(o));o=o.parent}return p}
function wire(a,type){const bytes=Buffer.alloc(a.length*(type==='f64'?8:4));for(let i=0;i<a.length;i++){if(!Number.isFinite(a[i]))throw Error('Nonfinite source vertex data');if(type==='f64')bytes.writeDoubleLE(a[i],i*8);else{if(!Number.isInteger(a[i])||a[i]<0)throw Error('Invalid source index');bytes.writeUInt32LE(a[i],i*4)}}return {count:a.length,type,base64:bytes.toString('base64')}}
function data(root,kind,labelMap=new Map()){
 root.updateMatrixWorld(true);const rows=[];root.traverse(o=>{
 if(!o.isMesh)return;
 const g=o.geometry,p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal,positions=[],uvs=[],normals=[];
 const a=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(o.matrixWorld);for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);positions.push(a.x,-a.z,a.y);if(uv)uvs.push(uv.getX(i),uv.getY(i));if(n){a.fromBufferAttribute(n,i).applyNormalMatrix(nm);normals.push(a.x,-a.z,a.y)}}
 const indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
 if(Array.isArray(o.material))throw Error('Unexpected source multi-material');
 const mat=o.material,visible=(()=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true})();const label=labelMap.get(o)??null;
 const material={name:mat.name,color:label?[1,1,1]:mat.color.toArray(),metal:mat.metalness??0,rough:mat.roughness??.8,opacity:mat.opacity??1,transparent:mat.transparent===true,side:mat.side};
 if(kind==='history'&&mat.map){const im=mat.map.image;const i=im?.sourceIndex;if(!Number.isInteger(i)||images[i]?.sha256!==im.sha256)throw Error('Original native retained per-mesh bitmap identity');material.sourceImage=i;material.flipY=mat.map.flipY===true}
 else if(mat.map&&!label)throw Error('Unexpected original map');
 rows.push({path:pathOf(o,root),name:o.name,visible,positions:wire(positions,'f64'),indices:wire(indices,'u32'),uvs:wire(uvs,'f64'),normals:wire(normals,'f64'),material,label,owner:o.userData.owner??null,action:o.userData.action??null});
 });return rows;
}
const direct=await checked('direct'),binary=await checked('binary'),history=await checked('history');if(assignedImages.size!==1)throw Error('Admitted history source bitmap materialized');
const paint=spec=>{const t=new T.Texture({width:spec.width,height:spec.height});t.colorSpace=T.SRGBColorSpace;return t};
const m=buildPhysical(paint),labelMap=new Map(m.labels.map(({mesh,...spec})=>[mesh,spec]));if(labelMap.size!==m.labels.length)throw Error('Exact current plaque path roster');
const models={direct:data(direct,'direct'),binary:data(binary,'binary'),history:data(history,'history')};const poses={enhanced:{...REST},enhancedEmptyCut:{...REST,cut:1},enhancedLoad:{...REST,lid:1},enhancedTransfer:{...REST,cut:1,transfer:1},enhancedSeated:{...REST,cut:1,transfer:1,seat:1},enhancedClamped:{...REST,transfer:1,seat:1,clamp:1},enhancedCut:{...REST,cut:1,transfer:1,seat:1,clamp:1}};
for(const [k,p]of Object.entries(poses)){m.displayPose(p);models[k]=data(m.root,'physical',labelMap)}
const views={};for(const k of Object.keys(VIEWS)){const p=viewPlan(k,840,656);views[k]={p:p.eye,t:p.target,span:p.top-p.bottom,near:p.near,far:p.far}}
for(const k of ['overview','front','side','rear'])for(const asset of ['direct','binary','history']){const p=viewPlan(k,840,656,asset);if(JSON.stringify(views[k])!==JSON.stringify({p:p.eye,t:p.target,span:p.top-p.bottom,near:p.near,far:p.far}))throw Error('Named original/current exact shared camera plan '+k)}
const modelStats=Object.fromEntries(Object.entries(models).map(([k,v])=>[k,{meshes:v.length,visible:v.filter(q=>q.visible).length,triangles:v.reduce((a,r)=>a+r.indices.count/3,0)}]));
const source={sourcePins:PINS,physicalMeshCount:m.meshCount,labels:m.labels.map(({mesh,...v})=>v),modelStats,poses,sourceImageOwners:models.history.filter(q=>q.material.sourceImage!==undefined).map(q=>({path:q.path,name:q.name,image:q.material.sourceImage,sha256:images[q.material.sourceImage].sha256}))};
const bytes=JSON.stringify({models,views,images,source});fs.writeFileSync(out,bytes);console.log('exact source offline render data',Buffer.byteLength(bytes),sha(bytes),source.modelStats,source.sourceImageOwners);
