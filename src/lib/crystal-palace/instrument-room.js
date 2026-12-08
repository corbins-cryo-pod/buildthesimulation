import {Box3, Group, Matrix4, Ray, Raycaster, Vector3} from 'three';
import records from './instrument-packages.json' with {type:'json'};
import {loadInstrumentDocument} from './instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from './instrument-host.js';
import {createInstrumentPanel} from './instrument-panel.js';

const up=new Vector3(0,1,0);
export function createRoomInstruments({scene,targets,container,announce,blocked}) {
  const transform=new Matrix4(),inverse=new Matrix4(),nativeRay=new Ray();
  const size=new Vector3(),nativeSize=new Vector3(),center=new Vector3(),origin=new Vector3();
  const anchor=new Vector3(),toward=new Vector3(),side=new Vector3();
  let active=null,clock=0;
  function close() {
    const run=active;if(!run)return;
    active=null;run.abort.abort();
    for(const end of run.pressed.values())end(true);
    targets.coverInstrument(run.id,false);
    run.panel?.dispose();run.mirror.dispose();run.anchor.removeFromParent();
    run.frame.remove();run.document?.dispose();
  }
  function failure(run,error) {
    if(run!==active)return;
    close();console.warn('Instrument '+run.id,error);
    announce('Could not load '+run.title+'. Select the instrument to retry.');
  }
  async function open(hit) {
    const id=hit.stationId;
    if(active?.id===id)return;
    close();
    const frame=document.createElement('iframe');
    frame.title='Instrument simulation';frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:absolute;width:960px;height:720px;left:-10000px;top:0;pointer-events:none;visibility:hidden;border:0';
    const host=createInstrumentHost(frame,id),mirror=createInstrumentMirror(host);
    const run={id,title:hit.label,abort:new AbortController(),frame,host,mirror,anchor:new Group(),pressed:new Map(),since:performance.now()};
    active=run;frame.palaceBench=host;
    try {
      announce('Loading '+run.title+' controls.');
      const source=await loadInstrumentDocument(id,records[id],run.abort.signal);
      if(run!==active){source.dispose();return;}
      run.document=source;frame.srcdoc=source.html;container.append(frame);
      run.anchor.name=run.title+' · Working instrument';run.anchor.matrixAutoUpdate=false;
      run.anchor.add(mirror.group);
    }catch(error){failure(run,error);}
  }
  function update(time,eye) {
    const run=active;if(!run)return;
    const station=targets.portFrame(run.id);
    if(!station){close();return;}
    const data=station.userData,local=data.equipmentLocalBounds;
    if(!local){failure(run,'Missing station dimensions');return;}
    station.updateWorldMatrix(true,false);
    transform.fromArray(data.equipmentBasis).premultiply(station.matrixWorld);
    const box=new Box3(new Vector3().fromArray(local),new Vector3().fromArray(local,3));
    box.getCenter(anchor).applyMatrix4(transform);
    if(anchor.distanceTo(eye)>Math.max(7,box.getSize(size).length()+4)){close();return;}
    run.anchor.matrix.copy(transform);run.anchor.matrixWorldNeedsUpdate=true;
    if(time>=clock&&time-clock<32)return;
    clock=time;
    try{
      run.host.tick();
      if(run.host.error)throw Error(run.host.error);
      const loaded=run.host.models.filter(model=>model.parent).length;
      if(!loaded||!run.host.scene){
        if(performance.now()-run.since>45000)throw Error('Timed out loading exhibit geometry');
        return;
      }
      run.mirror.sync();
      if(run.count!==loaded) {
        const bounds=run.mirror.modelBounds();
        if(bounds.isEmpty())return;
        bounds.getSize(nativeSize);box.getSize(size);
        const scale=Math.min(...['x','y','z'].filter(k=>nativeSize[k]>0).map(k=>size[k]/nativeSize[k]));
        if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid model bounds');
        bounds.getCenter(origin);box.getCenter(center);
        const group=run.mirror.group;
        group.position.set(center.x-origin.x*scale,box.min.y-bounds.min.y*scale,center.z-origin.z*scale);
        group.scale.setScalar(scale);run.count=loaded;
      }
      if(!run.panel) {
        run.panel=createInstrumentPanel(run.title,run.host.doc,close);
        scene.add(run.anchor,run.panel.mesh);targets.coverInstrument(run.id,true);
        // Stand the companion controls on the visitor's side of the station.
        toward.copy(eye).sub(anchor);toward.y=0;
        if(toward.lengthSq()<1e-6)toward.set(0,0,1);
        toward.normalize();side.crossVectors(up,toward);
        const extent=box.clone().applyMatrix4(transform);
        const surface=new Ray(eye.clone(),anchor.clone().sub(eye).normalize()).intersectBox(extent,new Vector3())||anchor;
        run.panel.mesh.position.copy(surface).addScaledVector(toward,.18).addScaledVector(side,.34);
        run.panel.mesh.position.y=Math.max(.70,Math.min(eye.y-.10,surface.y+.25));
        run.panel.mesh.lookAt(eye);
        run.panel.mesh.updateMatrixWorld(true);
        announce(run.title+' ready. Point at a part or use the operator panel.');
      }
      run.anchor.updateMatrixWorld(true);
      if(time-(run.panelTime||0)>175){run.panel.render();run.panelTime=time;}
    }catch(error){failure(run,error);}
  }
  function pick(ray,index=0) {
    const run=active;
    if(!run?.panel)return null;
    let hit=run.panel.pick(ray);
    if(hit) {
      const panelPress=hit.press;
      hit.press=index=>{
        const end=panelPress(index);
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
          }};
        }
      }
    }catch(error){failure(run,error);return null;}
    if(!hit||blocked(ray.ray.origin,ray.ray.direction,hit.distance))return null;
    return {...hit,stationId:run.id,id:run.id,label:hit.label,command:true};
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
  function release(index) {
    const end=active?.pressed.get(index);
    active?.pressed.delete(index);end?.();
  }
  function offer(hit) {
    if(!records[hit.stationId]||hit.stationId===active?.id)return null;
    return {...hit,mass:null,command:true,label:hit.label+' · Open instrument controls',press:()=>open(hit)};
  }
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
  return {offer,pick,occludes,release,update,close,open,catalog,approach,get active(){return active?.id;}};
}
