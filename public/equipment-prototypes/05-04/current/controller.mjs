import {KEY} from './identity.mjs';
import {terminal} from './state.mjs';
// StorageEvents are scoped to their exact area and actual browser delivery.
export function localStorageEvent(event,area){
 return !!event?.isTrusted&&!!area&&event.storageArea===area;
}
/** One cooperative same-origin Web Lock. No claim of atomic CAS across arbitrary external writers. */
export function createController({model,storage,locks,probe=()=>false,notify=()=>{}}){
 let healthy=false,writer=false,waiting=false,closed=false,fault=null,blockedAfterLoss=false,generation=0,release=null,current,consent=null,conflict=null,legacyExported=null,legacyExportObservation=null;
 const authority=()=>writer&&healthy&&!closed&&!fault,holdAuthority=()=>writer&&!closed&&!fault;
 const announce=()=>notify(view());
 function create(raw,rawKnown=true){return model.session({raw,rawKnown,authority,holdAuthority,write:(next,expected)=>{
  if(!holdAuthority())throw Error('Exclusive hold authority lost.');
  const seen=read();if(seen!==expected){drift(seen,expected,'Stored bytes changed before write.');throw Error('Stored bytes changed before write.')}
  storage.setItem(KEY,next);const observed=read();
  if(observed!==next){drift(observed,expected,'Persisted bytes not confirmed.');throw Error('Exact persisted bytes not confirmed.')}
 }})}
 function stopLease(){writer=false;consent=null;legacyExported=null;legacyExportObservation=null;const r=release;release=null;r?.()}
 function unknown(reason){
  generation++;healthy=false;fault=String(reason);conflict=null;current=create(null,false);stopLease();
 }
 function read(){try{return storage.getItem(KEY)}catch(e){unknown('Storage read unavailable: '+e.message);throw e}}
 function drift(observed,expected,reason){
  if(observed===null){unknown('External clear; current state unavailable. Reload required.');return}
  generation++;healthy=false;fault=reason+' Reload required.';stopLease();conflict=Object.freeze({priorObserved:expected,externalObserved:observed});current=create(observed);
 }
 try{current=create(read())}catch{/* no fabricated initial state */}
 function view(){
  const s=current.view();
  return Object.freeze({session:s,writer:authority(),lease:writer,healthy,waiting,closed,fault,blockedAfterLoss,generation,conflict,
   canReplace:authority()&&s.rawKnown&&!s.failed&&(s.invalid&&!s.legacyUnsupported&&!s.oversize||terminal(s.snapshot)&&(!s.legacy||legacyExported===s.raw)),legacyRawExported:!!s.legacy&&legacyExported===s.raw,key:KEY,locksSupported:typeof locks?.request==='function'});
 }
 function observeStorage({key=KEY,newValue=undefined}={}){
  if(closed||key!==KEY&&key!==null)return view();
  if(key===null||newValue===null){unknown('External storage clear; current state unavailable. Reload required.');announce();return view()}
  try{
   const raw=read();
   // An already revoked controller cannot adopt a subsequent external value.
   // Retain known prior inspection only while the actually observed raw is exact.
   if(fault){
    if(current.view().rawKnown&&raw!==current.export())unknown('External storage changed after authority fault; current state unavailable. Reload required.');
   }else if(raw!==current.export()){
    if(raw===null||writer){drift(raw,current.export(),'Stored bytes changed while writer active.')}
    else{generation++;consent=null;legacyExported=null;current=create(raw)}
   }
  }catch{/* read() revoked */}
  announce();return view();
 }
 function fail(reason){generation++;healthy=false;fault=String(reason);stopLease();announce();return view()}
 function acquire(){
  if(closed||fault||waiting||writer||!healthy||blockedAfterLoss)return Promise.resolve(false);
  if(typeof locks?.request!=='function'){announce();return Promise.resolve(false)}
  const epoch=generation;waiting=true;announce();
  let resolved=false,finish;const acquired=new Promise(r=>finish=r);const done=v=>{if(!resolved){resolved=true;finish(v)}};
  Promise.resolve().then(()=>locks.request(KEY,{ifAvailable:true},async lock=>{
   waiting=false;
   if(!lock||epoch!==generation||closed||!healthy||blockedAfterLoss||fault){done(false);announce();return}
   try{
    if(!probe())throw Error('Actual source graphics not healthy.');
    const raw=read();if(raw===null&&current.export()!==null){unknown('Observed external clear before lease; reload required.');done(false);announce();return}
    current=create(raw);
   }catch(e){if(!fault)fail('Source, graphics or storage unavailable: '+e.message);else announce();done(false);return}
   writer=true;const hold=new Promise(r=>release=r);done(true);announce();await hold;writer=false;announce();
  })).catch(e=>{waiting=false;fault='Exclusive writer unavailable: '+e.message;stopLease();done(false);announce()});
  return acquired;
 }
 function rendered(){if(closed||fault||!probe())return Promise.resolve(false);healthy=true;generation++;consent=null;announce();return blockedAfterLoss?Promise.resolve(false):acquire()}
 function loss(){
  if(closed||!healthy)return view();
  generation++;healthy=false;blockedAfterLoss=true;
  if(writer){const v=current.lose();if(v.failed&&!fault)fault='Graphics hold could not be durably stored; reload required.'}
  stopLease();announce();return view();
 }
 function retry(){if(closed||fault||!probe()||!healthy||current.view().failed)return Promise.resolve(false);if(waiting||writer)return Promise.resolve(writer);blockedAfterLoss=false;generation++;consent=null;return acquire()}
 function guard(){
  if(!probe()){if(healthy)loss();throw Error('Actual graphics unavailable.')}
  if(!authority()||current.view().failed)throw Error('Inspection only; no exclusive active writer.');
 }
 function dispatch(a){
  try{guard();const v=current.dispatch(a);generation++;consent=null;announce();return {ok:true,view:v}}
  catch(e){if(current.view().failed&&!fault){fault='Persistence unavailable: '+e.message;stopLease()}announce();return {ok:false,error:e.message}}
 }
 function importToken({repairInvalid=false}={}){
  guard();const v=current.view();let observed;
  try{observed=read()}catch(e){announce();throw e}
  if(observed!==current.export()){drift(observed,current.export(),'Consent-time raw drift.');announce();throw Error('Stored bytes changed before consent.')}
  if(!v.rawKnown||v.failed||!v.invalid&&!terminal(v.snapshot))throw Error('Return the same specimen to terminal custody before replacement.');
  if(v.legacyUnsupported||v.oversize)throw Error('Unsupported legacy or oversize raw is forensic-export only; no replacement.');
  if(v.legacy&&legacyExported!==v.raw)throw Error('Export exact legacy raw before explicit terminal replacement.');
  if(v.invalid!==repairInvalid)throw Error('Separate explicit known-invalid repair acknowledgment required.');
  const inner=v.invalid?current.repairToken():null,token=Object.freeze({generation,raw:current.export(),repairInvalid});
  consent={token,inner};return token;
 }
 function tokenValid(token){return !!token&&consent?.token===token&&token.generation===generation&&token.raw===current.export()&&view().canReplace}
 function replace(raw,token,confirmed){
  try{
   guard();if(!tokenValid(token))throw Error('Stale import consent or authority.');
   const inner=consent.inner;consent=null;const observed=read();
   if(observed!==token.raw){drift(observed,token.raw,'Consent-time raw drift.');throw Error('Stale import; observed raw differs.')}
   const v=current.replace(raw,token.raw,confirmed,inner,legacyExported===token.raw);generation++;legacyExported=null;announce();return {ok:true,view:v};
  }catch(e){if(current.view().failed&&!fault){fault='Persistence unavailable: '+e.message;stopLease()}announce();return {ok:false,error:e.message}}
 }
 // Public export is a fresh storage observation, not the cached internal CAS getter.
 function verifyCurrentForExport({rawDownload=false}={}){
  legacyExportObservation=null;
  if(closed||!current.view().rawKnown){announce();return false}
  const expected=current.export();
  try{
   if(read()!==expected){unknown('Stored bytes changed before export; current state unavailable. Reload required.');announce();return false}
  }catch{announce();return false}
  announce();const ok=!closed&&current.view().rawKnown&&current.export()===expected;
  if(ok&&rawDownload&&current.view().legacy)legacyExportObservation={raw:expected,generation};
  return ok;
 }
 // Called only after the exact legacy raw download gesture; not a claim the OS saved it.
 function noteLegacyRawExport(raw){
  const v=current.view();
  const observed=legacyExportObservation;legacyExportObservation=null;
  if(observed?.generation===generation&&observed.raw===raw&&v.legacy&&v.rawKnown&&v.raw===raw){legacyExported=raw;announce();return true}
  return false;
 }
 function cancelConsent(){consent=null}
 function close(){if(closed)return;closed=true;generation++;healthy=false;stopLease();announce()}
 return Object.freeze({view,rendered,loss,retry,observeStorage,dispatch,importToken,tokenValid,cancelConsent,replace,verifyCurrentForExport,noteLegacyRawExport,fail,close,export:()=>current.export()});
}
