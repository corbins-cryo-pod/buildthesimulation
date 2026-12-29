import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import assert from "node:assert/strict";
import * as M from "../../../public/equipment-prototypes/04-01/current/solver.mjs";
import {makeStation,recoveryPlan,recoveryCost,JOURNAL_MAX,FIXED_RECEIPT,FLAGS,SOURCE} from "../../../public/equipment-prototypes/04-01/current/state.mjs";
import {forensicBytes} from "../../../public/equipment-prototypes/04-01/current/session.mjs";
const [mode,label,dir]=process.argv.slice(2);assert(["generate","verify"].includes(mode)&&["node22","node24"].includes(label)&&dir);assert.equal(process.version,{node22:"v22.15.0",node24:"v24.24.0"}[label]);
const origin=path.resolve(import.meta.dirname,"../../../public/equipment-assets/04-01"),original=fs.readFileSync(path.join(origin,"example-result.json")),machine=makeStation(M,JSON.parse(original)),pair=["a","b"],go=(e,...a)=>a.reduce((s,v)=>Array.isArray(v)?machine.append(s,...v):machine.append(s,v),e),recover=e=>recoveryPlan(e.state).reduce((s,v)=>go(s,v),e),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),bytes=e=>Buffer.from(JSON.stringify(e));
const empty=machine.make(),opened=go(empty,["hoist",pair]),loaded=go(opened,"load"),mounted=go(loaded,["hoist",["b","a"]],"checkpoint"),terminal=recover(mounted);
let cap=go(loaded,["hoist",pair]);while(cap.journal.length+recoveryCost(cap.state)<JOURNAL_MAX-2)cap=go(cap,"hold","release");cap=go(cap,"hold");const capTerminal=recover(cap);assert.equal(capTerminal.journal.length,JOURNAL_MAX);
const fixtures={empty,opened,loaded,mounted,terminal,cap,capTerminal},rows=[];
function exact(name,b,expected=null){const r=machine.parse(b.toString("utf8"));assert.deepEqual(bytes(r),b);if(expected)assert.deepEqual(b,bytes(expected));rows.push({file:name,bytes:b.length,sha256:sha(b),custody:r.state.custody,physicalRevision:r.state.physicalMaterialRevision,receipt:r.state.receipt?.sourceResultRevision??null,journal:r.journal.length});return r}
fs.mkdirSync(dir,{recursive:true});
if(mode==="generate"){for(const [n,e] of Object.entries(fixtures)){const name=label+"-fixture-"+n+".json",b=bytes(e);fs.writeFileSync(path.join(dir,name),b);exact(name,b,e)}}
else{
 for(const [n,e] of Object.entries(fixtures)){const name=label+"-fixture-"+n+".json";exact(name,fs.readFileSync(path.join(dir,name)),e)}
 const pairs={"opened-session.json":opened,"loaded-session.json":loaded,"mounted-session.json":mounted,"terminal-session.json":terminal,"cap-terminal-session.json":capTerminal,"combined-prior-mounted.json":mounted,"combined-explicit-restored.json":mounted,"new-witness.json":empty};
 for(const ver of ["node22","node24"]){pairs[ver+"-browser-roundtrip-mounted.json"]=mounted;pairs[ver+"-browser-roundtrip-terminal.json"]=terminal}
 const read=n=>fs.readFileSync(path.join(dir,n));for(const [n,e] of Object.entries(pairs))exact(n,read(n),e);
 const peer=fs.readdirSync(dir).filter(n=>/^consent-.*-(writer|peer)\.json$/.test(n)||n==="consent-immediate-peer-echo.json").sort();assert.equal(peer.length,11);for(const name of peer)exact(name,read(name));
 for(const n of ["motion-loss-prior.json","motion-loss-restored.json"])exact(n,read(n),loaded);assert.deepEqual(read("motion-loss-prior.json"),read("motion-loss-restored.json"));
 for(const [n,e] of Object.entries({"gl-drift-prior.json":mounted,"gl-drift-peer-exact.json":terminal,"gl-drift-after-restore.json":terminal,"gl-drift-explicit-reload.json":terminal}))exact(n,read(n),e);
 const keyboardPrior=go(terminal,["hoist",pair],["hoist",pair]);
 for(const [n,e] of Object.entries({"replacement-keyboard-before.json":keyboardPrior,"replacement-keyboard-immediate.json":mounted,"replacement-keyboard-observed.json":mounted,"replacement-repair-immediate.json":mounted,"replacement-repair-observed.json":mounted,"replacement-new-before.json":terminal,"replacement-new-immediate.json":empty,"replacement-new-observed.json":empty}))exact(n,read(n),e);
 assert.deepEqual(read("replacement-repair-before.utf16le.bin"),read("damaged.utf16le.bin"));
 assert.deepEqual(read("original-local-strip.json"),original);assert.equal(sha(original),SOURCE.result);
 const receipt=JSON.parse(read("dry-receipt.json"));assert.deepEqual(receipt,{schema:"bts.dry-rie-receipt.v1",sourceStation:"04-01",...FIXED_RECEIPT,sourceFingerprints:SOURCE,flags:FLAGS});
 assert.deepEqual(read("damaged.utf16le.bin"),Buffer.from(forensicBytes("not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10))));
 assert.throws(()=>machine.parse(read("tampered-session.json").toString()));
}
fs.writeFileSync(path.join(dir,label+"-"+mode+"-canonical-audit.json"),JSON.stringify({runtime:process.version,v8:process.versions.v8,mode,rows},null,2)+"\n");console.log(JSON.stringify({runtime:process.version,mode,rows}));
