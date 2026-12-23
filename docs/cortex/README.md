# Neural Interface Laboratory

Open [the laboratory](https://buildthesimulation.com/cortex/). The target, input, recording lead, playback clock and pinned response belong to the same workspace. Old field, selectivity and verification links forward to this page with their setup and fragment.

## Running an experiment

1. **Observe** opens on human specimen 571654895 with 0.3 nA of labeled somatic background current. Turn it off to observe an undriven cell. A patch reads the soma and a second trace reads an extracellular lead. The sampled-pad monitor observes only the target.
2. **Experiment** starts a fresh conditioned solve with the background drive off. Choose the current source, check placement and run. A movable recording electrode can read retained membrane currents at another location without changing the response. Pin a trace before changing the input to compare two responses on their original time grids.
3. **Optimize** sweeps injected patch current or external point current. For sampled pads, compare five return patterns, search for a current window or rank candidate contacts, currents and positions. Apply a candidate to record its full response.
4. **Verify** checks current clamp at a finer time step and can also test point displacement with a fixed population. For sampled pads, [Phase 1](SELECTIVITY_VERIFICATION.md) tests placement and numerical refinement. [Phase 2](SELECTIVITY_PHASE_2.md) compares one fit against human current-clamp data from six donors. This evidence applies to the studied fit and protocol.

## Model scope

| Input | What it calculates | Related notes |
| --- | --- | --- |
| Somatic current clamp | A fitted cortical cell, intracellular drive in nA, voltage replay and ideal extracellular recording | [Cell library](CELL_LIBRARY.md), [current steps](CURRENT_STEPS.md) |
| External point contacts | A Utah stimulus in µA and local return. A single cell or distinct specimens placed in a cloud, grid or shell. Utah, N1 and Neuropixels offer recording sites. | [Architecture](ARCHITECTURE.md), [population history](POPULATIONS.md) |
| External finite disk | A pinned disk field coupled to one active cell within its coverage. The linked study compares point and disk stimulation. The disk has no extracellular recording lead. | [Finite integration](FINITE_CONTACT_INTEGRATION.md), [finite rigor](FINITE_RIGOR.md) |
| External sampled pads | A fitted target and one, two or four independent neighbors with a differential pad recording. Single trials retain compartment data for replay and movable recording. Search and verification rows retain sampled traces. | [Selectivity verification](SELECTIVITY_VERIFICATION.md) |
| Passive stimulation and recording | A pad pulse or prescribed inward current on cortical, retinal, auditory or nerve morphologies. Local membrane change is relative to rest. The passive model cannot predict spikes. | [Methods](https://buildthesimulation.com/cortex/methods/#pad-model) |

## Transferring a setup

The cortical library has fourteen human EAP fits and two human epilepsy basket-cell adaptations. A target change keeps the membrane revision paired with its own morphology. Pad coordinates rotate the reconstruction 90° about X. The movable tip follows the cell through the change of coordinates. The electrode models retain their own poses and returns.

On transfer from pads, the lab checks active point contacts for membrane clearance. If the standard unrotated array at the origin fails, the lab tries a nearby rigid translation, reports it and offers Undo. For a custom pose, choose **Find nearby placement** to request the same check. An excluded neighbor prevents a selectivity recommendation.

Point and pad stimuli carry compatible current, phase width and conductivity settings. Pad phases use 10 µs increments. The active pad minimum is 0.01 µA and the passive maximum is 20 µA. Current-clamp injection stays in nA. The disk uses its fixed waveform. Exports preserve the drive units and the saved sample times. The comparison shows only compatible voltage baselines and never extrapolates a shorter recording.

The active engine remains `cortex-active/0.2.0`. Single-cell setups use `cortex-experiment/2`. The retired [eight-contact probe](INTERFACE_LABORATORY.md) and [paired probe experiments](INTERFACE_COMPARISONS.md) remain documented for offline reproducibility.

Historical handoff documents retain the state and limitations of their dated
milestone. The retained offline disk package is at
[`workbench/cortex-finite-contact-field/`](../../workbench/cortex-finite-contact-field/).
The [platform review](../platform/REVIEW_2026-10-18.md) records the integration's
remaining gaps and staged development plan; proposed capabilities are not shipped
features.

## Electrical workbench milestone

The point-contact tools include detailed replay and comparison controls.
A concise first-run guide, nine complete human-cell examples, separate physical-quantity
legends, configurable applied-potential slices, labeled guide tips, shared
near-contact diagnostics and explicit pial/apex-depth controls connect the
geometry to the numerical experiment. Current input edits require rerunning;
display edits update immediately. Default replay is 1 biological ms/s, with
phase jumps and individual sample stepping.

See [EXAMPLES](EXAMPLES.md), [REFINEMENT](REFINEMENT.md) and the public methods
page. Example outcomes are reproduced calculations, not biological thresholds.
The 3×3 refinement study preserves physical morphology/channel totals and
reports failed gates transparently. These historical gates do not establish
convergence of the later finite-contact experiments.

```sh
node scripts/verify-cortex-examples.mjs
node scripts/cortex-refinement-study.mjs
node scripts/benchmark-cortex-workbench.mjs
```

## What does not work yet

No coupled networks, regional tissue scans, layered conductivity, solved finite
shank body or finite exposed Utah tip model, acquisition electronics, mechanics
or independent experimental validation. No clinical,
device-performance or tissue-safety inference is supported. See [ROADMAP](ROADMAP.md).
Active numerical verification is not held-out biological validation. The source
models are not a measured M1 circuit; their short axons and mixed-species channel
kinetics retain the limitations of the original fits. See
[ACTIVE_MODEL](ACTIVE_MODEL.md) for source, license and exact scope.

## Development

Use Node 22 and the existing lockfile. No website/runtime dependency was added.

```sh
npm ci
node --test tests/cortex-laboratory.mjs
npm test
npm run build
node scripts/verify-cortex-build.mjs
# Serve dist in a separate terminal with python3 -m http.server 8766 --directory dist
# The browser check uses Python Playwright and Chromium.
python3 scripts/test-neural-interface-browser.py --base http://127.0.0.1:8766
node scripts/benchmark-cortex.mjs
node scripts/benchmark-cortex-active.mjs
npm run dev
```

Run `npm test` to exercise all `tests/*.mjs` files.
Static artifact checks verify built routes, search integration and bundled worker
wiring. The Node worker bridge checks the actual worker module's protocol and
transferred output; neither substitutes for browser interaction QA.
The benchmark writes the small tracked `benchmarks/latest.json`, not raw recordings.
Client exports are local browser downloads and do not upload neural data.

Optional independent-reference regeneration (not required for normal website tests):

```sh
python -m venv .venv-cortex-reference
.venv-cortex-reference/bin/python -m pip install -r scripts/cortex-reference-requirements.txt
.venv-cortex-reference/bin/python scripts/cortex-neuron-reference.py
.venv-cortex-reference/bin/python scripts/cortex-neuron-arbor-reference.py
.venv-cortex-reference/bin/python scripts/cortex-lfpykit-reference.py
node --test tests/cortex-neuron-reference.mjs tests/cortex-neuron-arbor.mjs tests/cortex-lfpykit-reference.mjs
```

Keep the environment outside the checkout if preferred; never commit it. These
are offline reference packages, excluded from the website. Fixtures record
package versions, NEURON build, generator/input hashes and exact configurations.
Run the arbor generator before the LFPykit generator, which consumes its independent
membrane currents. See [REFERENCE_COMPARISONS](REFERENCE_COMPARISONS.md) for scope.

### Active reference reproduction

Original model assets and the noncommercial Allen Institute Software License are
retained at `public/models/cortex/allen571654895/`. Original NMODL sources and
license are in `scripts/cortex-active-mechanisms/`; they run offline, not in the
website. Compile them outside the checkout with the pinned NEURON installation:

```sh
# From the repository root; use the environment prepared above.
cortex_repo_dir="$PWD"
mkdir -p /tmp/cortex-active-reference-build
cd /tmp/cortex-active-reference-build
CC=gcc CXX=g++ "$cortex_repo_dir/.venv-cortex-reference/bin/nrnivmodl" "$cortex_repo_dir/scripts/cortex-active-mechanisms"
export CORTEX_ACTIVE_MECHANISM_LIBRARY="$PWD/x86_64/libnrnmech.so"
cd "$cortex_repo_dir"
.venv-cortex-reference/bin/python scripts/cortex-active-model.py
.venv-cortex-reference/bin/python scripts/cortex-active-neuron-reference.py
.venv-cortex-reference/bin/python scripts/cortex-active-threshold-reference.py
node --test tests/cortex-active.mjs tests/cortex-active-reference.mjs tests/cortex-active-thresholds.mjs
```

Compiler/library paths vary by host. This managed runtime additionally needed
`NMODL_PYLIB` pointing to its Python shared library. No compiled library is
committed. Full physical-compartment voltage/current references use hashed
gzip/int32 delta fixtures with explicit quantization far below test tolerances.
The main reference also retains exact snapshots, dense soma/contact signals,
internal-step crossing times and held-voltage channel trajectories.

## Documentation map

| Document | Purpose |
| --- | --- |
| [AUDIT](AUDIT.md) | Inspected base, reusable code and limitations |
| [ARCHITECTURE](ARCHITECTURE.md) | Boundaries, data contract and coupling |
| [RESEARCH](RESEARCH.md) | Scientific evidence, solver/license review and gaps |
| [PHYSICS](PHYSICS.md) | Equations, signs, units, boundaries and algorithms |
| [PARAMETERS](PARAMETERS.md) | Assumptions, defaults, uncertainty and provenance |
| [VALIDATION](VALIDATION.md) | Verification matrix versus empirical validation |
| [REFERENCE_COMPARISONS](REFERENCE_COMPARISONS.md) | Independent NEURON/LFPykit construction, results and limits |
| [EXAMPLES](EXAMPLES.md) | Exact curated experiments, measured outcomes and reproduction |
| [REFINEMENT](REFINEMENT.md) | Predeclared 3×3 convergence study and unresolved gates |
| [ACTIVE_MODEL](ACTIVE_MODEL.md) | Human active model provenance, conventions and verification gates |
| [PERFORMANCE](PERFORMANCE.md) | Measured cost, limits and benchmark procedure |
| [DECISIONS](DECISIONS.md) | Accepted/rejected choices |
| [ROADMAP](ROADMAP.md) | Dependency-gated next work |
| [PROGRESS](PROGRESS.md) | Handoff, checks and review status |
| [FINITE_CONTACT_HANDOFF](FINITE_CONTACT_HANDOFF.md) | Verified finite-disk source/data package and next-worker integration instructions |

The structured evidence and parameter registry is
`src/lib/cortex/evidence.js`, used by the public methods page and JSON export.
Treat repository source and the exported versioned configuration as authoritative.

## Single-cell and population workspaces

`/cortex/` opens the original single human-cell intracellular soma-spike example. The seeded distance cloud, angle randomization, shells, grids and multi-cell replay now live at `/cortex/population/`. The population panel is mounted only on that separate route; ordinary single-cell visits do not generate or load a population. Both routes retain the shared active-cell solver, source models, electrode controls and numerical evidence. `/cortex/interface/` remains the integrated finite-contact laboratory.
