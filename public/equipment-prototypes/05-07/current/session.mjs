// Single writer, exact forensic export, explicit transactional import/repair.
import {terminal} from "./state.mjs";
export const KEY="bts.instrument.05-07.current.v1";
// Storage.clear() sends key === null to other documents of that storage
// area. Treat it as an external current-record mutation, not as a new
// default or a successful transfer.
export function isLocalStorageMutation(event,area,key=KEY){
 return !!event&&event.isTrusted===true&&(event.key===key||event.key===null)&&event.storageArea===area;
}
// Never reveal a previously held framebuffer for unknown custody until a
// successful neutral/canonical draw in a currently healthy renderer.
export function canRevealHeldCanvas(drawn,contextReady){return drawn===true&&contextReady===true}
export async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(b=>b.toString(16).padStart(2,"0")).join("")}
export async function verified(url,expected){
 const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw Error("Source unavailable "+r.status);
 const bytes=await r.arrayBuffer();if(await digest(bytes)!==expected)throw Error("Source digest mismatch: "+url);
 return bytes;
}
// localStorage contains UTF-16 code units, not a UTF-8 file. This binary form
// preserves even unpaired surrogate code units without replacement or normalization.
export function forensicBytes(raw){
 if(typeof raw!=="string")throw Error("No stored text available");
 const bytes=new Uint8Array(raw.length*2),view=new DataView(bytes.buffer);
 for(let i=0;i<raw.length;i++)view.setUint16(i*2,raw.charCodeAt(i),true);
 return bytes;
}
export function storeSession(machine,storage,key=KEY){
 let owned=false,alive=true,fault="",corrupt=false,envelope,raw=null,known=false,error="",epoch=0;
 const tokens=new WeakSet(),preparedTokens=new WeakSet();
 const bump=()=>{epoch++};
 function load(){
  bump();fault="";corrupt=false;known=false;error="";raw=null;envelope=machine.make();
  try{raw=storage.getItem(key);known=true}
  catch(e){unknown(e);error="Storage read refused: "+e.message;return}
  if(raw!==null){try{envelope=machine.parse(raw)}catch(e){corrupt=true;fault="corrupt";error="Stored record refused; original retained. "+e.message}}
 }
 load();
 const writable=()=>owned&&alive&&!fault;
 const repairable=()=>owned&&alive&&fault==="corrupt"&&corrupt&&known&&raw!==null;
 function unknown(e){known=false;raw=null;corrupt=false;fault="storage";owned=false;error="Storage hold: "+e.message;bump()}
 function checkRaw(){
  try{if(!known||storage.getItem(key)!==raw)throw Error("Storage changed outside lease")}
  catch(e){unknown(e);throw Error(error)}
 }
 function commit(next,repair=false){
  if(!(repair?repairable():writable()))throw Error("Read-only: "+(error||"writer lease or context absent"));
  checkRaw();
  try{
   const encoded=JSON.stringify(next);storage.setItem(key,encoded);
   if(storage.getItem(key)!==encoded)throw Error("Storage verification failed");
   envelope=next;raw=encoded;known=true;corrupt=false;fault="";error="";bump();return envelope;
  }catch(e){unknown(e);throw Error(error)}
 }
 function checkToken(token){
  if(!token||!tokens.has(token)||token.epoch!==epoch||token.raw!==raw||token.envelope!==envelope||token.owned!==owned||token.alive!==alive)throw Error("Import canceled: station changed while reading the file");
  if(token.repair?!repairable():!writable()||!terminal(envelope.state))throw Error("Import canceled: current station not eligible");
  checkRaw();
 }
 function beginImport(repair=false){
  if(repair?!repairable():!writable()||!terminal(envelope.state))throw Error(repair?"Explicit repair requires the original damaged record and active writer":"Return the coupon to staging, insert drawer, close shield, park stage, raise probes, disconnect ideal source and release hold before replacing");
  checkRaw();
  const token=Object.freeze({epoch,raw,envelope,owned,alive,repair:repair===true});tokens.add(token);return token;
 }
 function prepareImport(token,rawImport,{contextReady=()=>false}={}){
  if(typeof contextReady!=="function"||!contextReady())throw Error("Import canceled: rendering context unavailable");
  checkToken(token);
  const next=machine.parse(rawImport);
  // Parsing/replay may be expensive. Revalidate exact authority after reading
  // and parsing, before asking the operator to replace or repair the record.
  if(!contextReady())throw Error("Import canceled: rendering context unavailable");
  checkToken(token);
  if(!token.repair&&JSON.stringify(next)===JSON.stringify(envelope))throw Error("Duplicate session; existing record retained");
  const prepared=Object.freeze({token,next});preparedTokens.add(prepared);return prepared;
 }
 function commitImport(prepared,{confirmed=false,contextReady=()=>false}={}){
  if(confirmed!==true)throw Error("Explicit replacement confirmation required");
  if(!prepared||!preparedTokens.has(prepared))throw Error("Validated replacement required");
  if(typeof contextReady!=="function"||!contextReady())throw Error("Import canceled: rendering context unavailable");
  checkToken(prepared.token);tokens.delete(prepared.token);preparedTokens.delete(prepared);
  return commit(prepared.next,prepared.token.repair);
 }
 function completeImport(token,rawImport,options={}){
  if(options.confirmed!==true)throw Error("Explicit replacement confirmation required");
  return commitImport(prepareImport(token,rawImport,options),options);
 }
 return Object.freeze({
  get envelope(){return envelope},get recoveredEnvelope(){return known&&!corrupt?envelope:null},get error(){return error},get writable(){return writable()},
  get corrupt(){return corrupt},get storageFault(){return fault==="storage"},get canRepair(){return repairable()},
  get canImport(){return writable()&&terminal(envelope.state)},get canExport(){return known},
  acquire(){owned=true;load()},release(){owned=false;bump()},lose(){alive=false;bump()},restore(){alive=true;bump()},
  external(){unknown(Error("External storage event; reload required"))},
  act(type,p=null){if(!writable())throw Error("Read-only: "+(error||"writer lease or context absent"));return commit(machine.append(envelope,type,p));},
  beginImport,prepareImport,commitImport,completeImport,
  export(){if(!known)throw Error("Stored record unavailable");checkRaw();return raw===null?JSON.stringify(envelope):raw;}
 });
}
export async function acquireLease(session,onChange,locks=globalThis.navigator?.locks){
 if(!locks){onChange("Web Locks unavailable; inspection only");return ()=>{};}
 let unlock;const release=new Promise(resolve=>unlock=resolve);
 let ready;const acquired=new Promise(resolve=>ready=resolve);
 locks.request(KEY,{ifAvailable:true,mode:"exclusive"},async lock=>{
  if(!lock){onChange("Another station tab owns the writer lease");ready();return;}
  session.acquire();onChange(session.error||"Exclusive writer lease");ready();
  try{if(!session.storageFault)await release}finally{session.release();onChange("Writer released")}
 }).catch(e=>{onChange("Lease refused: "+e.message);ready()});
 await acquired;
 return ()=>{session.release();unlock()};
}
