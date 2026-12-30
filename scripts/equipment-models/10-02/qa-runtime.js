// QA-only native observations. Original source, renderer and operator callbacks are not replaced.
({key,seed,units=null,bootGate=false,delayLease=false,traceStorage=false,timerSite=null,denyStartup=false})=>{
 if(window!==top||location.origin==='null')return;
 const route='/simulations/equipment/10-02/simulator/';
 const local=localStorage,session=sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,clear=Storage.prototype.clear;
 const exact=()=>get.call(local,key);
 if(location.pathname===route&&!get.call(session,'qa-pc-seeded')){
  if(units!==null)set.call(local,key,String.fromCharCode(...units));else if(seed!==null)set.call(local,key,seed);else remove.call(local,key);
  set.call(session,'qa-pc-seeded','1');
 }
 const q=window.__pcQA={reads:0,writes:[],readTrace:[],accessorFaults:[],storageEvents:[],storageTail:[],storageAfter:[],tailInstalled:false,events:[],pagehide:[],pagehideTail:[],draws:0,clears:[],context:null,contexts:0,callbacks:[],themeNumber:0,ordinal:0,arm:null,files:[],fileEvents:[],fileTasks:[],deferFile:false,fileGate:null,blobs:[],blobTasks:[],sources:[],legacyFetches:[],sourceTasks:[],bootRelease:null,leases:[],leaseRelease:null,timers:[],timerOverflow:false,denyStartup,peerLeaseRelease:null};
 const codeUnits=s=>Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
 const malformed=s=>typeof s==='string'&&codeUnits(s).some((v,i,a)=>v>=0xd800&&v<=0xdbff?!(a[i+1]>=0xdc00&&a[i+1]<=0xdfff):v>=0xdc00&&v<=0xdfff&&!(a[i-1]>=0xd800&&a[i-1]<=0xdbff));
 const marker=r=>({encoding:'UTF16LE-code-units',units:codeUnits(r)});
 q.safe=function safe(v){if(malformed(v))return marker(v);if(Array.isArray(v))return v.map(safe);if(v&&typeof v==='object'){const out={};for(const [k,x] of Object.entries(v)){if(k==='raw'&&malformed(x)){out.raw=null;out.rawMalformed=marker(x)}else out[k]=safe(x)}return out}return v};
 q.raw=exact;q.units=()=>{const r=exact();return r===null?null:codeUnits(r)};
 const $=id=>document.getElementById('pc-'+id),root=()=>document.getElementById('pc-custody'),rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}};
 const visual=id=>{const c=$(id);if(!c)return null;return{hidden:c.hidden,aria:c.getAttribute('aria-hidden'),ready:c.dataset.ready??null,display:getComputedStyle(c).display,visibility:getComputedStyle(c).visibility,rect:rect(c),bitmap:[c.width,c.height]}};
 q.dom=()=>{
  const r=root(),c=$('model');if(!r||!c)return null;const b=rect(c.parentElement),owner=[];
  for(const y of [.2,.5,.8])for(const x of [.2,.5,.8]){const X=b.x+b.w*x,Y=b.y+b.h*y,e=document.elementFromPoint(X,Y);owner.push({x:X,y:Y,id:e?.id??null,isCanvas:e===c})}
  return{authority:r.dataset.authority??null,phase:r.dataset.phase??null,graphics:r.dataset.graphics??null,status:$('status').textContent,values:Object.fromEntries(['fixture','power','usb','connector','first','rate','profile','revision','acquisitions','selection','result','fit','plot-title','source'].map(n=>[n,$(n).textContent])),
   canvas:visual('model'),chart:visual('chart'),chartChildren:$('chart').childElementCount,samples:[...$('samples').querySelectorAll('p')].map(e=>e.textContent),chartLabels:[...$('chart').querySelectorAll('text')].map(e=>({text:e.textContent,rect:rect(e),font:getComputedStyle(e).fontSize,fill:getComputedStyle(e).fill})),motion:r.dataset.motion??null,profile:r.dataset.profile??null,parent:b,owner,
   controls:[...r.querySelectorAll('button,input')].map(e=>({id:e.id,action:e.dataset.pcAction??null,value:e.dataset.pcValue??null,view:e.dataset.pcView??null,disabled:e.disabled})),dialog:$('consent').open,contextLost:q.context?.isContextLost()??null,theme:document.documentElement.dataset.theme,scroll:{inner:innerWidth,x:scrollX,documentX:document.scrollingElement.scrollLeft,root:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,body:document.body.scrollWidth},dpr:devicePixelRatio};
 };
 const nativeDigest=SubtleCrypto.prototype.digest,nativeHex=async b=>[...new Uint8Array(await nativeDigest.call(crypto.subtle,'SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 const sourceBuffers=new WeakMap(),sourceResponses=new WeakMap(),nativeFetch=window.fetch,nativeArrayBuffer=Response.prototype.arrayBuffer;
 SubtleCrypto.prototype.digest=function(alg,data){const row=sourceBuffers.get(data);const p=nativeDigest.call(this,alg,data);if(row){row.appDigestCalls.push({at:performance.now(),delivered:row.delivered===true,sameBuffer:data===row._buffer,algorithm:typeof alg==='string'?alg:alg.name});q.sourceTasks.push(p.then(b=>{row.appDigestHex=[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')},e=>row.digestError=String(e)))}return p};
 const sourcePaths=new Set(['/equipment/10-02/digidata-1550b.glb','/equipment/10-02/adc.mjs','/equipment/10-02/xr-manifest.json','/equipment/10-02/multiclamp-input.json']);
 window.fetch=function(input,...args){
  const url=typeof input==='string'?new URL(input,location.href):input instanceof Request?new URL(input.url):null;
  const named=url?.origin===location.origin&&sourcePaths.has(url.pathname);const direct=typeof input==='string'&&named&&args.length===1&&args[0]?.credentials==='same-origin'&&args[0]?.cache==='no-store';
  const row=direct?{id:q.sources.length+1,path:url.pathname,url:url.href,kind:'direct-string-candidate',inputKind:'string',fetchOptions:{credentials:args[0].credentials,cache:args[0].cache},fetchAt:performance.now(),stack:new Error().stack,responseId:null,bodyCalls:0,nativeResolved:false,delivered:false,appDigestCalls:[],gated:bootGate&&url.pathname.endsWith('/digidata-1550b.glb')}:null;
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
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,fileRead=File.prototype.arrayBuffer,fileIds=new WeakMap();let fileSeq=0;
 const fileID=f=>{if(!fileIds.has(f))fileIds.set(f,++fileSeq);return fileIds.get(f)};
 URL.createObjectURL=function(obj){const url=create.call(URL,obj);if(obj instanceof Blob){const row={url,origin:location.origin,type:obj.type,size:obj.size,stack:new Error().stack,at:performance.now(),revokedAt:null};q.blobs.push(row);q.blobTasks.push(blobRead.call(obj).then(async b=>{row.bytes=b.byteLength;row.sha256=await nativeHex(b)},e=>row.error=String(e)))}return url};
 URL.revokeObjectURL=function(url){const r=revoke.call(URL,url),row=q.blobs.find(x=>x.url===url);if(row)row.revokedAt=performance.now();return r};
 File.prototype.arrayBuffer=function(...args){const f=this,row={name:f.name,fileIdentity:fileID(f),size:f.size,at:performance.now(),deferred:q.deferFile};q.files.push(row);const p=fileRead.apply(f,args),observed=p.then(async b=>{row.bytes=b.byteLength;row.sha256=await nativeHex(b);row.nativeResolvedAt=performance.now()});q.fileTasks.push(observed);
  if(!q.deferFile)return p;q.deferFile=false;return p.then(async b=>{await observed;await new Promise(resolve=>{q.fileGate=()=>{q.fileGate=null;row.deliveredAt=performance.now();resolve()}});return b})};
 q.evidence=async()=>{await Promise.all([...q.sourceTasks,...q.blobTasks,...q.fileTasks]);return q.safe({sources:q.sources,legacyFetches:q.legacyFetches??[],files:q.files,fileEvents:q.fileEvents,blobs:q.blobs,leases:q.leases})};
 if(location.pathname===route&&denyStartup==='accessor')q.denyFresh(false);
 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...args){const c=getContext.apply(this,args);if(this.id==='pc-model'&&args[0]==='webgl2'&&c&&q.context!==c){q.context=c;q.contexts++}return c};
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const o=WebGL2RenderingContext.prototype[n];if(typeof o==='function')WebGL2RenderingContext.prototype[n]=function(...args){if(this===q.context)q.draws++;return o.apply(this,args)}}
 const clr=WebGL2RenderingContext.prototype.clearColor;WebGL2RenderingContext.prototype.clearColor=function(...args){if(this===q.context&&q.clears.length<3000)q.clears.push({at:performance.now(),rgba:args});return clr.apply(this,args)};
 const snap=()=>({at:performance.now(),raw:exact(),reads:q.reads,writes:q.writes.length,draws:q.draws,contexts:q.contexts,dom:q.dom(),storageCount:q.storageEvents.length,nativeLoss:q.events.filter(e=>e.type==='webglcontextlost'&&e.id==='pc-model'&&e.trusted).length});
 const targetOf=e=>e.target===window?'Window':e.target===document?'Document':e.target?.id??null;
 function retainSession(k,record){try{set.call(session,k,JSON.stringify(q.safe(record)))}catch{}}
 for(const type of ['click','pointerdown','pointerup','pointermove','pointercancel','lostpointercapture','mousedown','mouseup','wheel','input','change','keydown','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{
  const t=e.target,inside=t instanceof Element&&!!t.closest('#pc-custody'),theme=t instanceof Element&&!!t.closest('[data-theme-toggle]');
  if(!inside&&!theme&&type!=='pagehide'&&!(t===document&&type.startsWith('pointer')))return;
  const row={type,id:t?.id??null,action:t?.dataset?.pcAction??null,value:t?.dataset?.pcValue??null,view:t?.dataset?.pcView??null,theme,trusted:e.isTrusted,target:targetOf(e),currentWindow:e.currentTarget===window,x:e.clientX??null,y:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,at:performance.now(),nativeLost:q.context?.isContextLost()??null};
  if(type==='wheel')Object.assign(row,{deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey});
  if(q.events.length<10000)q.events.push(row);
  if((type==='input'||type==='change')&&t?.id==='pc-file'&&t.files?.length===1){const f=t.files[0],r={type,trusted:e.isTrusted,name:f.name,fileIdentity:fileID(f),size:f.size,at:performance.now()};q.fileEvents.push(r);q.fileTasks.push(fileRead.call(f).then(async b=>{r.bytes=b.byteLength;r.sha256=await nativeHex(b)}))}
  if(type==='pagehide'){q.pagehide.push({...row,...snap(),leases:q.leases.map(x=>({...x}))});retainSession('qa-pc-pagehide',q.pagehide)}
 },type==='wheel'?{capture:true,passive:true}:true);
 let seq=0;const eventIds=new WeakMap(),eventArea=e=>{try{return e.storageArea===local?'local':e.storageArea===session?'session':e.storageArea?'other':'unreadable'}catch{return 'unreadable'}};
 const eventRow=(e,phase)=>({sequence:eventIds.get(e),phase,key:e.key,isTrusted:e.isTrusted,area:eventArea(e),newValue:e.key===key||e.key===null?e.newValue:null,oldValue:e.key===key||e.key===null?e.oldValue:null,eventPhase:e.eventPhase,targetIsWindow:e.target===window,currentTargetIsWindow:e.currentTarget===window,origin:location.origin,...snap()});
 addEventListener('storage',e=>{eventIds.set(e,++seq);if(q.storageEvents.length<3000)q.storageEvents.push(eventRow(e,'capture-before-source'));setTimeout(()=>{if(q.storageAfter.length<3000)q.storageAfter.push({sequence:eventIds.get(e),...snap()})},0)},true);
 q.installTail=()=>{if(q.tailInstalled)throw Error('Duplicate tail');q.tailInstalled=true;
  addEventListener('storage',e=>{if(q.storageTail.length<3000)q.storageTail.push(eventRow(e,'capture-after-source'))},true);
  addEventListener('storage',e=>{if(q.storageTail.length<3000)q.storageTail.push(eventRow(e,'noncapture-after-theme'))},false);
  addEventListener('pagehide',e=>{q.pagehideTail.push({trusted:e.isTrusted,target:targetOf(e),currentWindow:e.currentTarget===window,...snap(),leases:q.leases.map(x=>({...x}))});retainSession('qa-pc-pagehide-tail',q.pagehideTail)},true);
 };
 q.addPeer=()=>{if(document.querySelector('#qa-pc-peer'))return;const f=document.createElement('iframe');f.id='qa-pc-peer';f.src='about:blank';f.style.display='none';document.body.append(f)};
 const peer=()=>{const p=document.querySelector('#qa-pc-peer')?.contentWindow;if(!p||p===window||p.document===document)throw Error('Distinct peer absent');return p};
 q.peerOps=ops=>{const p=peer(),a=p.localStorage,rows=[];for(const op of ops){const area=op.area==='session'?p.sessionStorage:a,k=op.key??key,before=area.getItem(k);if(op.clear)area.clear();else if(op.raw===null)area.removeItem(k);else area.setItem(k,op.raw);rows.push({area:op.area??'local',key:op.clear?null:k,before,after:area.getItem(k),rawAfter:a.getItem(key),clear:!!op.clear,at:performance.now()})}return{distinct:p!==window,rows}};
 q.leaseProbe=async()=>{const p=peer();return p.navigator.locks.request(key,{ifAvailable:true},lock=>({distinct:p!==window,acquired:!!lock,name:lock?.name??null}))};
 q.holdPeerLease=()=>new Promise((resolve,reject)=>{const p=peer();p.navigator.locks.request(key,{ifAvailable:true},async lock=>{if(!lock){resolve({distinct:p!==window,acquired:false});return}await new Promise(r=>{q.peerLeaseRelease=()=>{q.peerLeaseRelease=null;r()};resolve({distinct:p!==window,acquired:true,name:lock.name})})}).catch(reject)});
 q.fullQuota=()=>{const a=peer().localStorage,k='qa-pc-padding';let lo=0,hi=12000000,last=null;while(lo<hi){const m=Math.ceil((lo+hi)/2);try{a.setItem(k,'q'.repeat(m));lo=m}catch(e){last=e.name;hi=m-1}}a.setItem(k,'q'.repeat(lo));let next=null;try{a.setItem(k,'q'.repeat(lo+1))}catch(e){next=e.name}return{maxChars:lo,last,next,actualChars:a.getItem(k).length,raw:a.getItem(key)}};
 if(location.pathname===route){const req=LockManager.prototype.request;const retain=(kind,lock)=>{q.leases.push({kind,name:lock?.name??null,at:performance.now(),raw:exact(),reads:q.reads,writes:q.writes.length,pagehide:q.pagehide.length});retainSession('qa-pc-leases',q.leases)};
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
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=function(cb){const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected'),ordinal=shared?++q.ordinal:null,themeNumber=q.themeNumber;
  return raf(ts=>{if(!shared)return cb(ts);let adversary=null;const arm=q.arm;
   if(arm&&ordinal===arm.ordinal&&themeNumber===arm.themeNumber){q.arm=null;if(arm.peer)adversary={peer:q.peerOps(arm.peer)};if(arm.loss){const ext=q.context.getExtension('WEBGL_lose_context');if(!ext)throw Error('Native GL extension absent');q.lossExtension=ext;ext.loseContext();adversary={...adversary,actualLost:q.context.isContextLost()}}}
   const before=snap();let error=null;try{return cb(ts)}catch(e){error=String(e);throw e}finally{q.callbacks.push({src,ordinal,themeNumber,ts,adversary,before,after:snap(),error})}
  });
 };
}
