// Focused current physical Ultimus V source oracle. Actual canonical source
// scene construction; no detached registration solver or raster benchmark.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {directParts,installedParts,directViews,historyViews,documentaryOwners,resolveNodes,previewPose,viewPlan,assets,addCoverDetails,visiblePartPoint,effectiveVisible,pickDocumentary} from '../../../src/lib/equipment/08-10/documentary.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const original=readFileSync('public/equipment/08-10/ultimus-v.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/08-10.glb.gz'),history=gunzipSync(gz);
need(original.length===assets.direct.bytes&&sha(original)===assets.direct.sha256&&gz.length===assets.history.bytes&&sha(gz)===assets.history.sha256&&history.length===assets.history.rawBytes&&sha(history)===assets.history.rawSHA,'exact original source bytes');
const a=await new GLTFLoader().parseAsync(original.buffer.slice(original.byteOffset,original.byteOffset+original.length),'');
const h=await new GLTFLoader().parseAsync(history.buffer.slice(history.byteOffset,history.byteOffset+history.length),'');
const dnodes=resolveNodes(a,'direct'),hnodes=resolveNodes(h,'history'),ad=documentaryOwners(dnodes,'direct'),hd=documentaryOwners(hnodes,'history');
// The mock records only exact source-authored label text and size, not native font or glyph evidence.
const texts=new WeakMap();const norm=v=>typeof v==='string'&&/^#[0-9a-f]{3}$/i.test(v)?'#'+v.slice(1).split('').map(x=>x+x).join('').toLowerCase():v?.toLowerCase()??null;
globalThis.document={createElement(tag){need(tag==='canvas','only documentary texture canvas');const c={width:0,height:0,getContext(){let bg=null;return {clearRect(){bg=null},fillRect(){bg=norm(this.fillStyle)},measureText(){return {width:0}},fillText(text,x,y){texts.set(c,{text,x,y,ink:norm(this.fillStyle),bg})}}}};return c}};
const detail=addCoverDetails(a,ad.owners);delete globalThis.document;
const records={direct:{scene:a.scene,nodes:dnodes,...ad,detail},history:{scene:h.scene,nodes:hnodes,...hd}};
const parts={direct:directParts,history:installedParts};
const vec=a=>a.toArray();
const field=(p,fmt)=>{if(!p)return null;const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite exact source coordinate');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'finite exact source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}
 return {count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:sha(A)}};
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY,label:texts.get(m.map.image)?.text??null,ink:texts.get(m.map.image)?.ink??null,bg:texts.get(m.map.image)?.bg??null}:null});
function pose(asset,enhanced,pressed){
 need(typeof enhanced==='boolean'&&Object.hasOwn(records,asset)&&(pressed===null||typeof pressed==='string'),'exact source dry pose');
 if(asset==='direct')need(previewPose(dnodes,detail,enhanced,pressed),'source visual pose');
 else need(!enhanced&&pressed===null,'historical passive only');
}
function meshRows(asset,staticFields=true){const q=records[asset],out=[];q.scene.updateMatrixWorld(true);
 function walk(m,path){if(m.isMesh){const z={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,owner:q.owners.get(m)??null,matrix:m.matrixWorld.elements.slice(),visible:m.visible,ancestorVisible:m.parent?effectiveVisible(m.parent):true};if(staticFields)Object.assign(z,{position:field(m.geometry.attributes.position,'f32'),normal:field(m.geometry.attributes.normal,'f32'),uv:field(m.geometry.attributes.uv,'f32'),index:field(m.geometry.index,'u32'),material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)});out.push(z)}m.children.forEach((c,i)=>walk(c,path.concat(i)))}
 walk(q.scene,[]);return out;
}
function cam(asset,view,w,h){const p=viewPlan(asset,view,w/h);need(p,'exact source view');const c=new T.PerspectiveCamera(p.fov,w/h,.003,8);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
function camReceipt(c){return {position:vec(c.position),matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),inverse:c.projectionMatrixInverse.elements.slice(),fov:c.fov,aspect:c.aspect,zoom:c.zoom}}
function hit(asset,c,x,y,w,h){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const q=records[asset],hits=ray.intersectObject(q.scene,true),fr=hits.find(v=>effectiveVisible(v.object)&&!q.glazing.has(v.object));return {origin:vec(ray.ray.origin),direction:vec(ray.ray.direction),hit:fr?{name:fr.object.name,owner:q.owners.get(fr.object)??null,face:fr.faceIndex,distance:fr.distance,world:vec(fr.point)}:null}}
function locate(asset,view,owner,w,h,enhanced,pressed=null){pose(asset,enhanced,pressed);const c=cam(asset,view,w,h),q=records[asset];const point=visiblePartPoint(q.scene,c,q.owners,q.glazing,owner);need(point,'actual source nearest foreground owner accessible');const n=point.clone().project(c),X=(n.x+1)*w/2,Y=(1-n.y)*h/2;
 for(const dx of [0,1,-1,2,-2])for(const dy of [0,1,-1,2,-2]){const x=Math.round(X)+dx,y=Math.round(Y)+dy,z=hit(asset,c,x,y,w,h);if(z.hit?.owner===String(owner))return {asset,view,owner:String(owner),x,y,width:w,height:h,pose:[enhanced,pressed],camera:camReceipt(c),...z}}
 throw Error('No current source foreground owner pixel near verified source anchor')
}
// The reconstructed native camera is parentless. visiblePartPoint calls
// updateMatrixWorld(true), so seed BOTH its local and world matrices from
// the exact actual world receipt; otherwise the identity local overwrites it.
const argv=process.argv.slice(2);
if(argv[0]==='--locate'){const [,asset,view,owner,w,h,p='1']=argv;console.log(JSON.stringify(locate(asset,view,owner,+w,+h,p==='1')))}
else if(argv[0]==='--anchors'){const values=JSON.parse(readFileSync(0,'utf8'));console.log(JSON.stringify(values.map(v=>{pose(v.asset,...v.pose);const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrix.fromArray(v.camera.matrix);c.matrixWorld.fromArray(v.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();const q=records[v.asset],pt=visiblePartPoint(q.scene,c,q.owners,q.glazing,v.owner),n=pt?.clone().project(c);return n?[(n.x+1)*v.width/2,(1-n.y)*v.height/2]:null})))}
else if(argv[0]==='--ray'||argv[0]==='--rays'||argv[0]==='--anchor'){const v=JSON.parse(readFileSync(0,'utf8'));pose(v.asset,...v.pose);const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrix.fromArray(v.camera.matrix);c.matrixWorld.fromArray(v.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();const q=records[v.asset];if(argv[0]==='--anchor'){const p=visiblePartPoint(q.scene,c,q.owners,q.glazing,v.owner);const n=p?.clone().project(c);console.log(JSON.stringify(n?[(n.x+1)*v.width/2,(1-n.y)*v.height/2]:null))}else console.log(JSON.stringify(argv[0]==='--ray'?hit(v.asset,c,v.x,v.y,v.width,v.height):v.points.map(([x,y])=>hit(v.asset,c,x,y,v.width,v.height))))}
else if(argv[0]==='--camera'){const [,asset,view,w,h]=argv;console.log(JSON.stringify(camReceipt(cam(asset,view,+w,+h))))}
else{
 const geometry={},poses={};for(const asset of ['direct','history']){pose(asset,false,null);geometry[asset]=meshRows(asset);poses[asset]={};for(const [enhanced,pressed]of (asset==='direct'?[[false,null],[true,null],[true,'58'],[true,'0']]:[[false,null]])){pose(asset,enhanced,pressed);poses[asset][JSON.stringify([enhanced,pressed])]=meshRows(asset,false)}pose(asset,false,null)}
 need(geometry.direct.length===240&&geometry.history.length===84,'exact two source physical asset mesh rosters, including hidden originals');
 const shown=poses.direct['[true,null]'].filter(q=>q.visible&&q.ancestorVisible);need(shown.length===180,'exact enhanced visible source roster');let triangles=shown.reduce((n,q)=>{const g=geometry.direct.find(v=>JSON.stringify(v.path)===JSON.stringify(q.path));return n+(g.index?.count??g.position.count)/3},0);need(triangles===23403,'exact reconstructed visible source triangle count');
 console.log(JSON.stringify({schema:'bts.ultimus.physical-native-oracle.v1',three:T.REVISION,source:{direct:{bytes:original.length,sha256:sha(original)},history:{bytes:gz.length,sha256:sha(gz),rawBytes:history.length,rawSha:sha(history)},embedded:[]},geometry,poses,parts,views:{direct:directViews,history:historyViews},triangles}))
}
