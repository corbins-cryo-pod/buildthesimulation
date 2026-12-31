// Independent reconstruction of original source primitives from immutable GLB bytes.
// Browser actual geometry and camera matrices are evidence inputs, not generated here.
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import * as solver from '../../../public/equipment/12-02/reticle.mjs';
import {createCodec} from '../../../public/equipment-prototypes/12-02/current/session.mjs';
import {readFileSync as read} from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const H=b=>createHash('sha256').update(b).digest('hex'),j=n=>JSON.parse(read(new URL('../../../public/equipment/12-02/'+n,import.meta.url))),codec=createCodec(solver,...['reference-plan.json','example-pitch.json','verification.json','vr-station.json','references.json'].map(j));
const direct=read(new URL('../../../public/equipment/12-02/nikon-ti2-optical.glb',import.meta.url)),history=gunzipSync(read(new URL('../../../public/simulations/crystal-palace/working-models/12-02.glb.gz',import.meta.url)));
function decode(b,asset,state){
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n));const bin=b.subarray(28+n);const root=new T.Group(),nodes=[],parts=[];
 const arr=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],k={SCALAR:1,VEC2:2,VEC3:3}[a.type],s={5123:2,5126:4}[a.componentType],stride=v.byteStride??k*s,off=(v.byteOffset??0)+(a.byteOffset??0),buf=Buffer.alloc(a.count*k*s);for(let t=0;t<a.count;t++)bin.copy(buf,t*k*s,off+t*stride,off+t*stride+k*s);return {dtype:s===2?'Uint16Array':'Float32Array',itemSize:k,count:a.count,bytes:buf.toString('base64'),typed:s===2?new Uint16Array(Uint8Array.from(buf).buffer):new Float32Array(Uint8Array.from(buf).buffer)}};
 for(const [index,x]of g.nodes.entries()){const group=new T.Group();group.name=x.name;nodes.push(group);if(x.matrix){group.matrix.fromArray(x.matrix);group.matrixAutoUpdate=false}else{group.position.fromArray(x.translation??[0,0,0]);group.quaternion.fromArray(x.rotation??[0,0,0,1]);group.scale.fromArray(x.scale??[1,1,1])}
  for(const [primitive,p]of (x.mesh===undefined?[]:g.meshes[x.mesh].primitives.entries())){const geometry=new T.BufferGeometry(),attrs={};for(const [a,k]of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}))if(Object.hasOwn(p.attributes,a)){const {typed,...q}=arr(p.attributes[a]);geometry.setAttribute(k,new T.BufferAttribute(typed,q.itemSize));attrs[k]=q}
   const {typed,...ix}=arr(p.indices);geometry.setIndex(new T.BufferAttribute(typed,1));delete ix.itemSize;
   const m=g.materials[p.material],f=m.pbrMetallicRoughness;const material={name:m.name,color:f.baseColorFactor.slice(0,3),opacity:f.baseColorFactor[3],flatShading:!attrs.normal,transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide,depthWrite:m.alphaMode!=='BLEND',metalness:f.metallicFactor,roughness:f.roughnessFactor};
   const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:material.side}));mesh.name=x.name+' · original primitive '+primitive;group.add(mesh);parts.push({index,primitive,mesh,attrs,indexBytes:ix,material,action:asset==='direct'?(solver.targets[x.name]??null):null});}
 }
 for(const [i,x]of g.nodes.entries())for(const c of x.children??[])nodes[i].add(nodes[c]);for(const i of g.scenes[0].nodes)root.add(nodes[i]);
 if(asset==='direct'){const p=solver.pose(state),n=nodes[63];n.position.y=p.nosepieceY;n.rotation.y=p.nosepieceRotationRad}
 else {const a=nodes[0].matrix.elements;root.position.set(-a[12],.016-a[13],-.04-a[14])}
 root.updateMatrixWorld(true);return {root,nodes,parts};
}
const finite=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(v=>typeof v==='number'&&Number.isFinite(v));
function close(a,b,e=1e-11){assert.equal(a.length,b.length);assert(a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=e),JSON.stringify({a,b}))}
// Independently rederive the fixed source preset from original documented
// approved source values. Camera evidence cannot name an arbitrary view or
// self-declare whole=false to bypass full body framing.
const COMMON={whole:{eye:[.78,.81,1.10],target:[.04,.335,.002],width:.94,height:.94},front:{eye:[.04,.335,1.20],target:[.04,.335,.002],width:.84,height:.74},rear:{eye:[.04,.335,-1.20],target:[.04,.335,.002],width:.84,height:.74},side:{eye:[1.20,.335,.002],target:[.04,.335,.002],width:.84,height:.74},top:{eye:[.04,1.45,.002001],target:[.04,.335,.002],width:.88,height:.66}};
function preset(asset,view){
 assert(['direct','history'].includes(asset));
 if(Object.hasOwn(COMMON,view))return COMMON[view];
 const macros={oculars:{target:[0,.405,.25],delta:[.09,.14,.34],width:.23},controls:{target:asset==='direct'?[.296,.048,.127]:[.343,.076,.156],delta:[.12,.25,.30],width:.20},reticle:{target:[0,.345,.041],delta:[.22,.19,.32],width:.16},nosepiece:{target:[0,.294,.018],delta:[-.20,.01,.30],width:.25}};
 assert(Object.hasOwn(macros,view));const q=macros[view];return {eye:q.target.map((v,i)=>v+q.delta[i]),target:q.target,width:q.width,height:q.width*.74};
}
function fixedCamera(row,f){
 assert(['light','dark'].includes(row.theme)&&row.theme===f.theme&&row.whole===Object.hasOwn(COMMON,row.view));
 const h=f.host,c=f.canvas,r=h.rect;assert(h.owner===true&&h.contains===true&&h.className==='host'&&finite(r,4)&&r[2]>2&&r[3]>2&&h.border.every(v=>v==='1px')&&h.border.length===4);
 close(c.rect,[r[0]+1,r[1]+1,r[2]-2,r[3]-2],1/64);assert.deepEqual(c.backing,[Math.floor(r[2]),Math.floor(r[3])]);
 const p=preset(row.asset,row.view),aspect=r[2]/r[3],w=Math.max(p.width,p.height*aspect),expected=new T.OrthographicCamera(-w/2,w/2,w/aspect/2,-w/aspect/2,.00004,6);
 assert(f.camera.zoom===1&&f.camera.near===expected.near&&f.camera.far===expected.far);
 close([f.camera.left,f.camera.right,f.camera.top,f.camera.bottom],[expected.left,expected.right,expected.top,expected.bottom],1e-11);
 // Source's pinned OrbitControls normalizes camera/target and clamps an exact
 // polar singularity through Spherical.makeSafe; never enlarge comparison tolerances.
 const orbit=new OrbitControls(expected);orbit.enableDamping=false;orbit.enablePan=true;expected.position.fromArray(p.eye);orbit.target.fromArray(p.target);orbit.minZoom=.5;orbit.maxZoom=10;expected.updateProjectionMatrix();orbit.update();expected.updateMatrixWorld(true);
 close(f.camera.position,expected.position.toArray(),1e-10);
 const q=f.camera.quaternion,eq=expected.quaternion.toArray(),sign=q.reduce((v,x,i)=>v+x*eq[i],0)>=0?1:-1;
 close(q,eq.map(v=>v*sign),1e-9);close(f.camera.matrix,expected.matrixWorld.toArray(),1e-9);close(f.camera.projection,expected.projectionMatrix.toArray(),1e-10);
 const composed=new T.Matrix4().compose(new T.Vector3().fromArray(f.camera.position),new T.Quaternion().fromArray(q),new T.Vector3(1,1,1));close(f.camera.matrix,composed.toArray(),1e-10);
}
export function proof(row){
 const state=codec.parseRaw(row.raw).state,geom=row.geometry,f=geom.frame;
 assert(f.canvas.same===true&&f.canvas.owner===true&&f.canvas.connected===true&&f.contextLost===false&&Number.isSafeInteger(f.draw)&&f.draw>0&&typeof f.scene==='string'&&f.scene);
 assert(f.canvas.id==='ti2-model'&&finite(f.canvas.rect,4)&&f.canvas.rect[2]>0&&f.canvas.rect[3]>0&&f.canvas.dpr===1&&f.canvas.backing.every(v=>Number.isSafeInteger(v)&&v>0));
 assert(f.camera.type==='OrthographicCamera'&&finite(f.camera.matrix,16)&&finite(f.camera.projection,16)&&finite(f.camera.position,3)&&finite(f.camera.quaternion,4)&&typeof f.camera.zoom==='number'&&Number.isFinite(f.camera.zoom)&&f.camera.zoom>0&&[f.camera.left,f.camera.right,f.camera.top,f.camera.bottom,f.camera.near,f.camera.far].every(v=>typeof v==='number'&&Number.isFinite(v))&&f.camera.left<f.camera.right&&f.camera.bottom<f.camera.top&&f.camera.near>0&&f.camera.far>f.camera.near);
 fixedCamera(row,f);
 const seen=new Set(),models={direct:decode(direct,'direct',state),history:decode(history,'history',state)},out={};
 const gr=new Map(geom.groups.map(x=>[x.uuid,x]));assert.equal(gr.size,geom.groups.length);const ids=[...geom.groups,...geom.meshes].map(x=>x.uuid);assert(ids.every(x=>typeof x==='string'&&x.length>0)&&new Set(ids).size===ids.length);
 const common=geom.groups.filter(x=>x.name==='Original Ti2-E source and distinct historical geometry'),datum=geom.groups.filter(x=>x.name==='Rigid historical source base-center registration');assert.equal(common.length,1);assert.equal(datum.length,1);assert(common[0].parent===f.scene&&common[0].visible===true&&datum[0].parent===common[0].uuid&&datum[0].visible===(row.asset==='history'));const identity=new T.Matrix4().toArray();close(common[0].local,identity);close(common[0].world,identity);close(datum[0].local,models.history.root.matrixWorld.elements);close(datum[0].world,models.history.root.matrixWorld.elements);
 for(const [asset,m]of Object.entries(models)){
  const rootName=asset==='direct'?'Exact original Nikon Ti2-E reticle source':'Exact original historical Ti2-E installation',root=geom.groups.find(x=>x.name===rootName);assert(root&&root.visible===(asset==='direct'?row.asset==='direct':true)&&root.parent===(asset==='direct'?common[0].uuid:datum[0].uuid));close(root.local,identity);close(root.world,asset==='direct'?identity:models.history.root.matrixWorld.elements);
  const byPath=(group)=>{const chain=[];let x=group;while(x){chain.push(x);if(x.uuid===root.uuid)return chain; x=gr.get(x.parent)}return null};
  const groups=geom.groups.filter(x=>x.uuid!==root.uuid&&byPath(x));assert.equal(groups.length,m.nodes.length);
  const mapping=new Map();for(const [i,n]of m.nodes.entries()){const candidates=groups.filter(x=>x.name===n.name);assert(candidates.length>=1);
   // Some historical names repeat; exact stable native order and matrix identify the original node.
   const a=candidates.find(x=>!seen.has(x.uuid)&&x.world.every((v,k)=>Math.abs(v-n.matrixWorld.elements[k])<1e-11));assert(a,asset+' source node '+i+' '+n.name);seen.add(a.uuid);mapping.set(n,a);close(a.local,n.matrix.elements);close(a.world,n.matrixWorld.elements);assert(a.visible===true)}
  for(const [n,a]of mapping){const p=m.nodes.includes(n.parent)?mapping.get(n.parent).uuid:root.uuid;assert.equal(a.parent,p)}
  const parts=geom.meshes.filter(x=>byPath(gr.get(x.parent)));assert.equal(parts.length,m.parts.length);
  for(const p of m.parts){const parent=mapping.get(m.nodes[p.index]);const a=parts.find(x=>x.parent===parent.uuid&&x.name===p.mesh.name);assert(a&&a.visible===true);close(a.local,p.mesh.matrix.elements);close(a.world,p.mesh.matrixWorld.elements);
   const g=geom.attrs[a.geometry];assert.deepEqual(g.attributes,p.attrs);assert.deepEqual(g.index,p.indexBytes);assert.deepEqual(a.material,p.material);p.nativeUUID=a.uuid;
  }
  const triangles=m.parts.reduce((s,p)=>s+p.mesh.geometry.index.count/3,0);out[asset]={nodes:m.nodes.length,primitives:parts.length,triangles};
 }
 assert.equal(geom.meshes.length,242);assert.equal(out.direct.nodes,96);assert.equal(out.history.nodes,148);assert.equal(out.direct.triangles,12832);assert.equal(out.history.triangles,22228);
 const c=new T.OrthographicCamera(f.camera.left,f.camera.right,f.camera.top,f.camera.bottom,f.camera.near,f.camera.far);c.zoom=f.camera.zoom;c.matrixWorld.fromArray(f.camera.matrix);c.matrixWorldInverse.copy(c.matrixWorld).invert();c.projectionMatrix.fromArray(f.camera.projection);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();c.position.fromArray(f.camera.position);c.quaternion.fromArray(f.camera.quaternion);
 const [x,y,w,h]=f.canvas.rect,ray=new T.Raycaster(),m=models[row.asset];const hits=[],points=row.hits.map(z=>z.point);
 const grid=[];for(const a of [.02,.5,.98])for(const b of [.02,.5,.98])grid.push([Math.round(x+w*a),Math.round(y+h*b)]);
 const targeted=row.name.startsWith('before-')||['pointer-source','pointer-right-source'].includes(row.name);
 assert.equal(points.length,targeted?10:9);assert.deepEqual(points.slice(0,9),grid);assert.equal(new Set(grid.map(z=>z.join(','))).size,9);
 if(targeted)assert(row.asset==='direct'&&row.hits[9].hit!==null&&row.hits[9].hit.source===true);

 for(const item of row.hits){assert(finite(item.point,2)&&item.point[0]>=x&&item.point[0]<x+w&&item.point[1]>=y&&item.point[1]<y+h&&item.owned===true);ray.setFromCamera({x:2*(item.point[0]-x)/w-1,y:1-2*(item.point[1]-y)/h},c);const nearest=ray.intersectObject(m.root,true)[0]??null;
  if(!nearest){assert.equal(item.hit,null);hits.push(null);continue}const p=m.parts.find(v=>v.mesh===nearest.object);assert(p);const got=item.hit;assert(got&&got.asset===row.asset&&got.originalName===m.nodes[p.index].name&&got.sourceUUID===p.nativeUUID&&Number.isInteger(got.nodeIndex)&&got.nodeIndex===p.index&&Number.isInteger(got.primitive)&&got.primitive===p.primitive&&got.action===p.action&&got.source===true&&got.authored===false);assert.equal(got.faceIndex,nearest.faceIndex);close(got.world,nearest.point.toArray(),1e-9);assert(Math.abs(got.distance-nearest.distance)<=1e-9);hits.push({source:got.originalName,uuid:got.sourceUUID,action:got.action,world:got.world,point:item.point,nodeIndex:got.nodeIndex,primitive:got.primitive,faceIndex:got.faceIndex,distance:got.distance,asset:got.asset})
 }
 if(row.whole){let max=0;for(const p of m.parts){const a=p.mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(p.mesh.matrixWorld).project(c);max=Math.max(max,Math.abs(v.x),Math.abs(v.y))}}assert(max<1);out.maxNDC=max}
 return {name:row.name,raw:row.raw,asset:row.asset,view:row.view,theme:row.theme,whole:row.whole,frame:f,counts:out,hits,points};
}
export function replay(raw){const x=codec.parseRaw(raw),report=codec.report(x.state);return {raw,state:x.state,rasterSHA:H(codec.raster(x.state)),report}}
if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url&&process.argv[2]){const input=JSON.parse(read(process.argv[2]));console.log(JSON.stringify(input.map(r=>r.kind==='raw'?{name:r.name,...replay(r.raw)}:proof(r))))}
