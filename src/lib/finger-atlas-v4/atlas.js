import { createAtlasModel } from './model.mjs';
import { describeRoute, itinerary, families, routeForRegion, plateFor } from './guide.mjs';
import { skinPlate } from './skin-plate.mjs';
import { musclePlate } from './muscle-plate.mjs';
import { routeMap } from './route-map.mjs';
import { showWrist } from './wrist-section.mjs';
import { showTouchLab } from './touch-lab.mjs';

const $ = (id) => document.getElementById(id),
  all = (query) => document.querySelectorAll(query);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 650px)');

const model = createAtlasModel(),
  cells = new Map(model.cells.map((c) => [c.id, c]));
const app = $('atlas-v4'),
  sheet = $('sheet'),
  drawing = $('drawing');
const pad = (n) => String(n).padStart(2, '0');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const limit = (v, min, max) => Math.min(max, Math.max(min, v));
const regionNames = Object.fromEntries(model.regions.map((r) => [r.id, r.name]));
const ends = ['tip', 'proprio', 'nmj'];
let cellRecords = cells;
let route,
  guide,
  stop,
  mode,
  region,
  detail,
  cellId,
  viewer,
  engine,
  loading,
  renderVersion = 0;
let timer,
  playing = false,
  elapsed = 0,
  lastTime = null,
  frame,
  track = null;
let paper = '',
  zoom = 1,
  x = 0,
  y = 0,
  drag,
  suppressClick = false;

function message(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 3800);
}
function viewUrl() {
  const url = new URL(location.href);
  url.hash = '';
  const q = url.searchParams;
  q.set('route', route.id);
  q.set('mode', mode);
  q.set('stop', String(stop + 1));
  q.set('view', region);
  if (detail) {
    q.set('detail', detail);
    q.set('cell', cellId);
  } else {
    q.delete('detail');
    q.delete('cell');
  }
  return url;
}

// WebKit can throttle History writes during very rapid selection. Keep the
// copy action independent of the address bar and retry only the latest view.
let historyRetry;
function updateUrl(retry = true) {
  clearTimeout(historyRetry);
  const url = viewUrl();
  if (url.href === location.href) return;
  try {
    history.replaceState(null, '', url);
  } catch (error) {
    if (retry && error.name === 'SecurityError') {
      historyRetry = setTimeout(() => updateUrl(false), 10500);
    }
  }
}

function restore() {
  pause();
  const q = new URLSearchParams(location.search);
  for (const [key, value] of new URLSearchParams(location.hash.slice(1))) q.set(key, value);
  const view = q.get('view'),
    requested = q.get('mode') || (view ? 'model' : app.dataset.initial);
  const selected = routeForRegion(model, q.get('route'), view);
  chooseRoute(selected);
  const index = Number(q.get('stop')) - 1;
  const i =
    Number.isInteger(index) && guide.steps[index] ? index : guide.steps.findIndex((s) => s.region === view);
  mode = ['model', 'map', 'section'].includes(requested) ? requested : 'section';
  const desired = mode === 'model' && Object.hasOwn(regionNames, view) ? view : null;
  const cell = q.get('cell'),
    anchor = q.get('detail');
  const valid =
    mode === 'model' &&
    route.cellIds.includes(cell) &&
    (anchor === 'soma' || (anchor === 'terminal' && cells.get(cell).terminal));
  visit(Math.max(0, i), {
    area: desired,
    focus: valid ? anchor : null,
    cell: valid ? cell : null,
    animate: false,
  });
}

function chooseRoute(r) {
  route = r;
  guide = itinerary(r, cells);
  const motor = route.kind === 'motor';
  all('button[data-family]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.family === r.kind));
  const select = $('route-select');
  if (select.dataset.family !== r.kind) {
    select.dataset.family = r.kind;
    select.replaceChildren();
    const groups = new Map();
    for (const candidate of model.routes.filter((item) => item.kind === r.kind)) {
      const info = describeRoute(candidate, cells);
      if (!groups.has(info.name)) {
        const group = document.createElement('optgroup');
        group.label = info.name;
        groups.set(info.name, group);
        select.append(group);
      }
      const name = motor ? cap(info.nerve) + ' motor' : info.name;
      const ending = info.segment
        ? ' · ' + info.segment
        : info.tip === 'spindle'
          ? ' · ' + cells.get(candidate.cellIds[0]).sensoryClass.split(' ')[0]
          : '';
      groups
        .get(info.name)
        .append(new Option(`${String(info.number).padStart(3, '0')} · ${name}${ending}`, candidate.id));
    }
  }
  select.value = route.id;
  $('lab').hidden = r.kind !== 'touch';
  $('direction').textContent = motor
    ? 'Cortex to muscle'
    : r.kind === 'proprioception'
      ? 'Muscle to cortex'
      : 'Skin to cortex';
  $('count').textContent = r.cellIds.length + ' cells';
  $('route-stops').replaceChildren(
    ...guide.steps.map((s, i) => {
      const li = document.createElement('li'),
        b = document.createElement('button'),
        n = document.createElement('i');
      n.textContent = i + 1;
      b.append(n, document.createTextNode(s.title));
      b.dataset.index = i;
      b.onclick = () => navigate(i);
      li.append(b);
      return li;
    }),
  );
  $('cell-select').replaceChildren(...route.cellIds.map((id) => new Option(cells.get(id).name, id)));
  paper = '';
}

function visit(index, { area = null, focus = null, cell = null, animate = true, keepCamera = false } = {}) {
  stop = limit(index, 0, guide.steps.length - 1);
  const step = guide.steps[stop];
  region = area || step.region;
  detail = focus;
  cellId = cell || step.cellId;
  app.dataset.mode = mode;
  $('station').textContent = `Stop ${pad(stop + 1)} / ${pad(guide.steps.length)}`;
  $('station-tag').textContent = step.tag;
  $('stop-title').textContent = step.title;
  $('stop-copy').textContent = step.copy;
  $('previous').disabled = stop === 0;
  $('next').disabled = stop === guide.steps.length - 1;
  $('local-branch').hidden = !step.sideBranch;
  $('wrist-open').hidden = step.region !== 'nerve';
  $('focus-detail').querySelector('span').textContent = ends.includes(step.region)
    ? 'Inspect ending'
    : step.region === 'cortex'
      ? 'Inspect neuron'
      : 'Inspect cell';
  const reference = $('micrograph');
  reference.hidden = !step.plate;
  if (step.plate) {
    reference.href = plateFor(step);
    reference.querySelector('span').textContent = 'Plate ' + pad(step.plate);
  }
  all('#route-stops button').forEach((button, i) => {
    if (i === stop) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.classList.toggle('passed', i < stop);
  });
  all('button[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
  $('model-area').hidden = mode !== 'model';
  drawing.hidden = mode === 'model';
  $('regions').value = region;
  $('cell-select').value = cellId;
  $('inspect-region').textContent = detail
    ? 'Back to region'
    : ends.includes(step.region)
      ? 'Ending'
      : 'Cell';
  const muscle = guide.tip === 'nmj' || guide.tip === 'spindle' || guide.tip === 'golgi';
  const terminal = route.kind === 'motor' ? guide.steps.length - 1 : 0;
  const title =
    mode === 'section'
      ? muscle
        ? 'Muscle and tendon'
        : 'Glabrous skin'
      : mode === 'map'
        ? families[route.kind] + ' pathway'
        : detail
          ? detail === 'terminal'
            ? guide.steps[terminal].title
            : cells.get(cellId).name
          : regionNames[region];
  $('figure-number').textContent =
    mode === 'section' ? (muscle ? 'Fig. 02' : 'Fig. 01') : mode === 'map' ? 'Fig. 03' : '3D';
  $('figure-name').textContent = title;
  $('figure-instruction').textContent =
    mode === 'map'
      ? 'Select a stop to follow the signal. Playback illustrates sequence only.'
      : mode === 'section'
        ? 'Select an ending. Structures are enlarged independently.'
        : region === 'cortex' && !detail
          ? 'Drag to pan both sections.'
          : 'Drag to orbit. Pinch or scroll to zoom.';
  const token = ++renderVersion;
  $('contacts').replaceChildren();
  if (mode === 'model') {
    if (!keepCamera) showModel(token, animate);
  } else {
    viewer?.suspend();
    showPaper(muscle, step);
    if (mode === 'section') stimuli(muscle);
  }
  updateUrl();
}

function showPaper(muscle, step) {
  const key = [mode, muscle, compact.matches, mode === 'map' ? route.id : ''].join('/');
  if (paper !== key) {
    paper = key;
    resetPan();
    sheet.innerHTML =
      mode === 'section'
        ? muscle
          ? musclePlate(compact.matches)
          : skinPlate(compact.matches)
        : routeMap({
            kind: route.kind,
            nerve: guide.nerve,
            receptor: guide.tip,
            segment: guide.segment,
            compact: compact.matches,
          });
    track = mode === 'map' ? measurePath() : null;
  }
  all('[data-receptor]').forEach((g) => g.setAttribute('aria-pressed', g.dataset.receptor === guide.tip));
  const occurrence = guide.steps.slice(0, stop).filter((s) => s.region === step.region).length;
  all('#sheet [data-region]').forEach((g) => {
    if (g.dataset.region === step.region && Number(g.dataset.occurrence || 0) === occurrence)
      g.setAttribute('aria-current', 'step');
    else g.removeAttribute('aria-current');
  });
  signalAt(0);
}

const examples = [
  ['meissner', 'Flutter', 'M1 12h4q3-17 6 0t6 0t6 0t6 0t6 0h4'],
  ['merkel', 'Pressure', 'M1 19h6V6h25v13h7'],
  ['pacinian', 'Vibration', 'M1 12h4l2-9 3 18 3-18 3 18 3-18 3 18 3-18 3 18 3-18 3 9h5'],
  ['sa2', 'Stretch', 'M2 12h36M9 5l-7 7 7 7M31 5l7 7-7 7'],
  ['free', 'Pinprick', 'M1 19h14l5-16 5 16h14'],
  ['spindle', 'Length', 'M2 12h36M9 5l-7 7 7 7M31 5l7 7-7 7'],
  ['golgi', 'Tension', 'M1 20h6q9 0 13-12t13 0h6'],
  ['nmj', 'Contraction', 'M1 12h15m-7 -7 7 7-7 7M39 12H24l7 7m-7 -7 7-7'],
];
function stimuli(muscle) {
  const bar = $('contacts');
  for (const [type, text, d] of muscle ? examples.slice(5) : examples.slice(0, 5)) {
    const b = document.createElement('button');
    b.dataset.type = type;
    b.setAttribute('aria-pressed', guide.tip === type);
    b.innerHTML = `<svg viewBox="0 0 40 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>${text}`;
    b.onclick = () => selectEnding(type, true);
    bar.append(b);
  }
}
function selectEnding(type, refocus = false) {
  const chosen = guide.tip === type ? route : model.routes.find((r) => describeRoute(r, cells).tip === type);
  if (!chosen) return;
  pause();
  if (chosen !== route) {
    const prevPaper = paper;
    chooseRoute(chosen);
    paper = prevPaper;
  }
  mode = 'section';
  visit(type === 'nmj' ? guide.steps.length - 1 : 0);
  if (refocus) $('contacts').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
}
function revealFigure() {
  const figure = app.querySelector('.figure');
  if (figure.getBoundingClientRect().top < -32) {
    figure.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
  }
}
function selectRoute(r) {
  const sameFamily = route.kind === r.kind;
  pause();
  chooseRoute(r);
  if (!sameFamily && r.kind === 'motor' && mode === 'section') mode = 'map';
  const next = sameFamily ? stop : 0;
  visit(next);
}
function navigate(i) {
  pause();
  if (mode === 'section') mode = 'map';
  visit(i);
  revealFigure();
}
function switchMode(next) {
  pause();
  mode = next;
  visit(mode === 'section' ? (route.kind === 'motor' ? guide.steps.length - 1 : 0) : stop);
}
function jumpRegion(id, animate = true) {
  pause();
  const selected = routeForRegion(model, route.id, id);
  if (selected !== route) {
    chooseRoute(selected);
    message(
      'Showing ' +
        families[selected.kind].toLowerCase() +
        ' because this region belongs to a different pathway.',
    );
  }
  mode = 'model';
  const i = guide.steps.findIndex((s) => s.region === id);
  visit(i === -1 ? stop : i, { area: id, animate });
}
function inspect(id, ending = false) {
  pause();
  mode = 'model';
  const c = cells.get(id),
    anchor = ending && c.terminal ? 'terminal' : 'soma';
  const area =
    anchor === 'terminal'
      ? route.kind === 'motor'
        ? 'nmj'
        : route.kind === 'proprioception'
          ? 'proprio'
          : 'tip'
      : c.region;
  const i = guide.steps.findIndex(
    (s) => s.region === area && (s.cellId === id || s.sideBranch?.cellId === id),
  );
  visit(i >= 0 ? i : stop, { area, focus: anchor, cell: id });
  revealFigure();
}
function inspectStop() {
  const step = guide.steps[stop];
  // In the dorsal horn inspect the postsynaptic spinal cell. The
  // peripheral neuron's soma is outside the spinal cord.
  const relay =
    route.kind === 'pain' && step.region === 'spinal' && cells.get(step.cellId).kind === 'sensory';
  inspect(relay ? guide.steps[stop + 1].cellId : step.cellId, ends.includes(step.region));
}

function handlePaper(event) {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  const receptor = event.target.closest('[data-receptor]');
  const label = event.target.closest('[data-region]');
  if (receptor) selectEnding(receptor.dataset.receptor);
  if (label) {
    const indices = guide.steps
      .map((s, i) => (s.region === label.dataset.region ? i : -1))
      .filter((i) => i !== -1);
    const i = indices[Number(label.dataset.occurrence || 0)];
    if (i !== undefined) navigate(i);
  }
}
sheet.addEventListener('click', handlePaper);
sheet.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    handlePaper(e);
  }
});

// Map each station onto the actual curved line rather than drawing shortcuts
// between label anchors. Distances here are drawing units, not model mm.
function measurePath() {
  const path = $('signal-path'),
    dot = $('signal-point');
  if (!path || !dot) return null;
  const length = path.getTotalLength();
  const points = Array.from(all('#sheet [data-region]'), (mark) => Number(mark.dataset.fraction) * length);
  return { path, dot, points };
}
function signalAt(progress) {
  if (mode !== 'map' || !track) return;
  const { path, dot, points } = track;
  if (!playing && !elapsed) {
    dot.setAttribute('hidden', '');
    return;
  }
  const t = reduced.matches ? 0 : limit((progress - 0.22) / 0.78, 0, 1);
  const p = path.getPointAtLength(points[stop] + ((points[stop + 1] ?? points[stop]) - points[stop]) * t);
  dot.removeAttribute('hidden');
  dot.setAttribute('cx', p.x);
  dot.setAttribute('cy', p.y);
}
function pause(hold = false) {
  playing = false;
  cancelAnimationFrame(frame);
  lastTime = null;
  if (!hold) elapsed = 0;
  $('play').classList.remove('playing');
  $('play').querySelector('span').textContent = 'Play pathway';
  signalAt(elapsed / 4400);
}
function play() {
  if (playing) {
    pause(true);
    return;
  }
  playing = true;
  lastTime = null;
  if (mode === 'section') mode = 'map';
  const end = stop === guide.steps.length - 1;
  visit(end ? 0 : stop);
  revealFigure();
  $('play').classList.add('playing');
  $('play').querySelector('span').textContent = 'Pause';
  const tick = (now) => {
    if (!playing) return;
    if (lastTime !== null) elapsed += Math.min(250, now - lastTime) * Number($('speed').value);
    lastTime = now;
    if (elapsed >= 4400) {
      elapsed = 0;
      visit(stop + 1);
      if (stop === guide.steps.length - 1) {
        pause();
        return;
      }
    }
    signalAt(elapsed / 4400);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

function transform() {
  x = limit(x, (-drawing.clientWidth * (zoom - 1)) / 2, (drawing.clientWidth * (zoom - 1)) / 2);
  y = limit(y, (-drawing.clientHeight * (zoom - 1)) / 2, (drawing.clientHeight * (zoom - 1)) / 2);
  sheet.style.transform = `translate(${x}px,${y}px) scale(${zoom})`;
  drawing.classList.toggle('zoomed', zoom > 1);
}
function resetPan() {
  zoom = 1;
  x = 0;
  y = 0;
  transform();
}
function magnify(scale) {
  if (mode === 'model') {
    viewer?.zoom(scale);
    return;
  }
  const before = zoom;
  zoom = limit(zoom * scale, 1, 4);
  x *= zoom / before;
  y *= zoom / before;
  transform();
}
drawing.addEventListener('pointerdown', (e) => {
  suppressClick = false;
  if (zoom === 1) return;
  drag = { x, y, sx: e.clientX, sy: e.clientY, id: e.pointerId };
});
drawing.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.sx,
    dy = e.clientY - drag.sy;
  if (!suppressClick && Math.hypot(dx, dy) < 5) return;
  suppressClick = true;
  drawing.setPointerCapture(e.pointerId);
  drawing.classList.add('dragging');
  x = drag.x + dx;
  y = drag.y + dy;
  transform();
});
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'])
  drawing.addEventListener(end, () => {
    drag = null;
    drawing.classList.remove('dragging');
  });
drawing.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || e.metaKey) return;
    if (zoom === 1 && !e.shiftKey) return;
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.0015));
  },
  { passive: false },
);
$('figure-shrink').onclick = () => magnify(1 / 1.35);
$('figure-grow').onclick = () => magnify(1.35);
$('recenter').onclick = () =>
  mode === 'model' ? visit(stop, { area: region, focus: detail, cell: cellId }) : resetPan();
compact.addEventListener('change', () => {
  if (mode !== 'model') showPaper(['nmj', 'spindle', 'golgi'].includes(guide.tip), guide.steps[stop]);
});

async function loadEngine() {
  if (engine) return engine;
  loading ??= import('./viewer.js');
  try {
    engine = await loading;
    return engine;
  } finally {
    loading = null;
  }
}
async function showModel(token, animate) {
  if (!viewer) {
    $('load-state').hidden = false;
    try {
      const module = await loadEngine();
      if (token !== renderVersion) return;
      viewer = module.createViewer({
        message,
        jumpRegion,
        onInspect: inspect,
        onPick: (pickedRoute, pickedCell) => {
          pause();
          if (route.id !== pickedRoute.id) chooseRoute(pickedRoute);
          const i = guide.steps.findIndex((s) => s.cellId === pickedCell && s.region === region);
          const first = guide.steps.findIndex(
            (s) => s.cellId === pickedCell || s.sideBranch?.cellId === pickedCell,
          );
          const next = i >= 0 ? i : first >= 0 ? first : 0;
          visit(next, { cell: pickedCell, area: region, keepCamera: true });
          viewer.select(route.id, pickedCell, next);
          message(cells.get(pickedCell).name);
        },
      });
      window.fingerAtlasV4 = viewer;
    } catch (error) {
      console.error(error);
      $('load-state').hidden = true;
      $('fatal-error').hidden = false;
      $('error-message').textContent =
        'Use a WebGL 2 browser for the 3D scene. The diagrams and pathway guide are still available.';
      return;
    }
  }
  if (token !== renderVersion) return;
  const current = guide.steps[stop],
    aligned = region === current.region;
  viewer.select(route.id, cellId, stop);
  if (detail) {
    await viewer.inspectCell(detail === 'terminal', animate);
  } else viewer.goRegion(region, { point: aligned ? viewer.landmark(current) : undefined, animate });
}
function showData(id) {
  const c = (viewer?.byId || cellRecords).get(id);
  $('cell-select').value = id;
  const data = {
    'Cell ID': c.id,
    Region: regionNames[c.region],
    'Modeled soma diameter': (2000 * c.somaRadiusMm).toFixed(1) + ' µm',
    'Modeled axon diameter': (2000 * c.axonRadiusMm).toFixed(1) + ' µm',
  };
  if (c.sensoryClass) data.Class = c.sensoryClass;
  if (c.nerve) data.Nerve = cap(c.nerve);
  if (c.corticalLayer) data.Layer = c.corticalLayer;
  if (c.preservedMorphology) data.Template = c.preservedMorphology.templateKey;
  $('cell-data').replaceChildren();
  for (const [name, value] of Object.entries(data)) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = name;
    dd.textContent = value;
    $('cell-data').append(dt, dd);
  }
  const targets = route.connections.filter((e) => e.from === id).map((e) => cells.get(e.to).name);
  $('cell-description').textContent = targets.length
    ? 'Modeled synaptic targets include ' + targets.join(' and ') + '.'
    : c.terminal
      ? 'The motor axon ends at the muscle.'
      : 'This cell ends a branch of the displayed graph.';
  $('focus-ending').disabled = !c.terminal;
}
$('cell-select').onchange = (e) => showData(e.target.value);
$('focus-cell').onclick = () => {
  $('cells').close();
  inspect($('cell-select').value);
};
$('focus-ending').onclick = () => {
  $('cells').close();
  inspect($('cell-select').value, true);
};
$('export-map').onclick = async () => {
  const b = $('export-map');
  b.disabled = true;
  b.textContent = 'Preparing export…';
  try {
    (await loadEngine()).exportAtlas(viewer);
    b.textContent = 'Export prepared';
  } catch (error) {
    console.error(error);
    b.textContent = 'Export failed. Try again';
  } finally {
    b.disabled = false;
  }
};
for (const button of all('[data-open]')) {
  button.onclick = async () => {
    pause();
    const dialog = $(button.dataset.open);
    if (dialog.id === 'cells') {
      try {
        if (cellRecords === cells)
          cellRecords = new Map((await loadEngine()).registeredModel().cells.map((c) => [c.id, c]));
      } catch {
        message('Registration metadata unavailable. Showing source priors.');
      }
      showData(cellId);
    }
    if (dialog.id === 'experiment') showTouchLab(cells.get(route.cellIds[0]));
    if (dialog.id === 'wrist') {
      showWrist($('wrist-figure'), model, route.id, (id) => {
        dialog.close();
        if ($('experiment').open) $('experiment').close();
        chooseRoute(model.routes.find((r) => r.id === id));
        if (mode === 'section') mode = 'map';
        navigate(guide.steps.findIndex((s) => s.region === 'nerve'));
      });
    }
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
all('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
all('[data-choose]').forEach(
  (b) =>
    (b.onclick = () => {
      b.closest('dialog').close();
      selectEnding(b.dataset.choose);
      revealFigure();
    }),
);
all('dialog').forEach((dialog) =>
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  }),
);
$('inspect-region').onclick = () => (detail ? visit(stop) : inspectStop());
$('focus-detail').onclick = inspectStop;
$('local-branch').onclick = () => inspect(guide.steps[stop].sideBranch.cellId);
$('retry').onclick = () => location.reload();
$('fallback-map').onclick = () => switchMode('map');
$('regions').replaceChildren(...model.regions.map((r) => new Option(r.name, r.id)));
$('regions').onchange = (e) => jumpRegion(e.target.value);
$('route-select').onchange = (e) => selectRoute(model.routes.find((r) => r.id === e.target.value));
all('button[data-family]').forEach(
  (b) =>
    (b.onclick = () => {
      if (b.dataset.family === route.kind) return;
      selectRoute(model.routes.find((r) => r.kind === b.dataset.family));
    }),
);
all('button[data-mode]').forEach((b) => (b.onclick = () => switchMode(b.dataset.mode)));
$('previous').onclick = () => navigate(stop - 1);
$('next').onclick = () => navigate(stop + 1);
$('play').onclick = play;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen();
    else {
      const expanded = app.classList.toggle('figure-only');
      $('fullscreen').setAttribute('aria-label', expanded ? 'Exit enlarged view' : 'Full screen');
      window.scrollTo(0, 0);
    }
  } catch {
    message('This browser does not support full screen. Use the zoom controls to enlarge the figure.');
  }
};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(viewUrl().href);
    message('Link copied');
  } catch {
    window.prompt('Copy this atlas view', viewUrl().href);
  }
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (app.classList.contains('figure-only') && !document.querySelector('dialog[open]'))
      $('fullscreen').click();
    pause();
    return;
  }
  if (e.target.closest('input,select,textarea,dialog') || e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.key === 'Home') {
    e.preventDefault();
    if (mode === 'model') jumpRegion('overview');
    else switchMode('map');
  }
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    navigate(stop + (e.key === 'ArrowLeft' ? -1 : 1));
  }
});
window.addEventListener('hashchange', restore);
window.addEventListener('popstate', restore);
restore();
