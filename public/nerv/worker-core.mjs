import * as P from './population.mjs'
import {repeated} from './analysis.mjs'
export function tasks(){
 let p,cache=new Map(),last
 return ({action,params})=>{
   if(action==='init'){p=P.buildPopulation(params);cache.clear();return p}
   if(action==='rank')return repeated(p,last,params.indices,params.opts,params.start,params.end,params.bin)
   const {key,opts,z,thickness,follow,tilt=0,offset=0}=params
   const level=follow!=null&&key.startsWith('drg')?P.soma(p,follow)?.z??z:z
   const tag=key+'-'+(key.startsWith('drg')?Math.round(level)+'-'+thickness:'')
   let s=cache.get(tag)
   if(!s){
     s=P.section(p,key,{z:level,thickness})
     if(cache.size>=3)cache.delete(cache.keys().next().value)
     cache.set(tag,s)
   }
   if(tilt||offset)s=P.obliqueSection(p,s,{tilt,depth:offset})
   if(action==='main')last=s
   return {s,tr:P.trial(p,s,opts)}
 }
}
