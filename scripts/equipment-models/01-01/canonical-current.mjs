import fs from "node:fs";import crypto from "node:crypto";
import * as M from "../../../public/equipment-prototypes/01-01/current/layout.mjs";
import {makeStation,JOURNAL_MAX} from "../../../public/equipment-prototypes/01-01/current/state.mjs";
const d=new URL("../../../public/equipment/01-01/",import.meta.url),assets={intact:fs.readFileSync(new URL("example-intact.gds",d)),open:fs.readFileSync(new URL("example-open.gds",d)),archive:JSON.parse(fs.readFileSync(new URL("example-report.json",d)))},machine=makeStation(M,assets);
const states={initial:machine.make()},raw=e=>JSON.stringify(e),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),add=(name,from,type,p=null)=>states[name]=machine.append(states[from],type,p);
add("checked","initial","check");add("hidden-route","checked","layer","traces");add("opened","hidden-route","bridge");add("open-checked","opened","check");
states["bare-open"]=machine.fromGDS(assets.open);
add("new-route","bare-open","add",{id:"T3",net:"N1",bounds:[-1000,-1000,1000,1000]});add("new-route-checked","new-route","check");
add("short-edit","new-route-checked","edit",{id:"P2",net:"N2",bounds:[16000,-4000,24000,4000]});add("short-checked","short-edit","check");
add("diagonal-edit","checked","edit",{id:"P2",net:"N1",bounds:[16000,-1000,24000,7000]});add("diagonal-checked","diagonal-edit","check");
let cap=states.initial;for(let i=0;i<JOURNAL_MAX;i++)cap=machine.append(cap,"layer","pads");states.cap=cap;
function entry(name,e){const bytes=machine.exportGDS(e.state),v=raw(e);return {name,raw:v,sha256:sha(v),gdsSha256:sha(bytes),gdsBytes:bytes.length}}
if(process.argv[2]==="--replay"){const rows=JSON.parse(fs.readFileSync(process.argv[3],"utf8"));for(const row of rows){const e=machine.parse(row.raw),q=entry(row.name,e);if(q.raw!==row.raw||q.sha256!==row.sha256||row.gdsSha256!==undefined&&q.gdsSha256!==row.gdsSha256||row.gdsBytes!==undefined&&q.gdsBytes!==row.gdsBytes)throw Error("Runtime replay drift: "+row.name)}console.log(JSON.stringify({runtime:process.version,rows:rows.length,exact:true}))}
else console.log(JSON.stringify(Object.entries(states).map(([n,e])=>entry(n,e))))
