// Nikon Ti2-E exact original exterior and separate inert raster inputs. Never a real optical or measurement authority.
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const KEY='bts.12-02.inert-reticle-journal.v1',SCHEMA=KEY,FIXTURE='BTS-SEALED-RETICLE-36P5',LIMIT=160,MAX_BYTES=262144;
export const FLAGS=freeze({documentaryOnly:true,syntheticRasterOnly:true,authoritativeMeasurement:false,physicalOperation:false,realOptics:false});
export const SOURCES=freeze({"model":{"path":"/equipment/12-02/nikon-ti2-optical.glb","bytes":40280,"sha256":"74d37b64efe3c334201ebaff4a75e1b152464bd1eacc9865869879f9e58becae"},"history":{"path":"/simulations/crystal-palace/working-models/12-02.glb.gz","bytes":128530,"sha256":"858716530f3c05d6066805fc9510877d213781ef97987126ef1d1c8fc69f6773"},"solver":{"path":"/equipment/12-02/reticle.mjs","bytes":3414,"sha256":"3e2d531680fa14ff8a90b14a16321b3138f159438d185373554a154efbc10814"},"interaction":{"path":"/equipment/12-02/vr-station.json","bytes":1421,"sha256":"0bc60f0a6529815ca3afdaf2f6e4cb92003ba5c399ee327a7daa7409d52b0d2f"},"plan":{"path":"/equipment/12-02/reference-plan.json","bytes":757,"sha256":"caebe2063a7b9ad3bb5b6551853bbcb3b7ec3d48894f90b7910616f8a774979c"},"archive":{"path":"/equipment/12-02/example-pitch.json","bytes":764,"sha256":"a10ea7da3a1af429d14f4b408337f2383a0b36ab7edec2676938a055e7d40d87"},"verification":{"path":"/equipment/12-02/verification.json","bytes":2787,"sha256":"59eacbcdf3fb9341336c298585c70da9b886378e9518dc0b0dad344cd769ce28"},"references":{"path":"/equipment/12-02/references.json","bytes":1467,"sha256":"448603858ee841f9f3ca16172112d60aaf0a7738898f562afe78e0f29837389f"}});
export const HISTORY_DECODED=freeze({"bytes":688496,"sha256":"50ceeaadb565ed0815c4279cb985620c6b5a0c5f535dfbc2e161a129f3e7a18f"});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
const header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources:identity()});
const knownFocus='Outside the reticle teaching focus band (±2 µm).';
const errors=[null,knownFocus,'Low contrast. Bring the inert reticle into focus first.','There are fewer than two complete dark lines in frame.'];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createCodec(solver,plan,archive,verification,interaction,references){
 need(solver&&eq(solver.camera,{sensorPixelUm:7.3,widthPx:400,heightPx:256,relay:1})&&eq(solver.chart,{id:FIXTURE,revision:1,pitchUm:36.5,kind:'synthetic etched square reference'})&&eq(solver.targets,{Controller_magnification_dial:'toggle',Controller_capture_key:'measure',Sealed_reticle:'measure'})&&['image','pose','measure','scale','save','createStation'].every(k=>typeof solver[k]==='function'),'Original inert solver identity unavailable');
 need(eq(plan.expected,{pitchUm:36.5,pitchPx10:50,pitchPx20:100,fovUm10:292,fovUm20:146,ratio:2,baseMm:[240,495.3],stageTopMm:340.5,armTopMm:668}),'Original predeclared reference unavailable');
 need(archive.schema==='buildthesimulation.inert-reticle-pitch.v1'&&archive.instrument==='Nikon ECLIPSE Ti2-E'&&archive.couponId===FIXTURE&&archive.couponRevision===1&&archive.measurementRevision===1&&eq(archive.camera,solver.camera)&&archive.result?.meanSpacingPx===50&&archive.result?.measuredPitchUm===36.5,'Original archived raster result unavailable');
 need(verification.equipment==='12-02'&&verification.checks?.length===14&&verification.checks.every(x=>x.pass===true)&&interaction.equipment==='12-02'&&interaction.bytes===40280&&interaction.nodes===96&&interaction.triangles===12832&&eq(interaction.hitTargets.map(x=>[x.node,x.action]),[['Controller_magnification_dial','toggle'],['Sealed_reticle','measure'],['Controller_capture_key','measure']])&&references.instrument.startsWith('Nikon ECLIPSE Ti2-E'),'Original evidence manifest unavailable');
 const archived=freeze(copy(archive));
 const check=s=>{need(exact(s,['mag','defocusUm','result','revision','error'])&&[10,20].includes(s.mag)&&Number.isInteger(s.defocusUm)&&s.defocusUm>=-10&&s.defocusUm<=10&&Number.isSafeInteger(s.revision)&&s.revision>=0&&errors.includes(s.error),'Original reticle reducer state unavailable');return s};
 function checkpoint(st,sequence,sealed){const s=check(st.read());return freeze({sequence,sealed,mag:s.mag,defocusUm:s.defocusUm,measurementRevision:s.revision,measured:s.result!==null,error:s.error})}
 function validateEvent(e,seq,sealed){
  need(exact(e,['action','value'])&&typeof e.action==='string'&&seq<LIMIT&&!sealed,'Invalid or sealed source journal event');const {action,value}=e;
  need(seq<LIMIT-1||action==='seal','Final journal entry reserved for seal');
  if(action==='objective')need([10,20].includes(value),'Choose an exact supported objective');
  else if(action==='focus')need(Number.isInteger(value)&&value>=-10&&value<=10&&!Object.is(value,-0),'Choose a finite integer focus');
  else need(['toggle','measure','reset','seal'].includes(action)&&value===null,'Unknown action or value');
 }
 function replay(events){
  const station=solver.createStation();let sealed=false;
  for(let i=0;i<events.length;i++){const e=events[i];validateEvent(e,i,sealed);if(e.action==='seal')sealed=true;else check(station.dispatch(e.action,e.value))}
  return checkpoint(station,events.length,sealed);
 }
 const initial=()=>replay([]);
 function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact journal length');
  const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&eq(r.flags,FLAGS)&&eq(r.sources,identity())&&Array.isArray(r.events)&&r.events.length<=LIMIT,'Invalid journal identity');
  const state=replay(r.events),events=r.events.map(e=>({action:e.action,value:e.value}));
  need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');
  return freeze({raw,record:r,state});
 }
 function appendRaw(raw,event){const a=parseRaw(raw);validateEvent(event,a.state.sequence,a.state.sealed);const events=[...a.record.events,{action:event.action,value:event.value}],state=replay(events);return JSON.stringify({...header(),events,checkpoint:state})}
 function report(state){
  need(exact(state,['sequence','sealed','mag','defocusUm','measurementRevision','measured','error'])&&Number.isSafeInteger(state.sequence)&&state.sequence>=0&&state.sequence<=LIMIT&&typeof state.sealed==='boolean'&&[10,20].includes(state.mag)&&Number.isInteger(state.defocusUm)&&state.defocusUm>=-10&&state.defocusUm<=10&&!Object.is(state.defocusUm,-0)&&Number.isSafeInteger(state.measurementRevision)&&state.measurementRevision>=0&&state.measurementRevision<=state.sequence&&typeof state.measured==='boolean'&&errors.includes(state.error)&&(!state.measured||(state.error===null&&state.measurementRevision>0)),'Invalid checkpoint');
  const s={mag:state.mag,defocusUm:state.defocusUm,result:null,revision:state.measurementRevision};
  const result=state.measured?solver.measure(s):null,scale=solver.scale(s.mag),pose=solver.pose(s);
  return freeze({schema:'bts.12-02.synthetic-reticle-diagnostic.v1',authoritative:false,sourceRuntimeOnly:true,fixture:FIXTURE,sequence:state.sequence,measurementRevision:state.measurementRevision,scale,pose,result,original:result?solver.save({...s,result}):null});
 }
 function raster(state){report(state);const pixels=solver.image({mag:state.mag,defocusUm:state.defocusUm});need(pixels instanceof Uint8Array&&pixels.length===400*256,'Original raster unavailable');return pixels}
 return Object.freeze({initial,blankRaw,parseRaw,appendRaw,report,raster,archived:()=>archived});
}
export function canonicalUTF8(bytes){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 need(b.length>0&&b.length<=MAX_BYTES&&!(b[0]===239&&b[1]===187&&b[2]===191),'Use exact BOM-free canonical UTF-8 journal bytes');
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),out=new TextEncoder().encode(text);
 need(out.length===b.length&&out.every((v,i)=>v===b[i]),'Exact UTF-8 round trip failed');return text;
}
export function encodeUnits(raw){need(typeof raw==='string','No readable raw');const b=new Uint8Array(raw.length*2);for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);b[i*2]=u&255;b[i*2+1]=u>>>8}return b}
export function decodeUnits(bytes){
 need(bytes instanceof Uint8Array||bytes instanceof ArrayBuffer,'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);need(b.length%2===0,'Use exact UTF-16LE forensic code units');
 let s='';for(let i=0;i<b.length;i+=2)s+=String.fromCharCode(b[i]|b[i+1]<<8);return s;
}
export function createCustody({storage,holds,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,codec=null,parsed=null,problem='Exact source verification pending.';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:codec.parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&!!codec&&holds()&&!terminal,epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority)}
 function bind(next,t){if(codec||!same(t)||!next)return view();codec=next;({parsed,problem}=inspect(raw));return current()}
 function relevant({trusted,area,key,newValue},initializing=false){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();if(initializing||!known||area!=='local'||key===null||newValue!==raw){withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}return current()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody or writer not held.',view:view()};let p;
  try{need(next!==null,'A durable record is required');p=codec.parseRaw(next)}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){const after=current();return {ok:false,message:after.known?'Storage write refused; prior bytes retained.':after.problem,view:after}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';return {ok:true,view:current()};
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(codec.appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};if(!repair&&next===(a.raw??codec.blankRaw()))return {ok:false,message:'Identical current journal; no replacement.',view:view()};return commit(next,t,!repair)}
 return {begin,bind,current,same,relevant,apply,replace,withdraw};
}
