---
title: "UCL wireless selective vagus stimulator"
order: 252
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0252"
developer: "University College London, Rutkovskis et al."
developerKind: "Lab"
interface_class: "pni"
status: "preclinical"
last_updated: 2026-12-27
description: "A battery-free pulse generator switches between 14 longitudinal electrode pairs around the vagus and one pair that spans the nerve circumference."
modality: "Peripheral nerve"
website: "https://www.biorxiv.org/content/10.64898/2026.04.10.717669v1"
axis: ["peripheral-nerve"]
function: ["stimulation"]
form: ["cuff", "array"]
origin: "UK"
tags: ["Battery-free selective vagus stimulator", "Peripheral nerve"]
draft: false
---

# UCL wireless selective vagus stimulator

A battery-free pulse generator switches between 14 longitudinal electrode pairs around the vagus and one pair that spans the nerve circumference.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | UCL wireless selective vagus stimulator |
| Developer | University College London, Rutkovskis et al. |
| Target tissue | Mid-cervical vagus nerve. The cuff wraps the outside of the nerve. |
| Function | Spatially selective stimulation to compare cardiac and laryngeal responses. |
| Evidence date | 2026-04 · preprint, journal Oct 8 |
| Development stage | Acute implantation in four pigs. The human pilot used a modified system with the pulse generator outside the body. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Each selective pair runs along one sector of the nerve. Two circumferential contacts provide a whole-nerve comparison. |
| Physical contacts or emitters | 30 contacts, comprising 28 selective pads and two circumferential contacts. |
| Contact pitch | Undisclosed |
| Dimensions | Selective contacts 3.00 × 0.35 mm each. Circumferential contacts 9.18 × 0.5 mm each. Circuit board diameter 33.73 ± 0.15 mm. |
| Materials | Platinum-coated stainless steel foil embedded in silicone. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 15 selectable bipolar channels. The circuit routes a shared stimulation waveform to the selected pair. |
| Power | 13.56 MHz near-field power harvesting supplies a 20 V stimulation rail. |
| Data link | The same NFC link carries programming commands from the external controller. |

## Interpretation

Selection occurs at the output switches. The test sequence drove one pair at a time, so the selectable pairs cannot be counted as simultaneous current sources.

## Sources

- [First preprint](https://www.biorxiv.org/content/10.64898/2026.04.10.717669v1)
- [Journal of Neural Engineering](https://doi.org/10.1088/1741-2552/aea710)
- [Full preprint, experimental setup](https://pmc.ncbi.nlm.nih.gov/articles/PMC13596147/)

## Related interfaces

- [LivaNova aura6000](/devices/260-livanova-aura6000/)
- [Cambridge pudendal nerve cuff](/devices/253-cambridge-pudendal-nerve-cuff/)
