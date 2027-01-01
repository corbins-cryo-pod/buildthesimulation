// Focused DAGE current physical source oracle. Exact original assets and
// actual pinned Three source geometry, no detached spring/force benchmark.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createEnhancedModel,enhancedParts,enhancedAnchor,enhancedPreview} from '../../../src/lib/equipment/08-06/enhanced-model.mjs';
import {directParts,installedParts,directViews,historyViews,enhancedViews,directBounds,historicalBounds,documentaryOwners,resolveNodes,previewPose,viewPlan} from '../../../src/lib/equipment/08-06/documentary.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const need=(v,m)=>{if(!v)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-06/dage-4000.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-06.glb.gz'),history=gunzipSync(gz);
need(original.length===41868&&sha(original)==='7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e'&&gz.length===124026&&sha(gz)==='093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a'&&history.length===1404432&&sha(history)==='ea1fab5c4f78e0b0d981a0c2713b0cc7e75f6758b5b8f005294d26b26291230b','exact original raw source bytes');
for(const b of [original,history]){const q=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));need((q.images??[]).length===0,'exact DAGE source has no embedded image resources')}
const a=await new GLTFLoader().parseAsync(original.buffer.slice(original.byteOffset,original.byteOffset+original.length),'');
const h=await new GLTFLoader().parseAsync(history.buffer.slice(history.byteOffset,history.byteOffset+history.length),'');
const dnodes=resolveNodes(a,'direct'),hnodes=resolveNodes(h,'history'),r=createEnhancedModel();
const records={enhanced:r,direct:{scene:a.scene,nodes:dnodes,owners:documentaryOwners(dnodes,'direct')},history:{scene:h.scene,nodes:hnodes,owners:documentaryOwners(hnodes,'history')}};
const parts={enhanced:enhancedParts,direct:directParts,history:installedParts},vec=a=>a.toArray();
const field=(p,fmt)=>{if(!p)return null;const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite source coordinate');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'exact source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return {count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:sha(A)}};
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
function pose(asset,stage,hook,seated){need(Object.hasOwn(records,asset)&&['B1','B2','B3'].includes(stage)&&typeof hook==='boolean'&&typeof seated==='boolean'&&(!hook||seated),'exact finite source dry pose');
 if(asset==='enhanced')need(r.setPose(stage,hook,seated),'enhanced actual source dry preview');
 else if(asset==='direct')need(previewPose(dnodes,'direct',stage,hook,seated),'exact original dry preview');
 else need(stage==='B2'&&!hook&&seated,'historical passive only')}
const poseKey=(stage,hook,seated)=>stage+':'+Number(hook)+':'+Number(seated);
function meshRows(asset,full=true){const q=records[asset],out=[];q.scene.updateMatrixWorld(true);
 function walk(m,path,ancestor){if(m.isMesh){const z={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,owner:q.owners.get(m)??null,matrix:m.matrixWorld.elements.slice(),visible:m.visible,ancestorVisible:ancestor};if(full)Object.assign(z,{position:field(m.geometry.attributes.position,'f32'),normal:field(m.geometry.attributes.normal,'f32'),uv:field(m.geometry.attributes.uv,'f32'),index:field(m.geometry.index,'u32'),material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)});out.push(z)}m.children.forEach((c,i)=>walk(c,path.concat(i),ancestor&&m.visible))}
 walk(q.scene,[],true);return out}
function cam(asset,view,w,h){const p=viewPlan(asset,view,w/h);need(p&&w>0&&h>0,'exact source physical camera');const c=new T.PerspectiveCamera(p.fov,w/h,.003,8);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
function camReceipt(c){return {position:vec(c.position),matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),inverse:c.projectionMatrixInverse.elements.slice(),fov:c.fov,aspect:c.aspect,zoom:c.zoom}}
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function sourcePath(obj,root){const path=[];for(let o=obj;o!==root;){const parent=o.parent;need(parent,'exact source ray path root');path.unshift(parent.children.indexOf(o));o=parent}return path}
function hit(asset,c,x,y,w,h){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const q=records[asset],mesh=[];q.scene.traverse(m=>{if(m.isMesh&&visible(m))mesh.push(m)});const fr=ray.intersectObjects(mesh,false)[0];return {origin:vec(ray.ray.origin),direction:vec(ray.ray.direction),hit:fr?{name:fr.object.name,path:sourcePath(fr.object,q.scene),owner:q.owners.get(fr.object)??null,face:fr.faceIndex,distance:fr.distance,world:vec(fr.point)}:null}}
function locate(asset,view,owner,w,h,stage='B2',hook=false,seated=true){pose(asset,stage,hook,seated);const c=cam(asset,view,w,h),q=records[asset];let point=null;
 if(asset==='enhanced')point=enhancedAnchor(q,owner,c);
 else{const own=[...q.owners].filter(([m,id])=>id===owner&&visible(m));for(const [m]of own){const box=new T.Box3().setFromObject(m),center=box.getCenter(new T.Vector3());const candidates=[center];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])candidates.push(new T.Vector3(x,y,z).lerp(center,.24));for(const p of candidates){const t=p.clone().project(c),x=(t.x+1)*w/2,y=(1-t.y)*h/2;if(x<2||x>w-2||y<2||y>h-2)continue;if(hit(asset,c,x,y,w,h).hit?.owner===owner){point=p;break}}if(point)break}}
 need(point,'actual nearest source foreground owner accessible');const a=point.clone().project(c),X=(a.x+1)*w/2,Y=(1-a.y)*h/2;
 for(const dx of [0,1,-1,2,-2])for(const dy of [0,1,-1,2,-2]){const x=Math.round(X)+dx,y=Math.round(Y)+dy,z=hit(asset,c,x,y,w,h);if(z.hit?.owner===String(owner))return {asset,view,owner:String(owner),x,y,width:w,height:h,pose:[stage,hook,seated],camera:camReceipt(c),...z}}throw Error('No true source owner pixel near verified anchor')}
const argv=process.argv.slice(2);
if(argv[0]==='--locate'){const [,asset,view,owner,w,h,stage='B2',hook='0',seated='1']=argv;console.log(JSON.stringify(locate(asset,view,owner,+w,+h,stage,hook==='1',seated==='1')))}
else if(argv[0]==='--ray'||argv[0]==='--rays'){const v=JSON.parse(readFileSync(0,'utf8'));pose(v.asset,...v.pose);const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrix.fromArray(v.camera.matrix);c.matrixWorld.fromArray(v.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();console.log(JSON.stringify(argv[0]==='--ray'?hit(v.asset,c,v.x,v.y,v.width,v.height):v.points.map(([x,y])=>hit(v.asset,c,x,y,v.width,v.height))))}
else if(argv[0]==='--anchor'){const v=JSON.parse(readFileSync(0,'utf8'));need(v.asset==='enhanced','only current enhanced source anchor');pose(v.asset,...v.pose);const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrix.fromArray(v.camera.matrix);c.matrixWorld.fromArray(v.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();const p=enhancedAnchor(r,String(v.owner),c);if(!p)console.log('null');else{const z=p.clone().project(c);console.log(JSON.stringify({world:p.toArray(),local:[(z.x+1)*v.width/2,(1-z.y)*v.height/2]}))}}
else if(argv[0]==='--camera'){const [,asset,view,w,h]=argv;console.log(JSON.stringify(camReceipt(cam(asset,view,+w,+h))))}
else{
 const geometry={},poses={};for(const asset of ['enhanced','direct','history']){pose(asset,'B2',false,true);geometry[asset]=meshRows(asset);poses[asset]={};for(const stage of ['B1','B2','B3'])for(const [hook,seated]of [[false,true],[true,true],[false,false]]){if(asset==='history'&&(stage!=='B2'||hook||!seated))continue;pose(asset,stage,hook,seated);poses[asset][poseKey(stage,hook,seated)]=meshRows(asset,false)}pose(asset,'B2',false,true)}
 need(geometry.enhanced.length===411&&geometry.direct.length===98&&geometry.history.length===185,'exact three physical asset mesh rosters');const extent=new T.Box3().setFromObject(r.scene),triangles=geometry.enhanced.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0);need(triangles===47196,'exact enhanced source triangle count');
 console.log(JSON.stringify({schema:'bts.dage.physical-native-oracle.v1',three:T.REVISION,source:{direct:{bytes:original.length,sha256:sha(original)},history:{bytes:gz.length,sha256:sha(gz),rawBytes:history.length,rawSha:sha(history)},embedded:[]},geometry,poses,parts:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,v.map(p=>({id:p.id,label:p.label,view:p.view,note:p.note}))])),views:{enhanced:enhancedViews,direct:directViews,history:historyViews},bounds:{direct:directBounds,history:historicalBounds},enhancedExtent:[vec(extent.min),vec(extent.max)],triangles,preview:enhancedPreview}))
}
