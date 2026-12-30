import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import * as M from "../../../public/equipment/07-07/count-board.mjs";
import {makeStation} from "../../../public/equipment-prototypes/07-07/current/state.mjs";
const s=new URL("../../../public/equipment/07-07/",import.meta.url),m=makeStation(M,JSON.parse(readFileSync(new URL("example-count.json",s))),JSON.parse(readFileSync(new URL("vr.json",s)))),rows=JSON.parse(readFileSync(process.argv[2],"utf8"));
if(rows.length!==15||new Set(rows.map(x=>x.name)).size!==15)throw Error("Actual browser exact raw rows incomplete");
const output=rows.map(x=>{const e=m.parse(x.raw),d=JSON.stringify(m.derive(e));if(JSON.stringify(e)!==x.raw||d!==x.derived)throw Error("Actual browser raw or original derived source mismatch "+x.name);return {name:x.name,raw:x.raw,derived:d}});
const bytes=JSON.stringify(output)+"\n";
process.stdout.write(bytes);
