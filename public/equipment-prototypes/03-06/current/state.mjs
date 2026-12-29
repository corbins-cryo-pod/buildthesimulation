// A cold mechanical teaching session only. No instrument command, chemistry, vacuum or thermal solver.
export const SCHEMA='bts.instrument.03-06.cold-session.v1';
export const DEVICE='03-06';
export const CARRIER_SCHEMA='bts.inert-carrier.v1';
export const RECEIPT_SCHEMA='bts.fiji-carrier-custody.v1';
export const SOURCE_SHA='a218db529d9213509c9955c75df80417c8ce70fc4d04f04bcfea2990c8744e2e';
export const MAX_EVENTS=512, RESERVE=40, MAX_RAW=1_000_000;
const ok=(c,m)=>{if(!c)throw Error(m)};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const id=(x,k)=>{ok(typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(x),k+' must be a 1–96 character identifier.');return x};
const revision=(x,k)=>{ok(Number.isSafeInteger(x)&&x>=0,k+' must be a nonnegative integer.');return x};
export function freeze(o){
 if(o!==null&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o;
}
function exact(o,required,optional=[]){
 ok(plain(o),'Expected a plain data object.');
 const keys=Reflect.ownKeys(o);
 ok(keys.every(k=>typeof k==='string'&&(required.includes(k)||optional.includes(k)))&&required.every(k=>own(o,k)),'Unexpected or missing field.');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(o,k);ok(d.enumerable&&own(d,'value'),'Only enumerable data properties are allowed.');}
}
function copyJSON(v,depth=0){
 ok(depth<=12,'History nesting exceeds 12.');
 if(v===null||typeof v==='string'||typeof v==='boolean')return v;
 if(typeof v==='number'){ok(Number.isFinite(v),'History numbers must be finite.');return v;}
 if(Array.isArray(v)){
  ok(v.length<=1024&&Reflect.ownKeys(v).length===v.length+1,'History array is sparse, extended or oversized.');
  return Array.from({length:v.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(v,String(i));ok(d&&d.enumerable&&own(d,'value'),'Invalid history array member.');return copyJSON(d.value,depth+1)});
 }
 ok(plain(v),'Only JSON data allowed in history.');
 const out=Object.create(null);
 for(const k of Reflect.ownKeys(v)){const d=Object.getOwnPropertyDescriptor(v,k);ok(typeof k==='string'&&d.enumerable&&own(d,'value')&&k.length<=256,'Invalid history property.');out[k]=copyJSON(d.value,depth+1);}
 return out;
}
export const DEFAULT_CARRIER=freeze({schema:CARRIER_SCHEMA,carrierId:'CARRIER-03',carrierRevision:2,witnessId:'WITNESS-042',witnessRevision:7});
export function validateCarrier(v){
 exact(v,['schema','carrierId','carrierRevision','witnessId','witnessRevision'],['sourceRecordId','history']);
 ok(v.schema===CARRIER_SCHEMA,'Expected typed bts.inert-carrier.v1 identity.');
 const result={schema:CARRIER_SCHEMA,carrierId:id(v.carrierId,'Carrier ID'),carrierRevision:revision(v.carrierRevision,'Carrier revision'),witnessId:id(v.witnessId,'Witness ID'),witnessRevision:revision(v.witnessRevision,'Witness revision')};
 if(own(v,'sourceRecordId'))result.sourceRecordId=id(v.sourceRecordId,'Source record ID');
 if(own(v,'history')){
  ok(Array.isArray(v.history)&&v.history.length<=128,'History must be an array with up to 128 records.');
  const h=copyJSON(v.history);ok(h.every(plain),'History entries must be objects.');
  ok(JSON.stringify(h).length<=32768,'Upstream history exceeds 32 KiB.');result.history=h;
 }
 return freeze(result);
}
export const PHASES=freeze(['none','lock','arm','reactor','recovered']);
export const COMMANDS=freeze(['VENT','OPEN_LID','LOAD','CLOSE_LID','PUMP','OPEN_GATE','LIFT','EXTEND','LOWER','RETRACT','CLOSE_GATE','UNLOAD','NEW_RUN']);
export const SOURCE_POSE=freeze({lock:[.588,1.212,.018],reactor:[.046,1.212,.018],bench:[.76,1.212,.48],strokeM:-.542,liftM:.018,gateM:.08,lidDeg:-75});
export const TEACHING_CLEARANCE=freeze({gateClosedLowerUm:1160000,gateRiseUm:80000,carrierSeatUm:1212000,liftUm:18000,carrierHeightUm:5600,crossingReserveUm:4400,scope:'Rounded bounds and imposed stroke of the authored cold cutaway; not measured or valid as Veeco clearance.'});
const auth=new WeakSet();
const initialMachine=(runId,runStart=0)=>({runId,runStart,lid:'closed',gate:'closed',pressure:'isolated',horizontal:'lock',vertical:'low',custody:'none',carrier:null,visitedReactor:false});
const wrap=(initialRunId,events,state)=>{const s=freeze({schema:SCHEMA,deviceId:DEVICE,sourceSha:SOURCE_SHA,initialRunId,events,state});auth.add(s);return s};
export function newSession(runId='FIJI-'+(globalThis.crypto?.randomUUID?.()??'LOCAL-TEACHING')){
 id(runId,'Run ID');return wrap(runId,[],initialMachine(runId));
}
export function safeTerminal(s){return ['none','recovered'].includes(s.custody)&&s.lid==='closed'&&s.gate==='closed'&&s.horizontal==='lock'&&s.vertical==='low'&&s.pressure==='isolated'}
const point=s=>({lid:s.lid,gate:s.gate,pressure:s.pressure,horizontal:s.horizontal,vertical:s.vertical,custody:s.custody,visitedReactor:s.visitedReactor});
function normalize(c){
 ok(plain(c),'Expected command object.');const type=Object.getOwnPropertyDescriptor(c,'type');ok(type&&own(type,'value'),'Missing data command type.');
 const t=type.value;ok(COMMANDS.includes(t),'Unknown cold-rehearsal command.');
 exact(c,t==='LOAD'?['type','carrier']:t==='NEW_RUN'?['type','runId']:['type']);
 return freeze(t==='LOAD'?{type:t,carrier:validateCarrier(c.carrier)}:t==='NEW_RUN'?{type:t,runId:id(c.runId,'Run ID')}:{type:t});
}
function apply(s,c,remaining){
 const a=c.type,m=s.state,n={...m},atLock=m.horizontal==='lock',parked=atLock&&m.vertical==='low',isolatedClosed=m.lid==='closed'&&m.gate==='closed';
 const active=['lock','arm','reactor'].includes(m.custody);
 // Reserve enough journal space for the unique return path. Once reached, only
 // actions on an explicit monotonic recovery route are accepted.
 if(remaining<=RESERVE||serialized(s).length>=MAX_RAW-90000){
  ok(active||!safeTerminal(m),'Journal full for new work; export evidence.');
  const required=recoveryAction(m);
  ok(required===a,'Journal reserve: recover and seal using '+required+'.');
 }
 switch(a){
 case 'VENT':
  ok(isolatedClosed&&parked&&m.pressure==='isolated'&&m.custody!=='reactor','Vent abstraction requires isolated closed gate/lid, parked arm and carrier outside the reactor.');n.pressure='vented';break;
 case 'OPEN_LID':
  ok(m.lid==='closed'&&m.gate==='closed'&&parked&&m.pressure==='vented','Access requires a logically vented lock, closed gate and parked support.');n.lid='open';break;
 case 'LOAD':
  ok(m.lid==='open'&&m.gate==='closed'&&parked&&m.pressure==='vented'&&m.custody==='none'&&m.carrier===null,'Load one identity only in an open, isolated, parked lock.');n.carrier=c.carrier;n.custody='lock';break;
 case 'CLOSE_LID':ok(m.lid==='open'&&parked&&m.gate==='closed','No open lid to close, or axis not parked.');n.lid='closed';break;
 case 'PUMP':
  ok(isolatedClosed&&parked&&m.pressure==='vented','Logical isolation requires closed lid, closed gate and parked support.');n.pressure='isolated';break;
 case 'OPEN_GATE':
  ok(isolatedClosed&&parked&&m.pressure==='isolated'&&active,'Close both boundaries, establish logical isolation and load one inert carrier.');n.gate='open';break;
 case 'LIFT':
  ok(m.gate==='open'&&m.lid==='closed'&&m.vertical==='low','Lift requires open inner gate, closed lid and lowered arm.');n.vertical='high';if(m.custody===m.horizontal)n.custody='arm';break;
 case 'LOWER':
  ok(m.gate==='open'&&m.lid==='closed'&&m.vertical==='high','Lower requires open gate, closed lid and raised arm.');n.vertical='low';if(m.custody==='arm'){n.custody=m.horizontal;if(m.horizontal==='reactor')n.visitedReactor=true}break;
 case 'EXTEND':case 'RETRACT':{
  const dest=a==='EXTEND'?'reactor':'lock';
  ok(m.gate==='open'&&m.lid==='closed'&&m.pressure==='isolated','Crossing blocked by a closed gate, open outer lid or non-isolated lock.');
  ok(m.horizontal!==dest,'Already at requested endpoint.');
  ok(!(m.vertical==='high'&&m.custody===dest),'Raised empty fork cannot approach an occupied seat.');
  ok(m.custody!=='arm'||(m.vertical==='high'&&TEACHING_CLEARANCE.crossingReserveUm>0),'Teaching carrier must be elevated at the gate.');
  n.horizontal=dest;break;}
 case 'CLOSE_GATE':
  ok(m.gate==='open'&&parked,'Retract and lower the support completely before closing gate.');n.gate='closed';break;
 case 'UNLOAD':
  ok(m.lid==='open'&&m.gate==='closed'&&parked&&m.pressure==='vented'&&m.custody==='lock','Recover only an original carrier seated in the open, isolated lock.');n.custody='recovered';break;
 case 'NEW_RUN':
  ok(safeTerminal(m),'A carrier or open boundary remains; recover and seal before a new trial.');
  ok(c.runId!==s.initialRunId&&!s.events.some(e=>e.command.type==='NEW_RUN'&&e.command.runId===c.runId),'Run ID already used.');
  return initialMachine(c.runId,s.events.length+1);
 }
 verifyMachine(n);return n;
}
function verifyMachine(m){
 ok(!(m.lid==='open'&&m.gate==='open'),'Both boundaries open.');
 ok(m.lid!=='open'||(m.pressure==='vented'&&m.horizontal==='lock'&&m.vertical==='low'),'Access interlock violated.');
 ok(m.gate!=='open'||m.pressure==='isolated','Gate isolation violated.');
 ok(m.horizontal!=='reactor'||m.gate==='open','Gate collision.');
 ok(m.custody!=='arm'||m.vertical==='high','Unsupported carrier.');
 ok((m.custody==='none')===(m.carrier===null),'Identity/custody mismatch.');
}
export function recoveryAction(m){
 if(m.gate==='open'){
  if(m.custody==='reactor'){
   if(m.horizontal==='lock')return m.vertical==='high'?'LOWER':'EXTEND';
   return 'LIFT';
  }
  if(m.custody==='arm')return m.horizontal==='reactor'?'RETRACT':'LOWER';
  if(m.horizontal==='reactor')return m.vertical==='high'?'LOWER':'RETRACT';
  if(m.vertical==='high')return 'LOWER';
  return 'CLOSE_GATE';
 }
 if(m.custody==='reactor')return 'OPEN_GATE';
 if(m.custody==='lock'){
  if(m.lid==='open')return 'UNLOAD';
  return m.pressure==='isolated'?'VENT':'OPEN_LID';
 }
 if(m.lid==='open')return 'CLOSE_LID';
 if(m.pressure==='vented')return 'PUMP';
 return 'EXPORT';
}
export function step(s,cmd){
 if(!auth.has(s))throw Error('Unrecognized session object.');
 try{
  ok(s.events.length<MAX_EVENTS,'Journal exhausted. Export evidence; no further writes.');
  const command=normalize(cmd),state=apply(s,command,MAX_EVENTS-s.events.length),seq=s.events.length+1;
  const event=freeze({seq,command,runId:s.state.runId,from:point(s.state),to:point(state),identity:state.carrier?{carrierId:state.carrier.carrierId,carrierRevision:state.carrier.carrierRevision,witnessId:state.carrier.witnessId,witnessRevision:state.carrier.witnessRevision}:null});
  const next=wrap(s.initialRunId,[...s.events,event],state);
  ok(serialized(next).length<=MAX_RAW,'Journal size limit; export evidence.');
  return freeze({accepted:true,session:next,reason:'Accepted: '+command.type});
 }catch(e){return freeze({accepted:false,session:s,reason:String(e.message??e)})}
}
export function serialized(s){ok(auth.has(s),'Unrecognized session.');return JSON.stringify(s)+'\n'}
export function restore(raw){
 ok(typeof raw==='string'&&raw.length<=MAX_RAW,'Session exceeds size bound.');
 const j=JSON.parse(raw);exact(j,['schema','deviceId','sourceSha','initialRunId','events','state']);
 ok(j.schema===SCHEMA&&j.deviceId===DEVICE&&j.sourceSha===SOURCE_SHA,'Wrong station/version or donor.');
 ok(Array.isArray(j.events)&&j.events.length<=MAX_EVENTS,'Invalid event list.');
 let s=newSession(j.initialRunId);
 for(const e of j.events){exact(e,['seq','command','runId','from','to','identity']);const r=step(s,e.command);ok(r.accepted,'Replay refused sequence '+(s.events.length+1)+': '+r.reason);s=r.session;}
 ok(serialized(s)===raw,'Journal is altered, noncanonical, or inconsistent with deterministic replay.');
 return s;
}
export function receipt(s){
 ok(auth.has(s),'Unrecognized session.');
 const m=s.state;ok(m.custody==='recovered'&&m.visitedReactor,'Round trip not completed: original witness must visit receiver and be recovered.');
 const events=s.events.filter(e=>e.seq>m.runStart);
 const custodyChanges=events.filter(e=>e.from.custody!==e.to.custody).map(e=>({seq:e.seq,from:e.from.custody,to:e.to.custody}));
 ok(JSON.stringify(custodyChanges.map(e=>[e.from,e.to]))===JSON.stringify([['none','lock'],['lock','arm'],['arm','reactor'],['reactor','arm'],['arm','lock'],['lock','recovered']]),'Only a single round trip with six ordered custody changes is a qualifying teaching receipt.');
 return freeze({schema:RECEIPT_SCHEMA,deviceId:DEVICE,configuration:'Veeco Fiji G2 single reactor, UF NRF reference',mode:'cold-indexed-custody-rehearsal',runId:m.runId,carrier:m.carrier,terminalCustody:'recovered',visitedReceiver:true,materialRevisionChanged:false,pose:point(m),eventBasis:'Software ordinal events, not calibrated motion or equipment telemetry.',custodyChanges,events,reference:'https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf',scope:'Virtual identity and custody only; no ALD film, pressure, physical transfer validation or real control.',operationQualified:false,physicalQuest:false});
}
