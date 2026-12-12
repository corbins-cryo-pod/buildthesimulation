import * as THREE from 'three';
import {projectorHome,projectorSize} from './hologram-station.js';
import {createHologramGrip,clampHologramSize} from './hologram-grip.js';
import {disposeHologramContent,hologramSubjects,loadHologramSpecimen,projectedAnatomy} from './hologram-specimens.js';
import {createDeviceProjection} from './device-hologram-material.js';

export function createPalaceHologram({scene,makeRoom,disposeModel,getView,loadSpecimen=loadHologramSpecimen,onSelect}) {
  const objects=new Map();
  let selected=null,nextId=1,job=null,message='',suspended=false,disposed=false;
  const box=new THREE.Box3(),size=new THREE.Vector3(),center=new THREE.Vector3(),forward=new THREE.Vector3();

  function cancelLoad(){job?.abort();job=null;}
  function select(item){
    if(item===selected)return;
    selected=item;
    onSelect?.(item);
  }
  function releaseContent(content,room){
    room?.detachSharedMeshes();
    disposeHologramContent(content,disposeModel);
  }
  function remove(item){
    item.grip.clear();
    item.root.visible=false;item.root.removeFromParent();
    item.appearance?.dispose();
    if(item.live){item.live.dispose();item.onRemove();}
    else releaseContent(item.content,item.room);
    objects.delete(item.id);
  }

  // Keep existing poses. Find the nearest free bay across the projector, then
  // behind it, keeping the visitor's approach clear. Include rotated and enlarged objects.
  function dock(item,partner){
    item.grip.clear();
    partner?.grip.clear();
    const occupied=[];
    for(const other of objects.values()){
      if(other===item||other===partner)continue;
      other.root.updateWorldMatrix(true,false);
      occupied.push(other.bounds.clone().applyMatrix4(other.root.matrixWorld).expandByScalar(.12));
    }
    const root=item.root;
    const scale=partner?projectorSize*.49:projectorSize;
    root.quaternion.identity();root.scale.setScalar(scale);
    if(partner){
      partner.root.quaternion.identity();partner.root.scale.setScalar(scale);
    }
    function free(col,row){
      root.position.copy(projectorHome);
      root.position.x+=col*(projectorSize+.20);
      root.position.z-=row*(projectorSize+.20);
      if(partner){
        partner.root.position.copy(root.position);
        partner.root.position.x+=.86;root.position.x-=.86;
        partner.root.updateMatrixWorld(true);
      }
      root.updateMatrixWorld(true);
      box.copy(item.bounds).applyMatrix4(root.matrixWorld);
      if(partner)box.union(partner.bounds.clone().applyMatrix4(partner.root.matrixWorld));
      return !occupied.some(other=>other.intersectsBox(box));
    }
    if(free(0,0))return;
    for(let ring=1;;ring++){
      for(let row=0;row<ring;row++)if(free(-ring,row)||free(ring,row))return;
      for(let col=0;col<=ring;col++)if(free(col,ring)||(col && free(-col,ring)))return;
    }
  }
  function recall(item){
    item.grip.clear();
    const {eye,direction}=getView(),root=item.root;
    forward.set(direction.x,0,direction.z);
    if(forward.lengthSq()<.0001)forward.set(0,0,-1);
    forward.normalize();
    root.position.copy(eye).addScaledVector(forward,.63);root.position.y-=.22;
    root.rotation.set(0,Math.atan2(-forward.x,-forward.z),0);
    root.scale.setScalar(.48);root.updateMatrixWorld(true);
  }
  async function show(subject,stillWanted=()=>true,entry){
    if(disposed||suspended||(!Object.hasOwn(hologramSubjects,subject)&&entry?.id!==subject))return false;
    cancelLoad();message='';
    const request=new AbortController();job=request;
    let room,content,appearance;
    try{
      if(subject==='room'){room=makeRoom();content=room.root;}
      else content=await loadSpecimen(subject,request.signal,entry);
      if(request.signal.aborted||!stillWanted()){releaseContent(content,room);return false;}
      const fields=entry?.format==='fields'?content.userData.fields:null;
      const sourceBounds=fields?.bounds.clone()??new THREE.Box3().setFromObject(content);
      sourceBounds.getSize(size);
      const extent=Math.max(size.x,size.y,size.z);
      if(!(extent>0 && Number.isFinite(extent)))throw Error('Empty model');
      const root=new THREE.Group(),holder=new THREE.Group();
      root.name='Laboratory hologram';
      holder.scale.setScalar(1/extent);
      holder.position.copy(sourceBounds.getCenter(center)).multiplyScalar(-1/extent);
      holder.add(content);holder.updateMatrix();root.add(holder);
      const bounds=sourceBounds.applyMatrix4(holder.matrix);
      const isDevice=entry?.format==='plate'||entry?.format==='components'||subject==='shank'||subject==='contact';
      if(isDevice)appearance=createDeviceProjection(content);
      const item={id:nextId++,subject,label:entry?.label??hologramSubjects[subject][0],root,bounds,
        grip:createHologramGrip(root,bounds),content,room,appearance,blue:isDevice};
      if(entry?.format==='components')item.label+=' · Component diagram';
      item.anatomy=projectedAnatomy(content);
      if(fields){item.fields=fields;item.label=fields.label;}
      install(item,!!item.anatomy||!!fields);
      return true;
    }catch{
      appearance?.dispose();
      if(content)releaseContent(content,room);
      if(!request.signal.aborted)message='Could not load '+(entry?.label??hologramSubjects[subject][0])+'. Select it to retry.';
      return false;
    }finally{if(job===request)job=null;}
  }
  // Research projections own their dynamic meshes and can update without
  // losing position, scale or either grip. Keep the normal object controls.
  function addLive(subject,label,live,onRemove){
    cancelLoad();
    const root=new THREE.Group();
    root.name=label;root.add(live.root);
    const bounds=new THREE.Box3().setFromObject(root);
    bounds.expandByScalar(.018);
    const item={id:nextId++,subject,label,live,onRemove,root,bounds,
      grip:createHologramGrip(root,bounds)};
    install(item,true);
    return item;
  }
  function install(item,preferCenter){
    // Only the untouched room cutaway yields its bay. Held or moved objects stay put.
    const map=preferCenter && [...objects.values()].find(o=>o.subject==='room' &&
      o.root.position.distanceToSquared(projectorHome)<.0001 &&
      o.root.scale.x===projectorSize && !o.grip.active);
    if(map)objects.delete(map.id);
    dock(item);objects.set(item.id,item);scene.add(item.root);select(item);
    if(map){objects.set(map.id,map);dock(map);}
  }
  function focusLive(live,reference){
    const item=[...objects.values()].find(o=>o.live===live);
    if(!item)return;
    const partner=reference&&[...objects.values()].find(o=>o.live===reference && o!==item);
    select(item);dock(item,partner);
    const aim=item.root.position.clone();
    return partner?aim.lerp(partner.root.position,.5):aim;
  }
  function dismissLive(live){
    const item=[...objects.values()].find(o=>o.live===live);
    if(!item)return;
    remove(item);
    if(selected===item)select(Array.from(objects.values()).at(-1)??null);
  }
  function pick(ray,hand,blocked){
    let item=null,distance=Infinity;
    for(const candidate of objects.values()){
      const d=candidate.grip.distanceTo(ray,hand);
      if(d<distance || (item && d===distance && candidate===selected)){item=candidate;distance=d;}
    }
    if(!item || (distance>0 && blocked?.(ray.ray.origin,ray.ray.direction,distance)))return null;
    return {item,distance};
  }
  const grip={
    get active(){for(const item of objects.values())if(item.grip.active)return true;return false;},
    holds(hand){for(const item of objects.values())if(item.grip.holds(hand))return true;return false;},
    clear(){for(const item of objects.values())item.grip.clear();},
    release(hand){for(const item of objects.values())item.grip.release(hand);},
    distanceTo(ray,hand){return pick(ray,hand)?.distance??Infinity;},
    start(hand,ray,blocked){
      if(this.holds(hand))return false;
      const target=pick(ray,hand,blocked)?.item??(selected?.grip.active?selected:null);
      if(!target?.grip.start(hand,ray,blocked))return false;
      select(target);return true;
    }
  };
  return {
    grip,show,cancelLoad,pick,addLive,focusLive,dismissLive,
    get root(){return selected?.root;},get subject(){return selected?.subject;},
    get selected(){return selected;},get message(){return message;},
    list(){return Array.from(objects.values(),({id,label})=>({id,label}));},
    select(id){const item=objects.get(id);if(item){select(item);return true;}return false;},
    hide(){
      cancelLoad();message='';if(!selected)return;
      remove(selected);select(Array.from(objects.values()).at(-1)??null);
    },
    setBlue(enabled){if(selected?.appearance){selected.appearance.apply(enabled);selected.blue=enabled;}},
    adjust(action){
      if(!selected)return;
      const {root,grip}=selected;cancelLoad();grip.clear();
      switch(action){
        case 'smaller':root.scale.setScalar(clampHologramSize(root.scale.x/1.35));break;
        case 'larger':root.scale.setScalar(clampHologramSize(root.scale.x*1.35));break;
        case 'left':root.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,Math.PI/8);break;
        case 'right':root.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,-Math.PI/8);break;
        case 'up':root.position.y+=.15;break;
        case 'down':root.position.y-=.15;break;
      }
      root.updateMatrixWorld(true);
    },
    suspend(active){cancelLoad();grip.clear();suspended=active;for(const {root} of objects.values())root.visible=!active;},
    dock(){cancelLoad();if(selected)dock(selected);},
    recall(){cancelLoad();if(selected)recall(selected);},
    get projecting(){for(const {root,live} of objects.values())if(root.visible&&root.position.distanceToSquared(projectorHome)<(live?1:.04))return true;return false;},
    update(eye,direction,floorY){if(!suspended)for(const item of objects.values()){item.grip.update();item.room?.update(eye,direction,floorY);}},
    stationMoved(id,delta){for(const item of objects.values())item.room?.stationMoved(id,delta);},
    dispose(){disposed=true;cancelLoad();for(const item of objects.values())remove(item);select(null);}
  };
}
