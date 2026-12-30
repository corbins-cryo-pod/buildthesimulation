// Exact original dry footprint solver plus a separate fixed complementary-solid geometry lesson.
// No material, chemistry, actual equipment, fabrication, bonding, flow or process.
export const DEVICE="06-10",SCHEMA="bts.06-10.abstract-geometry-journal.v1",KEY_BODY="06-10/complementary-geometry-board",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"87715bae30dec47144575121574d0a0fda57abba3d7695bf6e2e77765db9dea4",panel:"2512a3bc721cb31bb9fa14a6e9afd7906d61f7fb4597c7cd320d96a85bed2b85",example:"e42371994acae2ea04428e235f7d1b9c8c8355ae6d77a250d74cc97d138ed384",vr:"a08b242f5dcad0e7ca126b5e2c1f2b0f2b0f316c701ab60489a9c093dd99b2ed",installed:"f1171b6f1baa52a05f74acd7b25fc9a934230d3c3aabbf27835be1fdcb9a2816",installedDecoded:"467a8f9a86c9fbf91ab3be668ef58c1e703186095b3077d1bc02b8e27f044d16"});
export const FLAGS=Object.freeze({virtualOnly:true,emptyDocumentaryFurniture:true,abstractComplementaryGeometry:true,actualEquipmentControl:false,actualProcess:false,actualCasting:false,actualBonding:false,actualMaterial:false,actualFluid:false,physicalMeasurement:false,biologicalSample:false,chemicalProcess:false,calibrated:false,qualifiedProcess:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const POSES=Object.freeze(["aligned","diagonal","right"]);
export const CASES=freeze({aligned:{title:"Coincident outlines",dx:0},partial:{title:"Partial overlap",dx:6},touch:{title:"Boundary touch",dx:12},disjoint:{title:"Disjoint outlines",dx:18}});
export const SHAPE=freeze({outer:[120,80,20],relief:[100,28,8],portSide:12,portCenters:[-35,35],scaleMPerUnit:.003});
export const terminal=s=>s?.phase==="idle";
export function geometry(caseId){
 if(!own(CASES,caseId))fail("Fixed abstract geometry cases only");const c=CASES[caseId],side=SHAPE.portSide,[length,width,depth]=SHAPE.relief,volume=length*width*depth;
 // Exact axis-aligned rectangle intersection; boundary touch has zero area,
 // so it is not an edge. This is a graph of overlap, never a flow prediction.
 const ports=SHAPE.portCenters.map((x,i)=>{const lo=x-side/2,hi=x+side/2,elo=lo+c.dx,ehi=hi+c.dx,left=Math.max(lo,elo),right=Math.min(hi,ehi),w=Math.max(0,right-left),area=w*side;return {id:["A","B"][i],baseBounds:[lo,-side/2,hi,side/2],overlayBounds:[elo,-side/2,ehi,side/2],overlapWidth:w,overlapArea:area,connected:area>0}});
 const nodes=["A","B","A*","B*"],edges=ports.filter(p=>p.connected).map(p=>[p.id,p.id+"*"]);
 return freeze({schema:"bts.06-10.abstract-complementary-geometry.v1",bodyId:KEY_BODY,authoritative:false,caseId,title:c.title,units:"fictional diagram units",offsetX:c.dx,master:{length,width,height:depth,volume},negative:{length,width,depth,volume},equalIdealDimensions:true,ports,graph:{nodes,edges,bothOverlaps:edges.length===2},flags:FLAGS,assumptions:"Perfect rectangular complement and two independent positive-area square intersections; no real process, seal, fluid, physical connection or measurement."})
}
function blank(footprint){return freeze({bodyId:KEY_BODY,footprint,caseId:"aligned",phase:"idle",revision:0,receipt:null})}
function request(s){return freeze({schema:"bts.06-10.abstract-geometry-request.v1",source:SOURCE,bodyId:KEY_BODY,caseId:s.caseId,parentRevision:s.revision,flags:FLAGS})}
export function makeStation(panel,example){
 if(typeof panel?.initial!=="function"||typeof panel?.reduce!=="function"||typeof panel?.report!=="function"||panel.picks?.Offline_footprint_token?.action!=="next")fail("Exact original detached footprint interface unavailable");
 const init=panel.initial(),first=panel.reduce(init,"next"),a=panel.report(init),b=panel.report(first),c=panel.report(panel.reduce(first,"next"));
 // The original atan2 degree field is runtime-dependent and never canonical.
 // Original integer geometry and source schema must nevertheless match exactly.
 if(!exact(init,["pose","revision"])||init.pose!=="aligned"||init.revision!==0||a.schema!=="bts.06-10.offline-footprint.v1"||!equal(a.bounds,[120,50])||!equal(a.totalMargin,[8,60])||!a.fits||b.pose!=="diagonal"||!equal(b.bounds,[126,112])||!equal(b.totalMargin,[2,-2])||b.fits||!equal(c.bounds,[50,120])||!equal(c.totalMargin,[78,-10])||c.fits||example.schema!==b.schema||example.revision!==1||example.pose!=="diagonal"||!equal(example.bounds,b.bounds)||!equal(example.totalMargin,b.totalMargin)||example.deviceConnection!==false)fail("Original fixed footprint witness mismatch");
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[],state:blank(init)})}
 function reduce(s,type,p){if(!terminal(s))fail("Invalid teaching state");
  if(type==="next"||type==="pose"){if(type==="next"?p!==null:!POSES.includes(p))fail("Invalid source footprint action");const q=panel.reduce(s.footprint,type,p);if(!exact(q,["pose","revision"])||!POSES.includes(q.pose)||!Number.isSafeInteger(q.revision)||q.revision<0||q.revision>JOURNAL_MAX)fail("Unexpected original footprint state");return freeze({...s,footprint:q})}
  if(type==="case"){if(!own(CASES,p))fail("Fixed abstract geometry case only");return freeze({...s,caseId:p,receipt:null})}
  if(p!==null)fail("Unexpected action payload");
  if(type==="evaluate")return freeze({...s,revision:s.revision+1,receipt:request(s)});
  if(type==="clear")return freeze({...s,receipt:null});
  fail("Unknown station action");
 }
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:reduce(e.state,type,p)})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported station record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function diagnostic(s){const result=panel.report(s.footprint);return freeze({schema:"bts.06-10.separate-diagnostics.v1",authoritative:false,sourcePanel:{result,originalExampleMatches:equal(result,example)},selected:geometry(s.caseId),evaluated:s.receipt?{request:s.receipt,revision:s.revision,result:geometry(s.receipt.caseId)}:null,flags:FLAGS})}
 return Object.freeze({make,append,parse,diagnostic});
}
