---
title: "TUM custom 256-microelectrode BCI implant"
order: 214
pubDate: 2026-10-22
updatedDate: 2026-11-30
device_id: "BTSD-IMBCI-0013"
interface_class: "intracortical"
status: "human"
last_updated: 2026-11-30
description: "Four 64-site Blackrock Utah arrays connect a left-hemisphere grasp network to a single percutaneous recording pedestal in the TUM spinal cord injury study."
modality: "Intracortical"
website: "https://pubmed.ncbi.nlm.nih.gov/42166618/"
axis: ["cortex"]
function: ["recording"]
form: ["microelectrode", "array"]
origin: "Germany"
tags: ["TUM", "microelectrodes", "BCI implant", "quadriplegia", "robotic arm"]
draft: false
---

# TUM four-array grasp-network implant

The 256 microelectrodes in this record are **four 64-site arrays**, not one custom 256-shank grid. The 2026 [implanting team’s technical note](https://doi.org/10.1227/ons.0000000000002067) distinguishes participant MM, who had a spinal cord injury, from MB, who took part in a separate post-stroke language project.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Blackrock NeuroPort Utah arrays in the TUM grasp-network research configuration |
| Developer | TUM University Hospital and research partners; Blackrock Neurotech fabricated the arrays [1, 2] |
| Interface class | Penetrating intracortical recording |
| First human implant | TUM reported this specific participant’s implant in 2025 [2]. This is not the first human intracortical BCI. |
| Function | Record activity during attempted or imagined movement for external decoding [1–3] |
| Regulatory status | Research study, not evidence of general commercial approval for this application [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Four arrays in the left hemisphere across dorsal premotor, primary motor hand and posterior parietal areas [1] |
| Electrode count | Four arrays × 64 physical microelectrodes (8 × 8 per array) = 256 [1]. Isolated neuron yield is a separate measure. |
| Electrode lengths | 1.5 mm silicon microneedles [1]; not a measured penetration depth at each location |
| Electrode material | Iridium oxide on silicon [1] |
| Output connectors | Braided lead bundles converge at a single percutaneous titanium pedestal; an external headstage interfaces to the recorder [1] |
| Stimulation capability | The participant-specific sources document recording. They do not establish stimulation through these arrays. |

## Evidence and limits

| Field | Value and source scope |
| --- | --- |
| Recording modality | Intracortical extracellular recording during movement tasks [1–3] |
| Data path | Array tips → braided leads → pedestal → external recording and decoding [1–3] |
| Notable demonstrations | The 2025 team report describes identifying intended cursor direction during training. It does not report independent at-home robotic-arm use [2]. |
| Limitations | TUM reports that changes between sessions required decoder retraining [3]. Do not assign participant MB’s detailed chronic recording metrics to MM. |

## Primary sources

1. [Wagner et al. (2026), technical note: case MM, hardware and Fig. 1](https://doi.org/10.1227/ons.0000000000002067).
2. [TUM University Hospital’s 2025 participant report](https://www.tum.de/en/news-and-events/all-news/press-releases/details/brain-computer-interface-for-a-patient-with-quadriplegia).
3. [TUM 2026 follow-up: target areas and decoding work](https://www.tum.de/en/news-and-events/all-news/press-releases/details/controlling-movements-with-the-mind).
