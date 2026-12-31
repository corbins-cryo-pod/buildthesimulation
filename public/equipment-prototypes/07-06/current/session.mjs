import {balance,fractions,SLOTS,RADII,MAX_TOKEN,POOL,FIXTURE as COMPARE} from './balance.mjs';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.07-06.detached-statics-balance-fractions-journal.v1',SCHEMA=KEY,FIXTURE='STATICS-CARD-01+'+COMPARE,LIMIT=160,MAX_BYTES=262144;
export const FLAGS=freeze({documentaryOnly:true,independentAuthoredFixturesOnly:true,physicalOperation:false,manufacturing:false,calibrated:false,biological:false,actualCentrifugation:false,materialPrediction:false,safetyAssertion:false});
export function createCodec(solver,identity){
 need(JSON.stringify(solver.modes)==='["zero","nonzero"]'&&JSON.stringify(solver.coordinatesM)==='[-0.4,0.3]'&&solver.evaluate('zero').netMomentNm===0&&Math.abs(solver.evaluate('nonzero').netMomentNm-.3)<1e-12,'Original detached statics identity differs');
 const sources=freeze(copy(identity)),header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources});
 function validateEvent(e){
  need(exact(e,['action','value'])&&typeof e.action==='string','Invalid typed journal event');
  if(['cycle','inspect','reset','resetBalance','resetFractions','seal',...SLOTS.map(s=>'cycle'+s)].includes(e.action))need(e.value===null,'Unexpected payload');
  else if(e.action==='select')need(solver.modes.includes(e.value),'Unknown original static card');
  else if(SLOTS.includes(e.action))need(Number.isSafeInteger(e.value)&&e.value>=0&&e.value<=MAX_TOKEN,'Unknown virtual point count');
  else if(e.action==='radius')need(RADII.includes(e.value),'Unknown normalized radius');
  else if(e.action==='ochre'||e.action==='slate')need(Number.isSafeInteger(e.value)&&e.value>=0&&e.value<=POOL[e.action],'Unknown arbitrary token count');
  else throw Error('Unknown virtual action.');
  return {action:e.action,value:e.value};
 }
 function replay(events){
  need(Array.isArray(events)&&events.length<=LIMIT,'Invalid journal length');
  let original=solver.blank(),masses=[2,2,2,2],radius=2,ochre=6,slate=4,sealed=false;
  for(let i=0;i<events.length;i++){const e=validateEvent(events[i]);need(!sealed&&(i<LIMIT-1||e.action==='seal'),'Sealed or full journal');
   if(e.action==='seal')sealed=true;
   else if(e.action==='radius')radius=e.value;
   else if(e.action==='ochre')ochre=e.value;
   else if(e.action==='slate')slate=e.value;
   else if(e.action==='resetBalance'){masses=[2,2,2,2];radius=2}
   else if(e.action==='resetFractions'){ochre=6;slate=4}
   else if(SLOTS.includes(e.action))masses[SLOTS.indexOf(e.action)]=e.value;
   else if(e.action.startsWith('cycle')&&SLOTS.includes(e.action.slice(5))){const k=SLOTS.indexOf(e.action.slice(5));masses[k]=(masses[k]+1)%(MAX_TOKEN+1)}
   else original=solver.action(original,{type:e.action,payload:e.value});
  }
  return freeze({sequence:events.length,sealed,original,masses,radius,ochre,slate});
 }
 const initial=()=>replay([]),blankRaw=()=>JSON.stringify({...header(),events:[],checkpoint:initial()});
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact virtual journal length');
  const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&Array.isArray(r.events),'Invalid journal identity');
  const state=replay(r.events),events=r.events.map(validateEvent);need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');return freeze({raw,record:r,state});
 }
 function appendRaw(raw,event){const a=parseRaw(raw);const events=[...a.record.events,validateEvent(event)],state=replay(events);return JSON.stringify({...header(),events,checkpoint:state})}
 function report(state){
  need(exact(state,['sequence','sealed','original','masses','radius','ochre','slate'])&&Number.isSafeInteger(state.sequence)&&state.sequence>=0&&state.sequence<=LIMIT&&typeof state.sealed==='boolean','Invalid checkpoint');
  const original=state.original;need(exact(original,['mode','revision','report'])&&solver.modes.includes(original.mode)&&Number.isSafeInteger(original.revision)&&original.revision>=0&&original.revision<=LIMIT,'Invalid old card state');
  if(original.report)need(original.revision>0&&JSON.stringify(solver.action({mode:original.mode,revision:original.revision-1,report:null},{type:'inspect'}).report)===JSON.stringify(original.report),'Original static report differs');
  return freeze({schema:'bts.07-06.detached-statics-balance-fractions-diagnostic.v1',authoritative:false,fixture:FIXTURE,sequence:state.sequence,original:{mode:original.mode,revision:original.revision,drawing:solver.evaluate(original.mode),report:original.report},balance:balance(state.masses,state.radius),fractions:fractions(state.ochre,state.slate)});
 }
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report});
}
export function canonicalUTF8(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 need(b.length>0&&b.length<=MAX_BYTES&&!(b[0]===239&&b[1]===187&&b[2]===191),'Use exact BOM-free canonical UTF-8 journal bytes');
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),out=new TextEncoder().encode(text);
 need(out.length===b.length&&out.every((v,i)=>v===b[i]),'Exact UTF-8 round trip failed');return text;
}
export function encodeUnits(raw){need(typeof raw==='string','No readable raw');const b=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);b[i*2]=u&255;b[i*2+1]=u>>>8}return b}
export function decodeUnits(bytes){
 need(bytes instanceof Uint8Array||bytes instanceof ArrayBuffer,'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);need(b.length%2===0,'Use exact UTF-16LE forensic code units');
 let s='';for(let i=0;i<b.length;i+=2)s+=String.fromCharCode(b[i]|b[i+1]<<8);return s;
}
export function createCustody({storage,holds,writeGate=()=>true,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,codec=null,parsed=null,problem='Exact source verification pending.';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:codec.parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 // Write admission is a pure synchronous predicate; it must never publish,
 // draw, re-enter custody, or read storage. The caller owns any presentation hold.
 function writeAllowed(){try{return !terminal&&holds()&&writeGate()}catch{return false}}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&!!codec&&writeAllowed(),epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){if(write&&!writeAllowed())return false;const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority&&writeAllowed())}
 function bind(next,t){if(codec||!same(t)||!next)return view();codec=next;({parsed,problem}=inspect(raw));return current()}
 function relevant({trusted,area,key}){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody or writer not held.',view:view()};let p;
  try{need(next!==null,'A durable record is required');p=codec.parseRaw(next)}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true)||!writeAllowed())return {ok:false,message:'Stale custody before write.',view:view()};
  // A native context/lease can change synchronously during a storage read.
  // Recheck immediately before the durable write. A write already attempted
  // cannot be rolled back: if authority vanishes, retire as unknown.
  const uncertain=()=>{withdraw('Write outcome or authority unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}};
  if(!writeAllowed())return {ok:false,message:'Write admission unavailable.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){if(!writeAllowed())return uncertain();const after=current();if(!writeAllowed())return uncertain();return {ok:false,message:after.known?'Storage write refused; prior bytes retained.':after.problem,view:after}}
  if(!writeAllowed())return uncertain();
  try{const readback=storage.getItem(KEY);if(!writeAllowed())return uncertain();if(readback!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';const final=current();if(!final.known||!final.valid||!final.authority||final.raw!==next){if(final.known)withdraw('Final writer or write custody unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}return {ok:true,view:final};
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(codec.appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};if(!repair&&next===(a.raw??codec.blankRaw()))return {ok:false,message:'Identical current journal; no replacement.',view:view()};return commit(next,t,!repair)}
 return {begin,bind,current,same,relevant,apply,replace,withdraw};
}

