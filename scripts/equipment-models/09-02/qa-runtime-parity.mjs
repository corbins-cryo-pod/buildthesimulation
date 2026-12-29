import assert from "node:assert/strict";import {readFileSync,writeFileSync} from "node:fs";import {createHash} from "node:crypto";
import * as solver from "../../../public/equipment/09-02/solver.mjs";
import {makeStation,PORTS,SOURCE} from "../../../public/equipment-prototypes/09-02/current/state.mjs";
import {exactKnown} from "../../../public/equipment-prototypes/09-02/current/diagnostic.mjs";
const file=n=>JSON.parse(readFileSync(new URL("../../../public/equipment/09-02/"+n,import.meta.url))),m=makeStation(solver,file("resistor-coupon.json"),file("capacitor-coupon.json"));
const hash=x=>createHash("sha256").update(x).digest("hex"),raw=x=>JSON.stringify(x),settings=(e,p)=>m.append(e,"settings",{...e.state.settings,value:e.state.fixture.value,...p});
const rows=[],terminalDetachRows=[];
for(const id of ["IV","CV","arbitrary"]){
 let e=m.make();const append=(t,p=null)=>{e=m.append(e,t,p)}
 if(id==="CV"){append("mode","CV");append("swap","capacitor");e=settings(e,{startV:-1,stopV:1,points:5})}
 if(id==="arbitrary")e=settings(e,{value:2200,stopV:.63});
 for(const p of PORTS[e.state.mode])append("port",p);append("power");append("seat");append("run");append("complete");
 const r=raw(e);assert.equal(raw(m.parse(r)),r);const d=m.diagnostic(e.state),known=await exactKnown(d,hash);
 assert.equal(d.authoritative,false);assert.equal(d.handoffAllowed,false);assert.equal(d.physicalMeasurement,false);assert.equal(Object.hasOwn(e.state.receipt,"points"),false);assert.equal(Object.hasOwn(e.state.receipt,"originalOutput"),false);
 if(id==="arbitrary")assert.equal(known,null);else assert.equal(known.outputSHA,id==="IV"?SOURCE.exampleIV:SOURCE.exampleCV);
 rows.push({id,raw:r,rawSHA:hash(r),request:e.state.receipt,diagnostic:d,diagnosticSHA:hash(raw(d)),outputSHA:hash(JSON.stringify(d.originalOutput,null,2)+"\n"),known});
 if(id!=="arbitrary"){
  for(const t of ["ack","seat","power"])append(t);
  for(const port of PORTS[id]){const before=hash(raw(e));append("port",port);terminalDetachRows.push({mode:id,port,beforeSHA:before,afterSHA:hash(raw(e))})}
  assert.equal(e.state.phase,"idle");assert.equal(e.state.power,false);assert.equal(e.state.probeDown,false);assert.deepEqual(e.state.connected,[]);
 }

}
const out={scope:"exact portable dry canonical receipts and original numerical diagnostics",rows};writeFileSync(process.argv[2],JSON.stringify(out,null,2)+"\n");
console.log(JSON.stringify({runtime:process.version,pass:true,terminalDetachRows,rows:rows.map(({id,rawSHA,diagnosticSHA,outputSHA,known})=>({id,rawSHA,diagnosticSHA,outputSHA,known}))},null,2));
