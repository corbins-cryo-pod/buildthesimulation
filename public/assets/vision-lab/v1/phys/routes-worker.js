// The sham preserves the sampling schedule of the applied pulse.
importScripts('engine.js')
self.onmessage=({data})=>{
 try{
   const {g,pulse,settings,ids}=data
   for(let route of ['all','direct','network','sham']){
     const control=route==='sham',implant={...pulse,pathway:control?'all':route}
     if(control){
       const nil=new Float32Array(g.cells.length)
       Object.assign(implant,{samples:pulse.samples.map(()=>nil),limited:0,limitedIds:[],tailAbs:0,peakAbs:0})
     }
     const full=VisionPhys.create(g.cells,g.edges,{...settings,implant})
     self.postMessage({route,events:ids.map(i=>full.spikes[i]),stats:full.stats})
   }
 }catch(e){self.postMessage({error:e.message})}
}
