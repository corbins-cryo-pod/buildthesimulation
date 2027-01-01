(function(){
'use strict';
const DOC='pmr-doc-model',THEME='bts_theme',el=id=>document.getElementById(id),time=()=>performance.now(),documentToken=crypto.randomUUID(),timeOrigin=performance.timeOrigin;
const q=Object.create(null);Object.defineProperty(globalThis,'__lpkfPhysicalQA',{value:q,writable:false,configurable:false});
let seq=0,eventSeq=0,bound=null,loss=null;const ordinal=()=>++seq,events=[],frames=[],hits=[],binds=[],interventions=[],writes=[],eventIDs=new WeakMap();
const rect=e=>{const b=Reflect.apply(nativeLabelRect,e,[]);return{x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom}};
// Retain the source's actual pre-clamp native size measurement. QA's own
// layout census calls the original method directly, so cannot replace it.
const nativeLabelRect=Element.prototype.getBoundingClientRect;let measuredLabel=null;
Element.prototype.getBoundingClientRect=function(...args){
 const b=Reflect.apply(nativeLabelRect,this,args);
 if(this.id==='pmr-doc-part-label'&&current(this)&&!this.hidden&&bound&&frames.length){
  measuredLabel={frame:frames.at(-1).ordinal,active:state().active.uuid,part:el('pmr-doc-part').value,left:this.style.left,top:this.style.top,width:b.width,height:b.height,stack:String(new Error().stack)};
 }
 return b;
};
const raw=()=>{const rows=[];for(const [kind,store]of [['local',localStorage],['session',sessionStorage]])for(let i=0;i<store.length;i++){const key=store.key(i);if(kind!=='local'||key!==THEME)rows.push([kind,key,store.getItem(key)])}rows.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));return rows.length?JSON.stringify(rows):null},units=s=>s===null?null:Array.from({length:s.length},(_,i)=>s.charCodeAt(i));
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
  const own=(this===localStorage||this===sessionStorage)&&!(this===localStorage&&name!=='clear'&&String(args[0])===THEME),before=own?raw():null;
  const result=Reflect.apply(native,this,args);
  if(own)writes.push({...identity(),method:name,before,beforeUnits:units(before),after:raw(),afterUnits:units(raw()),stack:String(new Error().stack)});
  return result;
 };
}
function state(){
 if(!bound)return null;
 const x=bound.live();if(!x||!x.active||x.active.parent!==bound.world||bound.world.children.length!==1||bound.world.children[0]!==x.active||!(bound.owners instanceof Map)||!['enhanced','direct','history'].includes(x.asset)||typeof x.view!=='string'||typeof x.guardOpen!=='boolean'||typeof x.headApproach!=='boolean'||typeof x.carrierMoved!=='boolean'||x.headApproach&&!x.guardOpen||x.asset==='direct'&&(x.headApproach||x.carrierMoved)||x.asset==='history'&&(x.guardOpen||x.headApproach||x.carrierMoved)||!x.target?.isVector3)throw Error('Current exact lexical source model/pose unavailable');
 return x;
}
const pose=x=>({asset:x.asset,view:x.view,guardOpen:x.guardOpen,headApproach:x.headApproach,carrierMoved:x.carrierMoved,active:x.active.uuid,target:x.target.toArray()});
const arr=x=>Array.from(x);
const camera=()=>{
 const {r,s,c}=bound,x=state(),g=r.getContext(),can=r.domElement,b=rect(can);c.updateMatrixWorld(true);
 return {...pose(x),scene:s.uuid,camera:c.uuid,context:ctxid(g),currentCanvas:current(can),matrix:arr(c.matrixWorld.elements),projection:arr(c.projectionMatrix.elements),inverse:arr(c.projectionMatrixInverse.elements),position:c.position.toArray(),target:x.target.toArray(),fov:c.fov,aspect:c.aspect,near:c.near,far:c.far,zoom:c.zoom,rect:b,scroll:[scrollX,scrollY],backing:[can.width,can.height],pixelRatio:r.getPixelRatio(),nativeLost:g.isContextLost(),renderOrdinal:frames.at(-1)?.ordinal??null};
};
const selection=e=>({id:e.id,tag:e.tagName,current:current(e),value:e.value,disabled:e.disabled,options:Array.from(e.options,o=>({value:o.value,text:o.textContent,disabled:o.disabled,selected:o.selected}))});
const controls=()=>{
 const a=el('pmr-doc-asset-mode'),p=el('pmr-doc-part'),g=el('pmr-doc-guard-preview'),h=el('pmr-doc-head-preview'),co=el('pmr-doc-coupon-preview'),button=o=>({text:o.textContent,disabled:o.disabled,pressed:o.getAttribute('aria-pressed'),current:current(o)});
 return {asset:selection(a),part:selection(p),guard:button(g),head:button(h),coupon:button(co),views:Array.from(el('pmr-doc-views').querySelectorAll('button[data-view]'),b=>({view:b.dataset.view,hidden:b.hidden,disabled:b.disabled,current:b.ownerDocument===document&&b.isConnected})),status:el('pmr-doc-asset').textContent,partInfo:el('pmr-doc-part-info').textContent,gauge:selection(el('pmr-doc-gauge')),gaugeResult:el('pmr-doc-gauge-result').textContent};
};
function eventRow(e,stage){
 const t=e.target,id=t?.id??null,view=t?.dataset?.view??null;
 if(!(id===DOC||id==='pmr-doc-asset-mode'||id==='pmr-doc-part'||id==='pmr-doc-guard-preview'||id==='pmr-doc-head-preview'||id==='pmr-doc-gauge'||id==='pmr-doc-coupon-preview'||id==='pmr-doc-camera-reset'||id==='pmr-doc-label-toggle'||id==='themeToggle'||(view&&t.parentElement===el('pmr-doc-views'))))return null;
 let token=eventIDs.get(e);if(!token){token=++eventSeq;eventIDs.set(e,token)}
 const row={...identity(),token,stage,type:e.type,id,view,tag:t?.tagName??null,trusted:e.isTrusted===true,phase:e.eventPhase,targetCurrent:id?current(t):t.ownerDocument===document&&t.isConnected&&t.parentElement===el('pmr-doc-views'),defaultPrevented:e.defaultPrevented,selected:t instanceof HTMLSelectElement?selection(t):null,source:bound?pose(state()):null,theme:document.documentElement.dataset.theme,key:e instanceof KeyboardEvent?e.key:null};
 if(e instanceof PointerEvent||e instanceof WheelEvent){const at=document.elementFromPoint(e.clientX,e.clientY);Object.assign(row,{x:e.clientX,y:e.clientY,pointOwner:at?.id??null,pointOwnsCanvas:at===t&&id===DOC,button:e.button,buttons:e.buttons,pointerId:e instanceof PointerEvent?e.pointerId:null,pointerType:e instanceof PointerEvent?e.pointerType:null,primary:e instanceof PointerEvent?e.isPrimary:null,delta:e instanceof WheelEvent?[e.deltaX,e.deltaY,e.deltaZ,e.deltaMode]:null})}
 if(id===DOC&&bound){const gl=bound.r.getContext();Object.assign(row,{context:ctxid(gl),nativeLost:gl.isContextLost(),draws:counts(gl).draws,clears:counts(gl).clears})}
 if(e.type==='click'&&id==='pmr-doc-label-toggle')row.checked=t.checked;
 events.push(row);return row;
}
for(const type of ['click','input','change','keydown','keyup','pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture','wheel','webglcontextlost','webglcontextrestored']){
 window.addEventListener(type,e=>{
  const r=eventRow(e,'early');if(r&&type.startsWith('webglcontext'))setTimeout(()=>eventRow(e,'post-task'),0);
 },true);
 window.addEventListener(type,e=>eventRow(e,'bubble'),false);
}
q.bind=(r,s,c,world,owners,live)=>{
 if(bound||!r?.isWebGLRenderer||!s?.isScene||!c?.isPerspectiveCamera||!world?.isGroup||world.parent!==s||!(owners instanceof Map)||typeof live!=='function'||!current(r.domElement)||r.domElement.id!==DOC)throw Error('Invalid actual native source renderer lexical grant');
 bound={r,s,c,world,owners,live};const x=state(),g=r.getContext();
 const grant={...identity(),scene:s.uuid,camera:c.uuid,world:world.uuid,context:ctxid(g),canvas:DOC,currentCanvas:current(r.domElement),ownerMap:owners instanceof Map,source:pose(x)};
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
const activePath=(o,root)=>{const path=[];for(;o!==root;){const parent=o.parent;if(!parent)throw Error('Native source ray not in exact active tree');path.unshift(parent.children.indexOf(o));o=parent}return path};
q.nativeHit=(ray,model,owners,picker)=>{
 const x=state(),e=window.event;const ev=events.slice().reverse().find(v=>v.stage==='early'&&v.type==='pointerup'&&v.id===DOC);
 if(!bound||model!==x.active||owners!==bound.owners||typeof picker!=='function'||!ray?.ray||!(e instanceof PointerEvent)||!e.isTrusted||e.type!=='pointerup'||e.target!==bound.r.domElement||!ev||ev.token!==eventIDs.get(e)||!ev.trusted||!ev.targetCurrent||!ev.pointOwnsCanvas||ev.buttons!==0)throw Error('No exact live source native pointer release and owner map');
 const all=[];model.traverse(o=>{if(o.isMesh)all.push(o)});const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};const candidates=all.filter(o=>visible(o)&&o.userData.glazing!==true),actual=ray.intersectObject(model,true),h=picker(actual,owners),expected=actual.find(v=>visible(v.object)&&v.object.userData.glazing!==true);
 if(h!==expected||h&&!candidates.includes(h.object))throw Error('Actual lexical source frontmost recursive owner visibility/glazing mismatch');
 const describe=v=>({uuid:v.object.uuid,name:v.object.name,path:activePath(v.object,model),owner:owners.get(v.object)??null,face:v.faceIndex,distance:v.distance,world:v.point.toArray(),glazing:v.object.userData.glazing===true});
 const skipped=actual.slice(0,h?actual.indexOf(h):actual.length).map(v=>({...describe(v),visible:visible(v.object)}));
 const row={...identity(),eventToken:ev.token,eventOrdinal:ev.ordinal,camera:camera(),candidates:candidates.map(o=>o.uuid),skipped,origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),hit:h?describe(h):null};hits.push(row);return row;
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
const mat=m=>({name:m.name,color:m.color?.getHexString()??null,side:m.side,metalness:m.metalness??null,roughness:m.roughness??null,transparent:m.transparent,opacity:m.opacity,map:m.map?{width:m.map.image?.width??null,height:m.map.image?.height??null,flipY:m.map.flipY}:null});
q.geometry=async includeRaw=>{
 const x=state(),start=identity(),g=bound.r.getContext(),out=[],pending=[],beforeCamera=camera();
 x.active.updateMatrixWorld(true);
 function walk(m,path,ancestor){
  if(m.isMesh){
   const a=m.geometry,record={path,name:m.name,originalName:m.userData?.name??null,parent:m.parent.name,parentUUID:m.parent.uuid,uuid:m.uuid,owner:bound.owners.get(m)??null,glazing:m.userData.glazing===true,matrix:arr(m.matrixWorld.elements),inverse:arr(m.matrixWorld.clone().invert().elements),visible:m.visible,ancestorVisible:ancestor,material:(Array.isArray(m.material)?m.material:[m.material]).map(mat)};
   out.push(record);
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
function labelWitness(label,owner,s){
 const source=bound?state():null,shown=!label.hidden&&s.display!=='none',primary=s.fontFamily.split(',')[0].trim(),query=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+primary;
 const rr=b=>({x:b.x,y:b.y,width:b.width,height:b.height,right:b.right,bottom:b.bottom});
 const nodes=Array.from(label.childNodes),lines=[],members=[];
 if(shown)for(let i=0;i<nodes.length;i++){
  const n=nodes[i];if(n.nodeType!==Node.TEXT_NODE)throw Error('Expected source plain floating label text');
  const whole=document.createRange();whole.selectNodeContents(n);for(const b of whole.getClientRects())lines.push(rr(b));
  let j=0;for(const ch of n.data){const end=j+ch.length;if(!/\s/u.test(ch)){const r=document.createRange();r.setStart(n,j);r.setEnd(n,end);members.push({char:ch,node:i,start:j,end,rect:rr(r.getBoundingClientRect())})}j=end}
 }
 return {id:label.id,tag:label.tagName,parent:label.parentElement?.id??null,offsetOwner:label.offsetParent===owner,checked:el('pmr-doc-label-toggle').checked,documentToken,timeOrigin,active:source?.active?.uuid??null,frame:frames.at(-1)?.ordinal??null,
  measured:shown?measuredLabel:null,query,ready:shown?document.fonts.check(query,label.textContent):false,fonts:shown?Array.from(document.fonts,f=>({family:f.family,weight:f.weight,style:f.style,status:f.status})):[],nodes:shown?nodes.map(n=>n.data):[],lines,members};
}
function layout(){
 const can=el(DOC),owner=el('pmr-doc-viewport'),label=el('pmr-doc-part-label'),r=document.documentElement,b=document.body,s=getComputedStyle(label),box=e=>({id:e.id,tag:e.tagName,current:e.ownerDocument===document&&e.isConnected&&(!e.id||current(e)),rect:rect(e),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],offset:[e.offsetWidth,e.offsetHeight]});
 const list=[el('pmr0811')??document.querySelector('.pmr0811'),el('pmr-documentary'),owner,can,el('pmr-doc-asset-mode'),el('pmr-doc-part'),el('pmr-doc-guard-preview'),el('pmr-doc-head-preview'),el('pmr-doc-coupon-preview'),el('pmr-doc-gauge'),...document.querySelectorAll('.pmr-scroll')].filter(Boolean).map(e=>box(e));
 return {viewport:[innerWidth,innerHeight],root:{client:[r.clientWidth,r.clientHeight],scroll:[r.scrollWidth,r.scrollHeight]},body:{client:[b.clientWidth,b.clientHeight],scroll:[b.scrollWidth,b.scrollHeight]},scroll:[scrollX,scrollY],owner:box(owner),canvas:{...box(can),inlineStyle:{attribute:can.getAttribute('style'),cssText:can.style.cssText,touchAction:can.style.touchAction,height:can.style.height,touchPriority:can.style.getPropertyPriority('touch-action'),heightPriority:can.style.getPropertyPriority('height'),length:can.style.length}},elements:list,label:{current:current(label),hidden:label.hidden,text:label.textContent,rect:rect(label),visible:getComputedStyle(label).display!=='none'&&!label.hidden,style:{fontFamily:s.fontFamily,fontSize:s.fontSize,color:s.color,background:s.backgroundColor,transform:s.transform,position:s.position,left:s.left,top:s.top,fontStyle:s.fontStyle,fontWeight:s.fontWeight,display:s.display,visibility:s.visibility,opacity:s.opacity,pointerEvents:s.pointerEvents,textAlign:s.textAlign,border:s.borderTopColor,rootFontSize:getComputedStyle(document.documentElement).fontSize,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,boxSizing:s.boxSizing,padding:[s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft],borderWidths:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],borderStyles:[s.borderTopStyle,s.borderRightStyle,s.borderBottomStyle,s.borderLeftStyle],borderColors:[s.borderTopColor,s.borderRightColor,s.borderBottomColor,s.borderLeftColor]},dataset:{...label.dataset},witness:labelWitness(label,owner,s)}};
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
