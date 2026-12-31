// Deterministic, ideal DIGITAL logic only. No hardware I/O, analogue levels, power or dose model.
export const SCHEMA="bts.instrument.11-03.virtual.v1";
export const LIMIT=1000;
const MODES=["off","input","output"], FORMS=["square","continuous"], STARTS=["manual","trigger"];
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const exact=(o,keys)=>o && typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join("|")===keys.sort().join("|");
const fail=(s)=>{throw new TypeError(s)};
export const channels=()=>Array.from({length:4},(_,i)=>({id:i+1,mode:"off",form:"square",start:"manual",trigger:null,period:100,width:30,count:4}));
export const initial=()=>({schema:SCHEMA,revision:0,channels:channels(),cables:[],run:null});
export function validateChannel(c,i){
 if(!exact(c,["id","mode","form","start","trigger","period","width","count"])||c.id!==i+1||!MODES.includes(c.mode)||!FORMS.includes(c.form)||!STARTS.includes(c.start)||!int(c.period,2,LIMIT)||!int(c.width,1,c.period-1)||!int(c.count,1,100)||!(c.trigger===null||int(c.trigger,1,4)))fail("Invalid channel definition");
}
function validateProgram(s){
 s.channels.forEach(validateChannel);
 for(const c of s.channels)if(c.mode==="output" && c.start==="trigger"&&(c.trigger===null||c.trigger===c.id||s.channels[c.trigger-1].mode!=="input"))fail("Trigger must be another input channel");
 const used=new Set;
 for(const c of s.cables){
  if(!exact(c,["port","peer"])||!int(c.port,1,4)||!["virtual-trigger","virtual-observer"].includes(c.peer)||used.has(c.port))fail("Invalid or duplicate cable");
  const m=s.channels[c.port-1].mode;
  if((c.peer==="virtual-trigger"&&m!=="input")||(c.peer==="virtual-observer"&&m!=="output"))fail("Cable direction conflicts with channel");
  used.add(c.port);
 }
}
export function validate(s){
 if(!exact(s,["schema","revision","channels","cables","run"])||s.schema!==SCHEMA||!int(s.revision,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.channels)||s.channels.length!==4||!Array.isArray(s.cables)||s.cables.length>4)fail("Invalid session");
 validateProgram(s);
 if(s.run!==null){
  if(!exact(s.run,["source","duration","edges","observed"])||!int(s.run.duration,1,LIMIT))fail("Invalid run");
  let expected=simulate(s,s.run.source,s.run.duration);
  if(JSON.stringify(s.run)!==JSON.stringify(expected))fail("Run is not reproducible");
 }
 return s;
}
export function simulate(s,source,duration){
 if(!exact(source,["kind","port","at"])||!["manual","external"].includes(source.kind)||!int(duration,1,LIMIT)||!int(source.at,0,duration-1))fail("Invalid run window");
 if(source.kind==="manual"&&source.port!==null)fail("Manual source has no port");
 if(source.kind==="external"&&(!int(source.port,1,4)||s.channels[source.port-1].mode!=="input"||!s.cables.some(c=>c.port===source.port&&c.peer==="virtual-trigger")))fail("Virtual trigger cable required");
 const edges=[], add=(t,port,level)=>{if(t<=duration)edges.push({t,port,level})};
 if(source.kind==="external"){add(source.at,source.port,1);add(source.at+1,source.port,0)}
 for(const c of s.channels){
  if(c.mode!=="output"||!((c.start==="manual"&&source.kind==="manual")||(c.start==="trigger"&&source.kind==="external"&&c.trigger===source.port)))continue;
  if(c.form==="continuous"){add(source.at,c.id,1);add(duration,c.id,0);continue}
  for(let n=0;n<c.count;n++){const t=source.at+n*c.period;if(t>=duration)break;add(t,c.id,1);add(Math.min(t+c.width,duration),c.id,0)}
 }
 edges.sort((a,b)=>a.t-b.t||a.port-b.port||a.level-b.level);
 const observed=edges.filter(e=>s.cables.some(c=>c.port===e.port&&c.peer==="virtual-observer"));
 return {source:{kind:source.kind,port:source.port,at:source.at},duration,edges,observed};
}
export function reduce(previous,action){
 validate(previous);
 const s=structuredClone(previous);
 if(!action||typeof action!=="object")fail("Missing action");
 switch(action.type){
 case "program":{
  if(!Array.isArray(action.channels)||action.channels.length!==4)fail("Four channels required");
  s.channels=structuredClone(action.channels);s.run=null;break;
 }
 case "connect":{
  if(!int(action.port,1,4)||s.cables.some(c=>c.port===action.port))fail("Port occupied or invalid");
  s.cables.push({port:action.port,peer:action.peer});s.run=null;break;
 }
 case "disconnect":{
  if(!s.cables.some(c=>c.port===action.port))fail("No cable at port");
  s.cables=s.cables.filter(c=>c.port!==action.port);s.run=null;break;
 }
 case "run":s.run=simulate(s,action.source,action.duration);break;
 case "clear":s.run=null;break;
 default:fail("Unknown action");
 }
 s.revision++;
 return validate(s);
}
export const encode=(s)=>JSON.stringify(validate(s));
export function decode(raw){
 if(typeof raw!=="string"||raw.length>1000000)fail("Size limit exceeded");
 return validate(JSON.parse(raw));
}
export function levelAt(run,port,t){
 let l=0; for(const e of run?.edges??[])if(e.port===port&&e.t<=t)l=e.level;return l;
}
