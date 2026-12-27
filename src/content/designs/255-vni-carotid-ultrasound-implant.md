---
title: "VNI endovascular carotid stimulator"
order: 255
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0255"
developer: "Columbia University and MIT, Stanton et al."
developerKind: "Lab"
interface_class: "endovascular"
status: "preclinical"
last_updated: 2026-12-27
description: "An ultrasound-powered film unfurls against the carotid artery wall. The electrodes, control chip and three acoustic transducers fit inside the vessel."
modality: "Endovascular"
website: "https://www.biorxiv.org/content/10.64898/2026.06.07.730604v1"
axis: ["peripheral-nerve", "vasculature"]
function: ["stimulation"]
form: ["film"]
origin: "US"
tags: ["VNI · fully endovascular neural interface", "Peripheral nerve"]
draft: false
---

# VNI endovascular carotid stimulator

An ultrasound-powered film unfurls against the carotid artery wall. The electrodes, control chip and three acoustic transducers fit inside the vessel.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | VNI endovascular carotid stimulator |
| Developer | Columbia University and MIT, Stanton et al. |
| Target tissue | Common carotid artery near the carotid sinus and cervical vagus. The contacts face outward toward the vessel wall. |
| Function | Stimulate autonomic pathways through the arterial wall to modulate blood pressure. |
| Evidence date | 2026-06-11 · preprint |
| Development stage | A June 2026 preprint reports blood pressure modulation in rabbits. Neural recording remains a proposed extension. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Three offset piezoceramic receivers surround the lumen. A control chip, storage capacitor and two circumferential gold contacts sit on a self-expanding film. |
| Physical contacts or emitters | Two circumferential gold contacts. |
| Contact pitch | 3.7 mm between electrode centers along the vessel. |
| Dimensions | 1.5 mm electrode width. The 7 µm scaffold carries a system weighing 6.8 mg with less than 1 mm³ of implant material. |
| Materials | Polyimide scaffold, gold electrodes and traces, PMN–PT piezoceramic transducers. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | One stimulation pair. |
| Power | 2 MHz ultrasound powers a 5 V stimulation supply with capacitive energy storage. |
| Data link | Pulse-width encoded ultrasound downlink and acoustic backscatter uplink. |

## Interpretation

The demonstrated return link uses acoustic backscatter to report implant information. Bidirectional telemetry alone does not establish neural recording.

## Sources

- [Preprint](https://www.biorxiv.org/content/10.64898/2026.06.07.730604v1)
- [Author manuscript](https://synthneuro.org/wp-content/uploads/2026/08/2606stantonFULL.pdf)
- [Indexed abstract](https://pubmed.ncbi.nlm.nih.gov/42327264/)

## Related interfaces

- [Transverse sinus stimulation array](/devices/228-melbourne-transverse-sinus-stimulator/)
