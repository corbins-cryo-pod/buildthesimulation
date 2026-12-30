// Station-local trusted down/up custody. No simulated native event or
// direct ray command; only the same visible authored surface can act.
export function ownedPrimaryPointer(e,canvas,doc,buttons){
 if(!e?.isTrusted||e.isPrimary!==true||e.button!==0||e.buttons!==buttons||!['mouse','touch','pen'].includes(e.pointerType)||e.target!==canvas||e.currentTarget!==canvas||!Number.isInteger(e.pointerId))return false;
 const r=canvas.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 return Number.isFinite(x)&&Number.isFinite(y)&&r.width>0&&r.height>0&&x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom&&doc.elementFromPoint(x,y)===canvas
}
const semantic=h=>h?JSON.stringify([h.sourceName,h.sourceNodeUUID,h.original,h.historical===true]):null;
export function createPointer({canvas,doc,capture,ray,accept}){
 let press=null;
 const clear=()=>{press=null};
 function down(e){clear();if(!ownedPrimaryPointer(e,canvas,doc,1))return;const witness=capture();if(!witness)return;const hit=ray(e.clientX,e.clientY);if(!hit)return;press={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,witness,semantic:semantic(hit)}}
 function move(e){if(!press)return;if(!e.isTrusted||e.isPrimary!==true||e.buttons!==1||e.pointerId!==press.id||e.pointerType!==press.type||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-press.x,e.clientY-press.y)>5)clear()}
 function end(e){const old=press;clear();if(!old||!ownedPrimaryPointer(e,canvas,doc,0)||e.pointerId!==old.id||e.pointerType!==old.type||Math.hypot(e.clientX-old.x,e.clientY-old.y)>5)return false;const witness=capture();if(!witness||witness!==old.witness)return false;const hit=ray(e.clientX,e.clientY);if(!hit||semantic(hit)!==old.semantic)return false;accept(hit);return true}
 function cancel(e){if(e?.isTrusted&&press&&e.pointerId===press.id)clear()}
 return Object.freeze({down,move,end,cancel,clear})
}
