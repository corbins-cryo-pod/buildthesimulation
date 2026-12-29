import { mountLive } from './live/interface.js';
import { trialUI, views as linkedViews } from './trial-ui.js';
import { fiberAt, placeOf } from './science/trial.js';
import * as THREE from 'three';
import { D, prepare } from './data.js';
import { CochleaPlace, CochleaAudio, CurvedArray, PassiveWave, implant } from './science/index.js';
import lightRig from './light.js';
import openMicrograph from './micrograph.js';

// Split the atlas by chapter. One renderer and one scene are kept alive during navigation.
const loadModel = {
  bundle: () => import('./models/bundle.js'),
  corti: () => import('./models/corti.js'),
  electrodes: () => import('./models/electrodes.js'),
  fibers: () => import('./models/fibers.js'),
  ossicles: () => import('./models/ossicles.js'),
  population: () => import('./models/population.js'),
  ribbon: () => import('./models/ribbon.js'),
  scan: () => import('./models/scan.js'),
  section: () => import('./models/section.js'),
  spiral: () => import('./models/spiral.js'),
  stimulus: () => import('./models/stimulus.js'),
};
const legacy = new Map(
  Object.entries({
    array: 'electrodes',
    whole: 'scan',
    cutaway: 'section',
    organ: 'corti',
    neuron: 'population',
    unrolled: 'fibers',
    field: 'stimulus',
  }),
);

export function mountLab(lab) {
  const root = lab.attachShadow({ mode: 'open' });
  root.append(document.getElementById('cochlea-template').content.cloneNode(true));
  // The small server-rendered plate stays in place while the GPU draws the first frame.
  const preview = root.getElementById('preview');
  preview.append(lab.querySelector('img[data-preview]'));
  if (location.hash || location.search) preview.firstElementChild.src = D.stills.electrodes;
  const factories = {};
  let inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    }).observe(lab);
  }

  function expandLab() {
    const expanded = lab.classList.toggle('expanded');
    $('enlarge').setAttribute('aria-pressed', String(expanded));
    txt('enlarge', expanded ? 'Close lab view' : 'Expand lab');
    $('enlarge').setAttribute('aria-label', $('enlarge').textContent);
    resize();
  }

  // Change the horizontal scroll of the control strip without moving the article.
  function reveal(button) {
    if (!button) return;
    const bar = button.parentElement;
    if (bar.scrollWidth <= bar.clientWidth) return;
    const bounds = bar.getBoundingClientRect(),
      target = button.getBoundingClientRect();
    if (target.left < bounds.left || target.right > bounds.right)
      bar.scrollLeft += target.left - bounds.left + (target.width - bounds.width) / 2;
  }

  function followLink(initial) {
    const [chapter, view, preset] = location.hash.slice(1).split('/');
    const old = initial ? legacy.get(new URLSearchParams(location.search).get('view')) : null;
    if (chapter === 'live' || (!old && (!chapter || chapter === 'cochlea-lab'))) return enterLive();
    const shared = chapter === 'trial' || (!chapter && !old);
    const key =
      chapter === 'trial'
        ? linkedViews.some((r) => r[0] === view)
          ? view
          : 'electrodes'
        : chapter === 'bench'
          ? 'electrodes'
          : byId.has(chapter)
            ? chapter
            : old;
    if (!initial && !key && chapter) return;
    const linkedMode = shared || !key;
    configureNavigation(linkedMode);
    const v = Number(shared ? preset : view);
    enter(key || 'electrodes', Number.isInteger(v) ? v : 0);
    if (key) {
      lab.scrollIntoView({ block: 'start' });
      stage.focus({ preventScroll: true });
    }
  }
  const T = THREE,
    P = CochleaPlace,
    $ = (id) => root.getElementById(id),
    qa = (q, body = root) => [...body.querySelectorAll(q)];
  const paths = {
    play: 'M6 3v18l14-9Z',
    pause: 'M7 5v14 M17 5v14',
    reset: 'M3 11a9 9 0 1 1 2.4 7M3 4v7h7',
    labels: 'M4 4h12l5 5-5 5H4ZM7 14v7',
    full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    close: 'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    arrow: 'M3 12h17m-6-6 6 6-6 6',
    back: 'M21 12H4m6-6-6 6 6 6',
    down: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    audio: 'M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
    wave: 'M2 12h3l2-8 4 16 3-15 3 12 2-5h3',
    help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 0 1 6 0c0 3-3 2-3 5M12 17h.01',
    eye: 'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    camera: 'M3 8h4l2-3h6l2 3h4v12H3ZM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  };
  const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>';
  const fmt = (x, n = 0) =>
    x == null || !Number.isFinite(+x)
      ? '—'
      : Number(x).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
  const hzfmt = (h) => (h >= 1000 ? +(h / 1000).toFixed(2) + ' kHz' : fmt(h) + ' Hz');
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const xp = (a) => a.map((x) => x ?? '').join('');
  const on = (id, e, f) => {
    if ($(id)) $(id).addEventListener(e, f);
  };
  const fill = (id, html) => {
      if ($(id)) $(id).innerHTML = html;
    },
    txt = (id, v) => {
      if ($(id)) $(id).textContent = v;
    };
  const click = (id, f) => on(id, 'click', f);
  const btn = (id, label, cls = '', ic = '') =>
    '<button id="' + id + '" class="' + cls + '">' + (ic ? svg(ic) : '') + label + '</button>';
  const select = (id, options, i, label) =>
    '<label class="field" for="' +
    id +
    '">' +
    label +
    '</label><select id="' +
    id +
    '">' +
    xp(
      options.map(
        ([v, text]) =>
          '<option value="' +
          esc(v) +
          '" ' +
          (String(i) === String(v) ? 'selected' : '') +
          '>' +
          esc(text) +
          '</option>',
      ),
    ) +
    '</select>';
  const note = (s) => '<p class="note">' + s + '</p>',
    hr = '<hr>',
    headline = (k, t, p) =>
      '<div class="kicker">' + k + '</div><h1>' + t + '</h1><p class="intro">' + p + '</p>';
  const stats = (...pairs) =>
    '<div class="stats">' +
    xp(
      pairs.map(
        ([x, l, id]) =>
          '<div class="stat"><small>' +
          l +
          '</small><b ' +
          (id ? 'id="' + id + '"' : '') +
          '>' +
          x +
          '</b></div>',
      ),
    ) +
    '</div>';
  const range = (id, label, min, max, step, val, show) =>
    '<div class="tall"><div class="spread"><label for="' +
    id +
    '">' +
    label +
    '</label><span class="inline" id="' +
    id +
    'Val">' +
    show +
    '</span></div><input type="range" id="' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    val +
    '"></div>';
  const seg = (id, options, v) =>
    '<div class="seg" id="' +
    id +
    '">' +
    xp(
      options.map(
        ([x, label]) =>
          '<button data-val="' +
          x +
          '" class="' +
          (x === v ? 'on' : '') +
          '" aria-pressed="' +
          (x === v) +
          '">' +
          label +
          '</button>',
      ),
    ) +
    '</div>';
  const segOn = (id, v) =>
    qa('#' + id + ' button').forEach((b) => {
      let active = String(v) === b.dataset.val;
      b.classList.toggle('on', active);
      b.setAttribute('aria-pressed', active);
    });
  const bindSeg = (id, f) =>
    qa('#' + id + ' button').forEach(
      (b) =>
        (b.onclick = () => {
          segOn(id, b.dataset.val);
          f(b.dataset.val);
        }),
    );
  const check = (id, label, value) =>
    '<label class="check"><input type="checkbox" id="' +
    id +
    '" ' +
    (value ? 'checked' : '') +
    '>' +
    label +
    '</label>';
  const details = (title, body, open = false) =>
    '<details ' + (open ? 'open' : '') + '><summary>' + title + '</summary>' + body + '</details>';
  const plates = [
    [
      'electrodes',
      'Array',
      'Placement model',
      'Choose a contact',
      'Select a gold band or drag the slider. Compare the pitch at the contact with the pitch encoded by the nearest nerve cell.',
    ],
    [
      'stimulus',
      'Current spread',
      'Numerical experiment',
      'Can one fiber stand out?',
      'Switch the return path while holding current fixed. Watch how the response changes in the fiber 100 µm from the center.',
    ],
    [
      'fibers',
      'Fibers',
      'Modeled cables',
      'Nine paths, one input',
      'Apply one pulse to nine curved fibers from the same inner hair cell. Switch the end conditions and compare which path shows the largest rise.',
    ],
    [
      'ossicles',
      'Middle ear',
      'Reconstruction',
      'Sound enters the ear',
      'The eardrum moves the malleus, incus and stapes. The footplate pushes on the oval window. The round window moves in response.',
    ],
    [
      'spiral',
      'Spiral',
      'Reconstruction',
      'The pitch map',
      'A high tone peaks near the base. Lower the frequency to move the strongest response toward the apex.',
    ],
    [
      'section',
      'Section',
      'Human mean profiles',
      'Inside a turn',
      'A cut across the spiral reveals the cochlear duct between two perilymph spaces. Recut the model at a different frequency to compare their dimensions.',
    ],
    [
      'corti',
      'Corti',
      'Cellular model',
      'The organ of Corti',
      'A short sensory strip contains one row of inner hair cells and three outer rows. Select a cell to read its identity or look beneath the receptors.',
    ],
    [
      'bundle',
      'Bundle',
      'Mammalian model',
      'The hair bundle',
      'When the bundle bends toward its tallest row, tip-link tension rises. Mechanically gated channels admit positive charge into the hair cell.',
    ],
    [
      'ribbon',
      'Synapse',
      'Mammalian model',
      'The ribbon synapse',
      'Calcium enters the depolarized inner hair cell. Vesicles release glutamate onto an auditory nerve ending. Watch a single release event in the fusion pore view.',
    ],
    [
      'population',
      'Nerve',
      'Synthetic population',
      'From cell to nerve',
      'The hair cells follow a longer spiral than the neurons they supply. Select a frequency to isolate one inner hair cell and its nine assigned afferents.',
    ],
    [
      'sound',
      'Sound',
      'Signal processing',
      'A sound in 128 bands',
      'Explore the response to a pitch glide, a chord or a local audio file. Select a time and frequency to follow that place into the 3D model.',
    ],
    [
      'scan',
      'Scan',
      'Human micro-CT',
      'The bony labyrinth',
      'A real right inner ear. Slice through the gold cochlea and compare the same specimen in two imaging systems.',
    ],
    [
      'trains',
      'Spikes',
      'Guinea pig recordings',
      'A single fiber, repeated',
      'Each row is a recorded trial. Compare two sets of detected spikes from the same electrical pulse trains.',
    ],
    [
      'histology',
      'Studies',
      'Human measurements',
      'How ears differ',
      'Compare human specimens, inspect the lengths behind the pitch map and see how ganglion counts vary across age groups.',
    ],
  ];
  // Position and pulse share one array tab and the same selected contact.
  const pathsThroughLab = [
    ['Implant', ['electrodes', 'pulse', 'stimulus', 'fibers']],
    ['Hearing', ['ossicles', 'spiral', 'section', 'corti', 'bundle', 'ribbon', 'population', 'sound']],
    ['Evidence', ['scan', 'trains', 'histology']],
  ];
  const steps = pathsThroughLab.flatMap(([, ids]) => ids);
  const byId = new Map(plates.map((r) => [r[0], r]));
  const stepName = (id) => (id === 'pulse' ? 'Pulse response' : byId.get(id)[1]);
  const guided = [
    [
      'ossicles',
      0,
      'Air pressure',
      'Start with the eardrum at the left. Follow the chain of bones to the small stapes.',
    ],
    [
      'ossicles',
      3,
      'Mechanical coupling',
      'The stapes footplate moves at the oval window. Its real excursion is tiny. Motion is enlarged throughout the tour.',
    ],
    [
      'spiral',
      1,
      'Place coding',
      'Try the sweep. A descending tone moves the peak along the membrane toward the apex.',
    ],
    [
      'section',
      1,
      'Across the duct',
      'Find the cochlear duct between the two larger fluid spaces. The sensory cells sit on the basilar membrane.',
    ],
    [
      'corti',
      0,
      'Local gain',
      'Outer cells change length and amplify motion. The inner row provides most sensory output. This example is a reference segment.',
    ],
    [
      'bundle',
      2,
      'Mechanical gate',
      'A tip link stretches between two stereocilia. Deflection increases channel opening near its lower end.',
    ],
    [
      'ribbon',
      1,
      'Chemical signal',
      'Find the release site. Calcium entry triggers fusion, allowing glutamate to reach the postsynaptic receptors.',
    ],
    [
      'population',
      1,
      'Auditory nerve',
      'A single inner hair cell can signal to several afferents. These nine illustrative paths are assigned by the model.',
    ],
    [
      'sound',
      0,
      'A complex sound',
      'Explore where the separate frequencies in a chord land. Use a point on the plot to visit its cochlear site.',
    ],
  ];
  const S = {
    id: 'electrodes',
    plate: 0,
    view: 0,
    m: null,
    hz: 1000,
    level: 0.76,
    bw: 1,
    run: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    active: true,
    t: 0,
    slow: 0.76,
    showLabels: true,
    tour: -1,
    dirty: true,
    spin: false,
    solo: '',
    last: 0,
    focus: false,
    w: 1,
    h: 1,
    loader: 0,
    callout: 0,
    sweep: null,
    ip: { mode: 'mono', medium: 'uniform', gap: 0.8, amp: 100, width: 40 },
    us: null,
    offsetUm: 100,
    kind: '',
    fallback: false,
    position: P.place(1000),
    scan: { source: 'micro', offset: 0, cut: true, labels: true },
    sensor: 'synthetic',
  };
  const stage = $('stage'),
    host = $('host'),
    paper = $('paper'),
    canvas = $('map'),
    overlay = $('labels'),
    ctx = overlay.getContext('2d');
  const sizeCanvas = (c, w, h, dpr = Math.min(2, devicePixelRatio || 1)) => {
    const W = Math.max(1, Math.round(w * dpr)),
      H = Math.max(1, Math.round(h * dpr));
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    return g;
  };
  let toastTimer;
  function toast(s) {
    txt('toast', s);
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($('toast').hidden = true), 3100);
  }
  function save(name, contents, mime = 'text/csv;charset=utf-8') {
    const a = document.createElement('a'),
      u = URL.createObjectURL(contents instanceof Blob ? contents : new Blob([contents], { type: mime }));
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 3000);
  }
  const csv = (rows) =>
    rows
      .map((r) =>
        r
          .map((v) => (v == null ? '' : String(v).replaceAll('"', '""')))
          .map((v) => (/[",\n]/.test(v) ? '"' + v + '"' : v))
          .join(','),
      )
      .join('\n') + '\n';
  const V = (a) => new T.Vector3(...a),
    world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100),
    lit = lightRig(world);
  let renderer;
  // The live projection and recording scope work without a GPU context.
  function ensureRenderer() {
    if (renderer || S.fallback) return;
    const context = document.createElement('canvas').getContext('webgl2', {
      alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance',
    });
    if (!context) {
      S.fallback = true;
      return;
    }
    try {
      renderer = new T.WebGLRenderer({
        canvas: context.canvas, context,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.localClippingEnabled = true;
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.setClearColor(0, 0);
      host.append(renderer.domElement);
      gpu = renderer.getContext();
      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        S.fallback = true;
        S.run = false;
        fallback();
      });
    } catch (e) {
      S.fallback = true;
    }
    resize();
  }
  const orbit = { yaw: 0, el: 0, span: 1, defaultSpan: 1, target: new T.Vector3(), depth: 1 };
  function fit() {
    if (!S.m) return;
    let v = S.m.views[S.view],
      dir = V(v.dir).normalize();
    orbit.yaw = Math.atan2(dir.x, dir.z);
    orbit.el = Math.asin(P.clamp(dir.y, -0.99999999, 0.99999999));
    orbit.target.copy(V(v.target));
    orbit.defaultSpan = v.span;
    orbit.span = orbit.defaultSpan;
    orbit.depth = Math.max(S.m.views[0].span * 2.5, v.span * 3);
    S.dirty = true;
  }
  const adapted = () => orbit.span * Math.max(1, (1.32 * S.h) / S.w, S.h < 430 ? 1.095 : 1);
  function position() {
    const z = adapted(),
      w = (z * S.w) / S.h,
      r = Math.max(orbit.depth, z * 3),
      d = orbit.el,
      a = orbit.yaw;
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = z / 2;
    camera.bottom = -z / 2;
    camera.near = 0.00001 * r;
    camera.far = 5 * r;
    camera.position
      .set(Math.cos(d) * Math.sin(a), Math.sin(d), Math.cos(d) * Math.cos(a))
      .multiplyScalar(r * 1.8)
      .add(orbit.target);
    camera.lookAt(orbit.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    lit(camera);
  }
  function scaleInfo(x, u) {
    let metres = x * (u === 'mm' ? 1e-3 : u === 'nm' ? 1e-9 : 1e-6),
      unit = metres >= 0.000999999 ? 'mm' : metres >= 9.99999e-7 ? 'µm' : 'nm';
    return +(metres / (unit === 'mm' ? 1e-3 : unit === 'µm' ? 1e-6 : 1e-9)).toPrecision(3) + ' ' + unit;
  }
  function scaleBar() {
    let approx = (adapted() / S.h) * Math.min(118, 0.2 * S.w),
      p = 10 ** Math.floor(Math.log10(approx)),
      v = p * (approx / p >= 5 ? 5 : approx / p >= 2 ? 2 : 1);
    const key = v + '|' + S.m.unit + '|' + Math.round((v * S.h) / adapted());
    if ($('legend').dataset.key === key && $('legend').firstElementChild) return;
    $('legend').dataset.key = key;
    fill(
      'legend',
      scaleInfo(v, S.m.unit) +
        '<div class="bar" style="width:' +
        Math.round((v * S.h) / adapted()) +
        'px"></div>',
    );
  }
  function resize() {
    const rect = stage.getBoundingClientRect();
    S.w = Math.max(1, Math.floor(rect.width));
    S.h = Math.max(1, Math.floor(rect.height));
    if (renderer) {
      const pixelRatio = Math.min(devicePixelRatio || 1, S.w > 820 ? 1.65 : 2);
      if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
      const size = renderer.getSize(new THREE.Vector2());
      if (size.x !== S.w || size.y !== S.h) renderer.setSize(S.w, S.h, false);
    }
    S.dirty = true;
    if (S.m) position();
    linked.resize();
    if (S.id === 'sound') soundInvalidate();
    if ($('tuning')) drawTuning();
    if ($('trace')) drawTrace();
    if ($('pathMap')) drawPaths();
    if ($('spectrum')) drawSpectrum();
    if ($('transfer')) drawTransfer();
    if ($('responses')) drawResponses();
    if ($('arrayChart')) drawArrayChart();
    if ($('pProfile')) drawPulse();
  }
  function dispose(m) {
    const geos = new Set(),
      mats = new Set();
    m.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) geos.add(o.geometry);
      if (o.material) mats.add(o.material);
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((a) => {
      a.map?.dispose();
      a.dispose();
    });
    world.remove(m.root);
    m.dispose?.();
  }
  function tools() {
    let disabled = !!S.fallback;
    const ic = (k, n, i, st = false, txt = '') =>
      '<button id="' +
      k +
      '" title="' +
      n +
      '" aria-label="' +
      n +
      '" class="' +
      (st ? 'on' : '') +
      '">' +
      svg(i) +
      (txt ? '<span class="opt">' + txt + '</span>' : '') +
      '</button>';
    const lab = !disabled && !!S.m;
    let run =
      !linked.active && !disabled && S.m && !S.bank && !['scan', 'electrodes'].includes(S.id) && !molecular();
    fill(
      'tools',
      (run ? ic('run', S.run ? 'Pause motion' : 'Play motion', S.run ? 'pause' : 'play') : '') +
        (lab
          ? ic('lab', 'Toggle labels', 'labels', S.showLabels, 'Labels') +
            ic('restore', 'Reset camera (R)', 'reset')
          : '') +
        ic('expand', S.focus ? 'Exit focus' : 'Focus view', S.focus ? 'close' : 'full', S.focus) +
        ic('guide', 'How to use this view', 'help'),
    );
    fill('zoom', lab ? ic('zoomIn', 'Zoom in', 'plus') + ic('zoomOut', 'Zoom out', 'minus') : '');
    click('run', playPause);
    click('lab', () => {
      S.showLabels = !S.showLabels;
      $('lab').classList.toggle('on', S.showLabels);
      S.dirty = true;
    });
    click('zoomIn', () => zoom(0.72));
    click('zoomOut', () => zoom(1 / 0.72));
    click('restore', () => {
      fit();
      closeStatus();
    });
    click('expand', focus);
    click('guide', () => reference(linked.active ? 'trial' : 'help'));
  }
  function focus() {
    S.focus = !S.focus;
    lab.classList.toggle('focus', S.focus);
    tools();
    stage.focus({ preventScroll: true });
    resize();
  }
  function playPause() {
    S.run = !S.run;
    if (S.run && ['stimulus', 'fibers'].includes(S.id)) {
      S.us = null;
    }
    if (!S.run && S.sweep) {
      S.sweep = null;
      endTone();
      sweepLabel();
    }
    tools();
    S.dirty = true;
  }
  function closeStatus() {
    $('status').hidden = true;
  }
  function status(title, body) {
    fill(
      'status',
      '<b>' +
        esc(title) +
        '</b>' +
        esc(body) +
        '<button id="killstatus" aria-label="Close description">×</button>',
    );
    $('status').hidden = false;
    click('killstatus', closeStatus);
  }
  function validLayer(l) {
    if (S.id === 'bundle' || S.id === 'ribbon') return S.m.views.at(-1).show.includes(l.id) === molecular();
    return l.id !== 'scanImage' || S.m.scanState?.plane !== 'off';
  }
  function layers() {
    if (!S.m) return;
    S.m.root.traverse((o) => {
      const r = S.m.layers.find((l) => l.id === o.userData.layer);
      if (r) o.visible = !!r.active;
    });
    for (let l of S.m.layers) {
      const input = $('l_' + l.id);
      if (input) {
        input.checked = l.active;
        input.closest('.layer').classList.toggle('dim', !l.active);
      }
    }
    S.dirty = true;
  }
  function layerMarkup() {
    if (!S.m || S.fallback) return '';
    return details(
      'Anatomy & visibility',
      '<div class="layers">' +
        xp(
          S.m.layers
            .filter(validLayer)
            .map(
              (l) =>
                '<div class="layer"><input id="l_' +
                l.id +
                '" type="checkbox" aria-label="Show ' +
                esc(l.name) +
                '"><button data-about="' +
                l.id +
                '"><i class="sw" style="--col:' +
                l.color +
                '"></i>' +
                esc(l.name) +
                '</button><button data-only="' +
                l.id +
                '" class="solo">Only</button></div>',
            ),
        ) +
        '</div><div class="spread">' +
        btn('defaultLayers', 'Restore layers', 'textbtn') +
        btn('allLayers', 'Show all', 'textbtn') +
        '</div>',
    );
  }
  function bindLayers() {
    if (!S.m || S.fallback) return;
    S.m.layers.forEach((l) =>
      on('l_' + l.id, 'change', (e) => {
        S.solo = '';
        l.active = e.target.checked;
        layers();
      }),
    );
    qa('[data-only]').forEach(
      (b) =>
        (b.onclick = () => {
          if (S.solo === b.dataset.only) {
            restoreLayers();
            return;
          }
          S.solo = b.dataset.only;
          S.m.layers.forEach((l) => (l.active = l.id === S.solo));
          layers();
        }),
    );
    qa('[data-about]').forEach(
      (b) =>
        (b.onclick = () => {
          let l = S.m.layers.find((l) => l.id === b.dataset.about);
          status(l.name, l.info);
        }),
    );
    click('defaultLayers', restoreLayers);
    click('allLayers', () => {
      S.solo = '';
      S.m.layers.forEach((l) => (l.active = validLayer(l)));
      layers();
    });
    layers();
  }
  function restoreLayers() {
    const v = S.m.views[S.view];
    S.solo = '';
    for (let l of S.m.layers)
      l.active = v.show?.includes(l.id) ? true : v.hide?.includes(l.id) ? false : l.on !== false;
    layers();
  }
  const molecular = () => ['bundle', 'ribbon'].includes(S.id) && S.view === S.m?.views.length - 1;
  function preset(i, sync = true) {
    if (!S.m) return;
    lastRoot = null;
    S.view = Math.min(S.m.views.length - 1, Math.max(i, 0));
    const v = S.m.views[S.view];
    closeStatus();
    restoreLayers();
    if (S.id === 'scan') {
      S.m.setScan({
        plane: v.scanPlane || 'off',
        offset: 0,
        source: S.scan.source,
        cut: S.scan.cut,
        labels: S.scan.labels,
      });
      S.scan.offset = 0;
    }
    fit();
    tools();
    fill(
      'presets',
      S.fallback
        ? ''
        : xp(
            S.m.views.map(
              (v, i) =>
                '<button data-view="' +
                i +
                '" class="' +
                (i === S.view ? 'on' : '') +
                '" aria-pressed="' +
                (i === S.view) +
                '">' +
                esc(v.name) +
                '</button>',
            ),
          ),
    );
    $('presets').querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => preset(+b.dataset.view)));
    reveal($('presets').querySelector('.on'));
    if (sync && ['scan', 'bundle', 'ribbon', 'stimulus', 'corti'].includes(S.id)) panel();
    titlePlate();
    S.dirty = true;
  }
  function titlePlate() {
    if (S.id === 'compare') {
      fill('plate', '');
      return;
    }
    let r = plates[S.plate],
      p = S.m?.pulse
        ? 'Passive response'
        : S.bank
          ? 'Audio · 128 bands'
          : molecular()
            ? S.id === 'ribbon'
              ? 'Human · PDB 7UHG'
              : 'Mouse · PDB 4AXW'
            : linked.active
              ? 'Shared trial'
              : r[2];
    fill(
      'plate',
      '<strong>' +
        r[1] +
        '</strong>&ensp;/&ensp;' +
        p +
        '<span>' +
        (S.m ? '&emsp;·&emsp;' + esc(S.m.views[S.view].name) : '') +
        '</span>',
    );
  }
  const isMap = (id) => ['compare', 'sound', 'trains', 'histology'].includes(id);
  function enter(id, i = 0, tour = -1, bank = false) {
    if (live?.active) {
      lab.scrollTop=0;live.show(false);
      lab.classList.remove('live');
      if (linked.active) linked.selectIndex(live.selected, false);
      resize();
    }
    ensureRenderer();
    const pulse = id === 'pulse';
    if (pulse) id = 'electrodes';
    if (linked.active ? !linkedViews.some((r) => r[0] === id) : !byId.has(id)) return;
    if (linked.active) {
      S.hz = linked.hz;
      S.position = placeOf(linked.index);
    }
    stage.classList.toggle('comparison', id === 'compare');
    $('compareLoading').hidden = true;
    $('shared').hidden = !linked.active;
    if (S.id === 'sound' || S.bank) soundStop();
    lastRoot = null;
    S.bank = bank;
    Wv.show = false;
    endTone();
    S.sweep = null;
    S.spin = false;
    const ticket = ++S.loader;
    if (id !== 'electrodes' || i !== 0 || ticket > 1 || S.fallback) preview.hidden = true;
    pointers.clear();
    closeStatus();
    if (S.m) {
      dispose(S.m);
      S.m = null;
    }
    S.id = id;
    S.tour = tour;
    S.plate = plates.findIndex((r) => r[0] === id);
    S.view = 0;
    S.t = 0;
    S.us = null;
    S.dirty = true;
    S.markers = [];
    S.last = 0;
    if (id === 'fibers') {
      S.run = false;
      S.us = 40;
    }
    host.hidden = isMap(id);
    canvas.hidden = !isMap(id);
    $('fallback').hidden = true;
    host.style.backgroundImage = '';
    if (renderer) renderer.domElement.hidden = false;
    for (let e of qa('#nav button')) {
      if (e.dataset.id === id) {
        e.setAttribute('aria-current', 'page');
        reveal(e);
      } else e.removeAttribute('aria-current');
    }
    const r = plates[S.plate] || ['compare', 'Compare spikes', '', '', ''];
    $('chapters').value = id;
    updateSteps(pulse);
    $('journey').setAttribute('aria-busy', 'true');
    $('panel').scrollTop = 0;
    fill('legend', '');
    fill('presets', '');
    fill('tools', '');
    fill('zoom', '');
    $('busy').hidden = false;
    $('labels').getContext('2d').clearRect(0, 0, $('labels').width, $('labels').height);
    txt('busy', 'Opening ' + r[1].toLowerCase() + '…');
    fill('paper', linked.active ? '' : headline(r[2], r[3], r[4]));
    if (linked.active) linked.show(id);
    titlePlate();
    const proceed = async () => {
      if (ticket !== S.loader) return;
      try {
        const tasks = [prepare(pulse ? 'pulse' : id)];
        if (!isMap(id) && !factories[id])
          tasks.push(
            loadModel[id]().then((m) => {
              factories[id] = m.default;
            }),
          );
        await Promise.all(tasks);
        if (ticket !== S.loader) return;
        if (!isMap(id)) {
          const options =
            linked.active && id === 'electrodes'
              ? {
                  length: linked.geometry.length,
                  offset: linked.geometry.offset,
                  contact: linked.cfg.contact,
                }
              : id === 'electrodes'
                ? pulse
                  ? pulseOptions
                  : E
                : id === 'stimulus'
                  ? S.ip
                  : id === 'fibers'
                    ? { ...F, hz: S.hz }
                    : { hz: S.hz, bank: S.bank, place: id === 'section' ? S.position : P.place(S.hz) };
          S.m = factories[id](options);
          world.add(S.m.root);
          preset(i, false);
          if (S.fallback) fallback();
        } else {
          tools();
        }
        panel();
        $('journey').removeAttribute('aria-busy');
        resize();
        $('busy').hidden = true;
        S.dirty = true;
      } catch (e) {
        if (ticket !== S.loader) return;
        console.error(e);
        $('journey').removeAttribute('aria-busy');
        fill('busy', 'Could not open this view. Check your connection. ' + btn('retry', 'Try again'));
        click('retry', () => enter(pulse ? 'pulse' : id, i, tour, bank));
      }
    };
    requestAnimationFrame(() => requestAnimationFrame(proceed));
  }
  function fallback() {
    preview.hidden = true;
    const src = D.stills?.[S.m?.pulse ? 'pulse' : S.id];
    if (src) host.style.backgroundImage = 'url(' + src + ')';
    host.style.backgroundSize = 'contain';
    host.style.backgroundPosition = 'center';
    host.style.backgroundRepeat = 'no-repeat';
    $('fallback').hidden = false;
    txt('fallback', 'WebGL is unavailable. Reference still shown. Enable WebGL to rotate the models.');
  }
  function zoom(scale, x = 0.5 * S.w, y = 0.5 * S.h) {
    const prev = adapted();
    orbit.span = P.clamp(orbit.span * scale, orbit.defaultSpan * 0.018, orbit.defaultSpan * 5);
    const d = (prev - adapted()) / S.h;
    orbit.target
      .addScaledVector(new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), (x - S.w / 2) * d)
      .addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), (S.h / 2 - y) * d);
    S.dirty = true;
  }
  function pan(dx, dy) {
    const k = adapted() / S.h;
    orbit.target
      .addScaledVector(new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), -dx * k)
      .addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), dy * k);
    S.dirty = true;
  }

  /* Projection and touch gestures. Callouts remain pinned to the model. */
  const pointers = new Map(),
    ray = new T.Raycaster();
  let dragged = false,
    downAt = 0;
  const loc = (e) => {
    let b = stage.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const pinSets = {
    spiral: [
      ['windows', 'oc', 'vascular', 'nerve'],
      ['windows', 'bm', 'oc', 'sg'],
      ['fibers', 'nerve', 'sg', 'oc'],
      ['windows', 'shell', 'tymp'],
      ['vest', 'windows', 'nerve', 'vascular'],
    ],
    scan: [['scanCochlea', 'scanVestibular', 'scanV'], ['scanA', 'scanC', 'scanRW'], [], [], []],
    ossicles: [
      ['drum', 'malleus', 'incus', 'stapes'],
      ['drum', 'malleus', 'fibres'],
      ['malleus', 'incus', 'stapes'],
      ['stapes', 'oval'],
      ['oval', 'round', 'wall'],
    ],
    section: [
      ['sv', 'sm', 'st', 'sg', 'corti'],
      ['sv', 'rm', 'sm', 'bm', 'st', 'sg'],
      ['corti', 'tm', 'bm'],
      ['sg', 'osl'],
      ['stria', 'wall', 'sm'],
    ],
    corti: [
      ['ihc', 'ohc', 'pillar', 'tm'],
      ['ihc', 'ohc', 'deiters', 'bm'],
      ['ihc', 'ohc', 'rl'],
      ['cilia', 'ohc'],
      ['ihc', 'afferent', 'spiral'],
    ],
    bundle: [
      ['short', 'tall', 'links', 'plate'],
      ['tall', 'mid', 'short'],
      ['links', 'gate', 'ions'],
      ['filaments', 'roots'],
      ['pcdh15', 'cdh23', 'boundCa'],
    ],
    population: [
      ['inner', 'somas', 'outer', 'shared'],
      ['inner', 'somas', 'shared'],
      ['inner', 'outer'],
      ['somas'],
      ['somas'],
    ],
    ribbon: [
      ['dense', 'tethered', 'pre', 'bouton'],
      ['dock', 'ampa', 'release'],
      ['calcium', 'dock', 'ampa'],
      ['ampa', 'bouton'],
      ['alpha1', 'beta3', 'delta', 'caSites'],
    ],
    fibers: [
      ['hCell', 'bodies', 'contacts'],
      ['hCell', 'bodies'],
      ['bodies'],
      ['contacts', 'hCell', 'bodies'],
    ],
    electrodes: [
      ['bands', 'cloud'],
      ['bands', 'cloud'],
      ['bands', 'projection', 'closest'],
      ['bands', 'projection', 'closest'],
      ['bands'],
    ],
    stimulus: [
      ['carrier', 'source', 'target', 'others'],
      ['target', 'neighbor', 'others'],
      ['profile'],
      ['relief'],
      ['source', 'returns'],
      ['scale', 'target', 'source'],
    ],
  };
  function drawLabels() {
    const m = S.m,
      w = S.w,
      h = S.h,
      g = sizeCanvas(overlay, w, h);
    S.markers = [];
    if (!m || !S.showLabels || S.fallback) return;
    const compact = w < 610 || h < 460,
      top = compact ? 48 : 73,
      bottom = h - (compact ? 52 : 75),
      size = compact ? 11 : w > 1150 ? 14 : 13;
    let allowed =
      (m.pulse ? ['bands', 'probe', 'first', 'nearby'] : pinSets[S.id]?.[S.view]) ||
      m.pins
        .filter((p) => m.layers.find((l) => l.id === p.id)?.active)
        .slice(0, 5)
        .map((p) => p.id);
    g.font = '500 ' + size + 'px "Twentieth Century", system-ui, sans-serif';
    g.textBaseline = 'middle';
    const pins = (allowed || [])
      .map((id) => m.pins.find((p) => p.id === id))
      .filter((p) => p && m.layers.find((l) => l.id === p.id)?.active)
      .map((p) => {
        const v = V(p.at).project(camera),
          x = ((1 + v.x) * w) / 2,
          y = ((1 - v.y) * h) / 2,
          colour = m.layers.find((l) => l.id === p.id)?.color || '#fbe6bf';
        return {
          p,
          x,
          y,
          label: p.label,
          colour,
          left: Math.abs(x / w - 0.5) < 0.09 ? p.side === 'left' : x < w / 2,
        };
      })
      .filter((u) => u.x >= 4 && u.x <= w - 4 && u.y > top - 12 && u.y < bottom + 17)
      .slice(0, compact ? 3 : 6);
    if (S.id === 'spiral' && S.view < 3 && S.m.layers.find((l) => l.id === 'oc')?.active) {
      const v = V(P.base(Wv.show ? waveData().x : P.place(S.hz)).point(0, 0.11)).project(camera),
        x = ((v.x + 1) * w) / 2,
        y = ((1 - v.y) * h) / 2;
      if (x > 23 && x < w - 23 && y > top && y < bottom) {
        g.strokeStyle = '#ffdc8c';
        g.lineWidth = 1.3;
        g.beginPath();
        g.arc(x, y, compact ? 7 : 11, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#ffe7a0';
        g.beginPath();
        g.arc(x, y, 2.5, 0, Math.PI * 2);
        g.fill();
        if (!compact)
          pins.unshift({
            x,
            y,
            label: Wv.show ? 'Wave peak' : hzfmt(S.hz),
            colour: '#ffe09d',
            left: x < w / 2,
            p: { id: 'oc' },
            focus: true,
          });
      }
    }
    for (let left of [true, false]) {
      const side = pins.filter((p) => p.left === left).sort((a, b) => a.y - b.y),
        dist = compact ? 31 : 45;
      let last = top - dist,
        yp = side.map(
          (p, i) => (last = Math.max(last + dist, Math.min(p.y, bottom - (side.length - i - 1) * dist))),
        );
      side.forEach((q, i) => {
        const a = g.measureText(q.label).width,
          dx = compact ? 13 : 24,
          tx = left ? dx : w - dx,
          ty = yp[i];
        if (a > w * 0.45 || ty > bottom + 6) return;
        let end = left ? tx + a + 9 : tx - a - 9;
        let posY = ty;
        if (left ? q.x < end + 5 : q.x > end - 5) {
          posY = P.clamp(ty + (q.y > h * 0.48 ? -1 : 1) * (compact ? 24 : 30), top, bottom);
          end = P.clamp(q.x, left ? tx : tx - a, left ? tx + a : tx);
        }
        if (S.markers.some((v) => Math.abs(posY - v.ty) < size + 12 && v.left === left)) return;
        const x0 = left ? tx : tx - a;
        g.strokeStyle = q.focus ? '#f8da88bb' : '#cae3dcbb';
        g.lineWidth = compact ? 0.8 : 1;
        g.beginPath();
        g.moveTo(q.x, q.y);
        g.lineTo(end + (q.x - end) * 0.24, posY);
        g.lineTo(end, posY);
        g.stroke();
        g.fillStyle = q.colour;
        g.strokeStyle = '#1a3235';
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(q.x, q.y, compact ? 3 : 3.7, 0, 2 * Math.PI);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(8,24,30,.82)';
        g.beginPath();
        g.roundRect(x0 - 5, posY - size * 0.54 - 4, a + 10, size * 1.08 + 9, 3);
        g.fill();
        g.fillStyle = q.focus ? '#ffe7a9' : '#edf4ee';
        g.textAlign = left ? 'left' : 'right';
        g.fillText(q.label, tx, posY);
        S.markers.push({ ...q, tx: x0, ty: posY, width: a });
      });
    }
  }
  function pick(x, y) {
    const m = S.m;
    if (!m || S.fallback) return;
    let tag = S.markers?.find(
      (d) =>
        (x > d.tx - 7 && x < d.tx + d.width + 7 && Math.abs(y - d.ty) < 16) ||
        Math.hypot(x - d.x, y - d.y) < 8,
    );
    if (tag) {
      const l = m.layers.find((l) => l.id === tag.p.id);
      if (l) status(l.name, l.info);
      return;
    }
    ray.setFromCamera(new T.Vector2((x / S.w) * 2 - 1, 1 - (y / S.h) * 2), camera);
    ray.params.Points.threshold = (adapted() / S.h) * 3.5;
    let objects = [];
    m.root.traverseVisible((q) => {
      if (
        (q.isMesh || q.isPoints) &&
        q.userData.layer &&
        (!q.userData.guide || q.userData.pickAudio) &&
        (!q.material.transparent || q.material.opacity > 0.18)
      )
        objects.push(q);
    });
    let hits = ray.intersectObjects(objects, false);
    if (S.id === 'scan' && m.scanState.plane !== 'off') {
      const axes = { radial: 2, axial: 1, coronal: 0 },
        axis = axes[m.scanState.plane],
        at = ray.ray.origin.clone(),
        d = ray.ray.direction;
      const s = (m.scanState.offset - at.getComponent(axis)) / d.getComponent(axis);
      at.addScaledVector(d, s);
      let q = hits.some((h) => h.object.userData.layer === 'scanImage') ? m.sampleAt(...at.toArray()) : null;
      if (q) {
        status(
          q.mask ? 'Inside the segmentation' : 'Outside the segmentation',
          'Slice coordinates ' +
            at
              .toArray()
              .map((t) => t.toFixed(2))
              .join(', ') +
            ' mm. Display intensity ' +
            fmt(q.windowed) +
            ' / 255. This windowed value has no Hounsfield calibration.',
        );
        return;
      }
    }
    if (!hits.length) {
      closeStatus();
      return;
    }
    let h = hits[0],
      mhit = m.hit?.(h.object, h.object.isPoints ? h.index : h.instanceId, h.point);
    if (mhit) {
      if (linked.active) {
        if (mhit.fiberIndex != null) linked.selectIndex(mhit.fiberIndex);
        else if (mhit.arrayIndex != null) linked.pickContact(mhit.arrayIndex);
        else if (mhit.hz && ['population', 'spiral'].includes(S.id)) linked.selectIndex(fiberAt(mhit.hz));
        status(mhit.name, mhit.info);
        return;
      }
      if (mhit.pathID != null) pulseInspect(mhit.pathID, mhit.site);
      if (mhit.arrayIndex != null) pickBand(mhit.arrayIndex);
      if (mhit.hz) {
        if (S.bank) {
          AC.channel = mhit.channel ?? nearestChannel(mhit.hz);
          S.hz = A.cf[AC.channel];
          S.dirty = true;
        } else setHz(mhit.hz, false);
      }
      if (S.id === 'fibers') S.dirty = true;
      status(mhit.name, mhit.info);
      return;
    }
    let l = m.layers.find((r) => r.id === h.object.userData.layer);
    if (l) status(l.name, l.info);
  }
  on('host', 'contextmenu', (e) => e.preventDefault());
  on('host', 'pointerdown', (e) => {
    if (!S.m || S.fallback) return;
    if (!pointers.size) {
      dragged = false;
      downAt = performance.now();
    } else dragged = true;
    stage.focus({ preventScroll: true });
    host.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, loc(e));
  });
  on('host', 'pointermove', (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const p = loc(e),
      dx = p[0] - old[0],
      dy = p[1] - old[1];
    if (!dragged && Math.hypot(dx, dy) < 2.5) return;
    dragged = true;
    if (pointers.size >= 2) {
      let [u, v] = [...pointers.values()],
        len = Math.hypot(u[0] - v[0], u[1] - v[1]);
      pointers.set(e.pointerId, p);
      [u, v] = [...pointers.values()];
      let now = Math.hypot(u[0] - v[0], u[1] - v[1]);
      if (len > 3 && now > 3) zoom(len / now, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2);
      pan(dx / 2, dy / 2);
    } else {
      if (e.buttons === 2 || e.buttons === 4 || e.shiftKey) pan(dx, dy);
      else {
        orbit.yaw -= dx * 0.007;
        orbit.el = P.clamp(orbit.el + dy * 0.007, -1.57015, 1.57015);
        S.dirty = true;
      }
      pointers.set(e.pointerId, p);
    }
  });
  on('host', 'pointerup', (e) => {
    if (pointers.has(e.pointerId) && !dragged && performance.now() - downAt < 700) pick(...loc(e));
    pointers.delete(e.pointerId);
  });
  for (const k of ['pointercancel', 'lostpointercapture']) on('host', k, (e) => pointers.delete(e.pointerId));
  host.addEventListener(
    'wheel',
    (e) => {
      if (
        S.m &&
        (S.focus || lab.classList.contains('expanded') || root.activeElement === stage || e.ctrlKey)
      ) {
        e.preventDefault();
        zoom(Math.exp(P.clamp(e.deltaY * (e.deltaMode === 1 ? 0.026 : 0.00135), -0.55, 0.55)), ...loc(e));
      }
    },
    { passive: false },
  );
  on('host', 'dblclick', () => fit());
  function renderAt() {
    let m = S.m;
    if (!m || S.fallback) return;
    let state = {
      phase: S.t * S.slow * Math.PI * 2,
      active: S.active,
      level: S.level,
      hz: S.hz,
      bw: S.bw,
      drive: S.active ? S.level : 0,
    };
    if (S.us != null) state.us = S.us;
    if (S.bank) {
      const j = Math.min(AC.result.frames - 1, Math.floor(AC.t * AC.result.frames));
      state.bands = Float32Array.from(A.cf, (_, k) => P.clamp((soundValue(j, k) + 55) / 55));
      state.active = true;
      state.level = 1;
      state.hz = S.hz;
      state.phase = 0;
      drawSpectrum();
      soundStats();
    }
    if (S.id === 'spiral' && Wv.show) {
      state.wave = waveData();
      state.level = 1;
      state.active = true;
      drawWave(state.wave, state.phase);
    }
    if (molecular()) state.drive = 0;
    if (S.id === 'bundle' && S.view === 2) state.pair = S.pair !== false;
    if (S.id === 'section') state.drive *= P.gain(S.hz, P.freq(S.position), S.bw);
    if (linked.active) {
      // The reduced molecular structures are static references at a different scale.
      state.drive = state.level = 0;
      state.active = false;
      state.phase = 0;
      state.hz = linked.hz;
      if (!molecular() && linked.trial) state.trial = linked.trial;
    }
    m.step?.(S.t, state);
    position();
    m.prepareCamera?.(camera, S.h);
    scaleBar();
    renderer.render(world, camera);
    drawLabels();
    if ($('phase') && S.run) {
      let v = Math.floor((S.t * S.slow * 360) % 360);
      $('phase').value = v;
      txt('phaseVal', v + '°');
    }
    if (S.id === 'fibers') drawPaths();
    if (S.id === 'stimulus') {
      txt('usVal', fmt(m.us, 1) + ' µs');
      if ($('us')) $('us').value = m.us;
      drawTrace();
    }
  }
  // Avoid building up work faster than the graphics driver can display it.
  // The audio clock and scrubber continue while the last frame is in flight.
  let gpuFence = null,
    lastRoot = null;
  let gpu;
  function readyToPaint(root) {
    if (!gpuFence) return true;
    const busy = gpu.clientWaitSync(gpuFence, 0, 0) === gpu.TIMEOUT_EXPIRED;
    if (busy && root === lastRoot && (S.run || linked.playing || (S.bank && AC.playing) || pointers.size))
      return false;
    gpu.deleteSync(gpuFence);
    gpuFence = null;
    return true;
  }
  let previous = 0,
    lastPaint = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.09, (now - previous) * 0.001);
    previous = now;
    if (document.hidden || live?.active || $('modal').open) return;
    if (!preview.hidden && gpuFence && gpu.clientWaitSync(gpuFence, 0, 0) !== gpu.TIMEOUT_EXPIRED) {
      preview.hidden = true;
    }
    if (linked.active && inView && $('busy').hidden) linked.tick(now, dt);
    if (S.sweep) {
      let u = P.clamp((now - S.sweep) / 10500);
      setHz(4000 * Math.pow(125 / 4000, u * u * (3 - 2 * u)), true);
      if (u === 1) {
        S.sweep = null;
        sweepLabel();
        endTone();
      }
    }
    if ((S.id === 'sound' && S.kind === 'sound') || S.bank) soundTick();
    const moving =
      !linked.active &&
      S.run &&
      !S.bank &&
      S.m &&
      !['scan', 'electrodes'].includes(S.id) &&
      !molecular() &&
      S.active;
    if (moving) S.t += dt;
    if (!inView || (!S.dirty && (!moving || now - lastPaint < 1000 / 30))) return;
    if (!$('busy').hidden) return;
    try {
      if (S.m) {
        if (!S.fallback && !readyToPaint(S.m.root)) return;
        renderAt();
        if (!S.fallback && gpu?.fenceSync) {
          gpuFence = gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE, 0);
          lastRoot = S.m.root;
          gpu.flush();
        }
      } else {
        sizeCanvas(overlay, S.w, S.h);
        paintChart();
      }
      S.dirty = false;
      lastPaint = now;
    } catch (e) {
      console.error(e);
      S.run = false;
      S.dirty = false;
    }
  }
  function saveFrame() {
    if (!S.m || !renderer) return;
    renderAt();
    let c = document.createElement('canvas'),
      r = renderer.domElement;
    c.width = r.width;
    c.height = r.height;
    const g = c.getContext('2d'),
      bg = g.createRadialGradient(c.width / 2, c.height / 2, 1, c.width / 2, c.height / 2, c.width * 0.68);
    bg.addColorStop(0, '#1b343b');
    bg.addColorStop(1, '#09171d');
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(r, 0, 0);
    g.drawImage(overlay, 0, 0, c.width, c.height);
    g.scale(c.width / S.w, c.height / S.h);
    g.font = '12px monospace';
    g.fillStyle = '#f5d2a1';
    g.fillText($('plate').textContent, 18, 24);
    const length = parseFloat($('legend').firstElementChild.style.width);
    g.fillStyle = '#eef3e9';
    g.fillText($('legend').textContent, 18, S.h - 25);
    g.fillRect(18, S.h - 18, length, 1.4);
    if (S.id === 'scan') g.fillText('Wimmer et al. · F07 · CC BY 4.0', 18, S.h - 44);
    c.toBlob((b) => save('Cochlea-' + S.id + '-' + S.view + '.png', b));
  }

  /* Pitch, navigation and plate-specific controls. */
  let ac = null,
    osc = null,
    volume = null,
    soundTimer,
    hearing = false;
  function audio() {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function endTone() {
    clearTimeout(soundTimer);
    if (osc) {
      const t = ac.currentTime;
      volume.gain.cancelScheduledValues(t);
      volume.gain.setTargetAtTime(0.00001, t, 0.018);
      osc.stop(t + 0.12);
      osc = null;
    }
    hearing = false;
    fill('listen', svg('audio') + 'Listen');
  }
  function beginTone(seconds = 2.5) {
    if (osc) {
      endTone();
      return;
    }
    try {
      let a = audio(),
        t = a.currentTime;
      osc = a.createOscillator();
      volume = a.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(S.hz, t);
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(0.047 * S.level, t + 0.035);
      osc.connect(volume);
      volume.connect(a.destination);
      osc.start();
      hearing = true;
      fill('listen', svg('pause') + 'Mute');
      soundTimer = setTimeout(endTone, seconds * 1000);
    } catch (e) {
      endTone();
      toast('This browser could not start audio. Visual controls still work.');
    }
  }
  const pitchToSlider = (h) => (Math.log(h / 20) / Math.log(1000)) * 1000;
  const sliderToPitch = (v) => 20 * 1000 ** (v / 1000);
  function setHz(h, fromSweep = false) {
    if (!Number.isFinite(h)) return;
    if (!fromSweep && S.sweep) {
      S.sweep = null;
      sweepLabel();
      endTone();
    }
    S.hz = P.clamp(h, 20, 20676);
    if (osc) osc.frequency.setTargetAtTime(S.hz, ac.currentTime, 0.018);
    if ($('pitch')) $('pitch').value = pitchToSlider(S.hz);
    if ($('pitchNum') && root.activeElement !== $('pitchNum')) $('pitchNum').value = Math.round(S.hz);
    const p = P.place(S.hz);
    txt('distance', fmt(p * P.L, 2) + ' mm');
    txt('turn', fmt(P.angle(p), 1) + '°');
    txt('chara', fmt(S.hz) + ' Hz');
    if ($('tuning')) drawTuning();
    if ($('transfer')) drawTransfer();
    if (S.id === 'section') txt('recut', 'Cut at ' + hzfmt(S.hz));
    if (S.id === 'population' && S.m) {
      const i = Math.min(3499, Math.floor(p * 3500));
      if (S.m.current.index !== i) {
        S.m.select(i);
        if ([1, 2, 3].includes(S.view)) fit();
      }
      txt('cellID', S.m.current.id);
      txt('partner', 'G' + String(i * 9 + 1).padStart(5, '0') + ' – G' + String(i * 9 + 9).padStart(5, '0'));
    }
    if (S.id === 'histology') updateStudies();
    S.dirty = true;
  }
  function pitchPanel(controls = true, graph = true) {
    return (
      '<div class="unit"><div class="readout"><label for="pitch" class="eyebrow">Tone frequency</label><div><input id="pitchNum" aria-label="Frequency in hertz" type="number" min="20" max="20676" step="1" value="' +
      Math.round(S.hz) +
      '" style="width:100px;text-align:right;font-size:22px;padding:3px 5px;letter-spacing:-.03em"><span class="unitlabel">Hz</span></div></div>' +
      '<input type="range" aria-label="Pitch" min="0" max="1004.82" step="0.05" id="pitch" value="' +
      pitchToSlider(S.hz) +
      '">' +
      '<div class="spread tiny"><span>20 Hz</span><span>20 kHz</span></div>' +
      (controls
        ? '<div class="buttonline">' +
          btn('listen', 'Listen', 'main', 'audio') +
          btn('sweep', S.sweep ? 'Stop' : 'Sweep', 'primary main', 'wave') +
          '</div>'
        : '') +
      (graph
        ? '<canvas class="mini" id="tuning" aria-label="Relative response by place on the basilar membrane"></canvas>'
        : '') +
      (graph
        ? stats(
            [fmt(P.place(S.hz) * P.L, 2) + ' mm', 'From base', 'distance'],
            [fmt(P.angle(P.place(S.hz)), 1) + '°', 'Angle', 'turn'],
          )
        : '') +
      '</div>'
    );
  }
  function sweepLabel() {
    fill('sweep', svg('wave') + (S.sweep ? 'Stop' : 'Sweep'));
  }
  function bindPitch() {
    on('pitch', 'input', (e) => setHz(sliderToPitch(+e.target.value)));
    on('pitchNum', 'change', (e) => {
      setHz(+e.target.value);
      e.target.value = Math.round(S.hz);
    });
    on('pitchNum', 'keydown', (e) => {
      if (e.key === 'Enter') e.target.blur();
    });
    click('listen', () =>
      beginTone(S.sweep ? Math.max(0.15, 10.5 - (performance.now() - S.sweep) / 1000) : 2.5),
    );
    click('sweep', () => {
      if (S.sweep) {
        S.sweep = null;
        endTone();
        sweepLabel();
        return;
      }
      setHz(4000);
      S.sweep = performance.now();
      S.run = true;
      S.active = true;
      tools();
      sweepLabel();
      if (osc) {
        endTone();
        beginTone(10.5);
      }
    });
    function tune(e) {
      let b = $('tuning').getBoundingClientRect();
      setHz(P.freq(P.clamp((e.clientX - b.left - 8) / (b.width - 16))));
    }
    on('tuning', 'pointerdown', (e) => {
      $('tuning').setPointerCapture(e.pointerId);
      tune(e);
    });
    on('tuning', 'pointermove', (e) => {
      if (e.buttons) tune(e);
    });
    if (osc) fill('listen', svg('pause') + 'Mute');
  }
  function drawTuning() {
    const c = $('tuning');
    if (!c) return;
    c.style.touchAction = 'none';
    c.style.cursor = 'crosshair';
    let w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      x = (p) => 8 + p * (w - 16),
      y = (v) => h - 25 - v * (h - 39),
      p = P.place(S.hz);
    g.font = '11px monospace';
    g.fillStyle = '#4a6865';
    g.fillText('BASE', 3, h - 5);
    g.textAlign = 'right';
    g.fillText('APEX', w - 3, h - 5);
    g.lineWidth = 1;
    g.strokeStyle = '#b7c2b9';
    g.beginPath();
    g.moveTo(8, y(0));
    g.lineTo(w - 8, y(0));
    g.stroke();
    for (let mm = 0; mm <= 35; mm += 5) {
      g.beginPath();
      g.moveTo(x(mm / P.L), y(0) - 4);
      g.lineTo(x(mm / P.L), y(0) + 4);
      g.stroke();
    }
    let grad = g.createLinearGradient(0, 8, 0, h - 25);
    grad.addColorStop(0, '#469b87aa');
    grad.addColorStop(1, '#469b8709');
    g.beginPath();
    g.moveTo(x(0), y(0));
    for (let i = 0; i <= 400; i++) {
      let v = i / 400;
      g.lineTo(x(v), y(P.gain(S.hz, P.freq(v), S.bw) * S.level));
    }
    g.lineTo(x(1), y(0));
    g.strokeStyle = '#12665c';
    g.lineWidth = 1.8;
    g.stroke();
    g.fillStyle = grad;
    g.fill();
    g.beginPath();
    g.moveTo(x(p), y(0) + 3);
    g.lineTo(x(p), y(S.level) - 9);
    g.lineWidth = 1.3;
    g.strokeStyle = '#b44f2d';
    g.stroke();
    g.beginPath();
    g.arc(x(p), y(S.level), 3.8, 0, 2 * Math.PI);
    g.fillStyle = '#a6452c';
    g.fill();
    g.textAlign = 'center';
    g.fillStyle = '#53655f';
    g.fillText('35.04 mm', w / 2, h - 5);
    g.textAlign = p > 0.53 ? 'left' : 'right';
    g.fillText('Relative response', p > 0.53 ? 6 : w - 6, 17);
  }
  function controls() {
    return details(
      'Motion & filter width',
      range('drive', 'Relative drive', 0, 1, 0.01, S.level, fmt(100 * S.level) + '%') +
        range('clock', 'Display cycles per second', 0.1, 2, 0.02, S.slow, fmt(S.slow, 2)) +
        (S.id === 'spiral' || S.id === 'population'
          ? range('bw', 'Filter width', 0.5, 3, 0.05, S.bw, fmt(S.bw, 2) + '×') +
            note(
              'The analytic filter bank illustrates frequency selectivity. Motion is slowed and enlarged. The width setting has no diagnostic meaning.',
            )
          : note('The display clock is independent of the tone frequency. Motion is enlarged.')),
    );
  }
  function drawTransfer() {
    const c = $('transfer');
    if (!c || !S.m) return;
    const w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      f = S.m.transfer(S.hz),
      rows = S.m.transfer.rows;
    txt('mVel', f ? fmt(f.velocity, 1) : '—');
    txt('mDisp', f ? fmt(f.disp, 2) : '—');
    txt(
      'xferSource',
      f
        ? (f.exact ? 'Tabulated mean.' : 'Interpolated mean.') +
            ' Shading shows the 95% population tolerance interval for velocity.'
        : 'Choose 125–6,000 Hz to see a reference value.',
    );
    let X = (f) => (Math.log(f / 125) / Math.log(48)) * (w - 16) + 8,
      Y = (v) => h - 24 - ((Math.log10(v) - 0.18) / 2.67) * (h - 35);
    g.beginPath();
    for (let row of rows) g.lineTo(X(row.hz), Y(row.lo));
    for (let row of [...rows].reverse()) g.lineTo(X(row.hz), Y(row.hi));
    g.closePath();
    g.fillStyle = '#4b947f32';
    g.fill();
    g.strokeStyle = '#17695d';
    g.lineWidth = 1.5;
    g.beginPath();
    for (let row of rows) g.lineTo(X(row.hz), Y(row.velocity));
    g.stroke();
    for (let row of rows) {
      g.fillStyle = '#156357';
      g.beginPath();
      g.arc(X(row.hz), Y(row.velocity), 2.8, 0, 2 * Math.PI);
      g.fill();
    }
    if (f) {
      g.fillStyle = '#ad4d2b';
      g.beginPath();
      g.arc(X(S.hz), Y(f.velocity), 5, 0, 2 * Math.PI);
      g.fill();
    }
    g.font = '11px monospace';
    g.fillStyle = '#4c6663';
    g.fillText('125 Hz', 2, h - 4);
    g.textAlign = 'right';
    g.fillText('6 kHz', w - 3, h - 4);
  }
  function specimenControls() {
    let m = S.m,
      k = S.id;
    if (S.bank) return soundPanel(true);
    if (k === 'spiral') {
      const mode =
        seg(
          'waveMode',
          [
            ['map', 'Pitch map'],
            ['wave', 'Passive wave'],
          ],
          Wv.show ? 'wave' : 'map',
        ) + '<div style="height:14px"></div>';
      if (Wv.show) return mode + waveUI();
      return (
        mode +
        pitchPanel() +
        btn('toSection', 'Inspect this location in section', 'primary guidebtn', 'arrow') +
        note(
          'The marker follows a 35.04 mm model fitted to human measurements. Select the spiral or drag across the plot to change place.',
        ) +
        btn('audioField', 'Watch a chord on the spiral', 'guidebtn', 'wave') +
        btn('toArray', 'Inspect the curved array', 'guidebtn tall', 'arrow') +
        controls()
      );
    }
    if (k === 'scan') {
      let data = D.scan[S.scan.source],
        st = data.stats,
        sl = S.view >= 2;
      return (
        '<div class="eyebrow">Wimmer et al. · F07 · CC BY 4.0</div><div class="tall">' +
        seg(
          'ctSource',
          [
            ['micro', 'Micro-CT'],
            ['clinical', 'Clinical CT'],
          ],
          S.scan.source,
        ) +
        '</div>' +
        stats(
          [fmt(st.labelVolume, 2) + ' mm³', 'Labyrinth'],
          [fmt(data.spacing[0] * 1000, 1) + ' µm', 'Pixel pitch'],
        ) +
        '<p class="tiny">Native grid &nbsp;' +
        data.shape.join(' × ') +
        '<br>Voxel spacing &nbsp;' +
        data.spacing.map((x) => fmt(1000 * x, 1)).join(' × ') +
        ' µm</p>' +
        hr +
        '<h3>Registered slices</h3><div class="tall">' +
        seg(
          'slice',
          [
            ['off', 'Surface'],
            ['radial', 'Radial'],
            ['axial', 'Axial'],
            ['coronal', 'Coronal'],
          ],
          m.scanState.plane,
        ) +
        '</div>' +
        (sl
          ? range('offset', 'Plane offset', -5, 5, 0.01, S.scan.offset, fmt(S.scan.offset, 2) + ' mm') +
            check('mask', 'Tint the segmentation', S.scan.labels) +
            check('cut', 'Clip the near wall', S.scan.cut) +
            note(
              'Select the slice to sample a voxel. Registered grids are interpolated in a common coordinate frame. Display intensity is windowed.',
            )
          : note(
              'Choose a plane to open the scan. The gold and teal surfaces come from one segmented labyrinth. The color boundary is a display division.',
            )) +
        hr +
        '<h3>Same ear, two resolutions</h3>' +
        note(
          'The two full labyrinth masks overlap with a Dice score of ' +
            fmt(D.scan.agreement.dice, 3) +
            '. This score concerns the entire labyrinth, including the vestibular system.',
        ) +
        btn('toStudy', 'Compare the 23 ears', 'textbtn tall', 'arrow')
      );
    }
    if (k === 'ossicles')
      return (
        pitchPanel(true, false) +
        hr +
        '<h3>Stapes motion per pascal</h3><canvas class="mini" id="transfer"></canvas>' +
        stats(['—', 'µm/s per Pa', 'mVel'], ['—', 'nm per Pa', 'mDisp']) +
        note(
          '<span id="xferSource"></span> Koch et al. measured human temporal bones. The animated bones use enlarged, illustrative excursions.',
        ) +
        controls()
      );
    if (k === 'section') {
      let q = m.metrics,
        p = S.position;
      return (
        pitchPanel(false, false) +
        btn('recut', 'Cut at ' + hzfmt(S.hz), 'primary guidebtn') +
        '<div class="tall">' +
        seg(
          'sectionSites',
          [
            ['8000', '8 kHz'],
            ['2000', '2 kHz'],
            ['500', '500 Hz'],
            ['125', '125 Hz'],
          ],
          '',
        ) +
        '</div>' +
        hr +
        '<div class="eyebrow">Current section</div>' +
        stats([fmt(p * P.L, 2) + ' mm', 'From base'], [fmt(p * 100, 1) + '%', 'Distance']) +
        '<table><tbody><tr><td>Basilar width</td><td>' +
        fmt(q.bmWidth) +
        ' µm</td></tr><tr><td>Tympanic scala</td><td>' +
        fmt(q.stArea, 3) +
        ' mm²</td></tr><tr><td>Vestibular scala + duct</td><td>' +
        fmt(q.svmArea, 3) +
        ' mm²</td></tr><tr><td>Duct alone, modeled</td><td>' +
        fmt(q.smArea, 3) +
        ' mm²</td></tr></tbody></table>' +
        note(
          'Shape follows interpolated means. ' +
            (p < 0.4072 || p > 0.8818
              ? 'This site is outside the four measured angular stations. The edge profiles are assumed. '
              : '') +
            'The sound drives the current section according to its tuning.',
        ) +
        controls()
      );
    }
    if (k === 'corti') {
      return (
        stats(['180 µm', 'Segment'], ['268', 'Cell IDs'], ['6,156', 'Stereocilia']) +
        '<div class="buttonline">' +
        btn('rows', 'Hair bundles', 'main') +
        btn('endings', 'Nerve endings', 'primary main') +
        '</div>' +
        note(
          'Reference segment from the 0.5–1 kHz region. Its 18 inner hair cells each have eight illustrative afferent endings. The full spiral uses a separate nine-fiber example.',
        ) +
        controls() +
        btn('cellCSV', 'Save the cell table', 'textbtn tall', 'down')
      );
    }
    if (k === 'population') {
      return (
        pitchPanel(false, false) +
        stats([m.current.id, 'Inner cell', 'cellID'], ['', 'Partners', 'partner']) +
        '<div class="buttonline">' +
        btn('nine', 'Nine fibers', 'primary main') +
        btn('near', 'Hair rows', 'main') +
        '</div>' +
        note(
          '3,500 inner and 12,000 outer hair cells surround 31,500 ganglion cell bodies. Each inner hair cell has nine assigned afferents. The overview draws one path every five groups. Pulses show direction only.',
        ) +
        btn('toFibers', 'Test these nine fibers', 'guidebtn', 'arrow') +
        btn('allCells', 'Save 47,000 cell centers', 'textbtn tall', 'down') +
        controls()
      );
    }
    if (k === 'bundle' || k === 'ribbon') {
      let a = k === 'bundle',
        mol = molecular();
      return (
        (mol
          ? '<h2>' +
            (a ? 'Mouse tip-link bond' : 'Human CaV1.3') +
            '</h2>' +
            stats([a ? '4AXW' : '7UHG', 'PDB entry'], [a ? '2.23 Å' : '3.00 Å', 'Resolution']) +
            note(
              a
                ? 'Two terminal fragments of cadherin 23 and protocadherin 15 meet here. Each backbone passes through deposited alpha-carbon positions.'
                : 'This engineered human channel complex shows resolved alpha-carbon positions. The scaffold and accessory subunits are colored separately.',
            ) +
            note(
              'The molecular structure is in its own coordinate frame. It has no measured placement inside the cell model.',
            ) +
            btn('backCell', 'Return to the cell', 'textbtn tall', 'back')
          : (a
              ? stats(['57', 'Stereocilia'], ['38', 'Links'], ['3', 'Rows'])
              : stats(['70', 'Tethered'], ['12', 'Near face'], ['20 nm', 'Cleft'])) +
            (a && S.view === 2
              ? '<div class="tall">' +
                check('isolateLink', 'Isolate the last column', S.pair !== false) +
                '</div>' +
                note('The tip-link view follows one pair. Clear this box to see the neighboring columns.')
              : '') +
            btn(
              'toMol',
              a ? 'See the mouse tip-link bond' : 'See the human calcium channel',
              'primary guidebtn',
              'arrow',
            ) +
            '<div class="tall"><h3>Stop at a phase</h3></div>' +
            range(
              'phase',
              'Cycle',
              0,
              359,
              1,
              (S.t * S.slow * 360) % 360,
              fmt((S.t * S.slow * 360) % 360) + '°',
            ) +
            btn('phaseKey', a ? 'Show deflection' : 'Catch a release', 'textbtn') +
            note(
              a
                ? 'The three rows follow a mammalian reference geometry. Link extensions and ion motion are schematic.'
                : 'The scaffold follows mouse reference dimensions. Vesicles, channels and transmitter motion are illustrative.',
            ) +
            controls()) +
        hr +
        '<h3>Human electron microscopy</h3>' +
        note(
          a
            ? 'Compare the model with an actual scanning electron micrograph of stereocilia.'
            : 'Inspect the human hair cell, its ribbon and nerve endings in a transmission electron micrograph.',
        ) +
        btn('photo', 'Open the micrograph', 'guidebtn tall', 'eye')
      );
    }
    if (k === 'electrodes') return arraySelector() + (m.pulse ? pulsePanel() : arrayPanel());
    if (k === 'fibers') return fibersPanel();
    if (k === 'stimulus')
      return (
        implantPanel() +
        '<div class="tall">' +
        btn('toFibers', 'Compare nine curved paths', 'guidebtn', 'arrow') +
        btn('toArray', 'Inspect the curved array', 'guidebtn tall', 'arrow') +
        '</div>'
      );
    return chartPanel();
  }
  function bindSpecimen() {
    const k = S.id,
      m = S.m;
    if ($('pitch')) bindPitch();
    if (S.bank) bindSound();
    else if (k === 'spiral') bindWaves();
    click('audioField', () => {
      AC.preset = 'chord';
      AC.channel = nearestChannel(440);
      S.hz = A.cf[AC.channel];
      AC.t = 0.45;
      AC.preview = true;
      enter('spiral', 0, -1, true);
    });
    click('toSection', () => {
      S.position = P.place(S.hz);
      enter('section');
    });
    click('recut', () => {
      S.position = P.place(S.hz);
      enter('section', S.view, S.tour);
    });
    bindSeg('sectionSites', (s) => {
      setHz(+s);
      S.position = P.place(S.hz);
      enter('section', S.view, S.tour);
    });
    click('toStudy', () => {
      study = 'labyrinth';
      enter('histology');
    });
    if (k === 'scan') {
      bindSeg('ctSource', (s) => {
        S.scan.source = s;
        m.setScan({ source: s });
        panel();
        S.dirty = true;
      });
      bindSeg('slice', (s) => preset(['off', 'off', 'radial', 'axial', 'coronal'].indexOf(s)));
      on('offset', 'input', (e) => {
        S.scan.offset = +e.target.value;
        txt('offsetVal', fmt(S.scan.offset, 2) + ' mm');
        m.setScan({ offset: S.scan.offset });
        S.dirty = true;
      });
      on('mask', 'change', (e) => {
        S.scan.labels = e.target.checked;
        m.setScan({ labels: S.scan.labels });
        S.dirty = true;
      });
      on('cut', 'change', (e) => {
        S.scan.cut = e.target.checked;
        m.setScan({ cut: S.scan.cut });
        S.dirty = true;
      });
    }
    if (k === 'population') setHz(S.hz, true);
    if (k === 'ossicles') drawTransfer();
    click('rows', () => preset(3));
    click('endings', () => preset(4));
    click('nine', () => preset(1));
    click('near', () => preset(2));
    click('cellCSV', () => save('Corti-cells.csv', D.cortiCSV));
    click('allCells', () => {
      const rows = [['id', 'class', 'row', 'input_ihc', 'place_mm', 'cf_Hz', 'x_mm', 'y_mm', 'z_mm']];
      for (let r of m.records)
        rows.push([
          r.id,
          r.kind,
          r.row || '',
          r.parent,
          (r.p * P.L).toFixed(6),
          P.freq(r.p).toFixed(2),
          ...r.xyz.map((x) => x.toFixed(7)),
        ]);
      save('Cochlea-population.csv', csv(rows));
    });
    click('photo', () => micrograph(k === 'bundle' ? 0 : 1));
    on('isolateLink', 'change', (e) => {
      S.pair = e.target.checked;
      S.dirty = true;
    });
    click('toMol', () => preset(m.views.length - 1));
    click('backCell', () => preset(0));
    function hold(p) {
      S.run = false;
      S.t = p / 360 / S.slow;
      txt('phaseVal', fmt(p) + '°');
      $('phase').value = p;
      tools();
      S.dirty = true;
    }
    click('phaseKey', () => {
      if (S.id === 'ribbon' && S.view !== 1) preset(1);
      hold(S.id === 'bundle' ? 90 : 142);
    });
    on('phase', 'input', (e) => hold(+e.target.value));
    on('drive', 'input', (e) => {
      S.level = +e.target.value;
      txt('driveVal', fmt(S.level * 100) + '%');
      if (volume && osc) volume.gain.setTargetAtTime(S.level * 0.047, ac.currentTime, 0.02);
      drawTuning();
      S.dirty = true;
    });
    on('bw', 'input', (e) => {
      S.bw = +e.target.value;
      txt('bwVal', fmt(S.bw, 2) + '×');
      drawTuning();
      S.dirty = true;
    });
    on('clock', 'input', (e) => {
      let v = +e.target.value;
      S.t *= S.slow / v;
      S.slow = v;
      txt('clockVal', fmt(S.slow, 2));
      S.dirty = true;
    });
    click('toArray', () => enter('electrodes'));
    if (k === 'electrodes') {
      bindSeg('arrayMode', switchArrayMode);
      if (m.pulse) bindPulse();
      else bindArray();
    }
    if (k === 'stimulus') bindImplant();
    click('toFibers', () => enter('fibers'));
    if (k === 'fibers') bindFibers();
    if (isMap(k)) bindCharts();
  }
  let live;
  function enterLive() {
    if (S.focus) focus();
    if (S.id === 'sound' || S.bank) soundStop();
    endTone();
    S.sweep = null;
    S.tour = -1;
    S.loader++;
    linked.enable(false);
    configureNavigation(true);
    lab.classList.add('live');
    $('startTour').hidden = false;
    $('quitTour').hidden = true;
    $('chapters').value = 'live';
    const tab = $('nav').querySelector('[data-id="live"]');
    tab.setAttribute('aria-current', 'page');
    reveal(tab);
    live ??= mountLive($('organLive'), {
      save, toast, loadModel, dispose,
      openStudy: (id,view=0)=>{
        configureNavigation(true);
        enter(id,view);
        lab.scrollIntoView({block:'start'});
        if(lab.classList.contains('expanded'))lab.scrollTop=0;
      },
      openFiber: () => {
        enter('population', 1);
        lab.scrollIntoView({block: 'start'});
      },
    });
    live.show(true);
    if(!location.hash||location.hash.startsWith('#live'))lab.scrollTop=0;
  }
  function openChapter(id) {
    if (id === 'live') {enterLive();lab.scrollTop=0;lab.scrollIntoView({block:'start'});return;}
    if (id === 'section') S.position = P.place(S.hz);
    enter(id);
  }
  function updateSteps(pulse = S.m?.pulse) {
    if (linked.active) {
      const touring = S.tour >= 0;
      const i = touring ? S.tour : linkedViews.findIndex((r) => r[0] === S.id);
      const n = touring ? guided.length : linkedViews.length;
      $('startTour').hidden = touring;
      $('quitTour').hidden = !touring;
      txt('progress', (touring ? 'Sound tour' : 'Trial') + ' · ' + (i + 1) + ' / ' + n);
      const prev = $('priorPlate'),
        next = $('nextPlate');
      prev.disabled = i === 0;
      prev.title =
        i === 0 ? 'Previous step' : 'Back to ' + (touring ? guided[i - 1][2] : linkedViews[i - 1][1]);
      prev.setAttribute('aria-label', prev.title);
      const dest = linkedViews[(i + 1) % n];
      const last = i === n - 1;
      next.title = touring
        ? last
          ? 'Finish tour'
          : 'Next · ' + (i === n - 2 ? 'Compare spikes' : guided[i + 1][2])
        : last
          ? 'Back to array'
          : 'Next · ' + dest[1];
      next.setAttribute('aria-label', next.title);
      if (touring) next.textContent = last ? 'Finish tour' : 'Next →';
      else fill('nextPlate', last ? 'Back to array' : '<span>Next · </span>' + dest[1] + ' →');
      const jump = (where) => {
        if ($('journey').hasAttribute('aria-busy')) return;
        if (touring) goTour(where);
        else enter(linkedViews[where % n][0]);
      };
      prev.onclick = () => jump(i - 1);
      next.onclick = () => jump(i + 1);
      return;
    }
    const touring = S.tour >= 0;
    $('startTour').hidden = touring;
    $('quitTour').hidden = !touring;
    const id = pulse ? 'pulse' : S.id;
    const [name, group] = pathsThroughLab.find(([, ids]) => ids.includes(id));
    const index = steps.indexOf(id);
    const current = touring ? S.tour : group.indexOf(id);
    const total = touring ? guided.length : group.length;
    const previous = $('priorPlate'),
      next = $('nextPlate');
    const last = touring ? S.tour === total - 1 : index === steps.length - 1;
    const to = steps[(index + 1) % steps.length];
    const from = steps[index - 1];
    const caption = (touring ? 'Sound tour' : name) + ' · ' + (current + 1) + ' / ' + total;
    if ($('progress').textContent !== caption) txt('progress', caption);
    previous.disabled = touring ? !S.tour : !index;
    previous.setAttribute(
      'aria-label',
      previous.disabled ? 'Previous step' : 'Back to ' + (touring ? guided[S.tour - 1][2] : stepName(from)),
    );
    previous.title = previous.getAttribute('aria-label');
    const target = touring ? guided[S.tour + 1]?.[2] : stepName(to);
    if (last) next.textContent = touring ? 'Finish tour' : 'Back to array';
    else if (touring) next.textContent = 'Next →';
    else fill('nextPlate', '<span>Next · </span>' + esc(target) + ' →');
    next.title = last ? next.textContent : 'Next · ' + target;
    next.setAttribute('aria-label', next.title);
    previous.onclick = () => {
      if (!$('journey').hasAttribute('aria-busy')) touring ? goTour(S.tour - 1) : advance(from);
    };
    next.onclick = () => {
      if (!$('journey').hasAttribute('aria-busy')) touring ? goTour(S.tour + 1) : advance(to);
    };
  }
  function advance(id) {
    if (S.id === 'electrodes' && (id === 'pulse' || id === 'electrodes')) {
      switchArrayMode(id === 'pulse' ? 'pulse' : 'position');
    } else {
      openChapter(id);
    }
  }
  function goTour(i) {
    if (i < 0 || i >= guided.length) {
      S.tour = -1;
      if ($('busy').hidden) panel();
      else updateSteps();
      $('panel').scrollTop = 0;
      return;
    }
    if (linked.active) {
      const [name, preset] = guided[i];
      enter(name === 'sound' ? 'compare' : name, preset, i);
      return;
    }
    if (!i) {
      S.hz = 1000;
      S.level = 0.76;
      S.run = true;
    }
    let [a, b] = guided[i];
    if (a === 'section') S.position = P.place(S.hz);
    enter(a, b, i);
  }
  function panel() {
    if (linked.active) {
      updateSteps();
      linked.show(S.id);
      fill(
        'paper',
        layerMarkup() +
          '<div class="spread">' +
          btn('refBtn', 'Methods & evidence', 'textbtn') +
          (S.m && !S.fallback ? btn('snap', 'Save view', 'textbtn', 'camera') : '') +
          '</div>',
      );
      click('refBtn', () => reference('trial'));
      click('snap', saveFrame);
      bindLayers();
      return;
    }
    let r = plates[S.plate],
      k = S.id,
      m = S.m;
    if (m?.pulse)
      r = [
        'electrodes',
        'Array',
        'Fixed middle route',
        'Which fiber responds most?',
        'Gold marks the largest voltage rise at 40 µs. Mint marks the nearest cell body. Compare the two on this fixed 22 mm array. These passive fibers cannot fire spikes.',
      ];
    if (k === 'spiral' && Wv.show)
      r = [
        'spiral',
        'Spiral',
        'Passive model',
        'A traveling wave',
        'A moving base drives two fluid chambers. Change the local damping to see how the response builds along the partition.',
      ];
    if (S.bank)
      r = [
        'spiral',
        'Spiral',
        'Complex sounds',
        'The sound on the spiral',
        'The posts show all 128 filters at once. Taller posts mark stronger responses. Select a post or the spectrum to inspect its frequency.',
      ];
    S.kind = k;
    updateSteps();
    const guide = guided[S.tour];
    const intro = guide
      ? '<div id="tour">' + headline(r[3], guide[2], guide[3]) + '</div>'
      : headline('', r[3], r[4]);
    fill(
      'paper',
      intro +
        specimenControls() +
        layerMarkup() +
        '<div class="spread tall">' +
        btn('refBtn', 'Methods & evidence', 'textbtn') +
        (m && !S.fallback ? btn('snap', 'Save view', 'textbtn', 'camera') : '') +
        '</div>' +
        (m
          ? note(
              'Drag to orbit. Pinch or click the model and scroll to zoom. Use two fingers or Shift-drag to pan. Select a label for details.',
            )
          : ''),
    );
    click('snap', saveFrame);
    click('refBtn', () => reference());
    bindSpecimen();
    bindLayers();
    S.dirty = true;
  }

  /* The fields and cable responses are computed fresh for each configuration. */
  const pct = (f, n = 1) => (f == null || !isFinite(f) ? '—' : fmt(100 * f, n) + '%');
  const voltage = (v) => fmt(v, 3) + ' mV';
  const modeNames = { mono: 'Remote', partial: 'Half local', tripolar: 'Local' };
  function implantPanel() {
    const r = S.m.result,
      p = S.ip;
    return (
      '<div class="eyebrow">Return current</div><div class="tall">' +
      seg('return', Object.entries(modeNames), p.mode) +
      '</div>' +
      '<div id="evokedStats"></div><canvas id="trace" aria-label="Center and neighboring cable voltages over time" class="mini" style="height:123px;touch-action:none;cursor:crosshair"></canvas>' +
      '<div class="spread tiny"><span class="warm">● Center</span><span class="accent">● 100 µm away</span><span>ΔV<sub>m</sub> · mV</span></div>' +
      range('us', 'Time', 0, r.duration, 1, r.peakTime, fmt(r.peakTime) + ' µs') +
      '<div class="buttonline">' +
      btn('peak', 'At peak', 'main') +
      btn('profile', '3D response', 'primary main') +
      '</div>' +
      note(
        'Gold on a cable indicates depolarization. A blue cable is hyperpolarized. The red and blue field surface shows extracellular voltage. Heights and colors are normalized to each run.',
      ) +
      hr +
      range('gap', 'Contact to cable gap', 0.3, 1.8, 0.05, p.gap, fmt(p.gap, 2) + ' mm') +
      range('amp', 'Pulse amplitude', 0, 300, 5, p.amp, p.amp + ' µA') +
      range('width', 'Phase duration', 20, 100, 1, p.width, p.width + ' µs') +
      select(
        'medium',
        [
          ['uniform', 'Uniform fluid'],
          ['layered', 'Fluid and lower conductivity layer'],
        ],
        p.medium,
        'Medium',
      ) +
      note(
        'Charge-balanced pulse with an 8 µs interphase gap. These are research parameters for a passive model. They do not specify safe or effective stimulation.',
      ) +
      '<div class="tall">' +
      btn('compare', 'Compare all three returns', 'guidebtn') +
      '</div>' +
      '<div id="modesTable"></div>' +
      details(
        'Can we cancel two neighbors?',
        note(
          'A separate calculation varies the weights of three contacts at a fixed total current budget. How much central response survives if both neighboring midpoints are forced to zero at the end of phase one?',
        ) +
          range('spacing', 'Symmetric neighbor offset', 10, 400, 5, S.offsetUm, S.offsetUm + ' µm') +
          '<div id="controlResults"></div>' +
          note(
            'This calculation uses the gap, medium and duration above. It optimizes its own contact weights, independent of the amplitude and return preset. A zero at one point and time can hide substantial response elsewhere.',
          ),
      ) +
      btn('evokedCSV', 'Save cable traces', 'textbtn tall', 'down') +
      note(
        'Straight test cables in an unwrapped geometry. A voltage change does not establish a spike or an independently addressable neuron.',
      )
    );
  }
  function drawTrace() {
    if (!$('trace') || S.id !== 'stimulus' || !S.m) return;
    const r = S.m.result,
      c = $('trace'),
      g = sizeCanvas(c, c.clientWidth, c.clientHeight),
      w = c.clientWidth,
      h = c.clientHeight;
    const a = r.fibers[r.target].trace,
      b = r.fibers[r.target + 1].trace,
      hi = Math.max(0.0001, ...a, ...b),
      lo = Math.min(-0.0001, ...a, ...b);
    const X = (t) => 8 + ((w - 16) * t) / r.duration,
      Y = (v) => h - 22 - ((h - 32) * (v - lo)) / (hi - lo);
    g.font = '10px monospace';
    let t0 = r.params.width;
    for (let [t, k] of [
      [0, '#9b5c3430'],
      [t0 + 8, '#277d7025'],
    ]) {
      g.fillStyle = k;
      g.fillRect(X(t), 4, X(t + t0) - X(t), h - 20);
    }
    g.strokeStyle = '#80928b';
    g.beginPath();
    g.moveTo(7, Y(0));
    g.lineTo(w - 7, Y(0));
    g.stroke();
    for (let [row, c, i] of [
      [a, '#ab512f', 0],
      [b, '#12665c', 1],
    ]) {
      g.beginPath();
      row.forEach((v, j) => g.lineTo(X(j), Y(v)));
      g.setLineDash(i ? [5, 4] : []);
      g.lineWidth = i ? 2 : 2.5;
      g.strokeStyle = c;
      g.stroke();
    }
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(X(S.m.us), 4);
    g.lineTo(X(S.m.us), h - 17);
    g.strokeStyle = '#1b3334';
    g.lineWidth = 1.1;
    g.stroke();
    g.fillStyle = '#526962';
    g.fillText('0', 6, h - 3);
    g.textAlign = 'right';
    g.fillText(r.duration + ' µs', w - 7, h - 3);
    g.fillText(voltage(a[Math.round(S.m.us)]), w - 8, 15);
  }
  function drawControl() {
    if (!$('controlResults')) return;
    const r = implant.control(S.ip, S.offsetUm);
    fill(
      'controlResults',
      stats([pct(r.retained, 3), 'Target left'], [pct(r.depth5, 1), '5 µm leak']) +
        note(
          'The first number compares the remaining target voltage with the best unconstrained target. Moving one neighbor 5 µm closer produces leakage equal to ' +
            pct(r.depth5) +
            ' of this reduced target.',
        ) +
        '<table><thead><tr><th>New optimum</th><th>Neighbor / target</th></tr></thead><tbody><tr><td>±5 µm position grid</td><td>' +
        pct(r.bestBox5) +
        '</td></tr><tr><td>Time and cable samples</td><td>' +
        pct(r.bestTraceAndSpace) +
        '</td></tr></tbody></table>' +
        note(
          'The table gives the smallest possible worst-case absolute ratio when the weights are reoptimized for each test. See the methods for the exact constraints.',
        ),
    );
  }
  function drawEvoked() {
    let r = S.m.result;
    fill(
      'evokedStats',
      stats(
        [voltage(r.center), 'Peak ΔVm'],
        [pct(1 / r.ratio), 'Neighbor'],
        [r.fwhm == null ? '—' : fmt(r.fwhm, 2) + ' mm', 'Half width'],
      ),
    );
    $('us').max = r.duration;
    txt('usVal', fmt(S.m.us, 1) + ' µs');
    $('us').value = S.m.us;
    drawTrace();
    drawControl();
  }
  function bindImplant() {
    let debounce;
    function rebuild() {
      clearTimeout(debounce);
      const r = factories.stimulus(S.ip),
        old = S.m;
      for (const l of r.layers) l.active = old.layers.find((x) => x.id === l.id)?.active ?? l.on !== false;
      dispose(old);
      S.m = r;
      world.add(r.root);
      S.t = 0;
      S.us = r.result.peakTime;
      S.run = false;
      tools();
      layers();
      if ($('modesTable')) fill('modesTable', '');
      drawEvoked();
      S.dirty = true;
    }
    bindSeg('return', (v) => {
      S.ip.mode = v;
      rebuild();
    });
    on('medium', 'change', (e) => {
      S.ip.medium = e.target.value;
      rebuild();
    });
    for (const [k, unit, n] of [
      ['gap', 'mm', 2],
      ['amp', 'µA', 0],
      ['width', 'µs', 0],
    ])
      on(k, 'input', (e) => {
        S.ip[k] = +e.target.value;
        txt(k + 'Val', fmt(S.ip[k], n) + ' ' + unit);
        clearTimeout(debounce);
        const panelID = S.loader;
        debounce = setTimeout(() => {
          if (panelID === S.loader && S.id === 'stimulus' && $('evokedStats')) rebuild();
        }, 80);
      });
    function scrub(v) {
      S.run = false;
      S.us = P.clamp(v, 0, S.m.result.duration);
      tools();
      S.dirty = true;
    }
    on('us', 'input', (e) => scrub(+e.target.value));
    click('peak', () => scrub(S.m.result.peakTime));
    click('profile', () => {
      preset(2);
      scrub(S.m.result.peakTime);
    });
    on('trace', 'pointerdown', (e) => {
      let b = $('trace').getBoundingClientRect();
      scrub((S.m.result.duration * (e.clientX - b.left - 8)) / (b.width - 16));
    });
    on('spacing', 'input', (e) => {
      S.offsetUm = +e.target.value;
      txt('spacingVal', S.offsetUm + ' µm');
      drawControl();
    });
    click('compare', () => {
      let a = Object.entries(modeNames).map(([mode, n]) => {
        const q = implant({ ...S.ip, mode });
        return (
          '<tr class="' +
          (mode === S.ip.mode ? 'emph' : '') +
          '"><td>' +
          n +
          '</td><td>' +
          fmt(q.center, 3) +
          '</td><td>' +
          pct(1 / q.ratio) +
          '</td><td>' +
          fmt(q.fwhm, 3) +
          '</td></tr>'
        );
      });
      fill(
        'modesTable',
        '<table><thead><tr><th>Return</th><th>Peak mV</th><th>Neighbor</th><th>Width mm</th></tr></thead><tbody>' +
          a.join('') +
          '</tbody></table>',
      );
    });
    click('evokedCSV', () => {
      let r = S.m.result;
      save(
        'Cochlea-' + r.params.mode + '-traces.csv',
        csv([
          ['time_us', 'current_uA', ...r.fibers.map((q) => 'Vm_change_mV_x_' + q.x.toFixed(1) + 'mm')],
          ...r.time.map((t, i) => [t, r.current[i], ...r.fibers.map((q) => q.trace[i])]),
        ]),
      );
    });
    drawEvoked();
  }

  /* Nine paths share a receptor. Electrical end conditions are switchable. */
  const F = { gap: 0.45, mode: 'mono', boundary: 'sealed', shift: 0 };
  function fibersPanel() {
    const m = S.m,
      r = m.result,
      g = r.geom,
      k = r.order[0],
      top = r.fibers[k];
    return (
      '<div class="spread"><div><div class="eyebrow">Shared input</div><b>' +
      g.id +
      ' · ' +
      hzfmt(S.hz) +
      '</b></div>' +
      btn('toGroup', 'See in Nerve', 'textbtn', 'arrow') +
      '</div>' +
      '<div class="tall">' +
      seg(
        'fends',
        [
          ['sealed', 'Sealed ends'],
          ['held', 'Held at rest'],
        ],
        F.boundary,
      ) +
      '</div>' +
      '<div class="tall">' +
      seg(
        'freturn',
        [
          ['mono', 'Remote return'],
          ['tripolar', 'Local returns'],
        ],
        F.mode,
      ) +
      '</div>' +
      stats(
        [r.ratio == null ? 'None' : top.id, 'Leader'],
        [fmt(r.max, 3) + ' mV', 'Rise'],
        [pct(r.ratio), '2nd / 1st'],
      ) +
      '<canvas id="pathMap" class="mini" style="height:192px;touch-action:none;cursor:crosshair" aria-label="Membrane change along each of nine paths. Select a row and position to inspect it."></canvas>' +
      '<div class="spread tiny"><span style="color:#265a98">Blue · decrease</span><span>0</span><span class="warm">Gold · increase</span></div>' +
      '<div id="pathAt" class="note"></div>' +
      range('fus', 'Pulse time', 0, r.duration, 0.1, 40, '40 µs') +
      '<div class="buttonline">' +
      btn('pstep', 'End of phase 1', 'primary main') +
      btn('pstep2', 'End of phase 2', 'main') +
      '</div>' +
      note(
        'Choose a point on a path or in the map. The ranking uses the largest rise anywhere on each cable at 40 µs. The current frame has its own colors. A positive change does not establish a spike.',
      ) +
      details(
        'Position & group',
        range('fshift', 'Lateral shift', -0.8, 0.8, 0.01, F.shift, fmt(F.shift, 2) + ' mm') +
          range('fgap', 'Minimum plane gap', 0.25, 1.2, 0.01, F.gap, fmt(F.gap, 2) + ' mm') +
          select(
            'fgroup',
            [[0, 'Keep ' + g.id], ...[8000, 4000, 2000, 1000, 500, 250, 125].map((v) => [v, hzfmt(v)])],
            0,
            'Change group by place',
          ) +
          '<div class="buttonline">' +
          btn('freset', 'Restore 1 kHz example', 'textbtn') +
          '</div>',
      ) +
      note(
        'Fanned paths and enlarged markers are synthetic. The span runs from a common receptor site to nine cell centers. The fixed model pulse is 100 µA with 40 µs phases and an 8 µs gap.',
      ) +
      details(
        'Do the same fibers lead?',
        '<p>With a remote return, changing the endpoint assumption changed the leader in 2,271 of 3,500 synthetic groups. With local returns it changed in 2,245.</p><p>Sealed ends prevent intracellular current from leaving the cable. Held ends fix the voltage change at zero. Neither represents a complete neuron. The result depends on the missing parts.</p>',
      ) +
      btn('savePaths', 'Save all nine paths at this time', 'textbtn tall', 'down')
    );
  }
  function bindFibers() {
    const m = S.m,
      r = m.result;
    function rebuild() {
      const v = S.view,
        el = $('panel'),
        scroll = el.scrollTop,
        open = $('fgap').closest('details').open;
      const old = S.m,
        model = factories.fibers({ ...F, hz: S.hz });
      dispose(old);
      S.m = model;
      world.add(model.root);
      preset(v, false);
      S.run = false;
      S.us = 40;
      tools();
      panel();
      if (open) $('fgap').closest('details').open = true;
      el.scrollTop = scroll;
      S.dirty = true;
    }
    bindSeg('fends', (v) => {
      F.boundary = v;
      rebuild();
    });
    bindSeg('freturn', (v) => {
      F.mode = v;
      rebuild();
    });
    for (const k of ['shift', 'gap']) {
      on('f' + k, 'input', (e) => txt('f' + k + 'Val', fmt(+e.target.value, 2) + ' mm'));
      on('f' + k, 'change', (e) => {
        F[k] = +e.target.value;
        rebuild();
      });
    }
    on('fgroup', 'change', (e) => {
      if (+e.target.value) {
        S.hz = +e.target.value;
        rebuild();
      }
    });
    click('freset', () => {
      Object.assign(F, { mode: 'mono', boundary: 'sealed', shift: 0, gap: 0.45 });
      S.hz = 1000;
      rebuild();
    });
    click('toGroup', () => enter('population', 1));
    function scrub(x) {
      S.run = false;
      S.us = x;
      tools();
      S.dirty = true;
    }
    on('fus', 'input', (e) => scrub(+e.target.value));
    click('pstep', () => scrub(40));
    click('pstep2', () => scrub(88));
    const c = $('pathMap');
    function read(e) {
      const b = c.getBoundingClientRect(),
        j = P.clamp(Math.floor((e.clientY - b.top - 6) / 18), 0, 8),
        k = P.clamp(Math.round((r.p.steps * (e.clientX - b.left - 63)) / (b.width - 70)), 0, r.p.steps);
      m.select(j, k);
      S.dirty = true;
    }
    on('pathMap', 'pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      read(e);
    });
    on('pathMap', 'pointermove', (e) => {
      if (c.hasPointerCapture(e.pointerId)) read(e);
    });
    click('savePaths', () => {
      const rows = [
        [
          'group',
          'fiber',
          'boundary',
          'return',
          'shift_mm',
          'gap_mm',
          'phase_us',
          'current_uA',
          'time_us',
          'arc_mm',
          'x_mm',
          'y_mm',
          'z_mm',
          'Ve_phase1_mV',
          'deltaVm_mV',
          'peak_at_40us_mV',
        ],
      ];
      r.fibers.forEach((a, k) =>
        a.xyz.forEach((v, i) =>
          rows.push([
            r.geom.id,
            a.id,
            r.p.boundary,
            r.p.mode,
            r.p.shift,
            r.p.gap,
            r.p.width,
            r.p.amp,
            m.us.toFixed(4),
            ((a.L * i) / r.p.steps).toFixed(7),
            ...v.map((d) => d.toFixed(7)),
            a.ve[i].toFixed(8),
            m.values[k][i].toFixed(8),
            a.peak.toFixed(8),
          ]),
        ),
      );
      save(r.geom.id + '-' + r.p.boundary + '-' + r.p.mode + '.csv', csv(rows));
    });
  }
  function drawPaths() {
    const c = $('pathMap');
    if (!c || S.id !== 'fibers' || !S.m) return;
    const m = S.m,
      r = m.result,
      z = m.values,
      a = m.row,
      j = m.sample,
      n = r.p.steps;
    const w = c.clientWidth,
      h = c.clientHeight,
      ctx = sizeCanvas(c, w, h),
      x = 63,
      d = (w - x - 7) / (n + 1),
      y = (i) => 6 + 18 * i;
    const col = (v) => {
      let a = Math.min(1, Math.sqrt(Math.abs(v) / r.bound));
      return (
        'rgb(' +
        [48, 82, 83]
          .map((u, k) => Math.round(u * (1 - a) + a * (v > 0 ? [255, 185, 63] : [90, 162, 255])[k]))
          .join(',') +
        ')'
      );
    };
    for (let i = 0; i < 9; i++) {
      drawText(
        ctx,
        r.fibers[i].id,
        0,
        y(i) + 8,
        12,
        i === a ? '#9f4528' : '#315354',
        'left',
        i === a ? 600 : 400,
        true,
      );
      z[i].forEach((v, k) => {
        ctx.fillStyle = col(v);
        ctx.fillRect(x + d * k, y(i), d + 0.6, 16);
      });
    }
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#8b462b';
    ctx.strokeRect(x - 2, y(a) - 1, w - x - 4, 18);
    dot(ctx, x + (j + 0.5) * d, y(a) + 8, 5, '#092628');
    dot(ctx, x + (j + 0.5) * d, y(a) + 8, 3.5, '#fffdf5');
    drawText(ctx, 'Receptor', x, h - 10, 11, '#365851');
    drawText(ctx, 'Cell body', w - 6, h - 10, 11, '#365851', 'right');
    txt(
      'pathAt',
      r.fibers[a].id +
        ' · ' +
        fmt((r.fibers[a].L * j) / n, 3) +
        ' of ' +
        fmt(r.fibers[a].L, 3) +
        ' mm · ΔVm ' +
        fmt(z[a][j], 4) +
        ' mV',
    );
    txt('fusVal', fmt(m.us, 1) + ' µs');
    $('fus').value = m.us;
  }

  /* Compare independent-place tuning with a passive two-chamber model. */
  const Wv = { q: 2.5, j: -1, plot: 'motion', last: null, show: false };
  function waveData() {
    if (Wv.last?.hz !== S.hz || Wv.last?.Q !== Wv.q) Wv.last = PassiveWave.solve(S.hz, { Q: Wv.q });
    return Wv.last;
  }
  function waveUI() {
    return (
      pitchPanel(true, false) +
      stats(['—', 'Wave peak', 'w_peak'], ['—', 'Pitch map', 'w_map'], ['—', 'Velocity gain', 'w_gain']) +
      '<div class="tall">' +
      seg(
        'wdisplay',
        [
          ['motion', 'Displacement'],
          ['pressure', 'Pressure'],
        ],
        Wv.plot,
      ) +
      '</div>' +
      '<canvas class="mini" style="height:152px;cursor:crosshair;touch-action:none" id="wavePlot" aria-label="Passive amplitude envelope and instantaneous waveform"></canvas>' +
      '<div class="spread tiny"><span class="accent">Envelope</span><span class="warm">Instantaneous</span><span>Dashed · pitch map</span></div>' +
      '<div class="note" id="w_value"></div>' +
      range('waveq', 'Resonator Q', 0.8, 5, 0.1, Wv.q, fmt(Wv.q, 1)) +
      '<div class="buttonline">' +
      btn('refWave', 'Reset Q', 'main') +
      btn('peakWave', 'Track peak', 'main') +
      '</div>' +
      note(
        'Move the cursor across the plot to sample any site. The ring marks the passive velocity peak. The dashed line gives the separate Greenwood estimate. The model omits outer hair cell amplification.',
      ) +
      details(
        'Scale & assumptions',
        note(
          'The 35 mm box has two uniform fluid chambers. The imposed basal velocity is 1 µm/s at every frequency. The animation is slowed and rescaled to its own peak. The pressure difference at the apex is zero. The comparison is most useful between 125 Hz and 8 kHz.',
        ) +
          btn('waveDoc', 'Equations and checks', 'textbtn') +
          btn('exportWave', 'Save all 1,025 sites', 'textbtn tall', 'down'),
      )
    );
  }
  function bindWaves() {
    bindSeg('waveMode', (s) => {
      Wv.show = s === 'wave';
      Wv.j = -1;
      panel();
      S.dirty = true;
    });
    if (!Wv.show || !$('wavePlot')) return;
    bindSeg('wdisplay', (s) => {
      Wv.plot = s;
      S.dirty = true;
    });
    on('waveq', 'input', (e) => {
      Wv.q = +e.target.value;
      txt('waveqVal', fmt(Wv.q, 1));
      S.dirty = true;
    });
    click('refWave', () => {
      Wv.q = 2.5;
      $('waveq').value = 2.5;
      txt('waveqVal', '2.5');
      S.dirty = true;
    });
    click('peakWave', () => {
      Wv.j = -1;
      S.dirty = true;
    });
    click('waveDoc', () => reference('wave'));
    const area = $('wavePlot');
    function move(e) {
      const b = area.getBoundingClientRect();
      Wv.j = Math.round(P.clamp((e.clientX - b.left - 9) / (b.width - 18)) * waveData().N);
      S.dirty = true;
    }
    on('wavePlot', 'pointerdown', (e) => {
      area.setPointerCapture(e.pointerId);
      move(e);
    });
    on('wavePlot', 'pointermove', (e) => {
      if (area.hasPointerCapture(e.pointerId)) move(e);
    });
    click('exportWave', () => {
      const v = waveData(),
        rows = [
          [
            'input_Hz',
            'Q',
            'basal_velocity_um_per_s',
            'x_mm',
            'local_resonance_Hz',
            'pressure_real_Pa',
            'pressure_imag_Pa',
            'velocity_real_m_per_s',
            'velocity_imag_m_per_s',
            'velocity_gain',
            'amplitude_nm',
            'velocity_phase_rad',
          ],
        ];
      for (let j = 0; j <= v.N; j++)
        rows.push([
          v.hz,
          v.Q,
          v.vs * 1e6,
          j * v.dx * 1000,
          v.fn[j],
          v.pr[j],
          v.qi[j],
          v.vr[j],
          v.vi[j],
          v.mag[j] / v.vs,
          (v.mag[j] * 1e9) / v.w,
          j === v.N ? null : v.phase[j],
        ]);
      save('Passive-wave-' + Math.round(v.hz) + 'Hz.csv', csv(rows));
    });
  }
  function drawWave(v, phase) {
    const c = $('wavePlot');
    if (!c) return;
    const { N, peak } = v,
      k = Wv.j < 0 ? peak : Wv.j,
      pres = Wv.plot === 'pressure';
    const w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      u = w - 18,
      x = (i) => 9 + (u * i) / N,
      half = (h - 36) * 0.5,
      y = (f) => 7 + half - f * half;
    txt('w_peak', fmt(v.x * 35, 2) + ' mm');
    txt('w_gain', fmt(v.top / v.vs, 2) + '×');
    txt('w_map', fmt(P.place(v.hz) * P.L, 2) + ' mm');
    txt(
      'w_value',
      fmt(k * v.dx * 1000, 2) +
        ' mm · ' +
        fmt((v.mag[k] * 1e9) / v.w, 3) +
        ' nm · ' +
        fmt(1000 * Math.hypot(v.pr[k], v.qi[k]), 3) +
        ' mPa peak amplitude',
    );
    const amp = (i) => (pres ? Math.hypot(v.pr[i], v.qi[i]) / v.pm : v.mag[i] / v.top);
    const level = (i) =>
      pres
        ? (v.pr[i] * Math.cos(phase) - v.qi[i] * Math.sin(phase)) / v.pm
        : -(v.vi[i] * Math.cos(phase) + v.vr[i] * Math.sin(phase)) / v.top;
    let map = x(P.place(v.hz) * N);
    line(g, 9, y(0), w - 9, y(0), '#93aca6');
    g.setLineDash([4, 4]);
    line(g, map, 7, map, h - 26, '#617871', 1.4);
    g.setLineDash([]);
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo(x(i), y(amp(i)));
    for (let i = N; i >= 0; i--) g.lineTo(x(i), y(-amp(i)));
    g.fillStyle = 'rgba(33,133,106,.13)';
    g.fill();
    g.strokeStyle = '#387c70';
    g.lineWidth = 1.25;
    g.stroke();
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo(x(i), y(level(i)));
    g.strokeStyle = '#bb5427';
    g.lineWidth = 1.9;
    g.stroke();
    line(g, x(k), y(-1), x(k), y(1), '#345753', 1);
    dot(g, x(k), y(level(k)), 3.8, '#a84319');
    for (let i = 0; i <= 35; i += 5) {
      const xc = x((N * i) / 35);
      line(g, xc, y(0) - 2, xc, y(0) + 3, '#67837e');
      drawText(g, String(i), xc, h - 11, 11, '#516e6b', 'center', 400, true);
    }
  }

  /* Link the geometric comparison to the existing atlas by stable bin ID.
   Deliberately do not treat this curve as the three-disk stimulus. */
  const E = { length: 22, offset: 0, contact: 13 };
  function arrayPanel() {
    return (
      range('band', 'Selected contact', 1, 16, 1, E.contact + 1, E.contact + 1 + ' / 16') +
      stats(['', 'Section frequency', 'bandSite'], ['', 'Nearest input bin', 'bandNerve']) +
      '<canvas id="arrayChart" class="mini" style="height:148px;touch-action:none;cursor:crosshair" aria-label="Log frequency for each numbered contact. Gold shows the sensory section. Green shows the input assigned to the closest ganglion cell."></canvas>' +
      '<div class="spread tiny"><span style="color:#98401c">Gold · section</span><span style="color:#105f54">Green · nearest input</span></div>' +
      '<div id="bandInfo" class="note"></div>' +
      (S.fallback
        ? ''
        : '<div class="buttonline">' +
          btn('nearBand', 'At contact', 'primary main') +
          btn('showBand', 'Exposed', 'main') +
          '</div>') +
      '<div class="tall"><div class="spread"><label>Carrier position</label>' +
      btn('resetArray', 'Reset', 'textbtn') +
      '</div>' +
      seg(
        'radial',
        [
          [-0.35, 'Inner'],
          [0, 'Middle'],
          [0.35, 'Outer'],
        ],
        E.offset,
      ) +
      '</div>' +
      range('reach', 'Arc length', 19.5, 25.5, 0.25, E.length, fmt(E.length, 2) + ' mm') +
      note(
        'Release the slider to rebuild the carrier. Pulse response always uses the 22 mm middle route. A short distance alone cannot identify a firing neuron.',
      ) +
      hr +
      '<h3>Compare the two input groups</h3>' +
      '<div class="buttonline">' +
      btn('sectionGroup', 'Section', 'main') +
      btn('nearGroup', 'Closest', 'main') +
      '</div>' +
      note(
        'Open either group in Fibers. Only its nine paths are carried over. The passive electrical test uses its own flat contacts. It does not simulate this curved array.',
      ) +
      btn('arrayCSV', 'Save all 16 contacts', 'textbtn tall', 'down')
    );
  }
  function drawArrayChart() {
    const c = $('arrayChart');
    if (!c || S.id !== 'electrodes') return;
    const w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      contacts = S.m.layout.contacts;
    const x = (i) => 48 + ((w - 62) * i) / 15,
      Y = (f) => 9 + ((h - 34) * Math.log(24000 / f)) / Math.log(24000 / 20);
    g.fillStyle = '#e5e1d5';
    g.fillRect(x(E.contact) - 6, 3, 12, h - 22);
    const mono = (s, x, y, c = '#476660', align = 'right') => drawText(g, s, x, y, 10.5, c, align, 440, true);
    for (let f of [16000, 4000, 1000, 250, 63, 20]) {
      line(g, 40, Y(f), w - 2, Y(f), '#b7c6be', 0.68);
      mono(f >= 1000 ? f / 1000 + ' k' : String(f), 34, Y(f));
    }
    for (let i of [0, 3, 7, 11, 15]) mono(String(i + 1), x(i), h - 9, '#476660', 'center');
    for (let [key, col] of [
      ['freq', '#bb6527'],
      ['nearestPitch', '#187660'],
    ]) {
      for (let i = 1; i <= 15; i++)
        line(g, x(i - 1), Y(contacts[i - 1][key]), x(i), Y(contacts[i][key]), col, 1.35);
      for (let [i, d] of contacts.entries()) dot(g, x(i), Y(d[key]), i === E.contact ? 4 : 2.4, col);
    }
    let a = contacts[E.contact],
      f = Y(a.freq),
      b = Y(a.nearestPitch);
    g.beginPath();
    g.arc(x(E.contact), f, 5.7, 0, 2 * Math.PI);
    g.lineWidth = 1.3;
    g.strokeStyle = '#ad5017';
    g.stroke();
  }
  function pickBand(k) {
    if (S.m.pulse) return setPulseBand(k);
    const d = S.m.choose(k);
    E.contact = d.idx;
    S.dirty = true;
    closeStatus();
    if ([2, 3].includes(S.view)) fit();
    $('band').value = d.idx + 1;
    txt('bandVal', d.idx + 1 + ' / 16');
    txt('bandSite', fmt(d.freq) + ' Hz');
    txt('bandNerve', fmt(d.nearestPitch) + ' Hz');
    fill(
      'bandInfo',
      'At <b>' +
        fmt(d.mm, 2) +
        ' mm</b> along the carrier, the section at ' +
        fmt(d.angle, 1) +
        '° maps to ' +
        d.projectedID +
        '. The closest cell center, <b>' +
        d.nearestID +
        '</b>, lies ' +
        fmt(d.near.dist, 3) +
        ' mm away and receives input from ' +
        d.nearestInput +
        '. Difference in octaves (nearest minus section) <b>' +
        (d.octaves > 0 ? '+' : '') +
        fmt(d.octaves, 3) +
        '</b>.',
    );
    txt('sectionGroup', 'Section · ' + d.projectedID);
    txt('nearGroup', 'Closest · ' + d.nearestInput);
    drawArrayChart();
  }
  function bindArray() {
    function rebuild() {
      const el = $('panel'),
        scroll = el.scrollTop,
        v = S.view,
        old = S.m;
      const model = factories.electrodes(E);
      dispose(old);
      S.m = model;
      world.add(model.root);
      preset(v, false);
      panel();
      el.scrollTop = scroll;
      S.dirty = true;
    }
    on('band', 'input', (e) => pickBand(+e.target.value - 1));
    bindSeg('radial', (v) => {
      if (+v !== E.offset) {
        E.offset = +v;
        rebuild();
      }
    });
    on('reach', 'input', (e) => txt('reachVal', fmt(+e.target.value, 2) + ' mm'));
    on('reach', 'change', (e) => {
      E.length = +e.target.value;
      rebuild();
    });
    click('resetArray', () => {
      Object.assign(E, { length: 22, offset: 0, contact: 13 });
      rebuild();
    });
    click('nearBand', () => preset(2));
    click('showBand', () => preset(1));
    const c = $('arrayChart'),
      at = (e) =>
        pickBand(Math.round((15 * (e.clientX - c.getBoundingClientRect().left - 48)) / (c.clientWidth - 62)));
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      at(e);
    };
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) at(e);
    };
    click('sectionGroup', () => {
      S.hz = P.freq((S.m.contact.nominal + 0.5) / 3500);
      enter('fibers');
    });
    click('nearGroup', () => {
      S.hz = P.freq((S.m.contact.near.group + 0.5) / 3500);
      enter('fibers');
    });
    click('arrayCSV', () => {
      const m = S.m.layout;
      save(
        'Cochlea-array-' +
          m.length +
          'mm-' +
          (m.offset < 0 ? 'inner' : m.offset > 0 ? 'outer' : 'middle') +
          '.csv',
        csv([CurvedArray.headers, ...m.contacts.map((d, i) => CurvedArray.row(m, i))]),
      );
    });
    pickBand(E.contact);
  }

  /* A response map, linked to the 3D marker and numerically resampled paths. */
  const pulseOptions = { length: 22, offset: 0, pulse: true, ends: 'sealed', contact: 13 };
  function arraySelector() {
    const mode = S.m.pulse ? 'pulse' : 'position';
    return seg(
      'arrayMode',
      [
        ['position', 'Position'],
        ['pulse', 'Pulse response'],
      ],
      mode,
    );
  }
  async function switchArrayMode(mode) {
    const pulse = mode === 'pulse';
    if (!!S.m.pulse === pulse) return;
    const current = S.m;
    if (pulse) {
      const ticket = S.loader;
      $('busy').hidden = false;
      txt('busy', 'Loading 31,500 responses per contact…');
      $('arrayMode').inert = true;
      $('journey').setAttribute('aria-busy', 'true');
      try {
        await prepare('pulse');
      } catch (error) {
        if (ticket === S.loader && S.m === current) {
          segOn('arrayMode', 'position');
          toast('Response data unavailable. Check your connection and try again.');
        }
        return;
      } finally {
        if (ticket === S.loader) {
          $('busy').hidden = true;
          $('arrayMode').inert = false;
          $('journey').removeAttribute('aria-busy');
        }
      }
      if (ticket !== S.loader || S.m !== current) {
        if (ticket === S.loader) segOn('arrayMode', 'position');
        return;
      }
    }
    const options = pulse ? pulseOptions : E;
    options.contact = S.m.contact.idx;
    const next = factories.electrodes(options);
    dispose(S.m);
    S.m = next;
    world.add(next.root);
    preset(0, false);
    panel();
    $('panel').scrollTop = 0;
    if (S.fallback) fallback();
  }
  function pulsePanel() {
    const s = S.m.result;
    return (
      '<div class="tall">' +
      seg(
        'pulseEnds',
        [
          ['sealed', 'Sealed ends'],
          ['held', 'Held at rest'],
        ],
        s.boundary,
      ) +
      '</div>' +
      range('band', 'Selected contact', 1, 16, 1, s.idx + 1, s.idx + 1 + ' / 16') +
      stats(['', 'Largest rise', 'pLargest'], ['', '2nd / 1st', 'pSecond'], ['', '≥ half peak', 'pHalf']) +
      '<div id="pCompare" class="note" style="margin-bottom:12px"></div>' +
      '<div id="pCaution" class="note" hidden style="border-left:2px solid #b46029;padding-left:10px;margin-bottom:10px">Band 1 is a near tie. With finer sampling, G03211 leads. See the grid check below.</div>' +
      seg(
        'pWhich',
        [
          ['first', 'Largest'],
          ['next', 'Second'],
          ['near', 'Closest'],
        ],
        'first',
      ) +
      '<div class="tall spread"><b id="pID"></b><span id="pRank" class="inline"></span></div>' +
      '<canvas id="pProfile" class="mini" style="touch-action:none;cursor:crosshair;height:138px" aria-label="Voltage change from receptor to soma along the inspected path"></canvas>' +
      '<div class="spread tiny"><span id="pSample"></span>' +
      btn('pGoMax', 'Find peak', 'textbtn') +
      '</div>' +
      '<div id="pDesc" class="note"></div>' +
      '<div class="buttonline">' +
      btn('pBack', 'Previous rank', 'main') +
      btn('pMore', 'Next rank', 'main') +
      '</div>' +
      '<form class="spread tall" id="pFind"><label for="pNumber">Inspect G number</label><input id="pNumber" type="number" value="' +
      (s.leader + 1) +
      '" min="1" step="1" max="31500" style="width:98px"><button type="submit">Find</button></form>' +
      details(
        'Check the grid resolution',
        '<p>Same contact and end conditions, with more segments per fiber. The interactive view uses 96. The table recomputes all 31,500 paths at every resolution.</p><div id="gridResults"></div>',
      ) +
      hr +
      '<h3>All 31,500 synthetic paths</h3>' +
      '<canvas id="pPlot" class="mini" style="height:146px;touch-action:none;cursor:crosshair" aria-label="Largest voltage rises by auditory nerve fiber. Choose a region to inspect its highest trace."></canvas>' +
      note(
        'Select a column for its largest response, or choose a cell in All cells. The marker at each cell body shows its cable’s maximum at 40 µs. Teal is low, orange is high.',
      ) +
      details(
        'How to interpret the comparison',
        '<p>Gold follows the largest rise. Mint follows the nearest cell body. A third selection appears in white. The ring marks the sample on the selected profile. End markers and lines are enlarged.</p><p>For all 16 contacts, the closest cell body belonged to a different path from the largest rise. Switching the end conditions changed five leaders on this grid. It changed four on the finer grids. Several peaks nearly tie.</p><p>Each band is modeled as a straight cylindrical surface with a remote return in a uniform, unbounded conductor. The first phase is −100 µA for 40 µs. The curves end at the generated cell centers. There are no spikes, interactions between cables or predictions of hearing.</p>',
      ) +
      btn('pulseCsv', 'Save all 31,500 responses', 'textbtn tall', 'down') +
      btn('pulseTrace', 'Save this 97-point profile', 'textbtn tall', 'down')
    );
  }
  function pulseInspect(id, at) {
    if (!S.m?.pulse) return;
    S.m.select(id, at);
    if (S.view !== 1) fit();
    S.dirty = true;
    updatePulse();
  }
  function setPulseBand(k, ends = pulseOptions.ends) {
    const m = S.m;
    pulseOptions.contact = P.clamp(Math.round(k), 0, 15);
    pulseOptions.ends = ends;
    closeStatus();
    m.choose(pulseOptions.contact, ends);
    if (S.view !== 1) fit();
    S.dirty = true;
    updatePulse();
  }
  function updatePulse() {
    const m = S.m,
      r = m.result,
      a = m.path,
      d = m.contact;
    $('band').value = d.idx + 1;
    txt('bandVal', d.idx + 1 + ' / 16');
    txt('pLargest', fmt(r.high, 3) + ' mV');
    txt('pSecond', fmt((100 * r.peak[r.next]) / r.high, 2) + '%');
    txt('pHalf', fmt(r.half));
    fill(
      'pCompare',
      '<b style="color:#9d481e">' +
        CurvedArray.body(r.leader) +
        '</b> has the largest rise. The closest cell body belongs to <b style="color:#176352">' +
        d.nearestID +
        '</b>, whose path ranks ' +
        fmt(r.rank[r.near]) +
        ' of 31,500.',
    );
    segOn('pWhich', a.i === r.leader ? 'first' : a.i === r.near ? 'near' : a.i === r.next ? 'next' : '');
    txt('pID', a.id + ' · ' + CurvedArray.cell(a.group));
    txt('pRank', 'Rank ' + fmt(a.rank));
    $('pNumber').value = a.i + 1;
    txt(
      'pDesc',
      'The highest point on this path reaches ' +
        fmt(a.peak, 4) +
        ' mV at ' +
        fmt((100 * a.at) / 96, 1) +
        '% of the distance from receptor to cell body.',
    );
    const ordinal = r.order.indexOf(a.i);
    $('pBack').disabled = ordinal < 1;
    $('pMore').disabled = ordinal >= 31499;
    $('pCaution').hidden = !(r.idx === 0 && r.boundary === 'sealed');
    let rows = D.refinement.filter((x) => +x.band === r.idx + 1 && x.ends === r.boundary);
    fill(
      'gridResults',
      '<table style="font-size:12px;width:100%;text-align:left"><thead><tr><th>Segments</th><th>Leader</th><th>mV</th><th>≥ half</th></tr></thead><tbody>' +
        rows
          .map(
            (x) =>
              '<tr><td>' +
              x.intervals +
              '</td><td>' +
              x.leader +
              '</td><td>' +
              fmt(+x.leader_mV, 4) +
              '</td><td>' +
              x.n_above_half +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table>',
    );
    drawPulse();
  }
  function drawPulse() {
    const m = S.m;
    if (!m?.pulse || !$('pProfile')) return;
    const s = m.result,
      a = m.path,
      j = m.index,
      p = a.profile,
      c = $('pProfile'),
      w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h);
    const x = (k) => 47 + ((w - 55) * k) / 96,
      high = Math.max(0.000001, ...p),
      low = Math.min(0, ...p),
      y = (v) => 12 + ((h - 37) * (high - v)) / (high - low);
    const color = a.i === s.leader ? '#ac511d' : a.i === s.near ? '#116758' : '#3d6281';
    line(g, 44, y(0), w - 5, y(0), '#94a6a5');
    line(g, x(j), 7, x(j), h - 20, '#ad704c75', 1.2);
    for (let i = 0; i < 3; i++) {
      let v = high - (i * (high - low)) / 2;
      line(g, 44, y(v), w - 5, y(v), '#6e918833');
      drawText(
        g,
        fmt(v, Math.abs(v) < 0.02 && v !== 0 ? 4 : 2),
        41,
        y(v),
        10.3,
        '#365853',
        'right',
        440,
        true,
      );
    }
    for (let i = 1; i <= 96; i++) line(g, x(i - 1), y(p[i - 1]), x(i), y(p[i]), color, 1.9);
    dot(g, x(j), y(p[j]), 5, color);
    dot(g, x(j), y(p[j]), 2.5, '#ffffff');
    drawText(g, 'mV', 0, h - 8, 11, '#365853');
    drawText(g, 'Receptor', x(0), h - 8, 11, '#365853');
    drawText(g, 'Cell body', x(96), h - 8, 11, '#365853', 'right');
    txt('pSample', fmt((a.L * j) / 96, 3) + ' mm  ·  ' + fmt(p[j], 5) + ' mV');
    const plot = $('pPlot'),
      pw = plot.clientWidth,
      ph = plot.clientHeight,
      gg = sizeCanvas(plot, pw, ph);
    const bins = Math.max(1, Math.round(pw - 40)),
      xx = (k) => 35 + (k * bins) / 31500,
      yy = (v) => 9 + (ph - 32) * (1 - v / s.high);
    const idx = new Uint16Array(bins);
    plot.bins = idx;
    for (let [f, label] of [
      [0, '0'],
      [0.5, '50%'],
      [1, 'Max'],
    ]) {
      drawText(gg, label, 29, yy(f * s.high), 10.5, '#44675c', 'right');
      line(gg, 34, yy(f * s.high), pw, yy(f * s.high), '#acc1b5');
    }
    for (let i = 0; i < bins; i++) {
      const start = Math.floor((i * 31500) / bins),
        end = Math.floor(((i + 1) * 31500) / bins);
      let k = start;
      for (let t = start + 1; t < end; t++) if (s.peak[t] > s.peak[k]) k = t;
      idx[i] = k;
      const y = yy(s.peak[k]);
      gg.fillStyle = s.peak[k] > 0.5 * s.high ? '#b95d29' : '#2a8275';
      gg.fillRect(35 + i, y, 1.25, yy(0) - y);
    }
    const aX = xx(a.i),
      aY = yy(a.peak);
    line(gg, aX, 8, aX, yy(0), '#243f45');
    dot(gg, aX, aY, 4, '#143139');
    dot(gg, aX, aY, 2, '#ffdda1');
    drawText(gg, 'Base · G00001', 35, ph - 7, 11, '#365853');
    drawText(gg, 'G31500 · Apex', pw - 5, ph - 7, 11, '#365853', 'right');
  }
  function bindPulse() {
    on('band', 'input', (e) => setPulseBand(+e.target.value - 1));
    bindSeg('pulseEnds', (v) => setPulseBand(S.m.contact.idx, v));
    bindSeg('pWhich', (v) => {
      const r = S.m.result;
      pulseInspect(v === 'first' ? r.leader : v === 'next' ? r.next : r.near);
    });
    click('pGoMax', () => {
      S.m.cursorAt(S.m.path.at);
      S.dirty = true;
      drawPulse();
    });
    click('pMore', () => pulseInspect(S.m.result.order[S.m.result.order.indexOf(S.m.path.i) + 1]));
    click('pBack', () => pulseInspect(S.m.result.order[S.m.result.order.indexOf(S.m.path.i) - 1]));
    on('pFind', 'submit', (e) => {
      e.preventDefault();
      let v = +$('pNumber').value;
      if (Number.isInteger(v) && v >= 1 && v <= 31500) pulseInspect(v - 1);
    });
    const c = $('pProfile');
    function read(e) {
      S.m.cursorAt((96 * (e.clientX - c.getBoundingClientRect().left - 47)) / (c.clientWidth - 55));
      S.dirty = true;
      drawPulse();
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      read(e);
    };
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) read(e);
    };
    const p = $('pPlot');
    p.onpointerdown = (e) =>
      pulseInspect(
        p.bins[P.clamp(Math.floor(e.clientX - p.getBoundingClientRect().left - 35), 0, p.bins.length - 1)],
      );
    click('pulseTrace', () => {
      const r = S.m.result,
        a = S.m.path;
      save(
        'Cochlea-band-' + (r.idx + 1) + '-' + r.boundary + '-' + a.id + '.csv',
        csv([
          ['band', 'ends', 'fiber', 'node', 'arc_mm', 'x_mm', 'y_mm', 'z_mm', 'Ve_first_mV', 'dVm_40us_mV'],
          ...a.xyz.map((pt, k) => [
            r.idx + 1,
            r.boundary,
            a.id,
            k,
            (a.L * k) / 96,
            ...pt,
            a.ve[k],
            a.profile[k],
          ]),
        ]),
      );
    });
    click('pulseCsv', () => {
      const r = S.m.result;
      save(
        'Cochlea-band-' + (r.idx + 1) + '-' + r.boundary + '.csv',
        csv([
          [
            'band',
            'ends',
            'fiber',
            'input',
            'rank',
            'max_dVm_40us_mV',
            'node_of_max',
            'relative_to_max',
            'closest_soma',
          ],
          ...Array.from(r.order, (i) => [
            r.idx + 1,
            r.boundary,
            CurvedArray.body(i),
            CurvedArray.cell(Math.floor(i / 9)),
            r.rank[i],
            r.peak[i].toPrecision(8),
            r.site[i],
            (r.peak[i] / r.high).toFixed(8),
            Number(i === r.near),
          ]),
        ]),
      );
    });
    updatePulse();
  }

  /* Data views use canvas to keep every measurement available offline. */
  const A = CochleaAudio,
    AC = {
      preview: true,
      preset: 'chord',
      width: 1,
      t: 0.52,
      channel: 56,
      buf: null,
      bitmap: null,
      playing: false,
      t0: 0,
      source: null,
      file: null,
    };
  const drawText = (g, s, x, y, size = 13, color = '#c8d9d5', align = 'left', weight = 400, mono = false) => {
    g.save();
    g.fillStyle = color;
    g.font =
      weight + ' ' + size + 'px ' + (mono ? 'ui-monospace, monospace' : '"Twentieth Century", sans-serif');
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
    g.restore();
  };
  const line = (g, x1, y1, x2, y2, c = '#73969450', lw = 1) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.lineWidth = lw;
    g.strokeStyle = c;
    g.stroke();
  };
  const dot = (g, x, y, r, c) => {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fillStyle = c;
    g.fill();
  };
  function plotArea() {
    const w = S.w,
      h = S.h,
      tight = w < 650 || h < 475,
      W = tight ? Math.min(w * 0.09, 28) : Math.min(w * 0.08, 74),
      T = tight ? 58 : 98;
    return {
      w,
      h,
      tight,
      W,
      T,
      x: W + (tight ? 10 : 24),
      right: w - (tight ? 14 : W),
      y: T + (tight ? 19 : 39),
      bottom: h - (tight ? 33 : 66),
      fs: tight ? 11 : 14,
      title: tight ? 16 : 26,
    };
  }
  function chartBack(title, sub) {
    const g = sizeCanvas(canvas, S.w, S.h),
      p = plotArea(),
      { tight, x, T, title: sz } = p;
    drawText(g, title, x, T - (tight ? 3 : 16), sz, '#f4f2e8', 'left', 550);
    if (!tight) drawText(g, sub, x, T + 15, 14, '#aac3c1');
    return [g, p];
  }
  function soundInvalidate() {
    AC.bitmap = null;
  }
  function soundSetup() {
    if (AC.buf && AC.built === AC.preset && AC.bw === AC.width) return;
    const data = AC.preset === 'file' ? AC.file : A.demo(AC.preset);
    AC.buf = data;
    AC.built = AC.preset;
    AC.bw = AC.width;
    AC.result = A.filter(data, AC.width);
    AC.bitmap = null;
  }
  const nearestChannel = (f) =>
    A.cf.reduce((best, x, i) => (Math.abs(x - f) < Math.abs(A.cf[best] - f) ? i : best), 0);
  AC.channel = nearestChannel(440);
  function drawSpectrum() {
    const c = $('spectrum');
    if (!c || !AC.result) return;
    const w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      dx = (w - 14) / A.K;
    const j = Math.min(AC.result.frames - 1, Math.floor(AC.t * AC.result.frames));
    for (let k = 0; k < A.K; k++) {
      const a = P.clamp((soundValue(j, k) + 55) / 55),
        y = (h - 30) * a;
      g.fillStyle = k === AC.channel ? '#aa4b27' : a > 0.75 ? '#277b71' : '#79aaa0';
      g.fillRect(7 + dx * k, h - 23 - y, Math.max(1, dx - 0.2), y + 1);
    }
    line(g, 7 + dx * (AC.channel + 0.5), 4, 7 + dx * (AC.channel + 0.5), h - 21, '#a54927', 1.5);
    drawText(g, '8 kHz', 6, h - 9, 11, '#52675f', 'left', 400, true);
    drawText(g, '65 Hz', w - 6, h - 9, 11, '#52675f', 'right', 400, true);
  }
  function soundPanel(bank = false) {
    soundSetup();
    return (
      select(
        'signal',
        [
          ['chord', 'Layered chord'],
          ['sequence', 'Vibraphone phrase'],
          ['pair', 'Two nearby tones'],
          ['glide', 'Descending sweep'],
          ...(AC.file ? [['file', 'Local recording']] : []),
        ],
        AC.preset,
        'Signal',
      ) +
      '<div class="buttonline">' +
      btn('hearClip', AC.playing ? 'Pause' : 'Play sound', 'primary main', AC.playing ? 'pause' : 'play') +
      btn('clipReset', 'Restart', 'main', 'reset') +
      '</div>' +
      range('seek', 'Time', 0, 1, 0.0001, AC.t, fmt((AC.t * AC.buf.length) / A.R, 2) + ' s') +
      '<div class="tall"><div class="eyebrow">Filter bandwidth</div></div><div class="tall">' +
      seg(
        'bands',
        [
          ['0.5', 'Half'],
          ['1', 'Reference'],
          ['2', 'Double'],
        ],
        String(AC.width),
      ) +
      '</div>' +
      (bank
        ? '<canvas id="spectrum" class="mini" aria-label="Instantaneous spectrum" style="touch-action:none;cursor:crosshair"></canvas>'
        : '') +
      stats(['—', 'Filter center', 'cf'], ['—', 'From base', 'placeMm']) +
      '<div id="sampleText" class="note"></div><div class="tall">' +
      (bank
        ? btn('backSound', 'Return to the time plot', 'guidebtn', 'back')
        : btn('asBank', 'Animate all bands in 3D', 'primary guidebtn', 'wave')) +
      '</div>' +
      btn('toMap', bank ? 'Switch to a single tone' : 'Inspect only this place', 'guidebtn tall', 'arrow') +
      hr +
      '<h3>Try your own audio</h3>' +
      note('The first six seconds are decoded locally in this browser. No file is uploaded.') +
      '<input id="choose" type="file" accept="audio/*" aria-label="Select local audio" hidden><div class="buttonline">' +
      btn('openAudio', 'Choose audio', 'main') +
      btn('soundCSV', 'Save CSV', 'main', 'down') +
      '</div>' +
      note(
        'Each colored band is a filter output. The display spans 55 dB below the peak of this clip. It does not estimate loudness, hair-cell voltage or firing rate.',
      )
    );
  }
  function soundStop() {
    AC.playing = false;
    if (AC.source) {
      let old = AC.source;
      AC.source = null;
      old.onended = null;
      try {
        old.stop();
      } catch {}
      old.disconnect();
    }
    fill('hearClip', svg('play') + 'Play sound');
  }
  function soundPlay() {
    if (AC.playing) {
      soundStop();
      return;
    }
    try {
      let a = audio(),
        src = a.createBufferSource(),
        b = a.createBuffer(1, AC.buf.length, A.R);
      b.copyToChannel(AC.buf, 0);
      src.buffer = b;
      let vol = a.createGain(),
        start = a.currentTime + 0.025;
      if (AC.t >= 0.998 || AC.preview) AC.t = 0;
      AC.preview = false;
      vol.gain.setValueAtTime(0, start);
      vol.gain.linearRampToValueAtTime(0.1, start + 0.025);
      AC.t0 = start - AC.t * b.duration;
      src.connect(vol);
      vol.connect(a.destination);
      src.start(start, AC.t * b.duration);
      AC.source = src;
      AC.playing = true;
      fill('hearClip', svg('pause') + 'Pause');
      src.onended = () => {
        AC.t = 1;
        soundStop();
        S.dirty = true;
      };
    } catch {
      toast('Your browser could not play the sound.');
    }
  }
  function soundTick() {
    if (AC.playing) {
      AC.t = P.clamp(((ac.currentTime - AC.t0) * A.R) / AC.buf.length);
      if (S.bank) soundStats();
      S.dirty = true;
    }
  }
  function soundValue(bin, ch) {
    const { z, max, frames } = AC.result;
    return max === 0 ? -Infinity : 20 * Math.log10(z[ch * frames + bin] / max);
  }
  function soundStats() {
    const j = Math.min(AC.result.frames - 1, Math.floor(AC.t * AC.result.frames)),
      db = soundValue(j, AC.channel),
      f = A.cf[AC.channel];
    if ($('seek')) $('seek').value = AC.t;
    txt('seekVal', fmt((AC.t * AC.buf.length) / A.R, 3) + ' s');
    txt('cf', fmt(f) + ' Hz');
    txt('placeMm', fmt(P.L * P.place(f), 2) + ' mm');
    txt(
      'sampleText',
      (isFinite(db) ? fmt(db, 1) + ' dB' : 'No energy') + ' relative to the clip peak in the selected band.',
    );
  }
  function bindSound() {
    soundStats();
    on('signal', 'change', (e) => {
      soundStop();
      AC.preset = e.target.value;
      AC.t = 0.5;
      AC.preview = true;
      panel();
    });
    bindSeg('bands', (v) => {
      soundStop();
      AC.width = +v;
      panel();
    });
    click('hearClip', soundPlay);
    click('clipReset', () => {
      let start = AC.playing;
      soundStop();
      AC.t = 0;
      if (start) soundPlay();
      S.dirty = true;
    });
    on('seek', 'input', (e) => {
      soundStop();
      AC.preview = false;
      AC.t = +e.target.value;
      S.dirty = true;
    });
    click('asBank', () => {
      S.hz = A.cf[AC.channel];
      enter('spiral', 0, -1, true);
    });
    click('backSound', () => enter('sound'));
    function point(e) {
      const c = $('spectrum'),
        r = c.getBoundingClientRect();
      AC.channel = P.clamp(Math.floor(((e.clientX - r.left - 7) / (r.width - 14)) * A.K), 0, A.K - 1);
      S.hz = A.cf[AC.channel];
      S.dirty = true;
    }
    on('spectrum', 'pointerdown', (e) => {
      $('spectrum').setPointerCapture(e.pointerId);
      point(e);
    });
    on('spectrum', 'pointermove', (e) => {
      if ($('spectrum').hasPointerCapture(e.pointerId)) point(e);
    });
    click('toMap', () => {
      S.hz = A.cf[AC.channel];
      enter('spiral', 1);
    });
    click('openAudio', () => $('choose').click());
    on('choose', 'change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      soundStop();
      txt('openAudio', 'Decoding…');
      const latest = S.loader;
      try {
        let a = audio(),
          b = await a.decodeAudioData(await f.arrayBuffer()),
          n = Math.min(A.R * 6, Math.floor(b.duration * A.R));
        if (n < A.H) throw Error('short');
        const dst = new OfflineAudioContext(1, n, A.R),
          s = dst.createBufferSource();
        s.buffer = b;
        s.connect(dst.destination);
        s.start();
        const result = await dst.startRendering();
        if (S.loader !== latest) return;
        AC.file = result.getChannelData(0).slice();
        AC.t = 0.5;
        AC.preview = true;
        AC.preset = 'file';
        AC.buf = null;
        panel();
      } catch {
        toast('Choose a decodable audio file with at least 5 ms of sound.');
        txt('openAudio', 'Choose audio');
      }
    });
    click('soundCSV', () => {
      const { frames, z } = AC.result;
      const rows = [
        [
          'center_Hz',
          'from_base_mm',
          ...Array.from({ length: frames }, (_, j) => ((j * A.H) / A.R).toFixed(3) + 's'),
        ],
      ];
      A.cf.forEach((f, i) =>
        rows.push([
          f.toFixed(4),
          (P.place(f) * P.L).toFixed(5),
          ...Array.from(z.subarray(i * frames, (i + 1) * frames), (v) => v.toPrecision(6)),
        ]),
      );
      save('Cochlear-filterbank.csv', csv(rows));
    });
  }
  function drawSound() {
    const [g, p] = chartBack(
      'Response across the spiral',
      'Basal frequencies at the top · select any band to inspect its position',
    );
    const { w, h, tight, T, fs, x, y, right, bottom } = p,
      W = right - x,
      H = bottom - y,
      rows = A.K,
      { frames, z, max } = AC.result;
    if (!AC.bitmap) {
      let e = document.createElement('canvas');
      e.width = frames;
      e.height = rows;
      let u = e.getContext('2d'),
        q = u.createImageData(frames, rows);
      const grad = [
        [8, 27, 36],
        [19, 63, 81],
        [39, 120, 133],
        [90, 186, 157],
        [222, 220, 140],
        [255, 153, 79],
        [255, 240, 202],
      ];
      for (let j = 0; j < z.length; j++) {
        let m = (max ? P.clamp(1 + (20 * Math.log10(z[j] / max)) / 55) : 0) * (grad.length - 1),
          a = Math.min(grad.length - 2, Math.floor(m));
        for (let k = 0; k < 3; k++) q.data[4 * j + k] = P.mix(grad[a][k], grad[a + 1][k], m - a);
        q.data[j * 4 + 3] = 255;
      }
      u.putImageData(q, 0, 0);
      AC.bitmap = e;
    }
    let waveH = H * (tight ? 0.2 : 0.22),
      top = y + waveH + 9,
      R = bottom - top;
    g.drawImage(AC.bitmap, x, top, W, R);
    for (let f of tight ? [8000, 2000, 500, 125] : [8000, 4000, 2000, 1000, 500, 250, 125, 65]) {
      let Y = top + (R * (P.place(f) - A.minP)) / (A.maxP - A.minP);
      line(g, x, Y, right, Y, '#b5ded333');
      drawText(g, f >= 1000 ? f / 1000 + 'k' : f, x - 6, Y, fs - 1, '#b1c9c6', 'right', 400, true);
    }
    const steps = tight ? 4 : 6;
    for (let j = 0; j <= steps; j++) {
      let X = x + (W * j) / steps;
      line(g, X, y, X, bottom, '#b5ded31f');
      drawText(
        g,
        fmt(((AC.buf.length / A.R) * j) / steps, 2) + 's',
        X,
        bottom + (tight ? 15 : 23),
        fs - 1,
        '#b1c9c6',
        j === 0 ? 'left' : j === steps ? 'right' : 'center',
        400,
        true,
      );
    }
    for (let j = 0; j < Math.floor(W); j++) {
      let lo = 0,
        hi = 0;
      for (let k = Math.floor((j * AC.buf.length) / W); k < Math.floor(((j + 1) * AC.buf.length) / W); k++) {
        lo = Math.min(lo, AC.buf[k]);
        hi = Math.max(hi, AC.buf[k]);
      }
      let a = y + waveH * 0.5;
      line(g, x + j, a - lo * waveH * 0.47, x + j, a - hi * waveH * 0.47, '#8ccfbf', 1.1);
    }
    let u = x + AC.t * W,
      v = top + (R * (AC.channel + 0.5)) / rows;
    line(g, u, y, u, bottom, '#f7f8eb', 1.4);
    line(g, x, v, right, v, '#fff1c798', 1);
    dot(g, u, v, 5, '#fff2bf');
    dot(g, u, v, 2.5, '#a0482a');
    let text = fmt(A.cf[AC.channel]) + ' Hz',
      xx = P.clamp(u + 11, x + 4, right - 84);
    g.fillStyle = '#0a1c22e3';
    g.fillRect(xx - 4, v - 23, 79, 20);
    drawText(g, text, xx, v - 13, 12, '#fff2bf', 'left', 500, true);
    if (!tight) {
      drawText(g, 'Filter center (Hz)', x, h - 18, 12, '#94b4b1');
      drawText(g, '−55 dB', right - 190, h - 19, 11, '#94b4b1', 'right', 400, true);
      let b = g.createLinearGradient(right - 180, 0, right - 43, 0);
      ['#123441', '#267782', '#70bd9d', '#ead888', '#ff9944', '#fff0ca'].forEach((x, i) =>
        b.addColorStop(i / 5, x),
      );
      g.fillStyle = b;
      g.fillRect(right - 180, h - 23, 137, 8);
      drawText(g, '0 dB', right, h - 19, 11, '#94b4b1', 'right', 400, true);
    }
    soundStats();
    S.soundRect = { x, y, top, right, bottom };
  }
  let train = {
    id: 'LH-009_037',
    rate: 1000,
    amp: 550,
    actual: 1000,
    method: 'both',
    index: 0,
    selected: -1,
  };
  function timesFor(set) {
    let s = atob(set[4]),
      d = new DataView(Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer),
      i = 0,
      rows = [];
    for (let k = 0; k < set[3]; k++) {
      let id = d.getInt32(i, true),
        a = d.getUint16(i + 4, true),
        b = d.getUint16(i + 6, true);
      i += 8;
      let r = { id, new: [], old: [] };
      for (let j = 0; j < a; j++, i += 2) r.new.push(d.getUint16(i, true) * 0.01);
      for (let j = 0; j < b; j++, i += 2) r.old.push(d.getUint16(i, true) * 0.01);
      rows.push(r);
    }
    if (i !== d.byteLength) throw Error('Invalid trial data');
    return rows;
  }
  function updateTrains() {
    const groups = D.trains.find((x) => x[0] === train.id)[1],
      rates = [...new Set(groups.map((r) => r[0]))];
    if (!rates.includes(train.rate)) train.rate = rates[0];
    const list = groups.filter((x) => x[0] === train.rate);
    let idx = list.findIndex((q) => q[1] === train.amp && q[2] === train.actual);
    if (idx < 0) idx = Math.floor(list.length / 2);
    const set = list[idx];
    train.amp = set[1];
    train.actual = set[2];
    train.rows = timesFor(set);
    train.list = list;
    train.index = idx;
    train.rates = rates;
  }
  function trainPanel() {
    updateTrains();
    return (
      select(
        'fiber',
        D.trains.map(([id]) => [id, id + ' · ' + (id[3] === '5' ? '5 weeks' : 'acute')]),
        train.id,
        'Recorded fiber',
      ) +
      '<div class="pair"><div>' +
      select(
        'rate',
        train.rates.map((f) => [f, fmt(f) + ' pps']),
        train.rate,
        'Nominal rate',
      ) +
      '</div><div>' +
      select(
        'group',
        train.list.map(([rt, a, d, n], i) => [
          i,
          +a +
            ' µA · ' +
            n +
            ' trials' +
            (d === rt ? '' : d == null ? ' · unknown rate' : ' · ' + d + ' pps'),
        ]),
        train.index,
        'Group',
      ) +
      '</div></div>' +
      '<div class="tall">' +
      seg(
        'detector',
        [
          ['new', 'Redetected'],
          ['old', 'Original'],
          ['both', 'Overlay'],
        ],
        train.method,
      ) +
      '</div>' +
      '<div id="rasterStats"></div><div class="note" id="selectedRow"></div>' +
      note(
        'The nominal train lasts 100 ms. ' +
          (train.actual == null
            ? 'Detected rate unavailable for this group.'
            : 'Detected rate ' + fmt(train.actual, train.actual % 1 ? 2 : 0) + ' pulses/s.') +
          ' Select a trial to inspect its spikes. The 100 ms cutoff is applied before rounding times to 0.01 ms.',
      ) +
      hr +
      '<h3>Compare current groups</h3><canvas id="responses" class="mini" style="height:132px;cursor:pointer"></canvas>' +
      note(
        'Mean spikes per trial at each current for this fiber and nominal rate. Select a point to see its individual trials.',
      ) +
      btn('saveTrain', 'Save this trial group', 'textbtn tall', 'down') +
      note(
        'Heffer et al. · CC BY 4.0. Data from 147 of 188 guinea pig fibers with both detection sets. No anatomical correspondence to the human models is implied.',
      )
    );
  }
  function bindTrains() {
    const reorder = () => {
      train.selected = -1;
      panel();
    };
    on('fiber', 'change', (e) => {
      train.id = e.target.value;
      reorder();
    });
    on('rate', 'change', (e) => {
      train.rate = +e.target.value;
      reorder();
    });
    const group = (i) => {
      let a = train.list[i];
      train.amp = a[1];
      train.actual = a[2];
      reorder();
    };
    on('group', 'change', (e) => group(+e.target.value));
    on('responses', 'click', (e) => {
      let b = $('responses').getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top;
      group(
        train.xs
          .map((q, i) => Math.hypot(q - x, Math.min(...train.ys[i].map((a) => Math.abs(a - y)))))
          .reduce((k, q, i, a) => (q < a[k] ? i : k), 0),
      );
    });
    bindSeg('detector', (v) => {
      train.method = v;
      updateRaster();
      S.dirty = true;
    });
    click('saveTrain', () => {
      let rows = [
        ['fiber', 'trial', 'nominal_pps', 'detected_pps', 'uA', 'detector', 'events', 'times_ms_in_100ms'],
      ];
      train.rows.forEach((r) =>
        ['new', 'old'].forEach((k) =>
          rows.push([
            train.id,
            r.id,
            train.rate,
            train.actual,
            train.amp,
            k,
            r[k].length,
            ...r[k].map((t) => t.toFixed(2)),
          ]),
        ),
      );
      save(train.id + '-' + train.rate + 'pps.csv', csv(rows));
    });
    updateRaster();
    drawResponses();
  }
  function updateRaster() {
    let n = train.rows.length,
      mean = (m) => train.rows.reduce((s, r) => s + r[m].length, 0) / n;
    fill(
      'rasterStats',
      stats([n, 'Trials'], [fmt(mean('new'), 2), 'Redetected'], [fmt(mean('old'), 2), 'Original']) +
        '<div class="tiny">Mean spikes per trial · 0 to &lt;100 ms</div>',
    );
    let r = train.rows[train.selected];
    fill(
      'selectedRow',
      r
        ? '<b>Trial ' +
            r.id +
            '</b> · ' +
            ['new', 'old']
              .map(
                (k) =>
                  (k === 'new' ? 'Redetected' : 'Original') +
                  ' ' +
                  (r[k].length
                    ? r[k]
                        .slice(0, 12)
                        .map((x) => x.toFixed(2))
                        .join(', ') +
                      (r[k].length > 12 ? '…' : '') +
                      ' ms'
                    : 'none'),
              )
              .join('<br>')
        : '',
    );
  }
  function drawResponses() {
    let c = $('responses');
    if (!c) return;
    let w = c.clientWidth,
      h = c.clientHeight,
      g = sizeCanvas(c, w, h),
      xs = train.list.map((a) => a[1]),
      mx = Math.max(...xs),
      mn = Math.min(...xs);
    let positions = (train.xs = xs.map((v) => (mn === mx ? w / 2 : 24 + ((v - mn) / (mx - mn)) * (w - 37))));
    const pts = train.list.map((a) => {
      let t = timesFor(a);
      return ['new', 'old'].map((k) => t.reduce((s, b) => s + b[k].length, 0) / t.length);
    });
    const max = Math.max(1, ...pts.flat()),
      Y = (x) => h - 25 - ((h - 41) * x) / max;
    train.ys = pts.map((p) => p.map(Y));
    for (let j = 0; j < 3; j++) {
      let y = Y((max * j) / 2);
      line(g, 22, y, w - 10, y, '#becac4');
      drawText(g, fmt((max * j) / 2), 18, y, 10, '#516867', 'right', 400, true);
    }
    line(g, positions[train.index], 7, positions[train.index], h - 23, '#b25436');
    for (let k of [1, 0]) {
      let color = k ? '#a94b2b' : '#0c7064';
      g.beginPath();
      g.lineWidth = 1.7;
      g.strokeStyle = color;
      pts.forEach((pt, i) => g.lineTo(positions[i], Y(pt[k])));
      g.stroke();
      pts.forEach((pt, i) => dot(g, positions[i], Y(pt[k]), k ? 3.8 : 2.5, color));
    }
    drawText(g, fmt(mn) + ' µA', 16, h - 8, 11, '#516867');
    drawText(g, fmt(mx) + ' µA', w - 9, h - 8, 11, '#516867', 'right');
  }
  function drawTrains() {
    const [g, p] = chartBack(
      train.id + '   /   ' + train.rate + ' pps',
      'Detected spikes by trial · ' + train.amp + ' µA · first 100 milliseconds',
    );
    const { w, h, x, right, y, bottom, tight, fs } = p,
      rows = train.rows,
      n = rows.length,
      W = right - x,
      H = bottom - y;
    const mapX = (t) => x + (t / 100) * W,
      dy = (H * 0.68) / n,
      modes = train.method === 'both' ? ['old', 'new'] : [train.method],
      colors = { new: '#8fe4c4', old: '#ffac78' };
    for (let i = 0; i <= 10; i++) {
      let q = mapX(i * 10);
      line(g, q, y, q, bottom);
      if (!tight || i % 2 === 0)
        drawText(
          g,
          i * 10 + (i === 10 ? ' ms' : ''),
          q,
          bottom + 17,
          fs - 1,
          '#a4c0bf',
          i === 10 ? 'right' : 'center',
          400,
          true,
        );
    }
    if (train.selected >= 0) {
      g.fillStyle = '#c2ffff20';
      g.fillRect(x, y + dy * train.selected, W, dy);
    }
    const hist = { old: new Float32Array(50), new: new Float32Array(50) };
    rows.forEach((r, i) => {
      if (!i || i === n - 1 || (i % Math.max(1, Math.ceil(n / (tight ? 4 : 10))) === 0 && i < n - 2))
        drawText(g, i + 1, x - 8, y + dy * (i + 0.5), fs - 1, '#a4c0bf', 'right', 400, true);
      for (const k of modes) {
        let sy = y + dy * (i + (modes.length < 2 ? 0.5 : k === 'new' ? 0.32 : 0.68));
        for (let t of r[k]) {
          hist[k][Math.min(49, Math.floor(t / 2))]++;
          let dx = mapX(t);
          line(
            g,
            dx,
            sy - Math.max(1, dy * 0.119),
            dx,
            sy + Math.max(1, dy * 0.119),
            colors[k],
            tight ? 1.35 : 2.3,
          );
        }
      }
    });
    let max = Math.max(1, ...hist.old, ...hist.new),
      base = y + H * 0.78;
    line(g, x, y + dy * n, right, y + dy * n);
    drawText(g, 'Spikes per 2 ms bin', x, base - 8, fs - 1, '#a8c5c1');
    const wd = W / 50;
    for (let i = 0; i < 50; i++)
      modes.forEach((k, j) => {
        let m = (hist[k][i] / max) * (bottom - base - 6);
        g.fillStyle = colors[k];
        g.fillRect(
          x + wd * i + (wd * j) / modes.length + 0.3,
          bottom - m,
          Math.max(1, wd / modes.length - 0.7),
          m,
        );
      });
    const labels = modes.map((k) => [k, k === 'new' ? 'Redetected' : 'Original']);
    let u = right;
    for (let [k, str] of labels) {
      drawText(g, '● ' + str, u, base - 8, fs - 1, colors[k], 'right');
      u -= tight ? 78 : 112;
    }
    S.trainRect = { y, dy, x, right };
  }
  let study = 'paths',
    sampleID = '7R',
    binID = 0,
    earID = 'F07';
  const sgFraction = (p) => (p <= 0 ? 0 : 1 / (1 + (0.22 * (1 / p - 1) + 0.93 * (1 - p)) ** 2));
  function studyPanel() {
    let s = D.histology,
      mode = seg(
        'cohort',
        [
          ['paths', 'Path length'],
          ['age', 'Age groups'],
          ['labyrinth', 'CT pairs'],
        ],
        study,
      );
    if (study === 'paths')
      return (
        mode +
        hr +
        pitchPanel(false, false) +
        select(
          'ear',
          s.specimens.map((r) => [r.id, 'Ear ' + r.id + '   ·   ' + fmt(r.oc, 2) + ' mm']),
          sampleID,
          'Specimen',
        ) +
        '<div id="focusEar"></div>' +
        note(
          'The filled markers show the frequency-matched positions. The full lengths were measured. The frequency locations are estimates from the Greenwood and Stakhovskaya maps.',
        ) +
        note('The ganglion in specimen 6R was damaged. Missing observations remain blank.') +
        btn('earCSV', 'Save fitted positions', 'textbtn tall', 'down')
      );
    if (study === 'age')
      return (
        mode +
        hr +
        select(
          'age',
          s.ageBins.map((r, i) => [i, r.age + ' years · ' + r.n + ' ears']),
          binID,
          'Age group',
        ) +
        '<div id="ageDetail"></div>' +
        note(
          'The bars span one standard deviation around the estimated mean number of spiral ganglion cells. Each group contains different specimens.',
        ) +
        note(
          'Makary et al. studied 100 human ears with preserved hair cells. This comparison cannot predict the course of an individual ear.',
        ) +
        btn('ageCSV', 'Save count summaries', 'textbtn tall', 'down')
      );
    return (
      mode +
      hr +
      select(
        'spec',
        D.labyrinth.rows.map((r) => [r.id, r.id + ' · ' + (r.side === 'R' ? 'Right' : 'Left') + ' ear']),
        earID,
        'Specimen',
      ) +
      '<div id="labDetails"></div>' +
      note(
        'The paired masks cover the entire bony labyrinth. F12 has no usable clinical mask. The research kit includes a separate viewer for all 23 specimens.',
      ) +
      btn('toCT', 'Open F07 in the scan viewer', 'guidebtn tall', 'arrow') +
      btn('ctCSV', 'Save specimen table', 'textbtn tall', 'down')
    );
  }
  function updateStudies() {
    const s = D.histology,
      p = P.place(S.hz),
      q = sgFraction(p);
    if (study === 'paths') {
      let r = s.specimens.find((v) => v.id === sampleID),
        a = s.specimens.map((v) => v.oc * p);
      fill(
        'focusEar',
        stats(
          [fmt(p * r.oc, 2) + ' mm', 'Sensory site'],
          [r.sg ? fmt(q * r.sg, 2) + ' mm' : '—', 'Neural site'],
        ) +
          note(
            'At ' +
              hzfmt(S.hz) +
              ', the predicted sensory site spans <b>' +
              fmt(Math.min(...a), 2) +
              ' to ' +
              fmt(Math.max(...a), 2) +
              ' mm</b> across the nine human ears.',
          ),
      );
    } else if (study === 'age') {
      let r = s.ageBins[binID];
      fill('ageDetail', stats([fmt(r.mean), 'Mean count'], [fmt(r.sd), 'SD'], [r.n, 'Ears']));
    } else {
      let r = D.labyrinth.rows.find((q) => q.id === earID);
      fill(
        'labDetails',
        '<table><tbody><tr><td>Micro-CT volume</td><td>' +
          fmt(r.micro.volume, 2) +
          ' mm³</td></tr><tr><td>Clinical CT volume</td><td>' +
          (r.clinical ? fmt(r.clinical.volume, 2) + ' mm³' : '—') +
          '</td></tr><tr><td>Mask overlap, Dice</td><td>' +
          fmt(r.agreement?.dice, 3) +
          '</td></tr><tr><td>Base to apex, straight</td><td>' +
          fmt(r.baseApex, 2) +
          ' mm</td></tr></tbody></table>',
      );
    }
    S.dirty = true;
  }
  function bindStudies() {
    bindSeg('cohort', (v) => {
      study = v;
      panel();
    });
    on('ear', 'change', (e) => {
      sampleID = e.target.value;
      updateStudies();
    });
    on('age', 'change', (e) => {
      binID = +e.target.value;
      updateStudies();
    });
    on('spec', 'change', (e) => {
      earID = e.target.value;
      updateStudies();
    });
    click('toCT', () => enter('scan', 2));
    click('earCSV', () => {
      let p = P.place(S.hz);
      save(
        'Frequency-sites.csv',
        csv([
          ['specimen', 'frequency_hz', 'OC_mm', 'SG_mm', 'fit_OC_mm', 'fit_SG_mm'],
          ...D.histology.specimens.map((d) => [
            d.id,
            S.hz,
            d.oc,
            d.sg,
            d.oc * p,
            d.sg ? d.sg * sgFraction(p) : null,
          ]),
        ]),
      );
    });
    click('ageCSV', () =>
      save(
        'Ganglion-counts.csv',
        csv([
          ['age_years', 'n', 'mean_estimate', 'sd'],
          ...D.histology.ageBins.map((d) => [d.age, d.n, d.mean, d.sd]),
        ]),
      ),
    );
    click('ctCSV', () => save('Labyrinth-masks.csv', D.labCSV));
    updateStudies();
  }
  function drawStudies() {
    const info =
      study === 'paths'
        ? ['Sensory and neural paths', 'Stakhovskaya et al. · lengths in mm · select a specimen']
        : study === 'age'
          ? ['Ganglion counts by age', 'Makary et al. · 100 human ears · estimated count ± SD']
          : ['A pair of scans per ear', 'Wimmer et al. · bony labyrinth volume in mm³ · 23 temporal bones'];
    const [g, r] = chartBack(...info),
      { tight, x, right, y, bottom, fs, w, h } = r,
      sub = D.histology,
      warm = '#f3ba71',
      cool = '#8fdfc6';
    const horizontal = study === 'paths' || study === 'labyrinth',
      spec = study === 'paths',
      data = spec
        ? sub.specimens
        : study === 'age'
          ? sub.ageBins
          : [...D.labyrinth.rows].sort((a, b) => a.micro.volume - b.micro.volume);
    const top = y + (tight ? 11 : 20),
      H = bottom - top,
      W = right - x;
    if (horizontal) {
      let mn = spec ? 0 : 135,
        mx = spec ? 40 : 285,
        dy = H / data.length,
        X = (v) => x + 7 + ((W - 14) * (v - mn)) / (mx - mn),
        step = spec ? 10 : 25;
      drawText(g, spec ? '●  Sensory' : '●  Micro-CT', x, y - 7, fs, warm);
      drawText(g, spec ? '●  Ganglion' : '●  Clinical CT', x + (tight ? 92 : 133), y - 7, fs, cool);
      if (!tight && spec) drawText(g, hzfmt(S.hz), right, y - 7, fs, '#f9e4ae', 'right', 500, true);
      for (let v = spec ? 0 : 150; v <= mx; v += step) {
        line(g, X(v), top, X(v), bottom);
        drawText(g, v, X(v), bottom + 17, fs, '#bed0cf', 'center', 400, true);
      }
      S.studyBoxes = [];
      data.forEach((d, i) => {
        let y = top + dy * (0.5 + i),
          on = d.id === (spec ? sampleID : earID);
        S.studyBoxes.push([0, y - dy / 2, w, dy, d.id]);
        if (on) {
          g.fillStyle = '#8ae0c31a';
          g.fillRect(1, y - dy / 2, w - 2, dy);
        }
        if (spec || !tight || on || i % 3 === 0)
          drawText(
            g,
            d.id,
            x - 4,
            y,
            tight ? 10 : fs,
            on ? '#fff5d6' : '#c4d4ce',
            'right',
            on ? 600 : 400,
            true,
          );
        if (spec) {
          let k = P.place(S.hz);
          for (let [L, f, c, m] of [
            [d.oc, k, warm, -1],
            [d.sg, sgFraction(k), cool, 1],
          ]) {
            if (!L) continue;
            let Y = y + m * dy * 0.148;
            line(g, X(0), Y, X(L), Y, c + '80', tight ? 2.5 : 5);
            line(g, X(L), Y - 3, X(L), Y + 3, c, 2);
            dot(g, X(f * L), Y, tight ? 3 : 5, c);
            if (!tight) drawText(g, fmt(L, 2), X(L) + 7, Y, 12, c, 'left', 400, true);
          }
        } else {
          let a = X(d.micro.volume),
            b = d.clinical ? X(d.clinical.volume) : null;
          if (b != null) {
            line(g, a, y, b, y, '#bccfcd', 2);
            dot(g, b, y, tight ? 2.6 : 4.5, cool);
          }
          dot(g, a, y, tight ? 2.1 : 3.7, warm);
        }
      });
      if (!tight)
        drawText(
          g,
          spec ? 'Distance from each path’s basal end (mm)' : 'Segmented volume (mm³)',
          (x + right) / 2,
          h - 18,
          13,
          '#acbfb9',
          'center',
        );
    } else {
      let dx = W / data.length,
        Y = (v) => bottom - (v / 41000) * H;
      S.studyBoxes = [];
      for (let v = 0; v <= 40000; v += 10000) {
        line(g, x, Y(v), right, Y(v));
        drawText(g, v / 1000 + 'k', x - 4, Y(v), fs - 1, '#bcd0cd', 'right', 400, true);
      }
      data.forEach((d, i) => {
        const X = x + dx * (i + 0.5),
          on = i === binID;
        S.studyBoxes.push([X - dx * 0.5, top, dx, H, i]);
        if (on) {
          g.fillStyle = '#8ae0c31a';
          g.fillRect(X - dx * 0.48, top, dx * 0.96, H);
        }
        let a = Y(d.mean - d.sd),
          b = Y(d.mean + d.sd);
        line(g, X, a, X, b, cool, 1.4);
        for (let cy of [a, b]) line(g, X - 6, cy, X + 6, cy, cool, 1.4);
        dot(g, X, Y(d.mean), tight ? 4 : 6, on ? warm : cool);
        if (!tight) drawText(g, fmt(d.mean), X, b - 15, 12, on ? warm : '#bcd0cd', 'center', 400, true);
        drawText(
          g,
          tight ? d.age.split('–')[1] : d.age,
          X,
          bottom + 16,
          fs - 1,
          '#bcd0cd',
          'center',
          400,
          true,
        );
      });
      drawText(g, tight ? 'Age groups ending at (years)' : 'Age group (years)', x, y - 7, fs, '#bcd0cd');
    }
  }
  function chartPanel() {
    return S.id === 'sound' ? soundPanel() : S.id === 'trains' ? trainPanel() : studyPanel();
  }
  function bindCharts() {
    if (S.id === 'sound') bindSound();
    if (S.id === 'trains') bindTrains();
    if (S.id === 'histology') bindStudies();
  }
  function paintChart() {
    if (S.id === 'compare') linked.paint(sizeCanvas(canvas, S.w, S.h), S.w, S.h);
    if (S.id === 'sound') drawSound();
    if (S.id === 'trains') drawTrains();
    if (S.id === 'histology') drawStudies();
  }
  function chartSelect(e) {
    const [x, y] = loc(e);
    if (S.id === 'compare') {
      linked.hit(x, y, S.w, S.h);
      return;
    }
    if (S.id === 'sound' && S.soundRect) {
      let b = S.soundRect;
      if (x < b.x - 12 || x > b.right + 12) return;
      soundStop();
      AC.preview = false;
      AC.t = P.clamp((x - b.x) / (b.right - b.x));
      if (y >= b.top) AC.channel = P.clamp(Math.floor(((y - b.top) / (b.bottom - b.top)) * A.K), 0, A.K - 1);
      S.dirty = true;
    } else if (S.id === 'trains' && S.trainRect) {
      let b = S.trainRect,
        i = Math.floor((y - b.y) / b.dy);
      if (i >= 0 && i < train.rows.length) {
        train.selected = i;
        updateRaster();
        S.dirty = true;
      }
    } else if (S.id === 'histology') {
      for (let [l, t, w, h, id] of S.studyBoxes || [])
        if (x >= l && x < l + w && y >= t && y < t + h) {
          if (study === 'paths') $('ear').value = sampleID = id;
          else if (study === 'age') $('age').value = binID = id;
          else $('spec').value = earID = id;
          updateStudies();
          break;
        }
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    chartSelect(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons) chartSelect(e);
  });

  /* Sources, keyboard shortcuts and startup. */
  let cleanupPhoto = null;
  function closeMedia() {
    if (cleanupPhoto) cleanupPhoto();
    cleanupPhoto = null;
  }
  function showDialog() {
    endTone();
    S.sweep = null;
    sweepLabel();
    soundStop();
    if (!$('modal').open) $('modal').showModal();
    $('modal').scrollTop = 0;
  }
  function micrograph(i) {
    closeMedia();
    fill('notes', '');
    showDialog();
    cleanupPhoto = openMicrograph($('notes'), i, D.micrographs);
  }
  const notesIDs = [
    ['trial', 'Shared trial & limits'],
    ['help', 'Bench tests'],
    ['spiral', 'Spiral and frequency'],
    ['wave', 'Passive pressure wave'],
    ['scan', 'Micro-CT collection'],
    ['ossicles', 'Middle ear'],
    ['section', 'Radial section'],
    ['corti', 'Organ of Corti'],
    ['bundle', 'Hair bundle and tip link'],
    ['ribbon', 'Synapse and channel'],
    ['population', 'Cell population'],
    ['sound', 'Audio processing'],
    ['electrodes', 'Curved array'],
    ['implant', 'Implant experiment'],
    ['fibers', 'Curved fiber comparison'],
    ['trains', 'Spike recordings'],
    ['histology', 'Human studies'],
    ['micrographs', 'Electron micrograph calibration'],
    ['credits', 'Credits and licenses'],
  ];
  function reference(id = S.id) {
    if (linked.active && arguments.length === 0) id = 'trial';
    if (id === 'stimulus') id = 'implant';
    else if (id === 'spiral' && S.bank && arguments.length === 0) id = 'sound';
    else if (id === 'spiral' && Wv.show && arguments.length === 0) id = 'wave';
    closeMedia();
    showDialog();
    fill(
      'notes',
      select('notesSelect', notesIDs, id, 'Reference chapter') +
        '<div class="buttonline">' +
        btn('toSEM', 'Human stereocilia', 'main') +
        btn('toTEM', 'Ribbon TEM', 'main') +
        '</div>' +
        '<div id="chapter">' +
        (D.notes[id] || D.notes.help) +
        '</div>',
    );
    on('notesSelect', 'change', (e) => reference(e.target.value));
    click('toSEM', () => micrograph(0));
    click('toTEM', () => micrograph(1));
    for (let a of qa('#notes a')) {
      const raw = a.getAttribute('href'),
        name = raw.split('/').pop(),
        pid = name.replace(/\.md$/, '');
      if (/^https?:/i.test(raw)) {
        a.target = '_blank';
        a.rel = 'noreferrer noopener';
        continue;
      }
      if (name.endsWith('.md') && D.notes[pid])
        a.onclick = () => {
          reference(pid);
          return false;
        };
      else if (/^Human-/.test(name))
        a.onclick = () => {
          micrograph(name.endsWith('.jpg') ? 0 : 1);
          return false;
        };
      else if (name === 'calibrated-landmarks.csv')
        a.onclick = () => {
          save(name, D.calibration);
          return false;
        };
      else {
        a.replaceWith(document.createTextNode(a.textContent));
        continue;
      }
      a.setAttribute('href', '#');
    }
  }
  function switchMode() {
    const on = !linked.active;
    const same = linkedViews.some((r) => r[0] === S.id) && S.id !== 'compare';
    const target = same ? S.id : 'electrodes';
    configureNavigation(on);
    enter(target, same ? S.view : 0);
  }
  const linked = trialUI({
    root,
    go: enter,
    repaint: () => {
      S.dirty = true;
    },
    switchMode,
    toast,
    save,
    csv,
    notes: () => reference('trial'),
    sizeCanvas,
    describe(view, title, description) {
      if (S.tour >= 0 && view !== 'compare') {
        title = guided[S.tour][2];
        if (!['spiral', 'ribbon'].includes(view)) description = guided[S.tour][3];
      }
      if (molecular())
        description = 'This static molecular reference is shown alongside the trial’s cellular response.';
      return [title, description];
    },
    choose(k) {
      if (S.id === 'electrodes' && S.m) {
        S.m.choose(k);
        if ([2, 3].includes(S.view)) fit();
        S.dirty = true;
      }
    },
    moveProbe(index, recut) {
      S.hz = linked.hz;
      S.position = placeOf(index);
      if (S.id === 'section' && recut && S.m) enter('section', S.view, S.tour);
      if (S.id === 'population' && S.m) {
        S.m.select(Math.floor(index / 9));
        if (S.view !== 0) fit();
      }
      S.dirty = true;
    },
    newArray(cfg) {
      if (!S.m || (S.m.layout.length === cfg.length && S.m.layout.offset === cfg.offset)) return;
      const old = S.m;
      S.m = factories.electrodes({ length: cfg.length, offset: cfg.offset, contact: cfg.contact });
      dispose(old);
      world.add(S.m.root);
      preset(S.view, false);
      if (S.fallback) fallback();
      panel();
    },
  });
  function configureNavigation(on) {
    linked.enable(on);
    txt('modeSwitch', on ? 'Bench tests' : 'Shared trial');
    $('modeSwitch').title = on
      ? 'Open independent tests and reference data'
      : 'Return to the unified simulation';
    lab.classList.toggle('unified', on);
    const chapters = on
      ? [['Shared trial', linkedViews.map((r) => r[0])]]
      : pathsThroughLab.map(([name, ids]) => [name, ids.filter((id) => byId.has(id))]);
    chapters[0][1].unshift('live');
    const label = (id) => id === 'live' ? 'Live cochlea' : (on ? linkedViews.find((r) => r[0] === id)[1] : stepName(id));
    fill(
      'nav',
      xp(
        chapters.map(
          ([name, ids]) =>
            '<div role="group" aria-label="' +
            name +
            '">' +
            xp(ids.filter(id=> !on||!['population','electrodes','spiral'].includes(id)).map((id) => '<button data-id="' + id + '">' + label(id) + '</button>')) +
            '</div>',
        ),
      ),
    );
    for (const el of qa('#nav button')) el.onclick = () => openChapter(el.dataset.id);
    fill(
      'chapters',
      xp(
        chapters.map(
          ([name, ids]) =>
            '<optgroup label="' +
            name +
            '">' +
            xp(
              ids.map(
                (id) =>
                  (on && ['population','electrodes','spiral'].includes(id)?'<option hidden value="':'<option value="') +
                  id +
                  '">' +
                  (id === 'stimulus' ? 'Spread' : id === 'compare' ? 'Compare' : label(id)) +
                  '</option>',
              ),
            ) +
            '</optgroup>',
        ),
      ),
    );
  }
  function start() {
    $('sources').setAttribute('aria-label', 'Sources and methods');
    click('sources', () => {
      if (!live?.active) return reference();
      $('lcMethods').open = true;
      $('lcMethods').scrollIntoView({ block: 'center' });
    });
    click('dismiss', () => $('modal').close());
    on('modal', 'close', () => {
      closeMedia();
      $('notes').replaceChildren();
    });
    click('modeSwitch', switchMode);
    on('chapters', 'change', (e) => openChapter(e.target.value));
    click('quitTour', () => goTour(-1));
    click('enlarge', expandLab);
    click('startTour', () => goTour(0));
    for (const link of document.querySelectorAll('[data-lab-link]')) {
      link.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        if (link.hash !== location.hash) history.pushState(null, '', link.hash);
        followLink(false);
      });
    }
    on('modal', 'click', (e) => {
      if (e.target !== $('modal')) return;
      let b = $('modal').getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        $('modal').close();
    });
    document.addEventListener('keydown', (e) => {
      // Let search, theme controls and the rest of the page keep their shortcuts.
      if (!e.composedPath().includes(lab) && !S.focus && !lab.classList.contains('expanded')) return;
      if ($('modal').open || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === 'Escape') {
        if (S.focus) focus();
        else if (lab.classList.contains('expanded')) expandLab();
        else closeStatus();
        return;
      }
      // Shadow events are retargeted to the lab. Keep native keyboard controls intact.
      const control = e.composedPath()[0];
      if (
        /INPUT|SELECT|TEXTAREA/.test(control.tagName) ||
        (/BUTTON|SUMMARY/.test(control.tagName) && e.key === ' ')
      )
        return;
      if (live?.active) {
        if (e.key === ' ') {
          e.preventDefault();
          live.toggle();
        }
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (linked.active) linked.play(!linked.playing);
        else if (S.id === 'sound' || S.bank) soundPlay();
        else if ($('run')) playPause();
      }
      if (e.key === 'r' || e.key === 'R') fit();
      if (e.key === 'f' || e.key === 'F') focus();
      if (e.key === 'l' || e.key === 'L') $('lab')?.click();
      if (e.key === '?' || e.key === 'h') reference('help');
      if (S.m) {
        if (e.key === '+' || e.key === '=') zoom(0.77);
        if (e.key === '-') zoom(1.3);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          orbit.yaw += e.key === 'ArrowLeft' ? 0.1 : -0.1;
          S.dirty = true;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          orbit.el = P.clamp(orbit.el + (e.key === 'ArrowDown' ? -0.1 : 0.1), -1.57, 1.57);
          S.dirty = true;
        }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (osc) endTone();
        if (AC.playing) soundStop();
      }
    });
    window.addEventListener('resize', resize);
    new ResizeObserver(resize).observe(stage);
    document.fonts.ready.then(resize);
    followLink(true);
    window.addEventListener('hashchange', () => followLink(false));
    requestAnimationFrame(frame);
  }
  start();
}
