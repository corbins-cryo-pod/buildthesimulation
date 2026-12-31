// QA-only native observations. Original source, renderer and operator callbacks are not replaced.
({key,seed,units=null,bootGate=false,delayLease=false,traceStorage=false,timerSite=null,denyStartup=false,captureGeometry=false})=>{
 if(window!==top||location.origin==='null')return;
 const route='/equipment-prototypes/12-01/current/';
 const local=localStorage,session=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
 const exact=()=>get.call(local,key);
 if(location.pathname===route&&!get.call(session,'qa-v12-seeded')){
  if(units!==null)set.call(local,key,String.fromCharCode(...units));else if(seed!==null)set.call(local,key,seed);else remove.call(local,key);
  set.call(session,'qa-v12-seeded','1');
 }
 const q=window.__v12QA={reads:0,writes:[],readTrace:[],accessorFaults:[],storageEvents:[],storageTail:[],storageAfter:[],tailInstalled:false,events:[],viewportEvents:[],pagehide:[],pagehideTail:[],draws:0,clears:[],context:null,contexts:0,callbacks:[],themeNumber:0,ordinal:0,arm:null,files:[],fileEvents:[],fileTasks:[],deferFile:false,fileGate:null,blobs:[],blobTasks:[],sources:[],legacyFetches:[],sourceTasks:[],bootRelease:null,leases:[],leaseRelease:null,timers:[],timerOverflow:false,denyStartup,peerLeaseRelease:null};
 const codeUnits=s=>Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
 const malformed=s=>typeof s==='string'&&codeUnits(s).some((v,i,a)=>v>=0xd800&&v<=0xdbff?!(a[i+1]>=0xdc00&&a[i+1]<=0xdfff):v>=0xdc00&&v<=0xdfff&&!(a[i-1]>=0xd800&&a[i-1]<=0xdbff));
 const marker=r=>{const actual=codeUnits(r),known=[65,0,55296,66,56320,13,10];if(actual.length!==known.length||!actual.every((v,i)=>v===known[i]))throw Error('Unexpected malformed UTF16 before driver');return {encoding:'UTF16LE-code-units',units:actual}};
 q.safe=function safe(v){if(malformed(v))return marker(v);if(Array.isArray(v))return v.map(safe);if(v&&typeof v==='object'){const out={};for(const [k,x] of Object.entries(v)){if(k==='raw'&&malformed(x)){out.raw=null;out.rawMalformed=marker(x)}else out[k]=safe(x)}return out}return v};
 q.raw=exact;q.units=()=>{const r=exact();return r===null?null:codeUnits(r)};
 const $=id=>document.getElementById('v12-'+id),root=()=>document.getElementById('v12-custody'),rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}};
 const visual=id=>{const c=$(id);if(!c)return null;return{hidden:c.hidden,aria:c.getAttribute('aria-hidden'),ready:c.dataset.ready??null,display:getComputedStyle(c).display,visibility:getComputedStyle(c).visibility,rect:rect(c),bitmap:[c.width,c.height]}};
 q.dom=()=>{
  const r=root(),c=$('model');if(!r||!c)return null;const b=rect(c.parentElement),owner=[];
  for(const y of [.2,.5,.8])for(const x of [.2,.5,.8]){const X=b.x+b.w*x,Y=b.y+b.h*y,e=document.elementFromPoint(X,Y);owner.push({x:X,y:Y,id:e?.id??null,isCanvas:e===c})}
  return{authority:r.dataset.authority??null,phase:r.dataset.phase??null,graphics:r.dataset.graphics??null,status:$('status').textContent,values:Object.fromEntries(['fixture','revision','ideal-field','spacing','scale','disparity','floor','point','sequence','source','field','lease-label','feature'].map(n=>[n,$(n).textContent])),
   canvas:visual('model'),chart:visual('chart'),diagrams:['left','right'].map(id=>{const z=$(id);return {id:z.id,visible:!z.closest('[hidden]'),viewBox:z.getAttribute('viewBox'),rect:rect(z),owner:z.ownerDocument===document,children:[...z.children].map(c=>({name:c.localName,text:c.textContent,attrs:Object.fromEntries([...c.attributes].map(a=>[a.name,a.value]))}))}}),asset:r.dataset.asset??null,view:r.dataset.view??null,card:$('card').value,parent:b,owner,
   controls:[...r.querySelectorAll('button,input,select')].map(e=>({id:e.id,action:e.dataset.v12Action??(e.id.startsWith('v12-')?e.id.slice('v12-'.length):null),value:e.value??null,asset:e.dataset.v12Asset??null,view:e.dataset.v12View??null,disabled:e.disabled,pressed:e.getAttribute('aria-pressed'),tag:e.tagName})),dialog:$('consent').open,contextLost:q.context?.isContextLost()??null,nativeRenderer:q.nativeRenderer??null,theme:document.documentElement.dataset.theme,scroll:{inner:innerWidth,x:scrollX,documentX:document.scrollingElement.scrollLeft,root:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,body:document.body.scrollWidth},dpr:devicePixelRatio};
 };
 q.scrollScope=()=>{const d=q.dom();return q.safe({at:performance.now(),reads:q.reads,writes:q.writes,draws:q.draws,leases:q.leases,nativeLost:d.contextLost,source:{authority:d.authority,phase:d.phase,graphics:d.graphics,status:d.status,values:d.values,asset:d.asset,view:d.view,controls:d.controls,card:d.card,dialog:d.dialog,theme:d.theme,canvas:{hidden:d.canvas.hidden,aria:d.canvas.aria,ready:d.canvas.ready,bitmap:d.canvas.bitmap},diagrams:d.diagrams.map(x=>({id:x.id,visible:x.visible,viewBox:x.viewBox,owner:x.owner,children:x.children}))},frame:d.graphics==='true'?q.frameCustody():null})};
 const nativeDigest=SubtleCrypto.prototype.digest,nativeHex=async b=>[...new Uint8Array(await nativeDigest.call(crypto.subtle,'SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 const sourceBuffers=new WeakMap(),sourceResponses=new WeakMap(),nativeFetch=window.fetch,nativeArrayBuffer=Response.prototype.arrayBuffer;
 SubtleCrypto.prototype.digest=function(alg,data){const row=sourceBuffers.get(data);const p=nativeDigest.call(this,alg,data);if(row){row.appDigestCalls.push({at:performance.now(),delivered:row.delivered===true,sameBuffer:data===row._buffer,algorithm:typeof alg==='string'?alg:alg.name});q.sourceTasks.push(p.then(b=>{row.appDigestHex=[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')},e=>row.digestError=String(e)))}return p};
 const sourcePaths=new Set(["/equipment/12-01/zeiss-discovery-v12.glb", "/simulations/crystal-palace/working-models/12-01.glb.gz", "/equipment/12-01/solver.mjs", "/equipment/12-01/interactions.json", "/equipment/12-01/reference-plan.json", "/equipment/12-01/example-view.json", "/equipment/12-01/verification.json"]);
 window.fetch=function(input,...args){
  const url=typeof input==='string'?new URL(input,location.href):input instanceof Request?new URL(input.url):null;
  const named=url?.origin===location.origin&&sourcePaths.has(url.pathname);const direct=typeof input==='string'&&named&&args.length===1&&args[0]?.credentials==='same-origin'&&args[0]?.cache==='no-store';
  const row=direct?{id:q.sources.length+1,path:url.pathname,url:url.href,kind:'direct-string-candidate',inputKind:'string',fetchOptions:{credentials:args[0].credentials,cache:args[0].cache},fetchAt:performance.now(),stack:new Error().stack,responseId:null,bodyCalls:0,nativeResolved:false,delivered:false,appDigestCalls:[],gated:bootGate&&url.pathname==="/equipment/12-01/zeiss-discovery-v12.glb"}:null;
  if(row)q.sources.push(row);else if(named)(q.legacyFetches??=[]).push({path:url.pathname,url:url.href,kind:input instanceof Request?'legacy-Request-object':'legacy-direct-string',inputKind:input instanceof Request?'Request':typeof input,argsLength:args.length,fetchAt:performance.now(),stack:new Error().stack});const p=nativeFetch.call(this,input,...args);
  if(!row)return p;
  return p.then(response=>{row.responseId=row.id;row.status=response.status;row.responseURL=response.url;row.responseType=response.type;row.responseRedirected=response.redirected;row.responseBodyUnused=!response.bodyUsed;row.responseHeaders=Object.fromEntries(response.headers.entries());row.responseAt=performance.now();Object.defineProperty(row,'_response',{value:response,enumerable:false});sourceResponses.set(response,row);return response});
 };
 Response.prototype.arrayBuffer=function(...args){
  const row=sourceResponses.get(this);if(!row)return nativeArrayBuffer.apply(this,args);
  row.bodyCalls++;row.bodyArgs=args.length;row.bodyUnusedAtCall=!this.bodyUsed;row.bodyCalledAt=performance.now();row.sameOriginalResponse=this===row._response;const p=nativeArrayBuffer.apply(this,args);row.bodyUsedAfterCall=this.bodyUsed;
  return p.then(async nativeBuffer=>{
   row.nativeResolved=true;row.nativeResolvedAt=performance.now();row.nativeBytes=nativeBuffer.byteLength;row.bodyUsedResolved=this.bodyUsed;
   Object.defineProperty(row,'_buffer',{value:nativeBuffer,enumerable:false});sourceBuffers.set(nativeBuffer,row);
   row.nativeSHA256=await nativeHex(nativeBuffer);row.nativeHashAt=performance.now();
   if(row.gated){row.waiting=true;await new Promise(resolve=>{q.bootRelease=()=>{row.releasedAt=performance.now();q.bootRelease=null;row.waiting=false;resolve()}})}
   row.delivered=true;row.deliveredAt=performance.now();row.sameNativeBuffer=sourceBuffers.get(nativeBuffer)===row&&nativeBuffer===row._buffer;
   return nativeBuffer;
  },e=>{row.nativeError=String(e);throw e});
 };
 Storage.prototype.getItem=function(k){if(this===local&&k===key){q.reads++;if(q.readTrace.length<10000)q.readTrace.push({ordinal:q.reads,at:performance.now(),stack:new Error('actual station-key read').stack,area:'bound-localStorage',origin:location.origin,key:k});if(q.denyStartup==='read')throw new DOMException('QA exact station-key read denial','SecurityError')}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this!==local||k!==key)return set.call(this,k,v);const row={raw:String(v),at:performance.now(),error:null};q.writes.push(row);try{return set.call(this,k,v)}catch(e){row.error=e.name;throw e}};
 q.denyFresh=(probe=true)=>{const d=Object.getOwnPropertyDescriptor(window,'localStorage');if(!d?.configurable)throw Error('Native localStorage accessor not configurable');Object.defineProperty(window,'localStorage',{configurable:true,enumerable:d.enumerable,get(){q.accessorFaults.push({at:performance.now(),stack:new Error('actual accessor denial').stack});throw new DOMException('QA fresh accessor denial','SecurityError')}});if(!probe)return null;try{void window.localStorage;return null}catch(e){return{name:e.name,message:e.message}}};
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,fileRead=File.prototype.arrayBuffer,fileIds=new WeakMap(),blobIDs=new WeakMap();let fileSeq=0,blobSeq=0;
 const fileID=f=>{if(!fileIds.has(f))fileIds.set(f,++fileSeq);return fileIds.get(f)};
 URL.createObjectURL=function(...args){const at=performance.now(),stack=new Error().stack,url=Reflect.apply(create,this,args),returnedAt=performance.now(),obj=args[0];if(obj instanceof Blob){if(!blobIDs.has(obj))blobIDs.set(obj,++blobSeq);const row={blobID:blobIDs.get(obj),url,origin:location.origin,documentURL:location.href,timeOrigin:performance.timeOrigin,type:obj.type,size:obj.size,stack,at,returnedAt,receiverSame:this===URL,arity:args.length,argumentIsBlob:true,returnedURL:url,revokedAt:null,revoke:null};q.blobs.push(row);q.blobTasks.push(Reflect.apply(blobRead,obj,[]).then(async b=>{row.bytes=b.byteLength;row.sha256=await nativeHex(b);row.hashAt=performance.now()},e=>row.error=String(e)))}return url};
 URL.revokeObjectURL=function(...args){const at=performance.now(),stack=new Error().stack,r=Reflect.apply(revoke,this,args),returnedAt=performance.now(),row=q.blobs.find(x=>x.url===args[0]);if(row){if(row.revoke!==null)row.duplicateRevoke=true;row.revoke={at,returnedAt,stack,receiverSame:this===URL,arity:args.length,argument:args[0],returnedUndefined:r===undefined,documentURL:location.href,timeOrigin:performance.timeOrigin};row.revokedAt=returnedAt}return r};
 File.prototype.arrayBuffer=function(...args){const f=this,row={name:f.name,fileIdentity:fileID(f),size:f.size,at:performance.now(),deferred:q.deferFile};q.files.push(row);const p=fileRead.apply(f,args),observed=p.then(async b=>{row.bytes=b.byteLength;row.sha256=await nativeHex(b);row.nativeResolvedAt=performance.now()});q.fileTasks.push(observed);
  if(!q.deferFile)return p;q.deferFile=false;return p.then(async b=>{await observed;await new Promise(resolve=>{q.fileGate=()=>{q.fileGate=null;row.deliveredAt=performance.now();resolve()}});return b})};
 q.evidence=async()=>{await Promise.all([...q.sourceTasks,...q.blobTasks,...q.fileTasks]);return q.safe({sources:q.sources,legacyFetches:q.legacyFetches??[],files:q.files,fileEvents:q.fileEvents,blobs:q.blobs,leases:q.leases,url:location.href,timeOrigin:performance.timeOrigin,observedTime:performance.now()})};
 if(location.pathname===route&&denyStartup==='accessor')q.denyFresh(false);
 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...args){const c=getContext.apply(this,args);if(this.id==='v12-model'&&args[0]==='webgl2'&&c&&q.context!==c){q.context=c;q.contexts++;const ext=c.getExtension('WEBGL_debug_renderer_info');q.nativeRenderer={version:c.getParameter(c.VERSION),renderer:c.getParameter(c.RENDERER),vendor:c.getParameter(c.VENDOR),unmaskedRenderer:ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,unmaskedVendor:ext?c.getParameter(ext.UNMASKED_VENDOR_WEBGL):null}}return c};
 let activeMatte=null;
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const o=WebGL2RenderingContext.prototype[n];if(typeof o==='function')WebGL2RenderingContext.prototype[n]=function(...args){if(this===q.context){q.draws++;if(activeMatte&&!activeMatte.sample)try{activeMatte.sample={drawOrdinal:q.draws,at:performance.now(),method:n,sameContext:this===q.context,theme:document.documentElement.dataset.theme,palette:getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim(),rgba:Array.from(this.getParameter(this.COLOR_CLEAR_VALUE))}}catch(e){activeMatte.sample={error:String(e)}}}return o.apply(this,args)}}
 const clr=WebGL2RenderingContext.prototype.clearColor;WebGL2RenderingContext.prototype.clearColor=function(...args){if(this===q.context&&q.clears.length<3000)q.clears.push({at:performance.now(),rgba:args});return clr.apply(this,args)};
 const snap=()=>({at:performance.now(),raw:exact(),reads:q.reads,writes:q.writes.length,draws:q.draws,contexts:q.contexts,dom:q.dom(),frameCustody:q.frameCustody(),storageCount:q.storageEvents.length,nativeLoss:q.events.filter(e=>e.type==='webglcontextlost'&&e.id==='v12-model'&&e.trusted).length});
 addEventListener('resize',e=>{const c=$('model');if(q.viewportEvents.length<1000)q.viewportEvents.push({type:e.type,trusted:e.isTrusted,targetIsWindow:e.target===window,currentIsWindow:e.currentTarget===window,url:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),inner:[innerWidth,innerHeight],canvas:c?{rect:rect(c),bitmap:[c.width,c.height]}:null})},true);
 const targetOf=e=>e.target===window?'Window':e.target===document?'Document':e.target?.id??null;
 // Passive native-capture qualification for the existing pointer QA. This
 // never sets or releases capture, changes camera, requests locks or draws.

 // Passive, immutable observation of the existing admitted native render.
 // No product getter, updateMatrixWorld, raycast, new render or synthetic draw.
 let geometryAttached=0,geometryError=null,liveFrame=null,frameOrdinal=0,activeFrame=null,custodyFrame=null,custodyOrdinal=0;
 q.frameCustody=()=>custodyFrame;
 const installed=new WeakSet(),geometryBytes=new Map();
 const encode=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let b='';for(let i=0;i<u.length;i+=8192)b+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(b)};
 const attr=v=>({dtype:v.array.constructor.name,itemSize:v.itemSize,count:v.count,normalized:v.normalized,bytes:encode(v.array)});
 const material=m=>({uuid:m.uuid,name:m.name,type:m.type,color:m.color.toArray(),metalness:m.metalness,roughness:m.roughness,opacity:m.opacity,emissive:m.emissive.toArray(),emissiveIntensity:m.emissiveIntensity,transparent:m.transparent,side:m.side,flatShading:m.flatShading,depthWrite:m.depthWrite,textureNames:[m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.emissiveMap].map(v=>v?.uuid??null)});
 const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
 const identity=o=>({uuid:o.uuid,name:o.name,type:o.type,parent:o.parent?.uuid??null,children:o.children.map(v=>v.uuid),matrix:o.matrix.toArray(),matrix64:encode(new Float64Array(o.matrix.elements)),world:o.matrixWorld.toArray(),matrixAutoUpdate:o.matrixAutoUpdate,visible:o.visible,effectiveVisible:visible(o),geometry:o.geometry?.uuid??null,material:o.isMesh?material(o.material):null,instance:o.isInstancedMesh===true});
 function observeFrame(renderer,s,c,submitted,at,returnedAt,before,after){
  const station=root(),canvas=$('model'),rig=s.children.filter(o=>o.isGroup&&o.name==='Original source and separate historical V12 documentary comparison');
  if(rig.length!==1)throw Error('Exact sole V12 source root unavailable');const owner=rig[0],direct=owner.children.filter(o=>o.name==='Exact original interactive inert V12'),anchor=owner.children.filter(o=>o.name==='Historical rigid bottom and stage-center datum only');
  if(direct.length!==1||anchor.length!==1||owner.children.length!==2||anchor[0].children.length!==1)throw Error('Exact original separate source partition unavailable');
  const history=anchor[0].children[0];if(history.name!=='Exact distinct historical documentary V12')throw Error('Exact historic source owner unavailable');
  const objects=[];owner.traverse(o=>{objects.push(identity(o));if(!o.isMesh)return;const g=o.geometry;if(!g.index||g.groups.length||o.isInstancedMesh||Array.isArray(o.material))throw Error('Unexpected original source primitive');const payload={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,attr(v)])),index:attr(g.index)};const raw=JSON.stringify(payload),prior=geometryBytes.get(g.uuid);if(prior!==undefined&&prior!==raw)throw Error('Native source buffer mutation');geometryBytes.set(g.uuid,raw)});
  const canvasRect=rect(canvas),hostRect=rect(canvas.parentElement),data={documentURL:location.href,timeOrigin:performance.timeOrigin,sceneUUID:s.uuid,cameraUUID:c.uuid,owner:owner.uuid,direct:direct[0].uuid,anchor:anchor[0].uuid,history:history.uuid,objects,canvas:{id:canvas.id,rect:canvasRect,hostRect,bitmap:[canvas.width,canvas.height],dpr:devicePixelRatio,owner:canvas.ownerDocument===document,connected:canvas.isConnected,sameCanvas:renderer.domElement===canvas},camera:{uuid:c.uuid,type:c.type,world:c.matrixWorld.toArray(),inverse:c.matrixWorldInverse.toArray(),projection:c.projectionMatrix.toArray(),position:c.position.toArray(),quaternion:c.quaternion.toArray(),left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom},
  admitted:{ordinal:++frameOrdinal,theme:document.documentElement.dataset.theme,raw:exact(),reads:q.reads,writes:q.writes.length,asset:direct[0].visible?'direct':'history',view:station?.dataset.view??null,phase:station?.dataset.phase??null,authority:station?.dataset.authority??null,drawBefore:before,drawAfter:after,startedAt:at,returnedAt,submissions:submitted}};
  // The product updates the DOM view after setCamera draws; the admitted
  // native camera is independently bound to the authored pose, not inferred
  // from a possibly stale label.
  return q.safe(data);
 }
 function installGeometry(api){
  if(!api||typeof api.attach!=='function')return api;
  return Object.freeze({...api,attach:function(...args){
   const renderer=args[0],result=Reflect.apply(api.attach,this,args);
   if(renderer?.domElement!==$('model')||installed.has(renderer))return result;
   installed.add(renderer);geometryAttached++;
   const render=renderer.render,submit=renderer.renderBufferDirect;
   if(captureGeometry)renderer.renderBufferDirect=function(...nativeArgs){
    const f=activeFrame,before=q.draws,at=performance.now();
    const result=Reflect.apply(submit,this,nativeArgs);
    if(f){const [camera,scene,geometry,material,object,group]=nativeArgs;f.submitted.push({receiverSame:this===renderer,arity:nativeArgs.length,uuid:object?.uuid??null,geometry:geometry?.uuid??null,material:material?.uuid??null,camera:camera?.uuid??null,scene:scene?.uuid??null,group:group===null?null:group??null,groupType:typeof group,at,returnedAt:performance.now(),drawBefore:before,drawAfter:q.draws})}return result;
   };
   renderer.render=function(...nativeArgs){
    const prior=activeFrame,before=q.draws,startedAt=performance.now(),f={submitted:[]},matte={sample:null},oldMatte=activeMatte;activeFrame=f;activeMatte=matte;let result;
    try{result=Reflect.apply(render,this,nativeArgs)}finally{activeFrame=prior;activeMatte=oldMatte}
    const returnedAt=performance.now();
    if(q.draws>before)try{
      const [scene,camera]=nativeArgs,station=root(),rig=scene.children.filter(o=>o.isGroup&&o.name==='Original source and separate historical V12 documentary comparison');
      if(rig.length!==1||this!==renderer||nativeArgs.length!==2||q.context?.canvas!==renderer.domElement)throw Error('Exact admitted source frame custody unavailable');
      const direct=rig[0].children.find(o=>o.name==='Exact original interactive inert V12'),anchor=rig[0].children.find(o=>o.name==='Historical rigid bottom and stage-center datum only');
      if(!direct||!anchor||anchor.children.length!==1||!matte.sample||matte.sample.sameContext!==true||matte.sample.drawOrdinal!==before+1)throw Error('Exact admitted native source custody absent');
      custodyFrame=q.safe({ordinal:++custodyOrdinal,documentURL:location.href,timeOrigin:performance.timeOrigin,sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceRoot:rig[0].uuid,direct:direct.uuid,history:anchor.children[0].uuid,asset:direct.visible?'direct':'history',view:station?.dataset.view??null,theme:document.documentElement.dataset.theme,authority:station?.dataset.authority??null,phase:station?.dataset.phase??null,reads:q.reads,writes:q.writes.length,drawBefore:before,drawAfter:q.draws,startedAt,returnedAt,matte:matte.sample});
    }catch(e){custodyFrame=null;geometryError=String(e)}
    if(captureGeometry&&q.draws>before)try{if(!matte.sample||matte.sample.sameContext!==true||matte.sample.drawOrdinal!==before+1)throw Error('Exact admitted native GL draw witness unavailable');if(this!==renderer||nativeArgs.length!==2||q.context?.canvas!==renderer.domElement)throw Error('Exact native render receiver unavailable');liveFrame=observeFrame(renderer,nativeArgs[0],nativeArgs[1],f.submitted,startedAt,returnedAt,before,q.draws);liveFrame.nativeMatte=matte.sample;geometryError=null}catch(e){geometryError=String(e);liveFrame=null}
    return result;
   };
   return result;
  }});
 }
 if(location.pathname===route){if(Object.hasOwn(window,'BTSViewer'))throw Error('Geometry observer installed too late');Object.defineProperty(window,'BTSViewer',{configurable:true,enumerable:true,get(){return undefined},set(api){Object.defineProperty(window,'BTSViewer',{configurable:true,enumerable:true,writable:true,value:installGeometry(api)})}})}
 function observedGeometry(){
  const at=performance.now(),c=$('model'),f=liveFrame;
  if(!f||geometryError||geometryAttached!==1)return{error:geometryError??'No exact admitted source render',attached:geometryAttached};
  return q.safe({attached:geometryAttached,frame:f,at,raw:exact(),reads:q.reads,writes:q.writes.length,draws:q.draws,currentRect:rect(c),bitmap:[c.width,c.height],nativeLost:q.context?.isContextLost()??null,contextSame:q.context?.canvas===c,geometryBytes:Object.fromEntries([...geometryBytes.entries()].map(([k,v])=>[k,JSON.parse(v)]))});
 }
 q.geometry=observedGeometry;
 q.rendererAttachment=()=>({count:geometryAttached,contextCount:q.contexts});
 const eventFrames=new Map();const observeEventFrame=()=>{if(liveFrame){eventFrames.set(liveFrame.admitted.ordinal,liveFrame);return liveFrame.admitted.ordinal}return null};q.eventFrames=()=>Object.fromEntries(eventFrames);
 let nextNativeEvent=0;const idsByNativeEvent=new WeakMap(),seenEvent=e=>{if(!idsByNativeEvent.has(e))idsByNativeEvent.set(e,++nextNativeEvent);return idsByNativeEvent.get(e)};
 q.canvasEvents=[];let listened=null;
 const installCanvasObserver=()=>{const c=$('model');if(!c||listened===c)return;listened=c;for(const type of ['pointerdown','pointermove','pointerup','pointercancel','pointerleave','gotpointercapture','lostpointercapture'])c.addEventListener(type,e=>{q.canvasEvents.push({id:seenEvent(e),type:e.type,trusted:e.isTrusted,targetCanvas:e.target===c,currentCanvas:e.currentTarget===c,owner:c.ownerDocument===document&&c.isConnected,documentURL:location.href,timeOrigin:performance.timeOrigin,pointerId:e.pointerId,pointerType:e.pointerType,primary:e.isPrimary,button:e.button,buttons:e.buttons,x:e.clientX,y:e.clientY,at:performance.now(),eventTime:e.timeStamp,frameID:observeEventFrame(),nativeLost:q.context?.isContextLost()??null})},true)};
 if(location.pathname===route){const observer=new MutationObserver(installCanvasObserver);observer.observe(document,{subtree:true,childList:true});installCanvasObserver()}
 q.nativeAudit=()=>q.safe({url:location.href,timeOrigin:performance.timeOrigin,observedTime:performance.now(),raw:q.raw(),units:q.units(),reads:q.reads,writes:q.writes,readTrace:q.readTrace,accessorFaults:q.accessorFaults,draws:q.draws,clears:q.clears,contexts:q.contexts,attachment:q.rendererAttachment(),dom:q.dom(),frameCustody:q.frameCustody(),events:q.events,canvasEvents:q.canvasEvents,eventFrames:q.eventFrames(),viewportEvents:q.viewportEvents,storageEvents:q.storageEvents,storageTail:q.storageTail,storageAfter:q.storageAfter,tailInstalled:q.tailInstalled,callbacks:q.callbacks,files:q.files,fileEvents:q.fileEvents,blobs:q.blobs,sources:q.sources,legacyFetches:q.legacyFetches,leases:q.leases,timers:q.timers,timerOverflow:q.timerOverflow});
 let captureProbeCanvas=null;
 q.captureProbe=async({id,x,y})=>{const c=$('model');if(!(c instanceof HTMLCanvasElement))throw Error('Missing current instrument canvas');if(captureProbeCanvas===null)captureProbeCanvas=c;const r=rect(c),point=Number.isFinite(x)&&Number.isFinite(y)&&document.elementFromPoint(x,y)===c,locks=await navigator.locks.query();const select=rows=>rows.filter(z=>z.name===key).map(z=>({name:z.name,mode:z.mode,clientId:z.clientId}));return q.safe({url:location.href,timeOrigin:performance.timeOrigin,id,x,y,canvasID:c.id,sameCanvas:c===captureProbeCanvas,ownerDocument:c.ownerDocument===document,connected:c.isConnected,canvasCount:document.querySelectorAll('#v12-model').length,pointOwned:point,rect:r,bitmap:[c.width,c.height],dpr:devicePixelRatio,capture:id===null?null:c.hasPointerCapture(id),nativeLost:q.context?.isContextLost()??null,held:select(locks.held),pending:select(locks.pending),geometry:observedGeometry(),at:performance.now()})};
 function retainSession(k,record){try{set.call(session,k,JSON.stringify(q.safe(record)))}catch{}}
 for(const type of ['click','pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture','mousedown','mouseup','wheel','input','change','keydown','keyup','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{
  const t=e.target,inside=t instanceof Element&&!!t.closest('#v12-custody'),theme=t instanceof Element&&!!t.closest('[data-theme-toggle]');
  if(!inside&&!theme&&type!=='pagehide'&&!(type.startsWith('pointer')&&t===document)&&!(['pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture'].includes(type)&&q.events.some(x=>x.type==='pointerdown'&&x.targetIsCurrentCanvas&&x.pointerId===e.pointerId))&&!(['keydown','keyup'].includes(type)&&e.key==='Control'))return;
  const assetMatches=['direct','history'].includes(t?.dataset?.v12Asset)?[...document.querySelectorAll('#v12-custody [data-v12-asset]')].filter(v=>v.dataset.v12Asset===t.dataset.v12Asset):[];
  const action=t?.dataset?.v12Action??(t?.id?.startsWith('v12-')?t.id.slice('v12-'.length):null);const row={nativeEventID:seenEvent(e),frameID:observeEventFrame(),type,id:t?.id??null,action,targetIsCurrentCanvas:t===$('model'),targetChart:t===$('left')?'left':t===$('right')?'right':null,targetIsCanvas:t instanceof HTMLCanvasElement,targetIsOriginalAction:typeof action==='string'&&t===$(action),targetIsOriginalAsset:assetMatches.length===1&&t===assetMatches[0],key:['keydown','keyup'].includes(type)?e.key:null,value:t?.value??null,asset:t?.dataset?.v12Asset??null,view:t?.dataset?.v12View??null,theme,trusted:e.isTrusted,target:targetOf(e),targetDocument:t===document,targetWindow:t===window,targetRoot:t===document.documentElement,targetTag:t?.tagName??null,url:location.href,timeOrigin:performance.timeOrigin,ownerDocument:t?.ownerDocument===document,currentWindow:e.currentTarget===window,x:e.clientX??null,y:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,eventTime:e.timeStamp,at:performance.now(),nativeLost:q.context?.isContextLost()??null};
  if(type==='wheel')Object.assign(row,{deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey});
  if(type==='gotpointercapture'||type==='lostpointercapture')row.captureMeta={eventIsPointer:e instanceof PointerEvent,targetIsCanvas:t instanceof HTMLCanvasElement,sameCurrentCanvas:t===$('model'),sameProbeCanvas:captureProbeCanvas!==null&&t===captureProbeCanvas,ownerDocument:t?.ownerDocument===document,connected:t?.isConnected===true};
  if(q.events.length<10000)q.events.push(row);
  if((type==='input'||type==='change')&&t?.id==='v12-file'&&t.files?.length===1){const f=t.files[0],r={type,trusted:e.isTrusted,name:f.name,fileIdentity:fileID(f),size:f.size,at:performance.now()};q.fileEvents.push(r);q.fileTasks.push(fileRead.call(f).then(async b=>{r.bytes=b.byteLength;r.sha256=await nativeHex(b)}))}
  if(type==='pagehide'){q.pagehide.push({...row,...snap(),leases:q.leases.map(x=>({...x}))});retainSession('qa-v12-pagehide',q.pagehide)}
 },type==='wheel'?{capture:true,passive:true}:true);
 let seq=0;const eventIds=new WeakMap(),eventArea=e=>{try{return e.storageArea===local?'local':e.storageArea===session?'session':e.storageArea?'other':'unreadable'}catch{return 'unreadable'}};
 const eventRow=(e,phase)=>({sequence:eventIds.get(e),phase,key:e.key,isTrusted:e.isTrusted,area:eventArea(e),newValue:e.key===key||e.key===null?e.newValue:null,oldValue:e.key===key||e.key===null?e.oldValue:null,eventPhase:e.eventPhase,targetIsWindow:e.target===window,currentTargetIsWindow:e.currentTarget===window,origin:location.origin,...snap()});
 addEventListener('storage',e=>{eventIds.set(e,++seq);if(q.storageEvents.length<3000)q.storageEvents.push(eventRow(e,'capture-before-source'));setTimeout(()=>{if(q.storageAfter.length<3000)q.storageAfter.push({sequence:eventIds.get(e),...snap()})},0)},true);
 q.installTail=()=>{if(q.tailInstalled)throw Error('Duplicate tail');q.tailInstalled=true;
  addEventListener('storage',e=>{if(q.storageTail.length<3000)q.storageTail.push(eventRow(e,'capture-after-source'))},true);
  addEventListener('storage',e=>{if(q.storageTail.length<3000)q.storageTail.push(eventRow(e,'noncapture-after-theme'))},false);
  addEventListener('pagehide',e=>{const t=e.target;q.pagehideTail.push({trusted:e.isTrusted,target:targetOf(e),targetDocument:t===document,targetWindow:t===window,targetRoot:t===document.documentElement,targetTag:t?.tagName??null,url:location.href,timeOrigin:performance.timeOrigin,ownerDocument:t?.ownerDocument===document,currentWindow:e.currentTarget===window,...snap(),leases:q.leases.map(x=>({...x}))});retainSession('qa-v12-pagehide-tail',q.pagehideTail)},true);
 };
 q.addPeer=()=>{if(document.querySelector('#qa-v12-peer'))return;const f=document.createElement('iframe');f.id='qa-v12-peer';f.src='about:blank';f.style.display='none';document.body.append(f)};
 const peer=()=>{const p=document.querySelector('#qa-v12-peer')?.contentWindow;if(!p||p===window||p.document===document)throw Error('Distinct peer absent');return p};
 q.peerOps=ops=>{const p=peer(),a=p.localStorage,rows=[];for(const op of ops){const area=op.area==='session'?p.sessionStorage:a,k=op.key??key,before=area.getItem(k);if(op.clear)area.clear();else if(op.raw===null)area.removeItem(k);else area.setItem(k,op.raw);rows.push({area:op.area??'local',key:op.clear?null:k,before,after:area.getItem(k),rawAfter:a.getItem(key),clear:!!op.clear,at:performance.now()})}return{distinct:p!==window,rows}};
 q.leaseProbe=async()=>{const p=peer();return p.navigator.locks.request(key,{ifAvailable:true},lock=>({distinct:p!==window,acquired:!!lock,name:lock?.name??null}))};
 q.holdPeerLease=()=>new Promise((resolve,reject)=>{const p=peer();p.navigator.locks.request(key,{ifAvailable:true},async lock=>{if(!lock){resolve({distinct:p!==window,acquired:false});return}await new Promise(r=>{q.peerLeaseRelease=()=>{q.peerLeaseRelease=null;r()};resolve({distinct:p!==window,acquired:true,name:lock.name})})}).catch(reject)});
 q.fullQuota=()=>{const a=peer().localStorage,k='qa-v12-padding';let lo=0,hi=12000000,last=null;while(lo<hi){const m=Math.ceil((lo+hi)/2);try{a.setItem(k,'q'.repeat(m));lo=m}catch(e){last=e.name;hi=m-1}}a.setItem(k,'q'.repeat(lo));let next=null;try{a.setItem(k,'q'.repeat(lo+1))}catch(e){next=e.name}return{maxChars:lo,last,next,actualChars:a.getItem(k).length,raw:a.getItem(key)}};
 if(location.pathname===route){const req=LockManager.prototype.request;const retain=(kind,lock)=>{q.leases.push({kind,name:lock?.name??null,at:performance.now(),raw:exact(),reads:q.reads,writes:q.writes.length,pagehide:q.pagehide.length});retainSession('qa-v12-leases',q.leases)};
  LockManager.prototype.request=function(name,options,cb){if(name!==key||this!==navigator.locks)return req.call(this,name,options,cb);retain('request',null);return req.call(this,name,options,async lock=>{retain('native-offer',lock);if(delayLease&&lock)await new Promise(resolve=>{q.leaseRelease=()=>{q.leaseRelease=null;resolve()}});retain('delivery',lock);try{return await cb(lock)}finally{retain('returned',lock)}})};
 }
 if(traceStorage&&timerSite&&location.pathname===route){
  const bundle=new URL(timerSite.path,location.origin).href,nativeSet=window.setTimeout,nativeClear=window.clearTimeout,pending=new Map();
  const matches=(stack,site)=>stack.split('\n').some(line=>{const j=line.indexOf(bundle+':');if(j<0)return false;const m=line.slice(j+bundle.length+1).match(/^(\d+):(\d+)/);return !!m&&+m[1]===site.line&&+m[2]>=site.columnStart&&+m[2]<=site.columnEnd});
  const note=()=>({at:performance.now(),theme:document.documentElement.dataset.theme,sequence:seq,reads:q.reads,writes:q.writes.length,draws:q.draws,authority:root()?.dataset.authority??null});
  window.setTimeout=function(f,...args){if(typeof f!=='function'||args[0]!==0)return nativeSet.apply(this,[f,...args]);const stack=new Error().stack;if(!matches(stack,timerSite.schedule))return nativeSet.apply(this,[f,...args]);if(q.timers.length>=3000){q.timerOverflow=true;return nativeSet.apply(this,[f,...args])}
   const row={stack,id:null,scheduled:note(),deliveries:0,cancel:null,before:null,after:null,error:null};q.timers.push(row);const wrapped=function(...nativeArgs){row.deliveries++;row.before=note();try{return f.apply(this,nativeArgs)}catch(e){row.error=String(e);throw e}finally{row.after=note();pending.delete(row.id)}};const id=nativeSet.apply(this,[wrapped,...args]);row.id=id;pending.set(id,row);return id;
  };
  window.clearTimeout=function(id,...args){const row=pending.get(id),stack=row?new Error().stack:null;const ret=nativeClear.apply(this,[id,...args]);if(row){row.cancel={...note(),stack,sourceMatch:matches(stack,timerSite.cancel)};pending.delete(id)}return ret};
 }
 addEventListener('bts:viewer-theme',()=>{q.themeNumber++;q.ordinal=0});
 const nativeRAF=window.requestAnimationFrame;
 window.requestAnimationFrame=function(...args){const cb=args[0];if(typeof cb!=='function')return Reflect.apply(nativeRAF,this,args);const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected');if(!shared)return Reflect.apply(nativeRAF,this,args);const ordinal=++q.ordinal,themeNumber=q.themeNumber;
  const wrapped=function(...nativeArgs){const ts=nativeArgs[0];let adversary=null;const arm=q.arm;
   if(arm&&ordinal===arm.ordinal&&themeNumber===arm.themeNumber){q.arm=null;if(arm.peer)adversary={peer:q.peerOps(arm.peer)};if(arm.loss){const ext=q.context.getExtension('WEBGL_lose_context');if(!ext)throw Error('Native GL extension absent');q.lossExtension=ext;ext.loseContext();adversary={...adversary,actualLost:q.context.isContextLost()}}}
   const before=snap();let error=null;try{return Reflect.apply(cb,this,nativeArgs)}catch(e){error=String(e);throw e}finally{q.callbacks.push({src,ordinal,themeNumber,ts,adversary,before,after:snap(),error,receiverWindow:this===window,arity:nativeArgs.length})}
  };return Reflect.apply(nativeRAF,this,[wrapped,...args.slice(1)]);
 };
}
