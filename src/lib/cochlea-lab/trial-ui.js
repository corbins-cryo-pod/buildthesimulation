import { D, prepare } from './data.js';
import {
  conditions,
  defaults,
  DURATION,
  FIBERS,
  fiberAt,
  placeOf,
  fiberName,
  cellName,
  spikeMs,
  bandOf,
  usesSound,
  usesCurrent,
  intact,
  SAMPLE_RATE,
} from './science/trial.js';
import { Replay, trialProbe } from './science/replay.js';
import { CochleaPlace as P } from './science/place.js';
import { paintComparison, pickComparison } from './comparison.js';

export const views = [
  [
    'electrodes',
    'Array',
    'Inside the cochlea',
    'Select a gold contact to inspect its nearest nerve cell. Amber flashes show pulses. Mint marks fibers that just fired.',
  ],
  [
    'ossicles',
    'Middle ear',
    'Pressure becomes motion',
    'Follow the eardrum and three bones to the oval window. Try reducing middle-ear transmission under Ear & damage.',
  ],
  [
    'spiral',
    'Spiral',
    'The traveling wave',
    'Choose a point on the membrane to follow its response. A descending sweep moves the largest motion toward the apex.',
  ],
  [
    'section',
    'Section',
    'Through the duct',
    'This cut follows the selected nerve input. Magnified motion comes from the pressure difference across the partition.',
  ],
  [
    'corti',
    'Hair cells',
    'The organ of Corti',
    'The outer rows amplify motion. Reduce their function and compare the inner hair cell response at the same time.',
  ],
  [
    'bundle',
    'Bundle',
    'Opening the channels',
    'Shear deflects the bundle. The gate responds to excitatory motion. Follow its effect on receptor voltage.',
  ],
  [
    'ribbon',
    'Synapse',
    'Releasing transmitter',
    'Calcium controls release from a finite vesicle pool. The animation shows the expected rate. The ticks below show the selected fiber’s spikes.',
  ],
  [
    'population',
    'Nerve',
    'One cell, nine fibers',
    'Choose a cell or nerve ending. Ivory marks the selected fiber. Mint flashes show spikes during the last 5 ms.',
  ],
  [
    'compare',
    'Compare spikes',
    'Four responses to one input',
    'Each bin groups 315 fibers over 2 ms. Tap a map to select a time and a fiber at that place. All four maps share a scale.',
  ],
];
const names = { healthy: 'Healthy', residual: 'Residual', implant: 'Implant', combined: 'Combined' };
const captions = {
  healthy: 'Intact ear with no implant current.',
  residual: 'Edited ear with no implant current.',
  implant: 'Pulses alone in surviving nerve fibers.',
  combined: 'Residual hearing and pulses share the same fibers.',
};
const fmt = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const clamp = (v, m, M) => Math.min(M, Math.max(m, v));
const hz = (i) => P.freq(placeOf(i));
const range = (id, label, min, max, step, unit, scale = 1) =>
  '<label class="param" for="x-' +
  id +
  '"><span>' +
  label +
  '</span><output id="v-' +
  id +
  '"></output>' +
  '<input id="x-' +
  id +
  '" data-param="' +
  id +
  '" data-unit="' +
  unit +
  '" data-factor="' +
  scale +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '"></label>';
const select = (id, label, options) =>
  '<label class="selector" for="x-' +
  id +
  '">' +
  label +
  '<select id="x-' +
  id +
  '" data-param="' +
  id +
  '">' +
  options.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') +
  '</select></label>';
const signalNames = [
  ['tone', 'Pure tone'],
  ['modulated', 'Pulsing tone'],
  ['sweep', 'Descending sweep'],
  ['chord', 'Three tones'],
  ['silence', 'Silence'],
  ['file', 'Local audio…'],
];
const markup = `
  <div id="trialState" role="status" aria-live="polite" hidden></div>
  <button id="trialRetry" hidden>Try again</button>
  <div id="liveResults">
    <h1 id="trialHeading"></h1>
    <p id="trialIntro" class="intro"></p>
    <div class="seg conditions" role="group" aria-label="Listening condition">
      ${conditions.map((k) => '<button data-condition="' + k + '">' + names[k] + '</button>').join('')}
    </div>
    <p id="listening" class="tiny"></p>
    <div class="playrow">
      <button id="playTrial" aria-label="Play trial">▶ Play</button>
      <output id="trialTime" for="trialClock"></output>
      <select id="clockSpeed" aria-label="Replay speed">
        <option value="2">1/500 speed</option><option value="10">1/100 speed</option>
        <option value="40" selected>1/25 speed</option><option value="100">1/10 speed</option>
      </select>
    </div>
    <input type="range" id="trialClock" min="0" max="${DURATION}" step="0.025" aria-label="Shared time in milliseconds">
    <div class="stats" id="trialStats"></div>
    <canvas id="localTrace" role="img" aria-label="Selected fiber events and input over the trial"></canvas>
    <div class="spread traceKey"><span id="traceLabel"></span><span id="spikeCount"></span></div>
    <div id="localBand">
      <label for="contactNumber">Contact <select id="contactNumber">${Array.from({ length: 16 }, (_, k) => '<option value="' + k + '">' + (k + 1) + '</option>').join('')}</select></label>
      <button id="nearest">Nearest cell</button>
      <button id="driveMax">Peak drive</button>
    </div>
    <p id="bandMapping" class="note"></p>
    <div id="trialComparison" hidden></div>
  </div>
  <div class="experimentLinks">
    <button id="seeSpikes" class="primary">Compare spikes →</button>
    <button id="editDamage">Edit hearing</button>
  </div>
  <details id="soundSettings"><summary>Sound input <i id="soundSummary"></i></summary>
    ${select('signal', 'Source', signalNames)}
    <input type="file" accept="audio/*" id="localSound" aria-label="Choose a local sound">
    <p id="fileCaption" class="tiny"></p>
    ${range('hz', 'Frequency', 100, 8000, 25, ' Hz')}
    ${range('spl', 'Model sound level', 20, 90, 1, ' dB SPL')}
    <button id="listenTrial">Listen to input</button>
    <p class="tiny">320 ms at 32 kHz. Playback volume is independent of the model level. A local clip stays on this device.</p>
  </details>
  <details id="earSettings"><summary>Ear &amp; damage <i id="earSummary"></i></summary>
    <p class="note">These edits affect residual hearing and the combined ear. Nerve loss also affects the implant alone.</p>
    <div class="trial-buttons"><button id="healthyEar">Intact ear</button><button id="focal">Focal loss</button><button id="block">Block middle ear</button></div>
    ${range('middleEar', 'Middle-ear transmission', 0, 100, 5, '%', 100)}
    ${range('damping', 'Membrane damping', 0.5, 2, 0.05, '×')}
    ${range('lesionHz', 'Center of damage', 100, 8000, 25, ' Hz')}
    ${range('lesionOctaves', 'Width at half depth', 0.25, 8, 0.25, ' oct.')}
    ${range('ohc', 'Outer cell function', 0, 100, 5, '%', 100)}
    ${range('ihc', 'Inner cell function', 0, 100, 5, '%', 100)}
    ${range('nerve', 'Nerve survival across ear', 0, 100, 5, '%', 100)}
    <div class="trial-buttons"><button id="muteCell"></button><button id="restoreCells">Restore cells</button></div>
    <p class="note" id="cellStatus"></p>
  </details>
  <details id="deviceSettings"><summary>Implant <i id="deviceSummary"></i></summary>
    ${select('strategy', 'Pulse source', [
      ['processor', '8 of 16 processor'],
      ['single', 'One contact'],
    ])}
    <p id="strategyHint" class="note"></p>
    ${select(
      'contact',
      'Contact',
      Array.from({ length: 16 }, (_, i) => [i, 'Band ' + (i + 1)]),
    )}
    ${range('length', 'Insertion length', 19.5, 25.5, 0.25, ' mm')}
    ${select('offset', 'Carrier route', [
      ['-0.35', 'Inner'],
      ['0', 'Middle'],
      ['0.35', 'Outer'],
    ])}
    ${select('mode', 'Current return', [
      ['mono', 'Remote'],
      ['partial', 'Half local'],
      ['tripolar', 'Local'],
    ])}
    ${range('amp', 'Peak current', 0, 400, 5, ' µA')}
    ${range('width', 'Phase duration', 25, 75, 5, ' µs')}
    ${range('rate', 'Frames per second', 100, 600, 25, ' Hz')}
    <p class="note">Each pair uses equal opposite phases separated by 8 µs. One-contact mode bypasses the microphone.</p>
  </details>
  <details id="fiberSettings"><summary>Inspect one fiber <i id="fiberSummary"></i></summary>
    <div class="probeRow"><label for="fiberNumber">G number</label>
      <input id="fiberNumber" type="number" min="1" max="31500" step="1"><button id="jumpFiber">Go</button></div>
    <p class="note" id="fiberInfo"></p>
    <div class="trial-buttons"><button id="targetTone">Tone place</button><button id="showGroup">Nine fibers</button></div>
    <h3>Active membrane check</h3>
    <p class="note">Send this fiber’s releases and pulses through a 65-compartment cable. Its distal spikes can differ from the fast population estimate.</p>
    <button id="checkFiber" class="primary whole">Solve selected fiber</button>
    <p class="note" id="probeReport" role="status"></p>
    <canvas id="probeVoltage" hidden aria-label="Distal membrane voltage in millivolts"></canvas>
    <button id="saveProbe" hidden>Voltage CSV</button>
  </details>
  <details id="trialData"><summary>Trial data &amp; methods</summary>
    <p class="note">The seed pairs the acoustic release draws across all four conditions. Change it to repeat the trial with new draws.</p>
    <div class="probeRow"><label for="trialSeed">Seed</label><input id="trialSeed" type="number" min="0" max="2147483647" step="1"><button id="repeatTrial">New draw</button></div>
    <div class="trial-buttons"><button id="eventExport">Fiber events</button><button id="mapExport">All fiber counts</button>
      <button id="pulseExport">Pulse train</button><button id="trialExport">Settings &amp; input</button></div>
    <button id="trialNotes" class="textbtn">Model assumptions &amp; sources →</button>
  </details>
  <div class="spread"><button class="textbtn" id="resetTrial">Reset trial</button><button class="textbtn" id="benchNote">Independent bench tests →</button></div>
`;

export function trialUI({
  root,
  go,
  repaint,
  moveProbe,
  choose,
  newArray,
  describe,
  notes,
  toast,
  save,
  csv,
  sizeCanvas,
  switchMode,
}) {
  const $ = (id) => root.getElementById(id);
  const pane = $('shared');
  pane.innerHTML = markup;
  const set = (id, t) => {
    const e = $(id);
    if (e.textContent !== t) e.textContent = t;
  };
  const click = (id, fn) => ($(id).onclick = fn);
  const params = [...pane.querySelectorAll('[data-param]')];
  const buttons = [...pane.querySelectorAll('[data-condition]')];
  const cfg = { ...defaults, muted: [] };
  let result = null,
    replay = null,
    probe = null,
    worker = null,
    clip = null,
    token = 0,
    probeToken = 0,
    timer,
    playing = false;
  let position = 94.25,
    index = fiberAt(cfg.hz),
    condition = 'combined',
    view = 'electrodes';
  let running = false,
    pending = false,
    initialized = false,
    active = false,
    voice,
    audio,
    previousPaint = 0;
  const redraw = () => {
    if (active) repaint();
  };
  function play(value) {
    playing = !!value && !!result && !running && active;
    set('playTrial', playing ? 'Ⅱ Pause' : '▶ Play');
    $('playTrial').setAttribute('aria-label', playing ? 'Pause trial' : 'Play trial');
    $('playTrial').setAttribute('aria-pressed', String(playing));
    redraw();
  }
  function info(text, error = false) {
    $('trialState').hidden = !text;
    set('trialState', text);
    $('trialRetry').hidden = !error;
    $('liveResults').inert = !!text;
    $('liveResults').classList.toggle('calculating', !!text);
    $('trialData').inert = !!text;
    $('checkFiber').disabled = !!text;
    $('panel').setAttribute('aria-busy', String(!!text && !error));
    $('compareLoading').hidden = view !== 'compare' || !text;
    set('compareLoading', text);
  }
  function invalidateProbe() {
    probeToken++;
    probe = null;
    $('probeVoltage').hidden = $('saveProbe').hidden = true;
    set('probeReport', '');
    $('checkFiber').disabled = running || !result;
  }
  function failure(message) {
    running = pending = false;
    play(false);
    info(message, true);
  }
  function openWorker() {
    worker = new Worker(new URL('./trial-worker.js', import.meta.url), { type: 'module' });
    worker.onerror = (e) => {
      worker?.terminate();
      worker = null;
      invalidateProbe();
      failure('The solver could not start. Reload the worker or open the bench tests.');
      console.error(e.message);
    };
    worker.onmessage = ({ data }) => {
      if (data.kind === 'probe') {
        if (data.token !== probeToken) return;
        $('checkFiber').disabled = false;
        if (data.error) {
          set('probeReport', data.error);
          return;
        }
        probe = data.result;
        $('saveProbe').hidden = $('probeVoltage').hidden = false;
        const predicted = localCount();
        set(
          'probeReport',
          fiberName(index) +
            ' · ' +
            names[condition] +
            '. Distal spikes ' +
            probe.spikeTimesMs.length +
            ' vs. ' +
            predicted +
            ' in the reduced model. ' +
            (predicted !== probe.spikeTimesMs.length
              ? 'The models disagree for this fiber.'
              : 'Equal counts do not establish timing agreement.'),
        );
        plotVoltage();
        return;
      }
      if (data.label) {
        if (data.token === token) info(data.label + '…');
        return;
      }
      running = false;
      if (data.token !== token) {
        if (pending) submit();
        return;
      }
      if (data.error) {
        failure(data.error);
        return;
      }
      const old = result;
      result = data.result;
      replay = new Replay(result, condition);
      info('');
      if (
        active &&
        view === 'electrodes' &&
        (!old || ['offset', 'length'].some((k) => old.cfg[k] !== cfg[k]))
      )
        newArray(cfg);
      setCondition(condition);
    };
  }
  async function submit() {
    if (running) {
      pending = true;
      return;
    }
    running = true;
    pending = false;
    const ticket = token;
    try {
      await prepare('electrodes');
      if (ticket !== token) {
        running = false;
        if (pending) submit();
        return;
      }
      const first = !worker;
      if (first) openWorker();
      worker.postMessage({
        kind: 'trial',
        token,
        input: { cfg, clip: cfg.signal === 'file' ? clip : null },
        fibers: first ? D.fibers : null,
      });
    } catch (e) {
      failure(e.message);
    }
  }
  function compute(immediate = false) {
    initialized = true;
    play(false);
    voice?.stop();
    clearTimeout(timer);
    ++token;
    pending = false;
    invalidateProbe();
    info('Updating the shared trial…');
    syncForm();
    if (immediate) submit();
    else timer = setTimeout(submit, 180);
  }
  function updateControl(q) {
    if (q.type !== 'range') return;
    const n = Number(q.value);
    set('v-' + q.dataset.param, fmt(n, Number.isInteger(n) ? 0 : 2) + q.dataset.unit);
  }
  function syncForm() {
    for (const q of params) {
      const k = q.dataset.param;
      q.value = q.type === 'range' ? Math.round(cfg[k] * Number(q.dataset.factor) * 100) / 100 : cfg[k];
      updateControl(q);
    }
    const file = cfg.signal === 'file';
    $('localSound').hidden = $('fileCaption').hidden = !file;
    $('targetTone').hidden = $('x-hz').parentElement.hidden = ['sweep', 'silence', 'file'].includes(
      cfg.signal,
    );
    $('x-spl').parentElement.hidden = cfg.signal === 'silence';
    $('x-contact').parentElement.hidden = cfg.strategy !== 'single';
    set(
      'strategyHint',
      cfg.strategy === 'single'
        ? 'A regular pulse train drives only the selected contact, even in silence.'
        : 'Up to eight contacts fire per frame. Selecting a contact lets you inspect it without changing the processor.',
    );
    set(
      'soundSummary',
      ($('x-hz').parentElement.hidden
        ? signalNames.find((x) => x[0] === cfg.signal)[1]
        : fmt(cfg.hz) + ' Hz') + (cfg.signal === 'silence' ? '' : ' · ' + cfg.spl + ' dB'),
    );
    set(
      'earSummary',
      cfg.middleEar === 0
        ? 'Blocked'
        : cfg.muted.length
          ? cfg.muted.length + ' muted'
          : cfg.ihc < 1 || cfg.ohc < 1
            ? 'Loss at ' + fmt(cfg.lesionHz) + ' Hz'
            : cfg.nerve < 1
              ? 'Nerve loss'
              : cfg.middleEar !== 1 || cfg.damping !== 1
                ? 'Modified'
                : 'Intact',
    );
    set('deviceSummary', cfg.length + ' mm · ' + cfg.amp + ' µA');
    $('trialSeed').value = cfg.seed;
    $('contactNumber').value = cfg.contact;
    set('muteCell', (cfg.muted.includes(Math.floor(index / 9)) ? 'Restore ' : 'Mute ') + cellName(index));
    set('restoreCells', 'Restore all (' + cfg.muted.length + ')');
    $('restoreCells').disabled = !cfg.muted.length;
    set(
      'cellStatus',
      'Muting one inner hair cell silences its nine synaptic outputs. The implant can still drive their surviving fibers.',
    );
  }
  function localCount(k = condition) {
    const offsets = result.responses[k].offsets;
    return offsets[index + 1] - offsets[index];
  }
  function refreshIntro() {
    const tab = views.find((v) => v[0] === view);
    if (!tab) return;
    const [title, description] = describe(view, tab[2], tab[3]);
    set('trialHeading', title);
    set('trialIntro', description);
    $('localBand').hidden = $('bandMapping').hidden = view !== 'electrodes';
    $('trialComparison').hidden = view !== 'compare';
    set('seeSpikes', view === 'compare' ? 'Inspect this nerve →' : 'Compare spikes →');
    set('listening', captions[condition]);
    for (const b of buttons) {
      b.classList.toggle('on', b.dataset.condition === condition);
      b.setAttribute('aria-pressed', String(b.dataset.condition === condition));
    }
    set('fiberSummary', fiberName(index));
    $('fiberNumber').value = index + 1;
    if (!result) return;
    const { contacts, responses, cfg: done } = result;
    const contact = contacts[cfg.contact];
    set(
      'bandMapping',
      'Band ' +
        (cfg.contact + 1) +
        ' · ' +
        fmt(contact.freq) +
        ' Hz at the contact. ' +
        (done.strategy === 'processor'
          ? 'Processor center ' + fmt(contact.centerHz) + ' Hz. '
          : 'Direct train. ') +
        'Nearest soma ' +
        contact.nearestID +
        '.',
    );
    const a = replay.acoustic;
    const band = bandOf(index, a);
    set(
      'fiberInfo',
      fiberName(index) +
        ' receives input from ' +
        cellName(index) +
        ' at ' +
        fmt(hz(index)) +
        ' Hz. Local membrane band ' +
        fmt(a.cf[band]) +
        ' Hz. ' +
        (replay.alive[index] ? '' : 'This fiber is absent in the edited ear.'),
    );
    const count = localCount();
    set('spikeCount', fmt(count) + (count === 1 ? ' spike' : ' spikes'));
    if (view === 'compare') {
      const net = responses.combined.total - responses.residual.total - responses.implant.total;
      $('trialComparison').innerHTML =
        '<table><thead><tr><th>Condition</th><th>Fibers firing</th><th>Spikes</th></tr></thead><tbody>' +
        conditions
          .map(
            (k) =>
              '<tr class="' +
              (k === condition ? 'emph' : '') +
              '"><td>' +
              names[k] +
              '</td><td>' +
              fmt(responses[k].recruited) +
              '</td><td>' +
              fmt(responses[k].total) +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table><p class="note">The combined ear produced ' +
        (net === 0
          ? 'as many spikes as '
          : fmt(Math.abs(net)) +
            (Math.abs(net) === 1 ? ' spike' : ' spikes') +
            (net > 0 ? ' more than ' : ' fewer than ')) +
        'the two separate runs added together. Inputs share membrane charge and recovery. Counts alone cannot tell you how well someone hears.</p>';
    }
    const statLabels = {
      electrodes: ['Pulse pairs', 'Fibers firing'],
      ossicles: ['Pressure', 'Stapes velocity'],
      spiral: ['Probe place', 'Displacement'],
      section: ['Basal distance', 'Displacement'],
      corti: ['MET opening', 'Receptor rise'],
      bundle: ['Shear velocity', 'MET opening'],
      ribbon: ['Relative Ca²⁺', 'Release rate'],
      population: ['Input', 'Fiber'],
      compare: ['Input', 'Fiber'],
    };
    $('trialStats').innerHTML = statLabels[view]
      .map(
        (label, i) => '<div class="stat"><small>' + label + '</small><b id="trialValue' + i + '"></b></div>',
      )
      .join('');
  }
  function sayStats() {
    if (!$('trialValue0')) return;
    const a = replay.acoustic,
      j = replay.frame;
    const signed = replay.sound ? a.bm[replay.row + replay.band] : 0;
    let l = cellName(index),
      r = fiberName(index);
    switch (view) {
      case 'electrodes':
        l = fmt(usesCurrent(condition) ? result.pulses.length : 0);
        r = fmt(replay.response.recruited);
        break;
      case 'ossicles':
        l = fmt(result.samples[j * 8 + 3] * 1000, 1) + ' mPa';
        r = fmt(replay.sound ? a.stapes[j] : 0, 2) + ' µm/s';
        break;
      case 'spiral':
        l = fmt(hz(index)) + ' Hz';
        r = fmt(signed, 2) + ' nm';
        break;
      case 'section':
        l = fmt(placeOf(index) * P.L, 2) + ' mm';
        r = fmt(signed, 2) + ' nm';
        break;
      case 'corti':
        l = fmt(replay.open * 100, 1) + '%';
        r = fmt(replay.receptor, 2) + ' mV';
        break;
      case 'bundle':
        l = fmt(replay.shearVelocity, 1) + ' µm/s';
        r = fmt(replay.open * 100, 1) + '%';
        break;
      case 'ribbon':
        l = fmt(replay.calcium, 3);
        r = fmt(replay.releaseRate, 1) + ' /s';
        break;
    }
    set('trialValue0', l);
    set('trialValue1', r);
  }

  // This small chart always shows the selected G spike times. Only its upper
  // trace varies with the anatomical view. The full raster has fixed scales.
  function plot() {
    if (!active || !replay) return;
    const canvas = $('localTrace'),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 1) return;
    const g = sizeCanvas(canvas, w, h),
      a = replay.acoustic,
      b = replay.band,
      mid = 20;
    const x = (t) => 3 + ((w - 6) * t) / DURATION;
    const muted = replay.muted.has(Math.floor(index / 9));
    let label = 'Input',
      series = null,
      scale = 0;
    if (view === 'spiral' || view === 'section') {
      label = 'Motion';
      series = a.bm;
    }
    if (view === 'ossicles') {
      label = 'Stapes';
      series = a.stapes;
    }
    if (view === 'corti') {
      label = 'IHC';
      series = a.receptor;
    }
    if (view === 'bundle') {
      label = 'Gate';
      series = a.bundle;
    }
    if (view === 'ribbon' || view === 'population') {
      label = 'Release';
      series = a.release;
    }
    const n = series ? a.frames : result.samples.length;
    const silent = series && (!replay.sound || (muted && ['IHC', 'Gate', 'Release'].includes(label)));
    const value = (i) =>
      silent ? 0 : !series ? result.samples[i] : series === a.stapes ? series[i] : series[i * a.bands + b];
    const step = Math.max(1, Math.ceil(n / (w - 6)));
    for (let i = 0; i < n; i++) scale = Math.max(scale, Math.abs(value(i)));
    g.fillStyle = '#102830';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#314a50';
    g.beginPath();
    for (let t = 0; t <= DURATION; t += 40) {
      g.moveTo(x(t), 0);
      g.lineTo(x(t), h);
    }
    g.moveTo(0, mid);
    g.lineTo(w, mid);
    g.moveTo(0, 39);
    g.lineTo(w, 39);
    g.stroke();
    g.strokeStyle = '#87ddc5';
    g.beginPath();
    for (let i = 0; i < n; i += step) {
      let min = 0,
        max = 0;
      for (let j = i; j < Math.min(n, i + step); j++) {
        const v = value(j);
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
      const aX = x((i / n) * DURATION);
      g.moveTo(aX, mid - (16 * max) / (scale || 1));
      g.lineTo(aX, mid - (16 * min) / (scale || 1) + 0.4);
    }
    g.stroke();
    const log = replay.response;
    if (usesCurrent(condition)) {
      g.fillStyle = '#ffbd65';
      for (const p of result.pulses) if (p.contact === cfg.contact) g.fillRect(x(p.timeMs), 34, 1, 4);
    }
    for (let j = log.offsets[index]; j < log.offsets[index + 1]; j++) {
      const evt = log.spikes[j];
      g.fillStyle = evt & 1 ? '#ffbd65' : '#9df0dc';
      g.fillRect(x(spikeMs(evt)), 43, 1.6, h - 47);
    }
    g.fillStyle = '#fff2d9';
    g.fillRect(x(position), 0, 1.5, h);
    set('traceLabel', label + ' · ' + fiberName(index));
    canvas.title =
      'Top trace scaled to its own peak. Lower ticks mark spikes triggered by release (mint) or a pulse (amber).';
    canvas.setAttribute(
      'aria-label',
      label +
        ' scaled to its own peak. Spikes of ' +
        fiberName(index) +
        '. Mint for synaptic triggers, amber for pulse triggers.',
    );
  }
  function plotVoltage() {
    if (!probe) return;
    const c = $('probeVoltage'),
      w = c.clientWidth,
      h = c.clientHeight;
    if (!w) return;
    const g = sizeCanvas(c, w, h),
      v = probe.voltageMv;
    const x = (t) => 29 + (t / DURATION) * (w - 36),
      y = (n) => 8 + ((55 - n) / 160) * (h - 23);
    g.fillStyle = '#102830';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d6e8df';
    g.font = '10px monospace';
    for (const mv of [50, 0, -65]) {
      g.fillText(mv, 2, y(mv) + 3);
      g.strokeStyle = '#42605d';
      g.beginPath();
      g.moveTo(28, y(mv));
      g.lineTo(w, y(mv));
      g.stroke();
    }
    g.fillText('mV', 2, h - 4);
    g.fillText('0', 28, h - 4);
    g.fillText('320 ms', w - 42, h - 4);
    g.strokeStyle = '#ffbf77';
    g.beginPath();
    for (let i = 0; i < v.length; i++) g.lineTo(x(probe.timesMs[i]), y(v[i]));
    g.stroke();
  }
  function update() {
    $('trialClock').value = position;
    set('trialTime', position.toFixed(2) + ' ms');
    if (replay) {
      replay.move(position, index);
      sayStats();
      plot();
    }
    redraw();
  }
  function setCondition(k) {
    condition = k;
    if (result && replay?.condition !== k) replay = new Replay(result, k);
    invalidateProbe();
    refreshIntro();
    update();
  }
  function selectIndex(i, recut = true) {
    if (!Number.isFinite(i)) return;
    const prev = index;
    index = clamp(Math.round(i), 0, FIBERS - 1);
    if (prev !== index) invalidateProbe();
    if (active) moveProbe(index, recut);
    syncForm();
    refreshIntro();
    update();
  }
  function pickContact(k) {
    cfg.contact = k;
    choose(k);
    const c = result?.contacts[k];
    if (c) selectIndex(c.near.id);
    else syncForm();
    if (cfg.strategy === 'single') compute();
  }
  function show(viewId) {
    view = viewId;
    if (!active) return;
    refreshIntro();
    update();
    if (!initialized) compute(true);
    $('compareLoading').hidden = view !== 'compare' || $('trialState').hidden;
    if (!$('compareLoading').hidden) set('compareLoading', $('trialState').textContent);
  }
  function enable(on) {
    active = on;
    pane.hidden = !on;
    if (!on) {
      play(false);
      $('compareLoading').hidden = true;
      voice?.stop();
    }
    if (on) syncForm();
  }
  function seek(ms) {
    play(false);
    position = clamp(ms, 0, DURATION);
    update();
  }
  function openDetail(id) {
    const d = $(id);
    d.open = true;
    const panel = $('panel');
    panel.scrollTop +=
      d.getBoundingClientRect().top - panel.getBoundingClientRect().top - $('journey').offsetHeight - 4;
  }
  function setEar(patch) {
    Object.assign(cfg, patch);
    if (condition === 'healthy' || condition === 'implant') setCondition('residual');
    compute();
  }
  async function loadClip(file) {
    if (!file) return;
    try {
      if (file.size > 32000000) throw Error('Choose a clip smaller than 32 MB.');
      const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
      const data = await decoder.decodeAudioData(await file.arrayBuffer());
      const n = Math.round((SAMPLE_RATE * DURATION) / 1000);
      clip = new Float32Array(n);
      for (let ch = 0; ch < data.numberOfChannels; ch++) {
        const a = data.getChannelData(ch);
        for (let j = 0; j < Math.min(n, a.length); j++) clip[j] += a[j] / data.numberOfChannels;
      }
      set('fileCaption', 'First 320 ms · ' + file.name);
      cfg.signal = 'file';
      compute();
    } catch (e) {
      toast(e.message);
      $('x-signal').value = cfg.signal;
    }
  }
  function preview() {
    if (!result || running) return;
    try {
      audio ??= new AudioContext();
      audio.resume();
      voice?.stop();
      const buf = audio.createBuffer(1, result.samples.length, SAMPLE_RATE);
      const out = buf.getChannelData(0);
      let peak = 0;
      for (const s of result.samples) peak = Math.max(peak, Math.abs(s));
      for (let j = 0; j < out.length; j++) out[j] = (0.06 * result.samples[j]) / (peak || 1);
      voice = audio.createBufferSource();
      voice.buffer = buf;
      voice.connect(audio.destination);
      voice.start();
    } catch {
      toast('Playback unavailable. The trial can still run.');
    }
  }
  for (const b of buttons) b.onclick = () => setCondition(b.dataset.condition);
  for (const q of params) {
    const key = q.dataset.param;
    q.oninput = () => updateControl(q);
    q.onchange = () => {
      if (key === 'contact') {
        pickContact(Number(q.value));
        return;
      }
      if (q.value === 'file' && !clip) {
        q.value = cfg.signal;
        $('localSound').click();
        return;
      }
      cfg[key] = typeof cfg[key] === 'number' ? Number(q.value) / Number(q.dataset.factor || 1) : q.value;
      if (key === 'hz') selectIndex(fiberAt(cfg.hz));
      if (q.closest('#earSettings') && ['healthy', 'implant'].includes(condition)) setCondition('residual');
      if (q.closest('#deviceSettings') && !usesCurrent(condition)) setCondition('combined');
      compute();
    };
  }
  $('localSound').onchange = (e) => loadClip(e.target.files[0]);
  $('trialClock').oninput = (e) => seek(Number(e.target.value));
  $('contactNumber').onchange = (e) => pickContact(Number(e.target.value));
  $('localTrace').onclick = (e) => seek((DURATION * (e.offsetX - 3)) / (e.target.clientWidth - 6));
  click('playTrial', () => play(!playing));
  click('listenTrial', preview);
  click('driveMax', () => {
    if (!result) return;
    let k = 0;
    const start = cfg.contact * FIBERS;
    for (let i = 1; i < FIBERS; i++) if (result.drive[start + i] > result.drive[start + k]) k = i;
    selectIndex(k);
    toast('Peak passive drive per µA for band ' + (cfg.contact + 1) + '.');
  });
  click('nearest', () => selectIndex(result.contacts[cfg.contact].near.id));
  click('editDamage', () => openDetail('earSettings'));
  click('seeSpikes', () => go(view === 'compare' ? 'population' : 'compare', view === 'compare' ? 1 : 0));
  click('showGroup', () => go('population', 1));
  click('targetTone', () => selectIndex(fiberAt(cfg.hz)));
  click('healthyEar', () => setEar({ middleEar: 1, damping: 1, ohc: 1, ihc: 1, nerve: 1, muted: [] }));
  click('block', () => setEar({ middleEar: 0 }));
  click('focal', () =>
    setEar({
      middleEar: 1,
      damping: 1,
      ohc: 0.15,
      ihc: 0.05,
      lesionHz: clamp(Math.round(hz(index) / 25) * 25, 100, 8000),
      lesionOctaves: 1.5,
    }),
  );
  click('restoreCells', () => setEar({ muted: [] }));
  click('muteCell', () => {
    const id = Math.floor(index / 9);
    setEar({ muted: cfg.muted.includes(id) ? cfg.muted.filter((x) => x !== id) : [...cfg.muted, id] });
  });
  click('resetTrial', () => {
    Object.assign(cfg, defaults, { muted: [] });
    clip = null;
    $('localSound').value = '';
    choose(cfg.contact);
    selectIndex(fiberAt(cfg.hz));
    setCondition('combined');
    position = 94.25;
    compute(true);
    $('panel').scrollTop = 0;
  });
  click('benchNote', switchMode);
  click('trialNotes', notes);
  click('trialRetry', () => compute(true));
  $('trialSeed').onchange = (e) => {
    cfg.seed = clamp(Math.round(+e.target.value), 0, 2147483647);
    compute();
  };
  click('repeatTrial', () => {
    cfg.seed = (cfg.seed + 1) & 0x7fffffff;
    compute();
  });
  click('jumpFiber', () => selectIndex(Number($('fiberNumber').value) - 1));
  $('fiberNumber').onkeydown = (e) => {
    if (e.key === 'Enter') $('jumpFiber').click();
  };
  $('fiberSettings').ontoggle = plotVoltage;
  click('checkFiber', () => {
    if (!result || running || !worker) return;
    try {
      const input = trialProbe(result, index, condition);
      $('checkFiber').disabled = true;
      set('probeReport', 'Solving membrane voltage at 2 µs intervals…');
      worker.postMessage({ kind: 'probe', token: ++probeToken, input });
    } catch (e) {
      set('probeReport', e.message);
    }
  });
  click('saveProbe', () => {
    if (!probe) return;
    save(
      fiberName(index) + '-' + condition + '-active.csv',
      csv([
        ['time_ms', 'terminal_mV', 'soma_mV', 'distal_mV'],
        ...Array.from(probe.timesMs, (t, j) => [t, probe.terminalMv[j], probe.somaMv[j], probe.voltageMv[j]]),
      ]),
    );
  });
  click('eventExport', () => {
    const rows = [['fiber', 'input', 'condition', 'time_ms', 'trigger']];
    for (const k of conditions) {
      const r = result.responses[k];
      for (let j = r.offsets[index]; j < r.offsets[index + 1]; j++) {
        const evt = r.spikes[j];
        rows.push([fiberName(index), cellName(index), k, spikeMs(evt), evt & 1 ? 'pulse' : 'release']);
      }
    }
    save(fiberName(index) + '-spikes.csv', csv(rows));
  });
  click('mapExport', () => {
    const rows = [['fiber', 'input', 'place_Hz', 'surviving', ...conditions]];
    for (let i = 0; i < FIBERS; i++)
      rows.push([
        fiberName(i),
        cellName(i),
        hz(i),
        result.alive[i],
        ...conditions.map((k) => {
          const o = result.responses[k].offsets;
          return o[i + 1] - o[i];
        }),
      ]);
    save('Cochlea-31500.csv', csv(rows));
  });
  click('pulseExport', () =>
    save(
      'Cochlea-pulses.csv',
      csv([
        ['onset_ms', 'contact', 'peak_uA', 'phase_us', 'gap_us', 'phase_nC'],
        ...result.pulses.map((p) => [
          p.timeMs,
          p.contact + 1,
          p.amp,
          result.cfg.width,
          8,
          (p.amp * result.cfg.width) / 1000,
        ]),
      ]),
    ),
  );
  click('trialExport', () =>
    save(
      'Cochlea-trial.json',
      JSON.stringify(
        {
          model: 'cochlea-shared-v1',
          settings: { ...result.cfg, contact: cfg.contact },
          condition,
          index,
          timeMs: position,
          sampleRate: SAMPLE_RATE,
          samplesPa: Array.from(result.samples),
          contacts: result.contacts,
        },
        null,
        2,
      ),
      'application/json',
    ),
  );
  return {
    get active() {
      return active;
    },
    get playing() {
      return playing;
    },
    get cfg() {
      return cfg;
    },
    get index() {
      return index;
    },
    get hz() {
      return hz(index);
    },
    get trial() {
      return replay;
    },
    get geometry() {
      return result?.cfg || cfg;
    },
    get condition() {
      return condition;
    },
    enable,
    show,
    pickContact,
    selectIndex,
    play,
    tick(now, dt) {
      if (playing && !running) {
        position += dt * Number($('clockSpeed').value);
        if (position >= DURATION) position %= DURATION;
        if (now - previousPaint >= 1000 / 30) {
          previousPaint = now;
          update();
        }
      }
    },
    paint(ctx, w, h) {
      if (result) paintComparison(ctx, w, h, result, { timeMs: position, index, condition });
    },
    hit(x, y, w, h) {
      if (!result || running) return;
      const pick = pickComparison(x, y, w, h, result);
      if (pick.timeMs !== undefined) seek(pick.timeMs);
      if (pick.index !== undefined) selectIndex(pick.index, false);
      if (pick.condition && condition !== pick.condition) setCondition(pick.condition);
    },
    resize() {
      if (active) {
        plot();
        plotVoltage();
      }
    },
  };
}
