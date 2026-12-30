import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,FIXTURES,CURSORS,TOKEN_IDS,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){req(a&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
 case 'next':case 'previous':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'seek':exact(a,['type','ms']);req(CURSORS.includes(a.ms),'Unknown finite source replay cursor.');return {type:d.value,ms:a.ms};
 case 'fixture':exact(a,['type','id']);req(FIXTURES.includes(a.id),'Unknown fixed replay fixture.');return {type:d.value,id:a.id};
 default:throw Error('No live cabinet operation or arbitrary specimen inputs. Unknown replay action.')
}}
export const terminal=s=>!!s&&!s.hold; // An archived inspection cursor is not live specimen custody.
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
export function createModel(teaching){
 const {solver,input,archive,verification,geometryEvidence,raw}=teaching;
 req(same(solver.makeExample(),input)&&same(solver.simulate(input),archive)&&same(archive.summary,{warningDurationS:12,sampleWarningSeconds:17,affectedSampleIds:TOKEN_IDS})&&same(archive.sampleHistory.map(x=>x.warningDurationS),[9,8])&&verification.tests.length===10&&geometryEvidence.length===12&&Object.entries(raw).every(([k,v])=>same(JSON.parse(v),teaching[k])),'Exact original discrete replay contract mismatch.');
 const comparison=structuredClone(input);comparison.events[1].heightMm=comparison.initialSashMm;
 const fixtures=freeze({original:input,'no-excursion-comparator':comparison}),snapshots=new WeakSet();
 function snapshot(revision,hold,fixtureId,cursorMs,readRevision){const s=freeze({revision,hold,fixtureId,cursorMs,readRevision});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,'original',0,0);
 function apply(s,input){req(snapshots.has(s),'Validated current state required.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit replay session replacement.');const r=s.revision+1,copy=(p={})=>snapshot(r,p.hold??s.hold,p.fixtureId??s.fixtureId,p.cursorMs??s.cursorMs,p.readRevision??s.readRevision);
 if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy({hold:true}))}
 if(a.type==='recover'){req(s.hold,'No held graphics.');return copy({hold:false})}
 req(!s.hold,'Recover held graphics before replay changes.');
 if(a.type==='fixture'){req(a.id!==s.fixtureId,'Already selected.');return reserve(copy({fixtureId:a.id,cursorMs:0,readRevision:s.readRevision+1}))}
 let ms=a.type==='seek'?a.ms:CURSORS[CURSORS.indexOf(s.cursorMs)+(a.type==='next'?1:-1)];req(CURSORS.includes(ms)&&ms!==s.cursorMs,'Replay cursor has no further frame in that direction.');return reserve(copy({cursorMs:ms,readRevision:s.readRevision+1}))
 }
 const pins=()=>Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256]));
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,fixtureVersion:'fixed-archived-sash-replay-v1',...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','fixtureVersion',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.fixtureVersion==='fixed-archived-sash-replay-v1'&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact original source or fixture.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');const report=solver.simulate(fixtures[s.fixtureId],s.cursorMs/1000);return freeze({fixtureId:s.fixtureId,cursorMs:s.cursorMs,readRevision:s.readRevision,report,physical:false,measured:false,sterilityAssessment:false,deviceConnection:false,scope:'Fixed archived synthetic position/occupancy replay, not real operation, handling, airflow, biological process or safety.'})}
 function resultExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)),'Validated canonical session required.');return freeze({schema:'bts.07-01.fixed-replay-report.v1',session:JSON.stringify(record),...inspect(record.snapshot),source:ORIGINAL,portableCanonical:'Typed exact session only; report is a derived readout, not an import format.'})}
 function parseArchive(text){parse(text);return text}
 function session({raw=null,rawKnown=true,authority=()=>false,holdAuthority=authority,write}={}){
  let value=rawKnown?raw:null,record=null,invalid=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{record=value===null?replay([]):parse(value)}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars}
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,oversize,failed,readOnly:!rawKnown||invalid||failed||!authority()});
  function commit(text,expected=value){const parsed=parse(text);try{req(typeof write==='function','Persistence unavailable.');write(text,expected)}catch(e){failed=true;throw e}value=text;record=parsed;invalid=false;oversize=false;repair=null;return view()}
  function dispatch(a){req(authority()&&rawKnown&&!invalid&&!failed,'Inspection only; no current active writer.');const n=normalize(a);req(n.type!=='lost','Graphics loss is host event.');return commit(serialize([...record.events,n]))}
  function lose(){if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold||record.events.length>LIMIT.events-2)return view();try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}}
  function repairToken(){req(authority()&&rawKnown&&invalid&&!oversize&&!failed,'Known invalid repair requires authority.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null){req(authority()&&rawKnown&&!failed&&confirmed===true&&expected===value,'Explicit fresh replacement required.');if(invalid)req(!oversize&&repair===token&&repair?.raw===value,'Separate invalid raw repair confirmation required.');else req(terminal(record.snapshot),'Recover held graphics before explicit replay-session replacement.');return commit(text,expected)}
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value})
 }

 return Object.freeze({initial,apply,replay,serialize,parse,parseArchive,session,inspect,resultExport,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT};
