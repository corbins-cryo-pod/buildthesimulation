// Use the Single Neuron Control integrator, waveform detector and numerical
// screens unchanged. The drive here is the hash-pinned FEM disk, not its
// original pad approximation. Work in the positive-depth frame of the scene.
import { loadFiniteContact, finiteCellConfig, prepareFiniteNodes, FIELD_SHA256 } from '../cortex/finite-contact.js';
import { loadActiveModel } from '../cortex/model-library.js';
import { makeActiveMorphology } from '../cortex/active-morphology.js';
import { leadField } from '../cortex/volume-conductor.js';
import { neuralSample } from '../cortex/recording-electrode.js';
import { createActiveResponse } from '../crystal-palace/fields/active-response.js';
import { protocol } from '../crystal-palace/fields/verification/protocol.js';
import { compare, limits } from '../crystal-palace/fields/verification/compare.js';

const { model, design, timing } = protocol;
const { durationMs, settleMs, sampleMs } = timing;
const onsetMs = 5, samples = Math.round(durationMs / sampleMs);
const contacts = [[50, 0, 0], [200, 0, 0]]; // µm from disk, surface observation
const toCable = ([x, y, z]) => [x, -z, y];
const asVector = c => [c.x, c.y, c.z];
const labels = ['Target', 'Neighbor 1', 'Neighbor 2'];

// A web server may send the gzip bytes or an already decompressed body.
const decoded = {
  10: '5b78fda8fc097d05a9f9e1f16c9f73b585f24a64f5a931fb7b07cb6f0f720df6',
  20: '9deaa35a127e7ccc4cadb4bd55bed62279c265830befe54fef10429157b4bd08',
  40: '3c1dae27966d8b9fdff9c8e7753b159413387d68d0e994c25b24bd1ff8522f4a'
};

async function loadMesh(mesh, read) {
  const raw = await loadActiveModel(model.id, mesh, async path => {
    if (path !== model.asset.replace('{meshUm}', mesh)) throw Error('Unexpected active model path.');
    let bytes;
    if (read) bytes = await read(path);
    else {
      const response = await fetch(path);
      if (!response.ok) throw Error('Could not load the ' + mesh + ' µm reconstruction.');
      bytes = await response.arrayBuffer();
    }
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hex = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
    if (hex === model.sha256[mesh]) return bytes;
    if (hex !== decoded[mesh]) throw Error('Allen reconstruction checksum mismatch.');
    return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  });
  if (!model.source.endsWith('/' + raw.sourceCommit) || raw.fit.conditions[0].celsius !== 34)
    throw Error('Unexpected active model revision or temperature.');
}

export function checkInput(input) {
  const { source, study } = input ?? {};
  if (!['scene', 'reference'].includes(source) || !['pulse', 'resolution', 'full'].includes(study))
    throw Error('Choose a placement and a study.');
  if (source === 'reference') return { source, study, amplitudeUa: 70, phaseUs: 200, gapUs: 100 };
  const { amplitudeUa, phaseUs, gapUs, cells } = input;
  for (const [v, min, max, unit] of [
    [amplitudeUa, 0, 100, 'µA'], [phaseUs, 50, 1000, 'µs per phase'], [gapUs, 0, 1000, 'µs gap']
  ]) if (!Number.isFinite(v) || v < min || v > max) throw Error('Use ' + min + '–' + max + ' ' + unit + '.');
  if (!Array.isArray(cells) || cells.length !== 3 || cells.some(c => !c ||
      !asVector(c).every(Number.isFinite) || c.id == null) ||
      new Set(cells.map(c => String(c.id))).size !== 3)
    throw Error('Select a target and two distinct neighbors.');
  return { source, study, amplitudeUa, phaseUs, gapUs, cells: cells.map(({id, x, y, z}) => ({id: String(id), x, y, z})) };
}

function referenceCells() {
  // Preserve the published 10 µm-mesh physical placement at every resolution.
  // Extra copies are offset laterally along the narrow axis of this arbor.
  const [x, side, depth] = finiteCellConfig(model.id, 10).neuron.somaUm;
  return [0, -70, 70].map((offset, i) => ({ id: labels[i], x, y: depth - 1000, z: -side + offset }));
}

function placement(config, field, cells, shift) {
  const sites = contacts.map((offset, i) => ({id: 'Lead ' + (i + 1), positionUm: toCable(offset)}));
  return cells.map((cell, i) => {
    config.neuron.somaUm = toCable(asVector(cell).map((p, j) => p - shift[j]));
    const {nodes, somaIndex} = makeActiveMorphology(config);
    const coupling = prepareFiniteNodes(field, nodes, config, [0, 0, 0]);
    if (!coupling.supported) {
      const issue = coupling.issues[0];
      throw Error(labels[i] + ' · ' + issue.reason + ' (' + issue.id +
        '). Try the reference or place the disk about 154 µm above the target.');
    }
    for (let prev = 0; prev < i; prev++) {
      const delta = asVector(cell).map((p, j) => p - asVector(cells[prev])[j]);
      if (Math.hypot(...delta) < nodes[somaIndex].diameterUm)
        throw Error('Reconstructed somas overlap. Choose a different target.');
    }
    // Independent neural readout. The disk package supplies stimulation
    // potential only. Do not substitute its NaN recording for a voltage.
    const [a, b] = leadField(nodes, sites, 0.3, 'line', 25);
    return {
      lead: a.map((v, j) => v - b[j]),
      field: coupling.unitFieldMv,
      somaMvPerUa: coupling.unitFieldMv[somaIndex],
      compartmentIds: nodes.map(n => n.id)
    };
  });
}

// Interval averages for display/export. A short phase crossing a sampling
// boundary must contribute to both samples, preserving signed charge.
export function pulseSamples(ampUa, phaseUs, gapUs) {
  const width = phaseUs / 1000;
  return Array.from({length: samples}, (_, k) => {
    const left = k * sampleMs, right = (k + 1) * sampleMs;
    const overlap = start => Math.max(0, Math.min(right, start + width) - Math.max(left, start));
    return ampUa * (overlap(onsetMs + width + gapUs / 1000) - overlap(onsetMs)) / sampleMs;
  });
}

function trial(solver, group, inputs, ampUa, meshUm, dtMs, deltaUm, control) {
  const {phaseUs, gapUs} = inputs;
  const neuralUv = Array(samples).fill(0);
  let maxResidualNa = 0;
  const cells = group.map(({field, lead, somaMvPerUa, compartmentIds}) => {
    const phases = [{field: field.map(v => -v), durationUs: phaseUs}];
    if (gapUs) phases.push({field: new Float64Array(field.length), durationUs: gapUs});
    phases.push({field, durationUs: phaseUs});
    const contributionUv = [];
    const result = solver.trial({
      durationMs, sampleMs, onsetMs, phases, amplitude: ampUa,
      onMembraneCurrent(currents) {
        let sum = 0;
        for (let i = 0; i < currents.length; i++) sum += currents[i];
        maxResidualNa = Math.max(maxResidualNa, Math.abs(sum));
      },
      onMembraneSample(_, currents) {
        const value = neuralSample(lead, currents);
        neuralUv[contributionUv.length] += value;
        contributionUv.push(value);
      }
    });
    if (result.reason || result.status === 'unresolved' || result.somaMv.length !== samples + 1 ||
        contributionUv.length !== samples || !result.somaMv.every(Number.isFinite) ||
        !contributionUv.every(Number.isFinite))
      throw Error(result.reason || 'Incomplete membrane or lead observation.');
    if (control && result.status !== 'quiet') throw Error('The no-pulse control was not quiet.');
    return {...result, somaMv: Array.from(result.somaMv), timeMs: Array.from(result.timeMs),
      firstCompartment: compartmentIds[result.firstLocalIndex] ?? null, contributionUv, somaMvPerUa};
  });
  if (!Number.isFinite(maxResidualNa) || maxResidualNa > limits.currentResidualNa)
    throw Error('Current balance failed.');
  const driveUa = pulseSamples(ampUa, phaseUs, gapUs);
  const netChargeNc = driveUa.reduce((s, v) => s + v * sampleMs, 0);
  if (!Number.isFinite(netChargeNc) || Math.abs(netChargeNc) > 1e-8)
    throw Error('Biphasic charge imbalance.');
  return {valid: true, control, deltaUm, meshUm, dtMs, ampUa, sigmaSm: 0.3, maxResidualNa, driveUa, netChargeNc,
    targetOnly: cells[0].fired && !cells[1].fired && !cells[2].fired, cells, neuralUv};
}

export async function verify(input, {read, progress = () => {}} = {}) {
  const inputs = checkInput(input);
  progress('Loading disk and reconstruction', 0);
  const field = await loadFiniteContact(read);
  await loadMesh(10, read);
  if (inputs.source === 'reference') inputs.cells = referenceCells();
  const shifts = inputs.study === 'full' ? design.shiftsUm : [[0, 0, 0]];
  const plan = inputs.study === 'pulse' ? [[10, .005]] : design.refinementMeshUmStepMs;
  const rows = [], controls = [], comparisons = [];
  const cost = ([mesh, dt]) => ({10: 176, 20: 118, 40: 84})[mesh] / dt;
  const total = plan.reduce((s, p) => s + cost(p), 0);
  const conditioning = settleMs / (settleMs + (1 + shifts.length) * 3 * durationMs);
  let done = 0;

  for (const [meshUm, dtMs] of plan) {
    await loadMesh(meshUm, read);
    const config = finiteCellConfig(model.id, meshUm);
    const groups = shifts.map(shift => {
      try { return {data: placement(config, field, inputs.cells, shift)}; }
      catch (e) { return {reason: e.message}; }
    });
    if (!groups[0].data) throw Error(groups[0].reason);
    const {nodes, somaIndex} = makeActiveMorphology(config);
    const label = meshUm + ' µm · ' + dtMs * 1000 + ' µs';
    const weight = cost([meshUm, dtMs]);
    const solver = createActiveResponse({nodes, focus: somaIndex, info: {modelId: model.id, tissue: 'cortex'}}, {
      dtMs, settleMs, onProgress: f => progress('Conditioning · ' + label, (done + weight * conditioning * f) / total)
    });
    const update = (text, n) => progress(text + ' · ' + label,
      (done + weight * (conditioning + (1 - conditioning) * n / (shifts.length + 1))) / total);
    update('No-pulse control', 0);
    // Each identical cell is restored to the same state. With zero current
    // the control is placement independent, so one per resolution suffices.
    controls.push(trial(solver, groups[0].data, inputs, 0, meshUm, dtMs, [0, 0, 0], true));
    for (const [j, deltaUm] of shifts.entries()) {
      update('Placement ' + (j + 1) + '/' + shifts.length, j + 1);
      let row;
      try {
        if (!groups[j].data) throw Error(groups[j].reason);
        row = trial(solver, groups[j].data, inputs, inputs.amplitudeUa, meshUm, dtMs, deltaUm, false);
      } catch (e) {
        row = {valid: false, meshUm, dtMs, deltaUm, reason: e.message};
      }
      const previous = rows.length - shifts.length;
      if (previous >= 0) comparisons.push({coarse: previous, fine: rows.length,
        ...compare(rows[previous], row)});
      rows.push(row);
    }
    done += weight;
  }
  return {schema: 'bts.laminar-disk/1', inputs, rows, comparisons, controls,
    protocol: {
      model: model.id, modelSource: model.source, modelHashes: model.sha256,
      fieldSha256: FIELD_SHA256, diskRadiusUm: 25, sigmaSm: .3, temperatureC: 34,
      settleMs, onsetMs, durationMs, sampleMs, contacts, limits,
      frame: 'Micrometers from disk center, depth +y. Cable axes [x, -z, y]. Shifts translate the disk and both leads together.',
      pulse: 'Cathodic first, equal opposite phases, distant return. Same forcing on independent copies, geometry-specific potential.',
      detector: protocol.solver.detector,
      observation: 'First ideal point minus second, line-source projection of outward currents in a separate full-space conductor. First sample ends at 0.025 ms. No electrode impedance, filtering, direct artifact, or noise.',
      limitsOfUse: 'Synthetic Allen L3 copies, 60 µm axon stubs. No coupling or proof of propagation, biological selectivity or safety.'
    }};
}
