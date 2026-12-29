// Metric viewer fit from the actual visible device bounds, independent of
// CSS canvas aspect, no resizing/stretching the object or hiding geometry.
export function fitPerspective(T,camera,box,direction,{margin=.88,up=new T.Vector3(0,1,0)}={}){
 const finiteVec=v=>v?.isVector3&&[v.x,v.y,v.z].every(Number.isFinite);
 if(!camera?.isPerspectiveCamera||!Number.isFinite(camera.aspect)||camera.aspect<=0||!(camera.fov>0&&camera.fov<179)||
  !box?.isBox3||box.isEmpty()||![box.min,box.max,direction,up].every(finiteVec)||!Number.isFinite(margin)||margin<=0||margin>=1)throw Error('Invalid metric camera fit.');
 if(direction.lengthSq()<1e-12||up.lengthSq()<1e-12)throw Error('Missing camera direction or up vector.');
 const center=box.getCenter(new T.Vector3()),dir=direction.clone().normalize(),safeUp=up.clone().normalize();
 if(Math.abs(safeUp.dot(dir))>.999)safeUp.set(0,Math.abs(dir.y)<.999?1:0,Math.abs(dir.y)<.999?0:1);
 const right=safeUp.clone().cross(dir).normalize(),vertical=dir.clone().cross(right).normalize();
 const tv=Math.tan(camera.fov*Math.PI/360)*margin,th=tv*camera.aspect;
 let distance=0;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const p=new T.Vector3(x,y,z).sub(center),depth=p.dot(dir);
  distance=Math.max(distance,depth+Math.abs(p.dot(right))/th,depth+Math.abs(p.dot(vertical))/tv);
 }
 camera.position.copy(center).addScaledVector(dir,distance+Math.max(camera.near*2,.005));
 camera.up.copy(safeUp);camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 return {center,distance:camera.position.distanceTo(center),direction:dir};
}

// A physical input acquired with a perspective ray cannot be reprojected
// through another camera/viewport without changing its meaning. The sole
// exception is inspection of an already-recorded held manual contact,
// where subsequent pointer pressure is explicitly frozen until release.
export const hasPhysicalCameraInput=input=>!!(input?.semiHeld||input?.dragHeld||input?.manualPointer);
export function cameraInputPolicy(name,phase,input){
 if(!hasPhysicalCameraInput(input))return {allowed:true,freezeManual:false};
 const recorded=name==='contact'&&input.manualPointer&&!input.semiHeld&&!input.dragHeld&&['manualContact1','manualContact2'].includes(phase);
 return {allowed:!!recorded,freezeManual:!!recorded};
}
export function viewportChangeRequiresCancel(previous,next,input){
 return hasPhysicalCameraInput(input)&&Array.isArray(previous)&&Array.isArray(next)&&previous.length===2&&next.length===2&&
  [...previous,...next].every(Number.isFinite)&&(Math.abs(previous[0]-next[0])>.01||Math.abs(previous[1]-next[1])>.01);
}

// Acquire a true immutable world/projection witness before a held pointer
// can change application state. No later ray uses the live scene camera.
const rectValues=r=>[r?.left,r?.top,r?.width,r?.height];
const matrixValues=c=>[...c.matrixWorld.elements,...c.projectionMatrix.elements,...c.projectionMatrixInverse.elements];
export function capturePointerProjection(camera,rect){
 camera.updateMatrixWorld(true);
 const bounds=rectValues(rect),matrices=matrixValues(camera);
 if(![...bounds,...matrices].every(Number.isFinite)||bounds[2]<=0||bounds[3]<=0)throw Error('Invalid physical input projection.');
 const frozen=camera.clone();frozen.matrixAutoUpdate=false;
 frozen.matrixWorld.copy(camera.matrixWorld);frozen.matrixWorldInverse.copy(camera.matrixWorldInverse);
 frozen.projectionMatrix.copy(camera.projectionMatrix);frozen.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
 return {bounds,matrices,camera:frozen};
}
export function pointerProjectionValid(acquired,camera,rect){
 if(!acquired)return false;
 camera.updateMatrixWorld(true);
 const bounds=rectValues(rect),matrices=matrixValues(camera);
 return bounds.every((v,i)=>Number.isFinite(v)&&Math.abs(v-acquired.bounds[i])<=1e-6)&&
  matrices.every((v,i)=>Number.isFinite(v)&&Math.abs(v-acquired.matrices[i])<=1e-12);
}
export function pointerNDC(acquired,x,y,target){
 const [left,top,width,height]=acquired.bounds;
 return target.set((x-left)/width*2-1,-((y-top)/height*2-1));
}
