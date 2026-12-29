import { mosaic, hairCell, rowAzimuth, rowTilt } from './receptors.js';
import { central } from './structure.js';
import { drawCarrier } from './carrier.js';
import { CochleaPlace as P } from '../science/place.js';
import { band } from './model.js';
import { projection, pathAt, pointAt } from './anatomy.js';
import { context } from '../../sensory/scope.js';

export const colors = ['#88c8ee', '#8afcd5', '#ffc067'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = 2 * Math.PI;
const baseCamera = () => ({ turn: 0.26, tilt: 0.83, zoom: 1, center: [0, -0.4, 0.46], shiftX: 0, shiftY: 0 });
const draw = (c, q, color, width = 1, close = false) => {
  c.beginPath();
  c.moveTo(q[0][0], q[0][1]);
  for (let j = 1; j < q.length; j++) c.lineTo(q[j][0], q[j][1]);
  if (close) {
    c.closePath();
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
};
function disc(c, x, y, r, color, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (stroke) {
    c.strokeStyle = color;
    c.lineWidth = stroke;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function label(c, str, x, y, color, align = 'left', bg = true) {
  c.font = '11px ui-monospace, Consolas, monospace';
  c.textBaseline = 'middle';
  c.textAlign = align;
  const w = c.measureText(str).width;
  if (bg) {
    c.fillStyle = 'rgba(8,27,33,.9)';
    c.fillRect(align === 'left' ? x - 4 : x - w - 4, y - 8, w + 8, 16);
  }
  c.fillStyle = color;
  c.fillText(str, x, y);
}
function sprite(color) {
  const t = document.createElement('canvas');
  t.width = t.height = 48;
  const c = t.getContext('2d', { willReadFrequently: true }),
    g = c.createRadialGradient(22, 22, 0, 24, 24, 24);
  for (const [at, value] of [
    [0, '#f8ffe8'],
    [0.1, color],
    [0.21, color + 'ca'],
    [0.34, color + '87'],
    [0.5, color + '32'],
    [1, color + '00'],
  ])
    g.addColorStop(at, value);
  c.fillStyle = g;
  c.fillRect(0, 0, 48, 48);
  return t;
}
function fiber(c, control, project) {
  const a = control.map((p) => project(p));
  c.moveTo(a[0][0], a[0][1]);
  c.bezierCurveTo(a[1][0], a[1][1], a[2][0], a[2][1], a[3][0], a[3][1]);
}
// Build the wall as a series of section strips. Keep the roof optically
// open so that the same cells can be picked in the Whole and Top views.
function plate(c, stations, project, scale, outline) {
  if (!outline) return;
  c.lineJoin = 'round';
  const rings = stations.map((f) => f.rim.map((v) => project(v)));
  const seam = (a, b, fill) => draw(c, a.concat(b.slice().reverse()), fill, 1, true);
  const line = (fn) => stations.map((f) => project(fn(f)));
  const rails = Array.from({ length: 48 }, (_, j) => rings.map((f) => f[j]));
  // A teal lower scala, with a more transparent upper scala. Emphasise
  // the two physical cut edges. Hide the old regular wireframe.
  for (let j = 24; j < 48; j++) {
    const u = (j - 24) / 24;
    const q = Math.sin(Math.PI * u);
    const alpha = 0.125 + 0.16 * q + 0.11 * Math.abs(Math.cos(2 * Math.PI * u)) ** 8;
    seam(
      rails[j],
      rails[(j + 1) % 48],
      'rgba(' + [29, Math.round(81 + 50 * q), Math.round(92 + 45 * q), alpha] + ')',
    );
    if (j % 4 === 0) draw(c, rails[j], '#81cad61c', 0.6);
  }
  for (let j = 0; j < 24; j++) {
    seam(
      rails[j],
      rails[j + 1],
      'rgba(129,203,193,' + (0.037 + 0.056 * Math.abs(Math.cos((j * Math.PI) / 12)) ** 8) + ')',
    );
  }
  // Follow the tangent silhouette of each section under arbitrary
  // camera angles. The normal to the projected tract varies along it.
  const center = rings.map((r) => [(r[0][0] + r[24][0]) * 0.5, (r[0][1] + r[24][1]) * 0.5]);
  for (const sign of [-1, 1]) {
    const edge = rings.map((ring, i) => {
      const p = center[Math.max(0, i - 1)],
        q = center[Math.min(i + 1, rings.length - 1)];
      const nx = sign * (q[1] - p[1]),
        ny = sign * (p[0] - q[0]);
      let best = -Infinity,
        index = 0;
      for (let j = 0; j < 48; j++) {
        const t = nx * ring[j][0] + ny * ring[j][1];
        if (t > best) {
          best = t;
          index = j;
        }
      }
      return ring[index];
    });
    c.beginPath();
    edge.forEach(([x, y], i) => {
      if (!i || Math.hypot(x - edge[i - 1][0], y - edge[i - 1][1]) > 0.195 * scale) c.moveTo(x, y);
      else c.lineTo(x, y);
    });
    c.lineWidth = 0.84;
    c.strokeStyle = '#9fdfda6b';
    c.stroke();
  }
  const floor = stations[0].lower.map((_, j) => line((f) => f.lower[j]));
  const roof = [line((f) => f.roof[0]), line((f) => f.roof[1])];
  const stria = stations[0].side.map((_, i) => line((f) => f.side[i]));
  seam(floor[0], floor[1], '#d2b48e2e');
  seam(floor[1], floor[2], '#c3bb9a25');
  seam(floor[2], floor[3], '#dcc6a766');
  seam(floor[3], floor[4], '#6dd5bf8c');
  seam(floor[4], floor[5], '#42b5a88c');
  seam(floor[5], floor[6], '#3d968959');
  draw(c, floor[3], '#9bd0b5aa', 0.8);
  draw(c, floor[5], '#b5f9d9ce', 1);
  for (const [lip, outer] of [
    [0, 'outside'],
    [24, 'inside'],
  ]) {
    const b = line((f) => f[outer]);
    seam(b, rails[lip], lip ? '#cab89245' : '#d4b78587');
    draw(c, b, lip ? '#ddccab61' : '#fff1cdbf', 1.1);
    draw(c, rails[lip], '#ffcc8e85', 0.85);
  }
  seam(...roof, '#66c2bb38');
  draw(c, roof[0], '#95dacb6b', 0.75);
  draw(c, roof[1], '#83cac58c', 1);
  seam(stria[0], stria[5], '#ab58495e');
  stria.forEach((s, j) =>
    draw(c, s, j % 2 ? '#ff9c7b78' : '#a248417f', clamp(scale * (j === 3 ? 0.027 : 0.014), 0.6, 2.1)),
  );
  for (let j = 5; j < stations.length; j += 11) {
    draw(
      c,
      stria.map((r, i) => r[j + Math.floor(i * 0.65)]),
      '#f6b8957d',
      0.6,
    );
  }
  // Display the basal cut as three distinct compartments. The apical
  // truncation is deliberately left open, as in the detailed model.
  const r = rings[0],
    partition = floor.map((q) => q[0]),
    cap = roof.map((q) => q[0]);
  draw(c, r.slice(24).concat(partition.slice().reverse()), '#124458c4', 1, true);
  draw(c, r.slice(3, 25).concat(partition.slice(0, 3)).concat(cap), '#326963bb', 1, true);
  draw(c, partition.slice(2).concat(r.slice(0, 4), cap.slice().reverse()), '#499d83c9', 1, true);
  c.lineJoin = 'round';
  draw(c, r, '#234353', clamp(0.091 * scale, 2, 8));
  draw(c, r, '#c6aa80', clamp(0.065 * scale, 1.7, 6));
  draw(c, r, '#ffe6b9', 1.2);
  draw(c, partition, '#e9cf9f', 1.55);
  draw(c, cap, '#9feccf', 1);
  draw(c, r.slice(0, 4), '#f99777', 2.4);
}

function roots(c, a, project, scale) {
  c.lineCap = 'round';
  const fibers = [];
  for (let i = 0; i < 31500; i += 17) fibers.push(central(a.soma, i).map((q) => project(q)));
  fibers.sort((a, b) => a[3][2] - b[3][2]);
  // Build up the fascicles in depth, with a defined elliptical cut face.
  const ends = [];
  for (let group = 0; group < 12; group++) {
    c.beginPath();
    for (let i = group; i < fibers.length; i += 12) {
      const [q, b, d, e] = fibers[i];
      c.moveTo(q[0], q[1]);
      c.bezierCurveTo(b[0], b[1], d[0], d[1], e[0], e[1]);
      ends.push(e);
    }
    c.strokeStyle = ['#debf893d', '#6ba89a46', '#ffe0a53a', '#b2bb9445'][group % 4];
    c.lineWidth = clamp(0.005 * scale, 0.42, 1.1);
    c.stroke();
  }
  const cut = Array.from({ length: 65 }, (_, i) => {
    const u = 0.52 * Math.cos((TAU * i) / 64),
      v = 0.52 * Math.sin((TAU * i) / 64);
    return project([1.41 + 0.88 * u, -4.01 + 0.47 * u + 0.12 * v, 0.94 + v]);
  });
  const middle = project([1.41, -4.01, 0.94]);
  const normal = project([1.41 + 0.47, -4.01 - 0.88, 0.94 + 0.12 * 0.88]);
  if (normal[2] > middle[2]) {
    draw(c, cut, '#42716a', 1, true);
    for (let k = 0; k < ends.length; k += 4)
      disc(c, ends[k][0], ends[k][1], clamp(scale * 0.008, 0.48, 2), '#f3d89a8c');
  }
  draw(c, cut, '#efd3a972', 0.93);
}
export function createScene(canvas, a, pick, dirty, layers) {
  // The organ is redrawn from a cached projection and thousands of tiny
  // transparent stamps. Keep those stamps on the same software surface.
  // This avoids unbounded GPU command queues on software WebGL adapters.
  canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  const still = document.createElement('canvas'),
    light = colors.map(sprite),
    hair = sprite('#ffac70');
  // Keep a small, unscaled activity census for all turns, independent
  // of the projection, zoom, trace sample or recording thresholds.
  const counts = new Uint16Array(140 * 3);
  let ribbon = null;
  function activity(c, w, h, selected) {
    ribbon = null;
    if (!labels || view === 'atlas' || camera.zoom > 1.6 || view === 'rows' || view === 'soma' || h < 250)
      return;
    const y = w < 520 ? 54 : 63,
      pad = w < 520 ? 44 : 58;
    const dx = (w - 2 * pad) / 140,
      height = h < 400 ? 16 : 22;
    ribbon = { y, pad, dx, height };
    c.fillStyle = '#091e26c9';
    c.fillRect(pad, y - height, 140 * dx, height + 1);
    draw(
      c,
      [
        [pad, y],
        [w - pad, y],
      ],
      '#86b6b076',
      0.85,
    );
    for (let j = 0; j < 140; j++) {
      let v = y;
      for (let k = 0; k < 3; k++) {
        const amount = (height * counts[j * 3 + k]) / 225;
        if (!amount) continue;
        c.fillStyle = colors[k];
        c.fillRect(pad + j * dx, v - amount, Math.max(1, dx - 0.32), amount);
        v -= amount;
      }
    }
    const x = pad + (band(selected) + 0.5) * dx;
    draw(
      c,
      [
        [x, y - height - 1],
        [x, y + 2],
      ],
      '#ffe393',
      1.45,
    );
    c.fillStyle = '#c4d6cc';
    c.font = '10px ui-monospace,Consolas,monospace';
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    c.fillText('BASE', pad - 7, y - height * 0.44);
    c.textAlign = 'left';
    c.fillText('APEX', w - pad + 7, y - height * 0.44);
  }
  const screen = new Float32Array(31500 * 3),
    receptors = new Float32Array(15500 * 3);
  let camera = baseCamera(),
    stale = true,
    dragging = null,
    scale,
    project,
    view = 'whole',
    rowCells = [],
    station = 0,
    marks = [],
    labels = true;
  let backingStamp = '',
    oldAlive,
    registry = [];
  const invalidate = () => {
    stale = true;
    dirty();
  };
  function cellView(id, what = 'soma') {
    camera = baseCamera();
    camera.center = Array.from(what === 'soma' ? pointAt(a.soma, id) : pointAt(a.points, Math.floor(id / 9)));
    camera.zoom = 14;
    if (what !== 'soma') {
      const i = Math.floor(id / 9);
      station = (i + 0.5) / 3500;
      const j = Math.floor(station * 4000);
      rowCells = [i, 3500 + j, 7500 + j, 11500 + j];
      const outer = pointAt(a.points, rowCells[3]);
      camera.center = camera.center.map((v, k) => (v + outer[k]) * 0.5);

      camera.tilt = rowTilt(a.length[rowCells[1]]);
      camera.turn = rowAzimuth(station, camera.tilt);
      camera.zoom = 42;
    }
    view = what;
    invalidate();
  }
  function preset(mode, id) {
    camera = baseCamera();
    view = mode;
    if (mode === 'soma' || mode === 'rows') return cellView(id, mode);
    if (mode === 'atlas') {
      camera.zoom = 0.9;
      camera.tilt = 0.79;
    }
    if (mode === 'above') {
      camera.turn = 0.06;
      camera.tilt = 1.55;
      camera.zoom = 0.83;
      camera.center[2] = 0.26;
    }
    if (mode === 'exposed') {
      camera.tilt = 0.63;
    }
    invalidate();
  }
  function zoom(f, x = canvas.clientWidth * 0.5, y = canvas.clientHeight * 0.51) {
    const k = clamp(camera.zoom * f, 0.6, 85) / camera.zoom;
    camera.zoom *= k;
    camera.shiftX = (x - canvas.clientWidth * 0.5) * (1 - k) + camera.shiftX * k;
    camera.shiftY = (y - canvas.clientHeight * 0.51) * (1 - k) + camera.shiftY * k;
    invalidate();
  }
  function nearest(x, y) {
    if (ribbon && Math.abs(y - ribbon.y + ribbon.height / 2) < ribbon.height * 0.65) {
      const j = Math.floor((x - ribbon.pad) / ribbon.dx);
      if (j >= 0 && j < 140) return pick({ id: j * 225 + 112 });
    }
    for (const m of marks) if (Math.hypot(x - m.x, y - m.y) < m.range) return pick(m);
    let id = -1,
      best = 16 ** 2;
    const scan = (xy, body) => {
      for (let k = 0; k < xy.length; k += 3) {
        if (view === 'soma' && Math.abs(xy[k + 2]) > 0.03) continue;
        const d = (xy[k] - x) ** 2 + (xy[k + 1] - y) ** 2;
        if (d >= best) continue;
        best = d;
        const i = k / 3;
        const ihc = i < 3500 ? i : Math.floor(((((i - 3500) % 4000) + 0.5) * 3500) / 4000);
        id = body ? i : ihc * 9 + 4;
      }
    };
    if (layers.somas && view !== 'rows') scan(screen, true);
    if (layers.hair) scan(receptors, false);
    if (id >= 0) pick({ id });
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-0.0015 * clamp(e.deltaY, -250, 250)), e.offsetX, e.offsetY);
  };
  canvas.onpointerdown = (e) => {
    if (!project) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = { x: e.clientX, y: e.clientY, start: { ...camera }, pan: e.shiftKey || camera.zoom > 4 };
  };
  canvas.onpointermove = (e) => {
    if (!dragging) return;
    const x = e.clientX - dragging.x,
      y = e.clientY - dragging.y;
    if (Math.abs(x) + Math.abs(y) < 3) return;
    if (dragging.pan) {
      camera.shiftX = dragging.start.shiftX + x;
      camera.shiftY = dragging.start.shiftY + y;
    } else {
      camera.turn = dragging.start.turn + x * 0.008;
      camera.tilt = clamp(dragging.start.tilt + y * 0.008, -1.55, 1.57);
    }
    dragging.moved = true;
    invalidate();
  };
  canvas.onpointerup = (e) => {
    if (dragging && !dragging.moved) nearest(e.offsetX, e.offsetY);
    dragging = null;
    invalidate();
  };
  canvas.onpointercancel = () => {
    dragging = null;
    invalidate();
  };
  canvas.onkeydown = (e) => {
    if (e.key === '+' || e.key === '=') zoom(1.4);
    else if (e.key === '-') zoom(1 / 1.4);
    else if (e.key === 'Home') pick({ view: 'whole' });
    else if (e.key.startsWith('Arrow')) {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) camera.turn += e.key === 'ArrowLeft' ? -0.12 : 0.12;
      else
        camera.tilt = clamp(
          camera.tilt + (e.key === 'ArrowUp' ? 0.12 : -0.12),
          -1.5,
          view === 'rows' ? 1.84 : 1.55,
        );
      invalidate();
    } else return;
    e.preventDefault();
  };
  function base(w, h, d, implant, alive) {
    still.width = canvas.width;
    still.height = canvas.height;
    const c = still.getContext('2d', { alpha: false, willReadFrequently: true });
    c.setTransform(d, 0, 0, d, 0, 0);
    ({ project, scale } = projection(w, h, camera));
    const g = c.createRadialGradient(w * 0.52, h * 0.46, 0, w * 0.52, h * 0.46, Math.max(w, h) * 0.68);
    g.addColorStop(0, '#193c43');
    g.addColorStop(0.56, '#0c242c');
    g.addColorStop(1, '#06141b');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (view !== 'rows') {
      const slice = view === 'soma';
      if (layers.nerves && !slice) roots(c, a, project, scale);
      if (layers.shell)
        plate(c, a.stations, project, scale, view === 'atlas' || view === 'whole' || view === 'above');
      // Draw a subset of the 31,500 peripheral paths at organ scale and
      // increase line detail in close-up. All somas are always projected.
      const skip = dragging ? 47 : camera.zoom > 3 ? 1 : 13;
      c.beginPath();
      if (layers.nerves)
        for (let i = 0; i < 31500; i += skip) {
          const q = project(a.paths, i * 12),
            r = project(a.soma, i * 3);
          if (slice && Math.abs(r[2]) > 0.03) continue;
          if (
            Math.max(q[0], r[0]) < -30 ||
            Math.min(q[0], r[0]) > w + 30 ||
            Math.max(q[1], r[1]) < -30 ||
            Math.min(q[1], r[1]) > h + 30
          )
            continue;
          fiber(c, pathAt(a.paths, i), project);
        }
      c.lineWidth = clamp(0.002 * scale, 0.46, 2);
      c.strokeStyle = skip === 1 ? '#f4d19b20' : '#f8d79f58';
      c.stroke();
      if (implant && view !== 'soma') drawCarrier(c, a.carrier, project, scale);
      const visible = [];
      for (let k = 0; k < screen.length; k += 3) {
        const [x, y, z] = project(a.soma, k);
        screen[k] = x;
        screen[k + 1] = y;
        screen[k + 2] = z;
        if (x < -50 || y < -50 || x > w + 50 || y > h + 50) continue;
        if (slice && Math.abs(z) > 0.03) continue;
        visible.push(k);
      }
      if (slice) visible.sort((l, r) => screen[l + 2] - screen[r + 2]);
      if (layers.somas)
        for (const k of visible) {
          const x = screen[k],
            y = screen[k + 1],
            z = screen[k + 2];
          const r = Math.max(0.8, scale * 0.0114);
          c.fillStyle = alive && !alive[k / 3] ? '#324849' : k % 7 < 2 ? '#508c84' : '#30665f';
          if (r < 2) {
            c.globalAlpha = clamp(0.43 + 0.05 * z, 0.24, 0.78);
            c.fillRect(x - r, y - r, 2 * r, 2 * r);
          } else {
            c.globalAlpha = slice ? 0.72 + (0.26 * z) / 0.03 : 0.88;
            if (slice) {
              const shade = c.createRadialGradient(x - r * 0.32, y - r * 0.4, 0, x, y, r);
              const lost = alive && !alive[k / 3];
              shade.addColorStop(0, lost ? '#657777' : '#99cfac');
              shade.addColorStop(0.62, lost ? '#3a5154' : k % 7 < 2 ? '#4b9986' : '#3c847d');
              shade.addColorStop(1, '#183b43');
              c.fillStyle = shade;
            }
            disc(c, x, y, r, c.fillStyle);
            disc(c, x, y, r, '#123f45', 0.7);
            if (r > 3) {
              disc(c, x, y, r * 0.48, '#204d57bd');
              if (slice) {
                disc(c, x, y, r * 0.48, '#bdd7bd95', 0.8);
                disc(c, x + 0.11 * r, y - 0.12 * r, r * 0.136, '#b0d4bcba');
              }
              disc(c, x - r * 0.33, y - r * 0.48, r * 0.23, '#c5f7e67a');
            }
          }
        }
    } else {
      // Restrict the microscopic window to this short arc so other turns
      // cannot project through it. This mask never touches the solver.
      receptors.fill(-1e6);
      if (layers.shell) mosaic(c, station, project, scale);
      c.beginPath();
      const m = Math.floor(station * 3500);
      if (layers.nerves)
        for (let i = Math.max(0, m - 65); i < Math.min(3500, m + 65); i++)
          fiber(c, pathAt(a.paths, i * 9 + 4), project);
      c.lineWidth = clamp(scale * 0.001, 0.5, 2.7);
      c.strokeStyle = '#ecd7a749';
      c.stroke();
    }
    c.globalAlpha = 1;
    if (!layers.hair || view === 'soma') receptors.fill(-1e6);
    else
      for (let k = 0; k < receptors.length; k += 3) {
        if (view === 'rows') {
          const index = k / 3;
          const p = index < 3500 ? (index + 0.5) / 3500 : (((index - 3500) % 4000) + 0.5) / 4000;
          if (Math.abs(p - station) > 0.021) continue;
        }
        const [x, y, z] = project(a.points, k);
        receptors[k] = x;
        receptors[k + 1] = y;
        receptors[k + 2] = z;
        if (x < -130 || y < -130 || x > w + 130 || y > h + 130) continue;
        const inner = k < 10500,
          r = Math.max(0.62, scale * (inner ? 0.0041 : 0.00355));
        const height = Math.max(1.1, a.length[k / 3] * scale * Math.cos(camera.tilt));
        if (r < 1.4) {
          c.fillStyle = inner ? '#ffcf8fc2' : '#ee8a6e8e';
          c.fillRect(x - r, y - height / 2, 2 * r, height);
        } else {
          hairCell(c, a, k / 3, project, scale);
        }
      }
    registry = [];
    if (labels && view === 'atlas') {
      const compact = w < 625 || h < 398;
      const call = (q, name, right, v) => {
        if (q[0] < 0 || q[1] < 0 || q[0] > w || q[1] > h) return;
        const x = right ? w - 12 : 12,
          y = clamp(h * v, compact ? 69 : 82, h - 55);
        const x0 = x + (right ? -1 : 1) * (name.length * 6.65 + 6);
        const elbow = x0 + Math.sign(q[0] - x0) * Math.min(23, Math.abs(q[0] - x0) * 0.44);
        draw(c, [q, [elbow, y], [x0, y]], '#051820bf', 2.8);
        draw(c, [q, [elbow, y], [x0, y]], '#f0e3bc', 0.94);
        disc(c, q[0], q[1], 3.1, '#102127');
        disc(c, q[0], q[1], 1.9, '#fff2bf');
        label(c, name, x, y, '#fbe7b6', right ? 'right' : 'left');
      };
      if (layers.shell)
        call(project(a.stations[109].side[3]), compact ? 'Stria' : 'Stria vascularis', false, 0.18);
      if (layers.hair)
        call(project(a.points, 3 * 320), compact ? 'Hair cells' : 'Organ of Corti', false, 0.355);
      if (layers.somas)
        call(project(a.soma, 3 * 1360), compact ? 'Ganglion' : 'Spiral ganglion', false, 0.541);
      const f = a.stations[0];
      const halfway = (a, b) => project(a.map((v, i) => (v + b[i]) * 0.5));
      if (!compact) {
        if (layers.shell) call(halfway(f.rim[12], f.roof[0]), 'Scala vestibuli', false, 0.645);
        if (layers.shell) call(halfway(f.side[1], f.lower[3]), 'Scala media', false, 0.742);
      }
      if (layers.shell)
        call(
          halfway(f.rim[36], f.lower[4]),
          compact ? 'Base' : 'Scala tympani',
          false,
          compact ? 0.694 : 0.84,
        );
      if (layers.shell) call(project(a.stations.at(-1).base), 'Apex', true, 0.18);
      if (layers.shell)
        call(halfway(...a.stations[206].roof), compact ? 'Duct' : 'Reissner’s membrane', true, 0.315);
      if (!compact) if (layers.shell) call(project(a.stations[262].edge), 'Basilar membrane', true, 0.494);
      if (layers.nerves)
        call(project(a.paths, 12 * 12960 + 6), compact ? 'Fibers' : 'Peripheral fibers', true, 0.672);
      if (layers.nerves)
        call(project([1.1, -3.32, 0.83]), compact ? 'Nerve' : 'Cochlear nerve', true, compact ? 0.8 : 0.86);
    } else if ((layers.shell || layers.hair) && labels && view !== 'rows' && camera.zoom <= 1.6) {
      for (const freq of [8000, 4000, 2000, 1000, 500, 250]) {
        if (w < 370 && (freq === 250 || freq === 500)) continue;
        const q = project(a.points, 3 * Math.min(3499, Math.floor(3500 * P.place(freq))));
        const text = freq >= 1000 ? freq / 1000 + ' kHz' : freq + ' Hz';
        const side2 = q[0] < w * 0.5 ? -1 : 1;
        let y = clamp(q[1] + (q[1] < h * 0.5 ? -14 : 14), w < 520 ? 68 : 78, h - 38);
        const x = side2 < 0 ? 13 : w - 13;
        if (q[0] < 0 || q[1] < 0 || q[0] > w || q[1] > h) continue;
        for (let j = 0; j < 6 && registry.some((r) => r.x === x && Math.abs(y - r.y) < 19); j++)
          y += y < h / 2 ? 20 : -20;
        if (registry.some((r) => r.x === x && Math.abs(y - r.y) < 19)) continue;
        registry.push({ x, y });
        draw(c, [q, [q[0] + side2 * 10, y], [x - side2 * 43, y]], '#e4d6b789', 0.7);
        disc(c, q[0], q[1], 1.8, '#ffe1a5');
        label(c, text, x, y, '#e6d6b6', side2 < 0 ? 'left' : 'right');
      }
    }
    const mm =
      [2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].find(
        (v) => v * scale <= Math.min(w < 520 ? 43 : 85, w * 0.23),
      ) || 0.01;
    const y0 = h - (w < 498 ? 53 : 16);
    draw(
      c,
      [
        [16, y0 - 5],
        [16, y0],
        [16 + mm * scale, y0],
        [16 + mm * scale, y0 - 5],
      ],
      '#d9d6c5',
      1.2,
    );
    label(c, mm >= 1 ? mm + ' mm' : Math.round(mm * 1000) + ' µm', 16, y0 - 15, '#e2e4d3', 'left', false);
    if (labels && view === 'soma') label(c, '60 µm section', 16, 49, '#b6dacd');
    if (view !== 'atlas' || w >= 498)
      label(c, camera.zoom.toFixed(1) + '×', w - 13, y0 - 2, '#cad8d5', 'right', false);
  }
  function render({ history, selected, alive, probes, active, implant, contact, bank }) {
    const par = context(canvas);
    if (!par) return;
    const { w, h, d, ctx: c } = par,
      stamp = [w, h, d, implant].join('/');
    if (stale || stamp !== backingStamp || oldAlive !== alive) {
      base(w, h, d, implant, alive);
      stale = false;
      backingStamp = stamp;
      oldAlive = alive;
    }
    c.drawImage(still, 0, 0, w, h);
    marks = [];
    const now = history.cursor;
    c.globalCompositeOperation = 'lighter';
    const voltages = history.plane('receptor'),
      motion = history.plane('bm');
    if (view === 'rows') {
      if (voltages) {
        for (let row = 0; row < 4; row++) {
          for (
            let i = Math.max(row === 0 ? 0 : 3500 + (row - 1) * 4000, rowCells[row] - 82);
            i < Math.min(row === 0 ? 3500 : 3500 + row * 4000, rowCells[row] + 83);
            i++
          ) {
            const x = receptors[3 * i],
              y = receptors[3 * i + 1];
            if (x < -80 || x > w + 80 || y < -80 || y > h + 80) continue;
            const j = row === 0 ? Math.floor(i / 25) : Math.floor(((((i - 3500) % 4000) + 0.5) * 140) / 4000);
            const val =
              row === 0 ? Math.min(1, voltages[j] / 17) : Math.min(1, Math.log1p(Math.abs(motion[j])) / 4.2);
            const r = clamp(scale * (row === 0 ? 0.013 : 0.009), 2, 58);
            c.globalAlpha = val * 0.44;
            c.drawImage(hair, x - r, y - r, 2 * r, 2 * r);
          }
        }
      }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      const i = rowCells[0],
        x = receptors[3 * i],
        y = receptors[3 * i + 1];
      const radius = Math.max(5, scale * 0.0076);
      disc(c, x, y, radius, '#ffdd8c', 1.5);
      if (labels) {
        label(
          c,
          'I' + String(i + 1).padStart(4, '0'),
          clamp(x - 15, 13, w - 56),
          clamp(y + radius + 14, 50, h - 48),
          '#ffe6ad',
        );
        rowCells.forEach((id, k) => {
          // Label each curved row at its actual left-edge position.
          let near = id;
          const goal = station < 0.005 ? w - 52 : 46;
          const lo = k === 0 ? 0 : 3500 + (k - 1) * 4000;
          const hi = k === 0 ? 3500 : lo + 4000;
          for (let j = Math.max(lo, id - 82); j < Math.min(hi, id + 83); j++) {
            if (Math.abs(receptors[3 * j] - goal) < Math.abs(receptors[3 * near] - goal)) near = j;
          }
          const yy = receptors[3 * near + 1];
          if (yy > 35 && yy < h - 24 && receptors[3 * near] > 0 && receptors[3 * near] < w) {
            const xx = Math.min(w - 58, Math.max(13, receptors[3 * near] - 33));
            label(c, k === 0 ? 'Inner' : 'Outer ' + k, xx, yy, k === 0 ? '#ffe6ad' : '#ffb7a0');
          }
        });
      }
      return;
    }
    if (layers.hair && voltages && view !== 'soma') {
      for (let j = 0; j < 140; j++) {
        const val = Math.min(1, voltages[j] / 17);
        const motionValue = Math.min(1, Math.log1p(Math.abs(motion[j])) / 4.2);
        const r = clamp(scale * 0.11, 3.2, 40);
        if (val > 0.03) {
          c.globalAlpha = val * (camera.zoom < 3 ? 0.26 : 0.49);
          for (let i = j * 25; i < (j + 1) * 25; i += camera.zoom > 3 ? 1 : 4) {
            const x = receptors[i * 3],
              y = receptors[i * 3 + 1];
            if (x > -r && x < w + r && y > -r && y < h + r) c.drawImage(hair, x - r, y - r, 2 * r, 2 * r);
          }
        }
        if (motionValue > 0.04) {
          c.globalAlpha = motionValue * 0.34;
          const ix = 3500 + 4000 + Math.floor(((j + 0.5) * 4000) / 140);
          c.drawImage(hair, receptors[ix * 3] - r, receptors[ix * 3 + 1] - r, 2 * r, 2 * r);
        }
      }
    }
    // These paths identify the active afferent. The flash is simultaneous
    // with its modeled event. It is not a propagation-delay calculation.
    c.globalCompositeOperation = 'source-over';
    if (layers.nerves)
      for (const k of [1, 2]) {
        c.beginPath();
        const detail = camera.zoom > 4;
        for (let i = 0; i < history.count; i += detail ? 1 : 5) {
          if (view === 'soma' && Math.abs(screen[3 * i + 2]) > 0.03) continue;
          if (history.kind[i] !== k || now - history.last[i] >= 3100) continue;
          const sx = screen[i * 3],
            sy = screen[i * 3 + 1],
            q = project(a.paths, 12 * i);
          if (
            Math.max(q[0], sx) < 0 ||
            Math.min(q[0], sx) > w ||
            Math.max(q[1], sy) < 0 ||
            Math.min(q[1], sy) > h
          )
            continue;
          const a1 = project(a.paths, 12 * i + 3),
            a2 = project(a.paths, 12 * i + 6);
          c.moveTo(q[0], q[1]);
          c.bezierCurveTo(a1[0], a1[1], a2[0], a2[1], sx, sy);
        }
        c.strokeStyle = colors[k];
        c.globalAlpha = detail ? 0.49 : 0.38;
        c.lineWidth = clamp(scale * 0.0018, 0.6, 2.2);
        c.stroke();
      }
    const radius = clamp(0.043 * scale, 1.85, Math.max(15, 0.034 * scale));
    counts.fill(0);
    for (let i = 0; i < history.count; i++) {
      const age = now - history.last[i];
      if (age < 5000) counts[band(i) * 3 + history.kind[i]]++;
      if (!layers.somas || age >= 4900 || (view === 'soma' && Math.abs(screen[3 * i + 2]) > 0.03)) continue;
      const x = screen[i * 3],
        y = screen[i * 3 + 1],
        tag = history.kind[i];
      if (x < -radius || y < -radius || x > w + radius || y > h + radius) continue;
      const r = view === 'soma' ? Math.max(1.5, scale * 0.016) : radius * (tag === 0 ? 1.04 : 1.55);
      c.globalAlpha = (1 - age / 4900) * (tag === 0 ? 0.88 : 1);
      c.drawImage(light[tag], x - r, y - r, 2 * r, 2 * r);
      if (age < 950) {
        const core = clamp(0.0036 * scale, 0.6, 3);
        c.fillStyle = tag === 2 ? '#ffdc84' : tag === 1 ? '#d1ffee' : '#ddf4ff';
        c.globalAlpha = 0.85 * (1 - age / 950);
        c.fillRect(x - core, y - core, core * 2, core * 2);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    if (implant && view !== 'soma') {
      let age = Infinity;
      for (const b of history.blocks) for (const t of b.pulses) if (t < now) age = now - t;
      for (const q of a.contacts) {
        const [x, y] = project(q.q),
          range = Math.max(8, Math.hypot(q.bandRadius, 0.2) * scale);
        marks.push({ x, y, range, contact: q.idx });
        if (q.idx === contact) {
          disc(c, x, y, range + 2, '#ffd184', 1.6);
          if (age < 2500) {
            c.globalAlpha = 1 - age / 2500;
            c.drawImage(light[2], x - 30, y - 30, 60, 60);
            c.globalAlpha = 1;
          }
          const sx = screen[selected * 3],
            sign = sx > x ? -1 : 1;
          label(c, 'C' + (contact + 1), x + sign * (range + 5), y, '#ffd097', sign === 1 ? 'left' : 'right');
        }
      }
    }
    if (bank && layers.somas)
      for (const { id, lead } of bank) {
        const [x, y, z] = project(lead.point);
        if (view === 'soma' && Math.abs(z) > 0.036) continue;
        if (x < 0 || x > w || y < 0 || y > h) continue;
        c.fillStyle = '#11292d';
        c.fillRect(x - 2.75, y - 2.75, 5.5, 5.5);
        c.strokeStyle = id === selected ? '#ffcd63' : '#e4f4ed';
        c.lineWidth = 1;
        c.strokeRect(x - 2.75, y - 2.75, 5.5, 5.5);
        marks.push({ id, x, y, range: 5 });
      }
    c.beginPath();
    if (layers.nerves) fiber(c, pathAt(a.paths, selected), project);
    c.lineWidth = 1.55;
    c.strokeStyle = '#fff2b9';
    c.stroke();
    const sx = screen[selected * 3],
      sy = screen[selected * 3 + 1];
    if (layers.somas) disc(c, sx, sy, Math.max(6, scale * 0.017), '#07171b', 3);
    if (layers.somas) disc(c, sx, sy, Math.max(6, scale * 0.017), '#ffdd8c', 1.4);
    const rx = receptors[Math.floor(selected / 9) * 3],
      ry = receptors[Math.floor(selected / 9) * 3 + 1];
    if (layers.hair && view !== 'soma') disc(c, rx, ry, Math.max(3, scale * 0.006), '#ffde98', 1);
    if (layers.somas && labels && view !== 'atlas' && sx > 0 && sx < w && sy > 0 && sy < h) {
      const sign = sx > w - 92 ? -1 : 1;
      const ly = clamp(sy > 46 ? sy - Math.max(27, scale * 0.018 + 12) : sy + 29, 43, h - 51);
      draw(
        c,
        [
          [sx, sy - 6],
          [sx + 12 * sign, ly],
          [sx + 20 * sign, ly],
        ],
        '#fff1c6',
        1,
      );
      label(
        c,
        'G' + String(selected + 1).padStart(5, '0'),
        sx + sign * 23,
        ly,
        '#ffe3a6',
        sign > 0 ? 'left' : 'right',
      );
    }
    probes.forEach(({ lead }, i) => {
      if (view === 'atlas') return;
      const [x, y, z] = project(lead.point),
        k = active === i ? '#fff0bf' : '#c5e4e1';
      if (view === 'soma' && Math.abs(z) > 0.036) return;
      const s = x < w / 2 ? -1 : 1;
      let yy = y + 25 + i * 4;
      if (Math.abs(sx - x) < 36 && Math.abs(sy - y) < 40) yy = y + 32;
      while (
        marks.some((m) => m.probe !== undefined && Math.abs(m.x - x - 38 * s) < 26 && Math.abs(m.y - yy) < 16)
      )
        yy += 18;
      const xx = x + 22 * s;
      draw(
        c,
        [
          [x, y],
          [xx, yy],
          [xx + s * 8, yy],
        ],
        k,
        0.95,
      );
      disc(c, x, y, 2.4, '#0c2531');
      disc(c, x, y, 2.4, k, 1);
      label(c, 'E' + (i + 1), xx + s * 10, yy, k, s < 0 ? 'right' : 'left');
      marks.push({ x: xx + s * 16, y: yy, range: 12, probe: i });
    });
    activity(c, w, h, selected);
  }
  return {
    render,
    preset,
    zoom,
    refresh: invalidate,
    setLabels(value) {
      labels = value;
      invalidate();
    },
  };
}
