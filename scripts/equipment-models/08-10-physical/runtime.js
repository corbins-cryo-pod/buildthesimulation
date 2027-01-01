(function(){
'use strict';
const DOC='ult-doc-model',KEY='bts.equipment.08-10.allocation-review.v1',el=id=>document.getElementById(id),time=()=>performance.now(),documentToken=crypto.randomUUID(),timeOrigin=performance.timeOrigin;
const q=Object.create(null);Object.defineProperty(globalThis,'__ultPhysicalQA',{value:q,writable:false,configurable:false});
let seq=0,eventSeq=0,bound=null,loss=null;const ordinal=()=>++seq,events=[],frames=[],hits=[],binds=[],interventions=[],writes=[],eventIDs=new WeakMap();
const rect=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
const raw=()=>localStorage.getItem(KEY),units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
const current=e=>e===el(e?.id)&&e.ownerDocument===document&&e.getRootNode()===document&&e.isConnected===true;
const identity=()=>({documentToken,timeOrigin,ordinal:ordinal(),time:time(),url:location.href,raw:raw(),rawUnits:units(raw()),writes:writes.length});
const contextIDs=new WeakMap(),statsByContext=new WeakMap();let contextSeq=0;
const ctxid=g=>{if(!contextIDs.has(g))contextIDs.set(g,++contextSeq);return contextIDs.get(g)};
const counts=g=>{if(!statsByContext.has(g))statsByContext.set(g,{clears:0,draws:0,bad:0,lossCalls:0,restoreCalls:0});return statsByContext.get(g)};
const glOwner=g=>g?.canvas?.id===DOC&&current(g.canvas);
for(const T of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext]){
 if(!T)continue;
 for(const name of ['clear','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
  // Do not wrap an inherited native method twice.
  if(!Object.hasOwn(T.prototype,name))continue;
  const native=T.prototype[name];
  T.prototype[name]=function(...args){
   if(glOwner(this)){
    const s=counts(this);ctxid(this);
    if(name==='clear')s.clears++;else s.draws++;
    if(this.isContextLost()||this.drawingBufferWidth<=0||this.drawingBufferHeight<=0)s.bad++;
   }
   return Reflect.apply(native,this,args);
  };
 }
}
for(const name of ['setItem','removeItem','clear']){
 const native=Storage.prototype[name];
 Storage.prototype[name]=function(...args){
  const own=this===localStorage&&(name==='clear'||String(args[0])===KEY),before=own?raw():null;
  const result=Reflect.apply(native,this,args);
  if(own)writes.push({...identity(),method:name,before,beforeUnits:units(before),after:raw(),afterUnits:units(raw()),stack:String(new Error().stack)});
  return result;
 };
}
function state(){
 if(!bound)return null;
 const x=bound.live();if(!x||!x.active||x.active.parent!==bound.world||bound.world.children.length!==1||bound.world.children[0]!==x.active||!(bound.owners instanceof Map)||!['direct','history'].includes(x.asset)||typeof x.view!=='string'||typeof x.enhanced!=='boolean'||(x.pressed!==null&&typeof x.pressed!=='string')||!(bound.glazing instanceof Set)||!x.target?.isVector3)throw Error('Current exact lexical source model/pose unavailable');
 return x;
}
const pose=x=>({asset:x.asset,view:x.view,enhanced:x.enhanced,pressed:x.pressed,active:x.active.uuid,target:x.target.toArray()});
const arr=x=>Array.from(x);
const camera=()=>{
 const {r,s,c}=bound,x=state(),g=r.getContext(),can=r.domElement,b=rect(can);c.updateMatrixWorld(true);
 return {...pose(x),scene:s.uuid,camera:c.uuid,context:ctxid(g),currentCanvas:current(can),matrix:arr(c.matrixWorld.elements),projection:arr(c.projectionMatrix.elements),inverse:arr(c.projectionMatrixInverse.elements),position:c.position.toArray(),target:x.target.toArray(),fov:c.fov,aspect:c.aspect,near:c.near,far:c.far,zoom:c.zoom,rect:b,scroll:[scrollX,scrollY],backing:[can.width,can.height],pixelRatio:r.getPixelRatio(),nativeLost:g.isContextLost(),renderOrdinal:frames.at(-1)?.ordinal??null};
};
const selection=e=>({id:e.id,tag:e.tagName,current:current(e),value:e.value,disabled:e.disabled,options:Array.from(e.options,o=>({value:o.value,text:o.textContent,disabled:o.disabled,selected:o.selected}))});
const controls=()=>{
 const a=el('ult-doc-asset-mode'),p=el('ult-doc-part'),g=el('ult-doc-exterior-preview'),h=el('ult-doc-key-preview');
 return {asset:selection(a),part:selection(p),exterior:{text:g.textContent,disabled:g.disabled,pressed:g.getAttribute('aria-pressed'),current:current(g)},key:{text:h.textContent,disabled:h.disabled,pressed:h.getAttribute('aria-pressed'),current:current(h)},views:Array.from(el('ult-doc-views').querySelectorAll('button[data-view]'),b=>({view:b.dataset.view,hidden:b.hidden,disabled:b.disabled,current:b.ownerDocument===document&&b.isConnected})),labelToggle:{current:current(el('ult-doc-label-toggle')),checked:el('ult-doc-label-toggle').checked},status:el('ult-doc-asset').textContent,partInfo:el('ult-doc-part-info').textContent};
};
function eventRow(e,stage){
 const t=e.target,id=t?.id??null,view=t?.dataset?.view??null;
 if(!(id===DOC||id==='ult-doc-asset-mode'||id==='ult-doc-part'||id==='ult-doc-exterior-preview'||id==='ult-doc-key-preview'||id==='ult-doc-camera-reset'||id==='ult-doc-label-toggle'||id==='themeToggle'||(view&&t.parentElement===el('ult-doc-views'))))return null;
 let token=eventIDs.get(e);if(!token){token=++eventSeq;eventIDs.set(e,token)}
 const row={...identity(),token,stage,type:e.type,id,view,tag:t?.tagName??null,trusted:e.isTrusted===true,phase:e.eventPhase,targetCurrent:id?current(t):t.ownerDocument===document&&t.isConnected&&t.parentElement===el('ult-doc-views'),defaultPrevented:e.defaultPrevented,selected:t instanceof HTMLSelectElement?selection(t):null,source:bound?pose(state()):null,theme:document.documentElement.dataset.theme,key:e instanceof KeyboardEvent?e.key:null};
 if(e instanceof PointerEvent||e instanceof WheelEvent){const at=document.elementFromPoint(e.clientX,e.clientY);Object.assign(row,{x:e.clientX,y:e.clientY,pointOwner:at?.id??null,pointOwnsCanvas:at===t&&id===DOC,button:e.button,buttons:e.buttons,pointerId:e instanceof PointerEvent?e.pointerId:null,pointerType:e instanceof PointerEvent?e.pointerType:null,primary:e instanceof PointerEvent?e.isPrimary:null,delta:e instanceof WheelEvent?[e.deltaX,e.deltaY,e.deltaZ,e.deltaMode]:null})}
 if(id===DOC&&bound){const gl=bound.r.getContext();Object.assign(row,{context:ctxid(gl),nativeLost:gl.isContextLost(),draws:counts(gl).draws,clears:counts(gl).clears})}
 if(e.type==='click'&&id==='ult-doc-label-toggle')row.checked=t.checked;
 events.push(row);return row;
}
for(const type of ['click','input','change','keydown','keyup','pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture','wheel','webglcontextlost','webglcontextrestored']){
 window.addEventListener(type,e=>{
  const r=eventRow(e,'early');if(r&&type.startsWith('webglcontext'))setTimeout(()=>eventRow(e,'post-task'),0);
 },true);
 window.addEventListener(type,e=>eventRow(e,'bubble'),false);
}
q.bind=(r,s,c,world,owners,glazing,live)=>{
 if(bound||!r?.isWebGLRenderer||!s?.isScene||!c?.isPerspectiveCamera||!world?.isGroup||world.parent!==s||!(owners instanceof Map)||!(glazing instanceof Set)||typeof live!=='function'||!current(r.domElement)||r.domElement.id!==DOC)throw Error('Invalid actual native source renderer lexical grant');
 bound={r,s,c,world,owners,glazing,live};const x=state(),g=r.getContext();
 const grant={...identity(),scene:s.uuid,camera:c.uuid,world:world.uuid,context:ctxid(g),canvas:DOC,currentCanvas:current(r.domElement),ownerMap:owners instanceof Map,glazingSet:glazing instanceof Set,source:pose(x)};
 binds.push(grant);
 const native=r.render;
 r.render=function(...args){
  if(this!==r||args[0]!==s||args[1]!==c)throw Error('Foreign actual source renderer invocation');
  const a=state(),gl=r.getContext(),before={...counts(gl)},v=rect(r.domElement),begin={...identity(),scene:s.uuid,camera:c.uuid,context:ctxid(gl),source:pose(a),theme:document.documentElement.dataset.theme,canvas:DOC,rect:v,pixelRatio:r.getPixelRatio(),backing:[r.domElement.width,r.domElement.height],matte:s.background?.getHexString?.()??null,scroll:[scrollX,scrollY],viewport:arr(gl.getParameter(gl.VIEWPORT)),nativeLost:gl.isContextLost(),before};
  let result;try{result=Reflect.apply(native,this,args)}catch(e){begin.error=String(e);throw e}finally{
   begin.after={...counts(gl)};begin.afterOrdinal=ordinal();begin.afterTime=time();begin.viewportAfter=arr(gl.getParameter(gl.VIEWPORT));begin.backingAfter=[r.domElement.width,r.domElement.height];begin.nativeLostAfter=gl.isContextLost();begin.currentCanvas=current(r.domElement);begin.cameraMatrix=arr(c.matrixWorld.elements);begin.projection=arr(c.projectionMatrix.elements);frames.push(begin);
  }return result;
 };
 return grant;
};
q.nativeHit=(ray,model,owners,glazing)=>{
 const x=state(),e=window.event;const ev=events.slice().reverse().find(v=>v.stage==='early'&&v.type==='pointerup'&&v.id===DOC);
 if(!bound||model!==x.active||owners!==bound.owners||glazing!==bound.glazing||!ray?.ray||!(e instanceof PointerEvent)||!e.isTrusted||e.type!=='pointerup'||e.target!==bound.r.domElement||!ev||ev.token!==eventIDs.get(e)||!ev.trusted||!ev.targetCurrent||!ev.pointOwnsCanvas||ev.buttons!==0)throw Error('No exact live source native pointer release and owner map');
 const h=ray.intersectObject(model,true).find(v=>{if(glazing.has(v.object))return false;for(let p=v.object;p;p=p.parent)if(!p.visible)return false;return true});const row={...identity(),eventToken:ev.token,eventOrdinal:ev.ordinal,camera:camera(),origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),hit:h?{uuid:h.object.uuid,name:h.object.name,owner:owners.get(h.object)??null,face:h.faceIndex,distance:h.distance,world:h.point.toArray()}:null};hits.push(row);return row;
};
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const blobs=[],blobPending=[],nativeCreate=URL.createObjectURL,nativeRevoke=URL.revokeObjectURL;
URL.createObjectURL=function(value){
 const url=Reflect.apply(nativeCreate,this,arguments);
 if(value instanceof Blob){const row={...identity(),documentURL:location.href,blobURL:url,type:value.type,size:value.size,stack:String(new Error().stack),revocations:[]};blobs.push(row);blobPending.push(value.arrayBuffer().then(async a=>{const b=new Uint8Array(a);row.base64=b64(b);row.sha256=await sha(b);row.resolvedOrdinal=ordinal();row.resolvedTime=time()}))}
 return url;
};
URL.revokeObjectURL=function(url){const row=blobs.find(x=>x.blobURL===url);if(row)row.revocations.push({...identity(),documentURL:location.href,blobURL:url,stack:String(new Error().stack)});return Reflect.apply(nativeRevoke,this,arguments)};
function field(p,fmt,includeRaw){
 if(!p)return Promise.resolve(null);
 const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);
 for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);if(!Number.isFinite(x))throw Error('Nonfinite actual source geometry coordinate');if(fmt==='u32'){if(!Number.isInteger(x)||x<0||x>4294967295)throw Error('Nonfinite native source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}
 return sha(A).then(h=>({count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:h,...(includeRaw?{base64:b64(A)}:{})}));
}
const canvasPaint=new WeakMap(),paintArgs=new WeakMap(),nativeFill=CanvasRenderingContext2D.prototype.fillText,nativeMeasure=CanvasRenderingContext2D.prototype.measureText,nativeClear=CanvasRenderingContext2D.prototype.clearRect,nativeFillRect=CanvasRenderingContext2D.prototype.fillRect;
const argsFor=c=>{if(!paintArgs.has(c))paintArgs.set(c,{clear:null,background:null,measurements:[]});return paintArgs.get(c)};
CanvasRenderingContext2D.prototype.clearRect=function(...a){const q={clear:a,background:null,measurements:[]};paintArgs.set(this.canvas,q);return Reflect.apply(nativeClear,this,a)};
CanvasRenderingContext2D.prototype.fillRect=function(...a){const q=argsFor(this.canvas);q.background={rect:a,color:this.fillStyle};return Reflect.apply(nativeFillRect,this,a)};
CanvasRenderingContext2D.prototype.measureText=function(text){const v=Reflect.apply(nativeMeasure,this,arguments),q=argsFor(this.canvas);if(q.measurements.length<2048)q.measurements.push({text:String(text),font:this.font,width:v.width});return v};
CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
 const m=Reflect.apply(nativeMeasure,this,[text]),q=argsFor(this.canvas),row={...identity(),text:String(text),x,y,font:this.font,fillStyle:this.fillStyle,align:this.textAlign,baseline:this.textBaseline,width:m.width,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent,actualLeft:m.actualBoundingBoxLeft,actualRight:m.actualBoundingBoxRight,canvasWidth:this.canvas.width,canvasHeight:this.canvas.height,clear:q.clear,background:q.background,measurements:q.measurements.slice(),fontReadyAtPaint:document.fonts.check(this.font.split(',')[0].trim(),String(text)),faces:Array.from(document.fonts,f=>({family:f.family,weight:f.weight,style:f.style,status:f.status}))};
 const v=Reflect.apply(nativeFill,this,[text,x,y,...rest]);canvasPaint.set(this.canvas,row);return v;
};
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY,label:canvasPaint.get(m.map.image)?.text??null,ink:canvasPaint.get(m.map.image)?.fillStyle??null,bg:canvasPaint.get(m.map.image)?.background?.color??null}:null});
q.geometry=async includeRaw=>{
 const x=state(),start=identity(),g=bound.r.getContext(),out=[],pending=[],beforeCamera=camera();
 x.active.updateMatrixWorld(true);
 function walk(m,path,ancestor){
  if(m.isMesh){
   const a=m.geometry,record={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,parentUUID:m.parent.uuid,uuid:m.uuid,owner:bound.owners.get(m)??null,matrix:arr(m.matrixWorld.elements),inverse:arr(m.matrixWorld.clone().invert().elements),visible:m.visible,ancestorVisible:ancestor,material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)};
   out.push(record);
   if(includeRaw)record.textureProof=(Array.isArray(m.material)?m.material:[m.material]).filter(t=>t.map?.image instanceof HTMLCanvasElement).map(t=>{const c=t.map.image,p=canvasPaint.get(c);if(!p)throw Error('Missing actual source texture text paint');return {...p,materialUUID:t.uuid,textureUUID:t.map.uuid,png:c.toDataURL('image/png'),fontReady:document.fonts.check(p.font.split(",")[0].trim(),p.text)}});

   const f=[['position',a.attributes.position,'f32'],['normal',a.attributes.normal,'f32'],['uv',a.attributes.uv,'f32'],['index',a.index,'u32']];
   for(const [key,p,fmt]of f)pending.push(field(p,fmt,includeRaw).then(v=>{record[key]=v}));
  }
  m.children.forEach((c,i)=>walk(c,path.concat(i),ancestor&&m.visible));
 }
 walk(x.active,[],true);
 await Promise.all(pending);
 const after=identity(),afterCamera=camera();
 if(JSON.stringify(beforeCamera)!==JSON.stringify(afterCamera)||beforeCamera.context!==ctxid(g)||start.raw!==after.raw||start.writes!==after.writes)throw Error('Current source geometry changed during native typed digest collection');
 return {...start,afterOrdinal:after.ordinal,afterTime:after.time,source:pose(x),camera:beforeCamera,rawGeometry:!!includeRaw,ownerMapSize:bound.owners.size,meshes:out};
};
function layout(){
 const can=el(DOC),owner=el('ult-doc-viewport'),label=el('ult-doc-part-label'),r=document.documentElement,b=document.body,s=getComputedStyle(label),box=e=>({id:e.id,tag:e.tagName,current:e.ownerDocument===document&&e.isConnected&&(!e.id||current(e)),rect:rect(e),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],offset:[e.offsetWidth,e.offsetHeight]});
 const list=[el('ult0810')??document.querySelector('.ult0810'),el('ult-documentary'),owner,can,el('ult-doc-asset-mode'),el('ult-doc-part'),el('ult-doc-exterior-preview'),el('ult-doc-key-preview'),...document.querySelectorAll('.ult-scroll')].filter(Boolean).map(e=>box(e));
 return {viewport:[innerWidth,innerHeight],root:{client:[r.clientWidth,r.clientHeight],scroll:[r.scrollWidth,r.scrollHeight]},body:{client:[b.clientWidth,b.clientHeight],scroll:[b.scrollWidth,b.scrollHeight]},scroll:[scrollX,scrollY],owner:box(owner),canvas:box(can),elements:list,label:{current:current(label),hidden:label.hidden,text:label.textContent,rect:rect(label),visible:getComputedStyle(label).display!=='none'&&getComputedStyle(label).visibility==='visible'&&!label.hidden,style:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,fontStyle:s.fontStyle,color:s.color,background:s.backgroundColor,transform:s.transform,position:s.position,left:s.left,top:s.top},dataset:{...label.dataset},client:[label.clientWidth,label.clientHeight],scroll:[label.scrollWidth,label.scrollHeight],fontReady:label.hidden?null:document.fonts.check(s.fontStyle+" "+s.fontWeight+" "+s.fontSize+" "+s.fontFamily.split(",")[0].trim(),label.textContent)}};
}
q.snapshot=()=>{const g=bound?.r.getContext();return {...identity(),theme:document.documentElement.dataset.theme,hidden:document.hidden,source:bound?pose(state()):null,camera:bound?camera():null,controls:controls(),layout:layout(),graphics:g?{context:ctxid(g),...counts(g),nativeLost:g.isContextLost(),lastFrame:frames.at(-1)?.ordinal??null}:null}};
q.eventCount=()=>events.length;
q.gl=action=>{
 const g=bound?.r.getContext();if(!g||!glOwner(g)||!['lose','restore'].includes(action))throw Error('Exact native current source GL required');
 const s=counts(g);if(action==='lose'){if(loss&&!loss.restored||g.isContextLost())throw Error('Native loss epoch already active');const extension=g.getExtension('WEBGL_lose_context');if(!extension)throw Error('Native loss extension missing');loss={extension,g,id:s.lossCalls+1,restored:false}}
 else if(!loss||loss.restored||loss.g!==g||!g.isContextLost())throw Error('Native restore must use same lost epoch');
 const row={...identity(),kind:'gl',action,epoch:loss.id,context:ctxid(g),before:g.isContextLost(),draws:s.draws,clears:s.clears,currentCanvas:glOwner(g)};
 if(action==='lose'){s.lossCalls++;loss.extension.loseContext()}else{const e=events.slice().reverse().find(v=>v.type==='webglcontextlost'&&v.stage==='post-task'&&v.trusted&&v.context===ctxid(g)&&v.defaultPrevented);if(!e)throw Error('Native context lost dispatch must have settled with preventDefault before restore');row.lossToken=e.token;row.lossOrdinal=e.ordinal;s.restoreCalls++;loss.restored=true;loss.extension.restoreContext()}
 row.after=g.isContextLost();row.afterOrdinal=ordinal();row.afterTime=time();interventions.push(row);return row;
};
q.evidence=async()=>{await Promise.all(blobPending);return {...identity(),events,frames,hits,binds,interventions,writes,blobs,stats:bound?{...counts(bound.r.getContext())}:null}};
})();
