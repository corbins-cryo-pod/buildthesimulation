import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {anatomyFromURL, anatomySearch, entries, lengthLabel, scaleBar} from './catalog.js';
import {prepareModel} from './model.js';
import {createRelief} from './relief.js';

export function mountAnatomy(host) {
  const $ = selector => host.querySelector(selector);
  const canvas = $('canvas'), status = $('[data-status]'), bar = $('[data-bar]');
  const range = $('input'), reset = $('[data-reset]'), ruler = $('[data-ruler]');
  const isolate = $('[data-isolate]'), all = $('[data-all]'), legend = $('.ma-legend');
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera();
  const ray = new THREE.Raycaster(), point = new THREE.Vector2();
  const markers = [...host.querySelectorAll('circle')], line = $('line');
  const abort = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, {signal: abort.signal});
  const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
  let entry, requested, model, controls, renderer, relief, pending, frame, isolation, measuring, start;
  let extent = 1, points = [];
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    controls = new OrbitControls(camera, canvas);
    controls.minZoom = .4;
    controls.maxZoom = 60;
    controls.zoomToCursor = true;
    controls.addEventListener('change', redraw);
  } catch {
    status.textContent = '3D needs WebGL 2. The structure guide and references are still available.';
    range.disabled = reset.disabled = ruler.disabled = true;
  }

  function redraw() {
    if (!frame && renderer && !abort.signal.aborted) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !model) return;
    (relief ?? renderer).render(scene, camera);
    const scale = scaleBar((camera.right - camera.left) / camera.zoom / width, Math.min(155, width * .29));
    bar.style.width = scale.width + 'px';
    bar.textContent = scale.label;
    bar.hidden = false;
    // Project the 3D endpoints again after every orbit. The readout remains
    // the Euclidean separation in model coordinates, even when end-on.
    markers.forEach((circle, i) => {
      circle.style.display = points[i] ? 'block' : 'none';
      if (!points[i]) return;
      const p = points[i].clone().project(camera);
      const x = (1 + p.x) * width / 2, y = (1 - p.y) * height / 2;
      circle.setAttribute('cx', x);
      circle.setAttribute('cy', y);
      line.setAttribute('x' + (i+1), x);
      line.setAttribute('y' + (i+1), y);
    });
    line.style.display = points.length === 2 ? 'block' : 'none';
  }
  function resize() {
    if (!renderer || !model) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const pitch = extent * 1.31 / Math.min(w, h);
    renderer.setSize(w, h, false);
    // Avoid extra multisample and depth buffers on phones and large canvases.
    if (canvas.width * canvas.height <= 2000000 && matchMedia('(pointer: fine)').matches) {
      relief ??= createRelief(renderer);
    } else {
      relief?.dispose();
      relief = null;
    }
    Object.assign(camera, {left: -pitch*w/2, right: pitch*w/2, top: pitch*h/2, bottom: -pitch*h/2,
      near: .01 * extent, far: 9 * extent});
    camera.updateProjectionMatrix();
    redraw();
  }
  function measureMode(on) {
    measuring = on;
    points = [];
    pressed(ruler, on);
    canvas.classList.toggle('measuring', on);
    if (renderer) status.textContent = on ? 'Select a first surface point.' : '';
    redraw();
  }
  function focus(index, only = false) {
    const selection = model.plate.structures[index];
    isolation = !!selection && only;
    model.focus(index, isolation);
    pressed(isolate, isolation);
    isolate.disabled = !selection || !renderer;
    all.disabled = !selection;
    for (const [i, button] of [...legend.children].entries()) pressed(button, i === index);
    $('[data-detail]').textContent = selection ? selection.join(' · ') :
      'Select a structure on the model or in this list. Isolate it to see what lies behind its neighbors.';
    measureMode(false);
  }
  function home() {
    if (!model) return;
    range.value = 100;
    $('output').textContent = '100%';
    model.slice(1);
    focus(-1);
    const span = model.bounds.getSize(new THREE.Vector3());
    extent = Math.max(...span.toArray());
    $('[data-span]').textContent = 'Longest axis · ' + lengthLabel(extent);
    if (!renderer) return;
    model.bounds.getCenter(controls.target);
    camera.position.set(.24,.17,1).multiplyScalar(3 * extent).add(controls.target);
    camera.zoom = 1;
    controls.update();
    resize();
  }
  function inspect(e) {
    if (!start || !model || start.id !== e.pointerId || !e.isPrimary || e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    start = null;
    point.set((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
    camera.updateMatrixWorld();
    ray.setFromCamera(point, camera);
    const hit = model.pick(ray);
    if (measuring) {
      if (!hit) { status.textContent = 'Pick a visible surface.'; return; }
      if (points.length === 2) points = [];
      points.push(hit.point);
      status.textContent = points.length === 1 ? 'Select the second point.' :
        lengthLabel(points[0].distanceTo(points[1])) + ' · 3D distance';
      redraw();
    } else {
      focus(hit?.index === model.active ? -1 : hit?.index ?? -1);
    }
  }

  async function show(next) {
    pending?.abort();
    requested = next;
    const request = pending = new AbortController();
    host.setAttribute('aria-busy', 'true');
    if (renderer) status.textContent = 'Loading ' + next.label + '…';
    try {
      const {model: replacement, tissue} = await prepareModel(next, request.signal);
      if (request.signal.aborted) { replacement.dispose(); return; }
      const {plate} = replacement;
      model?.dispose();
      model = replacement;
      entry = next;
      scene.add(model.root);
      const query = anatomySearch(entry);
      history.replaceState(history.state, '', query);
      $('[data-room]').href = '/simulations/crystal-palace/' + query;
      $('[data-electric]').href = '/simulations/crystal-palace/fields/?anatomy=' + entry.key;
      for (const el of host.querySelectorAll('[data-tissue]')) pressed(el, el.dataset.tissue === entry.key);
      for (const el of host.querySelectorAll('[data-level]')) pressed(el, Number(el.dataset.level) === entry.level);
      $('[data-number]').textContent = 'Plate ' + String(entries.indexOf(entry) + 1).padStart(2, '0') + ' / 12';
      $('[data-title]').textContent = plate.title;
      $('[data-description]').textContent = plate.description;
      $('[data-intro]').textContent = tissue.intro;
      $('[data-sources]').replaceChildren(...tissue.sources.map(([label, url]) => {
        const li = document.createElement('li'), a = document.createElement('a');
        a.href = url;
        a.textContent = label;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        li.append(a);
        return li;
      }));
      legend.replaceChildren(...plate.structures.map(([name], i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = name;
        const tint = new THREE.Color().fromBufferAttribute(model.root.children[i].geometry.attributes.color, 0);
        el.style.setProperty('--dye', '#' + tint.getHexString());
        el.onclick = () => focus(model.active === i ? -1 : i, isolation);
        return el;
      }));
      home();
    } catch (error) {
      if (!request.signal.aborted) {
        status.textContent = 'Could not open ' + next.label + '. Select it again to retry.';
        console.warn('Anatomy atlas', error);
      }
    } finally {
      if (request === pending) {
        requested = null;
        host.removeAttribute('aria-busy');
      }
    }
  }
  listen(host, 'click', e => {
    const el = e.target.closest('[data-tissue],[data-level]');
    if (!el) return;
    const current = requested ?? entry;
    const key = el.dataset.tissue ?? current?.key ?? 'retina';
    const level = Number(el.dataset.level ?? current?.level ?? 0);
    show(entries.find(item => item.key === key && item.level === level));
  });
  listen(range, 'input', () => {
    if (!model) return;
    model.slice(range.valueAsNumber / 100);
    $('output').textContent = range.value + '%';
    measureMode(false);
  });
  listen(reset, 'click', home);
  listen(isolate, 'click', () => focus(model.active, !isolation));
  listen(all, 'click', () => focus(-1));
  listen(ruler, 'click', () => measureMode(!measuring));
  if (controls) {
    listen(canvas, 'pointerdown', e => {
      start = e.isPrimary ? {id: e.pointerId, x: e.clientX, y: e.clientY} : null;
    });
    listen(canvas, 'pointermove', e => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) start = null;
    });
    listen(canvas, 'pointerup', inspect);
    listen(canvas, 'pointercancel', () => { start = null; });
    listen(canvas, 'webglcontextlost', () => { status.textContent = 'Graphics paused. Waiting for WebGL.'; });
    listen(canvas, 'webglcontextrestored', () => measureMode(false));
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  listen(window, 'pagehide', e => {
    if (e.persisted) return;
    abort.abort();
    pending?.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    controls?.dispose();
    relief?.dispose();
    model?.dispose();
    renderer?.dispose();
  });
  show(anatomyFromURL(location.search) ?? entries[0]);
}
