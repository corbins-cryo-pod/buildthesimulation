import {KEY,session,terminal} from './state.mjs';
/** Shared source authority for standalone and future actual native hosts.
 * The host provides actual render health; never creates a second lock or journal.
 */
export function createController({storage,locks,probe=()=>false,notify=()=>{}}){
 let healthy=false,writer=false,waiting=false,closed=false,fault=null,blockedAfterLoss=false,generation=0,release=null,current,consent=null;
 const authority=()=>writer&&healthy&&!closed&&!fault;
 const holdAuthority=()=>writer&&!closed&&!fault;
 const announce=()=>notify(view());
 function create(raw,rawKnown=true){
  return session({raw,rawKnown,authority,holdAuthority,write:(next,expected)=>{
   if(!holdAuthority()||read()!==expected)throw Error('Stored bytes changed or exclusive authority lost.');
   storage.setItem(KEY,next);if(read()!==next)throw Error('Exact persisted bytes not confirmed.');
  }});
 }
 function stopLease(){
  writer=false;consent=null;const r=release;release=null;r?.();
 }
 function unknown(e){
  generation++;healthy=false;fault='Storage read unavailable: '+e.message;
  // Preserve last observed code units for forensic export only. No fabricated current snapshot.
  current=create(current?.export()??null,false);stopLease();
 }
 function read(){try{return storage.getItem(KEY)}catch(e){unknown(e);throw e}}
 try{current=create(read())}catch{/* unknown() already retains no fictitious initial state */}
 function view(){
  const s=current.view();
  return Object.freeze({session:s,writer:authority(),lease:writer,healthy,waiting,closed,fault,blockedAfterLoss,generation,
   canReplace:authority()&&s.rawKnown&&!s.failed&&(s.invalid||terminal(s.snapshot)),
   key:KEY,locksSupported:typeof locks?.request==='function'});
 }
 function refresh(){
  if(closed||fault)return view();
  try{
   const raw=read();
   if(raw!==current.export()){
    if(writer){generation++;fault='Stored bytes changed while writer active; reload required.';stopLease()}
    current=create(raw);
   }
  }catch{/* exact last observed raw only; unknown() released authority */}
  announce();return view();
 }
 function fail(reason){generation++;healthy=false;fault=String(reason);stopLease();announce();return view()}
 function acquire(){
  if(closed||fault||waiting||writer||!healthy||blockedAfterLoss)return Promise.resolve(false);
  if(typeof locks?.request!=='function'){announce();return Promise.resolve(false)}
  const epoch=generation;waiting=true;announce();
  let resolved=false,markDone;const acquired=new Promise(r=>markDone=r);
  const done=v=>{if(!resolved){resolved=true;markDone(v)}};
  Promise.resolve().then(()=>locks.request(KEY,{ifAvailable:true},async lock=>{
   waiting=false;
   if(!lock||epoch!==generation||closed||!healthy||blockedAfterLoss||fault){done(false);announce();return}
   try{if(!probe())throw Error('Actual graphics not healthy.');current=create(read())}
   catch(e){if(!fault)fail('Source/graphics/storage unavailable: '+e.message);else announce();done(false);return}
   writer=true;const hold=new Promise(r=>release=r);done(true);announce();
   await hold;writer=false;announce();
  })).catch(e=>{waiting=false;fault='Exclusive writer unavailable: '+e.message;stopLease();done(false);announce()});
  return acquired;
 }
 function rendered(){
  if(closed||fault||!probe())return Promise.resolve(false);
  healthy=true;generation++;consent=null;announce();
  return blockedAfterLoss?Promise.resolve(false):acquire();
 }
 function loss(){
  if(closed||!healthy)return view();
  generation++;healthy=false;blockedAfterLoss=true;
  // Genuine graphics loss preserves custody. It records the safe optical hold if allowed;
  // a previously held state or a depleted terminal journal needs no new state transition.
  if(writer){const v=current.lose();if(v.failed&&!fault)fault='Graphics loss hold could not be durably stored; reload required.';}
  stopLease();announce();return view();
 }
 function retry(){
  if(closed||fault||!probe()||!healthy||current.view().failed)return Promise.resolve(false);
  if(waiting||writer)return Promise.resolve(writer);
  blockedAfterLoss=false;generation++;consent=null;return acquire();
 }
 function guard(){
  if(!probe()){if(healthy)loss();throw Error('Actual graphics unavailable.')}
  if(!authority()||current.view().failed)throw Error('Inspection only; no exclusive active writer.');
 }
 function dispatch(action){
  try{
   guard();const v=current.dispatch(action);generation++;consent=null;announce();return {ok:true,view:v};
  }catch(e){
   if(current.view().failed){fault='Persistence unavailable: '+e.message;stopLease()}
   announce();return {ok:false,error:e.message};
  }
 }
 function importToken({repairInvalid=false}={}){
  guard();const v=current.view();
  let actual;try{actual=read()}catch(e){announce();throw e}
  if(actual!==current.export()){generation++;fault='Stored bytes changed; reload required.';stopLease();announce();throw Error(fault)}
  // Consent may be minted only for terminal custody or a separately acknowledged invalid raw repair.
  if(!v.rawKnown||v.failed||(!v.invalid&&!terminal(v.snapshot)))throw Error('Return the same specimen to terminal custody before replacement.');
  if(v.invalid!==repairInvalid)throw Error('Explicit invalid-raw repair acknowledgment required.');
  const inner=v.invalid?current.repairToken():null;
  const token=Object.freeze({generation,raw:current.export(),repairInvalid});
  consent={token,inner};return token;
 }
 function tokenValid(token){
  return !!token&&consent?.token===token&&token.generation===generation&&token.raw===current.export()&&view().canReplace;
 }
 function replace(raw,token,confirmed){
  try{
   guard();if(!tokenValid(token))throw Error('Stale import; original session changed or consent absent.');
   const inner=consent.inner;consent=null;
   if(read()!==token.raw){generation++;fault='Stored bytes changed; reload required.';stopLease();throw Error('Stale import; original session changed.')}
   const v=current.replace(raw,token.raw,confirmed,inner);generation++;announce();return {ok:true,view:v};
  }catch(e){
   if(current.view().failed){fault='Persistence unavailable: '+e.message;stopLease()}
   announce();return {ok:false,error:e.message};
  }
 }
 function cancelConsent(){consent=null}
 function close(){if(closed)return;closed=true;generation++;healthy=false;stopLease();announce()}
 return Object.freeze({view,rendered,loss,retry,refresh,dispatch,importToken,tokenValid,cancelConsent,replace,fail,close,export:()=>current.export()});
}
