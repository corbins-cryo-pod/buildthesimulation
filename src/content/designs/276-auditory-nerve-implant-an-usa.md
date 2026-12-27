---
title: "Auditory Nerve Implant · AN-USA"
order: 276
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0276"
developer: "Hannover and University of Minnesota teams with Blackrock Neurotech and MED-EL"
developerKind: "Lab"
interface_class: "pni"
status: "human"
last_updated: 2026-12-27
description: "A miniature Utah slanted array penetrates the auditory nerve between the cochlea and the brainstem. A SYNCHRONY 2 stimulator connects to 12 of its 15 shanks."
modality: "Peripheral nerve"
website: "https://ini-hannover.de/en/institute/news/world-first-ini-hannover-auditory-nerve-implant"
axis: ["peripheral-nerve"]
function: ["stimulation"]
form: ["array", "probe", "microelectrode"]
regulatory: "investigational"
origin: "Germany"
tags: ["Auditory Nerve Implant (ANI) · AN-USA", "Hearing"]
draft: false
---

# Auditory Nerve Implant · AN-USA

A miniature Utah slanted array penetrates the auditory nerve between the cochlea and the brainstem. A SYNCHRONY 2 stimulator connects to 12 of its 15 shanks.

[Blackrock Neurotech](/companies/04-blackrock-neurotech-company-brief/) · [MED-EL](/companies/65-med-el-company-brief/)

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Auditory Nerve Implant · AN-USA |
| Developer | Hannover and University of Minnesota teams with Blackrock Neurotech and MED-EL |
| Target tissue | Cochlear division of cranial nerve VIII, medial to its exit from the cochlea. The shanks penetrate the nerve trunk. |
| Function | Direct intraneural electrical stimulation for hearing, bypassing intracochlear current delivery. |
| Evidence date | 2026-08-26 · permanent implantation. Design published 2025-10-24. |
| Development stage | The Hannover team reported permanent implantation in one patient on August 26, 2026. Individual contacts evoked auditory brainstem responses and the patient reported pitch differences. Speech understanding remains unproven. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | The 3 × 5 array uses progressively longer shanks across the nerve cross-section. A helical lead connects the array to the implanted stimulator. |
| Physical contacts or emitters | 15 shanks in a 3 × 5 grid. Twelve are electrically connected and three are inactive. |
| Contact pitch | 400 µm between adjacent shanks. |
| Dimensions | 1.2 × 2.0 mm footprint. Shank lengths increase from 0.5 to 0.9 mm. |
| Materials | The bench array has iridium oxide tips and Parylene C insulation. Gold-alloy wires run through the silicone lead. The bench paper identifies a platinum–iridium handling fin. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 12 stimulation channels on the published SYNCHRONY 2 configuration. |
| Power | Undisclosed |
| Data link | An external audio processor supplies stimulation instructions to the implanted receiver. The published design specifies a SONNET 2 processor. |

## Interpretation

The clinical report counts 12 stimulating electrodes. The engineering papers count all 15 physical shanks, including three without electrical connections.

### Electrode map

The published bench array has twelve wired positions and three marked NC. The rows follow Figure 8 of the [bench study](https://doi.org/10.1186/s42234-026-00215-x).

| Row | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| A | 12 | 10 | 7 | 4 | NC2 |
| B | 11 | 9 | 6 | 3 | 1 |
| C | NC3 | 8 | 5 | 2 | NC1 |

## Sources

- [Clinical team](https://ini-hannover.de/en/institute/news/world-first-ini-hannover-auditory-nerve-implant)
- [AN-USA bench paper](https://doi.org/10.1186/s42234-026-00215-x)
- [Original design](https://link.springer.com/article/10.1186/s42234-025-00188-3)

## Related interfaces

- [Utah Slanted Electrode Array (USEA)](/devices/05-utah-slanted-electrode-array-usea/)
- [Auditory brainstem implant (ABI)](/devices/55-auditory-brainstem-implant/)
- [MED-EL TICI UNICO · Mi2000](/devices/279-med-el-tici-unico-mi2000/)
- [Cochlear implant laboratory](/simulations/cochlear-implant/)
