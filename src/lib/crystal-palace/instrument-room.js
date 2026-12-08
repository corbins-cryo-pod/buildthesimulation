import {Box3, Group, Matrix4, Ray, Raycaster, Vector3} from 'three';
import records from './instrument-packages.json' with {type:'json'};
import {loadInstrumentDocument} from './instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from './instrument-host.js';
import {createInstrumentPanel,replayPanelControl} from './instrument-panel.js';

import {createInstrumentClock,createBenchSave,stepMs} from './instrument-session.js';

const up=new Vector3(0,1,0);
export function createRoomInstruments({scene,targets,container,announce,blocked,onRunningChange}) {
  const transform=new Matrix4(),inverse=new Matrix4(),nativeRay=new Ray();
  const size=new Vector3(),nativeSize=new Vector3(),center=new Vector3(),origin=new Vector3();
  const anchor=new Vector3(),toward=new Vector3(),side=new Vector3();
  const runs=new Map();
  let active=null,storage;
  try{storage=globalThis.localStorage;}catch{}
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
  function showModel(run,show) {
    if(run.shown===show)return;
    run.shown=show;run.anchor.visible=show;
    targets.coverInstrument(run.id,show);
  }
  function remove(run) {
    if(active===run)close();
    if(run.ready)run.saved.save(run.clock.step);
    runs.delete(run.id);onRunningChange?.(run.id,false);run.abort.abort();
    showModel(run,false);run.panel?.dispose();run.mirror.dispose();run.anchor.removeFromParent();
    run.frame.remove();run.document?.dispose();
  }
  function failure(run,error) {
    if(runs.get(run.id)!==run)return;
    remove(run);console.warn('Instrument '+run.id,error);
    announce('Could not open '+run.title+'. '+error.message);
  }
  async function open(hit) {
    const id=hit.stationId;
    if(active?.id===id)return;
    close();
    if(runs.has(id)){
      active=runs.get(id);
      if(active.paused){active.paused=false;active.lastTick=performance.now();onRunningChange?.(id,true);}
      return;
    }
    const frame=document.createElement('iframe');
    frame.title='Instrument simulation';frame.dataset.instrument=id;frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:absolute;width:960px;height:720px;left:-10000px;top:0;pointer-events:none;visibility:hidden;border:0';
    const clock=createInstrumentClock(),host=createInstrumentHost(frame,id,clock);
    const saved=createBenchSave(id,records[id].sha256,storage,announce);
    const run={id,title:hit.label,abort:new AbortController(),frame,host,clock,saved,mirror:createInstrumentMirror(host),
      anchor:new Group(),bounds:new Box3(),pressed:new Map(),ready:false,restoring:false,shown:false,since:performance.now(),lastSave:0,lastTick:0};
    active=run;runs.set(id,run);frame.palaceBench=host;
    try {
      announce((saved.events.length?'Restoring ':'Loading ')+run.title+'.');
      const source=await loadInstrumentDocument(id,records[id],run.abort.signal);
      if(runs.get(id)!==run){source.dispose();return;}
      run.document=source;frame.srcdoc=source.html;container.append(frame);
      run.anchor.name=run.title+' · Working instrument';run.anchor.matrixAutoUpdate=false;
      run.anchor.visible=false;run.anchor.add(run.mirror.group);scene.add(run.anchor);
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
          run.restoring=false;run.ready=true;onRunningChange?.(run.id,true);run.lastTick=performance.now();run.lastSave=run.lastTick;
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
      if(!run.host.scene||!run.host.models.some(model=>model.parent)){
        if(performance.now()-run.since>45000)throw Error('Model loading timed out.');
        return;
      }
      run.clock.start();
      restore(run).catch(error=>failure(run,error));
      return;
    }
    // Each open bench advances even if its room LOD or operator panel is hidden.
    // A suspended tab resumes at its last step without running hours in one frame.
    run.lastTick=Math.max(run.lastTick,time-5*stepMs);
    while(time-run.lastTick>=stepMs){tick(run);run.lastTick+=stepMs;}
    if(run.host.error)throw Error(run.host.error);
    if(time-run.lastSave>=5000){run.saved.save(run.clock.step);run.lastSave=time;}
  }
  function display(run,station,eye) {
    const data=station.userData,local=data.equipmentLocalBounds;
    if(!local)throw Error('Missing station dimensions.');
    station.updateWorldMatrix(true,false);
    transform.fromArray(data.equipmentBasis).premultiply(station.matrixWorld);
    const box=new Box3(new Vector3().fromArray(local),new Vector3().fromArray(local,3));
    box.getCenter(anchor).applyMatrix4(transform);
    if(anchor.distanceTo(eye)>Math.max(7,box.getSize(size).length()+4)){
      if(active===run)close();
      showModel(run,false);return;
    }
    run.anchor.matrix.copy(transform);run.anchor.matrixWorldNeedsUpdate=true;
    if(!run.shown||run.mirroredStep!==run.clock.step){
      run.host.scene.updateMatrixWorld(true);run.mirror.sync();run.mirroredStep=run.clock.step;
    }
    const loaded=run.host.models.filter(model=>model.parent).length;
    if(run.count!==loaded) {
      const bounds=run.mirror.modelBounds();
      if(bounds.isEmpty())return;
      bounds.getSize(nativeSize);box.getSize(size);
      const scale=Math.min(...['x','y','z'].filter(k=>nativeSize[k]>0).map(k=>size[k]/nativeSize[k]));
      if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid model bounds.');
      bounds.getCenter(origin);box.getCenter(center);
      const group=run.mirror.group;
      group.position.set(center.x-origin.x*scale,box.min.y-bounds.min.y*scale,center.z-origin.z*scale);
      group.scale.setScalar(scale);run.count=loaded;
    }
    run.bounds.copy(box).applyMatrix4(transform);
    showModel(run,true);run.anchor.updateMatrixWorld(true);
    if(active!==run)return;
    if(!run.panel) {
      run.panel=createInstrumentPanel(run.title,run.host.doc,()=>{
        close();
        if(run.saved.save(run.clock.step)){
          remove(run);announce(run.title+' paused and saved in this browser.');
        }else{
          run.paused=true;showModel(run,false);onRunningChange?.(run.id,false);
          announce(run.title+' paused in memory. Browser saving is unavailable. Keep this tab open.');
        }
      });
      scene.add(run.panel.mesh);
      toward.copy(eye).sub(anchor);toward.y=0;
      if(toward.lengthSq()<1e-6)toward.set(0,0,1);
      toward.normalize();side.crossVectors(up,toward);
      const extent=box.clone().applyMatrix4(transform);
      const surface=new Ray(eye.clone(),anchor.clone().sub(eye).normalize()).intersectBox(extent,new Vector3())||anchor;
      run.panel.mesh.position.copy(surface).addScaledVector(toward,.18).addScaledVector(side,.34);
      run.panel.mesh.position.y=Math.max(.70,Math.min(eye.y-.10,surface.y+.25));
      run.panel.mesh.lookAt(eye);run.panel.mesh.updateMatrixWorld(true);
      announce(run.title+' ready. Point at a part or use the operator panel.');
    }
    if(performance.now()-(run.panelTime||0)>175){run.panel.render();run.panelTime=performance.now();}
  }
  function update(time,eye,show=true) {
    for(const run of runs.values())try {
      if(run.paused)continue;
      advance(run,time);
      if(!run.ready)continue;
      const station=show && targets.portFrame(run.id);
      if(station)display(run,station,eye);
      else{if(active===run)close();showModel(run,false);}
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
      inverse.copy(run.mirror.group.matrixWorld).invert();
      nativeRay.copy(ray.ray).applyMatrix4(inverse);
      try{
        const selected=run.host.input(nativeRay,index,true);
        if(selected) {
          const point=selected.point.applyMatrix4(run.mirror.group.matrixWorld);
          const distance=point.distanceTo(ray.ray.origin);
          if(distance>=ray.near&&distance<=ray.far&&(!hit||hit.distance>distance)){
            const source=nativeRay.clone();
            hit={point,distance,label:selected.label,press(index){
              if(active!==run)return;
              run.host.input(source,index,false);run.pressed.set(index,()=>run.host.release(index));
              record(run,'part',index,...source.origin.toArray(),...source.direction.toArray());
            }};
          }
        }
      }catch(error){failure(run,error);return null;}
      if(hit)hit={...hit,stationId:run.id,id:run.id,command:true};
    }
    // Static station meshes are covered while their running model is visible.
    // Select that model to return the one operator panel to its bench.
    for(const other of runs.values()){
      if(other===active||!other.shown||!ray.ray.intersectsBox(other.bounds))continue;
      const contact=ray.intersectObjects(other.mirror.group.children,false).find(h=>h.object.visible);
      if(contact&&(!hit||contact.distance<hit.distance))hit={...contact,stationId:other.id,id:other.id,command:true,
        label:other.title+' · Resume controls',press:()=>open({stationId:other.id,label:other.title})};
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
      for(const mesh of run.mirror.group.children)if(mesh.isMesh&&mesh.visible){
        mesh.raycast(ray,hits);if(hits.length)return true;
      }
      return false;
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
    const box=new Box3(new Vector3().fromArray(bounds),new Vector3().fromArray(bounds,3)).applyMatrix4(pose);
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
  function isRunning(id){const run=runs.get(id);return !!run?.ready&&!run.paused;}
  return {offer,pick,occludes,release,update,close,open,catalog,approach,checkpoint,dispose,isRunning,get active(){return active?.id;}};
}
