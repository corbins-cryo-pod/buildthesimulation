import {createPalaceVirtualReferenceXRQA} from './native-reference-xr-qa.js';
import {explicitVirtualReferenceXRQA} from './native-reference-xr.js';
import {sampleReferenceDesktopPointer,sameReferenceDesktopPair} from './native-reference-desktop.js';
import {createNativeWedgeDetail} from './native-wedge-host.js';
import {createNativeDesktopViewGuard} from './native-wedge-input-view.js';
import {createNativeWedgeXRInput} from './native-wedge-xr-input.js';
import {createInstrumentInspection} from './instrument-inspection.js';
import {createPalaceStartup, recoverProbeGraphics, resumeNativeAfterPageShow, showInterruptedPalace} from './palace-startup.js';
import { createBenchReflections } from './palace-bench-reflections.js';
import { monsteraGeometry, monsteraOutlines } from './exterior-monstera.js';
import { loadCanopyAtlas, applyCanopyAtlas } from './exterior-compression.js';
import { createPalaceBenchmark, palaceViews } from './palace-benchmark.js';
import { applyLeafTransmission } from './exterior-leaf-material.js';
import { createExteriorShadows } from './exterior-shadows.js';
import { createPlantVisibility } from './exterior-visibility.js';
import { createPalaceCinematic, supportsCinematic } from './palace-cinematic.js';
import { createRefinedExterior, EXTERIOR_VIEWS } from './exterior-scene.js';
import {createAppLauncher} from './browser-apps.js';
import {chairRadius, createRollingChairs} from './rolling-chair.js';
import {manipulationAxes} from './two-hand-transform.js';
import {createPalaceAmbience} from './palace-ambience.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createAtriumDoors } from './atrium-doors.js';
import {createIronworkFinish} from './palace-ironwork.js';
import {finishOuterBalcony} from './palace-balcony.js';
import { createArchitectureDetail } from './palace-architecture-detail.js';
import { applyBenchContacts, applyFloorLighting, createLayoutFloorLighting } from './floor-lighting.js';
import { loadPalaceParquet, applyPalaceParquet } from './palace-parquet.js';
import { createPalaceInroomReference } from './palace-inroom-reference.js';
import { createEquipmentTargets } from './equipment-targets.js';
import controlViewpoints from './control-viewpoints.json';
import { createRoomInstruments } from './instrument-room.js';
import { createEquipmentGrab } from './equipment-grab.js';
import { createEquipmentLOD } from './equipment-lod.js';
import { createWorkingDetail } from './working-detail.js';
import { createPalaceDaylight } from './palace-daylight.js';
import { createPalaceLamps } from './palace-lamps.js';
import { createPalaceStorm } from './palace-storm.js';
import { createEnvironmentControls, PRESET_HOURS } from './palace-environment-controls.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createApprovedPalaceLayout, workingControlViewpoints } from './table-layout.js';
import approvedLayout from './approved-furniture-layout.json';
import { createTableModel } from './table-model.js';
import { createTableInteraction } from './table-interaction.js';
import { hideLegacyBenchMeshes } from './legacy-bench-removal.js';
import { loadNavigationData, navigationFromData } from './palace-navigation.js';
import { createWorldSession } from './world-session.js';
import { hoursAt } from './world-clock.js';
import { createPalacePhysics } from './palace-physics.js';
import { createLooseItems, looseFootprints, handlingView } from './palace-loose-items.js';
import { createCoffeeCup, cupId, cupFootprint, cupView } from './coffee-cup.js';
import {createConstructionMode} from './palace-construction.js';
import {createHandGestures} from './xr-hand-input.js';
import {createPalaceAvatar, AVATARS} from './palace-avatar.js';
import {createDesktopMonitors} from './desktop-monitors.js';
import {createRoomProjection} from './hologram-room.js';
import {createHologramStation, projectorView} from './hologram-station.js';
import {bindHologramPointer} from './hologram-pointer.js';
import {createPalaceHologram} from './palace-hologram.js';
import {entries as anatomyEntries, anatomyFromURL, anatomySearch} from './anatomy/catalog.js';
import {createPalaceCommandMenu} from './palace-command-menu.js';
import {createBncPatchRuntime} from './bnc-patch-runtime.js';
import {createBncPatchPanel} from './bnc-patch-panel.js';
import {BNC_AUDIT_COUNTS} from './bnc-port-catalog.js';
import {prepareReconstructedOptics} from './bnc-reconstructed-optics.js';
import {prepareHekaRoomBnc} from './bnc-heka-room.js';
import {createBncScopePreview} from './bnc-scope-preview.js';
import './bnc-patch-panel.css';
import './palace-vr.css';

const workbenchView = {id:'workbench',label:'Curved workbench',x:3.6,z:5.8,y:0,yaw:-2.69,pitch:-.42};
const interfaceHTML = `<div class="palace-stage">
  <canvas tabindex="0" aria-label="Simulation Laboratory walkthrough. Use W A S D or arrow keys to move. Drag a labeled moving part to operate it. Drag the background to look around."></canvas>
  <div class="palace-loading" aria-hidden="true"></div>
  <div class="palace-part-tooltip" role="tooltip" hidden></div>
  <button type="button" class="palace-hologram-open" disabled>Hologram controls</button>
  <div class="palace-touch" aria-label="Movement controls">
    <button type="button" data-step="forward" aria-label="Walk forward">↑</button>
    <button type="button" data-step="left" aria-label="Step left">←</button>
    <button type="button" data-step="back" aria-label="Walk back">↓</button>
    <button type="button" data-step="right" aria-label="Step right">→</button>
  </div>
</div>
<div class="palace-actions">
  <button type="button" class="palace-vr-enter" disabled>Enter VR</button>
  <button type="button" class="palace-scenery" hidden>Load garden and reflections</button>
  <button type="button" class="palace-pilot-enter" disabled>Phase I · Film &amp; signals</button>
  <button type="button" class="palace-foundry-enter" disabled>Phase II · Device foundry</button>
  <button type="button" class="palace-assembly-enter" disabled>Phase III · Package &amp; test</button>
  <button type="button" class="palace-interface-enter" disabled>Phase IV · Neural recording</button>
  <button type="button" class="palace-imaging-enter" disabled>Phase V · Microscopy</button>
  <button type="button" class="palace-reliability-enter" disabled>Phase VI · Durability</button>
  <button type="button" class="palace-culture-enter" disabled>Neural culture</button>
  <button type="button" class="palace-command-enter" disabled>Laboratory Menu</button>
  <button type="button" class="palace-research-enter">Nerve experiment</button>
  <button type="button" class="palace-validation-enter">Neuron validation</button>
  <button type="button" class="palace-projector-enter" title="Visit the central projector and return the current model to its stand" disabled>Hologram station</button>
  <button type="button" class="palace-construction-enter" disabled>Construction Mode</button>
  <button type="button" class="palace-monitors-enter" disabled>Desktop monitors</button>
  <button type="button" class="palace-avatar-enter" disabled>Avatar</button>
  <label class="palace-destination">Location <select disabled aria-label="Move to location"></select></label>
  <label class="palace-target">Interaction <select aria-label="Interaction mode"><option value="parts" selected>Operate controls</option><option value="station">Move instruments</option><option value="inspect">Read equipment references</option><option value="patch">Patch BNC cables</option></select></label>
  <button type="button" class="palace-patch-panel" disabled>BNC patch panel</button>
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
<p class="palace-controls"><strong>Lab routes</strong> Use Phase I for films and signals, II for device fabrication, III for packaging, IV for synthetic neural recording, V for imaging and VI for durability, materials and sensory models. Carry your wafer or board to Microscopy, or try the REF slide at the stereo scope. Select Log to check your measurements. Press A + X together in VR to start or switch routes. Use grip to pull a lever or turn a dial. Select a display to enlarge it. Grip an object and release over a lit seat. Use the trigger for handles and the pipette. On screen, click to carry and click a seat to place. Press Escape to return a held item. A / X or ] / [ visit the next / previous stop. Click the right stick or press M for a map. Use Route ↻ to change paths. These are accelerated virtual experiments.</p>
<p class="palace-controls"><span>On a hologram, drag to rotate, Shift-drag to pan, and scroll to zoom. Point at a machine part for its label. Click a button, drag a handle, or drag a dial to operate it. Click the cabinet housing for its operator panel. Other benches keep running. Pause &amp; save stops one bench, and selecting it resumes your progress in this browser. Drag a drawer for partial travel or pick up a loose object. Scroll to change your reach and release to drop it. Drag the background to look and use WASD or the arrows to walk.</span><span>Drag a hologram to rotate. Use two fingers to pan or pinch to zoom. Drag a control or loose object. Drag the background to look and hold an arrow to walk.</span> With tracked hands, pinch thumb and index to select or teleport, thumb and middle to grab, and thumb and ring to open the Laboratory Menu. With controllers, point at a machine part and pull the trigger to operate it. On labeled handles and dials, hold the side grip and pull or twist. Select the housing for the operator panel. B or Y restores the last control you used. Use X for the next working instrument, A for the next room viewpoint, or the trigger to teleport. Aim the trigger at nearby equipment to read its reference panel. Choose Nerve experiment to model a fiber and save runs. Shift-click a dial to reverse it. Drag the operator panel title to reposition it. Use the control center beside the south door for lighting and weather, or click the left thumbstick to open the Laboratory Menu from anywhere. Choose Holograms for a room map and scientific models. Grip with one hand to carry or turn a model. Grip with both hands to pan, rotate, or change its size. Choose Posture &amp; chair to stand, sit, or bring a rolling chair to you. Hold X + Y together on the left controller to enter or exit Construction Mode.</p>`;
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
    // The instance matrix/color buffers belong to the mesh, not to its
    // shared leaf or tree geometry. Release them when changing detail tiers.
    if (child.isInstancedMesh) child.dispose();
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
  let closed = false, graphicsInterrupted=false;
  const abort = new AbortController();
  const listen = (target, event, handler, options = {}) =>
    target.addEventListener(event, handler, { ...options, signal: abort.signal });
  const base = new URL((root.dataset.assets || './').replace(/\/?$/, '/'), document.baseURI).href;
  root.innerHTML = interfaceHTML;
  const stage = root.querySelector('.palace-stage');
  const canvas = stage.querySelector('canvas');
  const loadingScreen = stage.querySelector('.palace-loading');
  const enterButton = root.querySelector('.palace-vr-enter');
  const placeMenu = root.querySelector('.palace-destination select');
  const fullButton = root.querySelector('.palace-fullscreen');
  const sceneryButton = root.querySelector('.palace-scenery');
  const retry = root.querySelector('.palace-retry');
  const targetMenu = root.querySelector('.palace-target select');
  const patchButton = root.querySelector('.palace-patch-panel');
  targetMenu.value = 'parts';
  const resetEquipment = root.querySelector('.palace-reset');
  const announce = message => { if (!closed&&!graphicsInterrupted) root.querySelector('.palace-status').textContent = message; };

  const buildButton=root.querySelector(".palace-construction-enter");
  const commandButton=root.querySelector(".palace-command-enter");
  const firstParams=new URL(location.href).searchParams;
  const startup = createPalaceStartup(firstParams, {
    model: fetchModel, lighting: loadReflections, stopped: () => closed||graphicsInterrupted, onScenery: syncScenery,
    report: (id,error) => console.warn('Palace ' + id,error),
  });
  const researchButton=root.querySelector('.palace-research-enter');
  const directResearch=firstParams.get('experiment')==='nerve';
  const validationButton=root.querySelector('.palace-validation-enter');
  const directValidation=firstParams.get('experiment')==='validation';
  let validation,openingValidation=false,reopenValidationXR=false;
  async function launchValidation(options={}){
    if(closed||openingValidation)return;
    openingValidation=true;
    try{
      if(!validation){
        const {createValidation}=await import('./validation/workstation.js');
        if(closed)return;
        validation=createValidation({host:root,...options});
      }
      validation.open();
    }catch(e){
      console.error(e);
      announce('Could not open the neuron workstation. Use the Neuron validation link above to retry.');
    }finally{openingValidation=false;}
  }
  const directAnatomy=anatomyFromURL(firstParams);
  const fieldEntry={id:'neural-fields',format:'fields',label:'Neural electric fields',query:firstParams.toString()};
  const directFields=firstParams.get('experiment')==='fields';
  const initialProjection=directFields?fieldEntry:directAnatomy;
  let research,openingResearch=false,reopenResearchXR=false,shiftHand=null,shiftContact=null;
  const reviewEntry=firstParams.get('review');
  listen(window,'pageshow',e=>{if(e.persisted)research?.resume();});
  async function launchResearch(options,setup,entry){
    if(closed||openingResearch)return;
    openingResearch=true;
    try{
      if(!research){
        const {createResearchLab}=await import('./research-lab.js');
        if(closed)return;
        research=createResearchLab({host:root,announce,...options});
      }
      if(!closed)research.open(setup,entry);
    }catch(error){
      console.warn('Nerve experiment',error);
      announce('The nerve experiment could not open. Retry with the Nerve experiment button.');
    }finally{openingResearch=false;}
  }
  let renderer;
  const apps=createAppLauncher(root,()=>renderer?.xr.getSession());
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:'high-performance' }); }
  catch {
    announce('A WebGL 2 browser is required to draw the Simulation Laboratory. Open this page in Meta Quest Browser, Chrome, Edge, Firefox, or Safari with hardware graphics enabled.');
    for (const button of root.querySelectorAll('button, select')) {
      button.disabled=true;
    }
    loadingScreen.hidden=true;
    root.querySelector('[data-world-status]').textContent='Desktop research mode';
    stage.classList.add('palace-research-fallback');
    const prompt=document.createElement('div');
    prompt.className='palace-fallback-intro';
    prompt.innerHTML='<strong>Desktop research mode</strong><p>The 3D room needs WebGL 2. You can still open Neuron validation, the nerve experiment and your notebook.</p><button type="button">Open nerve experiment</button>';
    stage.prepend(prompt);
    const openResearch=()=>launchResearch({});
    validationButton.disabled=false;researchButton.disabled=false;
    listen(prompt.querySelector('button'),'click',openResearch);
    listen(researchButton,'click',openResearch);
    const openBench=()=>{research?.close();launchValidation();};
    listen(validationButton,'click',openBench);
    if(reviewEntry==='foundry'||reviewEntry==='bench')launchResearch({},null,'foundry');
    else if(directResearch)openResearch();else if(directValidation)openBench();
    const disposeFallback=()=>{closed=true;abort.abort();research?.dispose();validation?.dispose();apps.dispose();root.replaceChildren();instances.delete(root);};
    instances.set(root,disposeFallback);
    listen(document,'astro:before-swap',disposeFallback);
    listen(window,'pagehide',e=>{if(!e.persisted)disposeFallback();});
    return disposeFallback;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, startup.deferred ? 1 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.xr.enabled = true;
  const desktopXR = /Windows/i.test(navigator.platform) || /Windows/i.test(navigator.userAgent);
  renderer.xr.setReferenceSpaceType(desktopXR ? 'local' : 'local-floor');
  renderer.xr.setFramebufferScaleFactor(1);
  renderer.xr.setFoveation(.35);

  const scene = new THREE.Scene();
  const referencePanel = createPalaceInroomReference({scene,announce,
    onClose:()=>announce('Reference closed. Continue exploring the laboratory.')});
  const referenceRay = new THREE.Raycaster(undefined,undefined,.035,5);
  const nativeWedgeQA=new URL(location.href).searchParams.get('wedgeQA')==='1';
  const nativeWedgeXRQA=nativeWedgeQA&&new URL(location.href).searchParams.get('wedgeXRQA')==='1';
  // Explicit one-shot evidence admission. Not part of normal Palace URLs,
  // XR, generic Inspect, device controls, or any source-link action.
  const referenceQAParams={wedgeQA:'1',wedgeReferenceQA:'1',route:'bond',stop:'4',wedgePlacement:'installed',graphics:'fast'};
  const referenceQAEnabled=[...firstParams.keys()].length===Object.keys(referenceQAParams).length&&
    Object.entries(referenceQAParams).every(([k,v])=>firstParams.getAll(k).length===1&&firstParams.get(k)===v);
  const referenceQA=referenceQAEnabled?{phase:'awaiting',fixture:null,frame:0,draws:[],observation:null,closedPanel:null,closedSource:null,reason:null,gl:null,deadline:null}:null;
  // Distinct explicit evidence URL. No auto-open or ordinary/default mode.
  const virtualParams={...referenceQAParams,wedgeVirtualReferenceQA:'1'};delete virtualParams.wedgeReferenceQA;
  const virtualEnabled=[...firstParams.keys()].length===Object.keys(virtualParams).length&&Object.entries(virtualParams).every(([k,v])=>firstParams.getAll(k).length===1&&firstParams.get(k)===v);
  const virtualQA=virtualEnabled?{phase:'setup',owner:null,view:null,epoch:null,pointer:null,frame:0,draws:[],edges:[],reason:null,gl:null,deadline:null,observation:null,closedPanel:null}:null;
  let nextWedgeQA=0,nextWedgeRenderQA=0;
  function openReference(ray,camera) {
    // A trigger press on a cabinet or an empty row of its operator panel
    // must not open the handbook behind it. Inspect explicitly switches views.
    if(instruments.active && targetMenu.value!=='inspect')return false;
    const station=equipmentTargets.pick(ray,{wholeStation:true});
    if(!station || controllers.some(hand=>equipmentGrab?.isHolding(hand.controller)) || !referencePanel.open(station,camera))return false;
    instruments.close();
    resetInput();
    return true;
  }
  const lamps = createPalaceLamps(scene);
  const daylight = createPalaceDaylight({scene, renderer, detailed:true, probes:lamps.probeUniforms});
  const chairs=createRollingChairs(scene), ambience=createPalaceAmbience();
  const storm = createPalaceStorm({scene, detailed:true});

  // Offset the whole tracked space so the head and both hands stay aligned.
  const rig = new THREE.Group();
  scene.add(rig);
  const camera = new THREE.PerspectiveCamera(66, 1, .045, 420);
  camera.rotation.order = 'YXZ';
  camera.position.y = 1.62;
  rig.add(camera);

  let updateArchitecture, updatePlants, updateAtriumDoors, equipmentLOD, workingDetail, equipmentGrab, floorShadows, furniture, physics, construction, originalNav, exteriorWalk;
  const reliabilityButton=root.querySelector('.palace-reliability-enter');
  const imagingButton=root.querySelector('.palace-imaging-enter');
  const interfaceButton=root.querySelector('.palace-interface-enter');
  const assemblyButton=root.querySelector('.palace-assembly-enter');
  const foundryButton=root.querySelector('.palace-foundry-enter');
  const pilotButton=root.querySelector('.palace-pilot-enter');
  const cultureButton=root.querySelector('.palace-culture-enter');
  let culture=null, cultureLoad, openingProbe=false, pan=null, planPressed=false, routeChord=false;
  let nativeXR=null;
  const nativeDesktopView=createNativeDesktopViewGuard({canvas,camera,
    locked:()=>document.pointerLockElement===canvas,
    held:()=>!renderer.xr.isPresenting&&!!culture?.nativeInputHeld('mouse'),
    cancel:()=>culture?.cancelNative('mouse')});
  let revisedControls=controlViewpoints, revisedStationRows={}, installedPlan=null, installedWalls=[], roomLayout;
  const originalProps=[];let originalMachines=null,buildChord=false,buildX=false,buildY=false,buildA=false,buildB=false,menuPressed=false,commandMenu,performanceMode='balanced';
  const studyId = firstParams.get('benchmark');
  const studyStart = Object.hasOwn(palaceViews, studyId) ? palaceViews[studyId] :
    EXTERIOR_VIEWS.find(view => view.id === studyId);
  // Resolve the garden's exact walking surface after the terrain loads.
  const gardenStudy = ['fern-bank','glass-garden','cascade-terrace','garden-rill','ravine-garden','root-garden'].includes(studyId);
  const study = !!studyStart || gardenStudy;
  const benchmark = study ? createPalaceBenchmark(root, renderer) : null;
  const cinematicSupported = supportsCinematic(renderer);
  let cinematic, benchReflections;
  function setPerformance(mode) {
    const xr = renderer.xr.isPresenting;
    const fast = mode === 'fast';
    performanceMode = mode === 'cinematic' && !cinematicSupported ? 'balanced' : mode;
    renderer.xr.setFoveation(fast ? 1 : .35);
    if (!xr) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fast ? 1 : 1.6));
    const active = !xr && performanceMode === 'cinematic';
    if (active && !cinematic) cinematic = createPalaceCinematic(renderer, camera, daylight.sun);
    if (!active && cinematic) {cinematic.dispose(); cinematic = null;}
    daylight.setCinematic(active);
    benchReflections?.setEnabled(active && !construction?.active);
  }
  let housingView=null;
  const inspectInstrument=createInstrumentInspection();
  function renderPalace(){
    if(housingView&&!renderer.xr.isPresenting&&canUseRoute()&&
        inspectInstrument(renderer,scene,workingDetail?.get(housingView),stage.clientWidth,stage.clientHeight,camera.zoom))return;
    if (cinematic && !renderer.xr.isPresenting) {
      if (!construction?.active) {
        benchReflections?.update(renderer,camera,solarDaylight(),clouds,lampLevel,settings.lamps==='off'?0:1);
      }
      cinematic.render(scene);
    }
    else renderer.render(scene,camera);
  }
  if (firstParams.get('graphics') === 'cinematic') setPerformance('cinematic');
  else if (startup.deferred) setPerformance('fast');
  const allDeviceDetail={desktop:false,vr:false};
  const detailContext=()=>renderer.xr.isPresenting?'vr':'desktop';
  const hologramButton=root.querySelector('.palace-hologram-open');
  const projectorButton=root.querySelector('.palace-projector-enter');
  const projector=createHologramStation();
  scene.add(projector.root);
  const monitorsButton=root.querySelector('.palace-monitors-enter');
  const avatarButton=root.querySelector('.palace-avatar-enter');
  const avatar=createPalaceAvatar({scene,base,disposeModel,onChange:()=>commandMenu?.refresh()});
  const avatarEye=new THREE.Vector3(), avatarForward=new THREE.Vector3();
  const hologram = createPalaceHologram({
    scene, disposeModel,
    onSelect:item=>{
      projector.caption(item?.label??'');
      root.dispatchEvent(new CustomEvent('palace:fields',{detail:item?.fields?.state}));
      const entry=anatomyEntries.find(e=>e.id===item?.subject);
      root.dispatchEvent(new CustomEvent('palace:anatomy',{detail:entry?anatomySearch(entry):''}));
    },
    getView: () => ({eye:avatarEye, direction:avatarForward}),
    makeRoom() {
      const map = createRoomProjection(roomLayout, installedPlan, avatar);
      equipmentTargets.visitMoved((id, bounds, delta) => map.stationMoved(id, delta));
      return map;
    }
  });
  function projectedLabel(){return hologram.selected?.label??'';}
  function identifyAnatomy(ray,item){
    if(!item?.anatomy || targetMenu.value!=='parts' || research?.visible)return false;
    hologram.select(item.id);
    const model=item.anatomy;
    const index=model.identify(ray);
    model.focus(index===model.active ? -1 : index);
    announce(model.plate.structures[model.active]?.join(' · ') ?? item.label);
    return true;
  }
  function cancelPresentationGrip(){
    hologram.grip.clear();
    research?.panel?.endGrip(null,true);
  }
  listen(window,'blur',cancelPresentationGrip);
  listen(document,'visibilitychange',()=>{if(document.hidden)cancelPresentationGrip();});
  const monitors=createDesktopMonitors({scene,onChange:()=>commandMenu?.refresh()});
  function openPickedMonitor(ray){
    if(referencePanel.isOpen||environmentControls.isOpen)return false;
    const hit=monitors.pick(ray,nav?.blocksWallControl,id=>apps.open(id).catch(()=>announce('Open the app in your browser.')));
    if(hit===true)openCommand('monitors');
    return !!hit;
  }
  let accountRole='visitor';
  const eyePosition = new THREE.Vector3();
  let nav = null, feet = null, ready = false, xrAvailable = false, startingXR = false;
  let firstHeadPose = true, wasTurning = false, nextPlaceHeld = false, nextControlHeld = false, locationIndex = 0;
  const destinations = [];
  const controlStops = [];
  let isVisible = true, lastFrameTime, freeYaw = 0, pitch = 0;
  const heights={standing:1.64,seated:1.16};
  let posture='tracked', heightOffset=0, gripAxes;
  let localOriginEyeY=0;
  if(!study)try {const saved=localStorage.getItem('palace.posture');if(Object.hasOwn(heights,saved))posture=saved;}catch{}
  function effectivePosture(){return chairs.riding?'seated':posture;}
  function fitPosture(){
    nativeDesktopView.interrupt();nativeXR?.cancelAll('XR posture changed.');
    const target=heights[effectivePosture()];
    heightOffset=0;
    if(renderer.xr.isPresenting){
      if(target)heightOffset=target-localHead.y;
      else if(desktopXR)heightOffset=heights.standing-localOriginEyeY;
    }
    if(!renderer.xr.isPresenting)camera.position.y=target??1.62;
    if(feet)rig.position.y=feet.y+heightOffset;
  }
  function choosePosture(value){
    chairs.leave();posture=value;
    try{localStorage.setItem('palace.posture',value);}catch{}
    fitPosture();
  }
  function ride(chair, here=false){
    if(!chair||!feet||construction?.active||equipmentGrab?.twoHanded)return false;
    const spot=here?feet:chair.position;
    if(nav.floorAt(spot.x,spot.z,spot.y,chairRadius)===null)return false;
    equipmentGrab?.cancelAll();
    place(null,{x:spot.x,y:spot.y,z:spot.z});
    chairs.sit(chair);fitPosture();
    chairs.follow(feet,renderer.xr.isPresenting?Math.atan2(-headForward.x,-headForward.z):freeYaw);
    announce('Seated. Use the left stick or grip a nearby surface and push. Click the right stick to brake.');
    return true;
  }
  function pickChair(ray){
    if(chairs.riding||construction?.active||referencePanel.isOpen||environmentControls.isOpen)return false;
    return ride(chairs.pick(ray,nav.blocksWallControl));
  }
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
  let settings, hour, clouds, lampLevel, worldSession, setIronworkFinish;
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
    root, scene, clock: !study, onOpen: () => equipmentGrab?.cancelAll(),
    blocked: (origin, direction, distance) => !ready || nav.blocksWallControl(origin, direction, distance),
    onChange(state, userGesture, key, commit) {
      const first = !settings;
      if (state.finish !== settings?.finish) setIronworkFinish?.(state.finish);
      settings = state;
      targetHour = state.hour ?? PRESET_HOURS[state.time];
      if (!worldEnvironment) {
        worldEnvironment = {time:state.time,weather:state.weather,lamps:state.lamps,clock:state.clock,hour:targetHour,anchor:worldNow()};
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
        lamps.setDaylight(solarDaylight(), clouds);
      }
    }
  });
  function advanceEnvironment(dt) {
    if (worldEnvironment) {
      targetHour = hoursAt(worldEnvironment,worldNow());
      const minute = Math.floor(targetHour*60);
      if (worldEnvironment.clock && minute!==lastClockMinute) {
        lastClockMinute=minute; environmentControls.displayHour(targetHour);commandMenu?.refresh();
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
    lamps.setDaylight(naturalLight, clouds);
    lamps.setLocalReflections(!renderer.xr.isPresenting && performanceMode !== 'fast');
    const benchLevel=settings.lamps==='off'?0:1;
    lamps.setBenchLevel(benchLevel);
    furniture?.setLampLevel(benchLevel);
    lamps.setBenchSources(construction?.active?[]:furniture?.lampSources()??[]);
    lamps.update();
    floorShadows?.flush();
    if (renderer.xr.isPresenting) weatherForward.copy(headForward);
    else camera.getWorldDirection(weatherForward);
    const flash = storm.update(dt, eyePosition, weatherForward, naturalLight);
    daylight.update(hour, clouds, flash);
    ambience.update(eyePosition,naturalLight,clouds);
  }
  const unlockSound = () => { ambience.unlock(); if (settings.sound) storm.unlockAudio(); };
  listen(root, 'pointerdown', unlockSound, {capture:true});
  listen(root, 'keydown', unlockSound, {capture:true});

  function place(label, point, keepChair=false) {
    if (!point || ![point.x,point.y,point.z].every(Number.isFinite)) return;
    nativeXR?.cancelAll('XR location changed.');
    pan=null;
    if(chairs.riding&&!keepChair){chairs.leave();fitPosture();}
    feet = {x:point.x, y:point.y, z:point.z};
    const yaw = Number.isFinite(point.yaw) ? point.yaw : null;
    if (renderer.xr.isPresenting) {
      if (yaw !== null) {
        const headLocal = tempForward.set(0,0,-1).applyQuaternion(headRotation);
        const trackedYaw = Math.atan2(-headLocal.x, -headLocal.z);
        rig.rotation.y = yaw - trackedYaw;
      }
      rig.position.copy(localHead).applyAxisAngle(UP,rig.rotation.y).multiplyScalar(-1);
      rig.position.set(rig.position.x+feet.x,feet.y+heightOffset,rig.position.z+feet.z);
    } else {
      if (yaw !== null) freeYaw=yaw;
      const height=heights[effectivePosture()]??1.62;
      pitch=Number.isFinite(point.aimHeight)?Math.atan2(point.aimHeight-feet.y-height,point.aimRange):point.pitch??0;
      rig.rotation.y=freeYaw;
      rig.position.set(feet.x,feet.y,feet.z);
      camera.position.set(0,height,0);
      camera.rotation.set(pitch,0,0,'YXZ');
    }
    if (label) announce(label);
  }
  // Travel between validated standing points without sweeping through walls.
  // Only the desktop view pans. Headsets retain tracked pitch and local offset.
  function routeStop(stop){
    if(!stop.native)instruments.close();
    equipmentGrab?.cancelAll();
    const from=freeYaw,fromPitch=pitch,origin=feet;
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    place('At '+stop.label,stop);
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(renderer.xr.isPresenting||reduced)return;
    const delta=Math.atan2(Math.sin(from-freeYaw),Math.cos(from-freeYaw));
    // A short clear aisle allows a pan with translation. Obstructed or
    // cross-room jumps cut to the new position before easing the view.
    const distance=Math.hypot(origin.x-stop.x,origin.z-stop.z);
    let glide=origin.y===stop.y&&distance<3.75;
    for(let i=0;glide&&i<distance;i+=.075){
      const u=i/distance;
      glide=nav.floorAt(origin.x+(stop.x-origin.x)*u,origin.z+(stop.z-origin.z)*u,stop.y)===stop.y;
    }
    pan={origin:glide?origin:null,yaw:freeYaw,pitch,dx:clamp(delta,-.65,.65),dy:clamp(fromPitch-pitch,-.25,.25),elapsed:0};
  }
  // Actual loss may precede the queued DOM event. Never run a native
  // operation or publish a rendered witness in that intervening task.
  function palaceGraphicsAvailable(){
    if(closed||graphicsInterrupted)return false;
    if(renderer.getContext().isContextLost()){interruptPalaceGraphics();return false;}
    return true;
  }
  // Observation only; unlike palaceGraphicsAvailable this must not
  // interrupt the application or touch an editor during the raw read.
  function observePalaceGraphics(){
    try{return !closed&&!graphicsInterrupted&&renderer.getContext().isContextLost()===false;}
    catch{return false;}
  }
  function canUseRoute(){
    return ready&&!closed&&palaceGraphicsAvailable()&&(!culture?.nativeWedgeActive||!renderer.xr.isPresenting||renderer.xr.getSession()?.visibilityState==='visible')&&!construction?.active&&!commandMenu?.isOpen&&
      !referencePanel.isOpen&&!environmentControls.isOpen&&!research?.visible&&
      !validation?.visible&&targetMenu.value==='parts';
  }
  // Keep the existing route input gate untouched. Only the current inert
  // fixture may keep its real scene visible through the modal safety branch.
  function referenceQAOuterClear(mode=referenceQA){
    return !!(mode&&ready&&!closed&&!graphicsInterrupted&&!document.hidden&&isVisible&&
      observePalaceGraphics()&&!renderer.xr.isPresenting&&performanceMode==='fast'&&!construction?.active&&
      !commandMenu?.isOpen&&!environmentControls.isOpen&&!research?.visible&&!validation?.visible&&
      !instruments.active&&!housingView&&targetMenu.value==='parts'&&culture?.active&&culture.pilotActive&&
      !culture.mapOpen&&!culture.holding&&furniture?.group&&!pan&&!chairs.riding&&dragId===null&&
      document.pointerLockElement===null&&!heldKeys.size&&!heldTouches.size&&!patch?.isHolding()&&
      !equipmentGrab?.pointerHeld&&!controllers.some(hand=>equipmentGrab?.isHolding(hand.controller))&&
      !hologram.grip.active&&!shiftHand);
  }
  // Explicit software XR evidence only. Not the desktop QA, default
  // Palace, physical headset mapping or generic Inspect renderer/input.
  function virtualXROuterClear(){
    return explicitVirtualReferenceXRQA(new URL(location.href).searchParams)&&ready&&!closed&&!graphicsInterrupted&&!document.hidden&&
      observePalaceGraphics()&&renderer.xr.isPresenting&&renderer.xr.getSession()?.visibilityState==='visible'&&performanceMode==='fast'&&
      !construction?.active&&!commandMenu?.isOpen&&!environmentControls.isOpen&&!research?.visible&&!validation?.visible&&
      !instruments.active&&!housingView&&targetMenu.value==='parts'&&culture?.active&&culture.pilotActive&&
      !culture.mapOpen&&!culture.holding&&(!referencePanel.isOpen||culture.referenceOpen)&&furniture?.group&&!pan&&!chairs.riding&&dragId===null&&
      document.pointerLockElement===null&&!heldKeys.size&&!heldTouches.size&&!patch?.isHolding()&&
      !equipmentGrab?.pointerHeld&&!controllers.some(hand=>equipmentGrab?.isHolding(hand.controller))&&!hologram.grip.active&&!shiftHand;
  }
  const virtualReferenceXR=createPalaceVirtualReferenceXRQA({query:firstParams,T:THREE,scene,renderer,canvas,camera,rig,
    route:()=>culture,bench:()=>furniture.group,panel:referencePanel,lights:()=>lamps,nativeGate:()=>nativeXR,outer:()=>!!virtualXROuterClear(),
    graphics:observePalaceGraphics,resolveSource:source=>controllers.find(item=>item.source===source),
    publish:q=>{root.dataset.wedgeVirtualReferenceXrAudit=JSON.stringify(q);},announce});
  if(virtualReferenceXR){
    // Exact root/stage targets only while explicitly armed; the IWER
    // mirror canvas may be reparented outside the normal stage in VR.
    for(const type of ['pointerdown','pointerup','pointermove','pointercancel','click','dblclick','wheel']){
      listen(root,type,e=>virtualReferenceXR.blockDOM(e,enterButton),{capture:true,passive:false});
      listen(canvas,type,e=>virtualReferenceXR.blockDOM(e,enterButton),{capture:true,passive:false});
    }
  }
  function virtualOuterClear(){
    if(!referenceQAOuterClear(virtualQA))return false;
    const q=new URL(location.href).searchParams;
    return [...q.keys()].length===Object.keys(virtualParams).length&&Object.entries(virtualParams).every(([k,v])=>q.getAll(k).length===1&&q.get(k)===v);
  }
  function virtualPublish(){
    const r=virtualQA;if(!r)return;
    // Evidence-only noninteractive status. No node at all for ordinary URLs
    // or setup before the genuine explicit arm; no layout/canvas change.
    if(r.phase!=='setup'){
      if(!r.badge){
        const badge=document.createElement('div');badge.dataset.wedgeVirtualReferenceBadge='';
        badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');
        Object.assign(badge.style,{position:'absolute',top:'8px',left:'8px',width:'136px',boxSizing:'border-box',padding:'6px',
          zIndex:'25',pointerEvents:'none',background:'#2a2722',color:'#f7ebd5',border:'1px solid #dbc395',font:'700 11px/1.2 system-ui, sans-serif',whiteSpace:'pre-line'});
        stage.append(badge);r.badge=badge;
      }
      const label={armed:'ARMED',active:'ACTIVE',closed:'CLOSED','fresh-down':'FRESH INPUT',complete:'COMPLETE',failed:'RETIRED'}[r.phase];
      const text='QA EVIDENCE\nREAD-ONLY · '+label;
      if(r.badge.textContent!==text)r.badge.textContent=text;
    }
    root.dataset.wedgeVirtualReferenceAudit=JSON.stringify({scope:'explicit desktop virtual nonphysical source reader QA; known scoped blockers only',phase:r.phase,reason:r.reason,
      outerEligible:r.phase==='setup'&&virtualOuterClear()&&!referencePanel.isOpen,view:r.phase==='setup'&&ready?{cameraWorld:camera.matrixWorld.toArray(),cameraProjection:camera.projectionMatrix.toArray(),canvas:[canvas.width,canvas.height]}:null,
      observation:r.observation,draws:r.draws,edges:r.edges,closedPanel:r.closedPanel,privateEpochAvailable:typeof r.epoch==='symbol',sameRendererContext:r.gl!==null&&observePalaceGraphics()&&renderer.getContext()===r.gl,
      inputAuthority:false,operationQualified:false,completeScene:false,clearanceCurrent:false});
  }
  function virtualRetire(reason){
    const r=virtualQA;if(!r||!['armed','active','closed','fresh-down'].includes(r.phase))return;
    culture?.cancelVirtualReferenceDesktopPair();r.view?.cancelCloseEdge();r.view?.retire();
    if(r.phase==='fresh-down')nativeDesktopView.interrupt();
    r.view=null;r.epoch=null;r.pointer=null;r.owner=null;r.observation=null;r.phase='failed';r.reason=reason;announce('Virtual reference QA retired · '+reason);virtualPublish();
  }
  function virtualArm(e){
    const r=virtualQA;if(!r||r.phase!=='setup'||!(e instanceof KeyboardEvent)||!e.isTrusted||e.repeat||e.code!=='KeyR'||!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey||e.target!==canvas||document.activeElement!==canvas)return false;
    e.preventDefault();e.stopImmediatePropagation();
    if(!virtualOuterClear()||referencePanel.isOpen||!canUseRoute())return true;
    const a=culture.nativeWedgeAudit(camera),d=a?.custody;
    if(a?.ready!==true||d?.mode!=='coupon'||d.placement?.mode!=='installed-owner'||d.couponSession?.revision!==1||d.couponSession?.operations?.length!==1||d.program?.memory?.revision!==1||a.pose?.readonly!==false)return true;
    const owner=culture.nativeXRClaim();if(!owner||!culture.observeReferenceParked(owner,false).valid)return true;
    r.owner=owner;r.phase='armed';r.gl=renderer.getContext();r.deadline=performance.now()+90000;
    announce('Virtual reference QA · read-only evidence · select actual nameplate');virtualPublish();return true;
  }
  function virtualVisible(){return !!(virtualQA?.phase==='active'&&performance.now()<=virtualQA.deadline&&virtualOuterClear()&&culture?.referenceOpen&&referencePanel.isOpen);}
  function virtualCanvasEdge(e){
    const r=virtualQA;if(!r||r.phase==='setup')return false;
    // Once armed, never pass a miss, abandoned edge or queued input into
    // the culture/ordinary picker. The only exception is the explicit
    // fresh post-Close actual rocker action, using its private epoch.
    e.preventDefault();e.stopImmediatePropagation();
    if(r.phase==='failed'||r.phase==='complete')return true;
    if(performance.now()>r.deadline||!virtualOuterClear()||renderer.getContext()!==r.gl){virtualRetire('current-outer-gate-unavailable');return true;}
    const phase=e.type;
    if(phase==='pointercancel'||phase==='pointermove'){
      if(phase==='pointercancel'||e.buttons!==0){culture.cancelVirtualReferenceDesktopPair();r.view?.cancelCloseEdge();if(r.phase==='fresh-down')virtualRetire('fresh-input-canceled');}
      return true;
    }
    if(!['pointerdown','pointerup'].includes(phase)||!e.isTrusted||!e.isPrimary||e.button!==0||e.target!==canvas){
      culture.cancelVirtualReferenceDesktopPair();r.view?.cancelCloseEdge();if(r.phase==='fresh-down')virtualRetire('invalid-fresh-edge');return true;
    }
    if(r.phase==='armed'){
      const hit=culture.virtualReferenceDesktopEdge(r.owner,furniture.group,camera,e,phase,referencePanel,false,undefined,lamps);
      r.edges.push({phase,kind:'nameplate',accepted:!!hit,face:hit?.faceIndex??null,point:hit?.pointWorldM??null});
      if(hit?.presentation){r.view=hit.presentation;r.phase='active';r.deadline=performance.now()+90000;announce('Virtual reference QA · read-only · clearance unknown');}
    }else if(r.phase==='active'){
      const receipt=r.view.closeEdge(e,phase);r.edges.push({phase,kind:'close',accepted:!!receipt});
      if(receipt?.epoch){r.closedPanel=r.view.state();r.view=null;r.observation=null;r.phase='closed';r.epoch=receipt.epoch;r.deadline=performance.now()+90000;announce('Virtual reference QA · closed · deliberate fresh rocker input only');}
      else if(!referencePanel.isOpen)virtualRetire('virtual-pane-retired');
    }else if(r.phase==='closed'&&phase==='pointerdown'){
      // Real fresh action through the ordinary native pointer dispatcher,
      // after exact current source hit, never generic or queued fallback.
      const sampled=sampleReferenceDesktopPointer({T:THREE,canvas,camera,event:e,phase});if(!sampled)return true;
      const ray=desktopPatchRay(e);if(!canUseRoute()||!culture.virtualReferenceFreshPower(r.owner,ray,r.epoch)||!nativeDesktopView.validate())return true;
      if(!culture.pointer('down',e,ray,r.epoch)){virtualRetire('fresh-rocker-refused');return true;}
      nativeDesktopView.begin();r.pointer=sampled;r.phase='fresh-down';r.edges.push({phase,kind:'fresh-rocker',accepted:true});
    }else if(r.phase==='fresh-down'&&phase==='pointerup'){
      const sampled=sampleReferenceDesktopPointer({T:THREE,canvas,camera,event:e,phase});
      if(!sameReferenceDesktopPair(r.pointer,sampled)||!nativeDesktopView.validate()){virtualRetire('fresh-release-refused');return true;}
      const handled=culture.pointer('up',e,desktopPatchRay(e),r.epoch);nativeDesktopView.validate();
      r.edges.push({phase,kind:'fresh-rocker',accepted:true,dispatcherHandled:handled===true});r.phase='complete';r.pointer=null;r.epoch=null;r.owner=null;announce('Virtual reference QA · complete');
    }
    virtualPublish();return true;
  }
  function referenceQAPublish(){
    if(!referenceQA)return null;
    const r=referenceQA;
    const result={scope:'isolated inert installed 08-02 reference presentation QA; no input, XR, coverage or operation authority',
      phase:r.phase,outerEligible:r.phase==='awaiting'&&referenceQAOuterClear()&&!referencePanel.isOpen,
      observation:r.observation,draws:r.draws.slice(),closedPanel:r.closedPanel,closedSource:r.closedSource,reason:r.reason,
      view:r.phase==='awaiting'&&ready?{cameraWorld:camera.matrixWorld.toArray(),cameraProjection:camera.projectionMatrix.toArray(),
        canvas:[canvas.width,canvas.height]}:null,
      sameRendererContext:r.gl!==null&&observePalaceGraphics()&&renderer.getContext()===r.gl,
      profile:performanceMode,sourceReadOnly:true,inputAuthority:false,operationQualified:false};
    root.dataset.wedgeReferenceAudit=JSON.stringify(result);return Object.freeze(result);
  }
  function referenceQAOpen(){
    if(!referenceQA||referenceQA.phase!=='awaiting')return false;
    const r=referenceQA;r.phase='opening';
    if(!referenceQAOuterClear()||referencePanel.isOpen){r.phase='failed';r.reason='outer-parked-source-unavailable';referenceQAPublish();return false;}
    r.gl=renderer.getContext();
    // Actual full furniture group, never a detached per-table reconstruction.
    const fixture=culture.beginReferencePresentationFixture(furniture.group,false,referencePanel);
    if(!fixture){r.phase='failed';r.reason='actual-source-admission-refused';referenceQAPublish();return false;}
    r.fixture=fixture;r.phase='active';r.deadline=performance.now()+90000;referenceQAPublish();return true;
  }
  function referenceQAEnd(reason=null){
    const r=referenceQA,f=r?.fixture;if(!f)return false;
    r.fixture=null;
    const exactClose=f.close();
    r.closedPanel=f.panelState();r.closedSource=f.sourceState();
    r.phase=!reason&&exactClose?'closed':'failed';r.reason=reason??(exactClose?null:'original-modal-close-unavailable');
    referenceQAPublish();return exactClose&&!reason;
  }
  function referenceQAVisibility(){
    return !!(referenceQA?.fixture&&performance.now()<=referenceQA.deadline&&referenceQAOuterClear()&&culture?.referenceOpen&&referencePanel.isOpen);
  }
  async function startRoute(id='culture',step=0){
    if(!ready||construction?.active||closed)return;
    if(targetMenu.value!=='parts')selectMode('parts');
    referencePanel.close();research?.close();validation?.close();commandMenu?.close();
    if(!culture){
      if(cultureLoad)return;
      cultureLoad=import('./culture/room.js');
      try{
        const {createCultureRoom}=await cultureLoad;
        if(closed||!ready||construction?.active)return;
        culture=createCultureRoom({scene,ambience,plan:installedPlan,nav,layout:roomLayout,stage,canvas,disposeModel,announce,
          native:instruments.probe,nativeWedge:instruments.nativeWedge,cover:instruments.cover,go:routeStop,
          presentHousing(id,on){
            if(on){
              const point=instruments.approach(id,nav,targets.blocksInstrument);
              if(!point)return false;
              workingDetail?.replace(id,false);
              routeStop({...point,label:id+' · Installed instrument'});
              housingView=id;
            }else{
              housingView=null;
              workingDetail?.replace(id,true);
            }
            return true;
          },
          returnToStation(id){
            const index=destinations.findIndex(p=>p.instrument===id);
            if(index>=0)jumpTo(index);
          },
          pointerRay(){consoleRay.setFromCamera(consolePointer,camera);return consoleRay;},
          view:()=>({feet,eye:avatarEye,direction:avatarForward,xr:renderer.xr.isPresenting,yaw:freeYaw}),
          onRoute(id,index){
            if(closed)return;
            if(camera.zoom!==1){camera.zoom=1;camera.updateProjectionMatrix();}
            cultureButton.textContent=id?'Leave route':'Neural culture';
            const u=new URL(location.href);
            if(id){u.searchParams.set('route',id);u.searchParams.set('stop',String(index+1));}
            else{
              u.searchParams.delete('route');u.searchParams.delete('stop');
              if(pan){rig.position.x=feet.x;rig.position.z=feet.z;pan=null;}
            }
            if(startup.fastBond&&id!=='bond'&&u.searchParams.get('graphics')==='fast')u.searchParams.delete('graphics');
            history.replaceState(history.state,'',u);
            root.dispatchEvent(new CustomEvent('palace:route'));
            if(startup.restoreOnRoute(id)) void startup.restore();
          }});
        equipmentTargets.visitMoved((id,bounds,delta)=>culture.moveStation(id,delta));
      }catch(error){
        console.warn('Culture room',error);announce('Could not start the route. Select Neural culture to retry.');return;
      }finally{cultureLoad=null;}
    }
    const started = culture.start(id,step);
    if(!renderer.xr.isPresenting){canvas.focus({preventScroll:true});stage.scrollIntoView({block:'center'});}
    return started;
  }
  listen(reliabilityButton,'click',()=>startRoute('durability'));
  listen(imagingButton,'click',()=>startRoute('micro'));
  listen(interfaceButton,'click',()=>startRoute('record'));
  listen(assemblyButton,'click',()=>startRoute('package'));
  listen(foundryButton,'click',()=>startRoute('lift'));
  listen(pilotButton,'click',()=>startRoute('pilot'));
  listen(cultureButton,'click',()=>culture?.active?culture.end():startRoute());
  function jumpTo(index, face) {
    culture?.end();
    let point = destinations[index];
    if (!point) return;
    if(point.part)instruments.close();
    if(point.instrument==='08-02'){
      culture?.useNativeWedge();
      const url=new URL(location.href);url.searchParams.delete('wedge');history.replaceState(history.state,'',url);
      void startRoute('bond',3);
      return true;
    }
    if(point.instrument) {
      const stop=instruments.approach(point.instrument,nav,targets.blocksInstrument);
      if(!stop){announce('No clear approach to '+point.label+' in the current layout.');return;}
      point={...point,...stop};
      if(targetMenu.value!=='parts'||construction?.active)selectMode('parts');
    }
    equipmentGrab?.cancelAll();
    if (nav.floorAt(point.x, point.z, point.y) === null) {
      placeMenu.value = String(locationIndex);
      announce('Equipment is blocking this location. Choose another or reset equipment.');
      return;
    }
    locationIndex=index;
    placeMenu.value=String(index);
    place(point.id===projectorView.id?'At the hologram station. Select the brass floor plate to change models.':'At ' + point.label + '.', face?{...point,yaw:Math.atan2(point.x-face.x, point.z-face.z)}:point);
    if(point.instrument)instruments.open({stationId:point.instrument,label:point.label,recall:true});
    return true;
  }
  function visitProjector(face=hologram.root?.position) {
    if (!ready || construction?.active) return;
    const index=destinations.findIndex(p=>p.id===projectorView.id);
    if(index>=0)jumpTo(index,face);
    if(!renderer.xr.isPresenting){
      canvas.focus({preventScroll:true});
      stage.scrollIntoView({block:'center'});
    }
  }
  function useProjector(ray) {
    if(!ready || construction?.active || referencePanel.isOpen || environmentControls.isOpen ||
        !projector.pick(ray,nav.blocksWallControl))return false;
    openCommand('holograms');
    return true;
  }
  listen(projectorButton,'click',()=>{
    commandMenu?.close();referencePanel.close();environmentControls.endXR();
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    resetInput();
    if(hologram.subject)hologram.dock();else hologram.show('room');
    visitProjector();
  });
  function openResearch(setup,entry){
    if(construction?.active){announce('Finish construction before opening the workbench.');return;}
    commandMenu?.close();referencePanel.close();environmentControls.endXR();
    equipmentGrab?.cancelAll();resetInput();hologram.grip.clear();preview.visible=false;
    for(const hand of controllers){hand.aiming=false;hand.line.visible=false;}
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    validation?.close();
    return launchResearch({
      readyAt:id=>ready&&!construction?.active&&targetMenu.value==='parts'&&instruments.readyAt(id),
      visitBench(id,specimen){
        const index=destinations.findIndex(p=>p.instrument===id);
        if(index<0||!jumpTo(index))return 'No clear approach to '+id+'. Check the station layout.';
        if(instruments.active!==id)return 'The instrument is unavailable. Your specimen is still in the tray.';
        // The canvas is inert until the caller closes the desktop dialog.
        if(!renderer.xr.isPresenting)queueMicrotask(()=>{
          if(closed||research?.visible||renderer.xr.isPresenting)return;
          canvas.focus({preventScroll:true});stage.scrollIntoView({block:'center'});
        });
        announce('At '+id+' with '+specimen.name+'. Select Review on the operator panel to check the drawing.');
      },
      sendScope(result){
        if(!result){scopePreview.clearSnapshot();return;}
        if(!ready||construction?.active)return 'The instrument is unavailable while the room is loading or being edited.';
        const stop=instruments.approach('09-05',nav,targets.blocksInstrument);
        if(!stop)return 'No clear approach to scope 09-05. Check the station layout.';
        if(!scopePreview.showSnapshot(result))return 'Both scope inputs must be free. Your BNC cables were left in place.';
        if(targetMenu.value!=='parts')selectMode('parts');
        const index=destinations.findIndex(p=>p.instrument==='09-05');
        if(index>=0){locationIndex=index;placeMenu.value=String(index);}
        instruments.close();equipmentGrab?.cancelAll();resetInput();referencePanel.close();
        place('09-05 · MODEL · 1 ms snapshot · '+result.target.id+' gold / '+
          (result.setup.drive?result.rival.id+' rose':'all fibers at rest')+
          '. Reopen the workbench to clear. Patching either input also clears the display.',stop);
        if(!renderer.xr.isPresenting){canvas.focus({preventScroll:true});stage.scrollIntoView({block:'center'});}
      },
      scene,hologram,visitProjector,canProject:()=>ready&&!construction?.active,
      viewer:()=>{
        if(!renderer.xr.isPresenting)return null;
        camera.updateWorldMatrix(true,false);
        renderer.xr.updateCamera(camera);
        return camera;
      }
    },setup,entry);
  }
  listen(researchButton,'click',()=>openResearch());
  function openValidation(){
    if(construction?.active)return;
    commandMenu?.close();research?.close();referencePanel.close();environmentControls.endXR();
    equipmentGrab?.cancelAll();resetInput();hologram.grip.clear();preview.visible=false;
    for(const hand of controllers){hand.aiming=false;hand.line.visible=false;}
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    return launchValidation({
      scene,
      viewer(){
        if(!renderer.xr.isPresenting)return null;
        camera.updateWorldMatrix(true,false);
        renderer.xr.updateCamera(camera);
        return camera;
      },
      project(live,id,traced=false){
        if(!ready||construction?.active)return false;
        hologram.addLive((traced?'traced-':'validation-')+id,(traced?'Traced axon · ':'Human neuron · ')+id,live,()=>{});
        visitProjector(hologram.focusLive(live));
        announce('Human cortical cell '+id+(traced?' · traced axon with three probe markers.':' · reconstructed dendrites and synthetic axon.'));
        return true;
      }
    });
  }
  listen(validationButton,'click',openValidation);
  listen(placeMenu,'change',() => {referencePanel.close();jumpTo(Number(placeMenu.value));});

  function move(side, forward, dt) {
    if (housingView&&!renderer.xr.isPresenting)return;
    if (commandMenu?.isOpen || referencePanel.isOpen || !feet || (!chairs.riding && !side && !forward)) return;
    if(side||forward){nativeDesktopView.interrupt();nativeXR?.cancelAll('XR locomotion changed.');}
    if(pan){rig.position.x=feet.x;rig.position.z=feet.z;pan=null;}
    const len = Math.hypot(side,forward);
    if (len>1) { side/=len; forward/=len; }
    const yaw = renderer.xr.isPresenting ? Math.atan2(-headForward.x,-headForward.z) : freeYaw;
    const speed = renderer.xr.isPresenting ? 1.65 : 2.1;
    const dx = side*Math.cos(yaw)-forward*Math.sin(yaw);
    const dz = -side*Math.sin(yaw)-forward*Math.cos(yaw);
    const next=chairs.riding
      ? chairs.tick(dt,dx,dz,rig.rotation.y,nav,feet)
      : nav.move(feet,dx*speed*dt,dz*speed*dt);
    if (!next) return;
    rig.position.x+=next.x-feet.x; rig.position.z+=next.z-feet.z;
    feet=next;
  }
  function turnAtHead(angle) {
    nativeXR?.cancelAll('XR snap turn changed.');
    trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y);
    rig.position.x+=trackedHead.x; rig.position.z+=trackedHead.z;
    rig.rotation.y+=angle;
    trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y);
    rig.position.x-=trackedHead.x; rig.position.z-=trackedHead.z;
  }
  function look(dx,dy) {
    if (housingView || renderer.xr.isPresenting || commandMenu?.isOpen || referencePanel.isOpen) return;
    if(dx||dy)nativeDesktopView.interrupt();
    if(pan){rig.position.x=feet.x;rig.position.z=feet.z;pan=null;}
    freeYaw-=dx*.003; pitch=clamp(pitch-dy*.003,-1.4,1.4);
    rig.rotation.y=freeYaw; camera.rotation.x=pitch;
  }
  const consoleRay = new THREE.Raycaster();
  const consolePointer = new THREE.Vector2();
  let patch, patchPanel, patchHand;
  function desktopPatchRay(event) {
    const bounds=canvas.getBoundingClientRect();
    if(document.pointerLockElement===canvas)consolePointer.set(0,0);
    else consolePointer.set(2*(event.clientX-bounds.left)/bounds.width-1,1-2*(event.clientY-bounds.top)/bounds.height);
    camera.updateWorldMatrix(true,false);
    consoleRay.setFromCamera(consolePointer,camera);
    consoleRay.far=4.25;
    return consoleRay;
  }
  const hologramPointer=bindHologramPointer({
    canvas,camera,hologram,listen,onTap:(ray,item)=>identifyAnatomy(ray,item)||research?.target(ray,item),
    beginShift:(ray,item)=>research?.beginShift(ray,item),
    rayFor(event){const ray=desktopPatchRay(event);ray.far=12;return ray;},
    enabled:()=>ready && (!virtualQA||virtualQA.phase==='setup') && !renderer.xr.isPresenting && !construction?.active && !commandMenu?.isOpen &&
      !environmentControls.isOpen && !referencePanel.isOpen &&
      !patch?.isHolding() && !equipmentGrab?.pointerHeld && dragId===null,
    blocked:(origin,direction,distance)=>nav.blocksWallControl(origin,direction,distance)
  });
  let clickedConsole = false;
  listen(canvas, 'pointerdown', event => {
    clickedConsole = false;
    if(virtualCanvasEdge(event)){clickedConsole=true;return;}
    if(referenceQA?.fixture){clickedConsole=true;event.preventDefault();event.stopImmediatePropagation();return;}
    if (!ready || renderer.xr.isPresenting || event.button !== 0 || !event.isPrimary) return;
    if(culture?.active&&canUseRoute()&&!nativeDesktopView.validate()){
      clickedConsole=true;event.preventDefault();event.stopImmediatePropagation();return;
    }
    const bounds = canvas.getBoundingClientRect();
    if (document.pointerLockElement === canvas) consolePointer.set(0,0);
    else consolePointer.set(2*(event.clientX-bounds.left)/bounds.width-1, 1-2*(event.clientY-bounds.top)/bounds.height);
    camera.updateWorldMatrix(true,false);
    consoleRay.setFromCamera(consolePointer,camera);
    referenceRay.ray.copy(consoleRay.ray);
    referenceRay.far=18;
    if(commandMenu?.isOpen){event.preventDefault();event.stopImmediatePropagation();return;}
    if(construction?.active){if(construction.click(referenceRay)){event.preventDefault();event.stopImmediatePropagation();}return;}
    if(culture?.active&&canUseRoute()&&culture.pointer('down',event,referenceRay)){
      clickedConsole=true;canvas.focus({preventScroll:true});
      nativeDesktopView.begin();
      if(culture.holding)canvas.setPointerCapture(event.pointerId);
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    if(useProjector(referenceRay) || openPickedMonitor(referenceRay)){clickedConsole=true;event.preventDefault();event.stopImmediatePropagation();return;}
    let handled=pickChair(referenceRay);
    if(!handled)handled=referencePanel.select(referenceRay);
    if(!handled)handled=environmentControls.selectWallRay(consoleRay.ray);
    if(!handled && targetMenu.value==='patch' && !environmentControls.isOpen) {
      handled=patch?.pick(desktopPatchRay(event),{allowDrop:true,eye:eyePosition});
    }
    if(!handled && targetMenu.value==='inspect' && !environmentControls.isOpen) {
      referenceRay.far=18;
      handled=openReference(referenceRay,camera);
    }
    if(!handled)return;
    clickedConsole = true;
    canvas.focus({preventScroll:true});
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture:true});
  for(const [event,type] of [['pointermove','move'],['pointerup','up'],['pointercancel','cancel']]){
    listen(canvas,event,e=>{
      if(virtualCanvasEdge(e))return;
      if(!culture?.active||!e.isPrimary||renderer.xr.isPresenting||!canUseRoute())return;
      // Cancel before reprojecting a captured native input or accepting a
      // release. A changed view must not deepen Manual Z or turn a knob.
      if(!nativeDesktopView.validate()){e.preventDefault();e.stopImmediatePropagation();return;}
      if(culture.pointer(type,e,desktopPatchRay(e))){
        nativeDesktopView.validate();
        e.preventDefault();e.stopImmediatePropagation();
      }
    },{capture:true});
  }
  listen(canvas,'keydown',e=>{
    if(!culture?.active||!canUseRoute()||e.metaKey||e.ctrlKey||e.altKey)return;
    const action={BracketRight:'next',BracketLeft:'back',KeyM:'map',Escape:'cancel'}[e.code];
    if(action){if(!e.repeat)culture.command(action);}
    else if(!['KeyQ','KeyE'].includes(e.code)||!culture.rotate(e.code==='KeyQ'?-.18:.18))return;
    e.preventDefault();e.stopImmediatePropagation();
  },{capture:true});
  // Zoom around the operator's focus without moving the headset or a held part.
  listen(canvas,'wheel',e=>{
    if(virtualQA&&virtualQA.phase!=='setup'){e.preventDefault();e.stopImmediatePropagation();return;}
    if(!culture?.pilotActive||culture.mapOpen||renderer.xr.isPresenting||!canUseRoute())return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.deltaY)nativeDesktopView.interrupt();
    camera.zoom=clamp(camera.zoom*Math.exp(-e.deltaY*.001),.85,2.8);camera.updateProjectionMatrix();
  },{capture:true,passive:false});
  listen(window,'blur',()=>{
    if(!renderer.xr.isPresenting) culture?.pauseProbe();
    culture?.cancel();if(culture?.active)culture.save();
  });
  listen(document,'visibilitychange',()=>{
    if(document.hidden){culture?.cancelNative();if(!renderer.xr.isPresenting)culture?.pauseProbe();}
  });
  listen(window,'pagehide',()=>{if(virtualReferenceXR?.blocks())virtualReferenceXR.retire('page hidden');culture?.cancelReset?.();culture?.pauseProbe();if(culture?.active)culture.save();});
  let dragId=null, lastX=0, lastY=0;
  listen(canvas,'pointerdown',e => {
    if (!ready || e.button!==0 || dragId!==null) return;
    canvas.focus({preventScroll:true}); dragId=e.pointerId; lastX=e.clientX; lastY=e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas,'pointermove',e => {
    if(targetMenu.value==='patch' && patch?.isHolding()){
      patch.aim(desktopPatchRay(e),eyePosition,performance.now());return;
    }
    if (document.pointerLockElement===canvas) { look(e.movementX,e.movementY); return; }
    if (e.pointerId!==dragId) return;
    look(e.clientX-lastX,e.clientY-lastY); lastX=e.clientX; lastY=e.clientY;
  });
  listen(canvas,'lostpointercapture',()=>{nativeDesktopView.interrupt();dragId=null;});
  listen(canvas,'dblclick',() => {
    if (ready && !clickedConsole && !referencePanel.isOpen && targetMenu.value!=='inspect' && !renderer.xr.isPresenting && canvas.requestPointerLock) {
      try { canvas.requestPointerLock()?.catch?.(()=>{}); } catch {}
    }
  });
  listen(window,'keydown', e=>{if(virtualReferenceXR?.blockDOM(e,enterButton))return;if(virtualArm(e))return;if(virtualQA&&['armed','active','closed','fresh-down'].includes(virtualQA.phase)){if(e.code==='Escape'&&e.isTrusted)virtualRetire('explicit-cancel');e.preventDefault();e.stopImmediatePropagation();return;}if(referenceQA?.fixture){e.preventDefault();e.stopImmediatePropagation();return;}if(e.code==='Escape' && referencePanel.isOpen){e.preventDefault();referencePanel.close();}}, {capture:true});
  listen(canvas,'keydown',e => {
    if(referencePanel.key(e.code)){e.preventDefault();return;}
    if(!referencePanel.isOpen && ready && keyMoves.has(e.code)){e.preventDefault();heldKeys.add(e.code);}
  });
  listen(window,'keyup',e=>heldKeys.delete(e.code));
  function resetInput(event){
    if(virtualReferenceXR?.blocks())virtualReferenceXR.retire('ordinary external input interruption');
    if(virtualQA&&['armed','active','closed','fresh-down'].includes(virtualQA.phase))virtualRetire('ordinary-external-input-interruption');
    if(renderer.xr.isPresenting)nativeXR?.cancelAll('XR input reset.');
    // A released contact's same desktop owner may move focus into the
    // visible route controls to align pad two. Actual held inputs, unrelated
    // focus, route/overlay ineligibility, and window/visibility loss cancel.
    const setupHandoff=!renderer.xr.isPresenting&&culture?.nativeWedgeActive&&canUseRoute()&&
      instruments.nativeWedge?.preserveSetupFocus(event,canvas,stage);
    if(!setupHandoff)culture?.cancelNative();
    nativeDesktopView.clear();
    hologramPointer.cancel();chairs.stop();heldKeys.clear();heldTouches.clear();dragId=null;
  }
  listen(canvas,'blur',resetInput);listen(window,'blur',resetInput);listen(document,'visibilitychange',resetInput);
  // Chained keyboard/button focus must remain inside the native setup or
  // return to its physical canvas. Leaving the panel for unrelated DOM is
  // not a valid same-owner handoff, even if this window remains focused.
  listen(stage,'focusout',event=>{
    if(!culture?.nativeWedgeActive||!instruments.nativeWedge?.setupFocusSource(event.target,stage))return;
    if(renderer.xr.isPresenting||!canUseRoute()||
       !instruments.nativeWedge.preserveSetupFocus(event,canvas,stage))culture.cancelNative();
  },{capture:true});
  // The supported Close button removes its own DOM. Return focus before
  // that removal rather than treating the deliberate return as lost input.
  listen(stage,'click',event=>{
    const close=event.target?.closest?.('.palace-workflow-panel button[aria-label="Close instrument controls"]');
    if(close&&stage.contains(close)&&culture?.nativeWedgeActive&&canUseRoute()&&!renderer.xr.isPresenting)
      canvas.focus({preventScroll:true});
  },{capture:true});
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
    if(w&&h){
      nativeDesktopView.interrupt();
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    }
  });
  resize.observe(stage);
  const syncWeatherActivity = () => {const active=!document.hidden && (isVisible || renderer.xr.isPresenting);storm.setActive(active);ambience.setActive(active);};
  listen(document, 'visibilitychange', syncWeatherActivity);
  const observer = new IntersectionObserver(entries=>{isVisible=entries[0].isIntersecting;syncWeatherActivity();});
  observer.observe(stage);
  const controllers = [0,1].map(i=>{
    const controller=renderer.xr.getController(i);controller.userData.nativeWedgeManaged=true;
    const positions=new Float32Array([0,0,0,0,0,-1]);
    const line=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3)),
      new THREE.LineBasicMaterial({color:0x90eac0,transparent:true,opacity:.82,depthWrite:false}));
    line.visible=false;controller.add(line);rig.add(controller);
    const grip=renderer.xr.getControllerGrip(i);
    rig.add(grip);
    const handSpace=renderer.xr.getHand(i);
    rig.add(handSpace);
    const hand={controller,grip,handSpace,line,aiming:false,handedness:null,source:null};
    hand.gestures=createHandGestures(hand,()=>openCommand());
    controller.addEventListener('connected',e=>{hand.source=e.data;hand.handedness=e.data.handedness;});
    controller.addEventListener('disconnected',()=>{
      nativeXR?.remove(hand.source);hand.gestures.reset();hand.source=null;hand.handedness=null;
    });
    return hand;
  });
  const equipmentTargets = createEquipmentTargets({
    occluded: (origin, direction, distance, id) => nav?.blocksGrab(origin, direction, distance, id) ?? false,
    onStationTransform(id, bounds, delta, phase) {
      nav?.setStationPose(id, bounds, delta, phase);
      culture?.moveStation(id,delta,phase);
      hologram.stationMoved(id, delta);
      floorShadows?.update(id, bounds, delta, phase === 'physics' ? 'update' : phase);
      daylight.invalidateShadows();
    },
    onPartTransform: daylight.invalidateShadows,
    onCommit: () => worldSession?.edited(),
    constrainRelease: (id, bounds, delta) => nav?.constrainStationPlacement(id, bounds, delta, feet),
  });
  const instruments=createRoomInstruments({scene,container:stage,targets:equipmentTargets,announce,getDetail:()=>workingDetail,nativeWedge:true,
    blocksInstrument:(ray,id)=>targets.blocksInstrument(ray,id),
    visitStation:visit=>{
      if(visit.metric){culture?.useNativeWedge();const url=new URL(location.href);url.searchParams.delete('wedge');history.replaceState(history.state,'',url);}
      void startRoute(visit.key,visit.stop-1);
    },
    getSpecimenAction(id){
      if(id==='10-01')return {label:'Neuron validation',open:()=>{
        if(instruments.readyAt(id)&&!construction?.active)openValidation();
      }};
      const active=research?.specimen;
      return {label:active?'Review · '+active.id.slice(-6):'Review specimen',open:()=>{
        if(instruments.readyAt(id)&&!construction?.active)openResearch(null,id);
      }};
    },
    onRunningChange(id,running){
      const option=placeMenu.querySelector('option[data-bench="'+id+'"]');
      if(option)option.textContent=destinations[Number(option.value)].label+(running?' · Running':'');
      commandMenu?.refresh();
    },
    blocked:(origin,direction,distance)=>nav?.blocksGrab(origin,direction,distance)??false});
  let patchStorage,scopePreview;
  try {patchStorage=window.localStorage;} catch {}
  patch=createBncPatchRuntime({parent:scene,targets:equipmentTargets,announce,persist:patchStorage,detailed:true,
    onChange:()=>{scopePreview?.patchChanged();patchPanel?.refresh();},occluded:(origin,direction,distance)=>nav?.blocksGrab(origin,direction,distance)??false});
  scopePreview=createBncScopePreview({parent:scene,targets:equipmentTargets,state:patch.state});
  patchPanel=createBncPatchPanel({host:stage,state:patch.state,ports:patch.ports,
    coverage:BNC_AUDIT_COUNTS,isPortRendered:patch.isPortRendered,
    onChange:()=>patch.commit(),onClose:()=>canvas.focus({preventScroll:true})});
  listen(patchButton,'click',()=>{
    if (!ready||construction?.active||renderer.xr.isPresenting)return;
    selectMode('patch');patchPanel.show();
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
      accountRole=role;sessionStatus.textContent=message;commandMenu?.refresh();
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
  listen(window,'pageshow',event=>resumeNativeAfterPageShow(event,graphicsInterrupted,()=>instruments.resumeNative()));
  listen(window,'pagehide',instruments.checkpoint);
  listen(document,'visibilitychange',()=>{if(document.hidden)instruments.checkpoint();});
  // Keep comparison runs isolated from the shared layout and its clock.
  const openingWorld = study ? Promise.resolve() : worldSession.start();
  if (study) {
    sessionStatus.textContent = 'Local graphics benchmark · Shared changes are disabled';
    signIn.hidden = true;
    listen(document,'visibilitychange',benchmark.reset);
  }
  function openCommand(page='home'){
    if(!ready||!commandMenu)return;
    research?.close();validation?.close();shiftHand=shiftContact=null;
    if(commandMenu.isOpen){commandMenu.close();return;}
    hologram.grip.clear();
    referencePanel.close();environmentControls.endXR();equipmentGrab?.cancelAll();resetInput();
    if(construction?.placing)construction.cancel();construction?.hidePanel();preview.visible=false;
    for(const item of controllers){item.aiming=false;item.line.visible=false;}
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    const weatherUI=stage.querySelector('.palace-environment');if(weatherUI)weatherUI.open=false;
    const worldHead=localHead.clone().applyAxisAngle(UP,rig.rotation.y).add(rig.position);
    const worldOrientation=new THREE.Quaternion().setFromAxisAngle(UP,rig.rotation.y).multiply(headRotation);
    commandMenu.show({camera,position:worldHead,quaternion:worldOrientation,isXR:renderer.xr.isPresenting,page});commandButton.textContent='Close Laboratory Menu';
  }
  function selectMode(mode){
    if(mode==='construction'){if(!construction.active)toggleConstruction();construction.hidePanel();return;}
    if(construction?.active)construction.exit();
    targetMenu.value=mode;targetMenu.dispatchEvent(new Event('change'));
  }
  commandMenu=createPalaceCommandMenu({scene,host:root,
    getState:()=>({fields:hologram.selected?.fields?.state,anatomy:hologram.selected?.anatomy,construction:!!construction?.active,mode:targetMenu.value,performance:performanceMode,cinematicSupported,allDeviceDetail:allDeviceDetail[detailContext()],posture:effectivePosture(),riding:chairs.riding,ambience:ambience.level,environment:{...settings,hour:targetHour},owner:accountRole==='owner',account:sessionStatus.textContent,
      hologram:hologram.subject, hologramLabel:projectedLabel(), objects:hologram.list(), selectedObject:hologram.selected?.id, deviceView:hologram.selected?.appearance?hologram.selected.blue:null, avatar:avatar.state(), monitors:monitors.state(), locations:destinations.map((p,index)=>({index,label:p.label,control:!!p.part,instrument:!!p.instrument,running:instruments.isRunning(p.instrument),current:index===locationIndex,available:!!nav&&(p.instrument||nav.floorAt(p.x,p.z,p.y)!==null)}))}),
    getConstruction:()=>construction?.menuModel(),
    onClose:()=>{hologram.cancelLoad();commandButton.textContent='Laboratory Menu';for(const item of controllers){item.aiming=false;item.line.visible=false;}},
    dispatch(key){
      if(key.startsWith('fields:')){
        const item=hologram.selected;
        if(!item?.fields)return {tab:'holograms'};
        item.fields.update(key.slice(7));item.label=item.fields.label;
        projector.caption(item.label);announce(item.label);
        root.dispatchEvent(new CustomEvent('palace:fields',{detail:item.fields.state}));
        return {note:item.label};
      }
      if(key.startsWith('structure:')){
        const model=hologram.selected?.anatomy;
        if(!model)return {tab:'holograms'};
        const part=key.slice(10);
        model.focus(part==='isolate'?model.active:part==='all'?-1:Number(part),part==='isolate');
        announce(model.plate.structures[model.active]?.join(' · ') ?? projectedLabel());
        return {close:true};
      }
      if(key.startsWith('object:')){
        return hologram.select(Number(key.slice(7)))?{tab:'hologram-controls'}:{note:'This projection has been removed.'};
      }
      if(key.startsWith('appearance:')){hologram.setBlue(key==='appearance:blue');return {};}
      if(key.startsWith('adjust:')){
        hologram.adjust(key.slice(7));return {note:projectedLabel()+' · '+hologram.root.scale.x.toFixed(2)+' m across its longest dimension'};
      }
      if(key.startsWith('hologram:')){
        const id=key.slice(9);
        if(id==='hide'){hologram.hide();return {close:true};}
        if(construction?.active)return {note:'Exit construction to show holograms.'};
        const returnToModel=()=>{
          commandMenu.close();
          if(!renderer.xr.isPresenting){canvas.focus({preventScroll:true});stage.scrollIntoView({block:'center'});}
        };
        if(id==='recall'){hologram.recall();returnToModel();return {close:true};}
        if(id==='dock'){hologram.dock();returnToModel();visitProjector();return {close:true};}
        const revision=commandMenu.revision;
        const wanted=()=>commandMenu.isOpen && commandMenu.revision===revision;
        const entry=id===fieldEntry.id?fieldEntry:anatomyEntries.find(e=>e.id===id) ?? commandMenu.getEntry(id);
        const promise=hologram.show(id,wanted,entry).then(shown=>{
          if(shown && wanted()){returnToModel();visitProjector();announce('Added '+projectedLabel()+' to the atrium.');}
          return hologram.message;
        });
        return {promise,note:'Opening hologram…'};
      }
      if(key.startsWith('app:'))return {promise:apps.open(key.slice(4)),note:'Opening in your browser.'};
      if(key.startsWith('ambience:')){ambience.setLevel(key.slice(9));return {};}
      if(key.startsWith('posture:')){
        const value=key.slice(8);
        if(value==='chair')return ride(chairs.nearest(feet),true)?{close:true}:{note:'Move to a clear patch of floor to bring a chair here.'};
        if(value==='leave'){chairs.leave();fitPosture();}
        else choosePosture(value);
        return {close:true};
      }
      if(key.startsWith('avatar:')){
        const action=key.slice(7);
        if(action==='inspect'){avatar.togglePreview();return {close:true};}
        if(action==='fit'){avatar.calibrate();return {note:'Avatar fitted to your current eye height.'};}
        avatar.select(action);return {note:action==='none'?'Avatar hidden.':AVATARS[action]+' avatar selected.'};
      }
      if(key.startsWith('monitor:')){
        const inVR=renderer.xr.isPresenting;
        const eye=inVR?localHead.clone().applyAxisAngle(UP,rig.rotation.y).add(rig.position):camera.getWorldPosition(new THREE.Vector3());
        const direction=inVR?headForward:camera.getWorldDirection(new THREE.Vector3());
        return monitors.act(key.slice(8),eye,direction,inVR);
      }
      if(key.startsWith('mode:')){
        const mode=key.slice(5);selectMode(mode);
        return {tab:mode==='construction'?'build':'modes',close:mode==='patch'};
      }
      if(['lift','etch','package','bond','bench','record','stage','print','flow','service','gallery','micro','optics','volume','archive','durability','materials','register','sensory'].includes(key)){void startRoute(key);return {close:true};}
      if(key==='pilot'){void startRoute('pilot');return {close:true};}
      if(key==='validation'){openValidation();return {close:true};}
      if(key==='research'){openResearch();return {close:true};}
      if(key.startsWith('location:')||key==='entrance'){const i=key==='entrance'?destinations.findIndex(p=>p.id===nav.spawn.id):Number(key.slice(9));if(i<0&&nav.spawn){place(null,nav.spawn);return {close:true};}const p=destinations[i];if(!p||(!p.instrument&&nav.floorAt(p.x,p.z,p.y)===null))return {note:'Location is blocked by the current layout.'};jumpTo(i);return {close:true};}
      if(key.startsWith('build:')){
        if(!construction.active)toggleConstruction();construction.hidePanel();
        const action=key.slice(6);if(action==='empty'||action==='saved'){construction.menuAction('main');const result=construction.menuAction(action);return {tab:'build',note:result.message};}return {tab:'build'};
      }
      if(key.startsWith('construct:')){const result=construction.menuAction(key.slice(10));construction.hidePanel();return {tab:result.active?'build':'modes',close:result.placing,note:result.message};}
      if(key.startsWith('env:')){const [,field,raw]=key.split(':');const value=raw==='true'?true:raw==='false'?false:raw;environmentControls.change(field,value);return {};}
      if(key.startsWith('hour:')){const current=targetHour??settings.hour??PRESET_HOURS[settings.time]??12;environmentControls.change('hour',((current+Number(key.slice(5)))%24+24)%24);return {};}
      if(key==='detail:all'||key==='detail:nearby'){
        allDeviceDetail[detailContext()]=key==='detail:all';
        return {note:targetMenu.value==='parts'&&!construction?.active?'':'Applies in Operate mode.'};
      }
      if(key.startsWith('performance:')){
        setPerformance(key.slice(12));
        if(performanceMode!=='fast'){
          if(startup.fastBond){
            const u=new URL(location.href);
            if(u.searchParams.get('graphics')==='fast'){u.searchParams.delete('graphics');history.replaceState(history.state,'',u);}
          }
          void startup.restore({retry:true});
        }
        const notes = {fast:'Fast mode enabled with stronger foveation.', balanced:'Balanced performance restored.',
          cinematic:'Cinematic lighting enabled on desktop.'};
        return {note:notes[performanceMode]};
      }
      if(key==='draft:save')return {note:construction?.active&&construction.save()?'Construction draft saved on this headset.':'No active draft saved.'};
      if(key==='world:save'){if(accountRole!=='owner')return {note:'Sign in as owner in the browser to save the shared simulation.'};worldSession.edited();return {note:'Owner changes queued for the existing five-minute checkpoint.'};}
      if(key==='world:reset'){resetEquipment.click();return {note:'Original equipment reset.'};}
      if(key==='session:exit'){commandMenu.close();renderer.xr.getSession()?.end()?.catch(()=>announce('Use the headset menu to exit VR.'));return {close:true};}
      return {};
    }});
  listen(commandButton,'click',()=>openCommand());
  listen(hologramButton,'click',()=>{commandMenu.close();openCommand('holograms');});
  listen(avatarButton,'click',()=>{commandMenu?.close();openCommand('avatar');});
  listen(monitorsButton,'click',()=>{commandMenu?.close();openCommand('monitors');});
  function toggleConstruction(){
    if(!ready||!construction)return;
    research?.close();validation?.close();
    if(construction.active){construction.exit();return;}
    referencePanel.close();environmentControls.endXR();
    equipmentGrab?.cancelAll();resetInput();preview.visible=false;
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    const weatherUI=stage.querySelector('.palace-environment');if(weatherUI)weatherUI.open=false;
    construction.enter(renderer.xr.isPresenting?renderer.xr.getCamera():camera,renderer.xr.isPresenting);
    if(renderer.xr.isPresenting){construction.hidePanel();if(!commandMenu?.isOpen)openCommand('build');}
  }
  listen(buildButton,'click',toggleConstruction);
  for(const {controller,grip,handSpace} of controllers){
    const releaseGrip=(cancel=false)=>{
      for(const space of [grip,handSpace.joints.wrist]){
        if(space){research?.panel?.endGrip(space,cancel);hologram.grip.release(space);chairs.release(space);}
      }
    };
    const squeeze=e=>{
      if(virtualReferenceXR?.blocks()){virtualReferenceXR.retire('non-reference XR squeeze');return;}
      if(e.data?.hand && !e.optical)return;
      if(commandMenu?.isOpen)return;
      if(construction?.active){construction.gripStart(controller);return;}
      if(!ready || !renderer.xr.isPresenting || !controller.visible ||
         e.data?.targetRayMode!=='tracked-pointer' || equipmentGrab?.isHolding(controller))return;
      controller.getWorldPosition(referenceRay.ray.origin);
      controller.getWorldQuaternion(rayQuat);
      referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
      referenceRay.far=4;
      if(shiftHand || validation?.visible || research?.panel?.holding)return;
      if(culture?.active&&canUseRoute()&&culture.grip(controller,referenceRay))return;
      if(research?.panel?.visible && !hologram.grip.active && !patch.isHolding() &&
         !controllers.some(h=>equipmentGrab?.isHolding(h.controller)) &&
         research.panel.startGrip(referenceRay.ray,e.optical?handSpace.joints.wrist:grip))return;
      if(!environmentControls.isOpen && !referencePanel.isOpen && !patch.isHolding() &&
          !controllers.some(h => chairs.pushing(h.grip) || chairs.pushing(h.handSpace.joints.wrist) || equipmentGrab?.isHolding(h.controller)) &&
          hologram.grip.start(e.optical ? handSpace.joints.wrist : grip, referenceRay, nav.blocksWallControl)) {
        for(const item of controllers){item.aiming=false;item.line.visible=false;}
        preview.visible=false;
        return;
      }
      if(research?.visible||validation?.visible)return;
      if(chairs.riding&&!environmentControls.isOpen&&!referencePanel.isOpen
        &&!controllers.some(h=>equipmentGrab?.isHolding(h.controller))&&chairs.grip(e.optical ? handSpace.joints.wrist : grip,nav))return;
    };
    controller.addEventListener('squeezestart',squeeze);
    controller.addEventListener('squeezeend',e=>{
      if(virtualReferenceXR?.blocks())return;
      if(e.data?.hand && !e.optical)return;
      culture?.drop(controller,!!e.lost);
      releaseGrip(!!e.lost);
      if(e.lost && construction?.placing)construction.cancel();
      else construction?.gripEnd(controller);
    });
    controller.addEventListener('disconnected',()=>{culture?.drop(controller,true);releaseGrip(true);if(construction?.placing)construction.cancel();});
    abort.signal.addEventListener('abort',()=>controller.removeEventListener('squeezestart',squeeze),{once:true});
  }
  equipmentGrab = createEquipmentGrab({
    canvas, camera, scene, renderer, controllers, targets, instruments, announce, tooltip:stage.querySelector('.palace-part-tooltip'),
    handBlocked: controller => {
      const hand=controllers.find(h=>h.controller===controller);
      return culture?.blocks(controller) || chairs.pushing(hand?.grip) || chairs.pushing(hand?.handSpace.joints.wrist) ||
        hologram.grip.holds(hand?.grip) || hologram.grip.holds(hand?.handSpace.joints.wrist);
    },
    instrumentOnly: () => !!culture?.pilotActive,
    wholeStation: () => targetMenu.value === 'station',
    patchMode: () => targetMenu.value==='patch', patchHover: ray=>patch.hover(ray),
    enabled: () => !virtualReferenceXR?.blocks() && ready && !closed && (!culture?.pilotActive || culture.nativeControls) && !shiftHand && !research?.visible && !validation?.visible && !commandMenu?.isOpen && !construction?.active && !environmentControls.isOpen && !referencePanel.isOpen && targetMenu.value!=='inspect',
  });
  const controlHelp = root.querySelector('.palace-controls');
  const operateHelp = controlHelp.innerHTML;
  listen(targetMenu, 'change', () => {
    culture?.end();
    instruments.close();
    referencePanel.close();
    equipmentGrab.cancelAll();
    const inPatch=targetMenu.value==='patch';
    patch.setEnabled(inPatch);
    if(!inPatch){patchPanel.hide();patchHand=null;}
    controlHelp.innerHTML = targetMenu.value === 'station'
      ? '<span>Drag an instrument to move it. Lift up to 45 lb easily, up to 90 lb slowly, and push heavier equipment along its support. Scroll to change reach, Q or E to turn, Escape to cancel.</span><span>Drag an instrument to move it.</span> In VR, aim both controllers at one instrument and hold both side grips. Move your hands together to carry it, or sweep one around the other to turn it. The left stick nudges horizontally. The right stick turns and raises or lowers it. Release either grip to continue one-handed. B or Y restores the last instrument you moved. Use the control center beside the south door for lighting and weather, or click the left thumbstick.'
      : targetMenu.value === 'inspect'
        ? 'Click or tap an instrument to read its panel inside the lab. Use the Photos and Documentation tabs. On a keyboard, use the arrow keys and Enter. Close the panel or press Escape to return to the room.'
        : inPatch
          ? 'Point at a BNC jack to see its label. Select it to seat the first plug. Aim the free end at another BNC jack and select again. Select an existing plug to unpatch it. In VR, use the trigger. The browser patch panel lists documented ports and offers a virtual test signal.'
        : operateHelp;
  });
  listen(resetEquipment, 'click', () => {
    instruments.close();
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
  function moveContact(finish=false){
    if(!shiftHand)return;
    const hand=shiftHand.controller;
    if(!hand.visible||construction?.active||!renderer.xr.isPresenting){
      shiftHand=shiftContact=null;return;
    }
    hand.getWorldPosition(referenceRay.ray.origin);
    hand.getWorldQuaternion(rayQuat);
    referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
    shiftContact(referenceRay,finish);
    if(finish)shiftHand=shiftContact=null;
  }
  for (const item of controllers) {
    item.controller.addEventListener('selectstart', e=>{
      if(e.data!==item.source)return;
      item.aiming=false;
      if(virtualReferenceXR?.consume(e.data,'selectstart')||nativeXR?.consume(e.data,'selectstart')){item.line.visible=false;preview.visible=false;return;}
      if(e.data?.hand && (!item.handSpace.visible || !item.handSpace.joints.wrist?.visible ||
        !item.controller.visible || item.gestures.active))return;
      unlockSound();
      if(commandMenu?.isOpen){commandMenu.select(item.controller);return;}
      if(construction?.active){construction.click(construction.setRay(item.controller));return;}
      if (shiftHand || hologram.grip.active || research?.panel?.holding || equipmentGrab.isHolding(item.controller)) return;
      if (renderer.xr.isPresenting && item.controller.visible && e.data?.targetRayMode==='tracked-pointer') {
        item.controller.getWorldPosition(referenceRay.ray.origin);
        item.controller.getWorldQuaternion(rayQuat);
        referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
        referenceRay.far=4;
        if(validation?.panel?.select(referenceRay.ray))return;
        if(research?.panel?.select(referenceRay.ray))return;
        if(ready&&!referencePanel.isOpen&&!environmentControls.isOpen){
          const hit=hologram.pick(referenceRay,null,nav.blocksWallControl);
          if(identifyAnatomy(referenceRay,hit?.item))return;
          const shift=research?.beginShift(referenceRay,hit?.item);
          if(shift){shiftHand=item;shiftContact=shift;return;}
          if(research?.target(referenceRay,hit?.item))return;
        }
        if(research?.visible||validation?.visible)return;
        if(culture?.active&&canUseRoute()&&culture.select(item.controller,referenceRay))return;
        if(useProjector(referenceRay) || openPickedMonitor(referenceRay))return;
        if(pickChair(referenceRay))return;
        if(referencePanel.select(referenceRay))return;
        if(environmentControls.selectXR(item.controller))return;
        if(ready && targetMenu.value==='patch' && !environmentControls.isOpen &&
            patch.pick(referenceRay,{allowDrop:true,eye:eyePosition})){
          patchHand=patch.isHolding()?item.controller:null;
          return;
        }
        if(equipmentGrab.activate(referenceRay,controllers.indexOf(item)))return;
        if(ready && !environmentControls.isOpen && openReference(referenceRay,renderer.xr.getCamera())){
          for(const hand of controllers){hand.aiming=false;hand.line.visible=false;}
          preview.visible=false;
          return;
        }
        item.aiming=!environmentControls.isOpen;
        return;
      }
      item.aiming=!research?.visible && !validation?.visible && !referencePanel.isOpen && !environmentControls.selectXR(item.controller);
    });
    item.controller.addEventListener('disconnected',()=>{if(shiftHand===item)shiftHand=shiftContact=null;item.aiming=false;item.line.visible=false;});
    item.controller.addEventListener('selectend',e=>{
      if(e.data!==item.source)return;
      // The raw XR event adapter already validated source+frame and
      // performed success/cancellation. Three slot events cannot commit it.
      if(virtualReferenceXR?.consume(e.data,'selectend')||nativeXR?.consume(e.data,'selectend')){item.aiming=false;item.line.visible=false;preview.visible=false;return;}
      if(shiftHand===item){moveContact(true);return;}
      if(e.data?.hand && (!item.handSpace.visible || !item.handSpace.joints.wrist?.visible || !item.controller.visible)){
        item.aiming=false;item.line.visible=false;return;
      }
      if(validation?.visible||research?.visible||commandMenu?.isOpen||construction?.active||hologram.grip.active)return;
      if (equipmentGrab.isHolding(item.controller)) {item.aiming=false;item.line.visible=false;preview.visible=false;return;}
      if (!item.aiming || referencePanel.isOpen || !renderer.xr.isPresenting) return;
      const hit=landing(item);item.aiming=false;item.line.visible=false;preview.visible=false;
      if(hit){ const p=nav.teleport(feet,hit.target.x,hit.target.z,hit.target.y); if(p)place(null,p); }
    });
  }
  function updateAim(){
    preview.visible=false;
    for(const item of controllers){
      item.line.visible=item.aiming && item.controller.visible;
      if(!item.line.visible) {
        const gripSpace=item.source?.hand ? item.handSpace.joints.wrist : item.grip;
        if(hologram.subject && gripSpace?.visible && item.controller.visible && !equipmentGrab.isHolding(item.controller)){
          item.controller.getWorldPosition(referenceRay.ray.origin);
          item.controller.getWorldQuaternion(rayQuat);
          referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
          referenceRay.far=4;
          const d=hologram.grip.distanceTo(referenceRay,gripSpace);
          if(d>0 && Number.isFinite(d) && !nav.blocksWallControl(referenceRay.ray.origin,referenceRay.ray.direction,d)){
            item.line.visible=true;item.line.scale.z=d;item.line.material.color.setHex(0xffcb7b);
          }
        }
        continue;
      }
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
      localOriginEyeY=position.y;
      firstHeadPose=false;fitPosture();
      place(null,{...feet,yaw:freeYaw},true);
    } else {
      trackedHead.copy(localHead).applyAxisAngle(UP,rig.rotation.y).add(rig.position);
      const dx=trackedHead.x-feet.x,dz=trackedHead.z-feet.z;
      if(dx || dz) {
        const next=nav.move(feet,dx,dz,chairs.riding?chairRadius:undefined);
        if(next){if(Math.abs(next.x-trackedHead.x)>1e-7||Math.abs(next.z-trackedHead.z)>1e-7)nativeXR?.cancelAll('XR tracking-space position corrected.');rig.position.x+=next.x-trackedHead.x;rig.position.z+=next.z-trackedHead.z;feet=next;}
      }
    }
    headForward.set(0,0,-1).applyQuaternion(headRotation).applyAxisAngle(UP,rig.rotation.y);
    // X + Y opens construction from normal VR; X reopens tools, Y undoes, A rotates, B cancels.
    const left=Array.from(frame.session.inputSources).find(s=>s.handedness==='left')?.gamepad;
    const right=Array.from(frame.session.inputSources).find(s=>s.handedness==='right')?.gamepad;
    if(virtualReferenceXR?.blocks()){
      // Keep genuine ordinary tracked head orientation above. No queued
      // movement/menu/route/hand/physical gesture is reinterpreted below.
      const unrelated=[left,right].some(p=>p&&(Array.from(p.buttons).some((b,i)=>i!==0&&b?.pressed)||Array.from(p.axes).some(a=>typeof a==='number'&&a!==0)));
      if(unrelated)virtualReferenceXR.retire('non-reference XR button or locomotion');
      for(const item of controllers){item.aiming=false;item.line.visible=false;}preview.visible=false;return;
    }
    const x=!!left?.buttons[4]?.pressed,y=!!left?.buttons[5]?.pressed,a=!!right?.buttons[4]?.pressed,b=!!right?.buttons[5]?.pressed,chord=x&&y;
    gripAxes=manipulationAxes(left,right,Math.atan2(-headForward.x,-headForward.z),dt);
    if(chairs.riding&&right?.buttons[3]?.pressed)chairs.stop();
    const menuDown=!!left?.buttons[3]?.pressed;
    if(menuDown&&!menuPressed)openCommand();
    menuPressed=menuDown;
    if(commandMenu?.isOpen){
      commandMenu.frame(controllers);preview.visible=false;
      buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;nextPlaceHeld=a;nextControlHeld=x;return;
    }
    if(menuDown){buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;return;}
    if(chord&&!buildChord){toggleConstruction();}
    if(construction?.active){
      if(x&&!buildX&&!chord)openCommand('build');
      if(commandMenu?.isOpen){commandMenu.frame(controllers);buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;return;}
      if(y&&!buildY&&!chord)construction.undo();
      if(a&&!buildA)construction.rotate();
      if(b&&!buildB)construction.cancel();
      if(construction.twoHanded){
        construction.frame(controllers,gripAxes);preview.visible=false;
        buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;return;
      }
      const axes=left?.axes??[],n=axes.length>=4?2:0,ra=right?.axes??[],rn=ra.length>=4?2:0;
      const turn=ra[rn]||0;
      if(Math.abs(turn)>.72&&!wasTurning){turnAtHead(-Math.sign(turn)*Math.PI/6);wasTurning=true;}else if(Math.abs(turn)<.32)wasTurning=false;
      move(smoothAxis(axes[n]||0),-smoothAxis(axes[n+1]||0),dt);
      construction.frame(controllers);preview.visible=false;
      buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;return;
    }
    buildChord=chord;buildX=x;buildY=y;buildA=a;buildB=b;
    if(chord)return;
    if(shiftHand){moveContact();preview.visible=false;return;}
    if(reopenResearchXR){reopenResearchXR=false;openResearch();}
    if(reopenValidationXR){reopenValidationXR=false;openValidation();}
    if(research?.panel?.visible||validation?.panel?.visible){
      const panel=validation?.panel?.visible?validation.panel:research.panel;
      camera.updateWorldMatrix(true,false);renderer.xr.updateCamera(camera);
      panel.tick(camera);
      let hovered=false;
      for(const item of controllers){
        item.aiming=false;item.line.visible=item.controller.visible&&!panel.holding;
        if(!item.line.visible)continue;
        item.controller.getWorldPosition(referenceRay.ray.origin);
        item.controller.getWorldQuaternion(rayQuat);
        referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
        item.line.scale.z=1.2;item.line.material.color.setHex(0xd9bb82);
        if(!hovered)hovered=panel.hover(referenceRay.ray);
      }
      if(!hovered)panel.hover(null);
      nextControlHeld=x;nextPlaceHeld=a;preview.visible=false;
      return;
    }
    if(referencePanel.isOpen){
      for(const item of controllers){item.aiming=false;item.line.visible=false;}
      preview.visible=false;
      return;
    }
    if (environmentControls.updateXR(frame, camera, controllers, pose.transform, false)) {
      for (const item of controllers) { item.aiming=false; item.line.visible=false; }
      preview.visible=false;
      return;
    }
    if(hologram.grip.active || equipmentGrab.twoHanded){preview.visible=false;return;}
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
    const both=next&&nextControl,planDown=!!right?.buttons[3]?.pressed;
    if(both&&!routeChord){
      if(culture?.active)culture.command('cycle');else startRoute();
    }else if(culture?.active&&canUseRoute()){
      if(planDown&&!planPressed)culture.command('map');
      if(!both&&!routeChord){
        if(next&&!nextPlaceHeld)culture.command('next');
        if(nextControl&&!nextControlHeld)culture.command('back');
      }
    }else if (nextControl && !nextControlHeld && controlStops.length) {
      const current = controlStops.indexOf(locationIndex);
      jumpTo(controlStops[(current + 1) % controlStops.length]);
    } else if (next && !nextPlaceHeld && nav.landmarks.length) {
      jumpTo(locationIndex<nav.landmarks.length ? (locationIndex+1)%nav.landmarks.length : 0);
    }
    planPressed=planDown;routeChord=both;
    nextControlHeld=nextControl; nextPlaceHeld=next;
    move(side,forward,dt);
    updateAim();
  }

  let sessionRequested = null;
  function syncButtons() {
    enterButton.disabled=!ready || !xrAvailable || startingXR;
    enterButton.textContent=renderer.xr.isPresenting?'Exit VR': 'Enter VR';
    reliabilityButton.disabled=imagingButton.disabled=interfaceButton.disabled=assemblyButton.disabled=foundryButton.disabled=pilotButton.disabled=cultureButton.disabled=placeMenu.disabled=!ready||!!construction?.active;
    hologramButton.disabled=!ready || !!construction?.active || renderer.xr.isPresenting;
    validationButton.disabled=!!construction?.active;researchButton.disabled=!!construction?.active;research?.refresh();
    projectorButton.disabled=resetEquipment.disabled=!ready||!!construction?.active;
    buildButton.disabled=!ready||!construction;commandButton.disabled=monitorsButton.disabled=avatarButton.disabled=!ready;
    patchButton.disabled=!ready||!!construction?.active||renderer.xr.isPresenting;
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
    let step='requesting the VR session';
    try{
      document.exitPointerLock?.();
      // Windows PC VR can start with the default local reference space. On the
      // headset, use floor tracking and keep hand tracking available.
      const session=await navigator.xr.requestSession('immersive-vr',desktopXR?{
        optionalFeatures:['layers']
      }:{
        requiredFeatures:['local-floor'], optionalFeatures:['bounded-floor','layers','hand-tracking']
      });
      sessionRequested=session;
      if(closed){await session.end();return;}
      nativeXR?.close();
      const liveXRRoute=()=>canUseRoute()&&renderer.xr.isPresenting&&renderer.xr.getSession()===session&&session.visibilityState==='visible'&&
        !shiftHand&&!hologram.grip.active&&!research?.panel?.holding;
      function livePlacementSource(controller,admitted){
        const source=admitted?.source;
        if(!admitted||admitted.session!==session||admitted.startFrame?.session!==session||admitted.selectFrame?.session!==session||
          admitted.reference!==renderer.xr.getReferenceSpace()||!liveXRRoute()||!source||source.targetRayMode!=='tracked-pointer'||
          !Array.from(session.inputSources).includes(source)||typeof admitted.current!=='function')return false;
        const item=controllers.find(candidate=>candidate.controller===controller);
        if(!(item&&item.source===source&&controller.visible&&(!source.hand||
          item.handSpace?.visible&&item.handSpace.joints?.wrist?.visible&&item.handSpace.joints?.['index-finger-tip']?.visible&&item.handSpace.joints?.['thumb-tip']?.visible)))return false;
        // Same original raw frame/ray and source, not the current slot as a
        // new authority, checked again immediately before mutation.
        return admitted.current()&&liveXRRoute()&&admitted.reference===renderer.xr.getReferenceSpace()&&item.source===source&&controller.visible&&Array.from(session.inputSources).includes(source);
      }
      const inputGate=nativeXR=createNativeWedgeXRInput({T:THREE,session,currentSession:()=>renderer.xr.getSession(),
        referenceSpace:()=>renderer.xr.getReferenceSpace(),rig,resolveSource:source=>controllers.find(item=>item.source===source),
        eligible:()=>!!(culture?.nativeXREligible()||culture?.nativeXRPlacementClaim())&&liveXRRoute(),
        graphics:palaceGraphicsAvailable,claim:()=>culture?.nativeXRClaim()??culture?.nativeXRPlacementClaim()??null,probe:(controller,ray)=>culture?.nativeXRTarget(controller,ray),
        press:(owner,controller,ray,admitted)=>culture?.nativeXRPress(owner,controller,ray,admitted,
          original=>livePlacementSource(controller,original)),
        move:(owner,ray)=>culture?.nativeXRMove(owner,ray),release:(owner,lost)=>culture?.nativeXRRelease(owner,lost),
        cancel:(owner)=>culture?.nativeXRCancel(owner),occupied:owner=>!!culture?.nativeXROccupied(owner),
        prompt:()=>!!culture?.nativeXRPrompt()});
      // Register before WebXRManager.setSession installs its slot events.
      // Raw event frames/source identity are the physical authority.
      for(const kind of ['selectstart','select','selectend'])listen(session,kind,e=>{if(!virtualReferenceXR?.event(e))inputGate.event(kind,e);});
      listen(session,'visibilitychange',()=>{
        if(session.visibilityState!=='visible'){virtualReferenceXR?.retire('XR session visibility lost');inputGate.cancelAll('XR session visibility lost.');if(nativeXR===inputGate){culture?.cancelNative();culture?.pauseProbe();}}
      });
      listen(session,'inputsourceschange',event=>{
        for(const source of event.removed??[]){virtualReferenceXR?.remove(source);inputGate.remove(source);}
      });
      step='starting the VR renderer';
      await renderer.xr.setSession(session);
    }catch(error){
      console.error(`Crystal Palace failed while ${step}.`,error);
      if(sessionRequested && !renderer.xr.isPresenting){nativeXR?.close();nativeXR=null;await sessionRequested.end().catch(()=>{});}
      announce(`Could not enter VR while ${step}${error?.name ? ` (${error.name})` : ''}. You can still walk on screen.`);
    }finally{startingXR=false;syncButtons();}
  });
  renderer.xr.addEventListener('sessionstart',()=>{
    const referenceSpace=renderer.xr.getReferenceSpace(),inputGate=nativeXR;
    if(referenceSpace)listen(referenceSpace,'reset',()=>{virtualReferenceXR?.retire('XR reference space reset');inputGate?.cancelAll('XR reference space reset.');if(nativeXR===inputGate)culture?.cancelNative();});
    culture?.cancel();pan=null;
    setPerformance(performanceMode);
    allDeviceDetail.vr=false;
    hologramPointer.cancel();
    patchPanel.hide();
    avatar.sessionChange();
    reopenResearchXR=!!research?.visible;research?.close();
    reopenValidationXR=!!validation?.visible;validation?.close();
    referencePanel.close();
    syncWeatherActivity();
    commandMenu?.close();menuPressed=false;resetInput();firstHeadPose=true;wasTurning=false;nextPlaceHeld=false;nextControlHeld=false;
    camera.position.set(0,0,0);camera.rotation.set(0,0,0,'YXZ');syncButtons();
    if(construction?.active)construction.hidePanel();
    announce('VR session active. Pinch thumb and ring finger or click the left thumbstick to open the Laboratory Menu.');
  });
  renderer.xr.addEventListener('sessionend',()=>{
    virtualReferenceXR?.retire('actual XR session ended');nativeXR?.close();nativeXR=null;
    if(closed)return;
    culture?.pauseProbe();
    culture?.cancel();
    hologram.grip.clear();
    for(const item of controllers)item.gestures.reset();
    avatar.sessionChange();
    commandMenu?.close();menuPressed=false;construction?.sessionEnd();
    shiftHand=shiftContact=null;reopenResearchXR=false;research?.close();
    reopenValidationXR=false;validation?.close();
    referencePanel.close();
    environmentControls.endXR();
    syncWeatherActivity();
    sessionRequested=null;
    setPerformance(performanceMode);
    chairs.stop();heightOffset=0;
    const yaw=Math.atan2(-headForward.x,-headForward.z);
    if(feet)place(null,{...feet,yaw:Number.isFinite(yaw)?yaw:freeYaw},true);
    firstHeadPose=true;preview.visible=false;
    for(const item of controllers){item.aiming=false;item.line.visible=false;}
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();
    syncButtons();announce('VR session ended. Continue exploring on screen.');
  });

  renderer.setAnimationLoop((time,frame)=>{
    // Avoid drawing the lobby and requesting nearby detail meshes for a
    // position the operator never visits while the probe station imports.
    if(closed||graphicsInterrupted||!palaceGraphicsAvailable()||(openingProbe&&!renderer.xr.isPresenting)){virtualReferenceXR?.retire('actual XR scene unavailable');nativeXR?.cancelAll('XR scene unavailable.');return;}
    const elapsed=lastFrameTime==null?0:clamp((time-lastFrameTime)/1000,0,.5);
    const dt=Math.min(elapsed,.05);
    lastFrameTime=time;
    if(renderer.xr.isPresenting){
      for(const item of controllers){
        if(item.source?.hand && (!item.handSpace.visible || !item.handSpace.joints.wrist?.visible)){
          item.aiming=false;item.line.visible=false;
        }
        if(!virtualReferenceXR?.blocks())item.gestures.update();
      }
      xrMovement(frame,dt);
      if(!virtualReferenceXR?.blocks())nativeXR?.update(frame);
    }
    else {
      if(!isVisible || document.hidden)return;
      if(pan){
        pan.elapsed+=elapsed;
        const u=Math.min(1,pan.elapsed/(pan.origin ? .36 : .24));
        const t=1-u*u*(3-2*u);
        if(pan.origin){
          rig.position.x=feet.x+(pan.origin.x-feet.x)*t;
          rig.position.z=feet.z+(pan.origin.z-feet.z)*t;
        }
        freeYaw=pan.yaw+t*pan.dx;pitch=pan.pitch+t*pan.dy;
        rig.rotation.y=freeYaw;camera.rotation.x=pitch;
        if(!t)pan=null;
      }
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
      // Feet resolve to the physical tread immediately. Ease the eye and both
      // hands through the rise together, including on the final step at rest.
      rig.position.y=THREE.MathUtils.damp(rig.position.y,feet.y+heightOffset,18,dt);
      const yaw=renderer.xr.isPresenting?Math.atan2(-headForward.x,-headForward.z):freeYaw;
      chairs.follow(feet,yaw);
      eyePosition.set(feet.x, rig.position.y + (renderer.xr.isPresenting ? localHead.y : camera.position.y), feet.z);
      camera.updateWorldMatrix(true, false);
      if (renderer.xr.isPresenting) renderer.xr.updateCamera(camera);
      if(renderer.xr.isPresenting){
        avatarEye.copy(localHead).applyAxisAngle(UP,rig.rotation.y).add(rig.position);
        avatarForward.copy(headForward);
      }else{
        camera.getWorldPosition(avatarEye);camera.getWorldDirection(avatarForward);
      }
      if(renderer.xr.isPresenting&&patchHand?.visible&&patch.isHolding()){
        patchHand.getWorldPosition(referenceRay.ray.origin);
        patchHand.getWorldQuaternion(rayQuat);
        referenceRay.ray.direction.set(0,0,-1).applyQuaternion(rayQuat);
        referenceRay.far=4;
        patch.aim(referenceRay,eyePosition,time);
      }
      avatar.update(avatarEye,avatarForward,feet.y,controllers,dt,renderer.xr.isPresenting,effectivePosture());
      if(!construction?.active)research?.tick(time/1000);
      hologram.update(avatarEye, avatarForward, feet.y);
      projector.update(hologram.projecting,hologram.selected);
      if (updateAtriumDoors?.(eyePosition, dt)) daylight.invalidateShadows();
      const viewCamera = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
      updateArchitecture?.(eyePosition, viewCamera);
      updatePlants?.(viewCamera);
      const operating=!construction?.active && targetMenu.value==='parts';
      workingDetail?.update(time,eyePosition,operating,renderer.xr.isPresenting||performanceMode==='fast',allDeviceDetail[detailContext()]);
      if(workingDetail&&commandMenu?.isOpen&&commandMenu.page==='graphics'){
        commandMenu.detailCount(workingDetail.visibleCount,workingDetail.total);
      }
      equipmentLOD?.setEnabled(!operating&&!construction?.active&&performanceMode!=='fast');
      if(!construction?.active){equipmentLOD?.update(feet);furniture?.updateLights();}
      advanceEnvironment(elapsed);
    }
    if(construction?.active&&instruments.active)instruments.close();
    if(ready)instruments.update(time,eyePosition,!construction?.active && targetMenu.value==='parts');
    // Opt-in QA observations only. When render telemetry is due, the
    // native witness must come from the very scene frame being rendered.
    let wedgeFrameAudit=null,wedgeXRFrameAudit=null;
    if (ready && !construction?.active) {
      physics.setPlayerPosition(feet);
      physics.update(elapsed);
      patch.update(time,eyePosition);
      equipmentGrab.update(time,gripAxes);
      scopePreview.update(time,eyePosition);
      if(culture?.active){
        if(culture.mapOpen&&camera.zoom!==1&&!renderer.xr.isPresenting){camera.zoom=1;camera.updateProjectionMatrix();}
        if(renderer.xr.isPresenting&&culture.nativeWedgeActive){
          const activeSession=renderer.xr.getSession();
          const sources=Array.from(activeSession?.inputSources??[]);
          for(const item of controllers){
            const source=item.source;
            if(!activeSession||activeSession.visibilityState!=='visible'||!source||!sources.includes(source)||
               !item.controller.visible||source.hand&&(!item.handSpace.visible||
                 !item.handSpace.joints.wrist?.visible||!item.handSpace.joints['index-finger-tip']?.visible))
              culture.cancelNative(item.controller);
          }
        }
        // This frame's actual camera/viewport may have changed after input
        // acquisition (including walking, posture easing, resize or zoom).
        // Cancel before tracking the old screen ray or progressive contact.
        if(!renderer.xr.isPresenting)nativeDesktopView.validate();
        const visibleReferenceQA=referenceQAVisibility();
        const visibleVirtualQA=virtualVisible();
        if(virtualQA&&['armed','active','closed','fresh-down'].includes(virtualQA.phase)&&(!virtualOuterClear()||performance.now()>virtualQA.deadline||virtualQA.phase==='active'&&!visibleVirtualQA))virtualRetire('actual-route-or-pane-unavailable');
        culture.update(elapsed,visibleReferenceQA||visibleVirtualQA&&virtualQA?.phase==='active'||virtualReferenceXR?.visible()||canUseRoute(),controllers);
        if(virtualQA?.phase==='active'){
          virtualQA.observation=virtualQA.view.observe();
          if(!culture.referenceOpen||!referencePanel.isOpen||(!virtualQA.observation.valid&&virtualQA.observation.reason!=='virtual-content-pending'))virtualRetire('actual-modal-or-source-retired');
        }
        if(virtualQA)virtualPublish();
        if(referenceQA?.fixture){
          if(!visibleReferenceQA||!culture.referenceOpen){referenceQAEnd(performance.now()>referenceQA.deadline?'bounded-presentation-window-expired':'actual-route-or-presentation-unavailable');}
          else{
            const observed=referenceQA.fixture.observe();referenceQA.observation=observed;
            if(!observed.modalCurrent||!observed.geometryValid)referenceQAEnd('actual-modal-or-geometry-retired');
            else referenceQAPublish();
          }
        }
        if(nativeWedgeQA&&!renderer.xr.isPresenting&&(time>=nextWedgeQA||time>=nextWedgeRenderQA)){
          nextWedgeQA=time+300;
          wedgeFrameAudit=culture.nativeWedgeAudit(camera);
          if(!palaceGraphicsAvailable())return;
          root.dataset.wedgeAudit=JSON.stringify(wedgeFrameAudit);
        }
        if(nativeWedgeXRQA&&renderer.xr.isPresenting&&time>=nextWedgeQA){
          nextWedgeQA=time+1000;
          const q=culture.nativeWedgeAudit(renderer.xr.getCamera());
          if(!palaceGraphicsAvailable())return;
          if(q){
            const inv=rig.matrixWorld.clone().invert();
            for(const ray of Object.values(q.worldRays)){
              ray.origin=new THREE.Vector3().fromArray(ray.origin).applyMatrix4(inv).toArray();
              ray.direction=new THREE.Vector3().fromArray(ray.direction).transformDirection(inv).toArray();
            }
            q.sourceCount=renderer.xr.getSession()?.inputSources.length??0;
            q.sessionVisible=renderer.xr.getSession()?.visibilityState==='visible';
          }
          wedgeXRFrameAudit=q;root.dataset.wedgeXrAudit=JSON.stringify(q);
        }else if(nativeWedgeXRQA&&!renderer.xr.isPresenting)delete root.dataset.wedgeXrAudit;
      }else if(nativeWedgeQA){delete root.dataset.wedgeAudit;delete root.dataset.wedgeXrAudit;}
    }
    // Loading and research dialogs cover the canvas. Keep clocks and assets
    // progressing without submitting hidden frames to the headset or GPU.
    if(!renderer.xr.isPresenting && (validation?.visible || research?.visible || !ready))return;
    if(!palaceGraphicsAvailable())return;
    if (benchmark) renderer.info.reset();
    if(virtualReferenceXR&&renderer.xr.isPresenting){
      const witness=virtualReferenceXR.beforeFrame(time,frame,wedgeXRFrameAudit);
      try{renderPalace();}finally{virtualReferenceXR.afterFrame(witness);}
    }else if(virtualQA?.phase==='active'&&virtualQA.observation?.valid===true&&virtualQA.draws.length<6){
      const r=virtualQA,v=r.view,armed=v.armDraw(renderer,camera,++r.frame);
      if(!armed){virtualRetire('actual-virtual-draw-admission-refused');renderPalace();}
      else{
        let observed;try{renderPalace();}finally{observed=armed.finish();}
        if(r.view===v){if(!observed||!observePalaceGraphics()||renderer.getContext()!==r.gl)virtualRetire('actual-virtual-draw-unavailable');else{r.draws.push(observed);virtualPublish();}}
      }
    }else if(referenceQA?.fixture&&referenceQA.observation?.valid===true&&referenceQA.draws.length<6){
      const r=referenceQA,f=r.fixture,armed=f.armDraw(renderer,camera,++r.frame);
      if(!armed){referenceQAEnd('actual-draw-admission-refused');renderPalace();}
      else{
        let observed;
        try{renderPalace();}finally{observed=armed.finish();}
        if(r.fixture===f){
          if(!observed||!observePalaceGraphics()||renderer.getContext()!==r.gl)referenceQAEnd('actual-draw-unavailable');
          else{r.draws.push(observed);referenceQAPublish();}
        }
      }
    }else renderPalace();
    if(!palaceGraphicsAvailable())return;
    if(nativeWedgeQA&&!renderer.xr.isPresenting&&time>=nextWedgeRenderQA){
      nextWedgeRenderQA=time+1000;
      // Actual post-render observations, not an estimated GPU byte count.
      const info=renderer.info;
      root.dataset.wedgeRender=JSON.stringify({profile:performanceMode,scenery:startup.scenery,
        assets:[...loaded],lightingLoaded:!!reflectionMap,calls:info.render.calls,triangles:info.render.triangles,
        geometries:info.memory.geometries,textures:info.memory.textures,
        drawingBuffer:[canvas.width,canvas.height],viewport:[window.innerWidth,window.innerHeight],
        nearbyDetail:workingDetail?.visibleCount??0,native:wedgeFrameAudit});
    }
    benchmark?.record(time,performanceMode,workingDetail?.visibleCount ?? 0);
    if(ready && !loadingScreen.hidden)loadingScreen.hidden=true;
  });

  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const loaded=new Set();
  const modelFiles = {
    palace: 'palace-detail.glb?v=atrium1',
    machines: 'machines-grab.glb?v=atrium1',
    forest: 'forest-detail.glb',
  };
  let reflectionMap, floorLight, parquetTexture;
  async function loadReflections() {
    if (reflectionMap||closed||graphicsInterrupted) return;
    const response = await fetch(new URL('hall-reflections.hdr', base), {signal: abort.signal});
    if (!response.ok) throw new Error('Could not load the hall lighting');
    const bytes=await response.arrayBuffer();
    if (closed||graphicsInterrupted) return;
    const {data, width, height, type} = new HDRLoader().parse(bytes);
    reflectionMap = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, type);
    reflectionMap.colorSpace = THREE.LinearSRGBColorSpace;
    reflectionMap.mapping = THREE.EquirectangularReflectionMapping;
    reflectionMap.minFilter = reflectionMap.magFilter = THREE.LinearFilter;
    reflectionMap.flipY = true;
    reflectionMap.needsUpdate = true;
    scene.environment = reflectionMap;
    daylight.setReflectionMap(reflectionMap);
  }
  const configured=root.dataset.models ? JSON.parse(root.dataset.models) : {};
  async function fetchModel(id) {
    if(loaded.has(id)||closed||graphicsInterrupted)return;
    const url=new URL(configured[id]||modelFiles[id],base);
    const response=await fetch(url,{signal:abort.signal});
    if(!response.ok)throw new Error('HTTP '+response.status+' fetching '+id);
    if(closed||graphicsInterrupted)return;
    const canopyImage = id === 'forest' ? loadCanopyAtlas(renderer,abort.signal) : null;
    const bytes=await response.arrayBuffer();
    if(closed||graphicsInterrupted)return;
    const gltf=await loader.parseAsync(bytes,new URL('.',url).href);
    if(closed||graphicsInterrupted){disposeModel(gltf.scene);return;}
    gltf.scene.name='Simulation Laboratory | '+id;
    if (id === 'palace') {
      parquetTexture = await loadPalaceParquet(base).catch(error => {
        console.warn('Palace parquet texture; keeping original floor finish',error);
        return null;
      });
      if(closed||graphicsInterrupted){parquetTexture?.dispose();disposeModel(gltf.scene);return;}
      updateAtriumDoors = createAtriumDoors(gltf.scene);
      finishOuterBalcony(gltf.scene,roomLayout.balconyY);
      setIronworkFinish = createIronworkFinish(gltf.scene);
      setIronworkFinish(settings.finish);
    }
    if (id === 'machines') hideLegacyBenchMeshes(gltf.scene);
    daylight.prepareModel(id, gltf.scene);
    if (id === 'palace') {
      // Generate contact shadows from the actual owner layout, not the old
      // Blender bake. No extra geometry or shadow passes are required.
      if(installedPlan){
        floorShadows=createLayoutFloorLighting({plan:installedPlan,walls:installedWalls});
        floorLight=floorShadows.texture;
        applyFloorLighting(gltf.scene,floorLight);
        applyBenchContacts(furniture.group,floorShadows.benchTexture);
        targets.visitMoved((id,bounds,delta)=>floorShadows.update(id,bounds,delta,'restore'));
      }
      if(parquetTexture)applyPalaceParquet(gltf.scene,parquetTexture,roomLayout.groundY??0,roomLayout.balconyY);
      updateArchitecture=createArchitectureDetail(gltf.scene);
    }
    if (id !== 'forest') lamps.prepare(gltf.scene);
    scene.add(gltf.scene);
    if (id === 'forest') {
      // The embedded image remains usable while the headset or desktop
      // atlas arrives. Its alpha silhouette also feeds the cached shadow.
      canopyImage.then(atlas => {
        if (!closed&&!graphicsInterrupted&&applyCanopyAtlas(gltf.scene,atlas)) daylight.invalidateShadows();
      });
      let refinedExterior;
      try {
        refinedExterior = createRefinedExterior(gltf.scene, {
          detailed:true, walking:true, report: (name, error) => console.warn('Palace exterior ' + name, error),
        });
        scene.add(refinedExterior.group);
        exteriorWalk=refinedExterior.walk;
        if(exteriorWalk?.locations?.length){
          scene.add(exteriorWalk.group);
          nav.setExteriorWalk(exteriorWalk);
          if(originalNav!==nav)originalNav?.setExteriorWalk(exteriorWalk);
          const outdoor=document.createElement('optgroup');
          outdoor.label='Garden paths';
          const deepLink=study ? studyId : firstParams.get('location');
          let requested=-1;
          for(const point of exteriorWalk.locations){
            const index=destinations.push(point)-1;
            outdoor.append(new Option(point.label,String(index)));
            if(point.id===deepLink)requested=index;
          }
          placeMenu.append(outdoor);
          if(requested>=0)jumpTo(requested);
          commandMenu?.refresh();
        }
      } catch (error) {
        // Preserve the original forest if the enhancement cannot be assembled.
        console.warn('Palace exterior habitats', error);
      }
      try {
        if (refinedExterior) scene.add(createExteriorShadows(gltf.scene, refinedExterior.group));
      } catch (error) {
        console.warn('Palace canopy shadows', error);
      }
      let planting;
      try {
        planting = createPalacePlanting(gltf.scene, refinedExterior);
        scene.add(planting);
        updatePlants = createPlantVisibility(planting, refinedExterior?.group);
      } catch (error) {
        // Exterior decoration must never prevent the laboratory from loading.
        console.warn('Palace exterior planting', error);
      }
      daylight.prepareExterior(gltf.scene, refinedExterior?.group, exteriorWalk?.group, planting);
    }
    daylight.invalidateShadows();
    if (id === 'machines') {
      originalMachines=gltf.scene;
      targets.register(gltf.scene);
      benchReflections = createBenchReflections(furniture.group, originalMachines);
      benchReflections.setEnabled(!!cinematic && !renderer.xr.isPresenting && !construction?.active);
      workingDetail=createWorkingDetail({scene,targets:equipmentTargets,loader,disposeModel,prepareLighting:lamps.prepare,
        nativeWedgeFactory:args=>createNativeWedgeDetail({...args,T:THREE,storage:patchStorage,locks:navigator.locks,announce,
          graphicsAvailable:palaceGraphicsAvailable,observeGraphics:observePalaceGraphics,observationScene:scene}),
        signal:abort.signal,invalidateShadows:daylight.invalidateShadows});
      equipmentLOD = createEquipmentLOD({
        overview: gltf.scene, base, loader, signal: abort.signal, disposeModel, targets, placedStations:revisedStationRows,
        prepareModel: group => {
          hideLegacyBenchMeshes(group);
          prepareReconstructedOptics(group);
          prepareHekaRoomBnc(group);
          daylight.prepareModel('machines', group);
          lamps.prepare(group);
        },
        invalidateShadows: daylight.invalidateShadows
      });
    }
    loaded.add(id);
  }
  function syncScenery(state) {
    sceneryButton.disabled = state === 'loading';
    sceneryButton.hidden = state === 'loaded';
    if (state === 'loading') {
      sceneryButton.textContent = 'Loading scenery…';
    } else if (state === 'failed') {
      sceneryButton.textContent = 'Retry scenery';
      announce('Some scenery could not load. The laboratory is still available.');
    } else {
      announce('Garden paths and hall reflections are available.');
    }
  }
  listen(sceneryButton,'click',()=>startup.restore({retry:true}));
  async function load(){
    if(closed||graphicsInterrupted)return;
    retry.hidden=true;announce('Loading the palace and walkable floor…');
    try{
      if(!nav) {
        const {layout,footprints} = await loadNavigationData(base);
        if (closed||graphicsInterrupted) return;
        const roomFootprints = {...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
        const benches = createApprovedPalaceLayout(roomFootprints,layout,[...controlViewpoints,cupView,handlingView],approvedLayout);
        revisedStationRows=benches.revisedFootprints.stations;
        installedPlan=benches;installedWalls=layout.walls;
        const workstationView={id:'microfab-workstation',label:'Microfabrication · private workstation',x:-4.37,z:-4.37,y:0,yaw:-3*Math.PI/4,pitch:-.25};
        const revisedLayout={...layout,landmarks:[...layout.landmarks.map(p=>revisedControls.find(c=>c.id===p.id)??p),workstationView]};
        roomLayout=revisedLayout;
        const fixedFurniture=benches.sourceFootprints;
        const preliminaryNavigation = navigationFromData(revisedLayout,fixedFurniture,benches,revisedStationRows);
        revisedControls=workingControlViewpoints(controlViewpoints,benches.defaultPoses,preliminaryNavigation);
        revisedLayout.landmarks=revisedLayout.landmarks.map(p=>revisedControls.find(c=>c.id===p.id)??p);
        const navigation = navigationFromData(revisedLayout,fixedFurniture,benches,revisedStationRows);
        equipmentTargets.setDefaultPoses(benches.defaultPoses);
        furniture = createTableModel(benches);
        lamps.prepare(furniture.group);
        scene.add(furniture.group);
        lamps.setBenchSources(furniture.lampSources());
        lamps.update();
        research?.refresh();
        targets.attachTables(furniture);
        nav = originalNav = navigation;
        const startupCurrent=()=>!closed&&!graphicsInterrupted;
        if(!initialProjection || !await hologram.show(initialProjection.id,startupCurrent,initialProjection)){
          if(!startupCurrent())return;
          await hologram.show('room',startupCurrent);
        }
        if(!startupCurrent())return;
        for (const point of [workbenchView,workstationView,nav.spawn]){
          for(const lateral of [.52,-.52,.8,-.8,0]){
            const x=point.x+Math.cos(point.yaw)*lateral,z=point.z-Math.sin(point.yaw)*lateral;
            if(nav.floorAt(x,z,point.y,chairRadius)===null)continue;
            chairs.add({x,y:point.y,z},point.yaw);break;
          }
        }
        if(!chairs.nearest(nav.spawn))chairs.add(nav.spawn,nav.spawn.yaw);
        physics = createPalacePhysics({
          layout:revisedLayout, defaultPoses:benches.defaultPoses, footprints:{...fixedFurniture, benches:[...fixedFurniture.benches,...benches.extensions]},
          onPose:(id, delta, settled) => targets.applyPhysicsPose(id, delta, settled)
        });
        targets.setPhysics(physics);
        // Loose props omitted by the owner export are not spawned.
        construction=createConstructionMode({scene,host:root,layout:revisedLayout,footprints:benches.sourceFootprints,plan:benches,base,announce,onChange:()=>commandMenu?.refresh(),
          prepare:group=>{group.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});daylight.invalidateShadows();},
          onNavigation(next){
            nav=next;
            if(exteriorWalk?.locations?.length)nav.setExteriorWalk(exteriorWalk);
            if(feet&&nav.floorAt(feet.x,feet.z,feet.y)===null)place(null,nav.spawn);
          },
          onActive(active){
            if(active)culture?.end();
            hologramPointer.cancel();hologram.suspend(active);projector.root.visible=!active;
            if(active&&chairs.riding){chairs.leave();fitPosture();}chairs.visible(!active);
            furniture.group.visible=!active;if(originalMachines)originalMachines.visible=!active;
            patch.setRoomVisible(!active);patchPanel.hide();
            patchButton.disabled=active||renderer.xr.isPresenting||!ready;
            floorShadows?.setEnabled(!active);
            benchReflections?.setEnabled(!!cinematic && !renderer.xr.isPresenting && !active);
            originalProps.forEach(p=>p.visible=!active);
            if(!active){nav=originalNav;if(feet&&nav.floorAt(feet.x,feet.z,feet.y)===null)place(null,nav.spawn);}
            buildButton.textContent=active?'Exit Construction':'Construction Mode';targetMenu.disabled=active;
            daylight.invalidateShadows();syncButtons();
          }});
      }
      await fetchModel('palace'); if(closed||graphicsInterrupted)return;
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
        const controlIds = new Set(revisedControls.map(point => point.id));
        const places = nav.landmarks.filter(point => !controlIds.has(point.id));
        if (nav.floorAt(workbenchView.x,workbenchView.z,workbenchView.y) !== null) places.push(workbenchView);
        places.push(projectorView);
        for (const view of Object.values(palaceViews)) {
          if (nav.floorAt(view.x,view.z,view.y) === view.y) places.push(view);
        }
        addGroup('Places', places);
        addGroup('Exterior viewpoints', EXTERIOR_VIEWS.filter(view =>
          nav.floorAt(view.x,view.z,view.y)===view.y));
        addGroup('Working controls', revisedControls.filter(p=>nav.floorAt(p.x,p.z,p.y??0)!==null));
        const requested = new URL(location.href).searchParams.get('location') ??
          (initialProjection ? projectorView.id : null);
        const start = studyStart ?? destinations.find(point => point.id === requested) ?? nav.spawn;
        locationIndex = Math.max(0, destinations.indexOf(start));
        placeMenu.value = String(locationIndex);
        place(null,start);
      }
      announce(startup.direct?'Loading the probe station and instruments…':startup.fastBond?
        'Fast route: loading the actual laboratory and instruments; garden and reflections deferred…':'Loading the laboratory and forest…');
      const missing = await startup.initial();
      if(closed||graphicsInterrupted)return;
      if(loaded.has('machines')&&!placeMenu.querySelector('optgroup[label="Instrument register"]')) {
        const group=document.createElement('optgroup');group.label='Instrument register';
        for(const point of instruments.catalog()){
          const option=new Option(point.label,String(destinations.push(point)-1));
          option.dataset.bench=point.instrument;group.append(option);
        }
        placeMenu.append(group);commandMenu?.refresh();
        const id=new URL(location.href).searchParams.get('location');
        if(!study && id?.startsWith('instrument-'))jumpTo(destinations.findIndex(p=>p.id===id));
      }
      await openingWorld;
      if(closed||graphicsInterrupted)return;
      ready = startup.ready(loaded);
      if (ready && startup.direct) {
        openingProbe = true;
        try { await startRoute('probes'); }
        finally { openingProbe = false; }
        if (closed||graphicsInterrupted) return;
        sceneryButton.hidden = false;
      }
      if(ready&&startup.fastBond){
        sceneryButton.hidden=false;sceneryButton.disabled=false;
        sceneryButton.textContent='Fast route · Load garden and reflections';
        sceneryButton.title='The Palace and working instruments are loaded. Select to add the deferred garden and hall reflections.';
      }
      if (ready) avatar.prepare();
      if (ready && !startup.direct && !study && firstParams.has('route')) {
        void startRoute(firstParams.get('route'),Math.max(0,(parseInt(firstParams.get('stop'),10)||1)-1));
      }
      syncButtons();
      if(ready&&firstParams.get('construction')==='resume'&&!construction.active){toggleConstruction();construction.menuAction('saved');construction.hidePanel();const u=new URL(location.href);u.searchParams.delete('construction');history.replaceState(history.state,'',u);}
      if(missing.length){
        const names = { machines: 'the equipment', forest: 'the jungle', lighting: 'the hall lighting' };
        announce((ready ? 'Ready to walk. ' : '') + 'Could not load ' + missing.map(k => names[k]).join(' and ') + '. Select Retry to load it again.');
        retry.hidden=false;
      }else if(startup.direct && !culture?.active){
        announce('The probe station could not open. Select Retry loading or Workbench only.');
        retry.hidden=false;
      }else if(startup.direct){
        announce('Fast graphics enabled. Leave the probe route to load the garden and reflections.');
      }else if(startup.fastBond){
        announce('Fast Bond & seal: actual laboratory and full nearby instruments. Garden and hall reflections are deferred until you select Load garden and reflections, change graphics, or leave this route.');
      }else if(directFields){
        announce(hologram.selected?.fields ? projectedLabel()+' · Use Holograms → Field controls to adjust the probe.' : 'Field model unavailable. Retry in Holograms.');
      }else if(directAnatomy && !hologram.selected?.anatomy){
        announce('Anatomy model unavailable. Open Hologram controls and choose Anatomy atlas to retry.');
      }else if(directAnatomy){
        announce(projectedLabel()+' · Select a surface to identify it. Drag to rotate, scroll to zoom or grip in VR.');
      }else{
        announce(renderer.xr.isPresenting?'VR session active.':xrAvailable?'Ready to walk. Select Enter VR to use your headset.':'Ready to walk. Open this page in Meta Quest Browser to enter VR.');
      }
    }catch(error){
      if(closed||graphicsInterrupted)return;
      console.warn('Palace walkthrough',error);announce('The walkthrough could not load. Check your connection and retry.');retry.hidden=false;
    }
  }
  listen(retry,'click',load);
  const dispose=()=>{
    if(closed)return;virtualReferenceXR?.retire('actual Palace disposed');nativeXR?.close();nativeXR=null;closed=true;worldSession.dispose();instruments.dispose();equipmentGrab.dispose();abort.abort();
    resize.disconnect();observer.disconnect();renderer.setAnimationLoop(null);
    renderer.xr.getSession()?.end()?.catch(()=>{});
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    research?.dispose();validation?.dispose();hologramPointer.cancel();hologram.dispose();apps.dispose();ambience.dispose();chairs.dispose();commandMenu?.dispose();avatar.dispose();monitors.dispose();construction?.dispose();
    culture?.dispose();workingDetail?.dispose();equipmentLOD?.dispose();
    if(referenceQA){referenceQA.fixture=null;delete root.wedgeReferenceFixtureQA;delete root.dataset.wedgeReferenceAudit;}
    if(virtualQA){virtualQA.view=null;virtualQA.owner=null;virtualQA.epoch=null;virtualQA.badge?.remove();virtualQA.badge=null;delete root.dataset.wedgeVirtualReferenceAudit;}
    targets.dispose();
    benchReflections?.dispose();
    furniture?.dispose();
    physics?.dispose();
    floorShadows?.dispose();
    setIronworkFinish?.dispose();
    parquetTexture?.dispose();
    cinematic?.dispose();
    referencePanel.dispose();
    patchPanel.dispose();patch.dispose();scopePreview.dispose();
    environmentControls.dispose();
    storm.dispose();
    lamps.dispose();
    daylight.dispose();
    scene.environment = null;
    reflectionMap?.dispose();
    // floorShadows owns its contact texture.
    disposeModel(scene);renderer.dispose();root.replaceChildren();instances.delete(root);
  };
  function interruptPalaceGraphics(){
    if (closed||graphicsInterrupted) return;
    graphicsInterrupted=true;
    virtualReferenceXR?.retire('actual graphics interrupted');nativeXR?.cancelAll('XR graphics context lost.');
    // Previously rendered QA attributes belong to the now interrupted
    // document, not to a live texture or another accepted physical state.
    delete root.dataset.wedgeAudit;delete root.dataset.wedgeRender;delete root.dataset.wedgeXrAudit;
    // The physical input loses its rendered witness immediately. Preserve
    // accepted history but cancel the unfinished native contact before the
    // existing interrupted-graphics screen; never resume it on restore.
    culture?.cancelNative();
    instruments.nativeWedge?.suspendNavigation();
    workingDetail?.update(performance.now(),eyePosition,false);
    ready = false;
    retry.hidden=true;sceneryButton.disabled=true;
    const current = new URL(location.href);
    if (startup.direct || current.searchParams.get('route') === 'probes') {
      recoverProbeGraphics(root,current,culture,dispose);
      return;
    }
    if(referenceQA?.fixture)referenceQAEnd('actual-graphics-interruption');
    if(virtualQA)virtualRetire('actual-graphics-interruption');
    referencePanel.close();loadingScreen.hidden=false;syncButtons();
    // Persistent recovery notice: subsequent asynchronous load/route status
    // cannot erase it, and this document never resumes an interrupted rig.
    showInterruptedPalace(stage,root.querySelector('.palace-status'),current);
  }
  listen(canvas,'webglcontextlost',interruptPalaceGraphics);
  instances.set(root,dispose);
  listen(document,'astro:before-swap',dispose);
  listen(window,'pagehide',e=>{if(!e.persisted)dispose();});
  // A slow forest download must not gate the scientific bench. Navigation still
  // installs the requested bench viewpoint as soon as the room mesh arrives.
    if(reviewEntry==='foundry')openResearch(null,'foundry');
    else if(directResearch)openResearch();else if(directValidation)openValidation();
  if(referenceQA){
    Object.defineProperty(root,'wedgeReferenceFixtureQA',{configurable:true,value:Object.freeze({
      open:referenceQAOpen,close:()=>referenceQAEnd(),status:referenceQAPublish
    })});
    referenceQAPublish();
  }
  if(virtualQA)virtualPublish();
  virtualReferenceXR?.publish();
  load();
  return dispose;
}

export { initPalaceVR };



const monsteraLengths = [.015,.03,.055,.085,.125,.175,.225,.275,.325,.375,.45,.65];

function createPalacePlanting(forest, exterior) {
  const group = new THREE.Group();
  group.name = 'Exterior planting | Monstera, native-look grass and woody climbers';
  forest.updateMatrixWorld(true);
  const soil=[], water=[], supports=[];
  const labels = mesh => [mesh.name,mesh.parent?.name,...[].concat(mesh.material).map(m=>m?.name)].join(' ');
  forest.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const name=labels(mesh);
    if (/wrapped ridge soil|forest floor/i.test(name)) soil.push(mesh);
    else if (/forest water|cascade film/i.test(name)) water.push(mesh);
    else if (/basalt|fig bark|weathered banyan/i.test(name)) supports.push(mesh);
  });
  // Both released forest GLBs contain the same named soil surface. Never invent
  // a flat ground plane if that asset changes or is not loaded.
  if (!soil.length) return group;
  const ray = new THREE.Raycaster(), down=new THREE.Vector3(0,-1,0);
  const up=new THREE.Vector3(0,1,0), tau=2*Math.PI;
  const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  let seed=0x91b47ec3;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const range=(a,b)=>a+(b-a)*rand();
  const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  const safe=(x,z)=>Math.hypot(x,z)>17.65 && Math.abs(x)>2.15 && Math.abs(z)>2.15;
  function ground(x,z,checkWater=false) {
    if (!safe(x,z)) return null;
    if (exterior) {
      if (exterior.walk?.contains(x,z,.31)) return null;
      const height = (checkWater ? exterior.samplePlantableGround : exterior.sampleHeight)(x,z);
      return Number.isFinite(height) ? v(x,height,z) : null;
    }
    ray.set(v(x,65,z),down);ray.near=0;ray.far=115;
    const hit=ray.intersectObjects(soil,false)[0];
    if (!hit || !Number.isFinite(hit.point.y)) return null;
    if (checkWater && water.length) {
      const wet=ray.intersectObjects(water,false)[0];
      if(wet && wet.point.y>=hit.point.y-.04) return null;
    }
    return hit.point.clone();
  }
  // One shared procedural cuticle texture: fine vein network, satin highlights
  // and slight pigment variation. The outline geometry retains all actual holes.
  function cuticle() {
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
    const ctx=canvas.getContext('2d'); if(!ctx) return null;
    const grd=ctx.createLinearGradient(0,0,256,90);
    grd.addColorStop(0,'#234b19');grd.addColorStop(.28,'#3d7726');
    grd.addColorStop(.5,'#578b32');grd.addColorStop(.72,'#326625');grd.addColorStop(1,'#204b20');
    ctx.fillStyle=grd;ctx.fillRect(0,0,256,256);
    // UV maps the petiole insertion to (128, 75), and the tip to the lower edge.
    for(let side of [-1,1]) for(let i=0;i<12;i++){
      const y=66+i*14.3,endX=128+side*(119-2.7*i),endY=y+28+i*.6;
      ctx.beginPath();ctx.moveTo(128,y);
      ctx.bezierCurveTo(128+side*24,y-5,128+side*64,y+9,endX,endY);
      ctx.strokeStyle='rgba(175,202,92,.47)';ctx.lineWidth=1.45;ctx.stroke();
      for(let j=1;j<5;j++){
        const x=128+side*j*18,yy=y+j*4.2;
        ctx.beginPath();ctx.moveTo(x,yy);ctx.quadraticCurveTo(x+side*11,yy-10,x+side*22,yy-12);
        ctx.strokeStyle='rgba(182,208,100,.14)';ctx.lineWidth=.65;ctx.stroke();
      }
    }
    ctx.beginPath();ctx.moveTo(128,62);ctx.quadraticCurveTo(130,154,128,255);
    ctx.strokeStyle='#a9ba59';ctx.lineWidth=2.1;ctx.stroke();
    const pixels=ctx.getImageData(0,0,256,256);
    let n=8453;
    for(let i=0;i<pixels.data.length;i+=4){
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      const k=(n>>>29)-3;
      for(let j=0;j<3;j++)pixels.data[i+j]+=k;
    }
    ctx.putImageData(pixels,0,0);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    return map;
  }
  // Store transformations first, then make a small fixed number of GPU batches.
  const leaves=monsteraOutlines.map(()=>[]),stems=[],grass=[];
  const color=new THREE.Color(), matrix=new THREE.Matrix4();
  function leaf(stage,anchor,direction,length,normal=up){
    const y=direction.clone().normalize();
    const z=normal.clone().addScaledVector(y,-normal.dot(y));
    if(z.lengthSq()<.0001)z.copy(v(1,0,0)).addScaledVector(y,-y.x);
    z.normalize();const x=y.clone().cross(z).normalize();
    const m=new THREE.Matrix4().makeBasis(x,y,z).scale(v(length*range(.90,1.10),length,length));
    m.setPosition(anchor);
    const tint=color.setHSL(range(.19,.27),range(.20,.48),range(.59,.85)).clone();
    leaves[stage].push({m,c:tint});
  }
  function stem(a,b,radius){
    const d=b.clone().sub(a),len=d.length();if(len<.004)return;
    const q=new THREE.Quaternion().setFromUnitVectors(up,d.normalize());
    const m=new THREE.Matrix4().compose(a.clone().lerp(b,.5),q,v(radius,len,radius));
    stems.push({m,c:color.setHSL(range(.16,.24),range(.30,.52),range(.23,.39)).clone()});
  }
  function plant(root,n,scale){
    const phase=range(0,tau);
    for(let j=0;j<n;j++){
      const a=phase+j*2.399+range(-.24,.24);
      const stage=Math.min(11,Math.floor(range(j<2?2:5,12)));
      const len=monsteraLengths[stage]*range(.88,1.4)*scale;
      const reach=range(.22,.70)*scale, height=range(.23,.96)*scale*(stage/17+.48);
      const anchor=root.clone().add(v(Math.cos(a)*reach,height,Math.sin(a)*reach));
      const bend=root.clone().lerp(anchor,.48).add(v(0,height*.23,0));
      stem(root,bend,.008*scale);stem(bend,anchor,.006*scale);
      const dir=v(Math.cos(a),range(-.52,.45),Math.sin(a)).normalize();
      leaf(stage,anchor,dir,len);
    }
    // Ground-hugging juvenile shoots at the base of each established specimen.
    for(let j=0;j<3;j++){
      const stage=j, a=phase+j*2.2, s=monsteraLengths[stage]*range(1.1,2.4)*scale;
      const p=root.clone().add(v(Math.cos(a)*.06,.045,Math.sin(a)*.06));
      stem(root,p,.0028);leaf(stage,p,v(Math.cos(a),.4,Math.sin(a)),s);
    }
  }
  function tuft(root,s){
    const m=new THREE.Matrix4().compose(root,new THREE.Quaternion().setFromAxisAngle(up,range(0,tau)),v(s,range(.75,1.35)*s,s));
    grass.push({m,c:color.setHSL(range(.17,.29),range(.48,.75),range(.24,.46)).clone()});
  }
  // The cleanroom landmarks and enclosing walls occupy the negative X/Z sector.
  // Clear the four exterior door approaches, preserve gaps between plant islands,
  // and concentrate the tallest mature leaves where the dirt bank is visible.
  const clusterCenters=[];
  const islandCount=43, scattered=25;
  for(let i=0;i<islandCount+scattered;i++){
    const near=i<islandCount, a=near?range(-3.33,-1.38):range(-Math.PI,Math.PI);
    const r=near?range(18.2,31):range(18.6,28), [x,z]=polar(a,r);
    const center=ground(x,z,true);if(!center)continue;
    const dense=near&&rand()<.67;
    clusterCenters.push({x,z,dense});
    const plants=dense?Math.floor(range(3,7)):Math.floor(range(1,3));
    for(let j=0;j<plants;j++){
      const off=range(0,dense?1.10:1.7), theta=range(0,tau);
      const root=ground(x+Math.cos(theta)*off,z+Math.sin(theta)*off,true);
      if(root)plant(root,dense?Math.floor(range(6,10)):Math.floor(range(3,6)),range(.82,dense?1.34:1.04));
    }
  }
  const grassCount=1350;
  for(let i=0;i<grassCount;i++){
    const near=rand()<.73,a=near?range(-3.35,-1.35):range(-Math.PI,Math.PI);
    const r=near?range(17.8,34):range(18,29),[x,z]=polar(a,r);
    // Smooth density variation leaves exposed earth and prevents an artificial lawn.
    const noise=.5+.23*Math.sin(x*.86+z*.35)+.22*Math.cos(z*1.08-x*.41);
    if(rand()>noise+.17)continue;
    const p=ground(x,z,true);if(p)tuft(p,range(.48,1.38));
  }
  // Additional shorter grass between individual Monstera stems.
  for(const c of clusterCenters) for(let j=0;j<(c.dense?15:6);j++){
    const a=range(0,tau),r=range(.25,2.2),p=ground(c.x+Math.cos(a)*r,c.z+Math.sin(a)*r,true);
    if(p)tuft(p,range(.5,1.15));
  }

  // Surface-hugging vines climb the actual incline, with alternating juvenile
  // and fenestrated leaves. Short woody climbers also attach to existing trunks
  // and exposed rock when a continuous support can be found.
  function vine(points,outward,vertical=false){
    for(let j=1;j<points.length;j++){
      const p=points[j],prev=points[j-1];stem(prev,p,vertical?.014:.011);
      if(j%2===0){
        const side=j%4===0?1:-1;
        const tangent=outward.clone().cross(up).multiplyScalar(side);
        const stage=Math.floor(range(vertical?3:2,vertical?10:8));
        const anchor=p.clone().addScaledVector(tangent,.13).addScaledVector(outward,.09).add(v(0,.09,0));
        stem(p,anchor,.005);
        leaf(stage,anchor,tangent.clone().add(v(0,vertical?-.26:.45,0)).addScaledVector(outward,.32),
          monsteraLengths[stage]*range(1.0,1.6),vertical?outward:up);
      }
    }
  }
  for(let i=0;i<24;i++){
    const a=range(-3.26,-1.44),start=range(18,24),length=range(3,7),p=[];
    for(let j=0;j<=Math.ceil(length/.29);j++){
      const r=start+j*.29,b=a+.025*Math.sin(j*.47+i),[x,z]=polar(b,r);
      const hit=ground(x,z,true);if(!hit)break;
      hit.y+=.10;
      if(p.length&&hit.distanceTo(p[p.length-1])>1.15)break;
      p.push(hit);
    }
    if(p.length>5)vine(p,v(-Math.cos(a),0,-Math.sin(a)));
  }
  for(let i=0;i<18&&supports.length;i++){
    const a=range(-3.2,-1.46),[x,z]=polar(a,18.0),base=ground(x,z,true);
    if(!base)continue;
    const forward=v(Math.cos(a),0,Math.sin(a)),outward=forward.clone().negate();
    let support=null,points=[];
    for(let j=0;j<14;j++){
      const origin=v(x,base.y+.38+j*.31,z).addScaledVector(v(-forward.z,0,forward.x),.15*Math.sin(j*.58+i));
      ray.set(origin,forward);ray.near=.25;ray.far=13;
      const hit=ray.intersectObjects(support?[support]:supports,false)[0];
      if(!hit)break;
      const p=hit.point.clone().addScaledVector(outward,.065);
      if(points.length&&p.distanceTo(points[points.length-1])>.95)break;
      support=hit.object;points.push(p);
    }
    if(points.length>5){
      const root=ground(points[0].x,points[0].z,true);
      if(root&&Math.abs(root.y-points[0].y)<1.25)points.unshift(root);
      vine(points,outward,true);
    }
  }
  if (exterior?.perimeterPlanting) {
    for (const {x,y,z,scale} of exterior.perimeterPlanting.monstera) plant(v(x,y,z),8,scale);
    for (const {x,y,z,scale} of exterior.perimeterPlanting.grass) {
      tuft(v(x,y,z),scale);
    }
  }
  function batch(name,geometry,material,items){
    if(!items.length){geometry.dispose();return;}
    const mesh=new THREE.InstancedMesh(geometry,material,items.length);
    mesh.name=name;for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i].m);mesh.setColorAt(i,items[i].c);}
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);
  }
  const leafMat=new THREE.MeshStandardMaterial({name:'Monstera | satin cuticle',map:cuticle(),color:0xffffff,side:THREE.DoubleSide,roughness:.56,metalness:0});
  applyLeafTransmission(leafMat);
  for(let i=0;i<leaves.length;i++)batch('Monstera stage '+(i+1),monsteraGeometry(monsteraOutlines[i]),leafMat,leaves[i]);
  if(!leaves.some(a=>a.length)){leafMat.map?.dispose();leafMat.dispose();}
  if(stems.length)batch('Monstera petioles and climbing stems',new THREE.CylinderGeometry(.80,1,1,5,1),new THREE.MeshStandardMaterial({roughness:.82}),stems);
  // Curved tapered grass blades in a reusable eight-blade clump.
  if(grass.length){
    const pos=[],idx=[];
    for(let k=0;k<8;k++){
      const a=k*2.399,rad=range(.035,.09),h=range(.13,.38),w=range(.012,.028),bend=range(.09,.19);
      const start=pos.length/3;
      for(let j=0;j<5;j++){
        const t=j/4,r=rad+bend*t*t,half=w*(1-t)*.5+.0004;
        for(const side of [-1,1])pos.push(Math.cos(a)*r-Math.sin(a)*half*side,h*t,Math.sin(a)*r+Math.cos(a)*half*side);
        if(j){const b=start+2*j;idx.push(b-2,b-1,b,b-1,b+1,b);}
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    batch('Slope grass | curved blade tufts',geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.90}),grass);
  }
  group.userData.planting={leafInstances:leaves.reduce((n,a)=>n+a.length,0),grassTufts:grass.length,stemSegments:stems.length,terrainMeshes:soil.length};
  return group;
}
