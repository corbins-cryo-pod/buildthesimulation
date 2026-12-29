// Disposable browser QA only. This file is not a production source writer.
// No process spoof, caller-supplied lock/storage, generic authority boolean,
// or mutating global. Capability is unique to one actual trusted fixture open.
const PATH='/__qa-handoff__/home',KEY='bts.instrument.08-02.session.v2';
const mountedSha='c2eedcf52c566162d8e60d5fb01f5ea846dd983cdd75658628c11ce6e7cc5d98';
const unmountedSha='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50';
const bindings=new WeakMap();
let issued=false;
const need=(p,msg)=>{if(!p)throw Error(msg);};
const method=(object,key)=>{for(let p=object;p;p=Object.getPrototypeOf(p)){const d=Object.getOwnPropertyDescriptor(p,key);if(d)return Object.hasOwn(d,'value')?d.value:null;}return null;};
function actualDocument(){
 return typeof window!=='undefined'&&window.top===window&&window.isSecureContext===true&&
  location.protocol==='http:'&&location.hostname==='127.0.0.1'&&/^[0-9]+$/.test(location.port)&&location.pathname===PATH&&
  !location.search&&!location.hash&&document.querySelector('meta[name="bts-isolated-handoff"]')?.content==='disposable-stage-b'&&
  document.querySelectorAll('iframe').length===0&&document.visibilityState==='visible';
}
function trustedButton(e,id){
 const b=document.getElementById(id);
 return !!b&&e instanceof MouseEvent&&e.type==='click'&&e.isTrusted===true&&e.currentTarget===b&&
  (e.target===b||b.contains(e.target))&&b.isConnected&&b.disabled===false;
}
async function exactUtf16Sha(s){
 const b=new Uint8Array(s.length*2);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);b[2*i]=c&255;b[2*i+1]=c>>>8;}
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
}
export function mintBrowserFixtureBinding(e,{canvas,renderer,scene,sourceRig,receiverRig,receiverOwner,mountedRaw}){
 need(!issued&&actualDocument()&&trustedButton(e,'open-fixture'),'No actual disposable browser fixture admission.');
 const sourceAnchor=sourceRig?.root?.parent,receiverAnchor=receiverRig?.root?.parent,gl=renderer?.getContext?.();
 need(canvas instanceof HTMLCanvasElement&&canvas.isConnected&&document.querySelector('#stage canvas')===canvas&&
  document.querySelectorAll('canvas').length===1&&renderer?.isWebGLRenderer===true&&renderer.domElement===canvas&&
  gl instanceof WebGL2RenderingContext&&gl.isContextLost()===false&&renderer.info.render.frame>0&&scene?.isScene===true&&
  scene.parent===null&&sourceAnchor&&receiverAnchor&&sourceAnchor!==receiverAnchor&&
  scene.children.length===2&&scene.children[0]===sourceAnchor&&scene.children[1]===receiverAnchor&&
  sourceAnchor.parent===scene&&receiverAnchor.parent===scene&&sourceAnchor.children.length===1&&receiverAnchor.children.length===1&&
  typeof receiverOwner==='symbol'&&typeof mountedRaw==='string'&&mountedRaw.length>22055,'Require current actual distinct donor owners and genuine canvas.');
 const storage=window.localStorage,manager=navigator.locks,get=Storage.prototype.getItem,set=Storage.prototype.setItem,request=LockManager.prototype.request;
 const getContext=method(renderer,'getContext'),lost=method(gl,'isContextLost');
 need(storage instanceof Storage&&manager instanceof LockManager&&method(storage,'getItem')===get&&method(storage,'setItem')===set&&
  method(manager,'request')===request&&typeof getContext==='function'&&typeof lost==='function'&&
  storage.length===0&&window.sessionStorage.length===0&&Reflect.apply(get,storage,[KEY])===null,'Disposable origin requires truly fresh actual storage and native lock service.');
 issued=true;
 const token=Object.freeze({kind:'private-disposable-actual-browser-handoff'}),r={
  token,sourceRig,receiverRig,receiverOwner,scene,canvas,renderer,gl,sourceAnchor,receiverAnchor,storage,manager,get,set,request,getContext,lost,mountedRaw,
  claimed:false,visualPermit:false,receiverPermit:false,lockAsked:false,lockEntered:false,lockSettled:false,actualLock:null,lease:null,
  closed:false,reason:null,seedWrites:0,removalAttempts:0,removalWrites:0,removeIntent:false,authorizedRaw:null,readbackExact:false,custodyIntent:null,custodyAuthorized:null,custodyExpected:null,custodyAttempts:0,custodyWrites:0,custodyConfirmed:0,custodyFailure:null
 };
 bindings.set(token,r);return token;
}
function record(token){const r=bindings.get(token);need(r,'Unknown private disposable fixture token.');return r;}
function baseCurrent(r){
 try{return !r.closed&&actualDocument()&&r.canvas.isConnected&&r.renderer.domElement===r.canvas&&document.querySelector('#stage canvas')===r.canvas&&
  method(r.renderer,'getContext')===r.getContext&&method(r.gl,'isContextLost')===r.lost&&
  Reflect.apply(r.getContext,r.renderer,[])===r.gl&&Reflect.apply(r.lost,r.gl,[])===false&&
  r.scene.parent===null&&r.sourceAnchor.parent===r.scene&&r.receiverAnchor.parent===r.scene&&
  r.sourceRig.root.parent===r.sourceAnchor&&r.receiverRig.root.parent===r.receiverAnchor&&
  method(r.storage,'getItem')===r.get&&method(r.storage,'setItem')===r.set&&method(r.manager,'request')===r.request;
 }catch{return false;}
}
function heldCurrent(r){return baseCurrent(r)&&r.lockEntered&&!r.lockSettled&&r.actualLock?.name===KEY&&r.actualLock?.mode==='exclusive'&&r.lease?.held()===true;}
function raw(r){need(method(r.storage,'getItem')===r.get,'Native Storage read changed.');return Reflect.apply(r.get,r.storage,[KEY]);}
function retire(r,why){
 if(r.closed)return false;r.closed=true;r.reason=String(why);r.removeIntent=false;r.authorizedRaw=null;r.custodyIntent=null;r.custodyAuthorized=null;
 try{r.lease?.release();}catch{}return true;
}
export function retireBrowserBinding(token,reason){return retire(record(token),reason);}
export function claimBrowserSourceBinding(token,rig){
 const r=record(token);need(!r.claimed&&r.sourceRig===rig&&baseCurrent(r),'Require exact unclaimed current browser source binding.');r.claimed=true;
 const locks=Object.freeze({request(name,options,callback){
  need(!r.lockAsked&&baseCurrent(r)&&name===KEY&&options?.mode==='exclusive'&&options.ifAvailable===true&&typeof callback==='function','Require one exact actual browser lock request.');
  r.lockAsked=true;
  const native=Reflect.apply(r.request,r.manager,[KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock)return callback(null);
   if(!baseCurrent(r)||lock.name!==KEY||lock.mode!=='exclusive')return callback(null);
   r.actualLock=lock;r.lockEntered=true;try{return await callback(lock);}finally{r.actualLock=null;}
  }]);
  return Promise.resolve(native).finally(()=>{r.lockSettled=true;r.actualLock=null;});
 }});
 return Object.freeze({locks,
  attachLease(lease){need(!r.lease&&r.lockEntered&&r.actualLock?.name===KEY&&lease?.held()===true&&baseCurrent(r),'Actual private callback unavailable.');r.lease=lease;},
  current:()=>heldCurrent(r),
  read:()=>raw(r),
  async seed(value){
   need(heldCurrent(r)&&!r.seedWrites&&value===r.mountedRaw&&await exactUtf16Sha(value)===mountedSha,'Wrong/stale archived fixture literal.');
   need(heldCurrent(r)&&raw(r)===null&&r.storage.length===0,'Disposable fixture is not blank under lock.');
   Reflect.apply(r.set,r.storage,[KEY,value]);r.seedWrites++;
   need(heldCurrent(r)&&raw(r)===value,'Exact actual browser fixture seed readback unavailable.');
  },
  authorizeRemoval(next){
   if(!heldCurrent(r)||!r.removeIntent||r.authorizedRaw!==null||r.removalAttempts!==0||raw(r)!==r.mountedRaw||typeof next!=='string'||next.length!==22055)return false;
   const a=JSON.parse(next);if(a?.schema!=='bts.ks4523d.station.v1'||a.activeRun?.revision!==1||a.activeRun?.setup?.mounted!==false||a.activeRun?.events?.at(-1)?.index!==58||a.programBank?.revision!==1)return false;
   r.authorizedRaw=next;return true;
  },
  write(next){
   need(heldCurrent(r)&&r.seedWrites===1&&r.removeIntent&&r.authorizedRaw!==null&&next===r.authorizedRaw&&r.removalAttempts===0&&raw(r)===r.mountedRaw,'No actual exact source Remove authorization.');
   r.removalAttempts++;r.removeIntent=false;r.authorizedRaw=null;
   Reflect.apply(r.set,r.storage,[KEY,next]);r.removalWrites++;
  },
  confirmRemoval(next){
   r.readbackExact=r.removalWrites===1&&raw(r)===next;
   if(heldCurrent(r)&&r.readbackExact)r.custodyExpected=next;
   return heldCurrent(r)&&r.readbackExact;
  },
  authorizeCustody(prior,next,action){
   const intent=r.custodyIntent,sequence=action==='dispatch'?1:action==='seat'?2:0;
   if(!sequence||!heldCurrent(r)||!r.readbackExact||!intent||intent.action!==action||intent.prior!==prior||r.custodyExpected!==prior||raw(r)!==prior||
    r.custodyAuthorized!==null||r.custodyAttempts!==sequence-1||r.custodyWrites!==sequence-1||r.custodyConfirmed!==sequence-1)return false;
   let a,b;try{a=JSON.parse(prior);b=JSON.parse(next);}catch{return false;}
   if(JSON.stringify(b)!==next||b?.schema!=='bts.ks4523d.station.v2'||b.custody?.sequence!==sequence||
    b.custody.events?.at(-1)?.action!==action||b.custody.events?.at(-1)?.virtualRecordOnly!==true||
    b.custody.events?.at(-1)?.actualInputVerified!==false||b.custody.events?.at(-1)?.operationQualified!==false||
    JSON.stringify(a.activeRun)!==JSON.stringify(b.activeRun)||JSON.stringify(a.programBank)!==JSON.stringify(b.programBank)||
    (sequence===1?(a.schema!=='bts.ks4523d.station.v1'||b.custody.sourceRaw!==prior||b.custody.seat!=='12-01:transfer-tray'):
     (a.schema!=='bts.ks4523d.station.v2'||a.custody.sequence!==1||b.custody.sourceRaw!==a.custody.sourceRaw||b.custody.seat!=='img-12-01')))return false;
   r.custodyAuthorized={prior,next,action,sequence};return true;
  },
  writeCustody(next){
   const q=r.custodyAuthorized;
   need(q&&r.custodyIntent&&heldCurrent(r)&&next===q.next&&raw(r)===q.prior&&r.custodyExpected===q.prior,'No exact native custody write authorization.');
   r.custodyAttempts++;r.custodyIntent=null;r.custodyAuthorized=null;
   try{Reflect.apply(r.set,r.storage,[KEY,next]);r.custodyWrites++;}
   catch(e){r.custodyFailure={name:String(e?.name),message:String(e?.message)};throw e;}
  },
  confirmCustody(next){
   if(!heldCurrent(r)||r.custodyWrites!==r.custodyConfirmed+1||raw(r)!==next)return false;
   r.custodyConfirmed++;r.custodyExpected=next;return true;
  },
  retire:reason=>retire(r,reason)
 });
}
export function admitBrowserVisualPermit(token,rig){
 const r=record(token);if(!heldCurrent(r)||r.sourceRig!==rig||r.visualPermit||r.seedWrites!==1||raw(r)!==r.mountedRaw)return false;
 r.visualPermit=true;return true;
}
export function admitBrowserReceiverScope(token,rig,owner){
 const r=record(token);if(!heldCurrent(r)||r.receiverRig!==rig||r.receiverOwner!==owner||r.receiverPermit||!r.visualPermit||raw(r)!==r.mountedRaw)return false;
 r.receiverPermit=true;return true;
}
export function armBrowserRemoval(token,e){
 const r=record(token);if(!heldCurrent(r)||!trustedButton(e,'remove-coupon')||!r.receiverPermit||r.removeIntent||r.removalAttempts||raw(r)!==r.mountedRaw)return false;
 r.removeIntent=true;return true;
}
export function armBrowserCustody(token,e,action){
 const r=record(token),sequence=action==='dispatch'?1:action==='seat'?2:0,id=action==='dispatch'?'carry-body':'commit-seat';
 if(!sequence||!heldCurrent(r)||!trustedButton(e,id)||!r.readbackExact||r.custodyIntent||r.custodyAuthorized||
   r.removalWrites!==1||r.custodyAttempts!==sequence-1||r.custodyWrites!==sequence-1||r.custodyConfirmed!==sequence-1||raw(r)!==r.custodyExpected)return false;
 r.custodyIntent={action,prior:r.custodyExpected};return true;
}
export function browserBindingReport(token){
 const r=record(token);let observed=null;try{observed=raw(r);}catch{}
 return Object.freeze({scope:'actual disposable same-origin browser fixture only',leaseObservedActive:heldCurrent(r),actualLockEntered:r.lockEntered,
  actualLockRequestSettled:r.lockSettled,actualLockName:r.actualLock?.name??null,actualLockMode:r.actualLock?.mode??null,closed:r.closed,reason:r.reason,
  seedWrites:r.seedWrites,removalAttempts:r.removalAttempts,removalWrites:r.removalWrites,exactReadback:r.readbackExact,raw:observed,
  custodyAttempts:r.custodyAttempts,custodyWrites:r.custodyWrites,custodyConfirmed:r.custodyConfirmed,custodyFailure:r.custodyFailure,
  custodyExpectedCurrent:observed===r.custodyExpected,actualLogicalSeatRecord:r.custodyConfirmed===2&&observed===r.custodyExpected,
  actualOrigin:location.origin,productionMutationAvailable:false,durableReceiverCustody:false,operationQualified:false});
}
export async function exactFixtureRawDigests(mounted,unmounted){
 return Object.freeze({mounted:await exactUtf16Sha(mounted),unmounted:await exactUtf16Sha(unmounted),expectedMounted:mountedSha,expectedUnmounted:unmountedSha});
}
