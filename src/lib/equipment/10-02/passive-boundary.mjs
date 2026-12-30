// No presentation or operator command may bypass the final attached renderer.
export function trustedAt(event,target){return !!event&&event.isTrusted===true&&event.currentTarget===target}
// This candidate alone guards its pinned r182 instance; no vendor/global changes.
export function guardCanvasPointers(canvas){
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
 const guard=e=>{if(!trustedAt(e,canvas)||e.target!==canvas)e.stopImmediatePropagation()};
 for(const type of types)canvas.addEventListener(type,guard,true);
 return ()=>{for(const type of types)canvas.removeEventListener(type,guard,true)};
}
export function bindNativeOrbitPointers(orbit,canvas){
 const doc=canvas.ownerDocument,move=orbit._onPointerMove,up=orbit._onPointerUp;
 if(orbit.domElement!==canvas||typeof move!=='function'||typeof up!=='function'||!Array.isArray(orbit._pointers))throw Error('Pinned orbit pointer interface unavailable');
 const tracked=e=>Number.isInteger(e.pointerId)&&orbit._pointers.includes(e.pointerId);
 const nativeDoc=e=>trustedAt(e,doc)&&tracked(e);
 const nativeCanvas=e=>trustedAt(e,canvas)&&e.target===canvas&&tracked(e);
 // Actual r182 down dynamically binds these instance callbacks on ownerDocument.
 // Its canvas pointercancel already captured the original bound up function.
 canvas.removeEventListener('pointercancel',up);
 orbit._onPointerMove=e=>{if(nativeDoc(e))move(e)};
 orbit._onPointerUp=e=>{if(nativeDoc(e)||nativeCanvas(e))up(e)};
 canvas.addEventListener('pointercancel',orbit._onPointerUp);
 return ()=>orbit.dispose(); // original disconnect removes the same rebound callbacks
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
