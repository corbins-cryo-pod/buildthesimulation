# Can timing separate the targets?

**Simulation Laboratory · 06 O · 14 December 2026**

Open Connected network → Split commands in time. The interactive replay includes projected 3D positions, event timing, per-source currents and group omissions. The film follows culture A. All results below are computations on synthetic networks.

## Design decision

Keep **four groups of 250 cells at 1 ms onset spacing** as a benchmark for commanding 1,000 of 10,000 cells. Jointly fit currents within each group and check the result on active cables. This configuration tied the best connected target count in the first set, had fewer unintended cells than the tied two-group schedule and completed sooner than the eight-group schedule. The comparison assumes high target coverage matters. It gives no universal optimum.

Across three cultures, 2,984 of 3,000 requested cells passed (99.47%). Of the 27,000 unrequested cells, 487 had a detected event (1.80%), including 324 that passed the full propagation test (1.20%). None of the three patterns was exact. Group control and independently controlling each neuron are different tests.

This extends the [ideal access study](PALACE_IDEAL_ACCESS.md). The simulated contacts can occupy the same space as neurons. No shank, glial sheath, wiring or tissue displacement is present. In the preceding geometric audit, 29,952 of these 30,000 virtual three-contact units conflicted with a soma or another modeled axon when given a solid radius. These runs cannot give an achievable implant specification or substitute for experimental validation.

## Where the improvement came from

Each row pools one 1,000-cell command per culture. A hit is a full response with no detected event at or before the assigned onset. An extra is any unrequested cell reaching 0 mV in at least one compartment. Full extras are the subset satisfying the stricter propagation criterion. Time is the mean of the three within-culture 95th percentiles of hit completion, measured from the first onset.

| Method | Groups | Spacing | Hits / 3,000 | Early | Extras / 27,000 | Full extras | Time, ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| Individual calibration | 1 | — | 2,874 | 0 | 1,047 | 778 | 1.90 |
| Individual calibration | 4 | 1 ms | 2,969 | 14 | 597 | 412 | 4.82 |
| Joint field fit | 4 | 1 ms | 2,660 | 12 | 342 | 263 | 4.87 |
| Uniform scaling to corrected totals | 4 | 1 ms | 2,923 | 13 | 499 | 345 | 4.85 |
| Joint fit with active check | 1 | — | 2,982 | 0 | 1,062 | 768 | 1.92 |
| Joint fit with active check | 2 | 1 ms | 2,984 | 6 | 837 | 534 | 2.91 |
| **Joint fit with active check** | **4** | **1 ms** | **2,984** | **13** | **487** | **324** | **4.86** |
| Joint fit with active check | 4 | 2 ms | 2,946 | 13 | 386 | 349 | 7.84 |
| Joint fit with active check | 8 | 1 ms | 2,947 | 12 | 411 | 373 | 8.81 |

- **Timing alone** removed 450 of the 560 excess responses eliminated in the four-group comparison. It added 95 qualifying hits. Completion time increased by about 3 ms. These are paired differences along this sequence of changes.
- **The field fit alone** sacrificed 309 hits relative to the unadjusted four-group command. We therefore added a direct active-cable check after inspecting that loss. It restored 324 hits at the cost of 145 extra cells compared with the field fit alone. All 2,984 resulting hits completed within 3.5 ms of their own group onset.
- **The total current matters.** Against a uniform rescaling of the original amplitudes to exactly the same sum in each group, the corrected fit gained 61 hits and avoided 12 extra cells. That small net reduction in extras varied across cultures (6 fewer in A, 5 more in B, 11 fewer in C). The more consistent benefit was retaining target responses.
- **Longer spacing changes the conclusion depending on the endpoint.** With exactly the same four groups and amplitudes, 2 ms spacing reduced the any-event count by 101 but increased full extras by 25 and lost 38 hits. Using only soma recordings would also miss 163 of 487 extras in the 1 ms case.
- **A second set** used 1,000 different cells per culture, all outside the original first 5,000. The simultaneous baseline gave 2,858 hits and 916 extras. Timing alone gave 2,963 and 554. The corrected fit gave **2,983 and 446**, compared with 2,915 and 454 at matched total current. This checks transfer to new targets within the same simulated networks. It does not test new biological preparations.

| Culture | Simultaneous individual hits / extras | Four groups, calibrated | Four groups, corrected | Corrected on set 2 |
|---|---:|---:|---:|---:|
| A | 954 / 273 | 987 / 155 | 992 / 125 | 995 / 160 |
| B | 955 / 349 | 992 / 224 | 999 / 184 | 998 / 140 |
| C | 965 / 425 | 990 / 218 | 993 / 178 | 990 / 146 |

## Would these neurons respond without their group?

For each corrected schedule we separately zeroed every source in one group, keeping onset times, all other currents, the original network and the scoring clock fixed. Repeat once for each group. Each cell contributes only to the row for its own omitted group. The cells outside the original request are excluded from this table.

| Requested per culture | Muted cells | Any event when muted | Full when muted | Original hits that went completely quiet |
|---:|---:|---:|---:|---:|
| 1,000 in four groups | 3,000 | 31 (1.03%) | 28 (0.93%) | 2,966 / 2,984 |
| 5,000 in five groups | 15,000 | 12,974 (86.49%) | 3,616 (24.11%) | 1,744 / 12,697 |

In the smaller command, 15 cells passed the timing-qualified test both with and without their group. In the larger command, 2,771 did. A cell that goes quiet on omission may have depended on a **different** source in its group. This test does not isolate its own electrode.

## What fails at 5,000 targets?

The corrected simultaneous command reached 14,425 of 15,000 targets with 14,983 extras. Five groups of 1,000 at 1 ms intervals reached 12,697 (84.65%) with 13,989 extras (93.26%). Of the latter, 4,358 met the full response criterion. There were 1,063 early targets, of which 825 eventually completed. A late or early response can make a crude activation count misleading.

| Five-group command | 0 ms | 1 ms | 2 ms | 3 ms | 4 ms | Unrequested cells with any event |
|---|---:|---:|---:|---:|---:|---:|
| Connected | 2,982 | 2,944 | 2,891 | 2,859 | **1,021** | 13,989 |
| Same currents, transmission off | 2,978 | 2,948 | 2,902 | 2,882 | **2,847** | 735 |

Each column has 3,000 requested cells. The last group fell to 34.03% with transmission active, compared with 94.90% without transmission. This comparison establishes a large network contribution in the model. It cannot assign individual events to excitation, inhibition or refractoriness. Even without transmission, 735 unrequested cells responded. At 1,000 targets the corresponding four-group comparison was 487 extras with transmission and 246 without it.

**Next design experiment.** Keep the same 5,000 targets and compare different group orders with the same current vectors, then change group membership and test additional intermediate loads. The goal is to separate the effect of being last from the identity of those cells. Use paired individual source omissions on sampled targets, independent network states and new geometries before interpreting any result as independent addressability.

## Methods and limits

- Each of the three 500 µm cubes contains 10,000 intact 123-compartment active cable models, 15 parameter variants, two axonal collaterals, one equivalent dendrite and one million directed connections. The network starts at deterministic rest. No spontaneous activity, trial noise, measured morphologies or variable conductance states were added.
- We ran **153 full-network replays** across seeds 386721, 410317 and 527119. Each includes 41 command or comparison runs, one silent control and nine group omissions. The same cell order defines the primary targets and balanced round-robin group membership. The target sets overlap between the 1,000 and 5,000 commands. No confidence interval based on treating cells as independent trials is appropriate.
- Each ideal source center sits 3.5 µm from the assigned axon initial segment sample. A 3 µm radius spherical shell model in a homogeneous, unbounded medium of conductivity 1/3 S/m uses local returns at ±15 µm along the tangent, each with opposite half weight. The original individual fit supplies the initial amplitude. The model pulse uses a 0.2 ms negative phase, a 0.1 ms gap and 0.2 ms positive phase. Current values are computational parameters.
- Each command is integrated for 22 ms at 0.01 ms resolution. Voltage, gates, synaptic currents and pending releases carry forward continuously. There is at least 15 ms of observation after the last onset. The inherited event and release detectors skip the initial 0.50 ms only. They stay enabled through later pulses. In the corrected four-group run, 224 of 487 extras first registered during later pulse windows including their gaps. Such detections may include transient polarization. The full-extra counts provide a second endpoint. No method here identifies the site of spike initiation.
- A full response requires a soma event at 0 mV, shaft reaching −20 mV and main tip reaching 0 mV after the shaft. We assign completion at the later of the soma and tip times. Early means at least one detected compartment at 0 mV on or before the assigned onset. A hit is full and not early. The prompt count additionally requires completion within 3.5 ms of that onset. A hit may still reflect another source or synaptic input.
- The joint field solver fits all nonzero central amplitudes within a group together. Its sparse approximation keeps samples within 30 µm of source centers and uses the mean voltage on nodes 16–20 relative to the soma. L-BFGS-B minimizes squared normalized error against 96% of the isolated difference, plus 0.16 times squared excess over soft potential scales on other cells and 0.15 times squared amplitude changes. The 18, 21 and 26 mV scales are heuristic loss parameters. Bounds are 80–120% of the initial fit with a 0.8 model µA ceiling. We cap each group's summed amplitude at its original budget.
- The active check is a subsequent correction. Three simultaneous update rounds test each target in the other same-group fields for 3.5 ms without synapses. We search up from one 0.0125 model µA step below the field proposal, allowing one step of margin when feasible and enforcing bounds and group totals. The final replay evaluates the full analytic superposition on every compartment with no spatial cutoff. No gradient passes through the full synaptic network. The schedules were enumerated, not globally optimized.
- The export checks all twelve simultaneous baseline and disconnected replays against the preceding study by cell and event type through 15 ms. It verifies quiet runs, group budgets, current-matched controls, target order and every omitted command. The same geometry and one observed result per schedule limit generalization.

## Reproduction and data

Use Python with NumPy and SciPy and a C++17 compiler with OpenMP. Start in the repository root. Extract Timing-Data.zip to /tmp/timing-data for the input geometry, individual calibration and comparison events. Alternatively regenerate the inputs with the previous access study. Use a fresh output folder because the simulator resumes existing event files by name.

```bash
T=scripts/active-culture/timing
bash "$T/run.sh" /tmp/timing-data/inputs /tmp/timing-run
python "$T/export.py" /tmp/timing-data/inputs /tmp/timing-run Timing-Data.zip
python "$T/offline.py" Timing-Lab.html
node "$T/movie.cjs" . Timing
node --test tests/palace-*culture.mjs
```

The optional second argument to the offline builder embeds the prior Ideal-Access-Lab.html. Movie rendering uses Node, @napi-rs/canvas, Python fontTools and FFmpeg. The web path ends in /validation/culture/active/steering/network/timing/.

- summary.csv holds 123 rows. The gap is in 0.01 ms ticks. The p95, medianAfter and last values are in milliseconds. The amps and peak columns give the sum of central amplitudes across the entire command and the largest single group, respectively. No energy equivalence is assumed.
- omissions.csv holds 27 comparisons. Group numbers are zero based. The any, full and qualified columns refer to muted cells. Both counts cells that qualified in both runs. Silent counts original hits with no event when muted. Losses and gains count changes in qualifying status among the other requested groups.
- Each seed folder includes the command lists, objective and correction logs, per-cell CSVs and count summaries. Each command line gives the tag, number of groups, onset spacing in ticks and synapse flag, followed by one-based cell ID, zero-based group and amplitude triples. The omit files preserve the original group label and zero its drive. Event times are in ticks. Missing first, branch or distal events use zero. Missing body, shaft or tip events use −1. Silent unrequested cells have no event row.
- The A, B and C replay files contain positions, commands and event codes. The web decoder lives in public/models/cortex/validation/culture/timing/model.js. Raw event CSVs and command lists retain the detailed solver output beyond what the viewer encodes.
