// Run under exact independently identified Node22 and Node24 binaries;
// compare canonical output bytes. Diagnostic bytes are intentionally separate.
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as solver from "../../../public/equipment/02-10/solver.mjs";
import {makeStation,active,SOURCE} from "../../../public/equipment-prototypes/02-10/current/state.mjs";
import {deriveDiagnostic,verifiedKnownOutput} from "../../../public/equipment-prototypes/02-10/current/diagnostic.mjs";
const input=JSON.parse(readFileSync(new URL("../../../public/equipment/02-01/example-result.json",import.meta.url)));
const m=makeStation(solver,input),sha=x=>createHash("sha256").update(x).digest("hex");
function run(source,parameters=[]){let e=m.make();for(const x of [["power"],["source",{kind:source,input:null}],...parameters.map(([name,value])=>["parameter",{name,value}]),["door"],["dockInput"],["dockOutput"],["load"],["door"],["program","predict"],["start"]])e=m.append(e,...x);while(active(e.state))e=m.append(e,"advance",{from:e.state.phase});return e}
const cases=[["checkerboard-default","fixture",[]],["upstream-default","upstream",[]],["ladder-default","ladder",[["model","mack"]]],["arbitrary-mack","ladder",[["model","mack"],["C",.0123],["n",3.3],["mTh",.51]]],["sensitive-mack","ladder",[["model","mack"],["C",.0123],["n",3.3],["mTh",.51],["timeS",76.29954445259668]]]];
const out={runtime:process.version,solver:SOURCE.solver,cases:[]},canonical={};
for(const [id,source,p] of cases){const e=run(source,p),raw=JSON.stringify(e),d=deriveDiagnostic(solver,e.state.receipt),known=await verifiedKnownOutput(e.state.receipt,d);canonical[id]=raw;out.cases.push({id,canonicalSHA:sha(raw),inputSHA:sha(JSON.stringify(e.state.receipt.input)),recipeSHA:sha(JSON.stringify(e.state.receipt.recipe)),diagnosticSHA:sha(d.exact),openCells:d.display.metrics.openCells,cell5ThicknessNm:d.display.grid.thicknessNm[5],cell5Open:d.display.grid.open[5],known:known?{id:known.id,output:known.output}:null})}
const legacy=JSON.parse(readFileSync(new URL("../../../tests/fixtures/equipment-02-10-legacy-v1-runtime-edge.json",import.meta.url)));
out.legacy=legacy.cases.map(c=>{let refused=false;try{m.parse(c.raw)}catch(e){refused=/Unsupported/.test(e.message)}return {runtime:c.runtime,sha256:sha(c.raw),refused}});
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(canonical));
process.stdout.write(JSON.stringify(out,null,2)+"\n");
