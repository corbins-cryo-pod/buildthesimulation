import {population} from './model.js';
export function spacedPopulation(){
  // Alternative packing. Both soma and AIS centers stay on the array. Only the
  // soma footprints exclude each other. Neurite crossings are still permitted.
  const kept=[],bins=new Map();
  for(const c of population(50000,71)){
    const x=c.x-28*Math.cos(c.angle),y=c.y-28*Math.sin(c.angle);
    if(x<8||y<8||x>3842||y>2092)continue;
    const key=Math.floor(x/16)+Math.floor(y/16)*256;
    let collision=false;
    for(const j of [-256,0,256])for(const i of [-1,0,1]){
      for(const p of bins.get(key+i+j)??[])if((p.x-x)**2+(p.y-y)**2<256)collision=true;
    }
    if(collision)continue;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push({x,y});
    kept.push(c);
    if(kept.length===10000)break;
  }
  if(kept.length!==10000)throw Error('Too few cells');
  return kept;
}
