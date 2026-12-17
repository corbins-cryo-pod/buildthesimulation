import { CochleaPlace as P } from './science/place.js';

const conditions = ['healthy', 'residual', 'implant', 'combined'];
const rows = 100,
  columns = 160,
  fibers = 31500;
const title = ' "Twentieth Century", sans-serif';
const italics = ' "TeX Gyre Schola", serif';
const mono = ' ui-monospace, monospace';
const paper = '#f4efdf',
  mint = '#9ae6d3',
  gold = '#ffc580',
  grey = '#afc8c8';
const surface = '#081a21';
const cache = new WeakMap();

// The same log(1 + count) ramp is used across conditions AND runs, including silence.
const cap = 512;
const levels = [0, 1, 4, 16, 64, cap];
const colors = [surface, '#194356', '#176875', '#40ad9c', '#b4e1a1', '#ffbd65'];
const ramp = new Uint8ClampedArray((cap + 1) * 3);
const key = (count) => Math.log1p(count) / Math.log1p(cap);
for (let i = 0; i <= cap; i++) {
  const upper = levels.findIndex((n) => n >= Math.max(1, i));
  const t = (key(i) - key(levels[upper - 1])) / (key(levels[upper]) - key(levels[upper - 1]));
  for (let k = 0; k < 3; k++) {
    const channel = (j) => parseInt(colors[j].slice(1 + 2 * k, 3 + 2 * k), 16);
    ramp[i * 3 + k] = P.mix(channel(upper - 1), channel(upper), t);
  }
}

function layout(w, h) {
  const tiny = w < 410,
    compact = w < 595 || h < 450;
  const pad = Math.round(P.clamp(w * 0.024, 7, 26));
  const x = Math.round(P.clamp(w * 0.235, tiny ? 96 : 136, 202));
  const width = w - pad - x;
  const top = Math.round(P.clamp(h * 0.082, 26, 68));
  const gap = Math.round(P.clamp(h * 0.019, 4, 16));
  const axis = Math.round(P.clamp(h * 0.055, 17, 38));
  const legend = Math.round(P.clamp(h * 0.073, 28, 60));
  const bottom = h - axis - legend;
  const unit = (bottom - top - gap * 5) / 5.32;
  const tracks = [];
  let y = top;
  for (const ratio of [0.61, 0.71, 1, 1, 1, 1]) {
    tracks.push({ y: Math.round(y), h: Math.round(y + unit * ratio) - Math.round(y) });
    y += unit * ratio + gap;
  }
  const fs = Math.round(P.clamp(Math.min(h / 44, w / 44), tiny ? 9 : 10, 13));
  return { w, h, tiny, compact, pad, x, width, top, bottom, tracks, fs, axis, legend };
}

export function pickComparison(x, y, width, height, result) {
  if (!result || !Number.isFinite(x) || !Number.isFinite(y) || width < 150 || height < 165) return {};
  const p = layout(width, height);
  if (x < 0 || x > p.x + p.width || y < p.top || y >= p.bottom + p.axis) return {};
  const pick = x >= p.x ? { timeMs: (result.durationMs * (x - p.x)) / p.width } : {};
  for (const [i, condition] of conditions.entries()) {
    const row = p.tracks[i + 2];
    if (y >= row.y && y < row.y + row.h) {
      if (x < p.x) return { condition };
      // Each heat cell summarizes a group. Use the continuous click coordinate to
      // select the underlying fiber, never imply that the population bin is one spike.
      return { ...pick, condition, index: Math.floor(((y - row.y) / row.h) * fibers) };
    }
  }
  return pick;
}

function label(g, text, x, y, font, color = paper, align = 'left', width = 999) {
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.font = font;
  g.fillText(text, x, y, width);
}

function rule(g, x1, y1, x2, y2, color, weight = 1) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = weight;
  g.stroke();
}

function buffer(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Preserve sample extrema per screen pixel to avoid aliasing high-frequency tones.
function drawInputs(g, p, result) {
  const { x, width, tracks, fs, pad, tiny, compact } = p;
  const { samples, pulses, durationMs } = result;
  const [audio, train] = tracks;
  const mid = audio.y + audio.h / 2;
  let peak = 0,
    maximum = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  for (const pulse of pulses) maximum = Math.max(maximum, pulse.amp);
  rule(g, x, mid, x + width, mid, '#395960');
  const scale = peak ? (audio.h * 0.455) / peak : 0;
  const pixels = Math.round(width * g.getTransform().a);
  g.fillStyle = mint;
  for (let j = 0; j < pixels; j++) {
    let lo = Infinity,
      hi = -Infinity;
    for (
      let n = Math.floor((j * samples.length) / pixels);
      n < Math.min(samples.length, ((j + 1) * samples.length) / pixels);
      n++
    ) {
      lo = Math.min(lo, samples[n]);
      hi = Math.max(hi, samples[n]);
    }
    if (lo !== 0 || hi !== 0)
      g.fillRect(
        x + (width * j) / pixels,
        mid - hi * scale,
        width / pixels + 0.22,
        Math.max(0.85, (hi - lo) * scale),
      );
  }
  const lane = train.h / 16;
  for (let i = 0; i < 16; i += 4) {
    g.fillStyle = '#123039';
    g.fillRect(x, train.y + i * lane, width, lane * 2);
  }
  g.fillStyle = gold;
  for (const event of pulses) {
    if (event.amp <= 0) continue;
    g.globalAlpha = 0.24 + 0.76 * P.clamp(event.amp / maximum);
    const left = x + (width * event.timeMs) / durationMs;
    g.fillRect(left, train.y + (event.contact + 0.08) * lane, Math.min(x + width - left, 1.5), lane * 0.84);
  }
  g.globalAlpha = 1;
  const size = tiny ? 12 : compact ? 14 : Math.min(19, fs + 5);
  const labelX = pad + (tiny ? 2 : 5);
  const f = fs + 'px' + mono;
  const split = audio.h > 1.95 * size;
  label(g, 'Sound', labelX, mid - (split ? fs * 0.64 : 0), '700 ' + size + 'px' + title, mint);
  const amplitude = peak > 0 && peak < 0.001 ? peak.toExponential(1) : Number(peak.toPrecision(2));
  label(
    g,
    amplitude + ' Pa' + (!compact && x > 175 ? ' peak' : ''),
    split ? labelX : x - 7,
    split ? mid + size * 0.65 : mid,
    f,
    grey,
    split ? 'left' : 'right',
    split ? x - labelX - 5 : x - labelX - 43,
  );
  const cy = train.y + train.h / 2;
  label(g, 'Pulses', labelX, cy - (split ? fs * 0.64 : 0), '700 ' + size + 'px' + title, gold);
  if (split)
    label(
      g,
      Math.round(maximum) + ' µA' + (!compact && x > 175 ? ' peak' : ''),
      labelX,
      cy + size * 0.65,
      f,
      grey,
    );
  label(g, compact ? '1' : 'E1', x - 7, train.y + fs / 2, f, grey, 'right');
  label(g, compact ? '16' : 'E16', x - 7, train.y + train.h - fs / 2, f, grey, 'right');
}

function drawMap(g, p, track, response, tile) {
  const { x, width, fs, tiny, compact } = p;
  const { y, h } = track;
  const raster = tile.getContext('2d');
  // Compress vertically in spike count space on small displays. Preserve the
  // boundaries of each 2 ms bin horizontally, even on low-resolution screens.
  const nRows = Math.min(rows, Math.round(h * g.getTransform().d));
  const pixels = raster.createImageData(columns, nRows);
  for (let row = 0; row < nRows; row++) {
    const start = (row * rows) / nRows;
    const end = ((row + 1) * rows) / nRows;
    for (let col = 0; col < columns; col++) {
      let weighted = 0;
      for (let i = Math.floor(start); i < end; i++) {
        const weight = Math.min(end, i + 1) - Math.max(start, i);
        weighted += response.heat[i * columns + col] * weight;
      }
      const value = weighted / (end - start);
      const n = Math.min(cap, Math.floor(value)) * 3;
      const frac = value - Math.floor(value);
      const pos = (row * columns + col) * 4;
      for (let k = 0; k < 3; k++) {
        const j = Math.min(cap * 3, n + 3);
        pixels.data[pos + k] = P.mix(ramp[n + k], ramp[j + k], frac);
      }
      pixels.data[pos + 3] = 255;
    }
  }
  raster.putImageData(pixels, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(tile, 0, 0, columns, nRows, x, y, width, h);
  const ticks = h > 120 ? [20000, 4000, 1000, 250, 20] : [20000, 1000, 20];
  for (const hz of ticks) {
    const yy = y + h * P.place(hz);
    const display = (hz >= 1000 ? hz / 1000 + 'k' : hz) + (!tiny && hz === 20 ? ' Hz' : '');
    const textY = P.clamp(yy, y + fs / 2, y + h - fs / 2);
    if (hz !== 1000 || !compact) {
      label(g, display, x - 7, textY, fs + 'px' + mono, grey, 'right');
    } else if (h >= 32) {
      label(g, tiny ? 'Hz' : '1k', x - 7, textY, fs + 'px' + mono, grey, 'right');
    }
    rule(g, x - 4, yy, x, yy, '#61878a');
    if (hz < 20000 && hz > 20) rule(g, x, yy, x + width, yy, '#b2e5dc20');
  }
}

function drawScale(g, p) {
  const { x, width, fs, tiny, compact, pad, h, legend } = p;
  const size = fs + 'px' + mono;
  const top = h - legend;
  const left = x + 2,
    length = width - (tiny ? 16 : 23);
  const tall = Math.min(12, Math.round(legend * 0.22));
  const grad = g.createLinearGradient(left, 0, left + length, 0);
  levels.forEach((count, k) => grad.addColorStop(key(count), colors[k]));
  const y = top + legend * 0.19;
  g.fillStyle = grad;
  g.fillRect(left, y, length, tall);
  g.lineWidth = 0.7;
  g.strokeStyle = '#9ac4c558';
  g.strokeRect(left, y, length, tall);
  for (const count of levels) {
    label(
      g,
      String(count) + (count === cap ? '+' : ''),
      left + key(count) * length,
      y + tall + legend * 0.28,
      size,
      grey,
      'center',
    );
  }
  const start = pad + (tiny ? 2 : 5);
  label(
    g,
    compact ? 'Spikes per bin' : 'Spikes per bin · log',
    start,
    top + legend * 0.3,
    '700 ' + (fs + 3) + 'px' + title,
    paper,
    'left',
    x - start - 10,
  );
  label(g, '315 fibers × 2 ms', start, top + legend * 0.75, size, grey, 'left', x - start - 10);
}

function backdrop(ctx, p, result) {
  const { w, h, x, width, fs, tracks, compact, bottom, axis } = p;
  const { a, d } = ctx.getTransform();
  const fonts = document.fonts?.status;
  const memo = cache.get(result);
  if (memo && memo.w === w && memo.h === h && memo.a === a && memo.d === d && memo.fonts === fonts)
    return memo.image;
  const image = buffer(Math.ceil(w * a), Math.ceil(h * d));
  const g = image.getContext('2d');
  g.setTransform(a, 0, 0, d, 0, 0);
  g.fillStyle = '#10252c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = surface;
  for (const row of tracks) g.fillRect(x, row.y, width, row.h);
  drawInputs(g, p, result);
  const tile = buffer(columns, rows);
  conditions.forEach((mode, i) => drawMap(g, p, tracks[i + 2], result.responses[mode], tile));
  const div = width < 255 ? 4 : width < 570 ? 8 : 16;
  for (let n = 0; n <= div; n++) {
    const left = x + (width * n) / div;
    const major = div === 4 || n % 2 === 0;
    if (n > 0 && n < div) {
      for (const row of tracks) rule(g, left, row.y, left, row.y + row.h, major ? '#b2e5dc29' : '#b2e5dc14');
    }
    if (major) {
      rule(g, left, bottom, left, bottom + axis * 0.2, '#94bdb9');
      label(
        g,
        (result.durationMs * n) / div + (n === div ? ' ms' : ''),
        left,
        bottom + axis * 0.57,
        fs + 'px' + mono,
        grey,
        n === div ? 'right' : 'center',
      );
    }
  }
  if (!compact) {
    const cy = p.top * 0.5;
    label(g, 'Auditory nerve response', p.pad, cy, '700 ' + Math.min(26, fs + 11) + 'px' + title);
    if (w > 886)
      label(g, 'Select a time and place to inspect', w * 0.48, cy, 'italic 15px' + italics, grey, 'center');
  }
  drawScale(g, p);
  cache.set(result, { image, w, h, a, d, fonts });
  return image;
}

export function paintComparison(ctx, width, height, result, { timeMs, index, condition }) {
  if (!result || width < 150 || height < 165) return;
  const p = layout(width, height);
  const { w, tiny, compact, top, tracks, x, fs, pad, bottom } = p;
  ctx.save();
  const bg = backdrop(ctx, p, result);
  const { a, d } = ctx.getTransform();
  ctx.drawImage(bg, 0, 0, bg.width / a, bg.height / d);
  const timeX = x + p.width * P.clamp(timeMs / result.durationMs);
  const place = (P.clamp(index, 0, fibers - 1) + 0.5) / fibers;
  const hz = Math.round(P.freq((Math.floor(index / 9) + 0.5) / 3500));
  const status = 'G' + String(index + 1).padStart(5, '0') + ' · ' + hz.toLocaleString('en-US') + ' Hz';
  label(
    ctx,
    status,
    compact ? pad : w - pad - 111,
    top / 2,
    fs + 2 + 'px' + mono,
    mint,
    compact ? 'left' : 'right',
  );
  label(ctx, timeMs.toFixed(2) + ' ms', w - pad, top / 2, fs + 2 + 'px' + mono, gold, 'right');
  const nameSize = tiny ? 12 : compact ? 15 : Math.min(21, fs + 6);
  const textX = pad + (tiny ? 2 : 5);
  for (const [i, mode] of conditions.entries()) {
    const active = mode === condition;
    const { y, h } = tracks[i + 2];
    const selectedY = y + place * h;
    const response = result.responses[mode];
    if (active) {
      ctx.fillStyle = '#17373d';
      ctx.fillRect(0, y, x - (tiny ? 26 : 42), h);
      ctx.fillStyle = mint;
      ctx.fillRect(0, y, 3, h);
      ctx.strokeStyle = '#9ae6d39c';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, p.width + 1, h + 1);
    }
    const middle = y + h / 2;
    const detail = !compact && h > 65 && x > 155;
    const labelWidth = x - textX - (tiny ? 28 : 49);
    const count =
      tiny && response.total >= 10000
        ? (response.total / 1000).toFixed(1) + 'k'
        : response.total.toLocaleString('en-US');
    const lines = h >= 32 ? (detail ? 3 : 2) : 1;
    const nameY = middle - ((lines - 1) * (fs + 6)) / 2;
    label(
      ctx,
      mode[0].toUpperCase() + mode.slice(1),
      textX,
      nameY,
      '700 ' + nameSize + 'px' + title,
      active ? mint : paper,
      'left',
      labelWidth,
    );
    if (lines > 1)
      label(ctx, count + ' spikes', textX, nameY + fs + 7, fs + 'px' + mono, grey, 'left', labelWidth);
    if (detail)
      label(
        ctx,
        response.recruited.toLocaleString('en-US') + ' fibers',
        textX,
        nameY + (fs + 6) * 2,
        fs + 'px' + mono,
        grey,
        'left',
        labelWidth,
      );
    ctx.setLineDash([4, 4]);
    rule(ctx, x, selectedY, x + p.width, selectedY, active ? '#fbf6dfdd' : '#fbf6df70');
    ctx.setLineDash([]);
    if (active) {
      ctx.beginPath();
      ctx.arc(timeX, selectedY, compact ? 3.5 : 5, 0, Math.PI * 2);
      ctx.strokeStyle = paper;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  rule(ctx, timeX, top - 3, timeX, bottom, '#ffd490', 1.2);
  ctx.beginPath();
  ctx.moveTo(timeX - 3.8, top - 3);
  ctx.lineTo(timeX + 3.8, top - 3);
  ctx.lineTo(timeX, top + 3);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.restore();
}
