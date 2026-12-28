// Startup ownership of a single standalone instrument. This is not a
// shared-host scene disposer: only resources allocated by this reader are
// enrolled, and failing startup never leaves a live input/editor canvas.
export function createStartupScope(){
 const controller=new AbortController(),entries=[];let closed=false,failures=[];
 function defer(priority,label,run){
  if(closed||!Number.isFinite(priority)||typeof run!=='function')throw Error('Invalid startup resource ownership.');
  entries.push({priority,label,run,order:entries.length});
 }
 function listen(target,type,listener,options={}){
  target.addEventListener(type,listener,{...options,signal:controller.signal});
 }
 function dispose(){
  if(closed)return failures.slice();
  closed=true;controller.abort();
  for(const e of entries.sort((a,b)=>b.priority-a.priority||b.order-a.order)){
   try{e.run();}catch(error){failures.push({resource:e.label,message:error?.message??String(error)});}
  }
  entries.length=0;return failures.slice();
 }
 return {defer,listen,dispose,get closed(){return closed;}};
}
// Dispose one privately owned loaded donor/standalone graph. Shared
// material, geometry and texture identities are freed once, including
// an unattached staged resource. Native rig augmentations are retired
// first by their own disposer, so original donor resources remain exact
// until this owning scene is discarded.
export function disposeOwnedGraph(root,{materials=[],textures=[]}={}){
 const gs=new Set(),ms=new Set(materials),ts=new Set(textures),shadows=new Set();
 root?.traverse?.(o=>{
  if(o.geometry)gs.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)ms.add(m);
  if(o.shadow?.dispose)shadows.add(o.shadow);
 });
 for(const m of ms)if(m)for(const v of Object.values(m))if(v?.isTexture)ts.add(v);
 const errors=[];
 for(const group of [shadows,gs,ts,ms])for(const v of group){
  try{v?.dispose?.();}catch(error){errors.push(error);}
 }
 if(errors.length)throw new AggregateError(errors,'One or more owned scene resources failed to dispose.');
}
