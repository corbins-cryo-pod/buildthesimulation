import {readFileSync} from "node:fs";
import * as M from "../../../public/equipment/07-07/count-board.mjs";
import {makeStation,JOURNAL_MAX} from "../../../public/equipment-prototypes/07-07/current/state.mjs";
const d=new URL("../../../public/equipment/07-07/",import.meta.url),json=n=>JSON.parse(readFileSync(new URL(n,d))),m=makeStation(M,json("example-count.json"),json("vr.json")),raw=JSON.stringify;
const make=(actions)=>{let e=m.make();for(const a of actions)e=m.append(e,...a);return e};
const cases=[[],[["next"]],[["card","touching"]],[["next"],["next"]],[["card","touching"],["card","isolated"]],[["next"],["card","isolated"],["card","touching"]],Array.from({length:127},()=>["next"]),Array.from({length:JOURNAL_MAX},()=>["next"])];
let rows;
if(process.argv[2]==="--replay"){rows=JSON.parse(readFileSync(process.argv[3],"utf8"));if(!Array.isArray(rows)||rows.length!==cases.length)throw Error("Unexpected canonical fixture set");for(const [i,r] of rows.entries()){const e=m.parse(r.raw);if(raw(make(cases[i]))!==r.raw||raw(m.derive(e))!==r.derived)throw Error("Canonical replay differs "+i)}}
else rows=cases.map(a=>{const e=make(a);return{raw:raw(e),derived:raw(m.derive(e))}});
process.stdout.write(raw(rows)+"\n");
