// Independent QA-only historical GLB / exact fixed-camera native ray replay.
// No product decoder, browser renderer, fitting, extra draw or UV trust.
import assert from 'node:assert/strict';
import {readFileSync}from 'node:fs';import {gunzipSync}from 'node:zlib';import {createHash}from 'node:crypto';import {resolve}from 'node:path';import {pathToFileURL}from 'node:url';
const hash=b=>createHash('sha256').update(b).digest('hex'),eq=(a,b,label)=>{const x=JSON.stringify(a),y=JSON.stringify(b);if(x!==y)throw Error((label??'exact JSON')+' SHA '+hash(Buffer.from(x??''))+' != '+hash(Buffer.from(y??'')))};
const HIST_SHA='7301452c3f78df75bf7b929c6cc5a1edab56678e9dd9e92db911cd4241da146a',DIRECT_SHA='5b97fa1faac27716a7cf899b40cead94b734ed5b9876d1e6867e91e7cd28d1b7';
const unique=a=>new Set(a).size===a.length,uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const rawThree='d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f';
function glb(bytes,hashExpected,len){assert.equal(hash(bytes),hashExpected);assert.equal(bytes.length,len);assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);const n=bytes.readUInt32LE(12);assert.equal(bytes.toString('ascii',16,20),'JSON');assert.equal(bytes.toString('ascii',24+n,28+n),'BIN\0');const bin=bytes.subarray(28+n);assert.equal(bytes.readUInt32LE(20+n),bin.length);return {json:JSON.parse(bytes.subarray(20,20+n)),bin}}
async function build(root){
 const vendor=resolve(root,'vendor/three/three.module.js');assert.equal(hash(readFileSync(vendor)),rawThree);
 const T=await import(pathToFileURL(vendor).href),{OrbitControls}=await import(pathToFileURL(resolve(root,'vendor/three/OrbitControls.js')).href);assert.equal(T.REVISION,'182');
 const z=readFileSync(resolve(root,'simulations/crystal-palace/working-models/10-07.glb.gz'));assert.equal(z.length,294301);assert.equal(hash(z),HIST_SHA);
 const hist=glb(gunzipSync(z),'a9ea09fb9acd6facbb561ec5c4e0a7d31b86bff34443d4078a18d5b157498ea1',1597124);
 const direct=glb(readFileSync(resolve(root,'equipment/10-07/sutter-mp285.glb')),DIRECT_SHA,156712);assert.equal(hash(hist.bin),'732bdbcce1d7f9f91fec0d1ddbe6839cce68c200f79b3b133bf9d1d606f40141');assert.equal(hash(direct.bin),'48f78806f98ff4cc9a458170073373612f215a4c10cfd39a76a27f9a5004480c');
 function group({json:j,bin},history){
  const root=new T.Group();root.name=history?'Separate original installed static MP-285/T geometry':'Original MP-285/T documentary geometry 10-07';
  function attr(id){
   const a=j.accessors[id],v=j.bufferViews[a.bufferView];assert.equal(v.buffer,0);assert.ok(!a.sparse&&!a.normalized);const n={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5126:4}[a.componentType],N=a.count*n*size,off=(v.byteOffset??0)+(a.byteOffset??0);assert.ok(n&&size&&(!v.byteStride||v.byteStride===size*n)&&N<=v.byteLength);const b=bin.subarray(off,off+N),data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);return new T.BufferAttribute(size===2?new Uint16Array(data):new Float32Array(data),n)
  }
  for(const i of j.scenes[0].nodes){
   const n=j.nodes[i],g=new T.Group();g.name=n.name??'Historical original node '+i;assert.ok(!n.children?.length&&Number.isInteger(n.mesh));
   if(history){g.matrix.fromArray(n.matrix);g.matrixAutoUpdate=false}else{g.position.fromArray(n.translation??[0,0,0]);g.quaternion.fromArray(n.rotation??[0,0,0,1]);g.scale.fromArray(n.scale??[1,1,1])}
   for(const [k,p]of j.meshes[n.mesh].primitives.entries()){
    const a=j.materials[p.material],geo=new T.BufferGeometry();
    for(const [key,attrName]of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[key]!==undefined)geo.setAttribute(attrName,attr(p.attributes[key]));
    if(p.indices!==undefined)geo.setIndex(attr(p.indices));
    geo.computeBoundingBox();geo.computeBoundingSphere();
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:a.doubleSided?T.DoubleSide:T.FrontSide}));m.name=g.name+(history?' · original':' · '+k);m.userData={sourceName:g.name,hasTexture:!!a.pbrMetallicRoughness?.baseColorTexture};g.add(m)
   }
   root.add(g)
  }root.updateMatrixWorld(true);return root
 }
 const h=group(hist,true),d=group(direct,false),a=new T.Box3().setFromObject(h),b=new T.Box3().setFromObject(d),ac=a.getCenter(new T.Vector3()),bc=b.getCenter(new T.Vector3()),translation=[bc.x-ac.x,b.min.y-a.min.y,bc.z-ac.z];eq(translation,[-.018050004243850726,-.928,.6105548998117447],'exact separate rigid original alignment');h.position.fromArray(translation);h.updateMatrixWorld(true);
 assert.equal(h.children.length,54);assert.equal(d.children.length,13);return {T,OrbitControls,h,d,translation}
}
function nativeFrameCamera(T,OrbitControls,f){
 assert.equal(f.view,'front');assert.ok(f.historical&&f.sourceVisible&&!f.originalVisible&&f.historicalVisible);assert.equal(f.camera.orthographic,true);const [w,h]=f.panel;assert.ok(Number.isInteger(w)&&w>0&&Number.isInteger(h)&&h>0);
 eq(f.canvas.backing,[w,h]);assert.equal(f.canvas.clientWidth,w);assert.equal(f.canvas.clientHeight,h);
 const height=.9*h/w,c=new T.OrthographicCamera(-.9/2,.9/2,height/2,-height/2,.001,6),orbit=new OrbitControls(c,null);
 c.position.fromArray([-.055,.075,.83]);c.zoom=1;orbit.target.fromArray([-.055,.075,.025]);orbit.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);
 const actual=f.camera,derived={orthographic:true,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom,position:c.position.toArray(),quaternion:c.quaternion.toArray(),scale:c.scale.toArray(),world:c.matrixWorld.toArray(),worldInverse:c.matrixWorldInverse.toArray(),projection:c.projectionMatrix.toArray(),projectionInverse:c.projectionMatrixInverse.toArray()};
 // Exact pinned original CPU arithmetic; no rounded coordinates or tolerance.
 eq(Object.fromEntries(Object.keys(derived).map(k=>[k,actual[k]])),derived,'actual fixed front camera and native projection matrices');
 eq(f.canvas.right,f.canvas.left+f.canvas.width);eq(f.canvas.bottom,f.canvas.top+f.canvas.height);eq(f.canvas.x,f.canvas.left);eq(f.canvas.y,f.canvas.top);
 assert.ok(f.canvas.width>0&&f.canvas.height>0&&!f.canvas.hidden&&f.canvas.x>=0&&f.canvas.y>=0&&f.canvas.right<=f.viewport[0]&&f.canvas.bottom<=f.viewport[1]);
 assert.ok(Math.abs(f.metricBarWidth-(.1/.9)*f.canvas.width)<=1); // existing metric-bar CSS-pixel gate
 return c
}
function geometryIdent(T,body,f){
 assert.equal(f.sourceUUID,f.historicalUUID);assert.notEqual(f.sourceUUID,f.originalUUID);assert.ok(uuid(f.sourceUUID)&&uuid(f.originalUUID)&&uuid(f.sceneUUID)&&uuid(f.camera.uuid));eq(f.sourceWorld,body.matrixWorld.toArray());eq(f.sourceLocal,body.matrix.toArray());assert.equal(f.nodes.length,body.children.length);
 const all=[f.sourceUUID,f.originalUUID,f.sceneUUID,f.camera.uuid];const map=new Map();
 for(const [i,n]of body.children.entries()){
  const a=f.nodes[i];assert.equal(a.name,n.name);assert.ok(a.visible&&uuid(a.uuid));all.push(a.uuid);eq(a.local,n.matrix.toArray());eq(a.world,n.matrixWorld.toArray());assert.equal(a.meshes.length,n.children.length);
  for(const [k,m]of n.children.entries()){
   const x=a.meshes[k];assert.equal(x.name,m.name);assert.ok(x.visible&&uuid(x.uuid)&&uuid(x.geometryUUID)&&uuid(x.materialUUID));all.push(x.uuid,x.geometryUUID);assert.equal(x.side,m.material.side);assert.equal(x.indices,m.geometry.index?.count??null);assert.equal(x.vertices,m.geometry.attributes.position.count);eq(x.local,m.matrix.toArray());eq(x.world,m.matrixWorld.toArray());assert.ok(m.userData.hasTexture?uuid(x.textureUUID):x.textureUUID===null);map.set(m,{uuid:x.uuid,nodeUUID:a.uuid,textureUUID:x.textureUUID})
  }
 }
 assert.ok(unique(all));return map
}
const notTime=x=>Object.fromEntries(Object.entries(x).filter(([k])=>!['at','sequence'].includes(k))),notLabels=x=>Object.fromEntries(Object.entries(notTime(x)).filter(([k])=>!['labelsEnabled','labelsHidden','labelRows'].includes(k)));
function sourceRays(T,h,c,f,map){
 const m=h.getObjectByName('Historical original node 53').children[0],native=map.get(m),r=f.canvas;
 const p=m.geometry.attributes.position,v=new T.Vector3(),points=[];for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).project(c);points.push({x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2})}
 const box={left:Math.min(...points.map(v=>v.x)),right:Math.max(...points.map(v=>v.x)),top:Math.min(...points.map(v=>v.y)),bottom:Math.max(...points.map(v=>v.y))},ray=new T.Raycaster(),rays=[],samples=[];
 for(let x=Math.ceil(box.left)+1;x<Math.floor(box.right)-1;x++)for(let y=Math.ceil(box.top)+1;y<Math.floor(box.bottom)-1;y++){
  const xx=x+.5,yy=y+.5;ray.setFromCamera(new T.Vector2(2*(xx-r.left)/r.width-1,1-2*(yy-r.top)/r.height),c);
  const hit=ray.intersectObject(h,true)[0],ob=hit?.object,id=map.get(ob);
  rays.push({x,y,owned:true,hit:hit?{name:ob.userData.sourceName,uuid:id.uuid,nodeUUID:id.nodeUUID,faceIndex:hit.faceIndex,point:hit.point.toArray(),distance:hit.distance,uv:hit.uv?.toArray()??null}:null});
  if(ob===m&&hit.uv)samples.push({x,y,uv:hit.uv.toArray(),uuid:native.uuid,nodeUUID:native.nodeUUID})
 }
 assert.ok(rays.length>100&&samples.length>100);return {points,box,rays,samples,textureUUID:native.textureUUID,meshUUID:native.uuid,nodeUUID:native.nodeUUID}
}
function compareRayReceipt(actual,expected){
 for(const key of ['points','box','textureUUID','meshUUID','nodeUUID'])eq(actual[key],expected[key],'independent exact original geometry '+key);
 for(const k of ['rays','samples']){assert.equal(actual[k].length,expected[k].length,k);for(let i=0;i<expected[k].length;i++)eq(actual[k][i],expected[k][i],'independent exact original '+k+' row '+i)}
}
export async function verifyHistoricalGeometry(root,record,on,off){
 const a=on.nativeFrameBefore,b=on.nativeFrameAfter,c=off.nativeFrameBefore,d=off.nativeFrameAfter,f=record.rayFrame;
 eq(notTime(a),notTime(b),'actual historical on frame stable');eq(notTime(c),notTime(d),'actual historical off frame stable');eq(notLabels(a),notLabels(c),'historical on/off exact source/camera/CSS/owner');eq(notTime(d),notTime(f),'native texture roster same existing off frame');
 assert.ok(a.labelsEnabled&&!a.labelsHidden&&!c.labelsEnabled&&c.labelsHidden&&a.at<=b.at&&b.at<=c.at&&c.at<=d.at&&d.at<=f.at&&a.sequence<=b.sequence&&b.sequence<=c.sequence&&c.sequence<=d.sequence&&d.sequence<=f.sequence);
 const {T,OrbitControls,h}=await build(root),camera=nativeFrameCamera(T,OrbitControls,f),map=geometryIdent(T,h,f),expected=sourceRays(T,h,camera,f,map),actual=record.native;
 assert.equal(actual.sceneUUID,f.sceneUUID);assert.equal(actual.cameraUUID,f.camera.uuid);assert.equal(actual.sourceUUID,f.sourceUUID);
 compareRayReceipt(actual,expected);
 return {name:record.name,document:f.document,sourceUUID:f.sourceUUID,sceneUUID:f.sceneUUID,cameraUUID:f.camera.uuid,exactFixedFrontCamera:true,exactOriginalMatrices:true,candidateRays:expected.rays.length,textureRays:expected.samples.length,exactOriginalClosestUV:true}
}
export async function selftestGeometry(root){
 const {T,OrbitControls,h,d}=await build(root),w=1558,z=1008,height=.9*z/w,c=new T.OrthographicCamera(-.45,.45,height/2,-height/2,.001,6),o=new OrbitControls(c,null);c.position.fromArray([-.055,.075,.83]);c.zoom=1;o.target.fromArray([-.055,.075,.025]);o.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);
 const cv={x:12,y:12,width:w,height:z,left:12,top:12,right:12+w,bottom:12+z,clientWidth:w,clientHeight:z,backing:[w,z],hidden:false};
 const f={view:'front',historical:true,sourceVisible:true,originalVisible:false,historicalVisible:true,sourceUUID:h.uuid,historicalUUID:h.uuid,originalUUID:d.uuid,sceneUUID:new T.Scene().uuid,sourceWorld:h.matrixWorld.toArray(),sourceLocal:h.matrix.toArray(),panel:[w,z],canvas:cv,viewport:[1600,1200],metricBarWidth:Math.round((.1/.9)*w*64)/64,camera:{uuid:c.uuid,orthographic:true,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom,position:c.position.toArray(),quaternion:c.quaternion.toArray(),scale:c.scale.toArray(),world:c.matrixWorld.toArray(),worldInverse:c.matrixWorldInverse.toArray(),projection:c.projectionMatrix.toArray(),projectionInverse:c.projectionMatrixInverse.toArray()},document:{documentId:'modeled-cpu-only'},at:1,sequence:1,labelsEnabled:true,labelsHidden:false,labelRows:[],nodes:h.children.map(n=>({name:n.name,uuid:n.uuid,local:n.matrix.toArray(),world:n.matrixWorld.toArray(),visible:true,meshes:n.children.map(m=>({name:m.name,uuid:m.uuid,geometryUUID:m.geometry.uuid,materialUUID:m.material.uuid,local:m.matrix.toArray(),world:m.matrixWorld.toArray(),visible:true,side:m.material.side,indices:m.geometry.index?.count??null,vertices:m.geometry.attributes.position.count,textureUUID:m.userData.hasTexture?new T.Texture().uuid:null}))}))};
 const m=geometryIdent(T,h,f),native={...sourceRays(T,h,c,f,m),sceneUUID:f.sceneUUID,cameraUUID:f.camera.uuid,sourceUUID:f.sourceUUID};
 const on={nativeFrameBefore:f,nativeFrameAfter:{...f,at:2}},offFrame={...f,labelsEnabled:false,labelsHidden:true,at:3};const off={nativeFrameBefore:offFrame,nativeFrameAfter:{...offFrame,at:4}},r={name:'modeled-cpu-only',rayFrame:{...offFrame,at:5},native};const good=await verifyHistoricalGeometry(root,r,on,off);
 const adverse=[
  x=>{for(const q of x.native.samples)q.uv[0]=1-q.uv[0];for(const q of x.native.rays)if(q.hit?.uuid===x.native.meshUUID)q.hit.uv[0]=1-q.hit.uv[0]},
  x=>{x.native.rays.pop()},x=>{x.native.points[0].x+=1},x=>{x.native.box.left+=1},x=>{x.native.samples[0].uuid=x.rayFrame.originalUUID},
  x=>{x.rayFrame.nodes[53].world[12]+=.01},x=>{x.rayFrame.camera.projection[0]+=.01}
 ];for(const [i,mutate] of adverse.entries()){const bad=structuredClone(r);mutate(bad);
  if(i<5)assert.throws(()=>compareRayReceipt(bad.native,native));
  else if(i===5)assert.throws(()=>geometryIdent(T,h,bad.rayFrame));
  else assert.throws(()=>nativeFrameCamera(T,OrbitControls,bad.rayFrame));
 }
 return {modeledCPUOnly:true,positive:good,adverseRejected:adverse.length}
}

// Independent direct source proof: immutable original GLB, canonical inert
// source pose and original separate schematic occluders. Actual passive
// frame matrices/typed buffers, no product getter, source draw, or fit.
const KEY='bts.instrument.10-07.inert-coordinate-archive.v1',WRITER='Exclusive writer · exact session';
const finite=x=>typeof x==='number'&&Number.isFinite(x),clock=x=>finite(x)&&x>=0,deq=(a,b)=>assert.deepEqual(a,b);
const views={overall:{p:[.58,.40,.78],t:[-.055,.075,.025],w:.9,b:.1},front:{p:[-.055,.075,.83],t:[-.055,.075,.025],w:.9,b:.1},rear:{p:[-.055,.075,-.83],t:[-.055,.075,.025],w:.9,b:.1},left:{p:[-.9,.075,.025],t:[-.055,.075,.025],w:.9,b:.1},right:{p:[.8,.075,.025],t:[-.055,.075,.025],w:.9,b:.1},stage:{p:[.40,.25,.35],t:[.16,.082,.009],w:.32,b:.05},controls:{p:[.06,.24,.38],t:[.02,.04,.16],w:.19,b:.02}};
async function directBody(root,model,raw){
 const {T,OrbitControls,d}=await build(root),s=raw===null?model.initial():model.parse(raw).snapshot,r=model.inspect(s).originalDiagnostic;assert.ok(!s.hold);
 const [x,y,z]=r?.local.appliedStageMm??[0,0,0],[u,v,w]=r?.sample.tipSampleMm??[4,-2,1],origin=[.2085,.125,.016],rig=new T.Group(),guides=new T.Group();
 rig.name='MP-285/T original with separate schematic reference';guides.name='Separate schematic coordinate reference, not actual hardware';rig.add(d,guides);
 for(const [k,p]of [['slide_x',[x/1000,0,0]],['slide_xy',[x/1000,0,-y/1000]],['slide_z',[x/1000,z/1000,-y/1000]]])d.getObjectByName(k).position.add(new T.Vector3(...p));
 const mark=new T.Mesh(new T.SphereGeometry(.0026,16,10),new T.MeshBasicMaterial({color:'#f4ad4c'}));mark.name='Abstract sample-frame mark';mark.userData={original:false,sourceName:'datum-marker',sourcePrimitive:null};mark.position.fromArray([origin[0]+u/1000,origin[1]+w/1000,origin[2]-v/1000]);guides.add(mark);
 for(const [dir,color,name]of [[[1,0,0],0xc26755,'reference X'],[[0,0,-1],0x4d9e70,'reference Y'],[[0,1,0],0x4291bc,'reference Z']]){const a=new T.ArrowHelper(new T.Vector3(...dir),new T.Vector3(...origin),.023,color,.005,.004);a.name=name;a.line.raycast=()=>{};a.cone.userData={original:false,sourceName:name,sourcePrimitive:null};guides.add(a)}
 rig.updateMatrixWorld(true);return {T,OrbitControls,d,rig,guides}
}
function cameraData(c){return {orthographic:true,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom,position:c.position.toArray(),quaternion:c.quaternion.toArray(),scale:c.scale.toArray(),world:c.matrixWorld.toArray(),worldInverse:c.matrixWorldInverse.toArray(),projection:c.projectionMatrix.toArray(),projectionInverse:c.projectionMatrixInverse.toArray()}}
function directCamera(body,f,fixed=true){
 const {T,OrbitControls}=body,v=views[f.view],a=f.camera,r=f.canvas,[pw,ph]=f.panel;
 assert.ok(v&&a.orthographic===true&&f.historical===false&&f.sourceVisible===true&&f.originalVisible===true&&f.historicalVisible===false&&r.hidden===false&&f.sourceUUID===f.originalUUID&&f.sourceUUID!==f.historicalUUID&&uuid(f.sceneUUID)&&uuid(a.uuid)&&clock(f.document.timeOrigin)&&clock(f.at)&&Number.isInteger(f.sequence)&&f.sequence>=0);
 assert.ok(f.authorityText===WRITER&&f.held.length===1&&f.held[0].name===KEY&&f.held[0].mode==='exclusive'&&typeof f.held[0].clientId==='string'&&f.held[0].clientId&&Number.isInteger(f.writes)&&f.writes>=0);
 assert.ok(Number.isInteger(pw)&&pw>0&&Number.isInteger(ph)&&ph>0);deq(r.backing,[pw,ph]);deq([r.clientWidth,r.clientHeight],[pw,ph]);
 assert.ok(['left','right','top','bottom','width','height','x','y'].every(k=>finite(r[k]))&&r.width>0&&r.height>0);deq([r.x,r.y,r.right,r.bottom],[r.left,r.top,r.left+r.width,r.top+r.height]);assert.ok(r.x>=0&&r.y>=0&&r.right<=f.viewport[0]&&r.bottom<=f.viewport[1]&&Math.abs(f.metricBarWidth-v.b/(v.w/a.zoom)*pw)<=1);
 const h=v.w*ph/pw,c=new T.OrthographicCamera(-v.w/2,v.w/2,h/2,-h/2,.001,6);
 if(fixed){const o=new OrbitControls(c,null);c.position.fromArray(v.p);c.zoom=1;o.target.fromArray(v.t);o.update();c.userData.independentTarget=o.target.toArray()}else{assert.ok(a.position.length===3&&a.position.every(finite)&&a.quaternion.length===4&&a.quaternion.every(finite)&&finite(a.zoom)&&a.zoom>0);c.position.fromArray(a.position);c.quaternion.fromArray(a.quaternion);c.zoom=a.zoom}
 c.updateProjectionMatrix();c.updateMatrixWorld(true);const expected=cameraData(c);eq(Object.fromEntries(Object.keys(expected).map(k=>[k,a[k]])),expected,'exact actual direct camera matrices');return c
}
function buffers(m){const read=a=>({count:a.count,itemSize:a.itemSize,arrayType:a.array.constructor.name,bytes:a.array.byteLength,sha256:hash(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))});return {attributes:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,v])=>[k,read(v)])),index:m.geometry.index?read(m.geometry.index):null}}
function directIdentity(body,f){
 const {d,rig,guides}=body,a=f.directRig,map=new Map(),ids=[f.sceneUUID,f.camera.uuid,f.sourceUUID,f.historicalUUID,a.uuid,a.guidesUUID];assert.ok(a.visible===true&&a.guidesVisible===true&&ids.every(uuid));
 for(const [o,l,w]of [[rig,a.local,a.world],[guides,a.guidesLocal,a.guidesWorld],[d,f.sourceLocal,f.sourceWorld]]){eq(l,o.matrix.toArray(),'direct local');eq(w,o.matrixWorld.toArray(),'direct world')}
 function mesh(m,q){assert.ok(q.visible===true&&uuid(q.uuid)&&uuid(q.geometryUUID)&&uuid(q.materialUUID));ids.push(q.uuid);assert.equal(q.name,m.name);assert.equal(q.side,m.material.side);assert.equal(q.indices,m.geometry.index?.count??null);assert.equal(q.vertices,m.geometry.attributes.position.count);eq(q.local,m.matrix.toArray());eq(q.world,m.matrixWorld.toArray());deq(q.geometryBuffers,buffers(m))}
 assert.equal(f.nodes.length,d.children.length);
 for(const [i,n]of d.children.entries()){const q=f.nodes[i];assert.equal(q.name,n.name);assert.ok(q.visible===true&&uuid(q.uuid));ids.push(q.uuid);eq(q.local,n.matrix.toArray());eq(q.world,n.matrixWorld.toArray());assert.equal(q.meshes.length,n.children.length);for(const [j,m]of n.children.entries()){const x=q.meshes[j];mesh(m,x);ids.push(x.geometryUUID);assert.equal(x.textureUUID,null);map.set(m,{uuid:x.uuid,nodeUUID:q.uuid,sourceName:n.name,primitive:j,original:true})}}
 const ms=[];guides.traverse(m=>{if(m.isMesh)ms.push(m)});assert.equal(ms.length,4);assert.equal(a.meshes.length,4);for(const [i,m]of ms.entries()){const x=a.meshes[i];mesh(m,x);assert.ok(uuid(x.parentUUID));if(i===0)assert.equal(x.parentUUID,a.guidesUUID);else ids.push(x.parentUUID);deq([x.parentName,x.sourceName,x.primitive,x.original],[m.parent.name,m.userData.sourceName,null,false]);map.set(m,{uuid:x.uuid,nodeUUID:x.parentUUID,sourceName:x.sourceName,primitive:null,original:false})}
 assert.ok(unique(ids));return map
}
function directContext(body,f,fixed=true){
 const camera=directCamera(body,f,fixed),ids=directIdentity(body,f),{T,rig,d}=body,r=f.canvas,ray=new T.Raycaster();
 const nearest=(x,y)=>{ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera);return ray.intersectObject(rig,true)[0]??null};
 function expected(obs,x,y){assert.ok(obs&&finite(x)&&finite(y)&&obs.x===x&&obs.y===y&&typeof obs.owned==='boolean'&&typeof obs.within==='boolean');const within=x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom,dom=obs.domOwner;assert.equal(obs.within,within);
  if(dom!==null){assert.ok(dom&&typeof dom.tag==='string'&&dom.tag&&typeof dom.id==='string'&&typeof dom.sameCanvas==='boolean'&&dom.connected===true);if(dom.sameCanvas)deq([dom.tag,dom.id],['CANVAS','model'])}
  assert.equal(obs.owned,within&&dom!==null&&dom.sameCanvas);const base={x,y,owned:obs.owned,within,domOwner:dom};if(!obs.owned)return {...base,sourceName:null,uuid:null};
  const h=nearest(x,y),id=h&&ids.get(h.object);assert.ok(!h||id);return {...base,sourceName:id?.sourceName??null,uuid:id?.uuid??null,groupUUID:id?.nodeUUID??null,primitive:id?.primitive??null,original:id?.original===true,historical:false,point:h?.point.toArray()??null,uv:h?.uv?.toArray()??null,faceIndex:h?.faceIndex??null,distance:h?.distance??null}
 }
 const projected=p=>{const z=p.clone().project(camera);return {x:r.left+(z.x+1)*r.width/2,y:r.top+(1-z.y)*r.height/2,ndc:z}};
 function anchor(kind){const g=d.getObjectByName(kind),box=new T.Box3().setFromObject(g),c=box.getCenter(new T.Vector3()),v=box.getSize(new T.Vector3()),points=[[0,0,0],[0,.4,0],[0,0,.4],[0,0,-.4],[.4,0,0],[-.4,0,0],[.2,.4,0],[-.2,.4,0],[0,.4,.25],[0,.4,-.25]].map(([x,y,z])=>c.clone().add(new T.Vector3(v.x*x,v.y*y,v.z*z)));
  for(const m of g.children){const a=m.geometry.attributes.position,ix=m.geometry.index,nt=ix.count/3;for(let s=0;s<Math.min(16,nt);s++){const k=Math.floor(s*nt/Math.min(16,nt))*3,u=new T.Vector3(),v2=new T.Vector3(),w=new T.Vector3();u.fromBufferAttribute(a,ix.getX(k));v2.fromBufferAttribute(a,ix.getX(k+1));w.fromBufferAttribute(a,ix.getX(k+2));points.push(u.add(v2).add(w).multiplyScalar(1/3).applyMatrix4(m.matrixWorld))}}
  for(const p of points){const {x,y,ndc:v}=projected(p);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;const h=nearest(x,y),id=h&&ids.get(h.object);if(id?.sourceName!==kind)continue;return {x,y,localX:x-r.left,localY:y-r.top,firstHit:{name:h.object.name,sourceName:id.sourceName,uuid:id.uuid,sourceNodeUUID:id.nodeUUID,sourcePrimitive:id.primitive,original:id.original,point:h.point.toArray(),distance:h.distance,uv:h.uv?.toArray()??null}}}return null
 }
 function info(kind){const g=d.getObjectByName(kind),vertices=[];assert.ok(g?.isGroup);for(const m of g.children){const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld),z=projected(p);if(Number.isFinite(z.ndc.x+z.ndc.y+z.ndc.z)&&Math.abs(z.ndc.z)<=1)vertices.push({x:z.x,y:z.y})}}assert.ok(vertices.length);return {groupUUID:ids.get(g.children[0]).nodeUUID,meshUUIDs:g.children.map(m=>ids.get(m).uuid),groupVertices:vertices.length,bounds:{left:Math.min(...vertices.map(q=>q.x)),right:Math.max(...vertices.map(q=>q.x)),top:Math.min(...vertices.map(q=>q.y)),bottom:Math.max(...vertices.map(q=>q.y))}}}
 return {frame:f,camera,rect:r,anchor,info,expected}
}
function directScan(ctx,kind,span,p=null){
 const info=ctx.info(kind),anchor=ctx.anchor(kind),rows=[],matches=[],robust=[],seen=new Set(),r=ctx.rect;assert.ok([.25,1].includes(span));
 const modeled=(x,y)=>{const within=x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom;return {x,y,within,owned:within,domOwner:within?{tag:'CANVAS',id:'model',sameCanvas:true,connected:true}:null}};
 const sample=(x,y,a)=>{const q=ctx.expected(p?a:modeled(x,y),x,y);if(p)deq(a,q);return q},same=(q,m)=>q.owned===true&&q.original===true&&q.historical===false&&q.sourceName===kind&&q.groupUUID===info.groupUUID&&q.uuid===m;
 function scan(x,y){const key=x+':'+y;if(seen.has(key))return;seen.add(key);const center=sample(x,y,p?.rows[rows.length]);rows.push(center);if(!same(center,center.uuid))return;const original=p?.matches[matches.length],neighbors=[];
  for(const dx of [-span,0,span])for(const dy of [-span,0,span]){const a=original?.neighbors[neighbors.length];if(p){assert.equal(a.dx,dx);assert.equal(a.dy,dy)}neighbors.push({dx,dy,...sample(x+dx,y+dy,a&&Object.fromEntries(Object.entries(a).filter(([k])=>k!=='dx'&&k!=='dy')))})}
  const q={...center,neighbors};if(p)deq(q,original);matches.push(q);if(neighbors.every(v=>same(v,center.uuid)))robust.push(q)
 }
 if(anchor)for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1,1,-2,2])scan(Math.round(anchor.x)+dx,Math.round(anchor.y)+dy);
 let method='actual-source-anchor-interior';if(!robust.length){method='actual-bounded-source-vertex-interior';const b=info.bounds,x0=Math.max(Math.ceil(r.left),Math.ceil(b.left)),x1=Math.min(Math.ceil(r.right)-1,Math.floor(b.right)),y0=Math.max(Math.ceil(r.top),Math.ceil(b.top)),y1=Math.min(Math.ceil(r.bottom)-1,Math.floor(b.bottom)),cells=(x1-x0+1)*(y1-y0+1);assert.ok(x0<=x1&&y0<=y1&&cells<=65536);for(let x=x0;x<=x1&&!robust.length;x++)for(let y=y0;y<=y1&&!robust.length;y++)scan(x,y)}
 const q={anchor,method,...info,sourceUUID:ctx.frame.sourceUUID,sceneUUID:ctx.frame.sceneUUID,cameraUUID:ctx.frame.camera.uuid,scanned:rows.length,matched:matches.length,robust:robust.length,rows,matches,chosen:robust[0]??null,span,historical:false};assert.ok(q.robust>0&&q.scanned<=65561);if(p)for(const [k,v]of Object.entries(q))deq(p[k],v);return q
}
function framePair(a,b){eq(notTime(a),notTime(b),'actual existing direct source frame stable');assert.ok(clock(a.at)&&clock(b.at)&&a.at<=b.at&&a.sequence<=b.sequence)}
export async function verifyDirectProbe(root,model,p,kind){
 assert.ok(p&&Array.isArray(p.rows)&&Array.isArray(p.matches)&&p.historical===false);const f=p.nativeFrameBefore,g=p.nativeFrameAfter;framePair(f,g);
 const ctx=directContext(await directBody(root,model,f.raw),f),q=directScan(ctx,kind,p.span,p),v=views[f.view],c=f.camera;deq(p.camera,{view:f.view,orthographic:true,horizontalWidthM:(c.right-c.left)/c.zoom,position:c.position,target:ctx.camera.userData.independentTarget,zoom:c.zoom});
 return {kind,document:f.document,sourceUUID:f.sourceUUID,rootUUID:f.directRig.uuid,sceneUUID:f.sceneUUID,cameraUUID:c.uuid,raw:f.raw,writes:f.writes,held:f.held,frameAt:f.at,rays:q.scanned,matches:q.matched,robust:q.robust,chosen:q.chosen,exactDirectOriginalGLB:true,exactSchematicOccluders:true}
}
export async function verifyDirectMotion(root,model,actual,p,before,held,event){
 const f=actual.nativeFrameBefore,g=actual.nativeFrameAfter,old=p.nativeFrameBefore;framePair(f,g);assert.ok(actual.ownerCaptured===true&&event.type==='pointermove'&&event.trusted===true&&event.primary===true&&event.buttons===1&&event.owned===true&&event.captured===true&&clock(event.nativeTimeStamp)&&clock(event.at)&&event.nativeTimeStamp<=event.at&&event.at<=held.native.at&&held.native.at<=f.at);
 deq(actual.event,event);deq(event.document,f.document);deq([event.sourceUUID,event.sourceGroupUUID,event.sceneUUID,event.cameraUUID,event.raw,event.writes,event.authorityText],[f.sourceUUID,p.chosen.groupUUID,f.sceneUUID,f.camera.uuid,f.raw,f.writes,WRITER]);deq(event.rect,Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,f.canvas[k]])));deq(event.domOwner,actual.sample.domOwner);
 deq(f.document,old.document);deq(f.held,old.held);deq([f.raw,f.writes],[old.raw,old.writes]);for(const k of ['sourceUUID','sourceWorld','sourceLocal','originalUUID','historicalUUID','sceneUUID','directRig','nodes','canvas','panel','viewport','view'])deq(f[k],old[k]);
 const a=f.camera;assert.equal(a.uuid,old.camera.uuid);deq([a.position,a.world,a.projection,a.quaternion,a.zoom,(a.right-a.left)/a.zoom],[held.camera.position,held.camera.matrix,held.camera.projection,held.camera.target,held.camera.zoom,held.camera.width]);assert.notDeepEqual(a.world,old.camera.world);deq(old.camera.world,before.camera.matrix);deq([actual.sceneUUID,actual.sourceUUID,actual.cameraUUID],[f.sceneUUID,f.sourceUUID,a.uuid]);
 const ctx=directContext(await directBody(root,model,f.raw),f,false),q=ctx.expected(actual.sample,event.x,event.y);deq(q,actual.sample);assert.ok(q.owned===true&&q.original===true&&q.historical===false&&q.sourceName===p.chosen.sourceName&&q.groupUUID===p.chosen.groupUUID);deq([actual.name,actual.original,actual.groupUUID,actual.meshUUID,actual.owned],[q.sourceName,q.original,q.groupUUID,q.uuid,q.owned]);
 return {document:f.document,sourceUUID:f.sourceUUID,sceneUUID:f.sceneUUID,cameraUUID:a.uuid,owner:event.id,actualEvent:[event.x,event.y,event.nativeTimeStamp,event.at],exactSameSemantic:true,actualMeshChanged:q.uuid!==p.chosen.uuid,actualCameraChanged:true,sample:q}
}
function modeledMeta(m){return {name:m.name,uuid:m.uuid,geometryUUID:m.geometry.uuid,materialUUID:m.material.uuid,local:m.matrix.toArray(),world:m.matrixWorld.toArray(),visible:true,side:m.material.side,vertices:m.geometry.attributes.position.count,indices:m.geometry.index?.count??null,geometryBuffers:buffers(m)}}
export async function modeledDirectProbe(root,model,raw,kind='joy_xy',span=.25,panel=[1558,1008]){
 const b=await directBody(root,model,raw),{T,OrbitControls,d,rig,guides}=b,[pw,ph]=panel,v=views.controls,c=new T.OrthographicCamera(-v.w/2,v.w/2,v.w*ph/pw/2,-v.w*ph/pw/2,.001,6),o=new OrbitControls(c,null);c.position.fromArray(v.p);o.target.fromArray(v.t);o.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);
 const canvas={x:12,y:12,left:12,top:12,right:12+pw,bottom:12+ph,width:pw,height:ph,clientWidth:pw,clientHeight:ph,backing:panel,hidden:false},meshes=[];guides.traverse(m=>{if(m.isMesh)meshes.push({...modeledMeta(m),parentUUID:m.parent.uuid,parentName:m.parent.name,sourceName:m.userData.sourceName,primitive:null,original:false})});
 const f={document:{documentId:'modeled-cpu-only',documentURL:'http://127.0.0.1/entry',topWindow:true,frameName:'',timeOrigin:1},at:1,sequence:1,sceneUUID:new T.Scene().uuid,sourceUUID:d.uuid,originalUUID:d.uuid,historicalUUID:new T.Group().uuid,sourceVisible:true,originalVisible:true,historicalVisible:false,historical:false,view:'controls',sourceLocal:d.matrix.toArray(),sourceWorld:d.matrixWorld.toArray(),canvas,panel,viewport:[pw+42,ph+192],metricBarWidth:v.b/v.w*pw,raw,writes:1,authorityText:WRITER,held:[{name:KEY,mode:'exclusive',clientId:'modeled-native-lock'}],directRig:{uuid:rig.uuid,local:rig.matrix.toArray(),world:rig.matrixWorld.toArray(),visible:true,guidesUUID:guides.uuid,guidesLocal:guides.matrix.toArray(),guidesWorld:guides.matrixWorld.toArray(),guidesVisible:true,meshes},camera:{uuid:c.uuid,...cameraData(c)},nodes:d.children.map(n=>({name:n.name,uuid:n.uuid,local:n.matrix.toArray(),world:n.matrixWorld.toArray(),visible:true,meshes:n.children.map(m=>({...modeledMeta(m),textureUUID:null}))}))};
 const p=directScan(directContext(b,f),kind,span);return {...p,camera:{view:'controls',orthographic:true,horizontalWidthM:.19,position:c.position.toArray(),target:o.target.toArray(),zoom:1},nativeFrameBefore:f,nativeFrameAfter:{...f,at:2}}
}
export async function selftestDirect(root,model,raw){
 const p=await modeledDirectProbe(root,model,raw),proof=await verifyDirectProbe(root,model,p,'joy_xy'),narrow=await modeledDirectProbe(root,model,raw,'joy_xy',1,[350,600]),small=await verifyDirectProbe(root,model,narrow,'joy_xy');assert.ok(small.robust<small.matches);
 const controls=[x=>delete x.rows,x=>delete x.matches,x=>x.rows.pop(),x=>x.rows[0].x+=1,x=>x.matches[0].neighbors[0].y+=999,x=>x.matches[0].neighbors[0].primitive='fake',x=>x.chosen.point=[1,2,3],x=>x.chosen.uv=[.5,.5],x=>x.chosen.original='true',x=>x.rows[0].owned=1,x=>x.nativeFrameAfter.camera.world[12]+=1,x=>x.nativeFrameBefore.authorityText='Not Exclusive writer',x=>x.nativeFrameBefore.at=-1,x=>x.nativeFrameBefore.nodes[0].world[12]+=1,x=>x.nativeFrameAfter.directRig.meshes[0].world[12]+=1,x=>x.nativeFrameBefore.nodes[0].meshes[0].geometryBuffers.attributes.position.sha256='0'.repeat(64),x=>x.nativeFrameBefore.directRig.meshes[0].geometryBuffers.attributes.position.sha256='0'.repeat(64)];
 for(const mutate of controls){const bad=structuredClone(p);mutate(bad);await assert.rejects(()=>verifyDirectProbe(root,model,bad,'joy_xy'))}
 const forged=structuredClone(narrow);forged.matches=forged.matches.filter(x=>x.neighbors.every(v=>v.uuid===x.uuid));await assert.rejects(()=>verifyDirectProbe(root,model,forged,'joy_xy'));
 return {modeledCPUOnly:true,positiveRays:proof.rays,positiveMatches:proof.matches,positiveRobust:proof.robust,narrowRays:small.rays,narrowMatches:small.matches,narrowRobust:small.robust,adversaries:controls.length+1,probe:p}
}
export async function selftestDirectMotion(root,model,p){
 const f=p.nativeFrameBefore,b=await directBody(root,model,f.raw),{OrbitControls}=b,c=directContext(b,f).camera,o=new OrbitControls(c,null);c.position.fromArray(views.controls.p);o.target.fromArray(views.controls.t);o.update();o._rotateLeft(2*Math.PI/f.panel[1]);o.update();c.updateProjectionMatrix();c.updateMatrixWorld(true);
 const camera={uuid:f.camera.uuid,...cameraData(c)},moved={...f,at:6,sequence:2,camera},event={type:'pointermove',trusted:true,primary:true,buttons:1,owned:true,captured:true,id:1,x:p.chosen.x+1,y:p.chosen.y,at:4,nativeTimeStamp:4,document:f.document,sourceUUID:f.sourceUUID,sourceGroupUUID:p.chosen.groupUUID,sceneUUID:f.sceneUUID,cameraUUID:camera.uuid,raw:f.raw,writes:f.writes,authorityText:WRITER,rect:Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,f.canvas[k]])),domOwner:{tag:'CANVAS',id:'model',sameCanvas:true,connected:true}};
 const ctx=directContext(b,moved,false),sample=ctx.expected({x:event.x,y:event.y,owned:true,within:true,domOwner:event.domOwner},event.x,event.y),actual={event,sample,sceneUUID:f.sceneUUID,cameraUUID:camera.uuid,sourceUUID:f.sourceUUID,ownerCaptured:true,name:sample.sourceName,original:sample.original,groupUUID:sample.groupUUID,meshUUID:sample.uuid,owned:sample.owned,nativeFrameBefore:moved,nativeFrameAfter:{...moved,at:7}};
 const prior={camera:{matrix:f.camera.world}},held={native:{at:5},camera:{position:camera.position,matrix:camera.world,projection:camera.projection,target:camera.quaternion,zoom:camera.zoom,width:.19}};
 const proof=await verifyDirectMotion(root,model,actual,p,prior,held,event);assert.ok(proof.exactSameSemantic&&proof.actualCameraChanged);
 const negatives=[x=>delete x.sample,x=>x.sample.x+=1,x=>x.sample.primitive='fake',x=>x.sample.point=[1,2,3],x=>x.sample.uv=[1,0],x=>x.sample.uuid='fake',x=>x.ownerCaptured=false,x=>x.event.x+=1,x=>x.nativeFrameBefore.camera.world[12]+=1,x=>x.nativeFrameAfter.directRig.meshes[0].world[12]+=1,x=>x.nativeFrameBefore.held[0].clientId='other owner',x=>x.nativeFrameBefore.canvas.left+=1,x=>x.nativeFrameBefore.raw='changed'];
 for(const mutate of negatives){const bad=structuredClone(actual);mutate(bad);await assert.rejects(()=>verifyDirectMotion(root,model,bad,p,prior,held,event))}
 return {modeledCPUOnly:true,verifiedSameOriginalSemantic:true,changedCamera:true,exactMovedSample:[event.x,event.y],adverseRejected:negatives.length}
}

