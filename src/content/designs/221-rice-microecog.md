---
title: "Rice 5,376-channel μECoG array"
order: 221
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0221"
developer: "Rice University and SpikeGadgets"
developerKind: "Lab"
interface_class: "ecog"
status: "preclinical"
last_updated: 2026-12-27
description: "A flexible sheet routes every cortical contact to a dedicated recording channel. The same chip also provides programmable stimulation."
modality: "Cortical surface"
website: "https://www.nature.com/articles/s44385-026-00103-8"
axis: ["cortex"]
function: ["recording", "stimulation", "bidirectional"]
form: ["array", "film", "microelectrode"]
origin: "US"
tags: ["5,376-channel μECoG platform", "Brain", "microECoG", "µECoG"]
draft: false
---

# Rice 5,376-channel μECoG array

A flexible sheet routes every cortical contact to a dedicated recording channel. The same chip also provides programmable stimulation.

[Rice University, Xie lab](/companies/47-rice-xie-lab/) · [Rice University, Luan lab](/companies/40-rice-ultraflexible-neural-interface-labs/)

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Rice 5,376-channel μECoG array |
| Developer | Rice University and SpikeGadgets |
| Target tissue | Cortical surface over somatosensory areas in the rat recordings. |
| Function | Record cortical field potentials and deliver biphasic electrical stimuli. |
| Evidence date | 2026-03-17 · preprint, 2026-08-03 · journal |
| Development stage | Rat somatosensory mapping in vivo. The team also fabricated a larger array for human anatomy. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Four gold routing layers carry 1,344 connections each. Gold bumps join the array to an 84 × 64 pixel readout chip. |
| Physical contacts or emitters | 5,376 sites in each layout. Contact diameters are 25 µm on the rat array and 60 µm on the larger array. |
| Contact pitch | 120 µm on the rat array and 360 µm on the human-scale array. The chip itself has a 180 µm pixel pitch. |
| Dimensions | Rat array 7.6 × 10 mm. Human-scale array 22.9 × 30.5 mm. Both films are approximately 13 µm thick. |
| Materials | Iridium oxide contacts, gold traces and polyimide insulation. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 5,376 simultaneous recording channels at 20 kS/s each. The chip has 224 programmable stimulation channels served by 32 independent stimulation units. |
| Power | The headstage draws power through its micro-HDMI cable. Reported ASIC consumption averages 42 µW per channel. |
| Data link | Wired FPGA headstage with about 1.3 Gb/s aggregate throughput. |

## Interpretation

Tripling the pitch along both axes gives the larger array about nine times the coverage at the same channel count. The reported sensory maps came from the smaller array.

### Two contact fields

| Layout | Contacts | Diameter | Pitch | Field |
| --- | --- | --- | --- | --- |
| Rat | 5,376 | 25 µm | 120 µm | 7.6 × 10 mm |
| Human scale | 5,376 | 60 µm | 360 µm | 22.9 × 30.5 mm |

## Sources

- [Peer-reviewed paper](https://www.nature.com/articles/s44385-026-00103-8)
- [Preprint](https://pmc.ncbi.nlm.nih.gov/articles/PMC13015372/)
- [Indexed preprint](https://pubmed.ncbi.nlm.nih.gov/41889927/)
- [ASIC schematic and methods](https://www.biorxiv.org/content/10.64898/2026.03.13.709972v1.full.pdf#page=10)

## Related interfaces

- [PtNRGrid platinum-nanorod surface arrays](/devices/74-ptnrgrid-platinum-nanorod-surface-arrays/)
- [FUTRUE 512-electrode μECoG array](/devices/222-futrue-microecog/)
- [Neurosoft SOFT ECoG epilepsy grid](/devices/249-neurosoft-soft-ecog/)
