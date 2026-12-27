---
title: "TINY tissue-coupled nerve stimulator"
order: 259
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0259"
developer: "University of Florida and Harvard University"
developerKind: "Lab"
interface_class: "pni"
status: "preclinical"
last_updated: 2026-12-27
description: "Two receiver pads at opposite ends of a flexible strip harvest voltage through tissue. A custom chip drives smaller pads at the nerve."
modality: "Peripheral nerve"
website: "https://doi.org/10.1002/advs.76915"
axis: ["peripheral-nerve"]
function: ["stimulation"]
form: ["film"]
origin: "US"
tags: ["TINY · tissue-coupled injectable stimulator", "Peripheral nerve"]
draft: false
---

# TINY tissue-coupled nerve stimulator

Two receiver pads at opposite ends of a flexible strip harvest voltage through tissue. A custom chip drives smaller pads at the nerve.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | TINY tissue-coupled nerve stimulator |
| Developer | University of Florida and Harvard University |
| Target tissue | Adjacent to a peripheral nerve, demonstrated at the rat sciatic nerve. |
| Function | Battery-free peripheral nerve stimulation. |
| Evidence date | 2026-08-05 · journal publication, preprint Nov 2025 |
| Development stage | Bench characterization in tissue phantoms and short-term functional tests in rats. The initial report appeared in November 2025. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | An elongated flexible circuit separates the power pickups from the stimulating contacts. Spacing the pickups farther apart increases the available differential voltage. |
| Physical contacts or emitters | Two power pickups plus separate stimulation pads. |
| Contact pitch | 1.4 mm between stimulation sites. |
| Dimensions | 20 × 1 mm circuit on a 0.1 mm substrate. Volume 2.3 mm³ and mass 8 mg. Receiver pads 900 × 900 µm and stimulation pads 600 × 600 µm. |
| Materials | PEDOT-coated electrodes on a flexible circuit. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Undisclosed |
| Power | Differential tissue coupling from a wearable transmitter. The group used 25 MHz for characterization. |
| Data link | Undisclosed |

## Interpretation

The power receiver samples a voltage gradient in tissue. Its useful length can grow without increasing the width required for injection.

## Sources

- [Advanced Science](https://doi.org/10.1002/advs.76915)
- [Earlier preprint](https://doi.org/10.1101/2025.11.09.687502)
- [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC13440191/)

## Related interfaces

- [SEED injectable nerve stimulator](/devices/254-seed-inductive-stimulator/)
