---
title: "Epiminder Minder subgaleal EEG"
order: 248
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0248"
developer: "Epiminder"
developerKind: "Company"
interface_class: "other"
status: "human"
last_updated: 2026-12-27
description: "A long lead crosses the back of the skull and records a bipolar EEG channel over each hemisphere."
modality: "Other"
website: "https://www.accessdata.fda.gov/cdrh_docs/pdf26/K262318.pdf#page=5"
axis: ["other"]
function: ["recording"]
form: ["other"]
regulatory: "fda-cleared"
origin: "Australia"
tags: ["Minder · subgaleal EEG", "Brain"]
draft: false
---

# Epiminder Minder subgaleal EEG

A long lead crosses the back of the skull and records a bipolar EEG channel over each hemisphere.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Epiminder Minder subgaleal EEG |
| Developer | Epiminder |
| Target tissue | Subgaleal space beneath the scalp, with the telemetry unit behind the ear and contacts on both sides of the head. |
| Function | Acquire continuous bilateral EEG for remote monitoring of epilepsy. |
| Evidence date | 2026-10-29 · FDA K262318. Earlier De Novo DEN240062. |
| Development stage | Human monitoring. The FDA authorized Minder under DEN240062 and later cleared K262318 in October 2026. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Two separate bipolar pairs connect to one implanted receiver. |
| Physical contacts or emitters | Four cylindrical platinum contacts. The UNEEG FDA comparison reports a diameter of 0.6 mm. |
| Contact pitch | Undisclosed |
| Dimensions | 253 mm electrode array. |
| Materials | Platinum electrodes, silicone elastomer insulation and titanium receiver. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Two bipolar EEG channels. |
| Power | Inductive link from the rechargeable external wearable. |
| Data link | An inductive link carries EEG to the wearable. Bluetooth Low Energy connects the wearable to the phone. |

## Interpretation

The 2026 FDA summary states that both hardware and software were unchanged from the De Novo device.

## Sources

- [FDA · unchanged hardware](https://www.accessdata.fda.gov/cdrh_docs/pdf26/K262318.pdf#page=5)
- [FDA · lead comparison](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253607.pdf#page=6)
- [US clinical study](https://epiminder.com/news/first-us-implant-detect-study)

## Related interfaces

- [UNEEG EpiSight SubQ](/devices/246-uneeg-episight-subq/)
