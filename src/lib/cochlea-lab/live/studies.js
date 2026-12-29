// Inline models share the live clock and one WebGL renderer. A section
// releases its scene when it leaves the viewport, keeping its camera state.
import * as T from 'three';
import lightRig from '../light.js';
import { D } from '../data.js';
import { placeOf } from '../science/trial.js';
import { lesionWeight } from '../science/hearing.js';
import { band, frequency } from './model.js';

const chapters = [
  ['ossicles', 'Middle ear', 'Follow the eardrum, malleus, incus and stapes to the oval window.'],
  ['section', 'Cross-section', 'The cut follows the selected fiber along the cochlear duct.'],
  ['corti', 'Hair cells', 'Inspect the inner and outer rows of the organ of Corti and their nerve endings.'],
  ['bundle', 'Hair bundle', 'Follow the staircase of stereocilia down to the tip links.'],
  ['ribbon', 'Ribbon synapse', 'Inspect the vesicles, calcium channels and auditory nerve ending.'],
];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const soft = (x, a) => x / (a + Math.abs(x));

// Projection scales match the short-trial replay. All panels use one
// sample, including when the live instrument is paused or scrolled away.
export function studyFrame({ history, selected, config }) {
  const j = band(selected),
    hz = frequency(selected);
  const at = (name, i = j) => history.plane(name)?.[i] ?? 0;
  const bm = at('bm'),
    open = at('open'),
    rate = at('release'),
    s = at('stapes', 0);
  const trial = {
    timeMs: history.cursor / 1000,
    pressure: soft(Math.abs(at('sound', 0)), 0.014),
    stapes: soft(s, 0.4),
    bm: soft(bm, 15),
    bundle: soft(at('shear'), 45),
    open,
    ohc: config.condition === 'healthy' ? 1 : 1 - (1 - config.ohc) * lesionWeight(hz, config),
    releasePhase: at('phase'),
    release: Math.min(1, rate / 180),
    calcium: at('calcium'),
  };
  return {
    trial,
    hz,
    place: placeOf(selected),
    readouts: {
      ossicles: 'Stapes  ' + s.toFixed(2) + ' nm',
      section: Math.round(hz).toLocaleString('en-US') + ' Hz  ·  ' + bm.toFixed(2) + ' nm',
      corti: 'Inner cell  ' + at('receptor').toFixed(2) + ' mV',
      bundle: 'Open  ' + (100 * open).toFixed(1) + '%',
      ribbon: 'Release  ' + rate.toFixed(1) + ' /s',
    },
  };
}

export function mountStudies(container, { openStudy, loadModel, dispose, sample, goTop }) {
  let renderer,
    active = false,
    failed = false,
    busy = false,
    request = 0,
    previous = -Infinity,
    lastCursor;
  const cards = [];
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(),
    light = lightRig(scene);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const card = cards.find((k) => k.stage === entry.target);
      card.visible = entry.isIntersecting;
      if (!card.visible) release(card);
    }
    schedule();
  });
  function release(card) {
    if (card.m) {
      scene.remove(card.m.root);
      dispose(card.m);
      card.m = null;
    }
    card.dirty = true;
  }
  function fallback(card) {
    release(card);
    card.failed = true;
    card.img.hidden = false;
    card.bar.textContent = '';
    card.bar.style.width = '0';
    card.canvas.hidden = true;
    card.controls.hidden = true;
    card.layers.hidden = true;
    card.note.textContent = 'Reference plate · Interactive rotation requires WebGL 2.';
  }
  function prepareRenderer() {
    if (renderer || failed) return;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) {
      failed = true;
      return;
    }
    renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0, 0);
    canvas.addEventListener('webglcontextlost', () => {
      failed = true;
      for (const card of cards) fallback(card);
    });
  }
  const size = new ResizeObserver((entries) => {
    for (const entry of entries) cards.find((k) => k.stage === entry.target).dirty = true;
    schedule();
  });
  function cameraView(card, reset) {
    const { m } = card;
    const v = m.views[card.index];
    if (reset || !card.orbit) {
      const dir = new T.Vector3(...v.dir).normalize();
      card.orbit = { yaw: Math.atan2(dir.x, dir.z), el: Math.asin(dir.y), zoom: 1 };
      card.flags = Object.fromEntries(
        m.layers.map((l) => [l.id, v.show?.includes(l.id) || (!v.hide?.includes(l.id) && l.on !== false)]),
      );
    }
    const molecular = ['bundle', 'ribbon'].includes(card.id) ? m.views.at(-1) : null;
    card.molecule = v === molecular;
    const checks = m.layers
      .filter((l) => !molecular || molecular.show.includes(l.id) === card.molecule)
      .map((l) => {
        const label = document.createElement('label'),
          control = document.createElement('input');
        label.title = l.info || l.name;
        control.type = 'checkbox';
        control.checked = card.flags[l.id];
        control.onchange = () => {
          card.flags[l.id] = control.checked;
          apply();
        };
        label.append(control, l.name);
        return label;
      });
    function apply() {
      m.root.traverse((o) => {
        const key = o.userData.layer;
        if (Object.hasOwn(card.flags, key)) o.visible = card.flags[key];
      });
      card.dirty = true;
      schedule();
    }
    card.list.replaceChildren(...checks);
    apply();
  }
  async function prepare(card, place) {
    if (busy) return;
    busy = true;
    try {
      prepareRenderer();
      if (failed) {
        fallback(card);
        return;
      }
      const factory = (await loadModel[card.id]()).default;
      if (!active || !card.visible) return;
      card.m = factory({ place, hz: frequency(sample().selected) });
      card.place = place;
      card.views.replaceChildren(...card.m.views.map((v, i) => new Option(v.name, i)));
      card.views.value = card.index;
      cameraView(card, false);
      card.controls.hidden = false;
      card.layers.hidden = false;
      card.note.textContent = '';
    } catch (error) {
      console.warn('Model unavailable', card.id, error);
      fallback(card);
    } finally {
      busy = false;
      schedule();
    }
  }
  function paint(card, frame) {
    const { canvas, stage, m, index, orbit } = card;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const d = Math.min(1.5, window.devicePixelRatio || 1, 1300 / w);
    const width = Math.round(w * d),
      height = Math.round(h * d);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    if (renderer.domElement.width !== width || renderer.domElement.height !== height)
      renderer.setSize(width, height, false);
    const v = m.views[index],
      z = (v.span * Math.max(1, (1.42 * h) / w)) / orbit.zoom;
    const r = Math.max(2.5 * m.views[0].span, 3 * z);
    camera.left = (-z * w) / (2 * h);
    camera.right = -camera.left;
    camera.top = z / 2;
    camera.bottom = -z / 2;
    camera.near = 0.00001 * r;
    camera.far = 5 * r;
    const target = new T.Vector3(...v.target);
    const { yaw, el } = orbit;
    camera.position
      .set(Math.cos(el) * Math.sin(yaw), Math.sin(el), Math.cos(el) * Math.cos(yaw))
      .multiplyScalar(r * 1.8)
      .add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    light(camera);
    const state = {
      active: false,
      phase: 0,
      level: 0,
      drive: 0,
      hz: frame.hz,
      pair: card.id === 'bundle' && index === 2,
    };
    if (!card.molecule) state.trial = frame.trial;
    m.step?.(frame.trial.timeMs / 1000, state);
    m.prepareCamera?.(camera, h);
    scene.add(m.root);
    renderer.render(scene, camera);
    scene.remove(m.root);
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, width, height);
    c.drawImage(renderer.domElement, 0, 0);
    card.img.hidden = true;
    canvas.hidden = false;
    const approx = (z / h) * Math.min(92, 0.22 * w),
      p = 10 ** Math.floor(Math.log10(approx));
    const unit = p * (approx / p >= 5 ? 5 : approx / p >= 2 ? 2 : 1);
    const nm = m.unit === 'µm' && unit < 0.01;
    card.bar.style.width = (unit * h) / z + 'px';
    card.bar.textContent = +(nm ? unit * 1000 : unit).toPrecision(3) + ' ' + (nm ? 'nm' : m.unit);
    card.dirty = false;
  }
  function schedule() {
    if (active && !request && cards.some((k) => k.visible)) request = requestAnimationFrame(tick);
  }
  function tick(time) {
    request = 0;
    if (!active || document.hidden) return;
    if (time - previous < 55) {
      schedule();
      return;
    }
    previous = time;
    const current = sample(),
      frame = studyFrame(current);
    for (const card of cards) {
      if (!card.visible) continue;
      const shown = card.hold || frame;
      card.meter.textContent = card.molecule ? 'Molecular reference' : shown.readouts[card.id];
      if (card.failed) continue;
      if (card.id === 'section' && card.m && card.place !== shown.place) release(card);
      if (!card.m) {
        if (!busy) prepare(card, shown.place);
        continue;
      }
      if ((card.hold || lastCursor === frame.trial.timeMs || card.molecule) && !card.dirty) continue;
      try {
        paint(card, shown);
      } catch (e) {
        console.warn('Section unavailable', card.id, e);
        fallback(card);
      }
    }
    lastCursor = frame.trial.timeMs;
    schedule();
  }
  document.addEventListener('visibilitychange', schedule);
  for (const [id, title, description] of chapters) {
    const s = document.createElement('section');
    s.className = 'lc-study';
    s.dataset.study = id;
    s.innerHTML =
      '<div class="lc-figure"><img alt=""><canvas hidden tabindex="0"></canvas><span class="lc-bar"></span><span class="lc-fallback"></span></div>' +
      '<div class="lc-study-body"><h2></h2><p></p><output></output>' +
      '<div class="lc-study-controls" hidden><select></select><div class="lc-row"><button data-local="out">−</button><button data-local="in">+</button><button data-local="reset">Reset</button><button data-local="hold">Freeze</button></div></div>' +
      '<details hidden><summary>Layers</summary><div></div></details>' +
      '<div class="lc-row lc-study-links"><button data-local="trial">Detailed trial →</button><button data-local="top">Live cochlea ↑</button></div></div>';
    const $ = (q) => s.querySelector(q);
    $('h2').textContent = title;
    $('p').textContent = description;
    const card = {
      id,
      stage: $('.lc-figure'),
      img: $('img'),
      canvas: $('canvas'),
      meter: $('output'),
      views: $('select'),
      index: 0,
      controls: $('.lc-study-controls'),
      layers: $('details'),
      list: $('details div'),
      bar: $('.lc-bar'),
      note: $('.lc-fallback'),
      dirty: true,
    };
    card.img.alt = title;
    card.img.loading = 'lazy';
    card.img.src = D.stills[id];
    card.canvas.setAttribute('aria-label', title + ' · Drag or use the arrow keys to turn the model.');
    card.views.setAttribute('aria-label', title + ' view');
    card.views.onchange = () => {
      if (!card.m) return;
      card.index = +card.views.value;
      cameraView(card, true);
    };
    const btn = (key) => $('[data-local="' + key + '"]');
    const zoom = (f) => {
      if (card.orbit) {
        card.orbit.zoom = clamp(card.orbit.zoom * f, 0.5, 16);
        card.dirty = true;
      }
    };
    for (const [key, label, k] of [
      ['in', 'Zoom in', 1.4],
      ['out', 'Zoom out', 1 / 1.4],
    ]) {
      btn(key).setAttribute('aria-label', label + ' · ' + title);
      btn(key).onclick = () => zoom(k);
    }
    btn('reset').onclick = () => {
      if (card.m) cameraView(card, true);
    };
    btn('hold').onclick = () => {
      card.hold = card.hold ? null : studyFrame(sample());
      btn('hold').textContent = card.hold ? 'Resume' : 'Freeze';
      card.dirty = true;
    };
    btn('trial').onclick = () => openStudy(id, card.index);
    btn('top').onclick = goTop;
    let drag;
    const rotate = (x, y) => {
      card.orbit.yaw += x;
      card.orbit.el = clamp(card.orbit.el + y, -1.565, 1.565);
      card.dirty = true;
    };
    card.canvas.onpointerdown = (e) => {
      card.canvas.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY];
    };
    card.canvas.onpointermove = (e) => {
      if (drag) {
        rotate((drag[0] - e.clientX) * 0.009, (e.clientY - drag[1]) * 0.009);
        drag = [e.clientX, e.clientY];
      }
    };
    card.canvas.onlostpointercapture = () => {
      drag = null;
    };
    card.canvas.onkeydown = (e) => {
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        rotate(
          e.key === 'ArrowLeft' ? 0.1 : e.key === 'ArrowRight' ? -0.1 : 0,
          e.key === 'ArrowUp' ? 0.1 : e.key === 'ArrowDown' ? -0.1 : 0,
        );
      } else if (e.key === '+' || e.key === '=') zoom(1.4);
      else if (e.key === '-') zoom(1 / 1.4);
    };
    cards.push(card);
    container.append(s);
    observer.observe(card.stage);
    size.observe(card.stage);
  }
  return {
    show(value) {
      active = value;
      if (!value) {
        for (const card of cards) release(card);
        renderer?.dispose();
        renderer = null;
      } else schedule();
    },
  };
}
