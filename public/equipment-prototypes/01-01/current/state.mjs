// Strict wrapper over the exact original authored restricted layout evaluator.
export const SCHEMA="bts.mask-console.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({model:"d7dc0d8ee8fa535edc1facca633abd9407acd06a7b210fa162910466720b240a",solver:"b1a2ef94e0edab44db5dad025476568d529e7ad73bc03bffec89a3817a866f7f",intact:"66b528c6c00e069b02e466ef9400435503d3c0df0f0e74151ad8c679364eb7bf",open:"f867507b98379e85e16bafdfedc6767163f404dab5db33e1065126bd793e02e4",archive:"8421cc90e390c7e3fde28187617cd2aac924da1c2c82698f9477940a5157cc9e",external:"163da755f6028363eb1a92539b6ca8547b916aef4625b2a1afb7ce83c7aba359",binding:"2e660143c16bfb07ccb2f77a68eee161d7f00ce487e96d94ea80f2c2f9918ebf",historical:"5302e5f362ccf4919bdb46434cf5ae5963aff1d152da497f78a6d16c181fd79a",historicalDecoded:"84ee149a56c6bd4e65159425c5c01154ab1bdcf6263ad81cef64d5287aa0e1d5"});
export const FLAGS=Object.freeze({authoredDryTeaching:true,manufactured:false,vendorSoftware:false,fullCAD:false,fullDRC:false,foundryQualified:false,physicalMask:false,physicalConnectivity:false,multilayer:false,crossStation:false});
export const LAYERS=Object.freeze(["pads","traces","outline"]),PADS=Object.freeze(["P1","P2"]),JOURNAL_MAX_BYTES=300000;
export const terminal=s=>!!s;
const req=(v,m)=>{if(!v)throw Error(m)},exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};
const name=x=>typeof x==="string"&&/^[A-Z][A-Z0-9_]{0,23}$/.test(x),integer=x=>Number.isSafeInteger(x)&&Math.abs(x)<=1e7&&!Object.is(x,-0);
const rect=a=>Array.isArray(a)&&a.length===4&&a.every(integer)&&a[2]>a[0]&&a[3]>a[1];
const bytesEqual=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export const hexEncode=b=>Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
export function hexDecode(s){req(typeof s==="string"&&s.length>=180&&s.length<=8192&&s.length%2===0&&/^[0-9a-f]+$/.test(s),"Invalid bounded exact GDS bytes");return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))}
function real8(a){req(a.length===8&&(a[0]&128)===0&&(a[1]&0xf0)!==0,"Nonpositive or nonnormalized GDSII real");let v=0;for(let i=7;i>0;i--)v=(v+a[i])/256;const n=v*16**((a[0]&127)-64);req(Number.isFinite(n)&&n>0,"Invalid GDSII unit");return n}
function ascii(a){req(a.length>0&&a.length<=64,"Invalid bounded ASCII record");const bytes=a.at(-1)===0?a.slice(0,-1):a;req(bytes.length>0&&bytes.every(x=>x>=32&&x<=126),"Unsupported GDSII string bytes");return String.fromCharCode(...bytes)}
// Full record order/type/length/property/unit checks for the narrow authored
// one-cell rectangular teaching subset. This is not a general GDSII parser.
// The original read/gds/analyze module remains the sole geometry/evaluator.
export function strictRead(M,bytes){
 req(bytes instanceof Uint8Array&&bytes.length>=90&&bytes.length<=4096,"Restricted GDSII requires 90–4096 bytes for this bounded witness");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let at=0;
 function next(k,d,len=null){req(at+4<=bytes.length,"Truncated GDSII record");const n=v.getUint16(at),key=v.getUint8(at+2),type=v.getUint8(at+3);req(n>=4&&n%2===0&&at+n<=bytes.length&&key===k&&type===d&&(len===null||n===len+4),"Unsupported GDSII record order/type/length at "+at+" expected "+k+"/"+d);const data=bytes.subarray(at+4,at+n);at+=n;return data}
 const number=a=>new DataView(a.buffer,a.byteOffset,a.byteLength).getInt16(0);req(number(next(0,2,2))===600,"Only GDSII version 600 witness supported");const dates=()=>{const a=next(1,2,24),d=new DataView(a.buffer,a.byteOffset,a.byteLength);for(const i of [0,6]){const q=Array.from({length:6},(_,k)=>d.getInt16((i+k)*2));req(q[0]>=1900&&q[0]<=9999&&q[1]>=1&&q[1]<=12&&q[2]>=1&&q[2]<=31&&q[3]>=0&&q[3]<=23&&q[4]>=0&&q[4]<=59&&q[5]>=0&&q[5]<=60,"Invalid GDSII date metadata")}};dates();req(name(ascii(next(2,6))),"Unsupported library identifier");
 const u=next(3,5,16),user=real8(u.subarray(0,8)),dbuM=real8(u.subarray(8)),dbuUm=dbuM*1e6;req(dbuUm>=.0001&&dbuUm<=1&&Math.abs(user-dbuUm)<=Math.max(user,dbuUm)*4*Number.EPSILON,"GDSII units must agree with micrometre user units and original DBU range");
 const date=next(5,2,24),dv=new DataView(date.buffer,date.byteOffset,date.byteLength);for(const i of [0,6]){const q=Array.from({length:6},(_,k)=>dv.getInt16((i+k)*2));req(q[0]>=1900&&q[0]<=9999&&q[1]>=1&&q[1]<=12&&q[2]>=1&&q[2]<=31&&q[3]>=0&&q[3]<=23&&q[4]>=0&&q[4]<=59&&q[5]>=0&&q[5]<=60,"Invalid GDSII structure date")}
 const sample=ascii(next(6,6));req(name(sample),"Unsupported cell identifier");
 let count=0,outline=0,pads=0,traces=0;const ids=new Set();
 while(at+4<=bytes.length&&v.getUint8(at+2)===8){
  req(++count<=15,"Only one outline, two pads and at most twelve traces");next(8,0,0);const layer=number(next(13,2,2)),dtype=number(next(14,2,2)),xy=next(16,3,40),q=new DataView(xy.buffer,xy.byteOffset,xy.byteLength),z=Array.from({length:10},(_,i)=>q.getInt32(i*4));req(z.slice(0,8).every(integer)&&z[0]===z[8]&&z[1]===z[9],"Invalid or nonclosed integer rectangle");const attr=number(next(43,2,2));req(attr===1,"Only declared shape/net property 1 accepted");const tag=ascii(next(44,6)),parts=tag.split(":");req(parts.length===2&&parts.every(name),"Expected exact ID:NET property");next(17,0,0);
  req(!ids.has(parts[0]),"Duplicate geometry identity");ids.add(parts[0]);
  if(layer===10&&dtype===0){req(++outline===1&&parts[0]==="OUTLINE"&&parts[1]==="NONE","Exactly one named nonconducting outline")}
  else if(layer===1&&dtype===1){req(++pads<=2&&PADS.includes(parts[0]),"Exactly named P1/P2 contacts")}
  else if(layer===1&&dtype===2){req(++traces<=12&&/^T(?:[1-9]|1[0-2])$/.test(parts[0]),"Only bounded named T1–T12 routing rectangles")}
  else throw Error("Unsupported mask layer/datatype");
 }
 next(7,0,0);next(4,0,0);req(at===bytes.length&&outline===1&&pads===2,"One finished flat cell, one outline and both contacts required");
 const p=M.read(bytes);req(p.sampleId===sample&&p.dbuUm===dbuUm&&p.pads.map(x=>x.id).join()==="P1,P2","Original reader identity or unit mismatch");const layout={schema:p.schema,sampleId:p.sampleId,revision:p.revision,dbuUm:p.dbuUm,outline:p.outline,pads:p.pads,traces:p.traces};validateLayout(M,layout);return layout
}
export function validateLayout(M,p){
 req(p&&Object.keys(p).join()==="schema,sampleId,revision,dbuUm,outline,pads,traces"&&p.schema==="bts.mask-layout.v1"&&name(p.sampleId)&&Number.isSafeInteger(p.revision)&&p.revision>=0&&p.revision<1e8&&Number.isFinite(p.dbuUm)&&p.dbuUm>=.0001&&p.dbuUm<=1&&rect(p.outline),"Unsupported canonical layout identity, units or outline");
 req(Array.isArray(p.pads)&&p.pads.length===2&&p.pads.map(x=>x.id).join()==="P1,P2"&&Array.isArray(p.traces)&&p.traces.length<=12,"Exactly P1/P2 and at most twelve traces");
 const ids=new Set();for(const [i,q] of [...p.pads,...p.traces].entries()){req(q&&Object.keys(q).join()==="id,net,bounds"&&name(q.net)&&rect(q.bounds)&&!ids.has(q.id)&&(i<2||/^T(?:[1-9]|1[0-2])$/.test(q.id)),"Invalid named integer rectangle");ids.add(q.id)}
 M.gds(p);return p;
}
const layers=()=>({pads:true,traces:true,outline:true});
export function originalVariant(M,p){for(const gap of [false,true]){if(exact({...p,revision:0},M.demo(gap)))return gap?"open":"intact"}return null}
export function nextTraceId(p){for(let i=1;i<=12;i++){const id="T"+i;if(!p.traces.some(x=>x.id===id))return id}return null}
export function makeStation(M,assets){
 for(const [name,gap] of [["intact",false],["open",true]]){const p=M.demo(gap),raw=M.gds(p);req(bytesEqual(raw,assets[name])&&bytesEqual(M.gds(strictRead(M,raw)),raw),"Original exact "+name+" GDS witness changed");const check=M.analyze(strictRead(M,raw));req(check.spacingDbu===40000&&check.spacingUm===40&&check.connected===!gap&&check.findings.length===+gap,"Original exact spacing/connectivity witness changed")}
 req(exact(M.analyze(M.demo(false)),assets.archive),"Original archived report changed");
 const initial=()=>({layout:M.demo(false),layer:layers(),checkedRevision:null,origin:{kind:"original-witness",fileHex:null}});
 const env=(journal,state)=>freeze({schema:SCHEMA,station:"01-01",source:SOURCE,flags:FLAGS,journal,state});
 const make=()=>env([],initial());
 function advance(s,type,p,seq){
  if(type==="gds-import"){req(seq===1,"Bare GDS starts a new record, not an appended design revision");req(p&&Object.keys(p).join()==="hex","Exact imported bytes required");const bytes=hexDecode(p.hex),layout=strictRead(M,bytes);return {layout,layer:layers(),checkedRevision:null,origin:{kind:"bare-gds",fileHex:p.hex}}}
  if(type==="layer"){req(LAYERS.includes(p),"Unknown named layer");const x=M.act({layout:s.layout,layer:s.layer,result:null},"layer",p);return {...s,layer:x.layer}}
  if(type==="check"){req(p===null,"Check action has no extra data");M.analyze(s.layout);req(s.checkedRevision!==s.layout.revision,"Current design already checked");return {...s,checkedRevision:s.layout.revision}}
  let layout=copy(s.layout);
  if(type==="bridge"){req(p===null,"Bridge action has no extra input");const which=originalVariant(M,layout);req(which,"Example bridge only modifies the original two-contact witness; do not overwrite a custom design");layout=M.demo(which==="intact")}
  else if(type==="edit"||type==="add"){
   req(p&&Object.keys(p).join()==="id,net,bounds"&&name(p.net)&&rect(p.bounds),"Enter a named net and four bounded integer DBU coordinates");
   if(type==="add"){req(p.id===nextTraceId(layout),"Use the next available trace ID");layout.traces.push(copy(p))}
   else {const a=PADS.includes(p.id)?layout.pads:layout.traces,index=a.findIndex(q=>q.id===p.id);req(index>=0,"Unknown existing shape");req(!exact(a[index],p),"No geometry or net change");a[index]=copy(p)}
  }
  else if(type==="remove"){req(typeof p==="string"&&layout.traces.some(q=>q.id===p),"Only an existing trace can be removed");layout.traces=layout.traces.filter(q=>q.id!==p)}
  else throw Error("Unknown design event");
  layout.revision=s.layout.revision+1;validateLayout(M,layout);return {...s,layout,checkedRevision:null};
 }
 function replay(journal){req(Array.isArray(journal)&&journal.length<=JOURNAL_MAX,"Invalid bounded journal");let s=initial();for(let i=0;i<journal.length;i++){const e=journal[i];req(e&&exact(e,{seq:i+1,type:e.type,p:e.p}),"Invalid journal row");s=advance(s,e.type,e.p,i+1)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=JOURNAL_MAX_BYTES,"Invalid record text");const e=JSON.parse(raw),s=replay(e.journal),q=env(copy(e.journal),s);req(raw===JSON.stringify(q)&&exact(e,q),"Canonical replay bytes or provenance differs");return q}
 function append(e,type,p=null){req(type!=="gds-import","Use explicit new bare-GDS session replacement");const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; export before explicit new record");const event={seq,type,p:copy(p)},s=advance(old.state,type,p,seq);return env([...old.journal,event],s)}
 function fromGDS(bytes){req(bytes instanceof Uint8Array&&bytes.length>=90&&bytes.length<=4096,"Restricted GDSII byte length");const event={seq:1,type:"gds-import",p:{hex:hexEncode(bytes)}};return env([event],advance(initial(),event.type,event.p,1))}
 function report(s){return s.checkedRevision===s.layout.revision?M.analyze(s.layout):null}
 function exportGDS(s){validateLayout(M,s.layout);return M.gds(s.layout)}
 return Object.freeze({make,parse,append,fromGDS,report,exportGDS,variant:s=>originalVariant(M,s.layout),nextTrace:s=>nextTraceId(s.layout)})
}
