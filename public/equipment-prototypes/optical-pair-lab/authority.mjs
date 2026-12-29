// One origin, one original station key. No alias locks or secondary journals.
export function holdLease({locks,key,onAcquire,onRelease=()=>{},onError=()=>{}}){
 let owned=false,closed=false,started=false,release=null,task=null;
 const start=()=>{
  if(started)return task;started=true;
  if(!locks?.request){onError(Error('Web Locks unavailable; inspection only.'));return Promise.resolve(false)}
  try{task=locks.request(key,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock||closed)return false;
   owned=true;
   const held=new Promise(resolve=>{release=resolve});
   try{onAcquire();await held;return true}
   finally{owned=false;release=null;onRelease()}
  }).catch(e=>{onError(e);return false})}catch(e){onError(e);task=Promise.resolve(false)}
  return task
 };
 const close=()=>{closed=true;release?.();owned=false};
 return Object.freeze({start,close,owned:()=>owned&&!closed,closed:()=>closed,settled:()=>task??Promise.resolve(false)})
}
export function writeExact(storage,key,old,next,authority){
 if(!authority())throw Error('No current write authority.');
 if(storage.getItem(key)!==old)throw Error('Stored session changed independently; reload to inspect.');
 if(!authority())throw Error('Authority changed before persistence.');
 storage.setItem(key,next);
 if(storage.getItem(key)!==next)throw Error('Storage readback unverified; inspect stored raw before reuse.');
}
