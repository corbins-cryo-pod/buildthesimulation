// Derive soma radii and primary launch angles from the site's measured SWCs.
// No neurite polyline is reused by the new growth solver.
import {readFileSync,writeFileSync} from 'node:fs'
import {modelRegistry} from '../src/lib/cortex/model-registry.js'
import {parseSWC} from '../src/lib/innervation/graft.js'
const entries=modelRegistry.map(m=>{
 const cell=parseSWC(readFileSync(new URL('../public/models/cortex/'+m.dataset+'/'+m.specimenId+'.swc',import.meta.url),'utf8'))
 const angles=cell.segments.filter(([type,p])=>[3,4].includes(type)&&p.every(x=>x===0))
   .map(([,,p])=>+Math.atan2(p[1],p[0]).toFixed(6))
 if(angles.length<2)throw Error('Cannot determine primary directions for '+m.specimenId)
 return {id:m.specimenId,r:cell.radius,angles}
})
writeFileSync(new URL('../src/lib/innervation/primary.json',import.meta.url),JSON.stringify(entries,null,2)+'\n')
