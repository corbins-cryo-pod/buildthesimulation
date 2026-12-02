import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createArchitectureDetail } from './palace-architecture-detail.js';
import { loadFloorLighting, applyFloorLighting, createEquipmentFloorShadows } from './floor-lighting.js';
import { createEquipmentTargets } from './equipment-targets.js';
import controlViewpoints from './control-viewpoints.json';
import { createEquipmentGrab } from './equipment-grab.js';
import { createEquipmentLOD } from './equipment-lod.js';
import { createPalaceDaylight } from './palace-daylight.js';
import { createPalaceLamps } from './palace-lamps.js';
import { createPalaceStorm } from './palace-storm.js';
import { createEnvironmentControls, PRESET_HOURS } from './palace-environment-controls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createTableLayout } from './table-layout.js';
import { createTableModel } from './table-model.js';
import { createTableInteraction } from './table-interaction.js';
import { hideLegacyBenchMeshes } from './legacy-bench-removal.js';
import { loadNavigationData, navigationFromData } from './palace-navigation.js';
import { createWorldSession } from './world-session.js';
import { hoursAt } from './world-clock.js';
import { createPalacePhysics } from './palace-physics.js';
import { createLooseItems, looseFootprints, handlingView } from './palace-loose-items.js';
import { createCoffeeCup, cupId, cupFootprint, cupView } from './coffee-cup.js';
import './palace-vr.css';

const workbenchView = {id:'workbench',label:'Curved workbench',x:.54982,z:1.24188,y:0,yaw:-2.09688,pitch:-.26};
const interfaceHTML = `<div class="palace-stage">
  <canvas tabindex="0" aria-label="Simulation Laboratory walkthrough. Use W A S D or arrow keys to move. Drag a labeled moving part to operate it. Drag the background to look around."></canvas>
  <div class="palace-touch" aria-label="Movement controls">
    <button type="button" data-step="forward" aria-label="Walk forward">↑</button>
    <button type="button" data-step="left" aria-label="Step left">←</button>
    <button type="button" data-step="back" aria-label="Walk back">↓</button>
    <button type="button" data-step="right" aria-label="Step right">→</button>
  </div>
</div>
<div class="palace-actions">
  <button type="button" class="palace-vr-enter" disabled>Enter VR</button>
  <label class="palace-destination">Location <select disabled aria-label="Move to location"></select></label>
  <label class="palace-quality">Detail <select aria-label="Scene detail"><option value="detailed">Detailed</option><option value="light">Lightweight</option></select></label>
  <label class="palace-target">Interaction <select aria-label="Interaction mode"><option value="parts" selected>Operate controls</option><option value="station">Move instruments</option></select></label>
  <button type="button" class="palace-reset" disabled>Reset equipment</button>
  <button type="button" class="palace-fullscreen">Full screen</button>
  <button type="button" class="palace-retry" hidden>Retry loading</button>
</div>
<div class="palace-account">
  <span data-world-status role="status">Opening the shared lab…</span>
  <a data-lab-signin href="/api/palace/login">Sign in</a>
  <button type="button" data-signout hidden>Sign out</button>
  <button type="button" data-world-retry hidden>Load saved lab</button>
  <button type="button" data-use-draft hidden>Use device draft</button>
  <button type="button" data-use-shared hidden>Use shared layout</button>
</div>
<p class="palace-status" role="status" aria-live="polite">Preparing the Simulation Laboratory…</p>
<p class="palace-controls"><span>Drag a drawer, lamp, or instrument control to operate it or pick up a loose object. Scroll to change your reach and release to drop it. Drag the background to look and use WASD or the arrows to walk.</span><span>Drag a control or loose object. Drag the background to look and hold an arrow to walk.</span> In VR, aim at a control, hold the side grip, and move your hand along its hinge or slide. B or Y restores the last control you used. Use X for the next working instrument, A for the next room viewpoint, or the trigger to teleport. Use the control center beside the south door for lighting and weather, or click the left thumbstick.</p>`;
const instances = new WeakMap();
const UP = new THREE.Vector3(0, 1, 0);
const keyMoves = new Map([
  ['KeyW','forward'], ['ArrowUp','forward'], ['KeyS','back'], ['ArrowDown','back'],
  ['KeyA','left'], ['ArrowLeft','left'], ['KeyD','right'], ['ArrowRight','right'],
]);
const clamp = THREE.MathUtils.clamp;
const DEADZONE = .15;
const smoothAxis = value => Math.abs(value) < DEADZONE ? 0
  : Math.sign(value) * (Math.min(1,Math.abs(value)) - DEADZONE) / (1-DEADZONE);

function disposeModel(object) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  object.traverse(child => {
    if (child.geometry) geometries.add(child.geometry);
    if (child.material) for (const material of [].concat(child.material)) materials.add(material);
  });
  for (const material of materials) {
    for (const property of Object.values(material)) if (property?.isTexture) textures.add(property);
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) {
    texture.dispose();
    texture.source?.data?.close?.();
  }
}

// Returns a cleanup handle immediately, including while GLBs are loading.
export default function initPalaceVR(root) {
  if (!root) return () => {};
  if (instances.has(root)) return instances.get(root);
  let closed = false;
  const abort = new AbortController();
  const listen = (target, event, handler, options = {}) =>
    target.addEventListener(event, handler, { ...options, signal: abort.signal });
  const base = new URL((root.dataset.assets || './').replace(/\/?$/, '/'), document.baseURI).href;
  root.innerHTML = interfaceHTML;
  const stage = root.querySelector('.palace-stage');
  const canvas = stage.querySelector('canvas');
  const poster = document.createElement('img');
  poster.className='palace-poster';
  poster.alt='The glass dome of the Simulation Laboratory surrounded by tropical forest';
  poster.src=new URL('palace-exterior.webp',base).href;
  poster.decoding='async';
  poster.fetchPriority='high';
  stage.insertBefore(poster, canvas.nextSibling);
  const enterButton = root.querySelector('.palace-vr-enter');
  const placeMenu = root.querySelector('.palace-destination select');
  const qualityMenu = root.querySelector('.palace-quality select');
  const quality = new URL(location.href).searchParams.get('detail') === 'light' ? 'light' : 'detailed';
  const detailed = quality === 'detailed';
  qualityMenu.value = quality;
  listen(qualityMenu, 'change', () => {
    const target = new URL(location.href);
    if (qualityMenu.value === 'light') target.searchParams.set('detail', 'light');
    else target.searchParams.delete('detail');
    location.replace(target);
  });
  const fullButton = root.querySelector('.palace-fullscreen');
  const retry = root.querySelector('.palace-retry');
  const targetMenu = root.querySelector('.palace-target select');
  targetMenu.value = 'parts';
  const resetEquipment = root.querySelector('.palace-reset');
  const announce = message => { if (!closed) root.querySelector('.palace-status').textContent = message; };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:'high-performance' }); }
  catch {
    announce('A WebGL 2 browser is required to draw the Simulation Laboratory. Open this page in Meta Quest Browser, Chrome, Edge, Firefox, or Safari with hardware graphics enabled.');
    for (const button of root.querySelectorAll('button, select')) button.disabled = true;
    return () => { root.replaceChildren(); };
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = detailed ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  renderer.xr.setFramebufferScaleFactor(detailed ? 1 : .86);
  renderer.xr.setFoveation(detailed ? .35 : 1);

  const scene = new THREE.Scene();
  const daylight = createPalaceDaylight({scene, renderer, detailed});
  const lamps = createPalaceLamps(scene);
  const storm = createPalaceStorm({scene, detailed});

  // The rig carries the XR controllers too. Its origin is always on the walkable floor.
  const rig = new THREE.Group();
  scene.add(rig);
  const camera = new THREE.PerspectiveCamera(66, 1, .045, 420);
  camera.rotation.order = 'YXZ';
  camera.position.y = 1.62;
  rig.add(camera);

  let updateArchitecture, equipmentLOD, equipmentGrab, floorShadows, furniture, physics;
  const eyePosition = new THREE.Vector3();
  let nav = null, feet = null, ready = false, xrAvailable = false, startingXR = false;
  let firstHeadPose = true, wasTurning = false, nextPlaceHeld = false, nextControlHeld = false, locationIndex = 0;
  const destinations = [];
  const controlStops = [];
  let isVisible = true, lastFrameTime, freeYaw = 0, pitch = 0;
  const localHead = new THREE.Vector3();
  const headRotation = new THREE.Quaternion();
  const headForward = new THREE.Vector3();
  const weatherForward = new THREE.Vector3();
  const trackedHead = new THREE.Vector3();
  const tempForward = new THREE.Vector3();
  const heldKeys = new Set(), heldTouches = new Map();
  const preview = new THREE.Mesh(
    new THREE.RingGeometry(.22,.265,36),
    new THREE.MeshBasicMaterial({color:0x74f6bf, side:THREE.DoubleSide, transparent:true, opacity:.94, depthWrite:false})
  );
  preview.rotation.x = -Math.PI/2;
  preview.visible = false;
  scene.add(preview);

  const cloudCover = {clear:0, rain:.67, storm:.95};
  let settings, hour, clouds, lampLevel, worldSession;
  let worldEnvironment, serverOffset = 0, lastClockMinute = -1;
  const worldNow = () => Date.now()+serverOffset;
  let targetHour, targetClouds;
  function solarDaylight() {
    // Ease the lamps up on either side of twilight, including manual sunrise settings.
    const solarHeight = Math.sin((hour - 6) * Math.PI / 12);
    return THREE.MathUtils.smoothstep(solarHeight, -.12, .35);
  }
  function requestedLampLevel(daylightLevel) {
    if (settings.lamps === 'on') return 1;
    if (settings.lamps === 'off') return 0;
    return 1 - daylightLevel * (1 - .58 * clouds);
  }
  const environmentControls = createEnvironmentControls({
    root, scene, onOpen: () => equipmentGrab?.cancelAll(),
    blocked: (origin, direction, distance) => !ready || nav.blocksWallControl(origin, direction, distance),
    onChange(state, userGesture, key, commit) {
      const first = !settings;
      settings = state;
      targetHour = state.hour ?? PRESET_HOURS[state.time];
      if (!worldEnvironment) {
        worldEnvironment = {time:state.time,weather:state.weather,lamps:state.lamps,clock:true,hour:targetHour,anchor:worldNow()};
      } else if (userGesture && ['time','hour','clock','weather','lamps','lightning','sound'].includes(key)) {
        if (key === 'time' || key === 'hour' || key === 'clock') {
          const anchor=worldNow();
          worldEnvironment.hour = key === 'clock' ? hoursAt(worldEnvironment,anchor) : targetHour;
          worldEnvironment.anchor = anchor;
          lastClockMinute=-1;
        }
        Object.assign(worldEnvironment,{time:state.time,clock:state.clock,weather:state.weather,lamps:state.lamps});
        if (key==='lightning' || key==='sound') worldEnvironment[key]=state[key];
        if (commit) worldSession?.edited();
      }
      targetClouds = cloudCover[state.weather];
      storm.setLightning(state.lightning);
      storm.setWeather(state.weather);
      storm.setSound(state.sound, userGesture);
      if (first) {
        hour = targetHour;
        clouds = targetClouds;
        lampLevel = requestedLampLevel(solarDaylight());
        daylight.update(hour, clouds, 0);
        lamps.setLevel(lampLevel);
      }
    }
  });
  function advanceEnvironment(dt) {
    if (worldEnvironment) {
      targetHour = hoursAt(worldEnvironment,worldNow());
      const minute = Math.floor(targetHour*60);
      if (worldEnvironment.clock && minute!==lastClockMinute) {
        lastClockMinute=minute; environmentControls.displayHour(targetHour);
      }
    }
    const blend = -Math.expm1(-2.7 * dt);
    const delta = ((targetHour - hour + 36) % 24) - 12;
    hour = Math.abs(delta) < .002 ? targetHour : (hour + delta * blend + 24) % 24;
    clouds = Math.abs(targetClouds - clouds) < .001 ? targetClouds : THREE.MathUtils.lerp(clouds, targetClouds, blend);
    const naturalLight = solarDaylight();
    const desired = requestedLampLevel(naturalLight);
    lampLevel = Math.abs(desired - lampLevel) < .001 ? desired : THREE.MathUtils.lerp(lampLevel, desired, blend);
    lamps.setLevel(lampLevel);
    lamps.update(eyePosition);
    if (renderer.xr.isPresenting) weatherForward.copy(headForward);
    else camera.getWorldDirection(weatherForward);
    const flash = storm.update(dt, eyePosition, weatherForward, naturalLight);
    daylight.update(hour, clouds, flash);
  }
  const unlockSound = () => { if (settings.sound) storm.unlockAudio(); };
  listen(root, 'pointerdown', unlockSound, {capture:true});
  listen(root, 'keydown', unlockSound, {capture:true});

  function place(label, point) {
    if (!point || ![point.x,point.y,point.z].every(Number.isFinite)) return;
    feet = {x:point.x, y:point.y, z:point.z};
    const yaw = Number.isFinite(point.yaw) ? point.yaw : null;
    if (renderer.xr.isPresenting) {
      if (yaw !== null) {
        const headLocal = tempForward.set(0,0,-1).applyQuaternion(headRotation);
        const trackedYaw = Math.atan2(-headLocal.x, -headLocal.z);
        rig.rotation.y = yaw - trackedYaw;
      }
      rig.position.copy(localHead).applyAxisAngle(UP,rig.rotation.y).multiplyScalar(-1);
      rig.position.set(rig.position.x+feet.x,feet.y,rig.position.z+feet.z);
    } else {
      if (yaw !== null) freeYaw=yaw;
      pitch=point.pitch ?? 0;
      rig.rotation.y=freeYaw;
      rig.position.set(feet.x,feet.y,feet.z);
      camera.position.set(0,1.62,0);
      camera.rotation.set(pitch,0,0,'YXZ');
    }
    if (label) announce(label);
  }
  function jumpTo(index) {
    const point = destinations[index];
    if (!point) return;
    equipmentGrab?.cancelAll();
    if (nav.floorAt(point.x, point.z, point.y) === null) {
      placeMenu.value = String(locationIndex);
      announce('Equipment is blocking this location. Choose another or reset equipment.');
      return;
    }
    locationIndex=index;
    placeMenu.value=String(index);
    place('At ' + point.label + '.', point);
  }
  listen(placeMenu,'change',() => jumpTo(Number(placeMenu.value)));

  function move(side, forward, dt) {
    if (!feet || (!side && !forward)) return;
    const len = Math.hypot(side,forward);
    if (len>1) { side/=len; forward/=len; }
    const yaw = renderer.xr.isPresenting ? Math.atan2(-headForward.x,-headForward.z) : freeYaw;
    const speed = renderer.xr.isPresenting ? 1.65 : 2.1;
    const dx = (side*Math.cos(yaw)-forward*Math.sin(yaw))*speed*dt;
    const dz = (-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed*dt;
    const next=nav.move(feet,dx,dz);
    if (!next) return;
    rig.position.x+=next.x-feet.x; rig.position.z+=next.z-feet.z; rig.position.y=next.y;
    feet=next;
  }
  function turnAtHead(angle) {
    trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y);
    rig.position.x+=trackedHead.x; rig.position.z+=trackedHead.z;
    rig.rotation.y+=angle;
    trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y);
    rig.position.x-=trackedHead.x; rig.position.z-=trackedHead.z;
  }
  function look(dx,dy) {
    if (renderer.xr.isPresenting) return;
    freeYaw-=dx*.003; pitch=clamp(pitch-dy*.003,-1.4,1.4);
    rig.rotation.y=freeYaw; camera.rotation.x=pitch;
  }
  const consoleRay = new THREE.Raycaster();
  const consolePointer = new THREE.Vector2();
  let clickedConsole = false;
  listen(canvas, 'pointerdown', event => {
    clickedConsole = false;
    if (!ready || renderer.xr.isPresenting || event.button !== 0 || !event.isPrimary) return;
    const bounds = canvas.getBoundingClientRect();
    if (document.pointerLockElement === canvas) consolePointer.set(0,0);
    else consolePointer.set(2*(event.clientX-bounds.left)/bounds.width-1, 1-2*(event.clientY-bounds.top)/bounds.height);
    camera.updateWorldMatrix(true,false);
    consoleRay.setFromCamera(consolePointer,camera);
    if (!environmentControls.selectWallRay(consoleRay.ray)) return;
    clickedConsole = true;
    canvas.focus({preventScroll:true});
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
  let dragId=null, lastX=0, lastY=0;
  listen(canvas,'pointerdown',e => {
    if (!ready || e.button!==0 || dragId!==null) return;
    canvas.focus({preventScroll:true}); dragId=e.pointerId; lastX=e.clientX; lastY=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas,'pointermove',e => {
    if (document.pointerLockElement===canvas) { look(e.movementX,e.movementY); return; }
    if (e.pointerId!==dragId) return;
    look(e.clientX-lastX,e.clientY-lastY); lastX=e.clientX; lastY=e.clientY;
  });
  listen(canvas,'lostpointercapture',()=>{dragId=null;});
  listen(canvas,'dblclick',() => {
    if (ready && !clickedConsole && !renderer.xr.isPresenting && canvas.requestPointerLock) {
      try { canvas.requestPointerLock()?.catch?.(()=>{}); } catch {}
    }
  });
  listen(canvas,'keydown',e => {if (ready && keyMoves.has(e.code)) {e.preventDefault();heldKeys.add(e.code);}});
  listen(window,'keyup',e=>heldKeys.delete(e.code));
  function resetInput(){heldKeys.clear();heldTouches.clear();dragId=null;}
  listen(canvas,'blur',resetInput);listen(window,'blur',resetInput);listen(document,'visibilitychange',resetInput);
  for (const button of root.querySelectorAll('[data-step]')) {
    listen(button,'pointerdown',e=>{
      if (!ready) return;
      e.preventDefault();button.setPointerCapture(e.pointerId);heldTouches.set(e.pointerId,button.dataset.step);
    });
    listen(button,'lostpointercapture',e=>heldTouches.delete(e.pointerId));
  }

  fullButton.hidden=!root.requestFullscreen;
  listen(fullButton,'click',async()=>{
    try { if(document.fullscreenElement===root) await document.exitFullscreen();else await root.requestFullscreen(); }
    catch { announce('Full screen is unavailable in this browser.'); }
  });
  listen(document,'fullscreenchange',()=>{fullButton.textContent=document.fullscreenElement===root?'Exit full screen':'Full screen';});
  const resize=new ResizeObserver(()=>{
    if (renderer.xr.isPresenting) return;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  });
  resize.observe(stage);
  const syncWeatherActivity = () => storm.setActive(!document.hidden && (isVisible || renderer.xr.isPresenting));
  listen(document, 'visibilitychange', syncWeatherActivity);
  const observer = new IntersectionObserver(entries=>{isVisible=entries[0].isIntersecting;syncWeatherActivity();});
  observer.observe(stage);
  const controllers = [0,1].map(i=>{
    const controller=renderer.xr.getController(i);
    const positions=new Float32Array([0,0,0,0,0,-1]);
    const line=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3)),
      new THREE.LineBasicMaterial({color:0x90eac0,transparent:true,opacity:.82,depthWrite:false}));
    line.visible=false;controller.add(line);rig.add(controller);
    return {controller,line,aiming:false};
  });
  const equipmentTargets = createEquipmentTargets({
    occluded: (origin, direction, distance, id) => nav?.blocksGrab(origin, direction, distance, id) ?? false,
    onStationTransform(id, bounds, delta, phase) {
      nav?.setStationPose(id, bounds, delta, phase);
      floorShadows?.update(id, bounds, delta, phase === 'physics' ? 'update' : phase);
      daylight.invalidateShadows();
    },
    onPartTransform: daylight.invalidateShadows,
    onCommit: () => worldSession?.edited(),
    constrainRelease: (id, bounds, delta) => nav?.constrainStationPlacement(id, bounds, delta, feet),
  });
  const targets = createTableInteraction({
    equipment: equipmentTargets,
    tableOccluded: (origin, direction, distance) => nav?.blocksGrab(origin,direction,distance) ?? false,
    onPartTransform: daylight.invalidateShadows,
    onCommit: () => worldSession?.edited(),
  });
  const initialEnvironment = {...worldEnvironment};
  const localEffects = {lightning:settings.lightning,sound:settings.sound};
  const sessionStatus = root.querySelector('[data-world-status]');
  const signIn = root.querySelector('[data-lab-signin]'), signOut = root.querySelector('[data-signout]');
  const retryWorld = root.querySelector('[data-world-retry]');
  const useDraft = root.querySelector('[data-use-draft]'), useShared = root.querySelector('[data-use-shared]');
  worldSession = createWorldSession({
    capture: () => ({version:1,environment:{...worldEnvironment},objects:targets.snapshot()}),
    apply(world,serverTime) {
      equipmentGrab?.cancelAll();
      if (Number.isFinite(serverTime)) serverOffset=serverTime-Date.now();
      targets.restore(world?.objects);
      worldEnvironment = {...(world?.environment ?? initialEnvironment)};
      if (!world && !new URL(location.href).searchParams.has('hour') && !new URL(location.href).searchParams.has('time')) {
        // The initial public lab follows a 24-hour cycle. Saved presets establish a new origin.
        worldEnvironment.anchor=Date.UTC(2026,0,1,19,30);
      }
      lastClockMinute=-1;
      const effects={...localEffects,...worldEnvironment};
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) effects.lightning=false;
      environmentControls.restore({...effects,hour:hoursAt(worldEnvironment,worldNow())});
      if (ready && feet && nav.floorAt(feet.x,feet.z,feet.y)===null) {
        const open=destinations.findIndex(p=>nav.floorAt(p.x,p.z,p.y)!==null);
        if(open>=0) jumpTo(open);
      }
    },
    show({role,message,conflict,ready:connected}) {
      sessionStatus.textContent=message;
      signIn.hidden=role!=='visitor'; signOut.hidden=role==='visitor';
      retryWorld.hidden=connected; useDraft.hidden=useShared.hidden=!conflict || role!=='owner';
    }
  });
  if(new URL(location.href).searchParams.get('signin')==='expired') {
    announce('Sign-in expired. Select Sign in to try again.');
  }
  listen(retryWorld,'click',()=>worldSession.start());
  listen(useDraft,'click',()=>worldSession.resolve(true));
  listen(useShared,'click',()=>worldSession.resolve(false));
  listen(signOut,'click',async()=>{
    signOut.disabled=true;
    try {
      const response=await fetch('/api/palace/logout',{method:'POST'});
      if(!response.ok) throw Error('logout');
      location.replace(location.pathname);
    } catch {sessionStatus.textContent='Sign-out did not finish. Try again.';signOut.disabled=false;}
  });
  listen(document,'visibilitychange',()=>{if(!document.hidden) worldSession.tick();});
  listen(window,'pageshow',()=>worldSession.tick());
  const openingWorld=worldSession.start();
  equipmentGrab = createEquipmentGrab({
    canvas, camera, scene, renderer, controllers, targets, announce,
    wholeStation: () => targetMenu.value === 'station',
    enabled: () => ready && !closed && !environmentControls.isOpen,
  });
  const controlHelp = root.querySelector('.palace-controls');
  const operateHelp = controlHelp.innerHTML;
  listen(targetMenu, 'change', () => {
    equipmentGrab.cancelAll();
    controlHelp.innerHTML = targetMenu.value === 'station'
      ? '<span>Drag an instrument to move it. Lift up to 45 lb easily, up to 90 lb slowly, and push heavier equipment along its support. Scroll to change reach, Q or E to turn, Escape to cancel.</span><span>Drag an instrument to move it.</span> In VR, hold the side grip to move an instrument and release to place it. B or Y restores the last instrument you moved. Use the control center beside the south door for lighting and weather, or click the left thumbstick.'
      : operateHelp;
  });
  listen(resetEquipment, 'click', () => {
    equipmentGrab.cancelAll();
    targets.reset();
    if (feet && nav.floorAt(feet.x, feet.z, feet.y) === null) jumpTo(0);
    announce('Equipment returned to its original positions.');
  });
  const rayOrigin=new THREE.Vector3(), rayDirection=new THREE.Vector3(), rayQuat=new THREE.Quaternion();
  function landing(item) {
    if (!nav || !feet || !item.controller.visible) return null;
    item.controller.getWorldPosition(rayOrigin);item.controller.getWorldQuaternion(rayQuat);
    rayDirection.set(0,0,-1).applyQuaternion(rayQuat);
    const target=nav.raycastLanding(rayOrigin,rayDirection);
    if (!target) return null;
    const distance=Math.hypot(target.x-rayOrigin.x,target.y-rayOrigin.y,target.z-rayOrigin.z);
    return distance<=18 ? {target,distance} : null;
  }
  for (const item of controllers) {
    item.controller.addEventListener('selectstart',()=>{
      unlockSound();
      item.aiming=!equipmentGrab.isHolding(item.controller) && !environmentControls.selectXR(item.controller);
    });
    item.controller.addEventListener('disconnected',()=>{item.aiming=false;item.line.visible=false;});
    item.controller.addEventListener('selectend',()=>{
      if (equipmentGrab.isHolding(item.controller)) {item.aiming=false;item.line.visible=false;preview.visible=false;return;}
      if (!item.aiming || !renderer.xr.isPresenting) return;
      const hit=landing(item);item.aiming=false;item.line.visible=false;preview.visible=false;
      if(hit){ const p=nav.teleport(feet,hit.target.x,hit.target.z,hit.target.y); if(p)place(null,p); }
    });
  }
  function updateAim(){
    preview.visible=false;
    for(const item of controllers){
      item.line.visible=item.aiming && item.controller.visible;
      if(!item.line.visible) continue;
      const hit=landing(item);
      item.line.scale.z=hit?hit.distance:5;
      item.line.material.color.setHex(hit?0x88f4bb:0xc07d6c);
      if(hit){preview.position.set(hit.target.x,hit.target.y+.025,hit.target.z);preview.visible=true;}
    }
  }
  function xrMovement(frame,dt) {
    const space=renderer.xr.getReferenceSpace(),pose=space && frame?.getViewerPose(space);
    if(!pose || !feet) return;
    const {position,orientation}=pose.transform;
    localHead.set(position.x,position.y,position.z);
    headRotation.set(orientation.x,orientation.y,orientation.z,orientation.w);
    if(firstHeadPose){
      // Enter at the previous viewing direction even when a headset's local origin
      // is off-centre, rotated, or seated. Floor space supplies actual eye height.
      firstHeadPose=false;
      place(null,{...feet,yaw:freeYaw});
    } else {
      trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y).add(rig.position);
      const dx=trackedHead.x-feet.x,dz=trackedHead.z-feet.z;
      if(dx || dz) {
        const next=nav.move(feet,dx,dz);
        if(next){rig.position.x+=next.x-trackedHead.x;rig.position.z+=next.z-trackedHead.z;rig.position.y=next.y;feet=next;}
      }
    }
    headForward.set(0,0,-1).applyQuaternion(headRotation).applyAxisAngle(UP,rig.rotation.y);
    if (environmentControls.updateXR(frame, camera, controllers, pose.transform)) {
      for (const item of controllers) { item.aiming=false; item.line.visible=false; }
      preview.visible=false;
      return;
    }
    let side=0,forward=0,turn=0,next=false,nextControl=false;
    for (const source of frame.session.inputSources) {
      const pad=source.gamepad;
      if(!pad)continue;
      const axes=pad.axes,n=axes.length>=4?2:0;
      if(source.handedness==='right'){
        turn=axes[n]||0;next=!!pad.buttons[4]?.pressed;
      } else if (source.handedness === 'left') {
        side=smoothAxis(axes[n]||0);forward=-smoothAxis(axes[n+1]||0);
        nextControl=!!pad.buttons[4]?.pressed;
      }
    }
    if(Math.abs(turn)>.72 && !wasTurning){turnAtHead(-Math.sign(turn)*Math.PI/6);wasTurning=true;}
    else if(Math.abs(turn)<.32)wasTurning=false;
    if (nextControl && !nextControlHeld && controlStops.length) {
      const current = controlStops.indexOf(locationIndex);
      jumpTo(controlStops[(current + 1) % controlStops.length]);
    } else if (next && !nextPlaceHeld && nav.landmarks.length) {
      jumpTo(locationIndex < nav.landmarks.length ? (locationIndex + 1) % nav.landmarks.length : 0);
    }
    nextControlHeld=nextControl; nextPlaceHeld=next;
    move(side,forward,dt);
    updateAim();
  }

  let sessionRequested = null;
  function syncButtons() {
    enterButton.disabled=!ready || !xrAvailable || startingXR;
    enterButton.textContent=renderer.xr.isPresenting?'Exit VR': 'Enter VR';
    placeMenu.disabled=!ready;
    resetEquipment.disabled=!ready;
  }
  if (navigator.xr && window.isSecureContext) {
    navigator.xr.isSessionSupported('immersive-vr').then(yes=>{
      if(closed)return;xrAvailable=yes;syncButtons();
      if(!yes)enterButton.title='Open on a WebXR headset to enter VR.';
    }).catch(()=>{enterButton.title='VR access is unavailable on this device.';});
  } else enterButton.title='Open on a WebXR headset to enter VR.';
  listen(enterButton,'click',async()=>{
    if(!ready || startingXR)return;
    if(renderer.xr.isPresenting){await renderer.xr.getSession()?.end();return;}
    startingXR=true;syncButtons();
    try{
      document.exitPointerLock?.();
      // Call requestSession in the button's activation task. Requesting local-floor
      // allows seated and standing users to keep the height reported by the headset.
      const session=await navigator.xr.requestSession('immersive-vr',{
        requiredFeatures:['local-floor'], optionalFeatures:['bounded-floor','layers']
      });
      sessionRequested=session;
      if(closed){await session.end();return;}
      await renderer.xr.setSession(session);
    }catch(error){
      if(sessionRequested && !renderer.xr.isPresenting)await sessionRequested.end().catch(()=>{});
      announce(error?.name==='NotAllowedError'?'VR permission was declined. You can still walk on screen.':
        'Could not enter VR. Open this page directly in Meta Quest Browser and try again.');
    }finally{startingXR=false;syncButtons();}
  });
  renderer.xr.addEventListener('sessionstart',()=>{
    syncWeatherActivity();
    resetInput();firstHeadPose=true;wasTurning=false;nextPlaceHeld=false;nextControlHeld=false;
    camera.position.set(0,0,0);camera.rotation.set(0,0,0,'YXZ');syncButtons();
    announce('VR session active.');
  });
  renderer.xr.addEventListener('sessionend',()=>{
    environmentControls.endXR();
    syncWeatherActivity();
    sessionRequested=null;if(closed)return;
    const yaw=Math.atan2(-headForward.x,-headForward.z);
    if(feet)place(null,{...feet,yaw:Number.isFinite(yaw)?yaw:freeYaw});
    firstHeadPose=true;preview.visible=false;
    for(const item of controllers){item.aiming=false;item.line.visible=false;}
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();
    syncButtons();announce('VR session ended. Continue exploring on screen.');
  });

  renderer.setAnimationLoop((time,frame)=>{
    if(closed)return;
    const elapsed=lastFrameTime==null?0:clamp((time-lastFrameTime)/1000,0,.5);
    const dt=Math.min(elapsed,.05);
    lastFrameTime=time;
    if(renderer.xr.isPresenting)xrMovement(frame,dt);
    else {
      if(!isVisible || document.hidden)return;
      if(ready){
        let forward=0,side=0;
        const motions=new Set(heldTouches.values());
        for(const key of heldKeys)motions.add(keyMoves.get(key));
        for(const value of motions){
          if(value==='forward')forward++;else if(value==='back')forward--;
          else if(value==='left')side--;else if(value==='right')side++;
        }
        move(side,forward,dt);
      }
    }
    if (ready && feet) {
      eyePosition.set(feet.x, feet.y + (renderer.xr.isPresenting ? localHead.y : camera.position.y), feet.z);
      camera.updateWorldMatrix(true, false);
      if (renderer.xr.isPresenting) renderer.xr.updateCamera(camera);
      updateArchitecture?.(eyePosition, renderer.xr.isPresenting ? renderer.xr.getCamera() : camera);
      equipmentLOD?.update(feet);
      furniture?.updateLights(eyePosition);
      advanceEnvironment(elapsed);
    }
    if (ready) {
      physics.setPlayerPosition(feet);
      physics.update(elapsed);
      equipmentGrab.update(time);
    }
    renderer.render(scene,camera);
    if(ready && !poster.hidden)poster.hidden=true;
  });

  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const loaded=new Set();
  const modelFiles = detailed
    ? { palace: 'palace-detail.glb', machines: 'machines-grab.glb?v=controls3', forest: 'forest-detail.glb' }
    : { palace: 'palace.glb', machines: 'machines-grab.glb?v=controls3', forest: 'forest.glb' };
  let reflectionMap, floorLight;
  async function loadReflections() {
    if (reflectionMap) return;
    const response = await fetch(new URL('hall-reflections.hdr', base), {signal: abort.signal});
    if (!response.ok) throw new Error('Could not load the hall lighting');
    const {data, width, height, type} = new HDRLoader().parse(await response.arrayBuffer());
    if (closed) return;
    reflectionMap = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, type);
    reflectionMap.colorSpace = THREE.LinearSRGBColorSpace;
    reflectionMap.mapping = THREE.EquirectangularReflectionMapping;
    reflectionMap.minFilter = reflectionMap.magFilter = THREE.LinearFilter;
    reflectionMap.flipY = true;
    reflectionMap.needsUpdate = true;
    scene.environment = reflectionMap;
  }
  const configured=root.dataset.models ? JSON.parse(root.dataset.models) : {};
  async function fetchModel(id) {
    if(loaded.has(id))return;
    const url=new URL(configured[id]||modelFiles[id],base);
    const response=await fetch(url,{signal:abort.signal});
    if(!response.ok)throw new Error('HTTP '+response.status+' fetching '+id);
    const gltf=await loader.parseAsync(await response.arrayBuffer(),new URL('.',url).href);
    if(closed){disposeModel(gltf.scene);return;}
    gltf.scene.name='Simulation Laboratory | '+id;
    if (id === 'machines') hideLegacyBenchMeshes(gltf.scene);
    daylight.prepareModel(id, gltf.scene);
    if (detailed && id === 'palace') {
      try {
        const contactMap = await loadFloorLighting(base);
        if (closed) { contactMap.dispose(); disposeModel(gltf.scene); return; }
        floorLight = contactMap;
        applyFloorLighting(gltf.scene, floorLight);
        createEquipmentFloorShadows(floorLight, base).then(helper => {
          if (closed) helper.dispose();
          else {
            floorShadows = helper;
            targets.visitMoved((id,bounds,delta)=>helper.update(id,bounds,delta,'restore'));
          }
        }).catch(error => { if (!closed) console.warn('Equipment floor shadows', error); });
      } catch (error) {
        if (closed) { disposeModel(gltf.scene); return; }
        console.warn('Palace floor lighting', error);
      }
      updateArchitecture = createArchitectureDetail(gltf.scene);
    }
    if (id !== 'forest') lamps.prepare(gltf.scene);
    scene.add(gltf.scene);
    daylight.invalidateShadows();
    if (id === 'machines') {
      targets.register(gltf.scene);
      if (detailed) equipmentLOD = createEquipmentLOD({
        overview: gltf.scene, base, loader, signal: abort.signal, disposeModel, targets,
        prepareModel: group => {
          hideLegacyBenchMeshes(group);
          daylight.prepareModel('machines', group);
          lamps.prepare(group);
        },
        invalidateShadows: daylight.invalidateShadows
      });
    }
    loaded.add(id);
  }
  async function load(){
    retry.hidden=true;announce('Loading the palace and walkable floor…');
    try{
      if(!nav) {
        const {layout,footprints} = await loadNavigationData(base);
        if (closed) return;
        const roomFootprints = {...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
        const benches = createTableLayout(roomFootprints,layout,[...controlViewpoints,cupView,handlingView]);
        const navigation = navigationFromData(layout,roomFootprints,benches);
        furniture = createTableModel(benches);
        lamps.prepare(furniture.group);
        scene.add(furniture.group);
        targets.attachTables(furniture);
        nav = navigation;
        physics = createPalacePhysics({
          layout, footprints:{...roomFootprints, benches:[...roomFootprints.benches,...benches.extensions]},
          onPose:(id, delta, settled) => targets.applyPhysicsPose(id, delta, settled)
        });
        targets.setPhysics(physics);
        for (const props of [createCoffeeCup(), createLooseItems()]) {
          daylight.prepareModel('machines', props);
          lamps.prepare(props);
          scene.add(props);
          targets.register(props);
        }
      }
      await fetchModel('palace'); if(closed)return;
      if(!placeMenu.options.length){
        destinations.push(...nav.landmarks);
        function addGroup(label, points) {
          const group = document.createElement('optgroup');
          group.label = label;
          for (const point of points) {
            let index = destinations.findIndex(view => view.id === point.id);
            if (index === -1) index = destinations.push(point) - 1;
            else destinations[index] = point;
            if (point.part) controlStops.push(index);
            group.append(new Option(point.label, String(index)));
          }
          placeMenu.append(group);
        }
        const controlIds = new Set(controlViewpoints.map(point => point.id));
        const places = [...nav.landmarks.filter(point => !controlIds.has(point.id)),cupView,handlingView];
        if (nav.floorAt(workbenchView.x,workbenchView.z,workbenchView.y) !== null) places.push(workbenchView);
        addGroup('Places', places);
        addGroup('Working controls', controlViewpoints);
        const requested = new URL(location.href).searchParams.get('location');
        const start = destinations.find(point => point.id === requested) ?? nav.spawn;
        locationIndex = Math.max(0, destinations.indexOf(start));
        placeMenu.value = String(locationIndex);
        place(null,start);
      }
      announce('Loading the laboratory and forest…');
      // Avoid concurrent geometry decompression on a standalone headset.
      const missing=[];
      try { await loadReflections(); }
      catch (error) { if (!closed) { console.warn('Palace lighting', error); missing.push('lighting'); } }
      for(const id of ['machines','forest']){
        try{await fetchModel(id);}catch(error){if(!closed){console.warn('Palace '+id,error);missing.push(id);}}
      }
      if(closed)return;
      await openingWorld;
      if(closed)return;
      ready = loaded.has('palace') && loaded.has('machines') && loaded.has('forest');
      syncButtons();
      if(missing.length){
        const names = { machines: 'the equipment', forest: 'the jungle', lighting: 'the hall lighting' };
        announce((ready ? 'Ready to walk. ' : '') + 'Could not load ' + missing.map(k => names[k]).join(' and ') + '. Retry or choose Lightweight.');
        retry.hidden=false;
      }else{
        announce(renderer.xr.isPresenting?'VR session active.':xrAvailable?'Ready to walk. Select Enter VR to use your headset.':'Ready to walk. Open this page in Meta Quest Browser to enter VR.');
      }
    }catch(error){
      if(closed)return;
      console.warn('Palace walkthrough',error);announce('The walkthrough could not load. Check your connection and retry.');retry.hidden=false;
    }
  }
  listen(retry,'click',load);
  listen(canvas,'webglcontextlost',()=>{ready=false;poster.hidden=false;syncButtons();announce('The graphics context was interrupted. Reload this page to restart the walkthrough.');});
  const dispose=()=>{
    if(closed)return;closed=true;worldSession.dispose();equipmentGrab.dispose();abort.abort();
    resize.disconnect();observer.disconnect();renderer.setAnimationLoop(null);
    renderer.xr.getSession()?.end()?.catch(()=>{});
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    equipmentLOD?.dispose();
    targets.dispose();
    furniture?.dispose();
    physics?.dispose();
    floorShadows?.dispose();
    environmentControls.dispose();
    storm.dispose();
    lamps.dispose();
    daylight.dispose();
    scene.environment = null;
    reflectionMap?.dispose();
    floorLight?.dispose();
    disposeModel(scene);renderer.dispose();root.replaceChildren();instances.delete(root);
  };
  instances.set(root,dispose);
  listen(document,'astro:before-swap',dispose);
  listen(window,'pagehide',e=>{if(!e.persisted)dispose();});
  load();
  return dispose;
}

export { initPalaceVR };

