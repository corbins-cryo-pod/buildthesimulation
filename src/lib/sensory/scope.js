// All drawing functions consume a SignalWindow and source metadata. The
// view knows nothing about hair cells, optic nerves or field geometry.
import { kernel, record } from './recording.js';
export function context(canvas) {
  const d = Math.min(2, window.devicePixelRatio || 1),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return null;
  if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d);
  if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return { ctx, w, h, d };
}
const mono = 'ui-monospace,Consolas,monospace';
export function makeScope(canvas, choose) {
  let hits = [];
  canvas.addEventListener('click', (e) => {
    const row = hits.find((r) => e.offsetY >= r.y && e.offsetY < r.end);
    if (row) choose(row);
  });
  return function paint({
    history,
    rows,
    selected,
    probes,
    active,
    windowMs,
    colors,
    raster = false,
    sites = false,
    unit = 'Hz',
    sourceLabel = 'FIBER',
  }) {
    const setup = context(canvas);
    if (!setup || !history.started) return [];
    const { ctx: c, w, h } = setup;
    c.clearRect(0, 0, w, h);
    const small = w < 445,
      x0 = small ? 57 : 113,
      x1 = w - (small ? 31 : 40),
      width = x1 - x0;
    const now = history.cursor,
      start = now - windowMs * 1000;
    const scale = width / (now - start),
      at = (t) => x0 + (t - start) * scale;
    const duration = Math.max(0.001, (now - Math.max(history.start, start)) / 1e6);
    const stroke = (color, width = 1) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    };
    const line = (a, b, x, y, color) => {
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(x, y);
      stroke(color);
    };
    const text = (s, x, y, col = '#b8cbca', align = 'left', size = 10) => {
      c.fillStyle = col;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.font = size + 'px ' + mono;
      c.fillText(s, x, y);
    };
    const step = Math.max(21, Math.min(44, (h - 58 - rows.length * 11) / probes.length));
    const top = 16 + step * probes.length + 20;
    const stride = (h - top - 19) / rows.length;
    hits = [];
    const divisions = w < 360 ? 4 : 5;
    for (let j = 0; j <= divisions; j++) {
      const x = x0 + (width * j) / divisions;
      line(x, 16, x, h - 19, '#9abaaf36');
      text(
        j === divisions ? 'now' : '−' + +(windowMs * (1 - j / divisions)).toFixed(1) + (j === 0 ? ' ms' : ''),
        x,
        h - 8,
        '#aec3c1',
        'center',
        10,
      );
    }
    for (const block of history.blocks)
      for (const t of block.pulses || []) {
        if (t < start || t >= now) continue;
        const x = at(t);
        line(x, 16, x, h - 19, '#e8a24833');
        line(x, 13, x, 17, '#e9b96e');
      }
    text(small ? 'µV' : 'CONTACT · µV', 7, 9);
    text('20 kHz', x0 + 3, 9);
    text('HITS', w - 5, 9, '#bed2cc', 'right');
    const traces = probes.map(({ lead, threshold }, i) => {
      const y = 16 + i * step,
        mid = y + step / 2,
        r = record(history, lead, windowMs * 1000, threshold);
      hits.push({ y, end: y + step, probe: i });
      if (active === i) {
        c.fillStyle = '#8ccfb310';
        c.fillRect(0, y, w, step);
      }
      let range = Math.abs(threshold) > 50 ? 100 : 50;
      for (const v of r.samples) while (Math.abs(v) > range) range *= 2;
      const yy = (v) => mid - (v / range) * step * 0.44;
      text('E' + (i + 1) + ' ±' + range, 6, mid - 5, '#e7e0ce', 'left', small ? 9 : 11);
      text(threshold + ' µV', 6, mid + 6, '#e6bc83', 'left', small ? 9 : 10);
      text(String(r.marks.length), w - 6, mid, '#edc17a', 'right', 11);
      line(x0, mid, x1, mid, '#98cfc433');
      c.setLineDash([3, 4]);
      line(x0, yy(threshold), x1, yy(threshold), '#f3b47185');
      c.setLineDash([]);
      c.beginPath();
      for (let x = 0; x < width; x++) {
        const lo = Math.floor((x * r.samples.length) / width);
        const hi = Math.max(lo + 1, Math.floor(((x + 1) * r.samples.length) / width));
        let a = r.samples[lo],
          b = a;
        for (let k = lo + 1; k < hi; k++) {
          a = Math.min(r.samples[k], a);
          b = Math.max(r.samples[k], b);
        }
        c.lineTo(x0 + x, yy(a));
        if (a !== b) c.lineTo(x0 + x, yy(b));
      }
      stroke('#afe9e1');
      for (const j of r.marks) {
        const x = x0 + (j / r.samples.length) * width;
        line(x, y + step - 3, x, y + step, '#efb868');
      }
      return r;
    });
    line(0, top - 19, w, top - 19, '#b6c5b959');
    text(sourceLabel, 7, top - 9);
    if (!small) text(sites ? '±µV' : unit, 105, top - 9, '#b8cbca', 'right');
    text(
      sites
        ? small
          ? 'SITE · ±µV'
          : 'SITE VOLTAGE · RANGE ±µV'
        : raster
          ? 'SPIKE EVENTS'
          : small
            ? 'UNIT · NORM.'
            : 'UNIT WAVEFORM · NORMALIZED',
      x0 + 3,
      top - 9,
    );
    text(sites ? 'HITS' : 'sp/s', w - 5, top - 9, '#b8cbca', 'right');
    const size = Math.max(8, Math.min(11.5, stride * 0.85));
    for (let k = 0; k < rows.length; k++) {
      const { id, label, detail } = rows[k],
        y = top + k * stride,
        center = y + stride * 0.5;
      const sel = id === selected;
      hits.push({ id, y, end: y + stride });
      if (sel || k % 8 < 4) {
        c.fillStyle = sel ? '#ecbb6530' : '#a0cabe08';
        c.fillRect(0, y, w, stride);
      }
      if (sel) {
        c.fillStyle = '#ffd18a';
        c.fillRect(0, y, 3, stride);
      }
      text(label, 7, center, sel ? '#ffe0a4' : '#d5e1df', 'left', size);
      if (sites) {
        const trace = record(history, rows[k].lead, windowMs * 1000, probes[active].threshold);
        let max = 50;
        for (const v of trace.samples) while (Math.abs(v) > max) max *= 2;
        const a = x0 + (small ? 26 : 0);
        text(String(max), small ? a - 4 : 105, center, '#9ebdbb', 'right', size);
        line(a, center, x1, center, '#94bfb548');
        c.beginPath();
        for (let j = 0; j < trace.samples.length; j++)
          c.lineTo(
            a + ((x1 - a) * j) / trace.samples.length,
            center - (trace.samples[j] / max) * stride * 0.46,
          );
        stroke(sel ? '#ffda8c' : '#9edfd8', 1);
        for (const j of trace.marks) {
          const x = a + ((x1 - a) * j) / trace.samples.length;
          line(x, y + stride - 2, x, y + stride, '#efb868');
        }
        text(String(trace.marks.length), w - 6, center, '#edd5a1', 'right', size);
        continue;
      }
      if (!small) text(detail, 105, center, sel ? '#ffe0a4' : '#9ebdbb', 'right', size);
      const zero = y + stride * 0.68;
      line(x0, zero, x1, zero, sel ? '#e1c189a0' : '#94bfb548');
      let n = 0;
      c.save();
      c.beginPath();
      c.rect(x0, y, width, stride);
      c.clip();
      history.visit(id, start - 2450, now, (t, tag) => {
        if (t >= start) n++;
        const x = at(t);
        c.beginPath();
        if (raster) {
          c.moveTo(x, y + 1);
          c.lineTo(x, y + stride - 1);
        } else {
          // Always retain the dominant lobe even below one pixel per ms.
          c.moveTo(x, zero);
          if (scale < 0.009) {
            c.lineTo(x + 340 * scale, zero - stride * 0.6);
            c.lineTo(x + 870 * scale, zero + stride * 0.19);
            c.lineTo(x + 1600 * scale, zero);
          } else
            for (let j = 0; j < kernel.length; j++)
              c.lineTo(x + 50 * j * scale, zero + kernel[j] * stride * 0.57);
        }
        stroke(colors[tag] || '#eee5d5', sel ? 1.55 : 1.1);
      });
      c.restore();
      text(String(Math.round(n / duration)), w - 6, center, sel ? '#ffdaa3' : '#d5e0d7', 'right', size);
    }
    return traces;
  };
}

// A compact 32-line overview for screens where the labeled scope is below
// the fold. This is an event raster with the same rows, cursor and timescale.
export function overview(canvas, history, rows, selected, windowMs, colors) {
  const setup = context(canvas);
  if (!setup) return;
  const { ctx: c, w, h } = setup,
    x0 = 58,
    x1 = w - 10,
    start = history.cursor - windowMs * 1000;
  c.clearRect(0, 0, w, h);
  c.font = '10px ' + mono;
  c.fillStyle = '#b8cbca';
  c.fillText(rows.length + ' units', 6, h * 0.46);
  c.fillText(windowMs + ' ms', 6, h * 0.62);
  const step = (h - 8) / rows.length;
  for (let k = 0; k < rows.length; k++) {
    const { id } = rows[k],
      y = 4 + step * k;
    if (k % 8 < 4 || id === selected) {
      c.fillStyle = id === selected ? '#c59c50' : '#163439';
      c.fillRect(x0, y, x1 - x0, step);
    }
    history.visit(id, start, history.cursor, (t, tag) => {
      c.fillStyle = colors[tag] || '#eee5d5';
      c.fillRect(x0 + ((t - start) * (x1 - x0)) / (windowMs * 1000), y, 1.6, Math.max(1.5, step - 0.4));
    });
  }
}
