// The live reducer is the only writer of experiment state. Archive its normal
// save format before a new run reuses a storage key. The station IDs are a
// multi-entry index: a whole route has just one copy of the workpiece.
const name='palace.instrument.history',store='runs';
function open(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(name,1);
    let rejected=false;
    req.onupgradeneeded=()=>{
      const runs=req.result.createObjectStore(store,{keyPath:'key',autoIncrement:true});
      runs.createIndex('station','stations',{multiEntry:true});
    };
    req.onerror=()=>{rejected=true;reject(req.error);};
    req.onblocked=()=>{rejected=true;reject(Error('Archive is blocked by another window'));};
    req.onsuccess=()=>{
      const db=req.result;
      if(rejected){db.close();return;}
      db.onversionchange=()=>db.close();
      resolve(db);
    };
  });
}
// Resolve only when the transaction commits, never when an individual
// request succeeds. An aborted transaction must prevent replacement.
async function access(mode,action){
  const db=await open();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(store,mode);
      let result;
      const fail=error=>{try{tx.abort();}catch{}reject(error);};
      tx.onabort=()=>reject(tx.error||Error('Archive transaction interrupted'));
      tx.oncomplete=()=>resolve(result);
      try{action(tx.objectStore(store),value=>{result=value;},fail);}
      catch(error){fail(error);}
    });
  }finally{db.close();}
}

export function historyEntry(raw,route,stations){
  // Snapshot now. In-place resets must not edit the old run while indexedDB opens.
  const snapshot=JSON.parse(raw);
  if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot))throw Error('Invalid run snapshot');
  const history=snapshot.history??snapshot.film?.history??[];
  if(!Array.isArray(history))throw Error('Invalid run history');
  const ids=new Set(stations);
  for(const event of history){
    for(const id of [event.instrument?.station,event.id,event.slot,event.from,...String(event.control??'').split(':')]){
      if(typeof id==='string'&&/^\d\d-\d\d$/.test(id))ids.add(id);
    }
  }
  return {at:new Date().toISOString(),route:snapshot.key??route,stations:[...ids],
    events:history.length,serial:snapshot.serial??snapshot.lab?.probe?.serial??null,snapshot};
}
const identity=item=>JSON.stringify([item.route,[...item.stations].sort(),item.snapshot]);
// If the archive committed but writing the replacement to localStorage
// failed, the next attempt may encounter the very same active snapshot.
// Compare exact data, not event count or serial alone. Keep schema v1 and
// backward compatibility: the existing station index is enough for a cursor.
export async function retainRun(raw,route,stations){
  const item=historyEntry(raw,route,stations),match=identity(item);
  return access('readwrite',(runs,done,fail)=>{
    const request=item.stations.length?runs.index('station').openCursor(item.stations[0],'prev'):runs.openCursor(null,'prev');
    request.onsuccess=()=>{
      try{
        const cursor=request.result;
        if(!cursor){
          const add=runs.add(item);
          add.onsuccess=()=>done(add.result);
        }else if(identity(cursor.value)===match)done(cursor.primaryKey);
        else cursor.continue();
      }catch(error){fail(error);}
    };
  });
}
export async function previousRuns(id){
  const rows=await access('readonly',(runs,done)=>{
    const request=runs.index('station').getAll(id);
    request.onsuccess=()=>done(request.result);
  });
  return rows.reverse();
}
