# Reading the two biohybrid studies

The studies share a growth engine and a model of irreversible loss. They ask different questions. Study 08 follows an electrically evoked spike from a neuron toward a device outlet. Study 09 follows a regenerating host branch toward a receiver and tests a hypothetical postsynaptic response. Neither original study establishes transmission across a working device–nerve junction.

## Endpoint guide

| Measure | What qualifies | What remains open |
|---|---|---|
| Survival | The original occupant has stayed below its loss threshold through the stated day. | A replacement cell cannot count. The threshold law cannot diagnose a cause of death. |
| Outbound routing | The assigned axon reaches the 495 µm outlet at day 90. | Growth beyond the outlet and stable host innervation require additional evidence. |
| Outbound selective response | A target passes a pulse trial while every living neighbour in its row is silent. | The row may contain just one survivor. Check the living-peer and second-passing-target counts separately. |
| Inbound proximity | An accessible terminal endpoint falls within 8 µm of a preselected dendritic site. | This screen uses the site's final position and can include a well whose occupant died. |
| Inbound assigned contact | The receiver survives, the encounter matures by day 90 and an assumed conversion draw succeeds. | A fitted probability of forming a biological synapse is unavailable. |
| Inbound copying | A receiver with an assigned contact reproduces the isolated input and both impulses in the pair without extra spikes. | The isolated conductance test assumes release and excludes competing inputs. |
| Independent sources | Merge sprouts by host parent before counting distinct origins. | A one-to-one maximum matching gives an upper bound. It cannot establish that coincident recordings can be distinguished. |

## Development and shared support

Both engines advance the neuron in one-minute steps for up to 129,600 minutes. The well constrains branch growth. The model allows a single assigned axon, omits secondary branching in the inbound receiver and supplies no directional cue aimed at the exit. A template describes a possible trajectory. A separate loss event removes the cell from subsequent eligibility. A saved terminal state therefore need not correspond to a living occupant.

| Model input | Study 08 · Outbound | Study 09 · Inbound |
|---|---|---|
| Addresses | 1,250 rows × 8 wells | 160 guides × 32 stations × 2 walls |
| Developmental histories | 5 matched rows × 8 cells per design, each row used 250 times. Separate full reference with 16 rows | 40 cells per chamber shape, each used 256 times. Flare and wall share the same growth and loss draws. |
| Transport | Daily update from occupied channel length and consumption | Steady supply at each station held fixed during development |
| Maintained feed | 1 nL/min per 8-cell row | 4 nL/min per 32-cell rail |
| Nominal oxygen and glucose inlets | 180 µM and 5,000 µM | 180 µM and 5,000 µM |
| Soluble support at inlet | 1 for supported rows and 0.35 for the 30 µm basal control | 1 in the primary comparison |
| Geometry variable | Ceiling opening diameter of 16, 30 or 38 µm over a 40 µm chamber | Lateral opening of 12 × 8, 24 × 16 or 56 × 30 µm. The flare narrows to 24 × 16 µm. |

The support variable is a dimensionless tracer with an assumed one-hour half-life. These maintained-reservoir simulations omit an evolving astrocyte population, circulation and vascular growth. They keep demand in the transport calculation after cell loss. Trajectories drawn between stored positions are visual interpolations.

## Survival assumptions

The injury model combines an early, declining response to initial injury with accumulating damage. The support effect saturates as R = L/(0.30 + L), where L is local tracer activity. The energy deficit is the positive part of 1 − ATP/1.1, capped at 1. Stress, energy deficit and low R increase the oxidative load index. Repair depends on available energy, R and a cell-specific factor. A two-day filter turns a saturating function of damage into a delayed loss term.

The cumulative hazard H integrates early injury and delayed loss. Each well draws a uniform value v between zero and one. Loss occurs on the first day H reaches −ln(v). Row-level or group-level injury is shared among eight neighbouring cells. Site-specific injury, repair and thresholds also vary. Biological interpretation of these dimensionless states is uncertain.

Two coefficients, about 0.04453234 and 0.01482281 per day, were fitted in the full supported outbound reference. The target at day 21 was 55% survival. The day 69 target was 0.55 × 30/45, about 36.7%. This combines two different culture studies. The later fraction was inferred by borrowing a change in retention, so it is unsuitable as an independent validation point. Day 90, the effect of changing the port, the difference between support conditions and inbound receiver survival were never fitted. Study 09 reuses both coefficients unchanged.

## Study 08 · Electrical test

For each saved cell, a three-dimensional finite-volume conductor supplies extracellular potentials to an active neuron model. The pulse lasts two opposite 0.3 ms phases beginning at 2 ms in a 12 ms trial. The tested extracellular contrasts are 15, 25, 35, 45 and 55 mV between fluid probes at (0, 0, 3.4) and (45, 0, 1) µm. Current varies with the opening. Neighbours experience the same source current as the chosen target. Each trial restores the saved state. Electrodes are ideal, and no safety limit can be inferred.

The nominal endpoint requires survival, routing, exactly one soma spike after onset, ordered axon events at 120, 420 and 495 µm, one distal spike, no premature or sham firing and no bystander event anywhere on a living neighbour's mesh. That endpoint allows the axon to initiate a spike. A stricter test additionally requires the soma to lead the 120 µm event by more than 0.05 ms. A separate branch exclusion checks that other primary processes remain below 80 µm.

A robust setting passes at 90%, 100% and 110% of its nominal amplitude. Having a living peer means another occupant survived in that row. Mutual addressability requires at least two occupants to pass their own separate trials under their respective settings. Counts of such cells differ from numbers of rows and ordered pairs.

The primary assignment and injury seed is 621907. Models use common random draws across matched designs. The additional 500 threshold resamples change the loss thresholds with initial injury and developmental histories held fixed. Results from resampling five row templates describe a different source of variation. Both are conditional on the injury law.

## Study 09 · Incoming branches and receiver transfer

The 3 mm diameter source, 3 mm long collector and 3 mm active bank are separate geometric quantities. Each projected profile can miss the entrance. Guides are assumed open with probability 0.9, regeneration has probability 0.7 and 128 mixed profiles can enter each guide. The model assigns every motor profile a distinct parent ID before generating branches. Histology cannot verify this assumption.

The start time distribution uses rat cohort increments across days 0, 4, 7, 14, 21 and 28. The model separately assumes a lognormal extension speed averaging 0.5 mm/day, with log standard deviation 0.32. Travel time accounts for curved collector length and distance down the guide. A sampled search delay has gamma shape 2 and scale 2 days. Each parent's number of approaches has a Poisson distribution with a gamma-distributed rate averaging 16.

The wall variant evaluates the approach at the opening. Other variants check a 0.5 µm tip radius at the mouth and again 12 and 28 µm inward. The candidate endpoint at 32 µm must also fit inside the chamber. These straight rays model geometric opportunity. In the replay, the branch motion from shaft to opening illustrates the sampled delay. No measured trajectory upstream of the collector enters this model.

For an accessible endpoint within 8 µm of the probe, the clock starts at the later of arrival and continuous dendritic presence in the chosen region. A uniform additional delay runs from 0.67 to 1.33 times 21 days. Among living, mature encounters the assumed conversion chance is 25%. Several successes on one receiver contribute just one receiver to the total.

The primary excitatory conductance rises and decays with time constants of 0.25 and 2.2 ms. Tests apply 8 nS at 5 ms in one trial and at 5 and 25 ms in another, with matched zero-input controls. The soma must spike exactly once in each 0–12 ms response window and remain otherwise quiet. Fast 4 and 12 nS alternatives use isolated pulses only. Supplementary wall tests use 0.57 and 6 ms at 4 and 8 nS. A stricter endpoint also rejects any receiver whose own axon has entered the shared guide.

The fixed map uses seed 902731. Primary comparisons use 256 draws beginning at seed 510000. The 2.5th and 97.5th percentiles describe variability among these simulations. The separate larger assemblies and sensitivity cases use different draw counts. Parameter uncertainty, biological variability across donors and recording performance are outside those intervals.

## Primary evidence and its limits

| Source | Role in the study |
|---|---|
| [Erickson et al. 2008, section 3.1](https://pmc.ncbi.nlm.nih.gov/articles/PMC2585802/) | Visual assessment in 41 caged rat neuron cultures yielded approximately 55% survival after three weeks. These cells already shared conditioned medium. |
| [Kaneko and Sankai 2014, figure 3A](https://doi.org/10.1371/journal.pone.0102703) | Rat hippocampal hydrogel cultures informed the approximate late retention ratio. Separate plates contributed at different visits. |
| [Aebersold et al. 2018, figure 3](https://doi.org/10.3389/fnins.2018.00094) | Separated astrocyte co-culture improved short-term viability in sparse cultures. A day 5 viability fraction cannot determine original-cell retention over 90 days. |
| [Tereshenko et al. 2023, table 1](https://doi.org/10.3171/2023.2.JNS23180) | Human ulnar segment MT4 provided means of 26,897 axon profiles and 1,329 motor profiles. The circular inlet and regeneration probabilities are separate assumptions. |
| [Brushart et al. 2002, figures 2–3](https://doi.org/10.1523/JNEUROSCI.22-15-06631.2002) | Staggered repair crossings in rat nerve informed the shape of the onset distribution. The mean speed in the device remains a model choice. |

## Traceability to the original study archives

- Study 08 documents assumptions in `METHODS.md` and `Evidence.md`. See `circuit.cjs` for transport, `injury.py` for the loss law, `field/Results.md` for conductor checks, `score.py` and `mutual.py` for scoring, and `data/summary.csv` and `data/mutual.csv` for the resulting counts.
- Study 09 uses `METHODS.md`, `research/Evidence.md`, `development/receiver.cjs`, `transport.py`, `survival.py`, `network.py` and `transfer/newstates.cjs`. The corresponding records include `data/collector-wells.csv`, `data/collector-attempts.csv`, `data/collector-sources.csv` and `data/monte.csv`. Geometry follows `design/revB/addresses.csv` and `entry/fan_paths_3mm.csv`.
# Atlas cell and a simulated host bundle

This independent geometric experiment asks whether a new process passes near a target in 90 days. The source cell is an actual three-dimensional reconstruction. The simulated bundle and the additional sprout have no specimen-level registration. This experiment leaves both historical population simulations unchanged.

## What was measured

The BuildTheSimulation Cell Model Atlas provides Allen Institute specimen **571654895**. It is a human layer 2 cortical neuron. The existing [Allen Institute model collection](https://github.com/AllenInstitute/Human_all_active_models_EAP/tree/750e7840cc1a9eb32492c924e79609a85a893b8a) is associated with [Mosher, Wei et al. (2020)](https://doi.org/10.1016/j.celrep.2020.02.027) and [ModelDB 263961](https://modeldb.science/263961). Copyright 2020 Allen Institute. Retain [its full license](ALLEN-LICENSE.txt) with any copies. Commercial redistribution requires Allen Institute written permission under that license.

`parseSWC` reads the original node positions and radii in micrometres. It subtracts the type 1 root position, retains the specimen orientation and connects parent and child nodes. The child determines the SWC segment type. The soma radius is 8.1922 µm. The 18,589 nodes yield 18,588 segments spanning roughly 1,166 × 1,211 × 93 µm. This mature arbor is a geometric reference for an unrestricted space. Its full dimensions far exceed an isolated 40 µm well. No procedure to transplant it or compress the arbor into a device is implied.

The input SWC has SHA-256 `7ebb04f256f67f1ff9952fbb38889bfea481a59dd6cb2f0d70a41d3dd138d90a`.

## What was simulated

The origin is the soma center. Gap (80–500 µm) sets the host face at x = gap. Distal host fibers extend a further 500 µm. The assumed speed ranges from 2 to 18 µm per day. Gap measures axial separation from the soma center. A dendrite can extend past the host face at small gaps.

| Direction | New sprout starts at | Geometric targets | End of display domain |
|---|---|---|---|
| Outward | Positive x edge of the soma | 24 model host fiber centerlines | Far end of the model bundle |
| Inward | One uniformly selected host fiber endpoint at the near face | Reconstructed basal and apical dendrite segments, SWC types 3 and 4 | Minimum dendrite x coordinate |

- The synthetic bundle has three rings of 3, 8 and 13 fibers around the x axis, at nominal radii 15, 38 and 63 µm. Seeded offsets perturb each position. Shared 3 µm and individual 1.5 µm waves bend the centerlines slightly. Bundle centerlines are sampled every 25 µm. The model has no histological correspondence to individual fibers of the separate median nerve section.
- An integer seed drives independent deterministic random streams for bundle geometry and motion. Sprouting begins on a uniformly drawn day from 1 through 8. On that visit only the initial point exists. Each subsequent day, the process advances one speed-length step along its prescribed positive or negative x direction with lateral deviations. The two transverse slopes each use a persistent bias drawn uniformly from −0.06 to 0.06 plus 0.82 times the previous fluctuating component and a new uniform fluctuation from −0.09 to 0.09. The vector is normalized before scaling by speed. The last step is clipped at the display boundary, then its endpoint is held to day 90.
- The direction along the axis is imposed. Target distance never feeds back into motion. Closer targets may be missed. No process branching, growth-cone sensing, occlusion, injury, death, tissue mechanics or retraction is modeled. The original type 2 axon remains a static morphological reference. It never counts as the new path or an inward target.
- `path` contains one [day, x, y, z] record per visit from sprouting through day 90. `closest[d]` is null before sprouting. Thereafter, it is the minimum three-dimensional centerline distance between **any part grown through that day** and all relevant target segments. Distances come from constrained closest points on finite line segments. The metric includes each proximal dendrite's original connection to the soma. It omits radii, membrane surfaces and electrical properties. `nearDay` is the first integer day with separation at most 8 µm or null if the threshold is never reached.
- Every growth parameter and the 8 µm threshold are illustrative assumptions. Proximity alone cannot establish a synapse, functional innervation, transmission or selective stimulation. The two directions have different target geometries. Their simulated outcomes cannot rank device efficacy.

## Reproduction and checks

Run `node verify-graft.mjs /path/to/571654895.swc` with Node.js 24. The test covers 108 combinations across directions, speeds, gaps and seeds. It checks units and counts, chronology, repeatability, monotone cumulative distances, bounded movement, missed targets, an interior crossing missed by endpoint-only methods, a point-like segment and the inclusive threshold. At gap 180 µm and speed 9 µm/day, seed 1 first approaches within 8 µm on days 30 outward and 26 inward. Seed 4 misses both. These two selected paths demonstrate the possible outcomes without estimating their frequency.

## Website data dictionary

- Every historical array is indexed by well number minus one. The day arrays run from 0 through 90. A loss or exit sentinel of 91 means that the event did not occur during follow-up. All spatial positions are in µm. Output tests use milliseconds.
- In out.json, designs contains the three port diameters and the low-support control. The map contains loss and first outlet day, template seed and day 90 stage. The stages count from zero through five for lost, alive, outlet reached, selective, selective with a living peer, and robust with a living peer. A peer need not itself be selectively addressable. The separate paired_stable field imposes the second passing target.
- In inbound.json, designs has one array for each of four windows. The status list decodes states. Each guide has 32 pairs of stations, ordered first by guide, then by station and finally by side. fixed refers to draw 902731. means and intervals describe 256 draws. A host source may reach many stations. This makes the well count different from the number of unique nerve inputs.
- The cells arrays store 12 outgoing and 8 incoming examples across designs, with a deliberate mix of outcomes. Display interpolation trims simplified branches by estimated length between saved visits. It cannot resolve all transient branch movements. A recorded loss stops the replay. Early growth and capture dates are illustrative outside the original assay.
- Growth beyond the outlet uses a separate persistent walk of 12 µm/day. Its two transverse slopes are each multiplied by 0.81, then perturbed independently by a uniform value between −0.17 and +0.17 at each step. The growth direction is normalized. The trial does not model a host boundary or transmission and never contributes to Study 08 success.
- The open atlas test uses the center of profile 8 as an illustrative origin for the synthetic host bundle. The closest-point witnesses are computed on the original segments. Mesh thickness is increased for readability. Test 32 paths repeats seeds 1 through 32 at the selected settings. Each result can be downloaded, including the exact gap, speed, specimen ID, seed, first near day and minimum distance through day 90.
# Human median nerve reference section

The browser asset `nerve.json` contains a manual trace of an actual histological cross-section. The source is a composite image of ChAT staining in the human proximal median nerve. Its outline and 12 selected fascicular regions provide an anatomical frame for the animated interface.

## Attribution

Adapted from [Delgado-Martínez I, Badia J, Pascual-Font A, Rodríguez-Baeza A and Navarro X (2016), “Fascicular Topography of the Human Median Nerve for Neuroprosthetic Surgery”, *Frontiers in Neuroscience* 10, 286, Figure 9A](https://doi.org/10.3389/fnins.2016.00286), © the authors, [CC BY](https://creativecommons.org/licenses/by/4.0/). [Original four-panel figure](https://www.frontiersin.org/files/Articles/183042/xml-images/fnins-10-00286-g0009.webp). The asset supplies source metadata, changes, links and a short credit. Retain attribution when displaying or redistributing the trace.

## Coordinates and checks

- Polygon vertices are paired horizontal and vertical coordinates in micrometres. Right and up are positive. Each boundary runs counterclockwise and closes implicitly. For a 3D model, the nerve length can occupy a third axis perpendicular to this plane.
- The origin is the area centroid of the outer contour. Each `center` is a profile's area centroid. The `area` fields are in square micrometres.
