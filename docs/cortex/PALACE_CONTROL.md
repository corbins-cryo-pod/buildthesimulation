# Can implanted electrodes independently control an entire population?

Simulation Laboratory · 15 December 2026 · [Decision board](/simulations/neuron-selectivity/control/)

## Decision

Keep the exact eight-cell result as a regression test. Stop treating this particular shank layout as a candidate for all 10,000 original neurons under the existing soma-overlap rule. Keep the broader electrode question open. The next decisive test is repeated commands to preselected targets under a different initial state or preparation, with failed calibrations retained.

**The question.** Can an implanted system reliably request arbitrary on/off patterns over the original population, while keeping unintended activity and cross-talk below agreed limits? Report pulse window, state, number of simultaneous inputs, preserved cells, target group selection, repetitions, monitored cells and missed or unresolved observations. Never replace the starting population with only surviving, recorded or successfully calibrated cells.

| Question | Current evidence | Decision boundary |
|---|---|---|
| Can every original cell participate? | 9,744, 9,737 and 9,732 remain available | An omitted cell defeats exact original-population coverage in that layout. Revisit geometry or test the exclusion model. |
| Can we choose individual cells? | 260 of 30,000 passed a particular fine-grid search one at a time | An unsuccessful search cannot establish a biological ceiling. |
| Can we select combinations? | 1,536 of 1,536 original-drive cases passed across two grids in three selected groups of eight | One counterexample would defeat an all-pattern claim for those fixed settings. |
| Do the same settings preserve every target’s side branches? | All 6,144 nominal full hits activated both collaterals somewhere | Only the silent command passes the stricter endpoint in each nominal test. |
| Do larger groups generalize? | The earlier 24-cell exploratory test passed 41 of 90 mixed commands | No all-pattern claim for those settings. Eight is a demonstrated size, not a maximum. |
| Are trial-to-trial responses independent? | No qualifying stochastic or biological repetitions in this study | Require simultaneous held-out observations, accuracy, bystander control, conditional association and cross-talk bounds. |

## Frozen commands

The original Reach study selected groups for favorable model behavior, one cell per shank in each of three synthetic 3D cultures. Culture IDs are independent geometry seeds. Membrane variants and inhibitory assignments by cell ID are shared. Calibration used these cultures. Additional masks are untested combinations of existing settings, not new cultures. Each mask bit selects one original setting. We summed disjoint pad lists and retained the original target IDs and order.

| Culture | Seed | Cell IDs, least significant bit first |
|---|---:|---|
| A | 386721 | 570, 3460, 4257, 2425, 2629, 6156, 2753, 2075 |
| B | 410317 | 946, 1880, 8609, 2103, 864, 4220, 5251, 2347 |
| C | 527119 | 8888, 7311, 9069, 206, 7807, 5658, 4622, 1641 |

Recreated points and soma exclusion masks matched the earlier archive byte for byte. Every nominal command with an earlier result matched the saved event CSV and metadata TXT. Of 416 checks, 320 used the fine mesh and 96 the coarse mesh. There are 1,120 newly evaluated nominal cases and 3,072 additional gain checks. A total of 4,608 simulations includes 18 silence controls. These are indexed cases, with repeated inputs and shared cells. There is no binomial inference from these counts.

Each case starts from rest in the original 123-compartment active model with recurrent synapses, eight solid shanks and 256 sites in a 500 µm cube. The modeled 20 µm shell and the rule for rerouting neurites are assumptions. We did not use the optional larger loss region. See [the original methods](PALACE_REACH.md) for field boundary conditions, anatomy, membrane kinetics, detector definitions and model limitations.

The detector requires post-pulse soma and shaft events and a main tip event after the shaft. We reject any unrequested neuron with any compartment reaching 0 mV in the 0.51–15 ms readout. A shaft reaching −20 mV alone does not trigger that exclusion. The strict branch endpoint also rejects any side-branch crossing on a full hit. A hit does not imply an isolated axonal pathway, a single spike or absence of subthreshold influence.

## Robustness and timing

Uniform drive changes are fixed sensitivity tests. They do not represent independent driver errors, biological noise or a range of guaranteed stability. Passing the two meshes does not establish convergence. For each culture, enumerate every subgroup of the frozen eight, retaining it only if every one of its submasks passes across the specified conditions, including silence. A largest passing subgroup is exact for that finite bank and those cases only.

| Culture | 95% drive | 100% drive | 105% drive | Largest group across all six |
|---|---:|---:|---:|---:|
| A | 256 / 256 | 256 / 256 | 256 / 256 | 8 |
| B | 256 / 256 | 256 / 256 | 256 / 256 | 8 |
| C | 256 / 256 | 256 / 256 | 256 / 256 | 8 |

Counts in each pair are exact masks of 256 on the 2.5 and 5 µm grids, respectively. Across all cases there were 4,608 exact commands, 0 missed targets and 0 extra responses. Of 18,432 hits, 18,432 showed events in both modeled collaterals. A total of 0 unrequested responses reached only the weaker shaft threshold.

The exploratory timing readout compares two masks differing in one switch. For each shared requested cell that produced full hits on both masks, count one comparison of first main-tip times. At original drive there were 728 nonzero shifts among 21,504 comparisons, all one numerical step (0.01 ms). For example, in culture A on the fine mesh, changing mask 100 to 228 turns on cell 2075. Cell 4257’s first main tip time moves from 1.78 ms to 1.77 ms. These comparisons share observations. The apparent differences could arise from time quantization or model error. They are not evidence of biological coupling.

## Next experiment and failure policy

1. Keep the original goal fixed. For a new layout report both the anatomical ceiling and the tested coverage on the original denominator. Compare shanks with a less disruptive design at matched target IDs, contact budget, recording window and limits. Keep a separate hypothetical reference for zero damage.
2. Preselect a pair before looking at recruitment. Document distance, recording completeness, intended targets, state, detector, waveform family and calibration budget. Do not replace failed cells. Reserve a fresh preparation or geometry and reserve independent command observations after fitting. Keep a separate model and experimental record.
3. Use the PAIR_01 worksheet for one fixed condition. A and B are simultaneous outcomes. C means any event in a prespecified monitored neighbor set. C is unknown if observation is incomplete and no positive event is known. Keep unresolved outcomes. Joint observations are essential. The board validates the trial-to-command mapping, not actual acquisition order or data provenance.
4. Require every command to pass the four pilot checks. On a conclusive miss, identify what failed, retain it, and change one design assumption before a new held-out test. An inconclusive interval leaves the claim open. Avoid retesting after each additional observation. Dependence between trials, drift, carryover and missing coverage may require a different experiment.
5. A pass supports only the tested pair under that condition. Replicate with preselected near and distant pairs on new preparations. Escalate to groups of four and eight only after replication. Require higher-order joint tests at larger scales. Pairwise independence alone does not imply joint independence. Exhaustion of a finite budget ends that search, without establishing a universal impossibility.

### Pilot limits and planning

These are proposed feasibility criteria. They do not define the ultimate engineering target. Within each command, the joint outcome must be correct with probability at least 0.80, any monitored neighbor must respond with probability at most 0.05, and the absolute difference between P(A and B) and P(A)P(B) must be at most 0.05. Those example limits follow [Joint trials](PALACE_JOINT_TRIALS.md). We additionally require four absolute differences in the other cell’s probability under a single-input toggle to be at most 0.05. None of these tolerances certifies exact mathematical independence.

Use the 95% simultaneous limits for the 32 binomial quantities in the original command analysis. Subtract opposite endpoints of the simultaneous marginal intervals for each cross-talk contrast. Whole intervals inside all margins pass. Any interval wholly outside a margin is a miss. All remaining completed tests are inconclusive. This assumes independent identically distributed trials within each command, fixed criteria and one analysis. Missing commands preclude scoring.

The planning script simulated 10,000 synthetic studies at each size in each of five scenarios, using independent multinomial samples per command. When A and B independently flip their assigned bits with 5% probability and C responds independently at 1%, the within-limits fractions were 0%, 4.38%, 97.74% and 100% for 512, 1,024, 2,048 and 4,096 observations per command. In a second case with 2% errors except 14% on B when A alone is requested, the fractions correctly rejected were 44.54%, 96.30%, 100% and 100%. We chose 2,048 as the smallest tested count above 90% in both examples. This is a planning comparison using assumed error processes. Nothing in these calculations establishes real trial independence, feasibility of a stable 8,192-observation session, experimental efficacy or safety.

### When an impossibility claim is justified

A single failed mask refutes universality for that frozen command bank and condition. To rule out a whole design family, exhaust it or prove a necessary bound with explicit assumptions. For example, k strict binary thresholds on affine scores Wu + b cannot realize every labeling if the number d of independent scalar input coordinates is less than k. A nonzero left-null vector v would make vᵀ(Wu + b) constant. Patterns matching and opposing the signs of v on its support require opposite signs for this constant. At least one is unreachable. This elementary argument does not apply directly to the nonlinear active cable, arbitrary temporal waveforms, biological tissues or electrode systems in general.

## Reproduction

From the repository root with g++, OpenMP, Python 3.10+, NumPy and SciPy, use a fresh work directory and allow about 12 GB. The optional second argument to the shell script is the earlier Neuron-Reach-Data.zip. Without it the exporter verifies earlier public scores. With it the exporter additionally verifies the SHA-256, tissue, archived commands, events and transmission logs. Run without Python optimization so validation assertions are enabled.

```sh
bash scripts/active-culture/reach/run-control.sh /tmp/control
python scripts/active-culture/reach/pair_planning.py
node --test tests/neuron-control.mjs tests/neuron-selectivity-tour.mjs tests/palace-reach-culture.mjs
```

The solver is unchanged. The static site uses the Joint trials module mirrored by the exporter. Tests check byte equality with its source. The trial CSV gives one row per case. IDs are one-based, the command is an integer mask and the eight main-tip ticks are in the frozen group order above. Multiply ticks by 0.01 for ms. A zero denotes no full hit for that switch. The public JSON uses the listed columns with bit masks for hits, branches and both. The raw supplement contains per-command CSVs and transmission logs, the geometry counts, masks, grid diagnostics and the frozen settings. The original archive holds the full compartment geometry.
