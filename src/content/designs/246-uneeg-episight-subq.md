---
title: "UNEEG EpiSight SubQ"
order: 246
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0246"
developer: "UNEEG medical"
developerKind: "Company"
interface_class: "other"
status: "human"
last_updated: 2026-12-27
description: "A three-contact lead beneath the scalp records two channels of EEG. A removable recorder behind the ear powers the implant."
modality: "Other"
website: "https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253607.pdf#page=6"
axis: ["other"]
function: ["recording"]
form: ["other"]
regulatory: "fda-cleared"
origin: "Denmark"
tags: ["EpiSight · UNEEG SubQ", "Brain"]
draft: false
---

# UNEEG EpiSight SubQ

A three-contact lead beneath the scalp records two channels of EEG. A removable recorder behind the ear powers the implant.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | UNEEG EpiSight SubQ |
| Developer | UNEEG medical |
| Target tissue | Subcutaneous tissue behind the ear. The lead runs toward the region of interest for seizure monitoring, outside the skull. |
| Function | Collect long-term EEG for remote epilepsy monitoring. |
| Evidence date | 2026-06-11 · FDA 510(k) K253607. Subcutaneous platform published in 2019. |
| Development stage | FDA clearance K253607 for continuous EEG recording in adults with uncontrolled epilepsy. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | The implanted receiver connects to a single lead. The two bipolar derivations share a reference. |
| Physical contacts or emitters | Three cylindrical contacts, each 1.10 mm in diameter and 10 mm long. |
| Contact pitch | The [FDA comparison](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253607.pdf#page=10) lists 20 mm spacing without specifying center or edge measurements. |
| Dimensions | 103 mm lead. |
| Materials | Platinum–iridium contacts, ETFE wire insulation and an alumina ceramic and titanium housing. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Two bipolar EEG channels. |
| Power | Inductive power from a rechargeable external recorder aligned with the receiver. |
| Data link | An inductive link carries EEG to the recorder. Bluetooth Low Energy transfers stored data to the phone during charging. |

## Interpretation

The shared reference allows two measurements with three electrodes. The external recorder can be removed while the receiver and electrodes remain under the skin.

## Sources

- [FDA · comparison table](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253607.pdf#page=6)
- [Earlier human study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6899579/)

## Related interfaces

- [Epiminder Minder subgaleal EEG](/devices/248-epiminder-minder/)
