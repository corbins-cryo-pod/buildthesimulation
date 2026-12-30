// Inert virtual slide custody only. No biological sample or physical calibration.
export const KEY='bts.equipment.07-03.micrometer.v1';
export const SCHEMA='bts.ts2.micrometer-custody.v1';
export const FIXTURE='MICROMETER-10UM-VIRTUAL';
export const LIMIT=128,MAX_BYTES=65536;
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const bounded=(v,n)=>Number.isSafeInteger(v)&&v>=-n&&v<=n;
const initial=()=>({fixture:FIXTURE,location:'tray',objective:10,focusHalfUm:0,xUm:0,yUm:0,captures:{10:null,20:null},revision:0});
function throwIf(c,msg){if(c)throw Error(msg)}
export function reduce(state,event){
 throwIf(!exact(event,['action','value']),'Event must have only action/value');
 throwIf(!state||state.revision>=LIMIT,'Journal full');
 const s=copy(state),{action,value}=event;
 if(action==='seat'||action==='return'||action==='capture'||action==='index')throwIf(value!==null,'Unexpected event value');
 switch(action){
  case 'seat':throwIf(s.location!=='tray','Slide already seated');s.location='holder';break;
  case 'return':throwIf(s.location!=='holder','Slide already in tray');s.location='tray';break;
  case 'index':s.objective=s.objective===10?20:10;break;
  case 'focus':throwIf(![-1,1].includes(value),'Fine focus step must be ±0.5 µm');s.focusHalfUm+=value;throwIf(!bounded(s.focusHalfUm,24),'Virtual focus limit ±12 µm');break;
  case 'stageX':case 'stageY':{
   throwIf(![-10,10].includes(value),'Field step must be ±10 µm');
   const k=action==='stageX'?'xUm':'yUm';s[k]+=value;throwIf(!bounded(s[k],150),'Virtual field limit ±150 µm');break;
  }
  case 'capture':throwIf(s.location!=='holder','Seat the inert micrometer first');s.captures[s.objective]={revision:s.revision+1,objective:s.objective,focusHalfUm:s.focusHalfUm,xUm:s.xUm,yUm:s.yUm};break;
  default:throw Error('Unknown virtual custody operation');
 }
 s.revision++;
 // Reserve the last entry for a real safe return if the fixture is seated.
 throwIf(s.revision>=LIMIT&&s.location==='holder','Journal full; reserve final entry to return the slide');
 return freeze(s);
}
export function blankRaw(){return JSON.stringify({schema:SCHEMA,fixture:FIXTURE,events:[],checkpoint:initial()})}
export function parseRaw(raw){
 if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
 throwIf(typeof raw!=='string'||raw.length*2>MAX_BYTES,'Invalid virtual journal length');
 const v=JSON.parse(raw);
 throwIf(!exact(v,['schema','fixture','events','checkpoint'])||v.schema!==SCHEMA||v.fixture!==FIXTURE||!Array.isArray(v.events)||v.events.length>LIMIT,'Invalid virtual micrometer journal');
 let state=freeze(initial());for(const e of v.events)state=reduce(state,e);
 const events=v.events.map(e=>({action:e.action,value:e.value}));
 const canonical=JSON.stringify({schema:SCHEMA,fixture:FIXTURE,events,checkpoint:state});
 throwIf(raw!==canonical,'Journal must be canonical and checkpoint must replay exactly');
 return freeze({raw,record:v,state});
}
export function appendRaw(raw,event){
 const v=parseRaw(raw),s=reduce(v.state,event);
 return JSON.stringify({schema:SCHEMA,fixture:FIXTURE,events:[...v.record.events,{action:event.action,value:event.value}],checkpoint:s});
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
// Keep all runtime pixel/report arithmetic in the unchanged optics solver.
// Only canonical inert control inputs and acquisition revision belong to journal.
export function frameFor(optics,capture){
 const {objective,focusHalfUm,xUm,yUm,revision}=capture;
 const job={...optics.makeExample(),sampleId:FIXTURE,fixture:'micrometer',variant:'Ts2-FL',mode:'phase',objective,focusUm:focusHalfUm/2,stageXUm:xUm,stageYUm:yUm,parentRevision:revision-1};
 return optics.acquire(job);
}
export function compareFrames(optics,state){
 const row=mag=>state.captures[mag]?frameFor(optics,state.captures[mag]):null,ten=row(10),twenty=row(20);
 const sameInputs=!!ten&&!!twenty&&['focusUm','stageXUm','stageYUm'].every(k=>ten.metadata.acquisition[k]===twenty.metadata.acquisition[k]);
 return {ten,twenty,sameInputs,physicalPitchUm:10};
}
// Exact live raw and lease boundary. Views contain frozen detached replay state.
export function createCustody({storage,holds,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,parsed=null,problem='';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;({parsed,problem}=inspect(raw));}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&holds()&&!terminal,epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority)}
 function relevant({trusted,area,key,newValue}){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();if(!known||area!=='local'||key===null||newValue!==raw){withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}return current()}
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
