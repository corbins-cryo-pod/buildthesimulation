/** 02-12: fixed authored inspection specimen and exact original optical solver.
 * Numeric values here model a bounded virtual rehearsal, not a hardware SOP.
 */
import {camera,coupon,optics,profile,raster,capture,worldAt} from '../../../equipment/02-12/solver.mjs';
export const KEY='bts.instrument.02-12.inspection.v1';
export const SCHEMA='bts.instrument.02-12.inspection-session.v1';
export const SOURCE_SHA='aab4bc73bfc4593e07682e82035f492a901ee6a9b85804c543c3b733920b41d1';
export const LIMIT=Object.freeze({parkUm:-5000,focusUm:30,xyUm:90,events:160,captures:12});
const frozen=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))frozen(v)}return o};
export const SAMPLE=frozen({...coupon,markUm:[...coupon.markUm],fixtureId:'BTS-LV100ND-CARRIER-A',bodyMm:[26,19,1],material:'authored inert brass grating teaching coupon',provenance:'authored-synthetic',physicalContact:false});
const fail=m=>{throw Error(m)};
function data(o,keys){
 if(!o||typeof o!=='object'||Object.getPrototypeOf(o)!==Object.prototype)fail('Expected plain data object.');
 const ds=Object.getOwnPropertyDescriptors(o),names=Reflect.ownKeys(ds);
 if(names.length!==keys.length||!keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')))fail('Unexpected or non-data fields.');
 return o;
}
function integer(v,lo,hi,name){if(!Number.isSafeInteger(v)||v<lo||v>hi)fail('Invalid '+name);return v===0?0:v}
function unit(v,allowed,name){if(!allowed.includes(v))fail('Invalid '+name);return v}
function bool(v){if(typeof v!=='boolean')fail('Expected boolean.');return v}
function normalize(a){
 if(!a||typeof a!=='object'||Object.getPrototypeOf(a)!==Object.prototype)fail('Action must be plain data.');
 const d=Object.getOwnPropertyDescriptor(a,'type');if(!d||!Object.hasOwn(d,'value'))fail('Action type missing.');
 const type=d.value;
 switch(type){
 case 'pick':case 'seat':case 'lift':case 'return':case 'coarse':case 'capture':case 'compare':case 'lost':case 'recover':
  data(a,['type']);return {type};
 case 'fine':data(a,['type','deltaUm']);return {type,deltaUm:unit(a.deltaUm,[-10,-1,1,10],'fine jog')};
 case 'xy':data(a,['type','axis','deltaUm']);return {type,axis:unit(a.axis,['x','y'],'axis'),deltaUm:unit(a.deltaUm,[-30,-10,-1,1,10,30],'stage jog')};
 case 'objective':data(a,['type','value']);return {type,value:unit(a.value,[10,20],'objective')};
 case 'light':data(a,['type','on']);return {type,on:bool(a.on)};
 case 'intensity':data(a,['type','percent']);return {type,percent:integer(a.percent,5,140,'illumination percent')};
 default:fail('Unknown inspection action.');
 }
}
export const initial=()=>frozen({revision:0,custody:'tray',zUm:LIMIT.parkUm,xUm:0,yUm:0,objective:10,light:false,intensityPercent:100,hold:false,
 captureSeq:0,captures:{10:null,20:null},comparison:null});
export const parked=s=>s.zUm===LIMIT.parkUm;
export const opticalReady=s=>!!s&&s.custody==='seated'&&!parked(s)&&s.light&&!s.hold;
export function settings(s){
 if(parked(s))fail('Stage is parked outside the modeled focal band.');
 return {objective:s.objective,xUm:s.xUm,yUm:s.yUm,focusUm:s.zUm,illumination:s.intensityPercent/100};
}
// Independent observable measurement of the original grayscale raster, not a nominal pitch input.
export function measureRaster(view,pixels){
 if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==camera.widthPx*camera.heightPx)fail('Expected original grayscale raster.');
 let row=30;while(row<camera.heightPx-1&&worldAt(view,0,row)[1]>=-38&&worldAt(view,0,row)[1]<=-5)row++;
 const vals=pixels.subarray(row*camera.widthPx,(row+1)*camera.widthPx),low=Math.min(...vals),high=Math.max(...vals),threshold=(low+high)/2,crossings=[];
 if(high-low>=4)for(let i=1;i<vals.length;i++)if(vals[i-1]<threshold&&vals[i]>=threshold)crossings.push(i-1+(threshold-vals[i-1])/(vals[i]-vals[i-1]));
 const intervals=crossings.slice(1).map((x,i)=>x-crossings[i]).sort((a,b)=>a-b);
 const px=intervals.length?(intervals[Math.floor((intervals.length-1)/2)]+intervals[Math.floor(intervals.length/2)])/2:null;
 return {rowPx:row,crossingsPx:crossings,intervalCount:intervals.length,pixelPitch:px,pitchUm:px===null?null:px*view.samplePixelUm};
}
export function crc32(bytes){
 let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');
}
export function capturedPixels(record){
 const pixels=raster(profile(record.optical.settings));
 if(pixels.length!==record.image.bytes||crc32(pixels)!==record.image.crc32)fail('Captured raster replay mismatch.');
 return pixels;
}
function inscribe(s){
 if(!opticalReady(s))fail('Capture requires the seated grating, focal band and reflected illumination.');
 if(s.captureSeq>=LIMIT.captures)fail('Capture history full; export before explicitly replacing session.');
 const v=profile(settings(s)),pixels=raster(v),actual=measureRaster(v,pixels),seq=s.captureSeq+1;
 const optical=capture(v.settings,seq,s.captureSeq||null);
 for(const k of Object.keys(actual))if(JSON.stringify(actual[k])!==JSON.stringify(optical.measurement[k]))fail('Optical pixel measurement mismatch.');
 return frozen({schema:'bts.nikon.inspection.capture.v1',deviceId:'02-12',sourceSHA256:SOURCE_SHA,sample:SAMPLE,
  captureRevision:seq,sessionRevision:s.revision+1,optical,image:{width:camera.widthPx,height:camera.heightPx,format:'gray8',bytes:pixels.length,crc32:crc32(pixels)},
  measuredPhysical:false,operationQualified:false,calibratedHardware:false,materialModified:false});
}
function compare(s){
 const a=s.captures[10],b=s.captures[20];
 if(!a||!b)fail('Capture both physical objective positions separately first.');
 if(s.custody!=='seated')fail('Comparison requires the same seated specimen.');
 const x=a.optical.settings,y=b.optical.settings;
 if(x.xUm!==y.xUm||x.yUm!==y.yUm||x.illumination!==y.illumination||Math.abs(x.focusUm)>1||Math.abs(y.focusUm)>1)
  fail('Compare the same XY, illumination and focus within ±1 µm in both captures.');
 const pa=a.optical.measurement.pitchUm,pb=b.optical.measurement.pitchUm;
 if(pa===null||pb===null)fail('Both captured grating rows need two or more observable transitions.');
 const tolerance=Math.max(a.optical.scale.samplePixelUm,b.optical.scale.samplePixelUm);
 return frozen({schema:'bts.nikon.inspection.comparison.v1',deviceId:'02-12',sample:SAMPLE,
  revisions:[a.captureRevision,b.captureRevision],settings:[x,y],imageCRC32:[a.image.crc32,b.image.crc32],
  pixelPitch:[a.optical.measurement.pixelPitch,b.optical.measurement.pixelPitch],physicalPitchUm:[pa,pb],
  referencePitchUm:SAMPLE.referencePitchUm,differenceUm:Math.abs(pa-pb),toleranceUm:tolerance,
  agreesWithinOnePixel:Math.abs(pa-pb)<=tolerance,referenceWithinOnePixel:[Math.abs(pa-SAMPLE.referencePitchUm)<=a.optical.scale.samplePixelUm,Math.abs(pb-SAMPLE.referencePitchUm)<=b.optical.scale.samplePixelUm],
  provenance:'two captured synthetic original-solver rasters, no physical measurement',measuredPhysical:false,calibratedHardware:false,operationQualified:false});
}
// Finite journal: compute an exact ordered path back to terminal custody, using
// the shortest reachable legal XY detents. Reserve a loss/recover pair as well.
const JOG=[-30,-10,-1,1,10,30], distances=new Map([[0,0]]), queue=[0];
for(let i=0;i<queue.length;i++){const x=queue[i];for(const d of JOG){const y=x+d;if(Math.abs(y)<=LIMIT.xyUm&&!distances.has(y)){distances.set(y,distances.get(x)+1);queue.push(y)}}}
function centerMove(x){return JOG.find(d=>Math.abs(x+d)<=LIMIT.xyUm&&distances.get(x+d)===distances.get(x)-1)}
export function terminalSteps(s){return Number(s.light)+Number(!parked(s))+distances.get(s.xUm)+distances.get(s.yUm)+(s.custody==='seated'?2:s.custody==='held'?1:0)}
export function terminal(s){return !!s&&!s.hold&&terminalSteps(s)===0}
export function terminalAction(s){
 if(s.light)return {type:'light',on:false};
 if(!parked(s))return {type:'coarse'};
 if(s.xUm)return {type:'xy',axis:'x',deltaUm:centerMove(s.xUm)};
 if(s.yUm)return {type:'xy',axis:'y',deltaUm:centerMove(s.yUm)};
 if(s.custody==='seated')return {type:'lift'};
 if(s.custody==='held')return {type:'return'};
 return null;
}
export const heldTerminalOnly=s=>!!s?.hold&&terminalSteps(s)>0&&LIMIT.events-s.revision-1<terminalSteps(s)+2;
const sameAction=(a,b)=>!!b&&JSON.stringify(a)===JSON.stringify(b);
function reserve(next){
 if(next.revision+terminalSteps(next)+(next.hold?1:2)>LIMIT.events)fail('Journal reserved for ordered terminal custody and graphics loss; return the specimen safely.');
 return frozen(next);
}
export function permitted(s,input){
 if(!s)return false;
 // Do not rerun costly optical raster on every UI refresh.
 try{
  const a=normalize(input);
  if(a.type==='capture'||a.type==='compare'){
   if(s.hold||s.revision+1+terminalSteps(s)+2>LIMIT.events)return false;
   if(a.type==='capture')return opticalReady(s)&&s.captureSeq<LIMIT.captures;
   return s.custody==='seated'&&!!s.captures[10]&&!!s.captures[20]&&!s.comparison;
  }
  apply(s,a);return true;
 }catch{return false}
}
export function forensicBytes(raw){
 if(typeof raw!=='string')fail('No exact raw code units available.');
 const bytes=new Uint8Array(raw.length*2),v=new DataView(bytes.buffer);
 for(let i=0;i<raw.length;i++)v.setUint16(i*2,raw.charCodeAt(i),true);
 return bytes;
}
export function apply(s,input){
 const a=normalize(input),next={...s,revision:s.revision+1};
 if(s.revision>=LIMIT.events)fail('Journal exhausted at terminal custody; export and explicitly replace.');
 if(a.type==='recover'){
  if(!s.hold)fail('No persisted hold.');
  if(heldTerminalOnly(s))fail('Persisted graphics hold: complete ordered terminal custody first.');
  const recovered={...next,hold:false};return terminal(recovered)?frozen(recovered):reserve(recovered);
 }
 if(a.type==='lost'){
  if(s.hold)fail('Graphics hold already persisted.');
  return reserve({...next,hold:true,light:false});
 }
 if(s.hold&&(!heldTerminalOnly(s)||!sameAction(a,terminalAction(s))))fail('Persisted graphics hold; explicitly recover or complete the indicated ordered terminal move.');
 switch(a.type){
 case 'pick':if(s.custody!=='tray'||!parked(s))fail('Park stage and take the one coupon from its tray.');next.custody='held';break;
 case 'seat':if(s.custody!=='held'||!parked(s)||s.xUm||s.yUm)fail('Park and center the stage before seating the held coupon.');next.custody='seated';break;
 case 'lift':if(s.custody!=='seated'||!parked(s)||s.xUm||s.yUm)fail('Park and center stage before lifting the same coupon.');next.custody='held';break;
 case 'return':if(s.custody!=='held'||!parked(s))fail('Only the held specimen can return to its tray.');next.custody='tray';break;
 case 'coarse':
  if(s.custody!=='seated'&&!parked(s))fail('Specimen custody invalid.');
  if(parked(s)&&s.custody!=='seated')fail('Seat specimen before approaching the focal band.');
  next.zUm=parked(s)?-LIMIT.focusUm:LIMIT.parkUm;break;
 case 'fine':if(parked(s)||s.custody!=='seated')fail('Fine jog requires seated specimen in focal band.');next.zUm=integer(s.zUm+a.deltaUm,-LIMIT.focusUm,LIMIT.focusUm,'fine focus limit');break;
 case 'xy':next[a.axis+'Um']=integer(s[a.axis+'Um']+a.deltaUm,-LIMIT.xyUm,LIMIT.xyUm,'bounded XY stage');break;
 case 'objective':if(!parked(s)||s.xUm||s.yUm)fail('Park and center stage before manual objective indexing (virtual interlock).');if(a.value===s.objective)fail('Objective already indexed.');next.objective=a.value;break;
 case 'light':if(a.on===s.light)fail('Illumination already in requested state.');next.light=a.on;break;
 case 'intensity':if(a.percent===s.intensityPercent)fail('Illumination already at requested factor.');next.intensityPercent=a.percent;break;
 case 'capture':{
  const record=inscribe(s);next.captureSeq=record.captureRevision;next.captures={...s.captures,[s.objective]:record};next.comparison=null;break;
 }
 case 'compare':if(s.comparison)fail('Current capture pair already compared.');next.comparison=compare(s);break;
 default:fail('Unsupported action.');
 }
 return reserve(next);
}
function replay(input){
 if(!Array.isArray(input)||input.length>LIMIT.events)fail('Journal length invalid.');
 const ds=Object.getOwnPropertyDescriptors(input),keys=Reflect.ownKeys(ds);
 if(keys.length!==input.length+1||!Object.hasOwn(ds,'length')||!Array.from({length:input.length},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean))fail('Journal must be a dense plain data array.');
 let snapshot=initial(),events=[];
 for(const raw of input){const a=normalize(raw);snapshot=apply(snapshot,a);events.push(frozen(a))}
 return frozen({schema:SCHEMA,deviceId:'02-12',sourceSHA256:SOURCE_SHA,events,snapshot});
}
export const serialize=events=>JSON.stringify(replay(events));
export function parse(raw){
 if(typeof raw!=='string'||raw.length>256000)fail('Invalid session size.');
 const p=JSON.parse(raw);data(p,['schema','deviceId','sourceSHA256','events','snapshot']);
 if(p.schema!==SCHEMA||p.deviceId!=='02-12'||p.sourceSHA256!==SOURCE_SHA)fail('Wrong session identity.');
 const q=replay(p.events);if(JSON.stringify(q)!==raw)fail('Session replay or canonical bytes mismatch.');return q;
}
/** The host owns one exclusive Web Lock; the storage writer must compare raw bytes
 * immediately before every write. Read-only inspection never writes.
 */
export function session({raw=null,rawKnown=true,write,authority=()=>false,holdAuthority=authority}={}){
 let value=raw,record=null,invalid=false,failed=false,repair=null;
 if(rawKnown)try{record=raw===null?replay([]):parse(raw)}catch{invalid=true}
 const view=()=>frozen({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,failed,readOnly:!rawKnown||invalid||failed||!authority()});
 function commit(next,expected=value){
  try{if(typeof write!=='function')fail('Persistence unavailable.');write(next,expected)}
  catch(e){failed=true;throw e}
  value=next;record=parse(next);invalid=false;repair=null;return view();
 }
 const dispatch=a=>{
  if(!authority()||!rawKnown||invalid||failed)fail('Inspection only; original authority or persistence unavailable.');
  const n=normalize(a);if(n.type==='lost')fail('Graphics loss is a host event.');
  if(record.events.length>=LIMIT.events)fail('Journal exhausted at terminal custody; export and explicitly replace.');
  return commit(serialize([...record.events,n]));
 };
 const lose=()=>{
  if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold)return view();
  // A fully terminal depleted journal cannot record another hold/recover pair;
  // retain the safe exact raw and release authority without pretending a hold.
  if(terminal(record.snapshot)&&record.events.length>LIMIT.events-2)return view();
  try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}
 };
 const repairToken=()=>{
  if(!authority()||!rawKnown||!invalid||failed)fail('Explicit invalid-raw repair requires known invalid bytes and exclusive authority.');
  repair=Object.freeze({raw:value});return repair;
 };
 const replace=(text,expected,confirmed,token=null)=>{
  if(!authority()||!rawKnown||failed||confirmed!==true)fail('Explicit replacement requires active authority and confirmation.');
  if(expected!==value)fail('Stale import; stored bytes changed.');
  if(invalid){if(!repair||token!==repair||repair.raw!==value)fail('Explicit invalid-raw repair token required.');}
  else if(!terminal(record.snapshot))fail('Return the same specimen to terminal custody before replacement.');
  const q=parse(text);if(JSON.stringify(q)!==text)fail('Invalid session.');
  return commit(text,expected);
 };
 return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value});
}
export {camera,coupon,optics,profile,raster,worldAt};
