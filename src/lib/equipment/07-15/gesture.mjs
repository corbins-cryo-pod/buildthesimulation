// Single trusted primary source gesture. Passive foreground never delegates an action.
const pointerTypes=new Set(['mouse','pen','touch']);
const finite=(...xs)=>xs.every(Number.isFinite);
const inside=(e,w)=>finite(e.clientX,e.clientY,w.x,w.y,w.width,w.height)&&w.width>0&&w.height>0&&e.clientX>=w.x&&e.clientX<w.x+w.width&&e.clientY>=w.y&&e.clientY<w.y+w.height;
const held=e=>e.buttons===1;
export function createGesture(canvas,witness,fire,enabled=()=>true){
 const doc=canvas.ownerDocument,win=doc?.defaultView;
 let p=null;
 const owner=()=>{try{return doc===document&&win===window&&win.document===doc&&canvas.ownerDocument===doc&&canvas.getRootNode()===doc&&canvas.isConnected===true}catch{return false}};
 const physical=e=>{try{return owner()&&finite(e.clientX,e.clientY)&&doc.elementFromPoint(e.clientX,e.clientY)===canvas}catch{return false}};

 const clear=()=>{p=null};
 const down=e=>{
  if(!e.isTrusted)return;
  clear();
  if(e.target!==canvas||!physical(e)||!enabled()||e.isPrimary!==true||e.button!==0||!Number.isInteger(e.pointerId)||!pointerTypes.has(e.pointerType)||!held(e))return;
  const w=witness();if(!w||!inside(e,w.box)||!physical(e))return;
  p={id:e.pointerId,type:e.pointerType,x:e.clientX,y:e.clientY,view:JSON.stringify(w)};
 };
 const move=e=>{
  if(!e.isTrusted||!p||e.pointerId!==p.id)return;
  if(e.target!==canvas||!physical(e)||e.pointerType!==p.type||e.isPrimary!==true||!held(e)||
   !finite(e.clientX,e.clientY)||Math.hypot(e.clientX-p.x,e.clientY-p.y)>5)clear();
 };
 const up=e=>{
  if(!e.isTrusted||!p||e.pointerId!==p.id)return;
  const q=p;clear();if(!enabled()||e.target!==canvas||!physical(e)||e.pointerType!==q.type||e.isPrimary!==true||
   e.button!==0||e.buttons!==0||!finite(e.clientX,e.clientY)||
   Math.hypot(e.clientX-q.x,e.clientY-q.y)>5)return;
  const w=witness();if(!w||!inside(e,w.box)||q.view!==JSON.stringify(w)||!physical(e))return;
  fire(e,w);
 };
 const guard=e=>{
  if(!e.isTrusted||!p)return;
  if(e.type==='pointerdown'){clear();return}
  if(e.pointerId!==p.id)return;
  if(e.type==='pointermove'){move(e);return}
  if(e.type==='pointerup'&&e.target===canvas&&physical(e))return;
  clear();
 };
 const wheel=e=>{if(e.isTrusted&&e.target===canvas)clear()};
 const blur=e=>{if(e.isTrusted&&e.target===window)clear()};
 const visibility=e=>{if(e.isTrusted&&e.target===document&&document.hidden)clear()};
 const pagehide=e=>{if(e.isTrusted&&e.target===window)clear()};
 const canvasCancel=e=>{if(e.isTrusted&&p&&e.pointerId===p.id)clear()};
 const install=()=>{
  canvas.addEventListener('pointerdown',down,true);canvas.addEventListener('pointerup',up,true);
  canvas.addEventListener('pointerleave',canvasCancel,true);canvas.addEventListener('lostpointercapture',canvasCancel,true);
  canvas.addEventListener('wheel',wheel,true);
  for(const k of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(k,guard,true);
  window.addEventListener('blur',blur,true);window.addEventListener('pagehide',pagehide,true);document.addEventListener('visibilitychange',visibility,true);
 };
 const dispose=()=>{
  clear();canvas.removeEventListener('pointerdown',down,true);canvas.removeEventListener('pointerup',up,true);
  canvas.removeEventListener('pointerleave',canvasCancel,true);canvas.removeEventListener('lostpointercapture',canvasCancel,true);canvas.removeEventListener('wheel',wheel,true);
  for(const k of ['pointerdown','pointermove','pointerup','pointercancel'])document.removeEventListener(k,guard,true);
  window.removeEventListener('blur',blur,true);window.removeEventListener('pagehide',pagehide,true);document.removeEventListener('visibilitychange',visibility,true);
 };
 return {down,move,up,guard,wheel,blur,visibility,pagehide,clear,install,dispose};
}
export function pickFrontmost(hits,owners){
 const hit=hits[0];return hit&&owners.has(hit.object)?owners.get(hit.object):null;
}
