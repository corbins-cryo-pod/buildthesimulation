import {fresh,restore,serialized,safeTerminal,step,MAX_RAW} from './state.mjs';
export const STORAGE_KEY='bts.instrument.02-07.spin-virtual.v2';
export function createSessionStore(storage){
 let session=fresh(),raw=null,writer=false,healthy=false,epoch=0,corrupt=false,fault='',readable=false;
 const invalidate=()=>{epoch++};
 const view=()=>Object.freeze({session,raw,writer,healthy,corrupt,fault,epoch,canWrite:writer&&healthy&&!fault&&readable,canRepair:writer&&healthy&&corrupt&&readable});
 function read(){
  readable=false;
  try{raw=storage.getItem(STORAGE_KEY);readable=true;session=raw===null?fresh():restore(raw);corrupt=false;fault='';invalidate();return true}
  catch(e){session=fresh();corrupt=readable&&raw!==null;fault='Saved journal not usable; retained bytes. '+e.message;invalidate();return false}
 }
 function setWriter(v){writer=Boolean(v);invalidate();if(writer)read();return view()}
 function setHealthy(v){healthy=Boolean(v);invalidate();return view()}
 function fail(e){fault=String(e);let previousRawRetained=false;try{previousRawRetained=storage.getItem(STORAGE_KEY)===raw}catch{}invalidate();return {accepted:false,reason:fault,previousRawRetained}}
 function commit(next,allowRepair=false){
  const a=view();if(!(a.canWrite||allowRepair&&a.canRepair))return {accepted:false,reason:'Local writer or graphics context unavailable.'};
  let bytes;
  try{
   if(storage.getItem(STORAGE_KEY)!==raw)return fail('Saved bytes changed outside this session; reload to inspect.');
   bytes=serialized(next);storage.setItem(STORAGE_KEY,bytes);
   if(storage.getItem(STORAGE_KEY)!==bytes)return fail('Save could not be verified; reload to inspect existing bytes.');
  }catch(e){return fail('Persistence failed; prior in-memory state retained. Inspect or reload: '+e.message)}
  raw=bytes;session=next;corrupt=false;fault='';invalidate();return {accepted:true,reason:'Saved indexed state.'};
 }
 function action(command){
  if(!view().canWrite)return {accepted:false,reason:'Station is inspection-only.'};
  const r=step(session,command);if(!r.accepted)return r;
  const result=commit(r.session);return {...result,reason:result.accepted?r.reason:result.reason};
 }
 function capture(){return Object.freeze({epoch,session,raw,canWrite:view().canWrite,canRepair:view().canRepair})}
 function current(snapshot,repair=false){
  const a=view();
  return snapshot.epoch===epoch&&snapshot.session===session&&snapshot.raw===raw&&(repair?snapshot.canRepair&&a.canRepair:snapshot.canWrite&&a.canWrite);
 }
 async function importWithAuthority(snapshot,readText,repair=false){
  try{
   if(!current(snapshot,repair))throw Error('Stale or read-only import.');
   if(!repair&&!safeTerminal(session.state))throw Error('Recover the virtual wafer and clear hold before importing.');
   const text=await readText();
   if(typeof text!=='string'||text.length>MAX_RAW)throw Error('Session exceeds size bound.');
   if(!current(snapshot,repair))throw Error('Authority changed while reading the import.');
   const candidate=restore(text);
   if(candidate.state.phase==='running')throw Error('Active running snapshot requires a recorded pause or hold before importing; no automatic execution.');
   if(!current(snapshot,repair))throw Error('Authority changed while validating the import.');
   return commit(candidate,repair);
  }catch(e){return {accepted:false,reason:e.message}}
 }
 return Object.freeze({view,read,setWriter,setHealthy,action,capture,current,importWithAuthority});
}
