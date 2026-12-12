import {Quaternion, Vector2, Vector3} from 'three';
import {clampHologramSize} from './hologram-grip.js';

export function bindHologramPointer({canvas, camera, hologram, rayFor, enabled, blocked, listen, onTap, beginShift}) {
  const fingers = new Map();
  let model=null,tap=null,shift=null;
  const right = new Vector3(), up = new Vector3(), local = new Vector3();
  const rotation = new Quaternion(), cameraRotation = new Quaternion();
  const capture = {capture:true, passive:false};
  let panMouse = false;
  function hit(e) {
    if(!enabled())return null;
    return hologram.pick(rayFor(e),null,blocked)?.item;
  }
  function target(e) {
    const item=hit(e);
    if(!item)return false;
    hologram.select(item.id);model=item.root;
    return true;
  }
  function consume(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function cancel() {
    for (const id of [...fingers.keys()]) {
      fingers.delete(id);
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    model=null;tap=null;shift=null;delete canvas.dataset.hologramPointer;
  }
  function pan(dx,dy) {
    const depth = -camera.worldToLocal(local.copy(model.position)).z;
    const metresPerPixel = 2*Math.max(camera.near,depth)*Math.tan(camera.fov*Math.PI/360)/canvas.clientHeight;
    model.position.addScaledVector(right,dx*metresPerPixel).addScaledVector(up,-dy*metresPerPixel);
  }
  function zoom(ratio) { model.scale.setScalar(clampHologramSize(model.scale.x*ratio)); }

  listen(canvas,'pointerdown',e=>{
    if (!fingers.size) {
      if (!e.isPrimary || (e.button!==0 && e.button!==2) || !target(e)) return;
      panMouse = e.button===2;
    } else if (e.pointerType!=='touch' || fingers.size!==1 || !enabled()) {
      consume(e);
      return;
    }
    tap=!fingers.size && !panMouse && !e.shiftKey && (hologram.selected?.live || hologram.selected?.anatomy) ? new Vector2(e.clientX,e.clientY) : null;
    shift=tap && hologram.selected?.live ? beginShift?.(rayFor(e),hologram.selected):null;
    if(shift)tap=null;
    fingers.set(e.pointerId,new Vector2(e.clientX,e.clientY));
    canvas.focus({preventScroll:true});
    if (canvas.ownerDocument.pointerLockElement!==canvas) canvas.setPointerCapture(e.pointerId);
    canvas.dataset.hologramPointer='held';
    consume(e);
  },capture);
  listen(canvas,'pointermove',e=>{
    const point=fingers.get(e.pointerId);
    if (!point) {
      if (!fingers.size && !e.buttons && e.pointerType!=='touch') {
        if (hit(e)) canvas.dataset.hologramPointer='over';
        else delete canvas.dataset.hologramPointer;
      }
      return;
    }
    consume(e);
    if (!enabled() || !model.visible) {cancel();return;}
    if(shift){shift(rayFor(e));return;}
    camera.getWorldQuaternion(cameraRotation);
    right.set(1,0,0).applyQuaternion(cameraRotation); up.set(0,1,0).applyQuaternion(cameraRotation);
    const locked = canvas.ownerDocument.pointerLockElement===canvas;
    const dx=locked?e.movementX:e.clientX-point.x, dy=locked?e.movementY:e.clientY-point.y;
    if(tap && (Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>4 || (locked && (dx||dy))))tap=null;
    if(tap)return;
    if (fingers.size===2) {
      const other=[...fingers.values()].find(p=>p!==point);
      const before=point.distanceTo(other);
      point.set(e.clientX,e.clientY);
      const after=point.distanceTo(other);
      if(before>4 && after>4)zoom(after/before);
      pan(dx/2,dy/2);
    } else {
      point.set(e.clientX,e.clientY);
      if(panMouse || e.shiftKey)pan(dx,dy);
      else {
        model.quaternion.premultiply(rotation.setFromAxisAngle(up,dx*.009));
        model.quaternion.premultiply(rotation.setFromAxisAngle(right,dy*.009)).normalize();
      }
    }
    model.updateMatrixWorld(true);
  },capture);
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    listen(canvas,event,e=>{
      if (!fingers.delete(e.pointerId)) return;
      consume(e);
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      if(shift && event==='pointerup' && enabled())shift(rayFor(e),true);
      shift=null;
      if(tap && event==='pointerup' && enabled() && Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=4){
        const item=hit(e);
        if(item?.root===model)onTap?.(rayFor(e),item);
      }
      tap=null;
      if(!fingers.size){model=null;delete canvas.dataset.hologramPointer;}
    },capture);
  }
  listen(canvas,'wheel',e=>{
    if(!enabled() || (!fingers.size && !target(e)))return;
    const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
    zoom(Math.exp(-Math.max(-2, Math.min(2,e.deltaY*unit*.0015))));
    model.updateMatrixWorld(true);consume(e);
    if(!fingers.size)model=null;
  },capture);
  for (const event of ['contextmenu','dblclick']) {
    listen(canvas,event,e=>{if (fingers.size || hit(e))consume(e);},capture);
  }
  listen(canvas,'pointerleave',()=>{if(!fingers.size)delete canvas.dataset.hologramPointer;});
  return {cancel};
}
