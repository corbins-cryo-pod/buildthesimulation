---
title: "flex-ISMS depth-selective spinal array"
order: 264
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0264"
developer: "University of Alberta and Chalmers University of Technology"
developerKind: "Lab"
interface_class: "scs"
status: "preclinical"
last_updated: 2026-12-27
description: "Fourteen penetrating arms each carry three stimulation sites. Switching sites on an arm changes the stimulation depth by 500 µm without moving the implant."
modality: "Other"
website: "https://doi.org/10.64898/2026.02.23.707511"
axis: ["spinal-cord"]
function: ["stimulation"]
form: ["array", "film", "probe"]
origin: "Canada"
tags: ["flex-ISMS · depth-selective spinal array", "Spinal"]
draft: false
---

# flex-ISMS depth-selective spinal array

Fourteen penetrating arms each carry three stimulation sites. Switching sites on an arm changes the stimulation depth by 500 µm without moving the implant.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | flex-ISMS depth-selective spinal array |
| Developer | University of Alberta and Chalmers University of Technology |
| Target tissue | Motor circuits in the lumbar enlargement of the spinal cord, with penetrating arms on both sides. |
| Function | Intraspinal microstimulation at different depths to recruit hindlimb movements. |
| Evidence date | 2026-02-24 · bioRxiv preprint |
| Development stage | Acute terminal experiments in pigs, reported in a preprint. The team measured depth-dependent motor responses. Chronic stability remains untested. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Seven arms per side connect through serpentine sections for strain relief. The authors also fabricated a smaller array with three arms per side. |
| Physical contacts or emitters | 42 stimulation sites on the full array, three per arm. |
| Contact pitch | 500 µm center-to-center along each arm and 6 mm between consecutive arms on each side. |
| Dimensions | Each arm is 40 µm wide and 8 µm thick. The three site centers span 1 mm in depth. |
| Materials | Polyimide arms with sputtered iridium oxide (SIROF) sites. PEDOT:PSS-coated sites measured about 10 kΩ at 1 kHz. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Undisclosed |
| Power | External stimulation equipment in the acute experiment. |
| Data link | Wired polyimide extension to a printed circuit board. |

## Interpretation

The design text gives a 75 × 15 µm site, consistent with the stated area of 1,125 µm². The Figure 1 caption gives 70 × 15 µm. The discrepancy matters when calculating charge density.

## Sources

- [Preprint](https://doi.org/10.64898/2026.02.23.707511)
- [Array geometry, Fig. 1](https://www.biorxiv.org/content/10.64898/2026.02.23.707511v1.full.pdf#page=4)

## Related interfaces

- [Alberta wireless microwire ISMS](/devices/265-alberta-wireless-microwire-isms/)
- [Modular Bionic Interface with HD64](/devices/262-modular-bionic-interface-hd64/)
