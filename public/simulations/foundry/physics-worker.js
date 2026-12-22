// Run complete synthetic lots off the rendering thread, on demand.
import {sweep} from './physics.js';
self.onmessage=({data:{line,s,id}})=>{
 self.postMessage({id,result:sweep(line,s)});
};
