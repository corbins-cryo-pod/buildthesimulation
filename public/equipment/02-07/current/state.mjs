export const SOURCE_SHA='56e5e614cd22ec948c073bcc519e6c66b64609ab16a5fe911b0a31fabca7e087';
export const SOLVER_SHA='920eed84f7de48e9525553df971e85369d13b17d2611738ce0f6bb5fa6bb36b7';
// Import only the bytes whose SHA was verified, not a separate URL fetch subject to cache/race drift.
async function pinnedSolver(){
 const url=new URL('../solver.mjs',import.meta.url),node=typeof process!=='undefined'&&!!process.versions?.node;let bytes,actual,uri;
 if(node){const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');bytes=await readFile(url);actual=createHash('sha256').update(bytes).digest('hex')}
 else{const response=await fetch(url,{cache:'no-store'});if(!response.ok)throw Error('Original maintained solver fetch failed.');bytes=await response.arrayBuffer();actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')}
 if(actual!==SOLVER_SHA)throw Error('Original maintained solver integrity mismatch.');
 if(node)return import('data:text/javascript;base64,'+bytes.toString('base64'));
 uri=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{return await import(uri)}finally{URL.revokeObjectURL(uri)}
}
const {CAL,EXAMPLE,validate,simulate,speedHistory}=await pinnedSolver();

export const SCHEMA='bts.spin-coater.virtual-session.v2';
export const MAX_EVENTS=256, NORMAL_EVENTS=224, MAX_RAW=750000;
const req=(ok,message)=>{if(!ok)throw Error(message)};
const plain=o=>!!o&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
export function freeze(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
function keys(o,required){req(plain(o),'Plain data object required.');const d=Object.getOwnPropertyDescriptors(o),k=Reflect.ownKeys(d);req(k.length===required.length&&k.every(x=>typeof x==='string'&&required.includes(x)&&'value'in d[x]&&d[x].enumerable),'Unexpected or accessor-bearing fields.');return Object.fromEntries(required.map(x=>[x,d[x].value]))}
function safeString(s,max=96){req(typeof s==='string'&&s.length>0&&s.length<=max&&s.trim()===s&&!/[\x00-\x1f\x7f]/.test(s),'Invalid identifier.');return s}
function arrayStrings(a){req(Array.isArray(a)&&a.length<=64,'At most 64 contact IDs.');const ds=Object.getOwnPropertyDescriptors(a);req(Reflect.ownKeys(ds).length===a.length+1,'Dense contact ID array required.');const v=[];for(let i=0;i<a.length;i++){const d=ds[String(i)];req(d&&'value'in d&&d.enumerable,'Data contact ID required.');v.push(safeString(d.value))}req(new Set(v).size===v.length,'Duplicate contact ID.');return v}
freeze(CAL);freeze(EXAMPLE);const jobKeys=Object.keys(EXAMPLE);
export function normalizeJob(o){if(typeof o==='string'){req(o.length<=16000,'Job JSON exceeds bound.');o=JSON.parse(o)}const j=keys(o,jobKeys);j.sampleId=safeString(j.sampleId);j.contactIds=arrayStrings(j.contactIds);for(const k of jobKeys){if(typeof EXAMPLE[k]==='number')req(typeof j[k]==='number'&&Number.isFinite(j[k])&&!Object.is(j[k],-0),'Finite canonical numeric field required.')}validate(j);return freeze(j)}
const NOMINAL=normalizeJob(EXAMPLE);
const signature=j=>JSON.stringify([j.diameter_mm,j.contactIds]);
const identity=j=>JSON.stringify([j.sampleId,j.parentRevision]);
function jobRecord(j){return freeze({key:identity(j),signature:signature(j)})}
const empty=()=>freeze({revision:0,job:NOMINAL,custody:'rack',lid:false,vacuum:false,utility:true,dispensed:false,phase:'idle',segment:0,hold:false,result:null,jobRecords:[jobRecord(NOMINAL)],completed:[]});
export const safeTerminal=s=>s.custody!=='chuck'&&!s.vacuum&&!s.dispensed&&!s.hold&&!['running','paused'].includes(s.phase);
const SIMPLE=['OPEN','CLOSE','SEAT','RECOVER','VACUUM_ON','VACUUM_OFF','DISPENSE','START','PAUSE','RUN','ADVANCE','ABORT','HOLD','RESUME'];
export function normalCommand(o){req(plain(o),'Plain command required.');let d=Object.getOwnPropertyDescriptor(o,'type');req(d&&'value'in d&&typeof d.value==='string','Command type required.');if(d.value==='JOB'){const j=keys(o,['type','job']);return freeze({type:'JOB',job:normalizeJob(j.job)})}
 if(d.value==='UTILITY'){const j=keys(o,['type','available']);req(typeof j.available==='boolean','Utility availability must be boolean.');return freeze(j)}
 req(SIMPLE.includes(d.value),'Unsupported command.');return freeze(keys(o,['type']))}
export function history(s){return speedHistory(s.job)}
const idle=s=>!['running','paused'].includes(s.phase);
function apply(s,c){let next={...s,revision:s.revision+1};
 if(c.type==='HOLD'){req(s.custody==='chuck'&&!s.hold,'No mounted body requiring hold.');next.hold=true;if(s.phase==='running')next.phase='paused';return freeze(next)}
 if(c.type==='RESUME'){req(s.hold,'No recorded hold.');next.hold=false;return freeze(next)}
 req(!s.hold,'Inspection hold: clear deliberately before using controls.');
 switch(c.type){
 case 'JOB':{req(safeTerminal(s),'Recover the wafer and release all virtual connections first.');const r=jobRecord(c.job),old=s.jobRecords.find(x=>x.key===r.key);req(!old||old.signature===r.signature,'Conflicting geometry/contact lineage for the same sample/revision.');req(!s.completed.includes(r.key),'This parent already has a committed prediction; import a distinct revision or sample.');req(old||s.jobRecords.length<64,'Job identity history capacity reached.');next={...next,job:c.job,custody:'rack',phase:'idle',segment:0,result:null,jobRecords:old?s.jobRecords:[...s.jobRecords,r]};break}
 case 'UTILITY':req(idle(s)&&!s.vacuum&&!s.dispensed,'Cannot change availability with a secured or active fixture.');req(s.utility!==c.available,'No utility change.');next.utility=c.available;break;
 case 'OPEN':req(idle(s)&&!s.lid,'Lid locked while a history is running or paused.');next.lid=true;break;
 case 'CLOSE':req(idle(s)&&s.lid,'Lid already closed or history active.');next.lid=false;break;
 case 'SEAT':req(s.lid&&s.custody==='rack'&&s.phase==='idle','Open the lid with the incoming wafer in rack custody.');validate(s.job);next.custody='chuck';break;
 case 'RECOVER':req(s.lid&&s.custody==='chuck'&&idle(s)&&!s.vacuum&&!s.dispensed,'Open lid, clear dose and release virtual vacuum before recovery.');next.custody='recovered';break;
 case 'VACUUM_ON':req(s.custody==='chuck'&&s.utility&&!s.vacuum&&s.phase==='idle','A seated available fixture is required.');next.vacuum=true;break;
 case 'VACUUM_OFF':req(s.vacuum&&idle(s)&&!s.dispensed,'Abort or finish the virtual history before releasing vacuum.');next.vacuum=false;break;
 case 'DISPENSE':req(s.custody==='chuck'&&s.vacuum&&s.lid&&s.utility&&s.phase==='idle'&&!s.dispensed,'Open lid and seat, secure and clear the virtual fixture first.');validate(s.job);next.dispensed=true;break;
 case 'START':req(s.custody==='chuck'&&s.vacuum&&s.dispensed&&!s.lid&&s.utility&&s.phase==='idle','Teaching interlock: seated, vacuum available/engaged, authored dose and closed lid.');req(!s.completed.includes(identity(s.job)),'Prediction for this parent already committed.');validate(s.job);next.phase='running';next.segment=0;break;
 case 'PAUSE':req(s.phase==='running','History is not running.');next.phase='paused';break;
 case 'RUN':req(s.phase==='paused','History not paused.');next.phase='running';break;
 case 'ADVANCE':{req(['running','paused'].includes(s.phase),'No indexed virtual history active.');const h=history(s);req(s.segment<h.steps.length,'History already complete.');next.segment=s.segment+1;if(next.segment===h.steps.length){next.phase='complete';next.dispensed=false;next.completed=[...s.completed,identity(s.job)];next.result=simulate(s.job)}break}
 case 'ABORT':req(s.dispensed||['running','paused'].includes(s.phase),'No pending virtual dose/history.');next.phase='aborted';next.dispensed=false;next.result=null;next.segment=0;break;
 default:throw Error('Unexpected command.');
 }
 return freeze(next)
}
export function indexed(s){const h=history(s),n=s.segment;
 const step=h.steps[Math.min(n,h.steps.length-1)]??null,t=n>0?h.steps[n-1].end_s:0,r=n>0?h.steps[n-1].end_rpm:0;
 return freeze({segment:n,totalSegments:h.steps.length,time_s:t,rpm:r,next: n<h.steps.length?step:null,total_s:h.total_s});
}
// Reserve every remaining explicit custody recovery step, even after repeated holds.
const recoveryNeeded=s=>s.custody!=='chuck'?0:Number(s.hold)+Number(s.dispensed||!idle(s))+Number(!s.lid)+Number(s.vacuum)+1;
const AUTH=new WeakSet();function mark(v){const f=freeze(v);AUTH.add(f);return f}
export function fresh(){return mark({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,solverSha256:SOLVER_SHA,events:[],state:empty()})}
export function serialized(s){req(AUTH.has(s),'Unrecognized session.');return JSON.stringify({schema:s.schema,sourceModelSha256:s.sourceModelSha256,solverSha256:s.solverSha256,events:s.events})}
export function step(s,command){try{req(AUTH.has(s),'Unrecognized session.');const c=normalCommand(command);req(s.events.length<MAX_EVENTS,'Journal at capacity.');const recovery=['HOLD','RESUME','ABORT','OPEN','VACUUM_OFF','RECOVER','ADVANCE','PAUSE'].includes(c.type);req(recovery||s.events.length<NORMAL_EVENTS,'Recovery reserve: stop and recover before archive.');const next=apply(s.state,c);req(s.events.length+1+recoveryNeeded(next)<=MAX_EVENTS,'Remaining journal capacity reserved for explicit wafer recovery; recover and archive now.');const event=freeze({sequence:s.events.length+1,command:c});return {accepted:true,session:mark({...s,events:[...s.events,event],state:next}),reason:c.type==='ADVANCE'&&next.phase==='complete'?'Indexed history complete; original solver prediction committed.':c.type+' · virtual journal saved.'}}catch(e){return {accepted:false,session:s,reason:e.message}}}
export function restore(raw){req(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal exceeds bound.');const d=keys(JSON.parse(raw),['schema','sourceModelSha256','solverSha256','events']);req(d.schema===SCHEMA&&d.sourceModelSha256===SOURCE_SHA&&d.solverSha256===SOLVER_SHA&&Array.isArray(d.events)&&d.events.length<=MAX_EVENTS,'Incompatible journal/source.');let s=fresh();for(const e of d.events){const q=keys(e,['sequence','command']);req(q.sequence===s.events.length+1,'Non-contiguous journal.');const r=step(s,q.command);req(r.accepted,'Replay refusal at '+q.sequence+': '+r.reason);s=r.session}req(serialized(s)===raw,'Non-canonical saved bytes; explicitly repair from a canonical archive.');return s}
export function prediction(s){req(AUTH.has(s),'Unrecognized session.');const v=s.state;req(v.custody==='recovered'&&v.phase==='complete'&&v.result&&!v.hold,'Complete and recover the same wafer before exporting prediction.');return v.result}
export function receipt(s){const result=prediction(s);return freeze({schema:'bts.spin-coater.virtual-observation.v1',station:'02-07',sampleId:result.sampleId,sourceParentRevision:result.parentRevision,predictionRevision:result.revision,sourceModelSha256:SOURCE_SHA,solverSha256:SOLVER_SHA,sourceCalibration:CAL.id,physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,actualProcessCompleted:false,custody:s.state.custody,completedHistorySegments:s.state.segment,journalLength:s.events.length,result})}
