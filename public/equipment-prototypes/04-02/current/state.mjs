import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,SAMPLE,CALIBRATIONS,CASES,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}

function normalize(a){req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
case 'open':case 'close':case 'load':case 'unload':case 'chuck':case 'return':case 'run':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
case 'case':exact(a,['type','id']);req(CASES.includes(a.id),'Unknown exact teaching case.');return {type:'case',id:a.id};
case 'calibration':exact(a,['type','id']);req(CALIBRATIONS.includes(a.id),'Unknown exact source table.');return {type:'calibration',id:a.id};
default:throw Error('Unknown dry virtual action.')
}}
export const returnSteps=s=>s.custody==='rest'?(s.lidOpen?1:0):s.custody==='lock'?(s.lidOpen?2:3):4;
export const terminal=s=>!!s&&!s.hold&&s.custody==='rest'&&!s.lidOpen;
const reserve=s=>{req(s.revision+returnSteps(s)+(s.hold?1:2)<=LIMIT.events,'Journal reserved for ordered same-wafer return and graphics hold/recovery.');return s};
export function createModel(science){
 const {solver,template,example,modelSource,raw}=science;
 req(solver.VERSION==='04-02-etch-v1'&&solver.EXAMPLE.sampleId===SAMPLE.id&&solver.EXAMPLE.revision===0&&solver.EXAMPLE.stack===SAMPLE.stack&&solver.EXAMPLE.waferMm===100&&modelSource.dimensions.width===1.63&&modelSource.dimensions.depth===.747&&modelSource.dimensions.height===1.592&&same(template.points.map(p=>[p.coilW,p.biasW,p.siRate,p.maskRate,p.oxideRate,p.angle]),[[600,40,80,40,1,88],[800,40,120,40,1,88],[600,80,100,80,3,90],[800,80,140,80,3,90]])&&Object.entries(raw).every(([k,v])=>same(JSON.parse(v),science[k])),'Original exact science contract mismatch.');
 const cases=freeze({'reference':{...solver.EXAMPLE},'mask-limit':{...solver.EXAMPLE,maskNm:72},'oxide-entry':{...solver.EXAMPLE,siNm:95,maskNm:500},'grid-comparison':{...solver.EXAMPLE,coilW:650,biasW:50},'outside':{...solver.EXAMPLE,coilW:900}});
 const tables=Object.freeze({'legacy-summary':solver.BASELINE,'synthetic-template':template});
 const reports=Object.fromEntries(CALIBRATIONS.map(k=>[k,Object.fromEntries(CASES.map(c=>[c,freeze(solver.runEtch(cases[c],tables[k]))]))]));
 const baseline=reports['legacy-summary'].reference,grid=reports['synthetic-template'].reference;
 req(baseline.output.totalDepthNm===190&&baseline.output.remainingMaskNm===56&&baseline.output.angleDeg===88.5&&Math.abs(baseline.output.bottomOpeningNm-example.output.bottomOpeningNm)<1e-9&&baseline.output.sampleId===SAMPLE.id&&baseline.output.revision===1&&grid.output.totalDepthNm===220&&grid.output.remainingMaskNm===80&&grid.output.angleDeg===89&&reports['legacy-summary']['mask-limit'].flag==='mask-breakthrough'&&reports['legacy-summary']['oxide-entry'].output.oxideDepthNm===1.9&&reports['legacy-summary']['grid-comparison'].output===null&&CALIBRATIONS.every(k=>reports[k].outside.output===null),'Original diagnostic invariant mismatch.');
 const snapshots=new WeakSet();
 function snapshot(revision,hold,custody,lidOpen,calibration,caseId,sampleRevision,resultFlag){const s=freeze({revision,hold,custody,lidOpen,calibration,caseId,sampleRevision,resultFlag});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,'rest',false,'legacy-summary','reference',0,null);
 function apply(s,input){
 req(snapshots.has(s),'Validated current state required.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
 const r=s.revision+1,copy=(patch={})=>snapshot(r,patch.hold??s.hold,patch.custody??s.custody,patch.lidOpen??s.lidOpen,patch.calibration??s.calibration,patch.caseId??s.caseId,patch.sampleRevision??s.sampleRevision,Object.hasOwn(patch,'resultFlag')?patch.resultFlag:s.resultFlag);
 if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy({hold:true}))}
 if(a.type==='recover'){req(s.hold&&s.custody==='rest'&&!s.lidOpen,'Return same wafer to closed rest before graphics recovery.');return copy({hold:false})}
 if(s.hold)req(a.type===({chuck:'return',lock:s.lidOpen?'unload':'open',rest:'close'})[s.custody]&&returnSteps(s)>0,'Held state permits only ordered return to rest.');
 switch(a.type){
 case 'open':req(!s.lidOpen&&s.custody!=='chuck','Only the modeled rest/lock lid may open.');return reserve(copy({lidOpen:true}));
 case 'close':req(s.lidOpen,'Lid already closed.');return reserve(copy({lidOpen:false}));
 case 'load':req(s.custody==='rest'&&s.lidOpen,'Open schematic lid before same-wafer load.');return reserve(copy({custody:'lock'}));
 case 'unload':req(s.custody==='lock'&&s.lidOpen,'Open schematic lid before returning same wafer to rest.');return reserve(copy({custody:'rest'}));
 case 'chuck':req(s.custody==='lock'&&!s.lidOpen,'Closed modeled lock required for logical chuck transfer.');return reserve(copy({custody:'chuck'}));
 case 'return':req(s.custody==='chuck'&&!s.lidOpen,'Return same wafer from logical chuck.');return reserve(copy({custody:'lock'}));
 case 'calibration':case 'case':req(terminal(s)&&s.sampleRevision===0,'Select teaching input only at closed rest of pristine virtual wafer.');req((a.type==='case'?s.caseId:s.calibration)!==a.id,'Already selected.');return reserve(copy(a.type==='case'?{caseId:a.id,resultFlag:null}:{calibration:a.id,resultFlag:null}));
 case 'run':{req(s.custody==='chuck'&&!s.lidOpen&&s.sampleRevision===0,'One modeled run only on pristine wafer at logical chuck.');const report=reports[s.calibration][s.caseId];req(report.output!==null,'Original solver refused: '+report.flag+'. No profile or specimen change.');return reserve(copy({sampleRevision:1,resultFlag:report.flag}))}
 default:throw Error('Unknown dry action.')
 }}
 const pins=()=>Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256]));
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,sampleId:SAMPLE.id,initialSampleRevision:0,...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','sampleId','initialSampleRevision',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.sampleId===SAMPLE.id&&v.initialSampleRevision===0&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact source or specimen.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');const diagnostic=reports[s.calibration][s.caseId];return freeze({sampleId:SAMPLE.id,sampleRevision:s.sampleRevision,custody:s.custody,lidOpen:s.lidOpen,caseId:s.caseId,calibration:s.calibration,input:cases[s.caseId],selectedDiagnosticFlag:diagnostic.flag,canPredict:diagnostic.output!==null,result:s.sampleRevision===1?diagnostic:null,physical:false,measured:false,holdoutVerified:false,qualified:false,scope:'Original rate-based teaching arithmetic only. No actual hardware, recipe, plasma solution, calibrated process or measurement.'})}
 function resultExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)).snapshot.sampleRevision===1,'Run original model first.');const s=record.snapshot;return freeze({schema:'bts.04-02.runtime-diagnostic.v1',session:JSON.stringify(record),diagnostic:inspect(s),source:ORIGINAL,portableCanonical:'Typed exact session only; host-specific original numeric output is a separate derived diagnostic, not an import format.',measured:false,qualified:false})}
 function parseArchive(text){parse(text);return text}
 function session({raw=null,rawKnown=true,authority=()=>false,holdAuthority=authority,write}={}){
  let value=rawKnown?raw:null,record=null,invalid=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{record=value===null?replay([]):parse(value)}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars}
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,oversize,failed,readOnly:!rawKnown||invalid||failed||!authority()});
  function commit(text,expected=value){const parsed=parse(text);try{req(typeof write==='function','Persistence unavailable.');write(text,expected)}catch(e){failed=true;throw e}value=text;record=parsed;invalid=false;oversize=false;repair=null;return view()}
  function dispatch(a){req(authority()&&rawKnown&&!invalid&&!failed,'Inspection only; no current active writer.');const n=normalize(a);req(n.type!=='lost','Graphics loss is host event.');return commit(serialize([...record.events,n]))}
  function lose(){if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold||record.events.length>LIMIT.events-2)return view();try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}}
  function repairToken(){req(authority()&&rawKnown&&invalid&&!oversize&&!failed,'Known invalid repair requires authority.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null){req(authority()&&rawKnown&&!failed&&confirmed===true&&expected===value,'Explicit fresh replacement required.');if(invalid)req(!oversize&&repair===token&&repair?.raw===value,'Separate invalid raw repair confirmation required.');else req(terminal(record.snapshot),'Recover held graphics before explicit session replacement.');return commit(text,expected)}
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value})
 }

 return Object.freeze({initial,apply,replay,serialize,parse,parseArchive,session,inspect,resultExport,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT};
