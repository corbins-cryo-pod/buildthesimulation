// Focused entry streams one original Palace instrument at a time.
import {createRoomInstruments} from '../instrument-room.js';
import {createEquipmentGrab} from '../equipment-grab.js';
import {createProbeDetail} from './probe-detail.js';
import {createProbeStudio} from './probe-studio.js';
import * as T from 'three';
import {loadProbeKit} from './probe-loader.js';
import {createCultureRoom} from '../culture/room.js';
import {createApprovedPalaceLayout} from '../table-layout.js';
import {navigationFromData} from '../palace-navigation.js';
import saved from '../approved-furniture-layout.json';
import controls from '../control-viewpoints.json';

function disposeModel(root){
  const parts=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh)parts.add(o);
    if(o.geometry)parts.add(o.geometry);
    for(const m of [o.material].flat())if(m){parts.add(m);if(m.map)parts.add(m.map);}
  });
  for(const part of parts)part.dispose?.();
}

export async function openBench(host){
  const stage=host.querySelector('section'),canvas=host.querySelector('canvas'),choice=host.querySelector('select');
  const vr=host.querySelector('[data-vr]'),status=host.querySelector('[role=status]');
  const announce=t=>{status.textContent=t;};
  const controller=new AbortController(),signal=controller.signal;
  function on(element,type,fn,capture=false){element.addEventListener(type,fn,{signal,capture});}
  const json=async name=>{
    const response=await fetch('/models/crystal-palace-vr/'+name+'.json',{signal});
    if(!response.ok)throw Error('Missing room coordinates');
    return response.json();
  };
  const [kit,layout,footprints]=await Promise.all([loadProbeKit(stage),json('navigation'),json('equipment-footprints')]);
  if(!host.isConnected)return;
  const plan=createApprovedPalaceLayout(footprints,layout,controls,saved);
  const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
  const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(57,1,.025,8);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.xr.enabled=true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const fit=createProbeStudio(scene),pointer=new T.Vector2(),ray=new T.Raycaster(),xrRay=new T.Raycaster();
  const eye=new T.Vector3(),direction=new T.Vector3(),controllers=[];
  scene.add(rig);rig.add(camera);camera.rotation.order='YXZ';
  const detail=createProbeDetail(scene);
  const instruments=createRoomInstruments({scene,container:stage,announce,getDetail:()=>detail,blocked:()=>false,
    targets:{portFrame:()=>null}});
  let feet,room,route,grab,zoom=1,yaw=0,pitch=0,lost=false,closed=false,last=0,drag=null;
  const xr=()=>renderer.xr.isPresenting;
  // Inspect the travelling article with a separate camera. It never moves
  // the operator, changes the seat, or takes over headset tracking.
  const follow=host.querySelector('[data-follow]');
  const closeup=new T.PerspectiveCamera(46,1,.003,8),target=new T.Vector3(),offset=new T.Vector3();
  let article,following=false;
  function followPart(on){
    following=on&&!xr();
    follow.setAttribute('aria-pressed',String(following));
    follow.textContent=following?'Return to controls':'Follow workpiece';
    if(following)grab?.cancelAll();
  }
  function renderCamera(){
    if(!following||xr())return camera;
    if(!article)article=scene.getObjectByName('Current article');
    if(!article)return camera;
    article.getWorldPosition(target);
    const size=Math.max(.09,article.userData.width||0,article.userData.depth||0);
    closeup.aspect=camera.aspect;
    closeup.fov=T.MathUtils.clamp(46/zoom,16,75);
    const distance=Math.max(.21,1.05*size/(Math.min(1,closeup.aspect)*Math.tan(closeup.fov*Math.PI/360)));
    // Section the Labcoter housing in the inspection view only. Keep the
    // entire tier article in front of the near plane, even on narrow screens.
    closeup.near=feet.station==='03-08'?Math.max(.003,distance-size*.73):.003;
    closeup.updateProjectionMatrix();
    const angle=feet.yaw+yaw;
    offset.set(Math.sin(angle),Math.tan(.74+pitch),Math.cos(angle)).setLength(distance);
    closeup.position.copy(target).add(offset);closeup.lookAt(target);
    return closeup;
  }
  on(follow,'click',()=>{if(!room.holding)followPart(!following);});
  function desktop(){
    if(!feet||xr())return;
    const y=1.53;
    rig.position.set(feet.x,feet.y||0,feet.z);rig.rotation.y=feet.yaw;
    camera.position.set(0,y,0);camera.rotation.set(Math.atan2(feet.aimHeight+.025-y,feet.aimRange)+pitch,yaw,0,'YXZ');
    const width=canvas.clientWidth,height=canvas.clientHeight;
    camera.aspect=width/Math.max(1,height);
    camera.fov=Math.max(22,Math.min(103,Math.max(63,2*Math.atan(.89/camera.aspect)*180/Math.PI)/zoom));
    camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false);
  }
  function resize(){
    if(xr()||closed)return;
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);desktop();
  }
  function go(p){
    article=null;feet=p;zoom=1;yaw=pitch=0;
    rig.position.set(p.x,p.y||0,p.z);rig.rotation.y=p.yaw;
    if(xr()){camera.position.set(0,0,0);camera.rotation.set(0,0,0);}
    else desktop();
    rig.updateMatrixWorld(true);
    grab?.cancelAll();
    const row=plan.revisedFootprints.stations[p.station]?.slice();
    if(row){
      // A focused exhibit always opens on its front, even if the installed
      // machine is on a curved counter with an oblique Palace landing.
      row[4]=feet.yaw;
      row[0]=feet.x-Math.sin(feet.yaw)*(row[3]+.84);
      row[1]=feet.z-Math.cos(feet.yaw)*(row[3]+.84);
      fit(feet,row);
      detail.position(row);
    }
  }
  function view(){
    const head=xr()?renderer.xr.getCamera():camera;
    head.getWorldPosition(eye);head.getWorldDirection(direction);
    return {feet,xr:xr(),eye,direction,yaw:feet?.yaw||0};
  }
  function pointerRay(){ray.setFromCamera(pointer,camera);return ray;}
  function onRoute(id){
    route=id;if(closed)return;
    if(!id){if(xr())renderer.xr.getSession()?.end();announce('Route closed · select a kit to resume');return;}
    if(id==='probes'){
      const key=new URL(location.href).searchParams.get('probe')||'03';
      choice.value=key;
      const checks=host.querySelector('[data-checks]');
      const guide=host.querySelector('[data-guide]');
      if(guide)guide.href='/simulations/foundry/?probe='+encodeURIComponent(key)+'#physics-guide';
      if(checks)checks.href='/simulations/foundry/?probe='+encodeURIComponent(key)+'#checks';
      host.querySelector('[data-palace]').href='/simulations/crystal-palace/?route=probes&probe='+encodeURIComponent(key);
      announce('Auto runs the route. For manual work, follow the instrument display.');
    }
  }
  for(const l of kit.lines)choice.add(new Option(l.label,l.key));
  room=createCultureRoom({native:instruments.probe,scene,stage,canvas,plan,layout,nav,cover(){},go,view,pointerRay,announce,onRoute,disposeModel,probeModule:kit,
    onProbeTransfer(id,i,key){
      const params=new URLSearchParams({route:id,stop:String(i+1),probe:key});
      const enter=()=>location.assign('/simulations/crystal-palace/?'+params);
      const session=renderer.xr.getSession();
      if(session)session.end().then(enter);else enter();
    }});
  room.openProbe(kit,new URL(location.href).searchParams.get('probe')||'03');
  choice.disabled=false;resize();
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  on(choice,'change',()=>{
    if(room.holding||room.probeReport()?.automation.mode==='running'){choice.value=new URL(location.href).searchParams.get('probe');announce('Pause playback and park the tray first.');return;}
    room.openProbe(kit,choice.value);canvas.focus({preventScroll:true});
  });
  function point(e){
    const r=canvas.getBoundingClientRect();pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    return pointerRay();
  }
  on(canvas,'pointerdown',e=>{
    if(xr()||!e.isPrimary)return;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
    if(following){drag={x:e.clientX,y:e.clientY,yaw,pitch};e.stopImmediatePropagation();return;}
    if(room.pointer('down',e,point(e))){e.stopImmediatePropagation();return;}
    if(room.nativeControls&&instruments.pick(ray))return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  },true);
  on(canvas,'pointermove',e=>{
    if(xr()||!e.isPrimary)return;
    if(drag){
      yaw=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.002,-.62,.62);
      pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.002,-.55,.55);
      desktop();return;
    }
    if(!following)room.pointer('move',e,point(e));
  });
  for(const event of ['pointerup','pointercancel'])on(canvas,event,e=>{
    if(!e.isPrimary)return;
    if(!following&&!drag&&!grab.pointerHeld)room.pointer(event==='pointerup'?'up':'cancel',e,point(e));drag=null;
  });
  on(canvas,'wheel',e=>{
    e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.85,3);desktop();
  });
  on(host.querySelector('[data-center]'),'click',()=>{followPart(false);if(!room.active)room.openProbe(kit,choice.value);else go(feet);});
  on(canvas,'keydown',e=>{
    const action={KeyL:'log',KeyM:'map',BracketRight:'next',BracketLeft:'back'}[e.code];
    if(action)room.command(action);
    if(e.code==='Escape'){followPart(false);room.pointer('cancel',e,pointerRay());}
  });
  for(let i=0;i<2;i++){
    const hand=renderer.xr.getController(i);
    const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),
      new T.LineBasicMaterial({color:0xffc67d,transparent:true,opacity:.78}));
    line.visible=false;hand.add(line);rig.add(hand);
    const grip=renderer.xr.getControllerGrip(i),handSpace=renderer.xr.getHand(i);
    rig.add(grip,handSpace);
    const data={controller:hand,line,grip,handSpace};controllers.push(data);
    function cast(){
      hand.updateWorldMatrix(true,false);
      xrRay.ray.origin.setFromMatrixPosition(hand.matrixWorld);xrRay.ray.direction.set(0,0,-1).transformDirection(hand.matrixWorld);
      return xrRay;
    }
    hand.addEventListener('connected',e=>{data.source=e.data;});
    hand.addEventListener('disconnected',()=>{room.drop(hand,true);data.source=null;});
    hand.addEventListener('squeezestart',()=>room.grip(hand,cast()));
    hand.addEventListener('squeezeend',()=>room.drop(hand,false));
    hand.addEventListener('selectstart',()=>{
      const ray=cast();
      if(data.source?.hand?room.grip(hand,ray):room.select(hand,ray))return;
      grab.activate(ray,i);
    });
    hand.addEventListener('selectend',()=>{if(data.source?.hand)room.drop(hand,false);});
  }
  grab=createEquipmentGrab({canvas,camera,scene,renderer,controllers,announce,instruments,
    tooltip:stage.querySelector('[data-instrument-hint]'),instrumentOnly:()=>true,
    handBlocked:key=>room.blocks(key),enabled:()=>room.nativeControls&&!drag&&!lost&&!closed});
  if(navigator.xr?.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
    vr.disabled=!ok;vr.textContent=ok?'Enter VR':'WebXR unavailable';
  }).catch(()=>{vr.textContent='WebXR unavailable';});
  else vr.textContent='WebXR unavailable';
  on(vr,'click',async()=>{
    try{
      if(xr())return await renderer.xr.getSession().end();
      followPart(false);
      const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});
      session.addEventListener('visibilitychange',()=>{
        if(session.visibilityState!=='visible')room.pauseProbe();
      },{signal});
      await renderer.xr.setSession(session);vr.textContent='Exit VR';go(feet);
    }catch{announce('Could not start immersive VR. Use a WebXR headset or continue on screen.');}
  });
  renderer.xr.addEventListener('sessionend',()=>{
    if(closed)return;
    for(const h of controllers)room.drop(h.controller,true);
    room.pauseProbe();vr.textContent='Enter VR';resize();
  });
  on(window,'blur',()=>{if(!xr())room.pauseProbe();});
  on(document,'visibilitychange',()=>{if(document.hidden&&!xr())room.pauseProbe();});
  on(canvas,'webglcontextlost',e=>{e.preventDefault();lost=true;room.pauseProbe();room.save();announce('Graphics interrupted · saved the carrier. Waiting for recovery.');});
  on(canvas,'webglcontextrestored',()=>{lost=false;resize();announce('Graphics restored');});
  renderer.setAnimationLoop(now=>{
    if(lost||closed)return;
    const dt=last?Math.min(.08,Math.max(0,(now-last)*.001)):1/60;last=now;
    if(!xr()&&document.hidden)return;
    for(const h of controllers)h.line.visible=false;
    instruments.update(now,view().eye);
    grab.update(now);
    room.update(dt,true,xr()?controllers:[]);
    renderer.render(scene,renderCamera());
  });
  function dispose(){
    if(closed)return;
    closed=true;renderer.setAnimationLoop(null);controller.abort();observer.disconnect();
    grab.dispose();room.save();room.dispose();instruments.dispose();disposeModel(scene);scene.environment?.dispose();renderer.dispose();
  }
  on(window,'pagehide',e=>{room.cancelReset();room.pauseProbe();room.save();if(!e.persisted)dispose();});
  on(document,'astro:before-swap',dispose);
}
