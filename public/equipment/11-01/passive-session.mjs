// Doric LEDD_1 dormant documentary source; separate unitless fixed printed
// symbol-card archive. No LEDs, drive, connection, light or physical claim.
export const KEY='bts.equipment.11-01.detached-card-custody.v1',SCHEMA='bts.doric-ledd1.detached-card-custody.v1',FIXTURE='DORIC-DETACHED-ARITHMETIC-001',LIMIT=128,MAX_BYTES=131072;
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(condition,message)=>{if(!condition)throw Error(message)};
export const SOURCES=freeze({"model":{"path":"/equipment/11-01/doric-ledd1.glb","bytes":199756,"sha256":"dab507c448e417c0cfb591fb0970a6fce10320866aad832dfa8baa852ab6a27a"},"history":{"path":"/simulations/crystal-palace/working-models/11-01.glb.gz","bytes":27638,"sha256":"4d53cf741780ddafb6738fe23c0ac36772fc747a09c4cda20cdfbd552cf27b85"},"solver":{"path":"/equipment/11-01/solver.mjs","bytes":2016,"sha256":"b96b64b1f28a20e7663f31f5495e5bdb387cb8e870f27fdb4a2be9bb89b4ad79"},"archive":{"path":"/equipment/11-01/count-cards.json","bytes":395,"sha256":"c618f2da4b972a4ce99e209848fbfa6250f392d29a3c0512d57ab0c6ebe885cb"},"example":{"path":"/equipment/11-01/example-reviews.json","bytes":1993,"sha256":"4c3c4f4b793114f6612cd8986ce8fe480c222de08e232bc7dfc5c2d6744b0728"},"interaction":{"path":"/equipment/11-01/interaction.json","bytes":673,"sha256":"2537c40c42ef1ea3ce22476aadd11ca2268ec2e1d4001c58cfbc3e76dbdb39a5"},"contract":{"path":"/equipment/11-01/contract.json","bytes":863,"sha256":"96d6174bca69b657a288124562aebf387eaa903bc62db2d1de0217c6e3314d46"},"verification":{"path":"/equipment/11-01/verification.json","bytes":2695,"sha256":"7b8f7df0616badc119c4f44f9609214e24c078fbdfaf12f9678447c93fb42200"},"assetMetrics":{"path":"/equipment/11-01/asset-metrics.json","bytes":78,"sha256":"c2d8c59c52b79acc7376cb80843e6b05dc33e8511dfc55f79e2ee5d8c0c99ce5"}});
export const HISTORY_DECODED=Object.freeze({bytes:263520,sha256:'aa01f7e57fffb82466884673e678d05b01ce15859c646473e1047a3f9a846868'});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
const CARD_IDS=Object.freeze(['REFERENCE','DOUBLE','EMPTY']);
const COUNTS=freeze([[1,3,4],[2,6,8],[0,0,0]]);
const CATEGORIES=Object.freeze(['Circle','Square','Diamond']);
const header=()=>({schema:SCHEMA,fixture:FIXTURE,deviceState:'dormant-documentary-housing',sources:identity()});
export function createCodec(solver,archive,example){
 need(solver&&typeof solver.initial==='function'&&typeof solver.act==='function'&&typeof solver.info==='function'&&typeof solver.validate==='function'&&JSON.stringify(solver.initial())==='{"index":0}','Original passive solver unavailable');
 need(exact(archive,['schema','archiveId','revision','source','categories','cards'])&&archive.schema==='bts.synthetic-count-card-archive.v1'&&archive.archiveId===FIXTURE&&archive.revision===1&&archive.source==='BuildTheSimulation authorial abstract printed shapes; not a hardware or optical signal'&&JSON.stringify(archive.categories)===JSON.stringify(CATEGORIES)&&Array.isArray(archive.cards)&&archive.cards.length===3&&archive.cards.every((c,i)=>exact(c,['id','counts'])&&c.id===CARD_IDS[i]&&JSON.stringify(c.counts)===JSON.stringify(COUNTS[i])),'Exact original fixed archive unavailable');
 const fixed=freeze(copy(solver.validate(copy(archive))));
 need(Array.isArray(example)&&example.length===3&&example.every((r,i)=>JSON.stringify(r)===JSON.stringify(solver.info(fixed,{index:i}))),'Original fixed example reports unavailable');
 const expectedReports=freeze(copy(example));
 const initial=()=>freeze({sequence:0,sealed:false,index:0});
 function step(state,event){
  need(exact(event,['action','value'])&&typeof event.action==='string','Event must contain exact action/value');
  need(state.sequence<LIMIT&&!state.sealed,'Journal sealed; export or explicitly replace');
  const {action,value}=event;need(state.sequence<LIMIT-1||action==='seal','Final journal entry reserved for seal');
  let index=state.index,sealed=false;
  if(action==='seal'){need(value===null,'Unexpected seal value');sealed=true}
  else {
   need(['reset','next','select'].includes(action),'Unknown detached card action');
   need(action==='select'?Number.isInteger(value)&&value>=0&&value<3:value===null,'Invalid fixed card index');
   const q=solver.act(fixed,{index},action,value);
   const expected=action==='reset'?0:action==='next'?(index+1)%3:value;
   need(q?.ok===true&&exact(q.state,['index'])&&q.state.index===expected,'Original bounded card navigation unavailable');index=q.state.index;
  }
  return freeze({sequence:state.sequence+1,sealed,index});
 }
 function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact journal length');const r=JSON.parse(raw);
  need(exact(r,['schema','fixture','deviceState','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&r.deviceState==='dormant-documentary-housing'&&JSON.stringify(r.sources)===JSON.stringify(identity())&&Array.isArray(r.events)&&r.events.length<=LIMIT,'Invalid source-bound detached card journal identity');
  let s=initial();for(const event of r.events)s=step(s,event);
  const events=r.events.map(e=>({action:e.action,value:e.value}));need(raw===JSON.stringify({...header(),events,checkpoint:s}),'Journal must be canonical and replay exactly');return freeze({raw,record:r,state:s});
 }
 function appendRaw(raw,event){const a=parseRaw(raw),s=step(a.state,event);return JSON.stringify({...header(),events:[...a.record.events,{action:event.action,value:event.value}],checkpoint:s})}
 function report(state){
  need(exact(state,['sequence','sealed','index'])&&Number.isSafeInteger(state.sequence)&&state.sequence>=0&&state.sequence<=LIMIT&&typeof state.sealed==='boolean'&&Number.isInteger(state.index)&&state.index>=0&&state.index<3,'Invalid exact card state');
  const r=solver.info(fixed,{index:state.index});need(JSON.stringify(r)===JSON.stringify(expectedReports[state.index]),'Original mathematical report unavailable');return freeze(r);
 }
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report});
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
