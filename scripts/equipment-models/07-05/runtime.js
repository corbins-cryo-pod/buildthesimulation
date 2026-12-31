// QA-only native observation. Source functions, bytes and native renderer are not replaced.
({key,seed,seedEnabled=false,denied=false,aba=false,focusEvidence=false,viewportEvidence=false})=>{
 if(window!==top||location.origin==='null')return;
 const local=window.localStorage,session=window.sessionStorage,get=Storage.prototype.getItem,set=Storage.prototype.setItem,remove=Storage.prototype.removeItem,raw=()=>get.call(local,key),route='/equipment-prototypes/07-05/current/';
 if(seedEnabled&&location.pathname===route&&!get.call(session,'s3mask-qa-seeded')){if(seed!==null)set.call(local,key,seed);else remove.call(local,key);set.call(session,'s3mask-qa-seeded','1')}
 const q=window.__s3maskqa={seq:0,events:[],writes:[],storage:[],external:[],denials:[],reads:0,files:[],gates:{},modal:[],leases:[],draws:0,clears:[],contexts:[],renderCalls:0,blobs:[],focusDraws:[],viewportRenderEvidence:[]};
 const ordinal=()=>++q.seq,at=()=>performance.now(),root=()=>document.querySelector('#s3mask-custody'),canvas=()=>document.querySelector('#s3mask-model'),dialog=()=>document.querySelector('#s3mask-consent'),txt=id=>document.getElementById(id)?.textContent??null,units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
 const fileIdentity=new WeakMap();
 const sourceIds=['frame','well','policy','advance','rewind','reset','seal'].map(x=>'s3mask-'+x);
 const state=()=>{const v=raw(),r=root();return{
  url:location.href,raw:v,rawUnits:units(v),phase:r?.dataset.phase??null,viewportState:r?.dataset.viewport??null,canvasReady:canvas()?.dataset.ready??null,authority:r?.dataset.authority==='true',graphics:r?.dataset.graphics==='true',authorityText:txt('s3mask-lease-label'),modal:dialog()?.open??false,hidden:canvas()?.hidden??null,dataHidden:document.querySelector('#s3mask-chart')?.hidden??null,plaqueHidden:document.querySelector('#s3mask-plaque')?.hidden??null,
  controls:Object.fromEntries([...document.querySelectorAll('#s3mask-custody button,#s3mask-custody input,#s3mask-custody select')].map(e=>[e.id||(e.dataset.s3maskAsset?'asset:'+e.dataset.s3maskAsset:e.dataset.s3maskRegion?'region:'+e.dataset.s3maskRegion:'view:'+e.dataset.s3maskView),!!e.disabled])),
  actionDisabled:sourceIds.every(x=>document.getElementById(x)?.disabled===true)&&[...document.querySelectorAll('[data-s3mask-region]')].every(x=>x.disabled===true),
  reportDisabled:document.querySelector('#s3mask-report')?.disabled,exportDisabled:document.querySelector('#s3mask-download')?.disabled??null,importDisabled:document.querySelector('#s3mask-file')?.disabled??null,repairDisabled:document.querySelector('#s3mask-repair')?.disabled??null,
  labels:Object.fromEntries(['fixture','region','region-status','region-marked','region-fraction','region-area','frame-label','selection','policy-label','mask-observed','mask-marked','mask-fraction','mask-coverage','mask-range','sequence','source','field','lease-label','feature','status'].map(x=>[x,txt('s3mask-'+x)])),
  values:Object.fromEntries(['frame','well','policy'].map(x=>[x,document.getElementById('s3mask-'+x)?.value??null])),
  draws:q.draws,writes:q.writes.length,reads:q.reads,renderCalls:q.renderCalls,contextCount:q.contexts.length,nativeLost:q.contexts[0]?.isContextLost()??null,theme:document.documentElement.dataset.theme??'light',visibility:document.visibilityState,focused:document.hasFocus()
 }};
 q.snap=()=>({...state(),ordinal:q.seq,at:at()});
 q.externalWrite=v=>{q.external.push({before:raw(),raw:v,ordinal:ordinal(),at:at()});return v===null?remove.call(local,key):set.call(local,key,v)};
 Storage.prototype.getItem=function(k){if(this===local&&k===key){q.reads++;if(denied){q.denials.push({key:k,ordinal:ordinal(),at:at()});throw new DOMException('QA saved read denial','SecurityError')}}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this!==local||k!==key)return set.call(this,k,v);const before=raw(),o=ordinal(),r=set.call(this,k,v),after=raw();q.writes.push({before,raw:String(v),readback:after,rawUnits:units(after),ordinal:o,at:at(),authority:state().authority,modal:dialog()?.open??false,stack:new Error().stack});return r};
 for(const type of ['click','input','change','cancel','focus','blur','pointerdown','pointerup','pointercancel','lostpointercapture','pointermove','wheel','scroll','resize','webglcontextlost','webglcontextrestored']){
  window.addEventListener(type,e=>{const t=e.target,o=ordinal();if(t?.id==='s3mask-file'&&type==='change'&&e.isTrusted)for(const [i,f] of [...t.files].entries())fileIdentity.set(f,{ordinal:o,index:i,name:f.name,size:f.size,lastModified:f.lastModified,type:f.type});q.events.push({type,ordinal:o,at:at(),trusted:e.isTrusted,targetWindow:t===window,targetDocument:t===document,id:t?.id??null,tag:t?.tagName??null,asset:t?.dataset?.s3maskAsset??null,view:t?.dataset?.s3maskView??null,region:t?.dataset?.s3maskRegion??null,value:t?.id==='s3mask-file'?null:t?.value??null,x:e.clientX??null,y:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,canvasTarget:t===canvas()&&t?.ownerDocument===document&&t?.isConnected===true,pointOwner:Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)&&document.elementFromPoint(e.clientX,e.clientY)===canvas(),...(focusEvidence?{witness:q.focusWitness?.()??null}:{}),files:t?.id==='s3mask-file'?[...t.files].map(f=>({name:f.name,size:f.size,lastModified:f.lastModified,type:f.type})):null,...state()})},true)
 }
 document.addEventListener('visibilitychange',e=>q.events.push({type:e.type,ordinal:ordinal(),at:at(),trusted:e.isTrusted,targetDocument:e.target===document,visibility:document.visibilityState,documentHidden:document.hidden,...(focusEvidence?{witness:q.focusWitness?.()??null}:{}),...state()}),true);
 window.addEventListener('storage',e=>{const row={ordinal:ordinal(),at:at(),trusted:e.isTrusted,local:e.storageArea===local,key:e.key,oldValue:e.oldValue,newValue:e.newValue,current:raw()};q.storage.push(row);
  if(aba&&Object.hasOwn(q,'restoreRaw')&&row.trusted&&row.local&&row.key===key){const v=q.restoreRaw;delete q.restoreRaw;q.externalWrite(v);row.controlledRestore=raw()}
 },true);
 const pagehideEvents=new WeakMap();const pagehide=(stage,e)=>{if(!pagehideEvents.has(e))pagehideEvents.set(e,ordinal());const row={stage,eventToken:pagehideEvents.get(e),eventPhase:e.eventPhase,sourceURL:location.href,trusted:e.isTrusted,persisted:e.persisted,targetWindow:e.target===window,targetDocument:e.target===document,currentWindow:e.currentTarget===window,armedOrdinal:q.pagehideArmed?.ordinal??null,...q.snap(),ordinal:ordinal(),at:at()};if(stage==='after'&&location.pathname===route)set.call(session,'s3mask-qa-last-depart',JSON.stringify(row));console.debug('S3MASK-QA-PAGEHIDE '+JSON.stringify(row))};
 // Early capture is installed before product boot. The exact same-target
 // late capture is armed only after the real source-ready lifecycle listener.
 window.addEventListener('pagehide',e=>pagehide('before',e),true);
 q.pagehideArmed=null;q.installLatePagehide=()=>{if(q.pagehideArmed||location.pathname!==route||root()?.dataset.phase!=='ready'||root()?.dataset.authority!=='true'||!window.s3maskInspection?.scene())throw Error('Exact source-ready pagehide target unavailable');q.pagehideArmed={...q.snap(),ordinal:ordinal(),at:at()};window.addEventListener('pagehide',e=>pagehide('after',e),true);return q.pagehideArmed};

 const open=HTMLDialogElement.prototype.showModal,close=HTMLDialogElement.prototype.close;
 HTMLDialogElement.prototype.showModal=function(...args){const v=open.apply(this,args);if(this.id==='s3mask-consent')q.modal.push({type:'open',ordinal:ordinal(),at:at(),text:txt('s3mask-consent-text'),...state()});return v};
 HTMLDialogElement.prototype.close=function(...args){const v=close.apply(this,args);if(this.id==='s3mask-consent')q.modal.push({type:'close',ordinal:ordinal(),at:at(),...state()});return v};
 const locks=navigator.locks,request=locks?.request;
 if(request)locks.request=function(name,options,cb){if(name!==key)return request.call(this,name,options,cb);const row={name,options,requested:ordinal(),granted:null,released:null};q.leases.push(row);return request.call(this,name,options,async lock=>{row.granted=!!lock;row.callback=ordinal();try{return await cb(lock)}finally{row.released=ordinal()}})};
 const fileRead=File.prototype.arrayBuffer,digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('');
 const createURL=URL.createObjectURL,revokeURL=URL.revokeObjectURL,blobRead=Blob.prototype.arrayBuffer,blobTasks=[];
 URL.createObjectURL=function(value){const url=createURL.call(this,value);if(value instanceof Blob){const row={url,mime:value.type,size:value.size,ordinal:ordinal(),revoked:null,stack:new Error().stack};q.blobs.push(row);blobTasks.push(blobRead.call(value).then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b)}))}return url};
 URL.revokeObjectURL=function(url){const result=revokeURL.call(this,url);const row=q.blobs.find(x=>x.url===url);if(row)row.revoked=ordinal();return result};
 q.blobSettled=()=>Promise.all(blobTasks);
 File.prototype.arrayBuffer=function(){const f=this,row={name:f.name,size:f.size,lastModified:f.lastModified,type:f.type,ordinal:ordinal(),defer:q.gates[f.name]==='arm',selection:fileIdentity.get(f)??null};q.files.push(row);const p=fileRead.call(f);
  if(row.defer)q.gates[f.name]='reading';
  return p.then(async b=>{row.bytes=b.byteLength;row.sha256=await digest(b);row.nativeResolved=ordinal();if(row.defer)try{await new Promise((resolve,reject)=>q.gates[f.name]={resolve,reject})}catch(e){row.rejected=true;row.delivered=ordinal();throw e}row.rejected=false;row.delivered=ordinal();return b})
 };
 q.release=(n,no=false)=>{const g=q.gates[n];if(!g||typeof g.resolve!=='function')throw Error('File not awaiting');no?g.reject(Error('QA external stale rejection')):g.resolve()};
 const context=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const c=context.call(this,type,...args);if(this.id==='s3mask-model'&&type==='webgl2'&&c&&!q.contexts.includes(c))q.contexts.push(c);return c};
 const proto=WebGL2RenderingContext.prototype;
 for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=proto[n];if(typeof f==='function')proto[n]=function(...args){if(this.canvas?.id==='s3mask-model')q.draws++;return f.apply(this,args)}}
 const clear=proto.clear;proto.clear=function(mask){if(this.canvas?.id==='s3mask-model'&&(mask&this.COLOR_BUFFER_BIT))q.clears.push({ordinal:ordinal(),context:q.contexts.indexOf(this),rgba:[...this.getParameter(this.COLOR_CLEAR_VALUE)]});return clear.call(this,mask)};
 q.loss=()=>{q.lossExtension=q.contexts[0].getExtension('WEBGL_lose_context');if(!q.lossExtension)throw Error('Native WebGL loss unavailable');q.lossExtension.loseContext()};
 q.restore=()=>q.lossExtension.restoreContext();
 q.lossAndRender=()=>{const before=q.snap(),old=liveScene;q.loss();old.renderer.render(old.scene,old.camera);return {before,after:q.snap(),nativeLost:old.renderer.getContext().isContextLost(),sameCanvas:old.renderer.domElement===canvas()}};
 // Observe the actual renderer at the existing shared attach boundary; native
 // constructors, real WebGL and station's outer exact authority guard stay intact.
 let facade,liveScene=null;const captured=new WeakSet();
 const focusWitness=(renderer,camera)=>{const c=canvas();if(!c||!camera||renderer?.domElement!==c)return null;const b=c.getBoundingClientRect(),values=[camera.zoom,c.width,c.height,...camera.projectionMatrix.elements,...camera.matrixWorld.elements];if(!values.every(Number.isFinite))return null;return{rect:[b.left,b.top,b.right,b.bottom,b.width,b.height],projection:values.map(x=>Object.is(x,-0)?'-0':x),asset:root()?.dataset.asset??null,view:root()?.dataset.view??null}};
 q.focusWitness=()=>liveScene?focusWitness(liveScene.renderer,liveScene.camera):null;
 Object.defineProperty(window,'BTSViewer',{configurable:true,get(){return facade},set(v){
  if(facade)throw Error('duplicate shared viewer publication');facade=Object.freeze({...v,attach(r){const out=v.attach(r);if(r?.domElement?.id==='s3mask-model'&&!captured.has(r)){
   captured.add(r);const call=r.render.bind(r);r.render=function(scene,camera){const before=q.draws,start=q.seq,clearStart=q.clears.length,stack=viewportEvidence?new Error().stack:null,paintBefore=viewportEvidence?q.viewportPaint(r):null,result=call(scene,camera);q.renderCalls++;if(q.draws>before){liveScene={renderer:r,scene,camera,ordinal:q.seq};if(focusEvidence)q.focusDraws.push({ordinal:ordinal(),at:at(),witness:focusWitness(r,camera)})}if(viewportEvidence)q.viewportRenderEvidence.push({call:q.renderCalls,start,end:q.seq,stack,before:paintBefore,after:q.viewportPaint(r),clear:q.clears.slice(clearStart),drawDelta:q.draws-before});return result}
  }return out}})
 }});
 const selected=()=>{
  if(!liveScene)return null;const {scene}=liveScene,root=scene.children.find(o=>o.isGroup&&o.children.some(x=>x.name==='Original_S3_direct'));
  if(!root||!root.visible)return null;
  const all=root.children.filter(x=>['Original_S3_direct','Original_S3_history'].includes(x.name)),active=all.filter(x=>x.visible);
  if(all.length!==2||active.length!==1)throw Error('Native exclusive source visibility unavailable');
  return {root,node:active[0],asset:active[0].name==='Original_S3_direct'?'direct':'history',all}
 };
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
 const attributeDigest=async a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:await digest(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
 q.scene=async()=>{const sel=selected();if(!sel)return null;const {scene,camera,renderer,ordinal:renderOrdinal}=liveScene,meshes=[];sel.node.traverse(x=>{if(x.isMesh&&visible(x))meshes.push(x)});
  const roster=[];for(const o of meshes){const m=o.material,g=o.geometry;roster.push({name:o.name,parent:o.parent.name,uuid:o.uuid,matrix:o.matrixWorld.elements.slice(),position:await attributeDigest(g.attributes.position),index:await attributeDigest(g.index),normal:await attributeDigest(g.attributes.normal),uv:await attributeDigest(g.attributes.uv),material:{name:m.name??'',color:m.color?.toArray()??null,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,flatShading:m.flatShading??false,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height,sourceCanvas:m.map.image===document.getElementById('s3mask-raster'),sourceCanvasId:m.map.image.id??null}:null}})}
  return {asset:sel.asset,visibility:sel.all.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),raw:raw(),camera:camera.matrixWorld.elements.slice(),projection:camera.projectionMatrix.elements.slice(),zoom:camera.zoom,backing:[renderer.domElement.width,renderer.domElement.height],framebuffer:[renderer.getContext().drawingBufferWidth,renderer.getContext().drawingBufferHeight],glViewport:[...renderer.getContext().getParameter(renderer.getContext().VIEWPORT)],nativeMatte:BTSViewer.color(),clear: q.clears.at(-1)??null,rendererCanvas:renderer.domElement===canvas(),renderOrdinal,roster, product:window.s3maskInspection?.scene()??null}
 };
 q.hitAt=async(x,y)=>{const sel=selected();if(!sel)return null;const b=canvas().getBoundingClientRect();if(x<b.left||x>b.right||y<b.top||y>b.bottom)return null;
  const T=await import('/vendor/three/three.module.js'),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2),liveScene.camera);
  for(const h of ray.intersectObject(sel.node,true)){if(visible(h.object)&&h.object.isMesh)return {asset:sel.asset,name:h.object.name,parent:h.object.parent.name,uuid:h.object.uuid,faceIndex:h.faceIndex,point:h.point.toArray(),distance:h.distance}}return null
 };
 q.project=async v=>{const T=await import('/vendor/three/three.module.js'),n=new T.Vector3(...v).project(liveScene.camera),b=canvas().getBoundingClientRect();return [b.left+(n.x+1)*b.width/2,b.top+(1-n.y)*b.height/2]};
 q.geometry=()=>{const box=e=>{const b=e.getBoundingClientRect();return{x:b.left,y:b.top,width:b.width,height:b.height,clientWidth:e.clientWidth,clientHeight:e.clientHeight}};return{host:box(document.getElementById('s3mask-host')),canvas:box(canvas()),viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.body.scrollWidth,document.documentElement.clientWidth,document.body.clientWidth]}};
 q.layoutAudit=()=>{const root=document.documentElement,b=document.body,path=e=>{const a=[];for(let x=e;x.parentElement;x=x.parentElement)a.unshift([...x.parentElement.children].indexOf(x));return a};const rect=e=>{const x=e.getBoundingClientRect();return [x.left,x.top,x.right,x.bottom]};const rows=[...document.querySelectorAll('*')].map(e=>{const z=rect(e),c=getComputedStyle(e),visible=!!e.getClientRects().length&&c.visibility!=='hidden'&&z[2]>z[0]&&z[3]>z[1];return{path:path(e),tag:e.tagName,id:e.id,classes:e.getAttribute('class')||'',for:e.getAttribute('for'),type:e.getAttribute('type'),visible,rect:z,client:e.clientWidth,scroll:e.scrollWidth,overflowX:c.overflowX,overflowY:c.overflowY,connected:e.isConnected}});
 return {viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:{x:scrollX,y:scrollY,doc:root.scrollWidth,body:b.scrollWidth,client:root.clientWidth,bodyClient:b.clientWidth},theme:root.dataset.theme,rows}
 };
 q.plaque=()=>{const e=document.getElementById('s3mask-plaque'),b=e.getBoundingClientRect();return{hidden:e.hidden,text:e.textContent,left:e.style.left,top:e.style.top,width:e.offsetWidth,height:e.offsetHeight,rect:{x:b.x,y:b.y,w:b.width,h:b.height}}};
 q.plotScroll=()=>{const d=document.documentElement,b=document.body;return{scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight,devicePixelRatio],doc:[d.scrollWidth,d.scrollHeight,d.clientWidth,b.scrollWidth,b.clientWidth]}};
 q.viewportPaint=(renderer=liveScene?.renderer)=>{const r=document.documentElement,el=id=>document.getElementById('s3mask-'+id),css=getComputedStyle(r).getPropertyValue('--viewer-bg').trim(),clear=renderer?.getClearColor({copy(v){this.hex='#'+v.getHexString();return this}});return{state:q.snap(),chartWidths:[el('tile')?.clientWidth??null,el('trace')?.clientWidth??null],cssPalette:css,sharedPalette:window.BTSViewer?.color()??null,rendererPalette:clear?.hex??null,rendererCanvas:renderer?.domElement===canvas()}};
 q.parkedThemeDrain=async()=>{
  // Nested native callbacks can report an identical frame timestamp. Retain
  // every callback; only a genuinely strictly later native timestamp may
  // complete the second-frame witness. No synthetic events or discarded turns.
  const limit=12,timeoutMs=2500,take=(stage,stamp=null,index=0,requestId=null,parent=null,scheduledAt=null)=>({stage,stamp,index,requestId,parent,scheduledAt,paint:q.viewportPaint()}),rows=[take('start')],start=rows[0].paint.state.at;
  await new Promise(resolve=>{
   let first=null,count=0,handle=null,task=null,deadline=null,done=false;
   const stop=(stage,index=count+1,requestId=null,parent=null,scheduledAt=null)=>{
    if(done)return;done=true;if(deadline!==null)clearTimeout(deadline);if(handle!==null)cancelAnimationFrame(handle);if(task!==null)clearTimeout(task);
    const row=take(stage,null,index,requestId,parent,scheduledAt);if(stage==='task'&&row.paint.state.at-start>timeoutMs)row.stage='timeout';rows.push(row);resolve()
   };
   const queue=parent=>{
    const scheduledAt=performance.now(),index=++count,requestId=requestAnimationFrame(stamp=>{
     handle=null;if(done)return;
     let stage;if(!Number.isFinite(stamp)||stamp<0)stage='raf-invalid';else if(first===null){first=stamp;stage='raf1'}else if(stamp===first)stage='raf-equal';else if(stamp>first)stage='raf2';else stage='raf-regressed';
     const row=take(stage,stamp,index,requestId,parent,scheduledAt);rows.push(row);
     if(row.paint.state.at-start>timeoutMs){stop('timeout');return}
     if(stage==='raf-invalid'||stage==='raf-regressed'){stop('invalid');return}
     if(stage==='raf2'){const when=performance.now(),id=setTimeout(()=>{task=null;stop('task',index+1,id,requestId,when)},0);task=id;return}
     if(index>=limit){stop('limit');return}
     queue(requestId)
    });handle=requestId
   };
   deadline=setTimeout(()=>stop('timeout'),timeoutMs);queue(null)
  });return rows
 };
 // Explicit controlled QA layout change, not user input. Call the actual
 // renderer through the product's final wrapper before ResizeObserver.
 q.externalViewport=({width,height,collapse=false})=>{if(!liveScene)throw Error('No actual renderer');
  const h=document.getElementById('s3mask-host'),before=q.snap(),beforeGeometry=q.geometry(),beforePlaque=q.plaque(),paintBefore=q.viewportPaint();
  h.style.width=width+'px';h.style.height=height+'px';h.style.display=collapse?'none':'block';
  const requested=q.geometry(),requestedState=q.snap(),paintRequested=q.viewportPaint(),old=liveScene;old.renderer.render(old.scene,old.camera);
  return{before,beforeGeometry,beforePlaque,paintBefore,requested,requestedState,paintRequested,paintAfter:q.viewportPaint(),after:q.snap(),afterGeometry:q.geometry(),afterPlaque:q.plaque(),requestedStyle:{width:h.style.width,height:h.style.height,display:h.style.display},actualRenderer:old.renderer.domElement===canvas()}
 };
 q.raster=()=>{const c=document.getElementById('s3mask-raster'),b=c.getBoundingClientRect(),g=c.getContext('2d'),r=state().labels,labels=[['Original printed graphic',64,32],['Region '+r.region+(r['region-status']==='Reference mask absent'?' · mask absent':''),64,357],['1 mm / 4 px',122,389],['Origin at upper left',341,389]],metrics=text=>{const m=g.measureText(text);return {width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}};
 return {id:c.id,tag:c.tagName,connected:c.isConnected,backing:[c.width,c.height],rect:{x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height},font:g.font,border:[getComputedStyle(c).borderLeftWidth,getComputedStyle(c).borderTopWidth,getComputedStyle(c).borderRightWidth,getComputedStyle(c).borderBottomWidth],data:c.toDataURL('image/png'),labels:labels.map(([text,x,y])=>({text,x,y,metrics:metrics(text),glyphs:[...text].map((ch,i)=>{const m=metrics(ch),prefix=g.measureText(text.slice(0,i)).width;return{ch,ordinal:i,prefix,metrics:m,box:[x+prefix-m.left,y-m.ascent,x+prefix+m.right,y+m.descent],advance:m.width}})})),fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status}))}};
 q.plot=id=>{const o=document.getElementById('s3mask-'+id),bb=o.getBoundingClientRect(),ct=o.getScreenCTM(),rect=b=>({x:b.x+scrollX,y:b.y+scrollY,w:b.width,h:b.height}),matrix=m=>[m.a,m.b,m.c,m.d,m.e+scrollX,m.f+scrollY];
  const children=[...o.children].map((e,ordinal)=>{const cs=getComputedStyle(e),m=e.getScreenCTM(),b=e.getBoundingClientRect(),a=Object.fromEntries(e.getAttributeNames().sort().map(k=>[k,e.getAttribute(k)])),text=e.localName==='text'?e.textContent:null,glyphs=[];
   if(text!==null){for(let i=0;i<e.getNumberOfChars();i++){const z=e.getExtentOfChar(i),corners=[[z.x,z.y],[z.x+z.width,z.y],[z.x,z.y+z.height],[z.x+z.width,z.y+z.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m)),xs=corners.map(q=>q.x),ys=corners.map(q=>q.y),r={x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)},t=document.elementFromPoint(r.x+r.w/2,r.y+r.h/2);
    const st=e.getStartPositionOfChar(i).matrixTransform(m),en=e.getEndPositionOfChar(i).matrixTransform(m);glyphs.push({ordinal:i,text:text[i],rect:{...r,x:r.x+scrollX,y:r.y+scrollY},start:[st.x+scrollX,st.y+scrollY],end:[en.x+scrollX,en.y+scrollY],owner:{root:o.id,node:e.localName,connected:e.isConnected,within:e.parentNode===o,rowOrdinal:ordinal}})}
   }
   return{ordinal,tag:e.localName,attrs:a,text,textLength:e.localName==='text'?e.getComputedTextLength():null,rect:rect(b),ctm:matrix(m),css:{fill:cs.fill,stroke:cs.stroke,strokeWidth:cs.strokeWidth,strokeOpacity:cs.strokeOpacity,fillOpacity:cs.fillOpacity,dash:cs.strokeDasharray,display:cs.display,visibility:cs.visibility,font:cs.fontFamily,size:cs.fontSize,weight:cs.fontWeight,opacity:cs.opacity},glyphs,owner:e.parentNode===o&&e.isConnected}
  });const vb=o.viewBox.baseVal,cs=getComputedStyle(o);return{id:o.id,role:o.getAttribute('role'),tag:o.localName,connected:o.isConnected,rect:rect(bb),viewBox:[vb.x,vb.y,vb.width,vb.height],ctm:matrix(ct),cssBackground:cs.backgroundColor,fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),children,viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.clientWidth,document.body.scrollWidth]}
 };
 q.evidence=()=>({snapshot:q.snap(),events:q.events,focusDraws:q.focusDraws,viewportRenderEvidence:q.viewportRenderEvidence,writes:q.writes,storage:q.storage,external:q.external,denials:q.denials,files:q.files,modal:q.modal,leases:q.leases,clears:q.clears,blobs:q.blobs,pagehideArmed:q.pagehideArmed});
}
