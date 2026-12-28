// Explicit local XR evidence protocol. No Palace dispatcher, input listener,
// renderer call or public activation is installed here. A private sampled
// raw controller ray is not an operation permit; actual source owners must
// re-observe geometry, lease and typed custody at each edge.
import {virtualReferenceDrawGeometry} from './native-reference-desktop.js';
import {hasNativeReferenceSceneMembership} from './native-reference-geometry.js';

const scopes=new WeakMap(),samples=new WeakMap(),draws=new WeakMap();
const flags=Object.freeze({wedgeQA:'1',wedgeXRQA:'1',wedgeVirtualReferenceXRQA:'1',route:'bond',stop:'4',wedgePlacement:'installed',graphics:'fast'});
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&Array.prototype.every.call(a,(v,i)=>v===b[i]);
const near=(a,b,tol=1e-9)=>!!a&&!!b&&a.length===b.length&&Array.prototype.every.call(a,(v,i)=>finite(v)&&finite(b[i])&&Math.abs(v-b[i])<=tol);
const snapshot=(a,n)=>{if(!a||a.length!==n)return null;const q=[];for(let i=0;i<n;i++){if(!finite(a[i]))return null;q.push(a[i]);}return Object.freeze(q);};
const branded=(w,name,value)=>typeof w?.[name]==='function'&&value instanceof w[name];
const limits=Object.freeze({nonphysical:true,clearanceCurrent:false,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,physicalHeadsetVerified:false,handTrackingVerified:false});
export function explicitVirtualReferenceXRQA(query){
  try{const q=new URLSearchParams(query);return q.size===Object.keys(flags).length&&Object.entries(flags).every(([k,v])=>q.getAll(k).length===1&&q.get(k)===v);}
  catch{return false;}
}
function world(T,scene,node){
  if(!hasNativeReferenceSceneMembership(scene,node))return null;
  const chain=[];for(let n=node;n;n=n.parent)chain.push(n);
  const matrix=new T.Matrix4();
  for(let i=chain.length-1;i>=0;i--){const n=chain[i],m=n.matrixAutoUpdate?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix;
    if(!snapshot(m?.elements,16)||!finite(m.determinant())||Math.abs(m.determinant())<1e-12)return null;matrix.multiply(m);}
  return same(matrix.elements,node.matrixWorld.elements)?matrix:null;
}
const viewport=v=>snapshot(v&&[v.x,v.y,v.width,v.height],4);
function pairViewports(views,buffer){
  if(!Array.isArray(views)||views.length!==2||views[0].eye!=='left'||views[1].eye!=='right')return false;
  const [w,h]=buffer,[a,b]=views.map(x=>x.viewport);
  return Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w===1600&&h===1200&&
    same(a,[0,0,w/2,h])&&same(b,[w/2,0,w/2,h]);
}
function gamepadLayout(source){
  const p=source?.gamepad;
  return source?.handedness==='right'&&source.targetRayMode==='tracked-pointer'&&!source.hand&&source.profiles?.[0]==='meta-quest-touch-plus'&&
    p?.mapping==='xr-standard'&&p.buttons?.length===7&&p.axes?.length===4&&p.buttons[6]&&
    typeof p.buttons[6].pressed==='boolean'&&p.buttons[6].value===(p.buttons[6].pressed?1:0);
}
function neutral(source,thumbAllowed=false){
  const p=source?.gamepad;if(!p||p.buttons.length!==7||p.axes.length!==4)return false;
  return Array.from(p.buttons).every((b,i)=>thumbAllowed&&i===6||b?.pressed===false&&b.value===0)&&Array.from(p.axes).every((v,i)=>i<2?v===null:v===0);
}
function currentStereo(s,frame){
  try{
    if(!s.current()||s.renderer.xr.getFrame()!==frame||frame?.session!==s.session||!branded(s.window,'XRFrame',frame))return null;
    const layer=s.renderer.xr.getBaseLayer(),gl=s.gl,ref=s.referenceSpace(),rig=world(s.T,s.scene,s.rig);
    if(!rig||ref!==s.reference||layer!==s.layer||s.session.renderState.baseLayer!==layer||layer.context!==gl||
       layer.framebufferWidth!==gl.drawingBufferWidth||layer.framebufferHeight!==gl.drawingBufferHeight)return null;
    const buffer=snapshot([gl.drawingBufferWidth,gl.drawingBufferHeight],2),pose=frame.getViewerPose(ref);
    const viewer=snapshot(pose?.transform?.matrix,16),viewerFromSpace=snapshot(frame.getPose(s.viewerSpace,ref)?.transform?.matrix,16);
    if(!buffer||!pose||pose.views.length!==2||!viewer||!same(viewer,viewerFromSpace))return null;
    const q=Array.from(pose.views,v=>{
      const m=snapshot(v.transform?.matrix,16),p=snapshot(v.projectionMatrix,16),vp=viewport(layer.getViewport(v));
      if(!m||!p||!vp)throw Error('eye unavailable');
      return Object.freeze({eye:v.eye,world:Object.freeze(rig.clone().multiply(new s.T.Matrix4().fromArray(m)).toArray()),local:m,projection:p,viewport:vp});
    });
    return pairViewports(q,buffer)?Object.freeze({views:Object.freeze(q),buffer,viewer,rig:Object.freeze(rig.toArray()),reference:ref,layer,frame}):null;
  }catch{return null;}
}
const sameStereo=(a,b)=>!!a&&!!b&&a.reference===b.reference&&a.layer===b.layer&&same(a.buffer,b.buffer)&&same(a.viewer,b.viewer)&&same(a.rig,b.rig)&&a.views.every((v,i)=>
  v.eye===b.views[i].eye&&same(v.local,b.views[i].local)&&same(v.world,b.views[i].world)&&same(v.projection,b.views[i].projection)&&same(v.viewport,b.views[i].viewport));
export async function createVirtualReferenceXRFixture({query,T,scene,renderer,canvas,camera,rig,session,referenceSpace,resolveSource,owner,eligible,graphics,retire=()=>{}}={}){
  try{
    if(!explicitVirtualReferenceXRQA(query)||!(renderer instanceof T.WebGLRenderer)||renderer.domElement!==canvas||
       !(camera instanceof T.PerspectiveCamera)||camera.parent!==rig||!hasNativeReferenceSceneMembership(scene,rig)||
       renderer.xr.getSession()!==session||renderer.xr.getReferenceSpace()!==referenceSpace()||!canvas?.isConnected||
       canvas.ownerDocument?.hidden!==false||renderer.xr.isPresenting!==true)return null;
    const gl=renderer.getContext(),layer=renderer.xr.getBaseLayer(),reference=referenceSpace(),window=canvas.ownerDocument.defaultView;
    if(!gl||!branded(window,'XRSession',session)||!branded(window,'XRWebGLLayer',layer)||!branded(window,'XRReferenceSpace',reference)||
       session.requestReferenceSpace!==window.XRSession.prototype.requestReferenceSpace||gl.isContextLost()!==false||layer.context!==gl||session.renderState.baseLayer!==layer)return null;
    // Obtain the actual viewer space from this exact session. It is not
    // supplied by a ray caller or created from a predicted head pose.
    const viewerSpace=await session.requestReferenceSpace('viewer');
    if(!branded(window,'XRReferenceSpace',viewerSpace)||viewerSpace===reference||renderer.xr.getSession()!==session||
       renderer.xr.getReferenceSpace()!==reference||referenceSpace()!==reference||renderer.xr.getBaseLayer()!==layer||
       session.renderState.baseLayer!==layer||renderer.getContext()!==gl||gl.isContextLost()!==false||session.visibilityState!=='visible')return null;
    let state='setup',cycle='need-neutral',source=null,controller=null,claim=null,last=null,pending=null,dispatch=null;
    const consumed=new Map(),tombstones=new Set();
    const right=()=>{const candidates=Array.from(session.inputSources??[]).filter(x=>x.handedness==='right');return candidates.length===1&&branded(window,'XRInputSource',candidates[0])&&gamepadLayout(candidates[0])?candidates[0]:null;};
    const current=()=>state!=='retired'&&graphics()===true&&eligible()===true&&canvas.isConnected&&canvas.ownerDocument.hidden===false&&
      renderer.domElement===canvas&&renderer.getContext()===gl&&gl.isContextLost()===false&&renderer.xr.isPresenting===true&&
      renderer.xr.getSession()===session&&renderer.xr.getReferenceSpace()===reference&&referenceSpace()===reference&&
      renderer.xr.getBaseLayer()===layer&&session.renderState.baseLayer===layer&&session.visibilityState==='visible'&&
      (!source||right()===source&&resolveSource(source)?.source===source&&resolveSource(source)?.controller===controller&&controller.visible===true)&&
      (!claim||owner()===claim)&&state!=='retired';
    const s={T,scene,renderer,canvas,camera,rig,session,gl,layer,referenceSpace,reference,viewerSpace,window,current,live:()=>state==='armed'&&current(),latest:()=>last,owns:()=>claim,source:()=>source};
    function stop(reason){if(state==='retired')return false;state='retired';pending=null;last=null;dispatch=null;retire(reason);return false;}
    const mark=(x,type)=>{if(type==='select')return;let set=consumed.get(x);if(!set)consumed.set(x,set=new Set());set.add(type);};
    const ray=(x,frame)=>{
      try{
        if(!current()||x!==source||frame?.session!==session||!branded(window,'XRFrame',frame)||!last)return null;
        // WebXR event frames cannot getViewerPose. The actual viewer
        // reference space acquired from this session supplies the current
        // head transform without a synthetic pose or stale camera guess.
        const viewer=snapshot(frame.getPose(viewerSpace,reference)?.transform?.matrix,16);
        if(!same(viewer,last.viewer))return null;
        const rigMatrix=world(T,scene,rig);if(!rigMatrix||!same(rigMatrix.elements,last.rig))return null;
        const m=snapshot(frame.getPose(x.targetRaySpace,reference)?.transform?.matrix,16);if(!m)return null;
        const matrix=new T.Matrix4().fromArray(m).premultiply(rigMatrix),origin=Object.freeze(new T.Vector3().setFromMatrixPosition(matrix).toArray()),direction=Object.freeze(new T.Vector3(0,0,-1).transformDirection(matrix).toArray());
        if(!snapshot(origin,3)||!snapshot(direction,3)||Math.abs(direction.reduce((n,v)=>n+v*v,0)-1)>1e-9)return null;
        return {origin,direction,m};
      }catch{return null;}
    };
    const api=Object.freeze({
      // Actual natural animation frame only; no timer, synthetic gesture or
      // call to renderer/pose setters. Keep one current frame, not a history.
      update(frame){
        try{
          if(!current())return stop('current XR source unavailable');
          const fresh=currentStereo(s,frame);if(!fresh){last=null;pending=null;if(state==='armed')return stop('current stereo unavailable');return false;}
          last=fresh;
          if(state==='armed'){
            const tracked=ray(source,frame);if(!tracked)return stop('controller pose lost');
            if(pending&&(!sameStereo(pending.stereo,fresh)||!same(pending.ray.m,tracked.m))){pending=null;tombstones.add(source);}
            return true;
          }
          const x=right(),item=x&&resolveSource(x);
          if(!x||item?.source!==x||item.controller?.visible!==true||!neutral(x,true)||Array.from(session.inputSources).some(y=>y!==x&&(!y.gamepad||!neutral(y)))){cycle='need-neutral';source=null;controller=null;return false;}
          if(source!==x||controller!==item.controller){cycle='need-neutral';source=x;controller=item.controller;}
          if(!ray(x,frame)){cycle='need-neutral';source=null;controller=null;return false;}
          const pressed=x.gamepad.buttons[6].pressed;
          if(cycle==='need-neutral'&&!pressed)cycle='neutral';
          else if(cycle==='neutral'&&pressed)cycle='pressed';
          else if(cycle==='pressed'&&!pressed){
            const o=owner();if(typeof o!=='symbol'||!current())return stop('parked source unavailable');
            claim=o;state='armed';return current()||stop('arm source changed');
          }
          return false;
        }catch{return stop('XR observation unavailable');}
      },
      // Raw session listeners must call this synchronously before Three's
      // generic slot dispatch. Only the current raw callback can use its
      // branded sample; a retained object has no current input authority.
      event(event,visit){
        const type=event?.type,x=event?.inputSource;
        if(!['selectstart','select','selectend'].includes(type)||!x)return false;
        if(state==='setup')return false;
        mark(x,type);
        if(state==='retired'){if(type==='selectend')tombstones.delete(x);return true;}
        try{
          if(!current())return stop('XR source changed during raw edge'),true;
          if(x!==source){if(type==='selectstart')tombstones.add(x);else if(type==='selectend')tombstones.delete(x);return true;}
          const eventClass=canvas.ownerDocument.defaultView?.XRInputSourceEvent;
          if(typeof eventClass!=='function'||!(event instanceof eventClass)||!branded(window,'XRInputSource',x)||event.currentTarget!==session||event.target!==session){pending=null;tombstones.add(x);return true;}
          if(type==='selectend'){pending=null;tombstones.delete(x);return true;}
          if(tombstones.has(x))return true;
          const view=ray(x,event.frame);if(!view){pending=null;tombstones.add(x);return true;}
          if(type==='selectstart'&&pending){pending=null;tombstones.add(x);return true;}
          if(type==='select'&&!pending){tombstones.add(x);return true;}
          // A successful raw select, never selectend alone, is the second
          // edge. Both actual source ray and natural stereo camera unchanged.
          const start=pending;
          if(type==='select'&&(!same(start.ray.m,view.m)||!sameStereo(start.stereo,last))){pending=null;tombstones.add(x);return true;}
          const sample=Object.freeze({phase:type,origin:view.origin,direction:view.direction,layerMask:7,...limits});
          const entry={s,scope:api,source:x,controller,claim,frame:event.frame,reference,event,view,stereo:last,pair:type==='select'?start.sample:null};
          samples.set(sample,entry);dispatch=entry;
          entry.current=()=>dispatch===entry&&current()&&entry.source===source&&entry.claim===claim&&entry.stereo===last&&
            event.currentTarget===session&&event.target===session&&near(ray(x,event.frame)?.m,view.m,0);
          if(type==='selectstart')pending={sample,ray:view,stereo:last};else {pending=null;tombstones.add(x);}
          try{visit(sample);}finally{dispatch=null;}
          if(!current())stop('XR source changed after raw edge');
          return true;
        }catch{dispatch=null;pending=null;tombstones.add(x);stop('XR raw edge unavailable');return true;}
      },
      consume(x,type){const set=consumed.get(x);if(!set?.delete(type))return false;if(!set.size)consumed.delete(x);return true;},
      remove(x){if(x===source)stop('XR controller removed');tombstones.delete(x);consumed.delete(x);},
      retire:stop,
      report:()=>Object.freeze({phase:state,armed:state==='armed',rawSourceCurrent:state==='armed'&&current(),stereoCurrent:!!last,...limits})
    });
    scopes.set(api,s);return api;
  }catch{return null;}
}
export function isReferenceXRSample(sample,{scope,scene,canvas,owner}={}){
  const p=samples.get(sample);try{return !!p&&p.scope===scope&&p.s.scene===scene&&p.s.canvas===canvas&&p.claim===owner&&p.current();}catch{return false;}
}
export function isReferenceXRScopeCurrent(scope,{scene,canvas,owner}={}){
  const s=scopes.get(scope);try{return !!s&&s.scene===scene&&s.canvas===canvas&&s.owns()===owner&&s.live();}catch{return false;}
}
export function referenceXRController(sample,args){
  return isReferenceXRSample(sample,args)?samples.get(sample).controller:null;
}
export function sameReferenceXRPair(start,success){
  const a=samples.get(start),b=samples.get(success);try{return !!a&&!!b&&b.pair===start&&a.scope===b.scope&&a.source===b.source&&a.controller===b.controller&&a.claim===b.claim&&
    start.phase==='selectstart'&&success.phase==='select'&&b.current()&&same(start.origin,success.origin)&&same(start.direction,success.direction)&&sameStereo(a.stereo,b.stereo);}
  catch{return false;}
}
export function referenceXRSampleDraw(sample,receipt){
  const p=samples.get(sample),d=draws.get(receipt);
  try{return !!p&&!!d&&p.scope===d.scope&&p.current()&&d.current()&&sameStereo(p.stereo,d.stereo);}catch{return false;}
}
// One normal actual XR renderer submission only. Actual frame, base layer,
// each distinct eye camera, current renderer viewport and source hierarchy.
// Independent browser GL witness remains required: no pixels/occlusion claim.
export function armReferenceXRDraw({scope,frame,frameId,renderer,scene,camera,node,geometry,material,texture,current,typography=null,grouped=false}={}){
  const s=scopes.get(scope);
  try{
    if(!s||!s.live()||s.renderer!==renderer||s.scene!==scene||s.camera!==camera||!Number.isSafeInteger(frameId)||frameId<1||
       typeof current!=='function'||!current()||!hasNativeReferenceSceneMembership(scene,node)||node.visible!==true||
       node.geometry!==geometry||!node.layers.test(camera.layers)||material.visible!==true||material.map!==texture||Object.hasOwn(node,'onAfterRender')||node.onAfterRender!==s.T.Object3D.prototype.onAfterRender)return null;
    const stereo=currentStereo(s,frame);
    if(!stereo||s.latest()?.frame!==frame||!sameStereo(stereo,s.latest()))return null;
    const gl=s.gl,version=texture.version,model=world(s.T,scene,node);if(!model)return null;
    const expected=Object.freeze(model.toArray()),image=texture.image;
    const sourceCurrent=()=>s.live()&&current()&&node.visible===true&&node.geometry===geometry&&material.visible===true&&material.map===texture&&texture.image===image&&texture.version===version&&
      (grouped?Array.isArray(node.material)&&node.material[1]===material:node.material===material)&&same(world(s.T,scene,node)?.elements,expected)&&s.live();
    const original=node.onAfterRender,seen=new Map(),seenCameras=new Map();let invalid=false,finished=false;
    const hook=function(r,sc,c,g,m,group){
      original.call(this,r,sc,c,g,m,group);
      if(grouped&&m!==material&&Array.isArray(node.material)&&m===node.material[0]&&group?.materialIndex===0)return;
      try{
        const a=renderer.xr.getCamera().cameras,i=a.indexOf(c),v=stereo.views[i],mask=i===0?3:5;
        if(this!==node||r!==renderer||sc!==scene||!v||a.length!==2||c.layers.mask!==mask||g!==geometry||m!==material||
           grouped&&(group?.materialIndex!==1||group?.count!==6||!geometry.groups.includes(group))||!grouped&&(group!==null||geometry.index?.count!==6)||!sourceCurrent()||
           !same(c.viewport?.toArray(),v.viewport)||!same(renderer.getCurrentViewport(new s.T.Vector4()).toArray(),v.viewport)||
           !near(c.matrixWorld.toArray(),v.world)||!same(c.projectionMatrix.toArray(),v.projection)||
           !near(node.modelViewMatrix.toArray(),new s.T.Matrix4().multiplyMatrices(c.matrixWorldInverse,node.matrixWorld).toArray())||seen.has(i)){invalid=true;return;}
        seenCameras.set(i,c);seen.set(i,Object.freeze({eye:v.eye,layerMask:mask,viewport:v.viewport,cameraWorld:Object.freeze(c.matrixWorld.toArray()),cameraProjection:v.projection}));
      }catch{invalid=true;}
    };
    node.onAfterRender=hook;
    return Object.freeze({finish(){
      if(finished)return null;finished=true;
      if(node.onAfterRender!==hook)return null;delete node.onAfterRender;
      try{
        if(invalid||seen.size!==2||!sourceCurrent()||!sameStereo(stereo,currentStereo(s,frame)))return null;
        const cameras=renderer.xr.getCamera().cameras;
        if(cameras.length!==2||cameras.some((c,i)=>c!==seenCameras.get(i)||c.layers.mask!==seen.get(i).layerMask||
          !same(c.viewport.toArray(),seen.get(i).viewport)||!same(c.matrixWorld.toArray(),seen.get(i).cameraWorld)||
          !same(c.projectionMatrix.toArray(),seen.get(i).cameraProjection)))return null;
        const eyes=Object.freeze([seen.get(0),seen.get(1)]),receipt=Object.freeze({frameId,nodeId:node.id,geometryId:geometry.id,materialId:material.id,textureId:texture.id,
          textureVersion:version,texturePixels:Object.freeze([image.width,image.height]),matrixWorld:expected,buffer:stereo.buffer,eyes,typography,sourceDrawObserved:true,stereoOnly:true,...limits});
        const stillCurrent=()=>sourceCurrent()&&s.latest()?.frame===stereo.frame&&sameStereo(stereo,s.latest())&&renderer.xr.getBaseLayer()===stereo.layer;
        if(!stillCurrent())return null;
        draws.set(receipt,{scope,stereo,current:stillCurrent});return receipt;
      }catch{return null;}
    },cancel(){if(finished)return false;finished=true;if(node.onAfterRender===hook){delete node.onAfterRender;return true;}return false;}});
  }catch{return null;}
}
export function virtualReferenceXRDrawGeometry(T,d){
  try{
    if(d?.stereoOnly!==true||d.nonphysical!==true||d.clearanceCurrent!==false||!same(d.texturePixels,[1800,1240])||
       !pairViewports(d.eyes,d.buffer)||d.eyes[0].layerMask!==3||d.eyes[1].layerMask!==5)return null;
    const eyes=d.eyes.map(e=>{
      const [x,y,w,h]=e.viewport,model=new T.Matrix4().fromArray(d.matrixWorld),view=new T.Matrix4().fromArray(e.cameraWorld).invert(),proj=new T.Matrix4().fromArray(e.cameraProjection);
      for(const a of [-2.05/2,2.05/2])for(const b of [-2.05*1240/1800/2,2.05*1240/1800/2]){
        const clip=new T.Vector4(a,b,0,1).applyMatrix4(model).applyMatrix4(view).applyMatrix4(proj);
        if(clip.w<=0||!clip.toArray().every(finite)||[clip.x,clip.y,clip.z].some(v=>Math.abs(v)>=clip.w))throw Error('pane not wholly within eye');
      }
      const boxes=virtualReferenceDrawGeometry(T,{...d,cssRect:[x,d.buffer[1]-y-h,w,h],cameraWorld:e.cameraWorld,cameraProjection:e.cameraProjection});
      if(!boxes)throw Error('unreadable eye');return Object.freeze({eye:e.eye,framebufferCoordinates:true,...boxes});
    });
    return Object.freeze({eyes:Object.freeze(eyes),...limits});
  }catch{return null;}
}

export function referenceXRDrawContainsPoint(T,receipt,point){
  try{
    if(!snapshot(point,3)||!draws.get(receipt)?.current())return false;
    return receipt.eyes.every(e=>{
      const clip=new T.Vector4(...point,1).applyMatrix4(new T.Matrix4().fromArray(e.cameraWorld).invert()).applyMatrix4(new T.Matrix4().fromArray(e.cameraProjection));
      return clip.w>0&&clip.toArray().every(finite)&&[clip.x,clip.y,clip.z].every(v=>Math.abs(v)<clip.w);
    });
  }catch{return false;}
}
