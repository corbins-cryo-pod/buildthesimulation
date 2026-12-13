import {axonIds,loadArbor} from './propagation.js';
import {runSearch,poses} from './design.js';
import {validateDesign} from './design-active.js';

self.onmessage=async({data})=>{
  let previous=-1;
  const progress=f=>{
    const value=Math.floor(f*100);
    if(value!==previous)postMessage({progress:previous=value});
  };
  try{
    const models=await Promise.all(axonIds.map(id=>loadArbor(id,20)));
    const {type,recipe,settings,study,row}=data;
    const result=type==='search'?runSearch(models,recipe,settings,progress):
      validateDesign(models,study,row,type==='stress'?poses:poses.slice(0,1),progress);
    postMessage({result});
  }catch(e){postMessage({error:e.message});}
};
