import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as ruler from "../../../public/equipment/06-02/ruler.mjs";
import {makeStation,JOURNAL_MAX} from "../../../public/equipment-prototypes/06-02/current/state.mjs";
const m=makeStation(ruler,JSON.parse(readFileSync(new URL("../../../public/equipment/06-02/example-ruler.json",import.meta.url)))),s=m.make(),add=(e,...z)=>z.reduce((q,x)=>m.append(q,...(Array.isArray(x)?x:[x])),e);
let cap=s;for(let i=0;i<JOURNAL_MAX-3;i++)cap=add(cap,["read",i%2?"R":"L"]);cap=add(cap,"start","hold","recover");
const rows={initial:s,rulerRight:add(s,["read","R"]),rulerRoundTrip:add(s,["read","R"],"reset-mark"),running:add(s,"start"),held:add(s,"start","hold"),resumed:add(s,"start","hold","resume"),completeAB:add(s,"start","complete"),completeBA:add(s,["order","BA"],"start","complete"),idleAck:add(s,"start","complete","ack"),secondRevision:add(s,"start","complete","ack",["order","BA"],"start","complete","ack"),stopped:add(s,"start","stop","ack"),recover:add(s,"start","hold","recover"),cap};
const out=Object.fromEntries(Object.entries(rows).map(([id,e])=>{const raw=JSON.stringify(e);if(JSON.stringify(m.parse(raw))!==raw)throw Error("Replay "+id);return [id,{raw,sha256:createHash("sha256").update(raw).digest("hex"),diagnostic:m.diagnostic(e.state)}]}));

const canonical=JSON.stringify(out)+"\n",canonicalSha256=createHash("sha256").update(canonical).digest("hex");
if(canonicalSha256!=="409ce9a4f07a255f99e035540930047faf718f21f1bf8c8f8fb401b3ad635e4c")throw Error("Exact original 13 record source corpus changed");
let near=s;for(let i=0;i<JOURNAL_MAX-3;i++)near=add(near,["read",i%2?"R":"L"]);near=add(near,"start");
const records={...out,capRunning:{raw:JSON.stringify(near),sha256:createHash("sha256").update(JSON.stringify(near)).digest("hex"),diagnostic:m.diagnostic(near.state)}};
process.stdout.write(JSON.stringify({canonicalSha256,canonical,records})+"\n");
