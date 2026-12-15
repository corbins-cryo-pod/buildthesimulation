# How many neurons can the same 32 pads control?

Open **Simulation Laboratory → Neuron validation → Connected network → Compare channel counts**. The research build serves `/simulations/crystal-palace/validation/culture/active/steering/network/scaling/`. It extends the [3D culture model](PALACE_VOLUME.md) and the [eight-target experiment](PALACE_ADDRESSABILITY.md).

## Results in a single synthetic culture

Every binary pattern in a group must work from rest, including silence. These are maxima among the screened candidates with one fixed calibration vector per cell. They establish demonstrated group sizes under specific assumptions. The biological upper limit and probabilities of success under noise remain unknown.

| Separate pads | 4 drivers | 8 | 16 | 32 | Individually exact at 32 | Soma overlap + assumed loss |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Surface row | 2 | 2 | 4 | 4 | 13 | 0 + 0 |
| Narrow shank | 2 | 3 | 5 | 5 | 8 | 30 + 123 |
| Broad shank | 2 | 2 | 3 | 4 | 7 | 115 + 173 |
| Four shanks | 0 | 2 | 4 | 6 | 10 | 129 + 467 |

| Shared current across contiguous pads | 4 drivers | 8 | 16 | 32 |
| --- | ---: | ---: | ---: | ---: |
| Surface row | 0 | 2 | 4 | 4 |
| Narrow shank | 0 | 2 | 4 | 5 |
| Broad shank | 1 | 3 | 3 | 4 |
| Four shanks | 0 | 3 | 4 | 6 |

At 32 drivers the wirings coincide. All physical supports and pads remain present when unused. On the narrow support the same IDs 67, 3748, 4642, 5618 and 9075 passed with both 16 and 32 drivers. No single neuron passed in isolation across all four 32-driver layouts. Between-layout comparisons therefore include changes in target selection, paths, connectivity and exclusions.

Each driver has a limit of 0.5 model µA after summing the individual commands. A second analysis caps the sum of absolute currents at 2 model µA in every subset, matching the total possible at four drivers. At 32 drivers the four primary results then become 2, 4, 3 and 3 respectively in table order. This filter does not refit templates or model power consumption. Configurations can lose a previously available target when the new calibration favors a more expensive setting.

## Sensitivity to local exclusions and recalibration

Eight four-shank groups of six passed every command, comprising 216 distinct requests across groups. Group 1 minimizes the largest sum of absolute currents over its commands, with the lowest mask breaking ties. It contains IDs 9081, 228, 2017, 9582, 2489 and 1765. It passed 64/64 at field grids of 2.5 and 5 µm.

With the same 20 µm sheath and 467 locally omitted neurons restored, the physical overlap still excluded 129 neurons. Four groups passed 57/64 and four passed 32/64. Each retained a passing five-cell subset. Group 1 missed no requested response. Restored cell 4191 responded on seven commands. The other failure pattern involved cells 423 and 7830. Restoring cells also restores connections, so this comparison alone cannot separate synaptic from direct recruitment.

**A new calibration with those nearby cells present** found 11 isolated targets and two seven-cell groups. The lower-total group retained the first six IDs and added 873. The template for 9081 used a single pad instead of two and the template for 1765 reversed polarity. The settings used 14 of the 32 pads over all patterns. They reached 4.475 model µA in aggregate. Under the retrospective 2 model µA constraint the largest recalibrated group had three neurons.

| Same seven settings throughout | Exact |
| --- | ---: |
| 2.5 µm grid, 9,871 available neurons | 128 / 128 |
| 2.5 µm grid, original 9,404 neurons | 128 / 128 |
| 5 µm grid, 9,871 available neurons | 118 / 128 |

The ten coarse-grid failures all involved requesting 873 and an extra response from 7514. The six remaining targets passed every pattern across all three cases. Agreement on six does not establish mesh convergence. The new settings also working on the original network shows why six was only a property of the initial search. Seven cells represent 0.07% of the starting population. The 128 tested patterns cover seven specific cells only.

## Matched two-cell comparison

Hold the original four-shank network, 2.5 µm grid and exclusion mask fixed. IDs 1765 and 873 each worked alone. Combining their original settings produced both requested full responses plus cell 7514. For the same two targets the new template for 1765 is exactly the negative of its original template. The template for 873 is unchanged. This removed the extra response at the same 1.6 model µA total magnitude and the same contact support. Both masks are directly recorded, as original mask 768 and recalibrated local seven-cell mask 96. This comparison isolates polarity for this pair in this model. It cannot attribute the entire seven-cell improvement to that change.

## Calculation

1. The same seeded 500 µm cube contains 10,000 nonoverlapping 16 µm somas. Each active tree has 123 compartments and one of 15 initial-segment variants. The 100 nearest distinct sources by terminal distance define candidate inputs before exclusions. Every command starts at equilibrium and runs for 15 ms at 0.01 ms steps. The [geometry notes](PALACE_VOLUME.md) describe the electrical model, biphasic waveform, contact boundaries, path rerouting and sources.
2. Each pad is 5 × 9 µm at 10 µm pitch. One row of 32 sits on the top face or on the front of a 20 × 10 or 70 × 20 µm shank. Four narrow shanks have eight pads apiece at depths 210–280 µm. The single rows span 85–395 µm along surface or depth. Penetrating supports extend 450 µm and taper over the last 50 µm. The 20 µm sheath has half the bulk conductivity. The primary penetrating cases omit a seeded 30% draw from remaining neurons within 50 µm of a support. No wound-healing process, tissue displacement or measured cell death is implied.
3. All 128 primary pad solutions use 2.5 µm finite volumes. The surface row and the four-shank case use lateral reflection of the symmetric conductor where a partner pad exists. Sampling always uses the original asymmetric neuron coordinates. Relative residuals and relative return-current errors are below 2 × 10⁻⁸ with zero fluid interpolation fallbacks on nonoverlapping cells.
4. Separate wiring uses one-based pads 4, 12, 20 and 28, then multiples of four, all even pads and all pads. Shared wiring divides each driver's total equally over 8, 4, 2 or 1 consecutive pads. Local templates stay on one shank. The drive matrices have full row rank. To measure field overlap, center each driver's potentials over 9,154 common soma positions, normalize to unit norm and form the Gram matrix G. The participation ratio tr(G)² / tr(G²) at 32 drivers is 2.18, 2.40, 2.89 and 5.02 in table order. Axonal coupling and nonlinear thresholds prevent interpreting this as a ceiling on switchable neurons.
5. Screen single drivers, adjacent like-sign and opposite-sign pairs, two weighted triples and a separated pair. Test both signs with gains 0.10–0.50 in steps of 0.025 model µA. Skip within-cell potential ranges above 115 mV. A disconnected 3.5 ms screen on the 48 highest-range available cells per profile proposes isolated responses. For each target take the midpoint of its longest passing gain interval, preferring the lower magnitude on a tie. Prefer fewer pads, lower squared drive then stable profile order. Calibration and search effort vary with wiring and driver count.
6. A full response requires a post-pulse soma spike and a main terminal event following the shaft event. Any extra soma or terminal response anywhere else fails the word. Shaft-only events are logged. The score omits exact spike timing, spike count and subthreshold effects. Test all proposed singletons and silence. A group can pass all its commands only if all its immediate subsets passed. Skip descendants of failed or over-limit subsets. This gives the exact maximum within the frozen bank without implying how a skipped command would fare alone.
7. The primary study uses 1,009 distinct layout and input pairs, including 96 identical inputs from the [earlier archive](PALACE_ADDRESSABILITY.md). Follow-up tests are separate. Match inputs on the exact 1/640 model µA lattice and check equal weights. The browser projects logged detector events onto the recorded soma positions. Rotation and playback do not recalculate fields.

## Reproduction

Run from the repository root with Python 3.11+, NumPy, SciPy, a C++17 compiler with OpenMP and Node.js. Provide a new empty work directory. The full calculation is CPU and memory intensive. Playback requires no solver.

```sh
bash scripts/active-culture/scaling/run.sh /tmp/palace-channel-study
node --test tests/palace-*culture.mjs
```

The script writes the browser archive to `public/models/cortex/validation/culture/scaling/` and exports a standalone page, numerical inputs, screens, trials and summary under the selected work directory. The replay script tests the specified frozen banks. The separate sweep generates those banks from scratch and the packager checks for agreement.

The optional event solver in `scaling/quiet.hpp` integrates all cells during the first 50 steps. After the pulse, defer a cell only if the no-input upper bound rules out detector crossings for the remaining steps. The implicit cable operator has nonnegative inverse. Use a sodium activation upper bound, inactivation of 1 and a potassium activation floor of 0.267. At each step bound activation by the larger of the previous bound and the steady-state gate at the upper voltage. The lower voltage bound is the lowest reversal, −90 mV. The code verifies the envelope stays below −40 mV in each of the 15 variants. Catch up a deferred cell before its first incoming synaptic input. This acceleration is for event logs only. It cannot report peak voltages for cells that remained deferred. The audit compares recorded events and transmission counts with full integration.

The next test is to lock target selection before independent evaluation, replicate across cultures and vary background activity, interface properties and placement. Estimate response reliability and the probability of any unintended response over repeated trials. These synthetic results alone cannot establish statistical independence in a living network or safe operating conditions.
