// 04-06 focused native physical source oracle, canonical pinned Three geometry.
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{createHash}from'node:crypto';
import{createEnhanced,PARTS,VIEWS,visibleSource,frontmost,modelBounds}from'../../../src/lib/equipment/04-06/enhanced-model.mjs';
import{originalRecord,verifiedOriginal,plan,selectedPoint}from'../../../src/lib/equipment/04-06/documentary.mjs';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex'),vec=v=>v.toArray();
const raw=readFileSync('public/equipment/04-06/wet-bench.glb'),gz=readFileSync('public/simulations/crystal-palace/working-models/04-06.glb.gz'),history=gunzipSync(gz);
need(raw.length===823376&&sha(raw)==='43d4a56876a914b2776f14e02ef2aa49494edb5277507fe969751327ae8166ea'&&gz.length===24257&&sha(gz)==='9486ff0fe4e75a6319f01d79260628788b5339b126e50131115a2343175eb6a1'&&history.length===108244&&sha(history)==='9e34bfc69cd6f91313587e8d6eaa474db4235c319762a85c9f583669c6f88422','exact current immutable original source bytes');
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length);const jd=b=>[JSON.parse(b.subarray(20,20+b.readUInt32LE(12))),28+b.readUInt32LE(12)];
const [j0]=jd(raw),[j,bin]=jd(history);need(!(j0.images??[]).length&&j.images.length===1&&j.images[0].mimeType==='image/png'&&j.images[0].bufferView===10,'exact original embedded image roster');
const bv=j.bufferViews[10],png=history.subarray(bin+bv.byteOffset,bin+bv.byteOffset+bv.byteLength);need(png.length===9152&&sha(png)==='acaa3d9dc424dd8a6a6f4ff59af5e8fa42af7407d35d599b94d9d949dfc4f251'&&png.readUInt32BE(16)===620&&png.readUInt32BE(20)===96,'exact historical embedded PNG source bytes');
globalThis.self=globalThis;globalThis.ProgressEvent=class ProgressEvent extends Event{constructor(t,v){super(t);Object.assign(this,v)}};
let bitmaps=0;globalThis.createImageBitmap=async b=>{need(b.type==='image/png'&&sha(Buffer.from(await b.arrayBuffer()))===sha(png),'exact historical source bitmap in Node oracle');bitmaps++;return {width:620,height:96,close(){}}};
const a=await new GLTFLoader().parseAsync(await verifiedOriginal('direct',ab(raw)),'');
const h=await new GLTFLoader().parseAsync(await verifiedOriginal('history',ab(gz)),'');need(bitmaps===1,'exact one historical source image decode in Node oracle (not browser)');
const r=createEnhanced(),records={enhanced:r,direct:originalRecord(a,'direct'),history:originalRecord(h,'history')};
const parts=Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v.parts]));
function pose(asset,shield,tray,wand){need(Object.hasOwn(records,asset)&&[shield,tray,wand].every(v=>typeof v==='boolean')&&(asset==='enhanced'||!shield&&!tray&&!wand),'exact finite current source pose');if(asset==='enhanced')r.apply({shield,tray,wand})}
const poseKey=(s,t,w)=>[s,t,w].map(Number).join(':');
const field=(p,fmt)=>{if(!p)return null;const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);need(Number.isFinite(x),'finite source coordinate');if(fmt==='u32'){need(Number.isInteger(x)&&x>=0&&x<=4294967295,'exact source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return{count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:sha(A)}};
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
function meshRows(asset,full=true){const q=records[asset],out=[];q.scene.updateMatrixWorld(true);
 function walk(m,path,ancestor){if(m.isMesh){const z={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,owner:q.owners.get(m)??null,glazing:q.glazing.has(m),matrix:m.matrixWorld.elements.slice(),visible:m.visible,ancestorVisible:ancestor};if(full)Object.assign(z,{position:field(m.geometry.attributes.position,'f32'),normal:field(m.geometry.attributes.normal,'f32'),uv:field(m.geometry.attributes.uv,'f32'),index:field(m.geometry.index,'u32'),material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)});out.push(z)}m.children.forEach((c,i)=>walk(c,path.concat(i),ancestor&&m.visible))}
 walk(q.scene,[],true);return out}
function cam(asset,view,w,h){const p=plan(asset,view,w/h);need(p&&Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0,'exact source camera plan');const c=new T.PerspectiveCamera(p.fov,w/h,.008,18);c.position.set(...p.position);c.lookAt(...p.target);c.updateMatrixWorld(true);return c}
function camReceipt(c){return{position:vec(c.position),matrix:c.matrixWorld.elements.slice(),projection:c.projectionMatrix.elements.slice(),inverse:c.projectionMatrixInverse.elements.slice(),fov:c.fov,aspect:c.aspect,zoom:c.zoom}}
function cameraFrom(v){const c=new T.PerspectiveCamera();c.matrixAutoUpdate=false;c.matrix.fromArray(v.matrix);c.matrixWorld.fromArray(v.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(v.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();return c}
function pathOf(obj,root){const path=[];for(let o=obj;o!==root;){const p=o.parent;need(p,'exact source ray hierarchy');path.unshift(p.children.indexOf(o));o=p}return path}
function rayRow(h,q){return h?{name:h.object.name,path:pathOf(h.object,q.scene),owner:q.owners.get(h.object)??null,glazing:q.glazing.has(h.object),face:h.faceIndex,distance:h.distance,world:vec(h.point)}:null}
function hit(asset,c,x,y,w,h){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),c);const q=records[asset],hits=ray.intersectObject(q.scene,true),surface=hits.find(v=>visibleSource(v.object)),f=frontmost(hits,q.owners,q.glazing);return{origin:vec(ray.ray.origin),direction:vec(ray.ray.direction),hit:rayRow(f?.hit,q),surface:rayRow(surface,q)}}
function anchor(asset,c,owner,w,h){const p=selectedPoint(records[asset],String(owner),c);if(!p)return null;const n=p.clone().project(c);return{world:p.toArray(),local:[(n.x+1)*w/2,(1-n.y)*h/2]}}
function locate(asset,view,owner,w,h,s=false,t=false,u=false,name=null){pose(asset,s,t,u);const c=cam(asset,view,w,h),q=records[asset];const candidates=[];
 if(name){for(const [m,id]of q.owners){if(id!==owner||m.name!==name||!visibleSource(m))continue;const p=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:p.count;
  for(let i=0;i<n;i+=3){const at=j=>new T.Vector3().fromBufferAttribute(p,I?I.getX(j):j);const x=at(i).add(at(i+1)).add(at(i+2)).multiplyScalar(1/3).applyMatrix4(m.matrixWorld).project(c);if(Math.abs(x.x)>.94||Math.abs(x.y)>.9||Math.abs(x.z)>1)continue;candidates.push([(x.x+1)*w/2,(1-x.y)*h/2])}
 }}else{const a=anchor(asset,c,owner,w,h);if(a)candidates.push(a.local)}
 for(const [X,Y]of candidates)for(const dx of [0,1,-1,2,-2])for(const dy of [0,1,-1,2,-2]){const x=Math.round(X)+dx,y=Math.round(Y)+dy;if(x<2||x>w-2||y<2||y>h-2)continue;const z=hit(asset,c,x,y,w,h);if(z.hit?.owner===String(owner)&&(!name||z.hit.name===name))return{asset,view,owner:String(owner),x,y,width:w,height:h,pose:[s,t,u],camera:camReceipt(c),...z}}
 throw Error('No actual source reciprocal foreground owner pixel');
}
const argv=process.argv.slice(2);
if(argv[0]==='--locate'){const [,asset,view,owner,w,h,s='0',t='0',u='0',name=null]=argv;need([s,t,u].every(x=>x==='0'||x==='1'),'exact dry pose selector');console.log(JSON.stringify(locate(asset,view,owner,+w,+h,s==='1',t==='1',u==='1',name)))}
else if(argv[0]==='--ray'||argv[0]==='--rays'||argv[0]==='--anchor'){const v=JSON.parse(readFileSync(0,'utf8'));pose(v.asset,...v.pose);const c=cameraFrom(v.camera);console.log(JSON.stringify(argv[0]==='--anchor'?anchor(v.asset,c,v.owner,v.width,v.height):argv[0]==='--ray'?hit(v.asset,c,v.x,v.y,v.width,v.height):v.points.map(([x,y])=>hit(v.asset,c,x,y,v.width,v.height))))}
else if(argv[0]==='--anchors'){const rows=JSON.parse(readFileSync(0,'utf8'));console.log(JSON.stringify(rows.map(v=>{pose(v.asset,...v.pose);return anchor(v.asset,cameraFrom(v.camera),v.owner,v.width,v.height)})))}
else if(argv[0]==='--camera'){const [,asset,view,w,h]=argv;console.log(JSON.stringify(camReceipt(cam(asset,view,+w,+h))))}
else{
 const geometry={},poses={};for(const asset of ['enhanced','direct','history']){pose(asset,false,false,false);geometry[asset]=meshRows(asset);poses[asset]={};for(const s of [false,true])for(const t of [false,true])for(const u of [false,true]){if(asset!=='enhanced'&&(s||t||u))continue;pose(asset,s,t,u);poses[asset][poseKey(s,t,u)]=meshRows(asset,false)}pose(asset,false,false,false)}
 need(geometry.enhanced.length===303&&geometry.direct.length===90&&geometry.history.length===333,'exact three current physical source mesh rosters');const triangles=geometry.enhanced.reduce((n,q)=>n+(q.index?.count??q.position.count)/3,0);need(triangles===71544,'exact enhanced source triangle count');
 console.log(JSON.stringify({schema:'bts.wetbench.physical-native-oracle.v1',three:T.REVISION,source:{direct:{bytes:raw.length,sha256:sha(raw)},history:{bytes:gz.length,sha256:sha(gz),rawBytes:history.length,rawSha:sha(history)},embedded:[{asset:'history',mime:'image/png',bytes:png.length,sha256:sha(png),base64:png.toString('base64'),width:620,height:96,bufferView:10}]},geometry,poses,parts,views:VIEWS,enhancedExtent:modelBounds(r),triangles}))
}
