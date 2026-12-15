# How far does local calibration transfer?

Simulation Laboratory · 15 December 2026 · [Decision board](/simulations/neuron-selectivity/control/#scale)

## Decision

Keep per-shank combination settings as the new comparison for 24-cell work. Test each setting against simultaneous activity on other shanks before scaling. Hold the original eight-cell benchmark fixed. The result is a model comparison for selected cells starting from rest. A claim of independent stochastic or biological control is still open.

## Why we tested this

The earlier study found 1,018 full hits out of 1,044 requested target events, but only 41 of 90 mixed commands were exact. Of the 49 failed commands, 24 had only extra responses, 5 only misses and 20 both. Four failing pairs from prior tests occurred in 21 larger commands. Every one of those commands reproduced the pair’s specific errors. That exploratory finding motivated local refitting. Only five of 72 possible within-shank pairs were represented in the earlier pair tests, so it could not describe the whole group.

## Experimental comparison

We used the original 24 cells per synthetic culture, three per shank in a fixed order. The first eight are the previously selected one-per-shank groups. These are favorable, pre-calibrated cells. See [the original study](PALACE_REACH.md) for tissue generation, 20 µm shell, field solver, active 123-compartment cells, recurrent network, 0.01 ms time step and post-pulse detector. The detected window is 0.51–15 ms. Exact requires a soma event, a shaft event followed by a main tip event for each target and no unrequested cell reaching 0 mV anywhere in the window. Unobserved timing during the pulse and subthreshold influences remain unresolved.

1. Each shank was tested alone for all seven nonempty combinations. The 168 connected local responses comprise 72 singletons, 72 pairs and 24 triples. All singletons passed. Eleven pairs and the corresponding eleven triples failed.
2. For each failed state we screened 96 local settings including the original. Alternatives came from archived pair options, amplitude reductions and combinations from the original single-cell search. The disconnected short screen used 3.5 ms and 32 or 64 cells including the targets. We passed the best three alternatives per failing state into the full connected model, ranked by missed plus extra cells, then extras, preferring unchanged on ties. We retained the original settings for successful states. All 22 failing states could be repaired on the training grid. The fitting procedure never uses new multi-shank responses.
3. The held-out masks were drawn in advance with NumPy seed 20261215, without replacement, excluding the original 30, all-on and silence. The same 30 switch masks were used in each culture. Each requested 8–17 cells out of 24. We added the frozen local settings and ran each combined request in the full network. The 90 observations share cells and masks. They do not constitute 90 independent biological trials or held-out anatomies. The comparisons are descriptive.
4. Cross-checks used the same commands on the coarser field grid and in the fine-grid model with recurrent synapses removed. Identical commands reuse one deterministic replay. Of the 90 requests, 54 changed settings, so each condition requires 144 unique command evaluations. We separately checked the all-on case on both grids.

## Main results

| Connected fine grid | Original exact | Refitted exact | Repaired | Original → refitted misses | Original → refitted extras |
|---|---:|---:|---:|---:|---:|
| A | 5/30 | 22/30 | 17 | 12 → 4 | 67 → 6 |
| B | 25/30 | 28/30 | 3 | 3 → 2 | 3 → 0 |
| C | 6/30 | 29/30 | 23 | 22 → 1 | 25 → 0 |
| Total | 36/90 | 79/90 | 43 | 37 → 7 | 95 → 6 |

Full hits rose from 1,028 to 1,058 of 1,065 requested events. All 1,058 refitted hits activated both modeled collateral branches. The fine-grid refit retained every previously exact command. Among failures, 35 old misses and 91 old extras disappeared, but five new misses and two new extras arose. Counted across the 90 commands, absolute model current sums fell from 661.10 to 635.45 in model µA, a 3.88% decrease. No local absolute sum increased, and the original pad cap was retained. These sums are a relative drive budget. They do not measure energy, electrode safety or a physical hardware limit.

On the 5 µm grid the exact count rose from 36 to 83. The intersection passing both grids rose from 34 to 79. Switching off recurrent transmission on the 2.5 µm grid changed no identities of misses or extras in either controller. Synapses were unnecessary for these particular errors in single commands from rest. This control says little about a sequence of commands or an already-active network.

For the separate all-on controls, refitting yielded 24 full hits per culture on both grids. Culture A still recruited cell 4795. Cultures B and C passed. All-on success in B and C coexists with failures for other patterns. The 90 mixed tests sample a small part of 16,777,216 possible binary commands per culture. No all-pattern claim follows.

## Counterexamples for controller development

The original local table correctly classified 86 of 90 whole commands using the rule that all active shanks must pass separately. The refitted table predicts 90 successes but only 79 occur. Thus perfect isolated calibration cannot certify combined performance.

We reduced the first refitted miss in each culture by keeping the missed target’s local group fixed. We separately added each other active shank. When none reproduced the miss, we tried each pair of other active shanks.

| Culture | Request | Cell | Single additions reproducing miss | Two additions | First reduced example, one-based shanks |
|---|---:|---:|---:|---:|---|
| A | 2 | 2425 | 1/7 | Unneeded | 4 + 8 |
| B | 17 | 9150 | 0/6 | 2/15 | 1 + 5 + 8 |
| C | 3 | 9377 | 4/7 | Unneeded | 1 + 2 |

All three first examples persisted without synapses and disappeared on the coarse grid. They are counterexamples in this numerical model. Finer spatial resolution and an independent field solution are priorities before assigning these misses to a physical mechanism. Selection after inspecting the principal results precludes an unbiased estimate of how common such interactions are.

## Focused follow-up on cell 4795

All six residual unwanted responses on the fine grid involved this one bystander in culture A. All occurred with cells 2753 and 5439 requested together and 2847 off on shank 7. This local state had passed alone. We drew 16 further masks conditional on this state, excluding the old and new mixed sets. We held all other shanks unchanged and tested one fixed 5% reduction on the active shank 7 contacts, with no retries or retuning. These masks are a separate targeted challenge using the same cells and a problem selected after observing the larger study.

| Focused comparison | Commands recruiting 4795 | Extras, all cells | Missed targets | Exact commands |
|---|---:|---:|---:|---:|
| Fine grid | 8 → 1 | 9 → 2 | 0 → 0 | 7/16 → 14/16 |
| Coarse grid | 11 → 2 | 13 → 4 | 0 → 0 | 4/16 → 13/16 |

Requiring the same command to pass on both grids gave 4/16 before and 13/16 after the reduction. Every previously exact command was retained. This motivates choosing settings with margin against both target misses and unwanted recruitment under other shank loads. A single adjustment on one selected state cannot establish a general optimal amplitude. No threshold from this experiment is an instruction for physical stimulation.

## Geometry and stopping criteria

All 72 selected soma centers were within 50 µm of the nearest shank surface. Fine-grid single-cell successes by distance were 131 of 1,642 available cells from 8 to under 20 µm, 123 of 8,073 from 20 to under 50 µm, and 6 of 19,498 at or beyond 50 µm. These are yields of one search, not universal thresholds. An optional seeded mask assumes 30% additional loss among cells under 50 µm. It removes 17 selected targets, making 86 of the 90 new commands impossible before electrical modeling. No loss was applied in the main electrical comparison. The slider uses an independent-loss assumption and does not simulate a new network.

The next comparison should freeze a local table and an interaction-aware table before scoring on untouched cultures and patterns. Include single, double and triple shank contexts, a held-out state after a previous command, and explicit nuisance-cell constraints. Preserve every failed calibration and every original cell in the coverage denominator. Track exact commands on both grids, new failure identities and bystander events. If the added controller improves only the tuning set, or loses performance in the worst held-out culture, it should not replace the local baseline. Continue the board’s separate repeated-pair assay. Neither deterministic replay nor cross-validation of command masks can establish biological independence.

Experimental context includes [cortical microstimulation and distributed responses](https://pubmed.ncbi.nlm.nih.gov/19709632/) and [two-electrode axon avoidance in isolated macaque retina](https://pmc.ncbi.nlm.nih.gov/articles/PMC8736333/). These papers motivate the measurements. Neither supplies an experimental success rate for this array.

## Files and reproduction

Start with transfer.csv. Its 540 rows are the 90 paired requests × 2 controllers × 3 model conditions. Each row gives one-based cell IDs, misses and extras, total absolute model current, transmissions, masks and local changes. Column values containing multiple IDs use spaces. The mask is a 24-bit integer indexing the frozen order in transfer.json, least significant bit first. In local keys, s0 to s7 are shanks 1 to 8 and b1 to b7 encode the three switches. Per-trial complete and first arrays use time steps of 0.01 ms, respectively in target order (zero for a miss) and extra ID order. The challenge is separate in transfer.json and in the check7 folders. Each folder’s plan gives model inputs. CSV and TXT files record responding compartments and summary metadata. The geo and archive-audit directories cover the geometry and earlier evidence.

Reproduce from the repository root with the original Neuron-Reach-Data.zip and a fresh working directory. The original archive checksum is pinned in frozen-eight.json. Use Python 3.10+, NumPy, SciPy and g++ with OpenMP. Run without disabling assertions. The published results used existing field caches, with separate invocations for independent jobs. The script can rebuild the spatial cache and repeat the same cases.

```sh
bash scripts/active-culture/reach/run-transfer.sh /tmp/reach-transfer Neuron-Reach-Data.zip
node --test tests/neuron-control.mjs tests/neuron-transfer.mjs tests/palace-reach-culture.mjs
```
