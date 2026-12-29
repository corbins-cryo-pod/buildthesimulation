// Isolated dry witness session, not a physical evaporator or manufacturing recipe.
export const SCHEMA='bts.equipment.03-01.cold-witness.v1';
export const MODEL_SHA='a249afcf5cb5c7ad90d58d2efc2847404da54ebce53e496b0765f1e6c329074a';
export const SOLVER_SHA='9b53273379937229867c6d436aad17efc0a5cb9cd4c6a239a5b63b6fa9d9cf6b';
export const STORE=SCHEMA, LIMIT=256, HARD_LIMIT=LIMIT+12, MAX_RAW=100000;
export const PINS=Object.freeze({deviceId:'03-01',modelSha256:MODEL_SHA,solverSha256:SOLVER_SHA});
export const angles=Object.freeze([0,45,60]);
const fail=m=>{throw new Error(m)};
export function freeze(o){if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
export function plain(o,keys){if(!o||typeof o!=='object'||Object.getPrototypeOf(o)!==Object.prototype||Reflect.ownKeys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail('Unexpected object shape.');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(o,k);if(!('value'in d)||!d.enumerable)fail('Unsafe object descriptor.')}return o}
function id(v){if(typeof v!=='string'||!v.trim()||v!==v.trim()||v.length>96||/[\u0000-\u001f\u007f]/.test(v))fail('Use a nonempty witness ID, at most 96 ordinary characters.');return v}
function config(solver,c){plain(c,['sampleId','diameterMm','pocket','angleDeg']);id(c.sampleId);solver.check(c);return {sampleId:c.sampleId,diameterMm:c.diameterMm,pocket:c.pocket,angleDeg:c.angleDeg}}
export function terminal(s){return !!s&&s.cover==='closed'&&s.custody==='parked'&&!s.hold}
export function reserve(s){return terminal(s)?0:s.hold?1:s.custody==='seated'?3:2}
export function empty(){return freeze({schema:SCHEMA,pins:{...PINS},events:[]})}
function initial(solver){return {cover:'closed',custody:'parked',configuration:config(solver,solver.defaults()),hold:false,observationRevision:0,receipt:null,priorReceipt:null}}
function command(cmd){
 const type=Object.getOwnPropertyDescriptor(cmd??{},'type')?.value;
 if(typeof type!=='string')fail('Unknown action.');
 const keys={configure:['type','sampleId','diameterMm'],pocket:['type','pocket'],angle:['type','angleDeg'],cover:['type'],transfer:['type'],observe:['type'],hold:['type'],resume:['type'],recover:['type']}[type];
 if(!Array.isArray(keys))fail('Unknown action.');plain(cmd,keys);
 return Object.fromEntries(keys.map(k=>[k,cmd[k]]));
}
function advance(solver,s,raw){const c=command(raw),cfg=s.configuration;
 if(s.hold&&!['resume','recover'].includes(c.type))fail('Paused witness custody. Resume explicitly before changing it.');
 if(c.type==='hold'){if(s.hold||s.cover==='closed'&&s.custody==='parked')fail('No open handling to pause.');return {...s,hold:true}}
 if(c.type==='resume'){if(!s.hold)fail('No paused handling to resume.');return {...s,hold:false}}
 if(c.type==='recover'){if(!s.hold)fail('Explicit recovery requires paused custody.');return {...s,hold:false,custody:'parked',cover:'closed',receipt:null}}
 if(c.type==='configure'){if(s.custody!=='parked')fail('Park witness before changing its declared identity or diameter.');
   const configuration=config(solver,{...cfg,sampleId:c.sampleId,diameterMm:c.diameterMm});
   if(configuration.sampleId===cfg.sampleId&&configuration.diameterMm===cfg.diameterMm)fail('Configuration unchanged.');
   return {...s,configuration,receipt:null}}
 if(c.type==='pocket'){if(s.cover!=='open'||s.custody!=='parked')fail('Open cover and park witness before selecting a pocket.');
   const configuration=config(solver,{...cfg,pocket:c.pocket});if(configuration.pocket===cfg.pocket)fail('Pocket already selected.');
   return {...s,configuration,receipt:null}}
 if(c.type==='angle'){const configuration=config(solver,{...cfg,angleDeg:c.angleDeg});if(configuration.angleDeg===cfg.angleDeg)fail('Angle already selected.');return {...s,configuration,receipt:null}}
 if(c.type==='cover'){if(s.cover==='open'&&s.custody==='seated')fail('Park the witness before replacing the passive display cover.');return {...s,cover:s.cover==='closed'?'open':'closed',receipt:null}}
 if(c.type==='transfer'){if(s.cover!=='open')fail('Lift the passive cover first.');if(s.custody==='parked'&&!solver.check(cfg).fits)fail('Oversized inert witness: no transfer committed.');
   return {...s,custody:s.custody==='parked'?'seated':'parked',receipt:null}}
 if(c.type==='observe'){if(s.cover!=='open'||s.custody!=='seated')fail('Seat a fitting witness before inspecting the independent optical card.');
   const original=solver.shadow(cfg,s.observationRevision);
   return {...s,observationRevision:original.revision,priorReceipt:s.priorReceipt,receipt:freeze({schema:'bts.03-01.observation-receipt.v1',materialChanged:false,measurementPerformed:false,calibrated:false,toolOperated:false,sourcePinned:true,original})}}
 fail('Unhandled command.');
}
function bounded(solver,s,c,n){const next=advance(solver,s,c);
 const cleanup=c.type==='hold'||c.type==='resume'||c.type==='recover'||(c.type==='transfer'&&s.custody==='seated')||(c.type==='cover'&&s.cover==='open');
 if(n>=HARD_LIMIT||n>=LIMIT&&!cleanup)fail('Ordinary journal limit reached. Finish safe handling, export, then begin a fresh terminal journal.');
 if(n+1+reserve(next)>HARD_LIMIT)fail('Recovery reserve reached. Use explicit recovery to park the witness and close the cover.');
 return next
}
export function engine(solver){
 if(typeof solver.check!=='function'||typeof solver.shadow!=='function'||typeof solver.defaults!=='function')fail('Source solver is unavailable.');
 function replay(j){plain(j,['schema','pins','events']);plain(j.pins,Object.keys(PINS));if(j.schema!==SCHEMA||Object.keys(PINS).some(k=>j.pins[k]!==PINS[k]))fail('Source or schema mismatch.');
  if(!Array.isArray(j.events)||Object.getPrototypeOf(j.events)!==Array.prototype||j.events.length>HARD_LIMIT||Reflect.ownKeys(j.events).length!==j.events.length+1)fail('Invalid journal size.');
  let s=initial(solver);for(let i=0;i<j.events.length;i++){
   const d=Object.getOwnPropertyDescriptor(j.events,String(i));if(!d||!('value'in d))fail('Unsafe journal entry.');const e=d.value;plain(e,['sequence','command']);if(e.sequence!==i+1)fail('Out-of-order journal.');
   const c=command(e.command);
   s=bounded(solver,s,c,i);if(s.receipt&&c.type==='observe')s={...s,priorReceipt:s.receipt};
  }
  return freeze({...s,sequence:j.events.length,fit:solver.check(s.configuration)})
 }
 function serialize(j){replay(j);return JSON.stringify({schema:SCHEMA,pins:{...PINS},events:j.events.map((e,i)=>({sequence:i+1,command:command(e.command)}))})}
 function parse(raw){if(typeof raw!=='string'||raw.length>MAX_RAW)fail('Invalid raw journal size.');const j=JSON.parse(raw);const st=replay(j);
  if(serialize(j)!==raw)fail('Noncanonical journal.');return freeze(j)}
 function append(j,c){const state=replay(j),cmd=command(c);bounded(solver,state,cmd,j.events.length);
  const next=freeze({schema:SCHEMA,pins:{...PINS},events:[...j.events,{sequence:j.events.length+1,command:cmd}]});replay(next);return next}
 return Object.freeze({replay,serialize,parse,append})
}
