import {Box3, Matrix4, Ray, Raycaster, Vector3} from 'three';
import {createNativeWedgeRoute} from './native-wedge-route.js';
import {instrumentDefinition,stationIds} from './instrument-definitions.js';
import {createProbeOperator} from './instrument-probe.js';
import {hasFixtureShortcut} from './instrument-linked-controls.js';
import {loadInstrumentDocument} from './instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from './instrument-host.js';
import {accessControl,createInstrumentPanel,replayPanelControl} from './instrument-panel.js';

import {createInstrumentClock,createBenchSave,savedBenchIds,stepMs} from './instrument-session.js';

const up=new Vector3(0,1,0);
export function createRoomInstruments({scene,targets,container,announce,blocked,onRunningChange,getDetail,getSpecimenAction,visitStation,nativeWedge=false,blocksInstrument}) {
  const inverse=new Matrix4(),nativeRay=new Ray();
  const anchor=new Vector3(),toward=new Vector3(),side=new Vector3();
  const runs=new Map(), waiting=new Map(), retryAfter=new Map();
  const pressOwners=new Map();
  let active=null,storage;
  try{storage=globalThis.localStorage;}catch{}
  const pendingRestore=savedBenchIds(storage);
  if(nativeWedge)pendingRestore.delete('08-02'); // retain historical data, never replay it into the new typed station
  let nextRestoreCheck=0;
  // A probe visit must never replay over, modify or replace a saved bench.
  // Park a resident host in memory, including any unsaved local work. The
  // visit uses the same original document, model and clock in its own host.
  const probe=createProbeOperator({open,acquire(id,title){
    if(!instrumentDefinition(id))throw Error('Missing instrument package '+id);
    close();
    if(wedge&&id==='08-02'){
      wedge.leave();
      if(!getDetail()?.selectLegacy08(true))throw Error('Legacy dry comparator cannot share an owned metric root.');
      title+=' · legacy dry registration comparator';
    }
    waiting.clear();
    const old=runs.get(id);
    const restoreLater=pendingRestore.has(id)||!!old?.saved.events.length;
    if(old?.ready){
      for(const index of old.pressed.keys())releaseHand(old,index,true);
      old.detail.reset();runs.delete(id);
    }else if(old)remove(old);
    const run=mount(id,title,true);
    run.parked=old?.ready?old:null;run.restoreLater=restoreLater;
    run.operating=true;
    return run;
  },release(run){
    if(runs.get(run.id)===run)remove(run);
  }});
  // A phase assembly can take control while the user is holding a switch
  // or the native package is still loading. Release inputs first. Keep the
  // same bench and pause its clock until the assembly relinquishes the ID.
  const covered=new Set();
  const wedge=nativeWedge?createNativeWedgeRoute({getDetail,announce,cover,blocked,blocksInstrument}):null;
  function cover(id,owned){
    if(owned===covered.has(id))return;
    if(owned)covered.add(id);else covered.delete(id);
    const run=runs.get(id);
    if(run&&!run.transient){
      if(owned){
        if(active===run)close();
        run.detail?.reset?.();run.mirroredStep=null;
        for(const index of run.pressed.keys())releaseHand(run,index,true);
        for(const [index,press] of waiting)if(press.run===run)waiting.delete(index);
        if(run.ready)run.saved.save(run.clock.step);
      }else run.lastTick=performance.now();
      onRunningChange?.(id,!owned&&run.ready&&run.operating);
    }
    getDetail()?.replace?.(id,owned);
  }
  function record(run,...entry) {
    run.saved.events.push([run.clock.step,...entry]);
    run.saved.save(run.clock.step);
  }
  function releaseHand(run,index,cancelled=false) {
    const end=run.pressed.get(index);
    if(!end)return;
    run.pressed.delete(index);pressOwners.delete(index);end(cancelled);
    record(run,'release',index,cancelled);
  }
  function close() {
    if(!active)return;
    for(const index of active.pressed.keys())releaseHand(active,index,true);
    active.panel?.dispose();active.panel=null;
    if(active.ready)active.saved.save(active.clock.step);
    active=null;
  }
  function remove(run) {
    if(active===run)close();
    for(const index of run.pressed.keys())releaseHand(run,index,true);
    for(const [index,press] of waiting)if(press.run===run)waiting.delete(index);
    if(run.ready)run.saved.save(run.clock.step);
    runs.delete(run.id);onRunningChange?.(run.id,false);run.abort.abort();
    if(run.parked){
      const old=run.parked;
      old.detail.reset();old.lastTick=performance.now();old.mirroredStep=null;
      runs.set(old.id,old);onRunningChange?.(old.id,old.operating);
    }else{
      if(run.detail)run.detail.clearLive();else getDetail()?.release(run.id);
      if(run.restoreLater)pendingRestore.add(run.id);
    }
    run.panel?.dispose();run.mirror.dispose();
    run.frame.remove();run.document?.dispose();
    if(wedge&&run.id==='08-02'&&run.transient)getDetail()?.selectLegacy08(false);
  }
  function failure(run,error) {
    if(runs.get(run.id)!==run)return;
    probe.fail(run,error);
    retryAfter.set(run.id,performance.now()+10000);
    remove(run);console.warn('Instrument '+run.id,error);
    announce('Could not open '+run.title+'. '+error.message);
  }
  function open(hit) {
    const id=hit.stationId;
    if(probe.id&&probe.id!==id)return;
    if(wedge&&id==='08-02'&&!probe.id){
      if(wedge.active){announce('Operate the named controls on the metric 4523D at Bond & seal, stop 4.');return;}
      announce('The installed 08-02 envelope overlaps neighboring equipment. Using its supported metric operating seat instead.');
      visitStation?.({key:'bond',stop:4,metric:true});
      return;
    }
    if(covered.has(id)||!instrumentDefinition(id))return;
    if(active?.id===id){
      if(hit.recall)active.recall=true;
      return;
    }
    close();
    const run=runs.get(id)||mount(id,hit.label);
    active=run;run.preview=false;
    if(run.ready){
      if(!run.operating)run.lastTick=performance.now();
      onRunningChange?.(id,true);
    }else announce('Loading '+run.title+'.');
    run.operating=true;
  }
  function mount(id,title,transient=false) {
    if(wedge&&id==='08-02'&&!transient)throw Error('Native 08-02 must not create a hidden instrument document.');
    pendingRestore.delete(id);
    const frame=document.createElement('iframe');
    frame.title='Instrument simulation';frame.dataset.instrument=id;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:absolute;width:960px;height:720px;left:-10000px;top:0;pointer-events:none;visibility:hidden;border:0';
    const clock=createInstrumentClock(),host=createInstrumentHost(frame,id,clock);
    const saved=transient?{events:[],end:0,save:()=>false}:createBenchSave(id,instrumentDefinition(id).package.sha256,storage,announce);
    const run={id,title,transient,abort:new AbortController(),frame,host,clock,saved,mirror:createInstrumentMirror(host),
      detail:null,pressed:new Map(),operating:false,ready:false,restoring:false,since:performance.now(),lastSave:0,lastTick:0};
    runs.set(id,run);frame.palaceBench=host;
    void load(run);
    return run;
  }
  async function load(run) {
    const {id,frame}=run;
    try {
      // The operator binds to the detail already displayed at this bench.
      // A teleport can arrive before its geometry transfer has finished.
      let detail=await getDetail()?.request(id);
      if(wedge&&id==='08-02'&&run.transient&&!detail)detail=await getDetail()?.request(id);
      if(runs.get(id)!==run)return;
      if(!detail)throw Error('Working model unavailable. Select the bench to retry.');
      run.detail=detail;
      const source=await loadInstrumentDocument(id,instrumentDefinition(id).package,run.abort.signal);
      if(runs.get(id)!==run){source.dispose();return;}
      run.document=source;frame.srcdoc=source.html;container.append(frame);
    }catch(error){failure(run,error);}
  }
  function tick(run) {run.clock.advance();run.host.tick(false);}
  async function restore(run) {
    run.restoring=true;
    const {events,end}=run.saved;
    const held=new Map();
    let cursor=0;
    const origin=new Vector3(),direction=new Vector3(),ray=new Ray(origin,direction);
    while(runs.get(run.id)===run) {
      const deadline=performance.now()+6;
      do {
        while(cursor<events.length && events[cursor][0]===run.clock.step) {
          const event=events[cursor++],type=event[1],index=event[2];
          if(type==='release'){held.get(index)?.(event[3]);held.delete(index);continue;}
          if(type==='panel') {
            const endPress=replayPanelControl(run.host.doc,event[3],index);
            if(endPress)held.set(index,endPress);
          }else{
            // Pre-fixture-toggle sessions always showed the teaching prop.
            run.host.setFixtureVisible(event[9]??true);
            origin.fromArray(event,3);direction.fromArray(event,6);
            run.host.scene.updateMatrixWorld(true);
            run.host.input(ray,index,false,event[10]);held.set(index,cancelled=>run.host.release(index,cancelled));
          }
          // A few instruments compute proof records asynchronously with WebCrypto.
          await run.host.settled();
          if(runs.get(run.id)!==run)return;
        }
        if(run.clock.step===end) {
          // A tab can disappear while a grip or two-sided switch is held.
          for(const [hand,release] of held){release(true);record(run,'release',hand,true);}
          run.fixtureVisible=!!(run.transient&&run.host.hasFixture);
          run.host.setFixtureVisible(run.fixtureVisible);
          run.restoring=false;run.ready=true;
          if(run.operating&&!covered.has(run.id))onRunningChange?.(run.id,true);
          run.lastTick=performance.now();run.lastSave=run.lastTick;
          return;
        }
        tick(run);
      }while(performance.now()<deadline);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  }
  function advance(run,time) {
    if(!run.ready) {
      if(run.restoring)return;
      run.host.tick();
      if(run.host.error)throw Error(run.host.error);
      const expected=run.detail?.group.userData.sourceModelCount??1;
      if(!run.host.scene||run.host.models.filter(model=>model.parent).length<expected){
        if(performance.now()-run.since>45000)throw Error('Model loading timed out.');
        return;
      }
      run.clock.start();
      restore(run).catch(error=>failure(run,error));
      return;
    }
    if(!run.operating)return;
    // Each open bench advances even if its room LOD or operator panel is hidden.
    // A suspended tab resumes at its last step without running hours in one frame.
    const speed=probe.tempo(run);
    if(!speed){run.lastTick=time;return;}
    const interval=stepMs/speed;
    run.lastTick=Math.max(run.lastTick,time-5*stepMs);
    while(time-run.lastTick>=interval){tick(run);run.lastTick+=interval;}
    if(run.host.error)throw Error(run.host.error);
    if(time-run.lastSave>=5000){run.saved.save(run.clock.step);run.lastSave=time;}
  }
  function toggleTrainingFixture(run){
    if(covered.has(run.id)||runs.get(run.id)!==run||!run.host.hasFixture)return;
    run.fixtureVisible=!run.fixtureVisible;
    run.host.setFixtureVisible(run.fixtureVisible);
    run.preview=false;run.mirroredStep=null;
    if(!run.fixtureVisible&&!run.operating&&active!==run&&!run.saved.events.length){
      run.detail.reset();run.preview=true;run.lastAim=performance.now();
    }
  }
  function readyAt(id) {
    const panel=active?.panel?.mesh;
    return !!(panel && active.id===id && active.ready && active.operating &&
      panel.parent===scene && panel.visible && scene.visible && active.detail.anchor.visible);
  }
  function display(run,eye) {
    const detail=run.detail;
    if(run.preview)return;
    if(active===run&&detail.bounds.distanceToPoint(eye)>7)close();
    // A location jump can reach a resident bench between detail scans.
    if(!detail.anchor.visible)return;
    if(run.mirroredStep!==run.clock.step){
      probe.withPose(run,run.mirror.sync);
      detail.setLive(run.mirror.group,run.mirror.modelBounds);
      run.mirroredStep=run.clock.step;
    }
    if(active!==run)return;
    detail.bounds.getCenter(anchor);
    if(!run.panel) {
      // Gate the shortcut on the actual registered station, never its display title.
      const review=getSpecimenAction && (run.id==='01-01'||run.id==='05-02'||run.id==='10-01')
        ? ()=>readyAt(run.id)?getSpecimenAction(run.id):null : null;
      run.panel=createInstrumentPanel(run.title,run.host.doc,()=>{
        close();
        if(run.transient)return;
        const saved=run.saved.save(run.clock.step);
        run.operating=false;onRunningChange?.(run.id,false);
        announce(run.title+(saved?' paused and saved in this browser.':' paused in memory. Keep this tab open.'));
      },{
        available:()=>run.host.hasFixture,
        visible:()=>!!run.fixtureVisible,
        toggle:()=>toggleTrainingFixture(run)
      },run.transient?null:review,run.transient,run.transient?probe:null,
        !run.transient&&visitStation?{
          routes:instrumentDefinition(run.id).routes,
          select(visit){
            if(active===run&&readyAt(run.id)&&!run.pressed.size)visitStation(visit);
          }
        }:null);
      scene.add(run.panel.mesh);
      if(review)run.panel.render();
      run.recall=true;
    }
    if(run.recall&&!run.panel.moving){
      run.recall=false;
      toward.copy(eye).sub(anchor);toward.y=0;
      if(toward.lengthSq()<1e-6)toward.set(0,0,1);
      toward.normalize();side.crossVectors(up,toward);
      const extent=detail.bounds;
      const surface=new Ray(eye.clone(),anchor.clone().sub(eye).normalize()).intersectBox(extent,new Vector3())||anchor;
      run.panel.mesh.position.copy(surface).addScaledVector(toward,.18).addScaledVector(side,.34);
      run.panel.mesh.position.y=Math.max(.70,Math.min(eye.y-.10,surface.y+.25));
      if(run.transient){
        run.panel.mesh.position.copy(eye).addScaledVector(toward,-.625).addScaledVector(side,.185);
        run.panel.mesh.position.y=Math.max(1.27,eye.y-.174);
      }
      run.panel.mesh.lookAt(eye);run.panel.mesh.updateMatrixWorld(true);
      announce(run.title+' ready. Drag or grip the panel title to move it. Select the housing to bring it back.');
    }
    const requested=run.transient&&probe.status().requested;
    if(run.panelAction!==requested||performance.now()-(run.panelTime||0)>175){
      run.panelAction=requested;run.panel.render();run.panelTime=performance.now();
    }
  }
  function restoreNearby(time){
    if(!pendingRestore.size||time<nextRestoreCheck)return;
    nextRestoreCheck=time+500;
    for(const run of runs.values())if(!run.ready)return;
    const detail=getDetail();
    for(const id of pendingRestore){
      if(!instrumentDefinition(id)){pendingRestore.delete(id);continue;}
      if(!covered.has(id)&&detail?.get(id)?.anchor.visible){
        mount(id,targets.portFrame(id)?.userData.equipmentLabel||id);
        break;
      }
    }
  }
  function update(time,eye,show=true) {
    if(show)restoreNearby(time);
    for(const run of runs.values())try {
      if(run.preview&&!waitingHas(run)&&(time-run.lastAim>5000||!show)){remove(run);continue;}
      if(!run.transient&&covered.has(run.id))continue;
      advance(run,time);
      if(!run.ready)continue;
      probe.advance(run);
      for(const [index,press] of waiting){
        if(press.run!==run)continue;
        waiting.delete(index);
        if(!show||!run.detail.anchor.visible||run.detail.bounds.distanceToPoint(eye)>5)continue;
        const surface=getDetail()?.pick(press.ray);
        if(surface?.stationId!==run.id)continue;
        if(press.fixture){toggleTrainingFixture(run);continue;}
        const part=partHit(run,press.ray,index,surface);
        if(part){part.press(index);if(press.released)releaseHand(run,index);}
        else open({stationId:run.id,label:run.title});
      }
      if(show)display(run,eye);
      else if(active===run)close();
    }catch(error){failure(run,error);}
  }
  function waitingHas(run) {
    for(const press of waiting.values())if(press.run===run)return true;
    return false;
  }
  function prepare(hit) {
    const id=hit.stationId;
    if(covered.has(id)||(probe.id&&id!==probe.id))return null;
    let run=runs.get(id);
    if(!run){
      if(performance.now()<(retryAfter.get(id)||0))return null;
      // Only the two pointers can need speculative hosts. Aiming across a
      // row of benches must not accumulate 199 running exhibit documents.
      const previews=[...runs.values()].filter(r=>r.preview&&!waitingHas(r));
      if(previews.length>=2)remove(previews.sort((a,b)=>a.lastAim-b.lastAim)[0]);
      run=mount(id,hit.label);
      run.preview=!run.saved.events.length;
    }
    run.lastAim=performance.now();
    return run;
  }
  function partHit(run,ray,index,surface) {
    if(!run.ready||!run.detail.anchor.visible)return null;
    const matrix=run.detail.group.matrixWorld;
    inverse.copy(matrix).invert();
    nativeRay.copy(ray.ray).applyMatrix4(inverse);
    const selected=run.host.input(nativeRay,index,true);
    if(!selected)return null;
    const point=selected.point.applyMatrix4(matrix),distance=point.distanceTo(ray.ray.origin);
    // Native targets may extend a few millimetres inside their visible trim.
    // A solid housing in front of one still intercepts a room pointer.
    if(surface&&distance>surface.distance+.015&&!surface.object.material?.transparent)return null;
    if(distance<ray.near||distance>ray.far||blocked(ray.ray.origin,ray.ray.direction,distance))return null;
    const source=nativeRay.clone(),label=selected.label;
    const motion=Object.hasOwn(selected,'motion')?selected.motion:/\b(knob|dial|wheel|rotary|encoder)\b/i.test(label)?'turn':
      /\b(handle|door|drawer|lever|lid|hatch|latch|slide|tray)\b/i.test(label)?'pull':null;
    if(run.access?.label===label){
      const item=run.access.item;
      return {point,distance,stationId:run.id,id:run.id,command:true,physical:true,
        label:item.caption+' · '+label,press(hand){
          if(covered.has(run.id)||runs.get(run.id)!==run||run.access?.item!==item||item.el.disabled||!probe.accept(run,item.key))return;
          release(hand,true);
          const end=item.run(hand);
          record(run,'panel',hand,item.key);
          run.pressed.set(hand,cancelled=>{
            end?.(cancelled);probe.completePress(run,item.key,cancelled);run.access=null;run.feedback=null;run.mirroredStep=null;
          });
          pressOwners.set(hand,run);
        }};
    }
    const feedback=run.feedback?.label===label&&performance.now()<run.feedback.until?run.feedback.text:'';
    let used=false;
    return {point,distance,stationId:run.id,id:run.id,command:true,physical:true,label,motion,feedback,directional:selected.directional,press(hand,reverse=false){
      if(covered.has(run.id)||runs.get(run.id)!==run)return false;
      if(!probe.accept(run,selected.commandId))return 'Use the highlighted operator control';
      if(used){
        const current=run.host.input(source,hand,true);
        if(!current||(selected.key?current.key!==selected.key:current.label!==label))return false;
      }
      used=true;release(hand,true);
      run.preview=false;
      if(!run.operating){run.operating=true;run.lastTick=performance.now();onRunningChange?.(run.id,true);}
      run.host.input(source,hand,false,reverse);
      run.pressed.set(hand,cancelled=>{run.host.release(hand,cancelled);probe.completePress(run,selected.commandId,cancelled);});pressOwners.set(hand,run);
      record(run,'part',hand,...source.origin.toArray(),...source.direction.toArray(),!!run.fixtureVisible,reverse);
      run.mirroredStep=null;
      const status=run.host.doc?.querySelector('#message,#msg,#feedback,#notice,[role=status],#status')?.textContent?.trim();
      const item=status&&accessControl(run.host.doc,status);
      run.access=item?{label,item}:null;
      if(status)run.feedback={label,text:status.replace(/\s+/g,' ').slice(0,135),until:performance.now()+2500};
      return status?run.feedback.text:true;
    }};
  }
  function panelHit(ray) {
    const run=active,hit=run?.panel?.pick(ray);
    if(!hit)return null;
    return {...hit,stationId:run.id,id:run.id,command:true,press(index){
      if(active!==run||covered.has(run.id)||hit.valid?.()===false)return;
      release(index,true);
      if(hit.controlKey&&!probe.accept(run,hit.controlKey))return;
      if(hit.controlKey)run.access=null;
      const end=hit.press(index);
      if(hit.controlKey)record(run,'panel',index,hit.controlKey);
      if(end&&run===active){
        run.pressed.set(index,cancelled=>{end(cancelled);probe.completePress(run,hit.controlKey,cancelled);});
        pressOwners.set(index,run);
      }else if(hit.controlKey)probe.completePress(run,hit.controlKey);
    }};
  }
  probe.panelDistance=ray=>{
    if(!active?.transient||!active.panel)return Infinity;
    active.panel.mesh.updateWorldMatrix(true,false);
    return ray.intersectObject(active.panel.mesh,false)[0]?.distance??Infinity;
  };
  probe.dismiss=()=>{if(active?.transient)close();};
  function pick(ray,index=0) {
    const panel=panelHit(ray);
    const station=getDetail()?.pick(ray);
    if(panel&&(!station||panel.distance<=station.distance)){
      return blocked(ray.ray.origin,ray.ray.direction,panel.distance)?null:panel;
    }
    if(!station||covered.has(station.stationId)||(probe.id&&station.stationId!==probe.id)||blocked(ray.ray.origin,ray.ray.direction,station.distance))return null;
    const run=runs.get(station.stationId);
    if(run?.ready){
      run.lastAim=performance.now();
      try{
        const part=partHit(run,ray,index,station);
        if(part)return panel&&panel.distance<part.distance?panel:part;
      }catch(error){failure(run,error);return null;}
      return offer(station);
    }
    return coldHit(station,ray);
  }
  function coldHit(hit,ray) {
    if(wedge&&hit.stationId==='08-02'&&!probe.id){
      if(wedge.active)return null;
      return {...hit,command:true,label:'08-02 · operate at supported metric seat',physical:true,press:()=>open(hit)};
    }
    if(covered.has(hit.stationId)||!instrumentDefinition(hit.stationId)||(probe.id&&hit.stationId!==probe.id))return null;
    const frozen=new Raycaster(ray.ray.origin.clone(),ray.ray.direction.clone(),ray.near,ray.far);
    function queue(index,fixture=false){
      if(covered.has(hit.stationId)||(probe.id&&hit.stationId!==probe.id))return;
      release(index,true);
      const run=prepare(hit);
      if(!run){announce('Controls are still loading for '+hit.label+'. Try again shortly.');return;}
      waiting.set(index,{run,ray:frozen,released:false,fixture});
    }
    return {...hit,command:true,label:hit.label+' · Preparing controls',physical:true,
      prepare:()=>prepare(hit),press:index=>queue(index),
      fixtureAction:hasFixtureShortcut(hit.stationId)?index=>queue(index,true):null};
  }
  function occludes(ray,distance) {
    const limit=ray.far,hits=[];
    ray.far=Math.min(limit,distance-.012);
    try{
      active?.panel?.mesh.raycast(ray,hits);
      return hits.length>0||!!getDetail()?.pick(ray);
    }finally{ray.far=limit;}
  }
  function release(index,cancelled=false) {
    const pending=waiting.get(index);
    if(pending){if(cancelled)waiting.delete(index);else pending.released=true;}
    const run=pressOwners.get(index);
    if(run)releaseHand(run,index,cancelled);
  }
  function offer(hit,ray) {
    if(wedge&&hit.stationId==='08-02'&&!probe.id){
      if(wedge.active)return null;
      return {...hit,mass:null,command:true,label:'08-02 · operate at supported metric seat',press:()=>open(hit)};
    }
    if(covered.has(hit.stationId)||!instrumentDefinition(hit.stationId)||(probe.id&&hit.stationId!==probe.id))return null;
    if(ray&&!runs.get(hit.stationId)?.ready)return coldHit(hit,ray);
    const run=runs.get(hit.stationId);
    const fixture=run?.ready&&hasFixtureShortcut(hit.stationId);
    const recall=run&&active===run;
    return {...hit,mass:null,command:true,label:hit.label+(recall?' · Recall operator panel':' · Open instrument controls'),
      press:()=>{if(recall&&active===run)run.recall=true;else open(hit);},
      fixtureAction:fixture?()=>toggleTrainingFixture(run):null,fixtureVisible:run?.fixtureVisible};
  }
  function checkpoint(event){if(event?.type==='pagehide')wedge?.suspendNavigation();else wedge?.cancel();for(const run of runs.values())if(run.ready)run.saved.save(run.clock.step);}
  function dispose(){wedge?.leave();probe.detach();for(const run of runs.values())remove(run);}
  function catalog() {
    return stationIds.map(id=>({id:'instrument-'+id,instrument:id,
      label:id+' · '+(targets.portFrame(id)?.userData.equipmentLabel||id)}));
  }
  function approach(id,nav,blocksInstrument) {
    const station=targets.portFrame(id);
    if(!station)return null;
    station.updateWorldMatrix(true,false);
    const data=station.userData,bounds=data.equipmentLocalBounds;
    const pose=new Matrix4().fromArray(data.equipmentBasis).premultiply(station.matrixWorld);
    const detail=getDetail(),model=detail?.get(id);
    model?.place?.(station);
    const detailedBounds=model?.bounds;
    const box=detailedBounds??new Box3(new Vector3().fromArray(bounds),new Vector3().fromArray(bounds,3)).applyMatrix4(pose);
    const at=box.getCenter(new Vector3()),half=box.getSize(new Vector3()).multiplyScalar(.5);
    // A line through a gap between the jaws of another instrument can still
    // leave nearly the entire panel behind that instrument. Keep a clear
    // corridor to the target, including before detailed meshes have loaded.
    const nearby=[];
    for(const other of stationIds){
      if(other===id||covered.has(other))continue;
      const frame=targets.portFrame(other),b=frame?.userData.equipmentLocalBounds;
      if(!b)continue;
      frame.updateWorldMatrix(true,false);
      const transform=new Matrix4().fromArray(frame.userData.equipmentBasis).premultiply(frame.matrixWorld);
      const obstacle=new Box3(new Vector3().fromArray(b),new Vector3().fromArray(b,3)).applyMatrix4(transform);
      const visible=detail?.get(other);
      if(visible?.anchor?.visible&&visible.bounds)obstacle.union(visible.bounds);
      if(obstacle.distanceToPoint(at)<5)nearby.push(obstacle.expandByScalar(.085));
    }
    let fallback=null;
    const point=new Vector3();
    for(const gap of [.72,1.12,1.65,2.30,3.0])for(let i=0;i<48;i++) {
      const angle=Math.ceil(i/2)*Math.PI/24*(i%2?1:-1);
      const dir=new Vector3(Math.sin(angle),0,Math.cos(angle)).transformDirection(pose);
      const radius=Math.min(half.x/Math.abs(dir.x||1e-9),half.z/Math.abs(dir.z||1e-9))+gap;
      const eye=at.clone().addScaledVector(dir,radius),y=nav.floorAt(eye.x,eye.z,0);
      if(y===null)continue;
      eye.y=y+1.62;
      for(const fraction of [.55,.88,.25]){
        const target=at.clone();target.y=box.min.y+(box.max.y-box.min.y)*fraction;
        const aim=target.clone().sub(eye).normalize();
        const surface=new Ray(eye,aim).intersectBox(box,new Vector3());
        if(!surface||eye.distanceTo(surface)>3.92)continue;
        const ray=new Raycaster(eye,aim,0,Math.max(0,eye.distanceTo(surface)-.04));
        const narrow=nearby.some(b=>b.containsPoint(eye)||
          (ray.ray.intersectBox(b,point)&&point.distanceTo(eye)<ray.far));
        if(narrow&&fallback)continue;
        if(blocksInstrument(ray,id)||detail?.pick?.(ray,id))continue;
        const stop={x:eye.x,z:eye.z,y,yaw:Math.atan2(eye.x-at.x,eye.z-at.z),aimHeight:target.y,aimRange:radius};
        if(!narrow)return stop;
        // Keep access to a recessed machine when every approach is tight.
        fallback=stop;
      }
    }
    return fallback;
  }
  function isRunning(id){const run=runs.get(id);return !covered.has(id)&&!!run?.ready&&!!run.operating;}
  return {probe,nativeWedge:wedge,resumeNative:()=>wedge?.resumeNavigation(),cover,offer,pick,occludes,release,update,close,open,catalog,approach,checkpoint,dispose,isRunning,readyAt,get active(){return active?.id;}};
}
