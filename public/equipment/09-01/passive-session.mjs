// Virtual inert electronic fixture only; no real instrument, specimen, calibration or process.
export const KEY='bts.equipment.09-01.passive-custody.v1';
export const SCHEMA='bts.gamry600plus.passive-custody.v1';
export const FIXTURE='INERT-RC-BOARD-VIRTUAL';
export const MODEL_SHA='d8dde456b0a8b3f6009335a25892adcbc4b24c90388ec1152123b8c2f5982d9f';
export const SOLVER_SHA='ed76c8a65a344a32e92e3a49b04de1a6de43b1f85635ccf810ebdcb725174779';
export const LIMIT=128,MAX_BYTES=65536;
export const CONTACTS=Object.freeze(['WE','WS','RE','CE']);
export const PROFILES=Object.freeze(['parallel','capacitor','overload']);
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function throwIf(c,msg){if(c)throw Error(msg)}
const flags=v=>Object.fromEntries(CONTACTS.map(k=>[k,v]));
const initial=()=>({fixture:FIXTURE,power:true,cable:true,leads:flags(true),profile:'parallel',acquisitions:0,capture:null,last:'ready',revision:0});
function checkState(s){
 throwIf(!exact(s,['fixture','power','cable','leads','profile','acquisitions','capture','last','revision'])||s.fixture!==FIXTURE,'Invalid inert fixture state');
 throwIf(typeof s.power!=='boolean'||typeof s.cable!=='boolean'||!exact(s.leads,CONTACTS)||CONTACTS.some(k=>typeof s.leads[k]!=='boolean')||!PROFILES.includes(s.profile),'Invalid virtual selection or connectivity');
 throwIf(!Number.isSafeInteger(s.revision)||s.revision<0||s.revision>LIMIT||!Number.isSafeInteger(s.acquisitions)||s.acquisitions<0||s.acquisitions>s.revision||typeof s.last!=='string','Invalid virtual revision');
 const open=CONTACTS.filter(k=>!s.leads[k]);const allowed=['ready','acquired','blocked-power','blocked-connector','parked',...(open.length?['blocked-open:'+open.join(',')]:[])];
 throwIf(!allowed.includes(s.last)||((s.capture!==null)!==(s.last==='acquired'))||s.last==='parked'&&(s.power||s.cable||open.length!==CONTACTS.length)||s.last==='blocked-power'&&s.power||s.last==='blocked-connector'&&(!s.power||s.cable)||s.last.startsWith('blocked-open:')&&(!s.power||!s.cable||!open.length),'Invalid virtual receipt status');
 if(s.capture!==null)throwIf(!exact(s.capture,['profile','inputRevision','resultRevision'])||s.capture.profile!==s.profile||s.capture.resultRevision!==s.acquisitions||s.capture.inputRevision!==s.acquisitions-1||s.acquisitions<1||!s.power||!s.cable||CONTACTS.some(k=>!s.leads[k]),'Invalid acquisition receipt');
 return s;
}
export function reduce(state,event){
 checkState(state);throwIf(!exact(event,['action','value']),'Event must have only action/value');
 throwIf(state.revision>=LIMIT,'Journal full; export the virtual record');
 const s=copy(state),{action,value}=event;
 throwIf(s.revision===LIMIT-1&&action!=='park','Final journal entry reserved for inert park');
 throwIf(action!=='profile'&&value!==null,'Unexpected event value');
 if(action==='run'){
  if(!s.power)s.last='blocked-power';
  else if(!s.cable)s.last='blocked-connector';
  else if(CONTACTS.some(k=>!s.leads[k]))s.last='blocked-open:'+CONTACTS.filter(k=>!s.leads[k]).join(',');
  else {const inputRevision=s.acquisitions;s.acquisitions++;s.capture={profile:s.profile,inputRevision,resultRevision:s.acquisitions};s.last='acquired';s.revision++;return freeze(checkState(s))}
  s.capture=null;
 }else{
  s.capture=null;s.last='ready';
  if(action==='power')s.power=!s.power;
  else if(action==='connector')s.cable=!s.cable;
  else if(typeof action==='string'&&action.startsWith('lead:')&&CONTACTS.includes(action.slice(5)))s.leads[action.slice(5)]=!s.leads[action.slice(5)];
  else if(action==='profile'){throwIf(!PROFILES.includes(value),'Choose a fixed inert teaching profile');s.profile=value}
  else if(action==='park'){s.power=false;s.cable=false;s.leads=flags(false);s.last='parked'}
  else throw Error('Unknown virtual operation');
 }
 s.revision++;return freeze(checkState(s));
}
const header=()=>({schema:SCHEMA,fixture:FIXTURE,sourceModel:MODEL_SHA,sourceSolver:SOLVER_SHA});
export function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
export function parseRaw(raw){
 if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
 throwIf(typeof raw!=='string'||raw.length*2>MAX_BYTES,'Invalid virtual journal length');
 const v=JSON.parse(raw);
 throwIf(!exact(v,['schema','fixture','sourceModel','sourceSolver','events','checkpoint'])||v.schema!==SCHEMA||v.fixture!==FIXTURE||v.sourceModel!==MODEL_SHA||v.sourceSolver!==SOLVER_SHA||!Array.isArray(v.events)||v.events.length>LIMIT,'Invalid virtual passive journal identity');
 let state=freeze(initial());for(const e of v.events)state=reduce(state,e);
 const events=v.events.map(e=>({action:e.action,value:e.value}));
 const canonical=JSON.stringify({...header(),events,checkpoint:state});
 throwIf(raw!==canonical,'Journal must be canonical and checkpoint must replay exactly');
 return freeze({raw,record:v,state});
}
export function appendRaw(raw,event){
 const v=parseRaw(raw),s=reduce(v.state,event);
 return JSON.stringify({...header(),events:[...v.record.events,{action:event.action,value:event.value}],checkpoint:s});
}
export function encodeUnits(raw){
 throwIf(typeof raw!=='string','No readable raw');
 const out=new Uint8Array(raw.length*2);
 for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);out[2*i]=u&255;out[2*i+1]=u>>>8}
 return out;
}
export function decodeUnits(bytes){
 throwIf(!(bytes instanceof Uint8Array)&&!(bytes instanceof ArrayBuffer),'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 throwIf(!b.length||b.length%2||b.length>MAX_BYTES||b[0]===255&&b[1]===254||b[0]===254&&b[1]===255,'Use exact BOM-free UTF-16LE virtual journal bytes');
 let s='';for(let i=0;i<b.length;i+=2)s+=String.fromCharCode(b[i]|b[i+1]<<8);return s;
}

// Original solver is supplied after verified exact bytes; never persists floating report results.
export function profileConfig(solver,profile){
 throwIf(!PROFILES.includes(profile),'Unknown inert mathematical profile');
 const b=solver.initial().config;
 if(profile==='parallel')return {...b};
 if(profile==='capacitor')return {...b,mode:'cv',pure:true,cF:2.2e-6};
 // Predeclared original ideal overload fixture, not a physical test.
 return {...b,rsOhm:0,rpOhm:1,cF:0,currentRangeA:.001};
}
const finiteTree=x=>typeof x==='number'?Number.isFinite(x):x&&typeof x==='object'?Object.values(x).every(finiteTree):true;
export function projectResult(solver,state){
 checkState(state);
 if(!state.capture)return null;
 const c=profileConfig(solver,state.profile),a=state.capture,r=solver.solve(c,a.inputRevision);
 if(r?.schema!==solver.schema||r.kind!=='simulated'||r.deviceId!=='09-01'||r.sampleId!==c.sampleId||r.inputRevision!==a.inputRevision||r.revision!==a.resultRevision||r.provenance?.measuredOnHardware!==false||JSON.stringify(r.configuration)!==JSON.stringify(c)||!Array.isArray(r.points)||!r.points.length||!finiteTree(r)||r.overloadCount!==r.points.filter(p=>p.overload).length)throw Error('Original virtual solver receipt invalid');
 if(r.points.some(p=>typeof p.overload!=='boolean'||p.overload&&(c.mode==='cv'?p.currentA!==null:['reOhm','imOhm','magnitudeOhm','phaseDeg'].some(k=>p[k]!==null))))throw Error('Original overload withholding invalid');
 return freeze(r);
}
export function createCustody({storage,holds,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,parsed=null,problem='';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;({parsed,problem}=inspect(raw));}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&holds()&&!terminal,epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority)}
 function relevant({trusted,area,key,newValue},initializing=false){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();if(initializing||!known||area!=='local'||key===null||newValue!==raw){withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}return current()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody, unavailable, or writer not held.',view:view()};
  let p;try{p=parseRaw(next);throwIf(next===null,'A durable record is required');}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){return {ok:false,message:'Storage write refused; prior bytes retained.',view:current()}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';return {ok:true,view:current()}
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};return commit(next,t,!repair)}
 return {begin,current,same,relevant,apply,replace,withdraw};
}
