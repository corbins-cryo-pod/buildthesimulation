# Electrode design search

Can an array elicit A alone, B alone and both together while leaving C quiet? The sixth experiment in **Neuron validation** ranks electrode layouts and checks individual commands against three human cortical models. [Joint trials](PALACE_JOINT_TRIALS.md) addresses statistical dependence with repeated simultaneous observations. Changing a deterministic input or permuting three cells supplies no new independent trials.

For a population-level projection, open [Culture coverage](PALACE_CULTURE.md). This tests threshold competition over 10,000 modeled initiation sites. The active solver below remains a separate three-cell calculation.

## Workstation

1. Open **Simulation Laboratory → Neuron validation → 06 Design search**, or go directly to `/simulations/crystal-palace/validation/?test=design`. The in-room route is `/simulations/crystal-palace/?experiment=validation&test=design`.
2. Compare **Offset leader** with **Baseline**. Select A, B or Both to see the current carried by each site during the first phase and the maximum modeled voltage change in each cell. The limiting command under the bars stays fixed. Its value is the lowest contrast of the three active commands.
3. Inspect the **Active model** at the nominal placement and each of the four offsets. Select a different candidate by its center rank or from the shortlist. A blank worst margin means no passive offset test. Use **Check nominal placement** or **Check all 5 placements** to solve the selected candidate in a background worker. This may take minutes. Cancel stops the worker. Changing experimental tabs also stops an unfinished run.
4. Start a new search with a released four-site Microfabrication run. Import its JSON, use **Saved array** on the same origin or select **Search this design** in Array test or Axon propagation. The bridge copies the recipe, current budget and gap. Design search fixes the active mesh and clock independently of the source tab. Changing inputs clears mismatched results. **Reference** restores the published example.
5. **All rankings** exports the command peaks and placement scores as CSV. **Selected mask** exports only the `microfabrication-1` recipe for the fabrication simulator. **Export run** includes the recipe configuration, excluded masks, source hashes, anchors, steering vectors, all accepted designs, selected ID, current active results and any reference sensitivity data. Candidate IDs are local to a search. Save the run to retain the meaning of an ID.
6. The XR panel supports reference and saved arrays, search, paging, the offset leader and baseline, nominal validation and cancellation. Use the screen for numeric entry, files, five-placement validation and the full result tables.

## What moves

Allen Institute specimens 571654895, 601927090 and 508378649 supply cells A, B and C. The [traced axon experiment](PALACE_AXON_PROPAGATION.md) documents source hashes, licensing, attachment points, terminal counts, transferred biophysics, mesh and event classification. The three arbors remain independent cable solves. The somatic fits do not establish that the reconstructed axons have the correct excitability.

The starting mask defines the three XY anchors at E02, E03 and E04. In the reference example those are (128, 170), (192, 170) and (256, 170) µm. Changing pitch moves contacts alone. Positive X is rightward, positive Y downward. The field calculation subtracts array translation and pose offset from the cell coordinates. Each arbor's minimum membrane clearance is set separately, initially 10 µm. This synthetic arrangement permits overlap and is not a reconstruction of neighboring cells in one tissue sample.

The search tries the original pitch and ±8 µm, the original nominal opening diameter and ±12 µm, and all nine combinations of zero and ±one selected step on each planar axis. Each proposed mask goes through the existing rasterized release checks, including trace continuity and unintended exposure. An invalid mask eliminates 36 candidates. The dashed site and nominal opening in the drawing omit lithographic bias. Electrical fields use actual exposed 2 µm squares and a uniform 0.3 S/m infinite medium.

## Current and voltage conventions

Site order is E01 through E04. Multiply each vector by the negative current budget for the first 200 µs phase. After a 100 µs gap, reverse for 200 µs. Both adds A and B. Each single command has equal absolute current summed over the four sites. A distant return carries any residual net current. Matched absolute site current does not imply equal energy, voltage compliance or charge density.

| Steering | A only | B only |
| --- | --- | --- |
| Single site | 0, 1, 0, 0 | 0, 0, 1, 0 |
| Outer guard | −0.25, 0.75, 0, 0 | 0, 0, 0.75, −0.25 |
| Opposing inner | 0, 0.75, −0.25, 0 | 0, −0.25, 0.75, 0 |
| Local returns | −0.5, 0.5, 0, 0 | 0, 0, 0.5, −0.5 |

**Fast screen.** Solve four unit responses in a passive cable over 0.8 ms with 20 µs steps and 20 µm mesh. Combine signed voltages at each membrane location and time before taking the peak positive change over the soma and axon. For each of A only, B only and Both, subtract the largest unrequested cell peak from the smallest requested cell peak. Rank by the minimum of the three contrasts. The no-drive response is zero by linearity. Scaling the budget alone scales this score, without changing its theoretical ordering. The score measures voltage separation and has no spike threshold.

**Placement check.** Freeze the top eight center scores plus the unmodified baseline. For those designs test the center, ±5 µm in X and ±5 µm in Y. Rank by the minimum score, using the center score then ID for ties. These same offsets are used to select the leader, so the winner is specific to this shortlist and these offsets. No untested candidate is assigned an offset score.

**Active check.** Start each command from the same 100 ms unforced state. Use the active cable for 24 ms at 5 µs steps and a 20 µm mesh. The no-drive control is invariant across placements. The ABC goals are 000, 100, 010 and 110. Both the soma pattern and ordered propagation along the monitored axon path must match. No unrequested cell may have a qualifying or unresolved axonal event on any branch. Outside counts compartments once, including tips. A question mark denotes an unresolved event and an exclamation mark a failed numerical solution. Neither can pass. The export distinguishes outward and inward propagation. The full detector is documented in [Axon propagation](PALACE_AXON_PROPAGATION.md#experiment).

## Reference findings

Of 324 accepted candidates, D200 alone had positive nominal contrast (+0.747 mV). Its minimum fell to −4.905 mV at the −Y offset. D248 led the shortlist at −3.724 mV, compared with −25.703 mV for D001. Halving the passive step to 10 µs preserved D248 as leader at −3.765 mV. That check concerns time discretization of the passive score alone.

A separate check asks whether one voltage threshold could classify all the requested and unrequested **passive** peaks at center, regardless of command or cell. No layout passed this stricter check. D200's A-only target reached 11.058 mV while its unrequested C reached 12.887 mV during Both. The best pooled separation was −1.391 mV for D284. A common threshold is a diagnostic for the score, not a biological assumption. The active solve uses each cell’s own dynamics.

The extra sensitivity table keeps D001 and D248 fixed and compares six assignments of the same three morphologies and fits to the three roles at gaps of 5, 10, 20 and 40 µm. D248 improved the nominal passive score in 17 of 24 comparisons. None of its 24 scores was positive. At 10 µm, putting C at the middle anchor and B at the last anchor reverses the advantage. These deterministic sensitivity cases are correlated. They provide neither an estimated probability nor a confidence interval.

### Did either layout stimulate selectively?

At the reference 20 µA model budget, D001 and D248 matched only the no-drive command at all five placements. No soma or path events or unrequested axon crossings were detected. All solves completed. D200 also stayed silent at center. The active checks cover those three designs. No active conclusion is assigned to the other 321.

In an [additional nominal calculation](design-nominal-checks.json) at twice the budget, D248 remained silent. D001 met the A-only criterion. Its B-only command also drove a response along A's path even though A's soma stayed silent. B was unresolved, and some segments in C had events. The Both command exceeded the supported voltage domain in C. The same failure occurred when C was reconditioned and retested at 2.5 µs with the 20 µm mesh unchanged. C’s response remains unknown. The extra calculations were exploratory and were not used to select D248.

The model omits synaptic interactions, unobserved passing fibers, myelination, material interfaces, tissue boundaries and electrode polarization. It cannot qualify a device, provide an operating prescription or establish that cells can be controlled independently in living tissue. For experimental context see [Vasireddy et al., Cell Reports (2026)](https://doi.org/10.1016/j.celrep.2025.116917) on steering in isolated retina. That experiment does not validate these cortical predictions. [Allen Institute human models](https://github.com/AllenInstitute/Human_all_active_models_EAP) and their [license](../../public/models/cortex/propagation/LICENSE.txt) accompany the source data.

## Reproduce the default study

From the repository root, after installing dependencies, run the following. Active runs are CPU-intensive.

```sh
dir=public/models/cortex/validation
node scripts/palace-design-search.mjs
node scripts/palace-design-search.mjs /tmp/refined-search.json .01
node scripts/palace-design-sensitivity.mjs
node scripts/palace-design-active.mjs "$dir/design.json" D248 "$dir/design-best.json"
node scripts/palace-design-active.mjs "$dir/design.json" D001 "$dir/design-D001.json"
node --test --test-concurrency=1 tests/palace-design-*.mjs
```

To reproduce the exploratory nominal checks, use the following. The temporary input changes the budget for the active solver alone. Do not reuse the passive score fields from that file for a different budget.

```sh
node scripts/palace-design-active.mjs "$dir/design.json" D200 /tmp/D200.json '[[0,0]]'
node -e "const s=require('./$dir/design.json');s.settings.drive=40;process.stdout.write(JSON.stringify(s))" > /tmp/active40.json
node scripts/palace-design-active.mjs /tmp/active40.json D248 /tmp/leader40.json '[[0,0]]'
node scripts/palace-design-active.mjs /tmp/active40.json D001 /tmp/baseline40.json '[[0,0]]'
node scripts/palace-design-refinement.mjs
```

For another layout pass its own exported run and ID. Append `'[[0,0]]'` for a nominal active check only. The test suite compares the baseline with the archived traced-axon replay, checks the field projection and design scores, verifies the sensitivity reversal, and exercises off-path events and failure handling.
