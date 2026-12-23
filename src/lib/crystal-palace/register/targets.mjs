// Run in an isolated Node process during publication. Capture the labels and
// identifiers the route actually registers, without rasterizing its readouts.
import {Group} from 'three';
import {createPilot} from '../pilot/interaction.js';
import {createFoundry} from '../foundry/runtime.js';
import {workflowIndex} from './workflows.mjs';

function canvas(){
  const gradient={addColorStop(){}};
  const context=new Proxy({
    measureText:s=>({width:String(s).length*9}),
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  },{get:(obj,k)=>obj[k]??(()=>{})});
  return context.canvas={getContext:()=>context,width:768,height:432};
}
globalThis.document={createElement:canvas};
const cache=new Map(),models={};
for(const [id,visits] of workflowIndex()){
  for(const visit of visits){
    if(visit.kind!=='phase')continue;
    const {key,group}=visit;
    if(!cache.has(key)){
      const build=group==='Phase I'?createPilot:createFoundry;
      cache.set(key,build({root:new Group(),inspection:{id,route:key,index:true},cover(){},tell(){}}));
    }
    const entries=cache.get(key).get(id);
    if(!entries?.length)throw Error('Missing targets on '+id+' in '+key);
    const phases=models[id]??={};
    // Several paths revisit the same workbench within a phase.
    if(phases[group]&&JSON.stringify(phases[group])!==JSON.stringify(entries))
      throw Error('Different control sets within '+group+' for '+id);
    phases[group]=entries;
  }
}
process.stdout.write(JSON.stringify(models));
