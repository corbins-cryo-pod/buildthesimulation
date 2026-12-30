// No presentation or operator command may bypass the final attached renderer.
export function trustedAt(event,target){return !!event&&event.isTrusted===true&&event.currentTarget===target}
// This candidate alone guards its pinned r182 instance; no vendor/global changes.
export function guardCanvasPointers(canvas){
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','contextmenu'];
 const guard=e=>{if(!trustedAt(e,canvas)||e.target!==canvas)e.stopImmediatePropagation()};
 for(const type of types)canvas.addEventListener(type,guard,true);
 return ()=>{for(const type of types)canvas.removeEventListener(type,guard,true)};
}
export function bindNativeOrbitPointers(orbit,canvas,retireUnheld=()=>{}){
 const doc=canvas.ownerDocument,down=orbit._onPointerDown,move=orbit._onPointerMove,up=orbit._onPointerUp,tracked=orbit._isTrackingPointer,remove=orbit._removePointer,types=new Map();
 if(orbit.domElement!==canvas||!doc||[down,move,up,tracked,remove,canvas.hasPointerCapture,canvas.releasePointerCapture,retireUnheld].some(f=>typeof f!=='function')||!Array.isArray(orbit._pointers)||orbit.state!==-1)throw Error('Pinned OrbitControls pointer interface unavailable');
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
  return Reflect.apply(move,this,args)
 };
 orbit._onPointerUp=function(...args){const e=args[0];if(!owned(e)||!['pointerup','pointercancel'].includes(e.type))return;try{return Reflect.apply(up,this,args)}finally{if(!trackedId(e))types.delete(e.pointerId)}};
 canvas.removeEventListener('pointerdown',down);canvas.addEventListener('pointerdown',orbit._onPointerDown);
 canvas.removeEventListener('pointercancel',up);canvas.addEventListener('pointercancel',orbit._onPointerUp);
 return ()=>{try{orbit.dispose()}finally{types.clear()}};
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
 requireBoot();if(!response.ok)throw Error('Source HTTP '+response.status);
 const bytes=await response.arrayBuffer();requireBoot();
 if(bytes.byteLength!==size)throw Error('Exact source size mismatch '+path);
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
 requireBoot();if(digest!==sha)throw Error('Exact source hash mismatch '+path);
 return bytes;
}
