// Source-bound, de-energized registration teaching model; no manufacturing commands.
export const HTML_SHA='bb5ed8a3583ea3474de0b5510458af8ba308b27d350ed2f4ca82eeee063d25e3';
export const SOURCE_SHA='9ad2051d9260f9127ce76a060c5e2d16b627e976290be97106e6eed8dcf9666e';
export const SCHEMA='bts.instrument.04-10.cold-index.v2', MAX_EVENTS=1024,MAX_RAW=400000;
const require=(v,m)=>{if(!v)throw Error(m)};
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
function fields(o,list){require(o&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null),'Expected a plain command.');let own=Reflect.ownKeys(o);require(own.length===list.length&&list.every(k=>own.includes(k)),'Unexpected or missing fields.');for(const k of own){const d=Object.getOwnPropertyDescriptor(o,k);require(d.enumerable&&Object.hasOwn(d,'value'),'Only own data fields accepted.')}return o}
export const COUPON=freeze({sampleId:'GRID-04-10',couponId:'R4-COLD-COUPON-01',revision:1,materialRevisionChanged:false});
export const SOURCE_POSE=freeze({home:[-.86,.882,.22],seat:[-.86,.882,.04],strokeM:.18,flipDeg:180,keyStrokeM:.004});
const ref=[[0,0],[8000,0],[1000,5000],[7000,3000]],obs=[[10000,20000],[10000,28000],[15000,21000],[13000,27000]];
const held=obs.map((p,i)=>i===3?[p[0]+60,p[1]]:p);
export const CASES=freeze({'nominal':{id:'nominal',origin:'November authored nominal',reference:ref,observed:obs,ring:[12090,24120]},'ring-fail':{id:'ring-fail',origin:'November authored ring-failure example',reference:ref,observed:obs,ring:[12180,24240]},'check-fail':{id:'check-fail',origin:'New synthetic independent-check offset +60 µm (x)',reference:ref,observed:held,ring:[12090,24120]}});
export const FEATURE=freeze({center:[4000,2000],radius:350,ringRadius:600,tolerance:50,units:'µm'});
function squared(a,b){return BigInt(a[0]-b[0])**2n+BigInt(a[1]-b[1])**2n}
function isqrt(n){let lo=0n,hi=n+1n;while(hi-lo>1n){const m=(hi+lo)>>1n;if(m*m<=n)lo=m;else hi=m}return lo}
function nearest(n){const r=isqrt(n);return Number(4n*n>=(2n*r+1n)**2n?r+1n:r)}
// Three fixed, asymmetric fit points. Use centered integer covariance and prove the
// exact indexed 90° orientation; never silently apply this restricted solver to uploads.
export function inspection(caseId,seq){
 require(typeof caseId==='string'&&Object.hasOwn(CASES,caseId),'Unknown authored case.');const d=CASES[caseId];
 const a=d.reference.slice(0,3).map(([x,y])=>[x,-y]),b=d.observed.slice(0,3),sum=z=>z.reduce((q,p)=>[q[0]+p[0],q[1]+p[1]],[0,0]);
 const A=sum(a),B=sum(b),v=a.map(p=>[3*p[0]-A[0],3*p[1]-A[1]]),w=b.map(p=>[3*p[0]-B[0],3*p[1]-B[1]]);
 let dot=0,cross=0;for(let i=0;i<3;i++){dot+=v[i][0]*w[i][0]+v[i][1]*w[i][1];cross+=v[i][0]*w[i][1]-v[i][1]*w[i][0]}
 require(dot===0&&cross>0,'Fixed teaching data no longer establishes the exact 90° orientation.');
 const trans=[(B[0]+A[1])/3,(B[1]-A[0])/3];require(trans.every(Number.isInteger),'Expected integral translation for the fixed dataset.');
 const transform=([x,y])=>[y+trans[0],x+trans[1]],projected=d.reference.map(transform),errors=projected.map((p,i)=>squared(p,d.observed[i])),fit=errors.slice(0,3).reduce((n,v)=>v>n?v:n,0n),check=errors[3];
 const valid=fit<=BigInt(FEATURE.tolerance)**2n&&check<=BigInt(FEATURE.tolerance)**2n;
 const diagnostic=freeze({caseId,completedSeq:seq,fitAngleDeg:90,translationUm:trans,fitMaxUm:nearest(fit),heldOutUm:nearest(check),heldOutPass:valid,observationsUm:d.observed,referenceUm:d.reference,sourceOrigin:d.origin,physical:false,measured:false,calibrated:false,operationQualified:false});
 if(!valid)return {diagnostic,receipt:null};
 const center=transform(FEATURE.center),offset2=squared(center,d.ring),clear=FEATURE.ringRadius-FEATURE.radius-nearest(offset2),pass=offset2<=BigInt(FEATURE.ringRadius-FEATURE.radius)**2n;
 return {diagnostic,receipt:freeze({schema:'bts.r4-cold-registration.v2',stationId:'04-10',sourceModelSha256:SOURCE_SHA,coupon:COUPON,caseId,sourceOrigin:d.origin,completedSeq:seq,index:'seated-reverse',units:'µm',reflection:{axis:'local-X',angleDeg:180,determinant:-1},rotationDeg:90,translationUm:trans,fitMaxUm:nearest(fit),heldOutUm:nearest(check),referenceUm:d.reference,observationsUm:d.observed,projectedUm:projected,ringCenterUm:d.ring,ringRadiusUm:FEATURE.ringRadius,featureCenterUm:center,featureRadiusUm:FEATURE.radius,offsetSquaredUm2:Number(offset2),offsetRoundedUm:nearest(offset2),signedClearanceRoundedUm:clear,withinRing:pass,physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,laserEnabled:false,kerf:null,heatAffectedWidth:null})};
}
export const safeTerminal=s=>s.owner==='home'&&s.face==='front'&&!s.hold;
const initial=()=>freeze({coupon:COUPON,owner:'home',face:'front',caseId:'nominal',hold:null,attempt:null,lastReceipt:null,activeInspection:null});
function command(x){
 require(x&&typeof x==='object','Expected command.');const t=Object.getOwnPropertyDescriptor(x,'type');require(t&&Object.hasOwn(t,'value')&&typeof t.value==='string','Missing data command.');const type=t.value;
 if(['SEAT','FLIP','INSPECT','UNSEAT','RESUME'].includes(type)){fields(x,['type']);return freeze({type})}
 if(type==='SELECT'){fields(x,['type','caseId']);require(typeof x.caseId==='string'&&Object.hasOwn(CASES,x.caseId),'Only fixed authored cases permitted.');return freeze({type,caseId:x.caseId})}
 if(type==='HOLD'){fields(x,['type','reason']);require(['graphics-loss','page-interruption','startup-interruption'].includes(x.reason),'Unsupported hold reason.');return freeze({type,reason:x.reason})}
 throw Error('No hardware, laser or process command exists.');
}
function evolve(s,c,seq){
 if(s.hold)require(c.type==='RESUME','Held virtual fixture: acknowledge interruption first.');
 let patch={};
 switch(c.type){
 case 'SELECT':require(safeTerminal(s),'Recover to front home before selecting another observation set.');patch={caseId:c.caseId,attempt:null,lastReceipt:null,activeInspection:null};break;
 case 'SEAT':require(safeTerminal(s),'Seat only from front home.');patch={owner:'index',activeInspection:null};break;
 case 'FLIP':require(s.owner==='index','Seat the coupon before flipping.');patch={face:s.face==='front'?'reverse':'front',activeInspection:null};break;
 case 'INSPECT':require(s.owner==='index'&&s.face==='reverse','Seat and index the reverse face before inspecting.');{const {diagnostic,receipt}=inspection(s.caseId,seq);patch={attempt:diagnostic,lastReceipt:receipt,activeInspection:seq}}break;
 case 'UNSEAT':require(s.owner==='index'&&s.face==='front','Return to front before recovering the same coupon.');patch={owner:'home',activeInspection:null};break;
 case 'HOLD':require(s.owner==='index'&&!s.hold,'Only an indexed fixture can hold.');patch={hold:c.reason};break;
 case 'RESUME':require(s.hold!==null,'No held fixture.');patch={hold:null};break;
 default:throw Error('Unknown command.');
 }
 return freeze({...s,...patch});
}
const known=new WeakSet(),mark=s=>(known.add(s),s);
export const fresh=()=>mark(freeze({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:[],state:initial()}));
export const serialized=s=>JSON.stringify({schema:s.schema,sourceModelSha256:s.sourceModelSha256,events:s.events});
export function step(s,input){
 try{
 require(known.has(s),'Untrusted session; replay first.');const c=command(input),n=s.events.length;require(n<MAX_EVENTS,'Journal is full. Export first.');
 if(n>=MAX_EVENTS-8){const a=s.state;require(a.hold?c.type==='RESUME':a.owner==='index'&&(['HOLD'].includes(c.type)||(a.face==='reverse'?c.type==='FLIP':c.type==='UNSEAT')),'Journal reserve protects safe return only. Export first.')}
 const state=evolve(s.state,c,n+1);const minimumReturn=state.owner==='index'?(state.face==='reverse'?2:1)+(state.hold?1:0):0;require(MAX_EVENTS-n-1>=minimumReturn,'Journal reserve cannot accommodate this hold; safe return remains possible in current journal.');const event=freeze({seq:n+1,command:c,from:s.state.owner,to:state.owner,face:state.face}),next=mark(freeze({...s,events:[...s.events,event],state}));require(serialized(next).length<=MAX_RAW,'Journal exceeds size bound.');
 return Object.freeze({accepted:true,session:next,reason:c.type==='INSPECT'?(state.lastReceipt?state.lastReceipt.withinRing?'Synthetic placement within ring.':'Synthetic placement outside ring.':'Held-out check failed; no placement receipt.'):'Committed '+c.type.toLowerCase()+'.'});
 }catch(e){return Object.freeze({accepted:false,session:s,reason:e.message})}
}
export function restore(raw){require(typeof raw==='string'&&raw.length<=MAX_RAW,'Session storage bound exceeded.');const d=fields(JSON.parse(raw),['schema','sourceModelSha256','events']);require(d.schema===SCHEMA&&d.sourceModelSha256===SOURCE_SHA&&Array.isArray(d.events)&&d.events.length<=MAX_EVENTS,'Wrong session revision or source.');let s=fresh();for(const e of d.events){fields(e,['seq','command','from','to','face']);const r=step(s,e.command);require(r.accepted,'Invalid event: '+r.reason);s=r.session;require(JSON.stringify(e)===JSON.stringify(s.events.at(-1)),'Noncanonical or falsified event.')}require(serialized(s)===raw,'Noncanonical journal; original bytes retained.');return s}
export const receipt=s=>s.state.lastReceipt;
