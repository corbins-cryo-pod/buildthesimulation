// Independent exact canonical candidate fixture generation/replay for pinned Node runtimes.
// Never seed browser product raw except explicit source-bound fixture import via trusted consent.
import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import assert from "node:assert/strict";
import * as M from "../../../public/equipment-prototypes/05-07/current/solver.mjs";
import {makeStation,terminal,recoveryPlan,recoveryCost,JOURNAL_MAX} from "../../../public/equipment-prototypes/05-07/current/state.mjs";
const [mode,label,dir]=process.argv.slice(2);assert(["generate","verify"].includes(mode)&&["node22","node24"].includes(label)&&dir);
const source=path.resolve(import.meta.dirname,"../../../public/equipment/05-07"),read=n=>fs.readFileSync(path.join(source,n)),j=n=>JSON.parse(read(n)),station=makeStation(M,j("coupon-example.json"),j("keithley-setup.json"),j("contact-example.json"),j("open-example.json"),j("settled-volts.json"));
const make=()=>station.make(),go=(e,...a)=>a.reduce((s,v)=>Array.isArray(v)?station.append(s,...v):station.append(s,v),e),ready=(e=make())=>go(e,"shield","drawer","load","drawer","shield","connect"),landed=(e=make())=>go(ready(e),["land",0],["land",1]),recover=e=>recoveryPlan(e.state).reduce((s,v)=>go(s,v),e);
const mounted=go(landed(),"run"),terminalRecord=recover(mounted),open=go(ready(),["tip",{index:0,xM:-.0005,yM:0,gapM:.000001}],["land",1],"run"),miss=go(ready(),["miss",0],["land",0],["land",1],"run"),compliance=go(landed(),["source",1],"run"),typed=go(landed(),["source",2],"run");
let cap=go(ready(),["stage",{xM:.001,yM:-.002,thetaRad:.03}],["aim",0],["aim",1],["land",0],["land",1]);while(cap.journal.length+recoveryCost(cap.state)<JOURNAL_MAX-2)cap=go(cap,["contactOhm",0]);cap=go(cap,"hold");const capTerminal=recover(go(cap,"release"));assert.equal(capTerminal.journal.length,128);assert(terminal(capTerminal.state));
const fixtures={mounted,terminal:terminalRecord,open,miss,compliance,typed,cap,capTerminal},sha=b=>crypto.createHash("sha256").update(b).digest("hex"),bytes=e=>Buffer.from(JSON.stringify(e)),rows=[];
function exact(name,data,expected){const raw=Buffer.isBuffer(data)?data:Buffer.from(data);const e=station.parse(raw.toString());assert.deepEqual(raw,bytes(e),name);if(expected)assert.deepEqual(raw,bytes(expected),name);rows.push({file:name,bytes:raw.length,sha256:sha(raw),revision:e.state.report?.revision??null,custody:e.state.custody,physicalRevision:e.state.physicalMaterialRevision})}
fs.mkdirSync(dir,{recursive:true});
if(mode==="generate"){for(const [name,e] of Object.entries(fixtures)){const filename=label+"-fixture-"+name+".json",raw=bytes(e);exact(filename,raw,e);fs.writeFileSync(path.join(dir,filename),raw)}}
else{
 for(const [name,e] of Object.entries(fixtures)){const fn=label+"-fixture-"+name+".json";exact(fn,fs.readFileSync(path.join(dir,fn)),e)}
 const expected={"mounted-session.json":mounted,"terminal-session.json":terminalRecord,"open-session.json":open,"miss-session.json":miss,"compliance-session.json":compliance,"typed-session.json":typed,"cap-terminal-session.json":capTerminal,"combined-prior-mounted.json":mounted,"combined-explicit-restored.json":mounted};
 for(const ver of ["node22","node24"]){expected[ver+"-browser-roundtrip-mounted.json"]=mounted;expected[ver+"-browser-roundtrip-terminal.json"]=terminalRecord}
 for(const [n,e] of Object.entries(expected))exact(n,fs.readFileSync(path.join(dir,n)),e);
 for(const n of ["rotated-session.json","newly-started-session.json","motion-loss-prior.json","motion-loss-restored.json"])exact(n,fs.readFileSync(path.join(dir,n)),n==="newly-started-session.json"?make():null);
 assert.deepEqual(fs.readFileSync(path.join(dir,"motion-loss-prior.json")),fs.readFileSync(path.join(dir,"motion-loss-restored.json")));
 const peer=fs.readdirSync(dir).filter(n=>/^consent-.*-(writer|peer)\.json$/.test(n)||n==="consent-immediate-peer-echo.json").sort();assert.equal(peer.length,11);for(const n of peer)exact(n,fs.readFileSync(path.join(dir,n)));
 const r=fs.readFileSync(path.join(dir,"contact-report.json")),csv=fs.readFileSync(path.join(dir,"contact.csv")),wave=fs.readFileSync(path.join(dir,"maintained-settled-volts.json")),rec=JSON.parse(fs.readFileSync(path.join(dir,"report-receipt.json")));
 assert.deepEqual(r,bytes(mounted.state.report));assert.equal(csv.toString(),M.csv(mounted.state.report));assert.deepEqual(wave,bytes(M.waveform(mounted.state.report)));assert.equal(rec.exactReportSHA256,sha(r));assert.equal(rec.exactCSVSHA256,sha(csv));assert.equal(rec.exactWaveformSHA256,sha(wave));assert.deepEqual(rec.originalResult,mounted.state.report);assert.deepEqual(rec.flags,mounted.state.flags);
 const typedWave=fs.readFileSync(path.join(dir,"typed-settled-volts.json"));assert.deepEqual(typedWave,bytes(M.waveform(typed.state.report)));assert.deepEqual(JSON.parse(typedWave),j("settled-volts.json"));
 assert.throws(()=>station.parse(fs.readFileSync(path.join(dir,"tamper.json"),"utf8")));
 const damaged=Buffer.from("not JSON "+String.fromCharCode(0xd800,0,0xdc00,13,10),"utf16le");assert.deepEqual(fs.readFileSync(path.join(dir,"damaged.utf16le.bin")),damaged);
}
const evidence={runtime:process.version,v8:process.versions.v8,mode,rows};fs.writeFileSync(path.join(dir,label+"-"+mode+"-canonical-audit.json"),JSON.stringify(evidence,null,2)+"\n");console.log(JSON.stringify(evidence));
