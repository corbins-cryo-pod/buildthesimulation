import {DEVICE,KEY,SCHEMA,LEGACY_SCHEMA,ORIGINAL,PORTABLE_RECEIPTS,LIMIT,AOI,SAMPLE,freeze,assertVerifiedReceipts} from './identity.mjs';
const req=(v,m)=>{if(!v)throw Error(m)};
function data(o,keys){
 req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Expected plain action.');
 const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data action fields.');
 return o;
}
function normalize(a){
 req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Expected plain action.');
 const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');
 const type=d.value;
 switch(type){
 case 'pick':case 'seat':case 'lift':case 'return':case 'align':case 'park':case 'acquire':case 'lost':case 'recover':data(a,['type']);return {type};
 case 'power':case 'vacuum':data(a,['type','on']);req(typeof a.on==='boolean','Expected boolean.');return {type,on:a.on};
 case 'pull':case 'release':data(a,['type','side']);req(['source','detector'].includes(a.side),'Unknown side.');return {type,side:a.side};
 case 'index':data(a,['type','side','angle']);req(['source','detector'].includes(a.side)&&AOI.includes(a.angle),'Invalid detent.');return {type,side:a.side,angle:a.angle};
 case 'fit':
  data(a,['type','mode','angle']);req(a.mode==='combined'&&a.angle===null||a.mode==='single'&&AOI.slice(0,3).includes(a.angle),'Invalid fit mode.');return {type,mode:a.mode,angle:a.angle};
 default:throw Error('Unknown station action.');
 }
}
export const initial=()=>freeze({revision:0,custody:'tray',mountSeq:0,power:false,vacuum:false,stage:'parked',source:70,detector:70,sourcePulled:false,detectorPulled:false,hold:false,captureSeq:0,captures:{65:null,70:null,75:null},report:null,archive:null});
export const locked=s=>!s.sourcePulled&&!s.detectorPulled;
export const reflection=s=>!!s&&!s.hold&&s.power&&s.custody==='seated'&&s.vacuum&&s.stage==='aligned'&&locked(s)&&s.source===s.detector&&s.source!==90;
export const straight=s=>!!s&&!s.hold&&s.power&&s.custody==='tray'&&s.stage==='parked'&&locked(s)&&s.source===90&&s.detector===90;
export const terminalSteps=s=>Number(s.power)+Number(s.sourcePulled)+Number(s.detectorPulled)+Number(s.stage!=='parked')+Number(s.vacuum)+(s.custody==='seated'?2:s.custody==='held'?1:0);
export const terminal=s=>!!s&&!s.hold&&terminalSteps(s)===0;
export const terminalAction=s=>{
 if(s.power)return {type:'power',on:false};
 if(s.sourcePulled)return {type:'release',side:'source'};
 if(s.detectorPulled)return {type:'release',side:'detector'};
 if(s.stage!=='parked')return {type:'park'};
 if(s.vacuum)return {type:'vacuum',on:false};
 if(s.custody==='seated')return {type:'lift'};
 if(s.custody==='held')return {type:'return'};
 return null;
};
export const heldTerminalOnly=s=>!!s?.hold&&terminalSteps(s)>0&&LIMIT.events-s.revision-1<terminalSteps(s)+2;
const same=(a,b)=>!!b&&JSON.stringify(a)===JSON.stringify(b);
function reserve(s){req(s.revision+terminalSteps(s)+(s.hold?1:2)<=LIMIT.events,'Journal reserved for ordered terminal custody and graphics hold.');return freeze(s)}
function clearReport(next,s){if(s.report)next.archive=s.report;next.report=null}
function blankCaptures(){return {65:null,70:null,75:null}}
export function createModel(solver,reference,receipts){
 const table=assertVerifiedReceipts(receipts);
 req(solver&&typeof solver.validate==='function'&&typeof solver.fit==='function','Exact verified solver required.');
 solver.validate(reference);
 req(reference.sampleId===SAMPLE.id&&reference.revision===0&&reference.rows.length===81&&reference.provenance?.knownThicknessNm===123.4,'Original reference identity mismatch.');
 req(reference.stack.length===1&&reference.stack[0].n===1.46&&reference.stack[0].k===0&&reference.substrate.n===3.85&&reference.substrate.k===.03,'Original fixed-index reference mismatch.');
 const wavelengths=Array.from({length:27},(_,i)=>380+i*20);
 const sourceRows={};for(const a of AOI.slice(0,3)){
  const rows=reference.rows.filter(r=>r.angleDeg===a);
  req(rows.length===27&&rows.every((r,i)=>r.wavelengthNm===wavelengths[i]),'Exact angle/wavelength coverage mismatch.');sourceRows[a]=freeze(rows.map(r=>({...r})));
 }
 const liveMemo=new Map();
 function keyFor(mode,angle){return mode==='combined'?'combined':String(angle)}
 function exactInput(key,d){const r=table.receipts[key];req(r&&JSON.stringify(r.input)===JSON.stringify(d),'Exact finite frozen reference input mismatch.');return r}
 function fitReport(s,a,profile){
  req(reflection(s),'Fit only while the same specimen remains seated in an active reflected configuration.');
  const angles=a.mode==='combined'?[65,70,75]:[a.angle];
  req(angles.every(x=>s.captures[x]?.mountSeq===s.mountSeq),'Capture every requested angle for this mounting first.');
  const captures=angles.map(x=>s.captures[x]),rows=captures.flatMap(x=>x.rows).filter(r=>a.mode==='combined'||r.wavelengthNm===600);
  const d=freeze({schema:reference.schema,sampleId:SAMPLE.id,revision:SAMPLE.materialRevision,stack:reference.stack,substrate:reference.substrate,rows,provenance:reference.provenance});
  const key=keyFor(a.mode,a.angle),r=exactInput(key,d),portable=profile==='portable';
  req(profile!=='legacy-no-fit','Legacy no-fit authority cannot supply a fit.');
  const fit=profile==='legacy-chrome'?table.legacyChrome.receipts[key]?.fit:r.fit;
  req(fit&&fit.sampleId===SAMPLE.id&&fit.parentRevision===0&&fit.revision===1&&fit.rowCount===rows.length,'Unsupported exact legacy fit or solver report identity mismatch.');
  const authority={receiptId:r.id,tableSHA256:PORTABLE_RECEIPTS.sha256,inputSHA256:r.inputSHA256,fitSHA256:r.fitSHA256,optionsSHA256:table.optionsSHA256,options:table.options,runtime:table.authority.runtime};
  return freeze({schema:portable?'bts.alpha-se.reference-report.v2':'bts.alpha-se.reference-report.v1',deviceId:DEVICE,sample:SAMPLE,mountSeq:s.mountSeq,sessionRevision:s.revision+1,
   mode:a.mode,angles,captureRevisions:captures.map(c=>c.captureRevision),sourceSHA256:ORIGINAL.reference.sha256,solverSHA256:ORIGINAL.solver.sha256,input:d,fit,
   ...(portable?{fitAuthority:authority}:{}),
   withinReferenceInterval:a.mode==='combined'&&fit.thicknessNm>=SAMPLE.acceptanceIntervalNm[0]&&fit.thicknessNm<=SAMPLE.acceptanceIntervalNm[1],
   measuredPhysical:false,calibratedHardware:false,operationQualified:false,materialModified:false,transmissionSolved:false,provenance:portable?'Original independent synthetic characteristic-matrix reference; exact full original solver receipt from recorded finite reference authority. Current runtime recomputation is separate and never persisted.':'Original independent synthetic characteristic-matrix reference; unchanged recursive Fresnel fixed-index fit.'});
 }
 function liveDiagnostic(report){
  req(report&&report.sample?.id===SAMPLE.id&&report.sourceSHA256===ORIGINAL.reference.sha256&&report.solverSHA256===ORIGINAL.solver.sha256,'Exact original report required.');
  const key=keyFor(report.mode,report.mode==='combined'?null:report.angles[0]);exactInput(key,report.input);
  if(!liveMemo.has(key)){
   const fit=freeze(solver.fit(report.input,table.options));
   req(fit.sampleId===SAMPLE.id&&fit.parentRevision===0&&fit.revision===1&&fit.rowCount===report.input.rows.length,'Runtime diagnostic identity mismatch.');
   liveMemo.set(key,fit);
  }
  return liveMemo.get(key);
 }
 function applyWith(s,input,profile){
  const a=normalize(input),next={...s,revision:s.revision+1};
  req(s.revision<LIMIT.events,'Journal exhausted at terminal custody; export and explicitly replace.');
  if(a.type==='recover'){
   req(s.hold,'No persisted hold.');req(!heldTerminalOnly(s),'Held terminal recovery: complete ordered custody moves first.');
   const n={...next,hold:false};return terminal(n)?freeze(n):reserve(n);
  }
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');next.hold=true;next.power=false;clearReport(next,s);return reserve(next)}
  if(s.hold)req(heldTerminalOnly(s)&&same(a,terminalAction(s)),'Persisted hold; explicit recovery or indicated ordered terminal move required.');
  switch(a.type){
  case 'pick':req(s.custody==='tray'&&s.stage==='parked'&&!s.vacuum&&locked(s),'Park, release vacuum and lock both arms before taking the one specimen.');next.custody='held';break;
  case 'seat':req(s.custody==='held'&&s.stage==='parked'&&!s.vacuum&&locked(s),'Park, release vacuum and lock both arms before seating.');next.custody='seated';next.mountSeq=s.mountSeq+1;next.captures=blankCaptures();break;
  case 'lift':req(s.custody==='seated'&&s.stage==='parked'&&!s.vacuum&&locked(s),'Park, release vacuum and lock both arms before lifting the same specimen.');next.custody='held';next.captures=blankCaptures();break;
  case 'return':req(s.custody==='held'&&s.stage==='parked'&&!s.vacuum&&locked(s),'Return only the held specimen with parked stage, released vacuum and locked arms.');next.custody='tray';break;
  case 'power':req(s.power!==a.on,'Power already in requested state.');next.power=a.on;break;
  case 'vacuum':req(s.custody==='seated'&&s.stage==='parked'&&s.vacuum!==a.on,'Seated specimen and parked stage required for vacuum change.');next.vacuum=a.on;break;
  case 'pull':req(s.stage==='parked'&&!s[a.side+'Pulled']&&!s[(a.side==='source'?'detector':'source')+'Pulled'],'Park and pull one indexer at a time.');next[a.side+'Pulled']=true;break;
  case 'index':req(s.stage==='parked'&&s[a.side+'Pulled']&&s[a.side]!==a.angle,'Pull that indexer and park stage before moving its support knob.');next[a.side]=a.angle;break;
  case 'release':req(s[a.side+'Pulled'],'Indexer already released.');next[a.side+'Pulled']=false;break;
  case 'align':req(s.stage==='parked'&&s.power&&s.custody==='seated'&&s.vacuum&&locked(s)&&s.source===s.detector&&s.source!==90,'Seat and clamp, match and lock reflected angles and switch virtual power on before nominal alignment.');next.stage='aligned';break;
  case 'park':req(s.stage==='aligned','Stage already parked.');next.stage='parked';break;
  case 'acquire':{
   req(reflection(s),'Matched locked 65°/70°/75° reflection, seated clamped aligned specimen and virtual power required; 90° straight-through inspection only.');
   req(s.captureSeq<LIMIT.captures,'Capture history full; export and return to terminal custody.');
   const c=freeze({schema:'bts.alpha-se.synthetic-capture.v1',sample:SAMPLE,mountSeq:s.mountSeq,captureRevision:s.captureSeq+1,sessionRevision:s.revision+1,angleDeg:s.source,rows:sourceRows[s.source],sourceSHA256:ORIGINAL.reference.sha256,provenance:reference.provenance,measuredPhysical:false,operationQualified:false});
   next.captureSeq=c.captureRevision;next.captures={...s.captures,[s.source]:c};break;
  }
  case 'fit':next.archive=s.report??s.archive;next.report=fitReport(s,a,profile);return reserve(next);
  default:throw Error('Unsupported station action.');
  }
  clearReport(next,s);return reserve(next);
 }
 const apply=(s,input)=>applyWith(s,input,'portable');
 function permitted(s,input){
  if(!s)return false;
  try{
   const a=normalize(input);
   if(a.type==='fit'){
    if(!reflection(s)||s.revision+1+terminalSteps(s)+2>LIMIT.events)return false;
    return (a.mode==='combined'?[65,70,75]:[a.angle]).every(x=>s.captures[x]?.mountSeq===s.mountSeq);
   }
   apply(s,a);return true;
  }catch{return false}
 }
 function replay(input,profile='portable'){
  req(Array.isArray(input)&&input.length<=LIMIT.events,'Journal length invalid.');
  const ds=Object.getOwnPropertyDescriptors(input);req(Reflect.ownKeys(ds).length===input.length+1&&Object.hasOwn(ds,'length')&&Array.from({length:input.length},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense plain journal required.');
  let snapshot=initial();const events=[];for(const a of input){const n=normalize(a);snapshot=applyWith(snapshot,n,profile);events.push(freeze(n))}
  const portable=profile==='portable';
  return freeze({schema:portable?SCHEMA:LEGACY_SCHEMA,deviceId:DEVICE,sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,...(portable?{receiptTableSHA256:PORTABLE_RECEIPTS.sha256}:{}),events,snapshot});
 }
 const serialize=events=>JSON.stringify(replay(events));
 function parseInfo(raw){
  req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid session size.');
  const p=JSON.parse(raw),portable=p?.schema===SCHEMA;
  data(p,['schema','deviceId','sourceSHA256','solverSHA256','referenceSHA256',...(portable?['receiptTableSHA256']:[]),'events','snapshot']);
  req((portable||p.schema===LEGACY_SCHEMA)&&p.deviceId===DEVICE&&p.sourceSHA256===ORIGINAL.geometry.sha256&&p.solverSHA256===ORIGINAL.solver.sha256&&p.referenceSHA256===ORIGINAL.reference.sha256,'Wrong station/source identity.');
  if(portable){
   req(p.receiptTableSHA256===PORTABLE_RECEIPTS.sha256,'Wrong portable receipt identity.');
   const q=replay(p.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return {record:q,profile:'portable'};
  }
  // One exact historical authority for the entire legacy replay. Never mix
  // profiles or accept a near-match in any field, including archived fits.
  req(Array.isArray(p.events)&&p.events.length<=LIMIT.events,'Journal length invalid.');
  const profiles=p.events.some(a=>a?.type==='fit')?['legacy-chrome','legacy-node']:['legacy-no-fit'];
  for(const profile of profiles)try{const q=replay(p.events,profile);if(JSON.stringify(q)===raw)return {record:q,profile}}catch{/* unsupported historical profile */}
  throw Error('Canonical replay mismatch or unsupported exact legacy authority.');
 }
 const parse=raw=>parseInfo(raw).record;
 function session({raw=null,rawKnown=true,write,authority=()=>false,holdAuthority=authority}={}){
  let value=rawKnown?raw:null,record=null,profile=null,invalid=false,legacyUnsupported=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{const x=value===null?{record:replay([]),profile:'portable'}:parseInfo(value);record=x.record;profile=x.profile}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars;if(!oversize)try{legacyUnsupported=JSON.parse(value)?.schema===LEGACY_SCHEMA}catch{/* unrecognized invalid bytes */}}
  const legacy=()=>!!record&&record.schema===LEGACY_SCHEMA;
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,failed,legacyUnsupported,oversize,legacy:legacy(),legacyProfile:legacy()?profile:null,readOnly:!rawKnown||invalid||failed||legacy()||!authority()});
  function commit(next,expected=value){
   const checked=parseInfo(next);
   try{req(typeof write==='function','Persistence unavailable.');write(next,expected)}catch(e){failed=true;throw e}
   value=next;record=checked.record;profile=checked.profile;invalid=false;legacyUnsupported=false;oversize=false;repair=null;return view();
  }
  function dispatch(input){
   req(authority()&&rawKnown&&!invalid&&!failed&&!legacy(),'Inspection only; source, legacy read-only state or exclusive persistence unavailable.');
   const n=normalize(input);req(n.type!=='lost','Graphics loss is a host event.');req(record.events.length<LIMIT.events,'Journal exhausted at terminal custody.');
   return commit(serialize([...record.events,n]));
  }
  function lose(){
   if(!holdAuthority()||!rawKnown||invalid||failed||legacy()||record.snapshot.hold||terminal(record.snapshot)&&record.events.length>LIMIT.events-2)return view();
   try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}
  }
  function repairToken(){req(authority()&&rawKnown&&invalid&&!failed&&!legacyUnsupported&&!oversize,'Explicit known-invalid repair required; unsupported legacy or oversize raw is forensic-export only.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null,legacyRawExported=false){
   req(authority()&&rawKnown&&!failed&&confirmed===true,'Explicit replacement requires active authority and confirmation.');
   req(expected===value,'Stale replacement raw changed.');
   if(invalid)req(!legacyUnsupported&&!oversize&&repair&&token===repair&&repair.raw===value,'Explicit known-invalid repair token required; unsupported legacy or oversize raw is forensic-export only.');
   else {req(terminal(record.snapshot),'Return the same specimen to terminal custody before replacement.');req(!legacy()||legacyRawExported===true,'Export the exact legacy raw before explicit terminal replacement.');}
   parse(text);return commit(text,expected);
  }
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value});
 }
 return Object.freeze({apply,permitted,serialize,parse,session,liveDiagnostic,reference:freeze(reference),wavelengths:freeze(wavelengths)});
}
export {KEY,SCHEMA,LEGACY_SCHEMA,SAMPLE,AOI,LIMIT};
