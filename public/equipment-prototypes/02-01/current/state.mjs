// MA/BA6 Gen4 cold teaching model. The existing public optical solver is authoritative.
import {defaults,demoMask,fit,pose,maskCheck,overlay,solveAlignment,exposure} from '../../../equipment/02-01/solver.mjs';
export const STATION='02-01', MODEL_SHA='aa53b6a70a9b95fa8f6312faa255bfcb125ca7a9918546193cec607f4a3fc2a5', NATIVE_GZ_SHA='f1f02226c7edd90d9431abfae63d7c8e7ace9234194f1790495b1aa86018e1c9', NATIVE_SHA='c602e25da3b738e44d73ff64e7fcd388e06b631a2144d062508b79c7c393b09e', SOLVER_SHA='1f2796011ba83bc6d757c6e7b54ebce2940d5f063ed06207dca9856fcc2494b8';
export const SCHEMA='bts.ma6-cold-alignment-journal.v1', FIXTURE='bts.ma6-cold-fixture.v1', RECEIPT='bts.ma6-latent-dose-observation.v1';
export const MAX_RAW=2000000, MAX_EVENTS=512, MAX_OBSERVATIONS=12, RESERVE=32;
export const SOURCE=Object.freeze({envelopeMm:[1173,1000,1860],drawerTravelMm:160,maskTravelMm:120,guardLiftMm:215});
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
const must=(v,m)=>{if(!v)throw Error(m)};
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const keys=(o,a)=>plain(o)&&Object.keys(o).length===a.length&&a.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
function list(o,max){must(Array.isArray(o)&&o.length<=max&&Object.keys(o).length===o.length&&Array.from({length:o.length},(_,i)=>Object.getOwnPropertyDescriptor(o,String(i))).every(x=>x&&Object.hasOwn(x,'value')),'Dense bounded array required.');return o}
const n=(x,l,h)=>typeof x==='number'&&Number.isFinite(x)&&x>=l&&x<=h;
const int=(x,l,h)=>Number.isSafeInteger(x)&&x>=l&&x<=h;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(x);
const canonNum=x=>Object.is(x,-0)?0:x;
function mark(x){must(keys(x,['id','x','y'])&&id(x.id)&&n(x.x,-89,89)&&n(x.y,-89,89),'Invalid bounded mark.');return {id:x.id,x:canonNum(x.x),y:canonNum(x.y)}}
function mask(v){must(keys(v,['id','revision','clear','fiducials'])&&id(v.id)&&int(v.revision,0,999998),'Invalid mask identifier or revision.');
 const clear=list(v.clear,64).map(x=>{must(keys(x,['id','x','y','w','h'])&&id(x.id)&&n(x.x,-89,89)&&n(x.y,-89,89)&&n(x.w,1e-6,178)&&n(x.h,1e-6,178),'Invalid bounded mask rectangle.');return {id:x.id,x:canonNum(x.x),y:canonNum(x.y),w:x.w,h:x.h}});return {id:v.id,revision:v.revision,clear,fiducials:list(v.fiducials,2).map(mark)}}
export function fixture(v){if(typeof v==='string'){must(v.length<=100000,'Fixture too large.');v=JSON.parse(v)}must(keys(v,['schema','wafer','mask'])&&v.schema===FIXTURE,'Exact cold fixture v1 schema required.');
 const w=v.wafer;must(keys(w,['id','revision','diameterMm','thicknessUm','marks'])&&id(w.id)&&int(w.revision,0,999998),'Invalid wafer identifier or revision.');const q={schema:FIXTURE,wafer:{id:w.id,revision:w.revision,diameterMm:w.diameterMm,thicknessUm:w.thicknessUm,marks:list(w.marks,2).map(mark)},mask:mask(v.mask)};
 for(const check of [fit(q.wafer),maskCheck({mask:q.mask,waferMarks:q.wafer.marks})])must(check.ok,check.message);return freeze(q)}
export const NOMINAL=fixture({schema:FIXTURE,wafer:{id:defaults.sampleId,revision:defaults.revision,diameterMm:defaults.diameterMm,thicknessUm:defaults.thicknessUm,marks:defaults.waferMarks},mask:demoMask});
const setup=()=>({xMm:defaults.xMm,yMm:defaults.yMm,thetaDeg:defaults.thetaDeg,focusMm:defaults.focusMm,mode:defaults.mode,gapUm:defaults.gapUm,intensity:defaults.intensity,seconds:defaults.seconds,pitchUm:defaults.pitchUm,roiX:defaults.roiX,roiY:defaults.roiY});
const seenEntry=(kind,o)=>[kind+':'+o.id+':'+o.revision,JSON.stringify(o)];
function blank(f,run,seen,obs){return {run,fixture:f,wafer:'rack',mask:'rack',drawer:'out',holder:'released',guard:'open',engaged:false,hold:false,setup:setup(),owners:[],observations:obs,seen}}
const start=()=>blank(NOMINAL,1,[seenEntry('wafer',NOMINAL.wafer),seenEntry('mask',NOMINAL.mask)],[]);
export const safeTerminal=s=>s.wafer!=='mounted'&&s.mask!=='mounted'&&!s.engaged&&!s.hold;
export const active=s=>s.wafer==='mounted'||s.mask==='mounted'||s.engaged;
export function opticalInput(s){const w=s.fixture.wafer;return {sampleId:w.id,revision:w.revision,diameterMm:w.diameterMm,thicknessUm:w.thicknessUm,mask:s.fixture.mask,waferMarks:w.marks,...s.setup,loaded:s.wafer==='mounted'&&s.drawer==='in',clamped:s.mask==='mounted'&&s.holder==='clamped',engaged:s.engaged&&!s.hold&&s.guard==='closed'}}
export function alignment(s){return overlay(opticalInput(s))}
function settings(v){must(keys(v,Object.keys(setup())),'Exact observation settings required.');must(pose(v).ok&&n(v.focusMm,-20,20)&&['hard','proximity'].includes(v.mode)&&n(v.gapUm,1,300)&&n(v.intensity,.001,100)&&n(v.seconds,.001,120)&&[2,4,8,16].includes(v.pitchUm)&&n(v.roiX,-75,75)&&n(v.roiY,-75,75)&&Math.hypot(Math.abs(v.roiX)+.64,Math.abs(v.roiY)+.64)<=75,'Settings outside existing bounded optical solver domain.');return Object.fromEntries(Object.keys(setup()).map(k=>[k,canonNum(v[k])]))}
const simple=new Set(['GUARD_OPEN','GUARD_CLOSE','DRAWER_OUT','DRAWER_IN','HOLDER_RELEASE','HOLDER_CLAMP','WAFER_MOUNT','WAFER_RECOVER','MASK_MOUNT','MASK_RECOVER','ALIGN','ENGAGE','SEPARATE','OBSERVE','HOLD','RESUME']);
function command(x){must(plain(x)&&Object.hasOwn(x,'type')&&Object.hasOwn(Object.getOwnPropertyDescriptor(x,'type'),'value')&&typeof x.type==='string','Typed command required.');
 if(simple.has(x.type)){must(keys(x,['type']),'Unexpected command field.');return {type:x.type}}
 if(x.type==='SETUP'){must(keys(x,['type','settings']),'Invalid settings command.');return {type:x.type,settings:settings(x.settings)}}
 if(x.type==='LOAD'){must(keys(x,['type','fixture']),'Invalid fixture command.');return {type:x.type,fixture:fixture(x.fixture)}}
 if(x.type==='LOAD_MASK'){must(keys(x,['type','mask']),'Invalid mask import command.');return {type:x.type,mask:freeze(mask(x.mask))}}
 throw Error('Unknown command. No hardware activation or material process is modeled.')}
function load(s,f){must(safeTerminal(s),'Recover both original bodies and clear hold before selecting a new fixture.');const entries=[seenEntry('wafer',f.wafer),seenEntry('mask',f.mask)];let seen=s.seen.slice();for(const e of entries){const old=seen.find(x=>x[0]===e[0]);must(!old||old[1]===e[1],'Conflicting geometry or marks at an existing identity/revision.');if(!old)seen.push(e)}return blank(f,s.run+1,seen,s.observations)}
const bodyMove=(s,k,to,sequence)=>({...s,[k]:to,owners:[...s.owners,{sequence,body:k,id:s.fixture[k].id,revision:s.fixture[k].revision,from:s[k],to}]});
function reduce(s,c,i){
 if(c.type==='HOLD'){must(active(s)&&!s.hold,'No mounted active state to hold.');return {...s,hold:true}}
 if(c.type==='RESUME'){must(s.hold,'No saved hold to clear.');return {...s,hold:false}}
 must(!s.hold,'Inspect and clear durable hold first.');
 if(c.type==='LOAD')return load(s,c.fixture);
 if(c.type==='LOAD_MASK')return load(s,fixture({...s.fixture,mask:c.mask}));
 if(c.type==='SEPARATE'){must(s.engaged,'Already separated.');return {...s,engaged:false}}
 if(c.type==='OBSERVE'){must(s.observations.length<MAX_OBSERVATIONS,'Observation capacity reached; export journal.');const input=opticalInput(s),r=exposure(input);must(r.ok,r.code+': '+r.message);const item={sequence:i,run:s.run,input,calculation:r.sampleRevision,owners:s.owners.slice()};return {...s,observations:[...s.observations,item]}}
 if(c.type==='SETUP'){const q=c.settings;must(!s.engaged||['xMm','yMm','thetaDeg','focusMm','gapUm','mode'].every(k=>q[k]===s.setup[k]),'Separate before changing physical pose, mode, gap or focus.');must(JSON.stringify(q)!==JSON.stringify(s.setup),'Settings unchanged.');return {...s,setup:q}}
 if(c.type==='ENGAGE'){must(!s.engaged&&s.wafer==='mounted'&&s.mask==='mounted'&&s.drawer==='in'&&s.holder==='clamped'&&s.guard==='closed','Seat wafer and mask, insert drawer, clamp holder and close teaching guard.');return {...s,engaged:true}}
 must(!s.engaged,'Separate before working-area motion.');
 if(c.type==='ALIGN'){must(s.wafer==='mounted'&&s.mask==='mounted'&&s.drawer==='in'&&s.holder==='clamped','Insert, seat and clamp before alignment.');must(Math.abs(s.setup.focusMm)<=1,'Focus the two fields within ±1 mm (existing virtual focus gate).');const r=solveAlignment(opticalInput(s));must(r.ok,r.message);return {...s,setup:settings({...s.setup,...r.pose})}}
 if(c.type==='GUARD_OPEN'){must(s.guard==='closed','Guard already open.');return {...s,guard:'open'}}
 if(c.type==='GUARD_CLOSE'){must(s.guard==='open'&&s.drawer==='in'&&s.holder==='clamped','Insert drawer and clamp holder before closing teaching guard.');return {...s,guard:'closed'}}
 must(s.guard==='open','Open the teaching guard before handling fixtures.');
 if(c.type==='DRAWER_OUT'){must(s.drawer==='in','Drawer already withdrawn.');return {...s,drawer:'out'}}
 if(c.type==='DRAWER_IN'){must(s.drawer==='out','Drawer already inserted.');return {...s,drawer:'in'}}
 if(c.type==='HOLDER_RELEASE'){must(s.holder==='clamped','Holder already released.');return {...s,holder:'released'}}
 if(c.type==='HOLDER_CLAMP'){must(s.holder==='released'&&s.mask==='mounted','Seat mask plate in released holder first.');return {...s,holder:'clamped'}}
 if(c.type==='WAFER_MOUNT'){must(s.drawer==='out'&&s.wafer!=='mounted','Present withdrawn empty drawer first.');return bodyMove(s,'wafer','mounted',i)}
 if(c.type==='WAFER_RECOVER'){must(s.drawer==='out'&&s.wafer==='mounted','Withdraw mounted wafer drawer first.');return bodyMove(s,'wafer','recovered',i)}
 if(c.type==='MASK_MOUNT'){must(s.holder==='released'&&s.mask!=='mounted','Present released empty mask holder first.');return bodyMove(s,'mask','mounted',i)}
 if(c.type==='MASK_RECOVER'){must(s.holder==='released'&&s.mask==='mounted','Release mounted mask holder first.');return bodyMove(s,'mask','recovered',i)}
 throw Error('Unsupported action.')
}
const auth=new WeakSet();const make=(events,state)=>{const q=freeze({schema:SCHEMA,station:STATION,modelSha256:MODEL_SHA,detailSha256:NATIVE_SHA,solverSha256:SOLVER_SHA,events,state});auth.add(q);return q};
export const fresh=()=>make([],start());
export function step(session,input){try{must(auth.has(session),'Unrecognized journal.');const c=freeze(command(input)),count=session.events.length;must(count<MAX_EVENTS,'Journal capacity reached.');
 if(count>=MAX_EVENTS-RESERVE){const recovery=new Set(['HOLD','RESUME','SEPARATE','GUARD_OPEN','DRAWER_OUT','HOLDER_RELEASE','WAFER_RECOVER','MASK_RECOVER']);must(recovery.has(c.type),'Journal reserve: recover both bodies only.');if(count>=MAX_EVENTS-10)must(c.type!=='HOLD','Journal reserve preserves terminal recovery.');}
 const s=reduce(session.state,c,count+1);const next=make([...session.events,{sequence:count+1,command:c}],s);must(serialized(next).length<=MAX_RAW,'Journal size limit. Export before continuing.');return {accepted:true,session:next,reason:c.type==='OBSERVE'?'Saved model-only latent-dose observation; incoming material revision unchanged.':'Saved '+c.type.toLowerCase().replaceAll('_',' ')+'.'}}catch(e){return {accepted:false,session,reason:e.message}}}
export function serialized(q){must(auth.has(q),'Unrecognized session.');return JSON.stringify({schema:SCHEMA,station:STATION,modelSha256:MODEL_SHA,detailSha256:NATIVE_SHA,solverSha256:SOLVER_SHA,events:q.events})+'\n'}
export function restore(raw){must(typeof raw==='string'&&raw.length<=MAX_RAW,'Journal size bound exceeded.');const x=JSON.parse(raw);must(keys(x,['schema','station','modelSha256','detailSha256','solverSha256','events'])&&x.schema===SCHEMA&&x.station===STATION&&x.modelSha256===MODEL_SHA&&x.detailSha256===NATIVE_SHA&&x.solverSha256===SOLVER_SHA,'Journal schema or source mismatch.');let q=fresh();for(const e of list(x.events,MAX_EVENTS)){must(keys(e,['sequence','command'])&&e.sequence===q.events.length+1,'Invalid event sequence.');const r=step(q,e.command);must(r.accepted,'Replay refused: '+r.reason);q=r.session}must(serialized(q)===raw,'Noncanonical journal bytes.');return q}
export function receipt(q,sequence=q.state.observations.at(-1)?.sequence){must(auth.has(q),'Unrecognized session.');const o=q.state.observations.find(x=>x.sequence===sequence);must(o,'No saved calculation.');const sameRun=q.state.run===o.run;return freeze({schema:RECEIPT,station:STATION,modelSha256:MODEL_SHA,detailSha256:NATIVE_SHA,solverSha256:SOLVER_SHA,observationSequence:o.sequence,run:o.run,custodyAtCalculation:o.owners,custodyAtExport:sameRun?q.state.owners:o.owners,calculation:o.calculation,classification:'existing educational planar latent-dose solver; not physical exposure',physical:false,measured:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,materialModified:false,uvActivated:false,developed:false,wholeWaferRaster:false})}
