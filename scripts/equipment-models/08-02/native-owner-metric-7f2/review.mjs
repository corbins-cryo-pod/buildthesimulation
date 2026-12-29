// QA-only. Materialize solely in a disposable exact 7f2 build, never in product.
// Existing Palace renderer remains the only renderer. No authority or raw writes.
export const POSES=Object.freeze({
 front:[[0,.265,2],[0,.265,0]],rear:[[0,.265,-2],[0,.265,0]],
 side:[[2,.265,0],[0,.265,0]],threeQuarter:[[1.4,.95,1.4],[0,.265,0]]
});
const finite=v=>Array.isArray(v)&&v.every(Number.isFinite);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>finite(a)&&finite(b)&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);
const mat=o=>o.elements.slice();
const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
const raw=()=>[localStorage.getItem('bts.instrument.08-02.session.v2'),localStorage.getItem('palace.foundry.1')];
function rigid(m){
 if(!finite(m)||m.length!==16||!near([m[3],m[7],m[11],m[15]],[0,0,0,1]))return false;
 const a=m.slice(0,3),b=m.slice(4,7),c=m.slice(8,11),d=(u,v)=>u.reduce((p,x,i)=>p+x*v[i],0);
 return near([d(a,a),d(b,b),d(c,c),d(a,b),d(a,c),d(b,c),d([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],c)],[1,1,1,0,0,0,1]);
}
function cameraRecord(c){return {world:mat(c.matrixWorld),projection:mat(c.projectionMatrix),position:c.position.toArray(),quaternion:c.quaternion.toArray()};}
function rect(canvas,gl){
 const r=canvas.getBoundingClientRect(),a=[r.left,r.top,r.width,r.height],buffer=[gl.drawingBufferWidth,gl.drawingBufferHeight];
 const hits=[.05,.5,.95].flatMap(x=>[.05,.5,.95].map(y=>document.elementFromPoint(r.x+x*r.width,r.y+y*r.height)===canvas));
 return {rect:a,buffer,css:[canvas.clientWidth,canvas.clientHeight],bitmap:[canvas.width,canvas.height],view:[innerWidth,innerHeight],dpr:devicePixelRatio,hits};
}
const goodRect=r=>eq(r.rect,[100,100,1600,1200])&&eq(r.buffer,[1600,1200])&&eq(r.css,[1600,1200])&&eq(r.bitmap,[1600,1200])&&eq(r.view,[2200,1600])&&r.dpr===1&&r.hits.every(Boolean);
const publicOwner=o=>({group:o.group.uuid,anchor:o.anchor.uuid,installed:o.installed.uuid,source:o.source,placement:o.placement,matrix:o.matrix,revision:o.revision,accepted:o.accepted,bankRevision:o.bankRevision});
const sameOwner=(a,b)=>a&&b&&a.owner===b.owner&&a.session===b.session&&a.claim===b.claim&&a.lease===b.lease&&a.journal===b.journal&&a.group===b.group&&a.anchor===b.anchor&&a.installed===b.installed&&eq(publicOwner(a),publicOwner(b));
export function createNativeMetricReview({T,renderer,scene,canvas,enabled,owner,eligible}){
 if(!enabled)return null;
 const gl=renderer.getContext();let active=null,status='idle',error=null,last=null,ordinary=null,blocked=[],serial=0,previousFrame=-1,disposed=false,quarantine=false;
 const healthy=()=>{try{return !disposed&&!document.hidden&&renderer.getContext()===gl&&!gl.isContextLost()&&renderer.domElement===canvas&&eligible()}catch{return false}};
 const sample=()=>{try{if(!healthy())return null;const o=owner();return o&&rigid(o.matrix)&&near(mat(o.group.matrixWorld),o.matrix)?o:null}catch{return null}};
 const assert=(v,label)=>{if(!v)throw Error(label);};
 function reject(reason){error=String(reason);active=null;status='restoring';}
 const gate=e=>{if(status==='active'||status==='restoring'||quarantine){quarantine=true;blocked.push({type:e.type,trusted:e.isTrusted,id:e.pointerId??null});e.preventDefault();e.stopImmediatePropagation();reject('Unexpected input during technical paint');}};
 const types=['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchend','touchmove','wheel','keydown','keyup','click','dblclick'];
 for(const t of types)window.addEventListener(t,gate,{capture:true,passive:false});
 function request(name){
  if(!Object.hasOwn(POSES,name)||status!=='idle'||!ordinary||!goodRect(rect(canvas,gl)))return false;
  try{
   const o=sample();assert(o&&sameOwner(o,ordinary.owner)&&eq(raw(),ordinary.raw),'Owner/raw no longer current');
   const [eye,target]=POSES[name],M=new T.Matrix4().fromArray(o.matrix),c=new T.OrthographicCamera(-.6,.6,.45,-.45,.001,12);
   c.position.fromArray(eye).applyMatrix4(M);c.up.set(0,1,0).transformDirection(M);
   c.lookAt(new T.Vector3().fromArray(target).applyMatrix4(M));c.updateProjectionMatrix();c.updateMatrixWorld(true);
   active={id:++serial,name,o,raw:raw(),c,normal:ordinary.camera,localEye:eye,localTarget:target};
   last=null;error=null;status='active';return true;
  }catch(e){reject(e.message);return false;}
 }
 function draw(normal,render){
  // The caller supplies the only original render invocation. Even a refusal
  // invokes it once with the normal camera; never throws or renders twice.
  let a=active,o=null,which=normal,draws=[],restores=[],completed=false,fail=null;
  try{
   if(a){o=sample();assert(sameOwner(o,a.o)&&eq(raw(),a.raw)&&goodRect(rect(canvas,gl))&&near(mat(normal.projectionMatrix),a.normal.projection)&&near(mat(normal.matrixWorld),a.normal.world),'Pre-draw ownership, camera or viewport changed');
    which=a.c;
    o.group.traverseVisible(node=>{
     if(!node.isMesh)return;
     const d=own(node,'onAfterRender'),old=node.onAfterRender;
     assert(typeof old==='function'&&(!d||d.writable===true),'Non-restorable source callback');
     restores.push(()=>{if(d)Object.defineProperty(node,'onAfterRender',d);else delete node.onAfterRender;});
     node.onAfterRender=function(r,s,c,...args){
      try{return old.call(this,r,s,c,...args);}finally{if(r===renderer&&s===scene&&c===which)draws.push({uuid:node.uuid,name:node.name,geometry:node.geometry?.uuid??null});}
     };
    });
   }
  }catch(e){fail=e.message;which=normal;reject(fail);for(const undo of restores.reverse())undo();restores=[];}
  try{render(which);completed=true;}finally{
   for(const undo of restores.reverse())undo();
   try{
    if(a&&which===a.c&&completed){
     const q=sample(),r=rect(canvas,gl),frame=renderer.info.render.frame;
     assert(sameOwner(q,a.o)&&eq(raw(),a.raw)&&goodRect(r)&&Number.isInteger(frame)&&frame>previousFrame&&draws.length>0,'Post-draw ownership, frame or source submission missing');
     previousFrame=frame;
     last={id:a.id,pose:a.name,owner:publicOwner(q),raw:a.raw,localEye:a.localEye,localTarget:a.localTarget,camera:cameraRecord(a.c),normal:a.normal,layout:r,frame,draws,scope:'actual source submissions, not proof of unoccluded visible pixels'};
    }else if(which===normal&&completed&&!a){
     const q=sample();if(q){ordinary={owner:q,raw:raw(),camera:cameraRecord(normal),frame:renderer.info.render.frame,layout:rect(canvas,gl)};
      if(status==='restoring')status=error?'failed':'idle';}
    }
   }catch(e){reject(e.message);}
  }
 }
 function release(){if(status!=='active'||!last)return false;active=null;status='restoring';return true;}
 function read(){return {status,error,last,ordinary:ordinary?{camera:ordinary.camera,owner:publicOwner(ordinary.owner),raw:ordinary.raw,frame:ordinary.frame,layout:ordinary.layout}:null,blocked:blocked.slice()};}
 function dispose(){disposed=true;active=null;for(const t of types)window.removeEventListener(t,gate,true);}
 return Object.freeze({request,release,read,draw,dispose});
}
