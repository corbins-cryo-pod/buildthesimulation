// Exact canonical input/identity journal: the detached geometric witness is not
// a BIO X6 toolpath, fabrication output, measured sample, or biological system.
export const DEVICE="06-02",SCHEMA="bts.bio-x6.inert-witness.v1",KEY_BODY="06-02/detached-abstract-line-tray",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({
 model:"e17666bd00d5b2880ea9c87561cde6fdb7b79a3d0a81d63756d7b85eda9a33c7",
 ruler:"28f2fbaae7f88f9c1423f900409aaa6612d2212612453a398bdc57d473ea6fe5",
 example:"5e9ce9463be1ba9f1b2c884ed736723cd1fc9d00d30f56f7bd3ea1dfd785a5b4",
 xr:"d8bb080b8575625ed82261f96ad418748f3bc3f9193cf31d58b1668900677ef8",
 installed:"653ba91b1c94ee6a09959e2663b42085418a7f516d6b94f1219bda9ed7894266",
 installedDecoded:"09ac8d620135aa0476f46358422cb9ea4f3f25b934b5c34dc0991cafe981df2d"
});
export const FLAGS=Object.freeze({virtualOnly:true,closedCabinet:true,deviceToolpath:false,actualFabrication:false,actualMachineControl:false,actualMaterial:false,biologicalCells:false,bioink:false,processParameters:false,physicalMeasurement:false,calibrated:false,qualifiedProcess:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)};
const own=(v,k)=>v&&Object.hasOwn(v,k),exactKeys=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
const orderOK=x=>x==="AB"||x==="BA";
export const LINE=freeze({
 A:{id:"A",toolToken:"T1",materialToken:"COLOR A",startUm:[-15000,0],endUm:[15000,0],widthUm:2000,heightUm:1000},
 B:{id:"B",toolToken:"T2",materialToken:"COLOR B",startUm:[0,-12000],endUm:[0,12000],widthUm:1500,heightUm:800}
});
// These simple rectangles are deliberately authored inert geometric tokens,
// not real nozzle specifications, path formats or biological print dimensions.
export function geometric(order){
 if(!orderOK(order))fail("Select only the fixed authored order AB or BA");
 let y=0;const rows=[...order].map((id,index)=>{const q=LINE[id],dx=q.endUm[0]-q.startUm[0],dz=q.endUm[1]-q.startUm[1];
  if(dx&&dz)fail("Only exact axial straight geometry supported");
  const lengthUm=Math.abs(dx)+Math.abs(dz),areaUm2=q.widthUm*q.heightUm,volumeUm3=areaUm2*lengthUm;
  if(![lengthUm,areaUm2,volumeUm3].every(Number.isSafeInteger))fail("Unsafe integer geometry");
  const row={...q,index,baseUm:y,topUm:y+q.heightUm,lengthUm,areaUm2,volumeUm3};y=row.topUm;return row
 });
 return freeze({schema:"bts.inert-line-geometry-diagnostic.v1",bodyId:KEY_BODY,authoritative:false,order,rows,crossing:{xUm:0,zUm:0,bottom:rows[0].id,top:rows[1].id,sharedBoundaryYUm:rows[0].topUm},flags:FLAGS});
}
export function terminal(s){return s?.phase==="idle"}
export function active(s){return s?.phase==="running"}
export function recoveryCost(s){return s?.phase==="running"?2:["held","complete","stopped"].includes(s?.phase)?1:0}
function blank(ruler){return freeze({bodyId:KEY_BODY,mark:ruler.station().mark,order:"AB",phase:"idle",revision:0,receipt:null,pending:null})}
function request(s){return freeze({schema:"bts.inert-line-request.v1",source:SOURCE,bodyId:KEY_BODY,order:s.order,parentRevision:s.revision,flags:FLAGS})}
export function makeStation(ruler,example){
 // Exact original finite source is used for the detached signed marks only.
 if(!ruler||typeof ruler.act!=="function"||typeof ruler.read!=="function"||!equal(ruler.read(ruler.station()),example))fail("Original ruler fixture mismatch");
 if(ruler.read(ruler.act(ruler.station(),"read","R")).coordinateMm!==10||example.coordinateMm!==-8||example.intermarkDistanceMm!==18)fail("Original ruler finite values mismatch");
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[],state:blank(ruler)})}
 function reduce(s,type,p){
  let n;
  if(type==="read"){
   if(!terminal(s)||!(p==="L"||p==="R"))fail("Read a fixed signed mark only when the inert exercise is idle");
   n={...s,mark:ruler.act({mark:s.mark},"read",p).mark};
  }else if(type==="order"){
   if(!terminal(s)||!orderOK(p))fail("Change authored order only while idle");
   n={...s,order:p,receipt:null};
  }else{
   if(p!==null)fail("This action does not accept payload");
   switch(type){
    case "reset-mark":
     if(!terminal(s))fail("Idle only");n={...s,mark:ruler.act({mark:s.mark},"reset").mark};break;
    case "start":
     if(!terminal(s))fail("Idle only");n={...s,phase:"running",receipt:null,pending:request(s)};break;
    case "hold":
     if(s.phase!=="running")fail("Only an active geometric preview may hold");n={...s,phase:"held"};break;
    case "resume":
     if(s.phase!=="held")fail("No held preview");n={...s,phase:"running"};break;
    case "complete":
     if(s.phase!=="running"||!s.pending)fail("No active geometric preview");n={...s,phase:"complete",revision:s.revision+1,receipt:s.pending,pending:null};break;
    case "stop":
     if(s.phase!=="running"&&s.phase!=="held")fail("No active or held preview");n={...s,phase:"stopped",receipt:null,pending:null};break;
    case "ack":
     if(!["complete","stopped"].includes(s.phase))fail("No completed or stopped checkpoint");n={...s,phase:"idle"};break;
    case "recover":
     if(s.phase!=="held")fail("No held checkpoint");n={...s,phase:"idle",receipt:null,pending:null};break;
    case "clear":
     if(!terminal(s))fail("Idle only");n={...s,receipt:null};break;
    default:fail("Unknown action");
   }
  }
  return freeze(n)
 }
 function append(e,type,p=null){
  if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");
  const s=reduce(e.state,type,p),seq=e.journal.length+1;
  if(seq+recoveryCost(s)>JOURNAL_MAX)fail("Reserved recovery events; settle the current checkpoint");
  return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[...e.journal,{seq,type,payload:p}],state:s})
 }
 function parse(raw){
  if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");
  let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}
  if(!exactKeys(x,["schema","deviceId","source","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported station record");
  let e=make();for(const row of x.journal){if(!exactKeys(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}
  if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e
 }
 function diagnostic(s){
  const signed=ruler.read({mark:s.mark}),known=s.mark==="L"&&equal(signed,example);
  return freeze({schema:"bts.bio-x6.separate-diagnostics.v1",authoritative:false,sourceRuler:{result:signed,originalExampleMatches:known},preview:geometric(s.order),completed:s.receipt?{request:s.receipt,revision:s.revision,result:geometric(s.receipt.order)}:null,flags:FLAGS})
 }
 return Object.freeze({make,append,parse,diagnostic})
}
