// Original closed NLO exterior, inert digital stack, and independent dimensionless theorem.
// No optical acquisition, laser control, physical specimen, measurement or calibration.
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const copy=x=>JSON.parse(JSON.stringify(x)),need=(q,m)=>{if(!q)throw Error(m)};
const exact=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const KEY='bts.12-06.inert-reslice-journal.v1',SCHEMA=KEY,FIXTURE='BTS-INERT-STACK-BLOCKS-01',LIMIT=160,MAX_BYTES=262144;
export const FLAGS=freeze({documentaryOnly:true,inertDigitalStackOnly:true,dimensionlessTheoryOnly:true,authoritativeMeasurement:false,physicalOperation:false,realOptics:false});
export const SOURCES=freeze({"model":{"path":"/equipment/12-06/lsm980-nlo-display.glb","bytes":47332,"sha256":"492c2dc8c0b4525058f66099f5a137b6c5993d0954b2c97468731d8a0392f4ce"},"history":{"path":"/simulations/crystal-palace/working-models/12-06.glb.gz","bytes":171539,"sha256":"f1a36e5818170c700a26a8499fb17f834630d8ce42a407b261a88b1796bfe2da"},"solver":{"path":"/equipment/12-06/stack.mjs","bytes":3429,"sha256":"2208b0c050a392afcf3a900ab2c443ed711247b52abe61191871637015dc1aa6"},"interaction":{"path":"/equipment/12-06/vr-station.json","bytes":1456,"sha256":"e353bcc9664df2bbb07cd6834e37e104871bcccc0634dcb732d66f54763908a9"},"plan":{"path":"/equipment/12-06/reference-plan.json","bytes":694,"sha256":"ab7eb8ce001c41ef0093503bd6d43737fb051fbb89ae30b2994b52a7798f4916"},"archive":{"path":"/equipment/12-06/example-section.json","bytes":10404,"sha256":"abd927dc4e3f1f54939e878a65d661dfda7310e532cc47ace36f41d4eb11b61a"},"verification":{"path":"/equipment/12-06/verification.json","bytes":2567,"sha256":"a8630c663565acc1feaf6caf81903976b81261bdc6bce9b9ce0bd657cfd931fc"},"references":{"path":"/equipment/12-06/references.json","bytes":1694,"sha256":"5653c68c6f8e62d8ba438c8f677706e28c59b872446e6dbf2130bc48beae0db7"}});
export const HISTORY_DECODED=freeze({bytes:859300,sha256:'2f7646ff45575fc33dee92f11331f8fbc095d4e084f0a4d927cdb6ceb25b57dc'});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
const header=()=>({schema:SCHEMA,fixture:FIXTURE,flags:FLAGS,sources:identity()});
const limit={XY:20,XZ:47},middle={XY:7,XZ:20};
const windows=['normal','high'],levels=[0,1,2],transmissions=[1,2,4];
const validInteger=(n,min,max)=>Number.isSafeInteger(n)&&!Object.is(n,-0)&&n>=min&&n<=max;
export function dimensionlessTheory(excitation,transmissionIndex){
 need(levels.includes(excitation)&&!Object.is(excitation,-0)&&validInteger(transmissionIndex,0,2),'Invalid normalized theory input');
 const denominator=transmissions[transmissionIndex];
 return freeze({schema:'bts.12-06.dimensionless-two-photon-theory.v1',authoritative:false,independentOfRaster:true,assumption:'Unsaturated normalized response proportional to squared relative intensity; transmission is an illustrative independent factor, not measured tissue depth.',excitationRelative:excitation,transmission:{numerator:1,denominator},normalizedResponse:{numerator:excitation*excitation,denominator:denominator*denominator}});
}
export function createCodec(solver,plan,archive,verification,interaction,references){
 need(solver&&eq(solver.fixture,{id:FIXTURE,revision:1,size:[64,48,21],spacingUm:[2,2,5],source:'Original digital geometric test pattern; no optical acquisition'})&&eq(solver.targets,{Workstation_monitor_screen:'cyclePlane',Workstation_stack_button:'measure',Inert_stack_window:'center'})&&['voxel','section','displayIntensity','measure','file','createStation'].every(k=>typeof solver[k]==='function'),'Original inert stack identity unavailable');
 need(eq(plan.scannerMm,[450,220,550])&&eq(plan.tableMm,[1800,910,1500])&&plan.independentBasis.includes('XY at z=7 includes 96 bright voxels'),'Original reference unavailable');
 need(archive.schema==='buildthesimulation.inert-voxel-section.v1'&&eq(archive.fixture,solver.fixture)&&archive.viewRevision===1&&archive.mode==='XY'&&archive.index===7&&archive.displayWindow==='high'&&eq(archive.measurement.extentUm,[24,16])&&archive.measurement.voxelCount===96,'Original archived section unavailable');
 need(eq(archive.rawIntensity,Array.from(solver.section('XY',7).data)),'Original archive raw source unavailable');
 need(verification.equipment==='12-06'&&verification.checks?.length===12&&verification.checks.every(x=>x.pass===true)&&interaction.equipment==='12-06'&&interaction.bytes===47332&&interaction.nodes===164&&interaction.triangles===37056&&eq(interaction.hitTargets.map(x=>[x.node,x.action]),Object.entries(solver.targets))&&references.instrument.startsWith('ZEISS LSM 980 NLO'),'Original evidence manifest unavailable');
 const archived=freeze(copy(archive));
 const check=s=>{need(exact(s,['mode','index','window','result','revision','error'])&&typeof s.mode==='string'&&Object.hasOwn(limit,s.mode)&&validInteger(s.index,0,limit[s.mode])&&windows.includes(s.window)&&validInteger(s.revision,0,LIMIT)&&s.error===null&&(s.result===null||eq(s.result,solver.measure(solver.section(s.mode,s.index)))),'Original stack reducer state unavailable');return s};
 function validateEvent(e,sequence,sealed,mode){
  need(exact(e,['action','value'])&&typeof e.action==='string'&&sequence<LIMIT&&!sealed,'Invalid or sealed journal event');const {action,value}=e;
  need(sequence<LIMIT-1||action==='seal','Final journal entry reserved for seal');
  if(action==='plane')need(typeof value==='string'&&Object.hasOwn(limit,value),'Invalid plane');
  else if(action==='index')need(validInteger(value,0,limit[mode]),'Invalid exact section index');
  else if(action==='window')need(windows.includes(value),'Invalid display window');
  else if(action==='theoryExcitation')need(levels.includes(value)&&!Object.is(value,-0),'Invalid normalized intensity');
  else if(action==='theoryTransmission')need(validInteger(value,0,2),'Invalid transmission factor');
  else need(['cyclePlane','center','measure','reset','seal'].includes(action)&&value===null,'Unknown action or value');
 }
 function replay(events){
  const station=solver.createStation();let sealed=false,excitation=1,transmissionIndex=0;
  for(let i=0;i<events.length;i++){const e=events[i],before=check(station.read());validateEvent(e,i,sealed,before.mode);
   if(e.action==='seal')sealed=true;
   else if(e.action==='theoryExcitation')excitation=e.value;
   else if(e.action==='theoryTransmission')transmissionIndex=e.value;
   else check(station.dispatch(e.action,e.value));
  }
  const s=check(station.read());return freeze({sequence:events.length,sealed,mode:s.mode,index:s.index,window:s.window,measurementRevision:s.revision,measured:s.result!==null,excitation,transmissionIndex});
 }
 const initial=()=>replay([]);
 function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
 function parseRaw(raw){
  if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
  need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid exact journal length');
  const r=JSON.parse(raw);need(exact(r,['schema','fixture','flags','sources','events','checkpoint'])&&r.schema===SCHEMA&&r.fixture===FIXTURE&&eq(r.flags,FLAGS)&&eq(r.sources,identity())&&Array.isArray(r.events)&&r.events.length<=LIMIT,'Invalid journal identity');
  const state=replay(r.events),events=r.events.map(e=>({action:e.action,value:e.value}));need(raw===JSON.stringify({...header(),events,checkpoint:state}),'Journal must be canonical and replay exactly');return freeze({raw,record:r,state});
 }
 function appendRaw(raw,event){
  const a=parseRaw(raw);validateEvent(event,a.state.sequence,a.state.sealed,a.state.mode);const events=[...a.record.events,{action:event.action,value:event.value}],state=replay(events);return JSON.stringify({...header(),events,checkpoint:state});
 }
 function report(state){
  need(exact(state,['sequence','sealed','mode','index','window','measurementRevision','measured','excitation','transmissionIndex'])&&validInteger(state.sequence,0,LIMIT)&&typeof state.sealed==='boolean'&&typeof state.mode==='string'&&Object.hasOwn(limit,state.mode)&&validInteger(state.index,0,limit[state.mode])&&windows.includes(state.window)&&validInteger(state.measurementRevision,0,state.sequence)&&typeof state.measured==='boolean'&&(!state.measured||state.measurementRevision>0),'Invalid exact checkpoint');
  const s={mode:state.mode,index:state.index,window:state.window,result:state.measured?solver.measure(solver.section(state.mode,state.index)):null,revision:state.measurementRevision,error:null};
  return freeze({schema:'bts.12-06.inert-stack-diagnostic.v1',authoritative:false,sourceRuntimeOnly:true,fixture:FIXTURE,sequence:state.sequence,original:solver.file(s),theory:dimensionlessTheory(state.excitation,state.transmissionIndex)});
 }
 function raster(state){
  report(state);const m=solver.section(state.mode,state.index),rgba=new Uint8ClampedArray(m.data.length*4);
  for(let i=0;i<m.data.length;i++){const u=solver.displayIntensity(m.data[i],state.window),k=i*4;rgba[k]=24+176*u;rgba[k+1]=37+199*u;rgba[k+2]=48+178*u;rgba[k+3]=255}
  return {width:m.width,height:m.height,spacingUm:[...m.spacingUm],raw:new Uint8Array(m.data),rgba};
 }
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
 function relevant({trusted,area,key}){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody or writer not held.',view:view()};let p;
  try{need(next!==null,'A durable record is required');p=codec.parseRaw(next)}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){const after=current();return {ok:false,message:after.known?'Storage write refused; prior bytes retained.':after.problem,view:after}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';const final=current();if(!final.known||!final.valid||!final.authority||final.raw!==next){if(final.known)withdraw('Final writer or write custody unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}return {ok:true,view:final};
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(codec.appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};if(!repair&&next===(a.raw??codec.blankRaw()))return {ok:false,message:'Identical current journal; no replacement.',view:view()};return commit(next,t,!repair)}
 return {begin,bind,current,same,relevant,apply,replace,withdraw};
}

