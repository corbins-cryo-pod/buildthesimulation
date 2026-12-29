import {start,dispatch,envelope,restore,restoreLegacy,LEGACY_SCHEMA,hasSafeCapacity} from './engine.mjs';
// The authoritative reducer state is recursively immutable at every host boundary.
function deepFreeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
// Snapshot only own enumerable data properties once; reject accessor/forged compound values.
function safeCommand(action){
  if(!action||Object.getPrototypeOf(action)!==Object.prototype)throw Error('Invalid command');
  const descriptors=Object.getOwnPropertyDescriptors(action), entries=[];
  for(const key of Reflect.ownKeys(descriptors)){
    if(typeof key!=='string'||key==='__proto__')throw Error('Invalid command');
    const d=descriptors[key];
    if(!d.enumerable||!Object.hasOwn(d,'value')||!['string','number'].includes(typeof d.value))throw Error('Invalid command');
    entries.push([key,d.value]);
  }
  return Object.fromEntries(entries);
}
// Keep historical custody key solely to detect and preserve v1 bytes.
export const KEY='bts.instrument.04-05.local-candidate.v1';
export function createSession({storage,locks,onChange=()=>{}}){
  let state=deepFreeze(start()),writer=false,closed=false,release=null,fault='',pending=false,legacyRaw=null;
  function read(){
    try {
      const raw=storage.getItem(KEY);
      if(raw){
        const parsed=JSON.parse(raw);
        if(parsed.schema===LEGACY_SCHEMA){
          legacyRaw=raw;writer=false;
          try{state=deepFreeze(restoreLegacy(parsed));fault='Legacy v1 archive / inspection only; original bytes retained';}
          catch(e){fault='Legacy v1 archive cannot replay in this runtime / inspection only; original bytes retained: '+e.message;}
          return;
        }
        state=deepFreeze(restore(parsed));
      }else state=deepFreeze(start());
    }catch(e){fault='Saved state refused: '+e.message;writer=false;}
  }
  const view=()=>({state,writer,fault,pending});
  const notify=()=>{try{onChange(view());}catch(_observerError){/* host presentation error; state remains authoritative */}};
  function write(next){
    if(!writer||closed||fault)return {ok:false,reason:'Inspection only'};
    try{const immutable=deepFreeze(next);storage.setItem(KEY,JSON.stringify(envelope(immutable)));state=immutable;notify();return {ok:true,state};}
    catch(e){fault='Persistence failed: '+e.message;writer=false;release?.();notify();return {ok:false,reason:fault};}
  }
  function failRecovery(reason){
    fault='Recovery not persisted; inspection only: '+reason;
    writer=false;release?.();notify();return {ok:false,reason:fault,state};
  }
  function interrupt(){
    if(!writer||closed||fault)return {ok:false,reason:'Inspection only; recovery not persisted',state};
    if(!['pumping','exposure','venting'].includes(state.mode))return {ok:true,state};
    const r=dispatch(state,{type:'recover'});
    if(!r.ok)return failRecovery(r.reason);
    const saved=write(r.state);return saved.ok?saved:failRecovery(saved.reason);
  }
  function apply(a){
    if(!writer||closed||fault)return {ok:false,reason:'Inspection only'};
    let command;try{command=safeCommand(a);}catch(e){return {ok:false,reason:e.message,state};}
    if(command.type==='recover'&&Object.keys(command).length===1)return interrupt();
    const r=dispatch(state,command);return r.ok?write(r.state):r;
  }
  function importText(text){
    if(!writer||closed||fault)return {ok:false,reason:'Inspection only'};
    try {
      if(typeof text!=='string'||text.length>2_000_000)throw Error('Export exceeds limit');
      const parsed=JSON.parse(text);
      if(state.revision!==0)throw Error('Existing custody is nonempty; use a fresh isolated profile');
      if(parsed.schema===LEGACY_SCHEMA){
        const legacy=deepFreeze(restoreLegacy(parsed));
        storage.setItem(KEY,text);legacyRaw=text;state=legacy;writer=false;
        fault='Legacy v1 archive / inspection only; original bytes retained';release?.();notify();
        return {ok:true,state,legacy:true};
      }
      const next=restore(parsed);
      if(!hasSafeCapacity(next))throw Error('Import refused: insufficient journal space for controlled recovery; existing custody unchanged');
      if(['pumping','exposure','venting'].includes(next.mode)){
        const recovered=dispatch(next,{type:'recover'});
        if(!recovered.ok)throw Error('Import refused: recovery cannot persist: '+recovered.reason);
        return write(recovered.state);
      }
      return write(next);
    }catch(e){return {ok:false,reason:e.message};}
  }
  read();
  if(!locks?.request){fault=fault||'Lock API unavailable; inspection only';notify();}
  else{
    pending=true;
    locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
      pending=false;
      if(!lock||closed){fault=fault||'Another tab owns custody';notify();return;}
      read();if(fault){notify();return;}
      writer=true;const wait=new Promise(resolve=>{release=resolve;});
      if(!hasSafeCapacity(state))failRecovery('Insufficient journal space for controlled recovery; raw custody preserved');
      else if(['pumping','exposure','venting'].includes(state.mode))interrupt();
      else notify();
      await wait;writer=false;notify();
    }).catch(e=>{pending=false;writer=false;fault=e.message;notify();});
  }
  return {view,apply,interrupt,importText,exportText:()=>legacyRaw??JSON.stringify(envelope(state),null,2),
    close(){closed=true;writer=false;release?.();notify();}};
}
