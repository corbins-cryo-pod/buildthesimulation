---
title: "Sewn Polymer Electrode Array"
order: 66
pubDate: 2026-10-07
updatedDate: 2026-11-30
device_id: "BTSD-ACAD-0045"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-11-30
description: "A 2019 preprint system with 64 individually inserted polyimide-platinum threads, 16 µm shanks and one site per thread. Rat recordings exposed implant durability and tissue-response limits."
modality: "Intracortical"
successRank: 66
website: "https://www.biorxiv.org/content/10.1101/578542v1.full"
axis: ["cortex"]
function: ["recording"]
form: ["fiber"]
origin: "US"
tags: ["UCSF", "Berkeley"]
draft: false
---

# Sewing-machine polymer electrode threads

A thin-film electrode system paired with a robotic inserter. A stiff needle engages a loop on a flexible thread, inserts it at an individually chosen location, then withdraws. The thread stays in the tissue. The 2019 bioRxiv preprint describes the electrode array, insertion needle and robot as separate parts of the system.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | "Sewing machine" polymer electrode threads with robotic inserter (preprint) [1] |
| Manufacturer | Academic research device; UCSF Physiology, Berkeley/UCSF Bioengineering, Berkeley ECE, Chan Zuckerberg Biohub; not the Neuralink N1 [1] |
| Interface class | Intracortical flexible thread electrodes inserted individually by a robot |
| Origin | Hanson, Diaz-Botia, Kharazia, Maharbiz, Sabes [1] |
| First demonstrated | bioRxiv 578542, posted March 14, 2019, not peer reviewed [1] |
| First human implant | None |
| Species studied | Rat [1] |
| Regulatory status | Research device; no clearance |
| Function | Recording or stimulating, one site per thread [1] |
| Target tissue | Rat brain [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Flexible thread with a loop engaged by a stiff needle; some threads have barbs [1] |
| Array layout | 64 individual threads fabricated; individually chosen insertion locations [1] |
| Electrode count | 64 threads with one site each (fabricated; not all implanted in every animal) [1] |
| Pitch | No fixed inter-thread pitch after placement. Independent threads are positioned individually; pitch on the release substrate is not anatomical pitch. [Source: Hanson et al. · sewn threads (2019 preprint)](https://doi.org/10.1101/578542). |
| Electrode lengths | Thread length 27.25 mm in Figure 2; bondpad region 4.2 × 7.7 mm [1] |
| Shank width and thickness | Shank width 16 µm; conductor trace width 4 µm; thickness not stated [1] |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation | Polyimide substrate [1] |
| Insertion method | Insertion needle 25 µm engages the thread loop, inserts and withdraws; under nine seconds per thread [1] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | Platinum conductor on polyimide [1] |
| Impedance (with measurement frequency) | About 100 kΩ after platinum-black plating before implantation. Fig. 9 describes one rat with 24 implanted sites; test frequency for that figure is not verified, so no 1 kHz plot point is assigned. [Source: Hanson et al. · sewn threads (2019 preprint)](https://doi.org/10.1101/578542). |
| Noise floor or SNR |  |
| Recording modality | Extracellular spikes on 28 of 71 implanted threads across four rats, about 39% overall. This proportion is not the yield of all 64 fabricated sites on each device. [Original preprint, Fig. 9](https://doi.org/10.1101/578542). |
| Sampling rate |  |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Penetrating rat brain contacts; the implant trajectory, not a lithographic grid, sets the sampled location. [Source: Hanson et al. · sewn threads (2019 preprint)](https://doi.org/10.1101/578542). |
| Insertion trauma and BBB disruption |  |
| Vascular disruption risk |  |
| Micromotion sensitivity |  |
| Gliosis and encapsulation | Increased GFAP around insertion sites [1] |
| Neuron loss near sites | Histology showed neuronal loss in lesion cores [1] |
| Foreign-body response mitigation |  |
| Typical failure modes | Blood obscuring targets, needle-cannula clogging, microdurotomy depth and implant durability [1] |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics |  |
| Data path |  |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power |  |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors |  |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | Single units on 39% of implanted electrodes overall [1] |
| Stability over time |  |
| Longevity | One rat with 24 electrodes recorded over two months; three recording animals lost implants prematurely [1] |
| Revision and explant experience |  |
| Adverse events | Premature implant loss in three animals [1] |
| Notable demonstrations |  |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | None |
| Preclinical cohort | Four recording rats [1] |
| Follow-up duration | Two months in one rat [1] |
| Indications |  |
| Trials and registries |  |
| Primary outcomes | Minimally invasive single-unit recording [1] |
| Key limitations | Preprint not peer reviewed; longevity and stability not shown to match other flexible probes [1] |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths |  |
| Limitations | Surgical reliability, durability and tissue damage [1] |
| Scaling constraints |  |

## Hardware

| Field | Preprint detail |
| --- | --- |
| Fabricated array | 64 individual threads |
| Sites per thread | One recording or stimulating site |
| Thread substrate / conductor | Polyimide / platinum |
| Shank width | 16 µm |
| Conductor trace width | 4 µm |
| Thread length | 27.25 mm in Figure 2 |
| Bondpad region | 4.2 × 7.7 mm in Figure 2 |
| Insertion needle | 25 µm, discussed in comparison with injectable mesh |
| Reported insertion cycle | Less than nine seconds per thread |

Some threads include barbs. The loop, taper, barbs, site and long lead mean this is not adequately represented by a straight rectangular ribbon. No full 3D model is added here.

## What was demonstrated

The team recorded extracellular activity in four rats during development. One rat had 24 implanted electrodes recorded over two months. Single-unit activity was reported on 39% of implanted electrodes overall: 3 of 22, 2 of 13, 7 of 12 and 16 of 24 across the four animals.

The 64-thread fabricated design is not a claim that all 64 sites were implanted or recorded in every animal.

## What did not work cleanly

Three recording animals lost their implants prematurely. The authors describe surgical reliability limits including blood obscuring targets, needle-cannula clogging, microdurotomy depth and implant durability. Histology showed neuronal loss in lesion cores and increased GFAP around insertion sites. The paper reports damage as well as recordings; the device is not catalogued as damage-free.

The preprint states that its probes had not shown the longevity and stability reported for some other flexible probes. That is a limit of this report, not proof that the project was abandoned. No later clinical outcome is asserted here.

## Provenance

The preprint lists UCSF Physiology, the joint Berkeley/UCSF Bioengineering graduate group, Berkeley Electrical and Computer Engineering and the Chan Zuckerberg Biohub among its affiliations. It was posted March 14, 2019 and is explicitly marked not certified by peer review. This entry is not the Neuralink N1 device or a claim about its origins.

## References

1. Hanson TL, Diaz-Botia CA, Kharazia V, Maharbiz MM, Sabes PN. *The "sewing machine" for minimally invasive neural recording.* bioRxiv 578542 (2019). DOI: 10.1101/578542. [Full primary preprint, methods and results](https://www.biorxiv.org/content/10.1101/578542v1.full).
