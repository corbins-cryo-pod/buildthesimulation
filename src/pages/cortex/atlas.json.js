import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cellAtlasEntries } from '../../lib/cortex/cell-atlas.js';

// Project the same source tracings as /cells/ once at build time. Only this
// preview is quantized. The experiment always loads its own full model data.
function swcEdges(asset) {
  const nodes = new Map();
  for (const row of readFileSync('public' + asset, 'utf8').split('\n')) {
    if (!row.trim() || row.startsWith('#')) continue;
    const [id, , x, y, , , parent] = row.trim().split(/\s+/).map(Number);
    nodes.set(id, { xy: [x, y], parent });
  }
  return [...nodes.values()].filter(n => nodes.has(n.parent))
    .map(n => [nodes.get(n.parent).xy, n.xy]);
}

function preview(paths) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const path of paths) for (const [x, y] of path) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const span = Math.max(x1 - x0, y1 - y0, 1);
  const toPoint = ([x, y]) => {
    const px = 140 + Math.round((x - (x0 + x1) / 2) * 256 / span);
    const py = 140 - Math.round((y - (y0 + y1) / 2) * 256 / span);
    return px + ',' + py;
  };
  let d = '', last;
  for (const path of paths) {
    let start = toPoint(path[0]);
    for (let i = 1; i < path.length; i++) {
      const end = toPoint(path[i]);
      if (end === start) continue;
      if (start !== last) d += 'M' + start;
      d += ' ' + end;
      start = last = end;
    }
  }
  return { d, span: Math.round(span) };
}

export function GET() {
  const base = 'public/assets/finger-pathway-atlas/v4/';
  const manifest = JSON.parse(readFileSync(base + 'cells/manifest.json', 'utf8'));
  const h01 = JSON.parse(readFileSync(base + 'h01/reference-neurites.json', 'utf8'));
  const entries = cellAtlasEntries(manifest, h01).map(entry => {
    let paths;
    if (entry.format === 'swc') paths = swcEdges(entry.asset);
    else if (entry.format === 'paths') {
      paths = JSON.parse(gunzipSync(readFileSync('public' + entry.asset))).paths.map(p => p.points);
    } else {
      const template = h01.templates.find(t => 'h01:' + t.sourceId === entry.id);
      paths = template.paths.map(p => p.points.map(([x, y]) => [x * 1000, y * 1000]));
    }
    // Electrical metadata is already in the solver registry.
    const identity = entry.format === 'swc' ? { id: entry.id, asset: entry.asset } : entry;
    return { ...identity, ...preview(paths) };
  });
  return Response.json(entries);
}
