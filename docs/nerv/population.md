# Nerve • Population, geometry and impulse timing

The default right-arm realization contains **491,136 individually indexed parent paths**. Their order, station membership, caliber, subfields, support cells and event trains are deterministic for version `nerv-r1` and seed 42. This is a statistical reconstruction. No donor supplied the full route of any one fiber.

## Reproduce the experiment

Run from the project root with Node. No browser, external package or download is needed for this module.

```sh
node --test tests/nerv-population.mjs
NERV_FULL=1 NERV_MILLION=1 node --test tests/nerv-population.mjs
```

To recover the exact event train and delay of an individual profile, run the following in a Node module from the repository root or in the browser with the import URL adjusted to the current page.

```js
import * as N from './public/nerv/population.mjs'
const p = N.buildPopulation({seed:42})
const s = N.section(p,'median')
const tr = N.trial(p,s,{scenario:'grip',digit:2,trial:0})
const i = s.ids.indexOf(p.fa)
console.log(N.describe(p,p.fa), N.counts(p,s,tr,0,6000))
console.log(tr.times.slice(tr.index[i],tr.index[i+1]), tr.delays[i])
console.log(N.soma(p,p.fa), N.endings(p,p.fa))
```

The tables below use the 6-second default grip, 1.2 N control setting, 1 mm indentation, 37 °C conduction setting, positive shear, seed 42, repeat 0, unrotated central cuts, and the half-open crossing window [0, 6000) ms. The prescribed movement includes contact, lift, partial slip, correction, set-down and release. Different trials or positions can legitimately give different results.

| Cut | Unique parents | Active parents | Events | Unresolved modality | Mean spikes/s among active parents | Median delay in ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Wrist including separate branches | 99,083 | 34,046 | 528,115 | 2,021 | 2.585 | 57.842 |
| Median trunk | 42,811 | 17,314 | 355,707 | 863 | 3.424 | 57.449 |
| Ulnar trunk | 26,610 | 8,646 | 145,815 | 565 | 2.811 | 54.009 |
| Superficial radial branches | 16,495 | 4,534 | 12,603 | 329 | 0.463 | 78.958 |
| C7 ganglion, central plane | 107,466 | 16,995 | 642,983 | 9,131 | 6.306 | 177.818 |
| C7 dorsal root | 107,466 | 16,988 | 642,811 | 9,131 | 6.307 | 205.755 |
| C7 ventral root | 8,467 | 1,724 | 59,687 | 0 | 5.770 | 0.107 |

Delay above is the median over **all** profiles from their own initiation site to the plane. A mixed-nerve median combines populations with very different velocities and origins. For the pinned FA-I afferent, internal ID 8035, conduction at 55.31 m/s reaches the wrist at 2.934 ms and C7 ganglion center at 13.415 ms. This is 10.481 ms between cuts. Internal parent IDs start at zero. The companion SA-I is 1728. There are 74 FA-I and 233 SA-I initiation events in this particular repeat.

Only 78,965 wrist paths carry a resolved sensory class. The rest include 1,700 somatic motor, 16,397 sympathetic and 2,021 unresolved afferents. The putative class mix is uncertain, especially among small fibers. Unresolved paths remain selectable, have a modeled diameter and transmission speed, and produce no synthetic events. Their true activity is unknown. At the two index digital nerves 10,872 modeled parents continue into 15,353 twig profiles. Neither this twig count nor any other membrane count establishes the number of independently controllable signals.

## What determines the population

| Evidence | How it enters the model | Limits and numerical comparison |
| --- | --- | --- |
| [West et al., human C5–T1 ganglia](https://pubmed.ncbi.nlm.nih.gov/22095219/) | The reference scenario uses their plexus sensory count, 425,409, as a scale hypothesis. | The published SD is 15,596. Five cadavers supplied ganglia. The simulation allocates the total by relative root staining counts from a separate study. This cross-study allocation is an assumption. |
| [Liu et al., Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC4612209/) | Ventral counts C5 through T1 are 7,841, 7,048, 8,467, 5,883 and 5,788. Dorsal weights are proportional to 23,300, 36,353, 39,653, 31,156 and 26,507. | A root immunostain and stereological soma count have different denominators. For example, the model instantiates 107,466 C7 dorsal paths against 39,653 ± 8,458 reported stained profiles. The factor of 2.71 follows from the imposed total. The missing profiles are not assigned to any unobserved histological detection class. |
| [Gesslbauer et al.](https://pubmed.ncbi.nlm.nih.gov/28833372/) and [Paulin et al., Tables 14–15](https://pmc.ncbi.nlm.nih.gov/articles/PMC11652313/) | Median 42,811 and ulnar 26,610 profiles at the wrist. The 1,700 intrinsic-hand motor axons are split into 470 median and 1,230 ulnar. | Wrist SDs 8,423 and 3,133. The median–ulnar division and α–γ split are model choices. The smaller `buildPopulation({scenario:'limb'})` alternative fixes motor plus sensory at 350,000. In both scenarios an explicit 30,700-postganglionic population is a simulation assumption. These scenario totals are never pooled to estimate hand channels. |
| [Chentanez et al.](https://pubmed.ncbi.nlm.nih.gov/20127432/) and [Folberg et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4783591/) | Three superficial radial branches share 6,495 myelinated and 10,000 hypothetical unmyelinated paths. Published myelinated range 1,390–10,941. | Among the myelinated subset, modeled mean outer diameter 5.953 µm against 6.32 µm, mean inner diameter 3.343 against 3.44 µm, mean g-ratio 0.561 against 0.56. The g-ratio was a calibration input. Neither the modeled branch split nor the bare-axon count comes from that study. |
| [Median palmar cutaneous sub-branch](https://pubmed.ncbi.nlm.nih.gov/14615254/) | One designated sub-branch contains 620 myelinated and 2,037 unmyelinated profiles. | The remaining 1,580 profiles are a separate modeled component. No global multiplier for small fibers is inferred from this specimen. |
| [Balogh et al.](https://pubmed.ncbi.nlm.nih.gov/12601602/) | Median and ulnar layout uses 20 and 14 fascicles. Small sympathetic fibers cluster separately in nonmyelinating Schwann cells. | The fascicle means pertain to a proximal wrist sample. The contours and absolute sympathetic counts are inferred. |
| [Vallbo and Johansson](https://pubmed.ncbi.nlm.nih.gov/6330008/) | The glabrous low-threshold population totals 17,000. A random partition with probabilities 0.43, 0.25, 0.13, 0.19 yields 7,184 FA-I, 4,284 SA-I, 2,196 FA-II and 3,336 SA-II. | Target fractions, mother axons and terminal fields are generated. SA-II receives a physiological stretch label without assuming that every unit ends in a Ruffini corpuscle. |
| [Human C7 anatomy, Fig. 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC11226549/) | C7 ganglion length 9.9 mm is a geometry reference. | The default generated central envelope spans 7.55 by 6.16 mm. This exceeds the published MRI maximum diameter of about 4.9 mm. Preserving caliber, nonoverlap and the chosen total currently requires more space. Ganglion width remains a substantial mismatch. |

Parent records include 425,409 sensory paths including unresolved modalities, 35,027 somatic motor paths, and 30,700 postganglionic sympathetic paths. The C5–T1 sensory allocation is 63,146, 98,522, 107,466, 84,437 and 71,838. Root probabilities for individual hand targets are explicit model priors. An ulnar example can arise at C8 or T1. Its named nerve, skin territory and root are independent fields. A sympathetic record has a routing level for the plexus but is absent from the DRG, dorsal root, ventral root and pre-ramus mixed-nerve counts. The posterior interosseous profile is articular at the wrist. Motor fibers to forearm flexors and extensors exit earlier.

## Geometry and identifiers

The data model stores structure-of-arrays by parent. A requested section materializes compact local coordinates and an index into that global table. All coordinates in the section are in micrometres, positive y toward the dorsal wrist in the composite. The linked route uses lengths in millimetres. Each profile has a fascicle index, a local axon and outside radius, branch ordinal, Remak group when applicable, and path length from the initiation site. The same parent can be found by ID across all its sections. The digits, plexus and root sections use independent fitted local charts. Their topological connections are explicit. Intermediate millimetre-scale paths and fascicular regrouping are inferred. These charts do not constitute a donor-registered continuous volumetric reconstruction.

The wrist combines independently packed nerves without changing local position or diameter. The radial and Guyon outlet views likewise assemble their actual child sections. Each noncircular fascicle has 64 contour coefficients and an elliptical local frame. A clearance grid reserves the area of thick myelinated fibers, nuclei, groups of small axons and their shared Schwann cells, stromal cells and capillaries. The larger fascicles are then separated by projected support radii. Endoneurial cellular densities, angular contour perturbations, and cell-marker positions are illustrative. Small cells packed in one Remak pocket remain distinct parent paths. Perineurial cells, endothelial cells, fibroblasts, adipocytes, pericytes, macrophages and mast cells are individually indexed when instantiated in the cut. This is a section-level sample of supporting cells.

The ganglion contains a separately generated three-dimensional mantle of nonoverlapping somata. A slab intersects spheres by distance to the slab. The number of visible soma cross-sections differs from the number of fibers crossing it. The soma has a satellite envelope and a side stem off its conducting sensory path. A somatic action potential is not required by this routing model. The dorsal-root caliber and velocity scale to 0.87 of peripheral values for myelinated fibers and 0.70 for unmyelinated ones. These are modeling assumptions informed by [a published DRG model](https://doi.org/10.1088/1741-2552/ad7760) and [comparative morphometry in rodents](https://pubmed.ncbi.nlm.nih.gov/6699214/). Human C-fiber taper has substantial uncertainty.

For a parallel local bundle, `obliqueSection` evaluates z = depth + x tan(tilt) and adjusts distance with the appropriate propagation sign. `intersectPolyline` reports multiple crossings of a folded trajectory, coalesces exact shared vertices, and flags coplanar runs. These helpers are tested independently. Ordinary transverse station records are one crossing per parent except at designated terminal arbors. `internodeAt` produces a stable longitudinal Schwann/internode address on demand. `variant:'bifid'` separates median fascicle groups. `variant:'communication'` marks a subset of ring-finger routes with a hypothetical palmar communicating branch. Neither variant implies a prevalence.

## Response model

Each 6-second trial starts with a prescribed mechanical trajectory. The normal and shear force controls feed phasic, tonic, load, strain, thermal and slip envelopes on a 10 ms grid. A cell’s receptive position, tissue, target, preferred orientation, class, threshold and gain determine which envelopes it samples. Piecewise integrated intensity crosses a sequence of positive renewal thresholds, with sub-bin crossing times, class-dependent variability and a refractory floor. Repeat number changes renewal jitter only. Vibration recruitment is evaluated every stimulus cycle. Moving edges scan a 20 mm path over multiple subfields and use an independent finer integration grid. Anatomical variables remain fixed. Units outside the activated field can remain silent. Baseline thermal activity, muscle spindle tone and sympathetic bursts need no touch event.

The model is a phenomenological event generator for interactive use. A changing firing rate cannot be read as an intracellular voltage or an extracellular electrode potential. The active membrane solver is a separate experiment. Prescribed corrections are open loop. Skin biomechanics, ganglion filtering, history-dependent conduction slowing and feedback motor control remain approximations or unmodeled. The illustrative terminal-arbor scenario assumes initiation in one twig and complete collateral invasion in the others. It preserves parent event ancestry while delaying the daughter crossings. This is a strong hypothesis about branch transmission. Real branches may fail to conduct or contribute separate initiation sites.

The initiation train is regenerated from the same seed for every crossing of a given parent. Arrival time is initiation time plus path delay. Millimetres divided by metres per second give milliseconds directly. The model sums peripheral and central segments where their speed differs. A hypothetical Q10 of 1.30 scales velocity about 37 °C. The population model applies that adjustment to conduction only. Crossings after the right-hand end of a trial are censored. Therefore active counts can differ at two sections of otherwise identical membership. `counts` deduplicates parent and event identities across sister profiles. Axons here refer to the originating axonal arbor per parent. The profile count includes its intersected daughter branches.

### Checks against physiology

- [Kakuda](https://pubmed.ncbi.nlm.nih.gov/1336831/) reported 58.7 ± 7.4 m/s, range 36–73 m/s, for 122 hand mechanoreceptive afferents. The modeled four glabrous classes average 58.375 m/s. The reported range was used to constrain the generator.
- [McIsaac and Fuglevand](https://pmc.ncbi.nlm.nih.gov/articles/PMC5792194/) measured a mean 10.5 ± 1.9 Hz among low-threshold intrinsic motor units. In this realization active α-motor wrist profiles average 9.656 spikes/s during the 1.3–2.3 s hold. Difference −0.844 spikes/s. The muscles and task differ.
- [Westling and Johansson](https://pubmed.ncbi.nlm.nih.gov/3582527/) inform phasic onset and sustained hold behavior. In the pinned example, suppressing slip removes the FA-I burst at 2.50–2.82 s while sustained SA-I activity remains during the hold. [Sukumar et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9642991/) inform the speed and position controls. The procedural trials are simulations. Published single-unit replays are kept separate.

These comparisons are numerical consistency checks. They do not establish held-out predictive accuracy for a donor or a specific implant.

## Verification and performance

The extended test command passed 10 checks using Node 24.24.0 on the available Linux host. Exhaustive checks independently intersected segment endpoints at all 58 chart positions, checked profile clearance, and checked path-delay ordering for every parent. The frame test retained all 200 events at 5 ms spacing across 30, 60, 120 and 240 Hz delivery and four playback speeds, including dropped frames. A 600 mm path at 60 m/s gave 10 ms.

The separate synthetic capacity benchmark generated and packed 1,000,000 selectable profiles, then generated a six-second trial containing 2,227,925 crossings from 127,615 active parents. On one run, generation took 2.88 s, placement 3.41 s and trial generation plus counting 0.55 s. Peak resident memory for the full Node test process was about 458 MiB. This tests CPU data processing. It does not measure browser rendering, GPU memory or performance on an RTX 4070. The benchmark population has no anatomical interpretation.
