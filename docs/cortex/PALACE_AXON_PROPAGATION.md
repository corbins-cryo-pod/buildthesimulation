# Axon propagation in the Simulation Laboratory

**Research question.** Can the released array elicit A alone, B alone and both together while sparing C? Does the modeled response travel along an axon? This experiment asks those questions separately. A second experiment, [Joint trials](PALACE_VALIDATION.md#two-different-questions), estimates residual association from repeated observations under fixed conditions. Four deterministic commands cannot establish statistical independence.

## Try it

- Open **Neuron validation → 05 Axon propagation** from the laboratory, or use `/simulations/crystal-palace/validation/?test=axon` for the standalone page. The in-room route is `/simulations/crystal-palace/?experiment=validation&test=axon`. Append `&cell=601927090` to start on cell B.
- Start with **Soma check**. Scrub the time bar or play the arrivals. Rotate the projected tree by dragging it. The pale path is the longest traced path, gold indicates the last 0.55 ms of resolved crossings and green marks earlier crossings. Pink shows unresolved sites for the whole trial. The map is a timing diagram over real geometry. It does not display instantaneous voltage or determine the source of excitation.
- Switch to **A only**, **B only** and **Both**, then check **Neither**. Each row reports the soma, the monitored path, the number of tip events and unresolved tips. The soma code is 1 for a qualifying event, 0 for no threshold crossing and ? for an unresolved result.
- In **Array test**, **Test with traced axons** carries the command, design, gap, drive and time step across. Use a stage-10 release from the four-contact Microfabrication simulator or import its JSON. The solver checks the actual masks and rejects invalid layouts. Recompute after editing. The worker can be cancelled. A 20 µm mesh with a 5 µs time step and either single refinement are cached for the reference settings.
- **Export run** downloads the configuration, three results, detector outputs, arrival arrays, source hashes and probe voltages. The ordered arrivals correspond to positive-area axonal nodes in the matching arbor file. Null indicates no crossing, −1 is unresolved and other values are first qualifying times in ms. **Probe voltages** saves the selected cell and command as CSV. Times start at the recording origin.
- In the atrium, **Project traced cell** displays the static tree, path and probe markers. The XR panel supports the five commands, cell cycling, reference or saved fabrication, numerical refinements, solver and projection. Use the screen for scrubbing, numeric entry, file transfer and full tables.

## Data and assumptions

These are alternative geometries for three [Allen Institute human cortical models](https://github.com/AllenInstitute/Human_all_active_models_EAP). The [original benchmark](PALACE_VALIDATION.md) retains the 60 µm synthetic axon and the available somatic recording windows. No benchmark was refit. The new experiment preserves the original type-2 SWC branches and attachment, assigns each fitted axon mechanism uniformly across the traced membrane and uses no myelin. The traced axon was not used in the original fit. Branch diameters, membrane properties and cut ends can change recruitment. Endpoints may be truncated and do not imply synapses.

| Cell | Specimen | Axon origin | Axonal SWC points | Axonal sections | Tips | Total length (mm) | Longest path (µm) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| A | 571654895 | soma | 13,499 | 144 | 73 | 15.566 | 1,476 |
| B | 601927090 | dendrite 4 | 488 | 5 | 3 | 0.555 | 504 |
| C | 508378649 | soma | 9,345 | 149 | 75 | 10.785 | 1,029 |

The [model license](../../public/models/cortex/propagation/LICENSE.txt) is included with the derived assets. The upstream [SWC files and fitted parameters](../../public/models/cortex/human-eap) are unchanged. Every generated arbor includes file hashes. Numerical and source provenance are also recorded in the replay and check files.

## Experiment

At 34 °C, initialize at −80 mV and condition each cell for 100 ms. Each command starts from a fresh copy of the same state. A, B and C sit above E02, E03 and E04 in XY. Translate each reconstruction to maintain a 10 µm minimum membrane clearance. The reference fabrication has a 64 µm pitch, 48 µm site diameter and 36 µm nominal openings. The field averages the exposed 2 µm squares in a homogeneous 0.3 S/m infinite medium with a distant return. Cells are independent cable solves and may overlap. No tissue boundaries, coupling, synapses, electrode kinetics, passing axons from other cells or hardware constraints are modeled.

E02 and E03 independently receive the modeled command or remain off. At 1 ms, each active site applies a −20 µA phase for 0.2 ms, a 0.1 ms gap and a +20 µA phase for 0.2 ms. The fifth case turns the array off and injects 2 nA into each simulated soma separately for 3 ms from 1 ms. These are simulation inputs only. The experiment provides no device operating or safety guidance.

Monitor the soma and all positive-area axon compartments at the solver step. Save four voltage traces every 20 µs through 24 ms. Select the nearest compartment centers at 10%, 50% and 90% of the longest path, measured along the axon from its own attachment. Each section uses the next odd count at least as large as its length divided by the requested mesh size. The soma uses one compartment.

A qualifying event has a single upward −25 mV crossing at or after onset, a nonnegative peak within 3 ms, and recovery below −40 mV within the trial. Interpolate crossing time between integration samples. Repeated, early or incomplete crossings are unresolved. An outward or inward sequence requires a qualifying event at every compartment between probes 1 and 3, with crossing and peak times ordered by at least two time steps at successive probes. Allow local reversals in crossing time of at most one solver step. Otherwise a path with any crossing is unresolved. A silent path only describes the tested interval. The speed estimate divides probe-to-probe arc length by absolute delay. It cannot establish causal propagation, initiation site, transmission to another neuron or biological velocity.

## Reference findings

The reconstructed cells produced no soma or axon crossings for any array command at 20 µm / 5 µs, 10 µm / 5 µs or 20 µm / 2.5 µs. The array misses every active target pattern here. A deterministic all-zero response supplies no evidence of useful independent control.

For the separate soma control, the three numerical settings agree on all three path classifications. At 20 µm / 5 µs, A crosses at 3.491 ms at the soma and 4.851, 9.502 and 14.199 ms at the probes, with 73/73 tip events. One axonal compartment outside the monitored interval remains unresolved. B has repeated crossings at all four recording sites and all three tips are unresolved. C crosses at the soma at 3.536 ms with local proximal activity, no crossings at the probes and 0/75 tip events.

For the reference recipe the height control keeps mesh, clock, observation window and detector fixed. A and C stay silent. This table shows cell B only. Moving the short model changes the response. At equal soma height the B-only command still differs between geometries. Geometry and the distribution of fitted channels over that geometry both change.

| Model of B | Soma height (µm) | Neither | A only | B only | Both |
| --- | ---: | ---: | ---: | ---: | ---: |
| Short, gap fixed | 29.76 | 0 | 1 | ? | 1 |
| Short, soma height matched | 41.11 | 0 | 0 | 1 | 0 |
| Traced, gap fixed | 41.11 | 0 | 0 | 0 | 0 |

The ordinary Array test uses a 40 µm mesh, a shorter window and a different event detector. Its outputs are useful for comparison but should not be substituted for the matched controls above.

## Numerical checks

Native NEURON 9.0.1 uses the same morphology, fit and exposed site masks. A separate Python field calculation supplies the extracellular mechanism. The native simulation finishes before it reads the web voltage results. Across 3 cells × 5 cases × 4 probes × 1,201 samples at 20 µm / 5 µs, maximum absolute discrepancy is below 0.000051 mV and sampled crossing counts agree on all 60 traces. These checks establish numerical agreement at the saved precision for this setup. The two solvers share modeling assumptions and have no matching biological axon measurements.

| Native mesh (µm) | Nodes | P1 (ms) | P2 (ms) | P3 (ms) | A speed (m/s) | Change |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 1,486 | 4.851 | 9.502 | 14.199 | 0.1258 | — |
| 10 | 2,580 | 4.302 | 7.984 | 11.536 | 0.1635 | +29.9% |
| 5 | 4,730 | 4.235 | 7.605 | 10.877 | 0.1780 | +8.9% |
| 2.5 | 9,024 | 4.235 | 7.513 | 10.706 | 0.1821 | +2.3% |

Halving the integration step at 20 µm changes A’s estimate from 0.1258 to 0.1266 m/s. Halving the spatial mesh to 10 µm at fixed time step raises it by about 30%. Probe centers also move slightly. Treat speed as mesh-sensitive. The two finer native checks apply only to cell A’s soma control.

## Regenerate

Use the same toolchain as [the workstation](PALACE_VALIDATION.md#reproduce), including Node 24, Python 3.12, NumPy and NEURON 9.0.1. From the repository root, build the original mechanisms in a sibling folder. No external recordings are required for these checks.

```sh
npm ci
root="$PWD"
mkdir -p ../native
(cd ../native && CC=gcc CXX=g++ nrnivmodl "$root/scripts/cortex-active-mechanisms")
export CORTEX_ACTIVE_MECHANISM_LIBRARY="$PWD/../native/x86_64/libnrnmech.so"
python scripts/palace-axon-native.py
for cell in 571654895 601927090 508378649; do
  node scripts/palace-axon-replay.mjs "$cell" 20 .005
  node scripts/palace-axon-replay.mjs "$cell" 20 .0025
  node scripts/palace-axon-replay.mjs "$cell" 10 .005
  python scripts/palace-axon-native-check.py "$cell"
done
node scripts/palace-axon-height.mjs
for mesh in 20 10 5 2.5; do
  python scripts/palace-axon-convergence.py "$mesh"
done
node --test tests/palace-axon-propagation.mjs tests/palace-validation.mjs
npm run build
```

For biological follow-up, prioritize held-out paired recordings with known positions, command labels and repeated simultaneous outcomes. Predefine acceptable target hit rate, bystander rate and residual dependence before comparing designs. [Jepson et al. (2014)](https://pubmed.ncbi.nlm.nih.gov/24695706/) is an example of patterned selectivity experiments in retina. It does not validate these cortical predictions.
