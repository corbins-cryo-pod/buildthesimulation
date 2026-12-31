import {defaultSlice,sliceAction,sliceResult,sliceCSV,SPACINGS,ORIENTATIONS,PLACEMENTS,ELEVATIONS,SUPPORTS,FIXTURE as SLICE_FIXTURE} from './slicing.mjs';
export const KEY='bts.instrument.06-04.current.v1';
export const SCHEMA='bts.06-04.virtual-geometry-journal.v1';
export const FIXTURE='PASSIVE-BOX-DISPLAY-A+BTS-F4-RECTANGULAR-COUPON-A';
export const FLAGS=Object.freeze({synthetic:true,physical:false,manufacturing:false,material:false,calibrated:false,biocompatible:false});
export const LIMIT=256,MAX_BYTES=131072;
const own=(o,k)=>Object.hasOwn(o,k),keys=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>own(o,x)),enc=new TextEncoder(),strict=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const fail=s=>{throw new Error(s)};
export function exactUTF8(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_BYTES)fail('Invalid or oversized UTF-8 journal.');
 const text=strict.decode(bytes),again=enc.encode(text);if(again.length!==bytes.length||again.some((v,i)=>v!==bytes[i]))fail('Non-exact UTF-8.');return text
}
export function encodeUnits(raw){
 if(typeof raw!=='string')fail('No exact stored string.');
 const b=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){const x=raw.charCodeAt(i);b[2*i]=x&255;b[2*i+1]=x>>>8}return b
}
export function decodeUnits(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length%2)fail('Invalid UTF-16LE evidence.');
 let s='';for(let i=0;i<bytes.length;i+=2)s+=String.fromCharCode(bytes[i]|bytes[i+1]<<8);return s
}
const nullEvents=new Set(['clearance-cycle','clearance-inspect','clearance-reset','slice-reset','slice-inspect','slice-next']);
export function createCodec(original){
 const {blank,action,clearance,windowMm,objectMm,modes}=original;
 if(JSON.stringify(windowMm)!=='[128,96,120]'||JSON.stringify(objectMm)!=='[106,72,88]'||JSON.stringify(modes)!=='["centered","tangent","offset"]'||action(blank(),{type:'inspect'}).report.sourceRevision!=='PASSIVE-BOX-DISPLAY-A'||SLICE_FIXTURE.id!=='BTS-F4-RECTANGULAR-COUPON-A')fail('Incorrect original fixture identity.');
 function validateEvent(e){
  if(!keys(e,['type','payload'])||typeof e.type!=='string')fail('Invalid typed event.');
  let v=e.payload;
  if(nullEvents.has(e.type)){if(v!==null)fail('Unexpected payload.')}
  else if(e.type==='clearance-select'){if(typeof v!=='string'||!modes.includes(v))fail('Invalid original clearance position.')}
  else if(e.type==='slice-orientation'){if(typeof v!=='string'||!own(ORIENTATIONS,v))fail('Invalid orthogonal orientation.')}
  else if(e.type==='slice-spacing'){if(!Number.isSafeInteger(v)||!SPACINGS.includes(v))fail('Invalid virtual spacing.')}
  else if(e.type==='slice-placement'){if(typeof v!=='string'||!PLACEMENTS.includes(v))fail('Invalid placement.')}
  else if(e.type==='slice-elevation'){if(typeof v!=='string'||!ELEVATIONS.includes(v))fail('Invalid elevation.')}
  else if(e.type==='slice-support'){if(typeof v!=='string'||!SUPPORTS.includes(v))fail('Invalid support fixture.')}
  else if(e.type==='slice-index'){if(!Number.isSafeInteger(v)||v<0)fail('Invalid logical layer.')}
  else fail('Unknown virtual action.');return {type:e.type,payload:v}
 }
 const initial=()=>({clearance:blank(),slice:defaultSlice()});
 function step(s,a){
  if(a.type.startsWith('clearance-'))return {...s,clearance:action(s.clearance,{type:a.type.slice(10),payload:a.payload})};
  return {...s,slice:sliceAction(s.slice,a)}
 }
 function checkpoint(s){
  const c=s.clearance,d=s.slice;return {clearance:{mode:c.mode,revision:c.revision,reported:c.report!==null},slice:{orientation:d.orientation,spacingUm:d.spacingUm,placement:d.placement,elevation:d.elevation,support:d.support,index:d.index,revision:d.revision,reported:d.report!==null}}
 }
 function reconstruct(events){
  if(!Array.isArray(events)||events.length>LIMIT)fail('Journal event limit.');
  let state=initial(),out=[];for(const e of events){const a=validateEvent(e);state=step(state,a);out.push(a)}
  const record={schema:SCHEMA,fixture:FIXTURE,flags:{...FLAGS},events:out,checkpoint:checkpoint(state)},raw=JSON.stringify(record);
  if(enc.encode(raw).length>MAX_BYTES)fail('Oversized canonical journal.');return {record,state,raw,sequence:out.length}
 }
 const empty=()=>reconstruct([]);
 function parseRaw(raw){
  if(raw===null){const x=empty();return {...x,raw:null}}
  if(typeof raw!=='string'||raw.length>MAX_BYTES||exactUTF8(enc.encode(raw))!==raw)fail('Malformed or non-exact stored bytes.');
  let j;try{j=JSON.parse(raw)}catch{fail('Malformed journal JSON.')}
  if(!keys(j,['schema','fixture','flags','events','checkpoint'])||j.schema!==SCHEMA||j.fixture!==FIXTURE||!keys(j.flags,Object.keys(FLAGS)))fail('Incorrect journal schema.');
  const x=reconstruct(j.events);if(x.raw!==raw)fail('Journal is not the exact canonical reconstruction.');return x
 }
 function appendRaw(raw,e){const x=parseRaw(raw);if(x.sequence===LIMIT)fail('Journal full. Explicit replacement required.');return reconstruct([...x.record.events,validateEvent(e)]).raw}
 function portable(bytes){return parseRaw(exactUTF8(bytes))}
 function exportBytes(raw){const x=parseRaw(raw);return enc.encode(x.raw??empty().raw)}
 function inspection(raw){
  const p=parseRaw(raw),c=p.state.clearance,s=p.state.slice;
  return {sequence:p.sequence,checkpoint:checkpoint(p.state),clearance:{...clearance(c.mode),mode:c.mode,windowMm,objectMm},slice:sliceResult(s),report:c.report||s.report?{clearance:c.report,slice:s.report}:null,scope:'Independent original dry clearance and authored nominal geometric slice only.'}
 }
 function reportCSV(raw){const x=parseRaw(raw);if(!x.state.slice.report)fail('No current synthetic slice report.');return sliceCSV(x.state.slice.report)}
 return Object.freeze({blankRaw:()=>empty().raw,parseRaw,appendRaw,portable,exportBytes,inspection,reportCSV})
}
// Native wrapper calls this for genuine StorageEvent only, against the exact
// captured area; a relevant delivered event invalidates even a same-value ABA.
export function sourceStorageEvent(event,area){
 return !!event&&event.isTrusted===true&&event.storageArea===area&&(event.key===KEY||event.key===null);
}
// IO methods are closures over the already captured native storage area.
// Lock release callback is supplied by native navigator.locks coordinator.
// This is cooperative exclusivity plus readback, not atomic CAS against a
// non-cooperating process.
export function createCustody(codec,io,onRetire=()=>{}){
 let phase='starting',raw=null,writer=false,graphics=true,departed=false,release=null,ticket=null,reason=null,epoch=0;const guards=new WeakSet(),replacementReads=new WeakMap();let latestRead=null;
 function clearRead(){if(latestRead){replacementReads.delete(latestRead);latestRead=null}}
 function drop(){
  const f=release;release=null;writer=false;ticket=null;clearRead();if(f)f();
 }
 function retire(why){
  if(phase==='held'||phase==='departed')return false;
  reason=why;phase=departed?'departed':'held';epoch++;drop();onRetire(why);return false;
 }
 function checked(){
  if(departed||phase==='starting'||phase==='held'||phase==='departed')return false;
  try{if(io.read()!==raw)return retire('stored bytes changed')}catch{return retire('storage unavailable')}
  return true;
 }
 function init(){
  if(phase!=='starting'||departed)return false;
  try{raw=io.read();if(raw!==null&&typeof raw!=='string')return retire('invalid storage return')}catch{return retire('storage unavailable')}
  try{codec.parseRaw(raw);phase='ready'}catch{phase='corrupt';reason='invalid stored journal; exact forensic bytes retained'}
  return true;
 }
 function grantWriter(done){
  if(typeof done!=='function')fail('Missing native lease release.');
  if(writer||release){done();return false}
  if(departed||!graphics||!checked()){done();return false}
  release=done;writer=true;return true;
 }
 function status(){if(graphics&&(phase==='ready'||phase==='corrupt'))checked();return {phase,writer:writer&&graphics&&!departed,graphics,departed,reason}}
 function snapshot(){if(!graphics||phase!=='ready'||!checked())return null;return codec.inspection(raw)}
 function liveWriter(){return graphics&&writer&&!departed&&(phase==='ready'||phase==='corrupt')&&checked()}
 function commit(next){
  if(!liveWriter())return false;
  if(next===raw)return true;
  try{io.write(next);if(io.read()!==next)return retire('write readback mismatch')}catch{return retire('write failed')}
  raw=next;phase='ready';reason=null;ticket=null;clearRead();epoch++;return true;
 }
 function dispatch(event){
  if(phase!=='ready'||!liveWriter())return false;
  const next=codec.appendRaw(raw,event);return commit(next);
 }
 function exportJournal(){if(!graphics||phase!=='ready'||!checked())return null;return codec.exportBytes(raw)}
 function captureGuard(){if(!graphics||phase!=='ready'||!checked())return null;const token=Object.freeze({raw,epoch});guards.add(token);return token}
 function matchesGuard(token){if(!token||!guards.has(token))return false;guards.delete(token);return graphics&&phase==='ready'&&token.epoch===epoch&&token.raw===raw&&checked()}
 function exportReport(){if(!graphics||phase!=='ready'||!checked())return null;return codec.inspection(raw).report}
 function exportCSV(){if(!graphics||phase!=='ready'||!checked())return null;return codec.reportCSV(raw)}
 function forensic(){if(!graphics||phase!=='corrupt'||!checked())return null;return encodeUnits(raw)}
 function makeProposal(bytes){
  let p=codec.portable(bytes);if(p.raw===null)fail('Replacement requires canonical journal bytes.');
  ticket=Object.freeze({prior:raw,next:p.raw,sequence:p.sequence});return ticket;
 }
 function prepareReplacement(bytes){if(!liveWriter())return null;clearRead();return makeProposal(bytes)}
 // Bind native async file read before awaiting external bytes. A stale or
 // discarded token must not read storage, parse bytes, or supersede consent.
 function beginReplacementRead(){
  if(!liveWriter()||typeof release!=='function')return null;
  clearRead();const token=Object.freeze({});replacementReads.set(token,{raw,epoch,release,phase});latestRead=token;return token;
 }
 function discardReplacementRead(token){if(!token||token!==latestRead)return false;clearRead();return true}
 function prepareReplacementFromRead(token,bytes){
  const bound=token&&token===latestRead&&replacementReads.get(token);if(!bound)return null;clearRead();
  if(departed||!graphics||!writer||release!==bound.release||epoch!==bound.epoch||raw!==bound.raw||phase!==bound.phase||!liveWriter())return null;
  return makeProposal(bytes);
 }
 function confirmReplacement(t){
  if(!ticket||t!==ticket)return false;
  const saved=ticket;ticket=null;if(saved.prior!==raw||!liveWriter())return false;
  const identical=saved.next===raw,done=commit(saved.next);if(done&&identical){clearRead();epoch++}return done;
 }
 function cancelReplacement(t){if(!ticket||t!==ticket)return false;ticket=null;return true}
 function notifyStorage(e,area){if(sourceStorageEvent(e,area))return retire('external storage event');return false}
 function lost(){if(departed||phase==='held'||phase==='departed')return false;graphics=false;ticket=null;clearRead();epoch++;return true}
 function restored(){if(graphics||departed||phase==='held'||phase==='departed'||!checked())return false;graphics=true;return true}
 function depart(){if(departed)return true;departed=true;phase='departed';reason='document departed';epoch++;drop();return true}
 return Object.freeze({init,grantWriter,status,snapshot,dispatch,exportJournal,captureGuard,matchesGuard,exportReport,exportCSV,forensic,prepareReplacement,beginReplacementRead,discardReplacementRead,prepareReplacementFromRead,confirmReplacement,cancelReplacement,notifyStorage,lost,restored,depart});
}
