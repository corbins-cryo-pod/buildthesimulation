---
title: "Meijo microLED–ECoG sheet"
order: 229
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0229"
developer: "Meijo University and Dokkyo Medical University, Matsui et al."
developerKind: "Lab"
interface_class: "ecog"
status: "preclinical"
last_updated: 2026-12-27
description: "One flexible epidural sheet illuminates the mouse cortex and records electrical responses along its upper and lateral surfaces."
modality: "Cortical surface"
website: "https://doi.org/10.35848/1882-0786/ae5ebe"
axis: ["cortex"]
function: ["recording", "stimulation", "bidirectional"]
form: ["array", "film"]
origin: "Japan"
tags: ["Flexible MicroLED–ECoG sheet", "Brain"]
draft: false
---

# Meijo microLED–ECoG sheet

One flexible epidural sheet illuminates the mouse cortex and records electrical responses along its upper and lateral surfaces.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Meijo microLED–ECoG sheet |
| Developer | Meijo University and Dokkyo Medical University, Matsui et al. |
| Target tissue | Epidural space extending from the parietal surface around the lateral cortex. |
| Function | Stimulate light-sensitive neural tissue and record surface electrical activity. |
| Evidence date | 2026-04-28 · publication |
| Development stage | Optogenetic stimulation and recordings across multiple sensory areas in mice. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Light sources and electrical recording electrodes share a flexible carrier. |
| Physical contacts or emitters | 32 ECoG electrodes and 16 microLEDs. |
| Contact pitch | Undisclosed |
| Dimensions | Parylene sheet approximately 25 µm thick. |
| Materials | Indium gallium nitride microLEDs on Parylene C with indium bonds. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 32 electrical recording channels. Independent optical driver count undisclosed. |
| Power | Undisclosed |
| Data link | Undisclosed |

## Interpretation

The emitters face the cortex to deliver the stimulus. The electrical electrodes collect the resulting response.

## Sources

- [Applied Physics Express](https://doi.org/10.35848/1882-0786/ae5ebe)
- [Meijo release](https://www.eurekalert.org/news-releases/1127762)

## Related interfaces

- [PtNRGrid Recording and Display System](/devices/76-ieeg-microdisplay-ptnr-led-array/)
- [Neuropixels Opto photonic prototype](/devices/107-neuropixels-opto-photonic-prototype/)
