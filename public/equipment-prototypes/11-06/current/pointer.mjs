const pointerType=e=>["mouse","touch","pen"].includes(e?.pointerType);
// Register before constructing the original OrbitControls: the vendor takes
// pointer capture on down before it checks its tracked list. This is scoped to
// this canvas only; synthetic document events are handled by the instance
// wrappers below, never by suppressing events on the shared document.
export function guardOrbitCanvas(canvas){
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
 const guard=e=>{if(e.isTrusted!==true)e.stopImmediatePropagation()};
 for(const type of types)canvas.addEventListener(type,guard,true);
 return ()=>{for(const type of types)canvas.removeEventListener(type,guard,true)}
}
// Pinned original OrbitControls attaches bound document move/up lazily on
// genuine down. Replace only this instance's bound listeners before any input.
// The original owns camera/capture behavior and its own tracked pointer list;
// no synthetic forwarding, global interception or vendor source modification.
export function bindOrbitPointerOwnership(orbit,canvas,doc){
 if(orbit.domElement!==canvas||canvas.ownerDocument!==doc)throw Error('Invalid original pointer owner');
 const down=orbit._onPointerDown,move=orbit._onPointerMove,up=orbit._onPointerUp,types=new Map();
 const owns=(e,receiver)=>orbit.domElement===canvas&&canvas.ownerDocument===doc&&e?.isTrusted===true&&e.target===canvas&&e.currentTarget===receiver&&pointerType(e)&&Number.isInteger(e.pointerId);
 const tracked=e=>types.get(e.pointerId)===e.pointerType&&orbit._pointers.includes(e.pointerId);
 canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointercancel',up);
 orbit._onPointerDown=function(e){
  if(!owns(e,canvas)||e.type!=='pointerdown'||types.has(e.pointerId)&&types.get(e.pointerId)!==e.pointerType)return;
  // Original OrbitControls' multipointer path requires touch positions for
  // every tracked member. Do not admit a concurrent incompatible modality.
  // Real same-ID handling, single-pointer input and genuine touch pairs stay
  // on the original vendor path, independently of the source press.
  if(!orbit._pointers.includes(e.pointerId)&&orbit._pointers.length&&(e.pointerType!=='touch'||!orbit._pointers.every(id=>types.get(id)==='touch')))return;
  const result=down.call(orbit,e);if(orbit._pointers.includes(e.pointerId))types.set(e.pointerId,e.pointerType);return result
 };
 orbit._onPointerMove=function(e){if(owns(e,doc)&&e.type==='pointermove'&&tracked(e))return move.call(orbit,e)};
 orbit._onPointerUp=function(e){
  const receiver=e?.type==='pointercancel'?canvas:e?.type==='pointerup'?doc:null;
  if(!receiver||!owns(e,receiver)||!tracked(e))return;
  const result=up.call(orbit,e);if(!orbit._pointers.includes(e.pointerId))types.delete(e.pointerId);return result
 };
 canvas.addEventListener('pointerdown',orbit._onPointerDown);canvas.addEventListener('pointercancel',orbit._onPointerUp)
}
