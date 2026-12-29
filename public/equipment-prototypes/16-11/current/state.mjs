// Original authored fixture evaluation is preserved byte-for-byte. The current
// dry teaching wrapper provides exact custody, one-tool availability and replay.
export const SCHEMA="bts.wafer-handling.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({model:"f60899ee1bd513e8a66d5ba8a938c552ddbd913db57aecdc46c6074a1ee1d514",solver:"2a792e1ca9651f47149702d8efd5023cde5812175b6936600c2a30f3a299351a",plan:"e2541c695662a788c94a39d809b646a1b670c47cd23eccc70d5f6d938d72abfd",archive:"371aaf92466a60c43f95059aabdef117d2c569dbfafeaab4432130ba76d08640",verification:"5baf0e3e621ba4a946ebd6f255afb72097b330e84be4d5704350dfc4e416f570",binding:"d5877370f71d734f20b52901216278868481e018bd6e36214a42254723eae9ff",layout:"2a64a01be19505b1aca8958ad4912ef9b63d3fa8ce3eef3914eb40824aafa10b",references:"28ead4be33ac61256bb05ccf571742cd2ede73287eecb7c0f6f81450994cb3d9",historical:"487cc4a2b41cd46dc31e5054a82e501512434b2efc06a4ae9ce970f98ad2e386"});
export const FLAGS=Object.freeze({authoredDryTeaching:true,manufactured:false,physicalHandling:false,physicalClearance:false,collisionQualified:false,vacuumQualified:false,measuredGeometry:false,hardwareMotion:false,realCustody:false,crossStation:false});
export const terminal=s=>!!s&&!s.wafers.some(w=>w.siteId==="wand"),recoveryCost=s=>terminal(s)?0:1;
export function recovery(s){const w=s.wafers.find(w=>w.siteId==="wand");return w?{source:"wand",target:w.diameterMm===100?"staging-100":"cassette-150-B01"}:null}
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};
function refusal(a){const e=Error(a.message);e.attempt=freeze(a);throw e}
export function makeStation(M,archive){
 const ids=M.example().wafers.map(w=>w.id),sites=Object.keys(M.slots);
 if(ids.join()!=="W100-01,W150-01"||sites.length!==9)throw Error("Original identity drift");
 const reference=M.createStation();reference.dispatch("transfer","cassette-100-A02");reference.dispatch("transfer","small-carrier");
 if(!exact(M.exportFile(reference.read()),archive))throw Error("Original custody archive mismatch");
 function evalAction(st,type,p){
  const before=st.read();let target,origin;
  if(type==="select"){if(!ids.includes(p)||p===before.selectedId)throw Error("Choose a different known wafer");st.dispatch(type,p);return st.read()}
  if(type==="transfer"){if(!sites.includes(p))throw Error("Unknown named site");target=p;origin=before.wafers.find(w=>w.id===before.selectedId)}
  else if(type==="transferFrom"){if(!p||Object.keys(p).join()!=="source,target"||!sites.includes(p.source)||!sites.includes(p.target))throw Error("Invalid named source or target");target=p.target;origin=before.wafers.find(w=>w.siteId===p.source)}
  else throw Error("Unknown dry event");
  // Original categorical refusal takes precedence. Its rejected transient
  // attempt is never committed by this wrapper.
  const next=st.dispatch(type,p);
  if(!next.attempt?.ok)refusal(next.attempt);
  const held=before.wafers.find(w=>w.siteId==="wand");
  if(held&&origin.id!==held.id)refusal({ok:false,code:"tool-occupied",message:"One authored dry wand already holds "+held.id+". Park it before moving another wafer.",waferId:origin.id,target,occupant:held.id});
  return next
 }
 const envelope=(journal,s)=>freeze({schema:SCHEMA,station:"16-11",source:SOURCE,flags:FLAGS,journal,state:s});
 const make=()=>envelope([],M.example());
 function replay(journal){
  if(!Array.isArray(journal)||journal.length>JOURNAL_MAX)throw Error("Invalid bounded journal");
  const st=M.createStation();
  for(let i=0;i<journal.length;i++){const e=journal[i];if(!e||e.seq!==i+1||!exact(e,{seq:i+1,type:e.type,p:e.p}))throw Error("Invalid journal row");const s=evalAction(st,e.type,e.p);if(i+1+recoveryCost(s)>JOURNAL_MAX)throw Error("Reserved terminal recovery would be lost")}
  return st
 }
 function parse(raw){if(typeof raw!=="string"||raw.length>350000)throw Error("Invalid record text");const a=JSON.parse(raw),st=replay(a.journal),result=envelope(copy(a.journal),st.read());if(!exact(a,result)||raw!==JSON.stringify(result))throw Error("Canonical replay bytes or provenance differs");return result}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),st=replay(old.journal),next=evalAction(st,type,p),journal=[...old.journal,{seq:old.journal.length+1,type,p:copy(p)}];if(journal.length+recoveryCost(next)>JOURNAL_MAX)throw Error("Terminal park reserve: recover held wafer or start a new parked record.");return envelope(journal,next)}
 return Object.freeze({make,parse,append,report:s=>M.exportFile(s),slots:M.slots,poses:M.poses,targets:M.targets})
}
