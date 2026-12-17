import { endings } from './guide.mjs';

// The wrist landmark defines one shared transverse plane. Individual fiber
// landmarks differ slightly in y, so comparing the landmark triples would
// give a 3D distance rather than the distance in this section.
function intersect(points, y) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a[1] === b[1] || (a[1] - y) * (b[1] - y) > 0) continue;
    const t = (y - a[1]) / (b[1] - a[1]);
    return [a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])];
  }
  return null;
}

const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
export function wristSection(model) {
  const [x, y, z] = model.regions.find(r => r.id === 'nerve').center;
  const cells = new Map(model.cells.map(c => [c.id, c]));
  const fibers = [];
  for (const route of model.routes) {
    if (!['touch', 'pain'].includes(route.kind)) continue;
    const mark = route.landmarks.find(m => m.region === 'nerve');
    const cell = mark && cells.get(mark.cellId);
    const axon = cell?.branches.find(b => b.role === 'axon');
    const cut = axon && intersect(axon.points, y);
    if (!cut) continue;
    fibers.push({
      routeId: route.id, cellId: cell.id, type: cell.type, kind: route.kind,
      x: (cut[0] - x) * 1000, z: (cut[1] - z) * 1000,
    });
  }
  return { yMm: y, fibers };
}

// All distances in the plot and readout are in-plane micrometres.
export function wristNeighbors(fibers, selected) {
  return fibers.filter(f => f.routeId !== selected.routeId)
    .map(fiber => ({ fiber, distanceUm: distance(selected, fiber) }))
    .sort((a, b) => a.distanceUm - b.distanceUm || a.fiber.cellId.localeCompare(b.fiber.cellId));
}

const css = `
.wrist-section{container-type:inline-size}
.wrist-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(245px,1fr);gap:24px;align-items:center}
.wrist-section .wrist-plot{display:block;width:100%;max-width:404px;margin:auto;cursor:crosshair;touch-action:manipulation;color:var(--ink);user-select:none}
.wrist-section .wrist-key{display:flex;align-items:center;gap:6px;font-size:14px;flex-wrap:wrap;max-width:404px;margin:auto}
.wrist-key i{width:10px;height:10px;display:inline-block}
.wrist-key .wrist-touch{border-radius:50%;border:2px solid currentColor}
.wrist-key .wrist-pain{background:currentColor;transform:rotate(45deg);width:8px;height:8px;margin-left:6px}
.wrist-key .wrist-zoom{color:var(--teal);padding:0 2px;min-height:42px;margin-left:auto;text-decoration:underline}
.wrist-section label.wrist-a,.wrist-section .wrist-radius label{display:block;padding:0}
.wrist-section .wrist-label{display:flex;align-items:center;gap:8px;font-size:12px}
.wrist-label b{font:13px/1 var(--small);height:22px;width:22px;display:grid;place-items:center;border:2px solid currentColor;flex-shrink:0}
.wrist-section .wrist-a{color:var(--rust)}
.wrist-a b{border-radius:50%}
.wrist-section .wrist-b{color:var(--teal)}
.wrist-section select{width:100%;height:43px;margin:8px 0 6px;background:var(--paper);color:var(--ink);font-size:16px}
.wrist-section .wrist-peer{display:flex;min-height:42px;text-align:left;justify-content:flex-start;width:100%;color:var(--teal);text-decoration:underline;text-underline-offset:4px}
.wrist-section .wrist-metric{padding:10px 0;margin:4px 0 13px;border-block:1px solid var(--thin);display:grid;gap:3px}
.wrist-section .wrist-distance{font:clamp(29px,5.5cqw,44px)/1.15 var(--book);color:var(--ink);font-variant-numeric:tabular-nums}
.wrist-section .wrist-radius{margin:10px 0 13px}
.wrist-radius .wrist-range-title{display:flex;align-items:center;justify-content:space-between;gap:5px}
.wrist-section .wrist-value{font:16px/1 var(--futura);white-space:nowrap}
.wrist-section .wrist-range{width:100%;height:33px;margin:0}
.wrist-section .wrist-go{width:100%;min-height:44px;background:var(--ink);color:var(--paper);padding:8px}
.wrist-section .wrist-go:hover{background:var(--rust);color:var(--paper)}
.wrist-section .wrist-note{border-top:1px solid var(--thin);padding-top:12px;margin:16px 0 0}
.wrist-section .wrist-plot g[data-fiber]:hover .wrist-hit{stroke:var(--rust);stroke-width:1}
@container(max-width:590px){
  .wrist-layout{grid-template-columns:1fr;gap:2px}
  .wrist-section .wrist-plot{max-width:clamp(245px,32dvh,345px)}
  .wrist-section .wrist-metric{display:flex;align-items:center;gap:12px;padding:8px 0;margin:4px 0 8px}
  .wrist-section .wrist-key{font-size:13px;max-width:345px}
  .wrist-section label.wrist-a,.wrist-section .wrist-neighbor{display:grid;grid-template-columns:1fr 2fr;gap:4px;align-items:center}
  .wrist-section .wrist-label{font-size:11px;line-height:1.3;letter-spacing:.07em}
  .wrist-section select{margin:0;padding-inline:6px 0}
  .wrist-section .wrist-peer{padding-left:6px;line-height:1.1;font-size:15px}
  .wrist-section .wrist-radius{margin:6px 0 11px}
}
@container(max-width:304px){
  .wrist-section label.wrist-a,.wrist-section .wrist-neighbor{grid-template-columns:76px 1fr}
  .wrist-section .wrist-label{gap:3px;letter-spacing:0;font-size:10px}
}
`;

const shortLabel = fiber => {
  const [name, code] = endings[fiber.type];
  const label = fiber.kind === 'pain' ? 'Free ending · C' : name.replace(/ corpuscle| cell complex/g, '').replace('Skin stretch','Stretch')+' · '+code;
  return fiber.cellId.slice(-3)+' · '+label;
};

function graticule(scale, count) {
  let grid = '', ticks = '';
  for (let i = -190; i <= 190; i += 10) {
    const n = i % 50 ? 3 : 6;
    ticks += `M${i} -200v${n}M${i} 200v-${n}M-200 ${i}h${n}M200 ${i}h-${n}`;
    if (i && !(i % 50)) grid += `M${i} -194v388M-194 ${i}h388`;
  }
  return `
    <rect x="-200" y="-200" width="400" height="400" fill="var(--paper)" stroke="var(--thin)"/>
    <path stroke="var(--hair)" d="${grid}"/>
    <path stroke="var(--thin)" d="${ticks} M0 -194v388M-194 0h388"/>
    <g font-size="17" fill="currentColor">
      <path fill="none" stroke="currentColor" stroke-width="2" d="M149 -225v8h50v-8"/>
      <text x="142" y="-215" text-anchor="end">${50/scale} µm</text>
      <path fill="none" stroke="currentColor" stroke-width="1.5" d="M-193 -235v24h26 M-197 -230l4 -6 4 6 M-172 -215l6 4 -6 4"/>
      <text x="-186" y="-225">z</text><text x="-161" y="-208">x</text>
      <text x="-30" y="-215" text-anchor="middle" font-family="var(--small)" font-size="16" letter-spacing=".8">SYNTHETIC · ${count} FIBERS</text>
    </g>`;
}

function draw(svg, fibers, selected, nearest, radius, scale) {
  const x = f => (f.x - (scale === 1 ? 0 : selected.x)) * scale;
  const y = f => ((scale === 1 ? 0 : selected.z) - f.z) * scale;
  const gap = distance(selected, nearest) * scale;
  const glyphs = fibers.map(f => {
    const active = f === selected, peer = f === nearest;
    const color = active ? 'var(--rust)' : peer ? 'var(--teal)' : 'currentColor';
    const shape = f.kind === 'pain'
      ? '<path d="M0 -5L5 0 0 5 -5 0Z" fill="currentColor"/>'
      : '<circle r="4.6" fill="var(--paper)" stroke="currentColor" stroke-width="1.7"/><circle r="1.9" fill="currentColor"/>';
    const r = gap < 16 ? 3.9 : gap < 21 ? 7 : 10;
    const pairStyle = gap < 16 ? 'stroke="currentColor" stroke-width="1.7" fill="var(--paper)"' : 'stroke="currentColor" stroke-width="2.5" fill="none"';
    return `<g data-fiber transform="translate(${x(f)} ${y(f)})" color="${color}">
      <title>${shortLabel(f)}</title>
      <circle class="wrist-hit" r="15" fill="transparent"/>
      ${active ? `<circle r="${r}" ${pairStyle}/>` : ''}
      ${peer ? `<rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" ${pairStyle}/>` : ''}
      ${gap < 16 && (active || peer) ? `<g transform="scale(.43)">${shape}</g>` : shape}
    </g>`;
  }).join('');
  svg.innerHTML = graticule(scale, fibers.length)+`
    <svg x="-200" y="-200" width="400" height="400" viewBox="-200 -200 400 400" overflow="hidden">
      <circle cx="${x(selected)}" cy="${y(selected)}" r="${radius * scale}" fill="var(--rust)" fill-opacity=".088" stroke="var(--rust)" stroke-width="1.3" stroke-dasharray="4 4"/>
      <path d="M${x(selected)} ${y(selected)}L${x(nearest)} ${y(nearest)}" stroke="var(--teal)" stroke-width="2.5"/>
      ${glyphs}
    </svg>`;
}

/** Mount inside an existing dialog. Only the explicit trace button navigates. */
export function showWrist(element, model, routeId, onSelect) {
  const { fibers, yMm } = wristSection(model);
  if (fibers.length < 2) {
    element.textContent = 'This section needs at least two cutaneous fibers.';
    return;
  }
  let selected = fibers.find(f => f.routeId === routeId) || fibers[0];
  let scale = 1;
  const touchCount = fibers.filter(f => f.kind === 'touch').length;
  element.innerHTML = `<style>${css}</style>
    <div class="wrist-section">
      <div class="wrist-layout">
        <div>
          <svg class="wrist-plot" role="img" viewBox="-201 -237 402 438"></svg>
          <div class="wrist-key"><i class="wrist-touch"></i>Touch<i class="wrist-pain"></i>Nociceptive
            <button type="button" class="wrist-zoom">2× detail</button>
          </div>
        </div>
        <div>
          <label class="wrist-a">
            <span class="wrist-label small"><b>A</b>Selected fiber</span>
            <select aria-label="Selected fiber"></select>
          </label>
          <div aria-live="polite" aria-atomic="true">
            <div class="wrist-metric">
              <span class="wrist-distance"></span>
              <span class="fine">Center to center</span>
            </div>
            <div class="wrist-neighbor">
              <div class="wrist-b wrist-label small"><b>B</b>Nearest fiber</div>
              <button type="button" class="wrist-peer"></button>
            </div>
          </div>
          <div class="wrist-radius">
            <label><span class="wrist-range-title"><span class="small">Search radius</span><span class="wrist-value"></span></span>
              <input class="wrist-range" type="range" min="10" max="100" value="50" step="5" aria-label="Search radius in micrometers"/>
            </label>
            <div class="wrist-count fine" aria-live="polite"></div>
          </div>
          <button type="button" class="wrist-go"></button>
        </div>
      </div>
      <p class="wrist-note fine">Pick a mark or use the list. This synthetic section of the right median nerve samples ${touchCount} touch and ${fibers.length - touchCount} nociceptive fibers from the index finger. Symbols are enlarged. Spacing in this sample alone cannot predict stimulation selectivity.</p>
    </div>`;
  const find = selector => element.querySelector(selector);
  const svg = find('.wrist-plot'), select = find('select'), range = find('.wrist-range');
  const neighbor = find('.wrist-peer'), go = find('.wrist-go'), zoom = find('.wrist-zoom');
  for (const f of fibers) select.add(new Option(shortLabel(f), f.routeId));
  function update() {
    const neighbors = wristNeighbors(fibers, selected);
    const { fiber: nearest, distanceUm } = neighbors[0];
    const radius = Number(range.value);
    const count = neighbors.filter(n => n.distanceUm <= radius).length;
    select.value = selected.routeId;
    const spacing = distanceUm.toFixed(1)+' µm';
    find('.wrist-distance').textContent = spacing;
    neighbor.textContent = shortLabel(nearest);
    neighbor.setAttribute('aria-label', 'Select nearest fiber '+shortLabel(nearest));
    neighbor.onclick = () => { selected = nearest; update(); };
    find('.wrist-value').textContent = radius+' µm';
    range.setAttribute('aria-valuetext', radius+' micrometers');
    find('.wrist-count').textContent = count+' other '+(count === 1 ? 'center' : 'centers')+' in the dashed circle';
    go.textContent = 'Trace fiber '+selected.cellId.slice(-3)+' →';
    svg.setAttribute('aria-label', `Synthetic wrist sample at y = ${yMm} mm. Selected fiber ${shortLabel(selected)}. The nearest fiber ${shortLabel(nearest)} is ${spacing} away. Choose any fiber with the list.`);
    zoom.textContent = scale === 1 ? '2× detail' : 'Full view';
    draw(svg, fibers, selected, nearest, radius, scale);
  }
  svg.onclick = event => {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if (Math.abs(point.x) > 200 || Math.abs(point.y) > 200) return;
    const cursor = { x: point.x/scale + (scale === 1 ? 0 : selected.x), z: -point.y/scale + (scale === 1 ? 0 : selected.z) };
    const visible = scale === 1 ? fibers : fibers.filter(f => Math.max(Math.abs(f.x-selected.x), Math.abs(f.z-selected.z)) <= 200/scale);
    const closest = visible.reduce((a,b) => distance(a,cursor) <= distance(b,cursor) ? a : b);
    if (distance(closest,cursor) <= 20/scale) { selected = closest; update(); }
  };
  zoom.onclick = () => { scale = scale === 1 ? 2 : 1; update(); };
  select.onchange = () => { selected = fibers[select.selectedIndex]; update(); };
  range.oninput = update;
  go.onclick = () => onSelect(selected.routeId);
  update();
}
