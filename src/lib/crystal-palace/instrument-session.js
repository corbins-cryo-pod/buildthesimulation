// The same simulation clock drives live operation and recovery. Equipment jobs
// use both animation frames and JS timers (for example AFM raster acquisition).
export const stepMs=40;
export function createInstrumentClock() {
  let step=0,started=false,nextTimer=-1;
  const timers=new Map();
  function install(win) {
    Object.defineProperty(win.performance,'now',{value:()=>100+step*stepMs,configurable:true});
    for(const [set,clear,repeats] of [['setTimeout','clearTimeout',false],['setInterval','clearInterval',true]]){
      const originalSet=win[set].bind(win),originalClear=win[clear].bind(win);
      win[set]=(callback,delay,...args)=>{
        // Let the loader schedule browser tasks before the scene is ready.
        if((!started&&!repeats)||typeof callback!=='function')return originalSet(callback,delay,...args);
        const interval=Math.max(1,Math.ceil((Number(delay)||0)/stepMs)),id=nextTimer--;
        timers.set(id,{next:step+interval,interval,repeats,callback:()=>callback.apply(win,args)});
        return id;
      };
      win[clear]=id=>{if(id<0)timers.delete(id);else originalClear(id);};
    }
  }
  function advance() {
    step++;
    for(const [id,timer] of timers)if(timer.next<=step){
      if(timer.repeats)timer.next+=timer.interval;else timers.delete(id);
      timer.callback();
    }
  }
  return {install,start(){started=true;},advance,get step(){return step;}};
}

import {benchPrefix as prefix} from './instrument-definitions.js';
export function savedBenchIds(storage){
  const ids=new Set();
  try{
    for(let index=0;index<storage?.length;index++){
      const key=storage.key(index);
      if(key?.startsWith(prefix))ids.add(key.slice(prefix.length));
    }
  }catch{}
  return ids;
}
function validEvents(events,end) {
  if(!Number.isSafeInteger(end)||end<0||!Array.isArray(events))return false;
  let previous=0;
  return events.every(event=>{
    if(!Array.isArray(event))return false;
    const [step,type,hand,...data]=event;
    if(!Number.isSafeInteger(step)||step<previous||step>end || (hand!==0&&hand!==1))return false;
    previous=step;
    if(type==='release')return data.length===1&&typeof data[0]==='boolean';
    if(type==='panel')return data.length===1&&typeof data[0]==='string';
    if(type!=='part'||!data.slice(0,6).every(Number.isFinite))return false;
    return data.length>=6&&data.length<=8&&data.slice(6).every(value=>typeof value==='boolean');
  });
}
export function createBenchSave(id,revision,storage,onError) {
  const key=prefix+id;
  let events=[],end=0,previous=null,failed=false;
  function warn(message){if(!failed)onError?.(message);failed=true;}
  try{
    previous=storage?.getItem(key)??null;
    if(previous){
      const data=JSON.parse(previous);
      if(data.revision===revision){
        if(!validEvents(data.events,data.end))throw Error('Invalid bench save');
        events=data.events;end=data.end;
      }
    }
  }catch{warn('Could not read the saved state for '+id+'.');}
  let lastCount=events.length,lastStep=end;
  function save(step) {
    if(!events.length || (events.length===lastCount&&step===lastStep))return true;
    try{
      if(!storage)throw Error('storage unavailable');
      if(storage.getItem(key)!==previous){warn('Another tab saved '+id+'. This tab will keep its changes in memory.');return false;}
      const data=JSON.stringify({revision,end:step,events});
      storage.setItem(key,data);previous=data;lastCount=events.length;lastStep=step;failed=false;return true;
    }catch{warn('Browser saving is unavailable for '+id+'. Keep the lab open to retain its progress.');return false;}
  }
  return {events,end,save};
}
