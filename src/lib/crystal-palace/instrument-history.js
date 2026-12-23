// The live reducer is the only writer of experiment state. Archive its normal
// save format before a new run reuses a storage key. The station IDs are a
// multi-entry index: a whole route has just one copy of the workpiece.
const name='palace.instrument.history',store='runs';
function open(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1);
    req.onupgradeneeded=()=>{
      const runs=req.result.createObjectStore(store,{keyPath:'key',autoIncrement:true});
      runs.createIndex('station','stations',{multiEntry:true});
    };
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
  });
}
async function access(mode,action){
  const db=await open();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(store,mode);
      tx.onabort=()=>reject(tx.error||Error('Archive transaction interrupted'));
      const request=action(tx.objectStore(store));
      tx.oncomplete=()=>resolve(request.result);
    });
  }finally{db.close();}
}

export function historyEntry(raw,route,stations){
  // Snapshot now. In-place resets must not edit the old run while indexedDB opens.
  const snapshot=JSON.parse(raw);
  const history=snapshot.history??snapshot.film?.history??[];
  const ids=new Set(stations);
  for(const event of history){
    for(const id of [event.instrument?.station,event.id,event.slot,event.from,...String(event.control??'').split(':')]){
      if(typeof id==='string'&&/^\d\d-\d\d$/.test(id))ids.add(id);
    }
  }
  return {at:new Date().toISOString(),route:snapshot.key??route,stations:[...ids],
    events:history.length,serial:snapshot.serial??snapshot.lab?.probe?.serial??null,snapshot};
}
export async function retainRun(raw,route,stations){
  const item=historyEntry(raw,route,stations);
  return access('readwrite',runs=>runs.add(item));
}
export async function previousRuns(id){
  const rows=await access('readonly',runs=>runs.index('station').getAll(id));
  return rows.reverse();
}
