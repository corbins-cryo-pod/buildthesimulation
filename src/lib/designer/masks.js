import { contactSvg } from './export.js';
import { geometry, isVertical, resizeContact } from './device.js';
import { clamp, finite, LAYER_COLORS } from './model.js';

export function repeatSettings(input = {}) {
  return {
    columns: clamp(Math.floor(finite(input?.columns, 1)), 1, 20),
    rows: clamp(Math.floor(finite(input?.rows, 1)), 1, 20),
    street: clamp(finite(input?.street, 150), 0, 50000),
  };
}
export function reticle(bounds, settings) {
  const { columns, rows, street } = repeatSettings(settings);
  const stepX = bounds.maxX - bounds.minX + street;
  const stepY = bounds.maxY - bounds.minY + street;
  const offsets = Array.from({ length: rows * columns }, (_, i) => ({
    x: (i % columns) * stepX,
    y: Math.floor(i / columns) * stepY,
  }));
  return {
    offsets,
    box: { ...bounds, maxX: bounds.maxX + (columns - 1) * stepX, maxY: bounds.maxY + (rows - 1) * stepY },
  };
}
function rect(x, y, w, h, radius = 0) {
  return { x, y, w, h, shape: 'rectangle', rotation: 0, radius: Math.min(radius, w / 2, h / 2) };
}
function padShape(p, margin = 0) {
  return rect(p.x, p.y, p.w + 2 * margin, p.h + 2 * margin);
}

function carrier(doc, routes, g) {
  const { routing: r, contacts } = doc;
  if (g.ribbons) {
    return [
      ...routes
        .filter((t) => t.status !== 'unrouted')
        .map((t) => ({ points: t.points, width: t.width + 2 * r.insulationMargin })),
      ...contacts.map((c) =>
        resizeContact(c.shape === 'ring' ? { ...c, shape: 'circle' } : c, r.substrateMargin)
      ),
      ...g.pads.map((p) => padShape(p, r.insulationMargin)),
    ];
  }
  const { minX, minY, maxX, maxY } = g.board;
  return [
    rect(
      (minX + maxX) / 2,
      (minY + maxY) / 2,
      maxX - minX,
      maxY - minY,
      g.shanks.length ? 0 : r.substrateRadius
    ),
    ...g.shanks.map((s) => ({ points: s.points })),
  ];
}

// Independent positive drawings. Unresolved paths are never turned into metal.
// IDs and GDS layer numbers are stable when optional processes are switched off.
export function maskLayers(doc, result, g = geometry(doc, result)) {
  const { device: d, routing: r, contacts } = doc;
  const routes = result?.routes ?? [];
  const byId = new Map(routes.map((t) => [t.contactId, t]));
  const layers = [];
  const add = (key, number, name, color, items) => layers.push({ key, number, name, color, items });
  add('substrate', 10, 'Substrate', '#527480', carrier(doc, routes, g));
  if (isVertical(d))
    add(
      'needles',
      11,
      'Needle bases',
      '#b7c0c2',
      contacts.map((c) => ({
        x: c.x,
        y: c.y,
        w: d.shankWidth,
        h: d.shankWidth,
        shape: 'circle',
        rotation: 0,
      }))
    );
  for (let m = 1; m <= r.layers; m++) {
    const sites = contacts.filter((c) => (byId.get(c.id)?.layer || c.layer || 1) === m);
    const traces = routes.filter((t) => t.layer === m && t.status === 'routed');
    const pads = g.pads.filter((p) => (p.layer || byId.get(p.contactId)?.layer || 1) === m);
    add('metal-' + m, m, 'Metal ' + m, LAYER_COLORS[m - 1], [
      ...traces,
      ...sites,
      ...pads.map((p) => padShape(p)),
    ]);
  }
  const apertures = contacts.map((c) => resizeContact(c, -d.apertureInset)).filter(Boolean);
  add('openings', 20, 'Openings', '#fdeccb', [...apertures, ...g.pads.map((p) => padShape(p))]);
  if (g.guides.length) add('guides', 30, 'Waveguides', '#8ba9f7', g.guides);
  if (g.lights.length)
    add('light', 31, d.optical === 'led' ? 'LED footprints' : 'Light windows', '#70deff', g.lights);
  if (g.channels.length) add('channels', 40, 'Microchannels', '#53c8b2', g.channels);
  if (g.gel.length) add('gel', 50, 'Hydrogel', '#e79dba', g.gel);
  if (g.marks.length)
    add(
      'marks',
      90,
      'Registration',
      '#d1b993',
      g.marks.flatMap(({ x, y, size: s }) => [rect(x, y, s, s / 8), rect(x, y, s / 8, s)])
    );
  return layers;
}

const num = (n) => +n.toFixed(6);
const esc = (value) =>
  String(value).replace(
    /[<>&"']/g,
    (c) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;',
      })[c]
  );
function svgItem(item, color) {
  if (item.points) {
    const points = item.points.map((p) => num(p.x) + ',' + num(p.y)).join(' ');
    if (!item.width) return `<polygon points="${points}" fill="${color}"/>`;
    const net = item.contactId ? ` data-net="${esc(item.contactId)}"` : '';
    return `<polyline${net} points="${points}" fill="none" stroke="${color}" stroke-width="${num(item.width)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (item.radius) {
    return `<rect x="${num(item.x - item.w / 2)}" y="${num(item.y - item.h / 2)}" width="${num(item.w)}" height="${num(item.h)}" rx="${num(item.radius)}" fill="${color}"/>`;
  }
  return contactSvg(item, color);
}

// The repeated cell is a local definition so arrays never duplicate path strings.
export function maskSvg(
  doc,
  result,
  key = 'review',
  g = geometry(doc, result),
  layers = maskLayers(doc, result, g)
) {
  const review = key === 'review';
  const selected = layers.filter((l) => review || l.key === key || l.key === 'marks');
  if (!review && !layers.some((l) => l.key === key)) throw Error('Choose an enabled mask layer.');
  const { box: b, offsets } = reticle(g.bounds, doc.repeat);
  const w = b.maxX - b.minX,
    h = b.maxY - b.minY;
  const body = selected
    .map(({ items, key, color, number }) => {
      const fill = !review
        ? '#000'
        : ['substrate', 'openings', 'needles'].includes(key)
          ? { substrate: '#25373d', openings: '#fff2c8', needles: '#61757a' }[key]
          : color;
      const opacity = review && ['gel', 'channels', 'guides'].includes(key) ? ' opacity=".52"' : '';
      return `<g id="${key}" data-layer="${number}"${opacity}>${items.map((s) => svgItem(s, fill)).join('\n')}</g>`;
    })
    .join('\n');
  const copies = offsets.map((p) => `<use xlink:href="#die" x="${num(p.x)}" y="${num(p.y)}"/>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${num(w / 1000)}mm" height="${num(h / 1000)}mm" viewBox="${[b.minX, b.minY, w, h].map(num).join(' ')}">
<title>${esc(doc.name)} · ${esc(key)}</title>
<metadata>Concept drawing in µm. Positive geometry. Unrouted and conflicting leads omitted. Check layer access, clearances, bias and process polarity. ${result?.checks?.errors ?? 'Pending'} geometry errors.</metadata>
${offsets.length === 1 ? body : '<defs><g id="die">' + body + '</g></defs>' + copies}</svg>`;
}
