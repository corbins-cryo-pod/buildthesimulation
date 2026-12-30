// Original locked nonbiological static raster plus separate authored inert track.
// Durable receipts store discrete inputs and identity, never a camera result.
export const DEVICE="07-04",SCHEMA="bts.07-04.inert-raster-track-journal.v1",KEY_BODY="07-04/inert-rectangle-track-01",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"65dd3c84803275c56360bec188a7c4c472ef9860330ba7466d0551388adb9172",panel:"0ebb4a97fe01b8f99eb13580b14cb56c105eddbe17ef349297a636b31f07a8ec",example:"049bafd9fbeda9b428c1aaf27cb7d4920abe753aace591b6ac83115872c859ef",interactions:"8130bd3a6c2bea36a87cbeb34ca206ee3b8b2ed92f7e53772325206d4970a63d",installed:"540aad430e6dc1cec14facd2bdd135b7b2838ea1d1fa72b00cac0221d4c85757",installedDecoded:"f0972b3d44d206ccec67052a9409f87a25024e8500ead38730ae2f1d70fc4eae"});
export const FLAGS=Object.freeze({virtualOnly:true,documentaryPassiveFrame:true,authoredInertRectangleTrack:true,actualEquipmentControl:false,actualAcquisition:false,actualOptics:false,actualCalibration:false,physicalMeasurement:false,biologicalSample:false,culture:false,viabilityAssay:false,actualProcess:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const STATIC=Object.freeze(["complete","cropped","blank"]);
export const TRACK=freeze({widthPx:128,heightPx:96,nominalSpacingUm:[250,200],rectanglePx:[40,28],id:KEY_BODY,frames:[
 {id:"F0",tMs:0,box:[43,33,83,61],kind:"complete"},
 {id:"F1",tMs:2000,box:[47,35,87,63],kind:"complete"},
 {id:"F2",tMs:5000,box:null,kind:"missing"},
 {id:"F3",tMs:9000,box:[55,38,95,66],kind:"complete"},
 {id:"F4",tMs:11000,box:[59,36,99,64],kind:"complete"},
 {id:"F5",tMs:14000,box:[100,36,140,64],kind:"edge-clipped"},
 {id:"F6",tMs:17000,box:null,kind:"blank"}
]});
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){const t=a%b;a=b;b=t}return a||1};
export function ratio(n,d){if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)fail("Invalid exact ratio");const g=gcd(n,d);return freeze({num:n/g,den:d/g})}
export function observation(frameId){
 const f=TRACK.frames.find(v=>v.id===frameId);if(!f)fail("Unknown fixed archived teaching frame");const {widthPx:W,heightPx:H,nominalSpacingUm:spacing}=TRACK;
 const box=f.box,vis=box?[Math.max(0,box[0]),Math.max(0,box[1]),Math.min(W,box[2]),Math.min(H,box[3])]:null;
 const visiblePixels=vis?Math.max(0,vis[2]-vis[0])*Math.max(0,vis[3]-vis[1]):f.kind==="missing"?null:0;
 const positionPx=f.kind==="complete"?[(box[0]+box[2]-1)/2,(box[1]+box[3]-1)/2]:null;
 // Pixel center origin 0. Half-pixel centroid captured exactly as integer µm.
 const positionUm=positionPx?positionPx.map((v,i)=>v*spacing[i]):null;
 if(positionUm&&!positionUm.every(Number.isSafeInteger))fail("Noninteger teaching coordinate");
 const grayscale=f.kind==="missing"?null:Array.from({length:W*H},(_,i)=>{const x=i%W,y=Math.floor(i/W);return vis&&x>=vis[0]&&x<vis[2]&&y>=vis[1]&&y<vis[3]?212:29});
 return freeze({frameId:f.id,trackId:KEY_BODY,tMs:f.tMs,status:f.kind,visiblePixels,visibleBoundsPx:vis&&visiblePixels?[vis[0],vis[1],vis[2]-1,vis[3]-1]:null,centerPx:positionPx,centerNominalUm:positionUm,raster:grayscale===null?null:{width:W,height:H,grayscale},nominalSpacingUm:spacing});
}
export function trajectory(){
 const observations=TRACK.frames.map(f=>observation(f.id));
 const rows=observations.map((o,i)=>{const prior=observations[i-1]??null,dt=prior?o.tMs-prior.tMs:null;
  if(dt!==null&&(!Number.isSafeInteger(dt)||dt<=0))fail("Invalid archived time order");
  const valid=!!prior&&prior.status==="complete"&&o.status==="complete";
  const deltaUm=valid?o.centerNominalUm.map((v,j)=>v-prior.centerNominalUm[j]):null;
  const velocity=valid?deltaUm.map(v=>ratio(v,dt)):null;const speedSquared=valid?ratio(deltaUm.reduce((s,v)=>s+v*v,0),dt*dt):null;
  return freeze({frameId:o.frameId,trackId:o.trackId,tMs:o.tMs,status:o.status,visiblePixels:o.visiblePixels,visibleBoundsPx:o.visibleBoundsPx,centerPx:o.centerPx,centerNominalUm:o.centerNominalUm,priorFrameId:prior?.frameId??null,elapsedMs:dt,deltaNominalUm:deltaUm,velocityNominalMmPerS:velocity,speedSquaredNominalMm2PerS2:speedSquared,gap:!!prior&&!valid,reason:!prior?"No preceding frame":valid?"Adjacent complete fixed frames":"Missing, clipped or blank observation; no bridging or interpolation"})});
 return freeze({schema:"bts.07-04.authored-inert-track-diagnostic.v1",trackId:KEY_BODY,authoritative:false,nominalSpacingUm:TRACK.nominalSpacingUm,units:"fictional raster coordinates with declared nominal mm and ms; no measured motion",rows,flags:FLAGS});
}
const SERIES=trajectory();
const blank=()=>freeze({bodyId:KEY_BODY,sourceFrame:"complete",sourceReadRevision:0,trackFrame:"F0",phase:"idle",revision:0,receipt:null});
export const terminal=s=>s?.phase==="idle";
function metadata(r){const {grayscale,...raster}=r.raster;return {...r,raster}}
export function makeStation(panel,example){
 if(typeof panel?.initial!=="function"||typeof panel?.act!=="function"||typeof panel?.read!=="function"||panel.W!==128||panel.H!==96||!equal(panel.spacingMm,[.25,.2]))fail("Exact original static raster interface unavailable");
 const a=panel.read("complete"),b=panel.read("cropped"),c=panel.read("blank"),init=panel.initial(),selected=panel.act(init,"select","cropped");
 if(!equal(init,{frame:"complete",result:null,error:"",revision:0})||!equal(metadata(a),example)||a.measurement.widthPx!==40||a.measurement.heightPx!==28||a.measurement.widthMm!==10||a.measurement.heightMm!==5.6||a.measurement.areaMm2!==56||a.measurement.visiblePixels!==1120||b.measurement.visiblePixels!==784||b.measurement.widthMm!==null||b.measurement.heightMm!==null||b.measurement.areaMm2!==null||b.measurement.status!=="edge-clipped"||c.measurement.visiblePixels!==0||c.measurement.visibleBoundsPx!==null||c.measurement.areaMm2!==null||selected.revision!==1||selected.result.frameId!=="cropped"||!STATIC.every(v=>panel.read(v).raster.grayscale.length===128*96))fail("Original locked static raster witness mismatch");
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[],state:blank()})}
 function reduce(s,type,p){
  if(!terminal(s))fail("Invalid teaching state");
  if(type==="source-select"||type==="source-view"){if(type==="source-select"?!STATIC.includes(p):p!==null)fail("Invalid original source raster action");const frame=type==="source-select"?p:s.sourceFrame;return freeze({...s,sourceFrame:frame,sourceReadRevision:s.sourceReadRevision+1})}
  if(type==="track-frame"){if(!TRACK.frames.some(v=>v.id===p))fail("Unknown fixed archived frame");return freeze({...s,trackFrame:p,receipt:null})}
  if(p!==null)fail("Unexpected action payload");
  const i=TRACK.frames.findIndex(v=>v.id===s.trackFrame);
  if(type==="track-next"||type==="track-prev"||type==="track-first"){const k=type==="track-first"?0:type==="track-next"?i+1:i-1;if(k<0||k>=TRACK.frames.length||k===i)fail("Fixed track boundary; no event");return freeze({...s,trackFrame:TRACK.frames[k].id,receipt:null})}
  if(type==="track-evaluate")return freeze({...s,revision:s.revision+1,receipt:{schema:"bts.07-04.inert-track-request.v1",source:SOURCE,bodyId:KEY_BODY,frameId:s.trackFrame,parentRevision:s.revision,flags:FLAGS}});
  if(type==="track-clear")return freeze({...s,receipt:null});
  fail("Unknown station action");
 }
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:reduce(e.state,type,p)})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported station record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function diagnostic(s){const r=panel.read(s.sourceFrame,Math.max(0,s.sourceReadRevision-1)),m=metadata(r),o=observation(s.trackFrame),row=SERIES.rows.find(x=>x.frameId===s.trackFrame);const sourceRead=s.sourceReadRevision>0;return freeze({schema:"bts.07-04.separate-diagnostics.v1",authoritative:false,sourcePanel:{result:r,metadata:m,read:sourceRead,originalExampleMatches:sourceRead&&equal(m,example)},selected:o,row,series:SERIES,evaluated:s.receipt?{request:s.receipt,revision:s.revision,result:SERIES.rows.find(x=>x.frameId===s.receipt.frameId)}:null,flags:FLAGS})}
 return Object.freeze({make,append,parse,diagnostic});
}
