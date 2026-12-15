# Can eight neurons be controlled independently in 3D?

See [channel scaling and tissue exclusions](PALACE_SCALING.md) for the four-layout comparison and recalibration study.

Open **Simulation Laboratory → Neuron validation → Connected network → Test eight neurons in 3D**. The page also follows the [implant geometry study](PALACE_VOLUME.md) at `/simulations/crystal-palace/validation/culture/active/steering/network/address/`.

The study evaluates a small, deliberately selected set inside a single simulated 3D culture. The contact count, available cells, target selection and scoring differ from the earlier [40-command monolayer experiment](PALACE_CONNECTED_STEERING.md). Its 91.67% score cannot be carried over.

## Results

With fixed settings, **145 of 247 multi-cell commands were exact (58.70%)**. Of 1,016 requested responses, 940 occurred. There were 76 misses and 45 extra responses. The extras all came from just two other neurons. Cell 468 appeared on 35 commands and 6184 on ten. Asking for all eight cells activated all eight plus 468.

| Cells requested | Commands | Exact | Missed targets | Extra responses |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 1 | 1 | 0 | 0 |
| 1 | 8 | 8 | 0 | 0 |
| 2 | 28 | 22 | 6 | 1 |
| 3 | 56 | 40 | 15 | 5 |
| 4 | 70 | 42 | 21 | 11 |
| 5 | 56 | 28 | 20 | 12 |
| 6 | 28 | 11 | 11 | 10 |
| 7 | 8 | 2 | 3 | 5 |
| 8 | 1 | 0 | 0 | 1 |
| **All** | **256** | **154** | **76** | **45** |

Four subsets of five passed all 32 of their on/off requests when all remaining requests were off. No subset of six passed all 64. These are retrospective results among eight selected targets, under this calibration. They do not imply that five is the maximum in the culture.

For the first passing five-cell group in numeric mask order (214), we replayed all combinations under three additional conditions. The five cells were 5618, 9075, 4642, 67 and 3748 throughout. The original commands remained exact on the coarser grid. The thicker modeled sheath changed the result, even after recalibrating each cell separately.

| Five-cell condition | Exact combinations |
| --- | ---: |
| 20 µm sheath, 2.5 µm grid | 32 / 32 |
| 20 µm sheath, 5 µm grid | 32 / 32 |
| 50 µm sheath, fixed weights, 2.5 µm grid | 12 / 32 |
| 50 µm sheath, refit single-cell weights, 2.5 µm grid | 20 / 32 |

The five-cell comparison keeps the original targets and never uses pair-specific settings. All five could be addressed individually again at 50 µm. Success on all five individual commands did not prevent interactions when several were requested simultaneously.

The eight selected outputs produced 191 distinct binary words. Joint entropy was 7.452 bits and total correlation was 0.463 bits. As one example of interference, toggling the request for 2125 flipped the full response of 4642 in 32 of 128 matched comparisons.

The clearest failure is command 24. Cells 2125 and 4642 each fired alone. Adding their two settings gave neither a full response. Recalibration for the pair recovered both. Command 48 requested cells 4642 and 6294. It also produced a full response in 6184. That extra response survived the pair search and the change of grid spacing.

### A separate, exploratory pair search

We investigated 28 two-cell commands after seeing interference. The frozen bank gave **22 exact pairs**. The new search changed five commands and recovered all five, giving **27 exact pairs**. The other 23 settings retained the same deterministic inputs, so their original results were reused. Replaying all 28 pair-specific settings at 5 µm reproduced the 27 exact outcomes and the same remaining extra cell. This comparison checks two discretizations. It cannot establish numerical convergence.

The second search proposes combinations of settings that passed the short single-cell screen. It tries at most 120 such sums per pair, interleaving small changes and seeded alternatives. For nearby contacts it also provides up to 2,500 local perturbations if earlier candidates fail. No candidate can exceed the original sum of absolute amplitudes or sum of squared amplitudes, or the global 0.5 model µA per-contact cap. The 3.5 ms disconnected screen tests two targets and 62 other high-exposure cells, retaining the first improvement at each lower error count. The actual score uses the full 15 ms connected model. No pair-specific results replace entries in the 256-command table.

## Can calibration transfer between tissue states?

The same eight original neuron IDs are used throughout this table. For the electrical comparison, the excluded cells remain identical even in the no-sheath condition.

| Condition | Exact single-cell requests | Interpretation |
| --- | ---: | --- |
| Closest pad along the shank | 1 / 8 | Fixed amplitude on one pad, different drive budget |
| 20 µm sheath, local loss | 8 / 8 | Selected calibration setting |
| Identical commands on a 5 µm grid | 8 / 8 | Same classifications for these singletons |
| Remove the electrical sheath | 0 / 8 | No responses with the transferred settings |
| Refit without the electrical sheath | 7 / 8 | The screen found no candidate for cell 6002 |
| Increase the sheath to 50 µm | 7 / 8 | An extra cell responded to the request for 4642 |
| Refit with the 50 µm sheath | 8 / 8 | All original targets recovered |
| Restore the 123 cells assumed lost | 5 / 8 | Additional responders appeared for three commands |

The fresh 50 µm screen proposed 12 cells. Ten passed individually, including two outside the original eight. On the broader 70 × 20 µm shank, a separate calibration under the 20 µm sheath and loss assumptions found seven isolated responses. Only 3748 was common to its set and the original eight. Different overlaps, trajectories and connections limit comparisons. A screen yield does not determine a physical limit on addressable cells.

## Model and selection

We reused the seeded 500 µm cube, 10,000 nonoverlapping soma positions, 123 compartments per neuron, 15 initial-segment variants and nearest-terminal recurrent network from the [3D implant model](PALACE_VOLUME.md). The narrow 20 × 10 µm support overlaps 30 modeled cell bodies. The assumed local loss removes a further 123 cells. The primary network includes 9,847 cells with 969,639 directed links. Every trial starts at rest. Missing cells cannot spike.

1. Solve each of 32 finite 5 × 9 µm pads at 10 µm pitch independently. The grounded outer walls and linear isotropic conductivity allow superposition of extracellular potential. For the centered, symmetric single shanks the midplane normal flux is zero. The code therefore solves half the box and reflects it. This symmetry is applied to the conductor only. Neuron positions and connections remain asymmetric. All 160 lead fields had relative residual and current mismatch below 2 × 10⁻⁸. Recombining the original four pads recovered both original cell IDs, all recorded event times and the 182 transmissions.
2. Screen six families of neighboring contact weights including single pads, equal adjacent signs, opposite signs, weighted triples and separated pairs. Each of 184 shapes has two polarities and up to 17 gain levels. Skip cases where the largest within-cell extracellular range exceeds the numerical screen cap of 115 mV. At 20 µm, 6,130 profiles remained. Only the 48 highest-range available cells for each shape advance through a short disconnected 3.5 ms screen. The shortened screen is a candidate generator, so it can miss other usable commands.
3. Retain settings yielding a single full response with no other soma or terminal signal. Per candidate cell, choose the longest contiguous successful gain interval, preferring fewer active sites and then a smaller squared drive at its lower midpoint. Freeze this vector before testing combinations. The eight vectors have disjoint pad supports. The archive includes the original bank and its SHA-256 digest.
4. Apply all 256 sums, including silence, to the connected model from rest, with no adjustments for overlaps in the responses. Only extracellular potentials are added. The active response and delayed synaptic events are recomputed for every command. The 247 combinations containing at least two targets were excluded from the initial calibration. They share the calibration culture, anatomy and cell parameters.
5. From 0.51 ms through 15 ms, require each target to have a soma crossing at 0 mV and a main terminal crossing at 0 mV after an axonal shaft crossing at −20 mV. Any unrequested soma or terminal crossing fails exactness. The stricter score additionally requires one soma event per target, both side tips, and no detected signal even at an outside shaft. No claim is made about unobserved activity during the stimulus window.

## Statistical interpretation

The 256 words form an equally weighted factorial design with eight independent binary requests. Each cell is requested on 128 trials. To assess interference, toggle one request and hold the other seven fixed. For each output cell, count the number of matched comparisons in which its full response changes. Ideal control has 128 on each diagonal entry and zero elsewhere.

For the eight full-response flags Y, the page reports joint entropy H(Y) and total correlation, the sum of individual entropies minus H(Y), in bits. These are exact discrete summaries of the uniformly enumerated inputs in this deterministic model. A constant output can show zero dependence while carrying no information. Check exactness and the toggle matrix together. The whole-network exact score includes unwanted responders beyond these eight.

The next validation should preselect targets independently of response, repeat placements and cultures, test different initial network states and register measured soma positions, encapsulation and electric fields. The model has no measured glial time course, tissue mechanics or electrode-interface limits. The results only concern simulated responses.

## Reproduction

From the repository root with Python 3.11+, NumPy, SciPy, Node.js and a C++17 compiler with OpenMP, use a fresh work directory.

```sh
work=$(mktemp -d)
bash scripts/active-culture/address/run.sh "$work"
```

The run creates the static study data, standalone replay and data archive. The archive explains the bit ordering, current coefficients, status flags and event times. The browser loads precomputed outcomes. It never extrapolates a new result from the switches.
