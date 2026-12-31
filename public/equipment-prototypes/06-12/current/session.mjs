import {comparison,RATIOS,STEPS,FIXTURE as COMPARE} from './compliance.mjs';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.06-12.dry-spring-compliance-journal.v1',SCHEMA=KEY,FIXTURE='BTS-DRY-SPRING-01+'+COMPARE,LIMIT=160,MAX_BYTES=262144;
export const FLAGS=freeze({documentaryOnly:true,independentAuthoredFixturesOnly:true,physicalOperation:false,manufacturing:false,calibrated:false,biological:false,realForceMeasurement:false,materialPrediction:false});
export function createCodec(solver,identity){
 need(solver.fixture.id==='BTS-DRY-SPRING-01'&&JSON.stringify(solver.stiffnesses)==='[0.02,0.04,0.08]'&&solver.fixture.gapUm===25&&solver.fixture.beamStiffnessMnPerUm===.16&&solver.fixture.forceCeilingMn===5&&solver.point(100,.04).idealMn===2.4,'Original dry spring identity differs');
 const sources=freeze(copy(identity)),header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources});
 function validateEvent(e){
  need(exact(e,['action','value'])&&typeof e.action==='string','Invalid typed journal event');
  if(['togglePreview','run','reset','seal','advance','rewind'].includes(e.action))need(e.value===null,'Unexpected payload');
  else if(e.action==='step')need(Number.isInteger(e.value)&&e.value>=0&&e.value<=STEPS,'Unknown normalized step');
  else if(e.action==='ratio')need(RATIOS.includes(e.value),'Unknown normalized stiffness ratio');
  else if(e.action==='travel')need(Number.isSafeInteger(e.value)&&e.value>=0&&e.value<=160,'Unknown dry virtual travel');
  else if(e.action==='stiffness')need(solver.stiffnesses.includes(e.value),'Unknown fictitious spring');
  else throw Error('Unknown virtual action.');
  return {action:e.action,value:e.value};
 }
 function replay(events){
  need(Array.isArray(events)&&events.length<=LIMIT,'Invalid journal length');
  const dry=solver.createStation();let step=10,ratio=4,sealed=false;
  for(let i=0;i<events.length;i++){const e=validateEvent(events[i]);need(!sealed&&(i<LIMIT-1||e.action==='seal'),'Sealed or full journal');
   if(e.action==='seal')sealed=true;
   else if(e.action==='step')step=e.value;
   else if(e.action==='ratio')ratio=e.value;
   else if(e.action==='advance'){need(step<STEPS,'Final normalized step');step++}
   else if(e.action==='rewind'){need(step>0,'Initial normalized step');step--}
   else dry.dispatch(e.action,e.value);
  }
  return freeze({sequence:events.length,sealed,dry:dry.read(),step,ratio});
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
  need(exact(state,['sequence','sealed','dry','step','ratio'])&&Number.isSafeInteger(state.sequence)&&state.sequence>=0&&state.sequence<=LIMIT&&typeof state.sealed==='boolean','Invalid checkpoint');
  const d=state.dry;need(JSON.stringify(d.preview)===JSON.stringify(solver.point(d.showPreview?d.travelUm:0,d.springK)),'Dry preview differs');
  if(d.result)need(JSON.stringify(d.result)===JSON.stringify(solver.run(d.travelUm,d.springK)),'Dry result differs');
  return freeze({schema:'bts.06-12.dry-spring-compliance-diagnostic.v1',authoritative:false,fixture:FIXTURE,sequence:state.sequence,original:d,comparison:comparison(state.ratio,state.step)});
 }
 function legacyReport(state){return solver.jsonRecord(state.dry)}
 function legacyCSV(state){return solver.csvRecord(state.dry)}
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report,legacyReport,legacyCSV});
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
export function createCustody({storage,holds,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,codec=null,parsed=null,problem='Exact source verification pending.';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:codec.parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&!!codec&&holds()&&!terminal,epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority)}
 function bind(next,t){if(codec||!same(t)||!next)return view();codec=next;({parsed,problem}=inspect(raw));return current()}
 function relevant({trusted,area,key}){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody or writer not held.',view:view()};let p;
  try{need(next!==null,'A durable record is required');p=codec.parseRaw(next)}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){const after=current();return {ok:false,message:after.known?'Storage write refused; prior bytes retained.':after.problem,view:after}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';const final=current();if(!final.known||!final.valid||!final.authority||final.raw!==next){if(final.known)withdraw('Final writer or write custody unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}return {ok:true,view:final};
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(codec.appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};if(!repair&&next===(a.raw??codec.blankRaw()))return {ok:false,message:'Identical current journal; no replacement.',view:view()};return commit(next,t,!repair)}
 return {begin,bind,current,same,relevant,apply,replace,withdraw};
}

