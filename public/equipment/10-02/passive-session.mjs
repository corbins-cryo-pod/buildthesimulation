// Fixed synthetic voltage knots and original ideal ADC; never real acquisition,
// wiring, measured biology, ANC, physical calibration, or hardware control.
export const KEY='bts.equipment.10-02.passive-custody.v1';
export const SCHEMA='bts.digidata1550b.passive-custody.v1';
export const FIXTURE='VIRTUAL-ADC-FIXED-KNOTS';
export const MODEL_SHA='2a81038a193f9124c35a0254f526cac42728baaf76d57bbd85a4b7b8c1015588';
export const SOLVER_SHA='73ca0620eea55905ee539cdf764f7f88d1965ac140a725480c1704fad38e9114';
export const MANIFEST_SHA='375c58639acab5614ebba9b92b36bde8678528bca2ead9d077b3f823389e2f7a';
export const ARCHIVE_SHA='29976a1ddf9ab740e8a5d95ed4f441ee0293601d9f455d3410cfc04a2a4ee4a5';
export const LIMIT=128,MAX_BYTES=65536;
export const PROFILES=Object.freeze(['ramp','dual','archive']),RATES=Object.freeze([1000,2000]);
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function throwIf(c,msg){if(c)throw Error(msg)}
const initial=()=>({fixture:FIXTURE,power:true,usb:true,connected:true,firstInput:0,rateHz:1000,profile:'ramp',acquisitions:0,capture:null,last:'ready',revision:0});
const revisionFor=p=>p==='archive'?1:0;
function checkState(s){
 throwIf(!exact(s,['fixture','power','usb','connected','firstInput','rateHz','profile','acquisitions','capture','last','revision'])||s.fixture!==FIXTURE,'Invalid inert ADC fixture');
 throwIf(['power','usb','connected'].some(k=>typeof s[k]!=='boolean')||!Number.isInteger(s.firstInput)||s.firstInput<0||s.firstInput>7||!RATES.includes(s.rateHz)||!PROFILES.includes(s.profile),'Invalid virtual routing or fixed clock');
 throwIf(!Number.isSafeInteger(s.revision)||s.revision<0||s.revision>LIMIT||!Number.isSafeInteger(s.acquisitions)||s.acquisitions<0||s.acquisitions>s.revision,'Invalid journal revision');
 const validMap=!(s.profile==='dual'&&s.firstInput===7);
 throwIf(!['ready','acquired','blocked-power','blocked-usb','blocked-source','blocked-map','parked'].includes(s.last)||(s.capture!==null)!==(s.last==='acquired')||s.last==='parked'&&(s.power||s.usb||s.connected)||s.last==='blocked-power'&&s.power||s.last==='blocked-usb'&&(!s.power||s.usb)||s.last==='blocked-source'&&(!s.power||!s.usb||s.connected)||s.last==='blocked-map'&&(!s.power||!s.usb||!s.connected||validMap),'Invalid virtual receipt');
 if(s.capture!==null)throwIf(!exact(s.capture,['profile','firstInput','rateHz','sourceRevision','outputRevision'])||s.capture.profile!==s.profile||s.capture.firstInput!==s.firstInput||s.capture.rateHz!==s.rateHz||s.capture.sourceRevision!==revisionFor(s.profile)||s.capture.outputRevision!==revisionFor(s.profile)+1||s.acquisitions<1||!s.power||!s.usb||!s.connected||!validMap,'Invalid acquisition receipt');
 return s;
}
export function reduce(state,event){
 checkState(state);throwIf(!exact(event,['action','value']),'Event must contain exactly action/value');throwIf(state.revision>=LIMIT,'Journal full; export the virtual record');
 const s=copy(state),{action,value}=event;throwIf(s.revision===LIMIT-1&&action!=='park','Final journal entry reserved for inert park');
 if(!['profile','map','rate'].includes(action))throwIf(value!==null,'Unexpected event value');
 s.capture=null;s.last='ready';
 if(action==='run'){
  if(!s.power)s.last='blocked-power';
  else if(!s.usb)s.last='blocked-usb';
  else if(!s.connected)s.last='blocked-source';
  else if(s.profile==='dual'&&s.firstInput===7)s.last='blocked-map';
  else{s.acquisitions++;s.capture={profile:s.profile,firstInput:s.firstInput,rateHz:s.rateHz,sourceRevision:revisionFor(s.profile),outputRevision:revisionFor(s.profile)+1};s.last='acquired'}
 }else if(['power','usb','connected'].includes(action))s[action]=!s[action];
 else if(action==='profile'){throwIf(!PROFILES.includes(value),'Choose a supplied inert waveform');s.profile=value}
 else if(action==='map'){throwIf(!Number.isInteger(value)||value<0||value>7,'Choose virtual AI0–AI7');s.firstInput=value}
 else if(action==='rate'){throwIf(!RATES.includes(value),'Choose a fixed synthetic rate');s.rateHz=value}
 else if(action==='park'){s.power=s.usb=s.connected=false;s.last='parked'}
 else throw Error('Unknown virtual operation');
 s.revision++;return freeze(checkState(s));
}
const header=()=>({schema:SCHEMA,fixture:FIXTURE,sourceModel:MODEL_SHA,sourceSolver:SOLVER_SHA,sourceManifest:MANIFEST_SHA,sourceArchive:ARCHIVE_SHA});
export function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
export function parseRaw(raw){
 if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
 throwIf(typeof raw!=='string'||raw.length*2>MAX_BYTES,'Invalid virtual journal length');
 const v=JSON.parse(raw);
 throwIf(!exact(v,['schema','fixture','sourceModel','sourceSolver','sourceManifest','sourceArchive','events','checkpoint'])||v.schema!==SCHEMA||v.fixture!==FIXTURE||v.sourceModel!==MODEL_SHA||v.sourceSolver!==SOLVER_SHA||v.sourceManifest!==MANIFEST_SHA||v.sourceArchive!==ARCHIVE_SHA||!Array.isArray(v.events)||v.events.length>LIMIT,'Invalid ADC journal identity');
 let state=freeze(initial());for(const e of v.events)state=reduce(state,e);
 const events=v.events.map(e=>({action:e.action,value:e.value}));
 throwIf(raw!==JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');
 return freeze({raw,record:v,state});
}
export function appendRaw(raw,event){
 const v=parseRaw(raw),s=reduce(v.state,event);
 return JSON.stringify({...header(),events:[...v.record.events,{action:event.action,value:event.value}],checkpoint:s});
}
export function encodeUnits(raw){
 throwIf(typeof raw!=='string','No readable raw');const out=new Uint8Array(raw.length*2);
 for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);out[i*2]=u&255;out[i*2+1]=u>>>8}return out;
}
export function decodeUnits(bytes){
 throwIf(!(bytes instanceof Uint8Array)&&!(bytes instanceof ArrayBuffer),'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 throwIf(!b.length||b.length%2||b.length>MAX_BYTES||b[0]===255&&b[1]===254||b[0]===254&&b[1]===255,'Use exact BOM-free UTF-16LE virtual journal bytes');
 let s='';for(let i=0;i<b.length;i+=2)s+=String.fromCharCode(b[i]|b[i+1]<<8);return s;
}
// Exact approved source archive is supplied from verified bytes; source values
// are immutable input provenance, not a hidden ADC waveform or stored report.
export function profileInput(solver,profile,archive){
 throwIf(!PROFILES.includes(profile),'Unknown inert fixture profile');
 if(profile==='ramp')return freeze(solver.calibration());
 if(profile==='archive'){
  const w=copy(archive);solver.validate(w);
  throwIf(w.sampleId!=='PATCH1U-CH1'||w.revision!==1||w.provenance?.source!=='10-01'||w.provenance?.type!=='simulated'||w.channels.length!==1||w.channels[0].id!=='CH1-CELL'||w.channels[0].samples.length!==131,'Original synthetic handoff identity unavailable');
  return freeze(w);
 }
 return freeze({schema:'bts.analog-waveform.v1',sampleId:'ADC-DUAL-KNOTS',revision:0,t0S:2,dtS:.001,channels:[{id:'a',unit:'V',samples:[0,1,2,3,4]},{id:'b',unit:'V',samples:[0,-1,-2,-3,-4]}],provenance:{type:'simulated',source:'Original 10-02 two-channel mathematical reference knots'}});
}
export function projectResult(solver,s,archive){
 checkState(s);if(!s.capture)return null;
 const input=profileInput(solver,s.profile,archive),r=solver.acquire({power:s.power,usb:s.usb,connected:s.connected,firstInput:s.firstInput,rateHz:s.rateHz,input});
 const N=1+Math.floor((input.channels[0].samples.length-1)*input.dtS*s.rateHz+8*Number.EPSILON*Math.max(1,(input.channels[0].samples.length-1)*input.dtS*s.rateHz));
 throwIf(r?.schema!=='bts.analog-waveform.v1'||r.sampleId!==input.sampleId||r.revision!==s.capture.outputRevision||r.parentRevision!==s.capture.sourceRevision||r.dtS!==1/s.rateHz||r.t0S!==(input.t0S??0)||r.provenance?.source!=='10-02'||r.provenance?.type!=='simulated'||JSON.stringify(r.provenance.sourceProvenance)!==JSON.stringify(input.provenance??null)||r.channels?.length!==input.channels.length,'Original ADC capture identity unavailable');
 for(let i=0;i<r.channels.length;i++){const c=r.channels[i];throwIf(c.id!==input.channels[i].id||c.terminal!=='AI'+(s.firstInput+i)||c.unit!=='V'||c.codes.length!==N||c.samples.length!==N||c.overload.length!==N||c.codes.some((k,n)=>!Number.isInteger(k)||k< -32768||k>32767||c.samples[n]!==k*solver.LSB||![-1,0,1].includes(c.overload[n])),'Original ideal ADC receipt invalid')}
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
