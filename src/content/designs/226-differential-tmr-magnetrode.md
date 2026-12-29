---
title: "Differential TMR magnetrode"
order: 226
pubDate: 2026-12-27
updatedDate: 2026-12-29
device_id: "BTSD-ATLAS-0226"
developer: "Aerospace Information Research Institute, Chinese Academy of Sciences"
developerKind: "Lab"
interface_class: "sensing"
status: "preclinical"
last_updated: 2026-12-29
description: "A pair of magnetic sensors measures changes in the local field during neuronal firing. Subtracting a reference suppresses background magnetic noise."
modality: "Other"
website: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13545272/"
axis: ["deep-brain"]
function: ["recording"]
form: ["probe"]
origin: "China"
tags: ["Differential TMR magnetrode", "Brain"]
draft: false
---

# Differential TMR magnetrode

A pair of magnetic sensors measures changes in the local field during neuronal firing. Subtracting a reference suppresses background magnetic noise.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Differential TMR magnetrode |
| Developer | Aerospace Information Research Institute, Chinese Academy of Sciences |
| Target tissue | CA1 region of the rat hippocampus. |
| Function | Detect local magnetic fields accompanying neural currents. |
| Evidence date | 2026-09-04 · publication |
| Development stage | The team recorded magnetic waveforms associated with action potentials in rat CA1. Attribution to individual cells remains uncertain. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | A tunnel magnetoresistance sensor near the probe tip and a second sensor farther up the shank form a differential pair. |
| Physical contacts or emitters | Two sensor units, each with 12 magnetic tunnel junctions in series. The junctions are insulated from tissue. |
| Contact pitch | 5 mm between sensing and reference units in the long-baseline configuration. |
| Dimensions | The silicon needle measures 5 mm × 350 µm × 200 µm. Each junction measures 15 × 45 µm. |
| Materials | Silicon substrate with a silicon dioxide and silicon nitride protective barrier. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | One differential measurement from the two sensor units. |
| Power | Undisclosed |
| Data link | Undisclosed |

## Interpretation

The authors measured a detection limit of 68 pT/√Hz at 1 kHz in differential mode, compared with 107 pT/√Hz for a single-ended measurement.

## Sources

- [Full paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC13545272/)
- [Journal](https://www.nature.com/articles/s41378-026-01421-y)

## Related interfaces

- [CMU Multimodal Neurochemical Probe](/devices/77-flexible-neurochemical-recording-probe/)
