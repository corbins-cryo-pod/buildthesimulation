import {runStudy} from './run.js';

self.onmessage=async ({data})=>{
  try {
    const result=await runStudy(data,{progress:(fraction,label)=>self.postMessage({fraction,label})});
    self.postMessage({result});
  } catch(error) {
    self.postMessage({error:error.message||String(error)});
  }
};
