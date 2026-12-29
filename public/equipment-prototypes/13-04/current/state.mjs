// Original November authored stack contract, strict deterministic translation and journal.
// No acquisition, cutting, calibration or specimen handling. The cassette is neutral data media.
export const HTML_SHA='b41e7abc856f1ce234004b562f090a12ac06b06cf21f10b735048a9b43de1ebe';
export const SOURCE_SHA='96b94b5738644647ced09581e7518e233edc3aab987b9e01c75015db3b9dea9f';
export const SCHEMA='bts.instrument.13-04.offline-registration.v1', INPUT='bts.inert-stack/1', RESULT='bts.inert-stack-registration/1';
export const MAX_EVENTS=192, MAX_RAW=1500000, MAX_INPUT=700000;
export const SOURCE_POSE=Object.freeze({home:Object.freeze([-.93,.878,.21]),seat:Object.freeze([-.93,.878,.045]),strokeM:.165,keyTravelM:.004});
export function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
const yes=(v,m)=>{if(!v)throw Error(m)},clone=x=>JSON.parse(JSON.stringify(x)),shape=(x,ks,label)=>{yes(x&&Object.getPrototypeOf(x)===Object.prototype&&Reflect.ownKeys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k)&&Object.getOwnPropertyDescriptor(x,k).get===undefined&&Object.getOwnPropertyDescriptor(x,k).set===undefined),label+' fields invalid.');return x;};
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(x);
const q=x=>Math.round(x*1000000),tick=x=>Number.isFinite(x)&&Math.abs(x)<=1e9&&Number.isSafeInteger(q(x))&&Math.abs(x-q(x)/1000000)<=1e-12;
function list(x,min,max,label){yes(Array.isArray(x)&&Object.getPrototypeOf(x)===Array.prototype&&x.length>=min&&x.length<=max,label+' bounds invalid.');yes(Reflect.ownKeys(x).length===x.length+1&&Array.from({length:x.length},(_,i)=>Object.hasOwn(x,i)&&Object.hasOwn(Object.getOwnPropertyDescriptor(x,i),'value')).every(Boolean),label+' must be dense data.');return x}
const coord=(x,g)=>{list(x,2,2,'Coordinate');yes(x.every((v,i)=>tick(v)&&v>=0&&v<=(i?g.height:g.width)-1),'Coordinate outside source bounds or precision.');return x};
const pair=x=>{list(x,2,2,'Metric pair');yes(x.every(tick),'Metric value precision or bounds invalid.');return x};
const unique=(set,key,label)=>{yes(!set.has(key),'Duplicate '+label+'.');set.add(key)};
export function validateInput(o){
 if(typeof o==='string'){yes(o.length<=MAX_INPUT,'Input exceeds bound.');o=JSON.parse(o)}
 shape(o,['schema','provenance','sampleId','revision','stackId','grid','expectedZUm','reference','planes'],'Stack');
 yes(o.schema===INPUT&&o.provenance==='authored-synthetic'&&id(o.sampleId)&&id(o.stackId)&&int(o.revision,0,Number.MAX_SAFE_INTEGER),'Only typed authored-synthetic stack and stable IDs/revision supported.');
 const g=shape(o.grid,['width','height','pitchUm','originUm'],'Grid');
 yes(int(g.width,2,64)&&int(g.height,2,64)&&pair(g.pitchUm).every(x=>x>=.000001&&x<=1000000)&&pair(g.originUm),'Grid metric bounds invalid.');
 const z=list(o.expectedZUm,1,32,'Expected source z');yes(z.every((v,i)=>tick(v)&&(i===0||v>z[i-1])),'Expected source z must be strictly ascending.');
 const n=g.width*g.height;yes(n*z.length<=65536,'Stack pixel budget exceeded.');
 const marks=list(o.reference,3,32,'Reference marks'),ids=new Set(),positions=new Set();let fits=0,checks=0;
 for(const m of marks){shape(m,['id','role','xyPx'],'Reference mark');yes(id(m.id)&&['fit','check'].includes(m.role),'Invalid mark identifier or role.');unique(ids,m.id,'mark ID');unique(positions,coord(m.xyPx,g).join(','),'reference position');m.role==='fit'?fits++:checks++}
 yes(fits>=2&&checks>=1,'Require at least two fit and one independent held-out mark.');
 const planes=list(o.planes,z.length,z.length,'Planes'),slices=new Set();let present=0;
 for(let i=0;i<planes.length;i++){const p=shape(planes[i],['sliceId','zUm','raw','marks'],'Plane');yes(id(p.sliceId)&&p.zUm===z[i],'Slice identity or original z mismatch.');unique(slices,p.sliceId,'slice ID');
  if(p.raw===null){list(p.marks,0,0,'Absent marks');continue}
  present++;yes(list(p.raw,n,n,'Source raster').every(v=>int(v,0,255)),'Source intensity must be a byte.');list(p.marks,marks.length,marks.length,'Observed marks');const seen=new Set(),xy=new Set();
  for(const m of p.marks){shape(m,['id','xyPx'],'Observed mark');yes(ids.has(m.id),'Unknown observed mark.');unique(seen,m.id,'observed mark ID');unique(xy,coord(m.xyPx,g).join(','),'observed position')}
 }
 yes(present>0,'An entirely absent stack cannot be registered.');
 const clean=clone(o);yes(JSON.stringify(clean).length<=MAX_INPUT,'Input exceeds bound.');return freeze(clean)
}
export const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
function fingerprint(x){let h=2166136261;for(const ch of canonical(x)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return 'fnv1a32:'+ (h>>>0).toString(16).padStart(8,'0')}
export function example(){
 const reference=[{id:'A',role:'fit',xyPx:[3,3]},{id:'B',role:'fit',xyPx:[7,5]},{id:'H',role:'check',xyPx:[6,6]}],pattern=(x,y)=>x===3&&y>=2&&y<=7?180:y===6&&x>=3&&x<=7?110:x===7&&y===3?245:0;
 return validateInput({schema:INPUT,provenance:'authored-synthetic',sampleId:'GRID-13-04',revision:1,stackId:'STACK-13-04',grid:{width:12,height:10,pitchUm:[.5,.5],originUm:[0,0]},expectedZUm:[0,2,4,6],reference,planes:[0,2,4,6].map((z,i)=>{let sliceId='SLICE-'+String(i+1).padStart(2,'0');if(z===4)return {sliceId,zUm:z,raw:null,marks:[]};let [dx,dy]=z===2?[2,-1]:[0,0];return {sliceId,zUm:z,raw:Array.from({length:120},(_,j)=>z===6?0:pattern(j%12-dx,Math.floor(j/12)-dy)),marks:reference.map(m=>({id:m.id,xyPx:[m.xyPx[0]+dx,m.xyPx[1]+dy]}))}})})
}
const square=x=>BigInt(x)*BigInt(x);
const rootFloor=n=>{if(n<2n)return n;let x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n}return x};
export function register(input){
 const i=validateInput(input),g=i.grid,limit=square(250000),planes=i.planes.map(p=>{
  if(p.raw===null)return {...p,status:'missing',registered:null,sourceIndex:null,shiftPx:null,shiftUm:null,fitMaxPx:null,heldOutMaxPx:null,validPixels:0};
  const m=new Map(p.marks.map(x=>[x.id,x.xyPx])),delta=i.reference.map(x=>({role:x.role,d:x.xyPx.map((v,k)=>q(m.get(x.id)[k])-q(v))})),fit=delta.filter(x=>x.role==='fit'),checks=delta.filter(x=>x.role==='check'),shift=[0,1].map(k=>Math.round(fit.reduce((a,x)=>a+x.d[k],0)/(fit.length*1000000))||0);
  const residual=xs=>xs.reduce((max,x)=>{const r=square(x.d[0]-shift[0]*1000000)+square(x.d[1]-shift[1]*1000000);return r>max?r:max},0n),f=residual(fit),c=residual(checks);yes(f<=limit,p.sliceId+': fit marks disagree with integer shift. Limit 0.25 px.');yes(c<=limit,p.sliceId+': held-out check failed. No result emitted.');
  const sourceIndex=Array.from({length:g.width*g.height},(_,j)=>{const x=j%g.width+shift[0],y=Math.floor(j/g.width)+shift[1];return x<0||y<0||x>=g.width||y>=g.height?null:y*g.width+x});
  return {...p,status:'registered',registered:sourceIndex.map(j=>j===null?null:p.raw[j]),sourceIndex,shiftPx:shift,shiftUm:shift.map((v,k)=>v*q(g.pitchUm[k])/1000000),fitMaxPx:Number(rootFloor(f))/1000000,heldOutMaxPx:Number(rootFloor(c))/1000000,validPixels:sourceIndex.filter(j=>j!==null).length}
 });
 return freeze({schema:RESULT,stationId:'13-04',provenance:'simulated-registration-of-authored-synthetic-stack',sampleId:i.sampleId,revision:i.revision,stackId:i.stackId,derivedId:'reg1/'+i.sampleId+'/'+i.revision+'/'+i.stackId+'/'+fingerprint(i),lineage:{inputSchema:INPUT,sourceFingerprint:fingerprint(i),sourceRevision:i.revision,operation:'fiducial-integer-translation-v1'},grid:g,expectedZUm:i.expectedZUm,reference:i.reference,planes,method:{shiftConvention:'observed-minus-reference',coordinateSystem:'pixel-center origin; x right; y down; row-major',tolerancePx:.25,outsideFov:null,zInterpolation:false},physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,acquisitionPerformed:false})
}
const auth=new WeakSet(),mark=s=>{freeze(s);auth.add(s);return s},identity=i=>i.sampleId+'|'+i.revision+'|'+i.stackId;
export const safeTerminal=s=>s.owner!=='reader'&&!s.hold;
export const fresh=()=>{const input=example();return mark({schema:SCHEMA,sourceModelSha256:SOURCE_SHA,events:[],state:{input,owner:'staged',selected:1,result:null,hold:null,seen:{[identity(input)]:input}}})};
export const serialized=s=>{yes(auth.has(s),'Unrecognized journal.');const r=JSON.stringify({schema:s.schema,sourceModelSha256:s.sourceModelSha256,events:s.events});yes(r.length<=MAX_RAW,'Journal exceeds size bound.');return r};
const owners=s=>[s.owner,s.input.sampleId,s.input.revision,s.input.stackId,s.selected,s.hold];
export const receipt=s=>s.state.result;
export function step(session,command){try{
 yes(auth.has(session),'Unrecognized journal.');yes(command&&Object.getPrototypeOf(command)===Object.prototype&&Object.hasOwn(Object.getOwnPropertyDescriptor(command,'type')??{},'value'),'Typed action required.');
 const type=command.type,s=session.state;
 let c,ns;
 const allowed=['SEAT','RECOVER','REGISTER','PREV','NEXT','HOLD','RESUME','LOAD'];
 yes(allowed.includes(type),'Unsupported action.');
 shape(command,type==='LOAD'?['type','input']:type==='HOLD'?['type','reason']:['type'],'Command');
 c=type==='LOAD'?{type,input:validateInput(command.input)}:clone(command);
 yes(session.events.length<MAX_EVENTS,'Journal full.');if(!['HOLD','RESUME','RECOVER'].includes(type))yes(session.events.length<MAX_EVENTS-8,'Reserve kept for recovery. Export and start a new journal.');
 if(s.hold)yes(type==='RESUME','Acknowledge hold first.');
 switch(type){
  case 'SEAT':yes(s.owner!=='reader','Already seated.');ns={...s,owner:'reader'};break;
  case 'RECOVER':yes(s.owner==='reader','No seated cassette.');ns={...s,owner:'recovered'};break;
  case 'REGISTER':yes(s.owner==='reader','Seat the cassette first.');yes(!s.result,'Registration already saved for this media; load another stack to compare.');ns={...s,result:register(s.input)};break;
  case 'PREV':case 'NEXT':{const selected=s.selected+(type==='PREV'?-1:1);yes(int(selected,0,s.input.planes.length-1),'End of original z list.');ns={...s,selected};break}
  case 'HOLD':yes(s.owner==='reader'&&!s.hold&&['graphics-loss','startup-interruption','page-interruption'].includes(c.reason),'Hold inadmissible.');ns={...s,hold:c.reason};break;
  case 'RESUME':yes(s.hold&&s.owner==='reader','No hold to acknowledge.');ns={...s,hold:null};break;
  case 'LOAD':{yes(safeTerminal(s),'Recover cassette first.');const k=identity(c.input),prior=s.seen[k];yes(!prior||canonical(prior)===canonical(c.input),'Same source identity/revision conflicts with recorded bytes.');ns={input:c.input,owner:'staged',selected:0,result:null,hold:null,seen:{...s.seen,[k]:c.input}};break}
 }
 const event=freeze({seq:session.events.length+1,command:c,from:owners(s),to:owners(ns)});
 const next=mark({...session,state:ns,events:[...session.events,event]});const raw=serialized(next);if(!['HOLD','RESUME','RECOVER'].includes(type))yes(raw.length<=MAX_RAW-8000,'Journal byte reserve kept for recovery; export first.');
 return {accepted:true,session:next,reason:type==='REGISTER'?'Registration saved; absent sections and unsupported edges remain distinct.':type==='LOAD'?'Typed source accepted; original coordinates preserved.':type==='HOLD'?'Durable inspection hold saved.':type==='RESUME'?'Hold acknowledged.':type+' · indexed state saved.'}
 }catch(e){return {accepted:false,session,reason:e.message}}}
export function restore(raw){yes(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal exceeds size bound.');const d=shape(JSON.parse(raw),['schema','sourceModelSha256','events'],'Journal');yes(d.schema===SCHEMA&&d.sourceModelSha256===SOURCE_SHA,'Journal schema/source mismatch.');list(d.events,0,MAX_EVENTS,'Events');let s=fresh();for(const e of d.events){shape(e,['seq','command','from','to'],'Event');const r=step(s,e.command);yes(r.accepted&&JSON.stringify(r.session.events.at(-1))===JSON.stringify(e),'Event replay mismatch: '+r.reason);s=r.session}yes(serialized(s)===raw,'Journal is not canonical replay bytes.');return s}
