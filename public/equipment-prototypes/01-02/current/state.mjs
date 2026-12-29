// Typed, input-only canonical wrapper. Original uniform finite-volume solver
// remains byte-for-byte unchanged; derived field reports never become authority.
export const SCHEMA="bts.multiphysics.dry-current.v1",JOURNAL_MAX=96;
export const SOURCE=Object.freeze({model:"1d5149c4a0bfbd063b30ccd731423e83b61c9e30c377b09470fc5d349a5c11fa",solver:"43b5e962ea2f80b8f9fca20b79f6ffcc0da9df21604799ee71a274588a61a949",archive:"650c4d8725432479a3c42ae04fba917adb83362405062ad08a5b8d04b0756045",plan:"27c9cc687af514c7f6068a92cbed785a85892fa7ae6bea779183d0b1faab234d",verification:"cfbdf127ed7a0a44b3fd70d1f8e2d241af9f8a2c196cc9b29070c0f36f93930f",interactions:"e7c4ce021a2a44e3b7ae5ea99bbd8587fdeb623bbc8bbc03fc182694aa86c785",historical:"f6de5f50df46f3f50c0f1f17eb5766379d5c209a0c9a62cde40276da2f6d435d",historicalDecoded:"8bf44ec4816e8d640bdbc54655fceda9451f3bfeb0b2203390ebd1245f790b8a"});
export const FLAGS=Object.freeze({authoredDryTeaching:true,manufactured:false,vendorSoftware:false,uniformInertSlab:true,biologicalModel:false,realOutput:false,measuredHardware:false,physicalClearance:false,deviceSafety:false,crossStation:false,arbitraryMesh:false});
export const FIELDS=Object.freeze(["lengthMm","heightMm","depthMm","sigmaSm","leftV","rightV","nx"]),GRIDS=Object.freeze([8,16,32,64]);
export const terminal=s=>!!s;
const req=(v,m)=>{if(!v)throw Error(m)},exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};
const number=x=>Number.isFinite(x)&&!Object.is(x,-0);
export function validateConfig(M,c){
 req(c&&Object.keys(c).join()==="sampleId,"+FIELDS.join(",")&&c.sampleId==="uniform-slab-01"&&FIELDS.every(k=>number(c[k])),"Use the original named uniform slab and finite typed inputs");
 M.validate(c);return c;
}
export function analytic(c){const L=c.lengthMm/1000,A=(c.heightMm/1000)*(c.depthMm/1000),delta=c.leftV-c.rightV;return {lengthM:L,areaM2:A,deltaV:delta,currentA:c.sigmaSm*A*delta/L,centerV:(c.leftV+c.rightV)/2,electricXVm:delta/L,currentDensityAm2:c.sigmaSm*delta/L}}
export function centerRow(r){if(!r)return [];const n=r.mesh.nx+1,j=Math.floor(r.mesh.ny/2);return r.points.slice(j*n,(j+1)*n)}
// Scientific acceptance compares against original authored analytic arithmetic
// bounds, not raw equivalence or a tolerance on journal bytes.
export function verifyArchive(M,a){const d=M.defaults(),r=M.solve(d,0),q=analytic(d);req(a&&a.schema===M.schema&&a.sampleId===d.sampleId&&a.deviceId==="01-02"&&a.kind==="simulated"&&a.inputRevision===0&&a.revision===1&&exact(a.configuration,d)&&a.provenance.measuredHardware===false,"Original archive identity changed");
 req(a.mesh.nx===16&&a.mesh.ny===8&&a.points.length===136&&a.study.map(x=>x.nx).join()==="8,16,32","Original archive mesh changed");
 for(const x of [a,r]){req(Math.abs(x.total.currentA-q.currentA)<1e-7&&Math.abs(x.total.centerV-q.centerV)<1e-7&&x.study.every(y=>y.currentErrorA<1e-7&&y.maxPotentialErrorV<1e-7),"Original analytic reference failed");
 req(x.points.every(p=>Math.abs(p.electricXVm-q.electricXVm)<1e-6&&Math.abs(p.currentDensityAm2-q.currentDensityAm2)<1e-6),"Original field reference failed")}
 return {archiveMatchesRuntime:exact(a,r)};
}
export function makeStation(M,archive){
 const reference=verifyArchive(M,archive);
 const initial=()=>({config:validateConfig(M,M.defaults()),configRevision:0,solverRevision:0,solvedConfigRevision:null,inputRevision:null});
 const env=(journal,state)=>freeze({schema:SCHEMA,station:"01-02",source:SOURCE,flags:FLAGS,journal,state}),make=()=>env([],initial());
 const cache=new WeakMap(),results=new Map();
 function solve(config,inputRevision){const key=JSON.stringify([config,inputRevision]);if(results.has(key))return results.get(key);const r=freeze(M.solve(config,inputRevision));if(results.size>=192)results.delete(results.keys().next().value);results.set(key,r);return r}
 function advance(s,type,p){
  if(type==="run"){req(p===null,"Solve has no extra input");const report=solve(s.config,s.solverRevision);req(report.inputRevision===s.solverRevision&&report.revision===s.solverRevision+1,"Original solver revision changed");const n={...s,solverRevision:report.revision,solvedConfigRevision:s.configRevision,inputRevision:report.inputRevision};cache.set(n,freeze(report));return n}
  let c={...s.config};
  if(type==="set"){req(p&&Object.keys(p).join()===FIELDS.join(",")&&FIELDS.every(k=>number(p[k])),"Every setting needs a finite typed value");for(const k of FIELDS)c[k]=p[k]}
  else if(type==="grid"){req(p===null,"Grid has no extra input");c.nx=GRIDS[(GRIDS.indexOf(c.nx)+1)%GRIDS.length]}
  else if(type==="reverse"){req(p===null,"Polarity reversal has no extra input");[c.leftV,c.rightV]=[c.rightV,c.leftV]}
  else throw Error("Unknown slab event");
  validateConfig(M,c);req(!exact(c,s.config),"No change to the original slab settings");
  return {...s,config:c,configRevision:s.configRevision+1,solvedConfigRevision:null,inputRevision:null};
 }
 function replay(j){req(Array.isArray(j)&&j.length<=JOURNAL_MAX,"Invalid bounded journal");let s=initial();for(let i=0;i<j.length;i++){const e=j[i];req(e&&exact(e,{seq:i+1,type:e.type,p:e.p}),"Invalid journal row");s=advance(s,e.type,e.p)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=300000,"Invalid record text");const e=JSON.parse(raw),s=replay(e.journal),q=env(copy(e.journal),s);req(raw===JSON.stringify(q)&&exact(e,q),"Canonical replay bytes or provenance differs");return q}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; export before explicit new record");const next=advance(old.state,type,p);return env([...old.journal,{seq,type,p:copy(p)}],next)}
 function report(s){if(s.solvedConfigRevision!==s.configRevision||s.inputRevision===null)return null;if(!cache.has(s)){const r=solve(s.config,s.inputRevision);req(r.revision===s.solverRevision,"Derived solver revision differs");cache.set(s,freeze(r))}return cache.get(s)}
 return Object.freeze({make,parse,append,report,csv:s=>{const r=report(s);req(r,"Solve the current configuration first");return M.csv(r)},reference:Object.freeze(reference)});
}
