// Extracted real renderer/event boundary; tests exercise this exact shared wrapper,
// not an alternate mock guard. The actual native predicates are supplied by the client.
export function trustedAt(e,target){return e?.isTrusted===true&&e.currentTarget===target;}
function captureStorageEvent(e,target,storage,key){
 if(!trustedAt(e,target)||e.target!==target)return {disposition:'ignore'};
 try{
  const capturedKey=e.key;
  if(capturedKey!==key&&capturedKey!==null)return {disposition:'ignore'};
  const area=e.storageArea;
  if(area===storage)return {disposition:'relevant',key:capturedKey,storageArea:area};
  return {disposition:area==null?'unknown':'foreign'};
 }catch{return {disposition:'unknown'};}
}
export function storageEventDisposition(e,target,storage,key){return captureStorageEvent(e,target,storage,key).disposition;}
export function trustedStorage(e,target,storage,key){return storageEventDisposition(e,target,storage,key)==='relevant';}
export function observeStorageEvent(e,target,storage,key,authority){
 const captured=captureStorageEvent(e,target,storage,key);
 if(captured.disposition==='relevant'){
  let newValue;try{newValue=e.newValue;if(newValue!==null&&typeof newValue!=='string')throw Error('Unreadable storage payload');}
  catch{authority.fail(Error('Trusted relevant storage event with unreadable payload; reopen to inspect.'));return 'unknown';}
  authority.observedStorage({key:captured.key,newValue,storageArea:captured.storageArea});
 }else if(captured.disposition==='unknown')authority.fail(Error('Trusted relevant storage event with unknown area; reopen to inspect.'));
 return captured.disposition;
}
export function nativeLossEvidence(e,canvas,context){
 const trusted=trustedAt(e,canvas),sameCanvas=e?.target===canvas;
 return {trusted,sameCanvas,actualLost:trusted&&sameCanvas&&context?.isContextLost()===true};
}
export function installRendererBoundary(renderer,admit,onError){
 const underlying=renderer.render;
 renderer.render=function(...args){
  try{
   if(this!==renderer||!admit(...args))return false;
   Reflect.apply(underlying,this,args);return true;
  }catch(e){onError(e);return false;}
 };
 return renderer.render;
}

export function createRenderAdmission({current,checkContext,scene,camera,hideCorrupt}){
 return (s,c)=>{
  const a=current();if(!a.rawKnown||!checkContext()||s!==scene||c!==camera)return false;
  const b=current();if(!b.rawKnown||b.epoch!==a.epoch||b.raw!==a.raw||b.valid!==a.valid)return false;
  if(!b.valid)hideCorrupt();
  return true;
 };
}

// Exact shared scheduling path used by the client. Only the captured current raw
// generation may reach the original draw boundary. A canceled callback is inert
// even if already queued, and a retrograde/nonfinite timestamp never moves a body.
export function createGuardedFrameLoop({current,same,schedule,cancel,animate,draw,onSettled,movingNow=()=>false}){
 let pending=null,serial=0,last=null,movingBefore=false;
 const stop=()=>{if(pending)cancel(pending.id);pending=null;serial++;last=null;movingBefore=false;};
 function request(){
  const a=current();if(!a){stop();return;}
  if(pending&&pending.epoch===a.epoch&&pending.raw===a.raw)return;
  if(pending){cancel(pending.id);pending=null;last=null;movingBefore=false;serial++;}
  const token={epoch:a.epoch,raw:a.raw,serial:++serial,id:null};pending=token;
  token.id=schedule(t=>{
   if(pending!==token||token.serial!==serial)return;
   pending=null;
   if(!same(token)||!current()){last=null;movingBefore=false;return;}
   if(!Number.isFinite(t)||last!==null&&t<last){request();return;}
   const dt=last===null?1/60:Math.max(0,Math.min(.05,(t-last)/1000));last=t;
   const beforeMoving=movingNow(),moving=animate(dt);
   if(!draw()){last=null;movingBefore=false;return;}
   if(moving&&current()){movingBefore=true;request();}
   else{last=null;if(movingBefore||beforeMoving){movingBefore=false;onSettled();}}
  });
 }
 return {request,stop};
}
