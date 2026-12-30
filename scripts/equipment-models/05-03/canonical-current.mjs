import fs from "node:fs";import crypto from "node:crypto";
import * as M from "../../../public/equipment/05-03/solver.mjs";
import {makeStation,sha256Text} from "../../../public/equipment-prototypes/05-03/current/state.mjs";
const dir=new URL("../../../public/equipment/05-03/",import.meta.url),read=n=>fs.readFileSync(new URL(n,dir)),j=n=>JSON.parse(read(n+".json")),sha=s=>crypto.createHash("sha256").update(s).digest("hex");
const machine=makeStation(M,{archive:j("reference-grid"),targets:j("targets"),verification:j("verification"),geometry:j("geometry"),binding:j("xr")});
const start=()=>machine.make(),act=(a,t,p=null)=>machine.append(a,t,p),edit=(a,p)=>act(a,"edit",{...a.state.settings,...p}),p=raw=>({raw,sha256:sha256Text(raw)}),fixture=(name,e)=>({name,raw:JSON.stringify(e)});
function derive(row){const e=machine.parse(row.raw),source=machine.sample(e),r=machine.result(e);return {...row,derived:{sampleSHA:sha(JSON.stringify(source)),resultSHA:r?sha(JSON.stringify(r)):null,apparentGridSHA:r?sha(JSON.stringify(M.envelopeGrid(r))):null,profileCsvSHA:r?sha(M.profileCsv(r)):null,metrics:r?.metrics??null,flags:e.flags}}}
function fixtures(){const initial=start(),ridge=act(initial,"scan"),broad=act(edit(ridge,{radiusNm:20}),"scan"),point=act(edit(broad,{radiusNm:0}),"scan"),mesa=act(edit(initial,{source:"mesa",points:33,scanNm:64}),"scan"),flat=act(edit(initial,{source:"flat",radiusNm:20}),"scan"),withdraw=act(initial,"engage"),door=act(withdraw,"door"),parked=act(door,"load");
 const archive=act(withdraw,"import-grid",p(read("reference-grid.json").toString("utf8"))),archiveScan=act(act(archive,"engage"),"scan"),second=act(act(act(act(ridge,"engage"),"import-grid",p(JSON.stringify(M.envelopeGrid(machine.result(ridge))))),"engage"),"scan");
 let cap=withdraw;while(cap.journal.length<92)cap=act(cap,"cutaway");cap=act(act(act(act(cap,"door"),"load"),"load"),"door");
 return [["initial",initial],["ridge8",ridge],["ridge20",broad],["ridge0",point],["mesa",mesa],["flat",flat],["withdraw",withdraw],["parked",parked],["archive-assigned",archive],["archive-scan",archiveScan],["second-pass",second],["cap-terminal",cap]].map(([n,e])=>fixture(n,e))}
const file=process.argv[2],rows=file?JSON.parse(fs.readFileSync(file,"utf8")):fixtures();
if(!Array.isArray(rows))throw Error("Expected canonical rows");const output=rows.map(({name,raw})=>derive({name,raw}));
if(file)for(let i=0;i<rows.length;i++)if(Object.hasOwn(rows[i],"derived")&&JSON.stringify(rows[i].derived)!==JSON.stringify(output[i].derived))throw Error("Exact derived runtime fixture mismatch: "+rows[i].name);
process.stdout.write(JSON.stringify(output,null,2)+"\n");

