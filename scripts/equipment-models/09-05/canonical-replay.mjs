import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import assert from "node:assert/strict";
import * as M from "../../../public/equipment-prototypes/09-05/current/solver.mjs";
import {makeStation,FIXTURES,SOURCE,FLAGS,recoveryPlan,recoveryCost,JOURNAL_MAX,terminal} from "../../../public/equipment-prototypes/09-05/current/state.mjs";
import {forensicBytes} from "../../../public/equipment-prototypes/09-05/current/session.mjs";
const [mode,label,dir]=process.argv.slice(2);assert(["generate","verify"].includes(mode)&&["node22","node24"].includes(label)&&dir);assert.equal(process.version,{node22:"v22.15.0",node24:"v24.24.0"}[label]);
const r=path.resolve(import.meta.dirname,"../../../public"),c=path.join(r,"equipment-prototypes/09-05/current"),o=path.join(r,"equipment/09-05"),readJson=p=>JSON.parse(fs.readFileSync(p)),original=fs.readFileSync(path.join(o,"example-beam-sweep.json"));
const packets={register:readJson(path.join(c,"register-fixture.json")),generator:readJson(path.join(r,"equipment/09-06/example-waveform.json")),generatorCH2:readJson(path.join(c,"generator-ch2-fixture.json"))},machine=makeStation(M,packets,JSON.parse(original));
const bytes=e=>Buffer.from(JSON.stringify(e)),sha=b=>crypto.createHash("sha256").update(b).digest("hex"),go=(e,...a)=>a.reduce((s,v)=>Array.isArray(v)?machine.append(s,...v):machine.append(s,v),e),route=(fixture,target)=>["route",{fixture,sourceChannel:FIXTURES[fixture].id,target}],set=(target,field,value)=>["set",{target,field,value}],recover=e=>recoveryPlan(e.state).reduce((s,v)=>go(s,v),e);
const empty=machine.make(),cal=go(empty,"power",route("cal","CH1"),"sweep"),calTerminal=recover(cal),ch2=go(empty,"power",["select","CH2"],route("generatorCH2","CH2"),set("CH2","vDiv",1),set("GLOBAL","levelV",0),"sweep"),ch2Terminal=recover(ch2),register=go(empty,"power",route("register","CH1"),set("CH1","vDiv",1),set("GLOBAL","levelV",0),"sweep"),registerTerminal=recover(register);
let cap=go(empty,"power",route("cal","CH1"));while(cap.journal.length+recoveryCost(cap.state)<JOURNAL_MAX)cap=go(cap,["step",{action:"step-position",target:"CH1"}]);const capTerminal=recover(cap);assert.equal(capTerminal.journal.length,JOURNAL_MAX);
const fixtures={empty,cal,calTerminal,ch2,ch2Terminal,register,registerTerminal,cap,capTerminal},rows=[];
function exact(name,b,expected=null){const e=machine.parse(b.toString());assert.deepEqual(bytes(e),b);if(expected)assert.deepEqual(b,bytes(expected));rows.push({file:name,bytes:b.length,sha256:sha(b),power:e.state.power,route:e.state.route,selected:e.state.selected,receipt:e.state.receipt?.source??null,solverRevision:e.state.solverRevision,journal:e.journal.length});return e}
fs.mkdirSync(dir,{recursive:true});
if(mode==="generate"){for(const [name,e] of Object.entries(fixtures)){const n=label+"-fixture-"+name+".json",b=bytes(e);fs.writeFileSync(path.join(dir,n),b);exact(n,b,e)}}
else{
 const rd=n=>fs.readFileSync(path.join(dir,n));
 for(const [name,e] of Object.entries(fixtures)){const n=label+"-fixture-"+name+".json";exact(n,rd(n),e)}
 const cases={"manual-cal.json":null,"manual-ch2.json":null,"manual-register.json":null,"manual-terminal.json":null,"cap-terminal-session.json":capTerminal,"combined-prior-ch2.json":ch2,"combined-explicit-restored.json":ch2,"new-scope-record.json":empty,"keyboard-before.json":null,"keyboard-immediate.json":ch2,"keyboard-observed.json":ch2,"repair-immediate.json":ch2,"repair-observed.json":ch2,"new-before.json":null,"new-immediate.json":empty,"new-observed.json":empty,"gl-drift-prior.json":ch2,"gl-drift-peer-exact.json":ch2Terminal,"gl-drift-after-restore.json":ch2Terminal,"gl-drift-explicit-reload.json":ch2Terminal,"motion-loss-prior.json":null,"motion-loss-restored.json":null,"redraw-prior.json":ch2,"redraw-drift.json":ch2Terminal};
 const got={};for(const [n,e] of Object.entries(cases))got[n]=exact(n,rd(n),e);
 const peer=fs.readdirSync(dir).filter(n=>/^consent-.*-(writer|peer)\.json$/.test(n)||n==="consent-immediate-peer-echo.json").sort();assert.equal(peer.length,11);for(const n of peer)exact(n,rd(n));
 for(const v of ["node22","node24"])for(const k of ["ch2","ch2Terminal"])exact(v+"-browser-roundtrip-"+k+".json",rd(v+"-browser-roundtrip-"+k+".json"),fixtures[k]);
 assert.deepEqual(rd("motion-loss-prior.json"),rd("motion-loss-restored.json"));
 assert.deepEqual(rd("original-cal-reference.json"),original);assert.equal(sha(original),SOURCE.originalCal);
 const terminalState=got["manual-terminal.json"].state;assert(terminal(terminalState));
 const out=machine.report(terminalState);assert.equal(rd("modeled-trace.json").toString(),JSON.stringify(out));
 const receipt=JSON.parse(rd("dry-receipt.json"));assert.deepEqual(receipt,{schema:"bts.scope.dry-receipt.v1",sourceStation:"09-05",...terminalState.receipt,sourceFingerprints:SOURCE,flags:FLAGS});
 assert.equal(terminalState.receipt.route.fixture,"register");assert.equal(terminalState.receipt.source.sourceChannel,"A");assert.equal(terminalState.receipt.source.target,"CH1");
 const a=got["manual-cal.json"].state,b=got["manual-ch2.json"].state,d=got["manual-register.json"].state;
 assert.equal(a.receipt.route.fixture,"cal");assert.equal(b.receipt.source.sourceChannel,"CH2");assert.equal(b.receipt.source.target,"CH2");assert.equal(d.receipt.route.fixture,"register");
 assert(Math.abs(machine.report(d).summary.visibleDivisions-2)<1e-9);assert(Math.abs(1000*machine.report(d).summary.estimatedPeriodS/machine.report(d).settings.msPerDivision-5)<1e-8);
 assert.deepEqual(rd("damaged.utf16le.bin"),Buffer.from(forensicBytes("not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10))));assert.deepEqual(rd("repair-before.utf16le.bin"),rd("damaged.utf16le.bin"));
 assert.throws(()=>machine.parse(rd("tampered-session.json").toString()))
}
fs.writeFileSync(path.join(dir,label+"-"+mode+"-canonical-audit.json"),JSON.stringify({runtime:process.version,v8:process.versions.v8,mode,rows},null,2)+"\n");console.log(JSON.stringify({runtime:process.version,mode,rows}));
