// Single writer, exact forensic export, explicit transactional import/repair.
import {terminal} from "./state.mjs";
export const KEY="bts.instrument.11-10.current.v1";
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
export async function verified(url,expected,admit=()=>{}){
 admit();const r=await fetch(url,{cache:"no-store"});admit();if(!r.ok)throw Error("Source unavailable "+r.status);
 const bytes=await r.arrayBuffer();admit();const actual=await digest(bytes);admit();if(actual!==expected)throw Error("Source digest mismatch: "+url);
 return bytes;
}
// Import the same immutable bytes whose digest was checked, not a second
// network response. The original module is self-contained.
export async function verifiedModule(bytes,expected,{importModule=url=>import(url),urls=URL,admit=()=>{}}={}){
 admit();const exact=new Uint8Array(bytes).slice();const actual=await digest(exact);admit();
 if(actual!==expected)throw Error("Module digest mismatch");
 const url=urls.createObjectURL(new Blob([exact],{type:"text/javascript"}));
 try{admit();const module=await importModule(url);admit();return module}finally{urls.revokeObjectURL(url)}
}
// Browser dispatch of a synthetic event is not actual WebGL loss/recovery.
export function blockSyntheticContextEvent(e){if(e.isTrusted!==true)e.stopImmediatePropagation()}
// Three installs its own event listeners; block every event that is not
// consistent with native state and one genuinely observed loss before it.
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
export function createContextLifecycle({isLost,onLost,onRestored}){
 let observedLoss=false;
 return Object.freeze({
  lost(e){if(e.isTrusted!==true||!isLost())return false;e.preventDefault();if(observedLoss)return false;observedLoss=true;onLost();return true},
  restored(e){if(e.isTrusted!==true||isLost()||!observedLoss)return false;observedLoss=false;return onRestored()}
 })
}
// localStorage contains UTF-16 code units, not a UTF-8 file. This binary form
// preserves even unpaired surrogate code units without replacement or normalization.
export function forensicBytes(raw){
 if(typeof raw!=="string")throw Error("No stored text available");
 const bytes=new Uint8Array(raw.length*2),view=new DataView(bytes.buffer);
 for(let i=0;i<raw.length;i++)view.setUint16(i*2,raw.charCodeAt(i),true);
 return bytes;
}
// Native file bytes must already be exact UTF-8 canonical text; no BOM or
// conversion of damaged code units into a replacement input.
export function exactPortableText(buffer){
 const bytes=new Uint8Array(buffer),text=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes),encoded=new TextEncoder().encode(text);
 if(text.charCodeAt(0)===0xfeff||encoded.length!==bytes.length||encoded.some((v,i)=>v!==bytes[i]))throw Error("Exact UTF-8 canonical file required");
 return text;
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
  if(repair?!repairable():!writable()||!terminal(envelope.state))throw Error(repair?"Explicit repair requires the original damaged record and active writer":"Current teaching record is not eligible for replacement");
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
  acquire(){if(!alive||owned||fault==="storage")return false;try{checkRaw()}catch{return false}owned=true;bump();return true},
  release(){if(owned){owned=false;bump()}},
  lose(){alive=false;owned=false;bump()},
  restore(){if(fault==="storage")return false;try{checkRaw()}catch{return false}alive=true;bump();return true},
  verifyCurrent(){if(!known)return false;try{checkRaw();return true}catch{return false}},
  external(){unknown(Error("External storage event; reload required"))},
  act(type,p=null){if(!writable())throw Error("Read-only: "+(error||"writer lease or context absent"));return commit(machine.append(envelope,type,p));},
  beginImport,prepareImport,commitImport,completeImport,
  export(){if(!known)throw Error("Stored record unavailable");checkRaw();return raw===null?JSON.stringify(envelope):raw;}
 });
}
export async function acquireLease(session,onChange,locks=globalThis.navigator?.locks,eligible=()=>true){
 if(!locks){onChange("Web Locks unavailable; inspection only");return ()=>{};}
 let unlock;const release=new Promise(resolve=>unlock=resolve);
 let ready;const acquired=new Promise(resolve=>ready=resolve);let active=false;
 const end=()=>{if(active){active=false;session.release();unlock()}};
 locks.request(KEY,{ifAvailable:true,mode:"exclusive"},async lock=>{
  if(!lock){onChange("Another station tab owns the writer lease");ready();return;}
  if(!eligible()){ready();return;}
  active=session.acquire();onChange(session.error||(active?"Exclusive writer lease":"Writer refused"));ready();
  try{if(active)await release}finally{if(active){end();onChange("Writer released")}}
 }).catch(e=>{end();onChange("Lease refused: "+e.message);ready()});
 await acquired;
 return end;
}
// A late resolved old lock request cannot replace a current release closure.
// Only one request is pending; a context transition cancels its eligibility.
export function createLeaseSlot(session,eligible,onChange,request=acquireLease){
 let current=null,pending=null,generation=0;
 async function acquire(){
  if(current||!eligible())return;
  const epoch=generation;
  if(pending){await pending;if(generation===epoch)return acquire();return}
  const allowed=()=>generation===epoch&&eligible();
  const task=request(session,msg=>{if(allowed())onChange(msg)},undefined,allowed);pending=task;
  try{const end=await task;if(allowed())current=end;else end()}finally{if(pending===task)pending=null}
 }
 function release(){generation++;const end=current;current=null;session.release();end?.()}
 return Object.freeze({acquire,release})
}
