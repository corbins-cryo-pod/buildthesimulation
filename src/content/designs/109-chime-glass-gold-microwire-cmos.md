---
title: "CHIME glass-gold microwire CMOS interface, 2020"
order: 109
pubDate: 2026-10-07
updatedDate: 2026-11-30
device_id: "BTSD-ACAD-0069"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-11-30
description: "CHIME's glass-insulated gold wires and electroplated contacts coupled to MEA1k or camera-derived CMOS. Demonstrated bundles and connected pixels are separate from327,680 amplifier capacity; chronic validation remains open."
modality: "Intracortical"
website: "https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.00834/full"
axis: ["cortex"]
function: ["recording"]
form: ["microwire"]
tags: ["glass", "CMOS", "Stanford"]
draft: false
---

# CHIME: glass microwires and CMOS

The August 11, 2020 primary paper describes CMOS-Hosted in vivo Microelectrodes (CHIME). Its affiliations include the Francis Crick Institute, UCL, Stanford, Paradromics, ETH Zurich and MaxWell Biosystems. This UK-led collaboration is marked European-secondary in the US-first catalog.

The broader wire-to-chip approach overlaps with the [Stanford 2020 bundle interface](/devices/96-stanford-microwire-cmos-bundles-2020/), which the CHIME paper cites. This record identifies the distinct glass-gold, electrochemically functionalized CHIME assembly and its camera-derived readout variant, not a new name for every microwire-CMOS bundle. It is also not the later [Argo custom readout](/devices/94-argo-microwire-cmos-recording-system/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | CHIME (CMOS-Hosted in vivo Microelectrodes), glass-gold microwires on MEA1k or camera CMOS [1] |
| Manufacturer | Academic research device; Francis Crick Institute, UCL, Stanford, Paradromics, ETH Zurich, MaxWell Biosystems [1] |
| Interface class | Intracortical microwire bundle coupled to a CMOS readout |
| Origin | Primary paper, Frontiers in Neuroscience, August 11, 2020 [1, 2] |
| First demonstrated | August 11, 2020 [1] |
| First human implant | None |
| Species studied | Mouse, acute olfactory-bulb recording [1] |
| Regulatory status | Research device; no clearance |
| Function | Recording [1] |
| Target tissue | Brain, mouse olfactory bulb [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Glass-insulated gold wires pressed onto conductive CMOS pixels with electroplated gold bumps [1] |
| Array layout | Flexible wire trajectories; one wire may contact multiple pixels; exact site positions not recoverable from average spacing [1] |
| Electrode count | Bundles of 100-1,000 wires fabricated; 200-500 inserted in tests; MEA1k selects 1,024 of 26,400 pixels; Cheetah640CL has 640 × 512 pixels (327,680 amplifier inputs) [1] |
| Pitch | About 100 µm average spacing in insertion tests [1] |
| Electrode lengths | Released length: last 2 mm per Results, approximately 2-5 mm free per Methods; both retained [1] |
| Shank width and thickness | 22-25 µm outer diameter, 1-7 µm gold core in reported recordings [1] |
| Tip and exposed site geometry | 30-degree sharpening; gold/iridium-oxide electrodeposition; chip-side bumps about 10 µm [1] |
| Contact coating | Gold/iridium-oxide electrodeposition [1] |
| Insulation | Glass sheath [1] |
| Insertion method | Bundle insertion in a head-fixed setup with mechanical presses [1] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | Gold core, glass sheath, gold/iridium-oxide tip [1] |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR | Saline: 24.2 ± 7.7 µV RMS (MEA1k pixels), 58.2 ± 21.5 µV (camera pixels); after correlated-noise subtraction MEA1k residual 6.5 ± 2.6 µV; processing states, not averaged [1] |
| Recording modality | Extracellular acute recording [1] |
| Sampling rate | Camera full-frame 1.7 kHz up to 200 kHz for the smallest window; MEA1k rate not extracted [1] |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Mouse main olfactory bulb; glass-insulated wires convert a planar readout into depth recordings. [Source: Kollo et al. · Frontiers in Neuroscience (2020)](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.00834/full). |
| Insertion trauma and BBB disruption |  |
| Vascular disruption risk |  |
| Micromotion sensitivity |  |
| Gliosis and encapsulation |  |
| Neuron loss near sites |  |
| Foreign-body response mitigation |  |
| Typical failure modes |  |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Commodity CMOS (MEA1k, camera-derived) with reference-voltage electronics; camera lacks MEA offset compensation and filtering, so drifts saturate pixels [1] |
| Data path | Wired acquisition equipment; untethered electronics not demonstrated [1] |
| Telemetry bandwidth |  |
| Sampling rate | The separate camera readout runs at 1.7 kHz full frame to 200 kHz in its smallest window. Those are not MEA1k recording rates. [Source: Kollo et al. · Frontiers in Neuroscience (2020)](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.00834/full). |
| Power |  |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors | Wires pressed onto CMOS pixels with gold bumps [1] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield |  |
| Stability over time | 40 minutes in the acute mouse application, not days to months [1] |
| Longevity |  |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations | Figure 3 connects 200 electrodes; not a 327,680-electrode brain recording [1] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | None |
| Preclinical cohort | Acute mouse olfactory bulb [1] |
| Follow-up duration | About 40 minutes [1] |
| Indications |  |
| Trials and registries |  |
| Primary outcomes | Acute multichannel recordings through wire-to-CMOS connection [1] |
| Key limitations | Chronic histological and functional studies called for; dense bundles displace tissue; smaller wires buckle; vascular damage not proven zero for all bundles [1] |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Commodity CMOS readout scales channel count well beyond custom chips [1] |
| Limitations | Wire trajectories uncertain, spike sorting harder, camera saturation [1] |
| Scaling constraints | Million-channel scaling is prospective, not demonstrated [1] |

## Demonstrated assembly

| Component | Primary paper description |
| --- | --- |
| Recording wire | Gold core with glass sheath; 22-25 µm outer diameter and 1-7 µm core in the reported recordings |
| Fabricated bundles | 100-1,000 wires; Figure 2 shows a 1,000-wire fabrication example |
| Insertion tests | 200-500 wires, about 100 µm average spacing |
| Chip-side contact | Electroplated gold bumps, about 10 µm, pressed onto conductive CMOS pixels |
| Tissue-side preparation | 30-degree sharpening; gold/iridium-oxide electrodeposition |
| Released wire length | Results describes the last 2 mm; Methods describes approximately 2-5 mm free. Configurations are not collapsed into one value |
| MEA1k readout | 1,024 selected channels from 26,400 pixels |
| Cheetah640CL readout | 640 × 512 pixel grid, 327,680 amplifier inputs; full-frame rate 1.7 kHz versus up to 200 kHz for the smallest window |

One wire may contact multiple pixels. Pixel capacity is not the count of implanted wires, independent signals or neurons. Figure 3's 200-electrode connection example is not a 327,680-electrode brain recording. Mechanical presses, reference-voltage electronics and acquisition equipment remain part of the head-fixed setup.

## Noise and saturation

Saline characterization reports 24.2 ± 7.7 µV RMS for connected MEA1k pixels and 58.2 ± 21.5 µV for camera pixels. After correlated-noise subtraction, MEA1k residual noise is 6.5 ± 2.6 µV. These are distinct processing states, not conflicting measurements to average together.

The camera-derived readout lacks the MEA's offset compensation and filtering, so large drifts more often saturate pixels. Camera frame rate depends on the selected window; its maximum is not available over the entire array at once.

## Biological and scaling limits

The [acute mouse olfactory-bulb application](/applications/110-chime-acute-mouse-olfactory-bulb-2020/) documents the animal evidence. Stability over 40 minutes is not days-to-months chronic validation. The paper explicitly calls for chronic histological and functional studies.

Dense bundles increase tissue displacement. Smaller wires increase buckling risk, and flexible wire trajectories make exact site positions and spike sorting harder. The paper's minimal vascular-damage discussion cites related studies; it does not prove zero damage for all CHIME bundles or sizes.

## Model boundary

No full model is supplied: average spacing does not recover the actual packing, tip coordinates, gold-bump deformation, chip assignments or press envelope. Prospective million-channel scaling and untethered electronics are not demonstrated hardware features here.

## References

1. [Published 2020 paper, Methods and Figures 1-6](https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.00834/full).
2. [Primary paper archive](https://pmc.ncbi.nlm.nih.gov/articles/PMC7432274/).
