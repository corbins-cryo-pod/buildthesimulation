// No presentation or operator command may bypass the final attached renderer.
export function trustedAt(event,target){return !!event&&event.isTrusted===true&&event.currentTarget===target}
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
