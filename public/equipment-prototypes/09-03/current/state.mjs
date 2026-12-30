import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,FIXTURES,CURSORS,CASE_NAMES,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){req(a&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
 case 'next':case 'previous':case 'caseNext':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'seek':exact(a,['type','point']);req(CURSORS.includes(a.point),'Unknown fixed mathematical point.');return {type:d.value,point:a.point};
 case 'fixture':exact(a,['type','id']);req(FIXTURES.includes(a.id),'Unknown fixed source case.');return {type:d.value,id:a.id};
 default:throw Error('Only typed fixed archive navigation is supported.')
}}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
const refusedIds=freeze(['disconnected','invalid']);
// These are the exact prior repository reference-test input overrides,
// not operator settings, hardware instructions, or arbitrary user inputs.
const originalCases=freeze({'register-free':{},'register-limited':{limit:.0005},reverse:{start:0,stop:-1,limit:.0005},local:{mode:'I',stop:.001,limit:1,rOhm:100,leadOhm:5},remote:{mode:'I',stop:.001,limit:1,rOhm:100,leadOhm:5,sense:4},'current-limited-voltage':{mode:'I',stop:.002,limit:1},disconnected:{connected:false},invalid:{rOhm:0}});
export function createModel(teaching){
 const {solver,archive,waveform,reference,verification,interactions,geometryEvidence,raw}=teaching;
 req(solver.schema==='bts.smu-resistive-sweep.v1'&&same(solver.solve(solver.defaults()),archive)&&same(solver.toWaveform(archive),waveform)&&same(reference.cases.map(x=>x.id),FIXTURES)&&same(verification.map(x=>x.id),FIXTURES)&&verification.every(x=>x.pass===true)&&interactions.deviceId===DEVICE&&interactions.nodes===18&&interactions.drawCalls===55&&interactions.triangles===23939&&geometryEvidence.checks.every(x=>x.pass===true)&&Object.entries(raw).every(([k,v])=>same(JSON.parse(v),teaching[k])),'Exact original passive archive contract mismatch.');
 const reports=Object.create(null);
 for(const id of FIXTURES){const c={...solver.defaults(),...originalCases[id]};const v=reference.cases.find(x=>x.id===id);if(refusedIds.includes(id)){let failed=false;try{solver.solve(c)}catch{failed=true}req(failed,'Original fixed refusal did not refuse.');reports[id]=null;continue}
  const r=solver.solve(c),p=r.points.at(-1);req(r.origin==='simulated'&&r.points.length===11&&r.configuration.noise===false&&Object.entries(v).every(([k,x])=>typeof x==='number'?Math.abs(p[k]-x)<=(k==='currentA'?reference.absoluteTolerance.currentA:reference.absoluteTolerance.voltageV):k==='compliance'?p[k]===x:true),'Independent original fixed arithmetic mismatch.');reports[id]=freeze(r)
 }
 freeze(reports);const snapshots=new WeakSet();
 function snapshot(revision,hold,fixtureId,point,readRevision){const s=freeze({revision,hold,fixtureId,point,readRevision});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,FIXTURES[0],0,0);
 function apply(s,input){req(snapshots.has(s),'Validated current state required.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit session replacement.');const r=s.revision+1,copy=(p={})=>snapshot(r,p.hold??s.hold,p.fixtureId??s.fixtureId,p.point??s.point,p.readRevision??s.readRevision);
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy({hold:true}))}
  if(a.type==='recover'){req(s.hold,'No held graphics.');return copy({hold:false})}
  req(!s.hold,'Recover held graphics before archive navigation.');
  if(a.type==='fixture'||a.type==='caseNext'){const id=a.type==='caseNext'?FIXTURES[(FIXTURES.indexOf(s.fixtureId)+1)%FIXTURES.length]:a.id;req(id!==s.fixtureId,'Already selected.');return reserve(copy({fixtureId:id,point:0,readRevision:s.readRevision+1}))}
  req(reports[s.fixtureId]!==null,'Fixed refused example has no numerical points.');
  const point=a.type==='seek'?a.point:s.point+(a.type==='next'?1:-1);req(CURSORS.includes(point)&&point!==s.point,'Archive cursor has no further point in that direction.');return reserve(copy({point,readRevision:s.readRevision+1}))
 }
 const pins=()=>Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256]));
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,fixtureVersion:'fixed-passive-archive-v1',...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','fixtureVersion',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.fixtureVersion==='fixed-passive-archive-v1'&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact original source or fixture.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');const originalDiagnostic=reports[s.fixtureId],p=originalDiagnostic?.points[s.point]??null;return freeze({fixtureId:s.fixtureId,caseName:CASE_NAMES[s.fixtureId],point:s.point,readRevision:s.readRevision,refused:originalDiagnostic===null,p,originalDiagnostic,physical:false,measured:false,deviceConnection:false,calibration:false,scope:'Fixed synthetic ideal resistive arithmetic; no instrument operation, circuitry connection, biological specimen, clinical use, calibration or physical output.'})}
 function resultExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)),'Validated canonical session required.');return freeze({schema:'bts.09-03.fixed-passive-report.v1',session:JSON.stringify(record),...inspect(record.snapshot),source:ORIGINAL,portableCanonical:'Typed exact session only. Derived original synthetic diagnostic is not an import, waveform handoff, or measurement.'})}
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
