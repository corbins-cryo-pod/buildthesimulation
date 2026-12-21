# Can the same pulse isolate a soma under small changes?

## Review and implementation plan, 21 December 2026

The single-neuron tour poses a question about independent control. A successful command requires a responding target and observation of the bystanders on the same trial. The sheet screen, floating rows and network commands have different endpoints, denominators and anatomy. Pooling them into a success rate would obscure those differences. The site assessment also identified slow solves and uncertainty hidden behind precise readouts. The first implementation therefore follows one field calculation through the active cells to an ideal differential voltage, with a replay available immediately.

1. **Reproduce the existing experiment.** Fix the cell, copies, placement, waveform and reference. Require a quiet control. Check the saved baseline event and both neighbors before interpreting new measurements.
2. **Connect only compatible quantities.** Pass signed extracellular potentials to the active cable and sample its outward membrane currents on the same integration steps. Show fields, response, and recording on one clock. Save a versioned record of all inputs, assumptions, controls, failures and outputs. Allow a fresh run from the exported settings.
3. **Challenge the answer.** Shift the probe without refitting. Repeat every placement with smaller cable compartments and shorter steps, varying one at a time. Compare waveforms as well as event labels. Expose failed checks alongside each result. Keep a cancelled or broken run distinct from a completed run with adverse findings.
4. **Resolve numerical discrepancies before fitting.** For any failed mesh comparison, regenerate finer variants of the same reconstruction from its original source. Check topology, area, section mapping, axon representation and recordings against a separate native implementation at matched settings. Refine pad integration separately. Keep the original limits and report divergences.
5. **Calibrate, freeze, then test independently.** See the evidence requirements below. Do not tune against the published replay, a displacement series or already inspected test sweeps.
6. **Expand one mechanism at a time.** Prioritize a passing axon with a distal propagation endpoint, then tissue boundaries and electrode impedance. Add an acquisition chain with measured noise, reference, amplifier and sorting error. Require the same controls, a compatible measurement and a full rerun for each addition. Repeated commands and network recruitment need separate protocols. For sensory tasks use held-out clips or listening tasks. For growth, mechanics and grafts match loading, temperature, time and measured endpoints before comparing models.

## Inventory and interfaces

All paths are relative to the repository root. The baseline source revision is 69303e3a9c15ec57abdc0b78295c1780ace07122.

| Source | Input and output | Scope and checks |
| --- | --- | --- |
| src/lib/crystal-palace/fields/geometry.js and solve.js | Catalog mm to world µm. Finite signed pad samples and conductivity give potential per current and its gradient. | Homogeneous unbounded conductor. tests/palace-neuron-fields.mjs covers units, geometry and reciprocity. Its passive membrane drive is excluded from this active experiment. |
| src/lib/crystal-palace/fields/selectivity-model.js and patterns.js | Fixed group, selected return, phase weights, six axial translations and overlap detection. | tests/palace-selectivity-study.mjs and tests/palace-selectivity-patterns.mjs cover design and classification. Keep src/lib/crystal-palace/fields/selectivity-example.json as the original regression target. |
| src/lib/cortex/model-library.js, active-morphology.js and active-cable.js | Published geometry and fitted channels to voltage and total membrane current for every node. | public/models/cortex/library/allen601927090-{40,20,10}.json.gz are variants of one specimen. Zero-area junctions enter the cable, but do not emit membrane current. |
| src/lib/crystal-palace/fields/active-response.js | Condition and restore the cable, apply phase fields and check events at every time step. | tests/palace-selectivity-active.mjs covers partial trials, timing and reset. A completed-step observer exposes currents without changing the equations. |
| src/lib/crystal-palace/fields/verification/ | Maps the above to one versioned protocol, replay, active solver, common-clock measurements and comparison report. | tests/palace-verification*.mjs check the contract, measurement, regression and numerical screens. |
| docs/cortex/PALACE_EXCITABILITY.md, PALACE_AXON_PROPAGATION.md and docs/recordings/INTEGRATION.md | Prior single-cell recordings, an extended axon model and separate recording datasets. | Different specimen or biophysics, stimulus or preparation. None provides matched target and neighbor observations for this experiment. |

## Intended use and acceptance criteria

Investigate how the classification of **one fixed modeled pulse** depends on discretization and device translation. The primary observable is one qualifying somatic waveform in the target and none in either copy. Report local crossings separately. Do not infer axonal transmission, reliable repeated control, clinical benefit, safety, or hardware stimulation capability. The catalog probe supplies hypothetical geometry only.

The baseline uses Allen 601927090 at 34 °C, copies centered at ±150 µm on X, site 0 at (0, 0, −55) µm, distant return, 0.3 S/m, negative then positive 25 µA for 500 µs each after 0.2 ms. Start each 12 ms trial from 100 ms of conditioning. Require upward crossing of −25 mV at the soma, overshoot to at least 0 mV within 3 ms and recovery below −40 mV. Reject overlap, nonquiet control, solver failures and incomplete or unbalanced currents. Never assign missing responses to the silent group.

Adapt the numerical screens from [the existing refinement protocol](TARGETED_REFINEMENT.md). Compare adjacent 40, 20 and 10 µm cable variants at 5 µs, then 5, 2.5 and 1.25 µs steps at 10 µm. Require all three cell labels to match, somatic event shifts ≤0.1 ms, worst per-cell unaligned voltage RMS ≤1 mV, maximum error ≤5 mV, differential recording RMS difference ≤max(0.01 µV, 5% of the finer absolute peak) and maximum absolute current residual ≤1e−8 nA. All pairs must pass for agreement over this tested range. The finest solution is a comparator. These checks cannot establish asymptotic convergence or biological accuracy.

At each resolution move all contacts by ±5 µm along one axis at a time. Show the nominal setting separately from the six perturbations. Report unresolved runs and the range of observed event times. These seven deterministic positions have no population probability interpretation. The full run compares four adjacent resolution pairs at each of seven positions. It reuses a separate zero control per resolution because all three cells are independent and the zero field is position invariant.

## What changed in the full study

The integrated replay includes 35 driven trials and five quiet controls. All 40 finished. The nominal result at 10 µm and 5 µs reproduces the previous target-only response at 2.566 ms. No neighbor met the somatic criterion. Among the seven positions, the nominal position and all three +5 µm shifts produced target-only waveforms at every tested resolution. The +Z event began during the drive, so direct forcing is a concern. The table gives target AP time in ms from trial start. Local denotes a crossing without a qualifying somatic event.

| Mesh (µm) | Step (µs) | Nominal | −X | +X | −Y | +Y | −Z | +Z | Target only |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 40 | 5 | 1.472 | 1.820 | 2.083 | 1.593 | 1.520 | Local | 0.607 | 6/7 |
| 20 | 5 | 2.302 | Local | 2.932 | Local | 3.361 | Local | 0.604 | 4/7 |
| 10 | 5 | 2.566 | Local | 3.277 | Local | 3.833 | Local | 0.605 | 4/7 |
| 10 | 2.5 | 1.991 | Local | 2.718 | Local | 2.790 | Local | 0.601 | 4/7 |
| 10 | 1.25 | 1.717 | Local | 2.465 | Local | 2.404 | Local | 0.599 | 4/7 |

Only 13 of 28 resolution pairs met all limits. At nominal placement, 0 of 4 passed. Moving from 20 to 10 µm at 5 µs changed nominal AP time by 0.264 ms and the unaligned target voltage by 8.84 mV RMS. Halving 2.5 µs again at 10 µm changed it by 0.274 ms. Both timing changes exceed 0.1 ms. This is a failed numerical screen even though the nominal response label stayed the same. The worst absolute current residual was below 2.5 × 10⁻¹² nA.

**Next decision.** Keep these results exploratory. Start with finer versions of 601927090 and native reference traces for the nominal, −X and −Y placements. Recheck the +Z result with the direct-forcing warning visible. Hold the waveform and physical placement fixed and separate temporal, cable and pad-sampling changes. The project’s existing native 5 and 2.5 µm research meshes belong to a different specimen. Substituting them would confound cell identity with mesh size.

## Evidence needed for the next decision

The [Allen human all-active models](https://github.com/AllenInstitute/Human_all_active_models_EAP) provide an existing fit and reconstructed morphology. This release does not change any fitted parameter. The [Allen cell types archive](https://alleninstitute.github.io/AllenSDK/cell_types.html) is a candidate source for intracellular benchmarks. The prior [excitability study](PALACE_EXCITABILITY.md) used Allen 571654895, NWB 618228920. It fitted sweeps 51, 41, 68 and 15 and tested sweeps 58, 54, 14 and 12. Those test sweeps were already known. Three of four spike counts matched, but only three of 15 observed spikes had predictions within 5 ms. The different cell, reduced cable and intracellular drive prevent treating that comparison as an independent test of extracellular selectivity.

A [combined array, optical and patch-clamp study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4980679/) illustrates how compartment identity can be checked. Its preparation does not establish performance here. No paired, independently labeled measurements matching these three human cells and this electrical geometry were identified in the site assets.

Before looking at new test outcomes:

1. With a neurophysiologist, define the preparation, measurement window, detection rule, position error model and minimum data quality. Include sham commands and independently observed bystanders. Specify how exclusions, unobservable neighbors and incomplete traces are handled.
2. Reserve entire preparations, donors and sites for testing. Keep repeated commands from one preparation together. Document the fit history, permission to reuse the data and subject overlap. On training data alone estimate any new parameters and uncertainty, then freeze code, asset hashes, preprocessing and parameters.
3. Predefine the primary comparison of predicted and observed three-cell response patterns. Report target misses, false recruitment, latency error on one-to-one matches, recorded waveform error, abstentions and intervals clustered by preparation. Agree on sample size and acceptance limits with domain experts before unblinding. Keep failures visible and require fresh test data after tuning.
4. A clinical use would require a clinician-defined decision, population, comparator, benefit and harm endpoints and prospective evaluation against existing practice. No such decision is authorized by this experiment.

## Running the experiment

Open [Selectivity verification](https://buildthesimulation.com/simulations/neuron-selectivity/verification/) from the simulations directory, the Single-Neuron Control tour, Electric Fields or Active Selectivity. The page initially displays a precomputed run. A new solve happens in a worker and can be terminated. Its progress estimate weights the number of integrated nodes and steps. A cancelled run produces no new record. A failed control or asset read stops the run. A failed individual solve makes the affected trial inconclusive and withholds its summed trace. A completed trial can still fail numerical agreement.

**Run JSON** saves the displayed record. **Load setup** accepts that versioned protocol, reads the adjustable inputs and ignores all imported results. Select **Run study** to recalculate. **Trial CSV** contains the current trial's 480 completed 25 µs intervals. Inputs use µm, µs, µA and S/m. Voltages use mV in the cable and µV at the sensor. No random draw or seed is used. The solver samples a signed finite pad lead for each node. Each step supplies the outward membrane currents in nA. The [forward projection](https://lfpykit.readthedocs.io/en/latest/_modules/lfpykit/models.html) uses the difference between sites 2 and 12 in µV/nA. The recording includes the cells’ forced responses and excludes direct stimulus artifact.

From a checkout with the project dependencies installed, regenerate and verify the record with these commands.

```sh
node scripts/palace-verification.mjs
node --test tests/palace-neuron-fields.mjs tests/palace-selectivity-*.mjs tests/palace-verification*.mjs
```

The recording test separately constructs the square-pad lead field in SI units and recomputes voltage from intracellular axial flow. This shares the active integrator and is an independent check of the measurement calculation only. The original control and pulse are compared against the earlier saved replay. No absolute physiological claim follows from either regression.

## Stage-resolved nominal diagnostic

`node scripts/palace-nominal-diagnostics.mjs` reads the unchanged checked-in baseline (or a supplied JSON/gzip path, or `-` for stdin), without rerunning or overwriting the original. It measures target-soma RMS per half-open window on the original unaligned clock: before drive, its two phases, and recovery, including the final sample. The corresponding zero-drive pair is reported separately, not subtracted.

Across the four nominal pairs, the quiet-control and pre-pulse window errors stay below 0.001 mV. The largest first-phase RMS is 0.139 mV; the second phase ranges from 0.736 to 3.950 mV, and recovery ranges from 9.318 to 13.145 mV. This localizes the visible discrepancy to the stimulus/recovery trajectory rather than a large somatic resting offset. It cannot exclude hidden state differences or distinguish field coupling, channel dynamics, or discretization. Next, compare compartment-level drive and state at both phase boundaries against an independent matched reference. The original all-cell and recording acceptance gates are unchanged.
