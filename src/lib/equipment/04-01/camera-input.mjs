// Private wrapper for the pinned r182 OrbitControls instance only. No
// vendor or global prototype is changed. Capture filtering precedes the
// vendor registration; wrapped document handlers retain native ownership.
const pointerTypes=new Set(['mouse','pen','touch']);
const finite=(...v)=>v.every(Number.isFinite);
const trustedAt=(e,t)=>e?.isTrusted===true&&e.currentTarget===t;
export function guardCanvasPointers(canvas){
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','pointerleave','wheel','contextmenu'];
 const guard=e=>{if(!trustedAt(e,canvas)||e.target!==canvas)e.stopImmediatePropagation()};
 for(const k of types)canvas.addEventListener(k,guard,true);
 return ()=>{for(const k of types)canvas.removeEventListener(k,guard,true)};
}
export function bindNativeOrbitPointers(orbit,canvas,clearGesture=()=>{},admit=()=>true){
 const doc=canvas.ownerDocument,win=doc?.defaultView,root=canvas.getRootNode(),types=new Map();
 const down=orbit._onPointerDown,move=orbit._onPointerMove,up=orbit._onPointerUp,wheel=orbit._onMouseWheel,controlDown=orbit._interceptControlDown,controlUp=orbit._interceptControlUp,tracked=orbit._isTrackingPointer,remove=orbit._removePointer;
 if(orbit.domElement!==canvas||!doc||!win||win.document!==doc||root!==doc||!Array.isArray(orbit._pointers)||orbit.state!==-1||[down,move,up,wheel,controlDown,controlUp,tracked,remove,canvas.hasPointerCapture,canvas.releasePointerCapture,clearGesture,admit].some(f=>typeof f!=='function'))throw Error('Pinned native OrbitControls input interface unavailable');
 let disposed=false,retiring=false;
 const owner=()=>!disposed&&orbit.domElement===canvas&&canvas.ownerDocument===doc&&canvas.getRootNode()===root&&doc.defaultView===win&&win.document===doc&&canvas.isConnected;
 const active=()=>owner()&&orbit.enabled!==false&&admit();
 const native=e=>e?.isTrusted===true&&owner()&&Number.isInteger(e.pointerId)&&e.pointerId>=0&&pointerTypes.has(e.pointerType);
 const sameDocument=e=>e.target===doc||e.target?.ownerDocument===doc;
 const trackedId=e=>Reflect.apply(tracked,orbit,[e]);
 const typeMatch=e=>trackedId(e)&&types.get(e.pointerId)?.type===e.pointerType;
 const validCoords=e=>finite(e.clientX,e.clientY,e.pageX,e.pageY);
 const physical=e=>{try{return owner()&&validCoords(e)&&doc.elementFromPoint(e.clientX,e.clientY)===canvas}catch{return false}};
 const clearControl=()=>{root.removeEventListener('keyup',orbit._interceptControlUp,{capture:true});orbit._controlActive=false};
 function retire(){
  if(retiring)return;retiring=true;
  try{
   clearGesture();const ids=[...orbit._pointers],had=ids.length>0||orbit.state!==-1;
   // Remove actual tracked IDs using the vendor's private storage helper.
   // No fabricated DOM release/gesture is delivered to the camera.
   for(const id of ids){Reflect.apply(remove,orbit,[{pointerId:id}]);types.delete(id)}
   for(const id of ids)try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch(e){if(e?.name!=='NotFoundError')throw e}
   doc.removeEventListener('pointermove',orbit._onPointerMove);doc.removeEventListener('pointerup',orbit._onPointerUp);clearControl();types.clear();orbit.state=-1;
   if(had)orbit.dispatchEvent({type:'end'});
  }finally{retiring=false}
 }
 const mask=e=>e.button===0?1:e.button===1?4:e.button===2?2:0;
 orbit._onPointerDown=function(...args){
  const e=args[0];if(!native(e)||e.type!=='pointerdown'||e.target!==canvas||e.currentTarget!==canvas||!validCoords(e)||trackedId(e))return;
  if(!active()||!physical(e)){retire();return}
  const compatible=orbit._pointers.length===0||e.pointerType==='touch'&&orbit._pointers.every(id=>types.get(id)?.type==='touch');
  if(!compatible)return;
  if(e.pointerType==='touch'){if(e.button!==0||e.buttons!==1||orbit._pointers.length===0&&e.isPrimary!==true)return}
  else if(e.isPrimary!==true||mask(e)===0||e.buttons!==mask(e))return;
  try{const result=Reflect.apply(down,this,args);if(trackedId(e))types.set(e.pointerId,{type:e.pointerType,mask:mask(e)});return result}catch(error){retire();if(error?.name!=='NotFoundError')throw error}
 };
 orbit._onPointerMove=function(...args){
  const e=args[0];if(!native(e)||e.type!=='pointermove'||!typeMatch(e))return;
  if(e.currentTarget!==doc||!sameDocument(e)){retire();return}
  const entry=types.get(e.pointerId);
  if(!active()||e.target!==canvas||!physical(e)||(e.pointerType==='touch'?e.buttons!==1:e.isPrimary!==true||e.buttons!==entry.mask)){retire();return}
  // Vendor receives only a still-held matched native source gesture.
  return Reflect.apply(move,this,args)
 };
 orbit._onPointerUp=function(...args){
  const e=args[0];if(!native(e)||!typeMatch(e)||!['pointerup','pointercancel'].includes(e.type))return;
  const owned=e.type==='pointercancel'?e.currentTarget===canvas&&e.target===canvas:e.currentTarget===doc&&sameDocument(e);
  if(!owned){retire();return}
  if(!active()||e.target!==canvas||!physical(e)||e.type==='pointercancel'||(e.pointerType==='touch'?e.buttons!==0||e.button!==0:e.buttons!==0||e.isPrimary!==true||mask(e)!==types.get(e.pointerId).mask)){retire();return}
  try{return Reflect.apply(up,this,args)}catch(error){retire();if(error?.name!=='NotFoundError')throw error}
  finally{if(!trackedId(e))types.delete(e.pointerId)}
 };
 const keyOwned=e=>e?.isTrusted===true&&e.currentTarget===root&&sameDocument(e)&&e.key==='Control'&&owner();
 orbit._interceptControlDown=function(...args){if(keyOwned(args[0])&&args[0].type==='keydown'&&active())return Reflect.apply(controlDown,this,args)};
 orbit._interceptControlUp=function(...args){if(keyOwned(args[0])&&args[0].type==='keyup')return Reflect.apply(controlUp,this,args)};
 orbit._onMouseWheel=function(...args){const e=args[0];if(trustedAt(e,canvas)&&e.type==='wheel'&&e.target===canvas&&active()&&physical(e)&&finite(e.clientX,e.clientY,e.deltaX,e.deltaY,e.deltaZ)&&[0,1,2].includes(e.deltaMode))return Reflect.apply(wheel,this,args)};
 canvas.removeEventListener('pointerdown',down);canvas.addEventListener('pointerdown',orbit._onPointerDown);
 canvas.removeEventListener('pointercancel',up);canvas.addEventListener('pointercancel',orbit._onPointerUp);
 canvas.removeEventListener('wheel',wheel);canvas.addEventListener('wheel',orbit._onMouseWheel,{passive:false});
 root.removeEventListener('keydown',controlDown,{capture:true});root.addEventListener('keydown',orbit._interceptControlDown,{passive:true,capture:true});
 const capture=e=>{if(native(e)&&e.currentTarget===canvas&&e.target===canvas&&typeMatch(e))retire()};
 const blur=e=>{if(owner()&&trustedAt(e,win)&&e.type==='blur'&&e.target===win)retire()};
 const visibility=e=>{if(owner()&&trustedAt(e,doc)&&e.type==='visibilitychange'&&e.target===doc&&doc.hidden===true)retire()};
 const pagehide=e=>{if(owner()&&trustedAt(e,win)&&e.type==='pagehide'&&(e.target===win||e.target===doc))retire()};
 canvas.addEventListener('lostpointercapture',capture,true);canvas.addEventListener('pointerleave',capture,true);
 win.addEventListener('blur',blur,true);doc.addEventListener('visibilitychange',visibility,true);win.addEventListener('pagehide',pagehide,true);
 function dispose(){if(disposed)return;try{retire()}finally{disposed=true;orbit.enabled=false;canvas.removeEventListener('lostpointercapture',capture,true);canvas.removeEventListener('pointerleave',capture,true);win.removeEventListener('blur',blur,true);win.removeEventListener('pagehide',pagehide,true);doc.removeEventListener('visibilitychange',visibility,true);root.removeEventListener('keydown',orbit._interceptControlDown,{capture:true});clearControl();orbit.dispose()}}
 return {retire,dispose};
}
