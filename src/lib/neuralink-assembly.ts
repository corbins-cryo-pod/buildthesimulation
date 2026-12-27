// Exploded editorial illustration, separately authored from the device registry.
// The six functional groups follow Neuralink's PRIME update, figure 1. Coordinates
// use arbitrary display units. No measurement, mask or export uses these shapes.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;

function buildLayers() {
  const layers = Array.from({ length: 6 }, () => new T.Group());
  const [cover, coil, cell, board, flex, base] = layers;
  const finish = (color: number, metalness = .2, roughness = .45) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
  const pearl = finish(0xb1bcc0, .32, .25);
  const lens = finish(0xe5f0ee, .08, .18);
  lens.transparent = true;
  lens.opacity = .32;
  lens.depthWrite = false;
  const titanium = finish(0xabaeac, .88, .32);
  const silver = finish(0xedebe6, .9, .21);
  const gold = finish(0xe2ae55, .78, .28);
  const wire = finish(0xd87749, .8, .32);
  const graphite = finish(0x25272a, .48, .4);
  const carbon = finish(0x34373a, .25, .32);
  const pcb = finish(0xe6decb, .15, .52);
  const tape = finish(0xb8cfc6, .41, .28);
  const leads = finish(0xb0a584, .5, .26);

  function part(group: T.Group, shape: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    const mesh = new T.Mesh(shape, mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function disk(group: T.Group, r: number, y: number, h: number, mat: T.Material, r2 = r) {
    return part(group, new T.CylinderGeometry(r, r2, h, 96), mat, 0, y, 0);
  }
  function rim(group: T.Group, r: number, y: number, gauge: number, mat: T.Material) {
    part(group, new T.TorusGeometry(r, gauge, 10, 100), mat, 0, y, 0).rotation.x = Math.PI / 2;
  }
  function block(group: T.Group, x: number, y: number, z: number, w: number, h: number, d: number, mat: T.Material, angle = 0) {
    part(group, new T.BoxGeometry(w, h, d), mat, x, y, z).rotation.y = angle;
  }

  // Rounded cover flange, recessed window and four actual through-holes.
  const flange = new T.Shape();
  for (let i = 0; i <= 192; ++i) {
    const angle = i * tau / 192;
    const radius = 10.35 + 1.83 * Math.pow(Math.sin(2 * angle), 12);
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) flange.moveTo(x,y);
    else flange.lineTo(x,y);
  }
  function hole(x: number, y: number, r: number) {
    const path = new T.Path();
    path.absarc(x, y, r, 0, tau, true);
    flange.holes.push(path);
  }
  hole(0,0,8.35);
  for (const x of [-7.48, 7.48]) for (const z of [-7.48, 7.48]) {
    hole(x,z,.7);
    const bushing = part(cover, new T.TorusGeometry(.74, .085, 8, 40), titanium, x, .49, z);
    bushing.rotation.x = Math.PI / 2;
  }
  const ring = new T.ExtrudeGeometry(flange, {depth:.52, bevelSegments:5, bevelThickness:.22, bevelSize:.19});
  ring.rotateX(-Math.PI/2);
  part(cover,ring,pearl,0,-.26,0);
  disk(cover,8.18,.1,.65,lens);
  rim(cover,8.33,.47,.15,silver);
  rim(cover,9.88,-.48,.24,titanium);
  // Thin outer skirt continues around the three inner assemblies.
  part(cover,new T.CylinderGeometry(10.0,9.92,5.85,96,1,true),lens,0,-3.35,0);
  rim(cover,9.92,-6.26,.09,titanium);

  // Winding exposed above a ferrite-backed disc, to show the coupling principle.
  disk(coil,9.65,-.43,1.03,graphite,9.4);
  disk(coil,9.55,.11,.14,carbon);
  rim(coil,9.4,.20,.17,graphite);
  const turns: T.Vector3[] = [];
  for (let i = 0; i <= 2048; i++) {
    const t = i / 2048, a = 23 * tau * t, r = 3.26 + 5.79 * t;
    turns.push(new T.Vector3(r*Math.cos(a),.25,r*Math.sin(a)));
  }
  part(coil,new T.TubeGeometry(new T.CatmullRomCurve3(turns),2048,.106,6,false),wire,0,0,0);
  disk(coil,3,.23,.25,graphite);
  rim(coil,3.01,.29,.055,gold);
  for (const z of [-.45,.45]) block(coil,8.93,.43,z,1.3,.09,.53,gold);

  disk(cell,9.45,-1.15,.52,graphite);
  disk(cell,8.42,.12,2.74,titanium);
  disk(cell,8.32,1.54,.18,silver);
  disk(cell,7.86,1.66,.09,titanium);
  rim(cell,8.22,1.58,.17,silver);
  rim(cell,8.57,1.32,.13,graphite);
  rim(cell,9.30,1.44,.21,gold);
  rim(cell,9.36,-1.04,.1,gold);
  for(let i=0;i<24;i++) {
    const a = i*tau/24, x=Math.sin(a), z=Math.cos(a);
    block(cell,8.96*x,.06,8.96*z,2.3,2.35,.38,carbon,a);
    if(i%3 === 2) {
      block(cell,9.25*x,.23,9.25*z,1.23,1.47,.25,graphite,a);
    } else {
      for (const y of [-.53,0,.53]) {
        block(cell,9.25*x,y,9.25*z,1.36,.25,.21,titanium,a);
        block(cell,9.38*x,y,9.38*z,.77,.25,.11,graphite,a);
      }
    }
  }

  // Representation of board-level routing, traces and package terminations.
  disk(board,9.4,-.23,.38,pcb);
  rim(board,9.38,-.21,.09,gold);
  for(let i=0;i<104;i++) {
    const a=i*tau/104,x=Math.sin(a),z=Math.cos(a);
    block(board,8.82*x,0,8.82*z,.11,.06,.56,gold,a);
    if(i%3) block(board,6.37*x,-.01,6.37*z,.047,.04,4.5,leads,a);
    block(board,8.85*x,-.46,8.85*z,.22,.07,.47,gold,a);
  }
  function chip(x: number, z: number, w: number, d: number, pins: number) {
    block(board,x,.17,z,w+.09,.24,d+.09,titanium);
    block(board,x,.4,z,w,.44,d,graphite);
    block(board,x,.63,z,w-.18,.04,d-.18,carbon);
    for (const edge of [-1,1]) {
      for(let i=0;i<pins;i++) {
        const t=(i+.5)/pins-.5;
        block(board,x+t*w,.09,z+(d/2+.17)*edge,.135,.19,.42,silver);
        block(board,x+(w/2+.17)*edge,.09,z+t*d,.42,.19,.125,silver);
      }
    }
    block(board,x-w*.31,.67,z-d*.31,.18,.03,.18,silver);
  }
  chip(0,0,4.52,3.9,12);
  for (const edge of [-1,1]) {
    chip(5.48*edge,0,3.17,4.5,10);
    chip(0,5.56*edge,3.86,2.93,8);
    for(const end of [-1,1]) {
      chip(edge*4.3,end*4.8,1.64,1.96,5);
      for(let i=0;i<4;i++) {
        const x=(6.06+i*.46)*edge,z=3.95*end;
        block(board,x,.12,z,.32,.28,1.19,silver);
        block(board,x,.16,z,.34,.26,.61,graphite);
      }
      for(let i=0;i<4;i++) block(board,edge*(2.68+i*.39),.105,end*6.64,.2,.2,1.17,gold);
    }
  }

  // Connector at the lower face of the board, curved flex and separate ribbons.
  block(flex,.1,0,0,11,.18,10,tape);
  for(let i=0;i<16;i++) {
    const z=(i-7.5)*.56;
    block(flex,-.4,.115,z,9.4,.026,.075,gold);
    for(const x of [-4.32,-2.29,.72,2.94]) block(flex,x,.142,z,1.46,.035,.39,gold);
  }
  function strip(center: number, width: number, start: number, end: number, mat: T.Material) {
    const vertices: number[] = [], indices: number[] = [];
    for(let i=0;i<=36;i++) {
      const x=start+(end-start)*i/36;
      const bend = T.MathUtils.smootherstep(x,9.5,24);
      const v = T.MathUtils.smootherstep(x,15,31);
      for (const side of [-.5,.5]) {
        const z=center+side*width;
        vertices.push(x,5.34*bend+z*.22*v-.95*v, z*(1+.54*v)-2.7*bend);
      }
      const j=i*2;
      if(i) indices.push(j-2,j-1,j,j,j-1,j+1);
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals();
    part(flex,geo,mat,0,0,0);
  }
  strip(0,9.6,5,14,tape);
  for(let i=0;i<64;i++) strip((i-31.5)*.15,.114,14,30, i%4 ? leads : titanium);

  disk(base,9.88,.02,.45,pearl,9.66);
  disk(base,8.42,.28,.1,titanium);
  rim(base,9.49,.25,.24,silver);
  rim(base,9.46,-.22,.13,titanium);
  block(base,7.57,.35,0,3.96,.14,8,pearl);

  // Batch each finish separately so intricate tracks cost only a few draw calls.
  for (const group of layers) {
    const batches = new Map<T.Material,T.BufferGeometry[]>();
    for (const p of [...group.children]) {
      if (!(p instanceof T.Mesh) || p.material.transparent) continue;
      p.updateMatrix();
      const geo = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
      geo.applyMatrix4(p.matrix);
      geo.deleteAttribute('uv');
      if (!batches.has(p.material)) batches.set(p.material, []);
      batches.get(p.material)!.push(geo);
      group.remove(p);
      if(geo !== p.geometry) p.geometry.dispose();
    }
    for (const [mat, shapes] of batches) {
      group.add(new T.Mesh(mergeGeometries(shapes), mat));
      shapes.forEach(geo => geo.dispose());
    }
  }
  return layers;
}

export function mountAssembly(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const stage = canvas.parentElement!;
  const panel = root.querySelector<HTMLElement>('[data-interactive]')!;
  const poster = root.querySelector<HTMLElement>('.poster')!;
  const slider = root.querySelector<HTMLInputElement>('input[type=range]')!;
  const key = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-layer]'));
  const caption = root.querySelector<HTMLElement>('.n1-info')!;
  const intro = caption.textContent;
  const all = root.querySelector<HTMLButtonElement>('[data-all]')!;
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .91;
  const scene = new T.Scene();
  const studio = new RoomEnvironment();
  const lights = new T.PMREMGenerator(renderer);
  const env = lights.fromScene(studio,0,.1,100,{size:64});
  scene.environment = env.texture;
  scene.environmentIntensity = .85;
  lights.dispose();
  studio.dispose();
  const light = new T.DirectionalLight(0xfff4dc, 1.85);
  light.position.set(-4,7,3);
  const rim = new T.DirectionalLight(0xd8e6ff, 1.4);
  rim.position.set(4,2,-5);
  const parts = buildLayers();
  scene.add(...parts, light, rim, new T.HemisphereLight(0xfff8ed,0xb4a08a,.45));

  const camera = new T.OrthographicCamera(-32,32,32,-32,.05,250);
  const orbit = new OrbitControls(camera,canvas);
  orbit.enablePan = false;
  orbit.minZoom = .56;
  orbit.maxZoom = 5;
  orbit.rotateSpeed = .8;
  orbit.zoomSpeed = .72;
  const closed = [3.95,3.05,.35,-1.82,-2.55,-3.18];
  const exploded = [28.3,15.6,5,-5.6,-16.3,-27];
  let active = -1;
  // Coalesce camera, resize and slider events into at most one draw per frame.
  let pending = 0;
  function paint() {
    if (pending) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      renderer.render(scene,camera);
    });
  }
  function layout() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    const opening = Number(slider.value)/100;
    parts.forEach((piece, i) => {
      piece.visible = active < 0 || active === i;
      piece.position.y = active < 0 ? T.MathUtils.lerp(closed[i],exploded[i],opening) : 0;
      key[i].setAttribute('aria-pressed',String(i === active));
    });
    const full = active === -1;
    all.setAttribute('aria-pressed',String(full));
    const length = full ? 49 : active === 4 ? 43 : active === 0 ? 27 : 23;
    const height = full ? 32 + opening*33 : active === 4 ? 30 : 25;
    const view = Math.max(height, length*h/w);
    camera.top = view/2;
    camera.bottom = -view/2;
    camera.left = -view*w/(2*h);
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    const center = new T.Vector3(full ? Math.max(2,33.8-camera.right) : active === 4 ? 12 : 0, active === 0 ? -2 : active === 4 ? 2 : 0, 0);
    camera.position.sub(orbit.target).add(center);
    orbit.target.copy(center);
    orbit.update();
    paint();
  }
  function inspect(i: number) {
    active = i;
    caption.textContent = key[i]?.dataset.info || intro;
    camera.zoom = 1;
    camera.position.set(26, i < 0 ? 30 : 80, 88).add(orbit.target);
    layout();
  }
  function zoom(factor: number) {
    camera.zoom = T.MathUtils.clamp(camera.zoom*factor,orbit.minZoom,orbit.maxZoom);
    camera.updateProjectionMatrix();
    paint();
  }
  function reset() { slider.value = '100'; inspect(-1); }
  const events = new AbortController();
  const options = {signal:events.signal};
  key.forEach((button,i) => button.addEventListener('click',()=>inspect(active===i ? -1 : i),options));
  root.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach(b=>b.addEventListener('click',()=>zoom(Number(b.dataset.zoom)),options));
  all.addEventListener('click',()=>inspect(-1),options);
  root.querySelector('[data-reset]')!.addEventListener('click',reset,options);
  slider.addEventListener('input',()=>active<0 ? layout() : inspect(-1),options);
  canvas.addEventListener('keydown',(event)=>{
    const v = camera.position.clone().sub(orbit.target);
    const angle = new T.Spherical().setFromVector3(v);
    switch(event.key) {
      case 'ArrowLeft': angle.theta -= .15; break;
      case 'ArrowRight': angle.theta += .15; break;
      case 'ArrowUp': angle.phi -= .12; break;
      case 'ArrowDown': angle.phi += .12; break;
      case '+': case '=': zoom(1.25); break;
      case '-': zoom(.8); break;
      case 'Home': reset(); event.preventDefault(); return;
      default: return;
    }
    event.preventDefault();
    angle.phi = T.MathUtils.clamp(angle.phi,.01,Math.PI-.01);
    camera.position.setFromSpherical(angle).add(orbit.target);
    orbit.update();
  },options);

  const resize = new ResizeObserver(() => {
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    layout();
  });
  function dispose() {
    events.abort();
    cancelAnimationFrame(pending);
    resize.disconnect();
    orbit.removeEventListener('change', paint);
    orbit.dispose();
    const materials = new Set<T.Material>();
    scene.traverse(object=>{
      if (object instanceof T.Mesh) {
        object.geometry.dispose();
        materials.add(object.material);
      }
    });
    materials.forEach(mat=>mat.dispose());
    env.dispose();
    renderer.dispose();
  }
  function fallback() {
    panel.hidden = true;
    poster.hidden = false;
    root.querySelector<HTMLElement>('[data-scope]')!.hidden = true;
    root.querySelector<HTMLElement>('[data-fallback]')!.hidden = false;
    dispose();
  }
  canvas.addEventListener('webglcontextlost',fallback,options);
  window.addEventListener('pagehide',e=>{if(!e.persisted) dispose()},options);
  orbit.addEventListener('change',paint);
  poster.hidden = true;
  panel.hidden = false;
  root.querySelector<HTMLElement>('[data-scope]')!.hidden = false;
  try {
    reset();
    resize.observe(stage);
  } catch {
    fallback();
  }
}
