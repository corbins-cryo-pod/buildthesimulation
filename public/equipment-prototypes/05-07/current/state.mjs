// One fixed source coupon. All adjustments and reports are dry authored models.
import {isolatedTipPair,tipMotionClear} from "./physical-detail.mjs";
export const STATION="05-07",SCHEMA="bts.summit11000b.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 "model": "eced04ac3088e5e1a313fbab95ec1fcdc3488e687b91e2e4ba32f754480c8809",
 "solver": "c893891a43ee63e02112381e311edd0f7132ccf37ce898d98bba8a8436352fdd",
 "manifest": "c4debd2d136336fbda72b6a382401522bef33a6206a5aa1e1754571cf2b0cd08",
 "coupon": "2cdf21d777b8fb9f4453fe76ba11ad693f87451a459ba9bbf63d4480209a4b00",
 "acceptance": "4486ef5f31d1eaf1cf922a782f8c4819443be0e9facdd51d05edf42b822bbb00",
 "contract": "109d9df909a4b38d6bacac521ce6a87eb251ec2283bb5cf56987ac28beca07d3",
 "contact": "500c812798e20d1f6a2a905f25cd34871e8f3a611c0d85982838cd7a178cc7d0",
 "csv": "d79d295f2510910cc87c900acf633480c2d33839f2836f2881b3edf93d2b4391",
 "open": "8093bb2a2836859c922c5a8f1e3b8cd170765361ccb314b6a0ad81fcbed5a158",
 "setup": "abe719093f67c8766900b8c7e9bbf820a23fedaf50f513a464ce84297ba4e921",
 "waveform": "afb7e28525591811152b7bb55bd22b3a516ec7d495a7079d37beab6a81fb417d",
 "verification": "11fad729c18e88d611dc43784778bb3d25b3ae1a02677f7b14113fa6d3e285d6",
 "installed": "5f677aa1a239eaeb8f6dd3fba51209b0aa6243c018d466efe91fa930de98d35b",
 "decoded": "934800a0ee03710576d158d5a974e3b838e7e0b107c772d25d856cd24c659cef"
});
export const FLAGS=Object.freeze({authoredAnalyticalModel:true,syntheticReportRevisionChanged:true,physicalMaterialRevisionChanged:false,measuredCurrent:false,measuredVoltage:false,measuredResistance:false,actualElectricalContact:false,actualCurrent:false,hardwareControl:false,processQualified:false,physicalCollisionQualified:false,calibrated:false,actualWireConnection:false,thermalOrRFQualified:false});
const clone=x=>JSON.parse(JSON.stringify(x));
function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
const req=(yes,msg)=>{if(!yes)throw Error(msg)};
const keys=(x,names)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===names.length&&names.every(n=>Object.hasOwn(x,n));
const finite=Number.isFinite;
export const parked=s=>s.mechanical.stage.xM===0&&s.mechanical.stage.yM===0&&s.mechanical.stage.thetaRad===0;
export const blank=s=>s.mechanical.tips.every(t=>t.gapM>5e-8);
export function terminal(s){return s.custody==="tray"&&!s.mechanical.drawerOpen&&!s.mechanical.shieldOpen&&!s.mechanical.connected&&parked(s)&&blank(s)&&!s.held}
export function recoveryPlan(s){
 const a=[],q=s.mechanical;
 if(s.held)a.push(["release",null]);
 for(let i=0;i<2;i++)if(q.tips[i].gapM<=5e-8)a.push(["land",i]);
 if(!parked(s))a.push(["park",null]);
 if(q.connected)a.push(["connect",null]);
 if(s.custody==="chuck"){
  if(!q.shieldOpen)a.push(["shield",null]);
  if(!q.drawerOpen)a.push(["drawer",null]);
  a.push(["return",null],["drawer",null],["shield",null]);
 }else{
  if(q.drawerOpen)a.push(["drawer",null]);
  if(q.shieldOpen)a.push(["shield",null]);
 }
 return a;
}
export const recoveryCost=s=>recoveryPlan(s).length;
const noPayload=p=>req(p===null,"Unexpected event payload");
const idx=p=>{req(p===0||p===1,"Choose HI or LO");return p};
export function makeStation(M,fixture,setup,contactExample,openExample,sourceWave){
 req(JSON.stringify(fixture)===JSON.stringify(M.fixture()),"Exact fixed coupon fixture differs from maintained source");
 const specimen=freeze(clone(fixture)),up=freeze(clone(setup));
 M.validateCoupon(specimen);M.configureSMU(up,specimen);
 function initial(){
  const q=M.state();q.coupon=null;q.connected=false;
  return {specimen:clone(specimen),physicalMaterialRevision:0,custody:"tray",held:false,mechanical:q,sourceMode:0,report:null,flags:{...FLAGS,syntheticReportRevisionChanged:false}};
 }
 function perform(s,type,p){
  const q=s.mechanical;
  if(s.held&&type!=="release")throw Error("Dry display is held; release first");
  if(type==="hold"||type==="release"){noPayload(p);req(s.held===(type==="release"),"Already held or released");s.held=type==="hold";return}
  if(type==="shield"){noPayload(p);req(blank(s)&&parked(s),"Raise both probes and park before opening or closing the shield");M.act(q,"shield");return}
  if(type==="drawer"){noPayload(p);req(parked(s),"Park stage before moving the rollout drawer");M.act(q,"drawer");return}
  if(type==="load"||type==="return"){
   noPayload(p);req(type==="load"?s.custody==="tray":s.custody==="chuck","Coupon already in requested location");
   req(q.shieldOpen&&q.drawerOpen&&parked(s)&&blank(s),"Open shield, extend drawer, park and raise both probes");
   M.act(q,"load",type==="load"?clone(specimen):null);s.custody=type==="load"?"chuck":"tray";s.sourceMode=0;return;
  }
  if(type==="stage"||type==="park"){
   if(type==="park")noPayload(p);
   else req(keys(p,["xM","yM","thetaRad"])&&Object.values(p).every(finite),"Invalid stage vector");
   req(s.custody==="chuck"&&!q.drawerOpen,"Load the coupon and insert drawer");
   M.act(q,"stage",type==="park"?{xM:0,yM:0,thetaRad:0}:p);return
  }
  if(type==="tip"||type==="land"||type==="aim"||type==="miss"){
   req(s.custody==="chuck"&&!q.drawerOpen,"Load coupon and insert drawer");
   const i=idx(type==="tip"?p?.index:p),t=q.tips[i];let v;
   if(type==="tip"){req(keys(p,["index","xM","yM","gapM"])&&[p.xM,p.yM,p.gapM].every(finite),"Invalid probe pose");v=p}
   else if(type==="land")v={index:i,xM:t.xM,yM:t.yM,gapM:t.gapM>M.METRIC.contactGapM?0:M.METRIC.raisedTipM};
   else{
    req(t.gapM>M.METRIC.contactGapM,"Raise this probe before lateral alignment");
    const pad=specimen.pads[i],x=M.toWorld({xM:pad.xM+(type==="miss"?.000055:0),yM:pad.yM},q.stage);
    v={index:i,...x,gapM:t.gapM};
   }
   const before=q.tips.map(x=>({...x}));M.act(q,"tip",v);req(tipMotionClear(before,q.tips),"Dry model forbids overlapping the two swept probe-tip/arm envelopes");return
  }
  if(type==="connect"){noPayload(p);M.act(q,"connect");return}
  if(type==="source"){
   req([0,1,2].includes(p),"Choose an authored source plan");
   if(p===2){req(s.custody==="chuck","Load the exact source coupon for the typed 09-03 request");M.act(q,"smu",clone(up))}
   else{const w=M.baseSweep();if(p===1)w.currentLimitA=.0005;M.act(q,"sweep",w)}
   s.sourceMode=p;return
  }
  if(type==="contactOhm"){req(finite(p)&&p>=0&&p<=100,"Contact parameter must be finite, 0–100 Ω per tip");M.act(q,"contactOhm",p);return}
  if(type==="run"){
   noPayload(p);req(!s.report,"One analytical report per session; return coupon and explicitly start a new witness");
   req(s.custody==="chuck","No source coupon loaded");M.act(q,"run");s.report=clone(q.result);s.flags={...FLAGS};q.result=null;return
  }
  throw Error("Unsupported dry station action");
 }
 function check(s){
  req(JSON.stringify(s.specimen)===JSON.stringify(specimen)&&s.physicalMaterialRevision===0,"Physical coupon identity/revision changed");
  req(s.custody==="tray"?s.mechanical.coupon===null:JSON.stringify(s.mechanical.coupon)===JSON.stringify(specimen),"Custody or specimen mismatch");
  req(!s.mechanical.result,"Unexpected duplicate mutable solver result");
  req(isolatedTipPair(s.mechanical.tips),"Dry two-tip envelope separation invalid");
  if(s.mechanical.drawerOpen)req(s.mechanical.shieldOpen&&parked(s)&&blank(s),"Invalid drawer posture");
  req(JSON.stringify(s.flags)===JSON.stringify({...FLAGS,syntheticReportRevisionChanged:!!s.report}),"Invalid scientific boundary flags");
  if(s.report)req(s.report.sampleId===specimen.sampleId&&s.report.parentRevision===0&&s.report.revision===1,"Report revision differs");
 }
 function make(){const s=initial();check(s);return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[],state:s})}
 function append(e,type,p=null){
  req(e.journal.length<JOURNAL_MAX,"Journal limit; preserve terminal export");
  req(typeof type==="string","Invalid action");const s=clone(e.state);perform(s,type,clone(p));check(s);
  const j=[...e.journal,{seq:e.journal.length+1,type,payload:clone(p)}];
  req(j.length+recoveryCost(s)<=JOURNAL_MAX,"Event refused: ordered terminal recovery reserve");
  return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:j,state:s});
 }
 function parse(raw){
  req(typeof raw==="string"&&raw.length<=12000000,"Invalid journal text length");
  const d=JSON.parse(raw);req(keys(d,["schema","station","source","journal","state"])&&d.schema===SCHEMA&&d.station===STATION&&JSON.stringify(d.source)===JSON.stringify(SOURCE)&&Array.isArray(d.journal)&&d.journal.length<=JOURNAL_MAX,"Wrong source-bound journal identity");
  let e=make();for(const x of d.journal){req(keys(x,["seq","type","payload"])&&x.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,x.type,x.payload)}
  req(JSON.stringify(d)===JSON.stringify(e),"Journal replay does not match supplied state");
  return e
 }
 return Object.freeze({make,append,parse,sourceFixture:specimen,sourceSetup:up,contactExample:freeze(clone(contactExample)),openExample:freeze(clone(openExample)),sourceWave:freeze(clone(sourceWave))});
}
