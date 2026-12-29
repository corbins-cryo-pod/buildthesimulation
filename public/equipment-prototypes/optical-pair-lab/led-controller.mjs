import {KEY,session,base,serialize,parse,LIMIT} from '../11-07/current/state.mjs';
import {holdLease,writeExact} from './authority.mjs';
export const LED_KEY=KEY;
export function createLedController({storage,locks,contextAvailable=()=>true,onChange=()=>{},onStatus=()=>{}}){
 let engine,lease,ready=false,lost=false,failed=false,closed=false,holding=false,token={},lastAction=null;
 const authority=()=>lease.owned()&&ready&&!failed&&!closed&&(!lost||holding);
 const read=()=>storage.getItem(KEY);
 const view=()=>Object.freeze({engine:engine?.view()??{snapshot:base(),events:[],raw:null,readOnly:true},lease:lease.owned(),ready,lost,failed,closed,lastAction});
 const status=(msg,error=false)=>onStatus(msg,error);
 function notify(){onChange(view())}
 function invalidate(){token={}}
 function make(raw){return session({raw,write:text=>{try{writeExact(storage,KEY,engine.view().raw,text,authority)}catch(e){failed=true;invalidate();throw e}},authority})}
 function recover(){
  try{engine=make(read());invalidate();notify();return true}
  catch(e){failed=true;engine=session({raw:null,write:()=>{throw Error('Storage unavailable.')}});invalidate();status('Storage unavailable.',true);notify();return false}
 }
 function guard(){if(ready&&!lost&&!contextAvailable())loss();return authority()&&!lost&&!engine?.view().readOnly?token:null}
 function requireGuard(expected=guard()){if(!expected||expected!==guard())throw Error('No active safe write authority. Inspect/export only.');return expected}
 function dispatch(a,v=null,expected=guard()){
  try{requireGuard(expected);engine.dispatch(a,v);lastAction={action:a};invalidate();status('Recorded '+a+'.');notify();return true}
  catch(e){status(e.message,true);notify();return false}
 }
 function loss(){
  if(lost||closed)return;
  const mayHold=authority()&&!engine?.view().readOnly;lost=true;invalidate();
  if(mayHold){holding=true;try{engine.lose()}finally{holding=false}}
  status(engine?.view().snapshot.hold&&mayHold&&!engine.view().readOnly&&!failed?'Graphics context lost. Durable hold recorded.':'Graphics context lost. Hold not persisted or verified; inspection only.',true);notify()
 }
 function setHealthy(){if(closed||failed&&!lost)return false;if(!contextAvailable())return false;ready=true;lost=false;invalidate();notify();return !failed}
 function restoreGraphics(){
  if(closed)return false;lost=false;invalidate();
  const locked=failed||engine?.view().readOnly;
  status(locked?'Graphics restored; no durable hold recorded. Inspection only.':'Graphics restored. Recover persisted hold before continuing.',!!locked);notify();return !locked
 }
 function fail(reason){failed=true;invalidate();status(reason,true);notify()}
 function current(expected){try{return !!expected&&guard()===expected&&read()===engine?.view().raw}catch{return false}}
 function importText(text,expected=guard(),raw=engine.view().raw){
  requireGuard(expected);engine.import(text,raw);invalidate();status('Session replayed and saved.');notify();return true
 }
 const importJournal=async(file,confirmed=()=>false)=>{const t=requireGuard();if(!confirmed())throw Error('Confirm replacement first.');if(file.size>LIMIT.text)throw Error('Session too large.');const raw=engine.view().raw,text=await file.text();requireGuard(t);if(!confirmed()||!current(t))throw Error('Stale import cancelled.');return importText(text,t,raw)};
 function blank(confirm){try{if(!confirm)throw Error('Confirm replacement first.');importText(serialize([]));status('Blank session saved.');return true}catch(e){status(e.message,true);notify();return false}}
 function onStorage(e){if(e.key!==KEY||closed)return;invalidate();if(!lease.owned())recover();else{failed=true;status('Unexpected external storage modification. Inspection only.',true);notify()}}
 lease=holdLease({locks,key:KEY,onAcquire:()=>{if(!closed)recover()},onRelease:()=>{invalidate();notify()},onError:e=>{failed=true;invalidate();status(e.message,true);notify()}});
 const start=()=>{recover();return lease.start()},close=()=>{if(closed)return;closed=true;ready=false;invalidate();lease.close();notify()};
 return Object.freeze({key:KEY,view,start,close,settled:lease.settled,guard,current,dispatch,loss,setHealthy,restoreGraphics,fail,invalidate,onStorage,importJournal,blank,
 export:()=>engine?.export()??serialize([]),raw:()=>engine?.view().raw??null});
}
