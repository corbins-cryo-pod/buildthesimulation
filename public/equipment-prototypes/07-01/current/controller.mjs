import {KEY} from './identity.mjs';
import {terminal} from './state.mjs';
export function localStorageEvent(event,area){return !!event?.isTrusted&&!!area&&event.storageArea===area}
/** One cooperative same-origin Web Lock, with actual raw observation before write and export. */
export function createController({model,storage,locks,probe=()=>false,notify=()=>{}}){
 let healthy=false,writer=false,waiting=false,closed=false,fault=null,blockedAfterLoss=false,everOwned=false,generation=0,release=null,current,consent=null;
 const authority=()=>writer&&healthy&&!closed&&!fault,holdAuthority=()=>writer&&!closed&&!fault;
 const announce=()=>notify(view());
 function stop(){writer=false;consent=null;const r=release;release=null;r?.()}
 function unknown(reason){generation++;healthy=false;fault=String(reason);current=make(null,false);stop()}
 function read(){try{return storage.getItem(KEY)}catch(e){unknown('Storage read unavailable; reload required. '+e.message);throw e}}
 function make(raw,rawKnown=true){return model.session({raw,rawKnown,authority,holdAuthority,write:(next,expected)=>{
  if(!holdAuthority())throw Error('Exclusive hold authority lost.');
  if(read()!==expected){unknown('Exact raw changed before write; current unknown. Reload.');throw Error('Raw drift before write.')}
  try{storage.setItem(KEY,next)}catch(e){if(read()!==expected)unknown('Write fault left unconfirmed storage; current unknown. Reload.');throw e}
  if(read()!==next){unknown('Exact persisted bytes not confirmed; reload.');throw Error('Persistence cannot be confirmed.')}
 }})}
 try{current=make(read())}catch{/* unknown created by read */}
 function view(){const s=current.view();return Object.freeze({session:s,writer:authority(),lease:writer,healthy,waiting,closed,fault,blockedAfterLoss,generation,key:KEY,canReplace:authority()&&s.rawKnown&&!s.failed&&!s.oversize&&(s.invalid||terminal(s.snapshot)),locksSupported:typeof locks?.request==='function'})}
 function fail(reason){generation++;healthy=false;fault=String(reason);stop();announce();return view()}
 function storageUnavailable(reason='Storage area unavailable; current state unknown. Reload.'){if(!closed){unknown(reason);announce()}return view()}
 function observeStorage({key=KEY,newValue=undefined}={}){
  if(closed||key!==KEY&&key!==null)return view();
  if(key===null||newValue===null){unknown('External storage clear; current state unknown. Reload.');announce();return view()}
  // A trusted captured own-area event is evidence of a transition even if a
  // second peer change restores the previous bytes before this task rereads.
  if(typeof newValue==='string'&&newValue!==current.export()&&(fault||everOwned||blockedAfterLoss)){unknown('Observed external storage transition; current state unknown. Reload.');announce();return view()}
  try{const v=read();if(v!==current.export()){if(fault||everOwned||blockedAfterLoss||v===null)unknown('External storage changed; current state unknown. Reload.');else{generation++;consent=null;current=make(v)}}}catch{/* read() revoked */}
  announce();return view();
 }
 function confirmCurrent(reason){
  if(!current.view().rawKnown)return false;
  try{if(read()===current.export())return true;unknown(reason)}catch{/* read() revoked */}
  announce();return false;
 }
 function acquire(){
  if(closed||fault||writer||waiting||!healthy||blockedAfterLoss)return Promise.resolve(false);
  if(typeof locks?.request!=='function'){announce();return Promise.resolve(false)}
  const epoch=generation;waiting=true;announce();let finish,resolved=false;const result=new Promise(r=>finish=r),done=v=>{if(!resolved){resolved=true;finish(v)}};
  Promise.resolve().then(()=>locks.request(KEY,{ifAvailable:true},async lock=>{
   waiting=false;
   if(!lock||epoch!==generation||closed||!healthy||fault||blockedAfterLoss){done(false);announce();return}
   try{if(!probe())throw Error('Actual graphics unavailable.');if(!confirmCurrent('Exact raw changed before lease; current unknown. Reload.')){done(false);return}}
   catch(e){if(!fault)fail('Source, graphics or storage unavailable: '+e.message);else announce();done(false);return}
   writer=true;everOwned=true;const held=new Promise(r=>release=r);announce();done(authority());await held;writer=false;announce();
  })).catch(e=>{waiting=false;fail('Exclusive writer unavailable: '+e.message);done(false)});
  return result;
 }
 function rendered(){if(closed||fault||!probe()||!confirmCurrent('Exact raw changed before graphics redraw; current unknown. Reload.'))return Promise.resolve(false);healthy=true;generation++;consent=null;announce();return blockedAfterLoss?Promise.resolve(false):acquire()}
 function loss(){if(closed||!healthy||probe())return view();generation++;healthy=false;blockedAfterLoss=true;if(writer){const v=current.lose();if(v.failed&&!fault)fault='Graphics hold could not be stored; reload required.'}stop();announce();return view()}
 function retry(){if(closed||fault||!healthy||!probe()||current.view().failed||!confirmCurrent('Exact raw changed before writer retry; current unknown. Reload.'))return Promise.resolve(false);if(waiting||writer)return Promise.resolve(writer);blockedAfterLoss=false;generation++;consent=null;return acquire()}
 function guard(){if(!probe()){if(healthy)loss();throw Error('Actual graphics unavailable.')}if(!authority()||current.view().failed)throw Error('Inspection only; no active exclusive writer.')}
 function dispatch(a){try{guard();const v=current.dispatch(a);generation++;consent=null;announce();return {ok:true,view:v}}catch(e){if(current.view().failed&&!fault)fail('Persistence unavailable: '+e.message);else announce();return {ok:false,error:e.message}}}
 function importToken({repairInvalid=false}={}){
  guard();const v=current.view();let observed;
  try{observed=read()}catch(e){announce();throw e}
  if(observed!==current.export()){unknown('Raw changed before consent; reload.');announce();throw Error('Raw changed before consent.')}
  if(!v.rawKnown||v.failed||v.oversize||(!v.invalid&&!terminal(v.snapshot)))throw Error('Return terminal pose before replacement; oversize is forensic-only.');
  if(v.invalid!==repairInvalid)throw Error('Separate known-invalid repair acknowledgment required.');
  const token=Object.freeze({generation,raw:current.export(),repairInvalid}),inner=v.invalid?current.repairToken():null;consent={token,inner};return token;
 }
 function tokenValid(token){return !!token&&consent?.token===token&&token.generation===generation&&token.raw===current.export()&&view().canReplace}
 function replace(text,token,confirmed){
  try{guard();if(!tokenValid(token))throw Error('Stale consent, state, or authority.');const inner=consent.inner;consent=null;
   if(read()!==token.raw){unknown('Raw changed after consent; reload.');throw Error('Raw changed after consent.')}
   const v=current.replace(text,token.raw,confirmed,inner);generation++;announce();return {ok:true,view:v};
  }catch(e){if(current.view().failed&&!fault)fail('Persistence unavailable: '+e.message);else announce();return {ok:false,error:e.message}}
 }
 function verifyCurrentForExport(){if(closed||!current.view().rawKnown){announce();return false}const expected=current.export();try{if(read()!==expected){unknown('Raw changed before export; current unknown. Reload.');announce();return false}}catch{announce();return false}announce();return !closed&&current.view().rawKnown&&current.export()===expected}
 // A passive redraw/getter is not evidence of live stored authority. Confirm
 // current bytes without a recursive notification on exact match.
 function verifyCurrentForProjection(){if(closed||!current.view().rawKnown)return false;const expected=current.export();try{if(read()===expected)return true;unknown('Raw changed before projection; current state unknown. Reload.')}catch{/* read revoked */}announce();return false}
 function cancelConsent(){consent=null}
 function close(){if(closed)return;closed=true;generation++;healthy=false;current=make(null,false);stop();announce()}
 return Object.freeze({view,rendered,loss,retry,observeStorage,storageUnavailable,dispatch,importToken,tokenValid,replace,verifyCurrentForExport,verifyCurrentForProjection,cancelConsent,close,fail,export:()=>current.export()});
}
export function forensicUTF16LE(raw){if(typeof raw!=='string')throw Error('Known raw string required.');const bytes=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){const c=raw.charCodeAt(i);bytes[i*2]=c&255;bytes[i*2+1]=c>>>8}return bytes}
