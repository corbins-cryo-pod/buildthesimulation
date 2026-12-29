// Disposable technical camera observer for exact current7f2 standalone only.
// Not a product module. No input authority, no extra renderer/render call.
export const POSES=Object.freeze({
 front:Object.freeze({eye:[0,.265,2],target:[0,.265,0],width:1.2}),
 rear:Object.freeze({eye:[0,.265,-2],target:[0,.265,0],width:1.2}),
 side:Object.freeze({eye:[2,.265,0],target:[0,.265,0],width:1.2}),
 threeQuarter:Object.freeze({eye:[1.4,.95,1.4],target:[0,.265,0],width:1.2}),
 operator:Object.freeze({eye:[0,.55,.95],target:[0,.18,.10],width:.82}),
 keypad:Object.freeze({eye:[-.201,.335,.380],target:[-.201,.0774,.203],width:.23}),
 exposedTool:Object.freeze({eye:[-.20,.33,.38],target:[0,.2277,.0840],width:.28}),
 parkedContactNominal:Object.freeze({eye:[.015,.170,.190],target:[0,.155,.164],width:.004})
});
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]));
const finite=a=>a.every(Number.isFinite);
export function admittedURL(href){
 try{const u=new URL(href);return u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)&&!u.username&&!u.password&&u.pathname==='/equipment-prototypes/08-02/current/'&&u.searchParams.size===1&&u.searchParams.getAll('visual7f2QA').length===1&&u.searchParams.get('visual7f2QA')==='1';}catch{return false;}
}
export function rigidFrame(T,root,scene){
 // Exact current local transform chain; no update of scene or cached matrices.
 const chain=[];
 for(let n=root;n;n=n.parent){
  if(chain.includes(n)||n.matrixWorldAutoUpdate!==true||!n.matrixAutoUpdate)return null;
  chain.push(n);if(n===scene)break;
  const children=n.parent?.children;if(!Array.isArray(children)||children.filter(c=>c===n).length!==1)return null;
 }
 if(chain.at(-1)!==scene)return null;
 const m=new T.Matrix4();
 for(let i=chain.length-1;i>=0;i--){const o=chain[i];m.multiply(new T.Matrix4().compose(o.position,o.quaternion,o.scale));}
 if(!finite(m.elements)||!eq(m.elements,root.matrixWorld.elements))return null;
 const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();m.decompose(p,q,s);
 if(!finite([...p.toArray(),...q.toArray(),...s.toArray()])||s.toArray().some(x=>Math.abs(x-1)>1e-10)||m.determinant()<=0)return null;
 if(m.elements.some((x,i)=>Math.abs(x-new T.Matrix4().compose(p,q,new T.Vector3(1,1,1)).elements[i])>1e-10))return null;
 return m;
}
export function technicalCamera(T,frame,name){
 const spec=Object.hasOwn(POSES,name)?POSES[name]:null;if(!spec||!frame)return null;
 const h=spec.width*3/4;
 const c=new T.OrthographicCamera(-spec.width/2,spec.width/2,h/2,-h/2,.001,12);
 c.position.fromArray(spec.eye).applyMatrix4(frame);
 c.up.set(0,1,0).transformDirection(frame);
 c.lookAt(new T.Vector3().fromArray(spec.target).applyMatrix4(frame));c.updateMatrixWorld(true);return c;
}
const srcName=o=>typeof o.userData?.name==='string'?o.userData.name:o.name;
// Test-only painted-image interlock. No ordinary input may cross the
// technical/normal camera boundary; paired releases remain consumed.
export function paintedInputGate(retire){
 let painted=false,returning=false;const pointers=new Set(),keys=new Set();let clickPending=false,suppressed=0;
 function begin(){painted=true;returning=false;}
 function release(){if(painted)returning=true;}
 function normalReturned(){if(returning){painted=false;returning=false;}}
 function input(e){
  if(e.isTrusted!==true)return false;
  const k=e.type,id=e.pointerId,code=e.code;
  const paired=(id!==undefined&&pointers.has(id))||(typeof code==='string'&&keys.has(code))||
    (clickPending&&['click','dblclick','contextmenu','mousedown','mouseup','touchmove','touchend','touchcancel'].includes(k));
  if(!painted&&!paired){
   if(k==='pointerdown')clickPending=false;
   return false;
  }
  if(k==='pointerdown'){pointers.add(id);clickPending=true;}
  if(k==='touchstart')clickPending=true;
  if(k==='pointerup'||k==='pointercancel')pointers.delete(id);
  if(k==='keydown')keys.add(code);
  if(k==='keyup')keys.delete(code);
  if(k==='click'||k==='contextmenu'||k==='dblclick')clickPending=false;
  e.preventDefault();e.stopImmediatePropagation();suppressed++;
  if(painted&&!returning){returning=true;retire();}
  return true;
 }
 return Object.freeze({begin,release,normalReturned,input,read:()=>({painted,returning,suppressed,paired:pointers.size+keys.size,clickPending})});
}
export function createVisualReview({T,renderer,scene,root,host,getOwner,sceneState,parked,normalAllowed,ready,invalidate}){
 if(!admittedURL(location.href))return null;
 const canvas=renderer.domElement,gl=renderer.getContext();
 const stockAfter=T.Object3D.prototype.onAfterRender,scope='standalone visual QA actual normal render only; no installed/physical/operation authority';
 let pending=null,last=null,lastCamera=null,lastOwner=null,lastNormal=null,serial=0,failed=null;
 let lastNatural=null,lastNaturalOwner=null,lastNaturalCamera=null;
 const healthy=()=>admittedURL(location.href)&&canvas.isConnected&&canvas.parentNode===host&&renderer.domElement===canvas&&renderer.getContext()===gl&&gl.isContextLost()===false&&!document.hidden&&!renderer.xr.isPresenting;
 const cameraData=c=>({type:c.type,uuid:c.uuid,position:c.position.toArray(),quaternion:c.quaternion.toArray(),world:c.matrixWorld.toArray(),projection:c.projectionMatrix.toArray(),near:c.near,far:c.far,planes:c.isOrthographicCamera?[c.left,c.right,c.top,c.bottom]:null,perspective:c.isPerspectiveCamera?{aspect:c.aspect,fov:c.fov,zoom:c.zoom}:null});
 const sizes=()=>{const r=canvas.getBoundingClientRect();return {css:[r.x,r.y,r.width,r.height],canvas:[canvas.width,canvas.height],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],dpr:devicePixelRatio};};
 const current=()=>{
  const v=getOwner();if(!v||!v.owner||!v.session||!v.state||v.raw.lease!==true||v.raw.storageBlocked!==false||v.raw.graphicsLost!==false||v.raw.recoveryBlocked!==false||v.raw.current!==true)return null;
  return {...v,raw:{...v.raw,...sceneState()}};
 };
 const same=(a,b)=>!!a&&!!b&&a.owner===b.owner&&a.session===b.session&&a.state===b.state&&JSON.stringify(a.raw)===JSON.stringify(b.raw);
 const inputGate=paintedInputGate(()=>release());
 const visual=()=>({theme:document.documentElement.dataset.theme,background:scene.background?.isColor?scene.background.getHex():null});
 const stateRead=()=>{if(!healthy())return null;const v=current();return v?{...v.raw,ready:ready()&&performance.now()>=v.raw.readyAt,interlock:inputGate.read()}:null;};
 function reject(reason){failed=reason;pending=null;last=null;lastCamera=null;inputGate.release();invalidate();}
 function request(name){
  if(!healthy()||!normalAllowed()||name!=='ordinary'&&(!Object.hasOwn(POSES,name)||!parked()))return false;
  if(!current()||inputGate.read().painted||inputGate.read().returning)return false;
  pending={name,serial:++serial};last=null;lastCamera=null;failed=null;invalidate();return true;
 }
 function before(camera){
  if(!pending)return null;
  const owner=current();if(!owner){reject('owner-refused');return null;}
  const {name,serial}=pending;
  if(!healthy()||!normalAllowed()||name!=='ordinary'&&!parked()){reject('current-render-admission-refused');return null;}
  const frame=rigidFrame(T,root,scene),dims=sizes();
  if(!frame||name!=='ordinary'&&(!eq(dims.css,[100,100,1600,1200])||!eq(dims.canvas,[1600,1200])||!eq(dims.buffer,[1600,1200])||dims.dpr!==1)){reject('current-root-or-buffer-refused');return null;}
  const selected=name==='ordinary'?camera:technicalCamera(T,frame,name);
  const restore=[],draws=[];
  try{
   root.traverse(o=>{
    if(!o.isMesh)return;
    if(Object.hasOwn(o,'onAfterRender')||o.onAfterRender!==stockAfter)throw Error('nonstock-source-callback');
    const wrap=function(r,s,c,g,m,group){
     stockAfter.call(this,r,s,c,g,m,group);
     if(r===renderer&&s===scene&&c===selected&&this===o)
      draws.push({name:srcName(o),uuid:o.uuid,geometry:g.uuid,material:m.uuid,indexCount:g.index?.count??null,group:group?{start:group.start,count:group.count,materialIndex:group.materialIndex}:null});
    };
    o.onAfterRender=wrap;restore.push([o,wrap]);
   });
   if(name!=='ordinary')inputGate.begin();
   return {name,serial,camera:selected,normalCamera:camera,ordinaryBefore:cameraData(camera),frame:frame.toArray(),dims,owner,visual:visual(),frameBefore:renderer.info.render.frame,draws,restore};
  }catch(e){for(const [o,w] of restore)if(o.onAfterRender===w)delete o.onAfterRender;reject(String(e));return null;}
 }
 function after(t,completed){
  if(!t)return;
  const hooks=t.restore.every(([o,w])=>o.onAfterRender===w);
  for(const [o,w] of t.restore)if(o.onAfterRender===w)delete o.onAfterRender;
  const world=rigidFrame(T,root,scene),dims=sizes(),state=current();
  if(!completed||!hooks||!healthy()||!world||!eq(world.elements,t.frame)||JSON.stringify(dims)!==JSON.stringify(t.dims)||!same(state,t.owner)||JSON.stringify(visual())!==JSON.stringify(t.visual)||renderer.info.render.frame!==t.frameBefore+1||!t.draws.length||JSON.stringify(cameraData(t.normalCamera))!==JSON.stringify(t.ordinaryBefore)){reject('actual-return-mismatch');return;}
  lastCamera=t.camera;lastOwner=state;lastNormal=t.normalCamera;
  last={scope,name:t.name,serial:t.serial,root:root.uuid,scene:scene.uuid,frame:t.frame,actualCamera:cameraData(t.camera),
    ordinaryCamera:cameraData(t.normalCamera),dims,raw:state.raw,visual:t.visual,draws:t.draws,rendererFrame:renderer.info.render.frame,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,contextHealthy:true,sourceDrawsOnly:true,inputAuthority:false,physicalFitVerified:false,installedVerified:false};
 }
 function read(){
  if(!healthy()||!last||!pending||pending.serial!==last.serial)return {receipt:null,failed};
  const f=rigidFrame(T,root,scene),state=current();if(!lastNormal||JSON.stringify(cameraData(lastNormal))!==JSON.stringify(last.ordinaryCamera)||!lastCamera||JSON.stringify(cameraData(lastCamera))!==JSON.stringify(last.actualCamera)||renderer.info.render.frame!==last.rendererFrame||!f||!eq(f.elements,last.frame)||!same(state,lastOwner)||JSON.stringify(visual())!==JSON.stringify(last.visual)||JSON.stringify(sizes())!==JSON.stringify(last.dims))return {receipt:null,failed:'stale'};
  return {receipt:structuredClone(last),failed:null};
 }
 function release(){pending=null;last=null;lastCamera=null;lastOwner=null;failed=null;inputGate.release();invalidate();return true;}
 const events=['pointerdown','pointerup','pointermove','pointercancel','wheel','keydown','keyup','mousedown','mouseup','mousemove','click','dblclick','contextmenu','touchstart','touchmove','touchend','touchcancel'];
 const input=e=>inputGate.input(e);
 for(const k of events)window.addEventListener(k,input,{capture:true,passive:false});
 function normalReturned(camera,actual,completed){
  if(completed&&camera===actual&&healthy()&&normalAllowed()){
   const owner=current();if(!owner)return;
   inputGate.normalReturned();
   // Record the completed EXISTING normal draw only, after gate.drawn. This
   // witness neither requests a frame nor wraps a second draw. It is not a
   // named source-mesh draw/visibility receipt and never has input authority.
   const frame=rigidFrame(T,root,scene);if(!frame){lastNatural=null;return;}
   lastNaturalOwner=owner;lastNaturalCamera=camera;
   lastNatural={scope:'actual naturally returned normal draw; no named source visibility certification',root:root.uuid,scene:scene.uuid,frame:frame.toArray(),actualCamera:cameraData(camera),dims:sizes(),raw:owner.raw,visual:visual(),rendererFrame:renderer.info.render.frame,contextHealthy:true,inputAuthority:false,sourceDrawsOnly:false,physicalFitVerified:false,installedVerified:false};
  }
 }
 function normalRead(){
  const fence=renderer.info.render.frame;
  if(!healthy()||!normalAllowed()||!lastNatural||!lastNaturalCamera||lastNatural.rendererFrame!==fence)return {frame:fence,witness:null};
  const f=rigidFrame(T,root,scene),owner=current();
  if(!f||!eq(f.elements,lastNatural.frame)||!same(owner,lastNaturalOwner)||JSON.stringify(cameraData(lastNaturalCamera))!==JSON.stringify(lastNatural.actualCamera)||JSON.stringify(sizes())!==JSON.stringify(lastNatural.dims)||JSON.stringify(visual())!==JSON.stringify(lastNatural.visual))return {frame:fence,witness:null};
  return {frame:fence,witness:structuredClone(lastNatural)};
 }
 return Object.freeze({request,read,release,before,after,stateRead,normalReturned,normalRead,dispose(){for(const k of events)window.removeEventListener(k,input,true);lastNatural=null;lastNaturalOwner=null;lastNaturalCamera=null;release();}});
}
