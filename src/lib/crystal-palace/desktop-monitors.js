import {browserApps} from './browser-apps.js';
import * as THREE from 'three';

const layoutKey = 'crystal-palace.personal-monitors.v1';
const aspect = 16 / 9;
export const monitorLimit = 8;
export const minDiagonal = 12, maxDiagonal = 120;
const clamped = THREE.MathUtils.clamp;

const tiles=Object.entries(browserApps).map(([id,app],i)=>({id,label:app.label,x:60+i*287,y:360,w:266,h:85}));
function idleTexture(number) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#20352e';
  ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = '#cbb88e';
  ctx.font = '28px system-ui';
  ctx.fillText('CRYSTAL PALACE', 60, 83);
  ctx.fillRect(60, 112, 840, 2);
  ctx.fillStyle = '#f5ead4';
  ctx.font = '64px Georgia, serif';
  ctx.fillText('Desktop monitor ' + number, 60, 254);
  ctx.font = '29px system-ui';
  ctx.fillText('Open in your browser', 60, 318);
  for(const tile of tiles){
    ctx.fillStyle='#354c42';ctx.fillRect(tile.x,tile.y,tile.w,tile.h);
    ctx.fillStyle='#f4e9cd';ctx.fillText(tile.label+' ↗',tile.x+19,tile.y+53);
  }
  ctx.font='23px system-ui';ctx.fillText('Select the frame for monitor controls.',60,498);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createDesktopMonitors({scene, onChange}) {
  const monitors = [];
  let selected, disposed = false, saved = true;

  function save() {
    try {
      localStorage.setItem(layoutKey, JSON.stringify(monitors.map(m => ({
        number: m.number, inches: m.inches, position: m.group.position.toArray(), yaw: m.group.rotation.y
      }))));
      saved = true;
    } catch { saved = false; }
  }

  function fitScreen(m) {
    const ratio = m.video?.videoWidth && m.video?.videoHeight ? m.video.videoWidth / m.video.videoHeight : aspect;
    m.screen.scale.set(Math.min(1, ratio / aspect), Math.min(1, aspect / ratio), 1);
  }
  function resize(m, inches) {
    m.inches = clamped(Math.round(inches), minDiagonal, maxDiagonal);
    const width = m.inches * .0254 / Math.hypot(1, 1 / aspect);
    m.group.scale.set(width, width / aspect, 1);
  }

  function create(number, inches) {
    const group = new THREE.Group();
    group.name = 'Desktop monitor ' + number;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.028, 1.05, .026),
      new THREE.MeshStandardMaterial({color: 0x776c57, metalness: .5, roughness: .35}));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0x070a09}));
    glass.position.z = .014;
    const idle = idleTexture(number);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: idle, toneMapped: false}));
    screen.position.z = .015;
    group.add(bezel, glass, screen);
    scene.add(group);
    const m = {number, group, bezel, screen, idle, pending: false};
    resize(m, inches);
    monitors.push(m);
    return m;
  }

  try {
    const rows = JSON.parse(localStorage.getItem(layoutKey) || '[]');
    for (const row of rows.slice(0, monitorLimit)) {
      if (!row || !Number.isSafeInteger(row.number) || row.number < 1 || row.number > monitorLimit ||
        monitors.some(m => m.number === row.number) || !Number.isFinite(row.inches) || !Number.isFinite(row.yaw) ||
        !Array.isArray(row.position) || row.position.length !== 3 || !row.position.every(Number.isFinite)) continue;
      const m = create(row.number, row.inches);
      m.group.position.fromArray(row.position);
      m.group.rotation.y = row.yaw;
    }
    selected = monitors[0];
  } catch { /* Storage can be unavailable in a private browser. */ }

  function position(m, eye, direction, spread = false) {
    const yaw = Math.atan2(-direction.x, -direction.z);
    m.group.position.copy(eye).addScaledVector(direction, 1.5);
    if (spread) {
      const center = m.group.position.clone();
      const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const neighbors = monitors.filter(other => other !== m);
      // Alternate sides so a group of monitors faces the same workstation.
      for (let slot = 1; neighbors.some(other => other.group.position.distanceTo(m.group.position) < .55); slot++) {
        const offset = Math.ceil(slot / 2) * (slot % 2 ? .8 : -.8);
        m.group.position.copy(center).addScaledVector(right, offset);
      }
    }
    m.group.rotation.y = yaw;
    m.group.updateMatrixWorld(true);
    save();
  }
  function stop(m) {
    if (!m.stream) return;
    const {stream, video, texture} = m;
    m.stream = m.video = m.texture = null;
    video.onresize = null;
    video.pause();
    video.srcObject = null;
    for (const track of stream.getTracks()) track.stop();
    m.screen.material.map = m.idle;
    m.screen.material.needsUpdate = true;
    texture.dispose();
    fitScreen(m);
  }
  function remove(m) {
    monitors.splice(monitors.indexOf(m), 1);
    // A source can be removed while the new video's first frame is still loading.
    m.cancelPreview?.();
    stop(m);
    m.group.removeFromParent();
    for (const mesh of m.group.children) { mesh.material.dispose(); mesh.geometry.dispose(); }
    m.idle.dispose();
    if (selected === m) selected = monitors[0];
  }
  async function share(m) {
    m.pending = true;
    let incoming, video, installed = false;
    try {
      incoming = await navigator.mediaDevices.getDisplayMedia({video: true, audio: true, selfBrowserSurface: 'exclude'});
      if (disposed || !monitors.includes(m)) return '';
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = incoming;
      m.cancelPreview = () => {
        video.pause();
        video.srcObject = null;
        for (const track of incoming.getTracks()) track.stop();
      };
      await video.play();
      const track = incoming.getVideoTracks()[0];
      if (disposed || !monitors.includes(m) || track?.readyState !== 'live') return 'Sharing ended.';
      const texture = new THREE.VideoTexture(video);
      texture.colorSpace = THREE.SRGBColorSpace;
      stop(m);
      Object.assign(m, {video, texture, stream: incoming});
      installed = true;
      m.screen.material.map = texture;
      m.screen.material.needsUpdate = true;
      video.onresize = () => fitScreen(m);
      fitScreen(m);
      track.addEventListener('ended', () => {
        if (m.stream === incoming) { stop(m); onChange(); }
      }, {once: true});
      return 'Sharing on monitor ' + m.number + '. Use your PC keyboard and mouse in the source window.';
    } catch (error) {
      return error?.name === 'NotAllowedError' ? 'Screen sharing was cancelled or denied.' : 'Could not display that source. Try another tab or window.';
    } finally {
      m.pending = false;
      m.cancelPreview = null;
      if (!installed) {
        if (video) { video.pause(); video.srcObject = null; }
        for (const track of incoming?.getTracks() || []) track.stop();
      }
      if (!disposed) onChange();
    }
  }

  return {
    state() {
      return {count: monitors.length, number: selected?.number, inches: selected?.inches,
        sharing: !!selected?.stream, pending: !!selected?.pending, saved,
        canCapture: typeof navigator.mediaDevices?.getDisplayMedia === 'function',
        hasAudio: !!selected?.stream?.getAudioTracks().length, sound: selected?.video?.muted === false};
    },
    pick(ray, blocked, openApp) {
      const hit = ray.intersectObjects(monitors.map(m => m.bezel), false)[0];
      if (!hit || hit.distance > 5 || blocked?.(ray.ray.origin, ray.ray.direction, hit.distance - .025)) return false;
      selected = monitors.find(m => m.bezel === hit.object);
      if(openApp&&!selected.stream){
        const uv=ray.intersectObject(selected.screen,false)[0]?.uv;
        if(uv){
          const x=uv.x*960,y=(1-uv.y)*540;
          const tile=tiles.find(t=>x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h);
          if(tile){openApp(tile.id);return 'app';}
        }
      }
      return true;
    },
    act(action, eye, direction, inVR) {
      if (action === 'add' && monitors.length < monitorLimit) {
        let number = 1;
        while (monitors.some(m => m.number === number)) number++;
        selected = create(number, 32);
        position(selected, eye, direction, true);
        if (inVR) return {close: true};
      }
      if (!selected) return {};
      if (action === 'next') selected = monitors[(monitors.indexOf(selected) + 1) % monitors.length];
      if (action === 'move') {
        position(selected, eye, direction);
        if (inVR) return {close: true};
      }
      if (action.startsWith('size-')) {
        const size = action.slice(5);
        resize(selected, size === 'up' ? selected.inches + 1 : size === 'down' ? selected.inches - 1 : Number(size));
        save();
      }
      if (action === 'share' && !inVR && navigator.mediaDevices?.getDisplayMedia && !selected.pending) return {promise: share(selected)};
      if (action === 'stop') stop(selected);
      if (action === 'sound' && selected.video) selected.video.muted = !selected.video.muted;
      if (action === 'remove') { remove(selected); save(); }
      return {};
    },
    dispose() { disposed = true; for (const m of [...monitors]) remove(m); }
  };
}
