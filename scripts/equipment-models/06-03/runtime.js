// QA observation only. Calls are native; explicit peer/GL/deferred stimuli are recorded separately.
({key,seed,denied=false,aba=false})=>{
 if(window!==top||location.origin==='null')return;
 const local=window.localStorage,session=window.sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
 const raw=()=>get.call(local,key),route='/equipment-prototypes/06-03/current/';
 if(location.pathname===route&&!get.call(session,'lx-qa-seeded')){if(seed!==null)set.call(local,key,seed);else remove.call(local,key);set.call(session,'lx-qa-seeded','1')}
 const q=window.__lxqa={seq:0,events:[],writes:[],storage:[],external:[],denials:[],reads:0,files:[],gates:{},modal:[],leases:[],draws:0,clears:[],contexts:[]};
 const ordinal=()=>++q.seq,at=()=>performance.now(),root=()=>document.querySelector('#lx-current'),canvas=()=>document.querySelector('#lx-model'),dialog=()=>document.querySelector('#lx-consent');
 const state=()=>({url:location.href,raw:raw(),phase:root()?.dataset.phase??null,authority:root()?.dataset.authority??null,graphics:root()?.dataset.graphics??null,modal:dialog()?.open??false,hidden:canvas()?.hidden??null,ready:canvas()?.dataset.ready??null,controlsDisabled:[...document.querySelectorAll('#lx-current [data-lx-action],#lx-current [data-lx-edit],#lx-current [data-lx-view]')].every(e=>e.disabled),actionControlsDisabled:[...document.querySelectorAll('#lx-current [data-lx-action],#lx-current [data-lx-edit],#lx-current [data-lx-point]')].every(e=>e.disabled),exportDisabled:document.querySelector('#lx-export')?.disabled??null,repairDisabled:document.querySelector('#lx-repair')?.disabled??null,reportDisabled:document.querySelector('#lx-report')?.disabled??null,resumeDisabled:document.querySelector('[data-lx-action=resume]')?.disabled??null,recoverDisabled:document.querySelector('[data-lx-action=recover]')?.disabled??null,status:document.querySelector('#lx-status')?.textContent??null,draws:q.draws,writes:q.writes.length,reads:q.reads,contextCount:q.contexts.length,nativeLost:q.contexts[0]?.isContextLost()??null});
 q.snap=()=>({...state(),ordinal:q.seq,at:at()});
 q.externalWrite=v=>{q.external.push({before:raw(),raw:v,ordinal:ordinal(),at:at()});return v===null?remove.call(local,key):set.call(local,key,v)};
 Storage.prototype.getItem=function(k){if(this===local&&k===key){q.reads++;if(denied){q.denials.push({key:k,ordinal:ordinal(),at:at()});throw new DOMException('QA saved read denial','SecurityError')}}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===local&&k===key)q.writes.push({before:raw(),raw:String(v),ordinal:ordinal(),at:at(),authority:root()?.dataset.authority??null,modal:dialog()?.open??false});return set.call(this,k,v)};
 for(const type of ['click','input','change','cancel','pointerdown','pointerup','pointercancel','lostpointercapture','webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{
  const t=e.target;q.events.push({type,ordinal:ordinal(),at:at(),trusted:e.isTrusted,id:t?.id??null,tag:t?.tagName??null,action:t?.dataset?.lxAction??null,edit:t?.dataset?.lxEdit??null,value:t?.value??null,x:e.clientX??null,y:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,button:e.button??null,buttons:e.buttons??null,files:t?.id==='lx-file'?[...t.files].map(f=>({name:f.name,size:f.size})):null,...state()})
 },true);
 window.addEventListener('storage',e=>{const r={ordinal:ordinal(),at:at(),trusted:e.isTrusted,local:e.storageArea===local,key:e.key,oldValue:e.oldValue,newValue:e.newValue,current:raw()};q.storage.push(r);
  if(aba&&q.restoreRaw!==undefined&&r.trusted&&r.local&&r.key===key){const v=q.restoreRaw;delete q.restoreRaw;q.externalWrite(v);r.controlledRestore=raw()}
 },true);
 window.addEventListener('pagehide',e=>console.debug('LX-QA-PAGEHIDE '+JSON.stringify({trusted:e.isTrusted,persisted:e.persisted,...q.snap()})),true);
 const open=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(...args){const v=open.apply(this,args);if(this.id==='lx-consent')q.modal.push({type:'open',ordinal:ordinal(),at:at(),text:document.querySelector('#lx-consent-text')?.textContent,...state()});return v};
 HTMLDialogElement.prototype.close=function(...args){const v=close.apply(this,args);if(this.id==='lx-consent')q.modal.push({type:'close',ordinal:ordinal(),at:at(),...state()});return v};
 const locks=navigator.locks,request=locks?.request;
 if(request)locks.request=function(name,options,cb){if(name!==key)return request.call(this,name,options,cb);const row={name,options,requested:ordinal(),granted:null,released:null};q.leases.push(row);return request.call(this,name,options,async lock=>{row.granted=!!lock;row.callback=ordinal();try{return await cb(lock)}finally{row.released=ordinal()}})};
 const fileRead=File.prototype.arrayBuffer,digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 // Record native Blob URLs at creation/revocation without changing native bytes.
 const createURL=URL.createObjectURL,revokeURL=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,blobTasks=[];
 q.blobs=[];
 URL.createObjectURL=function(value){const url=createURL.call(this,value);if(value instanceof Blob){const row={url,mime:value.type,size:value.size,ordinal:ordinal(),revoked:null};q.blobs.push(row);blobTasks.push(blobRead.call(value).then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)}))}return url};
 URL.revokeObjectURL=function(url){const result=revokeURL.call(this,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revoked=ordinal();return result};
 q.blobSettled=()=>Promise.all(blobTasks);
 File.prototype.arrayBuffer=function(){const f=this,row={name:f.name,size:f.size,ordinal:ordinal(),defer:q.gates[f.name]==='arm',selection:[...document.querySelector('#lx-file').files].map(x=>({name:x.name,size:x.size,same:x===f}))};q.files.push(row);const p=fileRead.call(f);if(row.defer)q.gates[f.name]='reading';
  return p.then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b);row.nativeResolved=ordinal();if(row.defer)try{await new Promise((resolve,reject)=>q.gates[f.name]={resolve,reject})}catch(e){row.rejected=true;row.delivered=ordinal();throw e}row.rejected=false;row.delivered=ordinal();return b})
 };
 q.release=(n,no=false)=>{const g=q.gates[n];if(!g||typeof g.resolve!=='function')throw Error('File not awaiting');no?g.reject(Error('QA external stale rejection')):g.resolve()};
 const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const c=context.call(this,type,...args);if(this.id==='lx-model'&&type==='webgl2'&&c&&!q.contexts.includes(c))q.contexts.push(c);return c};
 const proto=WebGL2RenderingContext.prototype;
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=proto[n];if(typeof f==='function')proto[n]=function(...args){if(this.canvas?.id==='lx-model')q.draws++;return f.apply(this,args)}}
 const clear=proto.clear;proto.clear=function(mask){if(this.canvas?.id==='lx-model'&&(mask&this.COLOR_BUFFER_BIT))q.clears.push({ordinal:ordinal(),rgba:[...this.getParameter(this.COLOR_CLEAR_VALUE)]});return clear.call(this,mask)};
 q.loss=()=>q.contexts[0].getExtension('WEBGL_lose_context').loseContext();
 q.evidence=()=>({snapshot:q.snap(),events:q.events,writes:q.writes,storage:q.storage,external:q.external,denials:q.denials,files:q.files,modal:q.modal,leases:q.leases,clears:q.clears,blobs:q.blobs});
}
