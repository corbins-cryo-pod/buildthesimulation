import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {scaleBar} from '../anatomy/catalog.js';
import {makeNeuron,makeProbe,fieldSlice,marker} from './display.js';
import {placement} from './geometry.js';

export function createView(canvas,signal,callbacks){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,250000);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  const controls=new OrbitControls(camera,canvas);
  controls.zoomToCursor=true;
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff6da,2.1);
  key.position.set(-1,1,2);
  const fill=new T.HemisphereLight(0xe0f4ff,0x9cc2ca,1.45);
  const pad=marker(0xffc468), target=marker(0xb2ffdd), reference=marker(0xf6a2ff);
  scene.add(key,fill,pad,target,reference);
  const ray=new T.Raycaster(),pointer=new T.Vector2();
  let width=1,height=1,span=334,frameId,cell,neuron,second,probe,placed,state,field,run,frame;
  function resize(){
    width=canvas.clientWidth||1; height=canvas.clientHeight||1;
    renderer.setSize(width,height,false);
    const pitch=span/Math.min(width,height);
    Object.assign(camera,{left:-width*pitch/2,right:width*pitch/2,top:height*pitch/2,bottom:-height*pitch/2});
    camera.updateProjectionMatrix();
    redraw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  function redraw(){
    if(!frameId) frameId=requestAnimationFrame(()=>{
      frameId=0;
      if(!cell) return;
      const pitch=span/(camera.zoom*Math.min(width,height));
      const project=obj=>{
        obj.quaternion.copy(camera.quaternion);
        obj.scale.setScalar(10*pitch);
        const p=obj.position.clone().project(camera);
        return [(1+p.x)*width/2,(1-p.y)*height/2];
      };
      const positions=[project(pad),project(target),project(reference)];
      callbacks.project(positions,scaleBar(pitch,Math.min(123,width*.25)));
      renderer.render(scene,camera);
    });
  }
  controls.addEventListener('change',redraw);
  function focus(kind){
    if(!cell) return;
    const t=target.position.clone();
    let extent=330;
    if(kind==='pair'){
      t.lerp(pad.position,.5);
      extent=Math.max(150,t.distanceTo(pad.position)*3.25,placed.probe.size*3);
    }else if(kind==='cell'||kind==='all'){
      const b=new T.Box3().setFromObject(neuron.root);
      if(second) b.expandByObject(second.root);
      if(kind==='all') b.expandByObject(probe.root);
      b.getCenter(t);extent=1.15*b.getSize(new T.Vector3()).length();
    }else if(kind==='site'){
      extent=Math.max(80,placed.probe.size*3);
      t.copy(pad.position);
    }else{
      t.lerp(pad.position,.35);
      extent=Math.max(330,1.85*target.position.distanceTo(pad.position),placed.probe.size*3);
    }
    span=extent;
    camera.zoom=1;controls.minZoom=span/100000;controls.maxZoom=span/3;
    camera.position.copy(t).add(new T.Vector3(.25,.12,1).normalize().multiplyScalar(100000));
    camera.up.set(0,1,0);
    controls.target.copy(t);
    resize();controls.update();redraw();
  }
  function remove(o){
    if(!o) return;
    scene.remove(o.root);o.dispose();
  }
  function update(nextCell,nextState,nextPlacement,nextRun,nextFrame,reset=false){
    const newCell=nextCell!==cell;
    state=nextState;run=nextRun;frame=nextFrame;cell=nextCell;
    if(newCell){
      remove(neuron);remove(second);second=null;
      neuron=makeNeuron(cell);
      scene.add(neuron.root);
    }
    if(state.neighbor){
      if(!second){second=makeNeuron(cell,true);scene.add(second.root);}
      second.root.position.x=state.neighbor;
    }else if(second){remove(second);second=null;}
    if(placed?.probe!==nextPlacement.probe){
      remove(probe);probe=makeProbe(nextPlacement);scene.add(probe.root);
    }else if(placed!==nextPlacement) probe.update(nextPlacement);
    placed=nextPlacement;
    pad.position.fromArray(placed.site.center);
    reference.visible=!!placed.ref;
    if(placed.ref) reference.position.fromArray(placed.ref.center);
    target.position.fromArray(cell.nodes[run.target].centerUm);
    remove(field);field=null;
    const membrane=neuron.paint(state.layer==='membrane'?run:null,frame);
    if(state.layer==='field'||state.layer==='voltage'){
      const center=target.position.clone();
      const mapSpan=Math.max(420,placed.probe.size*3,2.35*center.distanceTo(pad.position));
      center.z=state.slice;
      field=fieldSlice(run,frame,state,center.toArray(),mapSpan);
      scene.add(field.root);
    }
    if(reset||newCell) focus();
    redraw();
    return field?.max??membrane;
  }
  let down;
  function cast(event){
    const r=canvas.getBoundingClientRect();
    pointer.set(2*(event.clientX-r.left)/width-1,1-2*(event.clientY-r.top)/height);
    ray.setFromCamera(pointer,camera);
    ray.params.Line.threshold=4*span/(camera.zoom*Math.min(width,height));
  }
  const listen=(type,handler)=>canvas.addEventListener(type,handler,{signal,capture:true});
  listen('pointerdown',e=>{
    if(!cell||!e.isPrimary||e.button!==0) return;
    cast(e);
    const index=ray.intersectObject(probe.pads,false)[0]?.instanceId;
    const move=!e.shiftKey&&(index!==undefined||ray.intersectObject(probe.bodies,true).length>0);
    down={index,move,x:e.clientX,y:e.clientY,px:state.x,py:state.y,pz:state.z,id:e.pointerId};
    if(move){
      controls.enabled=false; canvas.setPointerCapture(e.pointerId);
      down.plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),pad.position);
      down.start=ray.ray.intersectPlane(down.plane,new T.Vector3());
    }
  });
  listen('pointermove',e=>{
    if(!down||down.id!==e.pointerId) return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>4) down.drag=true;
    if(!down.move||!down.drag) return;
    cast(e);
    const delta=ray.ray.intersectPlane(down.plane,new T.Vector3()).sub(down.start);
    const [x,y,z]=[down.px+delta.x,down.py+delta.y,down.pz+delta.z].map(v=>Math.round(T.MathUtils.clamp(v,-40000,40000)));
    down.pose={x,y,z};
    const preview=placement({...state,x,y,z});
    probe.update(preview);
    pad.position.fromArray(preview.site.center);
    if(preview.ref) reference.position.fromArray(preview.ref.center);
    if(field) field.root.visible=false;
    callbacks.preview(down.pose);redraw();
  });
  function finish(e,cancel){
    if(!down||down.id!==e.pointerId) return;
    const prev=down;down=null;controls.enabled=true;
    if(prev.pose) callbacks.move(cancel?{x:prev.px,y:prev.py,z:prev.pz}:prev.pose);
    else if(!cancel&&!prev.drag){
      cast(e);
      const index=neuron.identify(ray);
      if(prev.index!==undefined&&!e.shiftKey) callbacks.pad(prev.index);
      else if(index!==undefined) callbacks.cell(index);
    }
  }
  listen('pointerup',e=>finish(e,false));
  listen('pointercancel',e=>finish(e,true));
  listen('lostpointercapture',e=>finish(e,true));
  signal.addEventListener('abort',()=>{
    observer.disconnect();controls.dispose();
    cancelAnimationFrame(frameId);
    [field,neuron,second,probe].forEach(remove);
    for(const o of [target,pad,reference]){o.geometry.dispose();o.material.dispose();}
    renderer.dispose();
  });
  return {update,focus};
}
