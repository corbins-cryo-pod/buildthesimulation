/** Cold, dimensionless teaching model. No energization, actual pressure or surface preparation. */
export const SOURCE_HTML_SHA='055f7af7cde10ddfff8d04bbf80cf5f650efaa61d0150562035302927923e9d4';
export const SOURCE_SHA='e85115f5bd523fe990a56947ef21440754edb041cc52aa73dd204a20873e0aff';
export const SCHEMA='bts.harrick.cold-index.v1', MAX_EVENTS=512, MAX_RAW=1200000;
export const SOURCE=Object.freeze({carrierTravelM:.15,doorDeg:-110,couponSizeUm:Object.freeze([20000,30000,1000]),holderOpeningUm:Object.freeze([40000,76000]),doorPlaneM:.125,sourceCarrierRearM:.009,extendedCarrierRearM:.159});
export const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
export const DEFAULT_COUPON=freeze({schema:'bts.inert-harrick-coupon.v1',id:'COLD-0312',revision:0,sizeUm:[20000,30000,1000]});
const assert=(c,s)=>{if(!c)throw Error(s)};
const plain=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
function keys(x,expected){assert(plain(x),'Plain record required.');const descriptors=Object.getOwnPropertyDescriptors(x);assert(Reflect.ownKeys(descriptors).length===expected.length&&expected.every(k=>Object.hasOwn(descriptors,k)&&'value'in descriptors[k]&&descriptors[k].enumerable),'Unexpected or accessor fields.');}
function token(x){assert(typeof x==='string'&&/^[A-Za-z0-9._-]{1,64}$/.test(x),'Invalid identity.');return x}
const integer=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
export function validateCoupon(x){
 keys(x,['schema','id','revision','sizeUm']);assert(x.schema===DEFAULT_COUPON.schema&&integer(x.revision,0,1000000),'Unsupported coupon revision.');
 assert(Array.isArray(x.sizeUm)&&Object.getPrototypeOf(x.sizeUm)===Array.prototype&&Reflect.ownKeys(x.sizeUm).length===4&&[0,1,2].every(i=>{const d=Object.getOwnPropertyDescriptor(x.sizeUm,String(i));return d&&'value'in d&&d.value===SOURCE.couponSizeUm[i]}),'Only the exact authored 20 × 30 × 1 mm inert body is supported; geometry cannot be replaced by metadata.');
 return freeze({schema:DEFAULT_COUPON.schema,id:token(x.id),revision:x.revision,sizeUm:[...SOURCE.couponSizeUm]});
}
const modes=['slow','normal','fast'], types=['OPEN','CLOSE','EXTEND','RETRACT','LOAD','RECOVER','DRAW','HOLD','EQUALIZE','ADVANCE','GAUGE','RESPONSE','RESET','CONTEXT_HOLD'];
function command(x){
 assert(plain(x),'Command record required.');let d=Object.getOwnPropertyDescriptor(x,'type');assert(d&&'value'in d&&types.includes(d.value),'Unrecognized command (RF and main power locked off).');const t=d.value;
 if(t==='LOAD'){keys(x,['type','coupon']);return freeze({type:t,coupon:validateCoupon(x.coupon)})}
 if(t==='ADVANCE'){keys(x,['type','steps']);assert([1,4].includes(x.steps),'Only one or four abstract ticks.');return freeze({type:t,steps:x.steps})}
 if(t==='GAUGE'){keys(x,['type','on']);assert(typeof x.on==='boolean','Gauge Boolean required.');return freeze({type:t,on:x.on})}
 if(t==='RESPONSE'){keys(x,['type','response']);assert(modes.includes(x.response),'Unknown response.');return freeze({type:t,response:x.response})}
 if(t==='RESET'){keys(x,['type','runId']);return freeze({type:t,runId:token(x.runId)})}
 keys(x,['type']);return freeze({type:t})
}
export function newSession(runId='HARRICK-INITIAL'){
 return freeze({schema:SCHEMA,source:SOURCE_SHA,runId:token(runId),events:[],state:initial()})
}
function initial(){return freeze({door:'closed',carrier:'inside',custody:'staged',coupon:null,index:100000,clock:0,mode:'idle',response:'normal',gauge:true,visited:false,minimum:100000,rf:false,power:false,materialRevisionChanged:false})}
export function safeTerminal(s){return s.door==='closed'&&s.carrier==='inside'&&s.custody!=='holder'&&s.index===100000&&s.mode==='idle'}
export function recoveryAction(s){
 if(s.index===100000&&s.mode==='drawing')return 'HOLD';
 if(s.index!==100000)return s.mode==='equalizing'?'ADVANCE':'EQUALIZE';
 if(s.custody==='holder'){
  if(s.door==='closed')return 'OPEN';if(s.carrier==='inside')return 'EXTEND';return 'RECOVER';
 }
 if(s.carrier==='outside')return 'RETRACT';if(s.door==='open')return 'CLOSE';return 'DONE';
}
function tick(s,steps){
 let p=s.index,clock=s.clock,mode=s.mode;assert(p>=20000&&p<=100000,'Invalid index.');
 assert(['drawing','equalizing'].includes(mode),'No running abstract response.');
 for(let i=0;i<steps;i++){
  if(!['drawing','equalizing'].includes(mode))break;
  clock++;assert(clock<=2048,'Abstract tick capacity reached.');
  if(mode==='drawing'){
   const factors={slow:850,normal:660,fast:420};p=20000+Math.floor((p-20000)*factors[s.response]/1000);
   if(p<=20000){p=20000;mode='hold'}
  }else{p=100000-Math.floor((100000-p)*600/1000);if(p>=99000){p=100000;mode='idle'}}
 }
 return {index:p,clock,mode,minimum:Math.min(s.minimum,p)}
}
function reduce(s,c){
 const t=c.type,n={...s};switch(t){
 case 'OPEN':assert(s.door==='closed'&&s.index===100000&&s.mode==='idle','Opening blocked until abstract index is fully equalized and idle.');n.door='open';break;
 case 'CLOSE':assert(s.door==='open'&&s.carrier==='inside'&&s.index===100000,'Retract carrier before seating door.');n.door='closed';if(s.custody==='holder')n.visited=true;break;
 case 'EXTEND':assert(s.door==='open'&&s.carrier==='inside'&&s.index===100000&&s.mode==='idle','Open equalized chamber before extending carrier.');n.carrier='outside';break;
 case 'RETRACT':assert(s.door==='open'&&s.carrier==='outside'&&s.index===100000,'Carrier retraction requires open equalized chamber.');n.carrier='inside';break;
 case 'LOAD':assert(s.door==='open'&&s.carrier==='outside'&&s.custody==='staged','Only staged inert body may enter exposed carrier once.');n.coupon=c.coupon;n.custody='holder';break;
 case 'RECOVER':assert(s.door==='open'&&s.carrier==='outside'&&s.custody==='holder'&&s.index===100000,'Expose the equalized holder to recover the same body.');n.custody='recovered';break;
 case 'DRAW':assert(s.door==='closed'&&s.carrier==='inside'&&s.custody==='holder'&&s.mode==='idle'&&s.index===100000,'Inert coupon must be seated behind a closed door at rest.');n.mode='drawing';break;
 case 'HOLD':assert(['drawing','equalizing'].includes(s.mode),'No active response to hold.');n.mode=s.index===100000?'idle':'hold';break;
 case 'CONTEXT_HOLD':assert(['drawing','equalizing'].includes(s.mode),'No active response.');n.mode=s.index===100000?'idle':'hold';break;
 case 'EQUALIZE':assert(s.door==='closed'&&s.carrier==='inside'&&s.index<100000&&s.mode!=='equalizing','Only a sealed unequalized teaching state can equalize.');n.mode='equalizing';break;
 case 'ADVANCE':Object.assign(n,tick(s,c.steps));break;
 case 'GAUGE':assert(s.gauge!==c.on,'Indicator state already selected.');n.gauge=c.on;break;
 case 'RESPONSE':assert(s.mode==='idle'&&s.index===100000&&s.response!==c.response,'Choose a different response only at rest.');n.response=c.response;break;
 default:throw Error('Unsupported command.');
 }return freeze(n)
}
export function step(session,input){
 try{
  const c=command(input);if(c.type==='RESET'){assert(safeTerminal(session.state),'Finish custody and close an equalized station before resetting.');return {accepted:true,session:newSession(c.runId),reason:'New inert trial.'}}
  const s=session.state,count=session.events.length;
  // Reserve 64 events and 64 abstract ticks for the bounded equalize/retract/recover path and context hold.
  assert(count<MAX_EVENTS,'Journal is full; export the available saved state.');
  if(count>=MAX_EVENTS-64||s.clock>=1984){const safe=recoveryAction(s);assert(c.type===safe||c.type==='CONTEXT_HOLD'&&count<MAX_EVENTS-20||safe==='DONE'&&c.type==='GAUGE','Reserved capacity: finish the current recovery path.');if(safe==='DONE')throw Error('Export or start a new trial.')}
  const n=reduce(s,c);const e=freeze({seq:count+1,command:c,from:s,to:n});
  const next=freeze({schema:SCHEMA,source:SOURCE_SHA,runId:session.runId,events:[...session.events,e],state:n});return {accepted:true,session:next,reason:c.type.replaceAll('_',' ').toLowerCase()+' accepted.'}
 }catch(e){return {accepted:false,session,reason:e.message}}
}
export function serialized(s){const raw=JSON.stringify(s);assert(raw.length<=MAX_RAW,'Session too large.');return raw}
export function restore(raw){
 assert(typeof raw==='string'&&raw.length<=MAX_RAW,'Session size invalid.');const j=JSON.parse(raw);keys(j,['schema','source','runId','events','state']);assert(j.schema===SCHEMA&&j.source===SOURCE_SHA&&Array.isArray(j.events)&&j.events.length<=MAX_EVENTS,'Source/schema mismatch.');
 let s=newSession(j.runId);for(const e of j.events){keys(e,['seq','command','from','to']);assert(e.command?.type!=='RESET','Nested reset not replayable.');const r=step(s,e.command);assert(r.accepted,'Journal refusal: '+r.reason);s=r.session;assert(JSON.stringify(s.events.at(-1))===JSON.stringify(e),'Event or derived state mismatch.')}
 assert(serialized(s)===raw,'Noncanonical journal or final state mismatch.');return s
}
export function receipt(s){const st=s.state;assert(safeTerminal(st)&&st.custody==='recovered'&&st.visited&&st.minimum<100000,'A completed closed visit, index excursion and same-body recovery are required.');
 const owners=s.events.filter(e=>e.from.custody!==e.to.custody).map(e=>({seq:e.seq,from:e.from.custody,to:e.to.custody,coupon:e.to.coupon}));assert(owners.length===2&&owners[0].to==='holder'&&owners[1].to==='recovered','Not a single valid custody round trip.');
 return freeze({schema:'bts.harrick.inert-receipt.v1',source:SOURCE_SHA,runId:s.runId,coupon:st.coupon,owners,minimumIndex:st.minimum/1000,abstractTicks:st.clock,rfEnergized:false,physical:false,measured:false,calibrated:false,materialRevisionChanged:false,operationQualified:false});
}
export function trace(s){const points=[{tick:0,index:100,mode:'idle',gauge:true}];for(const e of s.events){if(e.command.type!=='ADVANCE')continue;let v={...e.from};for(let i=0;i<e.command.steps&&['drawing','equalizing'].includes(v.mode);i++){v={...v,...tick(v,1)};points.push({tick:v.clock,index:v.index/1000,mode:v.mode,gauge:v.gauge});}}return freeze(points)}
