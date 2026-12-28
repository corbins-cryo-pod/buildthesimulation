// Local headful evidence observer only. All wrapped calls preserve actual
// receiver/arguments/return/throw; no renderer call, event injection, source
// authority, camera manipulation, WebGL error clearing or forced frame.
(()=>{
  const errors=[],frames=[],raw=[],sessionEvents=[],contextEvents=[],browserErrors=[],routeChanges=[];
  const sourceIds=new WeakMap(),canvasIds=new WeakMap(),textureIds=new WeakMap();
  let nextSource=0,nextCanvas=0,nextTexture=0,serial=0,session=null,sessionEnded=false,ref=null,viewerSpace=null,canvas=null,gl=null,observing=null;
  const diagnostic=(stage,error)=>{const row={stage,error:String(error)};errors.push(row);console.error('Virtual XR evidence observer',JSON.stringify(row));};
  const id=(map,obj,alloc)=>{if(!map.has(obj))map.set(obj,alloc());return map.get(obj);};
  const sourceId=s=>id(sourceIds,s,()=>++nextSource);
  const exact=(a,b,t=0)=>a?.length===b?.length&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=t);
  const vec=(a,n)=>a?.length===n&&Array.from(a).every(Number.isFinite)?Array.from(a):null;
  const qa=()=>{const e=document.querySelector('[data-wedge-virtual-reference-xr-audit]');return e?JSON.parse(e.dataset.wedgeVirtualReferenceXrAudit):null;};
  const audit=()=>{const e=document.querySelector('[data-wedge-xr-audit]');return e?JSON.parse(e.dataset.wedgeXrAudit):null;};
  function retain(){
    const c=document.querySelector('.palace-stage > canvas'),g=c?.getContext('webgl2');
    if(!c||!g||g.isContextLost())return false;
    if(canvas)return c===canvas&&g===gl;
    canvas=c;gl=g;
    for(const type of ['webglcontextlost','webglcontextrestored'])c.addEventListener(type,e=>contextEvents.push({type,time:performance.now(),trusted:e.isTrusted,
      exact:e.target===canvas&&canvas.getContext('webgl2')===gl,lost:gl.isContextLost(),connected:canvas.isConnected}));
    return true;
  }
  globalThis.qaVirtualXRRetain=retain;
  globalThis.questEmu=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:true});
  const stereoConfig={requested:true,beforeInstall:questEmu.stereoEnabled};
  questEmu.installRuntime({forceInstall:true});stereoConfig.afterInstall=questEmu.stereoEnabled;
  const stateRoute=()=>{const u=new URL(location.href);return [u.pathname,u.search];};
  for(const name of ['pushState','replaceState']){
    const real=History.prototype[name];History.prototype[name]=function(...args){
      const before=stateRoute();const value=Reflect.apply(real,this,args);const after=stateRoute();
      if(JSON.stringify(before)!==JSON.stringify(after))routeChanges.push({name,before,after,time:performance.now()});return value;
    };
  }
  window.addEventListener('popstate',()=>routeChanges.push({name:'popstate',after:stateRoute(),time:performance.now()}));
  window.addEventListener('error',e=>browserErrors.push({message:e.message,filename:e.filename,line:e.lineno,column:e.colno,stack:e.error?.stack??null,time:performance.now(),trusted:e.isTrusted,lost:gl?.isContextLost()??null}));
  const knownPaint=new WeakMap(),knownTexture=new WeakMap(),glStates=new WeakMap();
  const labels=['08-02 · K&S 4523D','MANUAL WEDGE BONDER','VIRTUAL · READ-ONLY','CLEARANCE UNKNOWN','NO LICENSED COPY','K&S PORTAL','KTH GALLERY','CLOSE'];
  const fillRect=CanvasRenderingContext2D.prototype.fillRect,fillText=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillRect=function(...a){
    const value=Reflect.apply(fillRect,this,a);
    try{if(this.canvas.width===1800&&this.canvas.height===1240&&exact(a,[0,0,1800,1240]))knownPaint.set(this.canvas,[]);}catch(e){diagnostic('paint-clear',e);}return value;
  };
  CanvasRenderingContext2D.prototype.fillText=function(text,...a){
    const value=Reflect.apply(fillText,this,[text,...a]);
    try{const rows=knownPaint.get(this.canvas);if(rows)rows.push({text,x:a[0],y:a[1],max:a[2],font:this.font,colour:this.fillStyle});}catch(e){diagnostic('actual-text',e);}return value;
  };
  const fnv=data=>{let h=2166136261;for(const b of data)h=Math.imul(h^b,16777619);return h>>>0;};
  function state(g){let s=glStates.get(g);if(!s){s={unit:0,binding:new Map()};glStates.set(g,s);}return s;}
  function hook(name,observe){
    const W=WebGL2RenderingContext.prototype,real=W[name];W[name]=function(...a){
      const value=Reflect.apply(real,this,a);
      try{observe(this,a);}catch(e){diagnostic(name,e);}return value;
    };
  }
  hook('activeTexture',(g,a)=>{state(g).unit=a[0]-g.TEXTURE0;});
  hook('bindTexture',(g,a)=>{if(a[0]===g.TEXTURE_2D)state(g).binding.set(state(g).unit,a[1]);});
  function upload(g,args){
    if(args[0]!==g.TEXTURE_2D||args[1]!==0)return;
    const texture=state(g).binding.get(state(g).unit);if(!texture)return;
    knownTexture.delete(texture);
    const c=args.find(x=>x instanceof HTMLCanvasElement&&x.width===1800&&x.height===1240),rows=c&&knownPaint.get(c);
    if(rows?.length===8&&rows.every((x,i)=>x.text===labels[i])){
      knownTexture.set(texture,{kind:'pane',canvasId:id(canvasIds,c,()=>++nextCanvas),textureId:id(textureIds,texture,()=>++nextTexture),width:c.width,height:c.height,rows:rows.map(r=>({...r}))});return;
    }
    const data=args.find(x=>x instanceof Uint8Array&&x.byteLength===1327104);
    if(data&&args.includes(1024)&&args.includes(324)&&fnv(data)===0x0ad36731){
      const rec={kind:'tag',textureId:id(textureIds,texture,()=>++nextTexture),width:1024,height:324,fnv32:'0ad36731',sha256:null};
      knownTexture.set(texture,rec);
      crypto.subtle.digest('SHA-256',data.slice()).then(bytes=>{
        const h=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
        if(knownTexture.get(texture)===rec)rec.sha256=h;
      }).catch(e=>diagnostic('tag-digest',e));
    }
  }
  hook('texImage2D',upload);hook('texSubImage2D',upload);
  hook('drawElements',(g,a)=>{
    if(!observing?.views||g!==gl||a[0]!==g.TRIANGLES||a[1]!==6||a[2]!==g.UNSIGNED_SHORT)return;
    const s=state(g);if(![...s.binding.values()].some(k=>knownTexture.has(k)))return;
    const program=g.getParameter(g.CURRENT_PROGRAM),map=program&&g.getUniformLocation(program,'map');if(!map)return;
    const texture=s.binding.get(g.getUniform(program,map)),known=knownTexture.get(texture);if(!known)return;
    if(known.kind==='tag'&&(known.sha256!=='97b4b015dd628b1bec547273a6460a790f7d1474c027949ea91b4c37e48bb573'||a[3]!==1248)||known.kind==='pane'&&a[3]!==0)return;
    const uniform=name=>{const loc=g.getUniformLocation(program,name);return loc?vec(g.getUniform(program,loc),16):null;};
    const draw={...known,count:a[1],type:a[2],offset:a[3],viewport:vec(g.getParameter(g.VIEWPORT),4),model:uniform('modelMatrix'),modelView:uniform('modelViewMatrix'),projection:uniform('projectionMatrix'),
      actualLayerFramebuffer:g.getParameter(g.FRAMEBUFFER_BINDING)===observing.layer.framebuffer};
    if(!draw.modelView||!draw.projection||!draw.actualLayerFramebuffer||known.kind==='tag'&&!draw.model)return;
    const matches=observing.views.filter(v=>exact(v.viewport,draw.viewport)&&exact(v.projection,draw.projection,1e-6));
    if(matches.length===1){draw.eye=matches[0].eye;observing.draws.push(draw);}
  });
  // Capture the actual reference passed by Three to this actual frame.
  // Never replace the session's requestReferenceSpace method (the product
  // source checks the genuine stock method), and never call a forced RAF.
  const viewerPose=XRFrame.prototype.getViewerPose;
  XRFrame.prototype.getViewerPose=function(...args){
    const pose=Reflect.apply(viewerPose,this,args);
    try{
      if(observing?.frame===this&&pose){
        const r=args[0],layer=session.renderState.baseLayer;
        if(ref&&ref!==r)throw Error('actual XR reference changed');
        ref=r;
        if(layer?.context!==gl||this.session!==session||gl.isContextLost())return pose;
        const views=pose.views.map(v=>{const p=layer.getViewport(v);return {eye:v.eye,viewport:[p.x,p.y,p.width,p.height],projection:vec(v.projectionMatrix,16),transform:vec(v.transform.matrix,16)};});
        const viewer=vec(pose.transform.matrix,16);
        if(observing.views&&JSON.stringify(observing.views)!==JSON.stringify(views))observing.viewChanged=true;
        Object.assign(observing,{layer,views,viewer,framebuffer:[layer.framebufferWidth,layer.framebufferHeight],drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]});
      }
    }catch(e){diagnostic('actual-viewer-frame',e);}
    return pose;
  };
  const request=navigator.xr.requestSession.bind(navigator.xr);
  const buttons=(frame=null)=>Array.from(session?.inputSources??[]).map(s=>({id:sourceId(s),hand:s.handedness,handTracking:!!s.hand,profile:s.profiles[0],
    mapping:s.gamepad?.mapping??null,ray:frame&&ref?vec(frame.getPose(s.targetRaySpace,ref)?.transform.matrix,16):null,buttons:Array.from(s.gamepad?.buttons??[],b=>({value:b.value,pressed:b.pressed})),axes:Array.from(s.gamepad?.axes??[])}));
  navigator.xr.requestSession=async(...args)=>{
    const actual=await request(...args);
    if(session&&session!==actual)diagnostic('session','unexpected second session');
    session=actual;sessionEnded=false;viewerSpace=await actual.requestReferenceSpace('viewer');
    const raf=actual.requestAnimationFrame.bind(actual);
    actual.requestAnimationFrame=callback=>raf((time,frame)=>{
      const seen={serial:++serial,time,frame,views:null,viewChanged:false,draws:[]};observing=seen;
      try{return callback(time,frame);}
      finally{
        observing=null;
        try{
          if(seen.views){
            const q=qa(),layer=actual.renderState.baseLayer;
            frames.push({serial:seen.serial,time,returnedAt:performance.now(),views:seen.views,viewChanged:seen.viewChanged,viewer:seen.viewer,
              framebuffer:seen.framebuffer,drawingBuffer:seen.drawingBuffer,framebufferAfter:layer?[layer.framebufferWidth,layer.framebufferHeight]:null,
              sameCanvasContext:!!canvas&&canvas.isConnected&&layer?.context===gl&&layer.context.canvas===canvas&&canvas.getContext('webgl2')===gl,
              originalStageSelectorAbsent:document.querySelector('.palace-stage > canvas')!==canvas,stereo:questEmu.stereoEnabled,
              sessionVisible:actual.visibilityState==='visible',contextLost:gl.isContextLost(),thumb:buttons(frame),draws:seen.draws,
              app:{phase:q?.phase,scopeReady:q?.scopeReady,armObserved:q?.armObserved,tag:q?.tag?.naturalTime===time?q.tag:null,pane:q?.pane?.naturalTime===time?q.pane:null,panelState:q?.panelState??null,rigWorld:q?.rigWorld??null},audit:audit(),
              raw:localStorage.getItem('bts.instrument.08-02.session.v2'),url:location.href});
            if(frames.length>32)frames.shift();
          }
        }catch(e){diagnostic('completed-frame',e);}
      }
    });
    for(const type of ['selectstart','select','selectend'])actual.addEventListener(type,e=>{
      try{
        const s=e.inputSource,f=e.frame,p=ref&&f?.getPose(s.targetRaySpace,ref),v=ref&&viewerSpace&&f?.getPose(viewerSpace,ref);
        raw.push({type,source:sourceId(s),hand:s.handedness,profile:s.profiles[0],frameCurrent:f?.session===actual,
          targetCurrent:e.target===actual&&e.currentTarget===actual,sourceCurrent:Array.from(actual.inputSources).includes(s),
          trusted:e.isTrusted,ray:vec(p?.transform.matrix,16),viewer:vec(v?.transform.matrix,16),time:performance.now(),timeOrigin:performance.timeOrigin});
      }catch(err){diagnostic('raw-XR-event',err);}
    });
    for(const type of ['visibilitychange','inputsourceschange','end'])actual.addEventListener(type,e=>{if(type==='end')sessionEnded=true;sessionEvents.push({type,time:performance.now(),visibility:actual.visibilityState,sourceCount:actual.inputSources.length});});
    return actual;
  };
  globalThis.qaVirtualXRRead=(full=false)=>{
    const desktop=activeReferenceEvidenceRead(),layer=session?.renderState.baseLayer;
    return {...desktop,qa:qa(),xrAudit:audit(),stereoConfig,stereo:questEmu.stereoEnabled,sessionVisible:!sessionEnded&&session?.visibilityState==='visible',sessionEnded,
      frames:full?frames.slice():frames.slice(-3),rawEvents:raw.slice(),sessionEvents:sessionEvents.slice(),contextEvents:contextEvents.slice(),browserErrors:browserErrors.slice(),observerErrors:errors.slice(),routeChanges:routeChanges.slice(),
      browserNow:performance.now(),timeOrigin:performance.timeOrigin,renderer:{mirrorRect:canvas?(()=>{const r=canvas.getBoundingClientRect(),s=getComputedStyle(canvas);return {rect:[r.left,r.top,r.width,r.height],display:s.display,visibility:s.visibility};})():null,retained:!!canvas&&!!gl,connected:canvas?.isConnected??false,same:!!canvas&&canvas.getContext('webgl2')===gl,contextLost:gl?.isContextLost()??null,baseLayerSame:layer?.context===gl&&layer?.context?.canvas===canvas,buffer:gl?[gl.drawingBufferWidth,gl.drawingBufferHeight]:null},
      device:{position:['x','y','z'].map(k=>questEmu.position[k]),quaternion:['x','y','z','w'].map(k=>questEmu.quaternion[k]),frameClearEnabled:questEmu.frameClearEnabled},buttons:buttons(),popups:document.querySelectorAll('iframe[data-instrument="08-02"]').length};
  };
  // Actual public software-only controller command. Browser harness records
  // the exact boundary, source and actual raw events; no app method call.
  globalThis.qaVirtualXREdge=([hand,button,value,cancel])=>{
    const list=Array.from(session?.inputSources??[]).filter(s=>s.handedness===hand&&!s.hand);
    if(list.length!==1||session.visibilityState!=='visible'||!gl||gl.isContextLost()||!['trigger','thumbrest'].includes(button))return null;
    const source=list[0],receipt={source:sourceId(source),hand,button,value,cancel,rawStart:raw.length,serial:frames.at(-1)?.serial??0,timeOrigin:performance.timeOrigin,issued:performance.now()};
    if(cancel)questEmu.controllers[hand].setButtonValueImmediate(button,value);else questEmu.controllers[hand].updateButtonValue(button,value);
    receipt.returned=performance.now();return receipt;
  };
  globalThis.qaVirtualXREnd=()=>session.end();
  let lossExtension=null,clearBefore=null;
  globalThis.qaVirtualXRLose=()=>{
    if(!gl||gl.isContextLost()||session.visibilityState!=='visible')return null;
    lossExtension=gl.getExtension('WEBGL_lose_context');if(!lossExtension)return null;
    clearBefore=questEmu.frameClearEnabled;lossExtension.loseContext();
    const lost=gl.isContextLost();if(lost){questEmu.frameClearEnabled=false;questEmu.controllers.right.updateButtonValue('trigger',0);}
    return {lost,clearBefore,clearDuring:questEmu.frameClearEnabled,releaseRequested:lost,time:performance.now(),raw:localStorage.getItem('bts.instrument.08-02.session.v2')};
  };
  globalThis.qaVirtualXRRestore=()=>{if(!lossExtension)return false;lossExtension.restoreContext();return true;};
  globalThis.qaVirtualXRRestoreClear=()=>{if(clearBefore===null)return null;questEmu.frameClearEnabled=clearBefore;return {restored:questEmu.frameClearEnabled,contextLost:gl.isContextLost()};};
})();
