import {fresh,restore,serialized,step,safeTerminal,MAX_RAW} from './state.mjs';
export const STORAGE_KEY='bts.instrument.02-01.cold-alignment.v1';
export function createSessionStore(storage){
 let session=fresh(),raw=null,writer=false,healthy=false,epoch=0,corrupt=false,fault='',readable=false;
 const invalidate=()=>{epoch++};
 const view=()=>Object.freeze({session,raw,writer,healthy,corrupt,fault,epoch,canWrite:writer&&healthy&&!fault&&readable,canRepair:writer&&healthy&&corrupt&&readable});
 function read(){readable=false;try{raw=storage.getItem(STORAGE_KEY);readable=true;session=raw===null?fresh():restore(raw);corrupt=false;fault='';invalidate();return true}catch(e){session=fresh();corrupt=readable&&raw!==null;fault='Saved journal not usable; retained bytes. '+e.message;invalidate();return false}}
 function setWriter(v){writer=Boolean(v);invalidate();if(writer)read();return view()}
 function setHealthy(v){healthy=Boolean(v);invalidate();return view()}
 function fail(e){fault=String(e);let previousRawRetained=false;try{previousRawRetained=storage.getItem(STORAGE_KEY)===raw}catch{}invalidate();return {accepted:false,reason:fault,previousRawRetained}}
 function commit(next,repair=false){const a=view();if(!(a.canWrite||repair&&a.canRepair))return {accepted:false,reason:'Local writer or graphics context unavailable.'};let bytes;try{if(storage.getItem(STORAGE_KEY)!==raw)return fail('Saved bytes changed outside this session; inspect on reload.');bytes=serialized(next);storage.setItem(STORAGE_KEY,bytes);if(storage.getItem(STORAGE_KEY)!==bytes)return fail('Save could not be verified; reload to inspect existing bytes.')}catch(e){return fail('Persistence failed; prior in-memory state retained. Inspect saved bytes: '+e.message)}raw=bytes;session=next;corrupt=false;fault='';invalidate();return {accepted:true,reason:'Saved.'}}
 function action(c){if(!view().canWrite)return {accepted:false,reason:'Station is inspection-only.'};const r=step(session,c);if(!r.accepted)return r;const result=commit(r.session);return {...result,reason:result.accepted?r.reason:result.reason}}
 function capture(){const a=view();return Object.freeze({epoch,session,raw,canWrite:a.canWrite,canRepair:a.canRepair})}
 function current(token,repair=false){const a=view();return token.epoch===epoch&&token.session===session&&token.raw===raw&&(repair?token.canRepair&&a.canRepair:token.canWrite&&a.canWrite)}
 async function importJournal(token,readText,repair=false){try{if(!current(token,repair)||!repair&&!safeTerminal(session.state))throw Error('Recover both bodies and establish current writer authority before importing.');const text=await readText();if(!current(token,repair))throw Error('Authority changed while reading import.');if(typeof text!=='string'||text.length>MAX_RAW)throw Error('Journal size bound exceeded.');const candidate=restore(text);if(!current(token,repair))throw Error('Authority changed while validating import.');return commit(candidate,repair)}catch(e){return {accepted:false,reason:e.message}}}
 return Object.freeze({view,read,setWriter,setHealthy,action,capture,current,importJournal});
}
