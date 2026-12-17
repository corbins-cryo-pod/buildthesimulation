// Original-image measurements. See notes/micrographs.md and tests/micrographs.py.

const panels = /*CALIPER_DATA*/ [
  {
    id: 'S',
    name: 'Stereocilia',
    image: 0,
    box: [0, 0, 760, 599],
    example: [345.5, 82.5, 409.5, 82.5],
    lead: 'A projected shaft width. Look for thin links between neighboring tips. This SEM lacks a printed scale bar.',
  },
  {
    id: 'A',
    name: 'Hair cell',
    image: 1,
    box: [10, 10, 1997, 1584],
    bar: [1898.5, 1476, 1898.5, 1566],
    nm: 2000,
    example: [647.5, 652.5, 1040.5, 652.5],
    lead: 'A chord across the nuclear profile. The shaded insets each have a different magnification. Tap one to examine it separately.',
  },
  {
    id: 'B',
    name: 'Afferent contact',
    image: 1,
    box: [11, 814, 589, 1584],
    bar: [309.5, 1462, 309.5, 1548],
    nm: 100,
    example: [396.5, 1389.5, 424.5, 1389.5],
    lead: 'Two dark bands at the contact. Their spacing includes stain and membrane profiles. It cannot establish the clear width of the synaptic cleft.',
  },
  {
    id: 'C',
    name: 'Terminal and organelles',
    image: 1,
    box: [599, 1015, 1160, 1584],
    bar: [1081.5, 1476, 1081.5, 1563],
    nm: 400,
    example: [674.5, 1266.5, 802.5, 1266.5],
    lead: 'A chord across the mitochondrial profile marked Mi. The outlined contact appears at higher magnification in B.',
  },
  {
    id: 'D',
    name: 'Dense core',
    image: 1,
    box: [806, 11, 1091, 231],
    bar: [962, 218.5, 1064, 218.5],
    nm: 200,
    example: [876.5, 120.5, 1003.5, 120.5],
    lead: 'A chord across the dark core at an efferent contact. This structure is distinct from the glutamate vesicles at an inner hair cell ribbon.',
  },
  {
    id: 'E',
    name: 'Efferent contact',
    image: 1,
    box: [1097, 11, 1997, 507],
    bar: [1774, 476.5, 1905, 476.5],
    nm: 500,
    example: [1437.5, 333.5, 1567.5, 333.5],
    lead: 'A transverse span within the efferent ending marked eff. The afferent ending is below it. The boxed regions lead to D and F.',
  },
  {
    id: 'F',
    name: 'Contact detail',
    image: 1,
    box: [1614, 514, 1997, 759],
    example: [1728.5, 665.5, 1883.5, 659.5],
    lead: 'Detail from the outlined contact in E. There is no separate scale bar at this magnification.',
  },
  {
    id: 'G',
    name: 'Two ribbons',
    image: 1,
    box: [1614, 766, 1997, 1140],
    example: [1797.5, 974.5, 1858.5, 931.5],
    lead: 'Two dense structures in the inner hair cell face a single afferent terminal. There is no separate scale bar here.',
  },
]; /*END_CALIPER_DATA*/
const byId = Object.fromEntries(panels.map((p) => [p.id, p]));
// Conservative exclusion regions for insets superimposed on the original panel A.
const masks = /*CALIPER_MASKS*/ [
  ['B', 0, 807, 597, 1595],
  ['C', 594, 1009, 1166, 1595],
  ['D', 800, 0, 1097, 236],
  ['E', 1091, 0, 2008, 514],
  ['F', 1607, 508, 2008, 764],
  ['G', 1607, 764, 2008, 1146],
]; /*END_CALIPER_MASKS*/
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (s) => Math.hypot(s[2] - s[0], s[3] - s[1]);
const inside = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const hitInset = (p) => masks.find((m) => inside(p, m.slice(1)))?.[0];
function crosses([x, y, x2, y2], [xmin, ymin, xmax, ymax]) {
  let a = 0,
    b = 1;
  for (const [p, d, lo, hi] of [
    [x, x2 - x, xmin, xmax],
    [y, y2 - y, ymin, ymax],
  ]) {
    if (Math.abs(d) < 1e-12) {
      if (p < lo || p > hi) return false;
      continue;
    }
    const l = (lo - p) / d,
      h = (hi - p) / d;
    a = Math.max(a, Math.min(l, h));
    b = Math.min(b, Math.max(l, h));
    if (b < a) return false;
  }
  return true;
}
function measure(p, v) {
  const ok =
    p &&
    Array.isArray(v) &&
    v.length === 4 &&
    v.every(Number.isFinite) &&
    inside(v, p.box) &&
    inside(v.slice(2), p.box) &&
    length(v) > 0.01;
  if (!ok) return { valid: false };
  if (p.id === 'A' && masks.some((m) => crosses(v, m.slice(1)))) return { valid: false, inset: true };
  const pixel = length(v),
    scale = p.bar ? p.nm / length(p.bar) : null;
  return { valid: true, pixel, scale, nm: scale === null ? null : pixel * scale };
}
function fmt(nm) {
  if (nm >= 1000) return Number((nm / 1000).toFixed(2)) + ' µm';
  return Number(nm.toFixed(nm < 10 ? 1 : 0)) + ' nm';
}
function openMicrograph(container, i, data) {
  const prev = container.__caliper;
  if (prev) prev();
  const doc = container.ownerDocument,
    host = doc.createElement('div');
  host.className = 'em-station';
  host.innerHTML = `
 <style>
 .em-station{--s:var(--sea,#12665c);container-type:inline-size;max-width:100%;margin:8px auto 16px}
 .em-station .em-head,.em-station .em-foot,.em-station .em-read,.em-station .em-controls{display:flex;align-items:center;gap:8px}
 .em-station .em-head{flex-wrap:wrap;margin-bottom:9px}
 .em-station .em-head .seg{flex:1.3 1 284px}
 .em-station .em-head .seg button{white-space:nowrap;min-height:36px}
 .em-station select{flex:1 1 223px;min-width:0;width:auto;padding:8px;font-size:14px;min-height:36px}
 .em-station .em-read{justify-content:space-between;padding:9px 12px;background:#112a30;color:#d9e4df;min-height:49px;border-radius:4px 4px 0 0}
 .em-station .em-read strong{display:block;white-space:nowrap;color:#ffca86;font-size:20px;line-height:1.1;font-variant-numeric:tabular-nums;font-weight:560;letter-spacing:-.025em}
 .em-station .em-sub{font:11px/1.5 var(--mono);text-align:right;letter-spacing:-.02em}
 .em-station canvas{display:block;box-sizing:border-box;touch-action:none;width:100%;height:clamp(236px,48vh,422px);height:clamp(236px,48dvh,422px);background:#09171e;cursor:crosshair;outline-offset:-3px}
 .em-station canvas:focus-visible{outline:2px solid var(--gold)}
 .em-station .em-foot{gap:6px;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:9px 0}
 .em-station .em-controls{gap:4px;flex-wrap:wrap}
 .em-station .em-controls button{padding:7px 10px;font-size:13px;min-width:33px;min-height:34px}
 .em-station .em-controls .em-size{font-size:19px;padding:2px 7px}
 .em-station .em-controls button.em-keep{color:var(--s);border-color:#a6b9ac}
 .em-station .em-tip{margin:10px 0 5px;font-weight:525;font-size:14px;color:var(--ink);line-height:1.46}
 .em-station .em-help{font-size:13px;color:var(--muted);line-height:1.48}
 .em-station .em-text{font-size:14px;margin-top:13px;line-height:1.53}
 .em-station .em-credit{display:block;font-size:12px;color:var(--muted);margin-top:7px}
 .em-station .em-log{font-size:13px;margin-top:8px}
 .em-station .em-item{display:flex;gap:10px;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:6px 0}
 .em-station .em-item button{text-align:left;font-size:13px;line-height:1.35;border:0;padding:4px 5px;color:var(--s)}
 .em-station .em-item button:last-child{font-size:19px;line-height:1}
 @container (max-width:510px){
 .em-station .em-head{gap:6px}
 .em-station .em-head .seg button,.em-station select{font-size:13px;padding:7px 4px}
 .em-station .em-controls button{min-height:36px;padding:7px 9px}
 .em-station .em-foot{justify-content:flex-start}
 .em-station .em-read{padding:8px 9px}.em-station .em-sub{font-size:10px}
 .em-station .em-read strong{font-size:18px}
 .em-station canvas{height:clamp(230px,38dvh,345px)}
 }
 </style>
 <div class="em-head">
  <div class="seg" role="group" aria-label="Human micrograph">
   <button type="button" data-em="sem">Stereocilia · SEM</button>
   <button type="button" data-em="tem">Hair cell · TEM</button>
  </div>
  <select data-em="panel" aria-label="Electron micrograph panel"></select>
 </div>
 <div class="em-read">
  <strong data-em="distance" role="status"></strong>
  <span class="em-sub" data-em="detail"></span>
 </div>
 <canvas tabindex="0" data-em="canvas" role="application" aria-label="Image calipers. Use arrow keys to move an endpoint. Press Enter to switch endpoints. Plus and minus change the zoom."></canvas>
 <div class="em-foot">
  <div class="em-controls">
   <button type="button" class="em-size" data-em="out" aria-label="Zoom out">−</button>
   <button type="button" class="em-size" data-em="in" aria-label="Zoom in">+</button>
   <button type="button" data-em="fit">Fit</button>
   <button type="button" data-em="inspect">Inspect</button>
  </div>
  <div class="em-controls">
   <button type="button" data-em="example">Example</button>
   <button type="button" data-em="bar">Scale bar</button>
   <button type="button" class="em-keep" data-em="keep">Keep</button>
   <button type="button" data-em="csv">CSV</button>
  </div>
 </div>
 <div class="em-tip" data-em="tip"></div>
 <div class="em-help" data-em="help"></div>
 <div class="em-log" data-em="log"></div>
 <div class="em-text" data-em="caption"></div>
 <div class="em-credit"><span data-em="credit"></span> <a data-em="source" target="_blank" rel="noopener noreferrer">Original source</a></div>`;
  container.replaceChildren(host);
  const get = (k) => host.querySelector('[data-em="' + k + '"]');
  const canvas = get('canvas'),
    ctx = canvas.getContext('2d'),
    select = get('panel');
  for (const entry of panels.slice(1)) {
    const o = doc.createElement('option');
    o.value = entry.id;
    o.textContent = entry.id + ' · ' + entry.name;
    select.append(o);
  }
  const images = data.map((s) => {
    const img = doc.createElement('img');
    img.alt = s.caption;
    return img;
  });
  const saved = [],
    touch = new Map();
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
    mid = (a, b) => a.map((x, i) => (x + b[i]) * 0.5);
  let panel,
    points = [],
    mode = '',
    stage = 0,
    current = 1,
    down = null,
    pinch = null,
    ready = false,
    destroyed = false,
    fail = false;
  let w = 0,
    h = 0,
    cx = 0,
    cy = 0,
    zoom = 1,
    fit = 1,
    ratio = 1,
    lastTEM = 'A',
    savedNo = 1;
  const world = (x, y) => [cx + (x - w / 2) / (fit * zoom), cy + (y - h / 2) / (fit * zoom)];
  const screen = (x, y) => [w / 2 + (x - cx) * fit * zoom, h / 2 + (y - cy) * fit * zoom];
  function constrain() {
    const [x0, y0, x1, y1] = panel.box,
      s = fit * zoom;
    const reach = (v, l, r, k) => (r - l <= k ? (l + r) / 2 : clamp(v, l + k * 0.5, r - k * 0.5));
    cx = reach(cx, x0, x1, w / s);
    cy = reach(cy, y0, y1, h / s);
  }
  const point = (k) => points.slice(2 * k, 2 * k + 2);
  function setZoom(target, x = w / 2, y = h / 2) {
    const [sx, sy] = world(x, y);
    zoom = clamp(target, 1, 32);
    cx = sx - (x - w / 2) / (fit * zoom);
    cy = sy - (y - h / 2) / (fit * zoom);
    constrain();
    paint();
  }
  function fitImage() {
    const [x0, y0, x1, y1] = panel.box;
    zoom = 1;
    cx = (x0 + x1) / 2;
    cy = (y0 + y1) / 2;
    paint();
  }
  function inspect(rel = 0.48) {
    if (points.length !== 4) return;
    const [x, y] = mid(point(0), point(1));
    zoom = clamp((Math.min(w, h) * rel) / (Math.max(8, length(points)) * fit), 1.15, 28);
    cx = x;
    cy = y;
    constrain();
    paint();
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    if (!w || !h || !panel) return;
    ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const [x0, y0, x1, y1] = panel.box;
    fit = Math.min(w / (x1 - x0), h / (y1 - y0));
    constrain();
    paint();
  }
  function show(id, custom = null) {
    panel = byId[id];
    ready = false;
    fail = false;
    down = null;
    pinch = null;
    touch.clear();
    if (panel.image === 1) lastTEM = id;
    for (const [k, index] of [
      ['sem', 0],
      ['tem', 1],
    ]) {
      const b = get(k);
      b.classList.toggle('on', index === panel.image);
      b.setAttribute('aria-pressed', String(index === panel.image));
    }
    select.hidden = !panel.image;
    if (panel.image) select.value = id;
    get('bar').hidden = !panel.bar;
    get('source').href = data[panel.image].url;
    get('caption').textContent = data[panel.image].caption;
    get('credit').textContent = data[panel.image].credit;
    const image = images[panel.image],
      wanted = panel;
    const init = () => {
      if (destroyed || panel !== wanted) return;
      const [width, height] = panel.image ? [2008, 1595] : [760, 599];
      ready = image.naturalWidth === width && image.naturalHeight === height;
      fail = !ready;
      paint();
    };
    points = (custom || panel.example).slice();
    mode = custom ? 'saved' : 'example';
    stage = 0;
    current = 1;
    resize();
    fitImage();
    if (custom) inspect();
    else if (id === 'B') inspect(0.13);
    if (image.complete && image.naturalWidth) init();
    else {
      image.onload = init;
      image.onerror = init;
      image.src = data[panel.image].src;
    }
  }
  function reading() {
    const r = measure(panel, points);
    const showable = ready && r.valid;
    get('distance').textContent = !ready
      ? fail
        ? 'Image unavailable'
        : 'Loading…'
      : stage
        ? 'Set second point'
        : r.inset
          ? 'Mixed scales'
          : !r.valid
            ? 'Set endpoints'
            : r.nm === null
              ? r.pixel.toFixed(1) + ' px'
              : '≈ ' + fmt(r.nm);
    const cal = panel.bar ? fmt(panel.nm) + ' / ' + length(panel.bar) + ' px' : 'Pixel scale only';
    get('detail').textContent =
      (r.valid && panel.bar ? r.pixel.toFixed(1) + ' px  ·  ' : '') + cal + '  ·  ' + zoom.toFixed(1) + '×';
    const hint = get('tip');
    hint.textContent = fail
      ? 'Source dimensions could not be verified. Measurement disabled.'
      : stage
        ? 'Tap the second endpoint to complete the line.'
        : r.inset
          ? 'This line crosses an inset. Keep both endpoints and the line within panel A.'
          : mode === 'bar'
            ? 'The line spans the printed calibration bar. The two endpoints mark its outer edges.'
            : mode === 'example'
              ? panel.lead
              : panel.bar
                ? 'The line measures a projected distance in this section. Tissue preparation and endpoint choice affect the result.'
                : 'No scale bar is available. Distances are in source-image pixels.';
    const keys = window.matchMedia('(pointer:fine)').matches
      ? ' Enter switches handles. Arrow keys move by one source pixel.'
      : ' Pinch to zoom.';
    get('help').textContent =
      'Drag a handle or tap two points. Drag elsewhere to pan. Inspect centers the line.' +
      keys +
      (panel.bar ? ' Values use the selected panel’s printed bar.' : '');
    get('keep').disabled = !showable;
    get('inspect').disabled = !showable;
    get('csv').disabled = !showable && !saved.length;
    get('csv').textContent = saved.length ? 'CSV (' + saved.length + ')' : 'CSV';
    get('csv').title = saved.length ? 'Download all kept readings' : 'Download this reading';
    get('out').disabled = zoom <= 1.00001;
    get('in').disabled = zoom >= 31.999;
    return r;
  }
  function paint() {
    if (destroyed || !panel || !w || !h) return;
    const r = reading(),
      s = fit * zoom;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#0b1c22';
    ctx.fillRect(0, 0, w, h);
    if (!ready) return;
    const [x0, y0, x1, y1] = panel.box,
      [l, t] = screen(x0, y0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(l, t, (x1 - x0) * s, (y1 - y0) * s);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(images[panel.image], x0, y0, x1 - x0, y1 - y0, l, t, (x1 - x0) * s, (y1 - y0) * s);
    if (panel.id === 'A') {
      for (const [id, x, y, a, b] of masks) {
        const [px, py] = screen(x, y),
          ww = (a - x) * s,
          hh = (b - y) * s;
        ctx.fillStyle = 'rgba(6,23,31,.61)';
        ctx.fillRect(px, py, ww, hh);
        if (ww > 27 && hh > 26) {
          ctx.fillStyle = '#e7f4ec';
          ctx.font = 'bold 13px ui-monospace,monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(id, px + ww / 2, py + hh / 2);
        }
      }
    }
    ctx.restore();
    const a = screen(...point(0)),
      b = screen(...point(1));
    const ink = r.inset ? '#ff967a' : '#ffca70';
    if (!stage && points.length === 4) {
      for (const [color, size] of [
        ['#0a1e27', 4.3],
        [ink, 2.1],
      ]) {
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.lineTo(...b);
        ctx.lineWidth = size;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }
    for (let k = 0; k < (stage ? 1 : 2); k++) {
      const [x, y] = k ? b : a;
      ctx.beginPath();
      ctx.arc(x, y, 6.6, 0, 2 * Math.PI);
      ctx.fillStyle = k === current ? ink : '#f7fff5';
      ctx.fill();
      ctx.strokeStyle = '#0c2128';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 1.65, 0, 2 * Math.PI);
      ctx.fillStyle = '#0c2128';
      ctx.fill();
    }
    // A live scale, always in source coordinates. Pixel-only panels never inherit
    // the calibration of adjacent panels.
    const unit = panel.bar ? panel.nm / length(panel.bar) : 1;
    const target = (Math.min(105, w * 0.23) / s) * unit;
    const power = 10 ** Math.floor(Math.log10(target));
    const physical = ([5, 2, 1].find((v) => v * power <= target) || 1) * power;
    const len = (physical / unit) * s,
      caption = panel.bar ? fmt(physical) : Number(physical.toPrecision(3)) + ' px';
    ctx.font = '11px ui-monospace,monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const bgw = Math.max(len, ctx.measureText(caption).width) + 18;
    const hit = ([x, y]) => x < bgw + 25 && y > h - 64;
    const x = hit(a) || hit(b) ? w - bgw - 10 : 10;
    ctx.fillStyle = 'rgba(8,26,31,.86)';
    ctx.fillRect(x, h - 49, bgw, 39);
    ctx.fillStyle = '#f0f5ed';
    ctx.fillText(caption, x + 9, h - 32);
    ctx.strokeStyle = '#f3fff8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 9, h - 24);
    ctx.lineTo(x + 9, h - 19);
    ctx.lineTo(x + 9 + len, h - 19);
    ctx.lineTo(x + 9 + len, h - 24);
    ctx.stroke();
  }
  function updatePoint(k, v) {
    const [x0, y0, x1, y1] = panel.box;
    points[2 * k] = clamp(v[0], x0, x1);
    points[2 * k + 1] = clamp(v[1], y0, y1);
    mode = 'custom';
  }
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function pinchAt() {
    const [a, b] = [...touch.values()];
    const m = mid(a, b);
    return { m, d: Math.max(1, dist(a, b)), c: world(...m), z: zoom };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!ready || e.button !== 0) return;
    const p = local(e);
    canvas.setPointerCapture(e.pointerId);
    touch.set(e.pointerId, p);
    if (touch.size === 2) {
      pinch = pinchAt();
      down = null;
      return;
    }
    if (touch.size !== 1) return;
    const distances = [0, 1].map((k) => (k && stage ? Infinity : dist(p, screen(...point(k)))));
    const handle =
      !stage && Math.min(...distances) < (e.pointerType === 'touch' ? 24 : 13)
        ? distances[0] < distances[1]
          ? 0
          : 1
        : -1;
    if (handle !== -1) current = handle;
    down = { id: e.pointerId, p, cx, cy, handle, drag: false };
    paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!touch.has(e.pointerId)) return;
    const p = local(e);
    touch.set(e.pointerId, p);
    if (touch.size === 2 && pinch) {
      const m = pinchAt();
      zoom = clamp((pinch.z * m.d) / pinch.d, 1, 32);
      cx = pinch.c[0] - (m.m[0] - w / 2) / (fit * zoom);
      cy = pinch.c[1] - (m.m[1] - h / 2) / (fit * zoom);
      constrain();
      paint();
      return;
    }
    if (!down || down.id !== e.pointerId) return;
    if (dist(p, down.p) > 3) down.drag = true;
    if (!down.drag) return;
    if (down.handle >= 0) {
      updatePoint(down.handle, world(...p));
    } else {
      cx = down.cx - (p[0] - down.p[0]) / (fit * zoom);
      cy = down.cy - (p[1] - down.p[1]) / (fit * zoom);
      constrain();
    }
    paint();
  });
  function release(e) {
    const p = local(e),
      prev = down;
    touch.delete(e.pointerId);
    if (touch.size < 2) pinch = null;
    down = null;
    if (e.type === 'pointercancel' || !prev || prev.id !== e.pointerId || prev.drag || prev.handle >= 0) return;
    const q = world(...p);
    if (!inside(q, panel.box)) return;
    if (panel.id === 'A' && !stage && hitInset(q)) {
      show(hitInset(q));
      return;
    }
    if (!stage) {
      points = q.slice();
      current = 0;
      stage = 1;
      mode = 'custom';
    } else {
      updatePoint(1, q);
      current = 1;
      stage = 0;
    }
    paint();
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * 0.004), ...local(e));
    },
    { passive: false },
  );
  canvas.addEventListener('keydown', (e) => {
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (!ready) return;
    if (dirs[e.key]) {
      const d = dirs[e.key],
        k = e.shiftKey ? 10 : 1;
      updatePoint(
        current,
        point(current).map((x, j) => x + k * d[j]),
      );
      paint();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (stage) {
        points = point(0).concat([point(0)[0] + 10, point(0)[1]]);
        updatePoint(1, point(1));
        current = 1;
        stage = 0;
      } else current = 1 - current;
      paint();
    } else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.4);
    else if (e.key === '-') setZoom(zoom / 1.4);
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  function row() {
    const r = measure(panel, points);
    if (!r.valid || !ready) return;
    return { id: panel.id, points: points.slice(), r, mode };
  }
  function redrawLog() {
    const log = get('log');
    log.replaceChildren();
    if (saved.length) {
      const el = doc.createElement('div');
      el.className = 'eyebrow';
      el.textContent = 'Kept readings · CSV includes this list';
      log.append(el);
    }
    saved.forEach((rec) => {
      const line = doc.createElement('div');
      line.className = 'em-item';
      const view = doc.createElement('button');
      view.type = 'button';
      view.textContent =
        rec.no +
        ' · ' +
        rec.id +
        ' · ' +
        byId[rec.id].name +
        ' · ' +
        (rec.r.nm === null ? rec.r.pixel.toFixed(1) + ' px' : fmt(rec.r.nm));
      view.onclick = () => show(rec.id, rec.points);
      const del = doc.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Remove reading ' + rec.no);
      del.onclick = () => {
        saved.splice(saved.indexOf(rec), 1);
        redrawLog();
      };
      line.append(view, del);
      log.append(line);
    });
    reading();
  }
  get('keep').onclick = () => {
    const curr = row();
    if (!curr) return;
    curr.no = savedNo++;
    saved.push(curr);
    redrawLog();
  };
  get('csv').onclick = () => {
    const list = saved.length ? saved : [row()].filter(Boolean);
    if (!list.length) return;
    const table = [
      'reading,file,panel,kind,x1_px,y1_px,x2_px,y2_px,length_px,scale_bar_px,scale_bar_nm,apparent_nm,source',
    ];
    for (const rec of list) {
      const p = byId[rec.id],
        record = data[p.image];
      table.push(
        [
          rec.no || 1,
          record.file,
          p.id,
          rec.mode,
          ...rec.points.map((v) => v.toFixed(3)),
          rec.r.pixel.toFixed(3),
          p.bar ? length(p.bar) : '',
          p.nm || '',
          rec.r.nm?.toFixed(2) ?? '',
          record.url,
        ].join(','),
      );
    }
    const a = doc.createElement('a'),
      u = URL.createObjectURL(new Blob([table.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    a.href = u;
    a.download = 'Cochlea-Micrograph-Readings.csv';
    host.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  get('tem').onclick = () => show(lastTEM);
  get('sem').onclick = () => show('S');
  select.onchange = () => show(select.value);
  get('example').onclick = () => {
    points = panel.example.slice();
    mode = 'example';
    stage = 0;
    current = 1;
    inspect();
  };
  get('bar').onclick = () => {
    if (!panel.bar) return;
    points = panel.bar.slice();
    mode = 'bar';
    stage = 0;
    current = 1;
    inspect();
  };
  get('in').onclick = () => setZoom(zoom * 1.5);
  get('out').onclick = () => setZoom(zoom / 1.5);
  get('fit').onclick = fitImage;
  get('inspect').onclick = () => inspect();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const cleanup = () => {
    destroyed = true;
    ro.disconnect();
    for (const img of images) {
      img.onload = img.onerror = null;
    }
    if (container.__caliper === cleanup) delete container.__caliper;
  };
  container.__caliper = cleanup;
  show(i === 1 ? 'A' : 'S');
  return cleanup;
}
openMicrograph.panels = panels;
openMicrograph.measure = (id, segment) => measure(byId[id], segment);
export default openMicrograph;
