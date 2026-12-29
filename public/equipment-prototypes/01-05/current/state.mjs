import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,RECORDING,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
 case 'run':case 'reset':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'trigger':exact(a,['type','id']);req(RECORDING.triggers.includes(a.id),'Unknown exact trigger.');return {type:'trigger',id:a.id};
 case 'view':exact(a,['type','id']);req(['raster','waveform'].includes(a.id),'Unknown source view.');return {type:'view',id:a.id};
 default:throw Error('Unknown fixed synthetic analysis action.')
}}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
export function createModel(science){
 const {solver,recording,example,reference,manifest,verification,references,raw}=science;
 req(solver&&same(recording,solver.example())&&recording.recordingId===RECORDING.id&&recording.revision===RECORDING.revision&&recording.sampleRateHz===2000&&recording.channels.length===2&&recording.channels.every(c=>c.traceUV.length===40)&&verification.checks.length===8&&verification.checks.every(c=>c.pass)&&manifest.hitTargets.length===5&&manifest.equipment===DEVICE,'Original source contract mismatch.');
 req(Object.entries(raw).every(([k,v])=>same(JSON.parse(v),science[k]))&&references.instrument.startsWith('BTS-ANALYSIS')&&same(reference.sampleOffsets,[-8,-4,8,12]),'Exact reference source mismatch.');
 const studies=Object.fromEntries(RECORDING.triggers.map(id=>[id,freeze(solver.analyze(recording,id))]));
 for(const [i,id] of RECORDING.triggers.entries()){const a=studies[id];req(same(a.events.map(e=>[e.id,e.channelId,e.sampleIndex]),[['spk-a1','A',12],['spk-b1','B',16],['spk-a2','A',28],['spk-b2','B',32]])&&same(a.events.map(e=>e.offsetSamples),[-8-i,-4-i,8-i,12-i])&&same(a.events.map(e=>e.offsetMs),[-4-i*.5,-2-i*.5,4-i*.5,6-i*.5])&&same(a.events.map(e=>e.clockTimeS),[.006,.008,.014,.016])&&a.trigger.sampleIndex===20+i&&a.trigger.clockTimeS===(20+i)/2000&&a.samplePeriodMs===.5&&same(a.waveformTimeMs,[-1,-.5,0,.5,1])&&same(a.summary.map(c=>[c.channelId,c.count,c.waveformCount,c.excludedEdgeWaveforms,c.meanWaveformUV]),[['A',2,2,0,[0,-15,-60,-15,0]],['B',2,2,0,[0,-12,-45,-12,0]]]),'Original fixed independent alignment invariant failed.')}
 const expectedExample=solver.exportFile({recording,result:studies['sync-20'],triggerId:'sync-20',lastRevision:1});req(same(expectedExample,example),'Original pinned result mismatch.');
 const snapshots=new WeakSet();
 function snapshot(revision,hold,triggerId,view,analysisRevision,resultRevision){const s=freeze({revision,hold,triggerId,view,analysisRevision,resultRevision});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,'sync-20','raster',0,null);
 function apply(s,input){req(snapshots.has(s),'Use a validated current snapshot.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');const r=s.revision+1,copy=(hold=s.hold,t=s.triggerId,v=s.view,n=s.analysisRevision,q=s.resultRevision)=>snapshot(r,hold,t,v,n,q);
 if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy(true))}
 if(a.type==='recover'){req(s.hold,'No active graphics hold.');return copy(false)}
 req(!s.hold,'Recover graphics explicitly before analysis or view changes.');
 switch(a.type){
 case 'run':return reserve(copy(false,s.triggerId,s.view,s.analysisRevision+1,s.analysisRevision+1));
 case 'trigger':req(a.id!==s.triggerId,'Trigger already selected.');return reserve(copy(false,a.id,s.view,s.analysisRevision,null));
 case 'view':req(a.id!==s.view,'View already selected.');return reserve(copy(false,s.triggerId,a.id));
 case 'reset':return reserve(copy(false,'sync-20','raster',s.analysisRevision,null));
 default:throw Error('Unknown action.')
 }}
 const pins=()=>Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256]));
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,recordingId:RECORDING.id,recordingRevision:RECORDING.revision,...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','recordingId','recordingRevision',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.recordingId===RECORDING.id&&v.recordingRevision===RECORDING.revision&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact source, recording or station.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');return freeze({recordingId:RECORDING.id,recordingRevision:RECORDING.revision,triggerId:s.triggerId,selectedTrigger:recording.triggers.find(t=>t.id===s.triggerId),samplePeriodMs:.5,result:s.resultRevision===null?null:studies[s.triggerId],analysisRevision:s.analysisRevision,resultRevision:s.resultRevision,view:s.view,scope:'Provided synthetic event labels only; no sorting, acquisition, measured biology, medical or service claim.'})}
 function analysisExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)).snapshot.resultRevision!==null,'Run analysis first.');const s=record.snapshot,d=inspect(s);return freeze({...solver.exportFile({recording,result:d.result,triggerId:s.triggerId,lastRevision:s.resultRevision}),stationSession:JSON.stringify(record),stationScope:'Exact fixed BTS synthetic session; not NWB or SpikeInterface format.',hardwareConnected:false,measuredBiology:false})}
 // Exact pinned historical source files accepted as explicit new-session replacement.
 // Exported new analysis includes a byte-exact canonical session; regenerate all derived
 // values from the verified source and compare the entire compact report before admission.
 function parseArchive(text){req(typeof text==='string'&&text.length<=LIMIT.rawChars,'Invalid import size.');if(text===raw.recording)return serialize([]);if(text===raw.example)return serialize([{type:'run'}]);const p=JSON.parse(text);if(p.schema===SCHEMA){parse(text);return text}
 req(p.schema===example.schema&&typeof p.stationSession==='string','Only exact fixed source recording, original pinned result, or this station archive/report is accepted.');const record=parse(p.stationSession);req(JSON.stringify(analysisExport(record))===text,'Analysis report or derived source differs from exact replay.');return p.stationSession}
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
 return Object.freeze({initial,apply,replay,serialize,parse,parseArchive,session,inspect,analysisExport,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT};
