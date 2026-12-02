import {
  CanvasTexture, Color, DoubleSide, Group, LinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  PlaneGeometry, RingGeometry, SRGBColorSpace, Vector3
} from 'three';

const fields = [
  {key:'time', label:'Time of day', options:[['day','Day'], ['dusk','Dusk'], ['night','Night']]},
  {key:'weather', label:'Weather', options:[['clear','Clear'], ['rain','Rain'], ['storm','Thunderstorm']]},
  {key:'lamps', label:'Interior lamps', options:[['auto','Automatic'], ['on','On'], ['off','Off']]},
];
const effects = [
  {key:'lightning', label:'Lightning flashes'},
  {key:'sound', label:'Weather sound'},
];
export const PRESET_HOURS = {day:14.5, dusk:17.8, night:22};
const panelEffects = [...effects,{key:'clock',label:'Advance lab time'}];
const WIDTH = 864, HEIGHT = 724, PANEL_WIDTH = 1.00;
const PANEL_HEIGHT = PANEL_WIDTH * HEIGHT / WIDTH;

export function readPalaceEnvironment(params, reducedMotion = false) {
  const state = {};
  for (const field of fields) {
    const value = params.get(field.key);
    state[field.key] = field.options.some(([key]) => key === value) ? value : field.options[0][0];
  }
  const hourText = params.get('hour');
  if (hourText?.trim()) {
    const hour = Number(hourText);
    if (Number.isFinite(hour) && hour >= 0 && hour < 24) state.hour = hour;
  }
  for (const effect of effects) {
    const value = params.get(effect.key);
    state[effect.key] = value === 'on' || value === '1' ? true :
      value === 'off' || value === '0' ? false : effect.key === 'lightning' && !reducedMotion;
  }
  return state;
}

export function writePalaceEnvironment(params, key, value) {
  params.set(key, typeof value === 'boolean' ? value ? 'on' : 'off' : String(value));
  if (key === 'time') params.delete('hour');
  return params;
}

function clockTime(hour) {
  const minutes = Math.round(hour * 60) % 1440;
  return String(Math.floor(minutes / 60)).padStart(2, '0')+':'+String(minutes % 60).padStart(2, '0');
}

function createDesktopPanel(root, signal, change) {
  const details = document.createElement('details');
  details.className = 'palace-environment';
  const title = document.createElement('summary');
  title.textContent = 'Lighting & weather';
  details.append(title);
  const body = document.createElement('div');
  body.className = 'palace-environment-body';
  const controls = new Map();
  const hour = document.createElement('input');
  hour.type = 'range'; hour.min = '0'; hour.max = '23.9'; hour.step = '.1';
  hour.dataset.environment = 'hour'; hour.setAttribute('aria-label','Solar time');
  const clock = document.createElement('output');
  hour.addEventListener('input', () => change('hour', hour.valueAsNumber, false), {signal});
  hour.addEventListener('change', () => change('hour', hour.valueAsNumber), {signal});

  for (const {key, label, options} of fields) {
    const row = document.createElement('label');
    const menu = document.createElement('select');
    menu.dataset.environment = key;
    menu.setAttribute('aria-label', label);
    for (const [value, title] of options) menu.add(new Option(title, value));
    if (key === 'time') {
      const custom = new Option('Custom time', 'custom');
      custom.disabled = custom.hidden = true; menu.add(custom);
    }
    menu.addEventListener('change', () => change(key, menu.value), {signal});
    row.append(label, menu);
    controls.set(key, menu);
    body.append(row);
    if (key === 'time') {
      const solar = document.createElement('label');
      solar.className = 'palace-solar-time';
      solar.append('Solar time', clock, hour); body.append(solar);
    }
  }
  const toggles = document.createElement('div');
  toggles.className = 'palace-environment-effects';
  for (const {key, label} of panelEffects) {
    const row = document.createElement('label');
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.dataset.environment = key;
    toggle.addEventListener('change', () => change(key, toggle.checked), {signal});
    row.append(toggle, label);
    controls.set(key, toggle);
    toggles.append(row);
  }
  body.append(toggles);
  details.append(body);
  root.querySelector('.palace-stage').append(details);

  document.addEventListener('pointerdown', e => {
    if (details.open && !details.contains(e.target)) details.open = false;
  }, {signal});
  details.addEventListener('keydown', e => {
    if (e.key === 'Escape') { details.open = false; title.focus(); }
  }, {signal});
  return {
    sync(state) {
      for (const [key, control] of controls) {
        if (control.type === 'checkbox') control.checked = state[key];
        else control.value = key === 'time' && state.hour !== undefined ? 'custom' : state[key];
      }
      const solarHour = state.hour ?? PRESET_HOURS[state.time];
      hour.value = String(solarHour);
      clock.value = clockTime(solarHour);
      hour.setAttribute('aria-valuetext', clock.value);
    },
    remove() { details.remove(); }
  };
}

// A single textured panel stays readable against the dark forest and bright glass.
// The geometry and canvas are only allocated if a visitor opens the headset controls.
function createXRPanel(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const panel = new Mesh(new PlaneGeometry(PANEL_WIDTH, PANEL_HEIGHT), new MeshBasicMaterial({
    map:texture, side:DoubleSide, toneMapped:false, depthTest:false, depthWrite:false
  }));
  panel.name = 'Palace environment panel';
  panel.renderOrder = 10000;
  panel.visible = false;
  scene.add(panel);
  const spotGeometry = new RingGeometry(.005, .0085, 20);
  const spotMaterial = new MeshBasicMaterial({color:new Color('#fff2bf'), toneMapped:false, depthTest:false, depthWrite:false});
  const markers = new Group();
  for (let i = 0; i < 2; i++) {
    const dot = new Mesh(spotGeometry, spotMaterial);
    dot.visible = false; dot.renderOrder = 10001;
    markers.add(dot);
  }
  panel.add(markers);

  const eye = new Vector3(), direction = new Vector3(), origin = new Vector3();
  const inverse = new Matrix4();
  const targets = [];
  function box(x, y, width, height, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x,y,width,height,radius); ctx.fill();
  }
  function text(label, x, y, style, color, align = 'left') {
    ctx.font = style; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(label, x, y);
  }
  function button(x, y, w, h, label, selected, key, value) {
    box(x,y,w,h,6,selected ? '#e6cca0' : '#384a40');
    text(label, x+w/2, y+h/2, '600 25px system-ui, sans-serif', selected ? '#1c2c23' : '#f0ede3', 'center');
    targets.push({x,y,w,h,key,value});
  }
  function paint(state) {
    targets.length = 0;
    ctx.fillStyle = '#182820'; ctx.fillRect(0,0,WIDTH,HEIGHT);
    ctx.strokeStyle = '#8c927a'; ctx.lineWidth = 3; ctx.strokeRect(2,2,WIDTH-4,HEIGHT-4);
    text('Lighting & weather', 32, 48, '500 43px Georgia, serif', '#f4ecdc');
    button(694,20,138,56,'Done',false,'close');
    ctx.fillStyle = '#626f5d'; ctx.fillRect(32,89,800,2);
    let y = 116;
    for (const {key,label,options} of fields) {
      text(label, 32, y+30, '500 26px system-ui, sans-serif', '#e0e3d5');
      const w = 185, gap = 9;
      options.forEach(([value, title], i) => button(259 + i*(w+gap),y,w,60,title,state[key]===value && (key!=='time' || state.hour === undefined),key,value));
      y += 81;
      if (key === 'time') {
        const hour = state.hour ?? PRESET_HOURS[state.time];
        text('Solar time  ' + clockTime(hour),32,y+30,'500 24px system-ui, sans-serif','#e0e3d5');
        const x = 259, w = 573;
        box(x,y,w,60,6,'#324139');
        const gradient = ctx.createLinearGradient(x,0,x+w,0);
        for (const [t,color] of [[0,'#4a566f'],[.23,'#907f91'],[.36,'#d0bc96'],[.57,'#b5cfcc'],[.76,'#c28e73'],[.88,'#68627a'],[1,'#4a566f']]) gradient.addColorStop(t,color);
        box(x+9,y+23,w-18,14,7,gradient);
        box(x+4+(w-18)*Math.min(hour/23.9,1),y+12,10,36,5,'#fff3cb');
        targets.push({x,y,w,h:60,key:'hour'});
        y += 81;
      }
    }
    for (const {key,label} of panelEffects) {
      text(label,32,y+30,'500 26px system-ui, sans-serif','#e0e3d5');
      button(259,y,185,60,'On',state[key],key,true);
      button(453,y,185,60,'Off',!state[key],key,false);
      y += 81;
    }
    texture.needsUpdate = true;
  }
  function open(camera, state, trackedPose) {
    if (trackedPose && camera.parent) {
      camera.parent.updateWorldMatrix(true, false);
      const poseMatrix = new Matrix4().fromArray(trackedPose.matrix).premultiply(camera.parent.matrixWorld);
      eye.setFromMatrixPosition(poseMatrix);
      direction.set(0,0,-1).transformDirection(poseMatrix);
    } else {
      // Three composes its XR eye world matrices directly, without parenting them to the rig.
      const poseMatrix = (camera.cameras?.[0] ?? camera).matrixWorld;
      eye.setFromMatrixPosition(poseMatrix);
      direction.set(0,0,-1).transformDirection(poseMatrix);
    }
    direction.y = 0;
    if (direction.lengthSq() < .001) direction.set(0,0,-1);
    direction.normalize();
    panel.position.copy(eye).addScaledVector(direction,1.20);
    panel.position.y -= .12;
    panel.lookAt(eye);
    panel.updateWorldMatrix(true, false);
    inverse.copy(panel.matrixWorld).invert();
    paint(state); panel.visible = true;
  }
  function hit(controller, marker) {
    if (marker) marker.visible = false;
    if (!controller.visible) return null;
    controller.updateWorldMatrix(true, false);
    origin.setFromMatrixPosition(controller.matrixWorld).applyMatrix4(inverse);
    direction.set(0,0,-1).transformDirection(controller.matrixWorld).transformDirection(inverse);
    if (origin.z <= 0 || direction.z >= -.00001) return null;
    const t = -origin.z/direction.z;
    const x = origin.x+t*direction.x, y = origin.y+t*direction.y;
    const u = (x/PANEL_WIDTH+.5)*WIDTH, v = (.5-y/PANEL_HEIGHT)*HEIGHT;
    if (u<0 || u>WIDTH || v<0 || v>HEIGHT) return null;
    if (marker) { marker.position.set(x,y,.001); marker.visible=true; }
    const target = targets.find(r => u>=r.x && v>=r.y && u<=r.x+r.w && v<=r.y+r.h);
    if (target?.key === 'hour') {
      const fraction = Math.max(0,Math.min(1,(u-target.x-9)/(target.w-18)));
      return {key:'hour', value:Math.round(fraction * 239)/10};
    }
    return target;
  }
  return {
    open, paint,
    close() {panel.visible = false; for (const marker of markers.children) marker.visible=false;},
    point(controllers) {controllers.forEach(({controller}, i) => hit(controller, markers.children[i]));},
    pick(controller) {return hit(controller);},
    dispose() {
      panel.removeFromParent(); panel.geometry.dispose(); panel.material.dispose();
      spotGeometry.dispose(); spotMaterial.dispose(); texture.dispose();
    }
  };
}

export function createEnvironmentControls({root, scene, onChange, onOpen}) {
  const state = readPalaceEnvironment(new URL(location.href).searchParams, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const abort = new AbortController();
  state.clock = true;
  let xrPanel, open = false, thumbPressed = false;
  const desktop = createDesktopPanel(root, abort.signal, change);
  function change(key, value, commit = true) {
    if (key === 'close') { close(); return; }
    state[key] = value;
    if (key === 'time') delete state.hour;
    if (commit) {
      const url = new URL(location.href);
      writePalaceEnvironment(url.searchParams, key, value);
      history.replaceState(history.state, '', url);
      root.dispatchEvent(new CustomEvent('palace:environment', {detail:{...state}, bubbles:true}));
    }
    desktop.sync(state);
    if (open) xrPanel.paint(state);
    onChange({...state}, true, key, commit);
  }
  function close() {
    open = false; xrPanel?.close();
  }
  desktop.sync(state);
  onChange({...state}, false);
  return {
    restore(values) {
      Object.assign(state, values);
      desktop.sync(state);
      if (open) xrPanel.paint(state);
      onChange({...state}, false);
    },
    displayHour(value) {
      state.hour = value;
      desktop.sync(state);
      if (open) xrPanel.paint(state);
    },
    get isOpen() {return open;},
    updateXR(frame, camera, controllers, trackedPose) {
      let pressed = false;
      for (const source of frame?.session.inputSources ?? []) {
        if (source.handedness === 'left') pressed = !!source.gamepad?.buttons[3]?.pressed;
      }
      if (pressed && !thumbPressed) {
        if (open) close();
        else {
          if (!xrPanel) xrPanel = createXRPanel(scene);
          xrPanel.open(camera, state, trackedPose); open = true; onOpen?.();
        }
      }
      thumbPressed = pressed;
      if (open) xrPanel.point(controllers);
      return open;
    },
    selectXR(controller) {
      if (!open) return false;
      const chosen = xrPanel.pick(controller);
      if (chosen) change(chosen.key, chosen.value);
      return true;
    },
    endXR() {close(); thumbPressed = false;},
    dispose() {abort.abort(); desktop.remove(); xrPanel?.dispose();}
  };
}
