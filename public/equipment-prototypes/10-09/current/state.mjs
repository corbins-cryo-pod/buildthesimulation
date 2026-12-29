import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,PORTS,STORED,CHANNELS,SAMPLE,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>!!b&&JSON.stringify(a)===JSON.stringify(b);
const FIXED=freeze({'A-01':[40,.012],'A-02':[42,-.010],'B-01':[46,.016],'C-01':[38,.008]});
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function normalize(a){
 req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');
 switch(d.value){
 case 'read':case 'align':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'select':exact(a,['type','channelId']);req(CHANNELS.includes(a.channelId),'Unknown catalogued channel.');return {type:'select',channelId:a.channelId};
 default:throw Error('Unknown passive fixture action.');
 }
}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return freeze(s)};
export function createModel(solver,reference,example,verification){
 req(solver&&solver.DT===.0005&&solver.COUNT===121&&solver.PRIMARY==='A-01'&&same(solver.PORTS,PORTS)&&reference.cases.length===5&&verification.length===6&&verification.every(v=>v.pass===true),'Original fixed source contract mismatch.');
 const check=(id,n)=>{req(STORED.includes(id)&&Number.isInteger(n)&&n>0&&n<=LIMIT.events,'Exact stored replay identity required.');
  const q=solver.replay(id,n-1),[k,v]=FIXED[id],p=q.playback,port=id[0],expected=Array.from({length:121},(_,i)=>i<k||i>=k+10?0:v*(i<k+6?1:.5));
  req(q.schema==='bts.analog-waveform.v1'&&q.deviceId===DEVICE&&q.sampleId===SAMPLE.sampleId&&q.kind==='simulated'&&q.revision===n&&q.parentRevision===n-1&&q.dtS===.0005&&q.startS===0&&q.channels.length===1&&q.channels[0].id===id&&q.channels[0].unit==='V'&&same(q.channels[0].samples,expected)&&p.port===port&&p.headstageId===PORTS[port].headstageId&&p.markerIndex===k&&p.markerTimeS===Number((k*.0005).toFixed(12))&&p.referenceChannel==='A-01'&&p.referenceIndex===40&&p.relativeToAms===(k-40)*.5&&p.peakAbsV===Math.abs(v)&&q.provenance.notHardwareConnected===true,'Verified source replay invariant failed.');return freeze(q);
 };
 req(same(check('A-01',1),example),'Original example mismatch.');for(const k of STORED)check(k,1);
 for(const id of ['D-01','A-32']){let refused=false;try{solver.replay(id)}catch{refused=true}req(refused,'Missing original stream must refuse.')}
 const initial=()=>freeze({revision:0,selected:'A-01',relative:false,hold:false,readCount:0,receipt:null,outcome:'unread'});
 const receipts=new WeakSet();
 function receiptFor(s,id){
  const r=freeze({schema:'bts.10-09.synthetic-replay-input.v1',deviceId:DEVICE,sampleId:SAMPLE.sampleId,channelId:id,port:id[0],headstageId:PORTS[id[0]].headstageId,readRevision:s.readCount+1,sessionRevision:s.revision+1,sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,exampleSHA256:ORIGINAL.example.sha256,hardwareConnected:false,measuredBiology:false,physicalStimulation:false,authority:'Exact stored input identity only. Numerical waveform diagnostic is separately derived.'});receipts.add(r);return r
 }
 function apply(s,input){
  const a=normalize(input),next={...s,revision:s.revision+1};req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');next.hold=true;return reserve(next)}
  if(a.type==='recover'){req(s.hold,'No active graphics hold.');next.hold=false;return freeze(next)}
  req(!s.hold,'Recover held graphics explicitly before another replay.');
  if(a.type==='align'){next.relative=!s.relative;return reserve(next)}
  const id=a.type==='select'?a.channelId:s.selected;next.selected=id;next.receipt=null;
  if(STORED.includes(id)){check(id,s.readCount+1);next.readCount=s.readCount+1;next.receipt=receiptFor(s,id);next.outcome='stored'}
  else{let refused=false;try{solver.replay(id,s.readCount)}catch{refused=true}req(refused,'Unknown source invented a trace.');next.outcome=id[0]==='D'?'empty-port':'no-stored-stream'}
  return reserve(next)
 }
 const pins=()=>({sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,manifestSHA256:ORIGINAL.manifest.sha256,exampleSHA256:ORIGINAL.example.sha256,verificationSHA256:ORIGINAL.verification.sha256});
 function replay(events){
  req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');const ds=Object.getOwnPropertyDescriptors(events);req(Object.getPrototypeOf(events)===Array.prototype&&Reflect.ownKeys(ds).length===events.length+1&&Array.from({length:events.length},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense exact data journal required.');
  let snapshot=initial();const out=[];for(const a of events){const n=normalize(a);snapshot=apply(snapshot,n);out.push(freeze(n))}
  return freeze({schema:SCHEMA,deviceId:DEVICE,...pins(),events:out,snapshot})
 }
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong source or station.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function diagnostic(receipt){req(receipts.has(receipt)&&receipt.schema==='bts.10-09.synthetic-replay-input.v1'&&receipt.solverSHA256===ORIGINAL.solver.sha256&&receipt.sampleId===SAMPLE.sampleId,'Exact validated synthetic input receipt required.');const waveform=check(receipt.channelId,receipt.readRevision);return freeze({schema:'bts.10-09.fixed-source-waveform-diagnostic.v1',receipt,waveform,scope:'Read-only current original fixed-source replay; no live signal or electrical delivery. Not a canonical restore file.',physicalStimulation:false,hardwareConnected:false,measuredBiology:false,resampled:false})}
 const baseline=()=>check('A-01',1);
 const reportCSV=r=>solver.csv(diagnostic(r).waveform);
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
 return Object.freeze({initial,apply,replay,serialize,parse,session,diagnostic,baseline,reportCSV,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT,SAMPLE,PORTS,STORED,CHANNELS};
