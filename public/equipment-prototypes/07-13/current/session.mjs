const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.07-13.dry-fictional-inventory.v1',SCHEMA=KEY,FIXTURE='DRY-INDEX-24',LIMIT=256,MAX_BYTES=262144;
export const TRAYS=freeze(['T1','T2','T3','T4']),ROWS=freeze(['A','B','C']),COLS=freeze([1,2,3,4]),BATCHES=freeze(['B-A','B-B','B-C','B-D']);
export const SLOTS=freeze(TRAYS.flatMap(t=>ROWS.flatMap(r=>COLS.map(c=>t+'-'+r+c))));
export const VIALS=freeze(Array.from({length:24},(_,i)=>({id:'V'+String(i+1).padStart(2,'0'),batch:BATCHES[i%4],initial:SLOTS[Math.floor(i/6)*12+i%6]})));
export const IDS=freeze(VIALS.map(v=>v.id));
export const FLAGS=freeze({documentaryExterior:true,fictionalDryIndex:true,physicalOperation:false,calibrated:false,biological:false,cryogen:false,installedInterior:false});
const SOURCES=freeze({external:{path:'/equipment/07-13/worthington-ls6000-static.glb',sha256:'f9a6ab3a0ebf48b8493baaf44d13e4c2def9bee8c3fc9374a48ccc51cfc09ddd'},poster:{path:'/equipment/07-13/solver.mjs',sha256:'b107621354646a7ee4f5e427e5135cc51201bd20a16d44bd3ba590c0a1370913'}});
function validateEvent(e){need(exact(e,['action','value'])&&typeof e.action==='string','Invalid typed inventory event');
 const {action,value}=e;
 if(action==='select')need(IDS.includes(value),'Unknown immutable fictional vial ID');
 else if(action==='slot'||action==='place')need(SLOTS.includes(value),'Unknown fictional tray coordinate');
 else if(['retrieve','return','seal'].includes(action))need(value===null,'Unexpected payload');
 else throw Error('Unknown fictional inventory action');
 return {action,value};
}
function replay(events){
 need(Array.isArray(events)&&events.length<=LIMIT,'Invalid journal length');let positions=Object.fromEntries(VIALS.map(v=>[v.id,v.initial])),selected=IDS[0],slot=VIALS[0].initial,pending=null,sealed=false;
 for(let n=0;n<events.length;n++){const {action:a,value:v}=validateEvent(events[n]);need(!sealed&&(n<LIMIT-1||a==='seal'),'Sealed or full journal');
  if(a==='select'){need(!pending||pending.id===v,'Place the one checked-out fictional ID first');selected=v;slot=positions[v]??pending.origin}
  else if(a==='slot'){slot=v;const here=IDS.find(id=>positions[id]===v);if(here&&!pending)selected=here}
  else if(a==='retrieve'){need(!pending&&positions[selected]!==null,'One checked-out ID only');pending={id:selected,origin:positions[selected]};slot=pending.origin;positions[selected]=null}
  else if(a==='place'||a==='return'){need(pending!==null,'No retrieved fictional vial');const target=a==='return'?pending.origin:v;need(!Object.values(positions).includes(target),'Destination is occupied; identity cannot be overwritten');positions[pending.id]=target;selected=pending.id;slot=target;pending=null}
  else if(a==='seal'){need(pending===null,'Return or place the checked-out ID before sealing');sealed=true}
  const stored=Object.values(positions).filter(v=>v!==null);need(stored.length+(pending?1:0)===IDS.length&&new Set(stored).size===stored.length&&stored.every(v=>SLOTS.includes(v))&&(!pending||positions[pending.id]===null),'Inventory identity or exclusive occupancy invariant failed');
 }
 return freeze({sequence:events.length,sealed,selected,slot,pending,positions});
}
const header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources:SOURCES});
export function createCodec(){
 const initial=()=>replay([]),blankRaw=()=>JSON.stringify({...header(),events:[],checkpoint:initial()});
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact inventory journal length');
  const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&Array.isArray(r.events),'Invalid inventory journal identity');
  const state=replay(r.events),events=r.events.map(validateEvent);
  need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Inventory must be canonical and replay exactly');
  return freeze({raw,record:r,state});
 }
 function appendRaw(raw,event){const a=parseRaw(raw),events=[...a.record.events,validateEvent(event)],state=replay(events);return JSON.stringify({...header(),events,checkpoint:state})}
 function report(s){need(exact(s,['sequence','sealed','selected','slot','pending','positions'])&&Number.isSafeInteger(s.sequence)&&s.sequence>=0&&s.sequence<=LIMIT&&typeof s.sealed==='boolean'&&IDS.includes(s.selected)&&SLOTS.includes(s.slot)&&exact(s.positions,IDS),'Invalid inventory checkpoint');const stored=Object.values(s.positions).filter(v=>v!==null);need(stored.every(v=>SLOTS.includes(v))&&new Set(stored).size===stored.length&&stored.length+(s.pending?1:0)===24&&(!s.pending||exact(s.pending,['id','origin'])&&IDS.includes(s.pending.id)&&SLOTS.includes(s.pending.origin)&&s.positions[s.pending.id]===null&&s.selected===s.pending.id),'Invalid inventory occupancy');
 const records=VIALS.map(v=>({...v,location:s.positions[v.id],status:s.positions[v.id]===null?'checked-out':'indexed'}));
 const trays=TRAYS.map(t=>({tray:t,occupied:records.filter(r=>r.location?.startsWith(t+'-')).length,capacity:12}));
 const batches=BATCHES.map(batch=>({batch,total:records.filter(r=>r.batch===batch).length,indexed:records.filter(r=>r.batch===batch&&r.status==='indexed').length,checkedOut:records.filter(r=>r.batch===batch&&r.status==='checked-out').length}));
 return freeze({schema:'bts.07-13.dry-fictional-inventory-report.v1',authoritative:false,fixture:FIXTURE,flags:FLAGS,sequence:s.sequence,sealed:s.sealed,stored:stored.length,checkedOut:s.pending?1:0,capacity:SLOTS.length,vacant:SLOTS.length-stored.length,selected:s.selected,selectedSlot:s.slot,pending:s.pending,records,trays,batches});
 }
 function replayAt(raw,count){const a=parseRaw(raw);need(Number.isSafeInteger(count)&&count>=0&&count<=a.record.events.length,'Invalid replay prefix');return freeze({state:replay(a.record.events.slice(0,count)),events:a.record.events.slice(0,count),total:a.record.events.length})}
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report,replayAt});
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

