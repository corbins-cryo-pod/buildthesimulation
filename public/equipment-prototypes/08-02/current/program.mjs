// 4523D (non-AD) program representation for source-informed interaction.
// Raw display settings are not physical force, ultrasonic power, duration,
// tail or tear distances. Only the current geometric teaching fixture's
// explicit search/loop values have authored metric meanings.
export const PROGRAM_SCHEMA='bts.ks4523d.program.v1';
export const PROGRAM_BANK_SCHEMA='bts.ks4523d.program-bank.v1';
export const MAX_PROGRAMS=200,MAX_CHANNELS=6,MAX_BANK_EVENTS=512;
export const RAW_LIMITS=Object.freeze({powerHundredth:999,timeTenth:99,forceTenth:99,tailTenth:99,tearTenth:99});
const COMMON=['powerHundredth','timeTenth','forceTenth'];
const MODES=['timeMode','tailMode'];
const DIRECTIONS=['up','down','left','right'];
const bad=m=>{throw Error(m);};
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function keys(o,wanted){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===wanted.length&&wanted.every(k=>Object.hasOwn(o,k));}
const dense=a=>Array.isArray(a)&&Array.from({length:a.length},(_,i)=>Object.hasOwn(a,i)).every(Boolean);
function search(v){if(!int(v,75,100)||(v-75)%5!==0)bad('Virtual search waypoint must be 75–100 µm in 5 µm steps.');return v;}
function loop(v){if(!Number.isFinite(v)||v<70||v>400)bad('Virtual loop apex must be 70–400 µm.');return v;}
function raw(key,v){if(v!==null&&!int(v,0,RAW_LIMITS[key]))bad('Invalid raw display value for '+key+'.');return v;}
function mode(v){if(v!==null&&!['short','long'].includes(v))bad('Select Short, Long or an unknown initial value.');return v;}
function channel(c){
 if(!keys(c,['searchUm',...COMMON]))bad('Invalid bond channel fields.');
 return {searchUm:search(c.searchUm),powerHundredth:raw('powerHundredth',c.powerHundredth),timeTenth:raw('timeTenth',c.timeTenth),forceTenth:raw('forceTenth',c.forceTenth)};
}
function wire(w){
 if(!keys(w,['channels','loopUm','tailTenth','tearTenth'])||!dense(w.channels)||w.channels.length<2||w.channels.length>MAX_CHANNELS)bad('Each programmed wire needs 2–6 bond channels.');
 return {channels:w.channels.map(channel),loopUm:loop(w.loopUm),tailTenth:raw('tailTenth',w.tailTenth),tearTenth:raw('tearTenth',w.tearTenth)};
}
export const channelCount=p=>p.wires.reduce((n,w)=>n+w.channels.length,0);
export function programConfig(p){
 if(!keys(p,['schema','mode','timeMode','tailMode','wires'])||p.schema!==PROGRAM_SCHEMA||p.mode!=='standard'||!dense(p.wires)||p.wires.length<1||p.wires.length>3)bad('Invalid 4523D Standard schedule.');
 const c={schema:PROGRAM_SCHEMA,mode:'standard',timeMode:mode(p.timeMode),tailMode:mode(p.tailMode),wires:p.wires.map(wire)};
 if(channelCount(c)>MAX_CHANNELS)bad('The 4523D has six program channels total.');
 return c;
}
export function createProgram(searchUm=[90,90],loopUm=160){
 return programConfig({schema:PROGRAM_SCHEMA,mode:'standard',timeMode:null,tailMode:null,wires:[{channels:searchUm.map(value=>({searchUm:value,powerHundredth:null,timeTenth:null,forceTenth:null})),loopUm,tailTenth:null,tearTenth:null}]});
}
export const simpleTwoContact=p=>p.wires.length===1&&p.wires[0].channels.length===2;
// Legacy first-wire geometry settings remain canonical for geometric cycle
// semantics. Synchronize explicit earlier controls without fabricating raw
// values. Any additional channels inherit the previous channel as §4.4.3
// documents; unsupported multi-wire execution is separately inhibited.
export function syncFirstWire(p,searches,loopUm){
 const c=programConfig(p),w=c.wires[0];if(!dense(searches)||searches.length<2||searches.length>6)bad('Invalid first-wire geometry schedule.');
 const prior=w.channels;w.channels=searches.map((value,i)=>({...prior[Math.min(i,prior.length-1)],searchUm:search(value)}));w.loopUm=loop(loopUm);return programConfig(c);
}
export const firstCursor=()=>({screen:'channel',wire:0,channel:0,field:'powerHundredth'});
export function cursorOf(p,c){
 const n=programConfig(p);
 if(c?.screen==='modes'){
  if(!keys(c,['screen','field'])||!MODES.includes(c.field))bad('Invalid operation mode cursor.');
  return {screen:'modes',field:c.field};
 }
 if(!keys(c,['screen','wire','channel','field'])||c.screen!=='channel'||!int(c.wire,0,n.wires.length-1))bad('Invalid channel cursor.');
 const w=n.wires[c.wire];
 if(!int(c.channel,0,w.channels.length-1)||!COMMON.includes(c.field)&&!(c.field==='tearTenth'&&c.channel===w.channels.length-1))bad('Cursor must select a common parameter or terminal tear.');
 return {...c};
}
const isLast=(p,c)=>c.screen==='channel'&&c.wire===p.wires.length-1&&c.channel===p.wires[c.wire].channels.length-1;
function nextChannel(p,c){
 if(c.channel<p.wires[c.wire].channels.length-1)return {...c,channel:c.channel+1,field:'powerHundredth'};
 if(c.wire<p.wires.length-1)return {screen:'channel',wire:c.wire+1,channel:0,field:'powerHundredth'};
 return {screen:'modes',field:'timeMode'};
}
function priorChannel(p,c){
 if(c.channel>0)return {...c,channel:c.channel-1,field:'forceTenth'};
 if(c.wire>0)return {screen:'channel',wire:c.wire-1,channel:p.wires[c.wire-1].channels.length-1,field:'forceTenth'};
 return c;
}
export function moveCursor(p,position,direction){
 const c=cursorOf(p,position);if(!DIRECTIONS.includes(direction))bad('Unknown keypad arrow.');
 if(c.screen==='modes'){
  if(direction==='up'&&c.field==='timeMode')return {screen:'channel',wire:p.wires.length-1,channel:p.wires.at(-1).channels.length-1,field:'forceTenth'};
  if(direction==='down'&&c.field==='timeMode')return {...c,field:'tailMode'};
  if(direction==='up'&&c.field==='tailMode')return {...c,field:'timeMode'};
  return c;
 }
 if(direction==='left'&&c.field==='tearTenth')return {...c,field:'forceTenth'};
 if(direction==='right'&&c.field==='forceTenth'&&c.channel===p.wires[c.wire].channels.length-1)return {...c,field:'tearTenth'};
 if(['left','right'].includes(direction))return c;
 // Dedicated Search/Loop/Tail fields are not entered by arrow navigation.
 const row=c.field==='tearTenth'?2:COMMON.indexOf(c.field);
 if(direction==='down')return row===2?nextChannel(p,c):{...c,field:COMMON[row+1]};
 return row===0?priorChannel(p,c):{...c,field:COMMON[row-1]};
}
function fieldRef(p,c){
 if(c.screen==='modes')return p;
 const w=p.wires[c.wire];return c.field==='tearTenth'?w:w.channels[c.channel];
}
export function setRaw(p,position,value){
 const n=programConfig(p),c=cursorOf(n,position),o=fieldRef(n,c);
 o[c.field]=c.screen==='modes'?mode(value):raw(c.field,value);return programConfig(n);
}
function changeRaw(value,delta,max){if(![-1,1].includes(delta))bad('Use plus or minus.');const q=value===null?(delta===1?1:0):value+delta;return Math.max(0,Math.min(max,q));}
export function editSelected(p,position,delta){
 const c=cursorOf(p,position),o=fieldRef(p,c);
 if(![-1,1].includes(delta))bad('Use plus or minus.');
 return setRaw(p,c,c.screen==='modes'?(delta===1?'long':'short'):changeRaw(o[c.field],delta,RAW_LIMITS[c.field]));
}
export function dedicatedDelta(p,position,field,delta){
 const n=programConfig(p),c=cursorOf(n,position);
 if(c.screen!=='channel'||![-1,1].includes(delta))bad('Choose a bond-channel screen and use a dedicated plus or minus key.');
 const w=n.wires[c.wire],ch=w.channels[c.channel],terminal=c.channel===w.channels.length-1;
 if(field==='search')ch.searchUm=search(ch.searchUm+delta*5);
 else if(field==='loop'&&terminal)w.loopUm=loop(w.loopUm+delta*10);
 else if(field==='tail'&&terminal)w.tailTenth=changeRaw(w.tailTenth,delta,RAW_LIMITS.tailTenth);
 else bad('Loop and Tail are available on the final channel of the selected wire.');
 return programConfig(n);
}
export function addStitch(p,position){
 const n=programConfig(p),c=cursorOf(n,position);
 if(!isLast(n,c)||channelCount(n)>=MAX_CHANNELS)bad('Select the final programmed bond channel and keep the six-channel limit.');
 const w=n.wires.at(-1);w.channels.push({...w.channels.at(-1)});
 return {config:programConfig(n),cursor:{screen:'channel',wire:n.wires.length-1,channel:w.channels.length-1,field:'powerHundredth'}};
}
export function addWire(p,position){
 const n=programConfig(p),c=cursorOf(n,position);
 if(!isLast(n,c)||channelCount(n)+2>MAX_CHANNELS)bad('Select the final programmed bond channel and leave two free channels.');
 const prior=n.wires.at(-1),last=prior.channels.at(-1);
 n.wires.push({channels:[{...last},{...last}],loopUm:prior.loopUm,tailTenth:prior.tailTenth,tearTenth:prior.tearTenth});
 return {config:programConfig(n),cursor:{screen:'channel',wire:n.wires.length-1,channel:0,field:'powerHundredth'}};
}
export function deleteSchedulePart(p,position){
 const n=programConfig(p),c=cursorOf(n,position);
 if(c.screen!=='channel')bad('Choose the programmed channel or extra wire to delete.');
 const w=n.wires[c.wire];
 if(w.channels.length>2){
  if(c.channel!==w.channels.length-1)bad('Select the last programmed stitch channel before deleting it.');
  w.channels.pop();
  return {config:programConfig(n),cursor:{...c,channel:w.channels.length-1,field:'powerHundredth'}};
 }
 if(n.wires.length<2)bad('Keep at least one two-contact wire schedule.');
 n.wires.splice(c.wire,1);return {config:programConfig(n),cursor:{screen:'channel',wire:Math.min(c.wire,n.wires.length-1),channel:0,field:'powerHundredth'}};
}
// The memory bank is instrument-owned, not part of a portable specimen.
// Slot 1–200 numbering is an explicit virtual convention. Raw config may
// include unknowns, and slot contents are never used to imply bond quality.
// Keep a bounded replayable save log; refuse at capacity rather than silently
// discard prior programs or histories. A separate explicit backup/compaction
// workflow may be added later. Storage and lease live outside this pure API.
export function emptyBank(){return {schema:PROGRAM_BANK_SCHEMA,revision:0,slots:[],events:[]};}
function bankEvent(slot,priorRevision,program,index){if(!int(slot,1,MAX_PROGRAMS)||!int(priorRevision,0,index-1))bad('Invalid virtual program slot identity.');return {index,slot,priorRevision,program:programConfig(program)};}
function applyBankEvent(slots,e){
 const previous=slots.get(e.slot);
 if((previous?.revision??0)!==e.priorRevision)bad('Program slot save does not descend from its prior revision.');
 slots.set(e.slot,{slot:e.slot,revision:e.index,program:programConfig(e.program)});
}
export function restoreBank(input){
 if(!keys(input,['schema','revision','slots','events'])||input.schema!==PROGRAM_BANK_SCHEMA||!dense(input.events)||!dense(input.slots)||input.events.length>MAX_BANK_EVENTS||input.slots.length>MAX_PROGRAMS||
  input.revision!==input.events.length)bad('Invalid instrument program bank.');
 const slots=new Map(),events=[];
 for(const [i,q] of input.events.entries()){
  if(!keys(q,['index','slot','priorRevision','program'])||q.index!==i+1)bad('Program bank event order is invalid.');
  const e=bankEvent(q.slot,q.priorRevision,q.program,i+1);applyBankEvent(slots,e);events.push(e);
 }
 const sorted=[...slots.values()].sort((a,b)=>a.slot-b.slot);
 if(sorted.length!==input.slots.length)bad('Stored slot count differs from replayed bank.');
 for(const [i,q] of input.slots.entries()){
  const expected=sorted[i];
  if(!keys(q,['slot','revision','program'])||q.slot!==expected.slot||q.revision!==expected.revision||
    JSON.stringify(programConfig(q.program))!==JSON.stringify(expected.program))bad('Stored slot differs from its saved program history.');
 }
 return {schema:PROGRAM_BANK_SCHEMA,revision:events.length,slots:sorted,events};
}
export function saveSlot(input,slot,configuration,expectedBankRevision,expectedSlotRevision){
 const bank=restoreBank(input);
 if(!int(slot,1,MAX_PROGRAMS)||bank.revision!==expectedBankRevision)bad('Stale virtual program bank or invalid slot.');
 if(bank.events.length>=MAX_BANK_EVENTS)bad('Program-bank history is full; export a backup before an explicit supported compaction.');
 const slots=new Map(bank.slots.map(s=>[s.slot,s])),prior=slots.get(slot)?.revision??0;
 if(expectedSlotRevision!==prior)bad('The selected slot changed; inspect the current value before overwriting.');
 const e=bankEvent(slot,prior,configuration,bank.revision+1);applyBankEvent(slots,e);
 return {schema:PROGRAM_BANK_SCHEMA,revision:e.index,slots:[...slots.values()].sort((a,b)=>a.slot-b.slot),events:[...bank.events,e]};
}
export function loadSlot(input,slot){
 if(!int(slot,1,MAX_PROGRAMS))bad('Choose virtual slot 1–200.');
 const bank=restoreBank(input),s=bank.slots.find(q=>q.slot===slot);
 if(!s)bad('The selected virtual program slot is empty.');
 return {slot:s.slot,revision:s.revision,program:programConfig(s.program)};
}
// Program witness for a physical receipt must be derived at the actual
// relevant contact, not from later machine settings or a mutable slot.
// Missing older evidence is null, never a retroactive default.
export function contactProgramWitness(p,index,slot=null){
 const c=programConfig(p);
 if(!simpleTwoContact(c)||![0,1].includes(index))bad('The physical fixture executes only one two-contact wire.');
 if(slot!==null&&(!keys(slot,['slot','revision'])||!int(slot.slot,1,MAX_PROGRAMS)||!int(slot.revision,1,MAX_BANK_EVENTS)))bad('Invalid included program slot witness.');
 const w=c.wires[0],ch=w.channels[index];
 return {schema:PROGRAM_SCHEMA,channel:index+1,mode:c.mode,timeMode:c.timeMode,tailMode:c.tailMode,sourceSlot:slot===null?null:{...slot},
  searchUm:ch.searchUm,powerHundredth:ch.powerHundredth,timeTenth:ch.timeTenth,forceTenth:ch.forceTenth,
  loopUm:w.loopUm,tailTenth:w.tailTenth,tearTenth:w.tearTenth,calibrated:false};
}
