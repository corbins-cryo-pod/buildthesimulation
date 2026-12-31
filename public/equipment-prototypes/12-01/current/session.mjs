// Exact original V12 exterior and separate inert diagram inputs. Never a real optical or measurement authority.
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.12-01.inert-stereo-journal.v1',SCHEMA='bts.12-01.inert-stereo-journal.v1',FIXTURE='manufactured-grid-01',LIMIT=160,MAX_BYTES=262144;
export const ZOOMS=Object.freeze([.8,1.6,3.2,6.4,10]),FLAGS=freeze({documentaryOnly:true,idealDiagramOnly:true,authoritativeMeasurement:false,physicalOperation:false,realOptics:false});
export const SOURCES=freeze({"model":{"path":"/equipment/12-01/zeiss-discovery-v12.glb","bytes":328472,"sha256":"ddbe57602e80ed06cdc4cf10aeed7b3b31d2720810c7f79a9f7d40bdca7eff13"},"history":{"path":"/simulations/crystal-palace/working-models/12-01.glb.gz","bytes":174899,"sha256":"30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563"},"solver":{"path":"/equipment/12-01/solver.mjs","bytes":2563,"sha256":"ce6d4e45d96c62f89fc574f5267785177e38b15610a4c42daf87b61877bf5471"},"interaction":{"path":"/equipment/12-01/interactions.json","bytes":1120,"sha256":"44f2b7af715fc76ae5eeebd4e437503e37f508bb5a7e3d8343b8f543f4eb669f"},"plan":{"path":"/equipment/12-01/reference-plan.json","bytes":977,"sha256":"c59221ab3f57b5ab25e68768645b50e2a40aed195515a1fc7288730e52d32fbe"},"archive":{"path":"/equipment/12-01/example-view.json","bytes":1195,"sha256":"22d47af3538aeb0a6b9ebe07b4df2961705c72c4ce6e788355dc66c9954b45ef"},"verification":{"path":"/equipment/12-01/verification.json","bytes":1162,"sha256":"5cf9008b0d0aeb4c49f8119898bd4390bb11ded3a734015d045a6591c207afa6"}});
export const HISTORY_DECODED=freeze({bytes:890088,sha256:'3b40d943c02388b856d6a00909600b7cc505f641c457cf64b3e6d165d1edf651'});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
const header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources:identity()});
const validPoint=p=>Array.isArray(p)&&p.length===2&&Number.isSafeInteger(p[0])&&Number.isSafeInteger(p[1])&&p[0]>=0&&p[0]<=480&&p[1]>=0&&p[1]<=320;
export function createCodec(solver,plan,archive,verification){
 need(solver&&solver.W===480&&solver.H===320&&solver.PITCH_MM===1&&solver.HALF_ANGLE_DEG===6&&JSON.stringify(solver.zooms)===JSON.stringify(ZOOMS)&&JSON.stringify(solver.FIDUCIAL)==='{"xMm":2,"yMm":-1.5,"zMm":2}'&&typeof solver.inspect==='function'&&typeof solver.project==='function'&&typeof solver.unproject==='function','Original finite stereo solver unavailable');
 need(exact(plan,['declaredBeforeImplementation','fixture','cases','tolerancePx'])&&plan.declaredBeforeImplementation===true&&plan.tolerancePx===1e-8&&Array.isArray(plan.cases)&&JSON.stringify(plan.cases.map(x=>x.id))==='["wide-scale","double-scale","pointer-center","bad-zoom"]'&&Array.isArray(verification)&&verification.length===4&&verification.every((x,i)=>x.id===plan.cases[i].id&&x.pass===true),'Original fixed mathematical reference cases unavailable');
 need(archive.schema==='bts.inert-stereo-grid.v1'&&archive.deviceId==='12-01'&&archive.sampleId===FIXTURE&&archive.zoomFactor===.8&&archive.revision===1&&archive.pointerSampleMm===null&&archive.calibration.assumedStereoGeometry===true,'Original archived virtual output unavailable');
 const archived=freeze(copy(archive));
 const initial=()=>freeze({sequence:0,sealed:false,index:0,pointer:null,displayRevision:0});
 function step(state,event){
  need(exact(event,['action','value'])&&typeof event.action==='string','Event must contain exact action/value');need(state.sequence<LIMIT&&!state.sealed,'Journal sealed; export or explicitly replace');
  const {action,value}=event;need(state.sequence<LIMIT-1||action==='seal','Final journal entry reserved for seal');
  let index=state.index,pointer=state.pointer,displayRevision=state.displayRevision,sealed=false;
  if(action==='seal'){need(value===null,'Unexpected seal value');sealed=true}
  else if(action==='reset'){need(value===null,'Unexpected reset value');index=0;pointer=null;displayRevision=0}
  else if(action==='select'){need(Number.isInteger(value)&&value>=0&&value<ZOOMS.length,'Invalid finite diagram zoom');index=value;pointer=null;displayRevision++}
  else if(action==='cycle'){need(value===null,'Invalid cycle value');index=(index+1)%ZOOMS.length;pointer=null;displayRevision++}
  else if(action==='center'){need(value===null,'Invalid center value');pointer=[240,160];displayRevision++}
  else if(action==='point'){need(validPoint(value),'Choose an exact integer pixel inside the inert diagram');pointer=[...value];displayRevision++}
  else if(action==='view'){need(value===null,'Invalid view value');displayRevision++}
  else throw Error('Unknown inert diagram action');
  return freeze({sequence:state.sequence+1,sealed,index,pointer,displayRevision});
 }
 function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact journal length');
  const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&JSON.stringify(r.flags)===JSON.stringify(FLAGS)&&JSON.stringify(r.sources)===JSON.stringify(identity())&&Array.isArray(r.events)&&r.events.length<=LIMIT,'Invalid exact inert diagram identity');
  let state=initial();for(const event of r.events)state=step(state,event);
  const events=r.events.map(e=>({action:e.action,value:e.value}));need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');
  return freeze({raw,record:r,state});
 }
 function appendRaw(raw,event){const a=parseRaw(raw),state=step(a.state,event);return JSON.stringify({...header(),events:[...a.record.events,{action:event.action,value:event.value}],checkpoint:state})}
 function report(state){
  need(exact(state,['sequence','sealed','index','pointer','displayRevision'])&&Number.isSafeInteger(state.sequence)&&state.sequence>=0&&state.sequence<=LIMIT&&typeof state.sealed==='boolean'&&Number.isInteger(state.index)&&state.index>=0&&state.index<ZOOMS.length&&(state.pointer===null||validPoint(state.pointer))&&Number.isSafeInteger(state.displayRevision)&&state.displayRevision>=0&&state.displayRevision<=state.sequence,'Invalid inert diagram state');
  // Original runtime floating model remains a diagnostic only. It never is
  // serialized into the authoritative canonical input journal or treated as
  // an exact portable or measured result. Archived original bytes separate.
  const z=ZOOMS[state.index],pointer=state.pointer===null?null:solver.unproject(z,state.pointer),original=solver.inspect(z,pointer,Math.max(0,state.displayRevision-1));
  need(original.schema==='bts.inert-stereo-grid.v1'&&original.sampleId===FIXTURE&&original.zoomFactor===z&&original.calibration.assumedStereoGeometry===true,'Original runtime diagram unavailable');
  return freeze({schema:'bts.12-01.ideal-diagram-diagnostic.v1',authoritative:false,sourceRuntimeOnly:true,fixture:FIXTURE,sequence:state.sequence,displayRevision:state.displayRevision,original});
 }
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report,archived:()=>archived});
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
