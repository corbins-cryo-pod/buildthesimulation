// One trial and clock for the instrument, the tissue and all linked displays.
// Use as a classic worker. For inline builds prepend eye.js, engine.js, relay.js.
;(function(self) {
  'use strict'
  if(!self.PathLab)self.importScripts('../common/eye.js','engine.js','relay.js')
  const P=self.PathLab
  let graph,settings,base,activeJob,lean=false
  function traces(q,partial=false){
    const data={}
    if(q.ids){
       data.traces={}
       for(const id of new Set(q.ids))data.traces[id]=base.trial.trace(id,partial)
    }
    if(q.id!=null)data.trace=data.traces?.[q.id]||base.trial.trace(q.id,partial)
    return data
  }
  self.onmessage=e=>{
    const q=e.data,{task,job}=q
    try{
       if(task==='init'||q.graph){
          graph=q.g??q.graph
          lean=!!q.lean
          base=null
          activeJob=null
          return
       }
       if(!graph)throw Error('Load tissue before solving a trial.')
       if(task==='solve'||task==='run'){
          const next=P.normalize(q.s??q.settings)
          const start=next.stim==='video'&&next.video?.carry?base?.trial.finalState:undefined
          if(next.stim==='video'&&next.video?.carry&&!start)throw Error('The previous trial has no saved end state for this video.')
          base=null
          settings=next
          activeJob=job
          base=P.solve(graph,settings,null,start)
          const data=P.transfer(graph,base),list=[]
          if(lean)for(const k of ['values','voltages','release','light'])list.push(data[k].buffer)
          self.postMessage({job,data,...traces(q)},list)
          return
       }
       // A late request cannot pick up samples from a different simulation.
       if(job!==activeJob)return
       if(!base)throw Error('Solve a trial before requesting data.')
       if(task==='read'||task==='trace'){
          self.postMessage({job,...traces(q,lean)})
       }else if(task==='test'){
          self.postMessage({job,q:q.q,diff:P.testCut(graph,settings,base,q.cut)})
       }else if(task==='probe'){
          const {loc,profile,opts}=q,[x,y,z]=loc
          self.postMessage({job,loc,probe:base.trial.probe(x,y,z,opts)})
          if(profile){
             const pp=[]
             for(let j=0;j<=66;j++)pp.push(base.trial.probe(x,y,j*5,opts).potential)
             self.postMessage({job,loc,profile:pp})
          }
       }else if(task==='fieldMap'){
          self.postMessage({job,q:q.q,map:base.trial.fieldMap(q.points,q.frame,q.opts)})
       }else throw Error('Unknown worker task '+task)
    }catch(err){
       self.postMessage({job,task,q:q.q,error:err.message||String(err)})
    }
  }
})(self)
