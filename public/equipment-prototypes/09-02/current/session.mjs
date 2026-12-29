// Single writer, exact forensic export, explicit transactional import/repair.
import {terminal,freeze} from "./state.mjs";
// Keep one station-specific slot. Unsupported raw is forensic repair-only,
// never an invisible fresh session or silent migration.
export const KEY="bts.instrument.09-02.current.v1";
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
 // The cached envelope/raw remain only for deterministic internal replay and
 // CAS diagnostics. A denied or changed live record is never published as
 // saved state, never exported to the operator, and never adopted here.
 let unknown=false,blocked=false,denied=false;
 const tokens=new WeakSet(),preparedTokens=new WeakSet(),fixtureTokens=new WeakSet();
 const bump=()=>{epoch++};
 function storageHold(message,accessDenied=false){
  blocked=true;unknown=true;denied=denied||accessDenied;owned=false;fault="storage";error=message;bump();
 }
 function load(){
  if(blocked)return;
  bump();fault="";corrupt=false;known=false;unknown=false;error="";raw=null;envelope=machine.make();
  try{raw=storage.getItem(key);known=true}
  catch(e){storageHold("Storage read refused: "+e.message,true);return}
  if(raw!==null){try{envelope=machine.parse(raw)}catch(e){corrupt=true;unknown=true;fault="corrupt";error="Stored record refused; original retained. "+e.message}}
 }
 load();
 const writable=()=>owned&&alive&&!fault&&!unknown&&!blocked;
 const readableCorrupt=()=>corrupt&&known&&!blocked&&raw!==null;
 const repairable=()=>owned&&alive&&fault==="corrupt"&&readableCorrupt();
 const exportable=()=>known&&!blocked;
 function checkRaw(){
  if(blocked||!known)throw Error(error||"Stored record unavailable");
  let observed;
  try{observed=storage.getItem(key)}
  catch(e){storageHold("Storage hold: "+e.message,true);throw Error(error)}
  if(observed!==raw){storageHold("Storage hold: Storage changed outside lease");throw Error(error)}
  return observed;
 }
 function verifyCurrent(){try{checkRaw();return true}catch{return false}}
 function commit(next,repair=false){
  if(!(repair?repairable():writable()))throw Error("Read-only: "+(error||"writer lease or context absent"));
  checkRaw();
  const encoded=JSON.stringify(next);
  try{storage.setItem(key,encoded)}
  catch(e){
   // A synchronous failed write may leave the exact prior record intact (e.g.
   // quota). Prove that before retaining inspection state; uncertain or denied
   // readback is instead sticky unknown with no cached operator export.
   try{checkRaw()}catch{throw Error(error)}
   fault="storage";error="Storage hold: "+e.message;bump();throw Error(error);
  }
  let checked;
  try{checked=storage.getItem(key)}
  catch(e){storageHold("Storage hold: verification read refused: "+e.message,true);throw Error(error)}
  if(checked!==encoded){storageHold("Storage hold: Storage verification failed");throw Error(error)}
  envelope=next;raw=encoded;known=true;corrupt=false;unknown=false;fault="";error="";bump();return envelope;
 }
 function checkToken(token){
  if(!token||!tokens.has(token)||token.epoch!==epoch||token.raw!==raw||token.envelope!==envelope||token.owned!==owned||token.alive!==alive)throw Error("Import canceled: station changed while reading the file");
  if(token.repair?!repairable():!writable()||!terminal(envelope.state))throw Error("Import canceled: current station not eligible");
  checkRaw();
 }
 function beginImport(repair=false){
  if(repair?!repairable():!writable()||!terminal(envelope.state))throw Error(repair?"Explicit repair requires the original damaged record and active writer":"Raise probes, disconnect all leads and switch to standby before replacing the session");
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
  const prepared=Object.freeze({token,next});preparedTokens.add(prepared);return prepared;
 }
 function commitImport(prepared,{confirmed=false,contextReady=()=>false}={}){
  if(confirmed!==true)throw Error("Explicit replacement confirmation required");
  if(!prepared||!preparedTokens.has(prepared))throw Error("Validated replacement required");
  if(typeof contextReady!=="function"||!contextReady())throw Error("Import canceled: rendering context unavailable");
  checkToken(prepared.token);tokens.delete(prepared.token);preparedTokens.delete(prepared);
  return commit(prepared.next,prepared.token.repair);
 }
 function prepareFixture(token,text,{contextReady=()=>false}={}){
  if(!contextReady()||token?.repair)throw Error("Fixture import requires live safe terminal");
  checkToken(token);if(typeof text!=="string"||text.length>6000)throw Error("Fixture file exceeds contract");
  let source;try{source=JSON.parse(text)}catch{throw Error("Fixture JSON not readable")};
  const fixture=machine.normalizeFixture(source);machine.append(envelope,"import",fixture);
  if(!contextReady())throw Error("Fixture import canceled: context unavailable");checkToken(token);
  const prepared=Object.freeze({token,fixture:freeze(machine.normalizeFixture(fixture))});fixtureTokens.add(prepared);return prepared;
 }
 function commitFixture(prepared,{confirmed=false,contextReady=()=>false}={}){
  if(confirmed!==true||!contextReady()||!prepared||!fixtureTokens.has(prepared))throw Error("Explicit current fixture replacement required");
  checkToken(prepared.token);fixtureTokens.delete(prepared);tokens.delete(prepared.token);
  return commit(machine.append(envelope,"import",prepared.fixture));
 }
 function completeImport(token,rawImport,options={}){
  if(options.confirmed!==true)throw Error("Explicit replacement confirmation required");
  return commitImport(prepareImport(token,rawImport,options),options);
 }
 return Object.freeze({
  get envelope(){return envelope},get error(){return error},get writable(){return writable()},
  get corrupt(){return corrupt},get readableCorrupt(){return readableCorrupt()},get canRepair(){return repairable()},
  get unknown(){return unknown},get storageBlocked(){return blocked},get storageDenied(){return denied},
  get leaseHeld(){return owned},get leaseEligible(){return !blocked},
  get canImport(){return writable()&&terminal(envelope.state)},get canExport(){return exportable()},
  verifyCurrent,
  acquire(){if(!alive||!verifyCurrent())return false;if(!owned){owned=true;bump()}return true},
  release(){if(owned){owned=false;bump()}},lose(){if(alive){alive=false;bump()}},
  restore(){if(!verifyCurrent())return false;if(!alive){alive=true;bump()}return true},
  external(){storageHold("External storage event; saved custody unknown; reload required")},
  accessDenied(message){storageHold("Storage read refused: "+message,true)},
  act(type,p=null){if(!writable())throw Error("Read-only: "+(error||"writer lease or context absent"));return commit(machine.append(envelope,type,p));},
  beginImport,prepareImport,commitImport,completeImport,prepareFixture,commitFixture,

  exportCurrent(){if(!exportable())throw Error(error||"Stored record unavailable");const observed=checkRaw();return observed===null?JSON.stringify(envelope):observed;}
 });
}
export async function acquireLease(session,onChange,locks=globalThis.navigator?.locks){
 if(!session.leaseEligible){onChange(session.error||"Saved state unknown; reload required");return ()=>{};}
 if(!locks){onChange("Web Locks unavailable; inspection only");return ()=>{};}
 let unlock;const release=new Promise(resolve=>unlock=resolve);
 let ready;const acquired=new Promise(resolve=>ready=resolve);
 locks.request(KEY,{ifAvailable:true,mode:"exclusive"},async lock=>{
  if(!lock){onChange("Another station tab owns the writer lease");ready();return;}
  const owned=session.acquire();onChange(session.error||(owned?"Exclusive writer lease":"Writer acquisition refused"));ready();
  if(!owned||!session.leaseEligible){session.release();return;}
  try{await release}finally{session.release();onChange(session.error||"Writer released")}
 }).catch(e=>{onChange("Lease refused: "+e.message);ready()});
 await acquired;
 return ()=>{session.release();unlock()};
}

// The renderer's own event handlers do not check trust or the actual native GL
// state. Capture before its construction, prevent synthetic/inconsistent events
// from reaching those handlers, and bind app acceptance to that exact event.
export function installContextGate(canvas,getGL){
 let observedLoss=false;const permitted=new WeakSet();
 const check=(event,losing)=>{
  let nativeLost=null;try{const gl=getGL();if(gl)nativeLost=gl.isContextLost()}catch{}
  if(event.isTrusted!==true||nativeLost!==losing||(losing?observedLoss:!observedLoss)){event.stopImmediatePropagation();return}
  observedLoss=losing;permitted.add(event);
 };
 canvas.addEventListener("webglcontextlost",e=>check(e,true),{capture:true});
 canvas.addEventListener("webglcontextrestored",e=>check(e,false),{capture:true});
 return Object.freeze({accepted:e=>permitted.has(e)});
}
