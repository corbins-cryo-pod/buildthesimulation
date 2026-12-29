---
title: "Modular Bionic Interface with HD64"
order: 262
pubDate: 2026-12-27
updatedDate: 2026-12-29
device_id: "BTSD-ATLAS-0262"
developer: "Modular Bionics · Brown University and collaborators"
developerKind: "Company"
interface_class: "scs"
status: "preclinical"
last_updated: 2026-12-29
description: "An implanted controller routes contacts on an epidural array to recording and stimulation circuits. A wearable unit supplies power and relays data."
modality: "Other"
website: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13160039/"
axis: ["spinal-cord"]
function: ["recording", "stimulation", "bidirectional"]
form: ["array"]
origin: "US"
tags: ["Modular Bionic Interface with HD64", "Spinal"]
draft: false
---

# Modular Bionic Interface with HD64

An implanted controller routes contacts on an epidural array to recording and stimulation circuits. A wearable unit supplies power and relays data.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Modular Bionic Interface with HD64 |
| Developer | Modular Bionics · Brown University and collaborators |
| Target tissue | Lumbar epidural space over the thecal sac. The sheep study exposed the L5–L7 vertebral levels. |
| Function | Record spinal compound action potentials and evoke lower-limb motor responses. |
| Evidence date | 2026-02-24 · preprint. 2026-07-14 · journal article |
| Development stage | Bench tests and a chronic implant in one sheep over three months. The team measured responses to both peripheral and spinal stimulation. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | The Micro-Leads HD64 array uses an active multiplexer. A separate implanted controller configures the switch paths and handles acquisition, stimulation and telemetry. |
| Physical contacts or emitters | The HD64 paddle routes 60 contacts over 24 signal wires. Each contact supports both stimulation and recording. |
| Contact pitch | Undisclosed |
| Dimensions | The HD64 paddle study reports a length of 57.5 mm and a treatment width of 14.5 mm. |
| Materials | The HD64 paddle uses 90:10 platinum–iridium conductors in medical-grade silicone reinforced with nylon mesh. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | The controller records 64 channels at 37 kS/s each. Four quad-channel drivers supply up to 16 simultaneous independent stimulation outputs. |
| Power | A magnetically aligned wearable powers the implanted controller by induction. |
| Data link | Ultra-wideband uplink centered at 4.056 GHz. A separate MICS-band radio carries control commands to the implant. |

## Interpretation

The full-rate telemetry test included zero padding. Neural samples accounted for about 38 Mbit/s of the 96.5 Mbit/s payload.

## Sources

- [An active electronic, high-density epidural paddle array, switching and recording methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC11920892/)
- [Prototype methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC13160039/)
- [Journal record](https://pubmed.ncbi.nlm.nih.gov/42314707/)
- [Developer · later design](https://www.modularbionics.com/technology-1)

## Related interfaces

- [Brown Wireless Neural Interface](/devices/32-brown-implantable-wireless-neural-interface-borton/)
- [Brown Wireless Neurosensor](/devices/33-wireless-neurosensor-yin-2014/)
- [Fudan adhesive spinal electrode](/devices/261-fudan-adhesive-spinal-electrode/)
- [VCS-NI variable-compliance spinal interface](/devices/266-vcs-ni-spinal-interface/)
