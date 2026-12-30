// Exact original inert two-net geometry and discrete graph teaching only.
// Original numerical centerline/length remains a separate diagnostic.
export const DEVICE="08-01",SCHEMA="bts.08-01.inert-graph-journal.v1",KEY_BODY="BTS-COUPON-2NET-01",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"9eadc2131e82f1c15427dceade04026cfe8ab2e59f877eed9ce212d651aeb048",solver:"3d8a475da647e7100e2134f00caad086d610daaaf2a41d2234e35865d9e3f10e",archive:"abc54bb5d19ee9b012be57fda2eeae0abfc01af3c54ad8b6ccb4f12a2c5a36cd",interactions:"d21238161e8a6a2ebbf844161bd84d21a9928c50ce0489b5a9c5d53c4af0115e",installed:"6fc1d517fda1c9aecb3dfb2b0e8d010ecfe46c37af177ee8fe759b842c746bb7",installedDecoded:"53f5935bcd0375f195e01e3055b94ba803167e96c543a1343056581cdcc9262b"});
export const FLAGS=Object.freeze({virtualOnly:true,inertCoupon:true,abstractGraph:true,actualEquipmentControl:false,actualElectricalContinuity:false,actualBond:false,actualFabrication:false,actualCalibration:false,physicalContact:false,physicalMeasurement:false,physicalStrength:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const PADS=freeze({D_A:{kind:"die",net:"A"},D_B:{kind:"die",net:"B"},C_A:{kind:"carrier",net:"A"},C_B:{kind:"carrier",net:"B"}});
export const PAIRS=freeze(["D_A","D_B"].flatMap(a=>["C_A","C_B"].map(b=>[a,b])));
const blank=()=>freeze({bodyId:KEY_BODY,selected:"D_A",pending:null,links:[],phase:"idle",revision:1});
export const terminal=s=>s?.phase==="idle"&&s.pending===null;
export function graph(links){const edges=links.map(v=>[v.start,v.end]),components={};for(const id of Object.keys(PADS)){const seen=new Set([id]),todo=[id];while(todo.length){const v=todo.shift();for(const [a,b] of edges){const n=a===v?b:b===v?a:null;if(n&&!seen.has(n)){seen.add(n);todo.push(n)}}}components[id]=[...seen].sort()}return freeze({edges,components,crossNetLinks:links.filter(v=>PADS[v.start].net!==PADS[v.end].net).map(v=>v.id)})}
export function makeStation(source,archive){
 if(typeof source?.initial!=="function"||typeof source?.act!=="function"||typeof source?.assembly!=="function"||!equal(source.FRAME_MM,[72,89,135])||!equal(Object.keys(source.pads),Object.keys(PADS))||!Object.keys(PADS).every(k=>source.pads[k].kind===PADS[k].kind&&source.pads[k].net===PADS[k].net&&source.interactions[k]?.action==="select"&&source.interactions[k]?.padId===k)||source.interactions.Manipulator_ball?.action!=="place")fail("Pinned original source contract mismatch");
 const initial=source.initial();
 if(initial.sampleId!==KEY_BODY||initial.revision!==1||initial.selected!=="D_A"||initial.pending!==null||initial.wires.length!==0||archive?.schema!=="bts.bond-assembly.v1"||archive.instrumentId!==DEVICE||archive.sampleId!==KEY_BODY||archive.revision!==2||archive.wires?.length!==1||archive.wires[0].ball.padId!=="D_A"||archive.wires[0].stitch.padId!=="C_A")fail("Pinned original inert coupon fixture mismatch");
 const select=(s,p)=>source.act(s,"select",p),place=s=>source.act(s,"place"),simPair=(s,a,b)=>place(select(place(select(s,a)),b));
 function assertGraph(s,a){const g=graph(s.links);if(a.sampleId!==KEY_BODY||a.revision!==s.revision||!equal(g.edges,a.graph.edges)||!equal(g.components,a.graph.components)||!equal(g.crossNetLinks,a.shorts))fail("Original source discrete graph disagrees")}
 const baseline=source.assembly(simPair(initial,"D_A","C_A"));assertGraph({...blank(),revision:2,links:[{id:"WIRE-1",start:"D_A",end:"C_A"}]},baseline);
 // The immutable source archive's graph is fixed. Its derived floating
 // values may vary by runtime; do not make them journal authority.
 assertGraph({...blank(),revision:2,links:[{id:"WIRE-1",start:"D_A",end:"C_A"}]},archive);
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[],state:blank()})}
 function reduce(s,type,p){
  if(!s||!own(PADS,s.selected)||s.bodyId!==KEY_BODY||!["idle","pending"].includes(s.phase))fail("Invalid inert graph state");
  if(type==="select"){if(!own(PADS,p))fail("Unknown exact source pad");if(p===s.selected)fail("Already selected");return freeze({...s,selected:p})}
  if(p!==null)fail("Unexpected action value");
  if(type==="cancel"){if(!s.pending)fail("No pending endpoint");return freeze({...s,pending:null,phase:"idle"})}
  if(type!=="record")fail("Unknown abstract graph action");
  const q=s.selected,part=PADS[q];if(part.kind!==(s.pending?"carrier":"die"))fail(s.pending?"Select a carrier endpoint":"Select a die endpoint");
  if(s.links.some(v=>v.start===q||v.end===q))fail("This virtual pad already belongs to a link");
  if(!s.pending)return freeze({...s,pending:q,phase:"pending",selected:"C_"+part.net});
  const link={id:"WIRE-"+(s.links.length+1),start:s.pending,end:q};
  return freeze({...s,phase:"idle",pending:null,links:[...s.links,link],revision:s.revision+1,selected:part.net==="A"?"D_B":"D_A"})
 }
 function append(e,type,p=null){
  if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");
  const s=reduce(e.state,type,p);if(!terminal(s)&&e.journal.length+1>=JOURNAL_MAX)fail("Reserve the final event for pending endpoint recovery");
  return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:s})
 }
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","flags","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!equal(x.flags,FLAGS)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported station record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function diagnostic(s){
  let a=source.initial();for(const w of s.links)a=simPair(a,w.start,w.end);if(s.pending)a=place(select(a,s.pending));a=select(a,s.selected);
  const result=source.assembly(a);assertGraph(s,result);return freeze({schema:"bts.08-01.inert-link-numerical-diagnostic.v1",authoritative:false,source:SOURCE,bodyId:KEY_BODY,revision:s.revision,graph:graph(s.links),pending:s.pending,selected:s.selected,originalNumerical:result,flags:FLAGS})
 }
 function paths(){return freeze(PAIRS.map(([a,b])=>({start:a,end:b,wire:source.assembly(simPair(source.initial(),a,b)).wires[0]})))}
 function eligible(s,type,p=null,count=0){try{append({schema:SCHEMA,journal:Array.from({length:count},()=>null),state:s},type,p);return true}catch{return false}}
 return Object.freeze({make,append,parse,diagnostic,graph,paths,eligible});
}
