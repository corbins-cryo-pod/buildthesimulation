// Source-bound, abstract marker custody only. No CPD300 operation.
export const HTML_SHA='8eb7c8dcc94c76c4dee04651b3617987366c151972baefd922f8e79698a6431f';
export const SOURCE_SHA='6c366b01fbabb7238ff4edcd3b6bc916211df4a92247a4831536c9b95b5bcb1a';
export const SCHEMA='bts.instrument.13-11.marker-ledger.v2', MANIFEST='bts.cpd300-logistics-input.v1', RECEIPT='bts.cpd300-slot-ledger.v2';
export const MAX_EVENTS=512, NORMAL_EVENTS=480, MAX_RAW=1500000, CAPACITY=6;
const auth=new WeakSet();
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
function ok(x,msg){if(!x)throw Error(msg)}
function plain(x){return x!==null&&typeof x==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(x))}
function fields(x,keys){ok(plain(x)&&Reflect.ownKeys(x).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(x,k);return d&&'value'in d&&d.enumerable}),'Unexpected fields or accessor.');return x}
function list(x,min,max){ok(Array.isArray(x)&&x.length>=min&&x.length<=max&&Reflect.ownKeys(x).length===x.length+1&&Array.from({length:x.length},(_,i)=>Object.getOwnPropertyDescriptor(x,i)).every(d=>d&&'value'in d),'Invalid marker list.');return x}
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(x), rev=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0), slot=x=>Number.isInteger(x)&&x>=1&&x<=4;
export function manifest(x){if(typeof x==='string'){ok(x.length<=16000,'Manifest exceeds size bound.');x=JSON.parse(x)}fields(x,['schema','provenance','sampleId','revision','markers']);ok(x.schema===MANIFEST&&x.provenance==='authored-synthetic'&&id(x.sampleId)&&rev(x.revision),'Only typed authored synthetic marker manifests.');const seen=new Set(),m=list(x.markers,1,4).map(v=>{fields(v,['id','weight']);ok(id(v.id)&&!seen.has(v.id)&&Number.isInteger(v.weight)&&v.weight>=1&&v.weight<=3,'Marker IDs must be unique, weights integers 1–3.');seen.add(v.id);return {id:v.id,weight:v.weight}});return freeze({schema:MANIFEST,provenance:'authored-synthetic',sampleId:x.sampleId,revision:x.revision,markers:m})}
export const NOMINAL=manifest({schema:MANIFEST,provenance:'authored-synthetic',sampleId:'SYNTH-13-11-01',revision:1,markers:[{id:'TOKEN-A',weight:3},{id:'TOKEN-B',weight:2},{id:'TOKEN-C',weight:1},{id:'TOKEN-D',weight:1}]});
const freshBoard=m=>({manifest:m,slots:[null,null,null,null],assignedAt:[null,null,null,null],totalWeight:0,boardRevision:0,epoch:0,hold:false,inspection:null});
function mark(s){freeze(s);auth.add(s);return s}
export const fresh=()=>mark({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:[],state:freshBoard(NOMINAL)});
const occupied=s=>s.slots.filter(x=>x!==null).length;
export const safeTerminal=s=>!occupied(s)&&!s.hold;
function command(x){
 ok(plain(x),'Command object required.');const type=Object.getOwnPropertyDescriptor(x,'type');ok(type&&'value'in type,'Command type required.');
 const keys={ASSIGN:['type','slot','markerId'],REMOVE:['type','slot'],INSPECT:['type'],RESET:['type'],LOAD:['type','manifest'],HOLD:['type'],RESUME:['type']}[type.value];ok(keys,'Unknown digital-board command.');fields(x,keys);const t=x.type;
 if(t==='ASSIGN'||t==='REMOVE'){ok(slot(x.slot),'Choose a numbered slot 1–4.');if(t==='ASSIGN'){ok(id(x.markerId),'Invalid marker ID.');return freeze({type:t,slot:x.slot,markerId:x.markerId})}return freeze({type:t,slot:x.slot})}
 if(t==='LOAD')return freeze({type:t,manifest:manifest(x.manifest)});return freeze({type:t})
}
const fingerprint=m=>JSON.stringify(m);
function derive(session,c){
 const a=session.state,s={...a,slots:[...a.slots],assignedAt:[...a.assignedAt]},seq=session.events.length+1,t=c.type;
 ok(!a.hold||t==='RESUME','Board held. Clear the local recovery hold first.');
 if(t==='ASSIGN'){
  const q=a.manifest.markers.find(m=>m.id===c.markerId);ok(q,'Unknown marker.');ok(a.slots[c.slot-1]===null,'Slot occupied. Remove its marker first.');ok(!a.slots.includes(q.id),'Marker is already on the board.');ok(a.totalWeight+q.weight<=CAPACITY,'Capacity refusal: '+a.totalWeight+' + '+q.weight+' > '+CAPACITY+' unitless units.');
  s.slots[c.slot-1]=q.id;s.assignedAt[c.slot-1]=a.boardRevision+1;s.totalWeight+=q.weight;s.boardRevision++;s.inspection=null;
 }else if(t==='REMOVE'){
  const q=a.manifest.markers.find(m=>m.id===a.slots[c.slot-1]);ok(q,'Slot is empty.');s.slots[c.slot-1]=null;s.assignedAt[c.slot-1]=null;s.totalWeight-=q.weight;s.boardRevision++;s.inspection=null;
 }else if(t==='INSPECT'){ok(!a.inspection,'Inspection already current.');s.inspection={sequence:seq,epoch:a.epoch,boardRevision:a.boardRevision}}
 else if(t==='RESET'||t==='LOAD'){
  ok(safeTerminal(a),'Recover all markers to their Park anchors before a new board or manifest.');
  const m=t==='LOAD'?c.manifest:a.manifest;
  if(t==='LOAD'){const old=[NOMINAL,...session.events.filter(e=>e.command.type==='LOAD').map(e=>e.command.manifest)].find(x=>x.sampleId===m.sampleId&&x.revision===m.revision);ok(!old||fingerprint(old)===fingerprint(m),'Conflicting manifest at same parent identity/revision.');ok(fingerprint(m)!==fingerprint(a.manifest),'Manifest already active.');}
  else ok(a.boardRevision>0||a.inspection,'Board is already empty and fresh.');
  Object.assign(s,freshBoard(m),{epoch:a.epoch+1});
 }else if(t==='HOLD'){ok(occupied(a)>0&&!a.hold,'Nothing on board to hold.');s.hold=true;s.inspection=null}
 else if(t==='RESUME'){ok(a.hold,'No hold to clear.');s.hold=false}
 ok(seq<=MAX_EVENTS,'Journal full.');
 if(seq>NORMAL_EVENTS)ok(['REMOVE','HOLD','RESUME','INSPECT'].includes(t),'Reserved tail permits safe recovery and inspection only.');
 // Every accepted state preserves enough remaining events to clear hold, return each marker and inspect once.
 const reserve=occupied(s)+(s.hold?1:0)+(s.inspection?0:1);
 ok(MAX_EVENTS-seq>=reserve,'Reserved recovery capacity would be exhausted.');
 const e={sequence:seq,command:c,epoch:s.epoch,boardRevision:s.boardRevision,slots:[...s.slots],weight:s.totalWeight,hold:s.hold,inspection:s.inspection};
 return mark({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:[...session.events,freeze(e)],state:s});
}
export function step(s,c){try{ok(auth.has(s),'Unrecognized session.');return {accepted:true,session:derive(s,command(c)),reason:'Accepted digital-board command.'}}catch(e){return {accepted:false,session:s,reason:e.message}}}
export function serialized(s){ok(auth.has(s),'Unrecognized session.');const text=JSON.stringify({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:s.events});ok(text.length<=MAX_RAW,'Journal exceeds bound.');return text}
export function restore(raw){ok(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal exceeds bound.');const d=fields(JSON.parse(raw),['schema','sourceModelSha256','events']);ok(d.schema===SCHEMA&&d.sourceModelSha256===SOURCE_SHA&&Array.isArray(d.events)&&d.events.length<=MAX_EVENTS,'Wrong station session/source or capacity.');let s=fresh();for(const event of d.events){const c=fields(event,['sequence','command','epoch','boardRevision','slots','weight','hold','inspection']);const r=step(s,c.command);ok(r.accepted,'Invalid event: '+r.reason);s=r.session;ok(JSON.stringify(s.events.at(-1))===JSON.stringify(c),'Noncanonical or inconsistent event.')}ok(serialized(s)===raw,'Noncanonical journal bytes.');return s}
export function receipt(s){ok(auth.has(s),'Unrecognized session.');const a=s.state;ok(a.inspection&&!a.hold,'Inspect the current board before exporting a receipt.');return freeze({schema:RECEIPT,deviceId:'13-11',sourceModelSha256:SOURCE_SHA,provenance:'simulated-virtual-logistics-of-authored-synthetic-markers',source:a.manifest,epoch:a.epoch,boardRevision:a.boardRevision,inspectionSequence:a.inspection.sequence,capacity:CAPACITY,unit:'dimensionless-teaching-unit',totalWeight:a.totalWeight,remainingCapacity:CAPACITY-a.totalWeight,slots:a.slots.map((m,i)=>({slot:i+1,markerId:m,sourceBody:m===null?null:'Marker'+(a.manifest.markers.findIndex(q=>q.id===m)+1),assignedAtBoardRevision:a.assignedAt[i],weight:m===null?0:a.manifest.markers.find(q=>q.id===m).weight})),ledgerEvents:s.events.filter(e=>e.epoch===a.epoch&&e.sequence<=a.inspection.sequence),parentMutation:false,specimenChanged:false,materialRevisionChanged:false,deviceConnection:false,physical:false,measured:false,calibrated:false,operationQualified:false,dryingPerformed:false,shrinkageMeasured:false})}
