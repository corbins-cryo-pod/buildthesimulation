// Opt-in desktop QA only. Three r182 calls info.update after each buffer
// submission (including instanced/multidraw accounting). No GPU timers,
// renderer calls, getError, readPixels, finish or scene changes.
// renderBufferDirect's scene=null comes from the r182 shadow map/filter
// passes; identity with the actual Palace scene and actual render target
// distinguishes canvas-color from offscreen work. Unknown remains unknown.
export function createBalancedRenderProvenance(renderer,scene,root,{limit=6,clock=()=>performance.now()}={}){
  const max=Math.min(8,Math.max(4,limit|0)),labels=new WeakMap(),frames=[];
  const report={schema:'bts.palace.render-provenance.qa.v1',limit:max,frames,observerErrors:[],
    scope:'Three r182 CPU submission accounting; no GPU execution time, visibility/occlusion, memory bytes or causal diagnosis',
    shadow:{events:[],droppedEvents:0,limit:4096,
      scope:'Actual schedule and submitted caster metadata/selected raw samples only; not all caster content, shader state or depth-map equality.'}};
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
  function noteShadow(kind,fields){
    if(frames.length>=max)return;
    const events=report.shadow.events;
    if(events.length>=report.shadow.limit){report.shadow.droppedEvents++;return;}
    events.push({sequence:events.length+1,nextOrdinal:frames.length+1,timeMs:clock(),kind,...fields});
  }
  noteShadow.active=()=>frames.length<max;
  const matrix=m=>m?.elements?.slice()??null;
  const tex=t=>t?{id:t.id,version:t.version,sourceVersion:t.source?.version??null,channel:t.channel??null,matrix:matrix(t.matrix)}:null;
  function attr(a){
    if(!a)return null;
    const raw=a.array;
    // Bounded selected samples of the actual attribute, not a content digest.
    const sample=[];if(raw?.length)for(let i=0;i<12;i++){
      const at=Math.floor(i*(raw.length-1)/11);sample.push([at,clean(raw[at])]);
    }
    return {id:a.id??a.data?.id??null,version:a.version??a.data?.version??null,count:a.count,itemSize:a.itemSize,
      normalized:a.normalized,offset:a.offset??null,stride:a.data?.stride??null,rawLength:raw?.length??null,rawSample:sample};
  }
  function surface(m){
    if(!m)return null;
    return {id:m.id,type:m.type,version:m.version,visible:m.visible,transparent:m.transparent,side:m.side,shadowSide:m.shadowSide,
      alphaTest:m.alphaTest,opacity:m.opacity,alphaHash:m.alphaHash,map:tex(m.map),alphaMap:tex(m.alphaMap),
      displacementMap:tex(m.displacementMap),displacementScale:m.displacementScale,displacementBias:m.displacementBias,
      clippingPlanes:m.clippingPlanes?.length??0,clipShadows:m.clipShadows};
  }
  function shadowSubmission(camera,geometry,material,object){
    const chain=[];for(let p=object;p&&p!==scene;p=p.parent)chain.push({id:p.id,visible:p.visible,layers:p.layers?.mask??null});
    const raw=object.isInstancedMesh?object.instanceMatrix?.array:null,instanceScalars=raw?object.count*16:0;
    const instancePrefix=[];if(raw)for(let i=0;i<Math.min(raw.length,instanceScalars,4096);i++)instancePrefix.push(clean(raw[i]));
    return {cameraWorld:matrix(camera.matrixWorld),cameraProjection:matrix(camera.projectionMatrix),objectWorld:matrix(object.matrixWorld),
      chain,castShadow:object.castShadow,receiveShadow:object.receiveShadow,frustumCulled:object.frustumCulled,
      index:attr(geometry.index),position:attr(geometry.attributes?.position),
      instanceMatrix:raw?{version:object.instanceMatrix.version,rawLength:raw.length,activeScalars:instanceScalars,
        completeActivePrefix:instancePrefix.length===instanceScalars,prefix:instancePrefix}:null,
      sourceMaterials:[].concat(object.material??[]).map(surface),depthMaterial:surface(material),
      morphCount:object.morphTargetInfluences?.length??0,skinned:!!object.isSkinnedMesh,customDepthMaterial:object.customDepthMaterial?.id??null,
      customDistanceMaterial:object.customDistanceMaterial?.id??null};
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
      batched,cameraId:camera.id??null,
      ...(pass==='shadow-or-filter'?{shadowWitness:shadowSubmission(camera,geometry,material,object)}:{})};
  }
  function capture(render,meta){
    if(frames.length>=max)return render();
    const frame={ordinal:frames.length+1,rafTimeMs:meta.time,profile:meta.profile,assets:[...meta.assets],lightingLoaded:meta.lightingLoaded,
      nearbyDetail:meta.nearbyDetail,loaderHiddenBefore:meta.loaderHiddenBefore,documentHiddenBefore:meta.documentHiddenBefore,canvasConnectedBefore:meta.canvasConnectedBefore,viewport:[...meta.viewport],drawingBuffer:[...meta.drawingBuffer],dpr:meta.dpr,
      startMs:clock(),before:counts(),observed:[],unattributed:[],observerErrors:[],completed:false};
    frames.push(frame);
    if(meta.environment)frame.shadowEnvironment={...meta.environment};
    if(meta.staticLayerCull)frame.staticLayerCull=meta.staticLayerCull;
    const direct=renderer.renderBufferDirect,info=renderer.info,update=info.update,stack=[];
    const note=(where,error)=>{const item={where,message:String(error)};frame.observerErrors.push(item);report.observerErrors.push(item);};
    if(meta.readShadow)try{frame.shadowBefore=meta.readShadow();}catch(e){note('shadow state before',e);}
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
        if(meta.readShadow)frame.shadowAfter=meta.readShadow();
      }catch(e){note('frame end',e);}
    }
  }
  return {register,capture,noteShadow,done:()=>frames.length>=max,report};
}
