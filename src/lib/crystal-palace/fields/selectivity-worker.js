import {runDetailedPadTrials} from '../../cortex/pad-replay.js';
import {resultBuffers} from '../../cortex/buffers.js';
import {runStudy} from './verification/run.js';
import {createActiveResponse} from './active-response.js';
import {runTrials,optimize} from './engine.js';
import {population,timing} from './selectivity-model.js';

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

self.onmessage=async({data:{state,mode,inputs,goal}})=>{
  try{
    if(mode==='verification'){
      const result=await runStudy(inputs,{setup:state,progress:(fraction,label)=>postMessage({fraction,label})});
      postMessage({result});
      return;
    }
    const cells=await population(state);
    const emit=row=>postMessage({row});
    if(mode==='single'){
      const replay=runDetailedPadTrials(state,cells,condition(cells,state.dt),emit);
      postMessage({done:true,replay},resultBuffers(replay));
      return;
    }
    if(mode==='optimize'){
      optimize(state,cells,condition(cells,state.dt),goal,emit,label=>postMessage({label}));
      postMessage({done:true});
      return;
    }
    let controlId=0;
    for(const dtMs of mode==='check'?[.005,.0025]:[state.dt]){
      // The passive search uses the nominal setup at BOTH integration steps.
      // Only the active integrator changes, never the applied currents.
      controlId+=runTrials(state,cells,condition(cells,dtMs),dtMs,mode==='check'?'single':mode,emit,controlId).length;
    }
    postMessage({done:true});
  }catch(e){postMessage({error:e.message});}
};
