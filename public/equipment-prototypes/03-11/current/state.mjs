export const SOURCE_SHA='25a24b3691c8dcdc026daf1b22ad9ee26cc72835c230b9260bd28d4a9e0ecac6';
export const MAX_EVENTS=192,MAX_RAW=1500000,MAX_POINTS=1024;
export const SOURCE_POSE=Object.freeze({strokeM:.230,anchor:Object.freeze([.124,.137525,.169]),staging:Object.freeze([-.35,.004,.25]),maxWitnessMm:50,nominalInstrumentMm:152.4});
const require=(v,m)=>{if(!v)throw Error(m)};
function plain(o){require(o&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null),'Expected plain object.');return o}
function keys(o,wanted,optional=[]){plain(o);const own=Reflect.ownKeys(o);require(own.every(k=>typeof k==='string'&&(wanted.includes(k)||optional.includes(k)))&&wanted.every(k=>Object.hasOwn(o,k)),'Unexpected or missing fields.');for(const k of own){const d=Object.getOwnPropertyDescriptor(o,k);require(d.enumerable&&Object.hasOwn(d,'value'),'Only own data fields are accepted.')}return o}
const identifier=v=>{require(typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v),'Invalid identifier.');return v};
function integer(v,min,max){require(Number.isSafeInteger(v)&&v>=min&&v<=max,'Integer outside virtual reader bounds.');return v}
function scaled(v,min,max){require(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max,'Value outside virtual reader bounds.');const n=Math.round(v*1000);require(n/1000===v,'Use at most three decimal places.');return n}
function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
export const DEFAULT_SAMPLE=freeze({schema:'bts.inert-monitor-wafer.v1',kind:'inert-monitor-wafer',units:'mm',id:'WITNESS-01',revision:0,diameterMm:25});
export const TRIANGLE=freeze({schema:'bts.synthetic-tc-trace.v1',mode:'synthetic-replay',id:'TRIANGLE-01',units:{time:'s',temperature:'degC'},points:[{timeS:0,temperatureC:300},{timeS:2,temperatureC:320},{timeS:4,temperatureC:300}]});
export const PLATEAU=freeze({...TRIANGLE,id:'PLATEAU-01',points:[{timeS:0,temperatureC:300},{timeS:2,temperatureC:320},{timeS:4,temperatureC:320},{timeS:6,temperatureC:300}]});
export function validateSample(x){keys(x,['schema','kind','units','id','revision','diameterMm']);require(x.schema===DEFAULT_SAMPLE.schema&&x.kind===DEFAULT_SAMPLE.kind&&x.units==='mm','Typed inert monitor wafer in mm required; extra history is not silently discarded.');return freeze({schema:x.schema,kind:x.kind,units:x.units,id:identifier(x.id),revision:integer(x.revision,0,Number.MAX_SAFE_INTEGER),diameterMm:scaled(x.diameterMm,1,50)/1000})}
export function validateTrace(x){keys(x,['schema','mode','id','points'],['units','origin']);require(x.schema===TRIANGLE.schema&&x.mode==='synthetic-replay'&&(!Object.hasOwn(x,'origin')||x.origin==='synthetic-replay'),'Only a synthetic observation trace is accepted; never a measured trace or command.');if(Object.hasOwn(x,'units')){keys(x.units,['time','temperature']);require(x.units.time==='s'&&x.units.temperature==='degC','Use s and degC.')}
 require(Array.isArray(x.points)&&x.points.length>=2&&x.points.length<=MAX_POINTS,'Require 2–1024 trace points.');let previous=-1;const points=[];for(let i=0;i<x.points.length;i++){const d=Object.getOwnPropertyDescriptor(x.points,String(i));require(d&&Object.hasOwn(d,'value'),'Sparse/accessor trace array refused.');const p=keys(d.value,['timeS','temperatureC']);const t=scaled(p.timeS,0,3600),c=scaled(p.temperatureC,-200,2000);require(i===0?t===0:t>previous,'Time must begin at zero and increase ≥1 ms.');previous=t;points.push({timeS:t/1000,temperatureC:c/1000})}
 return freeze({schema:x.schema,mode:x.mode,id:identifier(x.id),units:{time:'s',temperature:'degC'},points})}
const ms=p=>Math.round(p.timeS*1000),mc=p=>Math.round(p.temperatureC*1000);
export function analyze(trace){const p=validateTrace(trace).points,peak=Math.max(...p.map(mc));let dwell=0;const segments=[];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dt=ms(b)-ms(a),dc=mc(b)-mc(a),atPeak=mc(a)===peak&&mc(b)===peak;if(atPeak)dwell+=dt;segments.push({startS:a.timeS,endS:b.timeS,durationS:dt/1000,deltaMilliC:dc,durationMs:dt,rateCPerS:dc/dt,atPeak})}return freeze({durationS:p.at(-1).timeS,peakC:peak/1000,peakDwellS:dwell/1000,segments})}
export function reading(trace,t){const p=trace.points;integer(t,0,ms(p.at(-1)));let i=1;while(ms(p[i])<t)i++;const a=p[i-1],b=p[i],num=BigInt(mc(b)-mc(a))*BigInt(t-ms(a)),den=BigInt(ms(b)-ms(a));const sign=num<0n?-1n:1n;return mc(a)+Number(sign*((2n*(num<0n?-num:num)+den)/(2n*den)))}
const phaseSafe=s=>!['running','held'].includes(s.phase);
export const safeTerminal=s=>s.door==='closed'&&!s.unlocked&&s.custody!=='tray'&&!s.channel&&phaseSafe(s);
const initial=()=>freeze({trial:1,door:'closed',unlocked:false,custody:'staging',sample:DEFAULT_SAMPLE,channel:false,trace:TRIANGLE,phase:'idle',elapsedMs:0,lastReceipt:null,holdReason:null});
const basic=new Set(['UNLOCK','LOCK','OPEN','CLOSE','LOAD','RETRIEVE','CONNECT','DISCONNECT','START','FINISH','RESUME','ABORT','NEW_TRIAL']);
function command(x){plain(x);const d=Object.getOwnPropertyDescriptor(x,'type');require(d&&Object.hasOwn(d,'value')&&typeof d.value==='string','Missing command.');const type=d.value;
 if(basic.has(type)){keys(x,['type']);return freeze({type})}
 if(type==='ADVANCE'){keys(x,['type','ms']);return freeze({type,ms:integer(x.ms,1,3600000)})}
 if(type==='HOLD'){keys(x,['type','reason']);require(['operator','graphics-loss','startup-interruption','page-interruption'].includes(x.reason),'Unknown hold reason.');return freeze({type,reason:x.reason})}
 if(type==='SELECT_SAMPLE'){keys(x,['type','sample']);return freeze({type,sample:validateSample(x.sample)})}
 if(type==='SELECT_TRACE'){keys(x,['type','trace']);return freeze({type,trace:validateTrace(x.trace)})}
 throw Error('Unsupported command; no hardware commands exist.');
}
function observation(s,seq){return freeze({schema:'bts.rtp-tc-observation.v2',stationId:'03-11',sourceModelSha256:SOURCE_SHA,trial:s.trial,witness:s.sample,channelId:'TC-WAFER-01',sourceTrace:s.trace,metrics:analyze(s.trace),clockBasis:'indexed-synthetic-seconds',uncertainty:'synthetic arithmetic only; no measured or calibrated temperature',completedSeq:seq,physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false})}
function evolve(s,c,seq){
 const type=c.type,patch={},need=(ok,msg)=>require(ok,msg);
 switch(type){
 case 'UNLOCK':need(s.door==='closed'&&!s.unlocked&&phaseSafe(s),'Only unlock a closed, non-replaying dry drawer.');patch.unlocked=true;break;
 case 'LOCK':need(s.door==='closed'&&s.unlocked,'Only a closed unlocked drawer can relatch.');patch.unlocked=false;break;
 case 'OPEN':need(s.door==='closed'&&s.unlocked&&phaseSafe(s),'Unlock first; an active or held replay cannot open.');patch.door='open';break;
 case 'CLOSE':need(s.door==='open'&&phaseSafe(s),'Drawer must be open and replay inactive.');patch.door='closed';patch.unlocked=false;break;
 case 'LOAD':need(s.door==='open'&&s.custody==='staging'&&!s.channel&&s.phase==='idle','Open and load the staged witness only in a fresh trial.');patch.custody='tray';break;
 case 'CONNECT':need(s.door==='open'&&s.custody==='tray'&&!s.channel&&s.phase==='idle','Attach the virtual TC only at the open occupied tray before replay.');patch.channel=true;break;
 case 'DISCONNECT':need(s.door==='open'&&s.channel&&phaseSafe(s),'Open the inactive drawer before disconnecting.');patch.channel=false;break;
 case 'RETRIEVE':need(s.door==='open'&&s.custody==='tray'&&!s.channel&&phaseSafe(s),'Open, stop replay and disconnect before recovery.');patch.custody='recovered';break;
 case 'START':need(s.door==='closed'&&!s.unlocked&&s.custody==='tray'&&s.channel&&s.phase==='idle','Closed latched tray, witness and TC required.');patch.phase='running';break;
 case 'ADVANCE':case 'FINISH':{need(s.phase==='running'&&s.door==='closed'&&s.custody==='tray'&&s.channel,'No active replay.');const end=ms(s.trace.points.at(-1));patch.elapsedMs=type==='FINISH'?end:Math.min(end,s.elapsedMs+c.ms);if(patch.elapsedMs===end){patch.phase='complete';patch.lastReceipt=observation(s,seq)}break}
 case 'HOLD':need(s.phase==='running','Only active replay can hold.');patch.phase='held';patch.holdReason=c.reason;break;
 case 'RESUME':need(s.phase==='held'&&s.door==='closed'&&s.channel&&s.custody==='tray','No resumable held replay.');patch.phase='running';patch.holdReason=null;break;
 case 'ABORT':need(['running','held'].includes(s.phase),'No replay to abort.');patch.phase='aborted';patch.holdReason=null;break;
 case 'NEW_TRIAL':need(safeTerminal(s),'Recover the witness and seal the drawer first.');return freeze({...initial(),trial:s.trial+1,sample:s.sample,trace:s.trace,lastReceipt:s.lastReceipt});
 case 'SELECT_SAMPLE':need(safeTerminal(s)&&s.phase==='idle'&&s.custody==='staging','Sample selection requires a fresh sealed trial.');patch.sample=c.sample;break;
 case 'SELECT_TRACE':need(safeTerminal(s)&&s.phase==='idle'&&s.custody==='staging','Trace selection requires a fresh sealed trial.');patch.trace=c.trace;break;
 default:throw Error('Unknown command.');
 }
 return freeze({...s,...patch});
}
const recovery=s=>s.phase==='running'||s.phase==='held'?new Set(['HOLD','ABORT','FINISH']):s.door==='closed'&&s.unlocked?new Set([s.custody==='tray'?'OPEN':'LOCK']):s.door==='closed'&&s.custody==='tray'?new Set(['UNLOCK']):s.door==='open'&&s.channel?new Set(['DISCONNECT']):s.door==='open'&&s.custody==='tray'?new Set(['RETRIEVE']):s.door==='open'?new Set(['CLOSE']):new Set();
export const newSession=()=>freeze({schema:'bts.instrument.03-11.replay.v2',sourceModelSha256:SOURCE_SHA,events:[],state:initial()});
export function serialized(session){return JSON.stringify({schema:session.schema,sourceModelSha256:session.sourceModelSha256,events:session.events})}
const known=new WeakSet();
function mark(s){known.add(s);return s}
export function fresh(){return mark(newSession())}
export function step(session,input){
 try{require(known.has(session),'Untrusted session; replay it first.');const c=command(input),n=session.events.length,s=session.state;require(n<MAX_EVENTS,'Journal full; export.');if(n>=MAX_EVENTS-12||serialized(session).length>MAX_RAW-100000)require(recovery(s).has(c.type),'Journal reserve is for safe return only; export first.');
 const next=evolve(s,c,n+1),events=[...session.events,freeze({seq:n+1,command:c,from:s.custody,to:next.custody})];const result=mark(freeze({...session,events,state:next}));require(serialized(result).length<=MAX_RAW,'Trace journal exceeds bounded storage.');return Object.freeze({accepted:true,session:result,reason:c.type.replaceAll('_',' ').toLowerCase()});
 }catch(e){return Object.freeze({accepted:false,reason:e.message,session})}}
export function restore(raw){require(typeof raw==='string'&&raw.length<=MAX_RAW,'Session storage bound exceeded.');const doc=keys(JSON.parse(raw),['schema','sourceModelSha256','events']);require(doc.schema===newSession().schema&&doc.sourceModelSha256===SOURCE_SHA&&Array.isArray(doc.events)&&doc.events.length<=MAX_EVENTS,'Wrong session revision or source.');let s=fresh();for(const e of doc.events){keys(e,['seq','command','from','to']);const r=step(s,e.command);require(r.accepted,'Invalid journal: '+r.reason);s=r.session;require(JSON.stringify(e)===JSON.stringify(s.events.at(-1)),'Noncanonical or falsified journal event.')}require(serialized(s)===raw,'Noncanonical session bytes; retained for inspection.');return s}
export const receipt=s=>s.state.lastReceipt;
