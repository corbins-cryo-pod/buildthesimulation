---
title: "Paradromics Connexus (cortical module)"
order: 9
pubDate: 2026-02-06
updatedDate: 2026-12-27
device_id: "BTSD-IMBCI-0010"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "Paradromics’ 421-electrode intracortical module records speech-motor activity. The first chronic Connect-One participant used the system for speech and text in 2026."
modality: "Intracortical"
successRank: 15
website: "https://paradromics.com/connexus/"
axis: ["cortex"]
function: ["recording"]
form: ["microwire", "array"]
regulatory: "investigational"
origin: "US"
tags: ["intracortical", "Paradromics"]
draft: false
---

# Paradromics Connexus cortical module

Connexus combines a penetrating microwire array with implanted electronics, a flexible lead and a chest transceiver. Its intended applications include speech and computer control for people with severe motor impairment. It remains an investigational device. [1]

### Geometry and evidence

| Parameter | Public description | Treatment in the 3D model |
| --- | --- | --- |
| Electrode count | 421 per module [1] | 421 physical microwires |
| Electrode spacing | 300 µm [2] | 300 µm square lattice |
| Insertion depth | 1.5 mm [1, 2] | All tips at Z = 1.5 mm |
| Circular package | Approximately 1 cm diameter [3] | Nominal 10 mm envelope |
| Wire diameter | Older technical slides report <40 µm PtIr wires [4] | 40 µm visualization bound; current exact diameter unknown |
| Exact contact map | No coordinate map | Circularly cropped lattice is reconstructed |
| Housing thickness / tip exposure |  | Explicit illustrative dimensions; exposed area stays unknown |

The manufacturer’s 2024 photograph shows the circular module used as this model’s visual reference. The 2023 technical slides show a **different square package** with a 9 mm dimension. That older package dimension is not applied to this model. Photographs guide appearance; they do not supply measured dimensions.

### What the model represents

The interactive model includes the module envelope, ceramic face and 421 penetrating wires. Gold marks illustrative tip regions. The **Microwire detail** button zooms the camera without changing the geometry.

The circular array boundary, 1.5 mm housing thickness, face construction and tip shape are approximations. The deterministic lattice is a simulation reference, not a manufacturer fabrication drawing. Lead routing and ASIC internals are omitted.

Geometry JSON uses millimeters, with the origin at the center of the tissue-facing substrate surface and insertion along +Z. Each site identifies a wire apex; exposed-contact centroids, areas and acquisition channel assignments remain unknown. GLB exports use meters. An electrical model and tissue-coordinate transform are still required for recording or stimulation simulation.

### Electrodes and system architecture

Paradromics describes platinum–iridium electrodes and metal/ceramic construction. [3, 4] The current system is fully internalized: a flexible lead connects the cortical interface to an implanted chest transceiver; data crosses the skin optically and power is supplied inductively. [1]

Physical electrode count should not be confused with an analysis channel count. The SfN report analyzes 420 electrodes, while the product page specifies 421 physical microelectrodes. The model does not infer which site is a reference or assign channels. [1, 2]

### Human evidence and status

Paradromics reported temporary intraoperative recording in June 2025 [5]. On June 17, 2026, it announced the first chronic implantation in the Connect-One Early Feasibility Study at the University of Michigan [6]. The company reported [real-time speech and text](https://paradromics.com/news/paradromics-achieves-real-time-speech-connexus-brain-computer-interface/) from that participant on September 14 [7].

Study authorization is distinct from commercial approval. The geometry model does not establish long-term safety, recording yield or durability, and company design goals should not be read as demonstrated lifetime performance.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Connexus cortical module and fully internalized system |
| Manufacturer | Paradromics |
| Interface class | Intracortical, penetrating microwire array |
| Origin | Paradromics; Connect-One study with the University of Michigan [6] |
| First demonstrated | Temporary intraoperative human recording announced June 2, 2025 [5] |
| First human implant | Acute recording June 2025 [5]; first Connect-One chronic implant announced June 17, 2026 [6] |
| Species studied | Human (investigational); preclinical animal work referenced by the manufacturer but not detailed |
| Regulatory status | Investigational: IDE authorized November 2025; Connect-One Early Feasibility Study. Not commercial approval [6] |
| Function | Recording for intended speech and computer-control applications [1] |
| Target tissue | Cortex; severe motor impairment population intended [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Penetrating microwire array |
| Array layout | Circular module with penetrating wires on a 300 µm square lattice [2]; no coordinate map, so the model lattice is reconstructed |
| Electrode count | 421 physical microwires per module [1]; 420 analyzed in the SfN report [2] |
| Pitch | 300 µm square lattice [2] |
| Electrode lengths | 1.5 mm insertion depth [1, 2]; wire lengths beyond that not reported |
| Shank width and thickness | Older technical slides report wires under 40 µm diameter [4]; current exact diameter not reported. Module about 1 cm circular [3]; the 2023 slides show an older, different square package of 9 mm [4] |
| Tip and exposed site geometry | Exposed area stays unknown |
| Contact coating | Platinum-iridium electrodes [3, 4]; any additional coating not reported |
| Insulation |  |
| Insertion method |  |
| Anchoring and fixation | Module on cortex with a flexible lead to the chest transceiver [1]; fixation detail not reported |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | Platinum-iridium [3, 4] |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality | Intracortical neural signals; specific bands not specified |
| Sampling rate |  |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Cerebral cortex, penetrating microwires, 1.5 mm insertion depth [1, 2] |
| Insertion trauma and BBB disruption | Inherent to penetrating wires; quantitative data not reported |
| Vascular disruption risk | Placement-dependent; not quantified |
| Micromotion sensitivity | Rigid microwires in soft tissue; comparative data not reported |
| Gliosis and encapsulation | Chronic histology not reported |
| Neuron loss near sites |  |
| Foreign-body response mitigation |  |
| Typical failure modes | Chronic stability and yield limits typical of intracortical interfaces; no device-specific failure data published |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Implanted electronics in the module; internal ASIC detail not reported |
| Data path | Flexible lead to an implanted chest transceiver; optical through-skin data link [1] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power | Inductive power to the implanted transceiver [1] |
| Thermal management |  |
| Packaging and hermeticity | Fully internalized system [1]; packaging-stack detail not reported |
| MRI compatibility |  |
| Surgical complexity | Open cranial surgery for module placement plus chest transceiver implantation; procedural detail limited |
| Output connectors | Flexible lead from module to chest transceiver [1]; connector detail not reported |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield | Human neural signals recorded intraoperatively, June 2025 [5]; quantitative yield not reported |
| Chronic yield |  |
| Stability over time |  |
| Longevity | Company design goals exist; demonstrated lifetime not reported |
| Revision and explant experience | Acute intact explant demonstrated, removed in under 20 minutes per the announcement [5]; chronic revision experience not reported |
| Adverse events | Acute procedure reported as successful [5]; no chronic safety dataset public |
| Notable demonstrations | Acute human recording in 2025 [5]. In September 2026 Paradromics reported speech and text output from one chronic participant [7]. |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | One acute recording participant [5] and the first chronic Connect-One recipient [6, 7] are described here. |
| Preclinical cohort | Preclinical cohort details not reported |
| Follow-up duration | Acute (minutes) for the 2025 test; chronic follow-up beginning with the 2026 EFS implant [5, 6] |
| Indications | Severe motor impairment; speech restoration intended [1, 6] |
| Trials and registries | Connect-One, [NCT07357428](https://clinicaltrials.gov/study/NCT07357428). On December 17, 2026 Paradromics announced that an FDA-approved amendment removed wheelchair dependence as an eligibility requirement [8]. |
| Primary outcomes | The acute study demonstrated recording and intact explant [5]. The chronic speech demonstration [7] provides a single case. No cohort success rate is established. |
| Key limitations | Long-term recording yield and safety require systematic follow-up beyond the initial company reports. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | High per-module electrode count, demonstrated rapid intraoperative implant and explant, fully internalized chronic system architecture |
| Limitations | Incomplete technical specifications and limited human evidence on recording yield and durability |
| Scaling constraints | Surgical workflow, packaging and feedthrough reliability, bandwidth, power and chronic interface biology |

## References

1. [Paradromics — Connexus product and system description](https://paradromics.com/connexus/).
2. [Paradromics — SfN 2025, Part 2; published January 21, 2026](https://paradromics.com/blog/paradromics-sfn-part-2/).
3. [Paradromics — Neurotech That Lasts; May 14, 2024](https://paradromics.com/blog/neurotech-that-lasts/). Includes the circular module photograph.
4. [Paradromics technical presentation at BIS, 2023; slide 71](https://www.bis.gov/media/documents/brain-computer-interface-export-controls-bci-day-1-.pdf). Historical package revision.
5. [Paradromics — first temporary human recording; June 2, 2025](https://paradromics.com/news/paradromics-completes-first-in-human-recording-with-the-connexus-brain-computer-interface/).
6. [Paradromics and University of Michigan — first Connect-One implantation; June 17, 2026](https://paradromics.com/news/paradromics-completes-first-human-brain-computer-interface-bci-implantation/).
7. [Paradromics, real-time speech and text, September 14, 2026](https://paradromics.com/news/paradromics-achieves-real-time-speech-connexus-brain-computer-interface/).
8. [Paradromics, Connect-One eligibility amendment, December 17, 2026](https://paradromics.com/news/paradromics-receives-fda-approval-to-remove-wheelchair-dependency-requirement-for-connexus-brain-computer-interface-clinical-study/).
