// Pure source-bound cold wafer projection. No equipment process commands.
export const HTML_SHA='bc8612db8406509a7f08ad57f3231a55dbf6d572604546ce6262ac7082f6dfe9';
export const SOURCE_SHA='73b07d226328b452991f52375e973e7d44ab5f9e05be0728f80057c9dcc9c4ed';
export const SCHEMA='bts.instrument.04-12.cold-pair.v2',MAX_EVENTS=1024,MAX_RAW=400000;
const require=(v,m)=>{if(!v)throw Error(m)};
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
function fields(o,list){require(o&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null),'Expected a plain record.');const own=Reflect.ownKeys(o);require(own.length===list.length&&list.every(k=>own.includes(k)),'Unexpected or missing fields.');for(const k of own){const d=Object.getOwnPropertyDescriptor(o,k);require(d.enumerable&&Object.hasOwn(d,'value'),'Only own data fields accepted.')}return o}
export const WAFERS=freeze({lower:{sampleId:'WAFER-L',revision:2,bodyId:'EVG-COLD-LOWER',materialLabel:'authored silicon disc',diameterMm:100,thicknessMm:.55},upper:{sampleId:'WAFER-U',revision:4,bodyId:'EVG-COLD-UPPER',materialLabel:'authored glass disc',diameterMm:100,thicknessMm:.60}});
export const CASES=freeze({square:{label:'Original square windows',lower:[10000,10000],upper:[10000,10000]},rectangle:{label:'Authored rectangular comparison',lower:[10000,10000],upper:[10000,6000]}});
export const MASK=freeze({id:'V1',xUm:2000,yUm:0,widthUm:2000,heightUm:3000});
export const SOURCE_POSE=freeze({seatLower:[0,.025,0],seatUpper:[0,.02555,0],homeLower:[-.225,.025,0],homeUpper:[.225,.02555,0],liftM:.06,offsetRadiusUm:20000});
export const ZERO=freeze({xUm:0,yUm:0,quarterTurns:0});
function rect(x,y,w,h){return [x-w/2,y-h/2,x+w/2,y+h/2]}
function intersect(a,b){if(!a||!b)return null;const r=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];return r[2]>r[0]&&r[3]>r[1]?r:null}
const area=r=>r?(r[2]-r[0])*(r[3]-r[1]):0;
function validatePose(p){fields(p,['xUm','yUm','quarterTurns']);require(Number.isSafeInteger(p.xUm)&&Number.isSafeInteger(p.yUm)&&!Object.is(p.xUm,-0)&&!Object.is(p.yUm,-0)&&Math.abs(p.xUm)<=SOURCE_POSE.offsetRadiusUm&&Math.abs(p.yUm)<=SOURCE_POSE.offsetRadiusUm&&p.xUm**2+p.yUm**2<=SOURCE_POSE.offsetRadiusUm**2,'Use integral µm within a 20 mm teaching radius.');require([0,1,2,3].includes(p.quarterTurns)&&!Object.is(p.quarterTurns,-0),'Use indexed quarter turns only.');return freeze({xUm:p.xUm,yUm:p.yUm,quarterTurns:p.quarterTurns})}
export function projection(caseId,pose,mask){require(typeof caseId==='string'&&Object.hasOwn(CASES,caseId),'Unknown window comparison.');const p=validatePose(pose);require(typeof mask==='boolean','Mask flag must be boolean.');const c=CASES[caseId],l=rect(0,0,...c.lower),u=rect(p.xUm,p.yUm,...(p.quarterTurns%2?[...c.upper].reverse():c.upper)),v=rect(MASK.xUm,MASK.yUm,MASK.widthUm,MASK.heightUm),o=intersect(l,u),e=mask?intersect(o,v):null;
 const A=area(l),B=area(u),O=area(o),E=area(e),U=O-E;return freeze({rectanglesUm:{lower:l,upper:u,overlap:o,mask:mask?v:null,excluded:e},areasUm2:{lower:A,upper:B,overlap:O,excluded:E,available:U},areasMm2:{lower:A/1e6,upper:B/1e6,overlap:O/1e6,excluded:E/1e6,available:U/1e6}})}
function observation(s,seq){return freeze({schema:'bts.04-12.cold-projection.v2',stationId:'04-12',sourceModelSha256:SOURCE_SHA,classification:'synthetic-projected-rectangle-intersection',completedSeq:seq,parents:WAFERS,selectedWindows:CASES[s.caseId],frame:'Lower face, common mapped XY; projection only',poseUm:s.pose,mask:s.mask?MASK:null,...projection(s.caseId,s.pose,s.mask),physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,bondCreated:false,actualBondAreaMm2:null,bondStrength:null,assemblyRevision:null})}
export const safeTerminal=s=>s.lower!=='seat'&&s.upper!=='seat'&&!s.hold;
const initial=()=>freeze({wafers:WAFERS,lower:'staging',upper:'staging',pose:ZERO,caseId:'square',mask:false,hold:null,activeObservation:null,lastReceipt:null});
function command(x){require(x&&typeof x==='object','Expected command.');const t=Object.getOwnPropertyDescriptor(x,'type');require(t&&Object.hasOwn(t,'value')&&typeof t.value==='string','Missing own data command.');const type=t.value;
 if(['LOWER_SEAT','UPPER_SEAT','LOWER_RECOVER','UPPER_RECOVER','REVIEW','RESUME','HALF','ALIGN'].includes(type)){fields(x,['type']);return freeze({type})}
 if(type==='POSE'){fields(x,['type','xUm','yUm','quarterTurns']);return freeze({type,...validatePose({xUm:x.xUm,yUm:x.yUm,quarterTurns:x.quarterTurns})})}
 if(type==='MASK'){fields(x,['type','enabled']);require(typeof x.enabled==='boolean','Mask flag must be boolean.');return freeze({type,enabled:x.enabled})}
 if(type==='SELECT'){fields(x,['type','caseId']);require(typeof x.caseId==='string'&&Object.hasOwn(CASES,x.caseId),'Unknown selected window.');return freeze({type,caseId:x.caseId})}
 if(type==='HOLD'){fields(x,['type','reason']);require(['graphics-loss','page-interruption','startup-interruption'].includes(x.reason),'Unsupported hold reason.');return freeze({type,reason:x.reason})}
 throw Error('No bonding, heating, pressure or equipment operation command exists.')}
function evolve(s,c,seq){if(s.hold)require(c.type==='RESUME','Fixture held; acknowledge interruption first.');let p={};const pair=s.lower==='seat'&&s.upper==='seat';
 switch(c.type){
 case 'SELECT':require(safeTerminal(s),'Recover both discs before selecting a comparison.');p={caseId:c.caseId,pose:ZERO,mask:false,activeObservation:null,lastReceipt:null};break;
 case 'LOWER_SEAT':require(s.lower!=='seat'&&s.upper!=='seat','Seat lower disc first; upper disc must be recovered.');p={lower:'seat',pose:ZERO,activeObservation:null};break;
 case 'UPPER_SEAT':require(s.lower==='seat'&&s.upper!=='seat','Lower disc must be seated first.');p={upper:'seat',pose:ZERO,activeObservation:null};break;
 case 'UPPER_RECOVER':require(pair,'No upper disc seated.');p={upper:'recovered',pose:ZERO,activeObservation:null};break;
 case 'LOWER_RECOVER':require(s.lower==='seat'&&s.upper!=='seat','Recover upper disc before lower.');p={lower:'recovered',pose:ZERO,activeObservation:null};break;
 case 'POSE':case 'HALF':case 'ALIGN':require(pair,'Seat both discs before setting comparison pose.');p={pose:c.type==='POSE'?freeze({xUm:c.xUm,yUm:c.yUm,quarterTurns:c.quarterTurns}):c.type==='HALF'?freeze({xUm:CASES[s.caseId].lower[0]/2,yUm:0,quarterTurns:0}):ZERO,activeObservation:null};break;
 case 'MASK':require(pair,'Seat both discs before toggling the known exclusion.');p={mask:c.enabled,activeObservation:null};break;
 case 'REVIEW':require(pair,'Seat both discs before recording geometric projection.');p={activeObservation:seq,lastReceipt:observation(s,seq)};break;
 case 'HOLD':require(!safeTerminal(s)&&!s.hold,'Only a seated fixture can hold.');p={hold:c.reason};break;
 case 'RESUME':require(s.hold!==null,'No held fixture.');p={hold:null};break;
 default:throw Error('Unknown command.')}
 return freeze({...s,...p})}
const known=new WeakSet(),mark=s=>(known.add(s),s);
export const fresh=()=>mark(freeze({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:[],state:initial()}));
export const serialized=s=>JSON.stringify({schema:s.schema,sourceModelSha256:s.sourceModelSha256,events:s.events});
export function step(s,input){try{require(known.has(s),'Untrusted journal; replay first.');const c=command(input),n=s.events.length;require(n<MAX_EVENTS,'Journal full. Export first.');if(n>=MAX_EVENTS-8){const a=s.state;require(a.hold?c.type==='RESUME':(a.upper==='seat'&&c.type==='UPPER_RECOVER'||a.lower==='seat'&&a.upper!=='seat'&&c.type==='LOWER_RECOVER'||!safeTerminal(a)&&c.type==='HOLD'),'Journal recovery reserve; recover discs and export.')}
 const state=evolve(s.state,c,n+1),min=(state.lower==='seat'?1:0)+(state.upper==='seat'?1:0)+(state.hold?1:0);require(MAX_EVENTS-n-1>=min,'Not enough journal reserve to recover; prior state retained.');
 const event=freeze({seq:n+1,command:c,from:[s.state.lower,s.state.upper],to:[state.lower,state.upper]}),next=mark(freeze({...s,events:[...s.events,event],state}));require(serialized(next).length<=MAX_RAW,'Journal exceeds size bound.');
 return Object.freeze({accepted:true,session:next,reason:c.type==='REVIEW'?'Synthetic projected overlap recorded; no material change.':'Saved '+c.type.toLowerCase().replace('_',' ')+'.'})}catch(e){return Object.freeze({accepted:false,session:s,reason:e.message})}}
export function restore(raw){require(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal size bound exceeded.');const d=fields(JSON.parse(raw),['schema','sourceModelSha256','events']);require(d.schema===SCHEMA&&d.sourceModelSha256===SOURCE_SHA&&Array.isArray(d.events)&&d.events.length<=MAX_EVENTS,'Wrong journal revision or source.');let s=fresh();for(const e of d.events){fields(e,['seq','command','from','to']);const r=step(s,e.command);require(r.accepted,'Invalid event: '+r.reason);s=r.session;require(JSON.stringify(e)===JSON.stringify(s.events.at(-1)),'Noncanonical or falsified event.')}require(serialized(s)===raw,'Noncanonical journal; original bytes retained.');return s}
export const receipt=s=>s.state.lastReceipt;
