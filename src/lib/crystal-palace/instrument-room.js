import {Box3, Matrix4, Ray, Raycaster, Vector3} from 'three';
import records from './instrument-packages.json' with {type:'json'};
import {loadInstrumentDocument} from './instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from './instrument-host.js';
import {createInstrumentPanel,replayPanelControl} from './instrument-panel.js';

import {createInstrumentClock,createBenchSave,savedBenchIds,stepMs} from './instrument-session.js';

const up=new Vector3(0,1,0);
export function createRoomInstruments({scene,targets,container,announce,blocked,onRunningChange,getDetail}) {
  const inverse=new Matrix4(),nativeRay=new Ray();
  const anchor=new Vector3(),toward=new Vector3(),side=new Vector3();
  const runs=new Map();
  let active=null,storage;
  try{storage=globalThis.localStorage;}catch{}
  const pendingRestore=savedBenchIds(storage);
  let nextRestoreCheck=0;
  function record(run,...entry) {
    run.saved.events.push([run.clock.step,...entry]);
    run.saved.save(run.clock.step);
  }
  function releaseHand(run,index,cancelled=false) {
    const end=run.pressed.get(index);
    if(!end)return;
    run.pressed.delete(index);end(cancelled);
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
    if(run.ready)run.saved.save(run.clock.step);
    runs.delete(run.id);onRunningChange?.(run.id,false);run.abort.abort();
    if(run.detail)run.detail.clearLive();else getDetail()?.release(run.id);
    run.panel?.dispose();run.mirror.dispose();
    run.frame.remove();run.document?.dispose();
  }
  function failure(run,error) {
    if(runs.get(run.id)!==run)return;
    remove(run);console.warn('Instrument '+run.id,error);
    announce('Could not open '+run.title+'. '+error.message);
  }
  function open(hit) {
    const id=hit.stationId;
    if(!records[id]||active?.id===id)return;
    close();
    const run=runs.get(id)||mount(id,hit.label);
    active=run;
    if(run.ready){
      if(!run.operating)run.lastTick=performance.now();
      onRunningChange?.(id,true);
    }else announce('Loading '+run.title+'.');
    run.operating=true;
  }
  function mount(id,title) {
    pendingRestore.delete(id);
    const frame=document.createElement('iframe');
    frame.title='Instrument simulation';frame.dataset.instrument=id;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:absolute;width:960px;height:720px;left:-10000px;top:0;pointer-events:none;visibility:hidden;border:0';
    const clock=createInstrumentClock(),host=createInstrumentHost(frame,id,clock);
    const saved=createBenchSave(id,records[id].sha256,storage,announce);
    const run={id,title,abort:new AbortController(),frame,host,clock,saved,mirror:createInstrumentMirror(host),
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
      const detail=await getDetail()?.request(id);
      if(runs.get(id)!==run)return;
      if(!detail)throw Error('Working model unavailable. Select the bench to retry.');
      run.detail=detail;
      const source=await loadInstrumentDocument(id,records[id],run.abort.signal);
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
            run.host.input(ray,index,false);held.set(index,()=>run.host.release(index));
          }
          // A few instruments compute proof records asynchronously with WebCrypto.
          await run.host.settled();
          if(runs.get(run.id)!==run)return;
        }
        if(run.clock.step===end) {
          // A tab can disappear while a grip or two-sided switch is held.
          for(const [hand,release] of held){release(true);record(run,'release',hand,true);}
          run.host.setFixtureVisible(false);
          run.restoring=false;run.ready=true;
          if(run.operating)onRunningChange?.(run.id,true);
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
    run.lastTick=Math.max(run.lastTick,time-5*stepMs);
    while(time-run.lastTick>=stepMs){tick(run);run.lastTick+=stepMs;}
    if(run.host.error)throw Error(run.host.error);
    if(time-run.lastSave>=5000){run.saved.save(run.clock.step);run.lastSave=time;}
  }
  function display(run,eye) {
    const detail=run.detail;
    if(active===run&&detail.bounds.distanceToPoint(eye)>7)close();
    // A location jump can reach a resident bench between detail scans.
    if(!detail.anchor.visible)return;
    if(run.mirroredStep!==run.clock.step){
      run.host.scene.updateMatrixWorld(true);
      run.mirror.sync();
      detail.setLive(run.mirror.group);
      run.mirroredStep=run.clock.step;
    }
    if(active!==run)return;
    detail.bounds.getCenter(anchor);
    if(!run.panel) {
      run.panel=createInstrumentPanel(run.title,run.host.doc,()=>{
        close();
        const saved=run.saved.save(run.clock.step);
        run.operating=false;onRunningChange?.(run.id,false);
        announce(run.title+(saved?' paused and saved in this browser.':' paused in memory. Keep this tab open.'));
      },{
        available:()=>run.host.hasFixture,
        visible:()=>!!run.fixtureVisible,
        toggle(){
          run.fixtureVisible=!run.fixtureVisible;
          run.host.setFixtureVisible(run.fixtureVisible);
          run.mirroredStep=null;
        }
      });
      scene.add(run.panel.mesh);
      toward.copy(eye).sub(anchor);toward.y=0;
      if(toward.lengthSq()<1e-6)toward.set(0,0,1);
      toward.normalize();side.crossVectors(up,toward);
      const extent=detail.bounds;
      const surface=new Ray(eye.clone(),anchor.clone().sub(eye).normalize()).intersectBox(extent,new Vector3())||anchor;
      run.panel.mesh.position.copy(surface).addScaledVector(toward,.18).addScaledVector(side,.34);
      run.panel.mesh.position.y=Math.max(.70,Math.min(eye.y-.10,surface.y+.25));
      run.panel.mesh.lookAt(eye);run.panel.mesh.updateMatrixWorld(true);
      announce(run.title+' ready. Point at a part or use the operator panel.');
    }
    if(performance.now()-(run.panelTime||0)>175){run.panel.render();run.panelTime=performance.now();}
  }
  function restoreNearby(time){
    if(!pendingRestore.size||time<nextRestoreCheck)return;
    nextRestoreCheck=time+500;
    for(const run of runs.values())if(!run.ready)return;
    const detail=getDetail();
    for(const id of pendingRestore){
      if(!records[id]){pendingRestore.delete(id);continue;}
      if(detail?.get(id)?.anchor.visible){
        mount(id,targets.portFrame(id)?.userData.equipmentLabel||id);
        break;
      }
    }
  }
  function update(time,eye,show=true) {
    if(show)restoreNearby(time);
    for(const run of runs.values())try {
      advance(run,time);
      if(!run.ready)continue;
      if(show)display(run,eye);
      else if(active===run)close();
    }catch(error){failure(run,error);}
  }
  function pick(ray,index=0) {
    const run=active;
    let hit=null;
    if(run?.panel){
      hit=run.panel.pick(ray);
      if(hit) {
        const panelPress=hit.press;
        const key=hit.controlKey;
        hit.press=index=>{
          if(active!==run)return;
          const end=panelPress(index);
          if(key)record(run,'panel',index,key);
          if(end&&run===active)run.pressed.set(index,end);
        };
      }
      inverse.copy(run.detail.group.matrixWorld).invert();
      nativeRay.copy(ray.ray).applyMatrix4(inverse);
      try{
        const selected=run.host.input(nativeRay,index,true);
        if(selected) {
          const point=selected.point.applyMatrix4(run.detail.group.matrixWorld);
          const distance=point.distanceTo(ray.ray.origin);
          if(distance>=ray.near&&distance<=ray.far&&(!hit||hit.distance>distance)){
            const source=nativeRay.clone();
            hit={point,distance,label:selected.label,press(index){
              if(active!==run)return;
              run.host.input(source,index,false);run.pressed.set(index,()=>run.host.release(index));
              record(run,'part',index,...source.origin.toArray(),...source.direction.toArray(),!!run.fixtureVisible);
            }};
          }
        }
      }catch(error){failure(run,error);return null;}
      if(hit)hit={...hit,stationId:run.id,id:run.id,command:true};
    }
    const stationHit=getDetail()?.pick(ray);
    if(stationHit&&stationHit.stationId!==active?.id&&(!hit||stationHit.distance<hit.distance)){
      hit=offer(stationHit);
    }
    if(!hit||blocked(ray.ray.origin,ray.ray.direction,hit.distance))return null;
    return hit;
  }
  function occludes(ray,distance) {
    const run=active;if(!run?.panel)return false;
    const limit=ray.far,hits=[];
    ray.far=Math.min(limit,distance-.012);
    try{
      run.panel.mesh.raycast(ray,hits);
      if(hits.length)return true;
      return getDetail()?.pick(ray)?.stationId===run.id;
    }finally{ray.far=limit;}
  }
  function release(index) {if(active)releaseHand(active,index);}
  function offer(hit) {
    if(!records[hit.stationId]||hit.stationId===active?.id)return null;
    return {...hit,mass:null,command:true,label:hit.label+' · Open instrument controls',press:()=>open(hit)};
  }
  function checkpoint(){for(const run of runs.values())if(run.ready)run.saved.save(run.clock.step);}
  function dispose(){for(const run of runs.values())remove(run);}
  function catalog() {
    return Object.keys(records).map(id=>({id:'instrument-'+id,instrument:id,
      label:id+' · '+(targets.portFrame(id)?.userData.equipmentLabel||id)}));
  }
  function approach(id,nav,blocksInstrument) {
    const station=targets.portFrame(id);
    if(!station)return null;
    station.updateWorldMatrix(true,false);
    const data=station.userData,bounds=data.equipmentLocalBounds;
    const pose=new Matrix4().fromArray(data.equipmentBasis).premultiply(station.matrixWorld);
    const detailedBounds=getDetail()?.get(id)?.bounds;
    const box=detailedBounds??new Box3(new Vector3().fromArray(bounds),new Vector3().fromArray(bounds,3)).applyMatrix4(pose);
    const at=box.getCenter(new Vector3()),half=box.getSize(new Vector3()).multiplyScalar(.5);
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
        if(blocksInstrument(ray,id))continue;
        return {x:eye.x,z:eye.z,y,yaw:Math.atan2(eye.x-at.x,eye.z-at.z),aimHeight:target.y,aimRange:radius};
      }
    }
    return null;
  }
  function isRunning(id){const run=runs.get(id);return !!run?.ready&&!!run.operating;}
  return {offer,pick,occludes,release,update,close,open,catalog,approach,checkpoint,dispose,isRunning,get active(){return active?.id;}};
}
