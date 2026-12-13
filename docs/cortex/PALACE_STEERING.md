# Can a 10 µm grid select 1,000 neurons simultaneously?

Open **Neuron validation → Design search → Explore 10,000 neurons → See the active neuron test → Compare local returns and current steering** or visit `/simulations/crystal-palace/validation/culture/active/steering/`.

This viewer replays saved outputs. Changing methods keeps the requested cell IDs fixed. A synchronized pattern succeeds under the proposed engineering goal only when **all 1,000** targets have a full response and **fewer than 10** other cells have one. A stricter exact-set criterion also requires zero off-target warnings. Neither criterion tests statistical independence.

## Results

With every cell eligible, the eight new patterns yielded **7,961 full responses in 8,000 target requests** and 118 unintended full responses. No pattern met the proposed goal. With preselection, one of four new patterns met the goal. None of the 12 new patterns had perfect control.

| New masks | Distant extras | Local extras | Joint extras | Joint hits | Goal met |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previously isolated | 703–769 | 17–27 | 3–6 | 998–1,000 | 1/4 |
| All cells on original sheet | 825–859 | 57–76 | 15–22 | 995–997 | 0/4 |
| All cells on spaced sheet | 642–708 | 30–44 | 8–16 | 993–997 | 0/4 |

The 460 unrestricted requests involving cells outside the prior three-level pool accounted for 23 of 39 misses. These are repeated requests, not independent cell samples. Steering used 5,666–6,107 nonzero contacts across the unrestricted patterns. The distant reference for seed 9133 summed one shared site to 1.25 µA. Both local arms enforce a 1.2 µA per-site bound. In the original unrestricted group a +1 µm shift of the modeled culture lowered hits to 974–978 and raised unintended full responses to 22–39. The margin check and registration shift test distinct sensitivities.

## Design

The [active culture](PALACE_ACTIVE_CULTURE.md) supplies the 385 × 210 array, 5 × 9 µm openings on 10 µm pitch, calibrated center sites, original seed 71, five sodium conductances and detector definitions. Each trial starts from the same conditioned state. There are 10,000 active cells per sheet. All see the field from all energized contacts. There is no neighbor cutoff for scoring.

| Pool | Seeds | Meaning |
| --- | --- | --- |
| Original comparison | 7121–7124 | Same four masks as the earlier 1,000-command runs. The first two also selected the return spacing. |
| Previously isolated | 7125–7128 | New 1,000-cell masks from the 9,412 previously passing cells on the original sheet. |
| All cells | 8131–8134 | New 1,000-cell masks sampled without preselection from the original sheet. |
| Spaced somas | 9131–9134 | New 1,000-cell masks sampled from all 10,000 on the alternative sheet. |

The synthetic sheets share a random position stream. The second sheet rejects overlapping 16 µm soma disks and resamples, changing the electrical load and some channel assignments as well as positions. It is a sensitivity scenario. A given cell ID is meaningful only on its own sheet. A mask uses an MT19937 shuffle and the first 1,000 IDs without replacement. Cells can recur across patterns. No failed targets were removed or substituted.

The geometry and update rule were fixed for the new masks. Each mask has its **own** optimized current vector. The algorithm uses ideal access to the simulator's responses for that mask. These trials evaluate a model-based design procedure on new requested subsets. They do not test transfer of one fixed command vector to unseen cells, recordings or cultures.

## Methods

1. **Distant return.** Sum the prior individual commands using a remote return, including shared contacts. The previous center and amplitude are retained. This reproduces the earlier control with the accelerated field calculation. It has no local current balance constraint.
2. **Local returns.** Keep each chosen center and put equal opposite weights on the four available cardinal contacts at the specified radius, renormalizing if an edge removes one or two. Recalibrate each center with those returns in isolation. Binary search for a full response over 0.0125 µA steps up to 1.2 µA. Divide the found onset by 0.9 and cap at 1.2. Keep failures at the cap. A binary search can miss nonmonotonic response windows. Sum the recalibrated patterns before replay.
3. **Joint steering.** Start with that same superposition. Simulate the whole pattern and update weights at all missed targets and unintended events. Increase the center coefficient for a miss, decrease it for a warning. For repeated errors also try nearby sites that are not designated centers. Rank by squared distance to the AIS segment plus 0.06 times squared axial distance from a point 6 µm beyond the midpoint. Use the same local return basis for those corrections. The coefficient steps are 0.095, 0.065 and 0.038 µA over rounds 1–3, 4–6 and 7–10. Keep the first vector minimizing misses plus off-target warnings plus 100 per invalid solve. Stop on zero loss or after ten rounds. This is a finite heuristic search.

Both local methods first combine overlapping sites, clip each net site weight to ±1.2 µA, then scale each polarity to the smaller of its two totals and 900 µA. This preserves global balance. The resulting return currents need not be equal locally. All waveforms are synchronous, charge balanced and biphasic as in the active study. Only signed spatial weights are optimized. Positive stored coefficients are cathodic in phase one. The limits are **simulation assumptions**. Routing, independent channel count, impedance, interfaces, charge delivery and material performance remain unqualified.

**Development.** At 20, 40 and 60 µm radius the nominal searches incurred respectively 35, 11 and 15 combined misses and off-target warnings over the first two reference patterns. The final search uses 40 µm. The development search scored all cells at nominal drive. The final optimization uses 94% gain for requested cells and 106% for unrequested cells as a margin objective. This target-dependent calculation is a design penalty, never a physical trial. In each reported replay a single common gain applies to all cells at once. The nominal, −5% and +5% replays leave the chosen vectors unchanged. The gain test varies field coupling, with recorded currents remaining nominal.

**Outcomes.** Full responses require a post-pulse soma ≥0 mV, a post-pulse signal ≥−20 mV at a shaft probe near 180 µm, then a tip ≥0 mV. A warning includes any compartment ≥−20 mV from 0.60 ms, or post-pulse soma or tip ≥0 mV, or an invalid solve. Sampling begins after the pulse at 0.51 ms for the coarse model. Count each cell once. The four display groups for full responses are target hits, missed targets, unintended hits and other cells. Additional off-target warnings are distinguished from full hits. An isolated axonal event may still matter. A missed full criterion does not establish silence.

## Numerical checks

The forward solver superposes extracellular voltages before running the nonlinear neuron model. It uses the same half-space and nominal point approximation beyond 60 µm as the active study. To avoid billions of square roots per iteration, the solver convolves a smooth kernel over a padded array using FFTW3. It interpolates in XY with four-point Lagrange polynomials, and in axonal height at 4, 5 and 6 µm. Inside 60 µm it adds sparse corrections from the analytic rectangular integral. An all-off control was quiet.

- Direct summation on seed 7125 matched the accelerated solution for all 10,000 class labels, with 999 target hits and 5 unintended hits. Both methods share the same far-source approximation. One reference reproduced 752 distant extras versus 753 previously, so use paired outputs within this study.
- Halving the cable segment lengths and timestep together for seed 7125, without optimizing again, yielded 999 hits and 7 extras. Two class labels changed.
- For all eight new masks on the original sheet we also moved the culture +1 µm along X without changing any current. This is a sensitivity check on one direction. The patterns use a common starting state and no synapses, activity history, measurement errors or stochastic firing.
- The viewer’s signed site overlay is available for seed 8131 and rounded to 1 nA for display. All solves used unrounded weights. Select the two example cells to see an unresolved pair sharing site 34,770, with projected AIS midpoints 2.54 µm apart. The original sheet permits overlapping soma projections.

## Reproduce

On Linux with Node, Python 3, a C++17 compiler with OpenMP and the FFTW3 double precision shared library, run from the repository root.

```sh
bash scripts/active-culture/steering-study.sh
```

The script writes run logs, class maps and signed vectors to a temporary directory. It regenerates the two tracked JSON files and runs the culture tests. An optional first argument specifies a working directory. Reuse only matching original calibration files. Allow several GB of RAM. Minor numerical changes are possible with different compilers and floating-point implementations. The browser needs no numerical library.

The summary CSV records population, target selection, contact limits, iteration, gain, response and warning counts. For the fixed-vector checks, fields that the audit did not collect are empty. The map export contains all 10,000 requested or unrequested IDs and the three paired nominal responses. Numerical outputs cannot establish statistical independence. That would require repeated simultaneous observations under randomized commands, including control for network state and shared noise.

## Related evidence

[Fan et al.](https://doi.org/10.1088/1741-2552/aaeef1) studied six surrounding return electrodes. [Vasireddy et al.](https://doi.org/10.1016/j.celrep.2025.116917) studied multielectrode selectivity. Both used retinal preparations and different selectivity metrics. [Ronchi et al.](https://doi.org/10.3389/fnins.2019.00208) used the 5 × 9 µm opening size at 17.5 µm pitch with 32 stimulation units. This model assumes ideal control over thousands of simultaneous signed contacts. [Goethals and Brette](https://doi.org/10.7554/eLife.53432) provide the channel model adapted in the active study.
