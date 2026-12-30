import fs from "node:fs";import assert from "node:assert/strict";
import * as M from "../../../public/equipment/10-06/dry-gauges.mjs";
import {makeStation} from "../../../public/equipment-prototypes/10-06/current/state.mjs";
const read=n=>JSON.parse(fs.readFileSync(new URL("../../../public/equipment/10-06/"+n,import.meta.url),"utf8")),m=makeStation(M,read("example-fit.json"),read("vr.json"));
const make=ops=>ops.reduce((s,a)=>m.append(s,a[0],a[1]??null),m.make());
const cases={initial:[],open:[["cover"]],nominal:[["cover"],["check"]],shifted:[["set",["lengthMm",100]],["set",["centerMm",12]],["cover"],["check"]],oversize:[["set",["diameterMm",8]],["cover"],["check"]],left:[["set",["centerMm",-16]],["cover"],["check"]],right:[["set",["centerMm",16]],["cover"],["check"]],long:[["set",["lengthMm",140]],["set",["diameterMm",4]],["cover"],["check"]],fractional:[["set",["centerMm",-3.125]],["cover"],["check"]],closed:[["cover"],["check"],["cover"]],edited:[["cover"],["check"],["set",["centerMm",2.5]]],rechecked:[["cover"],["check"],["set",["centerMm",2.5]],["check"]]};
const rows=Object.entries(cases).map(([name,ops])=>{const e=make(ops),raw=JSON.stringify(e);assert.equal(JSON.stringify(m.parse(raw)),raw);return {name,raw,diagnostic:JSON.stringify(m.derive(e))}});
if(process.argv[2]==="verify"){const x=JSON.parse(fs.readFileSync(process.argv[3],"utf8"));assert.deepEqual(x,rows);for(const r of x){assert.equal(JSON.stringify(m.parse(r.raw)),r.raw);assert.equal(JSON.stringify(m.derive(m.parse(r.raw))),r.diagnostic)}console.log(rows.length+" exact canonical dry input and arithmetic rows")}
else process.stdout.write(JSON.stringify(rows)+"\n");
