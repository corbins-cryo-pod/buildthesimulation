// The worker is created on demand. Its active membrane model, Atlas assets
// and FEM grid do not add to the startup cost of the population display.
const labels = ['Target', 'Neighbor 1', 'Neighbor 2'];
const statuses = {ap: 'Somatic waveform', quiet: 'No crossing', local: 'Local crossing only'};
const mesh = row => row.meshUm + ' µm / ' + row.dtMs * 1000 + ' µs';
const shift = row => row.deltaUm.some(v => v) ? 'Δ ' + row.deltaUm.join(', ') + ' µm' : 'Nominal';
const fmt = (x, dp = 3) => x == null ? '—' : x.toFixed(dp);

function save(name, type, data) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], {type}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function csv(row) {
  const header = 'end_ms,mean_drive_uA,mean_target_applied_mV,target_soma_mV,n1_soma_mV,n2_soma_mV,target_uV,n1_uV,n2_uV,differential_uV';
  return [header, ...row.neuralUv.map((uv, i) => [
    row.cells[0].timeMs[i+1], row.driveUa[i], row.driveUa[i] * row.cells[0].somaMvPerUa,
    ...row.cells.map(c => c.somaMv[i+1]), ...row.cells.map(c => c.contributionUv[i]), uv
  ].join(','))].join('\n');
}

function plot(row) {
  // A common y-axis for the three membrane traces preserves relative sizes.
  const membrane = row.cells.flatMap(c => c.somaMv);
  const series = [
    ['Applied at target', 'mV', row.driveUa.map(v => v * row.cells[0].somaMvPerUa)],
    ...row.cells.map((c, i) => [labels[i], 'mV', c.somaMv]),
    ['Differential', 'µV', row.neuralUv]
  ];
  const axis = Array.from({length: 7}, (_, i) => `<path d="M${158 + i*90} 6v295" opacity=".2"/>
    <text x="${158 + i*90}" y="317" text-anchor="middle">${i*2}</text>`).join('');
  const traces = series.map(([label, unit, data], i) => {
    const extent = i > 0 && i < 4 ? membrane : data;
    const hi = Math.max(...extent), lo = Math.min(...extent);
    const top = i * 60 + 8;
    const y = v => (top + 24 - 46 * (v - (hi + lo) / 2) / Math.max(hi - lo, .01)).toFixed(2);
    const x = k => (158 + 540*k/480).toFixed(2);
    let path = '';
    data.forEach((v, k) => {
      const step = i === 0;
      path += (k ? 'L' : 'M') + x(k + (!step && data.length === 480 ? 1 : 0)) + ' ' + y(v);
      if (step) path += 'H' + x(k+1);
    });
    return `<text x="2" y="${top+16}">${label}</text>
      <text x="2" y="${top+37}">${fmt(Math.max(...data) - Math.min(...data),2)} ${unit} p-p</text>
      <path d="M158 ${top+52}h540" opacity=".2"/>
      <path class="lv-line lv-${i}" d="${path}"/>`;
  }).join('');
  return `<svg viewBox="0 0 738 324" role="img" aria-label="Applied voltage at the target, three membrane potentials and the neural differential over 12 milliseconds">
    ${axis}${traces}<text x="714" y="317">ms</text></svg>`;
}

function showChecks(results, record) {
  if (!record.comparisons.length) return;
  const passed = record.comparisons.filter(c => c.pass).length;
  const checked = record.comparisons.map(c => {
    const a = record.rows[c.coarse], b = record.rows[c.fine];
    return `<tr><td>${shift(a)}</td><td>${mesh(a)} → ${mesh(b)}</td>
      <td>${fmt(c.maxTimingMs)}</td><td>${fmt(c.maxRmsMv)}</td><td>${fmt(c.maxErrorMv)}</td>
      <td>${fmt(c.neuralRmsUv,4)} / ${fmt(c.neuralLimitUv,4)}</td><td>${c.pass ? 'Pass' : c.issues.join(' ')}</td></tr>`;
  }).join('');
  results.insertAdjacentHTML('beforeend', `<details class="lv-checks" open>
    <summary>${passed} of ${record.comparisons.length} numerical comparisons passed</summary>
    <div class="lv-scroll"><table><thead><tr><th>Disk shift</th><th>Mesh / step</th>
      <th>Δ time (ms)</th><th>RMS (mV)</th><th>Max (mV)</th><th>RMS / limit (µV)</th><th>Finding</th></tr></thead>
      <tbody>${checked}</tbody></table></div></details>`);
}

function showRecord(results, record) {
  const {rows, controls, inputs} = record;
  results.innerHTML = `<div class="lv-tools"><label>Trial <select data-trial></select></label>
    <button type="button" data-save>Run JSON</button><button type="button" data-csv>Trial CSV</button></div>
    <div data-outcome></div>`;
  const list = results.querySelector('[data-trial]');
  const outcome = results.querySelector('[data-outcome]');
  const exportTrial = results.querySelector('[data-csv]');
  const all = [...rows, ...controls];
  all.forEach((r, i) => {
    list.add(new Option((r.control ? 'No pulse' : shift(r)) + ' · ' + mesh(r) +
      (r.valid ? '' : ' · Excluded'), String(i)));
  });
  list.value = String(rows.findIndex(r => !r.deltaUm.some(Boolean) && r.meshUm === 10 && r.dtMs === .005));
  list.onchange = () => {
    const row = all[Number(list.value)];
    exportTrial.disabled = !row.valid;
    if (!row.valid) {
      outcome.textContent = row.reason;
      return;
    }
    const outcomeText = row.control ? 'No-pulse control was quiet.' :
      row.targetOnly ? 'Only the target met the somatic criterion.' :
      row.cells[0].fired ? 'At least one neighbor also met the somatic criterion.' :
      'The target did not meet the somatic criterion.';
    outcome.innerHTML = `<p><strong>${outcomeText}</strong> Maximum current residual
      ${row.maxResidualNa.toExponential(2)} nA. Net charge ${fmt(row.netChargeNc,4)} nC.</p>
      <div class="lv-flex"><div class="lv-scroll">${plot(row)}</div>
      <div class="lv-scroll"><table><thead><tr><th>Cell</th><th>Response</th><th>First crossing</th><th>Peak soma</th></tr></thead>
      <tbody>${row.cells.map((c, i) => `<tr><td>${labels[i]}<br><small></small></td>
        <td>${statuses[c.status]}${c.fired ? ' at ' + fmt(c.apCrossingMs) + ' ms' : ''}${c.duringDrive ? ' during drive' : ''}</td>
        <td>${c.firstLocalMs == null ? '—' : fmt(c.firstLocalMs) + ' ms<br>' + c.firstCompartment}</td>
        <td>${fmt(c.somaPeakMv,2)} mV</td></tr>`).join('')}</tbody></table>
      <p>First crossing includes dendrites and the axon stub. Peak-to-peak values use the saved 25 µs samples. All three soma traces share one vertical scale.</p></div></div>`;
    if (inputs.source === 'scene') {
      outcome.querySelectorAll('small').forEach((el, i) => { el.textContent = '#' + inputs.cells[i].id; });
    }
  };
  list.onchange();
  results.querySelector('[data-save]').onclick = () =>
    save('cortical-disk-study.json', 'application/json', JSON.stringify(record));
  exportTrial.onclick = () => save('cortical-disk-trial.csv', 'text/csv', csv(all[Number(list.value)]));
  showChecks(results, record);
}

export function mountVerification(host, getScene) {
  host.innerHTML = `<div class="lv">
    <p>Test a target and its two neighbors with the Single Neuron Control solver. Each position gets a copy of
      Allen 601927090, a human layer III interneuron. This isolated trial replaces the live cells’ spontaneous activity with a quiet baseline.</p>
    <div class="lv-tools">
      <label>Placement <select data-source><option value="scene">Selected cells</option><option value="reference">Disk reference</option></select></label>
      <label>Study <select data-study><option value="pulse">One pulse + control</option>
        <option value="resolution">Five resolutions</option><option value="full">Five resolutions × seven positions</option></select></label>
      <button class="primary" type="button" data-run>Run check</button>
      <button type="button" data-cancel hidden>Cancel</button>
    </div>
    <p data-setting></p>
    <progress max="1" hidden aria-label="Verification progress"></progress>
    <p data-status role="status"></p>
    <div data-results></div>
    <details><summary>Field, recording and acceptance criteria</summary>
      <p>The cathodic phase starts at 5 ms. The second phase carries equal and opposite charge. The finite-element model uses a 25 µm radius disk in an insulating plane, 0.3 S/m tissue and a distant return. Each complete arbor must lie 25–250 µm below the disk plane and within 250 µm of its axis.</p>
      <p>After 100 ms of conditioning at 34 °C, the integrator follows every compartment for 12 ms. A somatic event crosses −25 mV, reaches 0 mV within 3 ms and returns below −40 mV. A crossing during the drive can reflect direct polarization. The three copies have 60 µm axon stubs and no synapses between them.</p>
      <p>The differential trace projects outward membrane currents onto two ideal points, 50 and 200 µm along +x from the disk. This separate line-source calculation assumes an infinite conductor and omits stimulus artifact, electrode impedance and noise.</p>
      <p>Refinement compares 40, 20 and 10 µm cable meshes at 5 µs, then steps of 2.5 and 1.25 µs at 10 µm. Labels must agree. Maximum timing change is 0.1 ms, soma RMS 1 mV, peak error 5 mV and differential RMS the greater of 0.01 µV or 5% of the finer absolute peak. Current residual must stay below 10⁻⁸ nA. The full study repeats these comparisons after moving the disk and leads ±5 µm along each axis.</p>
      <p>The reference places the target as in the <a href="https://buildthesimulation.com/cortex/finite-contact/">finite-disk study</a> with copies 70 µm to either side. In the full reference run, 21 of 28 comparisons passed. At all seven positions the 40 µm mesh missed a local crossing seen at 20 µm. No soma met the waveform criterion across 35 trials. These findings apply only to the reference settings. These tests cannot establish biological selectivity or axon propagation. <a href="https://buildthesimulation.com/cortex/?mode=verification">Original verification study</a> · <a href="https://buildthesimulation.com/cells/#sources">Atlas credits</a></p>
    </details>
  </div>`;
  const find = selector => host.querySelector(selector);
  const source = find('[data-source]'), study = find('[data-study]');
  const run = find('[data-run]'), cancel = find('[data-cancel]');
  const progress = find('progress'), status = find('[data-status]'), results = find('[data-results]');
  let worker = null, current = '', request = null;
  const stop = () => {
    worker?.terminate();
    worker = null;
    progress.hidden = cancel.hidden = true;
    run.disabled = !request;
  };
  const refresh = () => {
    const scene = source.value === 'scene';
    let setting;
    try {
      const values = scene ? getScene() : {amplitudeUa: 70, phaseUs: 200, gapUs: 100};
      if (scene && values?.cells?.length !== 3) throw Error('Select a target near the stimulation disk or choose the disk reference.');
      request = {...values, source: source.value, study: study.value};
      setting = (scene ? values.cells.map(c => '#' + c.id).join(' · ') : 'Reference') +
        ' · ' + values.amplitudeUa + ' µA · ' + values.phaseUs + ' µs per phase · ' + values.gapUs + ' µs gap';
      if (study.value !== 'pulse') setting += ' · May take several minutes';
    } catch (error) {
      request = null;
      setting = error.message;
    }
    const key = JSON.stringify(request);
    if (key !== current) {
      const stale = worker || results.childElementCount;
      current = key;
      stop();
      status.textContent = stale ? 'Settings changed. Run a new check.' : '';
      results.replaceChildren();
    }
    find('[data-setting]').textContent = setting;
  };
  source.onchange = study.onchange = refresh;
  cancel.onclick = () => { stop(); status.textContent = 'Check cancelled.'; };
  run.onclick = () => {
    refresh();
    if (!request || worker) return;
    results.replaceChildren();
    run.disabled = true;
    cancel.hidden = progress.hidden = false;
    progress.value = 0;
    status.textContent = 'Loading the active solver…';
    try {
      const task = new Worker(new URL('./verification-worker.js', import.meta.url), {type:'module'});
      worker = task;
      task.onerror = e => {
        if (task !== worker) return;
        stop();
        status.textContent = e.message || 'Unable to start the active solver.';
      };
      task.onmessage = ({data}) => {
        if (task !== worker) return;
        if (data.error) {
          stop();
          status.textContent = data.error;
        } else if (data.record) {
          stop();
          const {rows, controls} = data.record;
          const valid = rows.filter(r => r.valid).length;
          status.textContent = valid + '/' + rows.length + (rows.length === 1 ? ' trial' : ' trials') + ' complete · ' + controls.length +
            ' quiet control' + (controls.length === 1 ? '' : 's') + (valid < rows.length ? ' · Missing trials are unresolved' : '');
          showRecord(results, data.record);
        } else {
          status.textContent = data.stage;
          progress.value = data.fraction;
        }
      };
      task.postMessage(request);
    } catch (error) {
      stop();
      status.textContent = error.message;
    }
  };
  refresh();
  function cleanup() {
    stop();
    host.replaceChildren();
  }
  cleanup.refresh = refresh;
  return cleanup;
}
