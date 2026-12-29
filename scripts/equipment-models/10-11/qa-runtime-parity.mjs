import * as s from "../../../public/equipment/10-11/array.mjs";
import {makeStation,REF_INDEX} from "../../../public/equipment-prototypes/10-11/current/state.mjs";
import {exactKnown} from "../../../public/equipment-prototypes/10-11/current/diagnostic.mjs";
import {createHash} from "node:crypto";
const m=makeStation(s),sha=x=>createHash("sha256").update(x).digest("hex"),h=async x=>sha(x),raw=JSON.stringify,rows=[];
for(const [id,events] of [["known",[["routes",[REF_INDEX,REF_INDEX+1]],["run"],["complete"]]],["null",[["routes",[REF_INDEX-1,REF_INDEX+1]],["run"],["complete"]]],["budget",[["budget",1020],["run"],["complete"]]],["parked",[["mount"]]],["held-recovered",[["run"],["hold"],["recover"],["mount"]]]]){
 let e=m.make();for(const q of events)e=m.append(e,...q);
 const d=m.diagnostic(e.state),k=d?await exactKnown(d,h):null;if(raw(m.parse(raw(e)))!==raw(e))throw Error(id);
 rows.push({id,raw:raw(e),rawSHA:sha(raw(e)),known:k,diagnosticSHA:d?sha(raw(d.originalOutput)):null,waveformSHA:d?sha(raw(d.waveform)+"\n"):null,authoritative:d?.authoritative??null,physicalMeasurement:d?.physicalMeasurement??null,handoffAllowed:d?.handoffAllowed??null});
}
process.stdout.write(JSON.stringify({rows})+"\n");
