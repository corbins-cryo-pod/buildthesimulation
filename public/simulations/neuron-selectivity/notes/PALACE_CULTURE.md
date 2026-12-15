# Conventional electrodes in a large culture

Open **Neuron validation → Design search → Explore 10,000 neurons** or visit `/simulations/crystal-palace/validation/culture/`. This companion runs on a screen. All computations and exports stay in the browser. The previous [active cable experiment](PALACE_DESIGN_SEARCH.md) and [joint trial analysis](PALACE_JOINT_TRIALS.md) are separate.

## Main result

The question is how many cells in a planar sheet could each be assigned at least one selective, single-contact command. A second question asks whether every cell has a reachable initiation site if coactivation is allowed. Each command is considered separately. The answers are model-dependent counts of threshold windows. They cannot predict the number of action potentials in a culture or establish statistical independence.

We tested twelve square grids on the same 3.85 × 2.10 mm area. To choose a layout we maximized the smaller of two mean counts of isolated targets allowing ±10% threshold changes, first with initiation sites alone and then adding a 300 µm competing axon per cell. We used eight synthetic sheets for this choice and 24 different sheets to evaluate it. Each had 10,000 targets. The table gives mean counts on those 24 sheets, rounded to whole cells.

| Pitch | Contact | Sites | All targets reachable, sheets | Isolated with drift | Isolated with drift and passing axons |
| --- | --- | ---: | ---: | ---: | ---: |
| 35 µm | 5 × 9 µm | 6,600 | 0/24 | 3,031 | 1,283 |
| 17.5 µm | 5 × 9 µm | 26,400 | 0/24 | 8,389 | 4,929 |
| 13.5 µm | 3 × 7.5 µm | 44,175 | 17/24 | 9,284 | 6,723 |
| 10 µm | 9 × 9 µm | 80,850 | 24/24 | 9,567 | 8,866 |

The projected 10 µm grid was the best in the selected comparison. It assumes a 1 µm gap between openings with ideal routing. Its dimensions have not been qualified for fabrication. The 10 µm pitch with smaller 3 × 7.5 µm openings did slightly better without passing axons (9,625 isolated) and worse with them (8,565). A narrower opening is not uniformly superior. The smaller-contact area limit is disabled in this comparison.

The model's relative sensitivity of passing axons is a particularly consequential unknown. At 15%, 30% and 50% relative sensitivity, the selected layout isolated a mean 9,547, 8,866 and 5,730 cells, respectively. Those values are synthetic scenarios, not confidence bounds. The 24-sheet spread at a fixed setting captures only random position and parameter draws. It does not measure real uncertainty in the model.

The alternate linear-distance law still favored 10 µm pitch but changed which opening led the 300 µm challenge. The mean counts at that pitch were 8,672 for 3 × 7.5 µm, 8,624 for 5 × 9 µm and 8,537 for 9 × 9 µm. Treat the 9 × 9 selection as conditional on the primary assumptions. Pitch and calibration deserve priority over fine-tuning contact area.

## Read the controls

- The presets change pitch and opening. The other controls stay fixed. **Reset projection** restores the 10 µm example. Choose a culture seed to change the random sheet. Holding that seed fixed preserves the cells when comparing designs. Different neuron counts use prefixes of the same sequence.
- Dots are axon initial segment (AIS) positions. Select a dot to inspect the associated contact, target threshold and closest competing threshold in normalized drive units. A second click or Escape returns to the sheet. The highlighted contact may be farther from the selected point than the nearest contact. The map omits projected passing axons to keep the footprints legible.
- **Within reach** means at least one contact reaches the target at the nominal cap, even if neighbors also respond. **Isolated** requires a nonempty drive interval for the target alone. **With drift** additionally widens the possible threshold in both directions. Counts are cumulative. The map key instead partitions the cells into four mutually exclusive classes.
- **Export cells** includes every simulated cell and its best contact. A shared-only cell reports its nearest contact. Beyond reach has no selected contact. A rival above the search limit could never exclude a valid drive under the current uncertainty. **Export study** includes the fixed panel, training results, factor contributions and current sheet summary.
- To compare experiments, avoid counting response curves, electrodes or segments as neurons. In a measured dataset the starting denominator should include all eligible cells, including unmapped cells. Repeated simultaneous observations are needed to count joint successes and unwanted activations. The simulator assigns ideal information about all relevant sites.

## Model and assumptions

Cells have independent uniformly distributed positions within the array area. The AIS location is represented by a single point, so close points and overlaps are allowed. Each cell has a height z uniformly distributed from 4 to 6 µm, a log-uniform threshold factor q from 2/3 to 1.5, and a random angle. These distributions are illustrative. Rectangular openings with dimensions w × h lie on a centered square lattice of pitch p. Each count is the floor of the corresponding side length divided by p.

For the default screen define D = d² + z² + (w² + h²)/12 where d is the planar distance from the site center. This is the mean squared distance to the contact area. D₀ = R² + 25 + 106/12 normalizes the median reference cell at a 5 × 9 µm contact. The target threshold is T = q D/D₀. The alternate distance law uses q √(D/D₀). These are sensitivity proxies, with no solution to the extracellular field, membrane dynamics or electrode impedance. At R = 14 µm and 17.5 µm pitch an interior median target would have about πR²/p² = 2.01 candidate sites averaged over lattice phase. This scale was chosen to explore the order of one to three sensitive sites in a published mapped sample. The sites in that paper do not specify our threshold law or prove our range.

The cap is one normalized unit, optionally multiplied by min(1, wh/45) for smaller openings. This alternative tests an area-proportional constraint. No physical stimulation prescription or electrochemical safety inference is available. For a passing axon, distance is measured to the nearest point along a straight segment anchored at the AIS. Divide the resulting threshold by the specified relative sensitivity. The main challenge assumes a segment length of 300 µm and 0.30 relative sensitivity. Segments can veto selectivity for other targets. They do not count as access to their own target or as an extra cell. No cells outside the sheet are modeled.

A command can pass for cell i at a site when (1+u)Tᵢ ≤ cap and (1+u)Tᵢ < (1−u)minⱼ≠ᵢ Tⱼ. Competitors include each other cell’s AIS and segment. This comparison uses a bounded worst case for each threshold, without an independence assumption. A winning cell is counted once over all contacts. We retain a contact with the widest valid interval, with first encounter resolving ties. The optimal shared level is selected from 20 equally spaced nonzero steps up to the cap, optimizing the count separately for each sheet. Per-target tuning uses continuous amplitudes. The difference includes this discretization advantage.

For the four-factor analysis, compare a 35 µm grid, 5 × 9 µm contacts, nearest AIS contact and optimized common level with the selected pitch, contact, all-site mapping and individual levels. Compute all 16 combinations on exactly the same evaluation populations. Each contribution averages the marginal change over all 24 orders of adding the four features (Shapley decomposition). These are conditional engineering contrasts. They are sensitive to the starting configuration, assumptions and parameter ranges.

## What normal electrodes have demonstrated

- [Radivojevic et al., Scientific Reports (2016)](https://doi.org/10.1038/srep31332) report selective activation of 50 of 52 individually mapped cortical neurons across 27 preparations with synaptic inputs blocked. One to three proximal sites per mapped neuron had low thresholds. These selected-cell observations do not establish coverage of all living cells.
- [Ronchi et al., Frontiers in Neuroscience (2019)](https://doi.org/10.3389/fnins.2019.00208) describe 26,400 platinum electrodes on 17.5 µm pitch with 1,024 readouts and 32 stimulation units. At one output per target and assuming perfect scheduling, 10,000 targets would need at least 313 groups. This illustrative hardware calculation is separate from sequential coverage. Shared waveforms, simultaneous field interactions and routing complicate scheduling. Broadcasting the same command has a different limitation.
- [Dragas et al., IEEE JSSC (2017)](https://doi.org/10.1109/JSSC.2017.2686580) report 59,760 sites at 13.5 µm pitch. Here those dimensions are cropped to a common 8.085 mm². [Bakkum et al., Nature Communications (2013)](https://doi.org/10.1038/ncomms3181) demonstrate why local stimulation can recruit a distant cell through its axon.

## Reproduction

Run from the repository root with Node installed.

```sh
node scripts/palace-culture-study.mjs
node --test tests/palace-culture.mjs
```

The study uses selection seeds 31–38 and evaluation seeds 71–94. Fields in `public/models/cortex/validation/culture/study.json` include reach, stableReach (cap under drift), solo, robust, nearest (nearest AIS site with tuned level), common (any site at one level) and commonNear (nearest site at one level). The latter four require the drift margin. The projected grid is a hypothesis to test against real recordings, not a released Microfabrication mask.
