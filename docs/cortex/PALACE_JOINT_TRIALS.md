# Joint trials in the Simulation Laboratory

Open **Neuron validation → 04 Joint trials**, or use the standalone route `/simulations/crystal-palace/validation/?test=trials`. The in-room link is `/simulations/crystal-palace/?experiment=validation&test=trials`. On the XR panel, select a recording level or a teaching example. Use the desktop or mobile interface for all settings, imports and exports.

## Distinguish the three evidence sources

- **Measured spikes.** An Allen Institute recording demonstrates paired observations during a shared optical stimulus in mouse visual cortex. The stimulus did not independently address A and B. The three units have no biological identity in common with the simulated human cells.
- **Model predictions.** In [Array test](PALACE_VALIDATION.md) or [Axon propagation](PALACE_AXON_PROPAGATION.md), choose **Check command outcomes** after a run. The selected geometry, protocol, cell IDs and four outcomes are carried over. For the traced geometry choose either soma events or ordered axon sequences. Either resolved direction counts as an ordered sequence. A silent interval gives 0, an unresolved crossing gives ?. This endpoint describes the monitored path. It cannot establish firing everywhere on the tree. The separate soma control is excluded. Each case has one deterministic outcome and receives no confidence limits. The handoff does not create trial data. Export full traces from the solver before leaving it.
- **Command trials.** Imported simultaneous observations or explicitly constructed examples receive the statistical analysis. The examples illustrate the decision rule. The synthetic rows are not experimental evidence. User data are unverified. No recording data are transmitted to a server.

## Repeated trials

Choose a response definition, time window, stable triple of units, quality criteria for ambiguous responses and decision limits before inspecting outcomes. Keep all experimental settings except the requested command constant within one condition. Changing a device, cell triple, recording block, baseline state or response definition requires a distinct condition. Do not construct simultaneous responses by joining marginals from separate trials or by repeating a deterministic output.

Use **Plan trial counts** to download an empty worksheet with a reproducible shuffled order. Each block has one each of none, A, B and AB. A Park–Miller generator with user seed supplies a Fisher–Yates shuffle. Fill in every response with 0, 1 or ? and keep one unique trial ID per condition and command. The sheet records observations only. It does not specify hardware settings. For example, one row for each command is shown below.

```csv
condition,command,trial,A,B,C
set1,none,1,0,0,0
set1,A,2,1,0,0
set1,B,3,0,1,?
set1,AB,4,1,1,0
```

The original observational header `condition,trial,A,B,C` remains supported. Each observational condition must identify both the stimulus and state. Without explicit commands, no target score is assigned. Do not pool the before and after rows of the pulse example. They belong to the same physical trials.

The parser accepts simple comma-separated files with no quoting. Use ASCII letters, digits, hyphens, periods and underscores in identifiers, up to 48 characters. Limits are 5 MB, 100,000 rows and 100 distinct condition–command groups. Invalid input clears the active trial report. The JSON export contains the aggregate counts, including the exact partial-response strings, confidence limits and decision settings. Imported identifiers are retained at the condition level only.

## Scoring

For each command the exact ABC target is 000, 100, 010 or 110. The illustrative defaults require an exact-response probability of at least 80%, a C response probability at most 5%, and absolute residual A–B association within 5 percentage points. These values are adjustable research assumptions. They are not hardware specifications or universal criteria for neural selectivity.

Within one condition and command, let p00, p01, p10 and p11 describe the simultaneous A–B outcomes, marginalizing over C. The reported statistic is

```text
Δ = P(A=1,B=1) − P(A=1) P(B=1) = p00 p11 − p10 p01
```

The interval is a conservative outer bound. For each group use two-sided [Clopper–Pearson exact binomial limits](https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/exacbici.htm) for A, B, C, the four AB probabilities and the exact ABC response when a target exists. If there are m probabilities across all groups, invert each binomial tail at 0.025/m. The union bound gives at least 95% simultaneous coverage under independent identically distributed trials within each group. It does not require independent metrics. The lower Δ endpoint uses lower p00 and p11 and upper p10 and p01. Reverse these choices for the upper endpoint. Intersect with the binary covariance range [−0.25, 0.25]. Values displayed in percentage points equal 100 times Δ. Decisions use unrounded values.

For a partially resolved row, enumerate compatible ABC outcomes. The lower count of an event includes the row only if every completion qualifies. The upper count includes it if any completion qualifies. Use the lower count for the lower confidence limit and the upper count for the upper limit. This keeps known responses and avoids silently dropping ambiguous trials. An ambiguous estimate displays ?. If C alone is unresolved the A–B association remains calculable.

A condition is within limits only if every whole interval meets its criterion for each of the four commands. An interval entirely outside one limit gives a miss. Overlap without a conclusive miss gives an inconclusive result. Missing commands prevent an overall verdict. A zero estimate with a saturated or silent unit is uninformative about separate control. An interval spanning zero is insufficient to certify equivalence. Pairwise association does not establish three-way independence. The bounds assume fixed comparisons and may be misleading under drift, dependence between successive trials, selection after looking at outcomes or optional stopping. Different imports, settings and analyses are not jointly covered.

### How many trials?

In one balanced four-command condition there are 32 binomial quantities. If every requested pattern is correct, each occupied outcome has lower bound L = (0.025 / 32)^(1/n) and each empty outcome has upper bound 1 − L. The largest absolute endpoint of the conservative Δ band is then 1 − L. Solve for the smallest integer n such that L reaches the maximum of the correct-response floor, one minus the C ceiling and one minus the Δ margin, using probabilities throughout. With the example defaults this requires 140 trials per command, 560 total. At 139 the limits remain unresolved. This is an ideal-case calculation. Real errors, more conditions or time dependence require separate planning.

## Biological benchmark and source

Allen Institute for Brain Science. [Allen Brain Observatory, Visual Coding – Neuropixels](https://registry.opendata.aws/allen-brain-observatory/), session **829720705**, [original NWB file, 1.68 GB](https://allen-brain-observatory.s3.amazonaws.com/visual-coding-neuropixels/ecephys-cache/session_829720705/session_829720705.nwb). Accessed 13 December 2026. [Terms of use](https://alleninstitute.org/legal/terms-of-use). See [Siegle et al., Nature 592, 86–92 (2021)](https://doi.org/10.1038/s41586-020-03171-x) and the [AllenSDK optotagging example](https://allensdk.readthedocs.io/en/stable/_static/examples/nb/ecephys_optotagging.html).

The extractor pins the NWB SHA-256 to `0dba8c93cb1afcd2976f837aba31a9427767cc644aa422f26ca6257ea73fbb60`. It selects 75 single 10 ms pulses in one Pvalb-Cre mouse and retains the three documented level values without inferring tissue irradiance. Within each level the earliest 12 pulses are used only for unit selection, and the final 13 are held out. The split guards against choosing units based on the displayed responses. It cannot eliminate drift or the fact that these are selected units from one animal.

Eligibility requires a valid peak channel in a VIS area, good unit quality, ISI violations below 0.5, amplitude cutoff below 0.1 and presence ratio above 0.9. Of 379 eligible units, A and B are ranked by post-minus-pre event counts on the 36 selection pulses, requiring different probes. C has the highest pre-pulse event count on a third probe. Smaller unit ID breaks ties.

| Label | Unit | Area | Probe | Pre count on 36 early pulses | Post count on 36 early pulses |
| --- | ---: | --- | ---: | ---: | ---: |
| A | 951131589 | VISam | 832129149 | 2 | 36 |
| B | 951141065 | VISrl | 832129161 | 2 | 30 |
| C | 951132224 | VISp | 832129154 | 12 | 30 |

A tick is a recorded spike time within [−12, 14) ms of onset, rounded to the nearest microsecond for display. Count one event if at least one source spike falls in [−10, −2) ms before onset or [1, 9) ms after onset. Use the original timestamps for the binary labels. The edge margins reduce onset and offset contamination. Co-occurrence does not prove direct excitation.

| Recorded level | Held-out pulses | Before A / B / C | After A / B / C | After AB | After BC |
| --- | ---: | --- | --- | ---: | ---: |
| 1.3 | 13 | 1 / 1 / 5 | 13 / 7 / 7 | 7 | 4 |
| 1.7 | 13 | 1 / 2 / 2 | 13 / 11 / 13 | 11 | 11 |
| 2.0 | 13 | 3 / 1 / 4 | 13 / 12 / 13 | 12 | 12 |

A responds on every held-out pulse. The sample A–B Δ is therefore zero for each post window regardless of B. All 18 conservative association intervals cover the full binary range. The built-in recording covers three pairs, three levels and two windows in one family of 126 binomial quantities. Its pulse CSV contains 78 rows representing 39 pulses. Re-importing that CSV analyzes only the A–B pair in six groups and uses 42 quantities. The joint event counts are unchanged.

## Reproduction

The page and tests use the small committed extract. Download the raw file only to reproduce the extraction. Run from the repository root using Node 24, Python 3.12, h5py 3.16.0 and NumPy 2.3.5.

```sh
npm ci
curl -fL https://allen-brain-observatory.s3.amazonaws.com/visual-coding-neuropixels/ecephys-cache/session_829720705/session_829720705.nwb -o ../session_829720705.nwb
python scripts/palace-optotagging.py ../session_829720705.nwb
node --test tests/palace-command-study.mjs tests/palace-validation.mjs tests/palace-axon-propagation.mjs
npm run build
```

The tests include fixed quantiles from SciPy, partial outcomes, degenerate examples, per-command sample size, original and traced model handoffs, unique pulse IDs and agreement between the spike raster and binary events.
