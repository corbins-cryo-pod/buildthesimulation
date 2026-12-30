import fs from "node:fs";
import * as M from "../../../public/equipment/06-09/card.mjs";
import {makeStation} from "../../../public/equipment-prototypes/06-09/current/state.mjs";
const read=n=>JSON.parse(fs.readFileSync(new URL("../../../public/equipment/06-09/"+n,import.meta.url),"utf8")),m=makeStation(M,{archive:read("example-card.json"),binding:read("xr.json")});
const initial=()=>m.make(),act=(e,t,p=null)=>m.append(e,t,p),adv=(e,n)=>act(e,"advance",{requestedUm:n}),shape=(e,boreUm,lengthUm)=>act(e,"shape",{boreUm,lengthUm});
const row=(name,e)=>({name,raw:JSON.stringify(e),derived:{card:m.card(e),geometry:m.geometry(e)}});
let rows;
if(process.argv[2]){
 const inputs=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));if(!Array.isArray(inputs)||!inputs.length||inputs.length>100||new Set(inputs.map(x=>x.name)).size!==inputs.length)throw Error("Invalid bounded unique fixture rows");
 rows=inputs.map(q=>{const r=row(q.name,m.parse(q.raw));if(JSON.stringify(r)!==JSON.stringify(q))throw Error("Exact original input or derived replay differs: "+q.name);return r});
}else{
 const a=initial(),b=act(a,"read","B"),c=act(b,"read","C"),s=shape(a,8000,25000),p=adv(a,10000),end=adv(a,40000),clamp=adv(adv(a,35000),50000),partial=adv(s,1000);let repeated=shape(a,16000,50000);for(let i=0;i<90;i++)repeated=adv(repeated,517);let reserve=adv(a,1);for(let i=1;i<95;i++)reserve=act(reserve,"read",reserve.state.mark==="A"?"B":"A");const full=adv(reserve,50000),mixed=act(adv(act(shape(a,9000,22000),"read","B"),15000),"read","C");
 rows=[row("initial",a),row("cardB",b),row("cardC",c),row("shape",s),row("partialDefault",p),row("exactEnd",end),row("clampedEnd",clamp),row("customPartial",partial),row("repeated",repeated),row("capReserved",reserve),row("capTerminal",full),row("mixed",mixed)];
}
process.stdout.write(JSON.stringify(rows)+"\n");
