// Coordinate witness in the exact historical donor's process_bay local metres.
// One 150 mm circular body. The path is authored, not OEM kinematics or proof
// of safe mechanical clearance; dry only. The inferred three lift contacts
// represent a hand-off abstraction, not verified Delta12AQ components.
const v=(x,y,z)=>[x,y,z], mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const clamp=x=>Math.min(1,Math.max(0,x));
export const FRONT=.233, DIAMETER=.15, FORK_OFFSET=.058, PIN_TRAVEL=.015;
export const PINS=Object.freeze([[-.055,-.015],[.055,-.015],[0,.055]].map(Object.freeze));
export const STAGE_DURATIONS=Object.freeze({"transfer-in":5200,"dry-inspect":1200,predict:1500,rinse:800,dry:800,"transfer-out":5200,recover:5200});
export function seats(thicknessUm){
 const h=thicknessUm/2e6;return {input:v(-.248,.06+h,.042),chuck:v(0,.0647+h,.045),output:v(.248,.06+h,.042),lift:v(0,.0797+h,.045),half:h};
}
function forkUnder(w,h){return v(w[0],w[1]-h-.0035,w[2]-FORK_OFFSET)}
const park=v(0,.0762,.175);
const pose=(wafer,fork,pin=0)=>({wafer,fork,pin});
const move=(p,x=p[0],y=p[1],z=p[2])=>v(x,y,z);
function toStage(s,which){
 const a=s[which], raised=move(a,a[0],a[1]+.003), front=move(raised,raised[0],raised[1],FRONT), high=move(front,front[0],s.lift[1]), across=move(high,0), lift=s.lift;
 // Park and approach front; insert below lowest slot, lift lightly, withdraw
 // through the open front end of cassette, then move across front corridor.
 return [
  pose(a,park),pose(a,v(a[0],.0762,.175)),pose(a,v(a[0],a[1]-s.half-.0035,.175)),
  pose(a,forkUnder(a,s.half)),pose(raised,forkUnder(raised,s.half)),pose(front,forkUnder(front,s.half)),
  pose(high,forkUnder(high,s.half),1),pose(across,forkUnder(across,s.half),1),pose(lift,forkUnder(lift,s.half),1),
  pose(lift,v(0,.0762,.175),1),pose(s.chuck,park,0)
 ];
}
function fromStage(s,which){
 const path=toStage(s,which).slice().reverse(); // exact reverse, including lift contact hand-off
 return path;
}
function interpolate(path,f){
 const q=clamp(f)*(path.length-1),i=Math.min(path.length-2,Math.floor(q)),a=path[i],b=path[i+1],t=q-i;
 const m=t*t*(3-2*t);return pose(mix(a.wafer,b.wafer,m),mix(a.fork,b.fork,m),a.pin+(b.pin-a.pin)*m);
}
export function stagePose(s,f=0){
 const q=seats(s.source.sample.thicknessUm), phase=s.phase;
 if(phase==="transfer-in")return {...interpolate(toStage(q,"input"),f),spin:0,dispense:-.55};
 if(phase==="transfer-out")return {...interpolate(fromStage(q,"output"),f),spin:0,dispense:-.55};
 if(phase==="recover"&&s.custody==="chuck")return {...interpolate(fromStage(q,"input"),f),spin:0,dispense:-.55};
 if(phase==="recover"&&s.custody==="input")return {...pose(q.input,park),spin:0,dispense:-.55};
 const w=q[s.custody]??null;
 // Numerical witness only: these are animation angles, not RPM, temperature
 // or dispensing commands. Rinse/dry do not alter the numerical result.
 const moving=["predict","rinse","dry","dry-inspect"].includes(phase);
 const angle=moving?clamp(f)*Math.PI*4:0;
 return {...pose(w,park),spin:angle,dispense:phase==="predict"||phase==="rinse"?-.55+.26*Math.sin(Math.PI*clamp(f)):-.55};
}
export function envelopeChecks(){
 // Known donor projection only, not a comprehensive swept collision test.
 // Cassette front edge .042+.090=.132; closed glazing inner face .3105.
 // Wafer/fork fronts remain inside the known glazing plane in transfer lane.
 return Object.freeze({cassetteFront:.132,glazingInner:.3105,waferRear:FRONT-.075,waferFront:FRONT+.075,forkRear:FRONT-FORK_OFFSET-.0415,waferToDoor:.3105-(FRONT+.075),forkToCassette:FRONT-FORK_OFFSET-.0415-.132,chuckLift:.0797-.0647});
}
// Operator ingress / egress when the bay is already open. These visual
// transactions follow a single durable load, unload or dock event; a lost
// frame/context re-settles that exact event, not a fabricated new receipt.
export const HANDLING_DURATIONS=Object.freeze({load:1900,unload:1900,dockInput:1500,dockOutput:1500});
export function handlingPose(s,kind,before,f){
 const t=clamp(f),e=t*t*(3-2*t),base=stagePose(s,0);
 if(kind==="load"||kind==="unload"){
  const which=kind==="load"?"input":before.custody;
  const seat=seats(s.source.sample.thicknessUm)[which];
  if(!seat)throw Error("No known cassette seat for handling motion");
  const lifted=move(seat,seat[0],seat[1]+.003),outside=move(lifted,lifted[0],lifted[1],.445);
  const q=kind==="load"?t:1-t;
  base.wafer=q<.8?mix(outside,lifted,q/.8):mix(lifted,seat,(q-.8)/.2);
  if(kind==="unload"&&t===1)base.wafer=null;
  return {...base,handling:kind};
 }
 if(kind==="dockInput"||kind==="dockOutput"){
  const dock=kind==="dockInput"?"inDock":"outDock";
  return {...base,handling:kind,cassette:dock,offsetZ:(s[dock]?1-e:e)*.408,showCassette:t<1||s[dock]};
 }
 throw Error("Unknown handling witness");
}
