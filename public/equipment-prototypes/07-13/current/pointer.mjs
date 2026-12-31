// No presentation or operator command may bypass the final attached renderer.
export function trustedAt(event,target){return !!event&&event.isTrusted===true&&event.currentTarget===target}
// This candidate alone guards its pinned r182 instance; no vendor/global changes.
export function guardCanvasPointers(canvas){
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','pointerleave','wheel','contextmenu'];
 const guard=e=>{if(!trustedAt(e,canvas)||e.target!==canvas)e.stopImmediatePropagation()};
 for(const type of types)canvas.addEventListener(type,guard,true);
 return ()=>{for(const type of types)canvas.removeEventListener(type,guard,true)};
}
export function bindNativeOrbitPointers(orbit,canvas,retireUnheld=()=>{}){
 const doc=canvas.ownerDocument,root=canvas.getRootNode(),down=orbit._onPointerDown,move=orbit._onPointerMove,up=orbit._onPointerUp,wheel=orbit._onMouseWheel,controlDown=orbit._interceptControlDown,controlUp=orbit._interceptControlUp,tracked=orbit._isTrackingPointer,remove=orbit._removePointer,types=new Map();
 if(orbit.domElement!==canvas||!doc||root!==doc||[down,move,up,wheel,controlDown,controlUp,tracked,remove,canvas.hasPointerCapture,canvas.releasePointerCapture,retireUnheld].some(f=>typeof f!=='function')||!Array.isArray(orbit._pointers)||orbit.state!==-1)throw Error('Pinned OrbitControls pointer interface unavailable');
 const native=e=>e?.isTrusted===true&&Number.isInteger(e.pointerId)&&e.pointerId>=0&&['mouse','pen','touch'].includes(e.pointerType)&&orbit.domElement===canvas&&canvas.ownerDocument===doc&&canvas.isConnected;
 const trackedId=e=>Reflect.apply(tracked,orbit,[e]);
 const sameDocument=e=>e.target===doc||e.target?.ownerDocument===doc;
 const owned=e=>native(e)&&trackedId(e)&&types.get(e.pointerId)===e.pointerType&&((e.type==='pointercancel'&&e.currentTarget===canvas&&e.target===canvas)||(['pointermove','pointerup'].includes(e.type)&&e.currentTarget===doc&&sameDocument(e)));
 const compatible=e=>orbit._pointers.length===0||e.pointerType==='touch'&&orbit._pointers.every(id=>types.get(id)==='touch');
 orbit._onPointerDown=function(...args){const e=args[0];if(!native(e)||e.type!=='pointerdown'||e.target!==canvas||e.currentTarget!==canvas||trackedId(e)||!compatible(e))return;const result=Reflect.apply(down,this,args);if(trackedId(e))types.set(e.pointerId,e.pointerType);return result};
 // A native unheld mouse/pen move can arrive after layout changes and lost
 // capture while r182 still tracks the owner. Retire only that single owner,
 // without feeding hover into r182 rotation or inventing a pointerup event.
 orbit._onPointerMove=function(...args){const e=args[0];if(!owned(e)||e.type!=='pointermove')return;
  if(e.pointerType!=='touch'&&e.buttons===0){
   if(orbit._pointers.length!==1)return; // non-touch admission is single-owner
   retireUnheld(e);
   Reflect.apply(remove,orbit,[e]);types.delete(e.pointerId);
   try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}
   catch(error){if(error?.name!=='NotFoundError')throw error}
   finally{doc.removeEventListener('pointermove',orbit._onPointerMove);doc.removeEventListener('pointerup',orbit._onPointerUp);
    try{orbit.dispatchEvent({type:'end'})}finally{orbit.state=-1}}
   return;
  }
  // Held non-exclusive masks invalidate only the matching pending source
  // gesture. Preserve the original tracked vendor camera movement.
  if(e.pointerType!=='touch'&&e.buttons!==1)retireUnheld(e);
  return Reflect.apply(move,this,args)
 };
 orbit._onPointerUp=function(...args){const e=args[0];if(!owned(e)||!['pointerup','pointercancel'].includes(e.type))return;try{return Reflect.apply(up,this,args)}finally{if(!trackedId(e))types.delete(e.pointerId)}};
 const keyOwned=e=>e?.isTrusted===true&&e.currentTarget===root&&sameDocument(e)&&e.key==='Control'&&orbit.domElement===canvas&&canvas.ownerDocument===doc&&canvas.getRootNode()===root&&canvas.isConnected;
 orbit._interceptControlDown=function(...args){if(keyOwned(args[0])&&args[0].type==='keydown')return Reflect.apply(controlDown,this,args)};
 orbit._interceptControlUp=function(...args){if(keyOwned(args[0])&&args[0].type==='keyup')return Reflect.apply(controlUp,this,args)};
 orbit._onMouseWheel=function(...args){const e=args[0];if(trustedAt(e,canvas)&&e.type==='wheel'&&e.target===canvas&&canvas.isConnected&&canvas.ownerDocument===doc&&orbit.domElement===canvas)return Reflect.apply(wheel,this,args)};
 canvas.removeEventListener('pointerdown',down);canvas.addEventListener('pointerdown',orbit._onPointerDown);
 canvas.removeEventListener('pointercancel',up);canvas.addEventListener('pointercancel',orbit._onPointerUp);
 canvas.removeEventListener('wheel',wheel);canvas.addEventListener('wheel',orbit._onMouseWheel,{passive:false});
 root.removeEventListener('keydown',controlDown,{capture:true});root.addEventListener('keydown',orbit._interceptControlDown,{passive:true,capture:true});
 return ()=>{try{orbit.dispose()}finally{
  // r182 disconnect removes its keydown but not an armed keyup; do not
  // leave this station's private Control state/listener on the document.
  root.removeEventListener('keydown',orbit._interceptControlDown,{capture:true});root.removeEventListener('keyup',orbit._interceptControlUp,{capture:true});orbit._controlActive=false;
  try{for(const id of types.keys())try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch(e){if(e?.name!=='NotFoundError')throw e}}
  finally{types.clear()}
 }};
}
export function pointerCanvasPoint(event,canvas,doc){
 if(!trustedAt(event,canvas)||event.target!==canvas||canvas.ownerDocument!==doc||!canvas.isConnected||!Number.isInteger(event.pointerId)||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return null;
 const b=canvas.getBoundingClientRect();
 if(![b.left,b.top,b.right,b.bottom,b.width,b.height].every(Number.isFinite)||b.width<1||b.height<1||event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom||doc.elementFromPoint(event.clientX,event.clientY)!==canvas)return null;
 return b;
}
export function sourceStorageEvent(event,storage,session){
 let area='unreadable';
 try{area=event.storageArea===storage?'local':event.storageArea===session?'session':event.storageArea?'foreign':'unreadable'}catch{}
 return {trusted:event.isTrusted===true,area,key:event.key,newValue:event.newValue};
}
export function nativeLoss(canvas,context,event){
 try{return trustedAt(event,canvas)&&event.target===canvas&&context?.canvas===canvas&&context.isContextLost()===true}catch{return false}
}
export function installOuterRender(renderer,admit,deny){
 const original=renderer.render.bind(renderer);
 renderer.render=function(...args){if(!admit(...args))return;try{return original(...args)}catch(error){deny(error)}};
 return renderer;
}
export function deferredTheme({schedule,cancel,apply}){
 let retired=false,pending=null;
 return {request(){if(retired||pending!==null)return;const token={id:null};pending=token;token.id=schedule(()=>{if(retired||pending!==token)return;pending=null;apply()})},retire(){if(retired)return;retired=true;const token=pending;pending=null;if(token!==null)cancel(token.id)}};
}
export async function verifiedBytes(path,size,sha,fetcher=fetch,admit=()=>true){
 const requireBoot=()=>{if(!admit())throw Error('Source verification retired')};
 requireBoot();const response=await fetcher(path,{credentials:'same-origin',cache:'no-store'});
 requireBoot();if(!response.ok||response.redirected)throw Error('Source HTTP '+response.status);
 const bytes=await response.arrayBuffer();requireBoot();
 if(bytes.byteLength!==size)throw Error('Exact source size mismatch '+path);
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
 requireBoot();if(digest!==sha)throw Error('Exact source hash mismatch '+path);
 return bytes;
}

// Retire an armed source gesture only for a genuine departure of its own
// Window or current Document. Captured descendant blur is not a Window blur;
// neither synthetic events nor a visible return retire the current gesture.
export function bindGestureDeparture(win,doc,retire){
 if(!win||!doc||win.document!==doc||doc.defaultView!==win||typeof retire!=='function')throw Error('Source gesture lifecycle owner unavailable');
 let active=true;const owner=()=>active&&win.document===doc&&doc.defaultView===win;
 const blur=e=>{if(owner()&&trustedAt(e,win)&&e.type==='blur'&&e.target===win)retire()};
 const visibility=e=>{if(owner()&&trustedAt(e,doc)&&e.type==='visibilitychange'&&e.target===doc&&doc.visibilityState==='hidden'&&doc.hidden===true)retire()};
 win.addEventListener('blur',blur,true);doc.addEventListener('visibilitychange',visibility,true);
 return ()=>{if(!active)return;active=false;win.removeEventListener('blur',blur,true);doc.removeEventListener('visibilitychange',visibility,true)};
}
// Distinguish fractional CSS projection coordinates from native integer
// layout dimensions used to size the WebGL renderer. Neither is a fitted model scale.
export function metricViewport(host,canvas){
 const display=canvas.hidden?host:canvas,b=display.getBoundingClientRect(),w=display.clientWidth,h=display.clientHeight;
 if(![b.width,b.height].every(v=>Number.isFinite(v)&&v>0)||![w,h].every(v=>Number.isSafeInteger(v)&&v>0))return null;
 return {width:b.width,height:b.height,clientWidth:w,clientHeight:h,aspect:b.width/b.height};
}

// Candidate source action witness only; r182 native OrbitControls retains
// its own tracking and camera movement. Touch has no mouse-button mask.
export function sourceMoveRetires(d,e){
 return !!d&&(!e||e.pointerId!==d.id||e.pointerType!==d.type||e.isPrimary!==true||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||!Number.isFinite(d.x)||!Number.isFinite(d.y)||e.pointerType!=='touch'&&e.buttons!==1||Math.hypot(e.clientX-d.x,e.clientY-d.y)>5);
}
export function sourceReleaseMatches(d,e,epoch){
 return !!d&&!!e&&e.isPrimary===true&&e.button===0&&e.pointerId===d.id&&e.pointerType===d.type&&d.epoch===epoch&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&(e.pointerType==='touch'||e.buttons===0)&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<=5;
}
