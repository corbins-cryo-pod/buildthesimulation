import {cellAsset} from './cell-asset.js';
import {loadActiveModel} from '../../cortex/model-library.js';
import {runClamp,modelKey} from './experiment.js';
import {simulatePair} from './device.js';

self.onmessage=async({data:{p,recipe,ids,somaOnly}})=>{
  try{
    const progress=f=>self.postMessage({progress:f});
    if(recipe){
      const models=await Promise.all(ids.map(id=>loadActiveModel(modelKey(id),40,cellAsset)));
      self.postMessage({result:simulatePair(models,recipe,p,progress)});
    }else{
      const model=await loadActiveModel(modelKey(p.specimen),p.dx,cellAsset);
      self.postMessage({result:runClamp(model,p,somaOnly,progress)});
    }
  }catch(e){self.postMessage({error:e.message});}
};
