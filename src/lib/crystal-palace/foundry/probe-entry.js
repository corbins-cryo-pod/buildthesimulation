// Focused entry to the Palace workstation. Load its approved coordinates,
// room interaction layer and route module without the landscape or equipment
// archive. Both doorways use the same serial, mesh, interlocks and reports.
import * as T from 'three';
import {createCultureRoom} from '../culture/room.js';
import {createApprovedPalaceLayout} from '../table-layout.js';
import {navigationFromData} from '../palace-navigation.js';
import saved from '../approved-furniture-layout.json';
import controls from '../control-viewpoints.json';

function studio(scene){
  const shell=new T.Group();scene.add(shell);
  const paints=new Map(),unit=new T.BoxGeometry();
  function box(w,h,d,x,y,z,color,metalness=.12){
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,roughness:.65,metalness}));
    const o=new T.Mesh(unit,paints.get(color));o.position.set(x,y,z);o.scale.set(w,h,d);shell.add(o);return o;
  }
  const trim=0xb38a4d,teak=0x774e37,steel=0x203c3e;
  box(2.35,.06,.91,0,-.074,-.18,teak);
  box(2.35,.004,.91,0,-.044,-.18,0x34504d);
  box(2.35,.006,.007,0,-.069,.277,trim,.45);
  box(2.32,.15,.70,0,-.177,-.23,steel);
  for(const x of [-1,1])box(.083,.79,.62,x,-.525,-.22,steel);
  box(9,.08,9,0,-.96,0,0x374843);
  // Flush rubber mat with a divided scale on the front edge.
  box(1.04,.002,.67,0,-.041,-.072,0x192f2e);
  const rule=document.createElement('canvas');rule.width=2048;rule.height=70;
  const c=rule.getContext('2d');c.fillStyle='#193230';c.fillRect(0,0,2048,70);
  c.fillStyle='#dab579';c.font='bold 22px monospace';c.textAlign='center';
  for(let i=0;i<=200;i++){
    const x=24+10*i;
    c.fillRect(x,0,i%5?1:2,i%10?i%5?9:19:30);
    if(i%10===0)c.fillText(Math.abs(i-100)/10,x,53);
  }
  const scale=new T.CanvasTexture(rule);scale.colorSpace=T.SRGBColorSpace;
  const edge=new T.Mesh(new T.PlaneGeometry(1.024,.035),new T.MeshBasicMaterial({map:scale,toneMapped:false}));
  edge.rotation.x=-Math.PI/2;edge.position.set(0,-.039,.244);shell.add(edge);
  box(8,5,.08,0,.87,-1.5,0x244244);
  box(8,.04,.12,0,.07,-1.4,teak);
  box(8,.012,.12,0,.10,-1.4,trim,.48);
  for(let i=-5;i<=5;i++){
    box(.014,2.5,.025,i*.60,1.35,-1.45,0x193639);
    box(.59,.44,.02,i*.60,1.24,-1.45,0x709591);
  }
  for(const x of [-.60,.60]){
    box(.045,.66,.045,x,.28,-.422,steel);
    box(.049,.024,.29,x,.61,-.30,steel);
    box(.083,.02,.32,x,.595,-.305,trim,.44);
    const diffuser=box(.08,.008,.308,x,.581,-.304,0xfff4d4);diffuser.material.emissive.setHex(0xffd9a1);
  }
  scene.background=new T.Color(0x1f3334);
  scene.add(new T.HemisphereLight(0xfff9e9,0xe0f3f9,1.75));
  const key=new T.DirectionalLight(0xfff1d5,1.75);shell.add(key,key.target);key.position.set(1,2,1.5);
  return ()=>{
    const frame=scene.getObjectByName('Probe workstation');
    shell.visible=!!frame;
    if(frame){frame.getWorldPosition(shell.position);frame.getWorldQuaternion(shell.quaternion);}
  };
}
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
  function on(element,type,fn){element.addEventListener(type,fn,{signal});}
  const json=async name=>{
    const response=await fetch('/models/crystal-palace-vr/'+name+'.json',{signal});
    if(!response.ok)throw Error('Missing room coordinates');
    return response.json();
  };
  const url='/simulations/foundry/probe-bench.js';
  const [kit,layout,footprints]=await Promise.all([import(/* @vite-ignore */ url),json('navigation'),json('equipment-footprints')]);
  if(!host.isConnected)return;
  const plan=createApprovedPalaceLayout(footprints,layout,controls,saved);
  const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
  const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(57,1,.025,8);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.xr.enabled=true;
  renderer.xr.setReferenceSpaceType('local-floor');
  const fit=studio(scene),pointer=new T.Vector2(),ray=new T.Raycaster(),xrRay=new T.Raycaster();
  const eye=new T.Vector3(),direction=new T.Vector3(),controllers=[];
  scene.add(rig);rig.add(camera);camera.rotation.order='YXZ';
  let feet,room,route,zoom=1,yaw=0,pitch=0,lost=false,closed=false,last=0,drag=null;
  const xr=()=>renderer.xr.isPresenting;
  function desktop(){
    if(!feet||xr())return;
    const y=1.53;
    rig.position.set(feet.x,feet.y||0,feet.z);rig.rotation.y=feet.yaw;
    camera.position.set(0,y,0);camera.rotation.set(Math.atan2(feet.aimHeight+.025-y,feet.aimRange)+pitch,yaw,0,'YXZ');
    const width=canvas.clientWidth,height=canvas.clientHeight;
    camera.aspect=width/Math.max(1,height);
    camera.fov=Math.max(22,Math.min(103,Math.max(55,2*Math.atan(.49/camera.aspect)*180/Math.PI)/zoom));
    camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false);
  }
  function resize(){
    if(xr()||closed)return;
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);desktop();
  }
  function go(p){
    feet=p;zoom=1;yaw=pitch=0;
    rig.position.set(p.x,p.y||0,p.z);rig.rotation.y=p.yaw;
    if(xr()){camera.position.set(0,0,0);camera.rotation.set(0,0,0);}
    else desktop();
    rig.updateMatrixWorld(true);
    fit();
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
      host.querySelector('[data-palace]').href='/simulations/crystal-palace/?route=probes&probe='+encodeURIComponent(key);
      announce('Auto runs the route. For manual work, follow the instrument display.');
    }
  }
  for(const l of kit.lines)choice.add(new Option(l.label,l.key));
  room=createCultureRoom({scene,stage,canvas,plan,layout,nav,cover(){},go,view,pointerRay,announce,onRoute,disposeModel,probeModule:kit});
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
    if(!room.pointer('down',e,point(e)))drag={x:e.clientX,y:e.clientY,yaw,pitch};
  });
  on(canvas,'pointermove',e=>{
    if(xr()||!e.isPrimary)return;
    if(drag){
      yaw=T.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.002,-.62,.62);
      pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.002,-.55,.55);
      desktop();return;
    }
    room.pointer('move',e,point(e));
  });
  for(const event of ['pointerup','pointercancel'])on(canvas,event,e=>{
    if(!e.isPrimary)return;
    if(!drag)room.pointer(event==='pointerup'?'up':'cancel',e,point(e));drag=null;
  });
  on(canvas,'wheel',e=>{
    e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.85,3);desktop();
  });
  on(host.querySelector('[data-center]'),'click',()=>{if(!room.active)room.openProbe(kit,choice.value);else go(feet);});
  on(canvas,'keydown',e=>{
    const action={KeyL:'log',KeyM:'map',BracketRight:'next',BracketLeft:'back'}[e.code];
    if(action)room.command(action);
    if(e.code==='Escape')room.pointer('cancel',e,pointerRay());
  });
  for(let i=0;i<2;i++){
    const hand=renderer.xr.getController(i);
    const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),
      new T.LineBasicMaterial({color:0xffc67d,transparent:true,opacity:.78}));
    line.visible=false;hand.add(line);rig.add(hand);
    const data={controller:hand,line};controllers.push(data);
    function cast(){
      hand.updateWorldMatrix(true,false);
      xrRay.ray.origin.setFromMatrixPosition(hand.matrixWorld);xrRay.ray.direction.set(0,0,-1).transformDirection(hand.matrixWorld);
      return xrRay;
    }
    hand.addEventListener('connected',e=>{data.source=e.data;});
    hand.addEventListener('disconnected',()=>{room.drop(hand,true);data.source=null;});
    hand.addEventListener('squeezestart',()=>room.grip(hand,cast()));
    hand.addEventListener('squeezeend',()=>room.drop(hand,false));
    hand.addEventListener('selectstart',()=>data.source?.hand?room.grip(hand,cast()):room.select(hand,cast()));
    hand.addEventListener('selectend',()=>{if(data.source?.hand)room.drop(hand,false);});
  }
  if(navigator.xr?.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
    vr.disabled=!ok;vr.textContent=ok?'Enter VR':'WebXR unavailable';
  }).catch(()=>{vr.textContent='WebXR unavailable';});
  else vr.textContent='WebXR unavailable';
  on(vr,'click',async()=>{
    try{
      if(xr())return await renderer.xr.getSession().end();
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
    room.update(dt,true,xr()?controllers:[]);
    renderer.render(scene,camera);
  });
  function dispose(){
    if(closed)return;
    closed=true;renderer.setAnimationLoop(null);controller.abort();observer.disconnect();
    room.save();room.dispose();disposeModel(scene);renderer.dispose();
  }
  on(window,'pagehide',e=>{room.pauseProbe();room.save();if(!e.persisted)dispose();});
  on(document,'astro:before-swap',dispose);
}
