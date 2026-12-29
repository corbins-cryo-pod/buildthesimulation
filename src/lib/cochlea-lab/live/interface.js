import { IMPLANT_PROFILES } from '../../cochlear/implants.js';
import { arrayOptions } from '../science/array.js';
import { mountStudies } from './studies.js';
import { SignalWindow, Playback } from '../../sensory/stream.js';
import { leadAt, record, recordingCSV } from '../../sensory/recording.js';
import { makeScope, context, overview } from '../../sensory/scope.js';
import { D, prepare } from '../data.js';
import { FIBERS, fiberName, cellName, fiberAt, usesCurrent } from '../science/trial.js';
import { band, traits, tags, groupNames, frequency, initial, sweepHz, populationCSV } from './model.js';
import { anatomy, pointAt } from './anatomy.js';
import { createScene, colors } from './scene.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const bound = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function representative(i, group) {
  const start = i - (i % 9);
  for (let j = start; j < start + 9; j++) if (traits(j).group === group) return j;
}
function analog(canvas, history, id, windowMs) {
  const setup = context(canvas);
  if (!setup || !history.started) return;
  const { ctx: c, w, h } = setup;
  c.clearRect(0, 0, w, h);
  c.font = '10px ui-monospace,Consolas,monospace';
  c.textBaseline = 'middle';
  const b = band(id),
    end = history.cursor,
    start = end - windowMs * 1000;
  const lines = [
    ['bm', 'Motion', 'nm', '#85c2ec'],
    ['receptor', 'IHC rise', 'mV', '#f0ad77'],
    ['release', 'Release', '/s', '#89dfc3'],
  ];
  lines.forEach(([signal, label, unit, ink], index) => {
    const mid = (h * (index + 0.5)) / 3,
      baseline = signal === 'bm' ? mid : mid + h * 0.09;
    const xs = [],
      ys = [];
    let peak = 0;
    history.samples(signal, b, start, (t, v) => {
      xs.push(63 + ((w - 140) * (t - start)) / (end - start));
      ys.push(v);
      peak = Math.max(peak, Math.abs(v));
    });
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.fillText(label, 9, mid);
    c.textAlign = 'right';
    c.fillText((peak >= 100 ? peak.toFixed(0) : peak.toFixed(1)) + ' ' + unit, w - 8, mid);
    c.strokeStyle = '#aaccc638';
    c.beginPath();
    c.moveTo(63, baseline);
    c.lineTo(w - 77, baseline);
    c.stroke();
    c.beginPath();
    const s = peak < 0.0001 ? 0 : (h * (signal === 'bm' ? 0.12 : 0.2)) / peak;
    for (let i = 0; i < xs.length; i++) c.lineTo(xs[i], baseline - ys[i] * s);
    c.strokeStyle = ink;
    c.lineWidth = 1.1;
    c.stroke();
  });
}
export function mountLive(host, { save, toast, openFiber, openStudy, loadModel, dispose }) {
  const $ = (key) => host.querySelector('#lc' + key);
  const all = (attr) => [...host.querySelectorAll('[' + attr + ']')];
  const set = (key, value) => {
    if ($(key).textContent !== value) $(key).textContent = value;
  };
  const on = (key, fn) => ($(key).onclick = fn);
  const config = { ...initial, muted: [], arrayId: 'reference' };
  const layers = { shell: true, nerves: true, somas: true, hair: true, array: false };
  const profiles = [
    { id: 'reference', name: 'Reference', channelCount: 16, nominalInsertionMm: 22 },
    ...IMPLANT_PROFILES,
  ];
  const profile = () => profiles.find((p) => p.id === config.arrayId);

  let pinnedArray = null;
  const studies = mountStudies($('Studies'), {
    openStudy,
    loadModel,
    dispose,
    sample: () => ({ history, selected, config }),
    goTop: () => host.scrollIntoView({ block: 'start' }),
  });
  on('Compare', () => openStudy('compare'));
  on('Down', () => $('Studies').scrollIntoView({ block: 'start' }));
  let selected = fiberAt(1000),
    active = 0,
    labels = true,
    windowMs = 100,
    clip = null;
  let history = new SignalWindow(FIBERS),
    clock = new Playback(history, 0.125);
  let geometry,
    scene,
    alive,
    worker,
    revision = 0,
    pending = 0,
    booting = false;
  let visible = false,
    running = false,
    dirty = true,
    prevPaint = -100,
    lastUI = -200,
    delay = false;
  let requestId,
    stopAt = null,
    restartAfterLoad = null,
    rows = [],
    probes = [],
    mode = 'whole',
    hot = 0;
  const refresh = () => {
    dirty = true;
  };
  const scope = makeScope($('Scope'), pick);
  $('Mini').onclick = (e) => {
    const i = Math.floor(((e.offsetY - 4) * rows.length) / ($('Mini').clientHeight - 8));
    if (rows[i]) select(rows[i].id);
  };
  function fillRows(ids) {
    rows = ids.map((id) => ({ id, label: fiberName(id), detail: fmt(frequency(id)) }));
    refresh();
  }
  function across() {
    const ids = Array.from({ length: 32 }, (_, i) =>
      representative(Math.floor(((i + 0.5) / 32) * 3500) * 9, i % 16 === 10 ? 2 : i % 8 === 5 ? 1 : 0),
    );
    ids[Math.floor((selected * 32) / FIBERS)] = selected;
    fillRows(ids);
  }
  function describe() {
    const t = traits(selected);
    const state =
      alive && !alive[selected] ? ' • lost' : config.condition === 'implant' ? ' • electrical only' : '';
    set(
      'Focus',
      fiberName(selected) + ' · ' + cellName(selected) + ' · ' + fmt(frequency(selected)) + ' Hz' + state,
    );
    set(
      'Traits',
      cellName(selected) +
        ' supplies G' +
        String(Math.floor(selected / 9) * 9 + 1).padStart(5, '0') +
        '–' +
        String(Math.floor(selected / 9) * 9 + 9).padStart(5, '0') +
        '. ' +
        groupNames[t.group] +
        ' spontaneous class. Nominal drive ' +
        t.restingHz.toFixed(1) +
        ' events/s.',
    );
    $('ID').value = selected + 1;
  }
  function select(id) {
    selected = bound(Math.round(id), 0, FIBERS - 1);
    if (!rows.some((row) => row.id === selected)) {
      const ids = rows.map((row) => row.id);
      const closest = ids.reduce((a, b) => (Math.abs(a - selected) <= Math.abs(b - selected) ? a : b));
      ids[ids.indexOf(closest)] = selected;
      fillRows(ids.sort((a, b) => a - b));
    }
    describe();
    if (mode === 'soma' || mode === 'rows') scene?.preset(mode, selected);
    refresh();
  }
  function pick(event) {
    if (event.view !== undefined) view(event.view);
    else if (event.id !== undefined) select(event.id);
    else if (event.probe !== undefined) chooseProbe(event.probe);
    else if (event.contact !== undefined) {
      config.contact = event.contact;
      $('Contact').value = config.contact;
      select(geometry.contacts[event.contact].near.id);
      if (usesCurrent(config.condition)) reset();
      else options();
    }
  }
  function view(name) {
    if (name === 'rows') showLayer('hair', true);
    if (name === 'soma') showLayer('somas', true);
    if (name === 'soma' || name === 'rows') model(true);
    if (name === 'atlas' && !labels) {
      labels = true;
      scene?.setLabels(true);
      $('Labels').setAttribute('aria-pressed', 'true');
    }
    mode = name;
    for (const el of all('data-view')) el.setAttribute('aria-pressed', String(el.dataset.view === name));
    scene?.preset(name, selected);
    refresh();
  }
  for (const el of all('data-view')) el.onclick = () => view(el.dataset.view);
  on('Plus', () => scene?.zoom(1.5));
  on('Minus', () => scene?.zoom(1 / 1.5));
  on('Labels', () => {
    labels = !labels;
    scene?.setLabels(labels);
    $('Labels').setAttribute('aria-pressed', String(labels));
  });
  on('Find', () => {
    select(Number($('ID').value) - 1);
    view('soma');
  });
  $('ID').onkeydown = (e) => {
    if (e.key === 'Enter') $('Find').click();
  };
  on('Next', () => select((selected + 1) % FIBERS));
  on('Nearby', () => {
    const start = bound(selected - 16, 0, FIBERS - 32);
    fillRows(Array.from({ length: 32 }, (_, i) => start + i));
  });
  on('Across', across);
  on('Take', () => openFiber(selected));
  function place(id) {
    const point = Array.from(pointAt(geometry.soma, id));
    point[1] += 0.02;
    return { id, threshold: -18, lead: leadAt(geometry.soma, point) };
  }
  function siteBank() {
    for (const row of rows) row.lead ??= place(row.id).lead;
    return rows;
  }
  function chooseProbe(i) {
    active = i;
    $('Probe').replaceChildren(...probes.map((p, k) => new Option('E' + (k + 1), k)));
    $('Probe').value = active;
    $('Threshold').value = probes[i].threshold;
    set('ThresholdVal', probes[i].threshold + ' µV');
    $('Remove').disabled = probes.length <= 1;
    $('Add').disabled = probes.length >= 4;
    refresh();
  }
  on('Move', () => {
    if (!geometry) return;
    const threshold = probes[active].threshold;
    probes[active] = { ...place(selected), threshold };
    chooseProbe(active);
  });
  on('Add', () => {
    if (!geometry || probes.length >= 4) return;
    let id = selected;
    if (probes.some((p) => p.id === id)) {
      id = rows.find((r) => probes.every((p) => Math.abs(p.id - r.id) > 800))?.id ?? id;
    }
    probes.push(place(id));
    chooseProbe(probes.length - 1);
  });
  on('Remove', () => {
    if (probes.length > 1) {
      probes.splice(active, 1);
      chooseProbe(0);
    }
  });
  $('Probe').onchange = (e) => chooseProbe(+e.target.value);
  $('Threshold').oninput = (e) => {
    if (probes[active]) probes[active].threshold = +e.target.value;
    set('ThresholdVal', e.target.value + ' µV');
    refresh();
  };
  function pause(value) {
    clock.pause(value);
    $('Pause').classList.toggle('is-paused', !!value);
    set('Pause', value ? 'Play' : 'Pause');
    refresh();
  }
  function post(op, count = 1) {
    pending += count;
    worker.postMessage({ op, revision, count });
  }
  function fail(message) {
    pending = 0;
    running = false;
    pause(true);
    $('Loading').hidden = false;
    set('Loading', message);
    set('Status', geometry ? 'Change a control to retry.' : 'Reopen Live cochlea to retry.');
  }
  function ready() {
    if (running || !geometry || history.end < (stopAt ?? 100000)) return;
    running = true;
    clock.wall = null;
    $('Loading').hidden = true;
    $('All').disabled = $('Export').disabled = $('Events').disabled = $('Sites').disabled = false;
    refresh();
  }
  function startWorker() {
    worker = new Worker(new URL('./stream-worker.js', import.meta.url), { type: 'module' });
    const local = worker;
    worker.onerror = () => {
      if (local !== worker) return;
      worker.terminate();
      worker = null;
      fail('The live solver could not start. The other trial views remain available.');
    };
    worker.onmessage = ({ data }) => {
      if (data.revision !== revision) return;
      if (data.error) return fail(data.error);
      if (data.alive) {
        alive = data.alive;
        describe();
        return;
      }
      try {
        history.append(data.block);
        pending--;
        if (!running) {
          // Fill a real recording window before the first paint. It includes
          // events from the current run, not a screenshot or illustrative data.
          history.seek(history.end);
          ready();
        }
        if (stopAt !== null && clock.paused && history.end >= stopAt) {
          history.seek(stopAt);
          stopAt = null;
          refresh();
        }
      } catch (e) {
        fail(e.message);
      }
    };
  }
  function reset(single = false, opening = false) {
    set('Pitch', '…');
    options();
    if (!geometry && !opening) {
      // A control may change before the specimen finishes downloading.
      if (booting) restartAfterLoad = single;
      return;
    }
    // Stop queuing obsolete solves when controls change during initialization.
    if (worker && !running && pending > 0) {
      worker.terminate();
      worker = null;
    }
    revision++;
    if (!worker) startWorker();
    history = new SignalWindow(FIBERS, 550000);
    clock = new Playback(history, +$('Rate').value);
    pending = single ? 9 : 8;
    prevPaint = -100;
    lastUI = -200;
    running = false;
    alive = null;
    hot = 0;
    $('Loading').hidden = false;
    set(
      'Loading',
      usesCurrent(config.condition) ? 'Solving the contact field…' : 'Computing the first 100 ms…',
    );
    set('Status', 'Preparing traces…');
    set('Time', '0.000 s');
    for (const key of ['Scope', 'Analog', 'Mini']) {
      const el = $(key);
      el.getContext('2d', { willReadFrequently: true }).clearRect(0, 0, el.width, el.height);
    }
    $('All').disabled = $('Export').disabled = $('Events').disabled = $('Sites').disabled = true;
    stopAt = single ? 113000 : null;
    pause(single);
    if (single) {
      $('Range').value = '40';
      windowMs = 40;
    }
    worker.postMessage({
      op: 'start',
      revision,
      options: config,
      clip: config.signal === 'file' ? clip : null,
      fibers: usesCurrent(config.condition) ? D.fibers : null,
      count: pending,
      single,
    });
    refresh();
  }
  function update(now, full) {
    if (!geometry) return;
    const showPulse = layers.array;
    const sites = $('Style').value === 'sites';
    if ($('Model').checked)
      scene.render({
        history,
        selected,
        alive,
        probes,
        active,
        implant: showPulse,
        contact: config.contact,
        bank: sites ? siteBank() : null,
      });
    if (!running || !history.started) return;
    const traces = scope({
      history,
      rows,
      selected,
      probes,
      active,
      windowMs,
      colors,
      sites,
      raster: true,
    });
    if ($('Mini').clientWidth) overview($('Mini'), history, rows, selected, windowMs, colors);
    analog($('Analog'), history, selected, windowMs);
    const time = history.cursor;
    set('Time', (time / 1e6).toFixed(3) + ' s');
    if (now - lastUI < 115 && !full) return;
    lastUI = now;
    const p = probes[active],
      r = traces[active];
    if (r)
      set(
        'Hit',
        'E' +
          (active + 1) +
          ' near ' +
          fiberName(p.id) +
          ' · ' +
          p.lead.ids.length +
          ' sources. ' +
          r.marks.length +
          ' crossings in ' +
          windowMs +
          ' ms.',
      );
    if (config.condition === 'implant')
      set(
        'Pitch',
        config.train && config.amp > 0
          ? config.rate + ' pps'
          : history.blocks.some((b) => b.pulses.some((t) => t < time))
            ? '1 pulse'
            : 'Off',
      );
    else
      set(
        'Pitch',
        config.signal === 'sweep'
          ? fmt(sweepHz(time)) + ' Hz'
          : ['tone', 'modulated', 'chord'].includes(config.signal)
            ? fmt(config.hz) + ' Hz'
            : config.signal === 'silence'
              ? 'Quiet'
              : config.signal === 'click'
                ? '10 Hz'
                : config.spl + ' dB',
      );
    $('Seek').min = history.start;
    $('Seek').max = history.end;
    $('Seek').value = time;
    if (running) {
      hot = 0;
      for (let i = 0; i < FIBERS; i++) if (time - history.last[i] < 5000) hot++;
      set(
        'Status',
        clock.paused
          ? 'Paused · ' + fmt(hot) + ' active in 5 ms'
          : delay
            ? 'Computing · ' + fmt(hot) + ' active in 5 ms'
            : fmt(hot) + ' active in 5 ms',
      );
    }
  }
  let inView = true;
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    clock.wall = null;
    refresh();
  });
  observer.observe(host);
  let instrumentVisible = true;
  new IntersectionObserver(([entry]) => {
    instrumentVisible = entry.isIntersecting;
    refresh();
  }).observe(host.querySelector('.lc-deck'));
  function draw(now) {
    requestId = null;
    if (!visible) return;
    requestId = requestAnimationFrame(draw);
    if (document.hidden || !inView || host.getRootNode().getElementById('modal')?.open) {
      clock.wall = null;
      return;
    }
    if (!geometry) return;
    if (running && !clock.paused) {
      clock.tick(now);
      delay = history.cursor === history.end;
      if (history.end - history.cursor + pending * 16000 < 48000 && pending < 3) post('step', 3);
    }
    if (!instrumentVisible && !dirty) return;
    if (!dirty && (!running || clock.paused || now - prevPaint < ($('Style').value === 'sites' ? 48 : 24)))
      return;
    update(now, dirty);
    dirty = false;
    prevPaint = now;
  }
  on('Pause', () => {
    if (running) {
      stopAt = null;
      pause(!clock.paused);
    }
  });
  on('Now', () => {
    if (!running) return;
    history.seek(history.end);
    stopAt = null;
    pause(false);
  });
  on('Step', () => {
    if (!running) return;
    pause(true);
    const t = history.cursor + 5000;
    if (t > history.end) {
      stopAt = t;
      if (!pending) post('step');
    } else history.seek(t);
  });
  $('Seek').oninput = (e) => {
    if (!running) return;
    stopAt = null;
    pause(true);
    history.seek(+e.target.value);
    refresh();
  };
  $('Rate').onchange = (e) => {
    clock.speed = +e.target.value;
    clock.wall = null;
  };
  $('Range').onchange = (e) => {
    windowMs = +e.target.value;
    refresh();
  };
  $('Style').onchange = () => {
    $('Sites').hidden = $('Style').value !== 'sites';
    set('Heading', $('Sites').hidden ? '32 fibers' : '32 sites');
    refresh();
  };
  function showLayer(key, value) {
    layers[key] = value;
    host.querySelector('[data-layer="' + key + '"]').checked = value;
    scene?.refresh();
  }
  function model(on) {
    $('Model').checked = on;
    host.classList.toggle('lc-traces-only', !on);
    for (const el of all('data-layer')) el.disabled = !on;
    scene?.refresh();
    refresh();
  }

  for (const el of all('data-layer'))
    el.onchange = () => {
      const key = el.dataset.layer;
      showLayer(key, el.checked);
      if (key === 'array') pinnedArray = el.checked;
      if (
        (mode === 'soma' && key === 'somas' && !el.checked) ||
        (mode === 'rows' && key === 'hair' && !el.checked) ||
        ((mode === 'rows' || mode === 'soma') && el.checked && key !== 'nerves')
      )
        view('whole');
      if (!Object.values(layers).some(Boolean)) model(false);
    };
  $('Model').onchange = () => {
    if ($('Model').checked && !Object.values(layers).some(Boolean)) {
      for (const key of ['shell', 'hair', 'nerves', 'somas']) showLayer(key, true);
      view('whole');
    }
    model($('Model').checked);
  };
  function contacts() {
    const p = profile();
    config.contact = Math.min(config.contact, p.channelCount - 1);
    $('Contact').replaceChildren(
      ...Array.from({ length: p.channelCount }, (_, i) => new Option('C' + (i + 1), i)),
    );
    $('Contact').value = config.contact;
  }
  const compact = matchMedia('(max-width: 550px)');
  function arrayNames() {
    const short = ['Reference', 'CI622', 'CI632', 'FLEX28', 'SlimJ', 'Mid-Scala'];
    $('Array').replaceChildren(
      ...profiles.map((p, i) => {
        const long = p.name + ' · ' + p.channelCount + ' ch · ' + p.nominalInsertionMm + ' mm';
        const opt = new Option(compact.matches ? short[i] + ' · ' + p.channelCount + ' ch' : long, p.id);
        opt.title = long;
        return opt;
      }),
    );
    $('Array').value = config.arrayId;
  }
  arrayNames();
  compact.addEventListener('change', arrayNames);
  $('Array').onchange = () => {
    const id = $('Array').value;
    geometry?.useArray(id);
    Object.assign(config, arrayOptions(id));
    contacts();
    pinnedArray = true;
    showLayer('array', true);
    model(true);
    if (mode === 'soma' || mode === 'rows') view('whole');
    if (usesCurrent(config.condition)) reset();
    else options();
  };
  function options() {
    const current = usesCurrent(config.condition);
    if (pinnedArray === null && layers.array !== current) showLayer('array', current);
    for (const el of all('data-condition'))
      el.setAttribute('aria-pressed', String(el.dataset.condition === config.condition));
    $('Signal').disabled = config.condition === 'implant';
    $('Hz').disabled = $('Signal').disabled || !['tone', 'modulated', 'chord'].includes(config.signal);
    $('Spl').disabled = $('Signal').disabled || config.signal === 'silence';
    $('Baseline').disabled = $('Signal').disabled;
    $('Load').disabled = $('Signal').disabled;
    $('Pps').disabled = current && !config.train;
    set('Train', current && config.train ? 'Stop train' : 'Start train');
    set(
      'Stim',
      (current ? 'Contact ' + (config.contact + 1) + ' · ' : '') +
        profile().name +
        ' · ' +
        profile().nominalInsertionMm +
        ' mm. Biphasic, 40 µs per phase. ' +
        (current ? 'Amber marks pulse triggers.' : 'Current is off.'),
    );
    set(
      'Info',
      config.condition === 'implant'
        ? 'Electrical drive only. Sound and spontaneous arrivals are off.'
        : config.condition === 'residual'
          ? 'Edited hearing without electrical stimulation.'
          : config.condition === 'combined'
            ? 'Residual hearing and stimulation share the same fibers.'
            : 'Healthy hearing. The input runs silently.',
    );
    for (const [k, value] of [
      ['I', config.ihc],
      ['O', config.ohc],
      ['N', config.nerve],
    ])
      set(k + 'Val', Math.round(value * 100) + '%');
  }
  for (const el of all('data-condition'))
    el.onclick = () => {
      config.condition = el.dataset.condition;
      config.train = true;
      reset();
    };
  function stimulate(single) {
    if (config.amp === 0) {
      toast('Choose a current above zero for a pulse.');
      return;
    }
    if (!usesCurrent(config.condition))
      config.condition = config.condition === 'residual' ? 'combined' : 'implant';
    config.train = !single;
    reset(single);
  }
  on('Single', () => stimulate(true));
  on('Train', () => {
    if (usesCurrent(config.condition) && config.train) {
      config.train = false;
      reset();
    } else stimulate(false);
  });
  contacts();
  $('Contact').onchange = (e) => {
    config.contact = +e.target.value;
    if (geometry) select(geometry.contacts[config.contact].near.id);
    if (usesCurrent(config.condition)) reset();
  };
  $('Return').onchange = (e) => {
    config.mode = e.target.value;
    if (usesCurrent(config.condition)) reset();
  };
  for (const [k, key] of Object.entries({
    Hz: 'hz',
    Spl: 'spl',
    Amp: 'amp',
    Pps: 'rate',
    Lesion: 'lesionHz',
    Width: 'lesionOctaves',
    I: 'ihc',
    O: 'ohc',
    N: 'nerve',
  })) {
    const input = $(k);
    if (input.type === 'range') input.oninput = () => set(k + 'Val', input.value + '%');
    input.onchange = () => {
      let value = bound(+input.value, +input.min, +input.max);
      value = Math.round(value / (+input.step || 1)) * (+input.step || 1);
      input.value = value;
      config[key] = input.type === 'range' ? value / 100 : value;
      if (['Lesion', 'Width', 'I', 'O', 'N'].includes(k) && config.condition === 'healthy')
        config.condition = 'residual';
      if (!['Amp', 'Pps'].includes(k) || usesCurrent(config.condition)) reset();
    };
  }
  $('Baseline').onchange = (e) => {
    config.baseline = e.target.checked;
    reset();
  };
  $('Signal').onchange = (e) => {
    if (e.target.value === 'file') {
      e.target.value = config.signal;
      $('File').click();
      return;
    }
    config.signal = e.target.value;
    reset();
  };
  on('Load', () => $('File').click());
  $('File').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 32000000) throw Error('Choose a file smaller than 32 MB.');
      const ctx = new OfflineAudioContext(1, 1, 32000);
      const pcm = await ctx.decodeAudioData(await file.arrayBuffer());
      const audio = new Float32Array(Math.min(32000 * 30, pcm.length));
      for (let k = 0; k < pcm.numberOfChannels; k++) {
        const values = pcm.getChannelData(k);
        for (let i = 0; i < audio.length; i++) audio[i] += values[i] / pcm.numberOfChannels;
      }
      const rms = Math.sqrt(audio.reduce((s, x) => s + x * x, 0) / audio.length);
      if (!(rms > 0)) throw Error('No sound in this clip.');
      for (let i = 0; i < audio.length; i++) audio[i] /= rms * Math.SQRT2;
      clip = audio;
      config.signal = 'file';
      $('Signal').value = 'file';
      if (config.condition === 'implant') config.condition = 'combined';
      reset();
      toast('Looping ' + (audio.length / 32000).toFixed(2) + ' seconds · ' + file.name);
    } catch (e) {
      toast(e.message);
    }
    $('File').value = '';
  };
  on('Export', () => {
    const rows = probes.map((p) => record(history, p.lead, windowMs * 1000, p.threshold));
    save('cochlea-voltage.csv', recordingCSV(rows, history.start));
  });
  on('All', () => save('cochlea-population.csv', populationCSV(history, alive, windowMs)));
  on('Sites', () => {
    const bank = siteBank().map((row) =>
      record(history, row.lead, windowMs * 1000, probes[active].threshold),
    );
    save(
      'cochlea-32-contacts.csv',
      recordingCSV(
        bank,
        history.start,
        rows.map((row) => row.label),
      ),
    );
  });
  on('Events', () => {
    const lines = [];
    for (const { id } of rows)
      history.visit(id, history.cursor - windowMs * 1000, history.cursor, (t, k) =>
        lines.push([t, fiberName(id), cellName(id), frequency(id).toFixed(3), tags[k]]),
      );
    lines.sort((a, b) => a[0] - b[0]);
    save(
      'cochlea-spikes.csv',
      ['time_us,fiber,inner_hair_cell,characteristic_Hz,trigger', ...lines.map((r) => r.join(','))].join(
        '\n',
      ) + '\n',
    );
  });
  async function boot() {
    if (booting || geometry) return;
    booting = true;
    try {
      restartAfterLoad = null;
      if (!usesCurrent(config.condition)) reset(false, true);
      else restartAfterLoad = false;
      await prepare('fibers');
      geometry = anatomy(D.fibers);
      geometry.useArray(config.arrayId);
      scene = createScene($('Organ'), geometry, pick, refresh, layers);
      scene.preset(mode, selected);
      scene.setLabels(labels);
      probes = [place(fiberAt(4000)), place(selected)];
      chooseProbe(1);
      if (restartAfterLoad !== null) reset(restartAfterLoad);
      else ready();
    } catch (e) {
      if (!geometry) {
        worker?.terminate();
        worker = null;
        revision++;
      }
      fail(e.message);
    } finally {
      booting = false;
    }
  }
  new ResizeObserver(() => {
    scene?.refresh();
    refresh();
  }).observe($('Organ'));
  document.fonts.ready.then(() => scene?.refresh());
  document.addEventListener('visibilitychange', () => {
    clock.wall = null;
  });
  across();
  describe();
  options();
  return {
    get selected() {
      return selected;
    },
    get active() {
      return visible;
    },
    toggle() {
      if (running) {
        stopAt = null;
        pause(!clock.paused);
      }
    },
    show(value) {
      visible = value;
      host.hidden = !value;
      studies.show(value);
      clock.wall = null;
      if (value) {
        boot();
        refresh();
        if (requestId == null) requestId = requestAnimationFrame(draw);
      } else {
        if (requestId != null) cancelAnimationFrame(requestId);
        requestId = null;
      }
    },
  };
}
