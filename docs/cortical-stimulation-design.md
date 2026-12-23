# Cortical stimulation and recording laboratory

The laboratory at `/simulations/cortical-stimulation/` retains stimulation model
`cortical-stimulation-1.0.0`. The public methods guides are
`/simulations/cortical-stimulation/guide/` and `/simulations/cortex-slab/guide/`.
The former recording page forwards its query string and fragment to the ongoing mode.

## Purpose

Explore direct electrical recruitment at realistic cellular scale, with electrode geometry,
current allocation, pulse duration and material-dependent deliverability kept explicit.
Never infer activation by painting a threshold on field magnitude or by using soma distance
alone. Distinguish anatomical background from cells whose membrane equations were solved.

## Shared experiment

| Mode | Source | Measurements |
| --- | --- | --- |
| `?mode=stim` | Finite-contact drive on active cable trees | Fields, delivered current, membrane responses, recruitment |
| `?mode=evoked` | The same completed stimulation solve | Neural voltage at each contact and optional contact differences |
| `?mode=record` | An independent seeded network of 1,600 point neurons | Ongoing raster and noisy 8 kHz synthetic traces |

One editor and one 3D scene use micrometers, with depth positive below pia.
The layout accepts up to six contacts with X and Y within ±1,000 µm and depths
of 50–1,450 µm. The full depth probe fits even where a contact lies outside the
sampled cortical volume. Stimulation still uses an unbounded conductor.
A zero-weight contact senses voltage without injecting current. Ongoing recordings
use only contact centers. Switching modes preserves the finite geometry, weights
and material settings. Choosing a preset replaces the contact layout.

Changes that invalidate the stimulation solve hide the evoked recording until a
new solve completes. Changing the selected contact or reference preserves the
solve. Moving contacts clears the ongoing signal history. The raw CSV contains
only samples acquired at the current geometry.

## Evoked recording

For an edge from parent p to child i, the inward axial current in nA is
`g × (Vm[p] − Vm[i] + Ve[p] − Ve[i])`. The two endpoints carry equal and
opposite contributions to total outward membrane current. Multiply the edge
current by `lead[i] − lead[p]` and sum the edges. Each lead is the finite
contact's potential per unit current in mV/µA, equivalently µV/nA. The
extracellular potentials use the delivered drive for the completed integration
step. Sample zero is the resting state. Current commands in the original
stimulation plots describe the step starting at the displayed time.

Retain individual contributions until final validity is known. Cells outside
the voltage domain are excluded over the entire run. An empty valid sample
provides no trace. The resulting voltage is relative to infinity and omits
direct stimulus artifact, terminal polarization and electronics noise. The
ongoing network supplies no input to this calculation.

## Implemented stages

1. Scientific specification: primary anatomy, field, interface and membrane references;
   explicit separation of measurements, equations and new reduced-model assumptions.
2. Reproducible population: seeded human V1 L2/3-sized soma volume, nonoverlap packing,
   full-density soma rendering, stable random dynamic sample and idealized branched arbors.
3. Electrical sources: disks, rectangles, annuli and spheres; position/orientation,
   finite-area quadrature, diagonal conductivity tensor, signed current superposition.
4. Interfaces: area-scaled RC polarization, consistent tissue access matrix, shared
   voltage-compliance limiting, actual charge accounting and ideal-source comparison.
5. Active cells: extracellular cable equation, Na/K/M/leak dynamics, independent trees,
   Rush–Larsen gates, implicit Hines voltage solve, separate axon and soma event times.
6. Exploration: electrode arrangements, current steering, field section, 3D inspection,
   first-recruitment replay, response/current/interface traces, recruitment-distance bins,
   saved A/B comparison, configuration and result exports, source-linked methods guide.
7. Verification: analytical field/RC oracles, conservation/invariance checks, active-cell
   convergence, deterministic packing and integrated local-return run; Astro production build.

## Module responsibilities

| Module | Responsibility |
| --- | --- |
| `config.js` | Bounded reproducible parameters, pulse timing, material examples and arrangements |
| `field.js` | Full-space anisotropic kernel, finite-contact quadrature, area, access and RC/compliance |
| `anatomy.js` | Soma population, reproducible sampling and reduced branched morphology |
| `membrane.js` | Active ionic kinetics, tree cable construction, implicit time integration |
| `experiment.js` | Contact exclusions, coupling, pulse integration, recruitment and output arrays |
| `contacts.js` | Shared contact layout, position limits and recording presets |
| `recording.js` | Reciprocal projection, valid-cell summation, reference differences and evoked CSV |
| `ongoing.js` and `ongoing-scope.js` | Seeded point network, independent noise, raster, display filter and raw traces |
| `worker.js` | Cancellable off-main-thread experiment lifecycle |
| `view.js` | Physical-scale 3D somata/neurites/contacts and fixed quantitative field color maps |

## Validation scope

`tests/cortical-recording.mjs` compares evoked voltages with an independent
calculation of capacitive, Na, K, M and leak currents. It also covers timing,
invalid-trajectory removal, passive sensing, zero drive, contact differences,
history clearing and old links. `tests/simulation-models.mjs` checks source
and noise reproducibility in the ongoing model.

`tests/cortical-stimulation.mjs` checks numerical correctness under explicit analytical and
benchmark cases. It does not experimentally validate human activation thresholds. The
geometry and spatial channel distribution are a new reduced model, not a port of an
experimentally fitted reconstructed neuron. See the public guide for complete equations,
units, assumptions and sources. No synaptic network or optical model is represented.

## Extension boundary

For optogenetics, retain anatomy, membrane states, sample identity and analysis. Implement a
separate wavelength-dependent light-transport source and opsin photocycle current; validate
both against appropriate measurements. Do not reuse the electrical inverse-distance kernel
as a light model. Reconstructed morphologies, tissue/CSF boundaries, equipotential contact
solves, myelin and synapses are independent future upgrades, each requiring new benchmarks.
