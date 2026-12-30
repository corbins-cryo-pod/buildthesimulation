import {createHash} from "node:crypto";
import {makeStation,JOURNAL_MAX} from "../../../public/equipment-prototypes/11-06/current/state.mjs";
import * as solver from "../../../public/equipment/11-06/solver.mjs";
const m=makeStation(solver),i=m.make(),add=(...a)=>a.reduce((s,x)=>m.append(s,...x),i);let cap=i;for(let k=0;k<JOURNAL_MAX;k++)cap=m.append(cap,"select",k%2?"B":"A");
const records={
 initial:i,selectA:add(["select","A"]),placeA:add(["select","A"],["place","0,0"]),placeB:add(["place","20,15"]),collision:add(["preset","collision"]),edge:add(["preset","edge"]),touch:add(["place","15,14"]),diagonal:add(["place","5,3"]),maxCell:add(["place","35,29"]),minCell:add(["place","0,0"]),returnClear:add(["preset","collision"],["preset","clear"]),reset:add(["select","A"],["place","7,6"],["reset"]),selectionRestore:add(["select","A"],["select","B"]),capacity:cap};
for(const v of Object.values(records)){if(JSON.stringify(m.parse(JSON.stringify(v)))!==JSON.stringify(v))throw Error("reciprocal exact replay")}
const canonical=JSON.stringify({schema:"bts.11-06.source-seed-fixtures.v1",records})+"\n";
const hash=x=>createHash("sha256").update(x).digest("hex");
process.stdout.write(JSON.stringify({canonical,canonicalSha256:hash(canonical),records:Object.fromEntries(Object.entries(records).map(([name,x])=>{const raw=JSON.stringify(x);return [name,{raw,sha256:hash(raw)}]}))})+"\n");
