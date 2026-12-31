// QA-only native observation. Source functions, bytes and native renderer are not replaced.
({key,seed,seedEnabled=false,denied=false,aba=false})=>{
 if(window!==top||location.origin==='null')return;
 const local=window.localStorage,session=window.sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,raw=()=>get.call(local,key),route='/equipment-prototypes/06-04/current/';
 if(seedEnabled&&location.pathname===route&&!get.call(session,'f4-qa-seeded')){if(seed!==null)set.call(local,key,seed);else remove.call(local,key);set.call(session,'f4-qa-seeded','1')}
 const q=window.__f4qa={seq:0,events:[],writes:[],storage:[],external:[],denials:[],reads:0,files:[],gates:{},modal:[],leases:[],draws:0,clears:[],contexts:[],renderCalls:0,blobs:[]};
 const ordinal=()=>++q.seq,at=()=>performance.now(),root=()=>document.querySelector('#custody'),canvas=()=>document.querySelector('#f4-model'),dialog=()=>document.querySelector('#consent'),txt=id=>document.getElementById(id)?.textContent??null,units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
 const fileIdentity=new WeakMap();
 const sourceIds=['clearance-select','clearance-cycle','clearance-inspect','clearance-reset','slice-orientation','slice-spacing','slice-placement','slice-elevation','slice-support','slice-index','slice-next','slice-inspect','slice-reset'];
 const state=()=>{const v=raw(),r=root();return{
  url:location.href,raw:v,rawUnits:units(v),phase:r?.dataset.phase??null,authority:txt('authority')==='Exclusive virtual writer lease',authorityText:txt('authority'),modal:dialog()?.open??false,hidden:canvas()?.hidden??null,dataHidden:document.querySelector('#data')?.hidden??null,plaqueHidden:document.querySelector('#plaque')?.hidden??null,holdHidden:document.querySelector('#hold')?.hidden??null,
  controls:Object.fromEntries([...document.querySelectorAll('#custody button,#custody input,#custody select')].map(e=>[e.id||(e.dataset.asset?'asset:'+e.dataset.asset:'view:'+e.dataset.view),!!e.disabled])),
  actionDisabled:sourceIds.every(x=>document.getElementById(x)?.disabled===true),
  exportDisabled:document.querySelector('#download')?.disabled??null,importDisabled:document.querySelector('#import')?.disabled??null,newDisabled:document.querySelector('#new')?.disabled??null,forensicDisabled:document.querySelector('#forensic')?.disabled??null,
  labels:Object.fromEntries(['asset-label','feature','status','authority','sequence','clearance-status','clearance-faces','clearance-revision','slice-index-label','envelope-limit','envelope-faces','occupied','slice-mid','section-area','contacts','revision','replace-status'].map(x=>[x,txt(x)])),values:Object.fromEntries(sourceIds.filter(x=>document.getElementById(x)?.value!==undefined&&document.getElementById(x)?.tagName!=='BUTTON').map(x=>[x,document.getElementById(x).value])),
  draws:q.draws,writes:q.writes.length,reads:q.reads,renderCalls:q.renderCalls,contextCount:q.contexts.length,nativeLost:q.contexts[0]?.isContextLost()??null,theme:document.documentElement.dataset.theme??'light'
 }};
 q.snap=()=>({...state(),ordinal:q.seq,at:at()});
 q.externalWrite=v=>{q.external.push({before:raw(),raw:v,ordinal:ordinal(),at:at()});return v===null?remove.call(local,key):set.call(local,key,v)};
 Storage.prototype.getItem=function(k){if(this===local&&k===key){q.reads++;if(denied){q.denials.push({key:k,ordinal:ordinal(),at:at()});throw new DOMException('QA saved read denial','SecurityError')}}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this!==local||k!==key)return set.call(this,k,v);const before=raw(),o=ordinal(),r=set.call(this,k,v),after=raw();q.writes.push({before,raw:String(v),readback:after,rawUnits:units(after),ordinal:o,at:at(),authority:state().authority,modal:dialog()?.open??false,stack:new Error().stack});return r};
 for(const type of ['click','input','change','cancel','focus','blur','pointerdown','pointerup','pointercancel','lostpointercapture','pointermove','wheel','webglcontextlost','webglcontextrestored']){
  window.addEventListener(type,e=>{if(type==='pointermove'&&e.buttons===0)return;const t=e.target,o=ordinal();if(t?.id==='import'&&type==='change'&&e.isTrusted)for(const [i,f] of [...t.files].entries())fileIdentity.set(f,{ordinal:o,index:i,name:f.name,size:f.size});q.events.push({type,ordinal:o,at:at(),trusted:e.isTrusted,targetWindow:t===window,id:t?.id??null,tag:t?.tagName??null,asset:t?.dataset?.asset??null,view:t?.dataset?.view??null,value:t?.id==='import'?null:t?.value??null,x:e.clientX??null,y:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,files:t?.id==='import'?[...t.files].map(f=>({name:f.name,size:f.size})):null,...state()})},true)
 }
 window.addEventListener('storage',e=>{const row={ordinal:ordinal(),at:at(),trusted:e.isTrusted,local:e.storageArea===local,key:e.key,oldValue:e.oldValue,newValue:e.newValue,current:raw()};q.storage.push(row);
  if(aba&&Object.hasOwn(q,'restoreRaw')&&row.trusted&&row.local&&row.key===key){const v=q.restoreRaw;delete q.restoreRaw;q.externalWrite(v);row.controlledRestore=raw()}
 },true);
 const departureEvents=new WeakMap();let departureArm=null;
 const pagehide=(stage,e)=>{
  if(stage==='before')departureEvents.set(e,ordinal());
  const eventId=departureEvents.get(e);if(stage==='after')ordinal();
  const row={stage,trusted:e.isTrusted,persisted:e.persisted,eventId,currentWindow:e.currentTarget===window,targetWindow:e.target===window,targetDocument:e.target===document,eventPhase:e.eventPhase,armOrdinal:departureArm?.ordinal??null,...q.snap()};
  if(stage==='after'&&location.pathname===route)set.call(session,'f4-qa-last-depart',JSON.stringify(row));
  console.debug('F4-QA-PAGEHIDE '+JSON.stringify(row))
 };
 window.addEventListener('pagehide',e=>pagehide('before',e),true);
 q.armDeparture=()=>{
  if(departureArm||location.pathname!==route||state().phase!=='ready'||!state().authority||state().hidden)throw Error('Late departure observer requires admitted ready source');
  ordinal();departureArm=q.snap();
  // Register on the same Window capture target only after the source's
  // ready state: early init listeners did not witness post-source state.
  window.addEventListener('pagehide',e=>pagehide('after',e),{capture:true,once:true});
  return departureArm
 };
 const open=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(...args){const v=open.apply(this,args);if(this.id==='consent')q.modal.push({type:'open',ordinal:ordinal(),at:at(),text:txt('consent-text'),...state()});return v};
 HTMLDialogElement.prototype.close=function(...args){const v=close.apply(this,args);if(this.id==='consent')q.modal.push({type:'close',ordinal:ordinal(),at:at(),...state()});return v};
 const locks=navigator.locks,request=locks?.request;
 if(request)locks.request=function(name,options,cb){if(name!==key)return request.call(this,name,options,cb);const row={name,options,requested:ordinal(),granted:null,released:null};q.leases.push(row);return request.call(this,name,options,async lock=>{row.granted=!!lock;row.callback=ordinal();try{return await cb(lock)}finally{row.released=ordinal()}})};
 const fileRead=File.prototype.arrayBuffer,digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 const createURL=URL.createObjectURL,revokeURL=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,blobTasks=[];
 URL.createObjectURL=function(value){const url=createURL.call(this,value);if(value instanceof Blob){const row={url,mime:value.type,size:value.size,ordinal:ordinal(),revoked:null};q.blobs.push(row);blobTasks.push(blobRead.call(value).then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)}))}return url};
 URL.revokeObjectURL=function(url){const result=revokeURL.call(this,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revoked=ordinal();return result};
 q.blobSettled=()=>Promise.all(blobTasks);
 File.prototype.arrayBuffer=function(){const f=this,row={name:f.name,size:f.size,ordinal:ordinal(),defer:q.gates[f.name]==='arm',selection:fileIdentity.get(f)??null};q.files.push(row);const p=fileRead.call(f);
  if(row.defer)q.gates[f.name]='reading';
  return p.then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b);row.nativeResolved=ordinal();if(row.defer)try{await new Promise((resolve,reject)=>q.gates[f.name]={resolve,reject})}catch(e){row.rejected=true;row.delivered=ordinal();throw e}row.rejected=false;row.delivered=ordinal();return b})
 };
 q.release=(n,no=false)=>{const g=q.gates[n];if(!g||typeof g.resolve!=='function')throw Error('File not awaiting');no?g.reject(Error('QA external stale rejection')):g.resolve()};
 const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const c=context.call(this,type,...args);if(this.id==='f4-model'&&type==='webgl2'&&c&&!q.contexts.includes(c))q.contexts.push(c);return c};
 const proto=WebGL2RenderingContext.prototype;
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=proto[n];if(typeof f==='function')proto[n]=function(...args){if(this.canvas?.id==='f4-model')q.draws++;return f.apply(this,args)}}
 const clear=proto.clear;proto.clear=function(mask){if(this.canvas?.id==='f4-model'&&(mask&this.COLOR_BUFFER_BIT))q.clears.push({ordinal:ordinal(),rgba:[...this.getParameter(this.COLOR_CLEAR_VALUE)]});return clear.call(this,mask)};
 q.loss=()=>{q.lossExtension=q.contexts[0].getExtension('WEBGL_lose_context');if(!q.lossExtension)throw Error('Native WebGL loss unavailable');q.lossExtension.loseContext()};
 q.restore=()=>q.lossExtension.restoreContext();
 // Observe the actual renderer at the existing shared attach boundary; native
 // constructors, real WebGL and station's outer exact authority guard stay intact.
 let facade,liveScene=null;const captured=new WeakSet();
 Object.defineProperty(window,'BTSViewer',{configurable:true,get(){return facade},set(v){
  if(facade)throw Error('duplicate shared viewer publication');facade=Object.freeze({...v,attach(r){const out=v.attach(r);if(r?.domElement?.id==='f4-model'&&!captured.has(r)){
   captured.add(r);const call=r.render.bind(r);r.render=function(scene,camera){const before=q.draws,result=call(scene,camera);q.renderCalls++;if(q.draws>before)liveScene={renderer:r,scene,camera,ordinal:q.seq};return result}
  }return out}})
 }});
 const selected=()=>{
  if(!liveScene)return null;const {scene}=liveScene,root=scene.children.find(o=>o.isGroup&&o.children.some(x=>x.name==='Original_Form4_direct'));
  if(!root)throw Error('Native renderer source roster unavailable');
  const all=root.children.filter(x=>['Original_Form4_direct','Original_Form4_history','Authored nominal maximum build volume','Authored magnified coupon ten times'].includes(x.name)),active=all.filter(x=>x.visible);
  if(all.length!==4||active.length!==1)throw Error('Native exclusive source visibility unavailable');
  return {root,node:active[0],asset:({'Original_Form4_direct':'direct','Original_Form4_history':'history','Authored nominal maximum build volume':'build','Authored magnified coupon ten times':'coupon'})[active[0].name],all}
 };
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
 const attributeDigest=async a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:await digest(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
 q.scene=async()=>{const sel=selected();if(!sel)return null;const {scene,camera,renderer,ordinal:renderOrdinal}=liveScene,meshes=[];sel.node.traverse(x=>{if(x.isMesh&&visible(x))meshes.push(x)});
  const roster=[];for(const o of meshes){const m=o.material,g=o.geometry;roster.push({name:o.name,parent:o.parent.name,uuid:o.uuid,matrix:o.matrixWorld.elements.slice(),position:await attributeDigest(g.attributes.position),index:await attributeDigest(g.index),normal:await attributeDigest(g.attributes.normal),uv:await attributeDigest(g.attributes.uv),material:{name:m.name??'',color:m.color?.toArray()??null,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,flatShading:m.flatShading??false,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height}:null}})}
  return {asset:sel.asset,visibility:sel.all.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),raw:raw(),camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),zoom:camera.zoom,backing:[renderer.domElement.width,renderer.domElement.height],framebuffer:[renderer.getContext().drawingBufferWidth,renderer.getContext().drawingBufferHeight],glViewport:[...renderer.getContext().getParameter(renderer.getContext().VIEWPORT)],nativeMatte:scene.background?.getHexString()??null,rendererCanvas:renderer.domElement===canvas(),renderOrdinal,roster}
 };
 q.hitAt=async(x,y)=>{const sel=selected();if(!sel)return null;const b=canvas().getBoundingClientRect();if(x<b.left||x>b.right||y<b.top||y>b.bottom)return null;
  const T=await import('/vendor/three/three.module.js'),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),liveScene.camera);
  for(const h of ray.intersectObject(sel.node,true)){if(visible(h.object)&&h.object.isMesh)return {asset:sel.asset,name:h.object.name,parent:h.object.parent.name,uuid:h.object.uuid,faceIndex:h.faceIndex,point:h.point.toArray(),distance:h.distance}}return null
 };
 q.project=async v=>{const T=await import('/vendor/three/three.module.js'),n=new T.Vector3(...v).project(liveScene.camera),b=canvas().getBoundingClientRect();return [b.left+(n.x+1)*b.width/2,b.top+(1-n.y)*b.height/2]};
 q.geometry=()=>{const box=e=>{const b=e.getBoundingClientRect();return{x:b.left,y:b.top,width:b.width,height:b.height,clientWidth:e.clientWidth,clientHeight:e.clientHeight}};return{host:box(document.getElementById('f4-host')),canvas:box(canvas()),viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.body.scrollWidth]}};
 q.plot=async()=>{const o=document.getElementById('slice-plot'),g=o.getContext('2d');return{width:o.width,height:o.height,rgbaSha256:await digest(g.getImageData(0,0,o.width,o.height).data)}};
 q.evidence=()=>({snapshot:q.snap(),events:q.events,writes:q.writes,storage:q.storage,external:q.external,denials:q.denials,files:q.files,modal:q.modal,leases:q.leases,clears:q.clears,blobs:q.blobs});
}
