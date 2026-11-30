---
title: "Neuropixels 2.0 production · four-shank NP2013"
order: 36
pubDate: 2026-10-06
updatedDate: 2026-11-30
device_id: "BTSD-ACAD-0015"
interface_class: "intracortical"
status: "research"
last_updated: 2026-11-30
description: "Production NP2013 standard base: 5,120 sites, 384 broadband channels and 12-bit conversion. Distinct from the 2021 alpha and Quad Base."
modality: "Intracortical"
successRank: 36
website: "https://www.neuropixels.org/probe2-0"
axis: ["cortex"]
function: ["recording"]
form: ["probe"]
tags: ["Neuropixels", "silicon", "high density", "chronic"]
draft: false
---

# Neuropixels 2.0 production · NP2013

The silicon-capped NP2013 has four shanks but **one shared 384-channel base**. Select a subset of the 5,120 TiN sites in software; choosing more sites across shanks leaves fewer channels available on each track. It is a wired recording probe for non-human research, not a stimulator.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Neuropixels 2.0, standard-base, four-shank, silicon-capped version NP2013 [1] |
| Manufacturer | imec [1, 2] |
| Target tissue | Brain parenchyma in non-human research; location depends on the insertion track [1] |
| Regulatory status | Research use only; not approved for clinical use [2] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Electrode count | 1,280 physical sites per shank × 4; only 384 independent simultaneous channels [1, 2] |
| Pitch | 15 µm between axial row centers, 32 µm between lateral column centers, 250 µm between shank centers [2] |
| Shank width and thickness | 70 × 24 µm; each shank is 10 mm long [2] |
| Tip and exposed site geometry | 175 µm chisel-shaped taper; 12 × 12 µm square TiN sites [2] |
| Insulation | Silicon nitride front face, silicon dioxide back face, silicon/oxide sidewalls [2] |

## Electrode and signal path

| Field | Value and source scope |
| --- | --- |
| Impedance (with measurement frequency) | About 150 kΩ at 1 kHz in PBS [2]. Not an in-vivo impedance measurement. |
| Sampling rate | 30 kS/s per wideband channel (0.5 Hz–10 kHz), 12-bit digitization [2, 3]. AP and LFP are not separate input electrodes. |
| Noise floor or SNR | Manufacturer typical input-referred noise: 6.8 µV RMS (AP), 5 µV RMS (LFP) [2]. |
| Reference and ground | Large internal tip on each shank or external reference; separate ground pads [2]. |
| Power | Typically 22 mW in recording mode for the probe, not the complete acquisition system [2]. |
| Packaging | Silicon light-shield cap and rigid board with 42 mm flex; the separate headstage accepts two probes [1, 2]. |
| Stimulation capability | No electrical output to tissue. Recording sensitivity is not an activation field [1, 2]. |

## How to distinguish the three four-shank versions

The [2021 alpha](/devices/88-neuropixels-20-alpha-probe/) had a different 14-bit readout and reported 36.5 mW base consumption. Its chronic tracking results belong to that paper and its motion-correction analysis, not an acceptance test for each production probe. The [Quad Base](/devices/104-neuropixels-20-quad-base-probe/) dedicates 384 channels to **each** shank. Neither electrical specification should be assigned to the NP2013.

## References

1. [imec: NP2013 and related NP2.0 variants](https://www.neuropixels.org/probe2-0).
2. [imec: production Neuropixels 2.0 technical brochure, v4, pp. 3–4](https://neuronlab.cn/wp-content/uploads/2021/09/2023-NEUROPIXELS-2.0_DATASHEET_v4.pdf) (manufacturer document, distributor-hosted copy).
3. [Open Ephys: data streams and configurable channels](https://open-ephys.github.io/gui-docs/User-Manual/Plugins/Neuropixels-PXI.html).
