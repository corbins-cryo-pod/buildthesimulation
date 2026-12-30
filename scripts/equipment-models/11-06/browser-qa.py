#!/usr/bin/env python3
"""Actual standard-dist browser QA only. No product hooks or source patches."""
import argparse, base64, collections, re, struct, hashlib, http.server, json, math, os, pathlib, statistics, sys, threading, time, traceback, urllib.request
from playwright.sync_api import sync_playwright, expect
from PIL import Image, ImageDraw
import importlib.util
_spec=importlib.util.spec_from_file_location("independent_slice",pathlib.Path(__file__).with_name("validate-union.py")); independent=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(independent)
KEY='bts.instrument.11-06.current.v1'
ROUTE='/equipment-prototypes/11-06/current/'
CASES=['normal','math','pointer','shared','authority','consent','lifecycle','early','startup','gl','broad','macros','lattice','narrow','integrity']
SHA=lambda b:hashlib.sha256(b).hexdigest()
FIXTURE_SHA='f2271e5b1622ad06af0dd28b256fcdb2117a9139b3448635266373f0278cf5c5'
MODULE_SHA='578665850605e46592d0489f779c62fba500b18c7b661f98c1b70a1cf2e08b0b'
MODULE_PATH='/equipment/11-06/solver.mjs'
MODULE_BYTES=3559
NAMED_PATHS=['/equipment/11-06/sciencedesk-sdpm7590.glb',MODULE_PATH,'/equipment/11-06/example-layout.json','/equipment/11-06/interactions.json','/equipment/11-06/reference-plan.json','/simulations/crystal-palace/working-models/11-06.glb.gz']
# Passive instrumentation, except the explicitly adversarial peer/stall/fault fixtures.
# On a genuine scheduled shared callback, its original body is invoked once by the real
# browser RAF; no product getter before it. Same-origin iframe has distinct Document.
INSTRUMENT=r'''({key,seed,units,denyStartup,denyAccessorStartup,delayLease,bootStage})=>{
 if(window!==top||location.origin==='null')return;
 const get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,localArea=window.localStorage,sessionArea=window.sessionStorage;
 if(!sessionStorage.getItem('qa-seeded')){if(units!==null)set.call(localStorage,key,String.fromCharCode(...units));else if(seed!==null)set.call(localStorage,key,seed);else remove.call(localStorage,key);sessionStorage.setItem('qa-seeded','1')}
 const q=window.__qa={reads:0,writes:[],events:[],deferred:[],storageEvents:[],draws:0,denyRead:denyStartup,denyWrite:false,arm:null,gl:null,documentId:crypto.randomUUID(),blobs:[],blobTasks:[],flatDraws:0,instancedDraws:[],flatShaders:[],flatProgram:false,fileEvents:[],fileTasks:[],modalOpens:[],leaseEvents:[],leaseGate:null,statusEvents:[],accessorFaults:[],capturedStorageAfter:[],canvasEvents:[],sources:[],readTrace:[],seenVisible:false,rasterCalls:[],latestRasterRawRead:null,rasterWriteAttempts:[]};
 // Controlled scheduling of native source/font promise on first station
 // document only; native fetch/body and FontFaceSet promises still run.
 q.boot={stage:null,reached:false,released:false,returned:false,leaseRequests:0,events:[]};
 // Named source instrumentation retains the exact native Response and
 // ArrayBuffer. The deliberate held-source seam delays only the native buffer
 // after its own independent hash, never a new fetch/clone/substitute.
 let heldStop=null;
 if(bootStage&&location.pathname==="/equipment-prototypes/11-06/current/"&&!get.call(sessionArea,"qa-boot-fixture-used")){
  set.call(sessionArea,"qa-boot-fixture-used","1");q.boot.stage=bootStage;
  const stop=async(name,result)=>{const value=await result;q.boot.events.push({kind:"native-promise-resolved",name,at:performance.now()});q.boot.reached=true;await new Promise(r=>q.bootGate=()=>{q.boot.released=true;q.boot.events.push({kind:"controlled-release",name,at:performance.now()});r()});q.boot.returned=true;q.boot.events.push({kind:"native-result-returned",name,at:performance.now()});return value};
  if(bootStage==="source")heldStop=stop;
  if(bootStage==="font-load"){const load=FontFaceSet.prototype.load;FontFaceSet.prototype.load=function(...args){const result=load.apply(this,args);return this===document.fonts&&args[0]==='600 42px "BTS Gothic"'?stop("font-load",result):result}}
  if(bootStage==="font-ready"){const descriptor=Object.getOwnPropertyDescriptor(FontFaceSet.prototype,"ready");if(!descriptor?.get||!descriptor.configurable)throw Error("Native font ready getter unavailable");Object.defineProperty(FontFaceSet.prototype,"ready",{...descriptor,get(){const result=descriptor.get.call(this);return this===document.fonts&&!q.boot.reached&&(new Error().stack??'').includes('/equipment-prototypes/11-06/current/app.mjs')?stop("font-ready",result):result}})}
 }
 const namedPaths=["/equipment/11-06/sciencedesk-sdpm7590.glb","/equipment/11-06/solver.mjs","/equipment/11-06/example-layout.json","/equipment/11-06/interactions.json","/equipment/11-06/reference-plan.json","/simulations/crystal-palace/working-models/11-06.glb.gz"],fetchNative=window.fetch.bind(window),bodyNative=Response.prototype.arrayBuffer,digestNative=SubtleCrypto.prototype.digest,sourceResponses=new WeakMap(),sourceBuffers=new WeakMap();
 const h=r=>Object.fromEntries([...r.headers.entries()]),hex=hash=>Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
 window.fetch=(url,...args)=>{
  const requested=typeof url==="string"||url instanceof URL?new URL(url,location.href).href:url instanceof Request?url.url:null;
  const path=namedPaths.find(p=>requested===location.origin+p);if(!path)return fetchNative(url,...args);
  if(q.sources.some(x=>x.path===path))throw Error("Repeated named source request");
  const x={id:"native-source-"+(q.sources.length+1),path,url:requested,stack:new Error().stack??"",fetchCalls:1,bodyCalls:0,qaDigestCalls:0,appDigests:[],originalResultHeld:false,returnedSameObject:false,requestAt:performance.now()};q.sources.push(x);
  if(heldStop&&path==="/equipment/11-06/solver.mjs"){q.boot.sourceBody=x;x.seam="native original Response.arrayBuffer result held before application digest"}
  return fetchNative(url,...args).then(r=>{if(!(r instanceof Response)||r.url!==requested||r.status!==200||r.type!=="basic"||!r.ok||r.bodyUsed)throw Error("Not the exact live native source response");sourceResponses.set(r,x);x.response={url:r.url,status:r.status,type:r.type,ok:r.ok,instance:true,bodyUsedBefore:r.bodyUsed,redirected:r.redirected,contentType:r.headers.get("content-type"),contentLength:r.headers.get("content-length"),contentEncoding:r.headers.get("content-encoding"),cacheControl:r.headers.get("cache-control"),headers:h(r),fetchResolvedAt:performance.now()};return r});
 };
 Response.prototype.arrayBuffer=function(...args){
  const x=sourceResponses.get(this);if(!x)return bodyNative.apply(this,args);
  if(++x.bodyCalls!==1||this.bodyUsed||args.length!==0)throw Error("Exact original source body already read or altered arguments");
  const self=this;x.sameResponse=sourceResponses.get(self)===x;x.argsLength=args.length;x.bodyCalledAt=performance.now();const actual=bodyNative.apply(self,args);
  return actual.then(async bytes=>{if(!(bytes instanceof ArrayBuffer)||!self.bodyUsed)throw Error("Native exact source body not an ArrayBuffer");sourceBuffers.set(bytes,x);x.nativeResolvedAt=performance.now();x.bodyUsedAfter=self.bodyUsed;x.nativeArrayBuffer=true;x.bytes=bytes.byteLength;x.qaDigestCalls++;const hash=await digestNative.call(crypto.subtle,"SHA-256",bytes);x.sha256=hex(hash);x.qaDigestAt=performance.now();
   let returned=bytes;if(heldStop&&pathOf(x)==="/equipment/11-06/solver.mjs"){x.originalResultHeld=true;returned=await heldStop("source",Promise.resolve(bytes))}x.returnedSameObject=returned===bytes;x.returnedAt=performance.now();if(!x.returnedSameObject)throw Error("Native source body identity changed");return returned});
 };
 function pathOf(x){return x.path}
 SubtleCrypto.prototype.digest=function(algorithm,bytes,...args){const x=sourceBuffers.get(bytes);if(!x)return digestNative.call(this,algorithm,bytes,...args);const row={sameBuffer:true,algorithm:typeof algorithm==="string"?algorithm:algorithm?.name,at:performance.now(),released:q.boot.released,returned:q.boot.returned,delivered:x.returnedSameObject};if(!row.delivered)throw Error("Exact source app digest before buffer delivered");x.appDigests.push(row);return digestNative.call(this,algorithm,bytes,...args).then(result=>{row.hash=hex(result);row.resolvedAt=performance.now();return result})};
 const request=LockManager.prototype.request;LockManager.prototype.request=function(name,...args){if(this===navigator.locks&&name===key)q.boot.leaseRequests++;return request.call(this,name,...args)};
 const exact=()=>get.call(localArea,key);q.raw=exact;q.units=()=>{let x=exact();return x===null?null:Array.from({length:x.length},(_,i)=>x.charCodeAt(i))};
 // Observe only the real native read result; no extra original read/getter.
 Storage.prototype.getItem=function(k){
  if(this!==localArea||k!==key)return get.call(this,k);
  q.reads++;const c=document.getElementById('instrument');if(c&&c.style.visibility==='visible')q.seenVisible=true;
  const base={count:q.reads,events:q.storageEvents.length,stack:new Error().stack??'',at:performance.now()};
  if(q.denyRead){if(!q.seenVisible)q.readTrace.push({...base,raw:null,known:false,fault:true,outcome:'deliberate-qa-refused'});throw new DOMException('deliberate QA saved-read denial','SecurityError')}
  let v;try{v=get.call(this,k)}catch(error){if(!q.seenVisible)q.readTrace.push({...base,raw:null,known:false,fault:true,outcome:'native-threw'});throw error}
  if(!q.seenVisible)q.readTrace.push({...base,raw:v,known:true,fault:false,outcome:'native-returned'});return v;
 };
 Storage.prototype.setItem=function(k,v){if(this===localArea&&k===key){const row={raw:String(v),fault:q.denyWrite,at:performance.now(),nativeCalls:0,outcome:null,completedAt:null};q.writes.push(row);if(q.denyWrite){row.outcome='deliberate-qa-refused';row.completedAt=performance.now();throw new DOMException('deliberate QA targeted write fault','QuotaExceededError')}row.nativeCalls=1;try{const result=set.call(this,k,v);row.outcome='native-returned';row.completedAt=performance.now();return result}catch(e){row.outcome='native-threw';row.completedAt=performance.now();throw e}}return set.call(this,k,v)};
 // Passively observe actual Blob creation and revocation. The original URL methods
 // are each called once, unmodified input/output. Blob byte reads do not feed source.
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=function(obj){const url=create.call(URL,obj);if(obj instanceof Blob){const row={url,origin:location.origin,type:obj.type,size:obj.size,createdAt:performance.now(),stack:new Error().stack??'',sha256:null,observedBytes:null,revokedAt:null};q.blobs.push(row);q.blobTasks.push(obj.arrayBuffer().then(async b=>{row.observedBytes=b.byteLength;row.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')},e=>{row.error=String(e)}))}return url};
 URL.revokeObjectURL=function(url){const result=revoke.call(URL,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revokedAt=performance.now();return result};
 q.blobEvidence=async()=>{await Promise.all(q.blobTasks);return {documentId:q.documentId,origin:location.origin,objects:q.blobs,boot:q.boot,sources:q.sources,reads:q.reads,readTrace:q.readTrace,startupAccessorFault:q.startupAccessorFault??null,denyRead:q.denyRead}};
 performance.setResourceTimingBufferSize(2048);q.nativeTiming=()=>({documentId:q.documentId,url:location.href,timeOrigin:performance.timeOrigin,observedAt:performance.now(),navigation:performance.getEntriesByType('navigation').map(e=>e.toJSON()),resources:performance.getEntriesByType('resource').map(e=>e.toJSON())});
 // No source runtime data image expected. This is a passive empty roster,
 // not a toDataURL hook, product getter or extra draw.
 q.rasterEvidence=()=>({documentId:q.documentId,url:location.href,origin:location.origin,reads:q.reads,writes:q.writes.length,draws:q.draws,storageEvents:q.storageEvents.length,snapshotAt:performance.now(),calls:[],scope:'no station raster instrumentation; no runtime local data image expected'});
 const nativeClear=WebGL2RenderingContext.prototype.clearColor;WebGL2RenderingContext.prototype.clearColor=function(...args){const result=Reflect.apply(nativeClear,this,args);if(this===q.gl)q.nativeClearColor=args.slice();return result};
 const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const gl=getContext.apply(this,args);if(this.id==='instrument'&&args[0]==='webgl2'&&gl)q.gl=gl;return gl};

 // Instrument ONLY the original raw native renderer immediately BEFORE
 // the real publisher associates its outer theme renderer and app guard.
 // Native call uses unchanged receiver/args and returns/throws exactly once.
 // Snapshot existing native matrices after its admitted original draw, never
 // call source inspection, updateMatrixWorld, render, camera controller or storage.
 const seenGeometry=new Map(),attrRecords=[],nativePending=[],constructors=new WeakMap(),admittedFailures=[];
 q.admittedFrames=[];q.admittedLast=null;q.admittedFailures=admittedFailures;
 const matrix=v=>v.elements.slice(),uuid=v=>v.uuid;
 const attr=a=>{
  if(!a)return null;
  const view=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),old=seenGeometry.get(a);
  if(old&&old.array===a.array&&old.copy.length===view.length&&old.copy.every((x,i)=>x===view[i]))return old.record;
  const copy=view.slice(),record={serial:attrRecords.length+1,type:a.array.constructor.name,itemSize:a.itemSize,count:a.count,normalized:a.normalized,bytes:copy.length,sha256:null};
  seenGeometry.set(a,{array:a.array,copy,record});attrRecords.push(record);nativePending.push(digestNative.call(crypto.subtle,'SHA-256',copy).then(h=>record.sha256=hex(h)));return record
 };
 const material=m=>({uuid:m.uuid,type:m.type,name:m.name,color:m.color.toArray(),opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,emissive:m.emissive?.toArray()??null,flatShading:m.flatShading??null,map:m.map?.uuid??null});
 const snapRoot=root=>{
  const groups=[],meshes=[];const visit=o=>{const d=o.userData??{};if(o.isMesh){const g=o.geometry;meshes.push({uuid:o.uuid,parent:o.parent.uuid,name:o.name,node:d.sourceNode,nodeIndex:d.nodeIndex,primitive:d.primitive,origin:d.origin,visible:o.visible,matrix:matrix(o.matrix),world:matrix(o.matrixWorld),geometry:{uuid:g.uuid,attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,attr(a)])),index:attr(g.index)},material:material(o.material),materialScalar:!Array.isArray(o.material),castShadow:o.castShadow,instanced:!!o.isInstancedMesh});return}if(Number.isInteger(d.nodeIndex))groups.push({uuid:o.uuid,parent:o.parent.uuid,name:o.name,nodeIndex:d.nodeIndex,origin:d.origin,visible:o.visible,auto:o.matrixAutoUpdate,matrix:matrix(o.matrix),world:matrix(o.matrixWorld),rawSignedZero:o.matrix.elements.map(x=>Object.is(x,-0))});for(const c of o.children)visit(c)};
  visit(root);return{uuid:root.uuid,parent:root.parent.uuid,name:root.name,visible:root.visible,parentVisible:root.parent.visible,matrix:matrix(root.matrix),world:matrix(root.matrixWorld),groups,meshes}
 };
 const observeNative=(r,scene,camera,before,after,started,returned,submissions)=>{
  const c=r.domElement;if(c?.id!=='instrument'||!c.isConnected||c.ownerDocument!==document||after<=before)return;
  const roots=[],other=[];const find=o=>{if(['Exact original documentary desk','Separate exact historical documentary desk'].includes(o.name)){roots.push(snapRoot(o));return}if(o.isMesh||o.isLine)other.push({uuid:o.uuid,name:o.name,type:o.type,geometry:o.geometry?.type??null,geometryUUID:o.geometry?.uuid??null,materialUUID:o.material?.uuid??null,materialScalar:!Array.isArray(o.material),position:o.position.toArray(),world:matrix(o.matrixWorld),visible:o.visible,transparent:o.material?.transparent,castShadow:o.castShadow});for(const child of o.children)find(child)};find(scene);
  if(roots.length!==2)return;
  const box=c.getBoundingClientRect(),m=q.admittedFrames.length+1;const f={id:m,documentId:q.documentId,url:location.href,top:window===top,canvasOwner:c.ownerDocument===document,connected:c.isConnected,rendererUUID:r.uuid??null,rendererCanvas:c.id,shadows:r.shadowMap?.enabled===true,sceneUUID:scene.uuid,cameraUUID:camera.uuid,started,returned,drawBefore:before,drawAfter:after,nativeLost:q.gl.isContextLost(),clearColor:q.nativeClearColor??null,background:scene.background?.isColor?scene.background.toArray():null,backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],rect:[box.left,box.top,box.right,box.bottom],pixelRatio:devicePixelRatio,viewport:[innerWidth,innerHeight],mode:document.querySelector('[data-mode][aria-pressed="true"]')?.dataset.mode??null,view:document.querySelector('[data-view][aria-pressed="true"]')?.dataset.view??null,camera:{orthographic:camera.isOrthographicCamera===true,position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),up:camera.up.toArray(),near:camera.near,far:camera.far,zoom:camera.zoom,left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,width:camera.userData.width,world:matrix(camera.matrixWorld),worldInverse:matrix(camera.matrixWorldInverse),projection:matrix(camera.projectionMatrix),projectionInverse:matrix(camera.projectionMatrixInverse)},roots,other,submissions};
  q.admittedFrames.push({id:f.id,documentId:f.documentId,started,returned,drawBefore:before,drawAfter:after,mode:f.mode,view:f.view});q.admittedLast=f
 };
 const instrumentedRenderers=new WeakSet();
 const instrumentRenderer=(r,path)=>{if(!r||typeof r.render!=='function'||typeof r.renderBufferDirect!=='function'||instrumentedRenderers.has(r))return r;instrumentedRenderers.add(r);q.admittedObserverPaths??=[];q.admittedObserverPaths.push({path,documentId:q.documentId,url:location.href,at:performance.now()});const original=r.render,direct=r.renderBufferDirect;let batch=null;r.renderBufferDirect=function(...argv){const before=q.draws,result=Reflect.apply(direct,this,argv),after=q.draws;if(this===r&&batch){try{const [, ,geometry,material,object,group]=argv;batch.push({ordinal:batch.length+1,uuid:object.uuid,origin:object.userData?.origin??null,nodeIndex:object.userData?.nodeIndex??null,primitive:object.userData?.primitive??null,geometry:geometry.uuid,material:material.uuid,group:group?{start:group.start,count:group.count,materialIndex:group.materialIndex}:null,drawBefore:before,drawAfter:after})}catch(error){admittedFailures.push(String(error))}}return result};r.render=function(...argv){const old=batch,submissions=[];if(this===r)batch=submissions;const before=q.draws,started=performance.now();try{const result=Reflect.apply(original,this,argv),returned=performance.now(),after=q.draws;if(this===r){try{observeNative(r,argv[0],argv[1],before,after,started,returned,submissions)}catch(e){admittedFailures.push(String(e))}}return result}finally{batch=old}};return r};
 const wrapConstructor=C=>{let p=constructors.get(C);if(!p){p=new Proxy(C,{construct(target,args,newTarget){return instrumentRenderer(Reflect.construct(target,args,newTarget),'constructorFor')}});constructors.set(C,p)}return p};
 let viewerValue;Object.defineProperty(globalThis,'BTSViewer',{configurable:true,get(){return viewerValue},set(value){if(viewerValue!==undefined)throw Error('Repeated publisher viewer registration');if(!value||typeof value.constructorFor!=='function'||typeof value.attach!=='function')throw Error('Exact publisher seam absent');viewerValue=Object.freeze({...value,attach(...args){instrumentRenderer(args[0],'attach');return Reflect.apply(value.attach,this===viewerValue?value:this,args)},constructorFor(C,...rest){return Reflect.apply(value.constructorFor,this===viewerValue?value:this,[wrapConstructor(C),...rest])}})}});
 q.admittedEvidence=async()=>{let f;do{f=q.admittedLast;if(!f)return null;await Promise.all(nativePending)}while(f!==q.admittedLast);const c=document.getElementById('instrument'),r=c.getBoundingClientRect();return {frame:f,observation:{documentId:q.documentId,url:location.href,admittedID:f.id,rect:[r.left,r.top,r.right,r.bottom],backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],connected:c.isConnected,owner:c.ownerDocument===document,nativeLost:q.gl.isContextLost(),draws:q.draws,at:performance.now()},failures:admittedFailures.slice(),observerPaths:q.admittedObserverPaths?.slice()??[]}};
 // Track genuine GL shader program use, not an inferred renderer invocation.
 // Preserve source text and all native GL calls; only count draw calls on programs
 // whose compiled fragment source actually enables derivative flat normals.
 const shaders=new WeakMap(),programs=new WeakMap(),shaderSource=WebGL2RenderingContext.prototype.shaderSource,attachShader=WebGL2RenderingContext.prototype.attachShader,useProgram=WebGL2RenderingContext.prototype.useProgram;
 WebGL2RenderingContext.prototype.shaderSource=function(shader,src){const flat=this===q.gl&&/^\s*#define\s+FLAT_SHADED(?:\s|$)/m.test(src)&&src.includes('cross( fdx, fdy )')&&src.includes('dFdx( vViewPosition )')&&src.includes('dFdy( vViewPosition )');shaders.set(shader,flat);if(flat)q.flatShaders.push({chars:src.length,define:true,derivatives:true,at:performance.now()});return shaderSource.call(this,shader,src)};
 WebGL2RenderingContext.prototype.attachShader=function(program,shader){if(this===q.gl&&shaders.get(shader))programs.set(program,true);return attachShader.call(this,program,shader)};
 WebGL2RenderingContext.prototype.useProgram=function(program){if(this===q.gl)q.flatProgram=!!program&&programs.get(program)===true;return useProgram.call(this,program)};
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const orig=WebGL2RenderingContext.prototype[name];if(typeof orig==='function')WebGL2RenderingContext.prototype[name]=function(...args){if(this===q.gl){q.draws++;if(q.flatProgram)q.flatDraws++;if(name==='drawElementsInstanced'||name==='drawArraysInstanced')q.instancedDraws.push({method:name,instanceCount:args[name==='drawElementsInstanced'?4:3],draw:q.draws,at:performance.now()})}return orig.apply(this,args)}}

 // Capture native File bytes before an app handler clears the input, without
 // altering the selected File or its own application read. Modal receipt is passive.

 const nativeEventIDs=new WeakMap(),nativeFrames=new Map();q.globalPointerEvents=[];let nativeEventSeq=0;
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','pointerleave'])addEventListener(type,e=>{
  const c=document.getElementById('instrument');if(!c||!q.admittedLast)return;const target=e.target;
  if(target!==c&&target?.id!=='qa-pointer-cover'&&target!==document)return;
  const uid=++nativeEventSeq;nativeEventIDs.set(e,uid);const f=q.admittedLast;nativeFrames.set(f.id,f);
  q.globalPointerEvents.push({eventID:uid,documentId:q.documentId,ownerDocument:target===document||target.ownerDocument===document,type:e.type,id:e.pointerId,pointerType:e.pointerType,primary:e.isPrimary,button:e.button,buttons:e.buttons,trusted:e.isTrusted,targetCanvas:target===c,targetCover:target?.id==='qa-pointer-cover',targetDocument:target===document,currentWindow:e.currentTarget===window,x:e.clientX,y:e.clientY,at:performance.now(),nativeLost:q.gl?.isContextLost()??null,admitted:f.id})
 },true);
 q.pointerFrameEvidence=async ids=>{await Promise.all(nativePending);return ids.map(id=>nativeFrames.get(id)??null)};
 q.pointerAuthority=async()=>{const query=LockManager.prototype.query,n=navigator.locks,before={reads:q.reads,writes:q.writes.length,draws:q.draws,events:q.events.length,canvasEvents:q.canvasEvents.length},dom=q.dom(),locks=await Reflect.apply(query,n,[]),after={reads:q.reads,writes:q.writes.length,draws:q.draws,events:q.events.length,canvasEvents:q.canvasEvents.length};return{documentId:q.documentId,url:location.href,authority:dom.authority,unknown:dom.unknown,visibility:dom.visibility,exportDisabled:dom.exportDisabled,modal:dom.modal,nativeQuery:Function.prototype.toString.call(query),nativeLost:q.gl.isContextLost(),locks,before,after}}
 for(const type of ['click','pointerdown','pointerup','input','change','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{
  q.events.push({eventID:nativeEventIDs.get(e)??null,documentId:q.documentId,ownerDocument:e.target===document||e.target.ownerDocument===document,type,isTrusted:e.isTrusted,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,targetCanvas:e.target===document.getElementById('instrument'),targetCover:e.target?.id==='qa-pointer-cover',targetDocument:e.target===document,currentWindow:e.currentTarget===window,admitted:q.admittedLast?.id??null,id:e.target.id||null,tag:e.target.tagName||null,act:e.target.dataset?.act||null,mode:e.target.dataset?.mode||null,view:e.target.dataset?.view||null,x:e.clientX??null,y:e.clientY??null,at:performance.now(),nativeLost:q.gl?.isContextLost()??null});
  if((type==='input'||type==='change')&&e.target.id==='file-session'){
   const owner=document.getElementById('file-session'),row={type,isTrusted:e.isTrusted,targetOwner:e.target===owner,currentWindow:e.currentTarget===window,ownerDocument:e.target.ownerDocument===document,at:performance.now(),rawReads:q.reads,writes:q.writes.length,draws:q.draws,modals:q.modalOpens.length};q.fileEvents.push(row);
   if(e.isTrusted&&e.target===owner&&e.target.files?.[0]){const f=e.target.files[0];Object.assign(row,{name:f.name,size:f.size,sha256:null,bytes:null});q.fileTasks.push(f.arrayBuffer().then(async b=>{row.bytes=b.byteLength;row.sha256=hex(await digestNative.call(crypto.subtle,'SHA-256',b))}))}
  }
 },true);
 addEventListener("DOMContentLoaded",()=>{const c=document.getElementById("instrument");if(c)for(const type of ["pointerdown","pointermove","pointerup","pointercancel","gotpointercapture","lostpointercapture","pointerleave"])c.addEventListener(type,e=>{q.canvasEvents.push({eventID:nativeEventIDs.get(e)??null,documentId:q.documentId,type,trusted:e.isTrusted,primary:e.isPrimary,button:e.button,buttons:e.buttons,pointerType:e.pointerType,id:e.pointerId,x:e.clientX,y:e.clientY,targetCanvas:e.target===c,currentCanvas:e.currentTarget===c,own:document.elementFromPoint(e.clientX,e.clientY)===c,at:performance.now(),rect:c.getBoundingClientRect().toJSON(),canvasConnected:c.isConnected,documentOwner:c.ownerDocument===document,nativeLost:q.gl?.isContextLost()??null,admitted:q.admittedLast?.id??null})},true)},{once:true});
 q.fileOwnerEvents=[];addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('file-session');if(!c)return;const snap=(phase,e)=>q.fileOwnerEvents.push({phase,type:e.type,trusted:e.isTrusted,targetOwner:e.target===c,currentOwner:e.currentTarget===c,documentOwner:c.ownerDocument===document,connected:c.isConnected,value:c.value,reads:q.reads,writes:q.writes.length,draws:q.draws,modals:q.modalOpens.length,at:performance.now()});for(const type of ['input','change']){c.addEventListener(type,e=>snap('before',e),true);c.addEventListener(type,e=>snap('after',e),false)}},{once:true});

 // Existing screenshots only: collect actual current DOM Range, ancestor
 // clips, viewport and source-relative native pixels before/after locator scroll.
 q.visualEvidence=selector=>{
  const root=document.querySelector(selector);if(!root)throw Error('Exact existing visual source absent '+selector);
  const box=o=>{const r=o.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},clip=[0,0,innerWidth,innerHeight],ancestors=[];
  for(let n=root;n;n=n.parentElement){const css=getComputedStyle(n),r=box(n),isHtml=n instanceof HTMLElement,client=isHtml?[r[0]+n.clientLeft,r[1]+n.clientTop,r[0]+n.clientLeft+n.clientWidth,r[1]+n.clientTop+n.clientHeight]:r;ancestors.push({tag:n.tagName,id:n.id,overflow:[css.overflowX,css.overflowY],rect:r,client,visibility:css.visibility,display:css.display,opacity:css.opacity});if(['hidden','clip','scroll','auto'].includes(css.overflowX)){clip[0]=Math.max(clip[0],client[0]);clip[2]=Math.min(clip[2],client[2])}if(['hidden','clip','scroll','auto'].includes(css.overflowY)){clip[1]=Math.max(clip[1],client[1]);clip[3]=Math.min(clip[3],client[3])}}
  const visualOwner=(x,y)=>{const hit=document.elementFromPoint(x,y);return root.matches('.source-badge')?hit===document.getElementById('instrument'):!!hit&&(root===hit||root.contains(hit))};
  const texts=(root.matches('svg')?[...root.querySelectorAll('text')]:[root]).map(n=>{
   const css=getComputedStyle(n),chars=[],sourceSpans=[],walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),isFooter=['scope-footer','rights-footer'].includes(root.id),rects=r=>[...r.getClientRects()].map(v=>[v.left,v.top,v.right,v.bottom]),whole=isFooter?document.createRange():null;if(whole)whole.selectNodeContents(n);let codepoint=0;
   while(walker.nextNode()){const t=walker.currentNode,node=sourceSpans.length;if(isFooter){const span=document.createRange();span.selectNodeContents(t);sourceSpans.push({node,text:t.data,rects:rects(span)})}let i=0;for(const ch of t.data){if(/\S/u.test(ch)){const r=document.createRange();r.setStart(t,i);r.setEnd(t,i+ch.length);const boxes=rects(r);let carets=null;if(isFooter){const a=r.cloneRange(),b=r.cloneRange();a.collapse(true);b.collapse(false);carets={before:rects(a),after:rects(b)}}chars.push({ch,ordinal:chars.length,codepoint,node,start:i,end:i+ch.length,rects:boxes,owners:boxes.map(r=>visualOwner((r[0]+r[2])/2,(r[1]+r[3])/2)),carets})}i+=ch.length;codepoint++}}
   let bg=null;for(let a=n;a;a=a.parentElement){const c=getComputedStyle(a).backgroundColor;if(c!=='transparent'&&c!=='rgba(0, 0, 0, 0)'){bg=c;break}}
   const r=box(n);return{text:n.textContent,rect:r,chars,sourceSpans,wholeRange:whole?rects(whole):null,footer:isFooter,foreground:n instanceof SVGElement?css.fill:css.color,background:bg,font:css.fontFamily,fontSize:css.fontSize,visible:css.visibility==='visible'&&css.display!=='none',owner:visualOwner((r[0]+r[2])/2,(r[1]+r[3])/2)}
  });
  const rect=box(root);return{selector,id:root.id,tag:root.tagName,documentId:q.documentId,url:location.href,top:window===top,documentOwner:root.ownerDocument===document,connected:root.isConnected,viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],dpr:devicePixelRatio,visualViewport:window.visualViewport?{width:visualViewport.width,height:visualViewport.height,offsetLeft:visualViewport.offsetLeft,offsetTop:visualViewport.offsetTop,scale:visualViewport.scale}:null,rect,clip,ancestors,texts,sourceName:root.dataset.sourceNode??null,viewBox:root.getAttribute('viewBox'),data:{...root.dataset},shapes:root.matches('svg')?[...root.children].map(v=>({tag:v.tagName,attrs:Object.fromEntries([...v.attributes].map(a=>[a.name,a.value])),text:v.textContent})):[],admitted:q.admittedLast?.id??null,reads:q.reads,writes:q.writes.length,draws:q.draws,at:performance.now()}
 };
 q.fileEvidence=async()=>{await Promise.all(q.fileTasks);return q.fileEvents};
 addEventListener("DOMContentLoaded",()=>{const el=document.getElementById("event");if(el)new MutationObserver(()=>q.statusEvents.push({text:el.textContent,at:performance.now()})).observe(el,{childList:true,characterData:true,subtree:true})},{once:true});
 const showModal=HTMLDialogElement.prototype.showModal;
 HTMLDialogElement.prototype.showModal=function(...a){const r=showModal.apply(this,a);if(this.id==='consent-dialog')q.modalOpens.push({at:performance.now(),open:this.open});return r};
 addEventListener('storage',e=>{const row={key:e.key,isTrusted:e.isTrusted,local:e.storageArea===localArea,session:e.storageArea===sessionArea,oldValue:e.oldValue,newValue:e.newValue,at:performance.now()};if(q.captureAccessorEvent)row.before=q.captureAccessorEvent();q.storageEvents.push(row)},true);
 // Control only fresh global accessor, after actual source startup. The captured
 // native Storage object/methods remain real, as in the independent repro.
 q.denyGlobalAccessor=()=>{const descriptor=Object.getOwnPropertyDescriptor(window,'localStorage');if(!descriptor?.configurable)throw Error('Native localStorage accessor cannot be faulted');Object.defineProperty(window,'localStorage',{configurable:true,enumerable:descriptor.enumerable,get(){q.accessorFaults.push({at:performance.now(),stack:new Error().stack??''});throw new DOMException('deliberate QA fresh accessor fault','SecurityError')}});let probe;try{void window.localStorage}catch(e){probe={name:e.name,message:e.message}}return {configured:Object.getOwnPropertyDescriptor(window,'localStorage').get!==descriptor.get,probe}};
 // Adversarial controlled scheduling only for the actual native station LockManager.
 // Native request/offer are real. The optional wrapper delays app callback while
 // the native object is held; actual genuine pagehide then releases the gate.
 if(delayLease&&location.pathname==="/equipment-prototypes/11-06/current/"){const req=LockManager.prototype.request;const retain=(kind,lock,extra={})=>{q.leaseEvents.push({kind,name:lock?.name??null,mode:lock?.mode??null,at:performance.now(),raw:exact(),writes:q.writes.length,...extra});try{set.call(sessionArea,'qa-late-lease-events',JSON.stringify(q.leaseEvents))}catch{}};LockManager.prototype.request=function(name,options,cb){if(this!==navigator.locks||name!==key)return req.call(this,name,options,cb);return req.call(this,name,options,async lock=>{retain('native-offer-before-app',lock);await new Promise(resolve=>q.leaseGate=resolve);retain('native-offer-delivered-to-app',lock,{pagehideObserved:q.pagehideObserved===true});const result=await cb(lock);const a=window.dryDeskInspection;retain('app-callback-returned',lock,{pagehideObserved:q.pagehideObserved===true,writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true});return result})}}
 const raf=requestAnimationFrame.bind(window);const dom=()=>({visibility:getComputedStyle(document.getElementById('instrument')).visibility,unknown:!document.getElementById('scene-unavailable').hidden,body:document.getElementById('active-value').textContent,sourceAnnotations:document.getElementById('source-labels').childElementCount,selected:document.getElementById('cell-value').textContent,panelChildren:document.getElementById('panel-plot').childElementCount,networkChildren:document.getElementById('network-plot').childElementCount,authority:document.getElementById('authority').textContent,exportDisabled:document.getElementById('export-session').disabled,caseText:document.getElementById('result-scope').textContent,caseDisabled:[...document.querySelectorAll('[data-act]')].every(b=>b.disabled),modal:document.getElementById('consent-dialog').open});q.dom=dom;
 q.peer=raw=>{const f=document.querySelector('#qa-peer');if(!f)throw Error('separate peer document absent');const p=f.contentWindow;const distinct=p.document!==document&&p!==window;const a=p.localStorage.getItem(key);if(raw===null)p.localStorage.removeItem(key);else p.localStorage.setItem(key,raw);const b=p.localStorage.getItem(key);return {distinct,before:a,after:b,at:performance.now()}};
 if(denyAccessorStartup)q.startupAccessorFault=q.denyGlobalAccessor();
 window.requestAnimationFrame=function(cb){const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected');return raf(ts=>{
  if(shared){let peer=null;const arm=q.arm;if(arm){q.arm=null;peer=q.peer(arm.raw)}const before={reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()};let error=null;try{cb(ts)}catch(e){error=String(e);throw e}finally{q.deferred.push({src,ts,peer,before,after:{reads:q.reads,writes:q.writes.length,draws:q.draws,raw:exact(),storageEvents:q.storageEvents.length,dom:dom(),at:performance.now()},error})}return}
  cb(ts);
 })};
}'''
# Lone UTF-16 surrogates must never cross Playwright/CDP as scalar strings.
# Actual native localStorage and source operations remain untouched. For an
# object field, retain explicit field:null with a sibling numeric marker.
# For a top-level or array-only string, retain a record with raw:null.
TRANSPORT=r'''(value=>{
 const invalid=s=>{if(typeof s!=="string")return false;for(let i=0;i<s.length;i++){const n=s.charCodeAt(i);if(n>=0xd800&&n<=0xdbff){const m=s.charCodeAt(i+1);if(!(m>=0xdc00&&m<=0xdfff))return true;i++}else if(n>=0xdc00&&n<=0xdfff)return true}return false};
 const marker=s=>({encoding:"malformed UTF-16 code units",units:Array.from({length:s.length},(_,i)=>s.charCodeAt(i))});
 const walk=x=>{if(invalid(x))return {raw:null,rawMalformedUTF16:marker(x)};if(Array.isArray(x))return x.map(walk);if(x!==null&&typeof x==="object"){const v={};for(const [k,z] of Object.entries(x)){if(invalid(k))throw Error("QA transport refused malformed object key");if(invalid(z)){v[k]=null;v[k+"MalformedUTF16"]=marker(z)}else v[k]=walk(z)}return v}return x};
 return walk(value)
})'''
def transport_eval(p,expression,arg=None):
 # Preserve synchronous original callback execution; only actual promise
 # results chain once, then encode before crossing the driver boundary.
 return p.evaluate("a=>{const f=("+expression+");const v=typeof f==='function'?f(a):f;const pack="+TRANSPORT+";return v&&typeof v.then==='function'?v.then(pack):pack(v)}",arg)
def raw_field(obj,key='raw'):
 k=key+'MalformedUTF16'
 if k in obj:
  assert obj[key] is None and obj[k]['encoding']=='malformed UTF-16 code units' and all(type(v) is int and 0<=v<=65535 for v in obj[k]['units'])
  return {'raw':None,'rawMalformedUTF16':obj[k]}
 return obj[key]
def put_raw(obj,key,value):
 if isinstance(value,dict) and 'rawMalformedUTF16' in value:
  assert value['raw'] is None;obj[key]=None;obj[key+'MalformedUTF16']=value['rawMalformedUTF16']
 else:obj[key]=value
def exact_damaged(value,units):
 assert value=={'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':units}},value
# Exact known built static resources; text MIME only for verified UTF-8 bytes.
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW=(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
ORBIT_DECODED=(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')
CONDITIONAL=('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')
MIMES={
 ROUTE:('text/html; charset=utf-8',('document',)),
 '/qa-lifecycle-sink.html':('text/html; charset=utf-8',('document',)),
 '/scripts/theme.js?v=3':('text/javascript; charset=utf-8',('script',)),
 '/scripts/viewer-theme.js':('text/javascript; charset=utf-8',('script',)),
 '/styles/viewer-theme.css':('text/css; charset=utf-8',('stylesheet',)),
 '/styles/technical-publication.css':('text/css; charset=utf-8',('stylesheet',)),
 '/styles/theme.css':('text/css; charset=utf-8',('stylesheet',)),
 '/vendor/three/three.module.js':('text/javascript; charset=utf-8',('script',)),
 '/vendor/three/three.core.js':('text/javascript; charset=utf-8',('script',)),
 ORBIT:('text/javascript; charset=utf-8',('script',)),
 '/equipment/11-06/solver.mjs':('text/javascript; charset=utf-8',('fetch',)),
 '/equipment/11-06/example-layout.json':('application/json; charset=utf-8',('fetch',)),
 '/equipment/11-06/interactions.json':('application/json; charset=utf-8',('fetch',)),
 '/equipment/11-06/reference-plan.json':('application/json; charset=utf-8',('fetch',)),
 '/equipment/11-06/sciencedesk-sdpm7590.glb':('model/gltf-binary',('fetch',)),
 '/simulations/crystal-palace/working-models/11-06.glb.gz':('application/gzip',('fetch',)),
 '/favicon.ico':('image/x-icon',('other','image')),
 '/fonts/bodoni/BodoniMT-Compressed.ttf':('font/ttf',('font',)),
 '/fonts/urw-base35/C059-Roman.otf':('font/otf',('font',)),
 '/fonts/urw-base35/URWGothic-Demi.otf':('font/otf',('font',))
}
for n in ['app.mjs','rig.mjs','session.mjs','state.mjs','pointer.mjs','station.css']:
 MIMES[ROUTE+n+('?viewer-theme=1' if n=='app.mjs' else '')]=('text/css; charset=utf-8',('stylesheet',)) if n=='station.css' else ('text/javascript; charset=utf-8',('script',))
def file_key(path):
 return path.split('?',1)[0].lstrip('/')+('index.html' if path==ROUTE else '')
class HTTPFixture:
 # Only this QA evidence server, never the immutable published directory.
 # Exactly one designated source path armed for one isolated integrity document.
 def __init__(self,case,dist,prov,out,sink):
  self.case,self.dist,self.prov,self.out,self.sink=case,dist,prov,out,sink
  self.lock=threading.Lock();self.active=None;self.receipts=[];self.iconReceipts=[]
  self._save();self._save_icons()
 def _save(self):
  path=self.out/'fixture-server-receipts.json';tmp=path.with_suffix('.tmp')
  tmp.write_text(json.dumps(self.receipts,ensure_ascii=True,indent=2)+'\n');tmp.replace(path)
 def _save_icons(self):
  f=self.out/'icon-server-receipts.json';tmp=f.with_suffix('.tmp');tmp.write_text(json.dumps(self.iconReceipts,ensure_ascii=True,indent=2)+'\n');tmp.replace(f)
 def icon(self,handler):
  # Exact ordinary file streamed from immutable standard dist, never intercepted,
  # altered, replayed or assigned fictional CDP/PW IDs. Raw server headers retained.
  with self.lock:
   raw=list(handler.headers.raw_items());h=raw_text_headers(raw);path=handler.path;data=(self.dist/file_key(path)).read_bytes();pin=self.prov['routes'][path];assert handler.command=='GET' and not any(k in h for k in CONDITIONAL) and (len(data),SHA(data))==(pin['bytes'],pin['sha256'])==ICON_RAW
   receipt={'path':path,'method':handler.command,'requestHeadersRaw':raw,'requestHeaders':h,'status':200,'contentType':'image/x-icon','cacheControl':'no-store','contentLength':str(len(data)),'bytes':len(data),'sha256':SHA(data),'written':None,'finished':False,'issuedAt':time.monotonic(),'finishedAt':None,'scope':'actual original immutable favicon server stream; no browser namespace ID or automatic classification asserted by server'};self.iconReceipts.append(receipt);self._save_icons()
   handler.send_response(200);handler.send_header('Content-Type','image/x-icon');handler.send_header('Content-Length',str(len(data)));handler.end_headers();receipt['written']=handler.wfile.write(data);handler.wfile.flush();receipt['finishedAt']=time.monotonic();receipt['finished']=True;self._save_icons();assert receipt['written']==len(data)
   return True
 def arm(self,page,document,path,original):
  with self.lock:
   assert self.case=='integrity' and self.active is None and document==1 and path in self.prov['tamper']
   pin=self.prov['routes'][path]
   assert original==(self.dist/file_key(path)).read_bytes() and (len(original),SHA(original))==(pin['bytes'],pin['sha256'])
   mutated=bytes([original[0]^1])+original[1:]
   assert len(mutated)==len(original) and SHA(mutated)==self.prov['tamper'][path]
   self.active={'page':page,'document':document,'path':path,'bytes':mutated,'served':False}
 def response(self,handler):
  if handler.path=='/favicon.ico':return self.icon(handler)
  # No unrelated request is rewritten. No Playwright routing/interception.
  with self.lock:
   active=self.active;path=handler.path;h={k.lower():v for k,v in handler.headers.items()}
   if active is not None and path==active['path']:
    assert not active['served'] and not any(k in h for k in CONDITIONAL) and handler.command=='GET'
    assert h.get('referer')=='http://127.0.0.1:'+str(handler.server.server_port)+ROUTE
    data=active['bytes'];kind='one designated native HTTP poison';active['served']=True
    identity={k:active[k] for k in ['page','document','path']}
   elif path=='/qa-lifecycle-sink.html' and self.case in ['lifecycle','early']:
    assert handler.command=='GET' and not any(k in h for k in CONDITIONAL)
    data=self.sink;kind='exact QA-owned native HTTP navigation destination';identity={'path':path}
   else:return False
   mime=MIMES[path][0];receipt={**identity,'kind':kind,'method':handler.command,'requestHeaders':h,'status':200,'contentType':mime,'cacheControl':'no-store','contentLength':str(len(data)),'bytes':len(data),'sha256':SHA(data),'written':None,'finished':False,'scope':'actual loopback HTTP handler; no Playwright routing or published filesystem mutation'}
   self.receipts.append(receipt);self._save()
   handler.send_response(200);handler.send_header('Content-Type',mime);handler.send_header('Content-Length',str(len(data)));handler.end_headers();receipt['written']=handler.wfile.write(data);handler.wfile.flush();receipt['finished']=True;self._save()
   assert receipt['written']==len(data)
   return True
 def finish(self,page,path):
  with self.lock:
   assert self.active is not None and self.active['page']==page and self.active['path']==path and self.active['served']
   rows=[r for r in self.receipts if r.get('page')==page and r.get('path')==path];assert len(rows)==1 and rows[0]['finished'] and rows[0]['written']==rows[0]['bytes']
   self.active=None;return dict(rows[0])
class Handler(http.server.SimpleHTTPRequestHandler):
 def do_GET(self):
  fixture=getattr(self.server,'qa_fixture',None)
  if fixture is None or not fixture.response(self):super().do_GET()
 def guess_type(self,path):
  rel=pathlib.Path(path).relative_to(pathlib.Path(self.directory)).as_posix()
  exact=next((m[0] for p,m in MIMES.items() if file_key(p)==rel),None)
  return exact if exact is not None else super().guess_type(path)
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*a):pass
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):raise AssertionError('Unexpected redirect in direct raw HTTP proof')
def direct_http(url):
 opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
 request=urllib.request.Request(url,headers={'Accept-Encoding':'identity'},method='GET')
 with opener.open(request,timeout=10) as r:
  b=r.read();return b,{'url':r.url,'requestedURL':url,'status':r.status,'contentType':r.headers.get('Content-Type'),'contentEncoding':r.headers.get('Content-Encoding'),'contentLength':r.headers.get('Content-Length'),'cacheControl':r.headers.get('Cache-Control'),'location':r.headers.get('Location'),'conditional':{k:{a.lower():v for a,v in request.header_items()}.get(k) for k in CONDITIONAL},'bytes':len(b),'sha256':SHA(b),'leadingBytes':list(b[:3]),'scope':'independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes'}
def exact_orbit_counterpart(base):
 b,r=direct_http(base+ORBIT)
 assert (len(b),SHA(b))==ORBIT_RAW and b[:3]==bytes([239,187,191]) and (len(b[3:]),SHA(b[3:]))==ORBIT_DECODED
 assert r['url']==r['requestedURL']==base+ORBIT and r['status']==200 and r['contentType']==MIMES[ORBIT][0] and r['contentLength']==str(ORBIT_RAW[0]) and r['contentEncoding'] is None and r['cacheControl']=='no-store' and r['location'] is None and r['conditional']==dict.fromkeys(CONDITIONAL)
 return r
def typed_http(base,r,prov,integrity=False):
 path=r['url'][len(base):];pin=prov['routes'].get(path)
 assert pin is not None and path in MIMES and r['status']==200 and r['cacheControl']=='no-store' and r['conditional']==dict.fromkeys(CONDITIONAL) and r['redirectedFrom']==r['redirectedTo']==[] and r['location'] is None and r.get('contentRange') is None and r['contentType']==MIMES[path][0] and r['contentEncoding'] is None and r['contentLength']==str(pin['bytes']) and r['resourceType'] in MIMES[path][1],r
 h=r.get('requestHeaders');z=r.get('responseHeaders')
 assert h is not None and z is not None and not any(k in h for k in CONDITIONAL) and not any(k in z for k in ['content-encoding','content-range','location']) and z.get('content-type')==r['contentType'] and z.get('content-length')==r['contentLength'] and z.get('cache-control')==r['cacheControl'],r
 actual=(r['bytes'],r['sha256']);want=(pin['bytes'],pin['sha256'])
 if actual==want:assert 'orbitRawCounterpart' not in r;return
 if integrity and path in prov['tamper'] and actual==(pin['bytes'],prov['tamper'][path]):assert 'orbitRawCounterpart' not in r;return
 assert path==ORBIT and want==ORBIT_RAW and actual==ORBIT_DECODED,('exact HTTP representation refused',r,want)
 z=r['orbitRawCounterpart'];assert z['url']==z['requestedURL']==base+ORBIT and z['status']==200 and z['contentType']==MIMES[ORBIT][0] and z['contentLength']==str(ORBIT_RAW[0]) and z['contentEncoding'] is None and z['cacheControl']=='no-store' and z['location'] is None and z['conditional']==dict.fromkeys(CONDITIONAL) and (z['bytes'],z['sha256'])==ORBIT_RAW and z['leadingBytes']==[239,187,191] and z['scope'].startswith('independent direct same-loopback server HTTP raw byte request; not product fetch'),z
CDP_NETWORK=('Network.requestWillBeSent','Network.responseReceived','Network.loadingFinished','Network.loadingFailed','Network.requestServedFromCache','Network.requestWillBeSentExtraInfo','Network.responseReceivedExtraInfo')
CDP_EVENTS=CDP_NETWORK+('Page.frameNavigated',)
def cdp_replay(raw,base,pid,frame):
 local=[e for e in raw if e['page']==pid];assert all(e['event'] in CDP_EVENTS and type(e['sequence']) is int for e in local)
 tracks={};commits=[]
 for e in local:
  v=e['record'];kind=e['event']
  if kind=='Page.frameNavigated':
   f=v['frame']
   if f['id']==frame and not f.get('parentId'):
    if f['url'] in [base+ROUTE,base+'/qa-lifecycle-sink.html']:commits.append(e)
    else:assert f['url']=='about:blank' and not commits,('unexpected main commit',f)
   continue
  assert isinstance(v.get('requestId'),str);tracks.setdefault(v['requestId'],[]).append(e)
 main={};loaders={}
 for i,e in enumerate(commits,1):
  f=e['record']['frame'];loader=f['loaderId'];assert loader and loader not in loaders;loaders[loader]=i
  main[i]={'document':i,'commit':e}
 allrows={};named={}
 for rid,events in tracks.items():
  starts=[e for e in events if e['event']=='Network.requestWillBeSent'];assert len(starts)==1,('missing or duplicate actual native start',rid,events)
  e=starts[0]['record'];doc=loaders.get(e.get('loaderId'))
  # Preserve all raw events. Derived fields are selected only when each unique.
  row={'id':rid,'page':pid,'document':doc,'start':e,'eventSequences':[x['sequence'] for x in events],'startSequence':starts[0]['sequence']}
  for kind,k in [('Network.responseReceived','response'),('Network.loadingFinished','finished'),('Network.loadingFailed','failed'),('Network.requestServedFromCache','cached'),('Network.requestWillBeSentExtraInfo','requestExtraInfo'),('Network.responseReceivedExtraInfo','responseExtraInfo')]:
   found=[x for x in events if x['event']==kind];assert len(found)<=1,('duplicate actual native event',rid,kind,found)
   if found:
    if k.endswith('ExtraInfo'):row[k]=[found[0]['record']]
    else:row[k]=found[0]['record'];row[k+'Sequence']=found[0]['sequence']
  allrows[rid]=row
  if e['request']['url'] in [base+x for x in NAMED_PATHS]:named[rid]=row
  if e.get('type')=='Document' and doc is not None and e.get('frameId')==frame:
   assert 'id' not in main[doc];main[doc].update(row)
 assert all('id' in x for x in main.values())
 return {'mainFrame':frame,'document':len(main),'loaders':loaders,'main':main,'rows':named,'allRows':allrows}
ICON_RAW=(2630,'6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5')
def absolute_clock(x):return type(x) in (int,float) and math.isfinite(x) and x>=0
def raw_text_headers(rows):
 h={}
 for k,v in rows:
  assert isinstance(k,str) and isinstance(v,str) and k.lower() not in h,(k,v,'duplicate or non-string raw header');h[k.lower()]=v
 return h
def optional_icon_headers(row,anchor):
 st=row['start'];resp=row['response'];assert type(st.get('hasUserGesture')) is bool and resp.get('hasExtraInfo') is True and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==1
 h=raw_text_headers(st['request']['headers'].items());extra=raw_text_headers(row['requestExtraInfo'][0]['headers'].items());assert h.get('referer')==extra.get('referer')==anchor['url'] and {k:extra.get(k) for k in ['sec-fetch-dest','sec-fetch-mode','sec-fetch-site']}=={'sec-fetch-dest':'image','sec-fetch-mode':'no-cors','sec-fetch-site':'same-origin'}
 for k in ['sec-fetch-dest','sec-fetch-mode','sec-fetch-site']:
  if k in h:assert h[k]==extra[k]
 return extra
def cdp_complete_native(row,anchor):
 st=row['start'];rr=row.get('response');fin=row.get('finished');assert rr and fin and not any(k in row for k in ['failed','cached']) and not st.get('redirectResponse') and not st.get('redirectHasExtraInfo'),row
 assert st['requestId']==rr['requestId']==fin['requestId']==row['id'] and st['frameId']==rr['frameId']==anchor['frameId'] and st['loaderId']==rr['loaderId']==anchor['loaderId'] and st['documentURL']==anchor['url'],row
 assert st['type']==rr['type'] and st['request']['method']=='GET' and rr['response']['url']==st['request']['url'] and rr['response']['status']==200 and not any(rr['response'].get(k) for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache']),row
 # Raw observed callback order and native transport timing are distinct.
 # CDP responseReceived.timestamp is callback generation, not network completion.
 assert row['startSequence']<row['responseSequence']<row['finishedSequence'] and all(absolute_clock(x) for x in [st['timestamp'],rr['timestamp'],fin['timestamp']]),row
 if st['request']['url'].startswith('http://'):
  t=rr['response']['timing'];q=t['requestTime'];a,b,hs,he=[t[k] for k in ['sendStart','sendEnd','receiveHeadersStart','receiveHeadersEnd']]
  assert all(absolute_clock(x) for x in [q,a,b,hs,he]) and 0<=a<=b<=hs<=he and st['timestamp']<=q<=q+hs/1000<=q+he/1000<=fin['timestamp'] and q+he/1000<=rr['timestamp'],row
  assert rr['hasExtraInfo'] is True and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==1,row
 else:assert (st['timestamp']<=rr['timestamp']<=fin['timestamp'] or independent.exact_solver_blob_clock(row,anchor)) and type(rr.get('hasExtraInfo')) is bool and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==int(rr['hasExtraInfo']),row
 h=raw_text_headers(st['request']['headers'].items());z=raw_text_headers(rr['response']['headers'].items());assert not any(k in h for k in CONDITIONAL) and not any(k in z for k in ['content-encoding','content-range','location']),row
 for x in row.get('requestExtraInfo',[]):assert x['requestId']==row['id'] and not any(k.lower() in CONDITIONAL for k in x['headers']),row
 for x in row.get('responseExtraInfo',[]):
  h2=raw_text_headers(x['headers'].items());assert x['requestId']==row['id'] and x['statusCode']==200 and not any(k in h2 for k in ['content-encoding','content-range','location']) and all(h2.get(k)==z.get(k) for k in ['content-type','content-length','cache-control']),row
 return h,z
def is_local_raster(row):
 assert not row['start']['request']['url'].startswith('data:'),'unexpected native data URI in this no-raster source'
 return False
def complete_local_raster_native(*args):raise AssertionError('this source has no local raster class')
class QA:
 def __init__(self,browser,base,out,seeds,dist,prov,fixture):
  self.fixture=fixture
  self.browser,self.base,self.out,self.seeds,self.dist=browser,base,out,seeds,dist;self.counters=[];self.contexts=[];self.results=[];self.responses=[];self.errors=[];self.console=[];self.downloads=[];self.downloadReceipts=[];self.rendererReceipts=[];self.blobReceipts=[];self.pageIDs={};self.fileInputs=0;self.prov=prov;self.earlyPages={};self.netEvents=[];self.cdp={};self.cdpNetwork={};self.cdpEvents=[];self.nativeDocuments=[];self.cdpBodies={};self.pwFrameFaults=[];self.nativeNamed=[];self.poison={};self.tamperOrigin=[];self.hostActions=[];self.out.mkdir(parents=True,exist_ok=True)
 def save(self,name,obj):
  p=self.out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(obj,ensure_ascii=True,indent=2)+'\n');return obj
 def group(self,name,**data):
  self.results.append({'group':name,**data});self.save('groups.json',self.results)
 def open(self,seed='initial',size=(1440,1000),units=None,tamper=None,denyStartup=False,denyAccessorStartup=False,delayLease=False,bootStage=None,touch=False):
  c=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,accept_downloads=True,color_scheme='light',has_touch=touch);self.contexts.append(c)
  raw=self.seeds['records'][seed]['raw'] if seed else None
  c.add_init_script(script='('+INSTRUMENT+')('+json.dumps({'key':KEY,'seed':raw,'units':units,'denyStartup':denyStartup,'denyAccessorStartup':denyAccessorStartup,'delayLease':delayLease,'bootStage':bootStage})+')')
  p=c.new_page();page_id='page-'+str(len(self.pageIDs)+1);self.pageIDs[p]=page_id
  p.on('download',lambda d:self.downloads.append(d.suggested_filename));p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda m:self.console.append({'type':m.type,'text':m.text}))
  self.earlyPages[p]={'document':0,'requests':{},'serial':0,'frames':{},'documents':{}};self.install_cdp(p);self.poison[page_id]=tamper
  p.on('request',lambda r:self.early_request(p,r));p.on('response',lambda r:self.early_response(p,r));p.on('requestfinished',lambda r:self.early_end(p,r,'finished'));p.on('requestfailed',lambda r:self.early_end(p,r,'failed'))
  if tamper:
   # Independently retrieve the unmodified exact HTTP origin before arming.
   # The original browser Fetch then receives one genuine native HTTP poison.
   opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect());url=self.base+tamper
   with opener.open(urllib.request.Request(url,headers={'Accept-Encoding':'identity'},method='GET'),timeout=10) as res:
    data=res.read();pin=self.prov['routes'][tamper];headers={k.lower():v for k,v in res.headers.items()}
    assert res.status==200 and res.url==url and (len(data),SHA(data))==(pin['bytes'],pin['sha256']) and headers.get('content-type')==MIMES[tamper][0] and headers.get('cache-control')=='no-store' and headers.get('content-length')==str(len(data)) and not any(k in headers for k in ['content-encoding','content-range','location'])
   poisoned=bytes([data[0]^1])+data[1:];assert SHA(poisoned)==self.prov['tamper'][tamper]
   origin={'page':page_id,'document':1,'path':tamper,'url':url,'status':200,'headers':headers,'originalBytes':len(data),'originalSHA':SHA(data),'originFile':self.retain_body(data),'poisonBytes':len(poisoned),'poisonSHA':SHA(poisoned),'poisonFile':self.retain_body(poisoned),'scope':'separate explicit unmodified loopback HTTP origin before arming; not a product source request'};self.tamperOrigin.append(origin);self.save('tamper-origin.json',self.tamperOrigin)
   self.fixture.arm(page_id,1,tamper,data)
  p.goto(self.base+ROUTE,wait_until='domcontentloaded');return p
 def ready(self,p,writable=True):
  p.wait_for_function('window.dryDeskInspection!==undefined');p.wait_for_function('window.__qa.gl!==null');p.wait_for_function('(v)=>window.dryDeskInspection.writable===v',arg=writable)
  a=self.audit(p)
  if a['scene'] and a['scene']['renderer']:self.rendererReceipts.append(a['scene']['renderer'])
  return a
 def raw(self,p):return raw_field(transport_eval(p,'()=>({raw:window.__qa.raw()})'))
 def audit(self,p):
  return transport_eval(p,'''()=>{const a=window.dryDeskInspection,q=window.__qa;return {raw:q.raw(),writes:q.writes,reads:q.reads,draws:q.draws,events:q.events,storageEvents:q.storageEvents,dom:q.dom(),writable:a?.writable??false,lease:a?.leaseHeld??false,unknown:a?.unknownSaved??true,corrupt:a?.corrupt??false,repair:a?.canRepair??false,checkpoint:a?.checkpoint()??null,metrics:a?.metrics()??null,scene:a?.scene()??null,lastInput:a?.lastInput()??null,diagnostic:a?.diagnostic()??null,sourceArchiveVerified:a?.sourceArchiveVerified()??null,busy:a?.busy??false}}''')
 def settle(self,p):p.wait_for_function('!window.dryDeskInspection.busy');return self.audit(p)
 def click(self,p,selector):
  loc=p.locator(selector);expect(loc).to_be_enabled();loc.click()
 def act(self,p,selector,event,settle=True):
  before=self.raw(p);n=len(json.loads(before)['journal']);self.click(p,selector)
  p.wait_for_function('([n,event])=>{const x=JSON.parse(window.__qa.raw());return x.journal.length>=n+1&&x.journal[n].type===event}',arg=[n,event]);a=self.settle(p) if settle else self.audit(p);return before,a
 def shot(self,p,name,full=False):
  s=self.out/(name+'.png');s.parent.mkdir(parents=True,exist_ok=True);p.screenshot(path=str(s),full_page=full);return {'file':str(s.relative_to(self.out)),'sha256':SHA(s.read_bytes()),'size':Image.open(s).size}
 def download(self,p,selector,name):
  with p.expect_download() as d:self.click(p,selector)
  path=self.out/name;path.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(path));b=path.read_bytes();self.downloadReceipts.append({'page':self.pageIDs[p],'navigation':self.earlyPages[p]['document'],'file':str(path.relative_to(self.out)),'bytes':len(b),'sha256':SHA(b),'name':d.value.suggested_filename});self.save('download-receipts.json',self.downloadReceipts);return b
 def response(self,r,page_id):
  row={'page':page_id,'url':r.url,'status':r.status,'resourceType':r.request.resource_type}
  self.responses.append(row);self.complete_response(r,row)
 def complete_response(self,r,row):
  try:
   h=r.all_headers();req=r.request.all_headers()
   def chain(obj,name):
    out=[];v=getattr(obj,name)
    while v is not None:
     assert v.url not in out,'redirect cycle';out.append(v.url);v=getattr(v,name)
    return out
   row.update(requestHeaders=raw_text_headers(req.items()),responseHeaders=raw_text_headers(h.items()),contentRange=h.get('content-range'),cacheControl=h.get('cache-control'),lastModified=h.get('last-modified'),etag=h.get('etag'),conditional={k:req.get(k) for k in CONDITIONAL},contentType=h.get('content-type'),contentEncoding=h.get('content-encoding'),contentLength=h.get('content-length'),location=h.get('location'),redirectedFrom=chain(r.request,'redirected_from'),redirectedTo=chain(r.request,'redirected_to'))
   body=r.body();row.update(bytes=len(body),sha256=SHA(body));
   row['bodyFile']=self.retain_body(body)
   if r.url==self.base+ORBIT and (len(body),SHA(body))==ORBIT_DECODED:row['orbitRawCounterpart']=exact_orbit_counterpart(self.base)
  except Exception as e:row['bodyError']=str(e)
 def early_event(self,x,event,**extra):
  p=x['pageObject'];q=self.earlyPages[p];r=x['request']
  try:f=r.frame
  except Exception as exc:
   self.pwFrameFaults.append({'page':self.pageIDs[p],'event':event,'url':r.url,'resourceType':r.resource_type,'error':str(exc)});self.save('pw-frame-faults.json',self.pwFrameFaults);raise
  row={**x['identity'],'event':event,'at':time.monotonic(),'frameAtEvent':{'id':q['frames'].get(f),'sameRequestFrame':f==x['nativeFrame'],'mainFrame':f==p.main_frame,'url':f.url,'name':f.name},**extra};self.netEvents.append(row)
 def early_request(self,p,r):
  # Capture actual native Request.frame object and its identity before attribution.
  q=self.earlyPages[p]
  try:f=r.frame
  except Exception as exc:
   self.pwFrameFaults.append({'page':self.pageIDs[p],'event':'request','url':r.url,'resourceType':r.resource_type,'error':str(exc)});self.save('pw-frame-faults.json',self.pwFrameFaults);raise
  if r in q['requests']:self.early_event(q['requests'][r],'request');raise AssertionError('duplicate actual PW request callback')
  main=f==p.main_frame;nav=r.is_navigation_request()
  if f not in q['frames']:q['frames'][f]=self.pageIDs[p]+'/frame-'+str(len(q['frames'])+1)
  previous=q['documents'].get(f)
  if nav:q['documents'][f]={'ordinal':1 if previous is None else previous['ordinal']+1,'url':r.url,'previousURL':f.url}
  d=q['documents'].get(f,{'ordinal':0,'url':f.url,'previousURL':f.url})
  if main and nav:q['document']=d['ordinal']
  q['serial']+=1
  x={'identity':{'page':self.pageIDs[p],'document':d['ordinal'],'id':self.pageIDs[p]+'/request-'+str(q['serial']),'url':r.url,'resourceType':r.resource_type,'method':r.method,'mainNavigation':main and nav,'frameId':q['frames'][f],'mainFrame':main,'documentURL':d['url'],'previousDocumentURL':d['previousURL'],'frameURLAtRequest':f.url,'frameName':f.name,'navigationRequest':nav},'response':None,'row':None,'ended':None,'complete':False,'pageObject':p,'request':r,'nativeFrame':f}
  assert r not in q['requests'];q['requests'][r]=x;self.early_event(x,'request')
 def early_response(self,p,r):
  x=self.earlyPages[p]['requests'][r.request]
  if x['response'] is not None:self.early_event(x,'response',status=r.status,fromServiceWorker=r.from_service_worker,responseURL=r.url);raise AssertionError('duplicate actual PW response callback')
  x['response']=r;x['row']={'page':x['identity']['page'],'url':r.url,'status':r.status,'resourceType':r.request.resource_type,'requestId':x['identity']['id'],'document':x['identity']['document'],**{k:x['identity'][k] for k in ['frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest','mainNavigation']},'fromServiceWorker':r.from_service_worker,'responseURL':r.url}
  self.responses.append(x['row']);self.early_event(x,'response',status=r.status,fromServiceWorker=r.from_service_worker,responseURL=r.url)
 def early_end(self,p,r,event):
  x=self.earlyPages[p]['requests'][r]
  if x['ended'] is not None:self.early_event(x,event);raise AssertionError('duplicate actual PW terminal callback')
  x['ended']=event
  if event=='failed':
   self.responses.append({'page':x['identity']['page'],'url':r.url,'failure':r.failure,'requestId':x['identity']['id'],'document':x['identity']['document']});self.early_event(x,event,failure=r.failure)
  else:self.early_event(x,event)
 def early_flush_finished(self,p):
  for x in list(self.earlyPages[p]['requests'].values()):
   if x['ended']=='finished' and x['response'] is not None and not x['complete']:
    self.complete_response(x['response'],x['row']);x['complete']=True;self.early_event(x,'metadata-read',receipt={k:v for k,v in x['row'].items() if k not in ['page','url','resourceType','requestId','document']})
 def retain_body(self,b):
  name='native-bodies/'+SHA(b)+'.bin';p=self.out/name;p.parent.mkdir(exist_ok=True)
  if p.exists():assert p.read_bytes()==b
  else:p.write_bytes(b)
  return name
 def install_cdp(self,p):
  pid=self.pageIDs[p];c=p.context.new_cdp_session(p);self.cdp[p]=c
  def keep(kind,v):
   row={'page':pid,'event':kind,'sequence':len(self.cdpEvents)+1,'observedAt':time.monotonic(),'record':v};self.cdpEvents.append(row)
   with (self.out/'native-cdp-events.jsonl').open('a') as f:f.write(json.dumps(row,ensure_ascii=True,allow_nan=False)+'\n')
  for event in CDP_EVENTS:c.on(event,lambda e,event=event:keep(event,e))
  c.send('Page.enable');c.send('Network.enable',{'maxTotalBufferSize':50000000,'maxResourceBufferSize':8000000})
 def native_document_receipt(self,p,label,deadline=None):
  pid=self.pageIDs[p];doc=self.earlyPages[p]['document'];c=self.cdp[p];want=p.main_frame.url;assert want in [self.base+ROUTE,self.base+'/qa-lifecycle-sink.html']
  ft=c.send('Page.getFrameTree');f=ft['frameTree']['frame'];anchor={'frameId':f['id'],'loaderId':f['loaderId'],'url':f['url']};assert not f.get('parentId') and anchor['url']==want and anchor['loaderId']
  # Wait only on actually observed incomplete native request identities; never
  # global networkidle while the product's source result is intentionally held.
  deadline=time.monotonic()+30 if deadline is None else deadline
  while True:
   self.early_flush_finished(p);prefix=len(self.cdpEvents);raw=self.cdpEvents[:prefix];pending=None
   try:
    data=cdp_replay(raw,self.base,pid,anchor['frameId']);current=[r for r in data['allRows'].values() if r['document']==doc];main=data['main'][doc]
    assert main['commit']['record']['frame']['loaderId']==anchor['loaderId'] and main['commit']['record']['frame']['url']==want and data['document']==doc
    for r in current:
     if is_local_raster(r):complete_local_raster_native(r,anchor,self.base)
     else:cdp_complete_native(r,anchor)
    assert main['startSequence']<main['commit']['sequence']<main['finishedSequence'] and main['start']['type']=='Document'
    pw=[r for r in self.responses if r.get('page')==pid and r.get('document')==doc];assert all(r['mainFrame'] and r['documentURL']==want and r['frameId']==self.earlyPages[p]['frames'][p.main_frame] for r in pw)
    assert all(x['ended']=='finished' and x['complete'] for x in self.earlyPages[p]['requests'].values() if x['identity']['document']==doc)
    # All PW rows need one same current-document CDP counterpart, including
    # ordinary static resources. Optional auto favicon may be CDP only.
    assert not any(r['url'].startswith('data:') for r in pw),'no Playwright data row attributed to native local raster'
    pc=collections.Counter((r['url'],r['resourceType']) for r in pw);cc=collections.Counter((r['start']['request']['url'],r['start']['type'].lower()) for r in current if not is_local_raster(r))
    extra=cc-pc;assert not pc-cc and (not extra or extra==collections.Counter({(self.base+'/favicon.ico','other'):1}) and not any(r['url']==self.base+'/favicon.ico' for r in pw)),(pc,cc)
    break
   except (AssertionError,KeyError) as exc:
    pending=str(exc);self.save(f'native-{pid}-{doc}-{label}-pending.json',{'anchor':anchor,'prefix':prefix,'problem':pending,'pw':self.early_snapshot(p)})
    if time.monotonic()>=deadline:raise
    p.wait_for_timeout(20)
  # Every raw prefix is retained now, before any subsequent peer action; original
  # browser Response objects and source digest semantics are untouched.
  self.cdpNetwork[pid]=data;pwPrefix=len(self.netEvents);frameset={r['frameId'] for r in pw};assert len(frameset)==1;pwFrame=next(iter(frameset));pairs=[];optional=[];localRows=[]
  def pairkey(r,body=None):
   path=r['url'][len(self.base):];actual=(r['bytes'],r['sha256']);pin=self.prov['routes'].get(path)
   # This is exact approved two-representation Orbit only, with independently
   # verified direct raw counterpart if Chrome strips the BOM.
   if path==ORBIT and actual==ORBIT_DECODED:actual=ORBIT_RAW
   return (r['url'],'GET',r['resourceType'],r['status'],*actual,r['contentType'],r['contentLength'],r['contentEncoding'],r['contentRange'],r['location'],r['cacheControl'],tuple(r['conditional'][k] for k in CONDITIONAL))
  bypw={}
  for r in pw:
   if r['url'].startswith(self.base+'/'):typed_http(self.base,r,self.prov,self.case=='integrity')
   bypw.setdefault(pairkey(r),[]).append(r['requestId'])
  for row in current:
   if is_local_raster(row):
    complete_local_raster_native(row,anchor,self.base);localRows.append(row);assert (pid,row['id']) not in self.cdpBodies;continue
   st=row['start'];r=row['response']['response'];h,z=cdp_complete_native(row,anchor);url=st['request']['url'];path=url[len(self.base):];mime=z.get('content-type');kind=st['type'].lower();key=(pid,row['id'])
   # One actual native CDP getResponseBody per request identity; subsequent
   # stages reuse the retained actual bytes of that exact immutable receipt.
   if key not in self.cdpBodies:
    body=c.send('Network.getResponseBody',{'requestId':row['id']});b=base64.b64decode(body['body'],validate=True) if body['base64Encoded'] else body['body'].encode('utf-8');bodyRec={'bytes':len(b),'sha256':SHA(b),'bodyFile':self.retain_body(b),'base64Encoded':body['base64Encoded'],'readAfterCdpPrefix':prefix,'readCompletedCdpPrefix':len(self.cdpEvents),'readCompletedAt':time.monotonic()};self.cdpBodies[key]=bodyRec;self.save('native-cdp-body-receipts.json',[{'page':k[0],'requestId':k[1],**v} for k,v in self.cdpBodies.items()])
   bodyRec=self.cdpBodies[key];b=(self.out/bodyRec['bodyFile']).read_bytes();assert (len(b),SHA(b))==(bodyRec['bytes'],bodyRec['sha256'])
   http={'url':url,'resourceType':kind,'status':r['status'],'bytes':len(b),'sha256':SHA(b),'contentType':mime,'contentLength':z.get('content-length'),'contentEncoding':z.get('content-encoding'),'contentRange':z.get('content-range'),'location':z.get('location'),'cacheControl':z.get('cache-control'),'conditional':{k:h.get(k) for k in CONDITIONAL},'redirectedFrom':[],'redirectedTo':[],'requestHeaders':h,'responseHeaders':z}
   if url.startswith(self.base+'/'):
    if path==ORBIT and (len(b),SHA(b))==ORBIT_DECODED:http['orbitRawCounterpart']=exact_orbit_counterpart(self.base)
    typed_http(self.base,http,self.prov,self.case=='integrity');assert r['mimeType'].lower()==mime.split(';')[0],r
    if path in NAMED_PATHS:
     expected=self.prov['tamper'][path] if self.poison[pid]==path else self.prov['routes'][path]['sha256'];assert SHA(b)==expected
   else:assert url.startswith('blob:'+self.base+'/') and kind in ['script','other']
   t=pairkey(http);rec={'requestId':row['id'],'startSequence':row['startSequence'],'responseSequence':row['responseSequence'],'finishedSequence':row['finishedSequence'],'typedTuple':t,'http':http,'actualBody':bodyRec}
   if t not in bypw:
    # Only *actually observed* exact optional native Other favicon can be
    # CDP-only. No Playwright attribution or invented automatic request.
    assert path=='/favicon.ico' and kind=='other' and st['initiator']['type']=='other' and self.prov['routes'][path]['bytes']==2630 and (len(b),SHA(b))==(2630,'6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5') and mime=='image/x-icon' and not any(x['url']==url for x in pw)
    rec['optionalNativeHeaders']=optional_icon_headers(row,anchor);optional.append(rec)
   else:pairs.append(rec)
  computed=collections.Counter(x['typedTuple'] for x in pairs);wanted=collections.Counter({k:len(v) for k,v in bypw.items()});assert computed==wanted and len(optional)<=1,(computed,wanted)
  classes=[{'typedTuple':k,'cdpIDs':[x['requestId'] for x in pairs if x['typedTuple']==k],'playwrightIDs':v} for k,v in sorted(bypw.items())]
  # If an observed new request arrived during native body reads, extend only
  # this current receipt to include it, bounded by the same observed-ID deadline.
  # No new navigation/fetch or repeated product operation is performed.
  raster=transport_eval(p,'()=>window.__qa.rasterEvidence()');blobs=transport_eval(p,'async()=>await window.__qa.blobEvidence()');timing=transport_eval(p,'()=>window.__qa.nativeTiming()');self.save(f'native-{pid}-{doc}-{label}-raster-stage.json',raster)
  self.early_flush_finished(p);endprefix=len(self.cdpEvents);endpw=len(self.netEvents)
  try:
   finaldata=cdp_replay(self.cdpEvents[:endprefix],self.base,pid,anchor['frameId'])
   finalrows=[r for r in finaldata['allRows'].values() if r['document']==doc]
   assert finalrows==current and all(x['complete'] and x['ended']=='finished' for x in self.earlyPages[p]['requests'].values() if x['identity']['document']==doc) and [r for r in self.responses if r.get('page')==pid and r.get('document')==doc]==pw
  except (AssertionError,KeyError):
   assert time.monotonic()<deadline,'native current observed request set did not settle before peer'
   return self.native_document_receipt(p,label,deadline)
  prefix=endprefix;pwPrefix=endpw;self.cdpNetwork[pid]=finaldata
  local=[]
  for row in localRows:
   url=row['start']['request']['url'];body=base64.b64decode(url.split(',',1)[1],validate=True);bodyFile='native-inline-data/'+SHA(body)+'.bin';path=self.out/bodyFile;path.parent.mkdir(exist_ok=True);path.write_bytes(body) if not path.exists() else None;assert path.read_bytes()==body
   local.append({'requestId':row['id'],'eventSequences':complete_local_raster_native(row,anchor,self.base),'url':url,'candidateCallIDs':[x['id'] for x in raster['calls'] if x.get('result')==url],'embeddedPNG':{'file':bodyFile,'bytes':len(body),'sha256':SHA(body)},'nativeBodyFetch':False,'scope':'observed local data Image; embedded URL bytes, no HTTP/PW/native getResponseBody attribution'})
  rec={'page':pid,'document':doc,'label':label,'anchor':anchor,'frameTree':ft,'actualPWFrame':pwFrame,'actualPWFrameURL':want,'cdpPrefix':prefix,'pwPrefix':pwPrefix,'main':main,'pairs':pairs,'optionalCDPIcon':optional,'localDataPNG':local,'rasterStage':raster,'blobStage':blobs,'resourceTiming':timing,'rawNativeRows':current,'typedClasses':classes,'capturedAt':time.monotonic()};self.save(f'native-{pid}-{doc}-{label}-local-data-receipt.json',{'rasterStage':raster,'localDataPNG':local});assert not local and not localRows and not raster['calls'];independent.verify_resource_timing(self.base,rec,pw);independent.verify_stage_source_blob(self.base,rec,pw);self.nativeDocuments.append(rec);self.save('native-document-receipts.json',self.nativeDocuments);return rec,finaldata
 @staticmethod
 def stack_positions(s):return [(u,int(l)-1,int(c)-1) for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',s)]
 @staticmethod
 def cdp_positions(stack):
  out=set()
  while stack:
   out.update((v['url'],v['lineNumber'],v['columnNumber']) for v in stack.get('callFrames',[]) if v.get('url'));stack=stack.get('parent')
  return out
 def native_named_receipt(self,p,label,held=False):
  pid=self.pageIDs[p];doc=self.earlyPages[p]['document'];full,data=self.native_document_receipt(p,label);original=[x for x in data['rows'].values() if x['document']==doc];main=data['main'].get(doc);observed=transport_eval(p,'()=>({documentId:window.__qa.documentId,raw:window.__qa.raw(),sources:window.__qa.sources,reads:window.__qa.reads,writes:window.__qa.writes,draws:window.__qa.draws,gl:window.__qa.gl!==null,boot:window.__qa.boot,dom:window.__qa.dom(),readTrace:window.__qa.readTrace,startupAccessorFault:window.__qa.startupAccessorFault??null,denyRead:window.__qa.denyRead})')
  pw=[r for r in self.responses if r.get('page')==pid and r.get('document')==doc and r['url'] in [self.base+x for x in NAMED_PATHS]]
  self.save(f'named-{pid}-{doc}-{label}-preassert.json',{'observed':observed,'main':main,'cdp':original,'playwright':pw});assert main and main['start']['type']=='Document' and main['start']['request']['url']==self.base+ROUTE
  assert all(x['document'] is not None for x in data['rows'].values()),data
  paths={x['path'] for x in observed['sources']};assert len(paths)==len(observed['sources'])==len(original)==len(pw) and paths in [set(),set(NAMED_PATHS)]
  loader=main['start']['loaderId'];frame=main['start']['frameId'];matched=[];used=set()
  for x in observed['sources']:
   opts=[];pos=[v for v in self.stack_positions(x['stack']) if v[0]!=self.base+ROUTE];assert pos and any(v[0]==self.base+ROUTE+'session.mjs' for v in pos),x
   for y in original:
    e=y['start'];same=set(pos)&self.cdp_positions(e['initiator'].get('stack',{}))
    if e['request']['url']==x['url'] and pos[0] in same and any(v[0]==self.base+ROUTE+'session.mjs' for v in same):opts.append((y,sorted(same)))
   assert len(opts)==1,(x,opts,original)
   y,overlap=opts[0];e=y['start'];assert y['id'] not in used and e['loaderId']==loader and e['frameId']==frame and e['type']=='Fetch' and e['request']['method']=='GET' and not y.get('redirects') and not y.get('failed') and 'response' in y and 'finished' in y,y;used.add(y['id'])
   cdp_complete_native(y,full['anchor']);resp=y['response']['response'];assert resp['status']==200 and resp['url']==x['url'] and y['response']['type']=='Fetch' and not resp.get('fromDiskCache') and not resp.get('fromServiceWorker') and not resp.get('fromPrefetchCache')
   h=raw_text_headers(e['request']['headers'].items());rh=raw_text_headers(resp['headers'].items());pin=self.prov['routes'][x['path']];mime=MIMES[x['path']][0]
   assert not any(k in h for k in CONDITIONAL) and not any(k in rh for k in ['content-encoding','content-range','location']) and rh['content-type'].lower()==mime and rh['cache-control']=='no-store' and rh['content-length']==str(pin['bytes']) and resp['mimeType'].lower()==mime.split(';')[0],y
   for z in y.get('requestExtraInfo',[]):assert not any(k.lower() in CONDITIONAL for k in z['headers'])
   for z in y.get('responseExtraInfo',[]):assert z['statusCode']==200 and not any(k.lower() in ['content-encoding','content-range','location'] for k in z['headers'])
   body=next(v['actualBody'] for v in full['pairs'] if v['requestId']==y['id']);raw=(self.out/body['bodyFile']).read_bytes();wanted=self.prov['tamper'].get(x['path']) if self.poison[pid]==x['path'] else pin['sha256']
   assert (len(raw),SHA(raw))==(pin['bytes'],wanted)==(x['bytes'],x['sha256']),x;f=self.retain_body(raw);assert x['fetchCalls']==x['bodyCalls']==x['qaDigestCalls']==1 and x['sameResponse'] and x['argsLength']==0 and x['nativeArrayBuffer'] and x['bodyUsedAfter'] and x['response']['instance'] and x['response']['status']==200 and x['response']['url']==x['url'] and x['response']['type']=='basic' and x['response']['ok'] and not x['response']['redirected'] and not x['response']['bodyUsedBefore']
   assert x['requestAt']<=x['response']['fetchResolvedAt']<=x['bodyCalledAt']<=x['nativeResolvedAt']<=x['qaDigestAt'];assert x['response']['contentType']==mime and x['response']['contentLength']==str(pin['bytes']) and x['response']['contentEncoding'] is None and x['response']['cacheControl']=='no-store'
   if x['returnedSameObject']:assert x['returnedAt']>=x['qaDigestAt']
   else:assert held and x['path']==MODULE_PATH and x['originalResultHeld'] and not x['appDigests']
   assert len(x['appDigests'])<=1 and all(z['sameBuffer'] and z['delivered'] and z['algorithm']=='SHA-256' and z['hash']==wanted and x['returnedAt']<=z['at']<=z['resolvedAt'] for z in x['appDigests'])
   typed=(x['url'],'GET','fetch',200,len(raw),SHA(raw),f,mime,str(pin['bytes']),None,None,None,'no-store',tuple([None]*len(CONDITIONAL)))
   matched.append({'native':y,'source':x,'overlap':overlap,'bytes':len(raw),'sha256':SHA(raw),'bodyFile':f,'typedTuple':typed,'cdpBodyBase64':body['base64Encoded'],'requestHeaders':h,'responseHeaders':rh})
  assert used=={x['id'] for x in original}
  def key(r):return (r['url'],'GET',r['resourceType'],r['status'],r['bytes'],r['sha256'],r['bodyFile'],r['contentType'],r['contentLength'],r['contentEncoding'],r['contentRange'],r['location'],r['cacheControl'],tuple(r['conditional'][k] for k in CONDITIONAL))
  for r in pw:typed_http(self.base,r,self.prov,self.case=='integrity')
  keys=[x['typedTuple'] for x in matched];pwkeys=[key(r) for r in pw];assert collections.Counter(keys)==collections.Counter(pwkeys)
  classes=[{'typedTuple':k,'cdpIDs':[x['native']['id'] for x in matched if x['typedTuple']==k],'playwrightIDs':[r['requestId'] for r in pw if key(r)==k]} for k in sorted(set(keys))]
  receipt={'label':label,'page':pid,'document':doc,'loaderId':loader,'frameId':frame,'documentId':observed['documentId'],'held':held,'eventCount':full['pwPrefix'],'cdpPrefix':full['cdpPrefix'],'nativeDocumentLabel':full['label'],'namedPaths':sorted(paths),'observed':observed,'main':main,'matched':matched,'playwright':pw,'typedEquivalentClasses':classes,'capturedAt':time.monotonic()}
  self.nativeNamed.append(receipt);self.save('named-source-native-receipts.json',self.nativeNamed);return receipt
 def host_begin(self,p,action,stage):
  # The existing current-document native receipt has every observed response body
  # before this genuine action; current CDP/main frame is independently checked.
  pid=self.pageIDs[p];doc=self.earlyPages[p]['document'];full=[r for r in self.nativeDocuments if (r['page'],r['document'],r['label'])==(pid,doc,stage)];named=[r for r in self.nativeNamed if (r['page'],r['document'],r['label'])==(pid,doc,stage)];assert len(full)==len(named)==1
  full=full[0];named=named[0];f=self.cdp[p].send('Page.getFrameTree')['frameTree']['frame'];anchor={'frameId':f['id'],'loaderId':f['loaderId'],'url':f['url']};nativeId=transport_eval(p,'window.__qa.documentId');assert anchor==full['anchor'] and nativeId==named['documentId'] and p.main_frame.url==anchor['url']
  # Reject any newly observed current-document network identity not covered by
  # the earlier actual full-body proof; never fabricate missing icon observation.
  current=cdp_replay(self.cdpEvents,self.base,pid,anchor['frameId']);bodyIDs=sorted(x['requestId'] for x in full['pairs']+full['optionalCDPIcon']);localDataIDs=sorted(x['requestId'] for x in full['localDataPNG']);rows={x['id']:x for x in current['allRows'].values() if x['document']==doc}
  assert current['document']==doc and len(bodyIDs)==len(set(bodyIDs)) and len(localDataIDs)==len(set(localDataIDs)) and not set(bodyIDs)&set(localDataIDs) and set(rows)==set(bodyIDs)|set(localDataIDs) and set(localDataIDs)=={k for k,x in rows.items() if is_local_raster(x)}
  for k in localDataIDs:
   actual=complete_local_raster_native(rows[k],anchor,self.base);v=next(x for x in full['localDataPNG'] if x['requestId']==k);assert v['eventSequences']==actual and v['nativeBodyFetch'] is False and v['url']==rows[k]['start']['request']['url'] and (pid,k) not in self.cdpBodies
  assert not any(x['identity']['document']==doc and (not x['complete'] or x['ended']!='finished') for x in self.earlyPages[p]['requests'].values())
  row={'action':action,'page':pid,'document':doc,'documentId':nativeId,'anchor':anchor,'preStage':stage,'cdpPrefix':full['cdpPrefix'],'pwPrefix':full['pwPrefix'],'fullCapturedAt':full['capturedAt'],'namedCapturedAt':named['capturedAt'],'issueCDPPrefix':len(self.cdpEvents),'issuePWPrefix':len(self.netEvents),'issueFrame':f,'bodyIDs':bodyIDs,'localDataIDs':localDataIDs,'issuedAt':time.monotonic(),'returnedAt':None,'observedAt':None};assert absolute_clock(row['issuedAt']) and full['capturedAt']<=row['namedCapturedAt']<=row['issuedAt'] and not any(x['action']==action for x in self.hostActions);self.hostActions.append(row);self.save('host-actions.json',self.hostActions);return row
 @staticmethod
 def host_navigation_return(nav):
  assert nav is not None and nav.status==200 and nav.request.resource_type=='document' and nav.request.is_navigation_request() and not nav.from_service_worker;return {'url':nav.url,'status':nav.status,'resourceType':nav.request.resource_type,'isNavigationRequest':nav.request.is_navigation_request(),'fromServiceWorker':nav.from_service_worker}
 def host_return(self,row,result):
  assert row['returnedAt'] is None;row['returnedAt']=time.monotonic();row['resultSHA']=SHA(json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode());self.save('host-actions.json',self.hostActions)
 def host_observe(self,p,row,result):
  assert row['returnedAt'] is not None and row['observedAt'] is None;row['observedAt']=time.monotonic();row['observationSHA']=SHA(json.dumps(result,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode());f=self.cdp[p].send('Page.getFrameTree')['frameTree']['frame'];row['observedDocument']={'page':self.pageIDs[p],'document':self.earlyPages[p]['document'],'documentId':transport_eval(p,'window.__qa.documentId'),'anchor':{'frameId':f['id'],'loaderId':f['loaderId'],'url':f['url']}};row['observedDocumentAt']=time.monotonic();assert row['issuedAt']<=row['returnedAt']<=row['observedAt']<=row['observedDocumentAt'];self.save('host-actions.json',self.hostActions)
 def early_required(self):
  paths={ROUTE:(self.prov['published']['htmlBytes'],self.prov['published']['htmlSHA'])}
  for n in ['scripts/theme.js?v=3','styles/viewer-theme.css','equipment-prototypes/11-06/current/station.css','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/viewer-theme.js','equipment-prototypes/11-06/current/app.mjs?viewer-theme=1','equipment-prototypes/11-06/current/state.mjs','equipment-prototypes/11-06/current/session.mjs','equipment-prototypes/11-06/current/rig.mjs','equipment-prototypes/11-06/current/pointer.mjs','equipment/11-06/sciencedesk-sdpm7590.glb','equipment/11-06/solver.mjs','equipment/11-06/example-layout.json','equipment/11-06/interactions.json','equipment/11-06/reference-plan.json','simulations/crystal-palace/working-models/11-06.glb.gz']:
   paths['/'+n]=(self.prov['routes']['/'+n]['bytes'],self.prov['routes']['/'+n]['sha256'])
  assert paths[MODULE_PATH]==(MODULE_BYTES,MODULE_SHA)
  return paths
 def early_snapshot(self,p):
  q=self.earlyPages[p];xs=[x for x in q['requests'].values() if x['identity']['document']==q['document']]
  return {'page':self.pageIDs[p],'document':q['document'],'eventCount':len(self.netEvents),'requests':[{'identity':x['identity'],'ended':x['ended'],'complete':x['complete'],'row':x['row']} for x in xs],'pending':[x['identity']['id'] for x in xs if x['ended'] is None]}
 def early_gate(self,p,stage,kind,peer=True):
  p.wait_for_function('window.__qa.boot.reached&&typeof window.dryDeskInspection==="object"&&window.__qa.sources.length===6&&window.__qa.sources.every(x=>x.sha256&&((window.__qa.boot.stage==="source"&&x.path==="/equipment/11-06/solver.mjs")||x.appDigests.length===1&&x.appDigests[0].hash))')
  # Exact required native request IDs, not global idle while the app's
  # native-result promise is intentionally held. Same 30s bound.
  deadline=time.monotonic()+30;required=self.early_required();q=self.earlyPages[p]
  while True:
   xs=[x for x in q['requests'].values() if x['identity']['document']==q['document']]
   matched={path:[x for x in xs if x['identity']['url']==self.base+path] for path in required}
   if any(len(v)>1 or any(x['ended']=='failed' for x in v) for v in matched.values()):break
   if all(len(v)==1 and v[0]['ended']=='finished' and v[0]['response'] is not None for v in matched.values()):break
   if time.monotonic()>=deadline:break
   p.wait_for_timeout(20)
  inspect='''()=>{const q=window.__qa;return {documentId:q.documentId,boot:q.boot,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,dom:q.dom(),origin:location.origin,sourceObjects:q.blobs.filter(v=>v.type==='text/javascript').length}}'''
  beforeBody=transport_eval(p,inspect);self.save(f'early-{stage}-{kind}-network-before-body.json',{'proof':beforeBody,'network':self.early_snapshot(p)});self.save('early-request-lifecycle.json',self.netEvents)
  self.early_flush_finished(p);proof=transport_eval(p,inspect)
  receipt={'stage':stage,'kind':kind,'proof':proof,'network':self.early_snapshot(p),'required':{path:list(pin) for path,pin in required.items()},'matched':{path:[x['identity']['id'] for x in v] for path,v in matched.items()},'scope':'actual native required Response and requestfinished before any body read/peer action; no global idle'}
  self.save(f'early-{stage}-{kind}-network-before-peer.json',receipt);self.save('early-request-lifecycle.json',self.netEvents)
  assert proof==beforeBody,'held native stage changed during deferred body read'
  if stage=='source':
   source_body_hold(proof['boot'],self.base,False);assert proof['sourceObjects']==0
  else:assert proof['sourceObjects']==1
  assert proof['boot']['stage']==stage and proof['boot']['reached'] and not proof['boot']['released'] and not proof['boot']['returned'] and proof['reads']>0 and proof['boot']['leaseRequests']==proof['draws']==0 and not proof['writes'] and not proof['gl'] and proof['dom']['visibility']=='hidden' and proof['dom']['exportDisabled']
  assert proof['origin']==self.base and q['document']==1 and proof['raw']==self.seeds['records']['edge']['raw']
  for path,pin in required.items():
   v=matched[path];assert len(v)==1 and v[0]['ended']=='finished' and v[0]['complete'],(path,receipt)
   r=v[0]['row'];assert 'bodyError' not in r and 'headerError' not in r and pin==(self.prov['routes'][path]['bytes'],self.prov['routes'][path]['sha256']),(path,r,pin);typed_http(self.base,r,self.prov)
  self.native_named_receipt(p,'before-peer-'+stage+'-'+kind,held=stage=='source')
  if peer:
   self.add_peer(p)
   ready=transport_eval(p,'''key=>{const q=window.__qa,f=document.getElementById('qa-peer'),w=f.contentWindow;return{documentId:q.documentId,distinct:w.document!==document,origin:w.origin,ownOrigin:location.origin,readback:w.localStorage.getItem(key),raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,boot:q.boot,gl:q.gl!==null}}''',KEY)
   self.save(f'early-{stage}-{kind}-network-peer-ready.json',ready)
   assert ready['documentId']==proof['documentId'] and ready['distinct'] and ready['origin']==ready['ownOrigin']==self.base and ready['readback']==ready['raw']==proof['raw'] and ready['reads']==proof['reads'] and ready['draws']==ready['boot']['leaseRequests']==0 and not ready['writes'] and not ready['gl'] and not ready['boot']['released'] and not ready['boot']['returned']
   if stage=='source':source_body_hold(ready['boot'],self.base,False)
 def early_finish(self,p):
  # After actual work, explicitly finish observed request IDs; no global idle.
  q=self.earlyPages[p];deadline=time.monotonic()+30
  while any(x['ended'] is None for x in q['requests'].values()):
   if time.monotonic()>=deadline:break
   p.wait_for_timeout(20)
  self.early_flush_finished(p);self.save('early-request-lifecycle.json',self.netEvents)
  self.save('early-'+self.pageIDs[p]+'-document-'+str(q['document'])+'-network-end.json',self.early_snapshot(p))
  assert all(x['ended']=='finished' and x['response'] is not None and x['complete'] for x in q['requests'].values()),self.early_snapshot(p)
 def collect_blobs(self,p):
  p.wait_for_function('window.__qa.blobs.every(x=>x.revokedAt!==null)')
  if p in self.earlyPages:self.early_finish(p)
  q=transport_eval(p,'()=>window.__qa.blobEvidence()');q['page']=self.pageIDs[p];q['navigation']=self.earlyPages[p]['document']
  if not any(x['documentId']==q['documentId'] for x in self.blobReceipts):
   self.blobReceipts.append(q);self.native_named_receipt(p,'final',held=q['boot']['stage']=='source' and not q['boot']['returned'])
  self.save('blob-provenance.json',self.blobReceipts)
 def close(self,p):
  self.collect_blobs(p)
  if p in self.earlyPages:self.early_finish(p)
  p.context.close()
 def add_peer(self,p):transport_eval(p,"()=>{const f=document.createElement('iframe');f.id='qa-peer';f.src='about:blank';f.style.display='none';document.body.append(f)}");p.wait_for_function("document.querySelector('#qa-peer')?.contentDocument!==null")
 def exact_identity(self,a,ident):
  m=a['metrics'];assert m and m['sourceStationaryExceptAuthoredGroups'] and not m['physicalAction']
  for k in ['sourceBodyUUID','historyBodyUUID','mountAUUID','mountBUUID','sourceNodes','historyBox']:assert m[k]==ident[k],k
 def neutral(self,a):
  assert a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None
  d=a['dom'];assert d['visibility']=='hidden' and d['unknown'] and d['body']==d['selected']=='Unavailable' and d['sourceAnnotations']==0 and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled']
 def retain_geometry(self):
  g=self.out/'metric';g.mkdir(exist_ok=True)
  for src,name in [('equipment/11-06/sciencedesk-sdpm7590.glb','actual-original.glb'),('simulations/crystal-palace/working-models/11-06.glb.gz','actual-historical.glb.gz')]:
   raw=(self.dist/src).read_bytes();pin=self.prov['routes']['/'+src];assert (len(raw),SHA(raw))==(pin['bytes'],pin['sha256']);f=g/name
   if f.exists():assert f.read_bytes()==raw
   else:f.write_bytes(raw)
 def passive_target(self,p,name,view,group,action=None,value=None,cell=None):
  self.click(p,'button[data-view="'+view+'"]');p.locator('#instrument').scroll_into_view_if_needed();transport_eval(p,'window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)');self.retain_geometry();transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  hit=transport_eval(p,'''({name,action,value,cell})=>{const a=window.dryDeskInspection,c=document.getElementById('instrument'),scene=a.scene(),r=c.getBoundingClientRect(),native=window.__qa.admittedLast;let q=cell?a.targetCell(...cell):a.target(name);if(name==='casters'){const mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]),v=mul(scene.projection,mul(scene.worldInverse,[.4990769520578709,.0360554763642148,.44276388208986256,1]));q={x:r.left+(1+v[0]/v[3])*r.width/2,y:r.top+(1-v[1]/v[3])*r.height/2}}if(!q)return null;const f=Math.fround,tries=[[0,0]];for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(dx||dy)tries.push([dx,dy]);tries.sort((i,j)=>i[0]*i[0]+i[1]*i[1]-j[0]*j[0]-j[1]*j[1]);for(const [dx,dy] of tries){const x=f(q.x+dx),y=f(q.y+dy),samples=[];for(const oy of [-.35,0,.35])for(const ox of [-.35,0,.35]){const X=f(x+ox),Y=f(y+oy),h=a.hit(X,Y);samples.push({x:X,y:Y,hit:h,own:document.elementFromPoint(X,Y)===c,meshUUID:native.roots.find(z=>z.name==='Exact original documentary desk').meshes.find(m=>m.nodeIndex===h?.nodeIndex&&m.primitive===h?.primitive)?.uuid??null,admitted:native.id})}if(samples.every(s=>s.own&&s.hit?.action===action&&s.hit?.value===value&&s.hit?.sourceNode===name&&s.hit?.source&&s.hit?.passive===(action===null)&&!s.hit?.authored&&['nodeIndex','primitive','instance','origin'].every(k=>s.hit?.[k]===samples[4].hit?.[k])))return {target:q,x,y,dx,dy,samples,admitted:native.id,rect:[r.left,r.top,r.right,r.bottom],scene}}return {target:q,failed:true,center:a.hit(f(q.x),f(q.y))}}''',{'name':name,'action':action,'value':value,'cell':cell})
  self.save('rays/'+group+'-target.json',hit);assert hit and not hit.get('failed'),(name,hit);return hit
 def passive_before(self,p):
  transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  return transport_eval(p,'''async()=>{const q=window.__qa,a=window.dryDeskInspection;return{admitted:await q.admittedEvidence(),authority:await q.pointerAuthority(),raw:q.raw(),writes:q.writes.slice(),events:q.events.length,canvasEvents:q.canvasEvents.length,globalPointers:q.globalPointerEvents.length,last:a.lastInput(),status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent,metrics:a.metrics(),scene:a.scene()}}''')
 def passive_after(self,p,before):
  transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  return transport_eval(p,'''async b=>{const q=window.__qa,a=window.dryDeskInspection,events=q.events.slice(b.events),pair=q.canvasEvents.slice(b.canvasEvents),ups=pair.filter(x=>x.type==='pointerup'),e=ups.at(-1),globalPointerEnd=q.globalPointerEvents.length,globalPointers=q.globalPointerEvents.slice(b.globalPointers,globalPointerEnd);return{admitted:await q.admittedEvidence(),authority:await q.pointerAuthority(),globalPointers,globalPointerEnd,eventFrames:await q.pointerFrameEvidence([...new Set(globalPointers.map(v=>v.admitted))]),raw:q.raw(),writes:q.writes.slice(),events,pair,last:a.lastInput(),status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent,metrics:a.metrics(),scene:a.scene(),hit:e?a.hit(e.x,e.y):null,own:e?document.elementFromPoint(e.x,e.y)===document.getElementById('instrument'):false}}''',before)
 def positive_pair(self,p,name,view,group,kind='mouse',cell=None):
  hit=self.passive_target(p,name,view,group,cell=cell);before=self.passive_before(p)
  if kind=='mouse':p.mouse.click(hit['x'],hit['y'])
  elif kind=='touch':p.touchscreen.tap(hit['x'],hit['y'])
  elif kind=='pen':
   cd=self.cdp[p];cd.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':hit['x'],'y':hit['y'],'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'});cd.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':hit['x'],'y':hit['y'],'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  else:raise AssertionError(kind)
  after=self.passive_after(p,before);r={'target':hit,'before':before,'after':after,'scope':'software browser native trusted event, not physical hardware'};self.save('rays/'+group+'-actual.json',r);independent.native_source_ray(self.out,r,name,None,kind,None);return r
 def exact_graph(self,a,seed=None):
  st,d=independent.canonical_chart(a['raw'] if a['raw'] is not None else self.seeds['records']['initial']['raw']);independent.diagnostic_equal(a['diagnostic'],d);independent.check_pose(a,st)
  if seed:assert a['raw']==self.seeds['records'][seed]['raw']
  return a['diagnostic']
 def native_source_action(self,p,name,view,action,group,value,cell=None):
  h=self.passive_target(p,name,view,group,action,value,cell);before=self.passive_before(p);p.mouse.click(h['x'],h['y']);after=self.passive_after(p,before);audit=self.audit(p);r={'target':h,'before':before,'after':after,'audit':audit,'scope':'genuine native original source-shaped inert virtual selection only'};self.save('rays/'+group+'-actual.json',r);independent.native_source_ray(self.out,r,name,action,'mouse',value);self.exact_graph(audit);return r
 def chart_receipt(self,p,group):
  proof=transport_eval(p,'''()=>{const q=window.__qa,a=window.dryDeskInspection,p=document.getElementById('panel-plot'),v=document.getElementById('network-plot'),rect=n=>({x:+n.getAttribute('x'),y:+n.getAttribute('y'),width:+n.getAttribute('width'),height:+n.getAttribute('height')});return {raw:q.raw(),writes:q.writes,diagnostic:a.diagnostic(),plan:{data:{...p.dataset},cells:[...p.querySelectorAll('circle[data-cell]')].map(n=>({cell:n.dataset.cell,cx:+n.getAttribute('cx'),cy:+n.getAttribute('cy')})),props:[...p.querySelectorAll('rect[data-mount]')].map(n=>({id:n.dataset.mount,active:n.dataset.active,...rect(n)})),intersection:[...p.querySelectorAll('rect[data-ideal-overlap]')].map(rect)},report:{data:{...v.dataset},lengths:[...v.querySelectorAll('.lengthbar,.gapbar,.volumebar')].map(n=>({cls:n.getAttribute('class'),...rect(n)})),texts:[...v.querySelectorAll('text')].map(n=>n.textContent)},table:[...document.querySelectorAll('#branch-rows tr')].map(r=>[...r.querySelectorAll('td')].map(x=>x.textContent))}}''');self.save('charts/'+group+'.json',proof);independent.chart_proof(proof);return proof
 def normal(self):
  p=self.open('initial');a=self.ready(p);ident=a['metrics'];self.exact_graph(a,'initial');self.group('initial-documentary-and-chart',audit=a,chart=self.chart_receipt(p,'initial'),image=self.shot(p,'initial'))
  for name,view in [('inactive_panel','panel'),('casters','casters')]:
   z=self.positive_pair(p,name,view,name);a=self.audit(p);self.exact_graph(a,'initial');self.exact_identity(a,ident);self.group('passive-original-'+name,ray=z,audit=a,image=self.shot(p,'passive-'+name))
  comparison=[]
  for mode in ['source','prior','refined']:
   self.click(p,'button[data-mode="'+mode+'"]');a=self.audit(p);self.exact_graph(a,'initial');self.exact_identity(a,ident);assert not a['writes'];assert a['dom']['caseDisabled']==(mode!='refined');comparison.append(a)
  self.group('exclusive-documentary-comparison',rows=comparison,audit=a,image=self.shot(p,'comparison'))
  self.click(p,'button[data-mode=source]')
  for name,view,cell in [('mount_A','anchors',None),('mount_B','anchors',None),('breadboard','top',[0,0])]:
   z=self.positive_pair(p,name,view,'stationary-'+name,cell=cell);a=self.audit(p);self.exact_graph(a,'initial');self.exact_identity(a,ident);assert a['metrics']['mode']=='source' and not a['writes'];self.group('stationary-source-passive-'+name,ray=z,audit=a,image=self.shot(p,'stationary-'+name))
  self.click(p,'button[data-mode=refined]')
  for label,name,view,t,v,c in [('select-A','mount_A','anchors','select','A',None),('place-A','breadboard','top','place','0,0',[0,0]),('select-B','mount_B','anchors','select','B',None),('place-B','breadboard','top','place','20,15',[20,15])]:
   z=self.native_source_action(p,name,view,t,label,v,c);self.exact_identity(z['audit'],ident);self.group('original-'+label,ray=z,chart=self.chart_receipt(p,label),image=self.shot(p,label))
  before=self.raw(p);start=transport_eval(p,'window.__qa.events.length');p.locator('#field-col').fill('15');p.locator('#field-row').fill('14');self.click(p,'#place-cell');p.wait_for_function('n=>JSON.parse(window.__qa.raw()).journal.length===n',arg=len(json.loads(before)['journal'])+1);a=self.audit(p);self.exact_graph(a);events=transport_eval(p,'n=>window.__qa.events.slice(n)',start);assert json.loads(a['raw'])['journal'][-1]['payload']=='15,14' and any(e['type']=='click' and e['id']=='place-cell' and e['isTrusted'] for e in events);self.group('trusted-index-form',before=before,audit=a,events=events,chart=self.chart_receipt(p,'form'))
  for preset in ['clear','collision','edge']:
   before,a=self.act(p,'button[data-act=preset][data-value="'+preset+'"]','preset');self.exact_graph(a);self.exact_identity(a,ident);assert json.loads(a['raw'])['journal'][-1]['payload']==preset;self.group('nominal-'+preset,before=before,audit=a,chart=self.chart_receipt(p,preset))
  before,a=self.act(p,'button[data-act=reset]','reset');d=self.exact_graph(a);self.exact_identity(a,ident);self.group('nominal-reset',before=before,audit=a,chart=self.chart_receipt(p,'reset'))
  raw=self.download(p,'#export-session','downloads/canonical.json');rep=self.download(p,'#export-report','downloads/diagnostic.json');assert raw.decode()==a['raw'] and json.loads(rep)==d
  self.collect_blobs(p);old=transport_eval(p,'window.__qa.documentId');p.reload(wait_until='domcontentloaded');new=self.ready(p);doc=transport_eval(p,'window.__qa.documentId');assert old!=doc and new['raw'].encode()==raw and not new['writes'];self.exact_graph(new);self.group('dry-export-canonical-reload',audit=new,rawSHA=SHA(raw),reportSHA=SHA(rep),oldDocument=old,newDocument=doc,image=self.shot(p,'reloaded'));self.close(p)
 def math(self):
  for seed in independent.SEEDS:
   p=self.open(seed);a=self.ready(p);d=self.exact_graph(a,seed);assert not a['writes'];self.group('exact-canonical-'+seed,audit=a,chart=self.chart_receipt(p,seed),image=self.shot(p,'exact-'+seed))
   if seed in ['edge','diagonal','touch']:
    report=self.download(p,'#export-report','downloads/'+seed+'-dry-report.json');assert json.loads(report)==d;self.group('exact-dry-report-'+seed,audit=a,reportSHA=SHA(report))
   if seed=='capacity':
    assert p.locator('#import-session').is_enabled() and all(x.is_disabled() for x in p.locator('button[data-act]').all()) and p.locator('#place-cell').is_disabled();self.group('canonical-capacity-refusal',audit=a,before=self.raw(p))
   self.close(p)
 def view_pointer_authority(self,p):
  return transport_eval(p,'''async()=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument');const r={documentId:q.documentId,url:location.href,top:window===window.top,canvasOwner:c.ownerDocument===document&&c.isConnected,writable:a.writable,lease:a.leaseHeld,unknown:a.unknownSaved,raw:q.raw(),writes:q.writes.slice(),last:a.lastInput(),dom:q.dom(),at:performance.now()};r.locks=await navigator.locks.query();return r}''')
 def pointer_context_aba(self):
  for kind in ['view-ABA','same-view-reset','resize-ABA','semantic-crossing','semantic-reverse','actual-touch-cancel','tiny-same-source']:
   p=self.open('initial',size=(1440,1000),touch=kind=='actual-touch-cancel');self.ready(p)
   hit=self.passive_target(p,'breadboard','top','epoch-'+kind,'place','25,20',[25,20]);x,y=hit['x'],hit['y'];detail={}
   if kind in ['semantic-crossing','semantic-reverse']:
    candidate=transport_eval(p,'''()=>{const a=window.dryDeskInspection,c=document.getElementById('instrument'),p=a.targetCell(25,20),q=a.targetCell(26,20),f=Math.fround,cx=(p.x+q.x)/2,cy=(p.y+q.y)/2;const robust=(x,y)=>{const out=[];for(const dy of [-.35,0,.35])for(const dx of [-.35,0,.35]){const X=f(x+dx),Y=f(y+dy),h=a.hit(X,Y);out.push({x:X,y:Y,hit:h,own:document.elementFromPoint(X,Y)===c})}return out};for(const dy of [0,1,-1,2,-2,3,-3])for(const dx of [0,.5,-.5,1,-1]){const x=f(cx+dx-1.5),y=f(cy+dy),X=f(cx+dx+1.5),Y=y,A=robust(x,y),B=robust(X,Y),h=A[4].hit,g=B[4].hit;if(h&&g&&h.sourceNode==='breadboard'&&g.sourceNode==='breadboard'&&h.primitive===g.primitive&&h.action==='place'&&g.action==='place'&&h.value!==g.value&&A.every(v=>v.own&&v.hit?.sourceNode===h.sourceNode&&v.hit?.primitive===h.primitive&&v.hit?.value===h.value)&&B.every(v=>v.own&&v.hit?.sourceNode===g.sourceNode&&v.hit?.primitive===g.primitive&&v.hit?.value===g.value))return{down:[x,y],up:[X,Y],samples:[A,B],a:h,b:g}}return null}''');self.save('pointer-'+kind+'-candidate.json',candidate);assert candidate;detail['candidate']=candidate;x,y=candidate['up'] if kind=='semantic-reverse' else candidate['down'];release=candidate['down'] if kind=='semantic-reverse' else candidate['up']
   elif kind=='tiny-same-source':
    candidate=transport_eval(p,'''({x,y})=>{const a=window.dryDeskInspection,c=document.getElementById('instrument'),h=a.hit(x,y);for(const [dx,dy] of [[.5,0],[-.5,0],[0,.5],[0,-.5],[.75,0],[-.75,0]]){const X=Math.fround(x+dx),Y=Math.fround(y+dy),q=a.hit(X,Y);if(document.elementFromPoint(X,Y)===c&&q?.sourceNode===h.sourceNode&&q.primitive===h.primitive&&q.action===h.action&&q.value===h.value)return{down:[x,y],up:[X,Y],a:h,b:q}}return null}''',{'x':x,'y':y});assert candidate;detail['candidate']=candidate;release=candidate['up']
   prior=self.passive_before(p);detail['authorityBefore']=self.view_pointer_authority(p)
   if kind=='actual-touch-cancel':
    c=self.cdp[p];c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});c.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
   else:
    p.mouse.move(x,y);c=self.cdp[p]
    if kind in ['semantic-crossing','semantic-reverse','tiny-same-source']:c.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'left','buttons':1,'clickCount':1,'pointerType':'mouse'})
    else:p.mouse.down()
    if kind in ['view-ABA','same-view-reset']:
     names=['whole','top'] if kind=='view-ABA' else ['top'];detail['poses']=[]
     for v in names:
      p.locator('button[data-view="'+v+'"]').focus();p.keyboard.press('Enter');p.wait_for_function('(v)=>window.dryDeskInspection.scene()?.view===v',arg=v);transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');detail['poses'].append(transport_eval(p,'async()=>({admitted:await window.__qa.admittedEvidence(),scene:window.dryDeskInspection.scene(),viewport:[innerWidth,innerHeight],rect:document.getElementById("instrument").getBoundingClientRect().toJSON(),raw:window.__qa.raw()})'))
     transport_eval(p,'()=>window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
    elif kind=='resize-ABA':
     detail['poses']=[]
     for w in [1200,1440]:
      p.set_viewport_size({'width':w,'height':1000});transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');detail['poses'].append(transport_eval(p,'async()=>({admitted:await window.__qa.admittedEvidence(),scene:window.dryDeskInspection.scene(),viewport:[innerWidth,innerHeight],rect:document.getElementById("instrument").getBoundingClientRect().toJSON(),raw:window.__qa.raw()})'))
     transport_eval(p,'()=>window.scrollBy(0,document.getElementById("instrument").getBoundingClientRect().top-8)')
    if kind in ['semantic-crossing','semantic-reverse','tiny-same-source']:c.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':release[0],'y':release[1],'button':'left','buttons':0,'clickCount':1,'pointerType':'mouse'})
    else:p.mouse.up()
   after=self.passive_after(p,prior);detail['authorityAfter']=self.view_pointer_authority(p);r={'kind':kind,'target':hit,'before':prior,'after':after,'detail':detail}
   if kind=='tiny-same-source':r['audit']=self.audit(p)
   self.save('pointer-epoch-'+kind+'.json',r);independent.context_pointer(self.out,r);self.group('native-context-'+kind,receipt=r,image=self.shot(p,'pointer-epoch-'+kind));self.close(p)
 def native_capture_authority(self,p,phase,x,y,baseline,prior=None,pointer_id=None):
  # Only passive observation: allow already queued genuine input draw(s) to
  # retire on native RAF, then bracket the actual unpatched native LockManager
  # query itself. No product draw invocation, input, or synthetic event.
  row=transport_eval(p,'''async ({phase,x,y,id})=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument'),n=navigator.locks,query=LockManager.prototype.query;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const snapshot=()=>({raw:q.raw(),writes:q.writes.slice(),draws:q.draws,events:q.events.length,canvasEvents:q.canvasEvents.length,status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent,dom:q.dom()});const before=snapshot(),writable=a.writable,lease=a.leaseHeld,unknown=a.unknownSaved,metrics=a.metrics(),scene=a.scene(),rect=c.getBoundingClientRect().toJSON(),last=a.lastInput(),hit=a.hit(x,y),own=document.elementFromPoint(x,y)===c;const preQuery=snapshot(),preQueryReads=q.reads,locks=await Reflect.apply(query,n,[]),postQuery=snapshot(),postQueryReads=q.reads;return{admitted:await q.admittedEvidence(),phase,x,y,preQueryReads,postQueryReads,documentId:q.documentId,url:location.href,origin:location.origin,top:window===top,canvasConnected:c.isConnected,lockManager:n===navigator.locks,nativeQuery:Function.prototype.toString.call(query),writable,lease,unknown,metrics,scene,rect,last,hit,own,pointerId:id,capture:id===null?null:c.hasPointerCapture(id),before,preQuery,postQuery,locks,at:performance.now()}}''',{'phase':phase,'x':x,'y':y,'id':pointer_id})
  row['page']=self.pageIDs[p];row['document']=self.earlyPages[p]['document'];self.save('pointer-lost-authority-'+phase+'.json',row)
  assert row['top'] and row['canvasConnected'] and row['lockManager'] and '[native code]' in row['nativeQuery'] and row['url']==p.url and row['writable'] and row['lease'] and not row['unknown'] and row['own'] and row['hit']['sourceNode']=='inactive_panel' and row['hit']['source'] and row['hit']['passive'] and not row['hit']['authored'] and row['hit']['action'] is None and row['metrics']==baseline['metrics'] and row['last']==baseline['last'],row
  assert row['before']==row['preQuery']==row['postQuery'] and row['preQueryReads']==row['postQueryReads'] and row['before']['status']==baseline['status'] and row['before']['inspection']==baseline['inspection'] and row['before']['raw']==baseline['raw'] and row['before']['writes']==baseline['writes'] and row['before']['dom']['visibility']=='visible' and not row['before']['dom']['unknown'] and row['before']['dom']['authority']=='Exclusive writer lease' and not row['before']['dom']['exportDisabled'] and not row['before']['dom']['modal'],row
  assert not row['locks']['pending'] and len(row['locks']['held'])==1 and row['locks']['held'][0]['name']==KEY and row['locks']['held'][0]['mode']=='exclusive' and isinstance(row['locks']['held'][0]['clientId'],str) and row['locks']['held'][0]['clientId'],row
  assert row['capture']==(None if pointer_id is None else phase=='established'),row
  if prior:assert row['documentId']==prior['documentId'] and row['page']==prior['page'] and row['document']==prior['document'] and row['url']==prior['url'] and row['origin']==prior['origin'] and row['locks']==prior['locks'] and row['at']>prior['at'],row
  return row
 def activate_native_capture(self,p,name,hit,before,label):
  # hasPointerCapture immediately after down means pending, not established.
  x,y=hit['x'],hit['y'];p.mouse.move(x,y);authority=None
  if label=='pointer-lost-capture':authority={'beforeDown':self.native_capture_authority(p,'before-down',x,y,before)}
  p.mouse.down()
  down=transport_eval(p,'''b=>{const q=window.__qa,c=document.getElementById('instrument'),d=q.canvasEvents.slice(b).filter(v=>v.type==='pointerdown'&&v.trusted).at(-1);return{event:d,pending:d?c.hasPointerCapture(d.id):false}}''',before['canvasEvents']);self.save(label+'-down.json',down);assert down['pending'] and down['event']['trusted'] and down['event']['primary'] and down['event']['own'] and down['event']['buttons']==1 and down['event']['targetCanvas'] and down['event']['currentCanvas'];i=down['event']['id']
  move=transport_eval(p,'''({x,y,name})=>{const a=window.dryDeskInspection,c=document.getElementById('instrument');for(const [dx,dy] of [[.5,0],[-.5,0],[0,.5],[0,-.5],[.75,0],[-.75,0],[0,.75],[0,-.75]]){const X=Math.fround(x+dx),Y=Math.fround(y+dy),h=a.hit(X,Y);if(document.elementFromPoint(X,Y)===c&&h?.sourceNode===name&&h.source&&h.passive&&!h.authored&&h.action===null)return{x:X,y:Y,hit:h,own:true}}return null}''',{'x':x,'y':y,'name':name});self.save(label+'-tiny-move-probe.json',move);assert move and 0<math.dist([x,y],[move['x'],move['y']])<=1
  p.mouse.move(move['x'],move['y']);p.wait_for_function('''([n,id])=>window.__qa.canvasEvents.slice(n).some(v=>v.type==='gotpointercapture'&&v.trusted&&v.id===id)''',arg=[before['canvasEvents'],i])
  activated=transport_eval(p,'''({n,id})=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument'),pair=q.canvasEvents.slice(n),got=pair.find(v=>v.type==='gotpointercapture'&&v.trusted&&v.id===id),move=pair.filter(v=>v.type==='pointermove'&&v.trusted&&v.id===id&&v.buttons===1).at(-1);return{pair,got,move,held:c.hasPointerCapture(id),own:!!move&&document.elementFromPoint(move.x,move.y)===c,hit:move?a.hit(move.x,move.y):null,raw:q.raw(),writes:q.writes.slice(),last:a.lastInput(),status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent}}''',{'n':before['canvasEvents'],'id':i});self.save(label+'-activated.json',activated)
  assert activated['held'] and activated['got']['trusted'] and activated['got']['id']==i and activated['got']['targetCanvas'] and activated['got']['currentCanvas'] and activated['move']['trusted'] and activated['move']['id']==i and activated['move']['buttons']==1 and activated['move']['own'] and activated['move']['targetCanvas'] and activated['move']['currentCanvas'] and activated['own'] and activated['hit']['sourceNode']==name and activated['hit']['source'] and activated['hit']['passive'] and activated['hit']['action'] is None and 0<math.dist([down['event']['x'],down['event']['y']],[activated['move']['x'],activated['move']['y']])<=1,activated
  assert activated['raw']==before['raw'] and activated['writes']==before['writes'] and activated['last']==before['last'] and activated['status']==before['status'] and activated['inspection']==before['inspection'] and not any(v['type'] in ['pointerleave','pointercancel','lostpointercapture','pointerup'] for v in activated['pair'])
  result={'id':i,'down':down,'moveProbe':move,'activated':activated}
  if authority is not None:
   authority['established']=self.native_capture_authority(p,'established',activated['move']['x'],activated['move']['y'],before,authority['beforeDown'],i);result['authority']=authority
  return result
 def active_document_synthetic(self,p):
  # A distinct source target makes later Base capture-loss selection observable.
  name='casters';label='active-document-synthetic';hit=self.passive_target(p,name,'casters',label);before=self.passive_before(p);activated=self.activate_native_capture(p,name,hit,before,label);i=activated['id'];errors=len(self.errors)
  r=transport_eval(p,'''({id,x,y})=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument'),info=()=>({raw:q.raw(),writes:q.writes.slice(),camera:a.scene(),metrics:a.metrics(),last:a.lastInput(),status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent,writable:a.writable,lease:a.leaseHeld,unknown:a.unknownSaved,held:c.hasPointerCapture(id),dom:q.dom()});const before=info(),events=[],rec=e=>events.push({type:e.type,isTrusted:e.isTrusted,id:e.pointerId,buttons:e.buttons,targetDocument:e.target===document,currentDocument:e.currentTarget===document,x:e.clientX,y:e.clientY});for(const type of ['pointermove','pointerup'])document.addEventListener(type,rec,true);try{for(const [type,buttons] of [['pointermove',1],['pointerup',0]])document.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerType:'mouse',pointerId:id,button:0,buttons,clientX:x+20,clientY:y+20}))}finally{for(const type of ['pointermove','pointerup'])document.removeEventListener(type,rec,true)}return{before,after:info(),events}}''',{'id':i,'x':activated['moveProbe']['x'],'y':activated['moveProbe']['y']});self.save(label+'-document-events.json',r)
  assert r['before']==r['after'] and r['before']['held'] and r['before']['writable'] and r['before']['lease'] and not r['before']['unknown'] and len(self.errors)==errors==0 and [e['type'] for e in r['events']]==['pointermove','pointerup'] and [e['buttons'] for e in r['events']]==[1,0] and all(not e['isTrusted'] and e['id']==i and e['targetDocument'] and e['currentDocument'] for e in r['events']),r
  p.mouse.up();after=self.passive_after(p,before);out={'target':hit,'before':before,'after':after,'capture':activated,'documentSynthetic':r,'errorsBefore':errors,'errorsAfter':len(self.errors),'scope':'genuine browser native active pointer; distinct synthetic document-target events intentionally untrusted'}
  self.save(label+'-actual.json',out);pair=[v for v in after['pair'] if v['type'] in ('pointerdown','pointerup')]
  assert [v['type'] for v in pair]==['pointerdown','pointerup'] and all(v['trusted'] and v['primary'] and v['button']==0 and v['targetCanvas'] and v['currentCanvas'] and v['own'] and v['pointerType']=='mouse' and v['id']==i for v in pair) and [v['buttons'] for v in pair]==[1,0] and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=1
  assert after['own'] and after['hit']['sourceNode']==after['last']['sourceNode']==name and after['hit']['action'] is None and after['last']['type']=='inspect' and after['last']['source'] and after['last']['action'] is None and after['status'].startswith('Trusted native pointer · passive surface:') and after['inspection']==after['last']['name'] and after['raw']==before['raw'] and after['writes']==before['writes'] and after['metrics']==before['metrics'] and len(self.errors)==0,out
  out['image']=self.shot(p,label+'-genuine-up');self.save(label+'-actual.json',out);return out
 def pointer(self):
  for kind in ['mouse','touch','pen']:
   p=self.open('edge',touch=kind=='touch');self.ready(p);r=self.positive_pair(p,'inactive_panel','panel','primary-'+kind,kind);self.group('genuine-primary-'+kind,ray=r,image=self.shot(p,'primary-'+kind));self.close(p)
  p=self.open('edge');self.ready(p);hit=self.passive_target(p,'inactive_panel','panel','negative-base');x,y=hit['x'],hit['y']
  for kind in ['right-button','mixed-buttons','drag-out-back','covered-target','synthetic-pair','lost-capture']:
   # Each fixture starts from an actually current view and unchanged raw.
   self.click(p,'button[data-view="panel"]');hit=self.passive_target(p,'inactive_panel','panel','negative-'+kind);x,y=hit['x'],hit['y'];before=self.passive_before(p);extra=None;groupImage=None
   if kind=='right-button':p.mouse.click(x,y,button='right');p.keyboard.press('Escape')
   elif kind=='mixed-buttons':p.mouse.move(x,y);p.mouse.down(button='left');p.mouse.down(button='right');p.mouse.up(button='left');p.mouse.up(button='right');p.keyboard.press('Escape')
   elif kind=='drag-out-back':p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+18,y+15,steps=3);p.mouse.move(x,y,steps=3);p.mouse.up()
   elif kind=='covered-target':
    extra=transport_eval(p,'''({x,y})=>{const e=document.createElement('div');e.id='qa-pointer-cover';Object.assign(e.style,{position:'fixed',left:(x-7)+'px',top:(y-7)+'px',width:'14px',height:'14px',zIndex:'2147483647',background:'transparent'});document.body.append(e);return{own:document.elementFromPoint(x,y)===e}}''',{'x':x,'y':y});assert extra['own'];p.mouse.click(x,y);transport_eval(p,"document.getElementById('qa-pointer-cover').remove()")
   elif kind=='synthetic-pair':
    transport_eval(p,'''({x,y})=>{const c=document.getElementById('instrument');for(const [type,buttons] of [['pointerdown',1],['pointerup',0]])c.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,buttons,isPrimary:true,pointerType:'mouse',pointerId:123,clientX:x,clientY:y}))}''',{'x':x,'y':y})
   elif kind=='lost-capture':
    extra=self.activate_native_capture(p,'inactive_panel',hit,before,'pointer-lost-capture');i=extra['id']
    release=transport_eval(p,'''id=>{const c=document.getElementById('instrument'),wasHeld=c.hasPointerCapture(id);if(!wasHeld)throw Error('Established native pointer capture no longer held');c.releasePointerCapture(id);return{id,wasHeld,heldAfterRelease:c.hasPointerCapture(id)}}''',i);extra.update(release);self.save('pointer-lost-capture-release.json',extra);assert release['wasHeld'] and not release['heldAfterRelease']
    p.mouse.move(x,y);p.wait_for_function('([n,id])=>window.__qa.canvasEvents.slice(n).some(v=>v.type==="lostpointercapture"&&v.trusted&&v.id===id)',arg=[before['canvasEvents'],i])
    lost=transport_eval(p,'''({n,id,x,y})=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument'),pair=q.canvasEvents.slice(n),lost=pair.find(v=>v.type==='lostpointercapture'&&v.trusted&&v.id===id);return{pair,lost,held:c.hasPointerCapture(id),own:document.elementFromPoint(x,y)===c,hit:a.hit(x,y),raw:q.raw(),writes:q.writes.slice(),last:a.lastInput(),status:document.getElementById('event').textContent,inspection:document.getElementById('inspection-name').textContent}}''',{'n':before['canvasEvents'],'id':i,'x':x,'y':y});extra['beforeUp']=lost;self.save('pointer-lost-capture-before-up.json',extra);assert not lost['held'] and lost['lost']['trusted'] and lost['lost']['id']==i and lost['lost']['targetCanvas'] and lost['lost']['currentCanvas'] and lost['own'] and lost['hit']['sourceNode']=='inactive_panel' and lost['hit']['source'] and lost['hit']['passive'] and lost['hit']['action'] is None and lost['raw']==before['raw'] and lost['writes']==before['writes'] and lost['last']==before['last'] and lost['status']==before['status'] and lost['inspection']==before['inspection'] and not any(v['type'] in ['pointercancel','pointerleave','pointerup'] for v in lost['pair'])
    extra['authority']['lostBeforeUp']=self.native_capture_authority(p,'lost-before-up',x,y,before,extra['authority']['established'],i);self.save('pointer-lost-capture-before-up.json',extra)
    p.mouse.up()
   after=self.passive_after(p,before)
   if kind=='lost-capture':extra['authority']['afterUp']=self.native_capture_authority(p,'after-up',x,y,before,extra['authority']['lostBeforeUp'],extra['id'])
   r={'kind':kind,'target':hit,'before':before,'after':after,'extra':extra};self.save('pointer-negative-'+kind+'.json',r)
   assert after['raw']==before['raw'] and after['writes']==before['writes'] and after['last']==before['last'] and after['status']==before['status'] and after['inspection']==before['inspection'],r
   if kind=='synthetic-pair':
    assert all(not e['trusted'] and e['id']==123 for e in after['pair'] if e['type'] in ['pointerdown','pointerup']) and any(e['type']=='pointerup' for e in after['pair']) and not self.errors
    groupImage=self.shot(p,'pointer-negative-'+kind);r['activeDocumentSynthetic']=self.active_document_synthetic(p);self.save('pointer-negative-'+kind+'.json',r)
   elif kind=='covered-target':assert any(e['type']=='pointerup' and e['isTrusted'] and e['id']=='qa-pointer-cover' for e in after['events']) and not any(e['type']=='pointerdown' for e in after['pair'])
   else:
    assert any(e['type']=='pointerdown' and e['trusted'] for e in after['pair']) and any(e['type']=='pointerup' and e['trusted'] for e in after['pair'])
    if kind=='lost-capture':
     seq=[v for v in after['pair'] if v['type'] in ['pointerdown','gotpointercapture','lostpointercapture','pointerup']];assert [v['type'] for v in seq]==['pointerdown','gotpointercapture','lostpointercapture','pointerup'] and all(v['trusted'] and v['id']==extra['id'] and v['targetCanvas'] and v['currentCanvas'] for v in seq) and extra['wasHeld'] and not extra['heldAfterRelease'] and all(v['own'] and v['id']==extra['id'] and math.dist([seq[0]['x'],seq[0]['y']],[v['x'],v['y']])<=1 for v in after['pair'] if v['type']=='pointermove' and v['buttons']==1) and not any(v['type'] in ['pointercancel','pointerleave'] for v in after['pair']),r
    if kind=='drag-out-back':assert any(e['type']=='pointermove' and math.dist([e['x'],e['y']],[x,y])>4 for e in after['pair'])
   self.group('negative-pointer-'+kind,receipt=r,image=groupImage or self.shot(p,'pointer-negative-'+kind))
  self.close(p)
  self.pointer_context_aba()
 def shared(self):
  p=self.open('collision');a=self.ready(p);assert a['scene'] and a['writable'];self.add_peer(p);p.wait_for_function('window.__qa.draws>0')
  before=transport_eval(p,'window.__qa.deferred.length');self.click(p,'#theme');p.wait_for_function('n=>window.__qa.deferred.length>n',arg=before);rows=transport_eval(p,'window.__qa.deferred');healthy=[x for x in rows[before:] if not x['peer'] and x['after']['draws']>x['before']['draws']];assert healthy,rows;h=healthy[-1];assert h['after']['reads']==h['before']['reads']+1 and h['before']['raw']==h['after']['raw'] and h['after']['writes']==h['before']['writes'] and h['after']['dom']['visibility']=='visible';self.group('published-healthy-native-shared-callback',row=h,image=self.shot(p,'shared-healthy'))
  target=self.seeds['records']['edge']['raw'];transport_eval(p,'b=>window.__qa.arm={raw:b}',target);self.click(p,'#theme');p.wait_for_function('window.__qa.deferred.some(x=>x.peer!==null)');row=transport_eval(p,'window.__qa.deferred.find(x=>x.peer!==null)');self.save('shared-peer-raw.json',row);assert row['peer']['distinct'] and row['peer']['after']==target and row['before']['raw']==target and row['after']['raw']==target;assert row['after']['draws']==row['before']['draws'] and row['after']['writes']==row['before']['writes'] and row['after']['reads']==row['before']['reads']+1 and row['after']['storageEvents']==row['before']['storageEvents'];assert row['after']['dom']['visibility']=='hidden' and row['after']['dom']['unknown'] and row['after']['dom']['panelChildren']==row['after']['dom']['networkChildren']==0 and row['after']['dom']['exportDisabled']
  p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==="'+KEY+'")');locks=transport_eval(p,'async()=>navigator.locks.query()');p.locator('#viewport').scroll_into_view_if_needed();passive=transport_eval(p,'''()=>{const q=window.__qa,v=document.getElementById("viewport"),r=v.getBoundingClientRect(),c=getComputedStyle(document.getElementById("scene-unavailable"));return{raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,dom:q.dom(),cover:{background:c.backgroundColor,display:c.display,visibility:c.visibility,opacity:c.opacity},center:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id}}''');path=self.out/'shared-stale-cover.png';p.locator('#viewport').screenshot(path=str(path));im=Image.open(path).convert('RGB');rgb=tuple(map(int,passive['cover']['background'][4:-1].split(', ')));coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height);assert passive['reads']==row['after']['reads'] and passive['writes']==row['after']['writes'] and passive['draws']==row['after']['draws'] and passive['raw']==target and passive['center']=='scene-unavailable' and passive['cover']['visibility']=='visible' and passive['cover']['opacity']=='1' and coverage>=.9;passive['coverage']=coverage;passive['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(im.size)};a=self.audit(p);self.neutral(a);self.group('published-stale-native-shared-callback',row=row,locks=locks,passive=passive,audit=a,image=self.shot(p,'shared-stale'));self.close(p)
 def captured_accessor_fault(self,kind):
  p=self.open('edge');a=self.ready(p);assert a['writable'] and a['lease'] and a['dom']['visibility']=='visible';self.add_peer(p);p.wait_for_function('window.__qa.draws>0');p.locator('#viewport').scroll_into_view_if_needed()
  beforefile=self.out/f'accessor-{kind}-before.png';p.locator('#viewport').screenshot(path=str(beforefile));raw=self.raw(p);target=self.seeds['records']['collision']['raw']
  receipt=transport_eval(p,'''({kind,target,raw,key})=>{const q=window.__qa,peer=document.getElementById('qa-peer').contentWindow;const info=()=>{const view=document.getElementById('viewport'),cover=document.getElementById('scene-unavailable'),c=document.getElementById('instrument'),r=view.getBoundingClientRect(),o=getComputedStyle(cover);return {raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,dom:q.dom(),cover:{background:o.backgroundColor,display:o.display,visibility:o.visibility,opacity:o.opacity},viewport:[r.width,r.height],centerOwner:document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)?.id??null,canvas:c.id,accessorFaultCount:q.accessorFaults.length}};q.captureAccessorEvent=info;window.addEventListener('storage',e=>{const captured=q.storageEvents.at(-1);q.capturedStorageAfter.push({event:captured,after:info(),sameTrusted:e.isTrusted===captured.isTrusted,sameKey:e.key===captured.key})});const nativeFault=q.denyGlobalAccessor(),before=info(),eventStart=q.storageEvents.length;let readback;if(kind==='roundtrip'){peer.localStorage.setItem(key,target);const b=peer.localStorage.getItem(key);peer.localStorage.setItem(key,raw);readback=[b,peer.localStorage.getItem(key)]}else{peer.localStorage.clear();readback=[peer.localStorage.getItem(key)];if(kind==='clear-then-restore'){peer.localStorage.setItem(key,raw);readback.push(peer.localStorage.getItem(key))}}return {documentId:q.documentId,distinct:peer.document!==document&&peer!==window,kind,target,raw,readback,nativeFault,before,eventStart,finalRaw:q.raw(),afterPeer:{reads:q.reads,writes:q.writes.length,events:q.storageEvents.length}}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
  self.save(f'accessor-{kind}-initial.json',receipt);assert receipt['nativeFault']['configured'] and receipt['nativeFault']['probe']['name']=='SecurityError' and receipt['distinct'] and receipt['before']['dom']['visibility']=='visible' and receipt['before']['dom']['panelChildren']>0 and receipt['before']['dom']['networkChildren']>0;assert receipt['afterPeer']=={'reads':receipt['before']['reads'],'writes':receipt['before']['writes'],'events':receipt['eventStart']}
  need=1 if kind=='clear' else 2;p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>=n',arg=need)
  # No product getter after peer mutation. Post-listener runs synchronously in
  # the same real event after the original app handler, before any own getter.
  actual=transport_eval(p,'''async key=>{const q=window.__qa,locks=await navigator.locks.query();return {rows:q.capturedStorageAfter,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,dom:q.dom(),locks,accessorFaults:q.accessorFaults}}''',KEY)
  self.save(f'accessor-{kind}-post-event.json',actual);rows=actual['rows'];assert len(rows)==need and all(x['sameTrusted'] and x['sameKey'] and x['event']['isTrusted'] and x['event']['local'] and not x['event']['session'] for x in rows);assert receipt['finalRaw']==actual['raw']==(None if kind=='clear' else raw)
  expected=[(KEY,raw,target),(KEY,target,raw)] if kind=='roundtrip' else [(None,None,None)]+([(KEY,None,raw)] if kind=='clear-then-restore' else [])
  assert [(x['event']['key'],x['event']['oldValue'],x['event']['newValue']) for x in rows]==expected
  assert receipt['readback']==([target,raw] if kind=='roundtrip' else [None,raw] if kind=='clear-then-restore' else [None]);assert rows[0]['event']['before']['dom']['visibility']=='visible'
  for x in rows:
   b=x['event']['before'];r=x['after'];assert b['raw']==r['raw']==receipt['finalRaw'] and b['reads']==r['reads']==receipt['before']['reads'] and b['writes']==r['writes']==receipt['before']['writes'] and b['draws']==r['draws'] and r['dom']['visibility']=='hidden' and r['dom']['unknown'] and r['dom']['body']=='Unavailable' and r['dom']['panelChildren']==r['dom']['networkChildren']==0 and r['dom']['exportDisabled'] and r['dom']['caseDisabled']  and 'External storage event' in r['dom']['authority'];assert r['cover']['display']!='none' and r['cover']['visibility']=='visible' and r['cover']['opacity']=='1' and r['centerOwner']=='scene-unavailable'
  p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY);actual['releasedBeforeGetter']=transport_eval(p,'async()=>navigator.locks.query()');assert not any(x['name']==KEY for x in actual['releasedBeforeGetter']['held']);assert actual['reads']==receipt['before']['reads'] and len(actual['writes'])==receipt['before']['writes']==0 and not any('/equipment-prototypes/11-06/current/app.mjs' in x['stack'] for x in actual['accessorFaults'])
  afterfile=self.out/f'accessor-{kind}-after.png';p.locator('#viewport').screenshot(path=str(afterfile));images=[{'file':f.name,'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)} for f in [beforefile,afterfile]]
  with Image.open(beforefile) as b,Image.open(afterfile) as c:
   b=b.convert('RGB');c=c.convert('RGB');assert b.size==c.size;bg=rows[-1]['after']['cover']['background'];assert bg.startswith('rgb(');rgb=tuple(map(int,bg[4:-1].split(', ')));xy=[(int(c.width*x/10),int(c.height*y/10)) for x in [1,3,5,7,9] for y in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(b.getpixel(pt)),'after':list(c.getpixel(pt))} for pt in xy];assert all(x['after']==list(rgb) for x in samples) and any(x['before']!=x['after'] for x in samples);coverage=sum(px==rgb for px in c.getdata())/(c.width*c.height);assert coverage>=.9 and images[0]['sha256']!=images[1]['sha256']
  actual['pixelEvidence']={'background':list(rgb),'coverage':coverage,'samples':samples};actual['beforeFirstGetter']=transport_eval(p,'()=>({raw:window.__qa.raw(),reads:window.__qa.reads,writes:window.__qa.writes,dom:window.__qa.dom()})');assert actual['beforeFirstGetter']['reads']==receipt['before']['reads'] and not actual['beforeFirstGetter']['writes'] and actual['beforeFirstGetter']['raw']==receipt['finalRaw'];self.save(f'accessor-{kind}-complete-passive.json',actual)
  a=self.audit(p);self.neutral(a);assert a['raw']==receipt['finalRaw'] and not a['writes']
  self.collect_blobs(p);p.reload(wait_until='domcontentloaded');restored=self.ready(p);reentry=transport_eval(p,'()=>({documentId:window.__qa.documentId,accessorOK:window.localStorage instanceof Storage,raw:window.__qa.raw(),faults:window.__qa.accessorFaults})');assert reentry['documentId']!=receipt['documentId'] and reentry['accessorOK'] and not reentry['faults'] and reentry['raw']==receipt['finalRaw'] and restored['raw']==receipt['finalRaw'] and restored['writable'] and restored['lease'] and restored['dom']['visibility']=='visible' and not restored['writes'];self.group('captured-accessor-denied-'+kind,receipt=receipt,actual=actual,audit=a,reentry=reentry,restored=restored,images=images);self.close(p)
 def authority(self):
  getters={'writable':False,'leaseHeld':False,'unknownSaved':True,'corrupt':False,'canRepair':False,'busy':False,'snapshot':None,'checkpoint':None,'diagnostic':None,'sourceArchiveVerified':None,'scene':None,'metrics':None,'lastInput':None,'target':None,'targetCell':None,'hit':None}
  for drift in ['change','clear','denial']:
   for k,expected in getters.items():
    p=self.open('edge');self.ready(p);self.add_peer(p);target=self.seeds['records']['collision']['raw']
    r=transport_eval(p,'''({drift,k,target})=>{const q=window.__qa,a=window.dryDeskInspection,prior=q.raw(),events=q.storageEvents.length,writes=q.writes.length;let peer=null;if(drift==='change')peer=q.peer(target);if(drift==='clear')peer=q.peer(null);if(drift==='denial')q.denyRead=true;const member=a[k];const first=typeof member==='function'?member('inactive_panel',0):member,after={raw:q.raw(),writes:q.writes.length,storageEvents:q.storageEvents.length,dom:q.dom()};return {first,prior,events,writes,peer,after}}''',{'drift':drift,'k':k,'target':target});self.save('getter-'+drift+'-'+k+'.json',r);assert r['first']==expected and r['writes']==r['after']['writes'] and r['events']==r['after']['storageEvents'];assert r['after']['dom']['visibility']=='hidden' and r['after']['dom']['body']=='Unavailable' and r['after']['dom']['panelChildren']==r['after']['dom']['networkChildren']==0 and r['after']['dom']['exportDisabled'];assert r['after']['raw']==(target if drift=='change' else None if drift=='clear' else r['prior']);a=self.audit(p);self.neutral(a);self.group('first-getter-'+drift+'-'+k,first=r,audit=a);self.close(p)
  for kind in ['roundtrip','clear-key-null','other-area']:
   p=self.open('edge');self.ready(p);self.add_peer(p);raw=self.raw(p);target=self.seeds['records']['collision']['raw']
   r=transport_eval(p,'''({kind,target,raw,key})=>{const q=window.__qa,p=document.getElementById('qa-peer').contentWindow,events=q.storageEvents.length;let readback;if(kind==='roundtrip'){p.localStorage.setItem(key,target);const b=p.localStorage.getItem(key);p.localStorage.setItem(key,raw);readback=[b,p.localStorage.getItem(key)]}else if(kind==='clear-key-null'){p.localStorage.clear();readback=p.localStorage.getItem(key)}else{p.sessionStorage.setItem(key,target);readback=p.sessionStorage.getItem(key)}return {distinct:p.document!==document,events,readback,raw:q.raw(),writes:q.writes.length}}''',{'kind':kind,'target':target,'raw':raw,'key':KEY})
   self.save('captured-'+kind+'.json',r);assert r['distinct'];p.wait_for_function('n=>window.__qa.storageEvents.length>=n',arg=r['events']+(2 if kind=='roundtrip' else 1));a=self.audit(p);events=a['storageEvents'][r['events']:];assert all(x['isTrusted'] for x in events) and len(a['writes'])==r['writes']
   if kind=='roundtrip':assert r['readback']==[target,raw] and a['raw']==raw and [(x['oldValue'],x['newValue']) for x in events[:2]]==[(raw,target),(target,raw)] and all(x['local'] for x in events[:2]);self.neutral(a)
   elif kind=='clear-key-null':assert r['readback'] is None and a['raw'] is None and any(x['key'] is None and x['local'] for x in events);self.neutral(a)
   else:assert r['readback']==target and a['raw']==raw and events[0]['session'] and not events[0]['local'] and a['writable'] and a['lease'] and not a['unknown']
   self.group('captured-'+kind,peer=r,audit=a,image=self.shot(p,'authority-'+kind));self.close(p)
  for kind in ['roundtrip','clear','clear-then-restore']:self.captured_accessor_fault(kind)
  p=self.open('edge',denyStartup=True);a=p.wait_for_function("document.getElementById('authority').textContent.includes('Storage read unavailable during initialization')");a=self.audit(p);self.neutral(a);assert a['raw']==self.seeds['records']['edge']['raw'] and not a['writes'];self.group('denied-startup-no-default',audit=a,image=self.shot(p,'authority-denied-startup'));self.close(p)
  p=self.open('edge');self.ready(p);transport_eval(p,'''()=>document.getElementById('export-session').addEventListener('click',e=>{if(e.isTrusted)window.__qa.denyRead=true},{once:true,capture:true})''');before=self.raw(p);self.click(p,'#export-session');a=self.audit(p);assert a['raw']==before and not a['writes'] and not self.downloads;self.neutral(a);self.group('trusted-export-denied',audit=a,image=self.shot(p,'authority-export'));self.close(p)
  p=self.open('initial');self.ready(p);before=self.raw(p);quota=transport_eval(p,'''()=>{let i=0;for(;i<32;i++){try{localStorage.setItem('qa-fill-'+i,'x'.repeat(262144))}catch(e){if(e.name!=='QuotaExceededError')throw e;break}}if(i===32)throw Error('native storage quota not observed');let lo=0,hi=262144;while(lo<hi){const mid=Math.ceil((lo+hi)/2);try{localStorage.setItem('qa-tail','x'.repeat(mid));lo=mid}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=mid-1}}return {blocks:i,tail:lo,observedNativeQuota:true}}''');self.click(p,'button[data-act=preset][data-value=collision]');p.wait_for_function('!window.dryDeskInspection.writable');a=self.audit(p);assert a['raw']==before and not a['writable'] and a['writes'] and a['writes'][-1]['fault'] is False and a['writes'][-1]['nativeCalls']==1 and a['writes'][-1]['outcome']=='native-threw';self.group('actual-native-growing-quota',quota=quota,audit=a,image=self.shot(p,'authority-native-quota'));self.close(p)
 def choose(self,p,selector,data,name='session.json',buffer_negative=False):
  self.fileInputs+=1;number=self.fileInputs;path=self.out/'native-inputs'/f'{number:02d}-{name}';path.parent.mkdir(exist_ok=True);path.write_bytes(data)
  start=transport_eval(p,'window.__qa.events.length');fstart=transport_eval(p,'window.__qa.fileEvents.length');ostart=transport_eval(p,'window.__qa.fileOwnerEvents.length');before=self.raw(p);modals=transport_eval(p,'window.__qa.modalOpens.length');writes=transport_eval(p,'window.__qa.writes.length')
  with p.expect_file_chooser() as ch:self.click(p,selector)
  if buffer_negative:ch.value.set_files({'name':name,'mimeType':'application/json','buffer':data})
  else:ch.value.set_files(str(path.resolve()))
  p.wait_for_function('n=>window.__qa.events.slice(n).some(e=>e.type==="change"&&e.id==="file-session")',arg=start)
  events=transport_eval(p,'n=>window.__qa.events.slice(n)',start);files=transport_eval(p,'async n=>(await window.__qa.fileEvidence()).slice(n)',fstart);owners=transport_eval(p,'n=>window.__qa.fileOwnerEvents.slice(n)',ostart)
  clicks=[e for e in events if e['type']=='click' and e['id']==selector.removeprefix('#')];changes=[e for e in events if e['type'] in ['input','change'] and e['id']=='file-session']
  receipt={'fixture':str(path.relative_to(self.out)),'mode':'explicit synthetic payload-buffer negative and genuine same chooser recovery' if buffer_negative else 'native local filesystem path chooser','expectedSHA':SHA(data),'expectedBytes':len(data),'files':files,'events':events,'owners':owners,'modalsBefore':modals,'writesBefore':writes};put_raw(receipt,'beforeRaw',before);put_raw(receipt,'afterRaw',self.raw(p));self.save(f'native-inputs/receipt-{number:02d}.json',receipt)
  assert clicks and clicks[-1]['isTrusted'] and [e['type'] for e in changes]==['input','change'] and all(e['isTrusted'] is (not buffer_negative) for e in changes),receipt
  assert len(files)==2 and [e['type'] for e in files]==['input','change'] and all(e['targetOwner'] and e['currentWindow'] and e['ownerDocument'] and e['isTrusted'] is (not buffer_negative) for e in files)
  assert len(owners)==4 and [(v['type'],v['phase']) for v in owners]==[('input','before'),('input','after'),('change','before'),('change','after')] and all(v['trusted'] is (not buffer_negative) and v['targetOwner'] and v['currentOwner'] and v['documentOwner'] and v['connected'] for v in owners)
  if not buffer_negative:assert all(e['sha256']==SHA(data) and e['bytes']==e['size']==len(data) and e['name']==path.name for e in files)
  else:
   # No product read, File access, input clearing, DOM update or consent in
   # real synthetic input/change handler. Genuine same chooser path positive
   # without a second source chooser click proves pending custody survived.
   assert all('sha256' not in e and 'bytes' not in e for e in files)
   for a,b in [(owners[0],owners[1]),(owners[2],owners[3])]:assert all(a[k]==b[k] for k in ['reads','writes','draws','modals','value']) and a['value'] and a['at']<=b['at'],receipt
   start2=transport_eval(p,'window.__qa.events.length');fstart2=transport_eval(p,'window.__qa.fileEvents.length');ostart2=transport_eval(p,'window.__qa.fileOwnerEvents.length')
   ch.value.set_files(str(path.resolve()))
   expect(p.locator('#consent-dialog')).to_be_visible()
   rec=transport_eval(p,'async ([a,b,c])=>{const q=window.__qa;return{events:q.events.slice(a),files:(await q.fileEvidence()).slice(b),owners:q.fileOwnerEvents.slice(c),raw:q.raw(),writes:q.writes.length,modals:q.modalOpens.length}}',[start2,fstart2,ostart2]);self.save(f'native-inputs/same-chooser-recovery-{number:02d}.json',rec)
   assert [e['type'] for e in rec['files']]==['input','change'] and all(e['isTrusted'] and e['targetOwner'] and e['currentWindow'] and e['ownerDocument'] and e['name']==path.name and e['sha256']==SHA(data) and e['bytes']==e['size']==len(data) for e in rec['files'])
   assert not [e for e in rec['events'] if e['type']=='click' and e['id']==selector.removeprefix('#')] and raw_field(rec)==before and rec['writes']==writes and rec['modals']==modals+1 and len(rec['owners'])==4 and all(v['trusted'] and v['targetOwner'] and v['currentOwner'] and v['documentOwner'] for v in rec['owners'])
   self.click(p,'#consent-cancel');receipt['sameChooserRecovery']=rec;receipt['cancelObserved']=transport_eval(p,'()=>({modal:window.__qa.dom().modal,raw:window.__qa.raw(),writes:window.__qa.writes.length,events:window.__qa.events.slice(-6)})');assert not receipt['cancelObserved']['modal'] and receipt['cancelObserved']['writes']==writes and raw_field(receipt['cancelObserved'])==before and any(e['type']=='click' and e['id']=='consent-cancel' and e['isTrusted'] for e in receipt['cancelObserved']['events'])
  assert raw_field(receipt,'afterRaw')==before
  return receipt
 def refused_file(self,p,selector,data,name,buffer=False):
  status=transport_eval(p,'window.__qa.statusEvents.length');file=self.choose(p,selector,data,name,buffer)
  if buffer:
   a=self.audit(p);assert raw_field(a)==raw_field(file,'beforeRaw') and len(a['writes'])==file['writesBefore'] and not a['dom']['modal'];file['modalsAfter']=transport_eval(p,'window.__qa.modalOpens.length');file['writesAfter']=len(a['writes']);return file,a
  p.wait_for_function('n=>window.__qa.statusEvents.slice(n).some(x=>x.text.startsWith("Import refused:"))',arg=status)
  refused=transport_eval(p,'''n=>({start:n,events:window.__qa.statusEvents.slice(n),text:document.getElementById('event').textContent,at:performance.now()})''',status);file['refusalStatus']=refused;self.save(f'native-inputs/refusal-status-{self.fileInputs:02d}.json',refused);assert refused['events'] and refused['events'][-1]['text']==refused['text'] and refused['text'].startswith('Import refused:'),refused
  a=self.audit(p);modal=transport_eval(p,'window.__qa.modalOpens.length');assert raw_field(a)==raw_field(file,'beforeRaw') and len(a['writes'])==file['writesBefore'] and modal==file['modalsBefore'] and not a['dom']['modal'];file['modalsAfter']=modal;file['writesAfter']=len(a['writes']);return file,a
 def consent(self):
  valid=self.seeds['records']['edge']['raw'].encode();units=[65,0,55296,66,56320,13,10]
  for scope in ['valid','damaged']:
   p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');sel='#repair-session' if scope=='damaged' else '#import-session'
   if scope=='damaged':
    p.wait_for_function('window.dryDeskInspection.canRepair');assert transport_eval(p,'window.__qa.units()')==units
    b=self.download(p,'#export-forensic','downloads/damaged-original.utf16le.bin');assert b==b''.join(x.to_bytes(2,'little') for x in units);a=self.audit(p);assert a['corrupt'] and a['repair'] and not a['writable'] and a['dom']['visibility']=='hidden';exact_damaged(self.raw(p),units);exact_damaged(raw_field(a),units);self.group('damaged-exact-utf16-forensic',units=units,sha=SHA(b),audit=a)
   for kind,data,buffer in [('untrusted-buffer',valid,True),('noncanonical-space',b' '+valid,False),('duplicate-schema',valid.replace(b'\"schema\":',b'\"schema\":\"shadow\",\"schema\":',1),False),('utf8-bom',b'\xef\xbb\xbf'+valid,False),('malformed-utf8',valid+b'\xff',False)]:
    f,a=self.refused_file(p,sel,data,scope+'-'+kind+'.json',buffer);
    if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units);exact_damaged(raw_field(a),units)
    self.group(scope+'-refused-'+kind,file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-valid.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-cancel');a=self.audit(p);assert raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore'] and not a['dom']['modal'];
   if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units);exact_damaged(raw_field(a),units)
   self.group(scope+'-native-cancel',file=f,audit=a)
   f=self.choose(p,sel,valid,scope+'-accept.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})');self.click(p,'#consent-accept');p.wait_for_function('v=>window.__qa.raw()===v',arg=valid.decode());a=self.audit(p);assert a['writable'] and a['raw']==valid.decode() and len(a['writes'])==f['writesBefore']+1;
   if scope=='damaged':exact_damaged(raw_field(f,'beforeRaw'),units);exact_damaged(raw_field(f,'afterRaw'),units)
   self.group(scope+'-native-accept-exact',file=f,audit=a,image=self.shot(p,'consent-'+scope+'-accepted'));self.close(p)
  target=self.seeds['records']['collision']['raw']
  for scope in ['valid','damaged']:
   for path in ['notification-cancels','affirmative-capture']:
    p=self.open('initial',units=units if scope=='damaged' else None);self.ready(p,scope=='valid');self.add_peer(p);sel='#repair-session' if scope=='damaged' else '#import-session'
    if scope=='damaged':p.wait_for_function('window.dryDeskInspection.canRepair')
    f=self.choose(p,sel,valid,scope+'-'+path+'.json');expect(p.locator('#consent-dialog')).to_be_visible();f['modalBeforeDecision']=transport_eval(p,'()=>({open:document.getElementById("consent-dialog").open,count:window.__qa.modalOpens.length})')
    if path=='notification-cancels':
     peer=transport_eval(p,'v=>window.__qa.peer(v)',target);assert peer['distinct'] and peer['after']==target and raw_field(peer,'before')==raw_field(f,'beforeRaw')
     if scope=='damaged':exact_damaged(raw_field(peer,'before'),units)
     p.wait_for_function('window.dryDeskInspection.unknownSaved&&!window.dryDeskInspection.writable&&!document.getElementById("consent-dialog").open');a=self.audit(p);assert a['raw']==target and not a['writes'];self.neutral(a);
     if scope=='damaged':
      old=[e for e in a['storageEvents'] if e['isTrusted'] and e['key']==KEY and e['newValue']==target];assert len(old)==1;exact_damaged(raw_field(old[0],'oldValue'),units)
     self.group(scope+'-peer-notification-cancels',file=f,peer=peer,audit=a)
    else:
     transport_eval(p,'''b=>document.getElementById('consent-accept').addEventListener('click',e=>{if(!e.isTrusted)return;const q=window.__qa;q.consentPeer={event:{isTrusted:e.isTrusted,id:e.target.id},before:q.raw(),writes:q.writes.length,modal:q.dom().modal,peer:q.peer(b),after:q.raw(),storageEvents:q.storageEvents.length}},{once:true,capture:true})''',target)
     self.click(p,'#consent-accept');p.wait_for_function('window.dryDeskInspection.unknownSaved&&!window.dryDeskInspection.writable&&!document.getElementById("consent-dialog").open')
     p.wait_for_function('([key,target])=>window.__qa.storageEvents.some(x=>x.isTrusted&&x.key===key&&x.newValue===target)',arg=[KEY,target]);peer=transport_eval(p,'window.__qa.consentPeer');a=self.audit(p);self.save(scope+'-affirmative-peer.json',peer);assert peer['event']['isTrusted'] and peer['modal'] and peer['peer']['distinct'] and peer['after']==target and a['raw']==target and len(a['writes'])==peer['writes']==0 and raw_field(peer,'before')==raw_field(peer['peer'],'before')==raw_field(f,'beforeRaw');self.neutral(a);
     if scope=='damaged':
      exact_damaged(raw_field(peer,'before'),units);exact_damaged(raw_field(peer['peer'],'before'),units);old=[e for e in a['storageEvents'] if e['isTrusted'] and e['key']==KEY and e['newValue']==target];assert len(old)==1;exact_damaged(raw_field(old[0],'oldValue'),units)
     self.group(scope+'-peer-before-native-affirmative',file=f,peer=peer,audit=a)
    self.close(p)
 def lifecycle(self):
  for delayed in [False,True]:
   p=self.open('edge',delayLease=delayed);a=self.ready(p,not delayed);before=self.raw(p)
   if delayed:
    p.wait_for_function('window.__qa.leaseEvents.some(x=>x.kind==="native-offer-before-app")');stage=transport_eval(p,'async()=>({events:window.__qa.leaseEvents,locks:await navigator.locks.query(),writer:window.dryDeskInspection.writable,lease:window.dryDeskInspection.leaseHeld,raw:window.__qa.raw()})');assert stage['events'][0]['name']==KEY and stage['events'][0]['mode']=='exclusive' and any(x['name']==KEY for x in stage['locks']['held']) and not stage['writer'] and not stage['lease'] and stage['raw']==before;self.group('actual-native-lock-offered-delayed',stage=stage)
   else:
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'lifecycle-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));before_sha=SHA(s.read_bytes())
    transport_eval(p,"window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))");a=self.audit(p);t=self.out/'lifecycle-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(t.read_bytes())==before_sha and a['raw']==before and not a['writes'] and a['writable'] and a['lease'] and a['dom']['visibility']=='visible' and any(e['type']=='pagehide' and not e['isTrusted'] for e in a['events']);self.group('synthetic-pagehide-inert',audit=a,images=[{'file':s.name,'sha256':before_sha,'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   # Actual navigation causes trusted native pagehide. Listener installed after
   # product handler records its synchronous withdrawal. Native offered lock
   # may be released by browser document departure, or by the late app callback;
   # observe which events actually occur, not infer a callback ran.
   transport_eval(p,'''()=>window.addEventListener('pagehide',e=>{const q=window.__qa,a=window.dryDeskInspection;const receipt={documentId:q.documentId,trusted:e.isTrusted,target:e.target===window?'window':e.target===document?'document':'other',current:e.currentTarget===window,raw:q.raw(),writes:q.writes,lease:a.leaseHeld,writable:a.writable,unknown:a.unknownSaved,dom:q.dom(),lockEvents:q.leaseEvents};sessionStorage.setItem('qa-pagehide-receipt',JSON.stringify(receipt));q.pagehideObserved=e.isTrusted;if(q.leaseGate)q.leaseGate()},{once:true})''')
   self.collect_blobs(p);sink=self.base+'/qa-lifecycle-sink.html';host=self.host_begin(p,'lifecycle-pagehide-'+str(delayed),'final');nav=p.goto(sink,wait_until='domcontentloaded');navReturn=self.host_navigation_return(nav);self.host_return(host,navReturn)
   receipt=transport_eval(p,"JSON.parse(sessionStorage.getItem('qa-pagehide-receipt'))");self.save('lifecycle-departure-'+str(delayed)+'.json',receipt);assert receipt and receipt['trusted'] and receipt['target'] in ['window','document'] and receipt['current'] and receipt['raw']==before and not receipt['writes'] and not receipt['lease'] and not receipt['writable'] and receipt['unknown'] and receipt['dom']['visibility']=='hidden' and receipt['dom']['panelChildren']==receipt['dom']['networkChildren']==0
   p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY)
   successor=transport_eval(p,'''async key=>{const before=await navigator.locks.query(),raw=localStorage.getItem(key),offer=await navigator.locks.request(key,{ifAvailable:true,mode:'exclusive'},lock=>({name:lock?.name??null,mode:lock?.mode??null}));return {before,raw,offer,after:await navigator.locks.query(),lateAppEvents:JSON.parse(sessionStorage.getItem('qa-late-lease-events')||'null')}}''',KEY);assert successor['raw']==before and successor['offer']=={'name':KEY,'mode':'exclusive'} and not any(x['name']==KEY for x in successor['after']['held'])
   late=successor['lateAppEvents'];classification='not applicable; established writer'
   if delayed:
    assert late and late[0]==receipt['lockEvents'][0] and late[0]['kind']=='native-offer-before-app' and all(x['raw']==before and x['writes']==0 and x['name']==KEY and x['mode']=='exclusive' for x in late)
    if len(late)==1:classification='native offer observed; old app callback delivery not observed; no cancellation claim'
    else:
     assert [x['kind'] for x in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[2]['writable'] and not late[2]['lease'] and late[2]['unknown'];classification='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released'
   else:assert late is None
   self.host_observe(p,host,{'receipt':receipt,'successor':successor});self.save('lifecycle-successor-'+str(delayed)+'.json',{'successor':successor,'classification':classification});self.group('genuine-pagehide-'+('delayed-native-offer' if delayed else 'established-writer'),receipt=receipt,successor=successor,classification=classification,hostNavigation=navReturn)
   self.early_finish(p);self.native_document_receipt(p,'final-sink');p.context.close()
 def early_inert_stages(self,p,stage,initial,target):
  receipts=[];cases=[('synthetic-current',KEY,initial,target,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',KEY,None,target,True,False,True)]
  for name,key,old,new,trust,local,session in cases:
   host=self.host_begin(p,'early-'+stage+'-inert-'+name,'before-peer-'+stage+'-inert');action=transport_eval(p,'''({name,key,old,new:nextValue,initial,target})=>{const q=window.__qa,peer=document.getElementById("qa-peer").contentWindow,info=q.captureAccessorEvent,start=q.capturedStorageAfter.length,nativeStart=q.storageEvents.length,before=info();let oldRead,newRead,dispatch=null;
    if(name==="synthetic-current"){oldRead=q.raw();dispatch=window.dispatchEvent(new StorageEvent("storage",{key,oldValue:old,newValue:nextValue,storageArea:window.localStorage}));newRead=q.raw()}
    else if(name==="trusted-unrelated-local"){oldRead=peer.localStorage.getItem(key);peer.localStorage.setItem(key,nextValue);newRead=peer.localStorage.getItem(key)}
    else{oldRead=peer.sessionStorage.getItem(key);peer.sessionStorage.setItem(key,nextValue);newRead=peer.sessionStorage.getItem(key)}
    return {name,key,old,new:nextValue,oldRead,newRead,dispatch,distinct:peer!==window&&peer.document!==document,sameTop:peer.top===window,documentId:q.documentId,start,nativeStart,before,afterAction:info(),capturedAfterAction:q.capturedStorageAfter.length,nativeAfterAction:q.storageEvents.length}}''',{'name':name,'key':key,'old':old,'new':new,'initial':initial,'target':target})
   self.host_return(host,action);self.save(f'early-{stage}-inert-{name}-action.json',action)
   p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>n',arg=action['start'])
   current=transport_eval(p,'()=>({rows:window.__qa.capturedStorageAfter,events:window.__qa.storageEvents,after:window.__qa.captureAccessorEvent()})')
   self.host_observe(p,host,current);self.save(f'early-{stage}-inert-{name}-observed.json',current)
   assert action['distinct'] and action['sameTop'] and action['name']==name and action['key']==key and action['old']==old and action['new']==new
   assert len(current['rows'])==action['start']+1 and len(current['events'])==action['nativeStart']+1
   row=current['rows'][action['start']];e=row['event'];assert e==current['events'][action['nativeStart']]
   assert row['sameTrusted'] and row['sameKey'] and e['key']==key and e['oldValue']==old and e['newValue']==new and e['isTrusted'] is trust and e['local'] is local and e['session'] is session,(name,row)
   if name=='synthetic-current':
    assert action['dispatch'] is True and action['oldRead']==action['newRead']==initial and action['capturedAfterAction']==action['start']+1 and action['nativeAfterAction']==action['nativeStart']+1
   else:
    assert action['dispatch'] is None and action['oldRead']==old and action['newRead']==new and action['capturedAfterAction']==action['start'] and action['nativeAfterAction']==action['nativeStart']
   for b in [action['before'],action['afterAction'],e['before'],row['after'],current['after']]:
    assert b['raw']==initial and b['reads']==action['before']['reads'] and b['reads']>0 and b['writes']==b['draws']==b['boot']['leaseRequests']==0 and not b['gl'] and b['dom']['visibility']=='hidden' and b['dom']['panelChildren']==b['dom']['networkChildren']==0 and b['dom']['exportDisabled'] and 'during initialization' not in b['dom']['authority']
   receipts.append({'action':action,'observed':current});self.save(f'early-{stage}-inert-stages.json',receipts)
  readback=transport_eval(p,'''key=>{const q=window.__qa,peer=document.getElementById("qa-peer").contentWindow;return {readback:[peer.localStorage.getItem(key),peer.sessionStorage.getItem(key)],afterPeer:q.captureAccessorEvent(),rows:q.capturedStorageAfter}}''',KEY)
  self.save(f'early-{stage}-inert-all-before-assert.json',readback)
  assert readback['readback']==[initial,target] and len(readback['rows'])==3
  return receipts,readback
 def early(self):
  # Actual native peer Storage events while real source/font promise held.
  # No app inspection getter prior to passive receipt.
  for stage in ['source','font-load','font-ready']:
   for kind in ['roundtrip','clear','clear-then-restore','inert']:
    p=self.open('edge',bootStage=stage);self.early_gate(p,stage,kind)
    initial=self.raw(p);target=self.seeds['records']['collision']['raw'];host=None if kind=='inert' else self.host_begin(p,'early-'+stage+'-'+kind,'before-peer-'+stage+'-'+kind);r=transport_eval(p,'''({kind,target,key})=>{const q=window.__qa,peer=document.getElementById('qa-peer').contentWindow,initial=q.raw();const info=()=>({raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws,gl:q.gl!==null,boot:JSON.parse(JSON.stringify(q.boot)),dom:q.dom()});q.captureAccessorEvent=info;window.addEventListener('storage',e=>{const captured=q.storageEvents.at(-1);q.capturedStorageAfter.push({event:captured,after:info(),sameTrusted:e.isTrusted===captured.isTrusted,sameKey:e.key===captured.key})});const before=info(),eventStart=q.storageEvents.length,nativeFault=kind==='inert'?null:q.denyGlobalAccessor();let readback;if(kind==='roundtrip'){peer.localStorage.setItem(key,target);const b=peer.localStorage.getItem(key);peer.localStorage.setItem(key,initial);readback=[b,peer.localStorage.getItem(key)]}else if(kind==='inert'){readback=null}else{peer.localStorage.clear();readback=[peer.localStorage.getItem(key)];if(kind==='clear-then-restore'){peer.localStorage.setItem(key,initial);readback.push(peer.localStorage.getItem(key))}}return{kind,target,initial,distinct:peer.document!==document,nativeFault,before,eventStart,readback,afterPeer:info(),documentId:q.documentId}}''',{'kind':kind,'target':target,'key':KEY})
    if host:self.host_return(host,r)
    self.save(f'early-{stage}-{kind}-peer.json',r)
    assert r['distinct'] and r['initial']==initial and r['before']['reads']>0 and r['before']['writes']==r['before']['draws']==r['before']['boot']['leaseRequests']==0 and not r['before']['gl'] and r['before']['dom']['visibility']=='hidden' and r['before']['dom']['panelChildren']==r['before']['dom']['networkChildren']==0
    if kind=='inert':
     stages,observed=self.early_inert_stages(p,stage,initial,target);r.update(inertStages=stages,readback=observed['readback'],afterPeer=observed['afterPeer']);rows=observed['rows'];expect_count=3;self.save(f'early-{stage}-{kind}-peer.json',r)
    else:
     expect_count=1 if kind=='clear' else 2;p.wait_for_function('n=>window.__qa.capturedStorageAfter.length>=n',arg=expect_count);rows=transport_eval(p,'window.__qa.capturedStorageAfter')
    # Actual native rows retained before assertions, also on failed case.
    if host:self.host_observe(p,host,rows)
    self.save(f'early-{stage}-{kind}-events.json',rows);assert len(rows)==expect_count;final=None if kind=='clear' else initial
    if kind=='inert':
     assert r['readback']==[initial,target] and len(r['inertStages'])==3 and all('during initialization' not in x['after']['dom']['authority'] for x in rows)
    else:
     want=[(KEY,initial,target),(KEY,target,initial)] if kind=='roundtrip' else [(None,None,None)]+([(KEY,None,initial)] if kind=='clear-then-restore' else [])
     assert [(x['event']['key'],x['event']['oldValue'],x['event']['newValue']) for x in rows]==want and all(x['sameTrusted'] and x['sameKey'] and x['event']['isTrusted'] and x['event']['local'] and not x['event']['session'] for x in rows)
     assert r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and r['readback']==([target,initial] if kind=='roundtrip' else [None,initial] if kind=='clear-then-restore' else [None])
    for x in rows:
     b=x['event']['before'];z=x['after'];assert b['reads']==z['reads']==r['before']['reads'] and b['reads']>0 and b['writes']==z['writes']==b['draws']==z['draws']==z['boot']['leaseRequests']==0 and not z['gl'] and b['raw']==z['raw']==final and z['dom']['visibility']=='hidden' and z['dom']['panelChildren']==z['dom']['networkChildren']==0 and z['dom']['exportDisabled']
     if kind!='inert':assert 'during initialization' in z['dom']['authority']
     if stage=='source':source_body_hold(b['boot'],self.base,False);source_body_hold(z['boot'],self.base,False)
    self.save(f'early-{stage}-{kind}-events.json',rows);releaseHost=self.host_begin(p,'early-release-'+stage+'-'+kind,'before-peer-'+stage+'-'+kind);transport_eval(p,'window.__qa.bootGate()');self.host_return(releaseHost,None);p.wait_for_function('window.__qa.boot.returned')
    if stage=='source':p.wait_for_function('window.__qa.boot.sourceBody.returnedSameObject');
    if stage=='source' and kind=='inert':p.wait_for_function('window.__qa.boot.sourceBody.appDigests.length===1&&window.__qa.boot.sourceBody.appDigests[0].hash')
    transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,150))))')
    if kind=='inert':
     a=self.ready(p);assert a['raw']==initial and a['writable'] and a['lease'] and not a['writes'];proof=transport_eval(p,'()=>({boot:window.__qa.boot,raw:window.__qa.raw(),reads:window.__qa.reads,writes:window.__qa.writes,draws:window.__qa.draws,gl:window.__qa.gl!==null,dom:window.__qa.dom()})');assert proof['boot']['leaseRequests']==1 and proof['gl'];
     if stage=='source':source_body_hold(proof['boot'],self.base,True,1)
     self.host_observe(p,releaseHost,proof);self.group('early-'+stage+'-'+kind,peer=r,rows=rows,passive=proof,audit=a,image=self.shot(p,'early-'+stage+'-'+kind));self.close(p);continue
    proof=transport_eval(p,'''async()=>{const q=window.__qa;return {documentId:q.documentId,boot:q.boot,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,dom:q.dom(),locks:await navigator.locks.query(),accessorFaults:q.accessorFaults}}''');self.host_observe(p,releaseHost,proof);self.save(f'early-{stage}-{kind}-passive.json',proof)
    if stage=='source':source_body_hold(proof['boot'],self.base,True,0)
    assert proof['raw']==final and proof['reads']==r['before']['reads'] and proof['draws']==proof['boot']['leaseRequests']==0 and not proof['writes'] and not proof['gl'] and not any(x['name']==KEY for x in proof['locks']['held']) and proof['dom']['visibility']=='hidden' and proof['dom']['panelChildren']==proof['dom']['networkChildren']==0 and 'during initialization' in proof['dom']['authority'] and not any('/equipment-prototypes/11-06/current/app.mjs' in x['stack'] for x in proof['accessorFaults'])
    p.locator('#viewport').scroll_into_view_if_needed();cover=transport_eval(p,'''()=>{const q=window.__qa,r=document.getElementById('viewport').getBoundingClientRect(),s=getComputedStyle(document.getElementById('scene-unavailable'));return{background:s.backgroundColor,opacity:s.opacity,visibility:s.visibility,center:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.id,raw:q.raw(),reads:q.reads,writes:q.writes.length,draws:q.draws}}''');path=self.out/f'early-{stage}-{kind}-cover.png';p.locator('#viewport').screenshot(path=str(path));im=Image.open(path).convert('RGB');rgb=tuple(map(int,cover['background'][4:-1].split(', ')));coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height);assert cover['raw']==final and cover['reads']==r['before']['reads'] and cover['writes']==cover['draws']==0 and cover['opacity']=='1' and cover['visibility']=='visible' and cover['center']=='scene-unavailable' and coverage>=.9;proof['cover']={**cover,'coverage':coverage,'image':{'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(im.size)}};self.save(f'early-{stage}-{kind}-passive.json',proof);a=self.audit(p);self.neutral(a);assert a['raw']==final and not a['writes'];image=self.shot(p,'early-'+stage+'-'+kind);self.collect_blobs(p);self.early_finish(p);reentryHost=self.host_begin(p,'early-reentry-'+stage+'-'+kind,'final');nav=p.reload(wait_until='domcontentloaded');navReturn=self.host_navigation_return(nav);self.host_return(reentryHost,navReturn);fresh=self.ready(p);assert fresh['raw']==final and fresh['writable'] and fresh['lease'] and not fresh['writes'] and fresh['dom']['visibility']=='visible';reentry={'documentId':transport_eval(p,'window.__qa.documentId'),'accessorOK':transport_eval(p,'window.localStorage instanceof Storage'),'audit':fresh};assert reentry['documentId']!=r['documentId'] and reentry['accessorOK'];self.host_observe(p,reentryHost,reentry);self.group('early-'+stage+'-'+kind,peer=r,rows=rows,passive=proof,audit=a,reentry=reentry,hostNavigation=navReturn,image=image);self.close(p)
  # Native departure before session/renderer. Successor real lock; no claim
  # of old app return if unobserved.
  p=self.open('edge',bootStage='source');self.early_gate(p,'source','genuine-pagehide',False);before=self.raw(p)
  transport_eval(p,'''()=>{const q=window.__qa;window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));window.addEventListener("pagehide",e=>{const out={documentId:q.documentId,trusted:e.isTrusted,target:e.target===window?"window":e.target===document?"document":"other",current:e.currentTarget===window,raw:q.raw(),reads:q.reads,writes:q.writes,draws:q.draws,gl:q.gl!==null,boot:q.boot,dom:q.dom(),synthetic:q.events.some(x=>x.type==="pagehide"&&!x.isTrusted)};sessionStorage.setItem("qa-early-pagehide",JSON.stringify(out));if(q.bootGate)q.bootGate()},{once:true})}''');self.collect_blobs(p);sink=self.base+'/qa-lifecycle-sink.html';host=self.host_begin(p,'early-genuine-pagehide','final');nav=p.goto(sink,wait_until='domcontentloaded');navReturn=self.host_navigation_return(nav);self.host_return(host,navReturn)
  receipt=transport_eval(p,'JSON.parse(sessionStorage.getItem("qa-early-pagehide"))');successor=transport_eval(p,'''async key=>{const raw=localStorage.getItem(key),offer=await navigator.locks.request(key,{ifAvailable:true,mode:'exclusive'},lock=>({name:lock?.name??null,mode:lock?.mode??null}));return {raw,offer,after:await navigator.locks.query()}}''',KEY)
  self.host_observe(p,host,{'receipt':receipt,'successor':successor});source_body_hold(receipt['boot'],self.base,False)
  assert receipt['trusted'] and receipt['synthetic'] and receipt['target'] in ['window','document'] and receipt['current'] and receipt['raw']==successor['raw']==before and receipt['reads']>0 and receipt['draws']==receipt['boot']['leaseRequests']==0 and not receipt['writes'] and not receipt['gl'] and receipt['dom']['visibility']=='hidden' and 'Page departed' in receipt['dom']['authority'] and successor['offer']=={'name':KEY,'mode':'exclusive'} and not any(x['name']==KEY for x in successor['after']['held']);self.group('early-genuine-pagehide',receipt=receipt,successor=successor,classification='actual native early departure and successor; old app continuation not observed, no cancellation claim',hostNavigation=navReturn);self.early_finish(p);self.native_document_receipt(p,'final-sink');p.context.close()
 def startup_passive(self,p):
  return transport_eval(p,'async()=>{const q=window.__qa;return{raw:q.raw(),reads:q.reads,readTrace:q.readTrace,writes:q.writes,draws:q.draws,gl:q.gl!==null,dom:q.dom(),boot:q.boot,events:q.storageEvents,locks:await navigator.locks.query(),sources:q.sources,accessorFaults:q.accessorFaults,startupAccessorFault:q.startupAccessorFault??null,leaseEvents:q.leaseEvents,documentId:q.documentId}}')
 def startup(self):
  for kind in ['accessor-denied','raw-read-denied']:
   p=self.open('edge',denyStartup=kind=='raw-read-denied',denyAccessorStartup=kind=='accessor-denied');p.wait_for_function("document.getElementById('authority').textContent.includes('before initialization')||document.getElementById('authority').textContent.includes('Storage read unavailable during initialization')")
   proof=self.startup_passive(p);self.save('startup-'+kind+'-passive.json',proof);assert proof['raw']==self.seeds['records']['edge']['raw'] and not proof['sources'] and proof['reads']==(0 if kind=='accessor-denied' else 1) and proof['boot']['leaseRequests']==proof['draws']==0 and not proof['writes'] and not proof['gl'] and proof['dom']['visibility']=='hidden' and proof['dom']['exportDisabled'] and not any(x['name']==KEY for x in proof['locks']['held'])
   if kind=='accessor-denied':assert proof['startupAccessorFault']['configured'] and proof['startupAccessorFault']['probe']['name']=='SecurityError'
   else:assert len(proof['readTrace'])==1 and proof['readTrace'][0]['fault']
   a=self.audit(p);self.neutral(a);assert a['reads']==proof['reads'];self.group('startup-'+kind,passive=proof,audit=a,image=self.shot(p,'startup-'+kind));self.close(p)
  for stage,kind in [('source','silent-change'),('font-load','silent-change'),('font-ready','silent-change'),('source','read-denied')]:
   p=self.open('edge',bootStage=stage);self.early_gate(p,stage,'startup-'+kind);before=self.startup_passive(p);target=self.seeds['records']['collision']['raw']
   host=self.host_begin(p,'startup-'+stage+'-'+kind,'before-peer-'+stage+'-startup-'+kind);r=transport_eval(p,'''({kind,target})=>{const q=window.__qa,before={raw:q.raw(),events:q.storageEvents.length,reads:q.reads,trace:q.readTrace.length,writes:q.writes.length,draws:q.draws,boot:q.boot};let peer=null;if(kind==='silent-change')peer=q.peer(target);else q.denyRead=true;const afterPeer={raw:q.raw(),events:q.storageEvents.length,reads:q.reads,writes:q.writes.length};q.bootGate();return{kind,before,peer,afterPeer}}''',{'kind':kind,'target':target});self.host_return(host,r);self.save('startup-'+stage+'-'+kind+'-peer.json',r);assert r['before']['events']==r['afterPeer']['events'] and r['before']['reads']==r['afterPeer']['reads'] and r['before']['writes']==r['afterPeer']['writes']==0
   expected=target if kind=='silent-change' else before['raw'];assert r['afterPeer']['raw']==expected and (r['peer'] is None if kind=='read-denied' else r['peer']['distinct'] and r['peer']['before']==before['raw'] and r['peer']['after']==target)
   p.wait_for_function("window.__qa.boot.returned&&document.getElementById('authority').textContent.includes('reload required')")
   if stage=='source':p.wait_for_function('window.__qa.boot.sourceBody.returnedSameObject')
   after=self.startup_passive(p);self.host_observe(p,host,after);self.save('startup-'+stage+'-'+kind+'-after.json',after);trace=after['readTrace'][r['before']['trace']:];assert trace and trace[0]['events']==r['before']['events'] and (trace[0]['raw'] is None and trace[0]['known'] is False if kind=='read-denied' else trace[0]['raw']==expected and trace[0]['known'] is True) and trace[0]['fault']==(kind=='read-denied') and len(trace)==1,(stage,kind,trace,after)
   assert after['raw']==expected and after['reads']==r['before']['reads']+1 and not after['writes'] and after['boot']['leaseRequests']==after['draws']==0 and not after['gl'] and not any(x['name']==KEY for x in after['locks']['held']) and after['dom']['visibility']=='hidden' and after['dom']['panelChildren']==after['dom']['networkChildren']==0 and after['dom']['exportDisabled']
   if stage=='source':source_body_hold(after['boot'],self.base,True,0)
   a=self.audit(p);self.neutral(a);assert a['reads']==after['reads'];self.group('startup-'+stage+'-'+kind,before=before,peer=r,after=after,audit=a,image=self.shot(p,'startup-'+stage+'-'+kind));self.close(p)
  p=self.open('edge',delayLease=True);p.wait_for_function('window.__qa.leaseEvents.some(x=>x.kind==="native-offer-before-app")');self.add_peer(p);peerReady=transport_eval(p,'''key=>{const f=document.querySelector('#qa-peer'),w=f.contentWindow,d=f.contentDocument,q=window.__qa;return{connected:f.isConnected,distinct:w!==window&&d!==document,sameOrigin:w.origin===window.origin,origin:w.origin,ownOrigin:location.origin,url:d.URL,raw:w.localStorage.getItem(key),documentId:q.documentId,offer:q.leaseEvents.slice(),writes:q.writes.slice(),reads:q.reads,at:performance.now()}}''',KEY);self.save('startup-native-lease-peer-ready.json',peerReady);assert peerReady['connected'] and peerReady['distinct'] and peerReady['sameOrigin'] and peerReady['origin']==peerReady['ownOrigin']==self.base and peerReady['url']=='about:blank' and peerReady['raw']==self.seeds['records']['edge']['raw'] and not peerReady['writes'] and len(peerReady['offer'])==1 and peerReady['offer'][0]['kind']=='native-offer-before-app';self.early_finish(p);preReceipt=self.native_named_receipt(p,'before-peer-native-lease');before=self.startup_passive(p);target=self.seeds['records']['collision']['raw'];assert before['gl'] and before['draws']==0 and before['boot']['leaseRequests']==1 and before['dom']['visibility']=='hidden' and before['leaseEvents'][0]['name']==KEY and before['leaseEvents'][0]['mode']=='exclusive'
  host=self.host_begin(p,'startup-deferred-native-lease-drift','before-peer-native-lease');r=transport_eval(p,'''v=>{const q=window.__qa,before={raw:q.raw(),events:q.storageEvents.length,reads:q.reads,trace:q.readTrace.length,writes:q.writes.length};const peer=q.peer(v),afterPeer={raw:q.raw(),events:q.storageEvents.length,reads:q.reads,writes:q.writes.length};q.leaseGate();return{before,peer,afterPeer}}''',target);self.host_return(host,r);self.save('startup-native-lease-peer.json',r);assert r['peer']['distinct'] and r['peer']['after']==target and r['before']['events']==r['afterPeer']['events'] and r['before']['reads']==r['afterPeer']['reads']
  p.wait_for_function("window.__qa.leaseEvents.some(x=>x.kind==='app-callback-returned')");p.wait_for_function('async key=>!(await navigator.locks.query()).held.some(x=>x.name===key)',arg=KEY);after=self.startup_passive(p);self.host_observe(p,host,after);self.save('startup-native-lease-after.json',after);trace=after['readTrace'][r['before']['trace']:];assert trace and trace[0]['events']==r['before']['events'] and trace[0]['raw']==target and not trace[0]['fault'];assert after['raw']==target and not after['writes'] and after['draws']==0 and after['dom']['visibility']=='hidden' and after['dom']['panelChildren']==after['dom']['networkChildren']==0 and not any(x['name']==KEY for x in after['locks']['held']);assert [x['kind'] for x in after['leaseEvents']]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and not after['leaseEvents'][-1]['writable'] and not after['leaseEvents'][-1]['lease'] and after['leaseEvents'][-1]['unknown']
  a=self.audit(p);self.neutral(a);self.group('startup-deferred-native-lease-drift',before=before,peerReady=peerReady,preReceipt=preReceipt,peer=r,after=after,audit=a,image=self.shot(p,'startup-native-lease'));self.close(p)
  p=self.open(None);a=self.ready(p);proof=self.startup_passive(p);assert proof['raw'] is None and not proof['writes'] and a['writable'] and a['lease'] and not a['unknown'] and a['diagnostic']['active']=='B' and a['diagnostic']['report']['revision']==1;self.group('startup-null-healthy-no-write',audit=a,passive=proof,image=self.shot(p,'startup-null'));self.close(p)
 def gl(self):
  for kind in ['healthy','peer-restore','read-denied-restore']:
   p=self.open('edge');a=self.ready(p);ident=a['metrics'];initial=a['raw'];p.wait_for_function('window.__qa.gl!==null');self.add_peer(p)
   if kind=='healthy':
    p.wait_for_function('window.__qa.draws>0');p.locator('#instrument').scroll_into_view_if_needed();s=self.out/'gl-before-synthetic.png';p.locator('#instrument').screenshot(path=str(s));transport_eval(p,'''()=>{const c=document.getElementById('instrument');c.dispatchEvent(new Event('webglcontextlost',{bubbles:true,cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored',{bubbles:true}))}''');a=self.audit(p);t=self.out/'gl-after-synthetic.png';p.locator('#instrument').screenshot(path=str(t));assert SHA(s.read_bytes())==SHA(t.read_bytes()) and a['raw']==initial and not a['writes'] and a['writable'] and a['lease'] and not transport_eval(p,'window.__qa.gl.isContextLost()');self.exact_identity(a,ident);self.group('synthetic-gl-refused',audit=a,images=[{'file':s.name,'sha256':SHA(s.read_bytes()),'size':list(Image.open(s).size)},{'file':t.name,'sha256':SHA(t.read_bytes()),'size':list(Image.open(t).size)}])
   receipt=transport_eval(p,'''()=>{const q=window.__qa;const before={raw:q.raw(),writes:q.writes.length,draws:q.draws};q.lossExt=q.gl.getExtension('WEBGL_lose_context');if(!q.lossExt)throw Error('Actual WebGL lose extension unavailable');q.lossExt.loseContext();return before}''');p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextlost'&&x.isTrusted&&x.nativeLost===true)");p.wait_for_function('window.__qa.gl.isContextLost()');lost=self.audit(p);self.save('gl-'+kind+'-lost.json',lost);assert receipt['raw']==lost['raw']==initial and not lost['writes'] and not lost['writable'] and lost['scene'] is None and lost['metrics'] is None and lost['dom']['visibility']=='hidden' and lost['dom']['panelChildren']==lost['dom']['networkChildren']==0 and lost['checkpoint']=={'phase':'idle','revision':json.loads(initial)['state']['revision']};peer=None
   if kind=='peer-restore':target=self.seeds['records']['collision']['raw'];peer=transport_eval(p,'v=>{const q=window.__qa,r=q.peer(v);r.storageEvents=q.storageEvents.length;q.lossExt.restoreContext();return r}',target);assert peer['distinct'] and peer['after']==target
   elif kind=='read-denied-restore':target=initial;transport_eval(p,'()=>{const q=window.__qa;q.denyRead=true;q.lossExt.restoreContext()}')
   else:target=initial;transport_eval(p,'window.__qa.lossExt.restoreContext()')
   p.wait_for_function("window.__qa.events.some(x=>x.type==='webglcontextrestored'&&x.isTrusted&&x.nativeLost===false)");p.wait_for_function('!window.__qa.gl.isContextLost()')
   if kind=='healthy':p.wait_for_function('window.dryDeskInspection.writable&&window.dryDeskInspection.scene()!==null')
   else:p.wait_for_function('!window.dryDeskInspection.writable')
   end=self.audit(p);self.save('gl-'+kind+'-restored.json',end);assert end['raw']==target and not end['writes']
   if kind=='healthy':self.exact_identity(end,ident);self.exact_graph(end,'edge');assert end['dom']['visibility']=='visible' and end['lease'] and end['writable']
   else:self.neutral(end)
   image=self.shot(p,'gl-'+kind);reentry=None
   if kind!='healthy':
    oldDoc=transport_eval(p,'window.__qa.documentId');self.collect_blobs(p);p.reload(wait_until='domcontentloaded');q=self.ready(p);reentry={'oldDocument':oldDoc,'newDocument':transport_eval(p,'window.__qa.documentId'),'audit':q};assert reentry['newDocument']!=oldDoc and q['writable'] and q['lease'] and q['raw']==target and not q['writes'] and q['dom']['visibility']=='visible'
   afterRestore=None
   if kind=='healthy':
    hit=self.positive_pair(p,'inactive_panel','panel','gl-restored-passive');q=self.audit(p);self.exact_graph(q,'edge');self.exact_identity(q,ident);assert q['raw']==initial and not q['writes'];old,recovered=self.act(p,'button[data-act="preset"][data-value="clear"]','preset');self.exact_graph(recovered);self.exact_identity(recovered,ident);assert old==initial and len(recovered['writes'])==1 and recovered['diagnostic']['report']['status']=='clear' and recovered['diagnostic']['report']['centerDistanceMm']==100
    afterRestore={'ray':hit,'passive':q,'before':old,'abstract':recovered,'image':self.shot(p,'gl-healthy-abstract-change')}
   self.group('native-gl-'+kind,initial=initial,identity=ident,receipt=receipt,lost=lost,end=end,peer=peer,reentry=reentry,afterRestore=afterRestore,image=image);self.close(p)
 def integrity(self):
  for path in ['/equipment/11-06/sciencedesk-sdpm7590.glb','/equipment/11-06/solver.mjs']:
   p=self.open('edge',tamper=path);p.wait_for_function("document.getElementById('authority').textContent.includes('Source digest mismatch')");self.early_finish(p);self.tamperOrigin[-1]['serverReceipt']=self.fixture.finish(self.pageIDs[p],path);self.save('tamper-origin.json',self.tamperOrigin);p.wait_for_function('window.__qa.sources.length===6&&window.__qa.sources.every(x=>x.appDigests.length===1&&x.appDigests[0].hash)');proof=self.startup_passive(p);self.save('integrity-'+path.split('/')[-1]+'-passive.json',proof);a=self.audit(p);self.neutral(a);assert a['raw']==proof['raw']==self.seeds['records']['edge']['raw'] and not a['writes'] and not proof['writes'] and not proof['gl'] and proof['draws']==proof['boot']['leaseRequests']==0 and not any(x['name']==KEY for x in proof['locks']['held']) and not proof['dom']['modal'] and sorted(x['path'] for x in proof['sources'])==sorted(NAMED_PATHS);assert all(x['sha256']==(self.prov['tamper'][path] if x['path']==path else self.prov['routes'][x['path']]['sha256']) for x in proof['sources']);origin=[x for x in self.tamperOrigin if x['page']==self.pageIDs[p] and x['document']==self.earlyPages[p]['document']];assert len(origin)==1 and origin[0]['path']==path;self.group('same-length-digest-refusal-'+path.split('/')[-1],page=self.pageIDs[p],document=self.earlyPages[p]['document'],documentId=proof['documentId'],designatedPath=path,origin=origin[0],passive=proof,audit=a,image=self.shot(p,'integrity-'+path.split('/')[-1]))
   opener=urllib.request.build_opener(urllib.request.ProxyHandler({}));with_url=self.base+'/favicon.ico'
   with opener.open(urllib.request.Request(with_url,headers={'X-BTS-QA-Icon-Probe':'independent-integrity-probe'},method='GET'),timeout=10) as res:data=res.read();receipt={'url':res.url,'status':res.status,'bytes':len(data),'sha256':SHA(data),'cacheControl':res.headers.get('Cache-Control'),'kind':'explicit separate localhost server probe, not browser-auto/page fetch','probeHeader':'independent-integrity-probe'}
   assert receipt['status']==200 and receipt['cacheControl']=='no-store' and len(data)==2630 and SHA(data)=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5';self.group('independent-icon-'+path.split('/')[-1],receipt=receipt);self.close(p)
 def metric_fixture(self,p):
  p.set_viewport_size({'width':2000,'height':1480});return p.add_style_tag(content='main{max-width:none!important;width:1800px!important}.workspace{grid-template-columns:1fr!important}#viewport{width:1600px!important;height:1200px!important;max-width:none!important;border:0!important;margin:0 auto!important;overflow:visible!important}#instrument{width:1600px!important;height:1200px!important;border:0!important;max-width:none!important;position:relative!important;left:0;top:0}')
 def native_source_projection(self,metric):
  self.retain_geometry()
  import gzip
  history=metric['mode']=='prior';path='simulations/crystal-palace/working-models/11-06.glb.gz' if history else 'equipment/11-06/sciencedesk-sdpm7590.glb';b=(self.dist/path).read_bytes();artifact='metric/actual-'+('historical.glb.gz' if history else 'original.glb');(self.out/artifact).write_bytes(b)
  proof=independent.project_source(metric,self.out);self.save('metric/'+metric['image']['file'].split('/')[-1].replace('.png','-exact-source-projection.json'),proof);return proof
 def metric(self,p,mode,view,theme):
  self.click(p,'button[data-mode="'+mode+'"]');self.click(p,'button[data-view="'+view+'"]');p.wait_for_function('([m,v])=>{let s=window.dryDeskInspection.scene();return s?.mode===m&&s?.view===v&&s.drawingBuffer[0]===1600&&s.drawingBuffer[1]===1200}',arg=[mode,view])
  transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  native_before=transport_eval(p,'()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws,instancedStart:window.__qa.instancedDraws.length,mode:window.dryDeskInspection.scene().mode,view:window.dryDeskInspection.scene().view,raw:window.__qa.raw(),eventStart:window.__qa.events.length})')
  self.click(p,'button[data-view="'+view+'"]');p.wait_for_function('([m,v])=>window.dryDeskInspection.scene()?.mode===m&&window.dryDeskInspection.scene()?.view===v',arg=[mode,view])
  transport_eval(p,'''()=>{const c=document.getElementById('instrument');c.style.left='0px';c.style.top='0px';let r=c.getBoundingClientRect();c.style.left=(Math.round(r.left+scrollX)-(r.left+scrollX))+'px';c.style.top=(Math.round(r.top+scrollY)-(r.top+scrollY))+'px';r=c.getBoundingClientRect();scrollTo(0,Math.round(r.top+scrollY)-100)}''');p.wait_for_function('document.getElementById("instrument").getBoundingClientRect().top>=0');transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  metric=transport_eval(p,'''()=>{let c=document.getElementById('instrument'),r=c.getBoundingClientRect(),o=document.querySelector('.operator').getBoundingClientRect(),s=window.dryDeskInspection.scene(),m=window.dryDeskInspection.metrics();let css=getComputedStyle(c);return {rect:[r.left,r.top,r.right,r.bottom],docRect:[r.left+scrollX,r.top+scrollY,r.right+scrollX,r.bottom+scrollY],operator:[o.left,o.top,o.right,o.bottom],viewport:[innerWidth,innerHeight],backing:[c.width,c.height],client:[c.clientWidth,c.clientHeight],computed:[css.width,css.height,css.borderTopWidth],dpr:devicePixelRatio,hits:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+x*r.width,r.top+y*r.height)===c)),scene:s,metrics:m,raw:window.__qa.raw(),theme:document.documentElement.dataset.theme}}''')
  metric['admittedBefore']=transport_eval(p,'()=>window.__qa.admittedEvidence()');l,t,r,b=metric['rect'];ol,ot,orr,ob=metric['operator'];dl,dt,dr,db=metric['docRect'];assert metric['backing']==metric['client']==[1600,1200] and metric['dpr']==1 and metric['computed']==['1600px','1200px','0px'];assert r-l==dr-dl==1600 and b-t==db-dt==1200 and all(x==int(x) for x in metric['docRect']);assert 0<=l<r<=metric['viewport'][0] and 0<=t<b<=metric['viewport'][1] and all(metric['hits']);assert r<=ol or orr<=l or b<=ot or ob<=t;assert metric['theme']==theme
  a=metric['scene'];assert a['drawingBuffer']==[1600,1200] and a['zoom']==1;assert abs((a['right']-a['left'])/(a['top']-a['bottom'])-4/3)<1e-12
  path=self.out/'metric'/f'{theme}-{view}-{mode}.png';path.parent.mkdir(exist_ok=True);p.locator('#instrument').screenshot(path=str(path));assert Image.open(path).size==(1600,1200);metric['image']={'file':str(path.relative_to(self.out)),'sha256':SHA(path.read_bytes()),'size':[1600,1200]};metric['cornersRGBA']=[Image.open(path).convert('RGBA').getpixel(x) for x in [(2,2),(1597,2),(2,1197),(1597,1197)]];metric['mode']=mode;metric['view']=view
  metric['admittedAfter']=transport_eval(p,'()=>window.__qa.admittedEvidence()');M=a['projection'];W=a['worldInverse'];m=metric['metrics'];names={'source':['sourceBox'],'prior':['historyBox'],'refined':['sourceBox']}[mode];boxes=[m[k] for k in names]
  def mul(mat,v):return [sum(mat[i+j*4]*v[j] for j in range(4)) for i in range(4)]
  corners=[mul(M,mul(W,[x,y,z,1])) for box in boxes for x in [box['min'][0],box['max'][0]] for y in [box['min'][1],box['max'][1]] for z in [box['min'][2],box['max'][2]]];n=[[x[i]/x[3] for i in range(3)] for x in corners];metric['boxNdc']={'min':[min(x[i] for x in n) for i in range(3)],'max':[max(x[i] for x in n) for i in range(3)]};metric['wholeBoxClipped']=any(abs(x)>1 for x in metric['boxNdc']['min']+metric['boxNdc']['max'])
  native_after=transport_eval(p,'()=>({draws:window.__qa.draws,flatDraws:window.__qa.flatDraws,instancedDraws:window.__qa.instancedDraws,flatShaders:window.__qa.flatShaders,mode:window.dryDeskInspection.scene().mode,view:window.dryDeskInspection.scene().view,raw:window.__qa.raw(),events:window.__qa.events})');metric['nativeShading']={'before':native_before,'after':native_after,'scope':'actual native GL draws; not renderer invocation count'}
  self.save('metric/'+path.stem+'.json',metric)
  metric['sourceExactProjection']=self.native_source_projection(metric);metric['spatialPixels']=independent.metric_pixels(metric,self.out);self.save('metric/'+path.stem+'.json',metric)
  assert native_after['draws']>native_before['draws'] and native_before['mode']==native_after['mode']==mode and native_before['view']==native_after['view']==view and native_before['raw']==native_after['raw']==metric['raw'] and any(e['type']=='click' and e['isTrusted'] and e['view']==view for e in native_after['events'][native_before['eventStart']:]),'actual native current fixed view draw after genuine same-view click'
  assert native_after['flatDraws']==native_before['flatDraws']==0 and not native_after['instancedDraws'][native_before['instancedStart']:] and not native_after['flatShaders'],'exact original normals; no fabricated instanced or missing-normal geometry'

  return metric
 def match(self,p,view,theme,modes):
  rows=[self.metric(p,m,view,theme) for m in modes];fields=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer'];ref=rows[-1]['scene'];assert all(all(r['scene'][k]==ref[k] for k in fields) and r['raw']==rows[-1]['raw'] for r in rows);self.group('matched-'+theme+'-'+view,rows=rows,pairs=len(rows)-1)
  return rows
 def broad(self):
  p=self.open('initial',size=(2000,1480));self.ready(p);style=self.metric_fixture(p);light=self.match(p,'whole','light',['source','prior','refined'])
  for v in ['front','rear','side','top']:self.match(p,v,'light',['source','prior','refined'])
  style.evaluate('(s)=>s.remove()');self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'");self.metric_fixture(p);dark=self.match(p,'whole','dark',['source','prior','refined']);assert all(a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] and a['raw']==b['raw'] for a,b in zip(light,dark));self.close(p)
 def macros(self):
  p=self.open('initial',size=(2000,1480));self.ready(p);self.metric_fixture(p)
  for v in ['anchors','recess','panel','casters']:
   rows=self.match(p,v,'light',['source','refined']);row=rows[-1]
   transport_eval(p,'''v=>document.querySelector('button[data-view="'+v+'"]').focus({preventScroll:true})''',v);p.keyboard.press('Enter');transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
   proof=transport_eval(p,'''()=>{const c=document.getElementById('instrument'),a=window.dryDeskInspection;return {raw:window.__qa.raw(),writes:window.__qa.writes,scene:a.scene(),events:window.__qa.events,labels:[...document.querySelectorAll('.source-badge')].map(n=>{const r=n.getBoundingClientRect(),cr=c.getBoundingClientRect(),x=cr.left+(+n.dataset.anchorX),y=cr.top+(+n.dataset.anchorY),range=document.createRange();range.selectNodeContents(n);return {name:n.dataset.sourceNode,text:n.textContent,rect:[r.left,r.top,r.right,r.bottom],height:r.height,font:getComputedStyle(n).fontFamily,fontSize:getComputedStyle(n).fontSize,range:[...range.getClientRects()].map(q=>[q.left,q.top,q.right,q.bottom]),anchor:[x,y],hit:a.hit(x,y),own:document.elementFromPoint(x,y)===c,pointerEvents:getComputedStyle(n).pointerEvents}}),canvas:c.getBoundingClientRect().toJSON()}}''');assert all(proof['scene'][k]==row['scene'][k] for k in ['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']) and proof['raw']==row['raw'];proof['metric']=row;proof['admittedBefore']=transport_eval(p,'()=>window.__qa.admittedEvidence()');proof['visualBefore']=transport_eval(p,'''()=>[...document.querySelectorAll('.source-badge')].map(n=>window.__qa.visualEvidence('.source-badge[data-source-node='+n.dataset.sourceNode+']'))''');proof['image']=self.shot(p,'labels-'+v);proof['visualAfter']=transport_eval(p,'''()=>[...document.querySelectorAll('.source-badge')].map(n=>window.__qa.visualEvidence('.source-badge[data-source-node='+n.dataset.sourceNode+']'))''');proof['admittedAfter']=transport_eval(p,'()=>window.__qa.admittedEvidence()');self.save('metric/labels-'+v+'.json',proof);independent.label_proof(v,proof,self.out);self.group('native-labels-'+v,proof=proof)
  self.close(p)
 def lattice(self):
  p=self.open('initial',size=(2000,1480));self.ready(p);self.metric_fixture(p);row=self.metric(p,'refined','top','light')
  # Deliberate read-only exhaustive geometry inspection, separate from any
  # native source gesture. The product's actual read-only ray API and canvas
  # ownership is observed for every exact 1080 original nominal cell centers.
  proof=transport_eval(p,'''()=>{const q=window.__qa,a=window.dryDeskInspection,c=document.getElementById('instrument'),r=c.getBoundingClientRect(),scene=a.scene(),b={raw:q.raw(),writes:q.writes.length,reads:q.reads,draws:q.draws},cells=[];for(let row=0;row<30;row++)for(let col=0;col<36;col++){const p=a.targetCell(col,row),h=a.hit(p.x,p.y),roots=q.admittedLast.roots,mesh=roots.find(z=>z.name==='Exact original documentary desk').meshes.find(z=>z.nodeIndex===h?.nodeIndex&&z.primitive===h?.primitive);cells.push({col,row,x:p.x,y:p.y,ndc:p.ndc,own:document.elementFromPoint(p.x,p.y)===c,hit:h,meshUUID:mesh?.uuid??null,admitted:q.admittedLast.id})}return {before:b,after:{raw:q.raw(),writes:q.writes.length,reads:q.reads,draws:q.draws},rect:[r.left,r.top,r.right,r.bottom],scene,cells}}''');proof['image']=row['image'];proof['admittedBefore']=row['admittedAfter'];proof['admittedAfter']=transport_eval(p,'()=>window.__qa.admittedEvidence()');proof['metric']=row;self.save('lattice-1080-actual-nearest.json',proof);independent.lattice_proof(proof,self.out);self.group('actual-source-recess-centers-and-occluders',metric=row,proof=proof);self.close(p)
 def narrow(self):
  for seed in ['initial','collision','edge','diagonal','touch']:
   p=self.open(seed,size=(1440,900));a=self.ready(p);before=a['raw'];d=self.exact_graph(a,seed)
   for theme in ['light','dark']:
    if theme=='dark':self.click(p,'#theme');p.wait_for_function("document.documentElement.dataset.theme==='dark'")
    for w,h in [(390,844),(430,932),(1000,844),(1440,900)]:
     p.set_viewport_size({'width':w,'height':h});transport_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
     chart=self.chart_receipt(p,f'{seed}-{theme}-{w}')
     q=transport_eval(p,'''()=>{const root=document.documentElement,a=window.dryDeskInspection,box=n=>{const r=n.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},range=n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].map(x=>[x.left,x.top,x.right,x.bottom])};let charts={};for(const id of ['panel-plot','network-plot']){const s=document.getElementById(id);charts[id]={rect:box(s),presentation:s.dataset.presentation,viewBox:s.getAttribute('viewBox'),data:{...s.dataset},texts:[...s.querySelectorAll('text')].map(t=>{const r=t.getBoundingClientRect();return{text:t.textContent,rect:box(t),height:r.height,width:r.width,font:getComputedStyle(t).fontSize,family:getComputedStyle(t).fontFamily}})}}const footers=['scope-footer','rights-footer'].map(id=>{const n=document.getElementById(id),cs=getComputedStyle(n),r=box(n);const chars=[],walk=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const t=walk.currentNode;let i=0;for(const ch of t.data){if(/\\S/u.test(ch)){const z=document.createRange();z.setStart(t,i);z.setEnd(t,i+ch.length);chars.push({ch,rects:[...z.getClientRects()].map(x=>[x.left,x.top,x.right,x.bottom])})}i+=ch.length}}return{id,text:n.textContent,rect:r,range:range(n),chars,fontSize:cs.fontSize,fontFamily:cs.fontFamily,client:n.clientWidth,scroll:n.scrollWidth,visibility:cs.visibility,overflowX:cs.overflowX}});return{root:[root.scrollWidth,root.clientWidth],body:document.body.scrollWidth,scrollX,viewport:[innerWidth,innerHeight],theme:root.dataset.theme,charts,footers,raw:window.__qa.raw(),state:a.diagnostic(),table:[...document.querySelectorAll('#branch-rows tr')].map(r=>[...r.querySelectorAll('td')].map(x=>x.textContent)),writes:window.__qa.writes.length}}''')
     for id,c in q['charts'].items():
      loc=p.locator('#'+id);loc.scroll_into_view_if_needed()
      current=transport_eval(p,'id=>window.__qa.visualEvidence(String.fromCharCode(35)+id)',id);c['alignment']=None
      if independent.only_one_pixel_bottom_spill(current):
       # Only the measured sole chart bottom spill can justify the exact
       # genuine native 1 CSS pixel pre-capture scroll. Original screenshot
       # and strict complete current viewport/ancestor/glyph gate unchanged.
       snap="id=>{const q=window.__qa;return{visual:q.visualEvidence(String.fromCharCode(35)+id),raw:q.raw(),writes:q.writes.length,dom:q.dom(),nativeLost:q.gl?.isContextLost()??null,at:performance.now()}}"
       pre=transport_eval(p,snap,id);assert independent.only_one_pixel_bottom_spill(pre['visual']);self.save(f'chart-{seed}-{theme}-{w}-{id}-alignment-before.json',pre)
       action=transport_eval(p,SCROLL_ALIGNMENT_NATIVE_JS)
       post=transport_eval(p,snap,id);c['alignment']={'before':pre,'action':action,'after':post};self.save(f'chart-{seed}-{theme}-{w}-{id}-alignment-actual.json',c['alignment']);independent.verify_locator_alignment(c['alignment'],post['visual'],q['raw']);current=post['visual']
      c['visualBefore']=current
      path=self.out/f'chart-{seed}-{theme}-{w}-{id}.png';loc.screenshot(path=str(path));c['visualAfter']=transport_eval(p,'id=>window.__qa.visualEvidence(String.fromCharCode(35)+id)',id);c['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(Image.open(path).size)}
     for f in q['footers']:
      loc=p.locator('#'+f['id']);loc.scroll_into_view_if_needed();f['visualBefore']=transport_eval(p,'id=>window.__qa.visualEvidence(String.fromCharCode(35)+id)',f['id'])
      path=self.out/f'footer-{seed}-{theme}-{w}-{f["id"]}.png';loc.screenshot(path=str(path));f['visualAfter']=transport_eval(p,'id=>window.__qa.visualEvidence(String.fromCharCode(35)+id)',f['id']);f['image']={'file':path.name,'sha256':SHA(path.read_bytes()),'size':list(Image.open(path).size)}
     q['viewportImage']=self.shot(p,f'viewport-{seed}-{theme}-{w}');q['fixture']=seed;q['chartProof']=chart;self.save(f'narrow-{seed}-{theme}-{w}.json',q);assert q['raw']==before and q['state']==d;independent.narrow_proof(q,w,h,theme,self.seeds['records'],self.out);self.group(f'{seed}-charts-{theme}-{w}',metric=q)
   self.close(p)

# Exact prospective native ScrollResult witness; the old V8 actual return kind
# was not retained. No additional native scroll, application read, draw, or
# fallback. Preserve the original two RAF settlement concurrently with the
# genuine same-realm original native Promise's captured intrinsic continuation.
SCROLL_ALIGNMENT_NATIVE_JS = """async()=>{
 const q=window.__qa,from=[scrollX,scrollY],requested=[scrollX,scrollY+1],native=window.scrollTo,NativePromise=window.Promise,then=NativePromise.prototype.then,proto=NativePromise.prototype,nativeFunction=Function.prototype.toString.call(native),intrinsicThen=Function.prototype.toString.call(then),events=[],watch=e=>events.push({isTrusted:e.isTrusted,targetDocument:e.target===document,targetWindow:e.target===window,currentWindow:e.currentTarget===window,documentId:q.documentId,scroll:[scrollX,scrollY],at:performance.now()});
 window.addEventListener('scroll',watch,true);
 try{
  const issuedAt=performance.now(),result=Reflect.apply(native,window,[{left:requested[0],top:requested[1],behavior:'instant'}]),returnedAt=performance.now();
  const observation={type:typeof result,sameRealmPrototype:result!==null&&typeof result==='object'&&Object.getPrototypeOf(result)===proto,instanceOf:result instanceof NativePromise,intrinsicThen,brandAccepted:false,outcome:'unsupported',fulfilledAt:null,fulfilled:null};
  const frames=new NativePromise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const settlement=new NativePromise(done=>{
   if(!observation.sameRealmPrototype||!observation.instanceOf){done();return}
   try{
    Reflect.apply(then,result,[value=>{
     observation.outcome='fulfilled';observation.fulfilledAt=performance.now();
     try{
      const type=typeof value,object=value!==null&&type==='object',keys=object?Reflect.ownKeys(value):[],plain=object&&Object.getPrototypeOf(value)===Object.prototype,desc=object?Object.getOwnPropertyDescriptor(value,'interrupted'):undefined,data=!!desc&&Object.hasOwn(desc,'value'),v=data?desc.value:undefined;
      observation.fulfilled={type,plain,keys:keys.map(k=>typeof k==='string'?k:null),data,valueType:typeof v,value:typeof v==='boolean'?v:null,writable:data?desc.writable:null,enumerable:data?desc.enumerable:null,configurable:data?desc.configurable:null};
     }catch(error){observation.outcome='invalid-fulfillment'}finally{done()}
    },()=>{observation.outcome='rejected';done()}]);
    observation.brandAccepted=true;
   }catch(error){observation.outcome='brand-rejected';done()}
  });
  await frames;await settlement;
  return{documentId:q.documentId,url:location.href,top:window===top,from,requested,to:[scrollX,scrollY],nativeFunction,returnObservation:observation,issuedAt,returnedAt,settledAt:performance.now(),events};
 }finally{window.removeEventListener('scroll',watch,true)}
}"""

def source_body_hold(boot,base,released,appExpected=0):
 r=boot['sourceBody'];x=r['response']
 assert r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['bodyUsedAfter'] is True and r['nativeArrayBuffer'] is True and r['bytes']==MODULE_BYTES and r['sha256']==MODULE_SHA and r['originalResultHeld'] is True
 assert x['url']==base+MODULE_PATH and x['status']==200 and x['type']=='basic' and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and x['redirected'] is False and x['contentType']=='text/javascript; charset=utf-8' and x['contentLength']==str(MODULE_BYTES) and x['contentEncoding'] is None and x['cacheControl']=='no-store'
 assert x['fetchResolvedAt']<=r['bodyCalledAt']<=r['nativeResolvedAt']<=r['qaDigestAt']<=boot['events'][0]['at']
 if released:
  assert boot['released'] and boot['returned'] and r['returnedSameObject'] is True and len(r['appDigests'])==appExpected and boot['events'][0]['at']<=boot['events'][1]['at']<=boot['events'][2]['at']<=r['returnedAt']
  if appExpected:
   a=r['appDigests'][0];assert a['sameBuffer'] and a['algorithm']=='SHA-256' and a['released'] and a['returned'] and a['delivered'] and a['hash']==MODULE_SHA and r['returnedAt']<=a['at']<=a['resolvedAt']
 else:assert not boot['released'] and not boot['returned'] and r['returnedSameObject'] is False and not r['appDigests'] and 'returnedAt' not in r

def verify_pw_frame(r,es):
 assert r['mainFrame'] and r['fromServiceWorker'] is False and r['responseURL']==r['url'] and r['documentURL'] and r['frameId'] and len(es)==4
 keys=['frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest','mainNavigation']
 assert all(all(e[k]==r[k] for k in keys) and e['frameAtEvent']['id']==r['frameId'] and e['frameAtEvent']['sameRequestFrame'] and e['frameAtEvent']['mainFrame'] and e['frameAtEvent']['name']==r['frameName'] for e in es)
 assert es[0]['frameAtEvent']['url']==r['frameURLAtRequest'] and es[1]['responseURL']==r['url'] and es[1]['fromServiceWorker'] is False and es[2]['frameAtEvent']['url']==es[3]['frameAtEvent']['url']==r['documentURL']
 if r['navigationRequest']:assert r['mainNavigation'] and r['url']==r['documentURL'] and all(e['frameAtEvent']['url'] in [r['previousDocumentURL'],r['documentURL']] for e in es[:2])
 else:assert not r['mainNavigation'] and all(e['frameAtEvent']['url']==r['documentURL'] for e in es)
def verify_document_roster(base,raw,network,receipts,pw,events):
 assert all(absolute_clock(e['at']) for e in events) and all(type(x['sequence']) is int for x in raw) and [x['sequence'] for x in raw]==list(range(1,len(raw)+1)) and all(absolute_clock(x['observedAt']) for x in raw) and all(a['observedAt']<=b['observedAt'] for a,b in zip(raw,raw[1:]))
 assert len({(r['page'],r['document'],r['label']) for r in receipts})==len(receipts)
 finals=[r for r in receipts if r['label'] in ['final','final-sink']]
 assert {(r['page'],r['document']) for r in finals}=={(r['page'],r['document']) for r in pw} and len(finals)==len({(r['page'],r['document']) for r in finals})
 by={r['requestId']:r for r in pw}
 for pid in {r['page'] for r in raw}:
  ff=[r for r in finals if r['page']==pid];frames={r['anchor']['frameId'] for r in ff};assert len(frames)==1;data=cdp_replay(raw,base,pid,next(iter(frames)));assert data==network[pid] and {r['document'] for r in ff}==set(data['main'])
  seen=set()
  for r in ff:
   rr=[x for x in data['allRows'].values() if x['document']==r['document']];ids={x['id'] for x in rr};assert ids=={x['requestId'] for x in r['pairs']+r['optionalCDPIcon']+r['localDataPNG']} and not ids&seen;seen|=ids
  assert seen==set(data['allRows']),'unattributed ordinary native CDP request or late unobserved request'
 for r in receipts:
  assert absolute_clock(r['capturedAt']) and r['capturedAt']>=max(raw[r['cdpPrefix']-1]['observedAt'],events[r['pwPrefix']-1]['at']) and all(absolute_clock(x['actualBody']['readCompletedAt']) and x['actualBody']['readCompletedAt']<=r['capturedAt'] for x in r['pairs']+r['optionalCDPIcon'])
  data=cdp_replay(raw[:r['cdpPrefix']],base,r['page'],r['anchor']['frameId']);assert data['main'][r['document']]==r['main'] and r['frameTree']['frameTree']['frame']['id']==r['anchor']['frameId'] and r['frameTree']['frameTree']['frame']['loaderId']==r['anchor']['loaderId'] and r['frameTree']['frameTree']['frame']['url']==r['anchor']['url']
  assert {x['id'] for x in data['allRows'].values() if x['document']==r['document']}=={x['requestId'] for x in r['pairs']+r['optionalCDPIcon']+r['localDataPNG']}
  prefix=events[:r['pwPrefix']];ids=[x['id'] for x in prefix if x['event']=='metadata-read' and (x['page'],x['document'])==(r['page'],r['document'])];assert set(ids)=={i for c in r['typedClasses'] for i in c['playwrightIDs']} and len(ids)==sum(len(c['playwrightIDs']) for c in r['typedClasses'])
  assert all(by[i]['frameId']==r['actualPWFrame'] and by[i]['documentURL']==r['actualPWFrameURL']==r['anchor']['url'] for i in ids)
 return {'documents':len(finals),'receipts':len(receipts),'rawEvents':len(raw),'optionalCDPIcons':sum(len(r['optionalCDPIcon']) for r in finals),'localDataPNG':sum(len(r['localDataPNG']) for r in finals)}
def verify_provenance(base,responses,documents,events,prov,named,case,integrity=False,downloads=(),poisons=()):
 # Every actual request has exactly one native response, finished and body.
 req={};rows={}
 for e in events:req.setdefault(e['id'],[]).append(e)
 for r in responses:
  assert r.get('requestId') not in rows and r.get('requestId') is not None and not any(k in r for k in ['failure','bodyError','headerError']),r;rows[r['requestId']]=r
 assert set(req)==set(rows)
 for k,es in req.items():
  r=rows[k];assert [e['event'] for e in es]==['request','response','finished','metadata-read'],(k,es)
  assert all((e['page'],e['document'],e['url'],e['resourceType'])==(r['page'],r['document'],r['url'],r['resourceType']) for e in es);assert es[0]['method']=='GET' and es[1]['status']==r['status']==200 and all(es[i]['at']<=es[i+1]['at'] for i in range(3))
  assert r.get('bytes') is not None and r.get('sha256') and es[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']}
  verify_pw_frame(r,es)
  if r['url'].startswith(base+'/'):typed_http(base,r,prov,integrity)
  else:assert r['url'].startswith('blob:'+base+'/'),r
 keys=set();objects={};result=[];withheld=[];denied=[];usedDownloads=set()
 finals=[r for r in named if r['label']=='final'];assert len(finals)==len(documents)
 for d in documents:
  key=(d['page'],d['navigation']);assert key not in keys and d['origin']==base;keys.add(key)
  here=[r for r in responses if (r['page'],r['document'])==key];assert all(sum(r['url']==base+p for r in here)==1 for p in prov['mandatory'] if p not in NAMED_PATHS)
  matches=[r for r in finals if (r['page'],r['document'])==key];assert len(matches)==1 and matches[0]['documentId']==d['documentId'];f=matches[0];o=f['observed'];assert d['sources']==o['sources'] and d['boot']==o['boot']
  paths=[r['url'][len(base):] for r in here if r['url'] in [base+p for p in NAMED_PATHS]]
  if not paths:
   assert not d['sources'] and not f['matched'] and (d['startupAccessorFault'] or d['denyRead'] and d['readTrace'] and d['readTrace'][0]['fault']) and o['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden';denied.append(list(key))
  else:
   assert sorted(paths)==sorted(NAMED_PATHS)==f['namedPaths'] and len(f['matched'])==6 and {r['requestId'] for r in f['playwright']}=={r['requestId'] for r in here if r['url'] in [base+p for p in NAMED_PATHS]}
   designated=[t for t in poisons if (t['page'],t['document'])==key]
   assert len(designated)==int(integrity)
   for x in d['sources']:
    want=prov['tamper'][x['path']] if integrity and x['path']==designated[0]['path'] else prov['routes'][x['path']]['sha256'];assert x['sha256']==want
    if integrity:assert d['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden' and not o['dom']['modal'] and o['raw']==d['readTrace'][0]['raw']

    if len(x['appDigests'])!=1:
     assert d['boot']['stage']=='source' and x['path']==MODULE_PATH and x['originalResultHeld'] and not x['appDigests'] and d['boot']['leaseRequests']==0 and o['dom']['visibility']=='hidden' and not o['gl'] and not o['writes'];withheld.append(list(key))
    else:assert x['returnedSameObject'] and x['appDigests'][0]['hash']==x['sha256']
   result.append({'page':key[0],'navigation':key[1],'documentId':d['documentId'],'named':f['namedPaths']})
  independent.verify_document_blobs(base,d,here,o,downloads,usedDownloads,objects)
 for r in responses:
  if r['url'].startswith('blob:'):independent.verify_blob_response(base,r,objects)
  elif r['url']!=base+'/qa-lifecycle-sink.html':assert (r['page'],r['document']) in keys
 assert usedDownloads==set(range(len(downloads)))
 assert len(denied)==({'authority':1,'startup':2}.get(case,0)) and len(withheld)==({'early':4,'startup':2}.get(case,0)) and len(named)-len(finals)==({'early':13,'startup':5}.get(case,0)),('exact expected denied/withheld/prepeer document counts',denied,withheld,len(named),len(finals))
 if integrity:
  assert len(documents)==2 and len(result)==2 and not withheld and not denied and len(poisons)==2 and len({t['page'] for t in poisons})==2 and all(t['document']==1 for t in poisons) and len({(t['page'],t['document']) for t in poisons})==2 and {t['path'] for t in poisons}==set(prov['tamper'])
  for path,sha in prov['tamper'].items():
   t=next(t for t in poisons if t['path']==path);assert sum(r['url']==base+path and r['sha256']==sha and (r['page'],r['document'])==(t['page'],t['document']) for r in responses)==1
 return {'documents':len(documents),'matchedNamedSources':result,'withheldBeforeOriginalDigest':withheld,'deniedBeforeSource':denied,'actualNativeRequests':len(rows),'scope':'strict actual native current document source byte receipts, exact verified original solver Blob execution and separately paired native export Blobs'}
TECH_PATH='/styles/technical-publication.css'
TECH_RAW=(5799,'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79')
TECH_PREFIX=(1234,'9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811')
TECH_SERVED=(7033,'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')
THEME_SHA='8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'
PUBLISHER_SHA='98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b'
def exact_technical_publication(source,dist,out):
 # Independent reproduction of frozen official technical-publication.mjs
 # lines153–162 with precisely locked PostCSS8.5.6. Read the actual dist and
 # retain every raw/expected/served/ledger byte before any browser launches.
 import subprocess
 raw=(source/TECH_PATH[1:]).read_bytes();served=(dist/TECH_PATH[1:]).read_bytes();ledger=(dist/'technical-publication.json').read_bytes();theme=(source/'styles/theme.css').read_bytes();publisher=pathlib.Path('scripts/technical-publication.mjs').read_bytes()
 proof=out/'technical-publisher-proof';proof.mkdir(parents=True,exist_ok=True)
 for n,b in [('raw.css',raw),('served.css',served),('technical-publication.json',ledger),('theme.css',theme)]: (proof/n).write_bytes(b)
 assert SHA(publisher)==PUBLISHER_SHA and SHA(theme)==THEME_SHA
 script=r'''const {readFileSync}=require('node:fs'),postcss=require('postcss');if(require('postcss/package.json').version!=='8.5.6')throw Error('Wrong pinned PostCSS');const raw=readFileSync(process.argv[1]),text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw);if(!Buffer.from(text).equals(raw))throw Error('Nonexact UTF8 theme');const canonical=postcss.parse(text);const aliases=canonical.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString()}).join(String.fromCharCode(10));process.stdout.write(aliases+String.fromCharCode(10));'''
 prefix=subprocess.check_output(['node','-e',script,str((source/'styles/theme.css').resolve())]);(proof/'alias-prefix.css').write_bytes(prefix)
 expected=prefix+raw;(proof/'expected.css').write_bytes(expected)
 def receipt(name,b):return {'file':'technical-publisher-proof/'+name,'bytes':len(b),'sha256':SHA(b)}
 rows={k:receipt(n,b) for k,n,b in [('raw','raw.css',raw),('theme','theme.css',theme),('prefix','alias-prefix.css',prefix),('expected','expected.css',expected),('served','served.css',served),('ledger','technical-publication.json',ledger)]}
 rows.update({'path':TECH_PATH,'postcssVersion':'8.5.6','publisherSHA':SHA(publisher),'scope':'actual standard built served CSS and exact official alias prefix, not native browser request'})
 (proof/'receipt.json').write_text(json.dumps(rows,indent=2)+chr(10))
 # No tolerance or generic transform exception; only one exact CSS path.
 assert (len(raw),SHA(raw))==TECH_RAW and (len(prefix),SHA(prefix))==TECH_PREFIX and (len(expected),SHA(expected))==TECH_SERVED and (len(served),SHA(served))==TECH_SERVED and served==expected
 assert all(b.decode('utf-8','strict').encode('utf-8')==b for b in [raw,prefix,served,theme,ledger])
 j=json.loads(ledger);assert j.get(TECH_PATH)==TECH_SERVED[1]
 return rows

def native_fixture_http_selftest():
 # Actual isolated loopback TCP test only, not Chrome. Exact frozen raw source
 # files are used as test server originals; no published directory mutation.
 import tempfile,functools
 source=pathlib.Path('public');paths=NAMED_PATHS+['/favicon.ico']
 snapshots={x:(source/file_key(x)).read_bytes() for x in paths};prov={'routes':{x:{'bytes':len(b),'sha256':SHA(b)} for x,b in snapshots.items()},'tamper':{x:SHA(bytes([snapshots[x][0]^1])+snapshots[x][1:]) for x in ['/equipment/11-06/sciencedesk-sdpm7590.glb','/equipment/11-06/solver.mjs']}}
 results=[]
 for case in ['integrity','lifecycle','early']:
  with tempfile.TemporaryDirectory() as t:
   out=pathlib.Path(t);sink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case=='early' else b'<p>Independent local QA destination</p>')
   fixture=HTTPFixture(case,source,prov,out,sink);server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(source)));server.qa_fixture=fixture;thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
   def req(path):
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    with opener.open(urllib.request.Request(base+path,method='GET',headers={'Referer':base+ROUTE,'Accept-Encoding':'identity'}),timeout=10) as res:
     b=res.read();assert res.status==200 and res.url==base+path and res.headers['Cache-Control']=='no-store' and res.headers['Content-Type']==MIMES[path][0] and res.headers['Content-Length']==str(len(b));return b
   try:
    if case=='integrity':
     for i,path in enumerate(prov['tamper'],1):
      assert req(path)==snapshots[path];fixture.arm('page-'+str(i),1,path,snapshots[path])
      try:fixture.arm('wrong',1,path,snapshots[path])
      except AssertionError:pass
      else:raise AssertionError('double arm accepted')
      for other in paths:
       if other!=path:assert req(other)==snapshots[other]
      b=req(path);assert b==bytes([snapshots[path][0]^1])+snapshots[path][1:]
      r=fixture.finish('page-'+str(i),path);assert r['written']==len(b) and r['sha256']==SHA(b) and r['finished'] is True
      for other in paths:assert req(other)==snapshots[other]
     assert len(fixture.receipts)==2
    else:
     for _ in range(1 if case=='early' else 2):assert req('/qa-lifecycle-sink.html')==sink
     for other in paths:assert req(other)==snapshots[other]
    assert json.loads((out/'fixture-server-receipts.json').read_text())==fixture.receipts
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    for headers in [{'X-BTS-QA-Icon-Probe':'local-fixture-direct-only'},{'Referer':base+ROUTE,'Sec-Fetch-Dest':'image','Sec-Fetch-Mode':'no-cors','Sec-Fetch-Site':'same-origin','X-BTS-QA-Icon-Probe':'local-fixture-fetch-shaped-only'}]:
     with opener.open(urllib.request.Request(base+'/favicon.ico',method='GET',headers=headers),timeout=10) as resp:assert resp.status==200 and resp.read()==snapshots['/favicon.ico']
    with fixture.lock: assert fixture.iconReceipts and all(r['finished'] and r['written']==r['bytes']==ICON_RAW[0] and r['sha256']==ICON_RAW[1] for r in fixture.iconReceipts);results.append({'case':case,'actualLocalHTTP':True,'streams':fixture.receipts,'iconStreams':fixture.iconReceipts})
   finally:server.shutdown();server.server_close();thread.join(timeout=2)
 assert all((source/file_key(x)).read_bytes()==b for x,b in snapshots.items())
 return results
def http_selftest():
 # Actual loopback TCP response bytes/headers from the same Handler. This is
 # a raw source fixture test only, never native Chrome or standard-dist claim.
 import tempfile,functools
 with tempfile.TemporaryDirectory() as t:
  out=pathlib.Path(t);rows=[]
  for path,(mime,types) in MIMES.items():
   target=out/file_key(path);target.parent.mkdir(parents=True,exist_ok=True)
   body=b'<!doctype html><title>Local QA navigation destination</title>' if path=='/qa-lifecycle-sink.html' else (pathlib.Path('public')/file_key(path)).read_bytes()
   if mime.endswith('charset=utf-8'):assert body.decode('utf-8','strict').encode('utf-8')==body
   target.write_bytes(body)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(out)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start();base=f'http://127.0.0.1:{server.server_port}'
  try:
   for path,(mime,types) in MIMES.items():
    b,r=direct_http(base+path);want=(out/file_key(path)).read_bytes()
    assert b==want and r['url']==r['requestedURL']==base+path and r['status']==200 and r['cacheControl']=='no-store' and r['contentType']==mime and r['contentEncoding'] is None and r['contentLength']==str(len(want)) and r['location'] is None and r['conditional']==dict.fromkeys(CONDITIONAL)
    rows.append({'path':path,'bytes':len(b),'sha256':SHA(b),'contentType':mime,'contentLength':r['contentLength'],'actualLocalHTTP':True})
   raw=exact_orbit_counterpart(base);assert raw['leadingBytes']==[239,187,191] and raw['sha256']==ORBIT_RAW[1]
   print(json.dumps({'actualLoopbackHTTP':rows,'orbitRaw':raw,'nativeFixtureHTTP':native_fixture_http_selftest(),'scope':'actual local raw pinned source HTTP server test, no browser or production dist claim'},indent=2))
  finally:server.shutdown();server.server_close();thread.join(timeout=2)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--case',choices=CASES,required=True);parser.add_argument('--dist',type=pathlib.Path,required=True);parser.add_argument('--seeds',type=pathlib.Path,required=True);parser.add_argument('--out',type=pathlib.Path,required=True);parser.add_argument('--chrome',required=True);parser.add_argument('--revision',required=True);args=parser.parse_args();args.dist=args.dist.resolve();args.out=args.out.resolve();args.out.mkdir(parents=True,exist_ok=True)
 source=pathlib.Path('public');route=ROUTE.strip('/')+'/index.html';rawHTML=(source/route).read_bytes();rawVendor=(source/'vendor/three/three.module.js').read_bytes();html=(args.dist/route).read_bytes();vendor=(args.dist/'vendor/three/three.module.js').read_bytes()
 # Recalculate exact expected publisher transform from pinned official module,
 # using strict UTF-8; no approximate/substring-only acceptance.
 script="""import {readFileSync} from 'node:fs';import {adaptStaticDocument,adaptStaticScript} from './scripts/viewer-publication.mjs';const x=process.argv.slice(1);for(const f of x){const b=readFileSync('public/'+f);const t=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(!Buffer.from(t).equals(b))throw Error('invalid exact UTF8');let r=f.endsWith('.html')?adaptStaticDocument(t,f):adaptStaticScript(t,f);process.stdout.write(JSON.stringify({file:f,code:r.code,bundled:r.bundled})+'\\n')}"""
 import subprocess
 expectRows=[json.loads(v) for v in subprocess.check_output(['node','--input-type=module','-e',script,route,'vendor/three/three.module.js']).decode().splitlines()]
 assert expectRows[0]['code'].encode()==html and expectRows[1]['code'].encode()==vendor and expectRows[1]['bundled']>0
 coverage=json.loads((args.dist/'viewer-theme-coverage.json').read_text());assert any(x['file']==route for x in coverage['changed']) and any(x['file']=='vendor/three/three.module.js' and x['bundled']>0 for x in coverage['changed'])
 files=['favicon.ico','fonts/bodoni/BodoniMT-Compressed.ttf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','scripts/theme.js','scripts/viewer-theme.js','styles/viewer-theme.css','styles/technical-publication.css','styles/theme.css','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','equipment/11-06/sciencedesk-sdpm7590.glb','equipment/11-06/solver.mjs','equipment/11-06/example-layout.json','equipment/11-06/interactions.json','equipment/11-06/reference-plan.json','simulations/crystal-palace/working-models/11-06.glb.gz']+['equipment-prototypes/11-06/current/'+n for n in ['app.mjs','rig.mjs','session.mjs','state.mjs','pointer.mjs','station.css']]
 technical=exact_technical_publication(source,args.dist,args.out)
 prov={'routes':{},'tamper':{},'published':{'htmlBytes':len(html),'htmlSHA':SHA(html),'htmlSourceSHA':SHA(rawHTML),'vendorBytes':len(vendor),'vendorSHA':SHA(vendor),'vendorSourceSHA':SHA(rawVendor),'coverageSHA':SHA((args.dist/'viewer-theme-coverage.json').read_bytes()),'technicalPublicationSHA':SHA((args.dist/'technical-publication.json').read_bytes()),'technicalCSS':technical,'scope':'actual exact standard publisher transform and strict UTF8; not raw public'}}
 for n in files:
  a=(source/n).read_bytes();b=(args.dist/n).read_bytes();assert n in ['vendor/three/three.module.js',TECH_PATH[1:]] or a==b,n
  if n==TECH_PATH[1:]:assert (len(a),SHA(a))==TECH_RAW and (len(b),SHA(b))==TECH_SERVED and technical['served']['sha256']==SHA(b)
  if pathlib.Path(n).suffix in ['.mjs','.js','.css','.json']:assert a.decode('utf-8').encode()==a and b.decode('utf-8').encode()==b
  suffix='?v=3' if n=='scripts/theme.js' else '?viewer-theme=1' if n.endswith('/current/app.mjs') else '';prov['routes']['/'+n+suffix]={'bytes':len(b),'sha256':SHA(b),'sourceSHA':SHA(a),'sourceEqual':a==b}
 prov['routes'][ROUTE]={'bytes':len(html),'sha256':SHA(html),'sourceSHA':SHA(rawHTML),'sourceEqual':False}
 sink=b'<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>';earlySink=b'<!doctype html><title>Local QA navigation destination</title>'
 # Both separately pinned QA-owned static destinations; one exact variant
 # selected by case, neither is product or remote content.
 sink=earlySink if args.case=='early' else sink;prov['routes']['/qa-lifecycle-sink.html']={'bytes':len(sink),'sha256':SHA(sink),'sourceEqual':False}
 for n in ['equipment/11-06/sciencedesk-sdpm7590.glb','equipment/11-06/solver.mjs']:
  a=(source/n).read_bytes();prov['tamper']['/'+n]=SHA(bytes([a[0]^1])+a[1:])
 prov['mandatory']=[ROUTE,'/scripts/theme.js?v=3','/scripts/viewer-theme.js','/styles/viewer-theme.css','/equipment-prototypes/11-06/current/app.mjs?viewer-theme=1','/equipment-prototypes/11-06/current/state.mjs','/equipment-prototypes/11-06/current/session.mjs','/equipment-prototypes/11-06/current/rig.mjs','/equipment-prototypes/11-06/current/pointer.mjs','/equipment-prototypes/11-06/current/station.css','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/equipment/11-06/sciencedesk-sdpm7590.glb',MODULE_PATH,'/equipment/11-06/example-layout.json','/equipment/11-06/interactions.json','/equipment/11-06/reference-plan.json','/simulations/crystal-palace/working-models/11-06.glb.gz']
 assert set(prov['routes'])==set(MIMES)
 for path,r in prov['routes'].items():
  r['contentType'],types=MIMES[path];r['resourceTypes']=list(types)
  if path!='/qa-lifecycle-sink.html' and r['contentType'].endswith('charset=utf-8'):
   raw=(args.dist/file_key(path)).read_bytes();assert raw.decode('utf-8','strict').encode('utf-8')==raw and SHA(raw)==r['sha256']
 (args.out/'provenance.json').write_text(json.dumps(prov,indent=2)+'\n')
 import functools
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(args.dist)));fixture=HTTPFixture(args.case,args.dist,prov,args.out,sink);server.qa_fixture=fixture;threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}';seeds=json.loads(args.seeds.read_text());assert seeds['canonicalSha256']=='78a57323beca6df4f085125bab6a62fadd5eef598fc3802699ae0046a31082e3';start=time.monotonic();q=None;err=None
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);version=browser.version;q=QA(browser,base,args.out,seeds,args.dist,prov,fixture);q.case=args.case
  try:
   getattr(q,args.case)();assert not q.errors and not q.pwFrameFaults,(q.errors,q.pwFrameFaults)
   unexpected=[x for x in q.console if x['type'] in ['error','warning'] and not (args.case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not (args.case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())];assert not unexpected,unexpected
   with fixture.lock: icons=[dict(x) for x in fixture.iconReceipts]
   q.save('host-actions.json',q.hostActions);groups={v['group']:v for v in q.results};q.save('verified-icon-streams.json',independent.verify_icon_streams(base,args.case,icons,q.nativeDocuments,q.cdpNetwork,groups));q.save('verified-host-actions.json',{'count':independent.independent_host_actions(args.out,args.case,groups,q.nativeDocuments,q.nativeNamed,q.cdpEvents,q.netEvents)});q.save('verified-native-document-roster.json',verify_document_roster(base,q.cdpEvents,q.cdpNetwork,q.nativeDocuments,q.responses,q.netEvents));q.save('verified-provenance.json',verify_provenance(base,q.responses,q.blobReceipts,q.netEvents,prov,q.nativeNamed,args.case,args.case=='integrity',q.downloadReceipts,q.tamperOrigin))
  except BaseException as e:
   err=traceback.format_exc();print(err[:6000],file=sys.stderr)  # complete raw exception remains in case-result.json
   for i,c in enumerate(q.contexts):
    try:
     for j,p in enumerate(c.pages):
      try:q.collect_blobs(p)
      except Exception as x:q.save(f'failure-{i}-{j}-blob-collection-error.json',{'error':str(x)})
      try:q.save(f'failure-{i}-{j}-passive.json',transport_eval(p,'()=>({raw:window.__qa?.raw(),dom:window.__qa?.dom(),sources:window.__qa?.sources,readTrace:window.__qa?.readTrace,canvasEvents:window.__qa?.canvasEvents,events:window.__qa?.events,storageEvents:window.__qa?.storageEvents,capturedStorageAfter:window.__qa?.capturedStorageAfter,boot:window.__qa?.boot,rawReads:window.__qa?.reads,draws:window.__qa?.draws,gl:window.__qa?.gl!=null,deferred:window.__qa?.deferred,writes:window.__qa?.writes,blobs:window.__qa?.blobs,rasterStage:window.__qa?.rasterEvidence(),admittedObserverPaths:window.__qa?.admittedObserverPaths??[],admittedFailures:window.__qa?.admittedFailures??[],admittedFrames:window.__qa?.admittedFrames??[]})'));q.shot(p,f'failure-{i}-{j}')
      except Exception:pass
    except Exception:pass
  finally:
   if q.earlyPages:q.save('early-request-lifecycle.json',q.netEvents);q.save('early-request-partial.json',[q.early_snapshot(p) for p in q.earlyPages])
   q.save('host-actions.json',q.hostActions);q.save('native-cdp-network.json',q.cdpNetwork);q.save('native-document-receipts.json',q.nativeDocuments);q.save('native-cdp-body-receipts.json',[{'page':k[0],'requestId':k[1],**v} for k,v in q.cdpBodies.items()]);q.save('pw-frame-faults.json',q.pwFrameFaults);q.save('named-source-native-receipts.json',q.nativeNamed);q.save('tamper-origin.json',q.tamperOrigin);q.save('groups.json',q.results);q.save('responses.json',q.responses);q.save('blob-provenance.json',q.blobReceipts);q.save('console.json',q.console);q.save('page-errors.json',q.errors);q.save('downloads.json',q.downloads);q.save('download-receipts.json',q.downloadReceipts);q.save('case-result.json',{'case':args.case,'revision':args.revision,'pass':err is None,'error':err,'seconds':time.monotonic()-start,'browser':version,'rendererReceipts':q.rendererReceipts,'url':base+ROUTE,'rawSourceOnly':False,'nativePhysical':False,'actualHardware':False,'actualProcess':False,'physicalQuest':False,'groups':[r['group'] for r in q.results]});browser.close();server.shutdown()
 if err:raise SystemExit(1)
if __name__=='__main__':
 if sys.argv[1:]==['--http-selftest']:http_selftest()
 else:main()
