// Station-local trusted down/up custody. No simulated native event or
// direct ray command; only the same visible authored surface can act.
const pointerType=e=>['mouse','touch','pen'].includes(e?.pointerType);
const canvasEvent=(e,canvas)=>e?.isTrusted===true&&e.target===canvas&&e.currentTarget===canvas&&pointerType(e)&&Number.isInteger(e.pointerId);
export function ownedPrimaryPointer(e,canvas,doc,buttons){
 if(!canvasEvent(e,canvas)||e.isPrimary!==true||e.button!==0||e.buttons!==buttons)return false;
 const r=canvas.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 return Number.isFinite(x)&&Number.isFinite(y)&&r.width>0&&r.height>0&&x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom&&doc.elementFromPoint(x,y)===canvas
}
const semantic=h=>h?JSON.stringify([h.sourceName,h.sourceNodeUUID,h.original,h.historical===true]):null;
export function createPointer({canvas,doc,capture,ray,accept}){
 let press=null;
 const clear=()=>{press=null};
 function down(e){if(!canvasEvent(e,canvas)||press&&(e.pointerId!==press.id||e.pointerType!==press.type))return;const primary=ownedPrimaryPointer(e,canvas,doc,1);clear();if(!primary)return;const witness=capture();if(!witness)return;const hit=ray(e.clientX,e.clientY);if(!hit)return;press={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,witness,semantic:semantic(hit)}}
 function move(e){if(!press||!canvasEvent(e,canvas)||e.pointerId!==press.id||e.pointerType!==press.type)return;if(e.isPrimary!==true||e.buttons!==1||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)clear()}
 function end(e){const old=press;if(!old||!canvasEvent(e,canvas)||e.pointerId!==old.id||e.pointerType!==old.type)return false;const primary=ownedPrimaryPointer(e,canvas,doc,0);clear();if(!primary||Math.hypot(e.clientX-old.x,e.clientY-old.y)>5)return false;const witness=capture();if(!witness||witness!==old.witness)return false;const hit=ray(e.clientX,e.clientY);if(!hit||semantic(hit)!==old.semantic)return false;accept(hit);return true}
 function cancel(e){if(press&&canvasEvent(e,canvas)&&e.pointerId===press.id&&e.pointerType===press.type)clear()}
 return Object.freeze({down,move,end,cancel,clear})
}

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
