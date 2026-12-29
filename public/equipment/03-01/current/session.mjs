import {PINS,STORE,empty,terminal} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function verified(response,hash,label){if(!response.ok)throw Error(label+' fetch failed.');const b=await response.arrayBuffer();if(await sha(b)!==hash)throw Error(label+' integrity mismatch.');return b}
export async function loadSolver(response){
 const bytes=await verified(response,PINS.solverSha256,'Original solver');
 // Exact checked bytes are the executable module. Never fetch/import that URL a second time.
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
 try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
// Establish both task chains before the microtask queue runs, and attach both
// rejection handlers in the same synchronous call. A fast integrity rejection
// must not wait on the other network response before the aggregate owns it.
export function loadPinnedSources(fetcher=fetch){
 const model=Promise.resolve().then(()=>fetcher('../bjd-1800-witness.glb',{cache:'no-store'})).then(response=>verified(response,PINS.modelSha256,'Original model'));
 const solver=Promise.resolve().then(()=>fetcher('../solver.mjs',{cache:'no-store'})).then(loadSolver);
 return Promise.all([model,solver])
}
export class StorageReadDenied extends Error{
 constructor(cause){super('Persistent storage unreadable: '+(cause?.message??String(cause)),{cause});this.name='StorageReadDenied'}
}
export function store(engine,storage){
 let raw;try{raw=storage.getItem(STORE)}catch(error){throw new StorageReadDenied(error)}
 let journal=raw===null?empty():engine.parse(raw);
 let lost=false,denied=false;
 function current(){if(lost)throw Error('Storage authority lost.');let live;try{live=storage.getItem(STORE)}catch(error){lost=true;denied=true;throw new StorageReadDenied(error)}if(live!==raw){lost=true;throw Error('Stored journal changed; reload for inspection.')}return journal}
 function commit(newJournal){current();const next=engine.serialize(newJournal);if(next===raw)return journal;
   // A failed setItem leaves the previous canonical raw untouched. A readback mismatch revokes authority.
   try{storage.setItem(STORE,next)}catch(e){try{if(storage.getItem(STORE)!==raw)lost=true}catch{lost=true;denied=true}throw e}
   let actual;try{actual=storage.getItem(STORE)}catch(error){lost=true;denied=true;throw new StorageReadDenied(error)}if(actual!==next){lost=true;throw Error('Storage readback mismatch; reload for inspection.')}
   raw=next;journal=newJournal;return journal;
 }
 return Object.freeze({current,append:c=>commit(engine.append(current(),c)),replace:r=>commit(engine.parse(r)),raw:()=>raw,lost:()=>lost,readDenied:()=>denied});
}
// The caller's authority snapshot has object-identity lease/session tokens and a
// monotonically increasing epoch. Capture before asynchronous file access.
export function captureReplacement(read){
 const x=read();if(!x.allowed||!x.lease||!x.session||!terminal(x.state))throw Error('Replacement requires exclusive, terminal parked/closed custody.');
 x.session.current();
 return Object.freeze({lease:x.lease,session:x.session,epoch:x.epoch,raw:x.session.raw()})
}
export function validateReplacement(read,token){
 const x=read();if(!token||!x.allowed||x.lease!==token.lease||x.session!==token.session||x.epoch!==token.epoch||!terminal(x.state))throw Error('Replacement authority or custody changed; choose the file again.');
 x.session.current();if(x.session.raw()!==token.raw)throw Error('Replacement journal changed; choose the file again.');return x.session
}
// Repair is distinct from an operational session, available only under a
// caller-owned exclusive lease with exact corrupt raw preserved for export.
export function corruptStore(engine,storage,raw){
 if(typeof raw!=='string')throw Error('No corrupt raw journal is available.');
 let invalid=false;try{engine.parse(raw)}catch{invalid=true}if(!invalid)throw Error('Journal is valid; repair not permitted.');
 let lost=false,denied=false;
 function current(){if(lost)throw Error('Repair authority lost.');let live;try{live=storage.getItem(STORE)}catch(error){lost=true;denied=true;throw new StorageReadDenied(error)}if(live!==raw){lost=true;throw Error('Corrupt raw changed; reload to inspect.')}return raw}
 current();
 function repair(){current();const replacement=engine.serialize(empty());
  try{storage.setItem(STORE,replacement)}catch(error){try{current()}catch{lost=true}throw error}
  let actual;try{actual=storage.getItem(STORE)}catch(error){lost=true;denied=true;throw new StorageReadDenied(error)}
  if(actual!==replacement){lost=true;throw Error('Repair readback mismatch; reload for inspection.')}
  lost=true;try{return store(engine,storage)}catch(error){if(error instanceof StorageReadDenied)denied=true;throw error}
 }
 return Object.freeze({current,raw:()=>raw,repair,lost:()=>lost,readDenied:()=>denied})
}
export async function acquire(locker=navigator.locks){
 if(!locker?.request)return null;let release,wake;const done=new Promise(r=>release=r),signal=new Promise(r=>wake=r);
 try{
  const pending=locker.request(STORE,{mode:'exclusive',ifAvailable:true},lock=>{wake(lock?{release}:null);return lock?done:undefined});
  pending.catch(()=>wake(null));return await signal;
 }catch{return null}
}
// Unverified/corrupt raw is an exact JavaScript UTF-16 code-unit sequence.
// Blob([rawString]) replaces isolated surrogates; retain the original bytes.
export function forensicBytes(raw){
 if(typeof raw!=='string')throw Error('No retained raw code units are available.');
 const b=new Uint8Array(raw.length*2),v=new DataView(b.buffer);
 for(let i=0;i<raw.length;i++)v.setUint16(i*2,raw.charCodeAt(i),true);
 return b
}
export function downloadForensic(raw){download(forensicBytes(raw),'03-01-retained-raw.utf16le.bin','application/octet-stream')}
export function download(raw,name='03-01-cold-witness.json',type='application/json'){
 const u=URL.createObjectURL(new Blob([raw],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
