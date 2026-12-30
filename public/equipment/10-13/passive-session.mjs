// Passive original-source site-index teaching. No device routing, tissue,
// stimulation, insertion, recording, hardware configuration or measurement.
export const KEY='bts.equipment.10-13.passive-custody.v1';
export const SCHEMA='bts.npx1.passive-custody.v1';
export const FIXTURE='NPX1-INERT-CHECKERBOARD';
export const MAP_REVISION='BTS-NPX1-R1';
export const LIMIT=128,MAX_BYTES=65536;
export const BANKS=Object.freeze([384,384,192]);
const copy=x=>structuredClone(x);
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const exact=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const need=(condition,message)=>{if(!condition)throw Error(message)};
const throwIf=(condition,message)=>need(!condition,message);
export const SOURCES=freeze({"shank":{"path":"/models/neuropixels-engineering/models/neuropixels-shank.glb","bytes":886644,"sha256":"cece4752789eef49aaab1cf4937417740678ea08d40744828283ae74beaa23ca"},"assembly":{"path":"/models/neuropixels-engineering/models/neuropixels-reference-assembly.glb","bytes":2025284,"sha256":"13cb20be8d7f4fc36457a47d3977618754830deaa6f6ffb4a13f0fb7fff15421"},"history":{"path":"/simulations/crystal-palace/working-models/10-13.glb.gz","bytes":1097036,"sha256":"b105526ef44f93c027ffd8a41638b1f933884a9a2c10fb45a2d4c2cc5851d7bf"},"map":{"path":"/models/neuropixels-engineering/electrode-coordinates.csv","bytes":33032,"sha256":"f542eff9378d0c3d1c929c5ba099e70dd64867e0113223d71f4b6581aabb1ad0"},"solver":{"path":"/equipment/10-13/solver.mjs","bytes":6454,"sha256":"8b5855f7d3ab2e650fb53662722ff21d7fb51f6354dbb4334a9b0110df00e5a3"},"fixture":{"path":"/equipment/10-13/example-fixture.json","bytes":265,"sha256":"e2f78c59a4beadcff17215ee7f9492492bedc05b13dab51bb445495aa7f14933"},"specification":{"path":"/models/neuropixels-engineering/specification.json","bytes":3414,"sha256":"1a0813abf85377a644e31cdb35c7ac02b6dff0ad7b56972d7f9097f02d0fb20e"}});
export const HISTORY_DECODED=Object.freeze({bytes:2697864,sha256:'68c0544b3eda00930b022f26eba4d1f4523190c677072806ac0b80f866c0236b'});
const fixedFixture=freeze({schema:'bts.npx1-synthetic-fixture.v1',sampleId:FIXTURE,revision:1,variant:'Neuropixels 1.0',mapRevision:MAP_REVISION,dcUv:10,amplitudeUv:8,slopeUvPerUm:.01,toneHz:7,durationMs:1000});
const identity=()=>Object.fromEntries(Object.entries(SOURCES).map(([k,v])=>[k,v.sha256]));
export const initial=()=>({fixture:FIXTURE,bank:0,channel:7,yShiftUm:0,runs:0,preview:false,sealed:false,revision:0});
export function checkState(s){
 need(exact(s,['fixture','bank','channel','yShiftUm','runs','preview','sealed','revision'])&&s.fixture===FIXTURE,'Invalid pinned synthetic fixture');
 need(Number.isInteger(s.bank)&&s.bank>=0&&s.bank<BANKS.length&&Number.isInteger(s.channel)&&s.channel>=0&&s.channel<BANKS[s.bank],'Invalid virtual geometry group or index');
 need(Number.isInteger(s.yShiftUm)&&!Object.is(s.yShiftUm,-0)&&s.yShiftUm>=-5000&&s.yShiftUm<=5000,'Invalid display-only translation');
 need(Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=LIMIT&&Number.isSafeInteger(s.runs)&&s.runs>=0&&s.runs<=s.revision&&typeof s.preview==='boolean'&&typeof s.sealed==='boolean'&&(!s.preview||s.runs>0)&&(!s.sealed||s.revision>0)&&(s.revision<LIMIT||s.sealed),'Invalid virtual review receipt');
 return s;
}
export function reduce(state,event){
 checkState(state);need(exact(event,['action','value']),'Event must contain exactly action/value');need(!state.sealed&&state.revision<LIMIT,'Journal sealed; export or explicitly replace');
 const s=copy(state),{action,value}=event;need(s.revision<LIMIT-1||action==='seal','Final journal entry reserved for seal');
 if(action==='seal'){need(value===null,'Unexpected seal value');s.sealed=true}
 else if(action==='run'){need(value===null,'Unexpected replay value');s.runs++;s.preview=true}
 else {
  s.preview=false;
  if(action==='bank'){need(Number.isInteger(value)&&!Object.is(value,-0)&&value>=0&&value<BANKS.length,'Choose virtual bank 0, 1 or 2');s.bank=value;if(s.channel>=BANKS[value])s.channel=0}
  else if(action==='channel'){need(Number.isInteger(value)&&!Object.is(value,-0)&&value>=0&&value<BANKS[s.bank],'Choose a valid virtual index');s.channel=value}
  else if(action==='site'){need(Number.isInteger(value)&&!Object.is(value,-0)&&value>=0&&value<960,'Choose an original geometric site 0–959');s.bank=Math.floor(value/384);s.channel=value%384}
  else if(action==='shift'){need(Number.isInteger(value)&&!Object.is(value,-0)&&value>=-5000&&value<=5000,'Choose integer display offset ±5000 µm');s.yShiftUm=value}
  else throw Error('Unknown passive site-review action');
 }
 s.revision++;return freeze(checkState(s));
}
const header=()=>({schema:SCHEMA,fixture:FIXTURE,variant:'Neuropixels 1.0',mapRevision:MAP_REVISION,sources:identity()});
export function blankRaw(){return JSON.stringify({...header(),events:[],checkpoint:initial()})}
export function parseRaw(raw){
 if(raw===null)return freeze({raw:null,record:JSON.parse(blankRaw()),state:initial()});
 need(typeof raw==='string'&&raw.length*2<=MAX_BYTES,'Invalid virtual journal length');const v=JSON.parse(raw);
 need(exact(v,['schema','fixture','variant','mapRevision','sources','events','checkpoint'])&&v.schema===SCHEMA&&v.fixture===FIXTURE&&v.variant==='Neuropixels 1.0'&&v.mapRevision===MAP_REVISION&&JSON.stringify(v.sources)===JSON.stringify(identity())&&Array.isArray(v.events)&&v.events.length<=LIMIT,'Invalid original-source journal identity');
 let s=freeze(initial());for(const e of v.events)s=reduce(s,e);const events=v.events.map(e=>({action:e.action,value:e.value}));need(raw===JSON.stringify({...header(),events,checkpoint:s}),'Journal must be canonical and replay exactly');return freeze({raw,record:v,state:s});
}
export function appendRaw(raw,event){const v=parseRaw(raw),s=reduce(v.state,event);return JSON.stringify({...header(),events:[...v.record.events,{action:event.action,value:event.value}],checkpoint:s})}
export function verifyFixture(solver,input){need(solver.version===MAP_REVISION&&solver.count===960&&JSON.stringify(solver.banks)===JSON.stringify(BANKS)&&solver.siteSha256===SOURCES.map.sha256,'Original solver identity unavailable');const f=solver.fixture(input);need(JSON.stringify(f)===JSON.stringify(fixedFixture)&&JSON.stringify(input)===JSON.stringify(fixedFixture)&&JSON.stringify(solver.defaults)===JSON.stringify(fixedFixture),'Only immutable original synthetic archive is accepted');return freeze(f)}
export function projectResult(solver,map,s,archive){
 checkState(s);if(!s.preview)return null;const f=verifyFixture(solver,archive),pick=solver.selection(map,s.bank,s.channel),r=solver.replay(map,{userFixture:f,bank:s.bank,channel:s.channel,yShiftUm:s.yShiftUm,runs:s.runs-1});
 need(r.schema==='bts.npx1-synthetic-replay.v1'&&r.equipmentId==='10-13'&&r.fixtureId===FIXTURE&&r.sourceRevision===1&&r.runSequence===s.runs&&r.variant==='Neuropixels 1.0'&&r.mapRevision===MAP_REVISION&&r.mapSha256===SOURCES.map.sha256&&r.bank===s.bank&&r.validVirtualChannels===BANKS[s.bank]&&JSON.stringify(r.displayShiftUm)===JSON.stringify([0,s.yShiftUm,0])&&r.selected.siteId===pick.siteId&&r.selected.channel===s.channel&&JSON.stringify(r.selected.worldUm)===JSON.stringify([pick.xUm,pick.yUm+s.yShiftUm,pick.zUm]),'Original synthetic report identity unavailable');
 need(r.bankAt0.length===BANKS[s.bank]&&r.bankAt0.every((v,i)=>{const p=solver.selection(map,s.bank,i);return v.channel===i&&v.siteId===p.siteId&&JSON.stringify(v.localUm)===JSON.stringify([p.xUm,p.yUm,p.zUm])&&JSON.stringify(v.worldUm)===JSON.stringify([p.xUm,p.yUm+s.yShiftUm,p.zUm])&&v.v===solver.volts(f,p,0)}),'Original virtual bank table unavailable');
 need(r.trace.t0S===0&&r.trace.dtS===.001&&r.trace.timeS.length===1001&&r.trace.voltageV.length===1001&&r.trace.timeS.every((t,i)=>t===i*.001&&Number.isFinite(r.trace.voltageV[i])&&r.trace.voltageV[i]===solver.volts(f,pick,t))&&r.selected.initialV===solver.volts(f,pick,0),'Original synthetic trace unavailable');
 return freeze(r);
}
export function encodeUnits(raw){
 throwIf(typeof raw!=='string','No readable raw');const out=new Uint8Array(raw.length*2);
 for(let i=0;i<raw.length;i++){const u=raw.charCodeAt(i);out[i*2]=u&255;out[i*2+1]=u>>>8}return out;
}
export function decodeUnits(bytes){
 throwIf(!(bytes instanceof Uint8Array)&&!(bytes instanceof ArrayBuffer),'Provide exact file bytes');
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 throwIf(!b.length||b.length%2||b.length>MAX_BYTES||b[0]===255&&b[1]===254||b[0]===254&&b[1]===255,'Use exact BOM-free UTF-16LE virtual journal bytes');
 let s='';for(let i=0;i<b.length;i+=2)s+=String.fromCharCode(b[i]|b[i+1]<<8);return s;
}
export function createCustody({storage,holds,onWithdraw=()=>{}}){
 let raw=null,known=false,terminal=false,epoch=0,parsed=null,problem='';
 function withdraw(message){if(terminal)return;terminal=true;known=false;parsed=null;epoch++;problem=message;onWithdraw(message)}
 function inspect(r){try{return {parsed:parseRaw(r),problem:''}}catch(e){return {parsed:null,problem:String(e.message)}}}
 function begin(){if(terminal||known)return view();try{raw=storage.getItem(KEY);known=true;({parsed,problem}=inspect(raw));}catch{withdraw('Storage unreadable; reopen for a fresh current view.')}return view()}
 function view(){return freeze({raw:known?raw:null,known,valid:known&&!!parsed,state:known&&parsed?copy(parsed.state):null,authority:known&&holds()&&!terminal,epoch,problem})}
 function current(){if(!known||terminal)return view();try{if(storage.getItem(KEY)!==raw)withdraw('Saved custody changed. Reopen; no stale projection or write.')}catch{withdraw('Storage unreadable. Reopen; no stale projection or write.')}return view()}
 function same(t,write=false){const a=current();return !!t&&a.known&&t.known&&a.epoch===t.epoch&&a.raw===t.raw&&(!write||a.authority)}
 function relevant({trusted,area,key,newValue},initializing=false){if(!trusted||area==='foreign'||area==='session'||key!==null&&key!==KEY)return view();if(initializing||!known||area!=='local'||key===null||newValue!==raw){withdraw('Trusted storage change invalidated custody. Reopen explicitly.');return view()}return current()}
 function commit(next,t,requiresValid=true){
  if(!same(t,true)||requiresValid&&!current().valid)return {ok:false,message:'Stale custody, unavailable, or writer not held.',view:view()};
  let p;try{p=parseRaw(next);throwIf(next===null,'A durable record is required');}catch(e){return {ok:false,message:e.message,view:view()}}
  if(!same(t,true))return {ok:false,message:'Stale custody before write.',view:view()};
  try{storage.setItem(KEY,next)}catch(e){return {ok:false,message:'Storage write refused; prior bytes retained.',view:current()}}
  try{if(storage.getItem(KEY)!==next){withdraw('Write readback unavailable or changed. Reopen explicitly.');return {ok:false,message:problem,view:view()}}}catch{withdraw('Write readback unavailable. Reopen explicitly.');return {ok:false,message:problem,view:view()}}
  raw=next;parsed=p;epoch++;problem='';return {ok:true,view:current()}
 }
 function apply(event,t){if(!same(t,true)||!current().valid)return {ok:false,message:'Stale or invalid custody.',view:view()};try{return commit(appendRaw(raw,event),t)}catch(e){return {ok:false,message:e.message,view:view()}}}
 function replace(next,t,{repair=false,forensic=null}={}){const a=current();if(!same(t,true)||repair&&(a.valid||typeof a.raw!=='string'||forensic!==a.raw)||!repair&&!a.valid)return {ok:false,message:'Import/repair custody unavailable.',view:view()};return commit(next,t,!repair)}
 return {begin,current,same,relevant,apply,replace,withdraw};
}
