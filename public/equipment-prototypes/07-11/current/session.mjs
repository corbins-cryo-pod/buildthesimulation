import {plate,ROWS,COLS,MAPS,CAPS,IDS,FIXTURE as BOARD} from './plate.mjs';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.07-11.detached-chart-plate-journal.v1',SCHEMA=KEY,FIXTURE='GENERIC-INTENSITY-CARD-01+'+BOARD,LIMIT=160,MAX_BYTES=262144;
export const FLAGS=freeze({documentaryOnly:true,authoredFixtureOnly:true,physicalOperation:false,calibrated:false,biological:false,measurement:false,assay:false});
export function createCodec(original,identity){
 need(original.card.id==='GENERIC-INTENSITY-CARD-01'&&original.card.axisCeilingAu===50&&JSON.stringify(original.card.cards)==='{"A":[10,20,30,40],"B":[18,70,50,55],"U":null}','Original chart identity differs');
 const sources=freeze(copy(identity)),header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources});
 function validateEvent(e){need(exact(e,['action','value'])&&typeof e.action==='string','Invalid typed journal event');
  const {action:a,value:v}=e;
  if(['reset','seal'].includes(a))need(v===null,'Unexpected payload');
  else if(a==='read')need(['A','B','U'].includes(v),'Unknown original card');
  else if(a==='map')need(MAPS.includes(v),'Unknown fictional map');
  else if(a==='cap')need(CAPS.includes(v),'Unknown display ceiling');
  else if(a==='row')need(v==='all'||ROWS.includes(v),'Unknown row label');
  else if(a==='col')need(v===0||COLS.includes(v),'Unknown column label');
  else if(a==='point')need(IDS.includes(v),'Unknown record ID');
  else throw Error('Unknown virtual action.');
  return {action:a,value:v};
 }
 function replay(events){need(Array.isArray(events)&&events.length<=LIMIT,'Invalid journal length');let chart=original.station(),map='P',cap=50,row='all',col=0,point='A1',sealed=false;
  for(let i=0;i<events.length;i++){const {action:a,value:v}=validateEvent(events[i]);need(!sealed&&(i<LIMIT-1||a==='seal'),'Sealed or full journal');if(a==='seal')sealed=true;else if(a==='read')chart=original.act(chart,'read',v);else if(a==='map')map=v;else if(a==='cap')cap=v;else if(a==='row')row=v;else if(a==='col')col=v;else if(a==='point')point=v;else if(a==='reset'){chart=original.station();map='P';cap=50;row='all';col=0;point='A1'}}
  return freeze({sequence:events.length,sealed,chart,map,cap,row,col,point});
 }
 const initial=()=>replay([]),blankRaw=()=>JSON.stringify({...header(),events:[],checkpoint:initial()});
 function parseRaw(raw){if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact virtual journal length');const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&Array.isArray(r.events),'Invalid journal identity');const state=replay(r.events),events=r.events.map(validateEvent);need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');return freeze({raw,record:r,state})}
 function appendRaw(raw,event){const a=parseRaw(raw),events=[...a.record.events,validateEvent(event)],state=replay(events);return JSON.stringify({...header(),events,checkpoint:state})}
 function report(s){need(exact(s,['sequence','sealed','chart','map','cap','row','col','point'])&&Number.isSafeInteger(s.sequence)&&s.sequence>=0&&s.sequence<=LIMIT&&typeof s.sealed==='boolean'&&exact(s.chart,['tag'])&&['A','B','U'].includes(s.chart.tag),'Invalid checkpoint');return freeze({schema:'bts.07-11.detached-chart-plate-diagnostic.v1',authoritative:false,fixture:FIXTURE,sequence:s.sequence,original:original.read(s.chart),plate:plate(s.map,s.cap,s.point,s.row,s.col)})}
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

