import { contactBounds, LAYER_COLORS } from './model.js';
import { resizeContact, isVertical } from './device.js';
import { maskLayers, reticle } from './masks.js';

const cyan = '#80e6f4',
  cream = '#fff4d5',
  fault = '#ff7d65';
const mono = '11px "Courier New", monospace';
const fmt = (n) => +n.toFixed(2);
const metric = (value) => (value >= 1000 ? fmt(value / 1000) + ' mm' : fmt(value) + ' µm');
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function path(ctx, points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const { x, y } = points[i];
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
}
function site(ctx, c) {
  const { shape, x, y, w, rotation } = c,
    h = shape === 'square' ? w : c.h;
  const a = ((rotation || 0) * Math.PI) / 180;
  ctx.beginPath();
  if (shape === 'circle' || shape === 'ring') {
    ctx.arc(x, y, w / 2, 0, 2 * Math.PI);
    if (shape === 'ring' && c.inner > 0) {
      ctx.moveTo(x + c.inner / 2, y);
      ctx.arc(x, y, c.inner / 2, 0, 2 * Math.PI, true);
    }
  } else if (shape === 'ellipse') ctx.ellipse(x, y, w / 2, h / 2, a, 0, 2 * Math.PI);
  else {
    if (a) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
    }
    const left = (a ? 0 : x) - w / 2,
      top = (a ? 0 : y) - h / 2;
    if (c.radius) ctx.roundRect(left, top, w, h, c.radius);
    else ctx.rect(left, top, w, h);
    if (a) ctx.restore();
  }
}
export function drawContact(ctx, c, expand = 0) {
  const item = expand ? resizeContact(c, expand) : c;
  if (item) {
    site(ctx, item);
    ctx.fill('evenodd');
  }
}
function drawItem(ctx, item, stroke = false) {
  if (item.points) {
    path(ctx, item.points);
    if (item.width) {
      ctx.lineWidth = item.width;
      ctx.stroke();
    } else {
      ctx.closePath();
      ctx.fill();
      if (stroke) ctx.stroke();
    }
  } else {
    drawContact(ctx, item);
    if (stroke) ctx.stroke();
  }
}
export function fitView(rect, b, fraction = 0.88) {
  const scale = clamp(
    Math.min(rect.width / Math.max(1, b.maxX - b.minX), rect.height / Math.max(1, b.maxY - b.minY)) *
      fraction,
    0.000001,
    120
  );
  return { scale, x: (-(b.minX + b.maxX) / 2) * scale, y: (-(b.minY + b.maxY) / 2) * scale };
}

function frame(canvas) {
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
  const width = Math.round(w * ratio),
    height = Math.round(h * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = mono;
  return { ctx, w, h, ratio };
}

function spacing(scale, target) {
  const guess = target / scale,
    base = Math.pow(10, Math.floor(Math.log10(guess)));
  return base * (guess / base > 5 ? 10 : guess / base > 2 ? 5 : guess / base > 1 ? 2 : 1);
}

function grid(ctx, w, h, ox, oy, z, options) {
  ctx.fillStyle = '#131f23';
  ctx.fillRect(0, 0, w, h);
  const step = spacing(z, 54),
    px = step * z;
  ctx.lineWidth = 1;
  ctx.font = '10px "Courier New", monospace';
  if (options.showGrid) {
    let space = options.grid * z;
    while (space > 0 && space < 13) space *= 5;
    if (space > 0) {
      ctx.beginPath();
      ctx.strokeStyle = '#9bc3bb18';
      for (let x = ox % space; x < w; x += space) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = oy % space; y < h; y += space) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#9bc3bb55';
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, h);
    ctx.moveTo(0, oy);
    ctx.lineTo(w, oy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (options.rulers) {
    ctx.fillStyle = '#aec0b9';
    ctx.strokeStyle = '#b3c0b895';
    ctx.textAlign = 'center';
    ctx.beginPath();
    for (let k = Math.floor(-ox / px); ox + px * k < w; k++) {
      for (let j = 0; j < 5; j++) {
        const x = ox + px * (k + j / 5);
        ctx.moveTo(x, 0);
        ctx.lineTo(x, j ? 3 : 7);
      }
      if (ox + px * k > 42) ctx.fillText(fmt(k * step), ox + px * k, 18);
    }
    ctx.textAlign = 'left';
    for (let k = Math.floor(-oy / px); oy + px * k < h; k++) {
      for (let j = 0; j < 5; j++) {
        const y = oy + px * (k + j / 5);
        ctx.moveTo(0, y);
        ctx.lineTo(j ? 3 : 7, y);
      }
      if (oy + px * k > 30 && oy + px * k < h - 44) ctx.fillText(fmt(k * step), 10, oy + px * k + 3);
    }
    ctx.stroke();
    ctx.fillText('µm', 10, 18);
  }
}

function scaleBar(ctx, h, scale) {
  const unit = spacing(scale, 45);
  ctx.strokeStyle = cream;
  ctx.fillStyle = cream;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(18, h - 19);
  ctx.lineTo(18 + unit * scale, h - 19);
  for (const x of [18, 18 + unit * scale]) {
    ctx.moveTo(x, h - 23);
    ctx.lineTo(x, h - 15);
  }
  ctx.stroke();
  ctx.font = mono;
  ctx.textAlign = 'left';
  ctx.fillText(metric(unit), 18, h - 28);
}

function drawPlan(ctx, doc, result, g, layers, selection, z, o, hover) {
  const d = doc.device,
    routes = result?.routes ?? [],
    map = new Map(routes.map((t) => [t.contactId, t]));
  const visible = (l) => !o.layer || o.layer === l;
  const active = (id) => id === hover || selection.has(id);
  const colors = LAYER_COLORS;
  ctx.save();
  if (o.showSubstrate) {
    ctx.fillStyle = ctx.strokeStyle = '#294149';
    ctx.lineWidth = 1 / z;
    if (!g.ribbons) ctx.strokeStyle = '#709094';
    for (const a of layers[0].items) drawItem(ctx, a, !g.ribbons);
    if (isVertical(d)) {
      ctx.fillStyle = '#42616a';
      ctx.strokeStyle = '#acc1b6';
      for (const a of layers[1].items) drawItem(ctx, a, true);
    }
  }
  ctx.fillStyle = '#c0b492';
  if (d.alignment && o.marks) for (const item of layers.at(-1).items) drawItem(ctx, item);
  if (o.showTraces) {
    const drawTrace = (t, highlight) => {
      if (!visible(t.layer) || (t.status === 'unrouted' && !o.showAirwires)) return;
      ctx.lineWidth = Math.max(t.width, (highlight ? 2.5 : 0.7) / z);
      ctx.strokeStyle = t.status === 'routed' ? (highlight ? cream : colors[t.layer - 1]) : fault;
      if (t.status === 'unrouted') ctx.setLineDash([6 / z, 6 / z]);
      path(ctx, t.points);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    for (const t of routes) drawTrace(t, false);
    if (hover || selection.size) for (const t of routes) if (active(t.contactId)) drawTrace(t, true);
    for (const p of g.pads) {
      if (!visible(p.layer || 1)) continue;
      ctx.fillStyle = !result ? '#78928d' : active(p.contactId) ? cream : colors[(p.layer || 1) - 1];
      ctx.fillRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
      if (Math.min(p.w, p.h) * z > 10) {
        ctx.strokeStyle = '#101e2480';
        ctx.lineWidth = 1 / z;
        ctx.strokeRect(p.x - p.w / 2 + 2 / z, p.y - p.h / 2 + 2 / z, p.w - 4 / z, p.h - 4 / z);
      }
    }
  }
  if (o.showChannels)
    for (const t of g.channels) {
      path(ctx, t.points);
      ctx.strokeStyle = '#5ae2c197';
      ctx.lineWidth = t.width;
      ctx.stroke();
      ctx.strokeStyle = '#d1ffefb3';
      ctx.lineWidth = 0.85 / z;
      ctx.stroke();
    }
  if (o.showLights) {
    const color =
      d.wavelength < 450
        ? '#bb9dff'
        : d.wavelength < 500
          ? cyan
          : d.wavelength < 575
            ? '#96ee9f'
            : d.wavelength < 625
              ? '#ffd481'
              : '#ff8474';
    ctx.strokeStyle = color + '99';
    for (const guide of g.guides) drawItem(ctx, guide);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#ffffffb0';
    ctx.lineWidth = 0.6 / z;
    if (g.lights.length <= 100 && z * d.lightSize > 3) {
      ctx.shadowBlur = 6;
      ctx.shadowColor = color;
    }
    for (const light of g.lights) drawItem(ctx, light, z * d.lightSize > 10);
    ctx.shadowBlur = 0;
  }
  if (o.showGel) {
    ctx.fillStyle = '#e596ae35';
    ctx.strokeStyle = '#eda8c49c';
    ctx.lineWidth = 0.9 / z;
    for (const a of g.gel) drawItem(ctx, a, true);
  }
  if (o.showContacts)
    for (const c of doc.contacts) {
      const t = map.get(c.id),
        metal = t?.layer || c.layer || 1;
      if (!visible(metal)) continue;
      const focused = active(c.id);
      ctx.fillStyle = focused ? cream : colors[metal - 1] || fault;
      drawContact(ctx, c);
      if (z * c.w > 9 || focused || t?.status === 'unrouted') {
        ctx.strokeStyle = t && t.status !== 'routed' ? fault : focused ? 'white' : '#fff7dea5';
        ctx.lineWidth = (focused ? 1.6 : 0.75) / z;
        ctx.stroke();
        if (d.apertureInset > 0) {
          const opening = resizeContact(c, -d.apertureInset);
          if (opening) {
            site(ctx, opening);
            ctx.strokeStyle = '#0d2125aa';
            ctx.stroke();
          }
        }
      }
      if (focused) {
        const b = contactBounds(c, 4 / z);
        ctx.lineWidth = 1.3 / z;
        ctx.strokeStyle = selection.has(c.id) ? '#fff6cc' : cyan;
        ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
      }
      if (o.labels && (z * c.w >= 7 || doc.contacts.length <= 150)) {
        ctx.font = 11 / z + 'px monospace';
        ctx.fillStyle = '#fff9eb';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#14242af0';
        ctx.lineWidth = 2.7 / z;
        const y = contactBounds(c).minY - 5 / z;
        ctx.strokeText(c.id, c.x, y);
        ctx.fillText(c.id, c.x, y);
      }
    }
  ctx.restore();
}

export function renderCanvas(
  canvas,
  { doc, result, g, layers, selection, view, options, box, measure, hover, ghost }
) {
  const { ctx, w, h } = frame(canvas);
  if (!w || !h) return;
  const z = view.scale,
    ox = w / 2 + view.x,
    oy = h / 2 + view.y;
  grid(ctx, w, h, ox, oy, z, options);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(z, z);
  drawPlan(ctx, doc, result, g, layers, selection, z, options, hover);
  if (ghost) {
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = cyan;
    drawContact(ctx, ghost);
    ctx.globalAlpha = 1;
  }
  if (box) {
    ctx.strokeStyle = cream;
    ctx.lineWidth = 1 / z;
    ctx.fillStyle = '#ffecaa22';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }
  ctx.restore();
  if (measure) {
    const [a, b] = measure;
    const x = ox + a.x * z,
      y = oy + a.y * z,
      ex = ox + b.x * z,
      ey = oy + b.y * z;
    ctx.strokeStyle = cream;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = cream;
    for (const [u, v] of [
      [x, y],
      [ex, ey],
    ]) {
      ctx.beginPath();
      ctx.arc(u, v, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = mono;
    ctx.textAlign = 'center';
    const label = metric(Math.hypot(b.x - a.x, b.y - a.y));
    const cx = clamp((x + ex) / 2, 53, w - 53),
      cy = clamp((y + ey) / 2 - 13, 23, h - 20);
    ctx.fillStyle = '#112024';
    ctx.fillRect(cx - 50, cy - 12, 100, 21);
    ctx.fillStyle = cream;
    ctx.fillText(label, cx, cy + 2);
  }
  scaleBar(ctx, h, z);
}

// Rasterize one die at display resolution, then stamp it into each exposure.
// The physical SVG and GDS files remain vector drawings.
export function renderMask(canvas, doc, g, layers, key, view) {
  const { ctx, w, h, ratio } = frame(canvas);
  if (!w || !h) return;
  const { offsets } = reticle(g.bounds, doc.repeat),
    b = g.bounds;
  const z = view.scale,
    x0 = w / 2 + view.x,
    y0 = h / 2 + view.y;
  const dw = (b.maxX - b.minX) * z,
    dh = (b.maxY - b.minY) * z;
  ctx.fillStyle = '#292d2c';
  ctx.fillRect(0, 0, w, h);
  const bitmap = document.createElement('canvas');
  const scale = Math.min(ratio, 3072 / Math.max(dw, dh));
  bitmap.width = Math.max(1, Math.ceil(dw * scale));
  bitmap.height = Math.max(1, Math.ceil(dh * scale));
  const plot = bitmap.getContext('2d');
  plot.fillStyle = key === 'review' ? '#17252a' : '#f7f2e4';
  plot.fillRect(0, 0, bitmap.width, bitmap.height);
  plot.scale(bitmap.width / (b.maxX - b.minX), bitmap.height / (b.maxY - b.minY));
  plot.translate(-b.minX, -b.minY);
  plot.lineJoin = 'round';
  plot.lineCap = 'round';
  for (const l of layers) {
    if (key !== 'review' && l.key !== key && l.key !== 'marks') continue;
    plot.fillStyle = plot.strokeStyle = key === 'review' ? l.color : '#101010';
    plot.globalAlpha = key === 'review' && ['channels', 'guides', 'gel'].includes(l.key) ? 0.5 : 1;
    for (const shape of l.items) drawItem(plot, shape);
  }
  for (const { x, y } of offsets) ctx.drawImage(bitmap, x0 + (x + b.minX) * z, y0 + (y + b.minY) * z, dw, dh);
  scaleBar(ctx, h, z);
}
