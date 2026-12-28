// A native mouse drag is acquired in one actual view. Never reinterpret its
// old world-plane demand through a resized, moved, zoomed or pointer-locked
// camera. Tracked XR rays remain the current tracked source, not this policy.
function viewBasis(canvas,camera,locked){
  camera.updateWorldMatrix(true,false);
  const rect=canvas.getBoundingClientRect();
  const values=[rect.left,rect.top,rect.width,rect.height,canvas.width,canvas.height];
  const world=[...camera.matrixWorld.elements],projection=[...camera.projectionMatrix.elements];
  if(!values.every(Number.isFinite)||values.slice(2).some(v=>v<=0)||
     world.length!==16||projection.length!==16||![...world,...projection].every(Number.isFinite))return null;
  return {values,world,projection,locked:!!locked};
}
const unchanged=(a,b,tol)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol);
function sameView(a,b){
  // Ignore representational roundoff only, not visible CSS-pixel movement.
  return !!a&&!!b&&a.locked===b.locked&&unchanged(a.values,b.values,1e-7)&&
    unchanged(a.world,b.world,1e-9)&&unchanged(a.projection,b.projection,1e-9);
}
export function createNativeDesktopViewGuard({canvas,camera,locked,held,cancel}){
  let acquired=null;
  function clear(){acquired=null;}
  function interrupt(){
    if(held())cancel();
    clear();
  }
  function begin(){
    if(!held()){clear();return true;}
    // A repeated down from the still-held input cannot rebind its demand
    // to a different camera or viewport. Only a fresh hold gets a basis.
    if(acquired)return validate();
    acquired=viewBasis(canvas,camera,locked());
    if(!acquired){interrupt();return false;}
    return true;
  }
  function validate(){
    if(!held()){clear();return true;}
    if(sameView(acquired,viewBasis(canvas,camera,locked())))return true;
    interrupt();return false;
  }
  return {begin,validate,interrupt,clear};
}
