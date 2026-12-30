import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,HISTORICAL,FIXTURES,CASE_NAMES,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){req(a&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
 case 'caseNext':case 'casePrevious':case 'home':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'fixture':exact(a,['type','id']);req(FIXTURES.includes(a.id),'Unknown fixed source case.');return {type:d.value,id:a.id};
 default:throw Error('Only typed original fixed-coordinate archive navigation is supported.')
}}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
export function createModel(teaching){
 const {solver,archive,reference,verification,interactions,raw}=teaching;
 req(same(solver.solve(solver.defaults()),archive)&&same(reference.cases.map(x=>x.id),FIXTURES)&&same(verification.map(x=>x.id),FIXTURES)&&verification.every(x=>x.pass===true)&&interactions.nodes===13&&interactions.draws===36&&interactions.triangles===2108&&interactions.unit==='m'&&Object.entries(raw).every(([k,v])=>same(JSON.parse(v),teaching[k])),'Exact original inert reference contract mismatch.');
 const reports=Object.create(null),inputs=Object.create(null);
 for(const c of reference.cases){const actual=solver.solve(c.inputs),v=verification.find(x=>x.id===c.id);req(same(c.inputs,v.inputs)&&same(c.expected,v.expected)&&same(actual.sample.tipSampleMm,c.expected.tipSampleMm)&&same(actual.local.blockedAxes,c.expected.blockedAxes)&&(!c.expected.appliedStageMm||same(actual.local.appliedStageMm,c.expected.appliedStageMm))&&actual.sampleId==='inert-cube-01'&&actual.kind==='simulated geometry'&&actual.revision===1,'Original exact fixed inert transform mismatch.');reports[c.id]=freeze(actual);inputs[c.id]=freeze(c.inputs)}
 freeze(reports);freeze(inputs);const snapshots=new WeakSet();
 function snapshot(revision,hold,fixtureId,readRevision){const s=freeze({revision,hold,fixtureId,readRevision});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,null,0);
 function apply(s,input){req(snapshots.has(s),'Validated current state required.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit session replacement.');const r=s.revision+1,copy=(hold,id,read)=>snapshot(r,hold,id,read);
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy(true,s.fixtureId,s.readRevision))}
  if(a.type==='recover'){req(s.hold,'No held graphics.');return copy(false,s.fixtureId,s.readRevision)}
  req(!s.hold,'Recover held graphics before archive navigation.');
  const id=a.type==='fixture'?a.id:a.type==='home'?null:a.type==='caseNext'?FIXTURES[(FIXTURES.indexOf(s.fixtureId)+1)%FIXTURES.length]:FIXTURES[(FIXTURES.indexOf(s.fixtureId)+FIXTURES.length-1+(s.fixtureId===null?1:0))%FIXTURES.length];
  req(id!==s.fixtureId,'Already selected.');return reserve(copy(false,id,s.readRevision+1))
 }
 const pins=()=>({...Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256])),...Object.fromEntries(Object.entries(HISTORICAL).map(([k,v])=>['historical_'+k+'SHA256',v.sha256]))});
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,fixtureVersion:'fixed-inert-coordinate-v1',...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','fixtureVersion',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.fixtureVersion==='fixed-inert-coordinate-v1'&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact original source or fixture.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');const r=s.fixtureId===null?null:reports[s.fixtureId];return freeze({fixtureId:s.fixtureId,caseName:s.fixtureId===null?'Neutral original geometry':CASE_NAMES[s.fixtureId],readRevision:s.readRevision,sourceInput:s.fixtureId===null?null:inputs[s.fixtureId],originalDiagnostic:r,physical:false,measured:false,deviceConnection:false,calibration:false,collisionModeled:false,scope:'Original fixed synthetic coordinate transform and stationary inert cube; no controlled instrument, physical travel calibration, real trajectory, biological operation, wiring, or measurement.'})}
 function resultExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)),'Validated canonical session required.');return freeze({schema:'bts.10-07.fixed-inert-coordinate-report.v1',session:JSON.stringify(record),...inspect(record.snapshot),source:{...ORIGINAL,historical:HISTORICAL},portableCanonical:'Typed exact session only. Derived original diagnostic is not an import, physical motion record, or measurement.'})}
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
