// Opt-in desktop QA only. Three r182 calls info.update after each buffer
// submission (including instanced/multidraw accounting). No GPU timers,
// renderer calls, getError, readPixels, finish or scene changes.
// renderBufferDirect's scene=null comes from the r182 shadow map/filter
// passes; identity with the actual Palace scene and actual render target
// distinguishes canvas-color from offscreen work. Unknown remains unknown.
export function createBalancedRenderProvenance(renderer,scene,root,{limit=6,clock=()=>performance.now()}={}){
  const max=Math.min(8,Math.max(4,limit|0)),labels=new WeakMap(),frames=[];
  const report={schema:'bts.palace.render-provenance.qa.v1',limit:max,frames,observerErrors:[],
    scope:'Three r182 CPU submission accounting; no GPU execution time, visibility/occlusion, memory bytes or causal diagnosis'};
  // Read only from this exact explicitly opted-in root. No JSON encoding in
  // the render path and no ordinary-page global/debug bridge.
  Object.defineProperty(root,'balancedRenderProvenance',{value:report,configurable:true});
  const counts=()=>{const r=renderer.info.render;return {calls:r.calls,triangles:r.triangles,points:r.points,lines:r.lines,frame:r.frame};};
  const clean=n=>Number.isFinite(n)?n:null;
  function register(object,category){if(object&&typeof category==='string')labels.set(object,category);}
  function category(object){
    let top=object,registered=null;
    for(let p=object;p&&p!==scene;p=p.parent){top=p;if(registered===null&&labels.has(p))registered=labels.get(p);}
    return {category:registered??'unregistered-root',topName:top?.name||null,topId:top?.id??null};
  }
  function submission(camera,passScene,geometry,material,object,group){
    const target=renderer.getRenderTarget();
    const pass=passScene===null?'shadow-or-filter':passScene===scene?(target===null?'palace-canvas-color':'palace-offscreen-color'):'other-scene';
    const indexed=!!geometry.index,available=indexed?geometry.index.count:geometry.attributes?.position?.count;
    const range=geometry.drawRange,wire=material.wireframe===true,batched=object.isBatchedMesh===true;
    // r182 simple range calculation. Generated wireframe indices and batched
    // multidraw offsets are not exposed here; actual count/mode/instances
    // still arrive via the original info.update, so do not invent offsets.
    let effectiveStart=null,effectiveCount=null;
    if(!wire&&!batched&&Number.isFinite(available)){
      const start=Math.max(0,range.start,group?.start??0);
      const end=Math.min(available,range.start+range.count,group?group.start+group.count:Infinity);
      if(Number.isFinite(start)&&Number.isFinite(end)&&end>=start){effectiveStart=start;effectiveCount=end-start;}
    }
    return {pass,...category(object),target:target?{width:target.width,height:target.height,id:target.texture?.id??null}:null,
      mesh:{name:object.name||null,id:object.id,type:object.type,stationId:object.userData?.stationId??null},
      geometry:{id:geometry.id,name:geometry.name||null,indexed,indexCount:geometry.index?.count??null,
        positionCount:geometry.attributes?.position?.count??null,drawRange:{start:clean(range.start),count:clean(range.count)},
        group:group?{start:clean(group.start),count:clean(group.count),materialIndex:group.materialIndex??null}:null,
        effectiveStart,effectiveCount,rangeScope:wire||batched?'unresolved generated/multidraw offset':'ordinary source index/position range'},
      material:{id:material.id,name:material.name||null,type:material.type,wireframe:wire,transparent:material.transparent===true},
      objectInstances:object.isInstancedMesh?object.count:geometry.isInstancedBufferGeometry?clean(geometry.instanceCount):null,
      batched,cameraId:camera.id??null};
  }
  function capture(render,meta){
    if(frames.length>=max)return render();
    const frame={ordinal:frames.length+1,rafTimeMs:meta.time,profile:meta.profile,assets:[...meta.assets],lightingLoaded:meta.lightingLoaded,
      nearbyDetail:meta.nearbyDetail,loaderHiddenBefore:meta.loaderHiddenBefore,documentHiddenBefore:meta.documentHiddenBefore,canvasConnectedBefore:meta.canvasConnectedBefore,viewport:[...meta.viewport],drawingBuffer:[...meta.drawingBuffer],dpr:meta.dpr,
      startMs:clock(),before:counts(),observed:[],unattributed:[],observerErrors:[],completed:false};
    frames.push(frame);
    const direct=renderer.renderBufferDirect,info=renderer.info,update=info.update,stack=[];
    const note=(where,error)=>{const item={where,message:String(error)};frame.observerErrors.push(item);report.observerErrors.push(item);};
    renderer.renderBufferDirect=function(...args){
      let current=null;
      try{current=submission(...args);}catch(e){note('draw metadata',e);}
      stack.push(current);
      try{return direct.apply(this,args);}finally{stack.pop();}
    };
    info.update=function(...args){
      // Preserve actual accounting and exception semantics first. This hook
      // does not alter mode/count/instances, issue additional draws, or reset.
      const result=update.apply(this,args);
      try{
        const [count,mode,instances]=args,active=stack.at(-1),record={count,mode,instances};
        if(active)frame.observed.push({...active,actual:record});
        else frame.unattributed.push(record);
      }catch(e){note('actual info update',e);}
      return result;
    };
    try{
      const value=render();frame.completed=true;return value;
    }finally{
      renderer.renderBufferDirect=direct;info.update=update;
      try{
        frame.endMs=clock();frame.cpuSubmitWallMs=frame.endMs-frame.startMs;frame.after=counts();
        frame.cameraWorld=[...meta.camera.matrixWorld.elements];frame.cameraProjection=[...meta.camera.projectionMatrix.elements];
        frame.memory={geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures};
        frame.programs=renderer.info.programs?.length??null;frame.contextLost=renderer.getContext().isContextLost();
      }catch(e){note('frame end',e);}
    }
  }
  return {register,capture,done:()=>frames.length>=max,report};
}
