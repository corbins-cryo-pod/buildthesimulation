// A-M Systems Model 2100 static documentary source and independent fictional
// dry label fixture only. No real output, wiring, operation or calibration.
export const KEY='bts.equipment.10-15.passive-custody.v1',SCHEMA='bts.am2100.passive-custody.v1',FIXTURE='INERT-SORT-BOARD-01',LIMIT=128,MAX_BYTES=131072;
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(condition,message)=>{if(!condition)throw Error(message)};
export const SOURCES=freeze({
 model:{path:'/equipment/10-15/am2100.glb',bytes:821876,sha256:'6ed0d9fc785c101dd30cec226d9b09825c07d36e02fd8c30eddfa810e7c6c061'},
 history:{path:'/simulations/crystal-palace/working-models/10-15.glb.gz',bytes:228186,sha256:'5bf374314014152a65ccb23f17defe69235dfa3b1a50a4f22ab0e7c15292b91a'},
 solver:{path:'/equipment/10-15/token-board.mjs',bytes:1756,sha256:'43e1593ae116b1248ef16ab1998b8e0c2f64432522bb1fdcafa9834f778301f7'},
 example:{path:'/equipment/10-15/example-board.json',bytes:580,sha256:'ea162a57e547046d013df7564bc01b7e1cf3f5e99f832ae9ab0f2ac37886aa93'},
 geometry:{path:'/equipment/10-15/vr.json',bytes:1644,sha256:'8b06d15873fb114a515406408ce6732f2921773102e07df095c92eb4801327a9'}
});
export const HISTORY_DECODED=Object.freeze({bytes:2046728,sha256:'b6057b8a872576dde7826cc075551e8a71255279e83d1bf84b2a61495ef3a3dc'});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
const expectedSpecs=freeze({round:{label:'R-TEAL',shape:'circle'},square:{label:'S-AMBER',shape:'square'}});
const expectedPicks=freeze({Round_training_slot:{action:'slot',id:'round'},Round_recess:{action:'slot',id:'round'},Square_training_slot:{action:'slot',id:'square'},Square_recess:{action:'slot',id:'square'},Round_sim_token:{action:'token',id:'round'},Square_sim_token:{action:'token',id:'square'}});
const expectedInitial=()=>({id:FIXTURE,revision:1,token:'round',slot:'round',placed:{round:null,square:null},events:[]});
const header=()=>({schema:SCHEMA,fixture:FIXTURE,deviceState:'de-energized-visual-reference',sources:identity()});
function checkBoard(s){
 need(exact(s,['id','revision','token','slot','placed','events'])&&s.id===FIXTURE&&Number.isSafeInteger(s.revision)&&s.revision>=1&&s.revision<=LIMIT+1&&['round','square'].includes(s.token)&&['round','square'].includes(s.slot)&&exact(s.placed,['round','square'])&&[null,'R-TEAL'].includes(s.placed.round)&&[null,'S-AMBER'].includes(s.placed.square)&&Array.isArray(s.events)&&s.events.length===s.revision-1,'Invalid exact original board checkpoint');return s;
}
export function createCodec(solver,example){
 need(solver&&typeof solver.initial==='function'&&typeof solver.reduce==='function'&&typeof solver.report==='function'&&JSON.stringify(solver.specs)===JSON.stringify(expectedSpecs)&&JSON.stringify(solver.picks)===JSON.stringify(expectedPicks)&&JSON.stringify(solver.initial())===JSON.stringify(expectedInitial()),'Original passive solver unavailable');
 const exampleState=solver.reduce(solver.initial(),'place',null),expectedReport=solver.report(exampleState);
 need(JSON.stringify(example)===JSON.stringify(expectedReport)&&expectedReport.deviceState==='de-energized-visual-reference'&&expectedReport.separateBoard===true&&expectedReport.electricalConnection===false&&expectedReport.fixtureId===FIXTURE,'Original example identity unavailable');
 const initial=()=>freeze({sequence:0,sealed:false,board:checkBoard(solver.initial())});
 function step(state,event){
  need(exact(event,['action','value'])&&typeof event.action==='string','Event must contain exact action/value');
  need(state.sequence<LIMIT&&!state.sealed,'Journal sealed; export or explicitly replace');
  const {action,value}=event;need(state.sequence<LIMIT-1||action==='seal','Final journal entry reserved for seal');
  let s=state.board,sealed=false;
  if(action==='seal'){need(value===null,'Unexpected seal value');sealed=true}
  else if(action==='reset'){need(value===null,'Unexpected reset value');s=solver.initial()}
  else if(action==='token'||action==='slot'){need(['round','square'].includes(value),'Unknown fictional label');s=solver.reduce(copy(s),action,value)}
  else if(action==='place'||action==='remove'){need(value===null,'Unexpected dry action value');s=solver.reduce(copy(s),action,null)}
  else throw Error('Unknown dry board action');
  return freeze({sequence:state.sequence+1,sealed,board:checkBoard(s)});
 }
 function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact journal length');const r=JSON.parse(raw);
  need(exact(r,['schema','fixture','deviceState','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&r.deviceState==='de-energized-visual-reference'&&JSON.stringify(r.sources)===JSON.stringify(identity())&&Array.isArray(r.events)&&r.events.length<=LIMIT,'Invalid source-bound journal identity');
  let s=initial();for(const event of r.events)s=step(s,event);
  const events=r.events.map(e=>({action:e.action,value:e.value}));need(raw===JSON.stringify({...header(),events,checkpoint:s}),'Journal must be canonical and replay exactly');return freeze({raw,record:r,state:s});
 }
 function appendRaw(raw,event){const a=parseRaw(raw),s=step(a.state,event);return JSON.stringify({...header(),events:[...a.record.events,{action:event.action,value:event.value}],checkpoint:s})}
 function report(state){const r=solver.report(copy(checkBoard(state.board)));need(r.fixtureId===FIXTURE&&r.deviceState==='de-energized-visual-reference'&&r.electricalConnection===false&&r.separateBoard===true&&r.revision===state.board.revision&&JSON.stringify(r.slots)===JSON.stringify(state.board.placed)&&JSON.stringify(r.events)===JSON.stringify(state.board.events),'Original dry report unavailable');return freeze(r)}
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report,picks:expectedPicks,specs:expectedSpecs});
}
export function encodeUnits(raw){need(typeof raw==='string','No readable raw');const b=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);b[i*2]=u&255;b[i*2+1]=u>>>8}return b}
export function decodeUnits(bytes){
 need(bytes instanceof Uint8Array||bytes instanceof ArrayBuffer,'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);need(b.length&&b.length%2===0&&b.length<=MAX_BYTES&&!(b[0]===255&&b[1]===254)&&!(b[0]===254&&b[1]===255),'Use exact BOM-free UTF-16LE journal bytes');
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
 function relevant({trusted,area,key,newValue},initializing=false){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();if(initializing||!known||area!=='local'||key===null||newValue!==raw){withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}return current()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody or writer not held.',view:view()};let p;
  try{need(next!==null,'A durable record is required');p=codec.parseRaw(next)}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){return {ok:false,message:'Storage write refused; prior bytes retained.',view:current()}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';return {ok:true,view:current()};
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(codec.appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};return commit(next,t,!repair)}
 return {begin,bind,current,same,relevant,apply,replace,withdraw};
}
