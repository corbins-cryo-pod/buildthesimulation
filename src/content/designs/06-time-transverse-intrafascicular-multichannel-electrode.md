---
title: "TIME (Transverse Intrafascicular Multichannel Electrode)"
order: 6
pubDate: 2026-02-03
updatedDate: 2026-12-27
device_id: "BTSD-0006"
interface_class: "pni"
status: "human"
last_updated: 2026-12-27
description: "Transverse intrafascicular nerve electrodes. TIME-4H has 14 active sites. A preclinical graphene design has 16 active sites and denser spacing."
website: "https://pubmed.ncbi.nlm.nih.gov/20627510/"
modality: "Peripheral nerve"
successRank: 10
axis: ["peripheral-nerve"]
function: ["recording", "stimulation", "bidirectional"]
form: ["intrafascicular", "film"]
tags: ["prosthetics", "sensory feedback", "reduced graphene oxide", "rGO", "TIME-4H"]
draft: false
---

# TIME - Transverse Intrafascicular Multichannel Electrode

The dimensions below describe TIME-4H from the human nerve interface program. A separate research design uses reduced graphene oxide (rGO) and a tighter pitch. Its recording and stimulation results come from animal experiments.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | TIME; geometry below is TIME-4H in the 2021 STIMEP study |
| Manufacturer | TIME developed by Laboratory for Biomedical Microtechnology, IMTEK, University of Freiburg; 2021 Methods |
| Interface class | Transverse intrafascicular peripheral nerve electrode |
| Origin | Boretius et al. 2010 primary design report |
| First demonstrated | 2010 primary report, not a claim of earliest prototype date |
| First human implant |  |
| Species studied | Rats in Boretius 2010 and STIMEP 2021; human amputee in Raspopovic 2014 |
| Regulatory status | Research device; 2021 design for human trials is not commercial approval |
| Function | Selective stimulation and peripheral ENG recording through TIME-4H contacts (separate study cohorts). |
| Target tissue | Peripheral nerve fascicles; sciatic nerve in reviewed rat experiments |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Penetrating transverse intrafascicular thin film |
| Array layout | TIME-4H folded U-to-L thin film: seven stimulation sites and one ground on each side, 2021 Methods |
| Electrode count | 14 independent stimulation sites and two ground sites, TIME-4H 2021 |
| Pitch | 0.75 mm within a side, opposite side offset 0.375 mm, TIME-4H 2021 |
| Electrode lengths |  |
| Shank width and thickness | About 11 µm per film (Krähenbühl 2017, §2.2). The model assumes 350 µm width. The earlier 160 µm window was a crop. |
| Tip and exposed site geometry | 80 µm diameter active openings; each ground comprises 109 connected 80 µm contacts, TIME-4H 2021 |
| Contact coating | Highly porous sputtered iridium oxide on active sites, TIME-4H 2021 |
| Insulation | Polyimide thin-film substrate and insulation; PEI insulated cable, silicone protection, 2021 Methods |
| Insertion method | Attached needle and suture sling thread electrode transversely through nerve, TIME-4H 2021 |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | The active aperture is 80 µm in diameter, giving \*≈0.00503 mm²\* projected area per site (πr² approximation). This does not give the SIROF electrochemical surface area. The reported aggregate for each ground is about 0.55 mm². |
| Electrode material | Platinum tracks, silicon carbide adhesion promoter, SIROF active contacts, TIME-4H 2021 |
| Impedance (with measurement frequency) | [Čvančara 2023, Supplementary Table 1](https://doi.org/10.1038/s41528-023-00284-x) reports 5.7 kΩ at −9.8° for a TIME-4H stimulation site and 0.5 kΩ at −1.1° for a ground in PBS at 1 kHz. One separate ground contact measured by 1 kHz EIS was 508 Ω before implant and 355 Ω after explant (Čvančara 2023, Fig. 3b). Do not assign that value to the stimulation sites. |
| Noise floor or SNR |  |
| Recording modality | Human tibial-nerve ENG in the 2026 transfemoral study; this differs from the 2021 external muscle CMAP assay. |
| Sampling rate | 2026 human ENG: 30 ksample/s per site on an external Grapevine system; four TIME-4Hs provide 56 signal sites per participant. The 20 kHz in the 2021 study refers to external EMG. |
| Stimulation capability | Selective stimulation demonstrated in rat sciatic nerve, 2010 and 2021 |
| Charge injection limit |  |
| Reference and ground | Two ground sites, each formed from 109 interconnected openings, TIME-4H 2021 |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Peripheral nerve fascicles |
| Insertion trauma and BBB disruption | BBB: not applicable to peripheral nerve; quantitative nerve insertion injury not reported in these acute studies |
| Vascular disruption risk |  |
| Micromotion sensitivity |  |
| Gliosis and encapsulation |  |
| Neuron loss near sites |  |
| Foreign-body response mitigation |  |
| Typical failure modes | Chronic failure rates not reported; 2010 report explicitly leaves chronic material-tissue behavior to future work |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Passive thin-film electrode connected to external stimulator, 2021 Methods |
| Data path | Wired, 10 cm cable with 16 helically wound MP35N wires, TIME-4H 2021 |
| Telemetry bandwidth | Not applicable to the passive wired electrode |
| Sampling rate | 2026 human ENG: 30 ksample/s per site on an external Grapevine system; four TIME-4Hs provide 56 signal sites per participant. The 20 kHz in the 2021 study refers to external EMG. |
| Power | External STIMEP stimulator in 2021 experiment |
| Thermal management | Not applicable to passive onboard electronics; tissue heating characterization not reported |
| Packaging and hermeticity | Thin film, ceramic interconnection, silicone-protected lead; no hermetic package qualification in reviewed Methods |
| MRI compatibility |  |
| Surgical complexity | Exposed nerve, microscope-assisted transverse insertion, 2021 rat Methods |
| Output connectors | 16-channel Omnetics NCP-16-DD nano neuroconnector, TIME-4H 2021 |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | At study end 50%, 54% and 82% of contacts met the authors’ in-vivo impedance criterion in the three arm participants; sensation yield differs. |
| Stability over time | Chronic stability not reported in reviewed acute studies |
| Longevity | Up to six months’ human arm stimulation follow-up in Čvančara et al.; not a maximum service life or a chronic ENG guarantee. |
| Revision and explant experience | Electrode cables were cut for removal. One ground contact remained connected for post-explant EIS; this is not a stimulation-site impedance distribution. |
| Adverse events |  |
| Notable demonstrations | Graded fascicle recruitment in 2010; prosthetic force, shape and stiffness perception in one amputee, Raspopovic 2014; multi-TIME recruitment in 2021 |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | One amputee participant in Raspopovic 2014; not a combined cohort count |
| Preclinical cohort | Two female Sprague-Dawley rats in STIMEP 2021; separate original 2010 rat study |
| Follow-up duration | Up to 6 months in 3 upper-limb amputees (12 TIME implants). |
| Indications | Peripheral nerve functional restoration and human prosthetic sensory feedback research |
| Trials and registries |  |
| Primary outcomes | Stimulation selectivity and muscle recruitment curves |
| Key limitations | Human studies used several TIME configurations. The graphene prototype has separate preclinical evidence and no demonstrated human performance here. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Thin-film transverse geometry accesses different fascicles; graded recruitment in acute studies |
| Limitations | Penetrating nerve insertion and wired lead; chronic durability not established by the reviewed acute studies |
| Scaling constraints | Per-contact wiring and nerve cross-section constrain placement; quantitative ceiling not reported |

## Graphene TIME in peripheral nerves

ICN2, Universitat Autònoma de Barcelona, Neurinnov and collaborators reported this variant in a [January 2026 preprint](https://doi.org/10.64898/2026.01.23.701276) and a [December paper in Small](https://doi.org/10.1002/smll.76798). Figure 1 of the preprint gives the following dimensions.

| Feature | TIME-4H (2021) | Graphene TIME (2026) |
| --- | --- | --- |
| Active sites | 7 per side, 14 total | 8 per arm, 16 total. Independent channel count undisclosed |
| Return or reference | Two grounds | One 400 × 60 µm reference on each arm |
| Site diameter | 80 µm | 80 µm |
| Pitch on one side | 750 µm | 160 µm |
| Site material | Sputtered iridium oxide | Reduced graphene oxide |
| Film | Polyimide | 280 µm wide, 10 µm thick, with alumina between two polyimide layers |

The L-shaped leads use arrow-shaped anchors to resist movement within the nerve. The researchers tested fixation in rat sciatic nerves. Bench measurements on 72 sites gave a mean impedance of 7.71 ± 0.98 kΩ at 1 kHz. The [animal study](https://pubmed.ncbi.nlm.nih.gov/43146785/) reports compound nerve action potentials at one month and selective stimulation through four months.

## References

- Boretius et al. 2010. [A transverse intrafascicular multichannel electrode (TIME) to interface with the peripheral nerve](https://pubmed.ncbi.nlm.nih.gov/20627510/).
- [New Stimulation Device to Drive Multiple Transverse Intrafascicular Electrodes and Achieve Highly Selective and Rich Neural Responses](https://pmc.ncbi.nlm.nih.gov/articles/PMC8587292/). Sensors, 2021, sections 2.2.1 and 2.2.2.

- Raspopovic et al. 2014. [Restoring natural sensory feedback in real-time bidirectional hand prostheses](https://pubmed.ncbi.nlm.nih.gov/24500407/). Human functional demonstration; abstract does not establish a generic chronic lifetime.
- [Human TIME-4H ENG study (2026), Methods: recording setup](https://www.nature.com/articles/s41467-026-69297-0).
- [Čvančara et al. (2023), six-month electrical and materials assessment of TIME in human arms](https://www.nature.com/articles/s41528-023-00284-x).
