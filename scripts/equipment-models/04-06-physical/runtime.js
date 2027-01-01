(function(){
'use strict';
const DOC='wbr-model',KEY='bts.equipment.04-06.dry-review.v1',el=id=>document.getElementById(id),time=()=>performance.now(),documentToken=crypto.randomUUID(),timeOrigin=performance.timeOrigin;
const q=Object.create(null);Object.defineProperty(globalThis,'__wetPhysicalQA',{value:q,writable:false,configurable:false});
let seq=0,eventSeq=0,bound=null,loss=null;const ordinal=()=>++seq,events=[],frames=[],hits=[],binds=[],interventions=[],writes=[],eventIDs=new WeakMap();
const nativeRect=Element.prototype.getBoundingClientRect;let measuredLabel=null;Element.prototype.getBoundingClientRect=function(...args){const b=Reflect.apply(nativeRect,this,args);if(this.id==='wbr-part-label'&&current(this)&&!this.hidden&&bound&&frames.length){const x=state(),s=getComputedStyle(this),primary=s.fontFamily.split(',')[0].trim(),query=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+primary;measuredLabel={frame:frames.at(-1).ordinal,active:x.active.uuid,part:x.chosen,left:this.style.left,top:this.style.top,width:b.width,height:b.height,documentToken,timeOrigin,ordinal:ordinal(),time:time(),font:{fontFamily:s.fontFamily,fontSize:s.fontSize,fontStyle:s.fontStyle,fontWeight:s.fontWeight,query,ready:document.fonts.check(query,this.textContent),fonts:Array.from(document.fonts,f=>({family:f.family,weight:f.weight,style:f.style,status:f.status}))},stack:String(new Error().stack)}}return b};const rect=e=>{const b=Reflect.apply(nativeRect,e,[]);return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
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
const themeWrites=[];
for(const name of ['setItem','removeItem','clear']){const native=Storage.prototype[name];Storage.prototype[name]=function(...args){const area=this===localStorage?'local':this===sessionStorage?'session':null,key=name==='clear'?null:String(args[0]),theme=area==='local'&&name==='setItem'&&key==='bts_theme',before=area&&key!==null?this.getItem(key):null;const result=Reflect.apply(native,this,args);if(area){const row={...identity(),area,key,method:name,before,beforeUnits:units(before),after:key!==null?this.getItem(key):null,afterUnits:units(key!==null?this.getItem(key):null),stack:String(new Error().stack)};(theme?themeWrites:writes).push(row)}return result}};
const digests=[],digestPending=[],nativeDigest=SubtleCrypto.prototype.digest;
SubtleCrypto.prototype.digest=function(...args){
 const [algorithm,raw]=args,stack=String(new Error().stack),names=typeof algorithm==='string'?algorithm:algorithm?.name,n=raw instanceof ArrayBuffer?raw.byteLength:null;
 const owned=[823376,24257,108244].includes(n)&&stack.includes('/_astro/');let row=null;
 if(owned){row={...identity(),algorithm:names,bytes:n,stack};digests.push(row)}
 const result=Reflect.apply(nativeDigest,this,args);
 if(row)digestPending.push(result.then(v=>{row.sha256=Array.from(new Uint8Array(v),x=>x.toString(16).padStart(2,'0')).join('');row.afterOrdinal=ordinal();row.afterTime=time()},e=>{row.error=String(e);row.afterOrdinal=ordinal();row.afterTime=time()}));
 return result;
};
const arr=x=>Array.from(x);
function state(){
 if(!bound)return null;const x=bound.live();
 if(!x||!x.active||x.active.parent!==bound.world||bound.world.children.length!==1||bound.world.children[0]!==x.active||!(x.owners instanceof Map)||!(x.glazing instanceof Set)||!['enhanced','direct','history'].includes(x.asset)||typeof x.view!=='string'||typeof x.chosen!=='string'||!x.pose||Object.keys(x.pose).sort().join(',')!=='shield,tray,wand'||Object.values(x.pose).some(v=>typeof v!=='boolean')||x.asset!=='enhanced'&&Object.values(x.pose).some(Boolean)||!x.target?.isVector3)throw Error('Exact live wet documentary source unavailable');return x
}
const pose=x=>({asset:x.asset,view:x.view,chosen:x.chosen,pose:{...x.pose},active:x.active.uuid,target:x.target.toArray()});
const camera=()=>{const {r,s,c}=bound,x=state(),g=r.getContext(),can=r.domElement,b=rect(can);c.updateMatrixWorld(true);return {...pose(x),scene:s.uuid,camera:c.uuid,context:ctxid(g),currentCanvas:current(can),matrix:arr(c.matrixWorld.elements),projection:arr(c.projectionMatrix.elements),inverse:arr(c.projectionMatrixInverse.elements),position:c.position.toArray(),fov:c.fov,aspect:c.aspect,near:c.near,far:c.far,zoom:c.zoom,rect:b,scroll:[scrollX,scrollY],backing:[can.width,can.height],pixelRatio:r.getPixelRatio(),nativeLost:g.isContextLost(),renderOrdinal:frames.at(-1)?.ordinal??null}};
const selection=e=>({id:e.id,tag:e.tagName,current:current(e),value:e.value,disabled:e.disabled,options:Array.from(e.options,o=>({value:o.value,text:o.textContent,disabled:o.disabled,selected:o.selected}))});
function controls(){const button=k=>{const b=el('wbr-'+k+'-preview');return{id:b.id,tag:b.tagName,text:b.textContent,disabled:b.disabled,pressed:b.getAttribute('aria-pressed'),current:current(b)}};return{asset:selection(el('wbr-asset-mode')),part:selection(el('wbr-part')),shield:button('shield'),tray:button('tray'),wand:button('wand'),views:Array.from(el('wbr-views').querySelectorAll('button[data-view]'),b=>({view:b.dataset.view,hidden:b.hidden,disabled:b.disabled,current:b.ownerDocument===document&&b.isConnected&&b.parentElement===el('wbr-views')})),status:el('wbr-status').textContent,partInfo:el('wbr-part-info').textContent}}
let assetKeyPending=null;const assetReleaseEvents=new WeakMap();
const assetFocus=()=>{const a=document.activeElement;return {id:a?.id||null,tag:a?.tagName??null,current:!!a&&a.ownerDocument===document&&a.isConnected===true&&a.getRootNode()===document}};
q.assetKeyState=()=>{const a=el('wbr-asset-mode');if(!bound||!current(a))throw Error('No live source asset SELECT');return {...identity(),source:pose(state()),selected:selection(a),focused:document.activeElement===a,focus:assetFocus()}};
function eventRow(e,stage){const t=e.target,id=t?.id??null,view=t?.dataset?.view??null;
 let release=assetReleaseEvents.get(e);
 if(stage==='early'&&e.type==='keyup'&&e instanceof KeyboardEvent&&e.isTrusted===true&&assetKeyPending&&e.key===assetKeyPending.key){
  const a=el('wbr-asset-mode'),kind=t===window?'window':t===document?'document':t===document.body?'body':t===document.documentElement?'html':t===document.activeElement?'active':null;
  if(t!==a&&kind&&current(a)&&((kind==='window'||kind==='document')||(t.ownerDocument===document&&t.isConnected===true&&t.getRootNode()===document))){
   release={...assetKeyPending,targetKind:kind,targetIsActive:t===document.activeElement,focus:assetFocus(),selected:selection(a)};
   assetReleaseEvents.set(e,release)
  }
  assetKeyPending=null
 }
 if(!(release||id===DOC||['wbr-asset-mode','wbr-part','wbr-shield-preview','wbr-tray-preview','wbr-wand-preview','wbr-reset-view','wbr-labels','themeToggle'].includes(id)||(view&&t.parentElement===el('wbr-views'))))return null;
 let token=eventIDs.get(e);if(!token){token=++eventSeq;eventIDs.set(e,token)}
 const row={...identity(),token,stage,type:e.type,id,view,tag:t?.tagName??null,trusted:e.isTrusted===true,phase:e.eventPhase,targetCurrent:release?true:id?current(t):t.ownerDocument===document&&t.isConnected&&t.parentElement===el('wbr-views'),defaultPrevented:e.defaultPrevented,source:bound?pose(state()):null,theme:document.documentElement.dataset.theme,key:e instanceof KeyboardEvent?e.key:null,selected:t instanceof HTMLSelectElement?selection(t):null};
 if(e instanceof PointerEvent||e instanceof WheelEvent){const at=document.elementFromPoint(e.clientX,e.clientY);Object.assign(row,{x:e.clientX,y:e.clientY,pointOwner:at?.id??null,pointOwnsCanvas:at===t&&id===DOC,button:e.button,buttons:e.buttons,pointerId:e instanceof PointerEvent?e.pointerId:null,pointerType:e instanceof PointerEvent?e.pointerType:null,primary:e instanceof PointerEvent?e.isPrimary:null,delta:e instanceof WheelEvent?[e.deltaX,e.deltaY,e.deltaZ,e.deltaMode]:null})}
 if(id===DOC&&bound){const gl=bound.r.getContext();Object.assign(row,{context:ctxid(gl),nativeLost:gl.isContextLost(),draws:counts(gl).draws,clears:counts(gl).clears})}if(id==='wbr-labels')row.checked=t.checked;
 if(release){row.assetRelease=release;row.id=id||null;}
 if(stage==='early'&&id==='wbr-asset-mode'&&row.trusted&&row.targetCurrent&&row.tag==='SELECT'){
  if(e.type==='keydown'&&['Home','End','ArrowDown','ArrowUp'].includes(row.key))assetKeyPending={key:row.key,downToken:token,changeToken:null};
  if(e.type==='change'&&assetKeyPending)assetKeyPending.changeToken=token
 }
 events.push(row);return row
}
for(const t of ['click','input','change','keydown','keyup','pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture','wheel','webglcontextlost','webglcontextrestored']){
 window.addEventListener(t,e=>{const r=eventRow(e,'early');if(r&&t.startsWith('webglcontext'))setTimeout(()=>eventRow(e,'post-task'),0)},true);window.addEventListener(t,e=>eventRow(e,'bubble'),false)
}
q.bind=(r,s,c,world,live)=>{
 if(bound||!r?.isWebGLRenderer||!s?.isScene||!c?.isPerspectiveCamera||!world?.isGroup||world.parent!==s||typeof live!=='function'||!current(r.domElement)||r.domElement.id!==DOC)throw Error('Invalid actual wet source renderer lexical grant');
 bound={r,s,c,world,live};const x=state(),g=r.getContext(),grant={...identity(),scene:s.uuid,camera:c.uuid,world:world.uuid,context:ctxid(g),canvas:DOC,currentCanvas:current(r.domElement),ownerMap:x.owners instanceof Map,source:pose(x)};binds.push(grant);
 const native=r.render;r.render=function(...args){
  if(this!==r||args[0]!==s||args[1]!==c)throw Error('Foreign source renderer invocation');const a=state(),gl=r.getContext(),before={...counts(gl)},v=rect(r.domElement),begin={...identity(),scene:s.uuid,camera:c.uuid,context:ctxid(gl),source:pose(a),theme:document.documentElement.dataset.theme,canvas:DOC,rect:v,pixelRatio:r.getPixelRatio(),backing:[r.domElement.width,r.domElement.height],matte:s.background?.getHexString?.()??null,scroll:[scrollX,scrollY],viewport:arr(gl.getParameter(gl.VIEWPORT)),nativeLost:gl.isContextLost(),before};
  let result;try{result=Reflect.apply(native,this,args)}catch(e){begin.error=String(e);throw e}finally{begin.after={...counts(gl)};begin.afterOrdinal=ordinal();begin.afterTime=time();begin.viewportAfter=arr(gl.getParameter(gl.VIEWPORT));begin.backingAfter=[r.domElement.width,r.domElement.height];begin.nativeLostAfter=gl.isContextLost();begin.currentCanvas=current(r.domElement);begin.cameraMatrix=arr(c.matrixWorld.elements);begin.projection=arr(c.projectionMatrix.elements);frames.push(begin)}return result
 };return grant
};
const activePath=(o,root)=>{const path=[];for(;o!==root;){const parent=o.parent;if(!parent)throw Error('Native ray not in exact active tree');path.unshift(parent.children.indexOf(o));o=parent}return path};
const visible=(o,root)=>{for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false};
q.nativeHit=(ray,model,owners,glazing)=>{
 const x=state(),e=window.event,ev=events.slice().reverse().find(v=>v.stage==='early'&&v.type==='pointerup'&&v.id===DOC);
 if(!bound||model!==x.active||owners!==x.owners||glazing!==x.glazing||!ray?.ray||!(e instanceof PointerEvent)||!e.isTrusted||e.type!=='pointerup'||e.target!==bound.r.domElement||!ev||ev.token!==eventIDs.get(e)||!ev.trusted||!ev.targetCurrent||!ev.pointOwnsCanvas||ev.buttons!==0)throw Error('No exact live source native pointer release');
 const all=[];model.traverse(o=>{if(o.isMesh&&visible(o,model))all.push(o)});if(all.some(o=>!owners.has(o)))throw Error('Incomplete current exact owner map');
 const hs=ray.intersectObject(model,true).filter(k=>visible(k.object,model)),surface=hs[0],h=hs.find(k=>!glazing.has(k.object));
 const part=k=>k?{uuid:k.object.uuid,name:k.object.name,path:activePath(k.object,model),owner:owners.get(k.object)??null,glazing:glazing.has(k.object),face:k.faceIndex,distance:k.distance,world:k.point.toArray()}:null;
 const row={...identity(),eventToken:ev.token,eventOrdinal:ev.ordinal,camera:camera(),candidates:all.map(o=>o.uuid),origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),surface:part(surface),hit:part(h)};hits.push(row);return row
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
  if(m.isMesh){const a=m.geometry,record={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,parentUUID:m.parent.uuid,uuid:m.uuid,owner:x.owners.get(m)??null,glazing:x.glazing.has(m),matrix:arr(m.matrixWorld.elements),inverse:arr(m.matrixWorld.clone().invert().elements),visible:m.visible,ancestorVisible:ancestor,material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)};out.push(record);
   for(const [key,p,fmt]of [['position',a.attributes.position,'f32'],['normal',a.attributes.normal,'f32'],['uv',a.attributes.uv,'f32'],['index',a.index,'u32']])pending.push(field(p,fmt,includeRaw).then(v=>{record[key]=v}))
  }m.children.forEach((c,i)=>walk(c,path.concat(i),ancestor&&m.visible))
 }
 walk(x.active,[],true);await Promise.all(pending);
 const after=identity(),afterCamera=camera();if(JSON.stringify(beforeCamera)!==JSON.stringify(afterCamera)||beforeCamera.context!==ctxid(g)||start.raw!==after.raw||start.writes!==after.writes)throw Error('Native source geometry changed during digest collection');
 return {...start,afterOrdinal:after.ordinal,afterTime:after.time,source:pose(x),camera:beforeCamera,rawGeometry:!!includeRaw,ownerMapSize:x.owners.size,meshes:out}
};
function labelWitness(label,owner,s){
 const source=bound?state():null,shown=!label.hidden&&s.display!=='none',primary=s.fontFamily.split(',')[0].trim(),query=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+primary;
 const rr=b=>({x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom});
 const nodes=Array.from(label.childNodes),lines=[],members=[];
 if(shown)for(let i=0;i<nodes.length;i++){
  const n=nodes[i];if(n.nodeType!==Node.TEXT_NODE)throw Error('Expected source plain floating label text');
  const whole=document.createRange();whole.selectNodeContents(n);for(const b of whole.getClientRects())lines.push(rr(b));
  let j=0;for(const ch of n.data){const end=j+ch.length;if(!/\s/u.test(ch)){const r=document.createRange();r.setStart(n,j);r.setEnd(n,end);members.push({char:ch,node:i,start:j,end,rect:rr(r.getBoundingClientRect())})}j=end}
 }
 return {id:label.id,tag:label.tagName,parent:label.parentElement?.id??null,offsetOwner:label.offsetParent===owner,checked:el('wbr-labels').checked,documentToken,timeOrigin,active:source?.active?.uuid??null,frame:frames.at(-1)?.ordinal??null,
  measured:shown&&source?measuredLabel:null,query,ready:shown?document.fonts.check(query,label.textContent):false,fonts:shown?Array.from(document.fonts,f=>({family:f.family,weight:f.weight,style:f.style,status:f.status})):[],nodes:shown?nodes.map(n=>n.data):[],lines,members};
}
function layout(){
 const can=el(DOC),owner=el('wbr-viewport'),label=el('wbr-part-label'),r=document.documentElement,b=document.body,s=getComputedStyle(label),box=e=>({id:e.id,tag:e.tagName,current:e.ownerDocument===document&&e.isConnected&&(!e.id||current(e)),rect:rect(e),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],offset:[e.offsetWidth,e.offsetHeight]});
 const list=[el('wet-physical'),el('wbr-asset-mode'),el('wbr-part'),el('wbr-shield-preview'),el('wbr-tray-preview'),el('wbr-wand-preview'),el('wbr-views'),owner,can,el('wet-physical-reference')].filter(Boolean).map(e=>box(e));
 return {viewport:[innerWidth,innerHeight],root:{client:[r.clientWidth,r.clientHeight],scroll:[r.scrollWidth,r.scrollHeight]},body:{client:[b.clientWidth,b.clientHeight],scroll:[b.scrollWidth,b.scrollHeight]},scroll:[scrollX,scrollY],owner:box(owner),canvas:{...box(can),inlineStyle:{attribute:can.getAttribute('style'),cssText:can.style.cssText,touchAction:can.style.touchAction,height:can.style.height,touchPriority:can.style.getPropertyPriority('touch-action'),heightPriority:can.style.getPropertyPriority('height'),length:can.style.length}},elements:list,label:{current:current(label),hidden:label.hidden,text:label.textContent,rect:rect(label),visible:getComputedStyle(label).display!=='none'&&!label.hidden,style:{fontFamily:s.fontFamily,fontSize:s.fontSize,color:s.color,background:s.backgroundColor,transform:s.transform,position:s.position,left:s.left,top:s.top,fontStyle:s.fontStyle,fontWeight:s.fontWeight,display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents,textAlign:s.textAlign,border:s.borderTopColor,rootFontSize:getComputedStyle(document.documentElement).fontSize,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,boxSizing:s.boxSizing,padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],borderWidths:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],borderStyles:[s.borderTopStyle,s.borderRightStyle,s.borderBottomStyle,s.borderLeftStyle],borderColors:[s.borderTopColor,s.borderRightColor,s.borderBottomColor,s.borderLeftColor]},dataset:{...label.dataset},witness:labelWitness(label,owner,s)}};
}
q.snapshot=()=>{const g=bound?.r.getContext();return {...identity(),theme:document.documentElement.dataset.theme,hidden:document.hidden,source:bound?pose(state()):null,camera:bound?camera():null,controls:controls(),layout:layout(),graphics:g?{context:ctxid(g),...counts(g),nativeLost:g.isContextLost(),lastFrame:frames.at(-1)?.ordinal??null}:null}};
q.eventCount=()=>events.length;
q.gl=action=>{
 const g=bound?.r.getContext();if(!g||!glOwner(g)||!['lose','restore'].includes(action))throw Error('Exact native current source GL required');
 const s=counts(g);if(action==='lose'){if(loss&&!loss.restored||g.isContextLost())throw Error('Native loss epoch already active');const extension=g.getExtension('WEBGL_lose_context');if(!extension)throw Error('Native loss extension missing');loss={extension,g,id:s.lossCalls+1,restored:false}}
 else if(!loss||loss.restored||loss.g!==g||!g.isContextLost())throw Error('Native restore must use same lost epoch');
 const row={...identity(),kind:'gl',action,epoch:loss.id,context:ctxid(g),before:g.isContextLost(),draws:s.draws,clears:s.clears,currentCanvas:glOwner(g)};
 if(action==='lose'){s.lossCalls++;loss.extension.loseContext()}else{const e=events.slice().reverse().find(v=>v.type==='webglcontextlost'&&v.stage==='post-task'&&v.trusted&&v.context===ctxid(g)&&v.defaultPrevented);if(!e)throw Error('Native context loss must settle before restore');row.lossToken=e.token;row.lossOrdinal=e.ordinal;s.restoreCalls++;loss.restored=true;loss.extension.restoreContext()}
 row.after=g.isContextLost();row.afterOrdinal=ordinal();row.afterTime=time();interventions.push(row);return row
};
q.evidence=async()=>{await Promise.all([...blobPending,...digestPending]);return {...identity(),events,frames,hits,binds,interventions,writes,themeWrites,digests,blobs,stats:bound?{...counts(bound.r.getContext())}:null}};
})();
