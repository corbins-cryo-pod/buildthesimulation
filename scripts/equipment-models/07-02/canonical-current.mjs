import fs from "node:fs";
import * as M from "../../../public/equipment/07-02/solver.mjs";
import {makeStation} from "../../../public/equipment-prototypes/07-02/current/state.mjs";
const b=new URL("../../../public/equipment/07-02/",import.meta.url),read=n=>fs.readFileSync(new URL(n,b),"utf8"),json=n=>JSON.parse(read(n));
const m=makeStation(M,{tc:read("records/tc180-co2.csv"),temperature:read("records/center-temperature.csv"),archive:json("example-result.json"),sampleArchive:json("example-samples.json"),verification:json("verification.json")});
const make=(name,ops=[])=>{let e=m.make();for(const [type,p=null] of ops)e=m.append(e,type,p);return {name,raw:JSON.stringify(e),derived:m.derive(e)}};
const edit=structuredClone(m.make().state.samples);edit[1].shelf=1;edit[1].enter_s=600;
const rows=[make("original"),make("before-inferred-boundary",[["cursor",254]]),make("at-inferred-boundary",[["cursor",255]]),make("at-closing-edge",[["cursor",285]]),make("A-departs",[["cursor",600]]),make("B-enters",[["cursor",900]]),make("B-departs",[["cursor",1200]]),make("same-shelf-shared-edge",[["schedule",edit],["cursor",600]]),make("temperature-only",[["trace","temperature"],["cursor",369]]),make("dry-outer",[["outer"]]),make("dry-both",[["outer"],["glass"]]),make("dry-recovered",[["outer"],["glass"],["cursor",317],["glass"],["outer"]])];
const file=process.argv[2];if(file){const src=JSON.parse(fs.readFileSync(file,"utf8"));if(!Array.isArray(src)||src.length<1)throw Error("Expected archived input rows");console.log(JSON.stringify(src.map(x=>({name:x.name,raw:JSON.stringify(m.parse(x.raw)),derived:m.derive(m.parse(x.raw))}))))}else console.log(JSON.stringify(rows));
