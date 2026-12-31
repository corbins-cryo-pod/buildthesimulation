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

// Installed before WebGLRenderer constructor, whose native listener otherwise
// accepts synthetic loss/restore. The exact current station context is supplied
// after native construction; never trust an event before ownership exists.
export function guardNativeGL(canvas,context){
 const types=['webglcontextlost','webglcontextrestored'];
 const gate=e=>{
  let c;try{c=context();const lost=e.type==='webglcontextlost';if(!trustedAt(e,canvas)||e.target!==canvas||c?.canvas!==canvas||c.isContextLost()!==lost)e.stopImmediatePropagation()}catch{e.stopImmediatePropagation()}
 };
 for(const t of types)canvas.addEventListener(t,gate,true);
 return ()=>{for(const t of types)canvas.removeEventListener(t,gate,true)};
}
// Own only the candidate station's listeners. The vendor wrappers filter
// foreign native/synthetic IDs before r182's own bound callback, without
// suppressing unrelated document input.
export function bindStationPointers(orbit,canvas,api){
 const doc=canvas.ownerDocument,win=doc.defaultView;
 if(!doc||!win||orbit.domElement!==canvas||['live','frame','pick','select'].some(k=>typeof api[k]!=='function'))throw Error('Invalid station pointer ownership.');
 let pending=null,disposed=false;
 const retire=e=>{if(pending&&(!e||(e.pointerId===pending.id&&e.pointerType===pending.type)))pending=null};
 const dropGuard=guardCanvasPointers(canvas);let dropOrbit;
 try{dropOrbit=bindNativeOrbitPointers(orbit,canvas,retire)}catch(error){dropGuard();throw error}
 const native=e=>!disposed&&e?.isTrusted===true&&Number.isInteger(e.pointerId)&&e.pointerId>=0&&['mouse','pen','touch'].includes(e.pointerType)&&canvas.ownerDocument===doc&&canvas.isConnected;
 const sameDoc=e=>e.target===doc||e.target?.ownerDocument===doc;
 const point=e=>[e.clientX,e.clientY].every(Number.isFinite)&&e.target===canvas&&doc.elementFromPoint(e.clientX,e.clientY)===canvas;
 const matching=e=>pending&&native(e)&&e.pointerId===pending.id&&e.pointerType===pending.type;
 const sameFrame=stamp=>JSON.stringify(api.frame())===JSON.stringify(stamp);
 const onDown=e=>{
  if(!native(e)||e.currentTarget!==canvas||!point(e)||!api.live())return;
  if(orbit._pointers.length){
   // A duplicate owner-down or a compatible second touch retires the
   // source gesture. Mixed modality input is rejected by the vendor gate
   // and must not retire an unrelated current owner.
   if(pending&&(e.pointerId===pending.id||e.pointerType==='touch'&&pending.type==='touch'))pending=null;
   return;
  }
  pending=null;
  if(e.isPrimary!==true||e.button!==0||e.buttons!==1)return;
  const hit=api.pick(e);if(hit)pending={id:e.pointerId,type:e.pointerType,point:[e.clientX,e.clientY],frame:api.frame(),hit};
 };
 const onMove=e=>{
  if(!matching(e)||e.currentTarget!==doc||!sameDoc(e))return;
  if(e.pointerType!=='touch'&&e.buttons!==1||![e.clientX,e.clientY].every(Number.isFinite)||Math.hypot(e.clientX-pending.point[0],e.clientY-pending.point[1])>4||!sameFrame(pending.frame))pending=null;
 };
 const onUp=e=>{
  if(!matching(e)||e.currentTarget!==doc||!sameDoc(e))return;
  const prev=pending;pending=null;
  if(!api.live()||e.isPrimary!==true||e.button!==0||e.buttons!==0||!point(e)||Math.hypot(e.clientX-prev.point[0],e.clientY-prev.point[1])>4||!sameFrame(prev.frame))return;
  const hit=api.pick(e);
  if(!hit||hit.uuid!==prev.hit.uuid||hit.asset!==prev.hit.asset||hit.node!==prev.hit.node||hit.primitive!==prev.hit.primitive||hit.action!==prev.hit.action||hit.source!==prev.hit.source)return;
  api.select(hit);
 };
 const onCancel=e=>{if(matching(e)&&e.currentTarget===doc&&sameDoc(e))pending=null};
 const onLost=e=>{if(matching(e)&&e.currentTarget===canvas&&e.target===canvas)pending=null};
 // Any real pinned camera change makes a down/up gesture nonstationary,
 // including a later coordinate/projection ABA back to the original pose.
 const onChange=()=>{if(pending&&!sameFrame(pending.frame))pending=null};
 // Ancestor capture receives trusted descendant blur when a toolbar button
 // loses focus to a canvas press. Only loss of this browser window retires
 // pointer ownership; a descendant focus transition must not consume it.
 const onBlur=e=>{if(e?.isTrusted===true&&e.currentTarget===win&&e.target===win){pending=null;orbit._controlActive=false;doc.removeEventListener('keyup',orbit._interceptControlUp,{capture:true})}};
 canvas.addEventListener('pointerdown',onDown,true);doc.addEventListener('pointermove',onMove,true);doc.addEventListener('pointerup',onUp,true);doc.addEventListener('pointercancel',onCancel,true);canvas.addEventListener('lostpointercapture',onLost,true);win.addEventListener('blur',onBlur,true);orbit.addEventListener('change',onChange);
 return Object.freeze({
  cancel(){pending=null},
  dispose(){if(disposed)return;disposed=true;pending=null;canvas.removeEventListener('pointerdown',onDown,true);doc.removeEventListener('pointermove',onMove,true);doc.removeEventListener('pointerup',onUp,true);doc.removeEventListener('pointercancel',onCancel,true);canvas.removeEventListener('lostpointercapture',onLost,true);win.removeEventListener('blur',onBlur,true);orbit.removeEventListener('change',onChange);try{dropOrbit()}finally{dropGuard()}}
 });
}
