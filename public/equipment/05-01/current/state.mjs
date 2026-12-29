// Source-bound virtual rigid stylus station. No hardware calibration or measured data.
export const SCHEMA='bts.equipment.05-01.profile-witness.v1',STORE=SCHEMA;
export const PINS=Object.freeze({deviceId:'05-01',modelSha256:'f8e8c74e0ec9bf7221a6d7a5723e0c8977e7f4af195a229b1dcea63d48347cef',solverSha256:'1a0b2a3c379362c8740252f9bd483cfd732d39a3b728f91f7ca0ee3c79a83042',exampleSha256:'15e46eaddbf535b68fed2814e3b83aeb6230363130011881f50cfa4d26a6697c'});
export const LIMIT=96,HARD_LIMIT=112,MAX_RAW=400000,MAX_SCAN_SAMPLES=80000,RECOVERY_BYTES_PER_EVENT=128;
export const SETTINGS=Object.freeze({length:[20,55000],center:[-55000,55000],points:[21,1601],radius:[1,2,12.5],range:[6.5,65.5,524,1000],speed:[20,2000],tilt:[-10,10],noise:[0,10],repeats:[1,6],direction:['forward','reverse','alternate'],level:[true,false]});
const fail=m=>{throw Error(m)},finite=(v,l,h)=>Number.isFinite(v)&&v>=l&&v<=h,byteLength=x=>new TextEncoder().encode(x).byteLength;
export function freeze(o){if(o&&typeof o==='object'){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
export function plain(o,keys,optional=[]){if(!o||typeof o!=='object'||Object.getPrototypeOf(o)!==Object.prototype||keys.some(k=>!Object.hasOwn(o,k))||Reflect.ownKeys(o).some(k=>typeof k!=='string'||(!keys.includes(k)&&!optional.includes(k))))fail('Unexpected object shape.');
 for(const k of Reflect.ownKeys(o)){const d=Object.getOwnPropertyDescriptor(o,k);if(!('value'in d)||!d.enumerable)fail('Unsafe object descriptor.')}return o}
function array(o,max){if(!Array.isArray(o)||Object.getPrototypeOf(o)!==Array.prototype||o.length>max||Reflect.ownKeys(o).length!==o.length+1)fail('Unsafe array.');for(let i=0;i<o.length;i++){const d=Object.getOwnPropertyDescriptor(o,String(i));if(!d||!('value'in d))fail('Unsafe array entry.')}return o}
export function terminal(s){return !!s&&!s.hold&&!s.power&&!s.hood&&!s.down&&!s.loaded}
function cleanupSteps(s){return Number(s.down)+Number(s.loaded&&!s.hood)+Number(s.loaded)+Number(s.hood||s.loaded)+Number(s.power)}
export function reserve(s){return terminal(s)?0:s.hold?1:cleanupSteps(s)+2}
export function empty(){return freeze({schema:SCHEMA,pins:{...PINS},events:[]})}
function initial(solver){return {...solver.initial(),power:false,hood:false,down:false,loaded:false,hold:false,receipt:null,priorReceipt:null,scanSamples:0}}
function checkResult(q){if(!q.ok)fail(q.message);return q}
function setting(k,v){
 if(typeof k!=='string'||!Object.hasOwn(SETTINGS,k))fail('Unknown setting.');
 const a=SETTINGS[k];if(['radius','range','direction','level'].includes(k)?!a.includes(v):!finite(v,...a)||(['points','repeats'].includes(k)&&!Number.isInteger(v)))fail('Setting outside the virtual model range.');
 return v
}
function simpleMap(x){plain(x,['schema','row','yFromLowerEdgeUm']);if(x.schema!=='bts.ionmill.sample.v1'||!Number.isInteger(x.row)||x.row<0||x.row>95||!finite(x.yFromLowerEdgeUm,0,100000))fail('Invalid source map metadata.');return {schema:x.schema,row:x.row,yFromLowerEdgeUm:x.yFromLowerEdgeUm}}
function surface(solver,raw){
 plain(raw,['schema','sampleId','revision','segments','edgeUm'],['provenance','reference','map']);
 if(raw.schema!==solver.SCHEMA||typeof raw.sampleId!=='string'||!Number.isSafeInteger(raw.revision))fail('Invalid surface identity.');
 const segments=array(raw.segments,1000).map(s=>{array(s,3);if(s.length!==3||s.some(x=>!finite(x,-55000,55000)))fail('Invalid segment.');return [...s]});
 const value={schema:raw.schema,sampleId:raw.sampleId,revision:raw.revision,segments,edgeUm:raw.edgeUm,provenance:raw.provenance??'Imported line'};
 if(typeof value.provenance!=='string'||value.provenance.length>180)fail('Invalid provenance.');
 if(raw.map!==undefined)value.map=simpleMap(raw.map);
 // Do not let arbitrary synthetic geometry masquerade as the source reference.
 if(raw.reference!==undefined||raw.sampleId==='SHV2318-IDEAL'){
  const std=solver.standard();if(raw.sampleId!==std.sampleId||raw.revision!==std.revision||raw.edgeUm!==std.edgeUm||JSON.stringify(segments)!==JSON.stringify(std.segments)||raw.map!==undefined)fail('Reserved reference identity requires exact standard.');
  if(raw.reference!==undefined){plain(raw.reference,Object.keys(std.reference));if(Object.keys(std.reference).some(k=>raw.reference[k]!==std.reference[k]))fail('Reference metadata altered.');}
  value.reference=std.reference;
 }
 return checkResult(solver.sample(value)).value
}
function prepareSample(solver,raw,row){
 // JSON input only; preserve relevant source line/map content and source identity.
 if(Object.getOwnPropertyDescriptor(raw??{},'schema')?.value==='bts.ionmill.result.v1'){const d=Object.getOwnPropertyDescriptor(raw,'sample');if(!d||!('value'in d))fail('Missing original sample.');raw=d.value;}
 if(Object.getOwnPropertyDescriptor(raw??{},'schema')?.value==='bts.ionmill.sample.v1'){
  const fields=['schema','sampleId','revision','nx','ny','widthMm','heightMm','thicknessNm'];
  if(!raw||Object.getPrototypeOf(raw)!==Object.prototype)fail('Unsafe map object.');
  const x={};for(const k of fields){const d=Object.getOwnPropertyDescriptor(raw,k);if(!d||!('value'in d))fail('Invalid map field.');x[k]=d.value}
  if(!Number.isSafeInteger(x.revision))fail('Invalid map revision.');array(x.thicknessNm,9216);x.thicknessNm=[...x.thicknessNm];
  if(x.sampleId==='SHV2318-IDEAL')fail('Reserved reference identity.');
  return surface(solver,checkResult(solver.sample(x,row)).value)
 }
 if(row!==undefined)fail('Row selection applies only to film maps.');
 return surface(solver,raw)
}
function command(solver,raw){
 const type=Object.getOwnPropertyDescriptor(raw??{},'type')?.value;if(typeof type!=='string')fail('Invalid action.');
 const keys={power:['type'],hood:['type'],load:['type'],tower:['type'],settings:['type','key','value'],standard:['type'],declare:['type','profile','example'],scan:['type'],hold:['type'],resume:['type'],recover:['type']}[type];
 if(!Array.isArray(keys))fail('Unknown action.');plain(raw,keys);
 if(type==='settings')return {type,key:raw.key,value:setting(raw.key,raw.value)};
 if(type==='declare'){if(typeof raw.example!=='boolean')fail('Invalid declaration mode.');return {type,profile:surface(solver,raw.profile),example:raw.example}}
 return {type}
}
function advance(solver,s,c){
 if(s.hold&&!['resume','recover'].includes(c.type))fail('Paused custody; resume or recover explicitly.');
 if(c.type==='hold'){if(s.hold||terminal(s))fail('No active custody to pause.');return {...s,hold:true}}
 if(c.type==='resume'){if(!s.hold)fail('No paused custody.');return {...s,hold:false}}
 if(c.type==='recover'){if(!s.hold)fail('Explicit recovery requires held custody.');return {...s,hold:false,down:false,loaded:false,hood:false,power:false,receipt:null}}
 if((c.type==='power'||c.type==='hood')&&s.down)fail('Raise the stylus before changing hood or power.');
 if(c.type==='load'&&s.down)fail('Raise the stylus before handling the coupon.');
 if(c.type==='declare'||c.type==='standard'){
  if(s.loaded||s.down||!s.hood)fail('Park the coupon and open the hood before declaring another surface.');
  const q=checkResult(solver.step(s,c.type==='standard'?'standard':'import',c.type==='declare'?{raw:c.profile,example:c.example}:undefined));
  return {...q.state,loaded:false,down:false,receipt:null}
 }
 if(c.type==='scan'){
  const cost=s.points*s.repeats;if(s.scanSamples+cost>MAX_SCAN_SAMPLES)fail('Virtual trace budget reached; return coupon, export and start a new session.');
  const q=checkResult(solver.scan(s));const receipt=freeze({schema:'bts.05-01.virtual-scan-receipt.v1',measurementPerformed:false,calibrated:false,materialChanged:false,sourcePinned:true,original:q.result});
  return {...q.state,scanSamples:s.scanSamples+cost,receipt,priorReceipt:receipt}
 }
 const q=checkResult(solver.step(s,c.type,c.type==='settings'?{[c.key]:c.value}:undefined));return {...q.state,receipt:null}
}
function bounded(solver,s,c,n){const cleanup=['hold','resume','recover'].includes(c.type)||(c.type==='tower'&&s.down)||(c.type==='load'&&s.loaded)||(c.type==='power'&&s.power)||(c.type==='hood'&&((s.hood&&!s.loaded)||(!s.hood&&s.loaded)));
 if(n>=HARD_LIMIT||n>=LIMIT&&!cleanup)fail('Ordinary journal limit. Safely return the coupon, close hood, power off, export and start fresh.');
 const next=advance(solver,s,c);if(n+1+reserve(next)>HARD_LIMIT)fail('Recovery reserve reached; use explicit held recovery.');return next}
export function engine(solver){
 if(!['initial','standard','sample','step','scan','csv'].every(k=>typeof solver[k]==='function'))fail('Original solver unavailable.');
 function replay(j){plain(j,['schema','pins','events']);plain(j.pins,Object.keys(PINS));if(j.schema!==SCHEMA||Object.keys(PINS).some(k=>j.pins[k]!==PINS[k]))fail('Source or schema mismatch.');
  array(j.events,HARD_LIMIT);let s=initial(solver),chars=byteLength(JSON.stringify({schema:SCHEMA,pins:{...PINS},events:[]}));
  for(let i=0;i<j.events.length;i++){const e=j.events[i];plain(e,['sequence','command']);if(e.sequence!==i+1)fail('Out-of-order journal.');const cmd=command(solver,e.command);s=bounded(solver,s,cmd,i);chars+=byteLength(JSON.stringify({sequence:i+1,command:cmd}))+(i?1:0);if(chars+reserve(s)*RECOVERY_BYTES_PER_EVENT>MAX_RAW)fail('Journal byte recovery reserve reached; safely close and start a new record.')}
  return freeze({...s,eventCount:j.events.length})
 }
 function serialize(j){replay(j);const raw=JSON.stringify({schema:SCHEMA,pins:{...PINS},events:j.events.map((e,i)=>({sequence:i+1,command:command(solver,e.command)}))});if(byteLength(raw)>MAX_RAW)fail('Journal byte budget reached; export before additional declarations.');return raw}
 function parse(raw){if(typeof raw!=='string'||raw.length>MAX_RAW||byteLength(raw)>MAX_RAW)fail('Invalid raw journal size.');const j=JSON.parse(raw);if(serialize(j)!==raw)fail('Noncanonical journal.');return freeze(j)}
 function append(j,c){const state=replay(j),cmd=command(solver,c);bounded(solver,state,cmd,j.events.length);const next=freeze({schema:SCHEMA,pins:{...PINS},events:[...j.events,{sequence:j.events.length+1,command:cmd}]});serialize(next);return next}
 return Object.freeze({replay,serialize,parse,append,prepareSample:(raw,row)=>prepareSample(solver,raw,row),csv:r=>solver.csv(r)})
}
