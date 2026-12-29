import {newSession,step,restore,serialized,reading,displayMenu,SAMPLE,LIMIT,opticalReceipt,importWithAuthority} from '../11-05/current/state.mjs';
import {holdLease,writeExact} from './authority.mjs';
export const METER_KEY='bts.instrument.11-05.optical.v1';
export function createMeterController({storage,locks,contextAvailable=()=>true,onChange=()=>{},onStatus=()=>{}}){
 let session=newSession(),raw=null,healthy=false,closed=false,storageFault=false,fault='',token={},lastAction=null;
 let lease;
 const view=()=>Object.freeze({session,raw,healthy,writer:lease.owned(),leaseActive:lease.owned(),closed,fault,storageFault,lastAction});
 const status=(msg,ok=true)=>onStatus(msg,ok);
 function notify(){onChange(view())}
 function invalidate(){token={}}
 function guard(){return lease.owned()&&healthy&&!closed&&!fault?token:null}
 function loss(){if(!healthy)return;healthy=false;invalidate();status('Graphics context lost. Input locked; saved session retained.',false);notify()}
 function check(){if(healthy&&!contextAvailable())loss();return guard()}
 function recover(){
  try{raw=storage.getItem(METER_KEY);session=raw===null?newSession():restore(raw);if(storageFault)fault='';storageFault=false;invalidate();notify();return true}
  catch(e){storageFault=typeof raw==='string';fault='Saved bytes were retained, but replay failed: '+e.message;invalidate();status(fault,false);notify();return false}
 }
 function fail(reason){healthy=false;fault=reason;invalidate();status(reason,false);notify()}
 function setHealthy(){if(closed||(fault&&!storageFault))return false;if(!contextAvailable())return false;healthy=true;invalidate();notify();return true}
 function commit(next,expected=check()){
  if(!expected||check()!==expected){status('Input locked in this session.',false);return false}
  let encoded;
  try{encoded=serialized(next);writeExact(storage,METER_KEY,raw,encoded,()=>check()===expected)}
  catch(e){fault='Persistence unavailable. '+e.message;invalidate();status('Save not verified; previous in-memory session retained. Inspect stored raw. '+e.message,false);notify();return false}
  raw=encoded;session=next;invalidate();notify();return true
 }
 function act(type,payload={},expected=check()){
  if(!expected||check()!==expected){status('Station is read-only or input stale.',false);return false}
  const result=step(session,{type,...payload});
  if(!result.committed){status(result.reason,false);return false}
  if(!commit(result.session,expected))return false;
  lastAction={type,accepted:result.accepted};status(fault?'Saved event; '+fault:result.accepted?'Accepted: '+type:result.reason,result.accepted&&!fault);notify();return result.accepted
 }
 function repair(confirm){
  if(!(confirm&&lease.owned()&&healthy&&storageFault&&raw!==null&&!closed&&contextAvailable())){status('Explicit replacement and exclusive writer required.',false);return false}
  const next=newSession(),encoded=serialized(next);
  try{writeExact(storage,METER_KEY,raw,encoded,()=>lease.owned()&&healthy&&!closed&&contextAvailable());raw=encoded;session=next;storageFault=false;fault='';invalidate();notify();status('Corrupt session deliberately replaced. Keep the raw export if recovery is needed.');return true}
  catch(e){fault='Persistence unavailable. '+e.message;invalidate();notify();status('Recovery not verified; previous in-memory state retained. Inspect stored raw. '+e.message,false);return false}
 }
 function onStorage(e){if(e.key!==METER_KEY||closed)return;invalidate();if(!lease.owned())recover();else{fault='Unexpected external storage modification. Reload to inspect.';status(fault,false);notify()}}
 lease=holdLease({locks,key:METER_KEY,onAcquire:()=>{if(!closed){invalidate();recover()}},onRelease:()=>{invalidate();notify()},onError:e=>{fault=e.message;invalidate();notify()}});
 const start=()=>{recover();return lease.start()};
 const close=()=>{if(closed)return;closed=true;healthy=false;invalidate();lease.close();notify()};
 function current(expected){try{return !!expected&&check()===expected&&storage.getItem(METER_KEY)===raw}catch{return false}}
 const importReceipt=async file=>{const expected=check();if(!expected)throw Error('No current receipt-import authority.');if(file.size>LIMIT.maxText)throw Error('Receipt too large.');const content=await file.text();if(!current(expected))throw Error('Session changed during file read; receipt not applied.');const receipt=opticalReceipt(content);if(!current(expected))throw Error('Session changed; receipt not applied.');return act('input',{receipt},expected)};
 const importJournal=async(file,confirmed=()=>false)=>{if(!confirmed())throw Error('Check the explicit replacement box before choosing a session.');if(file.size>LIMIT.maxText)throw Error('Session file too large.');return importWithAuthority(file,()=>confirmed()?check():null,next=>commit(next))};
 return Object.freeze({key:METER_KEY,view,start,close,settled:lease.settled,guard:check,current,invalidate,loss,setHealthy,fail,act,commit,repair,onStorage,importReceipt,importJournal,
 export:()=>serialized(session),raw:()=>raw,reading:()=>reading(session.state),menu:()=>displayMenu(session.state)});
}
