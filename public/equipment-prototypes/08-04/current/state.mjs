import {DEVICE,KEY,SCHEMA,LIMIT,ORIGINAL,SAMPLE,freeze} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
function exact(o,keys){req(o&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype,'Plain data required.');const ds=Object.getOwnPropertyDescriptors(o);req(Reflect.ownKeys(ds).length===keys.length&&keys.every(k=>ds[k]&&Object.hasOwn(ds[k],'value')),'Unexpected or non-data fields.');return o}
const int=(x,min,max)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=min&&x<=max;
function normalizedInput(o){
 exact(o,['xNm','yNm','thetaMdeg']);req(int(o.xNm,-LIMIT.xyNm,LIMIT.xyNm)&&int(o.yNm,-LIMIT.xyNm,LIMIT.xyNm)&&int(o.thetaMdeg,-LIMIT.thetaMdeg,LIMIT.thetaMdeg),'Integer nm / millidegree model range exceeded.');
 return {xNm:o.xNm,yNm:o.yNm,thetaMdeg:o.thetaMdeg};
}
function normalize(a){
 req(a&&typeof a==='object'&&Object.getPrototypeOf(a)===Object.prototype,'Plain action required.');
 const d=Object.getOwnPropertyDescriptor(a,'type');req(d&&Object.hasOwn(d,'value'),'Missing action type.');
 const type=d.value;
 switch(type){
 case 'align':case 'park-optics':case 'restore-optics':case 'lower-arm':case 'raise-arm':case 'record':case 'lost':case 'recover':exact(a,['type']);return {type};
 case 'light':exact(a,['type','on']);req(typeof a.on==='boolean','Boolean illumination control required.');return {type,on:a.on};
 case 'pose':exact(a,['type','input']);return {type,input:normalizedInput(a.input)};
 case 'jog':exact(a,['type','axis','step']);req(['xNm','yNm','thetaMdeg'].includes(a.axis)&&[-1000,-100,100,1000].includes(a.step),'Unsupported model jog.');return {type,axis:a.axis,step:a.step};
 case 'z':exact(a,['type','clearanceUm']);req(int(a.clearanceUm,LIMIT.zMinUm,LIMIT.zMaxUm)&&a.clearanceUm%LIMIT.zStepUm===0,'Dry stage clearance range exceeded.');return {type,clearanceUm:a.clearanceUm};
 default:throw Error('Unknown station action.');
 }
}
const defaultInput=freeze({xNm:120000,yNm:-55000,thetaMdeg:2000});
export const initial=()=>freeze({revision:0,input:defaultInput,aligned:false,light:false,opticsParked:false,armDown:false,clearanceUm:3100,hold:false,reportSeq:0,report:null});
export const terminalSteps=s=>Number(s.armDown)+Number(s.opticsParked)+Number(s.light)+Number(s.clearanceUm!==LIMIT.zMinUm);
export const terminal=s=>!!s&&!s.hold&&terminalSteps(s)===0;
export const terminalAction=s=>s.armDown?{type:'raise-arm'}:s.opticsParked?{type:'restore-optics'}:s.light?{type:'light',on:false}:s.clearanceUm!==LIMIT.zMinUm?{type:'z',clearanceUm:LIMIT.zMinUm}:null;
export const heldTerminalOnly=s=>!!s?.hold&&terminalSteps(s)>0&&LIMIT.events-s.revision-1<terminalSteps(s)+2;
export const canObserve=s=>!!s&&!s.hold&&s.light&&!s.opticsParked&&!s.armDown;
export const canRecord=s=>!!s&&!s.hold&&s.aligned&&s.opticsParked&&s.armDown&&!s.light&&s.clearanceUm===LIMIT.zMinUm;
const same=(a,b)=>!!b&&JSON.stringify(a)===JSON.stringify(b);
const reserve=s=>{req(s.revision+terminalSteps(s)+(s.hold?1:2)<=LIMIT.events,'Journal reserved for ordered return and graphics hold.');return freeze(s)};
const verifiedReceipts=new WeakSet();
function recordReceipt(s){
 const revision=s.reportSeq+1;
 const receipt=freeze({schema:'bts.08-04.dry-registration-input.v1',deviceId:DEVICE,sample:SAMPLE,sessionRevision:s.revision+1,revision,parentRevision:revision===1?null:revision-1,
 sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,
 input:{...s.input},aligned:true,defect:true,clearanceUm:s.clearanceUm,materialModified:false,operationQualified:false,physicalBond:false,conductiveEdge:null,measuredElectricalContinuity:false,
 coordinateFrame:'carrier face-down +X right +Y away; input nm and millidegrees, original solver report micrometers and degrees',
 authority:'Exact operator input receipt. Derived original-solver geometry is live runtime numerical evidence, never persisted in this canonical journal.'});
 verifiedReceipts.add(receipt);return receipt;
}
function apply(s,input){
 const a=normalize(input),next={...s,revision:s.revision+1};req(s.revision<LIMIT.events,'Journal exhausted; export and explicit terminal replacement.');
 if(a.type==='lost'){req(!s.hold,'Graphics hold already recorded.');next.hold=true;next.light=false;return reserve(next)}
 if(a.type==='recover'){req(s.hold&&!heldTerminalOnly(s),'Held terminal return required first.');next.hold=false;return terminal(next)?freeze(next):reserve(next)}
 if(s.hold)req(heldTerminalOnly(s)&&same(a,terminalAction(s)),'Graphics hold; recover explicitly or follow ordered terminal return.');
 switch(a.type){
 case 'light':req(s.light!==a.on&&(!a.on||!s.opticsParked&&!s.armDown&&!s.hold),'Optical viewing only in raised/overlay pose.');next.light=a.on;break;
 case 'pose':req(canObserve(s),'Restore raised optical viewing before changing the injected registration.');req(!same(s.input,a.input)||s.aligned,'Input already selected.');next.input=a.input;next.aligned=false;break;
 case 'jog':{req(canObserve(s),'Restore raised optical viewing before jog.');const p=s.aligned?{xNm:0,yNm:0,thetaMdeg:0}:{...s.input};p[a.axis]+=a.step;next.input=normalizedInput(p);next.aligned=false;break}
 case 'z':req(!s.armDown&&!s.opticsParked&&s.clearanceUm!==a.clearanceUm,'Lift arm and restore optics before vertical adjustment.');next.clearanceUm=a.clearanceUm;next.aligned=false;break;
 case 'align':req(canObserve(s)&&!s.aligned&&s.clearanceUm===LIMIT.zMinUm,'Raised optical view, light and nominal dry stage required.');next.aligned=true;break;
 case 'park-optics':req(!s.armDown&&!s.opticsParked&&!s.light,'Raise arm and switch virtual illumination off before parking optics.');next.opticsParked=true;break;
 case 'restore-optics':req(!s.armDown&&s.opticsParked,'Raise same arm before restoring optics.');next.opticsParked=false;break;
 case 'lower-arm':req(!s.armDown&&s.opticsParked&&!s.light&&s.clearanceUm===LIMIT.zMinUm,'Park optics, turn light off and set nominal dry clearance before lowering.');next.armDown=true;break;
 case 'raise-arm':req(s.armDown,'Arm already raised.');next.armDown=false;break;
 case 'record':req(canRecord(s),'Align, park optics and lower same die at dry clearance before recording.');next.report=recordReceipt(s);next.reportSeq=s.reportSeq+1;break;
 default:throw Error('Unknown action.');
 }
 return reserve(next);
}
export const poseFor=(input,defect=true)=>({xUm:input.xNm/1000,yUm:input.yNm/1000,deg:input.thetaMdeg/1000,defect});
export function createModel(solver,reference){
 req(solver?.sample?.dieId===SAMPLE.dieId&&solver.sample.carrierId===SAMPLE.carrierId&&solver.sample.designRevision===SAMPLE.designRevision,'Exact solver sample identity mismatch.');
 req(solver.pads.length===5&&solver.fiducials.length===3&&solver.bumpRadiusUm===35&&solver.padRadiusUm===55&&solver.minOverlap===.5&&reference?.cases?.length===12,'Original reference geometry mismatch.');
 function replay(events){
  req(Array.isArray(events)&&events.length<=LIMIT.events,'Invalid journal length.');const ds=Object.getOwnPropertyDescriptors(events);req(Object.getPrototypeOf(events)===Array.prototype&&Reflect.ownKeys(ds).length===events.length+1&&Array.from({length:events.length},(_,i)=>Object.hasOwn(ds[String(i)]??{},'value')).every(Boolean),'Dense exact data journal required.');
  let snapshot=initial();const out=[];for(const a of events){const n=normalize(a);snapshot=apply(snapshot,n);out.push(freeze(n))}
  return freeze({schema:SCHEMA,deviceId:DEVICE,sourceSHA256:ORIGINAL.geometry.sha256,solverSHA256:ORIGINAL.solver.sha256,referenceSHA256:ORIGINAL.reference.sha256,manifestSHA256:ORIGINAL.manifest.sha256,events:out,snapshot});
 }
 const serialize=events=>JSON.stringify(replay(events));
 function parse(raw){req(typeof raw==='string'&&raw.length<=LIMIT.rawChars,'Invalid journal size.');const v=JSON.parse(raw);exact(v,['schema','deviceId','sourceSHA256','solverSHA256','referenceSHA256','manifestSHA256','events','snapshot']);req(v.schema===SCHEMA&&v.deviceId===DEVICE&&v.sourceSHA256===ORIGINAL.geometry.sha256&&v.solverSHA256===ORIGINAL.solver.sha256&&v.referenceSHA256===ORIGINAL.reference.sha256&&v.manifestSHA256===ORIGINAL.manifest.sha256,'Wrong source or station.');const r=replay(v.events);req(JSON.stringify(r)===raw,'Canonical replay mismatch.');return r}
 function observe(s,{counterfactual=false}={}){req(s&&typeof s.aligned==='boolean','Known state required.');return solver.observation(poseFor(s.input,!counterfactual),s.aligned)}
 function diagnostic(receipt){req(verifiedReceipts.has(receipt)&&receipt.schema==='bts.08-04.dry-registration-input.v1'&&receipt.sample?.dieId===SAMPLE.dieId&&receipt.sample.carrierId===SAMPLE.carrierId&&receipt.solverSHA256===ORIGINAL.solver.sha256&&receipt.referenceSHA256===ORIGINAL.reference.sha256&&receipt.defect===true&&receipt.aligned===true,'Exact dry report input receipt required.');normalizedInput(receipt.input);const live=solver.observation(poseFor(receipt.input),true);req(live.connections.length===5&&live.connections.every(c=>Number.isFinite(c.distanceUm)&&Number.isFinite(c.overlapFraction)),'Original solver numerical diagnostic unavailable.');return freeze({schema:'bts.08-04.live-dry-registration-diagnostic.v1',receipt,live,scope:'Current runtime, full unrounded original solver calculation. Not a canonical restore file, not measured/calibrated or bonded.',physicalBond:false,conductiveEdge:null,measuredElectricalContinuity:false})}
 function reportCSV(receipt){const d=diagnostic(receipt);return solver.csv({sample:solver.sample,revision:receipt.revision,connections:d.live.connections})}
 function session({raw=null,rawKnown=true,authority=()=>false,holdAuthority=authority,write}={}){
  let value=rawKnown?raw:null,record=null,invalid=false,oversize=false,failed=false,repair=null;
  if(rawKnown)try{record=value===null?replay([]):parse(value)}catch{invalid=true;oversize=typeof value==='string'&&value.length>LIMIT.rawChars}
  const view=()=>freeze({raw:value,rawKnown,unknown:!rawKnown,record,snapshot:record?.snapshot??null,invalid,oversize,failed,readOnly:!rawKnown||invalid||failed||!authority()});
  function commit(text,expected=value){const parsed=parse(text);try{req(typeof write==='function','Persistence unavailable.');write(text,expected)}catch(e){failed=true;throw e}value=text;record=parsed;invalid=false;oversize=false;repair=null;return view()}
  function dispatch(a){req(authority()&&rawKnown&&!invalid&&!failed,'Inspection only; no current active writer.');const n=normalize(a);req(n.type!=='lost','Graphics loss is host event.');return commit(serialize([...record.events,n]))}
  function lose(){if(!holdAuthority()||!rawKnown||invalid||failed||record.snapshot.hold||terminal(record.snapshot)&&record.events.length>LIMIT.events-2)return view();try{return commit(serialize([...record.events,{type:'lost'}]))}catch{return view()}}
  function repairToken(){req(authority()&&rawKnown&&invalid&&!oversize&&!failed,'Known invalid repair requires authority.');repair=Object.freeze({raw:value});return repair}
  function replace(text,expected,confirmed,token=null){req(authority()&&rawKnown&&!failed&&confirmed===true&&expected===value,'Explicit fresh replacement required.');if(invalid)req(!oversize&&repair===token&&repair?.raw===value,'Separate invalid raw repair confirmation required.');else req(terminal(record.snapshot),'Return die/optics to terminal pose before replacement.');return commit(text,expected)}
  return Object.freeze({view,dispatch,lose,repairToken,replace,export:()=>value});
 }
 return Object.freeze({apply,replay,serialize,parse,session,observe,diagnostic,reportCSV,permitted:(s,a)=>{try{apply(s,a);return true}catch{return false}}});
}
export {KEY,SCHEMA,LIMIT,SAMPLE};
