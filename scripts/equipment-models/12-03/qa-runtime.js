// QA observation only. Inject with Chromium add_init_script before source.
(() => {
 const KEY='bts.instrument.12-03.current.v1',route='/equipment-prototypes/12-03/current/index.html';
 if(location.pathname!==route&&location.pathname!=='/equipment-prototypes/12-03/current/'&&location.pathname!=='/qa-peer.html')return;
 const area=localStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,nativeRemove=Storage.prototype.removeItem;
 const q=window.__lsmQA={reads:0,writes:[],events:[],storage:[],frames:[],clears:[],blobs:[],blobTasks:[],fileTasks:[],modals:[],renderer:null,scene:null,camera:null,draws:0,attachCount:0,denyReads:false,denyWrites:false,faults:[]};
 const clock=()=>performance.now(),raw=()=>Reflect.apply(get,area,[KEY]),rect=e=>{const z=e.getBoundingClientRect();return [z.x,z.y,z.width,z.height]};
 const ctxIds=new WeakMap();let nextContext=0;
 const active=()=>{const e=document.activeElement;return e?{tag:e.tagName,id:e.id??null,view:e.dataset?.view??null,asset:e.dataset?.asset??null,owner:e.ownerDocument===document,connected:e.isConnected,canvas:e===document.querySelector('#lsm-model')}:null};
 const wire=(a)=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
 const cam=c=>({uuid:c.uuid,type:c.type,position:c.position.toArray(),quaternion:c.quaternion.toArray(),zoom:c.zoom,matrix:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far});
 const rootNodes=()=>['Original_LSM980_direct','Original_LSM980_history','Detached_analytic_volume'].map(name=>q.scene?.getObjectByName(name));
 const frame=()=>{if(!q.renderer||!q.scene||!q.camera)return null;const c=q.renderer.domElement,h=c.parentElement,st=getComputedStyle(h),gl=q.renderer.getContext();return {documentURL:location.href,timeOrigin:performance.timeOrigin,observedTime:clock(),topDocument:window===top,draw:q.draws,sceneUUID:q.scene.uuid,camera:cam(q.camera),sourceRoots:rootNodes().map(x=>x?{name:x.name,uuid:x.uuid,visible:x.visible,matrix:x.matrixWorld.toArray()}:null),canvas:{id:c.id,same:c===document.querySelector('#lsm-model'),owner:c.ownerDocument===document,connected:c.isConnected,hidden:c.hidden,rect:rect(c),backing:[c.width,c.height],dpr:devicePixelRatio,contextId:ctxIds.get(gl)??null},host:{id:h.id,rect:rect(h),client:[h.clientWidth,h.clientHeight],owner:h.ownerDocument===document,contains:h.contains(c),border:[st.borderTopWidth,st.borderRightWidth,st.borderBottomWidth,st.borderLeftWidth]},contextLost:gl.isContextLost(),theme:document.documentElement.dataset.theme,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]}};
 const dom=()=>{const root=document.querySelector('#custody');if(!root)return null;const out={phase:root.dataset.phase,theme:document.documentElement.dataset.theme,canvasHidden:document.querySelector('#lsm-model').hidden,dataHidden:document.querySelector('#data').hidden,holdHidden:document.querySelector('#hold').hidden,dialog:document.querySelector('#consent').open,asset:[...root.querySelectorAll('[data-asset]')].filter(e=>e.getAttribute('aria-pressed')==='true').map(e=>e.dataset.asset),values:{},controls:{}};for(const id of ['authority','sequence','asset-label','feature','status','hold','plot-caption','grid','plane','fixed','cross','width-x','width-y','width-z','revision','slice-label','replace-status','plaque'])out.values[id]=root.querySelector('#'+id)?.textContent??null;for(const el of root.querySelectorAll('button,input,select'))if(el.id)out.controls[el.id]={disabled:el.disabled,value:el.value??null};return out};
 Storage.prototype.getItem=function(k){if(this===area&&k===KEY){q.reads++;if(q.denyReads){q.faults.push({kind:'controlled-storage-read-denial',at:clock(),raw:raw()});throw new DOMException('Controlled QA denial','SecurityError')}}return Reflect.apply(get,this,arguments)};
 Storage.prototype.setItem=function(k,v){if(this!==area||k!==KEY)return Reflect.apply(set,this,arguments);const z={at:clock(),prior:raw(),raw:String(v),error:null};q.writes.push(z);try{if(q.denyWrites)throw new DOMException('Controlled QA denial','QuotaExceededError');return Reflect.apply(set,this,arguments)}catch(e){z.error=e.name;throw e}finally{z.after=raw();z.afterAt=clock()}};
 Storage.prototype.removeItem=function(k){if(this===area&&k===KEY)q.writes.push({kind:'remove',at:clock(),prior:raw()});return Reflect.apply(nativeRemove,this,arguments)};
 const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
 URL.createObjectURL=function(blob){const url=Reflect.apply(create,this,arguments);if(blob instanceof Blob){const r={url,type:blob.type,size:blob.size,created:clock(),revoked:null};q.blobs.push(r);q.blobTasks.push(blob.arrayBuffer().then(async b=>{r.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');if(r.type==='text/javascript')r.text=new TextDecoder('utf-8',{fatal:true}).decode(b)}))}return url};
 URL.revokeObjectURL=function(url){for(const r of q.blobs)if(r.url===url)r.revoked=clock();return Reflect.apply(revoke,this,arguments)};
 for(const method of ['showModal','close']){const native=HTMLDialogElement.prototype[method];HTMLDialogElement.prototype[method]=function(...args){if(this!==document.querySelector('#consent'))return Reflect.apply(native,this,args);const z={method,at:clock(),url:location.href,timeOrigin:performance.timeOrigin,owner:this.ownerDocument===document,openBefore:this.open,raw:raw(),writes:q.writes.length,error:null};q.modals.push(z);try{return Reflect.apply(native,this,args)}catch(e){z.error=e.name;throw e}finally{z.openAfter=this.open;z.afterAt=clock()}}}
 // Actual default framebuffer clear custody. The value comes from native GL
 // at the clear, not a CSS or scene.color assertion. No state mutation.
 const nativeContext=HTMLCanvasElement.prototype.getContext;let activeDraw=null;
 HTMLCanvasElement.prototype.getContext=function(...args){const gl=Reflect.apply(nativeContext,this,args);
  if(gl&&this===document.querySelector('#lsm-model')&&args[0]==='webgl2'&&!ctxIds.has(gl)){
   const id=++nextContext;ctxIds.set(gl,id);const nativeClear=gl.clear,nativeParam=gl.getParameter,nativeLost=gl.isContextLost,cn=this;
   gl.clear=function(mask){
    const now=clock(),c=Reflect.apply(nativeParam,gl,[gl.COLOR_CLEAR_VALUE]),fb=Reflect.apply(nativeParam,gl,[gl.FRAMEBUFFER_BINDING]);
    const z={id,draw:activeDraw,at:now,documentURL:location.href,timeOrigin:performance.timeOrigin,receiver:this===gl,canvasOwner:gl.canvas===cn&&cn.ownerDocument===document,defaultFramebuffer:fb===null,lost:Reflect.apply(nativeLost,gl,[]),mask,colorType:Object.prototype.toString.call(c),color:[...c],theme:document.documentElement.dataset.theme,returned:false};
    q.clears.push(z);try{const out=Reflect.apply(nativeClear,this,arguments);z.returned=true;return out}finally{z.end=clock()}
   };
  }
  return gl;
 };
 const attach=api=>{const seen=new WeakSet();return Object.freeze({...api,attach(renderer){
  const result=Reflect.apply(api.attach,this,arguments);
  if(!seen.has(renderer)&&renderer.domElement===document.querySelector('#lsm-model')){
   seen.add(renderer);q.attachCount++;const actual=renderer.render;
   renderer.render=function(s,c){const started=clock(),old=activeDraw;activeDraw=q.draws+1;
    try{let out=Reflect.apply(actual,this,arguments);q.renderer=renderer;q.scene=s;q.camera=c;q.draws++;const f=frame();q.frames.push({...f,started,receiver:this===renderer,arity:arguments.length});return out}finally{activeDraw=old}
   };
  }return result
 }})};
 if(Object.hasOwn(window,'BTSViewer'))throw Error('LSM observer too late');
 Object.defineProperty(window,'BTSViewer',{configurable:true,get(){return undefined},set(api){Object.defineProperty(window,'BTSViewer',{configurable:true,value:attach(api),writable:true})}});
 const evIds=new WeakMap(),fileIds=new WeakMap(),nativeArrayBuffer=Blob.prototype.arrayBuffer;let eventID=0,fileID=0;const outside=new WeakMap();
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click','change','input','cancel','keydown','keyup','wheel','scroll','focus','blur','webglcontextlost','webglcontextrestored','pagehide'])window.addEventListener(type,e=>{
  const t=e.target,cn=document.querySelector('#lsm-model');if(!cn)return;
  const id=++eventID;evIds.set(e,id);const path=e.composedPath();
  const r={id,type,at:clock(),eventTime:e.timeStamp,trusted:e.isTrusted,currentWindow:e.currentTarget===window,url:location.href,timeOrigin:performance.timeOrigin,target:t===document?'Document':t===window?'Window':t?.id??null,targetWindow:t===window,active:active(),tag:t?.tagName??null,owner:t?.ownerDocument===document,canvas:t===cn,root:t===document.documentElement,document:t===document,primary:e.isPrimary??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,button:e.button??null,buttons:e.buttons??null,x:e.clientX??null,y:e.clientY??null,key:e.key??null,deltaX:e.deltaX??null,deltaY:e.deltaY??null,deltaMode:e.deltaMode??null,value:t?.value??null,asset:t?.dataset?.asset??null,view:t?.dataset?.view??null,raw:raw(),writes:q.writes.length,reads:q.reads,draws:q.draws,frame:frame(),pathStart:path[0]===t,pathDocument:path.includes(document),pathWindow:path.at(-1)===window};
  if((type==='input'||type==='change')&&t?.id==='import'&&t.files?.length===1){const f=t.files[0];if(!fileIds.has(f))fileIds.set(f,++fileID);r.chooser={id:fileIds.get(f),name:f.name,size:f.size,type:f.type,actualFile:f instanceof File,at:clock()};q.fileTasks.push(Reflect.apply(nativeArrayBuffer,f,[]).then(async b=>{r.chooser.sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');r.chooser.completed=clock()}))}
  if((r.root||r.document)&&['pointermove','pointerup'].includes(type)){r.delivery=null;outside.set(e,{r,t,doc:document})}
  q.events.push(r)
 },{capture:true,passive:true});
 for(const type of ['pointermove','pointerup'])document.addEventListener(type,e=>{const a=outside.get(e);if(a)a.r.delivery={sameEvent:outside.get(e)===a,id:evIds.get(e),target:e.target===a.t,currentDocument:e.currentTarget===a.doc,phase:e.eventPhase,trusted:e.isTrusted,eventTime:e.timeStamp,at:clock()}},{passive:true});
 window.addEventListener('storage',e=>q.storage.push({at:clock(),eventTime:e.timeStamp,url:location.href,timeOrigin:performance.timeOrigin,currentWindow:e.currentTarget===window,trusted:e.isTrusted,area:e.storageArea===area?'local':e.storageArea===sessionStorage?'session':'other',key:e.key,oldValue:e.oldValue,newValue:e.newValue,raw:raw()}),true);
 const textureReceipt=m=>{const c=m?.map?.image;if(!(c instanceof HTMLCanvasElement))return null;return {width:c.width,height:c.height,rgba:wire(c.getContext('2d').getImageData(0,0,c.width,c.height).data),id:c.id||null}};
 q.geometry=(which='all',withBytes=true)=>{let f=frame();if(!f)return null;const roots=rootNodes(),out=[],attrs={},seen=new Set();
  for(let root of roots){if(!root)throw Error('Original LSM root missing');if(which!=='all'&&root.name!==which)continue;
   root.traverse(o=>{let kind=o.isMesh?'mesh':o.isLine?'line':'group';let entry={root:root.name,kind,name:o.name,uuid:o.uuid,parent:o.parent?.uuid??null,parentName:o.parent?.name??null,world:o.matrixWorld.toArray(),local:o.matrix.toArray(),visible:o.visible};
    if(kind!=='group'){let g=o.geometry,m=o.material;entry.geometry=g.uuid;entry.material={name:m.name,color:m.color.toArray(),opacity:m.opacity,transparent:m.transparent,side:m.side,depthWrite:m.depthWrite,depthTest:m.depthTest,metalness:m.metalness??null,roughness:m.roughness??null,texture:withBytes?textureReceipt(m):null};
     if(withBytes&&!seen.has(g.uuid)){seen.add(g.uuid);attrs[g.uuid]={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{dtype:a.array.constructor.name,itemSize:a.itemSize,count:a.count,bytes:wire(a.array)}])),index:g.index?{dtype:g.index.array.constructor.name,count:g.index.count,bytes:wire(g.index.array)}:null}}
    }out.push(entry)
   })
  }return {frame:f,objects:out,attrs,withBytes}
 };
 q.rayAt=async(x,y)=>{
  // Same exact vendor import specifier as source, already cached by native module
  // graph. No app-private picker is called or exposed.
  const T=await import('/vendor/three/three.module.js'),f=frame(),roots=rootNodes(),active=roots.find(r=>r?.visible);if(!f||!active)return null;
  const [rx,ry,w,h]=f.canvas.rect,owned=document.elementFromPoint(x,y)===q.renderer.domElement;
  if(!owned||x<rx||x>=rx+w||y<ry||y>=ry+h)return {point:[x,y],owned,hit:null,frame:f};
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x-rx)/w-1,1-2*(y-ry)/h),q.camera);
  for(const h of ray.intersectObject(active,true)){if(!h.object.isMesh)continue;let visible=true;for(let n=h.object;n;n=n.parent){if(!n.visible){visible=false;break}}if(!visible)continue;const o=h.object;return {point:[x,y],owned,frame:f,hit:{root:active.name,name:o.name,parent:o.parent?.name,uuid:o.uuid,geometry:o.geometry.uuid,point:h.point.toArray(),distance:h.distance,faceIndex:h.faceIndex}}}
  return {point:[x,y],owned,frame:f,hit:null}
 };
 q.plot=()=>{const c=document.querySelector('#plot');return {width:c.width,height:c.height,rgba:wire(c.getContext('2d').getImageData(0,0,c.width,c.height).data)}};
 q.profile=()=>[...document.querySelector('#profiles').children].map(n=>({tag:n.tagName,attributes:Object.fromEntries([...n.attributes].map(a=>[a.name,a.value])),text:n.textContent}));
 q.audit=async()=>{await Promise.all([...q.blobTasks,...q.fileTasks]);const l=await navigator.locks.query();return {url:location.href,timeOrigin:performance.timeOrigin,at:clock(),raw:raw(),writes:structuredClone(q.writes),reads:q.reads,draws:q.draws,attachCount:q.attachCount,active:active(),frame:frame(),dom:dom(),events:structuredClone(q.events),storage:structuredClone(q.storage),modals:structuredClone(q.modals),blobs:structuredClone(q.blobs),faults:structuredClone(q.faults),lease:{held:l.held.filter(x=>x.name===KEY),pending:l.pending.filter(x=>x.name===KEY)},lastClear:q.clears.at(-1)??null}};
})();
