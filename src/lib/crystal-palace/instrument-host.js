import { Box3, EventDispatcher, Group, Matrix4, Quaternion, Vector3 } from 'three';

import {createLinkedControls} from './instrument-linked-controls.js';
import {createEquipmentGeometry} from './instrument-geometry.js';

const probeComplete = Symbol('instrument command');
const forward = new Vector3(0,0,-1);
const clean = value => String(value ?? '').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_./-]+/g,' ').replace(/\s+/g,' ').trim();

function commandLabel(doc, command, hit, value) {
  const key=typeof command==='object'?command.type ?? command.id:command;
  const separator=' · ';
  let part='';
  for(let node=hit?.object;node;node=node.parent) {
    const data=node.userData;
    const tuple=Object.values(data).find(v=>Array.isArray(v)&&v[0]===key&&typeof v[1]==='string');
    part ||= tuple?.[1] || data.label || data.l || data.controlLabel || data.displayName || node.name;
    if(part)break;
  }
  const match=Array.from(doc?.querySelectorAll('button,option')??[]).find(el=>
    [el.id,el.value,...Object.values(el.dataset)].includes(key));
  const action=clean(match?.textContent || key);
  part=clean(part);
  if (/^(mesh|node|object|plane|box)( \d+)?$/i.test(part)) part='';
  const detail=typeof value==='string' && !action.toLowerCase().includes(value.toLowerCase()) ? clean(value):'';
  return [...new Set([part,action,detail].filter(Boolean))].join(separator).slice(0,140);
}

// A same-origin exhibit supplies meshes, canvas displays, target selection and
// state. Only the Palace renderer draws them. There is no second XR session.
export function createInstrumentHost(frame,id,clock) {
  const equipment=createEquipmentGeometry(id),linked=createLinkedControls(id);
  const controllers=[new Group(),new Group()];
  const models=[],pending=new Set();
  let lastHit=null, selecting=false;
  const xr=new EventDispatcher();
  Object.assign(xr,{isPresenting:false,enabled:true,getController:i=>controllers[i],
    getCamera:()=>({cameras:[]}),getSession:()=>null,setReferenceSpaceType(){},setFramebufferScaleFactor(){}});
  let sourceScene, loop, probe=false, command=null, primed=false, doc, failed=null;
  const tempPosition=new Vector3(),tempDirection=new Vector3(), tempQuat=new Quaternion(),parentInverse=new Matrix4();
  function renderer(options) {
    const canvas=options.canvas || frame.contentDocument.createElement('canvas');
    return {xr,domElement:canvas,setSize(){},setPixelRatio(){},getPixelRatio:()=>1,setClearColor(){},
      info:{render:{triangles:0,calls:0}},setAnimationLoop:fn=>{loop=fn;},
      render(scene){sourceScene=scene;}};
  }
  function bindWindow(win) {
    // The pinned Three.js builds and the room both use instanceof for
    // normalized vertex attributes. Keep shared views over the original bytes.
    for(const name of ['Int8Array','Uint8Array','Uint8ClampedArray','Int16Array','Uint16Array',
      'Int32Array','Uint32Array','Float32Array','Float64Array'])win[name]=window[name];
    Object.defineProperty(win.ArrayBuffer,Symbol.hasInstance,{
      value:buffer=>Object.prototype.toString.call(buffer)==='[object ArrayBuffer]'
    });
    win.addEventListener('error',event=>{if(event.message)failed=event.message;});
    win.addEventListener('unhandledrejection',event=>{failed=String(event.reason);});
    doc=win.document;
    clock?.install(win);
  }
  function tick(updateWorld=true) {
    if (!loop || failed) return;
    if (!primed) {
      primed=true;xr.isPresenting=true;xr.dispatchEvent({type:'sessionstart'});
    }
    // Exhibit timers use the frame's performance time origin.
    loop(frame.contentWindow.performance.now());
    if(updateWorld)sourceScene?.updateMatrixWorld(true);
  }
  function pose(ray,index) {
    const hand=controllers[index];
    tempPosition.copy(ray.origin);tempDirection.copy(ray.direction);
    if(hand.parent) {
      hand.parent.updateWorldMatrix(true,false);
      parentInverse.copy(hand.parent.matrixWorld).invert();
      tempPosition.applyMatrix4(parentInverse);tempDirection.transformDirection(parentInverse);
    }
    hand.position.copy(tempPosition);
    hand.quaternion.copy(tempQuat.setFromUnitVectors(forward,tempDirection));
    hand.updateWorldMatrix(true,false);
    return hand;
  }
  const savedPosition=new Vector3(), savedRotation=new Quaternion();
  function input(ray,index,dry,reverse=false) {
    if(!sourceScene||failed)return null;
    const part=linked?.pick(ray,models,equipment.includes,doc,reverse);
    if(part){if(!dry)part.press(index);return part;}
    const hand=controllers[index];
    if(dry){savedPosition.copy(hand.position);savedRotation.copy(hand.quaternion);}
    pose(ray,index);
    selecting=true;probe=dry;command=null;lastHit=null;
    try{
      if(reverse)hand.dispatchEvent({type:'squeezestart'});
      hand.dispatchEvent({type:'selectstart'});
      hand.dispatchEvent({type:'select'});
    } catch(e){if(e!==probeComplete)throw e;}
    finally{
      if(reverse)hand.dispatchEvent({type:'squeezeend'});
      selecting=false;probe=false;
      if(dry){hand.position.copy(savedPosition);hand.quaternion.copy(savedRotation);hand.updateWorldMatrix(true,false);}
    }
    return command;
  }
  return {renderer,bindWindow,model(root){equipment.register(root);models.push(root);},models,controllers,tick,input,
    isEquipment:equipment.includes,meshKey:equipment.meshKey,setFixtureVisible:equipment.setFixtureVisible,
    get hasFixture(){return equipment.hasFixture;},
    task(promise){
      pending.add(promise);
      promise.then(()=>pending.delete(promise),()=>pending.delete(promise));
      return promise;
    },
    settled:()=>Promise.all(pending),
    release(index,cancelled=false){linked?.release(index,cancelled);controllers[index].dispatchEvent({type:'selectend'});},
    command(args,name) {
      if(!probe)return;
      // For a held two-sided control the first argument is the actual side.
      const held=name==='Ti' && typeof args[1]==='boolean';
      const key=held?'hold':args[0];
      const hit=lastHit;
      // Standalone camera presets do not operate anything in the room.
      if(hit&&!(typeof key==='string'&&key.startsWith('view_')))command={point:hit.point.clone(),commandId:typeof key==='object'?key?.type??key?.id:key,label:commandLabel(doc,key,hit,held?args[0]:args[1])};
      throw probeComplete;
    },
    hits(list){
      if(!selecting)return list;
      list=list.filter(hit=>equipment.includes(hit.object));
      if(!probe)return list;
      if(list.length)lastHit=list[0];
      // Authored pickers can skip a cover, a hidden mesh, or an empty panel
      // region. Remember the intersection actually read when they dispatch.
      return list.map(hit=>new Proxy(hit,{get(target,key){
        if(key==='object'||key==='uv')lastHit=hit;
        return target[key];
      }}));
    },
    get scene(){return sourceScene;},get error(){return failed;},get doc(){return doc;}
  };
}

function drawable(node){return node.isMesh||node.isLine||node.isPoints||node.isSprite;}
export function createInstrumentMirror(host) {
  const group=new Group(),copies=new Map();
  const resources=new Set();
  function remember(material) {
    if (!material||resources.has(material))return;
    resources.add(material);
    for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
  }
  function sync() {
    if(!host.scene)return;
    const current=new Set();
    host.scene.traverseVisible(node=>{
      if(!drawable(node)||!host.isEquipment(node))return;
      current.add(node);
      let copy=copies.get(node);
      if(!copy){
        copy=node.clone(false);
        copy.userData.benchMeshKey=host.meshKey(node);
        copy.matrixAutoUpdate=false;
        copies.set(node,copy);group.add(copy);
      }
      copy.visible=true;copy.matrix.copy(node.matrixWorld);copy.matrixWorldNeedsUpdate=true;
      copy.geometry=node.geometry;copy.material=node.material;
      if(copy.geometry)resources.add(copy.geometry);
      for (const m of Array.isArray(copy.material)?copy.material:[copy.material])remember(m);
      if(node.morphTargetInfluences)copy.morphTargetInfluences=node.morphTargetInfluences;
      if(node.isInstancedMesh){copy.instanceMatrix=node.instanceMatrix;copy.count=node.count;copy.instanceColor=node.instanceColor;}
    });
    for(const [node,copy] of copies)if(!current.has(node))copy.visible=false;
  }
  function modelBounds() {
    const bounds=new Box3(),part=new Box3();
    for(const root of host.models) {
      if(!root.parent)continue;
      root.traverse(node=>{
        if(!node.geometry||!host.isEquipment(node,true))return;
        const geometry=node.isInstancedMesh||node.isSkinnedMesh?node:node.geometry;
        if(!geometry.boundingBox)geometry.computeBoundingBox();
        if(geometry.boundingBox)bounds.union(part.copy(geometry.boundingBox).applyMatrix4(node.matrixWorld));
      });
    }
    return bounds;
  }
  function dispose() {
    group.removeFromParent();group.clear();
    for(const resource of resources)resource.dispose();
    resources.clear();copies.clear();
  }
  return {group,sync,modelBounds,dispose};
}
