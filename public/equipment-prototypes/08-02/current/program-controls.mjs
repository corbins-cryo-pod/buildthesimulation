// Pure 4523D programme-screen and physical key control semantics.
// No storage, machine calibration or specimen mutation happens here.
// Session/store owns durable bank operations; virtual fixture owns geometry.
import {PROGRAM_SCHEMA,MAX_PROGRAMS,MAX_BANK_EVENTS,createProgram,programConfig,syncFirstWire,firstCursor,cursorOf,moveCursor,editSelected,setRaw,dedicatedDelta,addStitch,addWire,deleteSchedulePart,channelCount,simpleTwoContact,contactProgramWitness} from './program.mjs';
const bad=m=>{throw Error(m);};
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const keys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
function sourceSlot(x){
 if(x===null)return null;
 if(!keys(x,['slot','revision'])||!int(x.slot,1,MAX_PROGRAMS)||!int(x.revision,1,MAX_BANK_EVENTS))bad('Invalid loaded virtual program slot.');
 return {slot:x.slot,revision:x.revision};
}
const DIALOGS=[null,'stitch','save','load'];
export function programSnapshot(x){
 if(!keys(x,['config','cursor','view','dialog','slot','sourceSlot'])||!['status','edit'].includes(x.view)||!DIALOGS.includes(x.dialog)||!int(x.slot,1,MAX_PROGRAMS))bad('Invalid program screen state.');
 const config=programConfig(x.config),cursor=cursorOf(config,x.cursor),slot=sourceSlot(x.sourceSlot);
 if(x.dialog!==null&&x.view!=='edit')bad('A program confirmation requires its visible editor.');
 return {config,cursor,view:x.view,dialog:x.dialog,slot:x.slot,sourceSlot:slot};
}
export function programScreen(s,panel){
 if(s.program)return programSnapshot(s.program);
 const config=createProgram(panel.searchUm,s.apex);
 return {config,cursor:{...firstCursor(),channel:panel.channel},view:panel.stitchPending?'edit':'status',dialog:panel.stitchPending?'stitch':null,slot:1,sourceSlot:null};
}
function sameConfig(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function reconfigure(p,config,cursor=p.cursor){
 return {...p,config:programConfig(config),cursor:cursorOf(config,cursor),sourceSlot:sameConfig(config,p.config)?p.sourceSlot:null};
}
function panelPatch(p,screen){
 const c=screen.cursor,first=screen.config.wires[0];
 return {...p,searchUm:first.channels.map(ch=>ch.searchUm),stitchCount:first.channels.length-2,
  stitchPending:screen.dialog==='stitch',channel:c.screen==='channel'&&c.wire===0?c.channel:Math.min(p.channel,first.channels.length-1)};
}
function result(s,panel,p,notice){const program=programSnapshot(p);return {patch:{program,panel:panelPatch(panel,program),apex:program.config.wires[0].loopUm,result:null},notice};}
const lastChannel=(p,c=p.cursor)=>c.screen==='channel'&&c.wire===p.config.wires.length-1&&c.channel===p.config.wires.at(-1).channels.length-1;
export function programBusy(s){return !!s.program?.dialog;}
export function programExecutable(s,panel){return !s.program||!s.program.dialog&&simpleTwoContact(programScreen(s,panel).config);}
export function programTransition(s,a,panel){
 let p=programScreen(s,panel);
 if(s.phase!=='reset'||s.assembly.pending)bad('Park the head and finish or cancel the tentative contact before editing the program.');
 if(a.type==='programAdopt'){
  if(s.mounted||s.assembly.bonds.length||s.program)bad('Adopt a working program only for a new unseated sample.');
  const config=programConfig(a.config);p={...p,config,cursor:firstCursor(),sourceSlot:sourceSlot(a.sourceSlot),view:'status'};
  return result(s,panel,p,'Current instrument working program explicitly adopted for this new sample.');
 }
 if(!s.power)bad('Power on before programming the virtual instrument.');
 if(a.type==='programSave'||a.type==='programLoad'){
  const save=a.type==='programSave',expectedDialog=save?'save':'load';
  if(p.dialog!==expectedDialog||a.slot!==p.slot)bad('Confirm the selected program slot on its visible screen.');
  const saved=sourceSlot({slot:a.slot,revision:a.slotRevision}),config=programConfig(a.config);
  if(save&&!sameConfig(config,p.config))bad('The saved configuration must match the current program.');
  p={...p,config,cursor:save?p.cursor:firstCursor(),dialog:null,view:'edit',sourceSlot:saved};
  return result(s,panel,p,'Virtual program '+(save?'saved to':'loaded from')+' slot '+a.slot+' (raw display settings; no hardware calibration).');
 }
 if(a.type!=='programKey')bad('Unknown program control.');
 const k=a.key;
 if(!['up','down','left','right','plus','minus','setRaw','search','loop','tail','add','stitch','save','load','enter','escape','status'].includes(k))bad('Unknown physical programming key.');
 if(p.dialog){
  if(k==='escape')return result(s,panel,{...p,dialog:null},'Program confirmation canceled.');
  if(p.dialog==='stitch'&&k==='enter'){
   const r=addStitch(p.config,p.cursor);return result(s,panel,{...reconfigure(p,r.config,r.cursor),dialog:null},'Stitch channel copied from previous parameters. Multi-contact physical execution remains unavailable.');
  }
  if(['save','load'].includes(p.dialog)&&['plus','minus'].includes(k)){
   const slot=Math.max(1,Math.min(MAX_PROGRAMS,p.slot+(k==='plus'?1:-1)));
   return result(s,panel,{...p,slot},'Virtual memory slot '+slot+' selected.');
  }
  // Explicit accessible slot selection is not silently a memory write.
  if(['save','load'].includes(p.dialog)&&k==='setRaw'){
   if(!int(a.value,1,MAX_PROGRAMS))bad('Choose virtual program slot 1–200.');
   return result(s,panel,{...p,slot:a.value},'Virtual memory slot '+a.value+' selected.');
  }
  if(['save','load'].includes(p.dialog)&&k==='enter')bad('SAVE/LOAD confirmation requires the station memory transaction, not a geometric action.');
  bad('Confirm or escape the visible programming prompt first.');
 }
 if(k==='status')return result(s,panel,{...p,view:'status'},'Virtual operating status screen.');
 if(k==='save'||k==='load')return result(s,panel,{...p,view:'edit',dialog:k},(k==='save'?'Save to':'Load from')+' virtual program slot '+p.slot+'? Select slot then ENTER or ESC.');
 if(k==='enter')bad('No program confirmation is pending.');
 if(k==='escape'){
  if(simpleTwoContact(p.config))return result(s,panel,{...p,view:'status'},'Virtual operating status screen.');
  const r=deleteSchedulePart(p.config,p.cursor);return result(s,panel,{...reconfigure(p,r.config,r.cursor),view:'edit'},'Selected extra programmed stitch or wire removed.');
 }
 if(k==='stitch'){
  if(!lastChannel(p)||channelCount(p.config)>=6)bad('Select the last programmed bond channel and keep the six-channel limit.');
  return result(s,panel,{...p,view:'edit',dialog:'stitch'},'Copy previous parameters to one new stitch channel? ENTER or ESC.');
 }
 if(k==='add'){
  const r=addWire(p.config,p.cursor);return result(s,panel,{...reconfigure(p,r.config,r.cursor),view:'edit'},'Two more wire channels programmed. Multiple-wire physical execution remains unavailable.');
 }
 if(['up','down','left','right'].includes(k)){
  const cursor=moveCursor(p.config,p.cursor,k);return result(s,panel,{...p,cursor,view:'edit'},'Program cursor: '+cursor.field+'.');
 }
 if(['plus','minus','setRaw'].includes(k)){
  const config=k==='setRaw'?setRaw(p.config,p.cursor,a.value):editSelected(p.config,p.cursor,k==='plus'?1:-1);
  return result(s,panel,{...reconfigure(p,config),view:'edit'},'Selected raw program field changed; not a calibrated hardware setting.');
 }
 if(['search','loop','tail'].includes(k)){
  const config=dedicatedDelta(p.config,p.cursor,k,a.delta);
  return result(s,panel,{...reconfigure(p,config),view:'edit'},k==='tail'?'Raw Tail setting recorded; physical feed/tear calibration is not modeled.':'Selected virtual geometry waypoint changed.');
 }
 bad('Unknown programming operation.');
}
// Legacy verified control actions continue to replay identically. Once a
// program screen exists, keep its first-wire teaching geometry synchronized
// while never fabricating raw process fields or changing later wire settings.
export function syncLegacyProgram(before,after,a,beforePanel,afterPanel){
 if(!before.program)return after;
 let p=programScreen(before,beforePanel);
 const config=syncFirstWire(p.config,afterPanel.searchUm,after.apex);
 let cursor=p.cursor,view=p.view,dialog=p.dialog;
 if(cursor.screen==='channel'&&cursor.wire===0&&cursor.channel>=config.wires[0].channels.length)cursor={...cursor,channel:config.wires[0].channels.length-1,field:'powerHundredth'};
 if(a.type==='channelStep'){cursor={...firstCursor(),channel:afterPanel.channel};view='status';}
 if(a.type==='stitchRequest'){cursor={...firstCursor(),channel:afterPanel.channel};dialog='stitch';view='edit';}
 if(['stitchConfirm','stitchEscape','cancel','panelReset'].includes(a.type))dialog=null;
 if(a.type==='power'&&!after.power)dialog=null;
 if(!dialog&&['press','manualStart','manualMode','cancel','panelReset','toolLifter'].includes(a.type))view='status';
 p={...reconfigure(p,config,cursor),view,dialog};
 return {...after,program:programSnapshot(p)};
}
export function processContact(s,panel,index){
 const p=programScreen(s,panel);
 return contactProgramWitness(p.config,index,p.sourceSlot);
}
export function processReceipts(s){
 const source=s.programWitnesses;
 if(source!==undefined)return source;
 // Old runs explicitly have no raw per-contact evidence. Preserve geometry
 // and stable receipt identity without retrospectively claiming defaults.
 return s.assembly.bonds.map(b=>({bondId:b.bondId,first:null,second:null}));
}
