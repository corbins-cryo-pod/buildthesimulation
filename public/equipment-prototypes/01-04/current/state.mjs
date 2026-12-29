import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,VOLUME,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){
 req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');
 switch(d.value){
 case 'zoom':case 'add':case 'clear':case 'demo':case 'undo':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
 case 'select':exact(a,['type','worldNm']);dense(a.worldNm,3);req(a.worldNm.every(Number.isSafeInteger),'Use exact integer world coordinates in nm.');return {type:'select',worldNm:[...a.worldNm]};
 case 'slice':exact(a,['type','index']);req(Number.isInteger(a.index)&&a.index>=0&&a.index<8,'Native Z slice must be 0–7.');return {type:'slice',index:a.index};
 default:throw Error('Unknown synthetic console action.');
 }
}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
export function createModel(solver,fixture,reference,example,verification,manifest){
 req(solver&&same(fixture,solver.makeExample())&&fixture.volumeId===VOLUME.id&&fixture.revision===VOLUME.revision&&same(fixture.originNm,VOLUME.originNm)&&same(fixture.voxelSizeNm,VOLUME.pitchNm)&&reference.cases.length===12&&verification.cases.length===12&&verification.cases.every(c=>c.outcome==='PASS')&&manifest.nodes.length===4,'Original fixed synthetic source contract mismatch.');
 const base=freeze(solver.initial(fixture)),volume=base.volume;
 const seam=VOLUME.seamNm, fine=solver.lookup(volume,0,seam),coarse=solver.lookup(volume,1,seam);
 req(same(fine.indexVox,[8,6,4])&&same(coarse.indexVox,[4,3,2])&&fine.tileId==='right'&&coarse.tileId==='right'&&fine.segmentId===17&&coarse.segmentId===17&&fine.intensity===162&&coarse.intensity===151,'Source seam invariant failed.');
 req(same(solver.exportAnnotation(solver.action(solver.action(solver.initial(fixture),{type:'demo'}),{type:'zoom'})),example),'Original annotation example mismatch.');
 const snapshots=new WeakSet();
 function snapshot(raw,revision,hold){const s=freeze({revision,hold,level:raw.level,cursor:[...raw.cursor],annotationRevision:raw.revision,nextNode:raw.nextNode,nodes:raw.nodes,edits:raw.edits});snapshots.add(s);return s}
 const original=s=>({volume,level:s.level,cursor:s.cursor,revision:s.annotationRevision,nextNode:s.nextNode,nodes:s.nodes,edits:s.edits});
 const initial=()=>snapshot(base,0,false);
 function apply(s,input){
  req(snapshots.has(s),'Use a validated current snapshot.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
  const revision=s.revision+1;let next;
  if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');next=snapshot(original(s),revision,true);return reserve(next)}
  if(a.type==='recover'){req(s.hold,'No active graphics hold.');return snapshot(original(s),revision,false)}
  req(!s.hold,'Recover graphics explicitly before annotation or view edits.');
  if(a.type==='undo'){
   const n=s.nodes.at(-1);req(n,'No active annotation node to undo.');
   const r=s.annotationRevision+1;next={...original(s),revision:r,nodes:s.nodes.slice(0,-1),edits:[...s.edits,{revision:r,type:'undo-node',nodeId:n.id,segmentId:n.segmentId,worldNm:n.worldNm,prevNodeId:n.prevNodeId}]};
  }else{
   const payload=a.type==='select'?a.worldNm:a.type==='slice'?a.index:undefined;
   next=solver.action(original(s),{type:a.type,payload});
  }
  return reserve(snapshot(next,revision,false));
 }
 const pins=()=>({sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,volumeSHA256:ORIGINAL.volume.sha256,referenceSHA256:ORIGINAL.reference.sha256,manifestSHA256:ORIGINAL.manifest.sha256,exampleSHA256:ORIGINAL.example.sha256,verificationSHA256:ORIGINAL.verification.sha256});
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,volumeId:VOLUME.id,volumeRevision:VOLUME.revision,...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','volumeId','volumeRevision',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.volumeId===VOLUME.id&&v.volumeRevision===VOLUME.revision&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact source, fixture or station.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');const native=solver.lookup(volume,0,s.cursor),shown=solver.lookup(volume,s.level,s.cursor),other=solver.lookup(volume,1,s.cursor);return freeze({native,shown,coarse:other,agreement:native.segmentId===shown.segmentId,scaleAgreement:native.segmentId===other.segmentId,canAdd:native.segmentId!==0&&native.segmentId===shown.segmentId&&(!s.nodes.length||s.nodes.at(-1).segmentId===native.segmentId),annotation:solver.exportAnnotation(original(s)),scope:'Fixed synthetic voxels only; no tissue or inferred neural connectivity.'})}
 function cell(level,index){return freeze(solver.lookup(volume,level,solver.worldFromIndex(volume,level,index)))}
 function worldCell(level,index){return freeze(solver.worldFromIndex(volume,level,index))}
 function report(s){const d=inspect(s);return freeze({schema:'bts.01-04.synthetic-annotation-diagnostic.v1',deviceId:DEVICE,volumeId:VOLUME.id,volumeRevision:VOLUME.revision,...pins(),sessionRevision:s.revision,annotationRevision:s.annotationRevision,annotation:d.annotation,native:d.native,coarse:d.coarse,scaleAgreement:d.scaleAgreement,scope:'Original fixed synthetic source; undo-node is a new local annotation edit extension. Diagnostic only, not a restore file or external format.',authenticTissue:false,serviceConnected:false,measuredBiology:false})}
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
 return Object.freeze({initial,apply,replay,serialize,parse,session,inspect,cell,worldCell,report,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT};
