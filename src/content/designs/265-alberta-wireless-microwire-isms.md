---
title: "Alberta wireless microwire ISMS"
order: 265
pubDate: 2026-12-27
updatedDate: 2026-12-29
device_id: "BTSD-ATLAS-0265"
developer: "University of Alberta, Mirkiani et al."
developerKind: "Lab"
interface_class: "scs"
status: "preclinical"
last_updated: 2026-12-29
description: "A wireless stimulator drives penetrating microwires along the lumbar enlargement. Coiled leads absorb changes in the distance between the implant and the cord."
modality: "Other"
website: "https://www.nature.com/articles/s41598-026-42212-9"
axis: ["spinal-cord"]
function: ["stimulation"]
form: ["microwire", "array"]
origin: "Canada"
tags: ["Fully implanted microwire ISMS system", "Spinal"]
draft: false
---

# Alberta wireless microwire ISMS

A wireless stimulator drives penetrating microwires along the lumbar enlargement. Coiled leads absorb changes in the distance between the implant and the cord.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Alberta wireless microwire ISMS |
| Developer | University of Alberta, Mirkiani et al. |
| Target tissue | Spinal gray matter along the lumbar enlargement, targeting circuits that recruit hindlimb muscles. |
| Function | Intraspinal electrical stimulation to evoke joint movements and coordinated hindlimb responses. |
| Evidence date | 2026-03-24 · journal article, earlier abstract Nov 2023 |
| Development stage | Four pigs carried implants for 8–14 days. The study assessed short-term stability and measured motor responses. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Each wire has one exposed terminal. Extension cables connect the wires to a subcutaneous stimulator in the caudal thoracic region. |
| Physical contacts or emitters | 14 active tips, seven on each side of the cord. |
| Contact pitch | 6 mm between consecutive wires on each side. |
| Dimensions | 50 µm wire diameter, 4 µm insulation thickness and approximately 500 µm of exposed tip. The target region spanned about 5 cm in pigs. Wire lengths decrease from 5.0 to 3.8 mm in 0.2 mm steps from rostral to caudal. |
| Materials | Platinum–iridium (80:20) microwires insulated with polyimide. Mean impedance at 1 kHz was 20.5 ± 2.0 kΩ in pig spinal cord and 3.2 ± 2.1 kΩ after cleaning in vitro. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Undisclosed |
| Power | An external coil provides energy to the implant. |
| Data link | A 4.8 MHz magnetic link carries power and stimulation commands. Reverse telemetry reports implant status. |

## Interpretation

Each wire has a single fixed stimulation depth. In the related flex-ISMS design, one penetrating arm carries three sites at different depths.

## Sources

- [Scientific Reports](https://www.nature.com/articles/s41598-026-42212-9)
- [2023 abstract](https://pmc.ncbi.nlm.nih.gov/articles/PMC10759832/)

## Related interfaces

- [flex-ISMS depth-selective spinal array](/devices/264-flex-isms-spinal-array/)
