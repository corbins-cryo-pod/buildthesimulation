(function(){
'use strict';
const DOC='bjd-canvas',KEY='bts.equipment.03-01.cold-witness.v1',el=id=>document.getElementById(id),time=()=>performance.now(),documentToken=crypto.randomUUID(),timeOrigin=performance.timeOrigin;
const q=Object.create(null);Object.defineProperty(globalThis,'__bjdPhysicalQA',{value:q,writable:false,configurable:false});
let seq=0,eventSeq=0,bound=null,loss=null;const ordinal=()=>++seq,events=[],frames=[],hits=[],binds=[],interventions=[],writes=[],eventIDs=new WeakMap();
const nativeRect=Element.prototype.getBoundingClientRect,rect=e=>{const b=Reflect.apply(nativeRect,e,[]);return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
const raw=()=>localStorage.getItem(KEY),units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
const current=e=>!!e&&e===el(e.id)&&e.ownerDocument===document&&e.getRootNode()===document&&e.isConnected===true;
const identity=()=>({documentToken,timeOrigin,ordinal:ordinal(),time:time(),url:location.href,raw:raw(),rawUnits:units(raw()),writes:writes.length});
const contextIDs=new WeakMap(),statsByContext=new WeakMap();let contextSeq=0;
const ctxid=g=>{if(!contextIDs.has(g))contextIDs.set(g,++contextSeq);return contextIDs.get(g)};
const counts=g=>{if(!statsByContext.has(g))statsByContext.set(g,{clears:0,draws:0,bad:0,lossCalls:0,restoreCalls:0});return statsByContext.get(g)};
const glOwner=g=>g?.canvas?.id===DOC&&current(g.canvas);
for(const T of [globalThis.WebGLRenderingContext,globalThis.WebGL2RenderingContext]){
 if(!T)continue;for(const name of ['clear','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
  if(!Object.hasOwn(T.prototype,name))continue;const native=T.prototype[name];T.prototype[name]=function(...args){if(glOwner(this)){const s=counts(this);ctxid(this);if(name==='clear')s.clears++;else s.draws++;if(this.isContextLost()||this.drawingBufferWidth<=0||this.drawingBufferHeight<=0)s.bad++}return Reflect.apply(native,this,args)};
 }
}
for(const name of ['setItem','removeItem','clear']){const native=Storage.prototype[name];Storage.prototype[name]=function(...args){const own=this===localStorage&&(name==='clear'||String(args[0])===KEY),before=own?raw():null;const result=Reflect.apply(native,this,args);if(own)writes.push({...identity(),method:name,before,beforeUnits:units(before),after:raw(),afterUnits:units(raw()),stack:String(new Error().stack)});return result}}
const arr=x=>Array.from(x);
function state(){
 if(!bound)return null;const x=bound.live(),m=bound.roots;
 if(!x||!x.active||!(m instanceof Map)||m.size!==3||[...m.keys()].join(',')!=='physical,original,installed'||m.get(x.asset)!==x.active||!['physical','original','installed'].includes(x.asset)||x.active.parent!==bound.s||bound.s.children.filter(v=>[...m.values()].includes(v)).length!==3||[...m].some(([k,v])=>v.parent!==bound.s||v.visible!==(k===x.asset))||typeof x.view!=='string'||typeof x.opened!=='boolean'||typeof x.progress!=='number'||!Number.isFinite(x.progress)||x.progress<0||x.progress>1||typeof x.moving!=='boolean'||!x.target?.isVector3||bound.physical.root!==m.get('physical'))throw Error('Exact live BJD scene/asset/hinge source unavailable');
 return x;
}
const pose=x=>({asset:x.asset,view:x.view,opened:x.opened,progress:x.progress,moving:x.moving,active:x.active.uuid,target:x.target.toArray()});
const camera=()=>{const {r,s,c}=bound,x=state(),g=r.getContext(),can=r.domElement,b=rect(can);c.updateMatrixWorld(true);return {...pose(x),scene:s.uuid,camera:c.uuid,context:ctxid(g),currentCanvas:current(can),matrix:arr(c.matrixWorld.elements),projection:arr(c.projectionMatrix.elements),inverse:arr(c.projectionMatrixInverse.elements),position:c.position.toArray(),left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,zoom:c.zoom,rect:b,scroll:[scrollX,scrollY],backing:[can.width,can.height],pixelRatio:r.getPixelRatio(),nativeLost:g.isContextLost(),renderOrdinal:frames.at(-1)?.ordinal??null}};
const selection=e=>({id:e.id,tag:e.tagName,current:current(e),value:e.value,disabled:e.disabled,options:Array.from(e.options,o=>({value:o.value,text:o.textContent,disabled:o.disabled,selected:o.selected}))});
function controls(){const h=el('bjd-hinge');return{asset:selection(el('bjd-asset')),hinge:{id:h.id,tag:h.tagName,text:h.textContent,disabled:h.disabled,pressed:h.getAttribute('aria-pressed'),current:current(h)},views:Array.from(el('bjd-views').querySelectorAll('button[data-view]'),b=>({view:b.dataset.view,disabled:b.disabled,pressed:b.getAttribute('aria-pressed'),current:b.ownerDocument===document&&b.isConnected&&b.parentElement===el('bjd-views')})),status:el('bjd-status').textContent,part:el('bjd-part').textContent}}
function eventRow(e,stage){const t=e.target,id=t?.id??null,view=t?.dataset?.view??null;
 if(!(id===DOC||id==='bjd-asset'||id==='bjd-hinge'||id==='themeToggle'||(view&&t.parentElement===el('bjd-views'))))return null;
 let token=eventIDs.get(e);if(!token){token=++eventSeq;eventIDs.set(e,token)}
 const row={...identity(),token,stage,type:e.type,id,view,tag:t?.tagName??null,trusted:e.isTrusted===true,phase:e.eventPhase,targetCurrent:id?current(t):t.ownerDocument===document&&t.isConnected&&t.parentElement===el('bjd-views'),defaultPrevented:e.defaultPrevented,source:bound?pose(state()):null,theme:document.documentElement.dataset.theme,key:e instanceof KeyboardEvent?e.key:null,selected:t instanceof HTMLSelectElement?selection(t):null};
 if(e instanceof PointerEvent||e instanceof WheelEvent){const at=document.elementFromPoint(e.clientX,e.clientY);Object.assign(row,{x:e.clientX,y:e.clientY,pointOwner:at?.id??null,pointOwnsCanvas:at===t&&id===DOC,button:e.button,buttons:e.buttons,pointerId:e instanceof PointerEvent?e.pointerId:null,pointerType:e instanceof PointerEvent?e.pointerType:null,primary:e instanceof PointerEvent?e.isPrimary:null,delta:e instanceof WheelEvent?[e.deltaX,e.deltaY,e.deltaZ,e.deltaMode]:null})}
 if(id===DOC&&bound){const gl=bound.r.getContext();Object.assign(row,{context:ctxid(gl),nativeLost:gl.isContextLost(),draws:counts(gl).draws,clears:counts(gl).clears})}events.push(row);return row
}
for(const t of ['click','input','change','keydown','keyup','pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture','wheel','webglcontextlost','webglcontextrestored']){
 window.addEventListener(t,e=>{const r=eventRow(e,'early');if(r&&t.startsWith('webglcontext'))setTimeout(()=>eventRow(e,'post-task'),0)},true);window.addEventListener(t,e=>eventRow(e,'bubble'),false)
}
q.bind=(r,s,c,roots,physical,live)=>{
 if(bound||!r?.isWebGLRenderer||!s?.isScene||!c?.isOrthographicCamera||!(roots instanceof Map)||typeof physical?.action!=='function'||typeof live!=='function'||!current(r.domElement)||r.domElement.id!==DOC)throw Error('Invalid actual BJD source renderer lexical grant');
 bound={r,s,c,roots,physical,live};const x=state(),g=r.getContext(),grant={...identity(),scene:s.uuid,camera:c.uuid,context:ctxid(g),canvas:DOC,currentCanvas:current(r.domElement),roots:[...roots].map(([k,v])=>[k,v.uuid]),source:pose(x)};binds.push(grant);
 const native=r.render;r.render=function(...args){
  if(this!==r||args[0]!==s||args[1]!==c)throw Error('Foreign source renderer invocation');const a=state(),gl=r.getContext(),before={...counts(gl)},v=rect(r.domElement),begin={...identity(),scene:s.uuid,camera:c.uuid,context:ctxid(gl),source:pose(a),theme:document.documentElement.dataset.theme,canvas:DOC,rect:v,pixelRatio:r.getPixelRatio(),backing:[r.domElement.width,r.domElement.height],matte:s.background?.getHexString?.()??null,scroll:[scrollX,scrollY],viewport:arr(gl.getParameter(gl.VIEWPORT)),nativeLost:gl.isContextLost(),before};
  let result;try{result=Reflect.apply(native,this,args)}catch(e){begin.error=String(e);throw e}finally{begin.after={...counts(gl)};begin.afterOrdinal=ordinal();begin.afterTime=time();begin.viewportAfter=arr(gl.getParameter(gl.VIEWPORT));begin.backingAfter=[r.domElement.width,r.domElement.height];begin.nativeLostAfter=gl.isContextLost();begin.currentCanvas=current(r.domElement);begin.cameraMatrix=arr(c.matrixWorld.elements);begin.projection=arr(c.projectionMatrix.elements);frames.push(begin)}return result
 };return grant
};
const activePath=(o,root)=>{const path=[];for(;o!==root;){const parent=o.parent;if(!parent)throw Error('Native ray not in exact active tree');path.unshift(parent.children.indexOf(o));o=parent}return path};
const visible=(o,root)=>{for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false};
const owner=(x,o)=>x.asset==='physical'?bound.physical.action(o):null;
q.nativeHit=(ray,model,physical)=>{
 const x=state(),e=window.event,ev=events.slice().reverse().find(v=>v.stage==='early'&&v.type==='pointerup'&&v.id===DOC);
 if(!bound||model!==x.active||physical!==bound.physical||!ray?.ray||!(e instanceof PointerEvent)||!e.isTrusted||e.type!=='pointerup'||e.target!==bound.r.domElement||!ev||ev.token!==eventIDs.get(e)||!ev.trusted||!ev.targetCurrent||!ev.pointOwnsCanvas||ev.buttons!==0)throw Error('No exact live source native pointer release');
 const all=[];model.traverse(o=>{if(o.isMesh&&visible(o,model))all.push(o)});const h=ray.intersectObject(model,true).find(k=>visible(k.object,model));const row={...identity(),eventToken:ev.token,eventOrdinal:ev.ordinal,camera:camera(),candidates:all.map(o=>o.uuid),origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),hit:h?{uuid:h.object.uuid,name:h.object.name,path:activePath(h.object,model),owner:owner(x,h.object),face:h.faceIndex,distance:h.distance,world:h.point.toArray()}:null};hits.push(row);return row
};
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const blobs=[],blobPending=[],nativeCreate=URL.createObjectURL,nativeRevoke=URL.revokeObjectURL;
URL.createObjectURL=function(value){const url=Reflect.apply(nativeCreate,this,arguments);if(value instanceof Blob){const row={...identity(),documentURL:location.href,blobURL:url,type:value.type,size:value.size,stack:String(new Error().stack),revocations:[]};blobs.push(row);blobPending.push(value.arrayBuffer().then(async a=>{const b=new Uint8Array(a);row.base64=b64(b);row.sha256=await sha(b);row.resolvedOrdinal=ordinal();row.resolvedTime=time()}))}return url};
URL.revokeObjectURL=function(url){const row=blobs.find(x=>x.blobURL===url);if(row)row.revocations.push({...identity(),documentURL:location.href,blobURL:url,stack:String(new Error().stack)});return Reflect.apply(nativeRevoke,this,arguments)};
function field(p,fmt,includeRaw){if(!p)return Promise.resolve(null);const A=new Uint8Array(p.count*p.itemSize*4),v=new DataView(A.buffer);for(let i=0;i<p.count;i++)for(let k=0;k<p.itemSize;k++){const x=p.getComponent(i,k);if(!Number.isFinite(x))throw Error('Nonfinite actual source geometry');if(fmt==='u32'){if(!Number.isInteger(x)||x<0||x>4294967295)throw Error('Invalid source index');v.setUint32((i*p.itemSize+k)*4,x,true)}else v.setFloat32((i*p.itemSize+k)*4,x,true)}return sha(A).then(h=>({count:p.count,itemSize:p.itemSize,bytes:A.length,sha256:h,...(includeRaw?{base64:b64(A)}:{})}))}
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
q.geometry=async includeRaw=>{
 const x=state(),start=identity(),g=bound.r.getContext(),out=[],pending=[],beforeCamera=camera();x.active.updateMatrixWorld(true);
 function walk(m,path,ancestor){
  if(m.isMesh){const a=m.geometry,record={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,parentUUID:m.parent.uuid,uuid:m.uuid,owner:owner(x,m),matrix:arr(m.matrixWorld.elements),inverse:arr(m.matrixWorld.clone().invert().elements),visible:m.visible,ancestorVisible:ancestor,material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)};out.push(record);
   for(const [key,p,fmt]of [['position',a.attributes.position,'f32'],['normal',a.attributes.normal,'f32'],['uv',a.attributes.uv,'f32'],['index',a.index,'u32']])pending.push(field(p,fmt,includeRaw).then(v=>{record[key]=v}))
  }m.children.forEach((c,i)=>walk(c,path.concat(i),ancestor&&m.visible))
 }
 walk(x.active,[],true);await Promise.all(pending);
 const after=identity(),afterCamera=camera();if(JSON.stringify(beforeCamera)!==JSON.stringify(afterCamera)||beforeCamera.context!==ctxid(g)||start.raw!==after.raw||start.writes!==after.writes)throw Error('Native source geometry changed during digest collection');
 return {...start,afterOrdinal:after.ordinal,afterTime:after.time,source:pose(x),camera:beforeCamera,rawGeometry:!!includeRaw,meshes:out}
};
function layout(){
 const can=el(DOC),frame=el('bjd-frame'),r=document.documentElement,b=document.body,box=e=>({id:e.id,tag:e.tagName,current:e.ownerDocument===document&&e.isConnected&&(!e.id||current(e)),rect:rect(e),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],offset:[e.offsetWidth,e.offsetHeight]});
 const role=id=>{const e=el(id),s=getComputedStyle(e),nodes=Array.from(e.childNodes),lines=[],members=[],rr=v=>({x:v.x,y:v.y,width:v.width,height:v.height,right:v.right,bottom:v.bottom}),query=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily.split(',')[0].trim();
  for(let i=0;i<nodes.length;i++){const n=nodes[i];if(n.nodeType!==Node.TEXT_NODE)throw Error('Source plain status role changed');const a=document.createRange();a.selectNodeContents(n);for(const v of a.getClientRects())lines.push(rr(v));let j=0;for(const ch of n.data){const end=j+ch.length;if(!/\s/u.test(ch)){const z=document.createRange();z.setStart(n,j);z.setEnd(n,end);members.push({char:ch,node:i,start:j,end,rect:rr(z.getBoundingClientRect())})}j=end}}
  return {...box(e),text:e.textContent,role:e.getAttribute('role'),live:e.getAttribute('aria-live'),style:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontStyle:s.fontStyle,fontWeight:s.fontWeight,display:s.display,visibility:s.visibility,opacity:s.opacity},query,ready:document.fonts.check(query,e.textContent),nodes:nodes.map(n=>n.data),lines,members}
 };
 return {viewport:[innerWidth,innerHeight],root:{client:[r.clientWidth,r.clientHeight],scroll:[r.scrollWidth,r.scrollHeight]},body:{client:[b.clientWidth,b.clientHeight],scroll:[b.scrollWidth,b.scrollHeight]},scroll:[scrollX,scrollY],owner:box(frame),canvas:{...box(can),inlineStyle:{attribute:can.getAttribute('style'),cssText:can.style.cssText,touchAction:can.style.touchAction}},elements:[el('bjd-review'),el('bjd-asset'),el('bjd-hinge'),el('bjd-views'),frame,can,el('bjd-references'),...document.querySelectorAll('.bjd-table')].map(box),roles:[role('bjd-status'),role('bjd-part')]}
};
q.snapshot=()=>{const g=bound?.r.getContext();return {...identity(),theme:document.documentElement.dataset.theme,hidden:document.hidden,source:bound?pose(state()):null,camera:bound?camera():null,controls:controls(),layout:layout(),graphics:g?{context:ctxid(g),...counts(g),nativeLost:g.isContextLost(),lastFrame:frames.at(-1)?.ordinal??null}:null}};
// Real document wheel and scroll events are outside the canvas source gesture.
const documentScrolls=[],documentWheels=[];
window.addEventListener('wheel',e=>{
 const t=e.target,at=document.elementFromPoint(e.clientX,e.clientY);
 if(!bound||!e.isTrusted||t===bound.r.domElement||!t?.isConnected||t.ownerDocument!==document||t.getRootNode()!==document||at!==t)return;
 documentWheels.push({...identity(),trusted:true,currentOwner:true,targetTag:t.tagName,point:[e.clientX,e.clientY],delta:[e.deltaX,e.deltaY,e.deltaZ,e.deltaMode],scroll:[scrollX,scrollY],rect:rect(bound.r.domElement),source:pose(state()),context:ctxid(bound.r.getContext())});
},true);
window.addEventListener('scroll',e=>{
 if(!bound||!e.isTrusted||e.target!==document||e.currentTarget!==window)return;
 documentScrolls.push({...identity(),trusted:true,currentDocument:true,scroll:[scrollX,scrollY],rect:rect(bound.r.domElement),source:pose(state()),context:ctxid(bound.r.getContext())});
},true);
q.eventCount=()=>events.length;
q.gl=action=>{
 const g=bound?.r.getContext();if(!g||!glOwner(g)||!['lose','restore'].includes(action))throw Error('Exact native current source GL required');
 const s=counts(g);if(action==='lose'){if(loss&&!loss.restored||g.isContextLost())throw Error('Native loss epoch already active');const extension=g.getExtension('WEBGL_lose_context');if(!extension)throw Error('Native loss extension missing');loss={extension,g,id:s.lossCalls+1,restored:false}}
 else if(!loss||loss.restored||loss.g!==g||!g.isContextLost())throw Error('Native restore must use same lost epoch');
 const row={...identity(),kind:'gl',action,epoch:loss.id,context:ctxid(g),before:g.isContextLost(),draws:s.draws,clears:s.clears,currentCanvas:glOwner(g)};
 if(action==='lose'){s.lossCalls++;loss.extension.loseContext()}else{const e=events.slice().reverse().find(v=>v.type==='webglcontextlost'&&v.stage==='post-task'&&v.trusted&&v.context===ctxid(g)&&v.defaultPrevented);if(!e)throw Error('Native context loss must settle before restore');row.lossToken=e.token;row.lossOrdinal=e.ordinal;s.restoreCalls++;loss.restored=true;loss.extension.restoreContext()}
 row.after=g.isContextLost();row.afterOrdinal=ordinal();row.afterTime=time();interventions.push(row);return row
};
q.evidence=async()=>{await Promise.all(blobPending);return {...identity(),events,frames,hits,binds,interventions,writes,blobs,documentScrolls,documentWheels,stats:bound?{...counts(bound.r.getContext())}:null}};
})();
