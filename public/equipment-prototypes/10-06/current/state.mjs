// Original P-1000 documentary model and fictional oversized dry solid gauge only.
// All canonical values are authored drawing inputs, never a fabrication result.
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}, req=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const SOURCE=freeze({"model":"c569df3be9cfda50e5b62ac41eb6427d9babf3330b580a215873cee99d2f21ad","solver":"305b5493f9c0572dd385dce2d3a526b02a4eb1d9984ccb3ace0317cd1b1859fb","archive":"17391a2dc5940b790d009a0f6ae8db279359107e7822ea72a7563eef6873f867","descriptor":"84e45edd105e5d41cf4462988c03ce9650b047cad2d40480c6a20c8c3cbc72ff","history":"1fbc3fff0b5379bf78a830147ffa4161ffa1b30571dea8295101761f1d04df36","historyDecoded":"ac14a94e3e4561de4ea451e6a5f8b65fc9ad485763db64e55a58059cc58bc192"});
export const SCHEMA="bts.p1000.dry-gauge-input-journal.v1",ID="10-06.P1000.DRY.GEOMETRY",SAMPLE="P1000-INERT-GAUGE-01",JOURNAL_MAX=128,RAW_MAX=65536;
const DEFAULT=freeze({coverOpen:false,lengthMm:120,diameterMm:6,centerMm:0});
export const SETTINGS=freeze(["lengthMm","diameterMm","centerMm"]);
export const BANDS=freeze([[-55,-41],[41,55]]);
function valueOK(k,v){return typeof v==="number"&&Number.isFinite(v)&&!Object.is(v,-0)&&(k==="lengthMm"?[100,120,140].includes(v):k==="diameterMm"?[4,6,8].includes(v):k==="centerMm"&&Math.abs(v)<=16)}
function settingsOK(s){return !!s&&eq(Object.keys(s),Object.keys(DEFAULT))&&typeof s.coverOpen==="boolean"&&SETTINGS.every(k=>valueOK(k,s[k]))}
function checkpoint(s){return !!s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=JOURNAL_MAX&&settingsOK(s.settings)&&Number.isSafeInteger(s.checkCount)&&s.checkCount>=0&&s.checkCount<=s.revision&&(!s.settings.coverOpen||s.revision<=JOURNAL_MAX-1)&&(s.checkRevision===null||s.settings.coverOpen&&s.checkCount>0&&Number.isSafeInteger(s.checkRevision)&&s.checkRevision>=1&&s.checkRevision<=s.revision)}
export const terminal=s=>checkpoint(s)&&!s.settings.coverOpen;
export function reserve(s){return checkpoint(s)?(s.settings.coverOpen?1:0):null}
function validRecord(M,s,checkCount){const p={id:SAMPLE,revision:1+checkCount,coverOpen:s.coverOpen,lengthMm:s.lengthMm,diameterMm:s.diameterMm,centerMm:s.centerMm},r=M.check(p),g=r.geometry;
 req(r.schema==="bts.inert-gauge-fit.v1"&&r.source==="simulated"&&r.sampleId===SAMPLE&&r.revision===p.revision&&r.instrumentId==="10-06"&&r.state==="non-operational-visualization"&&r.units==="mm"&&r.coverOpen===s.coverOpen,"Original dry report identity differs");
 const ends=[s.centerMm-s.lengthMm/2,s.centerMm+s.lengthMm/2],overlap=BANDS.map(([a,b])=>Math.max(0,Math.min(b,ends[1])-Math.max(a,ends[0]))),margin=7-s.diameterMm;
 req(g.rodLengthMm===s.lengthMm&&g.rodDiameterMm===s.diameterMm&&g.rodCenterMm===s.centerMm&&eq(g.rodIntervalMm,ends)&&eq(g.bandIntervalsMm,BANDS)&&g.minOverlapMm===8&&eq(g.overlapMm,overlap)&&g.gaugeDiameterMm===7&&g.diametricalMarginMm===margin&&g.fits===(margin>=0&&overlap.every(x=>x>=8)),"Original interval geometry differs");
 return freeze(r)
}
export function makeStation(M,archive,descriptor){
 req(eq(M.initial(),{id:SAMPLE,revision:1,...DEFAULT})&&eq(M.BANDS,BANDS)&&M.MIN_OVERLAP_MM===8&&M.GAUGE_DIAMETER_MM===7&&eq(Object.keys(M.interactions),["Cover_handle","Cover_front_rail","Dry_band_left","Dry_band_right"])&&Object.values(M.interactions).every((x,i)=>x.action===(i<2?"cover":"check")),"Original dry source identity differs");
 req(descriptor.units==="m"&&eq(descriptor.sizeM,[.5305,.297,.3725])&&descriptor.meshes===81&&descriptor.triangles===13235&&descriptor.bytes===717648&&eq(descriptor.cover,{node:"Visual_cover_hinge",axis:"X",visualAngleRad:[-1.35,0]})&&eq(Object.keys(descriptor.interaction),Object.keys(M.interactions)),"Original documentary descriptor differs");
 const original=validRecord(M,{...DEFAULT,coverOpen:true},1);req(eq(original,archive)&&original.geometry.fits&&eq(original.geometry.overlapMm,[14,14])&&original.geometry.diametricalMarginMm===1,"Original archived dry witness differs");
 const make=()=>freeze({schema:SCHEMA,id:ID,source:SOURCE,state:{revision:0,settings:{...DEFAULT},checkCount:0,checkRevision:null},journal:[]});
 function append(e,type,p=null){
  req(e?.schema===SCHEMA&&e.id===ID&&e.source===SOURCE&&Array.isArray(e.journal)&&checkpoint(e.state)&&e.journal.length===e.state.revision&&e.journal.length<JOURNAL_MAX,"Journal full or invalid checkpoint; explicit closed replacement available");
  const old=e.state,c={...old.settings},revision=old.revision+1;let checkCount=old.checkCount,checkRevision=null,stored=p;
  if(type==="cover"){
   req(p===null,"One authored visual cover toggle");const v=M.act({id:SAMPLE,revision:1+checkCount,...c},"cover");req(v.coverOpen===!c.coverOpen,"Original visual state differs");c.coverOpen=v.coverOpen;
  }else if(type==="set"){
   req(Array.isArray(p)&&p.length===2&&SETTINGS.includes(p[0])&&valueOK(p[0],p[1]),"Unsupported fictional drawing value");req(c[p[0]]!==p[1],"Drawing unchanged");c[p[0]]=p[1];stored=[p[0],p[1]];
  }else if(type==="check"){
   req(p===null&&c.coverOpen,"Open the authored visual cover to inspect the dry gauge.");
   const v=M.act({id:SAMPLE,revision:1+checkCount,...c},"check");checkCount++;req(v.revision===1+checkCount,"Original report sequence differs");validRecord(M,c,checkCount);checkRevision=revision;
  }else throw Error("Only the declared dry documentary inputs are supported");
  req(!c.coverOpen||revision<=JOURNAL_MAX-1,"Retain one journal slot to close the visual cover; close before other actions");
  const state={revision,settings:c,checkCount,checkRevision};req(checkpoint(state),"Invalid dry documentary checkpoint");
  return freeze({...e,state,journal:[...e.journal,{seq:revision,type,p:stored}]})
 }
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Bounded canonical input required");const q=JSON.parse(raw);req(q&&q.schema===SCHEMA&&q.id===ID&&Array.isArray(q.journal)&&q.journal.length<=JOURNAL_MAX,"Unknown portable dry gauge record");let e=make();for(const j of q.journal){req(j&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.p)}req(JSON.stringify(e)===raw,"Exact canonical input and source identity differ");return e}
 const memo=new WeakMap();function derive(e){if(memo.has(e))return memo.get(e);const s=e.state;let record=null,error=null;if(s.checkRevision!==null){try{record=validRecord(M,s.settings,s.checkCount)}catch(err){error=err.message}}const d=freeze({schema:"bts.p1000.runtime-dry-geometry.v1",source:SOURCE,reviewRevision:s.revision,checkRequestRevision:s.checkRevision,settings:{...s.settings},record,error,archiveDefaultExact:true,flags:{actualInstrumentOperation:false,glassOrCapillary:false,pipetteFabrication:false,pullingOrHeating:false,physicalContact:false,physicalClearance:false,actualMeasurement:false,hardwareCalibration:false,actualBiologicalSpecimen:false,downstreamHandoff:false},note:"Original fictional solid-rod interval arithmetic, not an actual contact, clamp, physical clearance or fabricated result. The input journal is canonical; the current report is derived."});memo.set(e,d);return d}
 return Object.freeze({make,append,parse,derive,canAct(e,t,p=null){try{append(e,t,p);return true}catch{return false}},archiveExact:true})
}

