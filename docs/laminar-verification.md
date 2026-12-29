# Checking one disk pulse in the Cortical Laboratory

The active trial uses the target and its two neighbors at their displayed positions relative to the disk. Only the positions and pulse settings carry over from the population. The worker replaces the three cells with independent copies of [Allen 601927090](https://github.com/AllenInstitute/Human_all_active_models_EAP), a fitted human layer III interneuron with a 60 µm axon stub. A separate reference places the target exactly as in [the finite-disk study](cortex/FINITE_RIGOR.md) and adds copies at ±70 µm along the scene’s lateral Z axis. The reference uses 70 µA, 200 µs per phase and 100 µs between phases. These are numerical experiments.

## Calculation

- Distances are in µm from the disk. A scene coordinate (x, y, z) maps to cable coordinates (x, −z, y). A positive displacement moves the disk and both observation points. All three reconstructions retain their published orientation.
- The [finite-contact sampler](../src/lib/cortex/finite-contact.js) reads the original SHA-256 checked field for the 25 µm radius disk at 0.3 S/m. Every membrane capsule must fit inside the field cylinder, at least 25 µm below the plane and at most 250 µm deep or 250 µm off axis. The run rejects overlapping somas and reports missing trials explicitly. Arbor intersections between copies, tissue displacement and synaptic interactions are outside this calculation.
- The [Single Neuron Control solver](../src/lib/crystal-palace/fields/active-response.js) conditions the cell for 100 ms at 34 °C. For each independent copy it restores the same initial state and applies that copy’s signed extracellular potential at each compartment. The negative phase starts at 5 ms, followed by a gap and a positive phase of the same width. Each phase is integrated over the overlap with the current step. A matched zero-current control must be quiet at each resolution.
- The voltage detector checks every internal step over 12 ms. A qualifying somatic waveform crosses −25 mV upward, reaches 0 mV within 3 ms and returns below −40 mV. A local crossing without that waveform remains visible. A crossing during the pulse may reflect direct polarization. None of these observations establishes axonal propagation.
- The disk package supplies only the stimulus potential. The separate neural readout uses the [line-source lead field](../src/lib/cortex/volume-conductor.js) for two ideal points along +x, 50 and 200 µm from the center. At each completed 25 µs interval it projects outward membrane currents in nA onto the first lead minus the second in µV/nA and adds all three cell contributions. This infinite conductor approximation omits the disk boundary for recording, impedance, direct drive artifact and electronics. The CSV contains interval-mean drive and target extracellular potential, end-of-interval soma voltages and neural contributions.
- The [existing comparison procedure](../src/lib/crystal-palace/fields/verification/compare.js) evaluates adjacent pairs at unchanged physical coordinates and pulse settings. It compares 40, 20 and 10 µm cable meshes at 5 µs, then 2.5 and 1.25 µs integration steps at 10 µm. The full check repeats at six ±5 µm shifts. See the [original study](cortex/SELECTIVITY_VERIFICATION.md) for its limits. Its Neuropixels pad geometry, reference pulse and previously reported response rates do not apply to this disk.

## Reference result

All 35 driven trials finished. All five no-pulse controls were quiet. At every position, the 40 µm mesh missed a local target crossing seen at 20 and 10 µm. The seven 40→20 µm comparisons therefore failed. The remaining 21 of 28 adjacent comparisons passed. The maximum absolute current residual across the driven trials was 2.29 × 10⁻¹² nA or less.

At nominal placement with a 10 µm mesh and a 5 µs step, a dendrite crossed −25 mV at 5.096676 ms, during the first phase. Neither the target nor either neighbor met the somatic criterion in any trial. The reference illustrates why it matters to distinguish local polarization, a somatic waveform and numerical agreement.

## Reproduce

Run `node --test tests/laminar-verification.mjs` from the repository root. This compares the target’s first local crossing and first 12 ms of somatic voltage against the existing finite-contact experiment at all 241 common sample times. The drivers share membrane equations. Their agreement checks the coupling, coordinates and timing. An independent biological validation would need matched recordings from the target and bystanders.

For the complete placement study, choose **Disk reference**, **Five resolutions × seven positions**, then **Run check**. The **Run JSON** download includes the geometry, model hashes, phase settings, controls, unresolved trials, traces and numerical findings. A saved input can also be rerun locally with Node.

```js
import {readFile} from 'node:fs/promises';
import {verify} from './src/lib/laminar/verification-core.js';
const read = path => readFile('./public' + path);
const result = await verify({source: 'reference', study: 'full'}, {read});
console.log(result.comparisons.filter(pair => pair.pass).length, result.comparisons.length);
```

To repeat a saved scene, pass the downloaded JSON’s `inputs` object as the first argument. The worker recalculates each response from the validated input settings.
