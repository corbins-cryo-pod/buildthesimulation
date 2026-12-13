# Active culture · 10 µm pitch and 5 × 9 µm contacts

Open **Neuron validation → Design search → Explore 10,000 neurons → See the active neuron test** or visit `/simulations/crystal-palace/validation/culture/active/`. This is a replay of recorded active simulations. The solver runs offline. The browser can inspect cells, switch runs, examine waveforms and export maps.

## How close did we get?

In one 10,000-cell synthetic population, all 10,000 could be reached in separate trials. We found 9,905 targets with a qualifying command at one or more levels after screening nearby rivals. Of those, 9,412 passed at three sampled amplitudes on one assigned contact. Thus 588 were short of that criterion. Of these, 493 passed the single-level test and 95 had a competitor at every tested onset that reached them. The search was finite. It cannot establish the attainable maximum or a statistical independence claim.

| Model | Reached | Single-level or better | Three levels |
| --- | ---: | ---: | ---: |
| First ranked site only, tuned amplitude | 10,000 | 8,831 | 7,243 |
| Up to six sites, tuned amplitude | 10,000 | 9,905 | 9,412 |
| Same sheet, fivefold distal sodium density | 10,000 | 9,904 | 9,396 |
| Spaced 16 µm somas, new positions and load | 10,000 | 9,915 | 9,418 |

Searching additional contacts recovered 2,169 three-level targets with the physical layout fixed. The [earlier threshold proxy](PALACE_CULTURE.md) passed 8,705 on this seed using the same 5 × 9 µm openings and 300 µm passing segments. The active test retained 8,329, lost 376 and added 1,083. Several assumptions changed together, including the uncertainty test. The two scores are not an accuracy comparison.

## What happened when commands were simultaneous?

Each pattern drives the selected sites in phase with their individual amplitudes. All 10,000 cells are solved per pattern. Random subsets use only the 9,412 three-level targets, with four independently shuffled lists and nested prefixes per list. The last two large sets are fixed. Each run starts from rest. The 10,000-command stress case adds the contributions of overlapping requests on 9,980 unique sites, ignoring output limits.

| Requested | Patterns | Full target responses | Other full responses | Other warnings including responses |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 4 | 1 | 0 | 0 |
| 10 | 4 | 10 | 0 | 0 |
| 100 | 4 | 100 | 2–6 | 2–6 |
| 1,000 | 4 | 999–1,000 | 724–810 | 724–812 |
| 4,706 | 4 | 1,165–1,228 | 1,815–2,000 | 5,292–5,294 |
| 9,412 | 1 | 74 | 6 | 588 |
| 10,000 | 1 | 237 | 0 | 0 |

Dense patterns change the timing of responses. At 4,706 targets in draw 1, all 10,000 had an ordered distal signal. At 9,412 targets, 8,835 requested and 546 unrequested cells had that signal. At 10,000 targets, every soma reached 0 mV during the pulse and 9,110 cells had ordered axonal signals after it. Only 237 also met the post-pulse soma rule. A crossing during forcing can reflect polarization. Failing the post-pulse criterion cannot be interpreted as silence. There are no unrequested cells in the final row. These ideal synchronized stress cases have no hardware qualification. Return geometry and dendritic orientation are especially consequential at high loads.

## Assumptions and scoring

- A 385 × 210 square lattice is centered in 3.85 × 2.10 mm. The long contact edge runs along Y. The original sheet preserves the [existing seed 71](../../public/models/cortex/validation/culture/model.js) AIS midpoints, directions and axonal center heights of 4–6 µm. The synthetic threshold factor plays no role in the active model. The 30 µm sphere is an equivalent electrical load. With unrestricted positions, 9,641 centers have another soma center closer than 30 µm. The spaced sheet instead rejects overlapping 16 µm disks and disks outside the array. Both allow neurite crossings. Cell identities are local to each sheet.
- We adapted the [Goethals and Brette 2020 biophysical model](https://doi.org/10.7554/eLife.53432), Table 1 and Methods. A vertical 1,000 × 6 µm dendritic load connects to the soma and a horizontal 500 × 1 µm unmyelinated axon. Dendritic and axonal geometry is imposed, not a cultured reconstruction. The AIS spans 5–35 µm along the axon. Active sodium and Kv1 gates use mh and n⁸. Five AIS sodium densities cycle through 80, 90, 100, 110 and 120% of 3,500 S/m², with the other densities set to the paper's defaults. The fivefold shaft test changes sodium only past 35 µm. All cells are uncoupled, deterministic and initialized after 100 ms of equilibration.
- Uniform current density on each rectangle in a 0.7 S/m half-space with a remote return gives an area average of 1000/(2πσr) mV per µA, r in µm. The single-contact solver integrates the exact rectangle. For simultaneous commands the field is summed for every cell, replacing each rectangle farther than 60 µm from a compartment by a point source. Rechecking cell 2,232 with exact rectangles at loads 1, 1,000, 4,706 and 9,412 kept its classifications and changed its post-pulse soma peak by under 0.02 mV. [Ronchi et al. 2019](https://doi.org/10.3389/fnins.2019.00208) used the same opening size and a 17.5 µm pitch. Their measured thresholds do not calibrate this projection.
- A simulated cathodic 0.2 ms phase, a 0.1 ms pause and an opposite 0.2 ms phase start at t = 0. The timestep is 0.01 ms. Voltage-dependent gate updates use exponential relaxation and a 0.02 mV rate table, followed by an implicit tridiagonal voltage solve. Compartment lengths are 100 µm on the dendrite, 2.5 µm through the AIS, and 7.5 µm beyond it. The trajectory runs up to 5 ms and may stop after 0.8 ms if a full hit is recorded or all voltages fall below −68 mV. Voltage outside the supported range invalidates a trial. No such failures occurred in the main calibration.
- A full hit requires a post-pulse soma ≥0 mV and a post-pulse axonal signal ≥−20 mV at the first shaft center at or beyond 180 µm, followed by a tip ≥0 mV. Sampling starts at 0.51 ms. No soma-before-axon requirement is imposed. A rival vetoes a command if any compartment reaches −20 mV from 0.60 ms onward, the soma or tip reaches 0 mV after the pulse, or the solve fails. These are voltage criteria, not proof of regenerative propagation through a branched structure.
- Contacts within 9 µm of the projected AIS segment are ranked by squared segment distance plus 0.08 times squared axial distance from the point 6 µm distal to its midpoint. Search stops at a three-level pass or after six contacts. At each tested site a binary search probes a 0.025 µA grid up to 1.2 µA. It can miss nonmonotonic windows. A single-level pass requires that the sampled onset L triggers the target and no screened competitor. For three levels we recenter at A = L/0.9, require A ≤1.2 µA and check target and rival responses at 0.9A, A and 1.1A. The high replay can exceed the nominal cap. This samples gain error, not a continuous tolerance or a distribution of biological drift.
- The sequential screen includes other cells whose projected AIS lies within 25 µm of a contact or whose soma-to-tip segment is within 10 µm. A first veto can stop evaluation. There were 571,131 single-cell solves including 445,888 rival solves. The 120-command audit doubled AIS range to 50 µm, expanded the cable range to 25 µm and disabled early stopping. Among 13,905 replays, 8,355 were newly included. No target was lost and no veto appeared. The audit covered the 60 largest selected amplitudes plus 60 distinct shuffled targets. Halving the timestep and all segment lengths for the first 500 targets changed three classifications, with 464 three-level passes versus 466 originally. Neither check excludes missed competitors on other commands.

## Cross-check on three reconstructed human cells

We also used the [laboratory's traced human cables](PALACE_AXON_PROPAGATION.md), one centered contact each, in 12 trials including three quiet zero controls. Of nine nonzero commands (1, 2 and 3 µA on each cell), none met the somatic event rule. Two showed events at all three distant axonal probes. A at 3 µA reached 73/73 tips with direction uncertain. B at 2 µA reached 3/3 tips with outward propagation, while B at 3 µA was quiet there. The other seven had no remote events. These models use a different event detector, a coarse nominal 20 µm mesh, fitted conductances transferred from short axon stubs and a planar projection. Their disagreement with a uniform cable is a warning against treating the population score as expected biological yield.

No trials model synapses, spontaneous activity, electrode polarization, charge limits, routing, local returns or tissue motion. A direct test of statistical independence needs held-out randomized command patterns, repeated joint measurements across the population, comparison with no-drive trials and controls for shared state and detection errors.

## Reproduction

From the repository root use Node, Python 3 and a C++17 compiler with OpenMP. The last Python command regenerates the tracked static viewer data. The optional human cross-check regenerates its own Markdown log in the working directory. No external Python packages are required.

```sh
set -eu
d=scripts/active-culture
w=$(mktemp -d)
node "$d/population.mjs" > "$w/sheet.txt"
node "$d/spaced.mjs" > "$w/spaced.txt"
g++ -std=c++17 -O3 -march=native -fopenmp "$d/study.cpp" -o "$w/study"
g++ -std=c++17 -O3 -march=native -fno-math-errno -fopenmp "$d/joint.cpp" -o "$w/joint"
g++ -std=c++17 -O3 -march=native -fno-math-errno -fopenmp "$d/checks.cpp" -o "$w/checks"
"$w/study" "$w/sheet.txt" 10000 1 1 > "$w/active.csv"
"$w/study" "$w/sheet.txt" 500 1 2 > "$w/refined.csv"
"$w/study" "$w/sheet.txt" 10000 5 1 > "$w/shaft.csv"
"$w/study" "$w/spaced.txt" 10000 1 1 16 > "$w/spaced.csv"
"$w/joint" "$w/sheet.txt" "$w/active.csv" 4 60 "$w/mask" > "$w/joint.csv"
"$w/checks" "$w/sheet.txt" "$w/active.csv" "$w/wave"
python3 "$d/package.py" "$w"
node --test tests/palace-*culture.mjs
node "$d/allen-check.mjs"
```

Raw study classes 0 to 3 mean no full hit, shared only, single-level pass only and three-level pass. The raw contact index is zero-based and row-major. Displayed site numbers are one-based. The reported onset is the trigger found on the selected site. Zero blocking ID means no recorded rival. A recorded blocker is one observed veto, not necessarily the strongest rival. The soma peak column stops at event detection. The first-site view shows classes only. The joint map distinguishes full target hits, target misses, other warnings and quiet cells. Compiler and floating-point differences can change marginal cases.
