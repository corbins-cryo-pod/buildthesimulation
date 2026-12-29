import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,SAMPLE,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>!!b&&JSON.stringify(a)===JSON.stringify(b);
const BONDS=Object.freeze(['B1','B2','B3']);
const FIXED=freeze([[0,0,0],[.1,30,.08],[.2,60,.16],[.3,107,.25],[.4,140,.32],[.5,164,.062],[.6,178,.011],[.7,190,0]]);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function normalize(a){
 req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');
 const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');
 switch(d.value){
 case 'engage':case 'park':case 'replay':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'seat':exact(a,['type','seated']);req(typeof a.seated==='boolean','Boolean custody required.');return {type:'seat',seated:a.seated};
 case 'select':exact(a,['type','bondId']);req(BONDS.includes(a.bondId),'Unknown original bond ID.');return {type:'select',bondId:a.bondId};
 default:throw Error('Unknown station action.');
 }
}
export const terminalSteps=s=>Number(s.engaged);
export const terminal=s=>!!s&&!s.hold&&!s.engaged;
export const terminalAction=s=>s.engaged?{type:'park'}:null;
export const heldTerminalOnly=s=>!!s?.hold&&terminalSteps(s)>0&&LIMIT.events-s.revision-1<terminalSteps(s)+2;
export const canEngage=s=>!!s&&!s.hold&&s.seated&&!s.engaged&&s.assembly.revision===0&&s.assembly.bonds.find(b=>b.id===s.selected)?.state==='connected';
export const canReplay=s=>!!s&&!s.hold&&s.seated&&s.engaged&&s.assembly.revision===0&&s.assembly.bonds.find(b=>b.id===s.selected)?.state==='connected';
const reserve=s=>{req(s.revision+terminalSteps(s)+(s.hold?1:2)<=LIMIT.events,'Journal reserved for ordered return and graphics hold.');return freeze(s)};
export function createModel(solver,reference,example){
 req(solver?.fixture?.sampleId===SAMPLE.sampleId&&solver.fixture.bonds.map(x=>x.id).join(',')===BONDS.join(',')&&same(solver.template,FIXED)&&solver.maxN===.980665&&reference?.cases?.length===5,'Original fixed source fixture mismatch.');
 const base=freeze(solver.initial()),exampleCheck=solver.replay(base,'B1',solver.template,'wire-break');
 req(base.revision===0&&base.parentRevision===null&&base.bonds.every(x=>x.state==='connected')&&exampleCheck.ok&&same(exampleCheck.event,example),'Original B1 exact example mismatch.');
 const initial=()=>freeze({revision:0,seated:true,engaged:false,selected:'B1',hold:false,assembly:base,receipt:null});
 const verifiedReceipts=new WeakSet();
 function exactReplay(bondId){
  const result=solver.replay(base,bondId,solver.template,'wire-break');req(result.ok,'Original fixed replay unavailable.');
  const e=result.event;
  req(e.sampleId===SAMPLE.sampleId&&e.bondId===bondId&&e.parentRevision===0&&e.revision===1&&e.provenance.measured===false&&e.classification==='wire-break'&&same(e.trace.samples,FIXED)&&same(e.preTest,base)&&e.postTest.revision===1&&e.postTest.parentRevision===0&&e.postTest.bonds.length===3&&e.postTest.bonds.every((b,i)=>b.id===base.bonds[i].id&&same(b.pads,base.bonds[i].pads)&&b.state===(b.id===bondId?'invalidated':'connected'))&&e.peak.forceN===.32&&e.peak.timeS===.4&&e.peak.displacementUm===140&&e.peak.index===4,'Original fixed replay invariant failed.');
  return freeze(e)
 }
 function receiptFor(s,e){
  const out=freeze({schema:'bts.08-06.synthetic-pull-input.v1',deviceId:DEVICE,sample:SAMPLE,bondId:e.bondId,sessionRevision:s.revision+1,parentAssemblyRevision:0,assemblyRevision:1,
  sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,exampleSHA256:ORIGINAL.example.sha256,trace:'original eight fixed samples',annotation:'wire-break',
  measured:false,mechanicalStrengthQualified:false,materialModified:false,physicalBondCreated:false,measuredElectricalContinuity:false,authority:'Exact synthetic input and lineage. Full numerical fixed-source replay is separately rendered, never used as canonical restore data.'});
  verifiedReceipts.add(out);return out
 }
 function apply(s,input){
  const a=normalize(input),next={...s,revision:s.revision+1};req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');next.hold=true;return reserve(next)}
  if(a.type==='recover'){req(s.hold&&!heldTerminalOnly(s),'Held terminal return required first.');next.hold=false;return terminal(next)?freeze(next):reserve(next)}
  if(s.hold)req(heldTerminalOnly(s)&&same(a,terminalAction(s)),'Graphics hold; recover explicitly or park hook in ordered return.');
  switch(a.type){
   case 'seat':req(!s.engaged&&s.seated!==a.seated,'Park hook before moving same coupon, or custody already selected.');next.seated=a.seated;break;
   case 'select':req(s.seated&&!s.engaged&&s.selected!==a.bondId,'Seat same coupon and park hook before moving the original fixture.');next.selected=a.bondId;break;
   case 'engage':req(canEngage(s),'Seat same coupon and select one intact link in the unused virtual fixture.');next.engaged=true;break;
   case 'park':req(s.engaged,'Hook already parked.');next.engaged=false;break;
   case 'replay':{req(canReplay(s),'One guarded fixed synthetic replay per fresh journal; no physical pull.');const e=exactReplay(s.selected);next.assembly=e.postTest;next.receipt=receiptFor(s,e);next.engaged=false;break}
   default:throw Error('Unknown action.');
  }
  return reserve(next)
 }
 function replay(events){
  req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');const ds=Object.getOwnPropertyDescriptors(events);req(Object.getPrototypeOf(events)===Array.prototype&&Reflect.ownKeys(ds).length===events.length+1&&Array.from({length:events.length},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense exact data journal required.');
  let snapshot=initial();const out=[];for(const a of events){const n=normalize(a);snapshot=apply(snapshot,n);out.push(freeze(n))}
  return freeze({schema:SCHEMA,deviceId:DEVICE,sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,manifestSHA256:ORIGINAL.manifest.sha256,exampleSHA256:ORIGINAL.example.sha256,events:out,snapshot})
 }
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','sourceSHA256','solverSHA256','referenceSHA256','manifestSHA256','exampleSHA256','events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.sourceSHA256===ORIGINAL.geometry.sha256&&v.solverSHA256===ORIGINAL.solver.sha256&&v.referenceSHA256===ORIGINAL.reference.sha256&&v.manifestSHA256===ORIGINAL.manifest.sha256&&v.exampleSHA256===ORIGINAL.example.sha256,'Wrong source or station.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function diagnostic(receipt){req(verifiedReceipts.has(receipt)&&receipt.schema==='bts.08-06.synthetic-pull-input.v1'&&receipt.solverSHA256===ORIGINAL.solver.sha256&&receipt.sample.sampleId===SAMPLE.sampleId,'Exact synthetic input receipt required.');const event=exactReplay(receipt.bondId);return freeze({schema:'bts.08-06.live-fixed-replay-diagnostic.v1',receipt,event,scope:'Current runtime original fixed-source replay. No live transducer, strength, test qualification or real bond; not a canonical restore file.',physicalMeasurement:false,mechanicalStrengthQualified:false,materialModified:false,physicalBondCreated:false,measuredElectricalContinuity:false})}
 const reportCSV=r=>solver.csv(diagnostic(r).event);
 function session({raw=null,rawKnown=true,authority=()=>false,holdAuthority=authority,write}={}){
  let value=rawKnown?raw:null,record=null,invalid=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{record=value===null?replay([]):parse(value)}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars}
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,oversize,failed,readOnly:!rawKnown||invalid||failed||!authority()});
  function commit(text,expected=value){const parsed=parse(text);try{req(typeof write==='function','Persistence unavailable.');write(text,expected)}catch(e){failed=true;throw e}value=text;record=parsed;invalid=false;oversize=false;repair=null;return view()}
  function dispatch(a){req(authority()&&rawKnown&&!invalid&&!failed,'Inspection only; no current active writer.');const n=normalize(a);req(n.type!=='lost','Graphics loss is host event.');return commit(serialize([...record.events,n]))}
  function lose(){if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold||terminal(record.snapshot)&&record.events.length>LIMIT.events-2)return view();try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}}
  function repairToken(){req(authority()&&rawKnown&&invalid&&!oversize&&!failed,'Known invalid repair requires authority.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null){req(authority()&&rawKnown&&!failed&&confirmed===true&&expected===value,'Explicit fresh replacement required.');if(invalid)req(!oversize&&repair===token&&repair?.raw===value,'Separate invalid raw repair confirmation required.');else req(terminal(record.snapshot),'Park the same hook before explicit session replacement.');return commit(text,expected)}
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value})
 }
 return Object.freeze({initial,apply,replay,serialize,parse,session,diagnostic,reportCSV,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT,SAMPLE,BONDS};
