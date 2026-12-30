import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,FIXTURE_IDS,SEEDS,FRAMES,WIDTHS,ORIENTATION_ID,RECTANGLE_ID,ORIENTATION_VERSION,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
function dense(a,n){req(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&a.length===n,'Dense data array required.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===n+1&&Array.from({length:n},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense data array required.');return a}
function normalize(a){req(a&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');switch(d.value){
case 'rectangleNext':case 'orientationNext':case 'lost':case 'recover':exact(a,['type']);return {type:d.value};
case 'rectangleWidth':exact(a,['type','width']);req(WIDTHS.includes(a.width),'Unknown original rectangle width.');return {type:d.value,width:a.width};
case 'fixture':exact(a,['type','id']);req(FIXTURE_IDS.includes(a.id),'Unknown finite synthetic orientation fixture.');return {type:d.value,id:a.id};
case 'seed':exact(a,['type','seed']);req(SEEDS.includes(a.seed),'Unknown fixed permutation seed.');return {type:d.value,seed:a.seed};
case 'frame':exact(a,['type','degrees']);req(FRAMES.includes(a.degrees),'Unknown exact teaching frame.');return {type:d.value,degrees:a.degrees};
default:throw Error('No actual device actions. Unknown detached teaching action.')
}}
export const terminal=s=>!!s&&!s.hold;
const reserve=s=>{req(s.revision+(s.hold?1:2)<=LIMIT.events,'Journal reserved for graphics hold and recovery.');return s};
const V=freeze([[5,0],[3,4],[0,5],[-4,3]]);
const directions=freeze({balanced:[0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3],aligned:Array(16).fill(0),mixed:[0,0,0,0,0,0,0,0,0,1,2,3,0,1,2,3]});
function permutation(ids,seed){let rng=seed>>>0;const a=[...ids];for(let i=a.length-1;i>0;i--){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;rng>>>=0;const j=rng%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function rotate([x,y],degrees){return degrees===0?[x,y]:[-y,x].map(v=>v===0?0:v)}
// Each vector has exactly squared half-length 25. Use exact integral axial
// second moments, not trigonometric or host-specific canonical results.
export function orientationFixture(id,seed,frame){req(FIXTURE_IDS.includes(id)&&SEEDS.includes(seed)&&FRAMES.includes(frame),'Unknown finite synthetic fixture');const ids=permutation(directions[id],seed),grid=[-21,-7,7,21],count=16,lines=[],bins=[0,0,0,0];let C=0,S=0;
 for(let i=0;i<count;i++){const base=V[ids[i]],d=rotate(base,frame),[dx,dy]=d,center=rotate([grid[i%4],grid[Math.floor(i/4)]],frame);const bin=(ids[i]+(frame===90?2:0))%4;bins[bin]++;C+=dx*dx-dy*dy;S+=2*dx*dy;lines.push(freeze({id:'F-'+String(i+1).padStart(2,'0'),center,from:[center[0]-dx,center[1]-dy],to:[center[0]+dx,center[1]+dy],axisVector:d,bin,length:10}))}
 const denominator=25*count;req(S===0&&[0,200,400,-200,-400].includes(C),'Synthetic exact axial contract.');const order=Math.abs(C)/denominator;
 return freeze({schema:'bts.06-05.synthetic-axial-report.v1',fixtureId:ORIENTATION_ID,version:ORIENTATION_VERSION,distribution:id,seed,frameDegrees:frame,units:'fictional planar teaching units',count,lines,binLabels:['0° axis','~53° axis','90° axis','~143° axis'],bins,CNumerator:C,SNumerator:S,denominator,axialOrder:order,allLengths:10,physical:false,measured:false,manufactured:false,deviceConnection:false,scope:'Finite authored axial orientation comparison; no electrospinning, material or real fiber prediction.'})
}
export function createModel(teaching){
 const {rectangle,example,sourceManifest,raw}=teaching;
 req(same(rectangle.report(rectangle.reduce(rectangle.initial(),'width',20)),example)&&same(Object.keys(rectangle.picks),['Offline_gold_rect'])&&sourceManifest.cabinetSealed===true&&sourceManifest.actualDeviceActionCount===0&&sourceManifest.meshes===53&&sourceManifest.triangles===8823&&same(sourceManifest.modelCabinetM,[.7703,1.04,.675423])&&Object.entries(raw).every(([k,v])=>same(JSON.parse(v),teaching[k])),'Exact original detached geometry contract mismatch.');
 const snapshots=new WeakSet();
 function snapshot(revision,hold,rectWidth,rectRevision,fixtureId,seed,frame,orientationRevision){const s=freeze({revision,hold,rectWidth,rectRevision,fixtureId,seed,frame,orientationRevision});snapshots.add(s);return s}
 const initial=()=>snapshot(0,false,10,0,'balanced',11,0,0);
 function apply(s,input){req(snapshots.has(s),'Validated current state required.');const a=normalize(input);req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
 const r=s.revision+1,copy=(p={})=>snapshot(r,p.hold??s.hold,p.rectWidth??s.rectWidth,p.rectRevision??s.rectRevision,p.fixtureId??s.fixtureId,p.seed??s.seed,p.frame??s.frame,p.orientationRevision??s.orientationRevision);
 if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');return reserve(copy({hold:true}))}
 if(a.type==='recover'){req(s.hold,'No held graphics.');return copy({hold:false})}
 req(!s.hold,'Recover held graphics before detached teaching actions.');
 if(a.type==='rectangleNext'||a.type==='rectangleWidth'){const k=rectangle.reduce({width:s.rectWidth,revision:s.rectRevision},a.type==='rectangleNext'?'next':'width',a.width);req(k.width!==s.rectWidth,'Already selected.');return reserve(copy({rectWidth:k.width,rectRevision:k.revision}))}
 if(a.type==='fixture'||a.type==='orientationNext'){const k=a.type==='fixture'?a.id:FIXTURE_IDS[(FIXTURE_IDS.indexOf(s.fixtureId)+1)%FIXTURE_IDS.length];req(k!==s.fixtureId,'Already selected.');return reserve(copy({fixtureId:k,orientationRevision:s.orientationRevision+1}))}
 if(a.type==='seed'){req(a.seed!==s.seed,'Already selected.');return reserve(copy({seed:a.seed,orientationRevision:s.orientationRevision+1}))}
 if(a.type==='frame'){req(a.degrees!==s.frame,'Already selected.');return reserve(copy({frame:a.degrees,orientationRevision:s.orientationRevision+1}))}
 throw Error('No actual device actions.')
 }
 const pins=()=>Object.fromEntries(Object.entries(ORIGINAL).map(([k,v])=>[k+'SHA256',v.sha256]));
 function replay(events){req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');dense(events,events.length);let s=initial();const out=[];for(const a of events){const n=normalize(a);s=apply(s,n);out.push(freeze(n))}return freeze({schema:SCHEMA,deviceId:DEVICE,rectangleId:RECTANGLE_ID,orientationId:ORIENTATION_ID,orientationVersion:ORIENTATION_VERSION,...pins(),events:out,snapshot:s})}
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','rectangleId','orientationId','orientationVersion',...Object.keys(pins()),'events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.rectangleId===RECTANGLE_ID&&v.orientationId===ORIENTATION_ID&&v.orientationVersion===ORIENTATION_VERSION&&Object.entries(pins()).every(([k,d])=>v[k]===d),'Wrong exact source or detached fixture.');const q=replay(v.events);req(JSON.stringify(q)===raw,'Canonical replay mismatch.');return q}
 function inspect(s){req(snapshots.has(s),'Validated source state required.');return freeze({rectangle:rectangle.report({width:s.rectWidth,revision:s.rectRevision}),orientation:orientationFixture(s.fixtureId,s.seed,s.frame),orientationRevision:s.orientationRevision,physical:false,measured:false,manufactured:false,deviceConnection:false,scope:'Sealed source model and two independent detached teaching fixtures.'})}
 function resultExport(record){req(record&&snapshots.has(record.snapshot)&&parse(JSON.stringify(record)),'Validated canonical session required.');return freeze({schema:'bts.06-05.teaching-report.v1',session:JSON.stringify(record),...inspect(record.snapshot),source:ORIGINAL,portableCanonical:'Typed exact session only; reports derived and not import formats.'})}
 function parseArchive(text){parse(text);return text}
 function session({raw=null,rawKnown=true,authority=()=>false,holdAuthority=authority,write}={}){
  let value=rawKnown?raw:null,record=null,invalid=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{record=value===null?replay([]):parse(value)}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars}
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,oversize,failed,readOnly:!rawKnown||invalid||failed||!authority()});
  function commit(text,expected=value){const parsed=parse(text);try{req(typeof write==='function','Persistence unavailable.');write(text,expected)}catch(e){failed=true;throw e}value=text;record=parsed;invalid=false;oversize=false;repair=null;return view()}
  function dispatch(a){req(authority()&&rawKnown&&!invalid&&!failed,'Inspection only; no current active writer.');const n=normalize(a);req(n.type!=='lost','Graphics loss is host event.');return commit(serialize([...record.events,n]))}
  function lose(){if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold||record.events.length>LIMIT.events-2)return view();try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}}
  function repairToken(){req(authority()&&rawKnown&&invalid&&!oversize&&!failed,'Known invalid repair requires authority.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null){req(authority()&&rawKnown&&!failed&&confirmed===true&&expected===value,'Explicit fresh replacement required.');if(invalid)req(!oversize&&repair===token&&repair?.raw===value,'Separate invalid raw repair confirmation required.');else req(terminal(record.snapshot),'Recover held graphics before explicit detached session replacement.');return commit(text,expected)}
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value})
 }

 return Object.freeze({initial,apply,replay,serialize,parse,parseArchive,session,inspect,resultExport,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}})
}
export {KEY,SCHEMA,LIMIT};
