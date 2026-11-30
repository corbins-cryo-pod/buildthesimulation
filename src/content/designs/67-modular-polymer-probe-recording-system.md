---
title: "Modular polymer probe system (UCSF and Lawrence Livermore)"
order: 67
pubDate: 2026-10-07
updatedDate: 2026-11-30
device_id: "BTSD-ACAD-0046"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-11-30
description: "Polyimide arrays with 16 contacts per shank and stackable 64-channel modules, supporting up to 1,024 recording channels in freely behaving rats. Neuron, 2019."
modality: "Intracortical"
successRank: 67
website: "https://www.cell.com/neuron/fulltext/S0896-6273(18)30993-0"
axis: ["cortex"]
function: ["recording"]
form: ["probe"]
origin: "US"
tags: ["polyimide", "UCSF"]
draft: false
---

# Modular polymer probe recording system

A recording platform built from flexible polymer probes, stackable electronics and a shared acquisition system. The paper describes 32- and 64-channel arrays with two or four shanks, respectively. Each shank carries 16 recording contacts in a dual-line layout.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Modular polymer probe recording system (32 and 64 channel arrays) [1] |
| Manufacturer | Academic research device; UCSF, Lawrence Livermore National Laboratory, Flatiron Institute, SpikeGadgets, NYU, HHMI [1] |
| Interface class | Intracortical flexible polymer shank arrays with stackable electronics |
| Origin | Chung, Joo, Fan and colleagues, Neuron 101:21-31.e5 [1] |
| First demonstrated | Online November 27, 2018; issue date January 2, 2019 (one paper) [1, 2] |
| First human implant | None |
| Species studied | Freely behaving rat [1] |
| Regulatory status | Research device; no clearance |
| Function | Recording [1] |
| Target tissue | Multiple rat brain regions [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Flexible polymer shanks inserted with temporary silicon stiffeners [1] |
| Array layout | Two or four shanks, 16 contacts per shank in a dual-line layout [1] |
| Electrode count | 32 or 64 channels per array; system up to 1,024 channels [1] |
| Pitch | Single-unit array: 20 µm gap between 20 µm disks; nearest centers are 40 µm apart. Across shanks: 250 µm edge gap and 330 µm center pitch. Do not transfer the separate LFP design’s 100 µm axial pitch. [Source: Chung et al. · Neuron (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/). |
| Electrode lengths |  |
| Shank width and thickness | Shank thickness 14 µm; stiffener silicon 30 µm thick and 60 µm wide, 25° tip [1] |
| Tip and exposed site geometry | Circular contacts, 20 µm diameter [1] |
| Contact coating | Electrodeposited PEDOT:PSS [1] |
| Insulation | Four layers of polyimide around three trace-metal layers; finished array thickness 14 µm. [Source: Chung et al. · Neuron (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/). |
| Insertion method | Serial insertion with silicon stiffeners; multiple arrays per region [1] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | 20 µm diameter circles [1] |
| Electrode material | Platinum with electrodeposited PEDOT:PSS [1] |
| Impedance (with measurement frequency) | Coated 20 µm disks were typically below 100 kΩ at 1 kHz in PBS (pH 7.5), using Ag/AgCl reference and a Pt counter electrode. This is a reported upper bound, not a mean. [Source: Chung et al. · Neuron (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/). |
| Noise floor or SNR |  |
| Recording modality | Single-unit and multi-unit extracellular recording [1] |
| Sampling rate | 30 kHz per channel [1] |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Depth recordings at multiple rat brain sites; individual shanks sample nearby extracellular activity. [Source: Chung et al. · Neuron (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/). |
| Insertion trauma and BBB disruption |  |
| Vascular disruption risk |  |
| Micromotion sensitivity |  |
| Gliosis and encapsulation |  |
| Neuron loss near sites |  |
| Foreign-body response mitigation |  |
| Typical failure modes |  |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | 64-channel Intan amplifying, digitizing and multiplexing chip on a custom PCB per module; two stacks of eight modules [1] |
| Data path | FPGA headstage and HDMI commutator [1] |
| Telemetry bandwidth |  |
| Sampling rate | 30000 Hz Per-channel experimental acquisition rate, not a cellular firing rate. [Source: Chung et al. · Neuron (2019)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/). |
| Power |  |
| Thermal management | Passive aluminum heatsinks [1] |
| Packaging and hermeticity | Silicone gel, elastomer and a printed casing [1] |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors |  |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | 375 putative single units from 512 channels of a 1,024-channel implant by automated curation [1] |
| Stability over time | Units tracked over 10- or 11-day recordings in three animals starting 42, 47 and 53 days after implantation; not every unit identifiable for months [1] |
| Longevity | Months-long recordings reported [1] |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations |  |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | None |
| Preclinical cohort | Rats; three animals in the continuous-tracking analysis [1] |
| Follow-up duration |  |
| Indications |  |
| Trials and registries |  |
| Primary outcomes | Hundreds of well-isolated units across brain regions in freely behaving rats [1] |
| Key limitations | Preclinical only; 1,024-channel capacity is not the count of isolated neurons [1] |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Modular stackable electronics scaling to 1,024 channels [1] |
| Limitations |  |
| Scaling constraints |  |

## Published hardware

| Field | Paper detail |
| --- | --- |
| Shank thickness | 14 µm |
| Contact shape and diameter | Circular, 20 µm |
| Contact edge-to-edge spacing | 20 µm |
| Four-shank array spacing | 250 µm edge-to-edge |
| Contact material | Platinum with electrodeposited PEDOT:PSS |
| Module | 64-channel Intan amplifying, digitizing and multiplexing chip on a custom PCB |
| Stack capacity | Two stacks of eight modules, up to 1,024 channels |
| Acquisition | 30 kHz per channel, through an FPGA headstage and HDMI commutator |
| Temporary insertion stiffener | Silicon, 30 µm thick, 60 µm wide, 25° tip angle |

Edge-to-edge spacing is not center pitch. The shank and contact layout should not be reconstructed by substituting one for the other. The 1,024-channel system capacity is separate from the count of isolated neurons.

## Recording evidence

The paper describes months-long recordings from hundreds of well-isolated units across several brain regions in freely behaving rats. In one analysis, automated curation identified 375 putative single units from 512 channels of a 1,024-channel implant.

For continuous tracking, the team analyzed 10- or 11-day recordings in three animals. The recording windows started 42, 47 and 53 days after implantation. This supports the paper's claim of tracking many units for more than a week, not an assertion that every unit remained identifiable for months.

## Implantation and limits

Flexible arrays were inserted serially with silicon stiffeners and assembled into a protected head-mounted system. Multiple arrays could be placed within one region. Silicone gel, elastomer, a printed casing and passive aluminum heatsinks were part of the assembly.

This is a preclinical research platform. No human implantation or clinical BCI outcome is established by the paper. No full 3D model is added here because a faithful assembly needs the shank outline, contact map, stiffener and module drawings, not just the few dimensions in this entry.

## Organizations and publication

The paper lists UCSF, Lawrence Livermore National Laboratory, the Flatiron Institute, SpikeGadgets, NYU and the Howard Hughes Medical Institute among its affiliations. Published online November 27, 2018; Neuron issue date January 2, 2019. Those two dates describe the same paper, not separate devices.

## References

1. Chung JE, Joo HR, Fan JL, et al. *High-Density, Long-Lasting, and Multi-region Electrophysiological Recordings Using Polymer Electrode Arrays.* Neuron 101:21-31.e5 (2019). DOI: 10.1016/j.neuron.2018.11.002. [Primary paper, Figure 1 and recording analyses](https://www.cell.com/neuron/fulltext/S0896-6273(18)30993-0).
2. [Primary abstract, affiliations and publication dates](https://pubmed.ncbi.nlm.nih.gov/30502044/).
