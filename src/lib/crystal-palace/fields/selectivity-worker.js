import {runStudy} from './verification/run.js';
import {createActiveResponse} from './active-response.js';
import {experiment,population,timing} from './selectivity-model.js';

const cache=new Map();
function condition(cells,dtMs){
  const solvers=new Map();
  for(const {cell} of cells){
    const id=cell.info.id,key=id+'-'+dtMs;
    if(!cache.has(key)){
      const solver=createActiveResponse(cell,{dtMs,settleMs:timing.settleMs,
        onProgress:f=>postMessage({conditioning:id,dtMs,f})});
      if(cache.size>=4)cache.delete(cache.keys().next().value);
      cache.set(key,solver);
    }
    solvers.set(id,cache.get(key));
  }
  return solvers;
}

self.onmessage=async({data:{state,mode,inputs}})=>{
  try{
    if(mode==='verification'){
      const result=await runStudy(inputs,{setup:state,progress:(fraction,label)=>postMessage({fraction,label})});
      postMessage({result});
      return;
    }
    const cells=await population(state);
    for(const dtMs of mode==='check'?[.005,.0025]:[state.dt]){
      // The passive search uses the nominal setup at BOTH integration steps.
      // Only the active integrator changes, never the applied currents.
      experiment(state,cells,condition(cells,dtMs),mode==='check'?'single':mode,
        row=>postMessage({row:{...row,dtMs}}));
    }
    postMessage({done:true});
  }catch(e){postMessage({error:e.message});}
};
