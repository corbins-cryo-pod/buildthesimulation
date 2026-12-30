// Inert two-plane etched teaching marker only. Deterministic finite integer
// replay is independent of floating-point visibility or actual optical data.
export const DEVICE="10-05",SCHEMA="bts.10-05.inert-optical-chart-journal.v1",KEY_BODY="BTS-ETCH-2PLANE-01",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"2eb2f74fe73b93b74d9a5bf1519e657d6ccd714ffe950e4ddf33f63c4af81a01",solver:"a885240e0ca7c558a7a98e6df7218756342c4eb7baee77458fb1971a8e582b77",archive:"071547eb3dd20aef3c17d89ddd1e482a7a6fe6b6559952ba62fa991d1aa807cc",interactions:"1d48770a900a3fb9d2c69051d36ade063243363c9c78d5de8bcabed36c39a6cf",plan:"ff3ad5914138d99290d4e55a05a28c23434a414c250435134c810141db4eed62",installed:"072f0341fdc0ad20b5cdeffe2dda29493e209998c73f918131e8346fe0d2a5df",installedDecoded:"ca43a2d62bb9a636c5c72e5ccd42be3e6fc1b9ad4ab79a1abeb8bf71ef6949d9"});
export const FLAGS=Object.freeze({virtualOnly:true,inertSyntheticOpticalChart:true,documentaryGeometryOnly:true,authoredNominalCoordinate:true,biological:false,physicalProcess:false,physicalControl:false,physicalMeasurement:false,calibration:false,actualMaterial:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const GRID=freeze({width:81,height:61,center:[40,30],nominalUnitPerPixel:5,focusStep:10,focusRange:[-20,100],offsetRange:[-100,100]});
export const MARKERS=freeze([{id:"ETCH-A",x:-40,y:15,z:0,kind:"plus"},{id:"ETCH-B",x:45,y:-20,z:80,kind:"diamond"}]);
// Exact original rounded 175*visibility, evaluated over the finite supplied
// axis differences 0,10,...,100; no floating-point solver output is durable.
export const BRIGHTNESS=freeze([175,154,106,57,24,8,2,0,0,0,0]);
const validFocus=v=>Number.isSafeInteger(v)&&v>=-20&&v<=100&&v%10===0,validOffset=v=>Number.isSafeInteger(v)&&v>=-100&&v<=100&&v%5===0;
const initial=()=>freeze({bodyId:KEY_BODY,phase:"idle",revision:0,focus:0,x:0,y:0,selected:null});
export const terminal=s=>s?.phase==="idle";
export function projection(s){
 if(!validFocus(s?.focus)||!validOffset(s.x)||!validOffset(s.y))fail("Unsupported supplied chart coordinates");
 return freeze(MARKERS.map(p=>{const u=40+(p.x-s.x)/5,v=30+(p.y-s.y)/5,inside=u>=0&&u<81&&v>=0&&v<61,delta=Math.abs(s.focus-p.z);return {id:p.id,kind:p.kind,u,v,inside,selectable:inside&&delta<=20,brightness:BRIGHTNESS[delta/10]}}));
}
const valid=s=>exact(s,["bodyId","phase","revision","focus","x","y","selected"])&&s.bodyId===KEY_BODY&&terminal(s)&&Number.isSafeInteger(s.revision)&&s.revision>=0&&validFocus(s.focus)&&validOffset(s.x)&&validOffset(s.y)&&(s.selected===null||projection(s).some(v=>v.id===s.selected&&v.selectable));
export function raster(s){
 const marks=projection(s),out=new Uint8Array(81*61);
 for(let y=0;y<61;y++)for(let x=0;x<81;x++){let value=32+(17*x+31*y)%13;for(const m of marks){const dx=Math.abs(x-m.u),dy=Math.abs(y-m.v),on=m.kind==="plus"?(dx<=1&&dy<=5)||(dy<=1&&dx<=5):dx+dy===5;if(on)value+=m.brightness}out[y*81+x]=Math.min(255,value)}
 return out;
}
export function evaluate(s){
 if(!valid(s))fail("Invalid saved chart state");
 const p=projection(s),selected=s.selected===null?null:p.find(v=>v.id===s.selected);let result=null;
 if(selected)result={id:selected.id,pixel:[selected.u,selected.v],nominalX:s.x+(selected.u-40)*5,nominalY:s.y+(selected.v-30)*5,nominalPlane:s.focus};
 return freeze({schema:"bts.10-05.inert-optical-chart-report.v1",authoritative:false,bodyId:KEY_BODY,revision:s.revision,inputs:{focus:s.focus,x:s.x,y:s.y},raster:{width:81,height:61,nominalUnitPerPixel:5,source:"fixed original authored integer brightness formula; not real image or calibration"},markers:p,selected:result,reason:selected?null:p.some(v=>v.selectable)?"no-selected-marker":"no-visible-selectable-marker",flags:FLAGS});
}
export function makeStation(){
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[],state:initial()})}
 function reduce(s,type,p){if(!valid(s))fail("Invalid saved chart state");let next={...s,revision:s.revision+1,selected:null};
  if(type==="cycle"&&p===null)next.focus=s.focus===0?80:0;
  else if(type==="home"&&p===null){next.x=0;next.y=0}
  else if(type==="focus"&&typeof p==="string"&&String(Number(p))===p&&validFocus(Number(p)))next.focus=Number(p);
  else if(type==="focus-step"&&["-10","10"].includes(p)&&validFocus(s.focus+Number(p)))next.focus=s.focus+Number(p);
  else if(type==="pan-x"&&["-5","5"].includes(p)&&validOffset(s.x+Number(p)))next.x=s.x+Number(p);
  else if(type==="pan-y"&&["-5","5"].includes(p)&&validOffset(s.y+Number(p)))next.y=s.y+Number(p);
  else if(type==="pick"&&(p===null||MARKERS.some(v=>v.id===p))){const q=projection(s).find(v=>v.selectable&&(p===null||v.id===p));if(!q)fail("No selectable inert marker in this authored view");next.selected=q.id}
  else fail("Unsupported chart input or limit");
  if(type!=="pick"&&next.focus===s.focus&&next.x===s.x&&next.y===s.y&&s.selected===null)fail("Chart already at this input");
  if(!valid(next))fail("Invalid updated chart input");return freeze(next);
 }
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:reduce(e.state,type,p)})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","flags","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!equal(x.flags,FLAGS)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported inert chart record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function eligible(s,type,p=null,count=0){try{append({schema:SCHEMA,journal:Array.from({length:count},()=>null),state:s},type,p);return true}catch{return false}}
 return Object.freeze({make,append,parse,diagnostic:evaluate,eligible});
}
