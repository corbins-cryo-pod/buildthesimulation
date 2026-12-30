// QA-only init. No product hooks. Native callbacks invoked once with original timestamp.
({key,seed,units,denyStartup=false,delayLease=false,traceStorageReads=false,deferredTimer=null})=>{
 if(window!==top||location.origin==='null')return;
 const local=window.localStorage,session=window.sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
 const exact=()=>get.call(local,key),route='/simulations/equipment/06-01/simulator/';
 if(location.pathname===route&&!get.call(session,'qa-seeded')){if(units!==null)set.call(local,key,String.fromCharCode(...units));else if(seed!==null)set.call(local,key,seed);else remove.call(local,key);set.call(session,'qa-seeded','1')}
 const q=window.__qa={reads:0,writes:[],events:[],storageEvents:[],storageAfter:[],draws:{},clear:{},contexts:{},callbacks:[],themeNumber:0,ordinal:0,arm:null,denyRead:denyStartup,nativeFile:[],fileTasks:[],appFile:[],fileGate:null,deferFile:false,blobs:[],blobTasks:[],fetches:[],fetchTasks:[],leaseEvents:[],leaseGate:null,accessorFaults:[],modalOpens:[],nativePagehide:[],readTrace:[],storageOrder:[],storageTraceInstalled:false,themeTimers:[],themeTimerOverflow:false};
 const codeUnits=r=>Array.from({length:r.length},(_,i)=>r.charCodeAt(i));
 // Preserve malformed UTF-16 before every driver-facing payload, including
 // nested storage/callback receipts. Canonical strings are unchanged.
 const malformed=r=>typeof r==='string'&&codeUnits(r).some((v,i,a)=>v>=0xD800&&v<=0xDBFF?!(a[i+1]>=0xDC00&&a[i+1]<=0xDFFF):v>=0xDC00&&v<=0xDFFF&&!(a[i-1]>=0xD800&&a[i-1]<=0xDBFF));
 const marker=r=>({encoding:'UTF16LE-code-units',units:codeUnits(r)});
 q.safe=function safe(v){if(malformed(v))return marker(v);if(Array.isArray(v))return v.map(safe);if(v&&typeof v==='object'){const out={};for(const [k,x] of Object.entries(v)){if(k==='raw'&&malformed(x)){out.raw=null;out.rawMalformed=marker(x)}else out[k]=safe(x)}return out}return v};
 q.raw=exact;q.units=()=>{const r=exact();return r===null?null:codeUnits(r)};
 const digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 const $=id=>document.getElementById(id),rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height}};
 q.dom=()=>{const c=$('gt2-voxel-canvas'),r=$('gt2-voxel');if(!c||!r)return null;const b=rect(c.parentElement),owner=[];
 for(const y of [.2,.5,.8])for(const x of [.2,.5,.8]){const X=b.x+b.w*x,Y=b.y+b.h*y,e=document.elementFromPoint(X,Y);owner.push({x:X,y:Y,id:e?.id??null,isCanvas:e===c})}
 return {display:getComputedStyle(c).display,visibility:getComputedStyle(c).visibility,hidden:c.hidden,aria:c.getAttribute('aria-hidden'),ready:c.dataset.ready??null,canvas:rect(c),parent:b,owner,phase:r.dataset.phase??null,authority:r.dataset.authority??null,graphics:r.dataset.graphics??null,status:$('gt2-voxel-status').textContent,body:$('gt2-voxel-phase').textContent,design:$('gt2-voxel-design-id').textContent,layer:$('gt2-voxel-layer').textContent,metrics:$('gt2-voxel-metrics').textContent,exportDisabled:$('gt2-voxel-export').disabled,repairDisabled:$('gt2-voxel-repair').disabled,importDisabled:$('gt2-voxel-import').disabled,viewDisabled:[...r.querySelectorAll('[data-gt2-view]')].every(b=>b.disabled),controlsDisabled:[...r.querySelectorAll('[data-gt2-act],[data-gt2-edit]')].every(b=>b.disabled),selected:$('gt2-voxel-preset').selectedIndex,modal:$('gt2-voxel-consent').open,theme:document.documentElement.dataset.theme,scroll:{inner:innerWidth,x:scrollX,documentX:document.scrollingElement.scrollLeft,client:document.documentElement.clientWidth,root:document.documentElement.scrollWidth,body:document.body.scrollWidth},nativeLost:q.contexts[c.id]?.isContextLost()??null,dpr:devicePixelRatio,bitmap:[c.width,c.height]}};
 // Observe the actual bound station-key reads; never call an extra getter.
 // Stack provenance is enabled only in the unpaused authority case.
 const eventIDs=new WeakMap();let currentStorageSequence=0;
 Storage.prototype.getItem=function(k){if(this===local&&k===key){q.reads++;if(traceStorageReads&&q.readTrace.length<10000)q.readTrace.push({ordinal:q.reads,at:performance.now(),origin:location.origin,area:'bound-localStorage',key:k,storageSequence:currentStorageSequence,stack:new Error('actual station-key read').stack});if(q.denyRead)throw new DOMException('QA exact saved-read denial','SecurityError')}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this!==local||k!==key)return set.call(this,k,v);const row={raw:String(v),at:performance.now(),error:null};q.writes.push(row);try{return set.call(this,k,v)}catch(e){row.error=e.name;throw e}};
 q.denyFreshAccessor=()=>{const d=Object.getOwnPropertyDescriptor(window,'localStorage');if(!d?.configurable)throw Error('Native accessor not configurable');Object.defineProperty(window,'localStorage',{configurable:true,enumerable:d.enumerable,get(){q.accessorFaults.push({at:performance.now()});throw new DOMException('QA fresh accessor denial','SecurityError')}});try{void window.localStorage;return null}catch(e){return{name:e.name,message:e.message}}};
 // Exact built bundle callsite binds native observer task scheduling and
 // cancellation. No synthetic callback, mutation, render or timer delivery:
 // original native functions receive original delay/arguments, and callback
 // receives native receiver/arguments once. Record unrelated candidates as
 // diagnostic only. No station getter is called by these observations.
 if(traceStorageReads){
  if(!deferredTimer||location.pathname!==route)throw Error('Exact deferred source locator missing');
  const bundle=new URL(deferredTimer.path,location.origin).href;
  const nativeSet=window.setTimeout,nativeClear=window.clearTimeout,scheduled=new Map();
  const siteMatch=(stack,site)=>stack.split('\n').some(line=>{
   const j=line.indexOf(bundle+':');if(j<0)return false;
   const m=line.slice(j+bundle.length+1).match(/^(\d+):(\d+)/);
   return !!m&&+m[1]===site.line&&+m[2]>=site.columnStart&&+m[2]<=site.columnEnd;
  });
  const snap=()=>({at:performance.now(),theme:document.documentElement.dataset.theme,storageSequence:currentStorageSequence,reads:q.reads,writes:q.writes.length,draws:q.draws['gt2-voxel-canvas']??0,clearCount:q.clear['gt2-voxel-canvas']?.length??0,authority:$('gt2-voxel')?.dataset.authority??null,phase:$('gt2-voxel')?.dataset.phase??null});
  const add=row=>{if(q.themeTimers.length>=3000){q.themeTimerOverflow=true;return false}q.themeTimers.push(row);return true};
  window.setTimeout=function(cb,...args){
   if(typeof cb!=='function'||args[0]!==0)return nativeSet.apply(this,[cb,...args]);
   const stack=new Error('native timer schedule').stack,sourceMatch=siteMatch(stack,deferredTimer.schedule);
   if(!sourceMatch){
    if(stack.includes(bundle)&&stack.includes('MutationObserver'))add({sourceMatch:false,stack,scheduled:snap()});
    return nativeSet.apply(this,[cb,...args]);
   }
   const row={sourceMatch,stack,callback:typeof cb==='function'?Function.prototype.toString.call(cb):null,delay:args[0]??null,extraArgs:args.length-1,scheduled:snap(),id:null,cancel:null,deliveries:0,before:null,after:null,error:null};
   if(typeof cb!=='function'||!add(row))return nativeSet.apply(this,[cb,...args]);
   const wrapped=function(...nativeArgs){row.deliveries++;row.before=snap();try{return cb.apply(this,nativeArgs)}catch(e){row.error=String(e);throw e}finally{row.after=snap();scheduled.delete(row.id)}};
   const id=nativeSet.apply(this,[wrapped,...args]);row.id=id;scheduled.set(id,row);return id;
  };
  window.clearTimeout=function(id,...args){const row=scheduled.get(id),stack=row?new Error('native timer cancellation').stack:null;
   const ret=nativeClear.apply(this,[id,...args]);
   if(row){row.cancel={...snap(),stack,sourceMatch:siteMatch(stack,deferredTimer.cancel)};scheduled.delete(id)}
   return ret;
  };
 }
 const originalFetch=window.fetch;
 window.fetch=function(input,...args){const url=typeof input==='string'?new URL(input,location.href).href:input?.url??null,relevant=url?.endsWith('/equipment/06-01/gt2-documentary.glb');const row=relevant?{url,kind:typeof input==='string'?'explicit-string':'request-object',stack:new Error().stack,at:performance.now()}:null;if(row)q.fetches.push(row);const p=originalFetch.call(this,input,...args);if(row)q.fetchTasks.push(p.then(res=>{row.status=res.status;return res.clone().arrayBuffer()}).then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)},e=>row.error=String(e)));return p};
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,fileRead=File.prototype.arrayBuffer;
 URL.createObjectURL=function(obj){const url=create.call(URL,obj);if(obj instanceof Blob){const row={url,type:obj.type,size:obj.size,at:performance.now(),revokedAt:null};q.blobs.push(row);q.blobTasks.push(blobRead.call(obj).then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)},e=>row.error=String(e)))}return url};
 URL.revokeObjectURL=function(url){const ret=revoke.call(URL,url),row=q.blobs.find(x=>x.url===url);if(row)row.revokedAt=performance.now();return ret};
 File.prototype.arrayBuffer=function(){const f=this,row={name:f.name,size:f.size,at:performance.now(),deferred:q.deferFile};q.appFile.push(row);const promise=fileRead.call(f),observe=promise.then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)});q.fileTasks.push(observe);if(!q.deferFile)return promise;q.deferFile=false;return promise.then(async b=>{await observe;await new Promise(resolve=>q.fileGate=resolve);q.fileGate=null;return b})};
 q.evidence=async()=>{await Promise.all([...q.blobTasks,...q.fetchTasks,...q.fileTasks]);return{fetches:q.fetches,blobs:q.blobs,nativeFile:q.nativeFile,appFile:q.appFile}};
 const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const c=ctx.apply(this,args);if(['gt2-voxel-canvas','gt2-model'].includes(this.id)&&args[0]==='webgl2'&&c){q.contexts[this.id]=c;q.draws[this.id]??=0;q.clear[this.id]??=[]}return c};
 for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const o=WebGL2RenderingContext.prototype[name];if(typeof o==='function')WebGL2RenderingContext.prototype[name]=function(...args){const id=this.canvas?.id;if(q.contexts[id]===this)q.draws[id]++;return o.apply(this,args)}}
 const clear=WebGL2RenderingContext.prototype.clearColor;WebGL2RenderingContext.prototype.clearColor=function(...args){const id=this.canvas?.id;if(q.contexts[id]===this&&q.clear[id].length<10000)q.clear[id].push(args);return clear.apply(this,args)};
 for(const type of ['click','pointerdown','pointerup','keydown','input','change','webglcontextlost','webglcontextrestored','pagehide'])addEventListener(type,e=>{const target=e.target,id=target?.id??null,row={type,id,isTrusted:e.isTrusted,act:target?.dataset?.gt2Act??null,view:target?.dataset?.gt2View??null,themeToggle:target instanceof Element&&!!target.closest('[data-theme-toggle]'),x:e.clientX??null,y:e.clientY??null,key:e.key??null,at:performance.now(),nativeLost:q.contexts['gt2-voxel-canvas']?.isContextLost()??null};if(q.events.length<10000)q.events.push(row);
 if((type==='input'||type==='change')&&id==='gt2-voxel-import'&&target.files?.length===1){const f=target.files[0],fr={type,trusted:e.isTrusted,name:f.name,size:f.size,at:performance.now()};q.nativeFile.push(fr);q.fileTasks.push(fileRead.call(f).then(async b=>{fr.bytes=b.byteLength;fr.sha256=await digest(b);fr.prefix=[...new Uint8Array(b).slice(0,8)]}))}
 if(type==='pagehide'){q.nativePagehide.push({...row,raw:exact(),writes:q.writes.length,lease:q.leaseEvents});try{set.call(session,'qa-pagehide',JSON.stringify(q.safe(q.nativePagehide)))}catch{}}},true);
 const show=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(...args){const r=show.apply(this,args);if(this.id==='gt2-voxel-consent')q.modalOpens.push({at:performance.now(),open:this.open});return r};
 const eventArea=e=>{try{return e.storageArea===local?'local':e.storageArea===session?'session':e.storageArea===null?'null':'other'}catch{return 'unreadable'}};
 const storageReceipt=(e,phase)=>{const relevant=e.key===key||e.key===null;return {sequence:eventIDs.get(e)??null,phase,eventPhase:e.eventPhase,targetIsWindow:e.target===window,currentTargetIsWindow:e.currentTarget===window,key:e.key,isTrusted:e.isTrusted,area:eventArea(e),oldValue:relevant?e.oldValue:null,newValue:relevant?e.newValue:null,at:performance.now(),origin:location.origin,raw:exact(),reads:q.reads,traceLength:q.readTrace.length,writes:q.writes.length,draws:q.draws['gt2-voxel-canvas']??0,dom:q.dom()}};
 addEventListener('storage',e=>{eventIDs.set(e,++currentStorageSequence);const row=storageReceipt(e,'capture-before-source');
  if(q.storageEvents.length<3000)q.storageEvents.push(row);if(traceStorageReads&&q.storageOrder.length<3000)q.storageOrder.push(row);
  setTimeout(()=>{if(q.storageAfter.length<3000)q.storageAfter.push({sequence:row.sequence,key:row.key,newValue:row.newValue,area:row.area,raw:exact(),reads:q.reads,writes:q.writes.length,draws:q.draws['gt2-voxel-canvas']??0,dom:q.dom()})},0)},true);
 // Register only after actual station ready: after its capture listener and
 // after the earlier global theme noncapture listener. Passive snapshots of
 // the same trusted event, not substituted events or manually invoked logic.
 q.installStorageTraceTail=()=>{if(!traceStorageReads||q.storageTraceInstalled)throw Error('Storage tail scope/duplicate');q.storageTraceInstalled=true;
  addEventListener('storage',e=>{if(q.storageOrder.length<3000)q.storageOrder.push(storageReceipt(e,'capture-after-source'))},true);
  addEventListener('storage',e=>{if(q.storageOrder.length<3000)q.storageOrder.push(storageReceipt(e,'noncapture-after-theme'))},false);
 };
 q.addPeer=()=>{if(document.querySelector('#qa-peer'))return;const f=document.createElement('iframe');f.id='qa-peer';f.src='about:blank';f.style.display='none';document.body.append(f)};
 const peer=()=>{const p=document.querySelector('#qa-peer')?.contentWindow;if(!p||p===window||p.document===document)throw Error('Distinct peer absent');return p};
 q.peerOps=ops=>{const p=peer(),a=p.localStorage,rows=[];for(const op of ops){const area=op.area==='session'?p.sessionStorage:a,k=op.key??key,before=area.getItem(k);if(op.clear)area.clear();else if(op.raw===null)area.removeItem(k);else area.setItem(k,op.raw);rows.push({area:op.area??'local',key:op.clear?null:k,before,after:area.getItem(k),rawAfter:a.getItem(key),clear:!!op.clear,at:performance.now()})}return{distinct:p.document!==document,rows}};
 q.leaseProbe=async()=>{const p=peer();return p.navigator.locks.request(key,{ifAvailable:true},lock=>({distinct:p.document!==document,acquired:!!lock,name:lock?.name??null}))};
 q.fullQuota=()=>{const a=peer().localStorage,pad='qa-padding';let lo=0,hi=12000000,last=null;while(lo<hi){const m=Math.ceil((lo+hi)/2);try{a.setItem(pad,'q'.repeat(m));lo=m}catch(e){last=e.name;hi=m-1}}a.setItem(pad,'q'.repeat(lo));let next=null;try{a.setItem(pad,'q'.repeat(lo+1))}catch(e){next=e.name}return{maxChars:lo,last,next,actualChars:a.getItem(pad).length,raw:a.getItem(key)}};
 if(delayLease&&location.pathname===route){const req=LockManager.prototype.request;const retain=(kind,l)=>{q.leaseEvents.push({kind,name:l?.name??null,raw:exact(),writes:q.writes.length,pagehide:q.nativePagehide.length});try{set.call(session,'qa-lease',JSON.stringify(q.safe(q.leaseEvents)))}catch{}};LockManager.prototype.request=function(name,options,cb){if(this!==navigator.locks||name!==key)return req.call(this,name,options,cb);return req.call(this,name,options,async l=>{retain('native-offer',l);await new Promise(r=>q.leaseGate=r);retain('delivery',l);const v=await cb(l);retain('returned',l);return v})}};
 addEventListener('bts:viewer-theme',()=>{q.themeNumber++;q.ordinal=0});
 const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=function(cb){const src=Function.prototype.toString.call(cb),shared=src.includes('renderer.render(...last)')&&src.includes('active && last && canvas.isConnected'),ordinal=shared?++q.ordinal:null,themeNumber=q.themeNumber;return raf(ts=>{if(!shared)return cb(ts);let adversary=null;const arm=q.arm;if(arm&&ordinal===arm.ordinal&&themeNumber===arm.themeNumber){q.arm=null;if(arm.peer)adversary={peer:q.peerOps(arm.peer)};if(arm.loss){const gl=q.contexts['gt2-voxel-canvas'],ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('Native GL extension absent');q.lossExtension=ext;ext.loseContext();adversary={...adversary,actualLost:gl.isContextLost()}}}const observe=()=>({reads:q.reads,writes:q.writes.length,draws:{...q.draws},raw:exact(),storageEvents:q.storageEvents.length,nativeLoss:q.events.filter(e=>e.type==='webglcontextlost'&&e.id==='gt2-voxel-canvas'&&e.isTrusted).length,dom:q.dom(),at:performance.now()});const before=observe();let error=null;try{return cb(ts)}catch(e){error=String(e);throw e}finally{q.callbacks.push({src,ts,ordinal,themeNumber,adversary,before,after:observe(),error})}})};
}
