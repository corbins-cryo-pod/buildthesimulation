import {angles,solveAngle} from './research-angles.js';
self.onmessage=({data:setup})=>{
  const rows=[];
  for(const angle of angles){
    rows.push(solveAngle(setup,angle));
    if(rows.length%6===0)self.postMessage(rows);
  }
};
