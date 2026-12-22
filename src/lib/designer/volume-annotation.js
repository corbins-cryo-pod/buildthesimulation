import { Vector3 } from 'three';
import { LAYER_COLORS } from './model.js';

export function roundStep(length) {
  const decade = 10 ** Math.floor(Math.log10(length));
  return [1, 2, 5, 10].find((m) => m * decade >= length) * decade;
}
const number = (v) => Number(v.toFixed(3)).toLocaleString('en-US', { maximumFractionDigits: 3 });
const distance = (v) => (Math.abs(v) >= 1000 ? number(v / 1000) + ' mm' : number(v) + ' µm');

export function sectionPlane(bounds, model, axis, fraction, reverse, plane) {
  const key = { X: 'x', Y: 'z', Z: 'y' }[axis];
  plane.normal.set(0, 1, 0);
  plane.constant = 1e10;
  if (!key) return null;
  const location = bounds.min[key] + ((bounds.max[key] - bounds.min[key]) * fraction) / 100;
  plane.normal.set(0, 0, 0);
  plane.normal[key] = reverse ? 1 : -1;
  plane.constant = reverse ? -location : location;
  const offset = key === 'x' ? model.origin.x : key === 'z' ? model.origin.y : 0;
  const [a, b] = ['x', 'y', 'z'].filter((k) => k !== key);
  const corners = [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  ].map(([i, j]) => {
    const p = new Vector3();
    p[key] = location;
    p[a] = (i ? bounds.max : bounds.min)[a];
    p[b] = (j ? bounds.max : bounds.min)[b];
    return p;
  });
  return { corners, label: axis + ' = ' + distance(location + offset) };
}

// Measured overlay is kept at the device pixel ratio, independent of camera
// zoom. Use the same projection for selection rings, site labels and the cut.
export function drawOverlay(ctx, camera, model, plane, section, props, hover, bounds, bend) {
  const { selection, options, spread } = props;
  const width = ctx.canvas.clientWidth,
    height = ctx.canvas.clientHeight;
  if (!width || !height) return;
  const scale = (width * camera.zoom) / (camera.right - camera.left);
  const project = (v) => {
    v.project(camera);
    return [((1 + v.x) * width) / 2, ((1 - v.y) * height) / 2];
  };
  const ink = '#dfebe5',
    gold = '#ffda8f',
    cyan = '#85f6ec';
  const line = (x, y, x2, y2) => {
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
  };
  ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '11px "SFMono-Regular", Consolas, monospace';
  ctx.textAlign = 'center';
  const tag = (text, x, y, color = ink) => {
    const size = ctx.measureText(text).width + 14;
    x = Math.min(width - size / 2 - 4, Math.max(size / 2 + 4, x));
    y = Math.min(height - 11, Math.max(11, y));
    ctx.fillStyle = 'rgba(9, 24, 30, .92)';
    ctx.fillRect(x - size / 2, y - 10, size, 20);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 4);
  };

  if (props.planes) {
    let index = 0;
    for (let i = 1; i <= model.layers; i++) {
      if (!Number(options.layer) || +options.layer === i)
        tag('M' + i, 25, 20 + 22 * index++, LAYER_COLORS[i - 1]);
    }
  }
  if (props.dimensions) {
    // Pick an outer projected edge for each dimension. If an axis is too
    // foreshortened, keep a text measurement instead of drawing a tiny line.
    const size = (bend ? bounds : model.bounds).getSize(new Vector3());
    let row = 0;
    for (const [axis, key] of [
      ['X', 'x'],
      ['Y', 'z'],
      ['Z', 'y'],
    ]) {
      const ends = [];
      const [a, b] = ['x', 'y', 'z'].filter((k) => k !== key);
      for (const i of [bounds.min, bounds.max])
        for (const j of [bounds.min, bounds.max]) {
          const p = bounds.min.clone();
          p[a] = i[a];
          p[b] = j[b];
          const q = p.clone();
          q[key] = bounds.max[key];
          ends.push([project(p), project(q)]);
        }
      const [[x0, y1], [x1, y2]] = ends[0];
      const len = Math.hypot(x1 - x0, y2 - y1);
      const display = axis + '  ' + distance(size[key]);
      if (len < 90 || (axis === 'Z' && spread)) {
        const name = (axis === 'Z' && spread ? 'Assembled ' : '') + display;
        tag(name, width - ctx.measureText(name).width / 2 - 14, 19 + 21 * row++, gold);
        continue;
      }
      let nx = (y2 - y1) / len,
        ny = (x0 - x1) / len;
      if ((axis === 'X' && ny > 0) || (axis === 'Y' && nx < 0) || (axis === 'Z' && nx > 0)) {
        nx *= -1;
        ny *= -1;
      }
      const dot = ([x, y]) => x * nx + y * ny;
      const [p, q] = ends.sort((u, v) => dot(v[0]) - dot(u[0]))[0];
      ctx.strokeStyle = '#e4cf98';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const [x, y] of [p, q]) {
        line(x + nx * 3, y + ny * 3, x + nx * 26, y + ny * 26);
        line(x + nx * 13 - 3, y + ny * 13 - 3, x + nx * 23 + 3, y + ny * 23 + 3);
      }
      line(p[0] + nx * 18, p[1] + ny * 18, q[0] + nx * 18, q[1] + ny * 18);
      ctx.stroke();
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      ctx.save();
      ctx.translate((p[0] + q[0]) / 2 + nx * 18, (p[1] + q[1]) / 2 + ny * 18);
      ctx.rotate(Math.cos(angle) < 0 ? angle + Math.PI : angle);
      const label = ctx.measureText(display).width + 12;
      ctx.fillStyle = 'rgba(9, 24, 30, .92)';
      ctx.fillRect(-label / 2, -9, label, 18);
      ctx.fillStyle = gold;
      ctx.fillText(display, 0, 3.5);
      ctx.restore();
    }
  }
  if (bend) {
    const text = bend.angle ? 'Neutral R  ' + distance(Math.abs(bend.radius)) : 'Flat';
    tag(text, width / 2, 18, cyan);
  }
  if (section) {
    ctx.strokeStyle = '#ffc875';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    for (const p of section.corners) ctx.lineTo(...project(p.clone()));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    tag((spread && props.axis === 'Z' ? 'Display ' : '') + section.label, width / 2, 18, gold);
  }

  // The compass follows all orbit rotations, including views of the back.
  const mid = width - 41,
    y0 = height - 43;
  const inv = camera.quaternion.clone().invert();
  const axes = [
    [new Vector3(1, 0, 0), 'X', '#efaa83'],
    [new Vector3(0, 0, 1), 'Y', '#87ddd0'],
    [new Vector3(0, 1, 0), 'Z', '#c8cadf'],
  ];
  for (const [v, label, color] of axes) {
    v.applyQuaternion(inv);
    if (Math.hypot(v.x, v.y) < 0.25) continue;
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    line(mid, y0, mid + v.x * 22, y0 - v.y * 22);
    ctx.stroke();
    ctx.fillText(label, mid + v.x * 31, y0 - v.y * 31 + 4);
  }

  const length = roundStep((width < 430 ? 40 : 65) / scale),
    bar = length * scale;
  ctx.lineWidth = 1.3;
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.beginPath();
  line(18, height - 22, 18 + bar, height - 22);
  for (let i = 0; i <= 4; i++) {
    const x = 18 + (bar * i) / 4;
    line(x, height - (i % 4 ? 25 : 28), x, height - 20);
  }
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillText(distance(length), 18, height - 35);
  ctx.textAlign = 'center';

  // Highlight the currently inspected track on its own plane, stopping at
  // section cuts. A needle's tip never implies a synthesized vertical via.
  const inspect = hover ?? (selection.size === 1 ? selection.values().next().value : null);
  const site = model.sites.get(inspect),
    route = site?.route;
  if (route && site.metal.visible) {
    const color = route.status === 'routed' ? cyan : '#ff927f';
    if (route.status !== 'unrouted' && route.points.length) {
      const z = site.metal.position.y + props.doc.device.metalThickness;
      const point = (p) => new Vector3(p.x - model.origin.x, z, p.y - model.origin.y);
      let last = point(route.points[0]);
      ctx.beginPath();
      for (let i = 1; i < route.points.length; i++) {
        const next = point(route.points[i]);
        const d1 = plane.distanceToPoint(last),
          d2 = plane.distanceToPoint(next);
        if (d1 >= 0 || d2 >= 0) {
          const start = d1 < 0 ? last.clone().lerp(next, d1 / (d1 - d2)) : last;
          const end = d2 < 0 ? last.clone().lerp(next, d1 / (d1 - d2)) : next;
          ctx.moveTo(...project(bend ? bend.warp(start.clone()) : start.clone()));
          if (bend) {
            // Use the exact same arc seams as the metal, including reverse paths.
            const a = (start[bend.key] - bend.start) / bend.step;
            const b = (end[bend.key] - bend.start) / bend.step;
            const sign = b > a ? 1 : -1;
            const first = sign > 0 ? Math.floor(a) + 1 : Math.ceil(a) - 1;
            for (let j = first; (b - j) * sign > 0; j += sign) {
              ctx.lineTo(...project(bend.warp(start.clone().lerp(end, (j - a) / (b - a)))));
            }
          }
          ctx.lineTo(...project(bend ? bend.warp(end.clone()) : end.clone()));
        }
        last = next;
      }
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#071c2b9e';
      ctx.stroke();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = color;
      ctx.stroke();
      if (plane.distanceToPoint(last) >= 0) {
        bend?.warp(last);
        const [px, py] = project(last);
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (selection.size === 1 && selection.has(inspect)) {
      const label = String(route.padId || '').slice(0, 14);
      const value =
        route.status === 'routed'
          ? distance(route.length) + ' · ' + number(route.resistance) + ' Ω'
          : route.status;
      tag((width > 430 ? label + ' · ' : '') + value, width / 2, height - 13, color);
    }
  }

  const highlighted = [],
    labelled = new Set();
  const labels = options.labels && model.sites.size < 600;
  if (!labels && !selection.size && hover == null) return;
  for (const [id, site] of model.sites) {
    if (!site.part.visible || (!labels && !selection.has(id) && id !== hover)) continue;
    const v = new Vector3(site.x, site.height + site.part.position.y - site.part.base, site.y);
    bend?.warp(v);
    if (plane.distanceToPoint(v) < 0) continue;
    const [x, y] = project(v);
    const c = site.contact;
    const span = ['rectangle', 'ellipse'].includes(c.shape) ? Math.max(c.w, c.h) : c.w;
    const radius = Math.max(5, (span * scale) / 2 + 3);
    const name = id.length > 14 ? id.slice(0, 12) + '…' : id;
    if (selection.has(id) || id === hover) {
      if (selection.has(id)) highlighted.push({ site, x, y });
      const color = selection.has(id) ? cyan : gold;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
      if ((id === hover || selection.size <= 2) && x >= 0 && x <= width && y >= 0 && y <= height) {
        const side = x > width * 0.65 ? -1 : 1;
        const tx = x + side * (radius + 30),
          ty = y - radius - 22 < 12 ? y + radius + 22 : y - radius - 22;
        ctx.lineWidth = 1;
        ctx.beginPath();
        line(x, y, tx, ty);
        ctx.stroke();
        tag(name + ' · M' + site.layer, tx, ty, color);
      }
    } else if (labels && x > 10 && x < width - 10 && y > 12 && y < height - 12) {
      const cell = Math.floor(x / 48) + '-' + Math.floor(y / 22);
      if (labelled.has(cell)) continue;
      labelled.add(cell);
      tag(name, x, y - radius - 8);
    }
  }
  if (highlighted.length === 2 && selection.size === 2) {
    const [p, q] = highlighted;
    const length = Math.hypot(p.site.x - q.site.x, p.site.y - q.site.y);
    ctx.lineWidth = 1;
    ctx.strokeStyle = cyan;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    line(p.x, p.y, q.x, q.y);
    ctx.stroke();
    ctx.setLineDash([]);
    tag((bend ? 'Flat XY  ' : 'XY  ') + distance(length), (p.x + q.x) / 2, (p.y + q.y) / 2, cyan);
  }
}
