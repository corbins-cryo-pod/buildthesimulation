import fs from "node:fs";import assert from "node:assert/strict";import crypto from "node:crypto";
import * as M from "../../../public/equipment-prototypes/01-02/current/solver.mjs";
import {FIELDS,makeStation,JOURNAL_MAX} from "../../../public/equipment-prototypes/01-02/current/state.mjs";
const original=JSON.parse(fs.readFileSync(new URL("../../../public/equipment/01-02/example-result.json",import.meta.url))),machine=makeStation(M,original);
const hash=b=>crypto.createHash("sha256").update(b).digest("hex"),go=(s,...a)=>a.reduce((r,v)=>typeof v==="string"?machine.append(r,v):machine.append(r,...v),s),set=patch=>["set",Object.fromEntries(FIELDS.map(k=>[k,patch[k]??M.defaults()[k]]))],make=()=>machine.make();
function output(name,raw){const parsed=machine.parse(raw);assert.equal(JSON.stringify(parsed),raw);const r=machine.report(parsed.state),json=r?JSON.stringify(r):null,csv=r?machine.csv(parsed.state):null;return {name,raw,rawSha256:hash(raw),resultSha256:json?hash(json):null,csvSha256:csv?hash(csv):null,resultBytes:json?Buffer.byteLength(json):0,csvBytes:csv?Buffer.byteLength(csv):0,currentA:r?.total.currentA??null,centerV:r?.total.centerV??null,configRevision:parsed.state.configRevision,solverRevision:parsed.state.solverRevision}}
const args=process.argv.slice(2);let rows=[];
if(args[0]==="--replay"){const input=JSON.parse(fs.readFileSync(args[1]));rows=input.map(v=>{const r=output(v.name,v.raw);for(const k of ["rawSha256","resultSha256","csvSha256","resultBytes","csvBytes","currentA","centerV","configRevision","solverRevision"])if(Object.hasOwn(v,k))assert.deepEqual(r[k],v[k],v.name+"/"+k);return r})}
else {
 const entries=[["initial",make()],["default",go(make(),"run")],["grid-invalidated",go(make(),"run","grid")],["grid32",go(make(),"run","grid","run")],["reverse",go(make(),"run","reverse","run")],["equal",go(make(),set({rightV:5}),"run")],["negative",go(make(),set({leftV:-5,rightV:0}),"run")],["custom",go(make(),set({lengthMm:60,heightMm:25,depthMm:15,sigmaSm:1.5,leftV:-2,rightV:3,nx:32}),"run")],["grid64",go(make(),set({nx:64}),"run")],["wide64",go(make(),set({lengthMm:5,heightMm:120,depthMm:5,nx:64}),"run")],["repeated-run",go(make(),"run","run","run")],["cap",Array.from({length:JOURNAL_MAX}).reduce(e=>go(e,"grid"),make())]];
 rows=entries.map(([name,e])=>output(name,JSON.stringify(e)))
}
process.stdout.write(JSON.stringify(rows,null,2)+"\n");
