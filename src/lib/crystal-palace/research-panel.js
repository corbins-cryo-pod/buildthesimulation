import * as THREE from 'three';
import { atlasCenters } from './neural-atlas-geometry.js';
import { potentialMap, valueAt } from './research-plate.js';
import { inspectPlacement } from './research-notebook.js';
import { drawingKey, origins, runReviewLabel } from './research-traveler.js';
import { createPageTurn } from './research-page-turn.js';

// Physical width is independent of canvas resolution. All hit regions are
// measured on the canvas, including after the panel is scaled or folded.
const W = 1280, H = 928, STRIP = 96, WIDTH = 1.02;
const designs = {
  cuff: 'Surface cuff', intrafascicular: 'Intrafascicular', sieve: 'Sieve', microchannel: 'Microchannel'
};
const stageNames = { design: 'Design', fabricated: 'Fabricated', inspected: 'Inspected' };
const colors = {
  ink: '#151d20', paper: '#fff2da', secondary: '#c3c3b5', muted: '#a0aba9',
  brass: '#dfbf83', target: '#ffcf72', rival: '#ff998f', fiber: '#a5ded2',
  panel: '#20292b', edge: '#617070', dark: '#121b1d'
};
const clamp = THREE.MathUtils.clamp;
const peak = n => n === 0 ? '0' : n.toPrecision(3);
const cuffAngle = setup => setup.design === 'cuff' ? '   ·   ' + setup.angle + '°' : '';
const placement = s => 'C1 shift ' + s.offset + ' µm' + cuffAngle(s);
function gapLabel(value) {
  const gap = Math.abs(value);
  const amount = gap && gap < .05 ? '<0.05' : gap.toFixed(1);
  return amount + ' µm ' + (value < 0 ? 'overlap' : 'clearance');
}
const when = t => {
  const d = new Date(t);
  return Number.isNaN(+d) ? '' : d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  });
};

const guide = [
  ['One nerve, two contacts',
    'Choose Design and select a target on the cross-section. The gold ring follows that fiber. Use the target buttons for fine selection. Rose marks the other fiber with the highest positive membrane voltage change.\n' +
    'Pin a reference on the Pulse page, then change one setting. The cuff and intrafascicular layouts share anatomy. The sieve and microchannel rearrange fibers by assumption.'],
  ['Inspect the drawing',
    'Cuff rotation moves both contacts clockwise for positive angles. The horizontal offset then moves C1 alone. Use the brass track to shift quickly or the end buttons for fine steps.\n' +
    'Choose Specimens, then Foundry. Visit 01-01 for mask review and 05-02 to check the gap to C1. Use the specimen button on each operator panel.\n' +
    'Overlap means the drawings intersect. The checks use virtual geometry. They do not measure a physical sample.'],
  ['Reading a field',
    'C1 sinks current for one rectangular pulse. Its return is the other cuff contact, an optional opposite microchannel contact, or a remote point at infinity. The conductor is uniform and unbounded.\n' +
    'Field shows extracellular voltage at the center plane during the pulse. Blue is negative and amber is positive. Each view uses its own square-root scale. Compare numeric bounds.'],
  ['Reading a response',
    'The graph follows the site on each passive fiber with the highest positive change in membrane voltage. A larger peak cannot tell you which fiber fires. The model has no active ion channels.\n' +
    'Select a time on the graph to freeze the projection. One millisecond plays over four seconds. Use Zero drive to check that the field and responses vanish.'],
  ['Keeping a record',
    'Save a run after inspection. In the notebook, Compare pins that run as a dashed reference. Restore loads its settings and preserves the saved entry. Use Project in room to inspect both models.\n' +
    'This browser keeps the notebook locally. Leave VR and use the desktop notebook to write notes or export a copy.']
];

/**
 * The experiment owns the state and all mutations. This panel only retains
 * transient presentation (tab, page, grip and docking) between redraws.
 */
export function createResearchPanel({ scene, dispatch }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const frame = new THREE.Group();
  frame.name = 'Nerve bench • XR instrument';
  frame.visible = false;
  scene.add(frame);

  // A floating instrument remains legible over a bright room. Disabling depth
  // writes also prevents the plane from cutting holes in a glass projection.
  function part(name, geometry, options, order) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      depthTest: false, depthWrite: false, toneMapped: false, transparent: true, ...options
    }));
    mesh.name = name;
    mesh.renderOrder = 2050 + order;
    frame.add(mesh);
    return mesh;
  }
  const face = part('Nerve bench controls', new THREE.PlaneGeometry(WIDTH, WIDTH * H / W), { map: texture }, 0);
  const highlight = part('Control focus', new THREE.PlaneGeometry(1, 1), {
    color: colors.target, opacity: .19
  }, 1);
  const cursor = part('Ray cursor', new THREE.CircleGeometry(.006, 20), { color: '#ffffff' }, 2);
  cursor.visible = highlight.visible = false;
  const scale = WIDTH / W;
  const inverse = new THREE.Matrix4(), desired = new THREE.Matrix4(), relative = new THREE.Matrix4();
  const hitRay = new THREE.Ray();
  const pose = new THREE.Object3D();
  const position = new THREE.Vector3(), orientation = new THREE.Quaternion();
  const controls = [];
  let map, mappedResult, readingNote = false, page = 0;
  let leaf, turning = 0;
  let view, camera, owner, tab = 0, specimenPage = 0, runPage = 0, runId;
  let checkPage = 0, checkIndex = -1;
  let folded = false, follow = false, projected = false, size = 1, disposed = false;

  function setWorld(matrix) {
    scene.updateWorldMatrix(true, false);
    inverse.copy(scene.matrixWorld).invert().multiply(matrix).decompose(frame.position, frame.quaternion, frame.scale);
    frame.updateWorldMatrix(false, true);
  }
  function place(center = false) {
    if (!camera) return;
    camera.getWorldPosition(position);
    camera.getWorldQuaternion(orientation);
    pose.quaternion.copy(orientation);
    // At the projector, dock below the specimen so the transverse face is
    // unobstructed. Keep the full instrument in view when head-following.
    const dockLow = projected && !follow && !center;
    pose.rotateY(center ? 0 : dockLow ? .10 : follow ? .14 : .30);
    pose.rotateX(center ? -.07 : dockLow ? -.60 : follow ? -.26 : -.19);
    pose.position.set(0, 0, -1.13).applyQuaternion(pose.quaternion).add(position);
    pose.scale.setScalar(size);
    pose.updateMatrix();
    setWorld(pose.matrix);
  }
  function resize(delta) {
    const next = clamp(Math.round(100 * (size + delta)) / 100, .65, 1.45);
    frame.scale.multiplyScalar(next / size);
    size = next;
    frame.updateWorldMatrix(false, true);
    draw();
  }
  function open(nextCamera, hasProjection = false, openFoundry = false) {
    if (disposed) return;
    camera = nextCamera;
    projected = hasProjection && !openFoundry;
    if (openFoundry) {
      tab = 5;
      readingNote = false;
    }
    frame.visible = true;
    owner = null;
    folded = false;
    place(openFoundry);
    draw();
  }
  function clearHover() {
    highlight.visible = cursor.visible = false;
  }
  function close() {
    cancelPage();
    clearHover();
    owner = camera = null;
    frame.visible = false;
  }
  function paint(next) {
    if (disposed) return;
    if (next.runs?.at(-1)?.id !== view?.runs?.at(-1)?.id) {
      runPage = 0;
      readingNote = false;
      runId = next.runs?.at(-1)?.id;
    }
    if (next.activeId !== view?.activeId) {
      const index = next.specimens.findIndex(s => s.id === next.activeId);
      specimenPage = index < 0 ? 0 : Math.floor((next.specimens.length - 1 - index) / 4);
      checkPage = 0;
      checkIndex = -1;
    }
    view = next;
    draw();
  }
  function tracked(space) {
    for (let node = space; node; node = node.parent) if (!node.visible) return false;
    return !!space;
  }
  function tick(nextCamera) {
    if (!frame.visible) return;
    if (nextCamera) camera = nextCamera;
    if (owner) {
      if (!tracked(owner)) { endGrip(owner, true); return; }
      if (turning) { leaf.update(owner); return; }
      owner.updateWorldMatrix(true, false);
      setWorld(desired.multiplyMatrices(owner.matrixWorld, relative));
    } else if (follow) {
      place();
    }
  }
  function locate(ray) {
    if (!frame.visible || !ray) return null;
    frame.updateWorldMatrix(true, false);
    hitRay.copy(ray).applyMatrix4(inverse.copy(frame.matrixWorld).invert());
    if (hitRay.direction.z >= -1e-6 || hitRay.origin.z < 0) return null;
    const p = hitRay.at(-hitRay.origin.z / hitRay.direction.z, position);
    const x = p.x / scale + W / 2, y = H / 2 - p.y / scale;
    if (x < 0 || x > W || y < 0 || y > (folded ? STRIP : H)) return null;
    // Tiny fibers share borders, so choose the closest center instead of
    // whichever circle happens to have been drawn last.
    let best, d2 = Infinity;
    for (const control of controls) {
      const dx = x - control.x, dy = y - control.y;
      if (dx < 0 || dy < 0 || dx > control.w || dy > control.h) continue;
      const d = (dx - control.w / 2) ** 2 + (dy - control.h / 2) ** 2;
      if (control.circle && d > (control.w / 2) ** 2) continue;
      if (d < d2) { d2 = d; best = control; }
    }
    return { x, y, control: best };
  }
  function hover(ray) {
    clearHover();
    const hit = locate(ray);
    if (!hit) return false;
    if (!owner) {
      cursor.visible = true;
      cursor.position.set((hit.x - W / 2) * scale, (H / 2 - hit.y) * scale, .003);
      const a = hit.control;
      if (a) {
        highlight.position.set((a.x + a.w / 2 - W / 2) * scale, (H / 2 - a.y - a.h / 2) * scale, .001);
        highlight.scale.set(a.w * scale, a.h * scale, 1);
        highlight.visible = true;
      }
    }
    return true;
  }
  function select(ray) {
    if (turning) return true;
    const hit = locate(ray);
    if (!hit) return false;
    if (!owner) hit.control?.action(hit);
    // Inert portions also absorb triggers so equipment behind the panel
    // can't fire and a miss between controls never starts a teleport.
    return true;
  }
  function startGrip(ray, space) {
    if (turning) return true;
    const hit = locate(ray);
    if (!hit) return false;
    if (owner || !tracked(space)) return true;
    if (hit.control?.step) {
      owner = space;
      turning = hit.control.step;
      leaf ??= createPageTurn(frame, canvas, scale);
      leaf.begin(turning, space);
      draw(true);
      return true;
    }
    space.updateWorldMatrix(true, false);
    relative.copy(space.matrixWorld).invert().multiply(frame.matrixWorld);
    owner = space;
    follow = false;
    draw();
    return true;
  }
  function cancelPage() {
    if (!turning) return;
    leaf.hide();
    turning = 0;
    owner = null;
  }
  function endGrip(space, cancel = false) {
    if (!owner || (space && owner !== space)) return false;
    if (turning) {
      if (!cancel && tracked(space) && leaf.update(space)) page += turning;
      cancelPage();
      draw();
    }
    owner = null;
    return true;
  }
  function dispose() {
    if (disposed) return;
    close();
    leaf?.dispose();
    frame.removeFromParent();
    for (const child of frame.children) {
      child.geometry.dispose();
      child.material.dispose();
    }
    texture.dispose();
    controls.length = 0;
    map = mappedResult = view = null;
    disposed = true;
  }

  // Technical plate primitives. Hover and tracked motion use separate meshes
  // so a moving controller never triggers a full texture upload.
  function box(x, y, w, h, fill, stroke) {
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) {
      ctx.strokeStyle = stroke; ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  function line(points, color, width = 2) {
    ctx.beginPath();
    for (const [i, p] of points.entries()) {
      if (i) ctx.lineTo(...p);
      else ctx.moveTo(...p);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(x, y, r, fill, stroke, width = 2) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
  }
  function text(value, x, y, maxWidth, size = 26, color = colors.paper, align = 'left', font = 'normal') {
    ctx.font = font === 'book' ? size + 'px Georgia, serif' :
      (font === 'bold' ? 'bold ' : '') + size + 'px Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    let s = String(value ?? '');
    if (ctx.measureText(s).width > maxWidth) {
      let low = 0, high = s.length;
      while (low + 1 < high) {
        const mid = (low + high) >> 1;
        if (ctx.measureText(s.slice(0, mid) + '…').width > maxWidth) high = mid;
        else low = mid;
      }
      s = s.slice(0, low) + '…';
    }
    ctx.fillText(s, x, y);
  }
  function button(x, y, w, h, label, action, { selected, detail, primary, disabled } = {}) {
    const accent = primary || selected;
    const fill = disabled ? '#232c2d' : primary ? colors.brass : selected ? '#4b4840' : '#303c3e';
    const ink = disabled ? '#91a09f' : primary ? colors.ink : selected ? colors.target : colors.paper;
    box(x, y, w, h, fill, accent && !disabled ? colors.brass : colors.edge);
    if (selected) box(x, y, 7, h, colors.brass);
    if (detail) {
      text(label, x + 21, y + h * .32, w - 36, 27, ink, 'left', 'bold');
      text(detail, x + 21, y + h * .7, w - 36, 23, colors.secondary);
    } else {
      text(label, x + w / 2, y + h / 2 + 1, w - 12, 27, ink, 'center', 'bold');
    }
    if (!disabled) controls.push({ x, y, w, h, action });
  }
  function header() {
    box(0, 0, W, H, colors.panel, colors.brass);
    box(7, 7, W - 14, STRIP - 14, colors.dark);
    for (let i = 0; i < 3; i++) box(26 + i * 7, 27, 2, 43, colors.brass);
    text('Nerve bench', 60, 34, 270, 39, colors.paper, 'left', 'book');
    text('GRIP TO MOVE', 62, 71, 245, 21, colors.brass, 'left', 'bold');
    button(335, 16, 72, 64, '−', () => resize(-.1), { disabled: size <= .65 });
    text(Math.round(size * 100) + '%', 463, 49, 104, 25, colors.secondary, 'center');
    button(520, 16, 72, 64, '+', () => resize(.1), { disabled: size >= 1.45 });
    button(610, 16, 183, 64, follow ? 'Pin in room' : 'Follow me', () => {
      follow = !follow;
      if (follow) place();
      draw();
    }, { selected: follow });
    button(806, 16, 164, 64, 'Recenter', () => { follow = false; place(true); draw(); });
    button(983, 16, 127, 64, folded ? 'Unfold' : 'Fold', () => { folded = !folded; draw(); });
    button(1123, 16, 128, 64, 'Close', () => { close(); dispatch('close'); });
    const fraction = folded ? STRIP / H : 1;
    texture.repeat.y = fraction;
    texture.offset.y = 1 - fraction;
    face.scale.y = fraction;
    face.position.y = H * scale * (1 - fraction) / 2;
    if (folded) return;
    ['01   Design', '02   Specimens', '03   Pulse', '04   Notebook', 'Handbook'].forEach((name, i) => {
      button(30 + 246 * i, 103, 235, 70, name, () => {
        tab = i;
        readingNote = false;
        page = 0;
        draw();
      }, { selected: tab === i || (i === 1 && tab >= 5) });
    });
  }
  function stepper(x, y, width, title, label, previous, next, min = false, max = false) {
    box(x, y, width, 80, colors.dark, colors.edge);
    button(x, y, 80, 80, '−', previous, { disabled: min });
    button(x + width - 80, y, 80, 80, '+', next, { disabled: max });
    text(title, x + width / 2, y + 22, width - 178, 21, colors.secondary, 'center');
    text(label, x + width / 2, y + 56, width - 178, 30, colors.paper, 'center', 'bold');
  }
  function adjust(x, y, width, title, field, unit, step, low, high) {
    const n = view.result.setup[field];
    const change = sign => () => dispatch('set', {
      [field]: clamp(Math.round((n + sign * step) * 1000) / 1000, low, high)
    });
    stepper(x, y, width, title, n + (unit === '°' ? '' : ' ') + unit, change(-1), change(1), n <= low, n >= high);
    // Ray-select the brass track for coarse adjustments, then fine-tune
    // using the large end buttons, even with an unsteady pointing ray.
    const start = x + 103, span = width - 206;
    const knob = start + span * (n - low) / (high - low);
    box(start, y + 75, span, 4, colors.edge);
    box(start, y + 75, knob - start, 4, colors.brass);
    box(knob - 5, y + 70, 10, 14, colors.target);
    controls.push({ x: x + 82, y: y + 43, w: width - 164, h: 43, action(hit) {
      const distance = clamp((hit.x - start) / span, 0, 1) * (high - low);
      const next = low + Math.round(distance / step) * step;
      dispatch('set', { [field]: clamp(Math.round(next * 1000) / 1000, low, high) });
    } });
  }
  function section(foundry = false) {
    const { fibers, target, rival, contacts, setup } = view.result;
    const paths = contacts.filter(c => !c.remote && c.path.length);
    const u = 1.35;
    const px = x => 303 + u * x, py = y => 435 + u * y;
    const { design } = setup;
    const isField = view.layer === 'field', isResponse = view.layer === 'response';
    // Keep the section stationary as C1 translates. Animating the hologram
    // never forces texture uploads here. Auto mode shows the target peak.
    const time = view.phase == null ? target.peakTime : view.phase * view.result.times.at(-1);
    const max = Math.max(target.score, rival.score);
    box(30, 197, 546, 424, colors.dark, colors.edge);
    text('Pick a fiber', 54, 231, 178, 27, colors.paper, 'left', 'bold');
    line([[413, 231], [413 + 25 * u, 231]], colors.secondary, 3);
    text('25 µm', 550, 231, 78, 22, colors.secondary, 'right');
    function ring(x, y, w, h, a = 0, ink = '#557477') {
      ctx.beginPath();
      ctx.ellipse(px(x), py(y), u * w, u * h, a, 0, Math.PI * 2);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ring(0, 0, 121, 119);
    ring(0, 0, 116, 114, 0, '#344a4c');
    if (design === 'cuff') ring(0, 0, 126, 126, 0, '#957e5e');
    if (design === 'sieve') ring(0, 0, 108, 104);
    atlasCenters(design).forEach(([x, y], i) => {
      if (design === 'sieve') ring(x, y, 23, 23);
      else if (design === 'microchannel') {
        box(px(x - 27), py(y - 56), 54 * u, 112 * u, null, '#557477');
        box(px(x - 21), py(y - 50), 42 * u, 100 * u, null, '#344a4c');
      } else ring(x, y, 42, 37, i * .42 - .45);
    });
    if (design === 'intrafascicular') {
      line([[px(-140), py(-44)], [px(-47), py(-39)], [px(41), py(-35)]], '#aa9876', 6 * u);
    }
    if (isField) {
      if (mappedResult !== view.result) {
        map = potentialMap(view.result);
        mappedResult = view.result;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(32, 254, 542, 365);
      ctx.clip();
      ctx.drawImage(map.plane, px(-160), py(-160), 320 * u, 320 * u);
      ctx.restore();
      text('±' + peak(map.peak) + ' mV', 300, 231, 198, 23, colors.secondary, 'center');
    } else if (isResponse) {
      text(time.toFixed(3) + ' ms', 300, 231, 193, 23, colors.secondary, 'center');
    }
    for (const c of paths) {
      ctx.lineCap = 'round';
      line(c.path.map(([x, y]) => [px(x), py(y)]), c.role === 'source' ? colors.brass : colors.fiber, 2 * u * c.r);
      ctx.lineCap = 'butt';
    }
    for (const f of fibers) {
      const x = px(f.x), y = py(f.y), r = u * f.r;
      const color = f.id === target.id ? colors.target : f.id === rival.id && setup.drive ? colors.rival : colors.fiber;
      dot(x, y, r, colors.panel, color);
      if (isResponse) {
        const v = valueAt(f.trace, view.result.times, time);
        ctx.globalAlpha = max ? .14 + .86 * clamp(v / max, 0, 1) : .14;
      }
      dot(x, y, .52 * r, color);
      ctx.globalAlpha = 1;
      if (f.id === target.id) dot(x, y, r + 5, null, colors.target, 3);
      const reach = Math.max(23, r + 6);
      controls.push({ x: x - reach, y: y - reach, w: 2 * reach, h: 2 * reach, circle: true,
        action: () => dispatch('set', { target: f.id }) });
    }
    if (foundry) return;
    const active = fibers.findIndex(f => f.id === target.id);
    const cycle = d => () => dispatch('set', { target: fibers[(active + d + fibers.length) % fibers.length].id });
    stepper(30, 635, 546, 'Target fiber', target.id, cycle(-1), cycle(1));
  }
  function designPage() {
    const { setup, target, rival } = view.result;
    section();
    text('Electrode geometry', 614, 221, 630, 32, colors.paper, 'left', 'book');
    Object.entries(designs).forEach(([id, name], i) => {
      button(614 + (i % 2) * 324, 253 + Math.floor(i / 2) * 86, 311, 73, name,
        () => dispatch('set', { design: id }), { selected: setup.design === id });
    });
    adjust(614, 432, 635, 'C1 horizontal offset', 'offset', 'µm', 1, -20, 20);
    if (setup.design === 'cuff') {
      adjust(614, 528, 635, 'Cuff rotation   ·   clockwise +', 'angle', '°', 5, -180, 180);
    } else if (setup.design === 'microchannel') {
      button(614, 528, 635, 73, setup.opposing ? 'Return at C2' : 'Remote return',
        () => dispatch('set', { opposing: !setup.opposing }), { selected: setup.opposing });
    } else {
      text('Remote return at infinity', 614, 563, 630, 26, colors.secondary);
    }
    for (const [i, f] of [target, rival].entries()) {
      const color = i ? colors.rival : colors.target;
      const y = 640 + i * 47;
      dot(623, y, 8, color);
      const title = i ? (setup.drive ? f.id + '   Strongest other' : 'All fibers tied') : f.id + '   Target';
      text(title, 646, y, 335, 27, color, 'left', 'bold');
      text(peak(f.score) + ' mV', 1245, y, 247, 29, color, 'right', 'bold');
    }
  }
  function plot() {
    const { result, phase, baseline } = view;
    const { target, rival } = result;
    const rows = [[result.times, target, colors.target], [result.times, rival, colors.rival]];
    if (baseline) rows.push([baseline.times, baseline.target, colors.fiber]);
    const values = rows.flatMap(([, f]) => f.trace);
    const low = Math.min(0, ...values), high = Math.max(0, ...values) || 1;
    const x = t => 149 + 505 * t / result.times.at(-1);
    const y = v => 510 - 174 * (v - low) / (high - low);
    box(30, 197, 656, 423, colors.dark, colors.edge);
    text('Passive ΔVm  ·  mV', 55, 230, 320, 28, colors.paper, 'left', 'bold');
    text(phase == null ? 'Auto' : (phase * result.times.at(-1)).toFixed(2) + ' ms',
      650, 230, 210, 26, colors.secondary, 'right');
    for (const [i, [, f, color]] of rows.entries()) {
      const label = i === 1 && !result.setup.drive ? 'All tied' : ['Target ', 'Other ', 'Ref. '][i] + f.id;
      const lx = 55 + i * 205;
      text(label, lx, 271, 200, 24, color, 'left', 'bold');
      text(peak(f.score) + ' mV', lx, 302, 195, 23, color);
    }
    if (result.setup.drive) box(149, 336, x(result.setup.width / 1000) - 149, 174, '#2c3434');
    for (let i = 0; i <= 4; i++) {
      const xx = x(i * result.times.at(-1) / 4);
      line([[xx, 336], [xx, 510]], '#344547');
      text((i * result.times.at(-1) / 4).toFixed(2), xx, 540, 70, 22, colors.secondary, 'center');
    }
    for (const v of new Set([low, high, 0])) {
      line([[149, y(v)], [654, y(v)]], v === 0 ? colors.edge : '#344547');
      if (v === low || v === high || Math.min(Math.abs(y(0) - y(low)), Math.abs(y(0) - y(high))) > 25) {
        text(peak(v), 136, y(v), 100, 22, colors.secondary, 'right');
      }
    }
    for (const [i, [times, fiber, color]] of rows.entries()) {
      ctx.setLineDash(i === 2 ? [11, 9] : []);
      line(times.map((t, j) => [x(t), y(fiber.trace[j])]), color, i === 2 ? 3 : 4);
    }
    ctx.setLineDash([]);
    if (phase != null) {
      const xx = x(phase * result.times.at(-1));
      line([[xx, 331], [xx, 515]], colors.paper, 3);
    }
    text('Time in ms   ·   Select a time to pause', 55, 583, 600, 24, colors.secondary);
    controls.push({ x: 128, y: 320, w: 544, h: 236,
      action: hit => {
        if (view.layer !== 'response') dispatch('layer', 'response');
        dispatch('phase', clamp((hit.x - 149) / 505, 0, 1));
      } });
    button(30, 635, 311, 80, phase == null ? 'Pause at peak' : 'Play response', () => {
      dispatch('layer', 'response');
      dispatch('phase', phase == null ? target.peakTime / result.times.at(-1) : null);
    });
    button(354, 635, 332, 80, baseline ? 'Clear reference' : 'Pin reference',
      () => baseline ? dispatch('compare', null) : dispatch('pin'));
  }
  function pulsePage() {
    plot();
    const { result, baseline } = view;
    button(716, 194, 342, 56, 'View on scope 09-05', () => dispatch('scope'));
    button(1071, 194, 178, 56, 'Clear scope', () => dispatch('scope-clear'));
    adjust(716, 259, 533, 'Cathodic current', 'drive', 'µA', .1, 0, 100);
    adjust(716, 354, 533, 'Pulse duration', 'width', 'µs', 10, 50, 500);
    adjust(716, 449, 533, 'Conductivity', 'conductivity', 'S/m', .01, .1, 1);
    button(716, 548, 260, 73, 'Zero drive', () => dispatch('set', { drive: 0 }), { selected: result.setup.drive === 0 });
    button(989, 548, 260, 73, 'Reset pulse', () => dispatch('set', { drive: 1, width: 200, conductivity: .3 }));
    if (baseline) {
      const a = result.setup, b = baseline.setup;
      const matched = a.target === b.target &&
        (a.design === b.design || [a, b].every(s => ['cuff', 'intrafascicular'].includes(s.design)));
      text('Dashed reference   ·   ' + designs[b.design] + cuffAngle(b), 716, 657, 531, 25, colors.fiber);
      const delta = !matched ? 'Different targets or fiber layouts.' :
        baseline.overlaps.length || result.overlaps.length ? 'Overlap in at least one placement.' :
          'Target peak difference    ' + peak(result.target.score - baseline.target.score) + ' mV';
      text(delta, 716, 693, 531, 25, colors.secondary);
    } else {
      text('Traces follow each fiber’s peak site.', 716, 657, 531, 25, colors.secondary);
      text(result.setup.drive ? 'Shading marks the current step.' : 'No drive. All traces coincide.',
        716, 693, 531, 25, colors.secondary);
    }
  }
  function entries(items, index, title, setPage, row) {
    const count = Math.max(1, Math.ceil(items.length / 4));
    const page = Math.min(index, count - 1);
    text(title, 30, 222, 550, 32, colors.paper, 'left', 'book');
    line([[30, 252], [590, 252]], colors.edge);
    if (!items.length) {
      text('This page is empty.', 30, 301, 536, 27, colors.secondary);
    }
    for (let i = 0; i < 4; i++) {
      const n = items.length - 1 - page * 4 - i;
      if (n < 0) break;
      const { label, detail, action, selected } = row(items[n], n);
      button(30, 266 + i * 92, 560, 82, label, action, { detail, selected });
    }
    button(30, 646, 194, 69, 'Newer', () => { setPage(page - 1); draw(); }, { disabled: page === 0 });
    text((page + 1) + ' / ' + count, 310, 680, 156, 26, colors.paper, 'center');
    button(396, 646, 194, 69, 'Older', () => { setPage(page + 1); draw(); }, { disabled: page === count - 1 });
  }
  function specimenPageView(active) {
    entries(view.specimens, specimenPage, 'Specimen tray', p => { specimenPage = p; }, s => ({
      label: s.name, detail: stageNames[s.stage] + '   ·   ' + designs[s.setup.design] + '   ·   ' + s.setup.target + cuffAngle(s.setup),
      selected: s.id === view.activeId, action: () => dispatch('select', s.id)
    }));
    text(active?.name || 'Create a specimen', 631, 222, 610, 32, colors.paper, 'left', 'book');
    line([[631, 252], [1246, 252]], colors.edge);
    ['Save the geometry', 'Fabricate the contacts', 'Inspect the placement'].forEach((step, i) => {
      const done = active?.history[i];
      const y = 293 + 80 * i;
      dot(653, y, 19, done ? colors.brass : colors.dark, colors.brass);
      text(i + 1, 653, y, 35, 22, done ? colors.ink : colors.brass, 'center', 'bold');
      text(step, 693, y, 530, 26, done ? colors.paper : colors.secondary, 'left', 'bold');
      text(done ? when(done.at) : ['Use the current design', 'Model the contact paths', 'Check clearance in 2D'][i],
        693, y + 33, 530, 23, colors.secondary);
    });
    const check = active?.inspection;
    text(check?.summary || 'Virtual geometry only', 631, 546, 615, 25,
      check?.overlaps ? colors.rival : colors.fiber, 'left', 'bold');
    text(check ? 'Offset ' + check.offset + ' µm' + cuffAngle(active.history.at(-1).setup) +
      '   ·   C1 path ' + check.sourceSpanUm.toFixed(1) + ' µm' :
      'Fabrication and inspection are simulated.', 631, 584, 610, 24, colors.secondary);
    const hasTraveler = !!(active && view.traveler);
    button(631, 646, hasTraveler ? 365 : 615, 69, active ? 'Duplicate as new design' : 'Start with this design',
      () => dispatch('create'));
    if (hasTraveler) button(1009, 646, 237, 69, 'Foundry', () => { tab = 5; draw(); }, { primary: true });
  }
  function foundryPage(active) {
    const t = view.traveler;
    if (!active || !t) { specimenPageView(active); return; }
    section(true);
    button(30, 635, 546, 80, 'Check log   ·   ' + t.count, () => {
      checkPage = 0;
      checkIndex = t.count - 1;
      tab = 6;
      draw();
    }, { disabled: !t.count });
    text(active.name, 614, 215, 630, 33, colors.paper, 'left', 'book');
    text('ID  …' + active.id.slice(-10) + '   /   ' + t.key, 614, 255, 630, 23, colors.brass, 'left', 'bold');
    text(designs[active.setup.design] + '   ·   ' + placement(active.setup), 614, 292, 630, 25);
    function station(id, y, title, state, detail, label, disabled = false) {
      const here = view.benchStation === id;
      line([[614, y], [1249, y]], colors.edge);
      text(id + '   ' + title, 614, y + 31, 394, 28, colors.paper, 'left', 'bold');
      text(state, 1249, y + 31, 231, 23, state === 'Overlap' ? colors.rival : colors.fiber, 'right', 'bold');
      text(detail, 614, y + 68, 635, 25, colors.secondary);
      button(614, y + 98, 635, 72, here ? label : 'Visit ' + id,
        () => dispatch(here ? 'review-bench' : 'visit-bench', id), { disabled, primary: here });
    }
    station('01-01', 320, 'Mask review', t.maskCurrent ? 'Current' : t.count ? 'Review again' : 'Pending',
      'C1 path ' + t.span.toFixed(1) + ' µm   ·   Width ' + t.width.toFixed(1) + ' µm', 'Record mask check');
    station('05-02', 506, 'Optical check', !t.maskCurrent ? 'Mask required' :
      t.conflict ? 'Overlap' : t.inspected ? 'Checked' : 'Pending',
      'C1 to ' + t.closestId + '   ·   ' + gapLabel(t.gap),
      t.conflict ? 'Record overlap' : 'Record clearance', !t.maskCurrent);
    text('Virtual geometry only. No instrument readings.', 614, 706, 635, 24, colors.secondary);
  }
  function checkLog(active) {
    const checks = active?.checks ?? [];
    if (!checks.length) { foundryPage(active); return; }
    entries(checks, checkPage, 'Foundry check log', p => {
      checkPage = p;
      checkIndex = checks.length - 1 - p * 4;
    }, (c, i) => ({
      label: (i + 1) + '   ·   ' + c.station + '   ·   ' + (c.station === '01-01' ? 'Mask review' : 'Optical check'),
      detail: when(c.at) + '   ·   ' + origins[c.origin],
      action: () => { checkIndex = i; draw(); }, selected: i === checkIndex
    }));
    const event = checks[checkIndex] ?? checks.at(-1);
    const saved = inspectPlacement(event.setup);
    text(active.name, 631, 222, 610, 32, colors.paper, 'left', 'book');
    line([[631, 252], [1246, 252]], colors.edge);
    text('ID  …' + active.id.slice(-10) + '   /   ' + drawingKey(event.setup), 631, 293, 615, 24, colors.brass);
    text(event.at.slice(0, 10) + '   ·   ' + event.at.slice(11, 19) + ' UTC', 631, 337, 615, 25, colors.secondary);
    text(designs[event.setup.design] + '   ·   ' + placement(event.setup), 631, 391, 615, 26);
    text('C1 path ' + saved.sourceSpanUm.toFixed(1) + ' µm   ·   Width ' + saved.widthUm.toFixed(1) + ' µm',
      631, 437, 615, 26);
    if (event.station === '05-02') {
      text('C1 to ' + saved.closestId + '   ·   ' + gapLabel(saved.clearanceUm), 631, 488, 615, 27,
        saved.overlaps ? colors.rival : colors.fiber, 'left', 'bold');
    } else text('Mask geometry reviewed', 631, 488, 615, 27, colors.fiber, 'left', 'bold');
    text(origins[event.origin] + '   ·   Saved geometry', 631, 562, 615, 24, colors.secondary);
    text('Recomputed here. No instrument readings.', 631, 598, 615, 24, colors.secondary);
    button(631, 646, 615, 69, 'Back to Foundry', () => { tab = 5; draw(); });
  }
  // A nearby page of print can be repositioned and scaled with the same
  // controls as the instrument. Wrap before paginating, even for long IDs.
  function reader(chapters, note = false) {
    ctx.font = '29px Georgia, serif';
    const pages = [];
    for (const [title, body] of chapters) {
      const rows = [];
      for (const paragraph of body.split(/\n/)) {
        let row = '';
        for (const word of paragraph.trim().split(/\s+/)) {
          const next = row ? row + ' ' + word : word;
          if (ctx.measureText(next).width <= 995) { row = next; continue; }
          if (row) rows.push(row);
          row = '';
          for (const char of word) {
            if (ctx.measureText(row + char).width > 995) { rows.push(row); row = ''; }
            row += char;
          }
        }
        rows.push(row);
      }
      for (let i = 0; i < rows.length; i += 8) pages.push({ title, rows: rows.slice(i, i + 8) });
    }
    page = clamp(page, 0, pages.length - 1);
    const preview = page + turning;
    const sheet = pages[preview];
    box(30, 198, 1219, 517, '#bb9e66');
    box(54, 204, 1184, 498, '#dfcfb2', '#6e5f43');
    box(61, 200, 1168, 491, '#f6edd9', '#91815e');
    line([[120, 204], [120, 689]], '#ccb98f');
    for (const y of [252, 640]) {
      dot(86, y, 12, colors.ink, '#ac905f', 3);
      box(31, y - 5, 57, 10, '#82704b', '#52432d');
      box(32, y - 3, 54, 3, '#f7d78f');
    }
    text(sheet.title, 152, 245, 832, 38, colors.ink, 'left', 'book');
    text(note ? 'RUN NOTE' : 'HANDBOOK', 1195, 246, 182, 22, '#726144', 'right', 'bold');
    line([[152, 277], [1194, 277]], '#ccb98f');
    sheet.rows.forEach((s, i) => text(s, 152, 307 + i * 37, 1000, 29, colors.ink, 'left', 'book'));
    function edge(x, step) {
      const center = x + 43;
      box(x, 314, 86, 244, '#655234', '#ab8854');
      text('GRIP', center, 384, 75, 23, colors.paper, 'center', 'bold');
      text(step > 0 ? '←' : '→', center, 436, 75, 48, colors.target, 'center', 'bold');
      for (let j = 0; j < 3; j++) box(center - 21, 481 + 8 * j, 42, 3, colors.brass);
      controls.push({x, y: 314, w: 86, h: 244, step, action() { page += step; draw(); }});
    }
    if (preview > 0) edge(30, -1);
    if (preview < pages.length - 1) edge(1163, 1);
    button(152, 604, 255, 66, note ? 'Back to run' : 'Open design',
      () => { readingNote = false; tab = note ? 3 : 0; draw(); });
    button(559, 604, 212, 66, 'Previous', () => { page--; draw(); }, { disabled: preview === 0 });
    text((preview + 1) + ' / ' + pages.length, 877, 636, 186, 26, colors.ink, 'center', 'bold');
    button(981, 604, 212, 66, 'Next', () => { page++; draw(); }, { disabled: preview === pages.length - 1 });
  }
  function notebookPage() {
    const run = view.runs.find(r => r.id === runId) || view.runs.at(-1);
    if (readingNote && run?.note) {
      reader([['Run ' + (view.runs.indexOf(run) + 1) + '   /   ' + when(run.createdAt), run.note]], true);
      return;
    }
    entries(view.runs, runPage, 'Saved runs', p => {
      runPage = p;
      runId = view.runs[view.runs.length - 1 - p * 4]?.id;
    }, (r, i) => ({
      label: 'Run ' + (i + 1) + '   ·   ' + designs[r.setup.design] + '   ·   ' + r.setup.target,
      detail: when(r.createdAt) + cuffAngle(r.setup) + (r.id === view.baselineId ? '   ·   Pinned' : ''),
      selected: r.id === runId, action: () => { runId = r.id; draw(); }
    }));
    if (!run) {
      text('First entry', 631, 222, 600, 32, colors.paper, 'left', 'book');
      text('Fabricate and inspect a specimen.', 631, 294, 600, 27);
      text('Adjust the pulse, then save your run.', 631, 338, 600, 27);
      text('The notebook keeps the original settings', 631, 428, 600, 26, colors.secondary);
      text('so you can restore or compare them.', 631, 470, 600, 26, colors.secondary);
      button(631, 646, 615, 69, 'Open specimen tray', () => { tab = 1; draw(); });
      return;
    }
    const spec = view.specimens.find(s => s.id === run.specimenId);
    const s = run.setup;
    const pinned = view.baselineId === run.id;
    text(spec?.name || 'Saved specimen', 631, run.checkCount ? 207 : 222, 610, run.checkCount ? 29 : 32, colors.paper, 'left', 'book');
    if (run.checkCount) text(runReviewLabel(spec, run), 631, 237, 615, 20, colors.brass);
    line([[631, 252], [1246, 252]], colors.edge);
    const parameters = [
      ['Target', s.target], [s.design === 'cuff' ? 'Offset / angle' : 'C1 offset', s.offset + ' µm' + cuffAngle(s)],
      ['Return', s.opposing ? 'Opposing wall' : s.design === 'cuff' ? 'Local' : 'Remote'],
      ['Pulse', s.drive + ' µA   ·   ' + s.width + ' µs'], ['Conductivity', s.conductivity + ' S/m']
    ];
    parameters.forEach(([label, value], i) => {
      const y = 290 + 47 * i;
      text(label, 631, y, 223, 26, colors.secondary);
      text(value, 1246, y, 360, 27, colors.paper, 'right', 'bold');
    });
    if (run.note) {
      button(631, 531, 615, 84, 'Read note', () => { readingNote = true; page = 0; draw(); },
        { detail: run.note });
    } else text('No notes saved.', 631, 574, 610, 25, colors.secondary);
    button(631, 646, 296, 69, 'Restore', () => { tab = 2; dispatch('restore', run.id); });
    button(940, 646, 306, 69, pinned ? 'Clear reference' : 'Compare',
      () => { tab = 2; dispatch('compare', pinned ? null : run.id); });
  }
  function footer(active) {
    const { result, layer, message, error, warning } = view;
    ['anatomy', 'field', 'response'].forEach((id, i) => {
      button(30 + 187 * i, 744, 174, 76, ['Anatomy', 'Field', 'Response'][i], () => dispatch('layer', id), {
        selected: layer === id
      });
    });
    button(612, 744, 262, 76, 'Project in room', () => dispatch('project'));
    const action = !active ? 'create' : active.stage === 'inspected' ? 'record' : 'advance';
    const label = !active ? 'Create specimen' :
      { design: 'Fabricate', fabricated: 'Inspect', inspected: 'Save run' }[active.stage];
    if (tab >= 5 && active && view.traveler) {
      button(889, 744, 360, 76, 'Back to specimens', () => { tab = 1; draw(); });
    } else button(889, 744, 360, 76, label, () => {
      readingNote = false;
      tab = action === 'record' ? 3 : 1;
      dispatch(action);
    }, { primary: true });
    box(7, 840, W - 14, 81, colors.dark);
    const legends = {
      anatomy: 'Gold marks the target. Rose marks the strongest other fiber.',
      field: 'Field at z = 0   ·   Blue negative, amber positive   ·   Square-root scale',
      response: tab === 0 && view.phase == null ? 'Panel at target peak   ·   Projected brightness follows positive ΔVm.' :
        'Brightness tracks positive passive ΔVm relative to the largest peak in this run.'
    };
    const storage = warning && 'Notebook in memory only. Export before leaving.';
    const hint = controls.some(c => c.step) || turning
      ? 'Grip an arrow and slide inward. Release on green to turn the page or slide back to cancel.' : '';
    const status = (error && message) || storage || hint || message ||
      (!result.setup.drive ? 'Zero-drive control. All fibers are at rest.' : legends[layer]);
    text(status, 30, 864, 1215, 25,
      error || warning ? colors.rival : colors.paper);
    const collisions = result.overlaps.length ? 'C1 overlap   ' + result.overlaps.join(', ') : '';
    text('Synthetic fibers   ·   Passive model   ·   No spike prediction', 30, 902, 804, 23, colors.secondary);
    text(collisions, 1248, 902, 403, 23, colors.rival, 'right', 'bold');
  }
  function draw(preview = false) {
    if (!frame.visible || disposed) return;
    // A new session, tab or panel pose invalidates a pending page preview.
    if (!preview) cancelPage();
    controls.length = 0;
    clearHover();
    header();
    if (!folded && view?.result) {
      const active = view.specimens.find(s => s.id === view.activeId);
      [designPage, specimenPageView, pulsePage, notebookPage, () => reader(guide), foundryPage, checkLog][tab](active);
      footer(active);
    }
    texture.needsUpdate = true;
  }
  return {
    open, close, paint, hover, select, startGrip, endGrip, tick, dispose,
    get visible() { return frame.visible; },
    get turning() { return !!turning; },
    get holding() { return !!owner; },
    holds(space) { return !!owner && owner === space; }
  };
}
