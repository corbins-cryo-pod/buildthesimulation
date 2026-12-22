import { loadInterfaceModels, runInterfaceExperiment, interfaceBuffers, validateInterfaceConfig, makeInterfaceCells } from './interface-experiment.js';
import { runInterfaceComparison } from './interface-comparison.js';
import { makeInterfaceDesign } from './interface-field.js';
import { INTERFACE_ENGINE_MANIFEST } from './interface-build-manifest.js';
import { cellAsset } from '../crystal-palace/validation/cell-asset.js';

export async function solveProbe(data, send) {
  if (!['run', 'compare', undefined].includes(data.type)) throw new Error('Unsupported experiment request.');
  const config = validateInterfaceConfig(data.config);
  send({ type: 'progress', message: 'Loading original human neuron models…' });
  await loadInterfaceModels(config, cellAsset);
  const annotate = result => {
    result.solverSourceHashes = { ...INTERFACE_ENGINE_MANIFEST.sourceHashes };
    result.engineManifestVersion = INTERFACE_ENGINE_MANIFEST.version;
    result.replayPrecisionMv = null; // Float32 visualization; no 0.01 mV archive quantization.
    return result;
  };
  if (data.type === 'compare') {
    const comparison = runInterfaceComparison(config, data.spec, status => send({ type: 'progress', ...status }));
    annotate(comparison.baseline); annotate(comparison.variant);
    send({ type: 'comparison', comparison }, interfaceBuffers(comparison));
  } else {
    send({ type: 'geometry', design: makeInterfaceDesign(config.contactGeometry), cells: makeInterfaceCells(config) });
    const result = annotate(runInterfaceExperiment(config, status => send({ type: 'progress', ...status })));
    send({ type: 'result', result }, interfaceBuffers(result));
  }
}
