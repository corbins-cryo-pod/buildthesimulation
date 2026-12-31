// Independent original GLB reconstruction and authored plane proof, no imports
// from the station rig/model parser. Pinned original Three is the ray engine.
import assert from 'node:assert/strict';import {readFileSync as read} from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import {sections,proveTexture} from './qa-science.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),base=new URL('../../../public/',import.meta.url),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const refs={direct:['equipment/12-03/lsm980-static.glb',129168,'04c851f8b758a419de0a7856152c2308c0359e8bf0260c3a6a1cfc5d5ed568d7',58,57,1452],history:['simulations/crystal-palace/working-models/12-03.glb.gz',79659,'3d51e060db8d5991be39618717cac2b4e396bec4d836e5770e943bfe3008108f',120,120,9947]};
const finite=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>typeof x==='number'&&Number.isFinite(x));
function sameArray(a,b,eps=0){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++){assert(typeof a[i]==='number'&&Number.isFinite(a[i]));assert(Math.abs(a[i]-b[i])<=eps,JSON.stringify({i,a:a[i],b:b[i],eps}))}}
export function reconstruct(asset){
 const [path,size,hash,nodeCount,primitiveCount,triangleCount]=refs[asset],raw=read(new URL(path,base));assert.equal(raw.length,size);assert.equal(sha(raw),hash);
 const b=asset==='history'?gunzipSync(raw):raw;
 if(asset==='history'){assert.equal(b.length,579528);assert.equal(sha(b),'c8c9bcd1ca656c6349550468cda4ca0491edf673ad16a4a5a67c6f801bffaf77')}
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const n=b.readUInt32LE(12),bin=28+n,j=JSON.parse(b.subarray(20,20+n));assert.equal(b.readUInt32LE(16),0x4e4f534a);assert.equal(b.readUInt32LE(24+n),0x004e4942);assert.equal(j.nodes.length,nodeCount);
 const acc=i=>{let a=j.accessors[i],v=j.bufferViews[a.bufferView],dims={SCALAR:1,VEC2:2,VEC3:3}[a.type],s=a.componentType===5123?2:4,C=a.componentType===5123?Uint16Array:Float32Array,arr=new C(a.count*dims),stride=v.byteStride??dims*s,o=bin+(v.byteOffset??0)+(a.byteOffset??0);for(let i=0;i<a.count;i++)for(let d=0;d<dims;d++)arr[i*dims+d]=s===2?b.readUInt16LE(o+i*stride+d*s):b.readFloatLE(o+i*stride+d*s);return {arr,dims}};
 const root=new T.Group();root.name='Original_LSM980_'+asset;const tags=new Map(),nodes=[],mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,[r,g,b,a]=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(r,g,b,T.LinearSRGBColorSpace),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide,opacity:a,transparent:a<1})});
 let prim=0,tri=0;
 for(const [i,n]of j.nodes.entries()){
  const group=new T.Group();group.name=n.name;if(n.matrix){group.matrix.fromArray(n.matrix);group.matrixAutoUpdate=false}else{group.position.fromArray(n.translation??[0,0,0]);group.quaternion.fromArray(n.rotation??[0,0,0,1]);group.scale.fromArray(n.scale??[1,1,1])}root.add(group);nodes.push(group);
  if(n.mesh===undefined)continue;
  for(const [k,p]of j.meshes[n.mesh].primitives.entries()){
   let geo=new T.BufferGeometry();for(const [a,name]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[a]!==undefined){let x=acc(p.attributes[a]);geo.setAttribute(name,new T.BufferAttribute(x.arr,x.dims))}
   let x=acc(p.indices);geo.setIndex(new T.BufferAttribute(x.arr,1));prim++;tri+=x.arr.length/3;geo.computeBoundingBox();geo.computeBoundingSphere();
   let mesh=new T.Mesh(geo,mats[p.material]);mesh.name=n.name+' / '+k;group.add(mesh);tags.set(mesh,{asset,node:i,primitive:k,name:n.name,action:asset==='direct'&&n.name==='plane_select_overlay'?'cycle':null,authored:false});
  }
 }
 assert.equal(prim,primitiveCount);assert.equal(tri,triangleCount);root.updateMatrixWorld(true);
 const table=nodes.find(x=>x.name===(asset==='direct'?'large_active_tabletop':'12-03_·_large_active_tabletop'));assert(table);const box=new T.Box3().setFromObject(table,true),center=box.getCenter(new T.Vector3());
 sameArray([box.max.x-box.min.x,box.max.z-box.min.z,box.max.y],[1.2,.9,.86],1e-5);
 if(asset==='history'){root.position.set(-center.x,0,-center.z);sameArray(root.position.toArray(),[.3167495465278626,0,1.2890002810955048],1e-12)}
 if(asset==='direct'){
  const anchor=nodes.find(x=>x.name==='section_display_anchor');assert(anchor);
  const display=new T.Mesh(new T.PlaneGeometry(.411,.254),new T.MeshBasicMaterial());display.name='Authored exact plane display overlay';anchor.add(display);tags.set(display,{asset,node:null,primitive:null,name:display.name,action:null,authored:true});
 }
 root.updateMatrixWorld(true);return {root,tags,prim,tri};
}
function attrs(actual,geometry){
 const expectedKeys=Object.keys(geometry.attributes).sort();assert.deepEqual(Object.keys(actual.attributes).sort(),expectedKeys);
 for(const k of expectedKeys){let a=actual.attributes[k],g=geometry.attributes[k];assert.equal(a.dtype,g.array.constructor.name);assert.equal(a.itemSize,g.itemSize);assert.equal(a.count,g.count);assert.equal(a.bytes,buf(g.array).toString('base64'))}
 if(geometry.index){assert.equal(actual.index.dtype,geometry.index.array.constructor.name);assert.equal(actual.index.count,geometry.index.count);assert.equal(actual.index.bytes,buf(geometry.index.array).toString('base64'))}else assert.equal(actual.index,null);
}
function material(a,m,authored=false){
 assert.equal(a.side,m.side);assert.equal(a.transparent,m.transparent);assert.equal(a.opacity,m.opacity);assert.equal(a.depthWrite,m.depthWrite);assert.equal(a.depthTest,m.depthTest);
 sameArray(a.color,m.color.toArray());if(!authored){assert.equal(a.name,m.name);assert.equal(a.metalness,m.metalness);assert.equal(a.roughness,m.roughness);assert.equal(a.texture,null)}
}
export function proveOriginal(receipt,asset,plotReceipt=null){
 assert.equal(receipt.withBytes,true);const expected=reconstruct(asset),rows=receipt.objects.filter(x=>x.root===expected.root.name),order=[];expected.root.traverse(o=>order.push(o));assert.equal(rows.length,order.length);
 const saved=new Map(),used=new Set();
 for(let i=0;i<order.length;i++){
  let o=order[i],a=rows[i];assert.equal(a.name,o.name);assert(typeof a.uuid==='string'&&a.uuid&&!used.has(a.uuid));used.add(a.uuid);saved.set(o,a.uuid);
  assert.equal(a.kind,o.isMesh?'mesh':'group');if(i){assert.equal(a.parent,saved.get(o.parent));assert.equal(a.parentName,o.parent.name)}
  sameArray(a.local,o.matrix.toArray());sameArray(a.world,o.matrixWorld.toArray());if(o!==expected.root)assert.equal(a.visible,true);
  if(o.isMesh){let tag=expected.tags.get(o);attrs(receipt.attrs[a.geometry],o.geometry);material(a.material,o.material,tag.authored);if(tag.authored&&plotReceipt){assert.equal(a.material.texture.width,plotReceipt.width);assert.equal(a.material.texture.height,plotReceipt.height);assert.equal(a.material.texture.rgba,plotReceipt.rgba)}}
 }
 const rootFrame=receipt.frame.sourceRoots.find(x=>x.name===expected.root.name);assert(rootFrame);assert.equal(rootFrame.uuid,rows[0].uuid);assert.equal(rootFrame.visible,rows[0].visible);sameArray(rootFrame.matrix,rows[0].world);
 return {asset,sourcePrimitives:expected.prim,sourceTriangles:expected.tri,actualRoster:rows.map(x=>({name:x.name,uuid:x.uuid,parent:x.parent,geometry:x.geometry??null,local:x.local,world:x.world}))};
}
function expectCamera(f){assert(finite(f.matrix,16)&&finite(f.projection,16)&&finite(f.position,3)&&finite(f.quaternion,4));const camera=new T.OrthographicCamera(f.left,f.right,f.top,f.bottom,f.near,f.far);camera.zoom=f.zoom;camera.matrixWorld.fromArray(f.matrix);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();camera.projectionMatrix.fromArray(f.projection);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.position.fromArray(f.position);camera.quaternion.fromArray(f.quaternion);return camera}
export function expectedRay(asset,frame,point,model=null){
 const x=model??reconstruct(asset),[rx,ry,w,h]=frame.canvas.rect;assert(w>0&&h>0&&point[0]>=rx&&point[0]<rx+w&&point[1]>=ry&&point[1]<ry+h);
 const ray=new T.Raycaster(),c=expectCamera(frame.camera);ray.setFromCamera(new T.Vector2(2*(point[0]-rx)/w-1,1-2*(point[1]-ry)/h),c);
 const hits=ray.intersectObject(x.root,true).filter(h=>x.tags.has(h.object));
 const tag=h=>({...x.tags.get(h.object),mesh:h.object.name,parent:h.object.parent.name,point:h.point.toArray(),distance:h.distance,faceIndex:h.faceIndex});
 return {nearest:hits.length?tag(hits[0]):null,underlyingAction:hits.slice(1).map(tag).find(t=>t.action)||null};
}
export function proveRay(asset,actual,retained){
 assert.equal(actual.owned,true);const q=expectedRay(asset,actual.frame,actual.point),a=actual.hit;
 if(!q.nearest){assert.equal(a,null);return q}
 assert(a);assert.equal(a.name,q.nearest.mesh);assert.equal(a.parent,q.nearest.parent);assert.equal(a.root,'Original_LSM980_'+asset);assert.equal(a.faceIndex,q.nearest.faceIndex);
 sameArray(a.point,q.nearest.point,1e-10);assert(Math.abs(a.distance-q.nearest.distance)<=1e-10);
 const row=retained.actualRoster.filter(x=>x.name===a.name);assert.equal(row.length,1);assert.equal(a.uuid,row[0].uuid);assert.equal(a.geometry,row[0].geometry);return q;
}
export function provePhantom(raw,theme,receipt){
 const {panes,crossUm,lo,hi}=sections(raw),rows=receipt.objects.filter(x=>x.root==='Detached_analytic_volume');
 assert.equal(rows.length,8);assert.equal(rows[0].kind,'group');
 for(let i=0;i<3;i++){
  let p=panes[i],a=rows[1+i*2],line=rows[2+i*2];assert.equal(a.kind,'mesh');assert.equal(a.name,'Analytic '+p.name+' section');assert.equal(line.kind,'line');
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.corners.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);attrs(receipt.attrs[a.geometry],g);
  assert.equal(a.material.side,T.DoubleSide);assert.equal(a.material.opacity,p.selected?.91:.36);assert.equal(a.material.depthWrite,false);proveTexture(raw,theme,p.name,a.material.texture);
  let seg=[];for(let k=0;k<4;k++)seg.push(...p.corners[k],...p.corners[(k+1)%4]);const lg=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(seg,3));attrs(receipt.attrs[line.geometry],lg);
 }
 const cross=crossUm.map(v=>v*.04),low=lo.map(v=>v*.04),high=hi.map(v=>v*.04),seg=[];for(let i=0;i<3;i++){let a=cross.slice(),b=cross.slice();a[i]=low[i];b[i]=high[i];seg.push(...a,...b)}
 const l=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(seg,3));assert.equal(rows[7].kind,'line');attrs(receipt.attrs[rows[7].geometry],l);assert.equal(rows[7].material.depthTest,false);
 return {sections:3,registeredCrossUm:crossUm};
}

const fixed={
 whole:[[3.05,2.60,4.15],[.15,.75,0],2.95,1.95],front:[[.15,.83,4.30],[.15,.75,0],2.7,1.75],rear:[[.15,1.02,-4.3],[.15,.75,0],2.7,1.75],side:[[3.7,1.1,0],[.1,.75,0],1.4,1.8],top:[[.15,4.2,.0012],[.15,.72,0],2.7,1.35],scan:[[-1.35,1.95,2.2],[-.28,1.09,0],1.18,.86],detector:[[-.9,1.87,-1.8],[-.281,1.171,-.21],.58,.46],stage:[[1.35,1.95,1.65],[.183,1.19,.068],.56,.46],display:[[1.31,1.43,1.56],[.97,1.01,.03],.73,.66],phantom:[[.42,.32,.43],[0,0,0],.34,.34]
};
export function proveFixedView(name,frame){
 const [eye,target,w0,h0]=fixed[name],[x,y,width,height]=frame.canvas.rect,[bx,by,bw,bh]=frame.host.rect,[t,r,b,l]=frame.host.border.map(z=>{assert(/^(?:0|[0-9]+(?:\.[0-9]+)?)px$/.test(z));return Number(z.slice(0,-2))});
 assert(frame.canvas.dpr===1&&width>0&&height>0&&finite(frame.canvas.rect,4)&&finite(frame.host.rect,4));
 assert.equal(frame.host.id,'lsm-host');assert.equal(frame.host.owner,true);assert.equal(frame.host.contains,true);
 sameArray([x,y,width,height],[bx+l,by+t,bw-l-r,bh-t-b]);
 const [clientWidth,clientHeight]=frame.host.client;assert(Number.isInteger(clientWidth)&&Number.isInteger(clientHeight)&&clientWidth>0&&clientHeight>0);
 sameArray([clientWidth,clientHeight],[Math.round(width),Math.round(height)]);sameArray(frame.canvas.backing,[clientWidth,clientHeight]);
 const a=clientWidth/clientHeight,w=Math.max(w0,h0*a);
 const c=new T.OrthographicCamera(-w/2,w/2,w/a/2,-w/a/2,.00004,15),o=new OrbitControls(c);o.enableDamping=false;o.enablePan=true;o.minZoom=.5;o.maxZoom=10;c.zoom=1;c.position.fromArray(eye);o.target.fromArray(target);c.updateProjectionMatrix();o.update();c.updateMatrixWorld(true);
 const f=frame.camera;assert.equal(f.zoom,1);assert.equal(f.near,.00004);assert.equal(f.far,15);sameArray([f.left,f.right,f.top,f.bottom],[c.left,c.right,c.top,c.bottom],1e-11);
 sameArray(f.position,c.position.toArray(),1e-10);const q=c.quaternion.toArray(),sign=f.quaternion.reduce((x,v,i)=>x+v*q[i],0)>=0?1:-1;sameArray(f.quaternion,q.map(x=>x*sign),1e-10);sameArray(f.matrix,c.matrixWorld.toArray(),1e-10);sameArray(f.projection,c.projectionMatrix.toArray(),1e-10);
 return true;
}
export function findProbe(asset,frame,name,kind='nearest'){
 const model=reconstruct(asset),target=[...model.tags].filter(([,t])=>t.name===name).map(([o])=>o);assert(target.length);
 const camera=expectCamera(frame.camera),[rx,ry,w,h]=frame.canvas.rect,coords=[];
 for(const o of target){const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).project(camera);coords.push([rx+(p.x+1)*w/2,ry+(1-p.y)*h/2])}}
 const min=coords.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1])],[Infinity,Infinity]),max=coords.reduce((a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1])],[-Infinity,-Infinity]);
 const [vw,vh]=frame.viewport??[Infinity,Infinity],left=Math.max(Math.ceil(rx)+1,0,Math.ceil(min[0])),right=Math.min(Math.floor(rx+w)-1,vw-1,Math.floor(max[0])),top=Math.max(Math.ceil(ry)+1,0,Math.ceil(min[1])),bottom=Math.min(Math.floor(ry+h)-1,vh-1,Math.floor(max[1]));
 const mid=[(left+right)/2,(top+bottom)/2],step=Math.max(1,Math.floor(Math.max(right-left,bottom-top)/30)),points=[];
 for(let y=top;y<=bottom;y+=step)for(let x=left;x<=right;x+=step)points.push([x,y]);
 points.sort((a,b)=>Math.hypot(a[0]-mid[0],a[1]-mid[1])-Math.hypot(b[0]-mid[0],b[1]-mid[1]));
 for(const point of points){let r=expectedRay(asset,frame,point,model);
  if(kind==='nearest'&&r.nearest?.name===name)return {point,...r};
  if(kind==='occluded-cycle'&&r.underlyingAction?.name===name&&r.nearest?.action===null)return {point,...r};
 }return null;
}
