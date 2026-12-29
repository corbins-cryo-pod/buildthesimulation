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

The circular module carries 421 platinum–iridium microwires on a metal–ceramic support. Parylene C insulates the wires up to their recording ends. A titanium alloy case houses the electronics, which multiplex the inputs onto an eight-wire lead [9]. The earlier 9 mm square package and its sub-40 µm description belong to the 2023 presentation [4].

| Feature | Published value | Model |
| --- | --- | --- |
| Case and array diameters | 10 mm and 7 mm [9] | 10 mm case and a reconstructed 6.881 mm outer wire envelope |
| Pitch | 300 µm [2, 9] |
| Wire length and insertion depth | 1.5 mm each [1, 9] | The unsupported span can be varied separately on the bench. |
| Electrode diameter | 40 µm [9, 10] | Nominal outer diameter. The coating convention is uncertain. |
| Tip, seal and case depth | No dimensioned section identified | Assumed profiles, including 2.30 mm case depth and a 100 µm terminal contour |

### What the model represents

Start at the edge of the array, then select **End** and **Root** to follow one wire down to the dark face. **Module** shows the enclosure and a short section of the lead. **Bench** compares the selected tip with the center and perimeter in a prescribed voltage gradient. Site numbers follow geometric row order. The channel map and exposed areas remain unknown.

The face center is the origin, with +Z pointing toward the tips. The microscope uses micrometers, the conventional viewer uses millimeters and GLB files use meters. The detail download places the selected root at the origin and preserves the original position in the node metadata.

### Electrodes and system architecture

The ovine SONIC benchmark measured 421 potentials against the case at 5.2 kHz per channel. The analog passband was approximately 10 Hz to 2.2 kHz. The researchers then used digital high-pass filtering and common-average referencing [9]. A separate SfN analysis varied the electrode count up to 420 [2]. Neither result gives a per-site wiring diagram or a guaranteed number of usable channels in a particular implant.

The flexible lead connects the module to an implanted transceiver. The system transfers data optically through the skin and receives power by induction [1].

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
| Species studied | Human investigational use [5–7] and ovine preclinical testing [9, 11]. |
| Regulatory status | Investigational: IDE authorized November 2025; Connect-One Early Feasibility Study. Not commercial approval [6] |
| Function | Recording for intended speech and computer-control applications [1] |
| Target tissue | Cortex; severe motor impairment population intended [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Penetrating microwire array |
| Array layout | 7 mm nominal array with 300 µm spacing [9]. The square-grid mask is reconstructed. |
| Electrode count | 421 physical microwires per module [1]; 420 analyzed in the SfN report [2] |
| Pitch | 300 µm square lattice [2] |
| Electrode lengths | 1.5 mm electrode length [9] and reported 1.5 mm depth [1]. Effective free span depends on support. |
| Shank width and thickness | SONIC reports a 40 µm electrode diameter and 10 mm circular module [9, 10]. |
| Tip and exposed site geometry | Deinsulated ends [9]. Taper, wetted area and electrochemically effective area are unknown. |
| Contact coating | Bare Pt–Ir at the recording end in this reconstruction. Surface treatment is unspecified. |
| Insulation | Parylene C [9]. Thickness is unknown. |
| Insertion method |  |
| Anchoring and fixation | Module on cortex with a flexible lead to the chest transceiver [1]; fixation detail not reported |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | Platinum-iridium [3, 4] |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR | The ovine stability report shows aggregate spike-band background RMS [11]. Separate electrode and amplifier noise spectra are unavailable. |
| Recording modality | Extracellular potentials. SONIC used an approximately 10 Hz to 2.2 kHz analog passband [9]. |
| Sampling rate | 5.2 kHz per channel in SONIC [9]. The sample rate is tunable. |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground | Case reference in SONIC, followed by digital common-average processing [9]. Ground geometry is unknown. |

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
| Onboard electronics | An ASIC amplifies, filters and digitizes signals from 421 inputs. The eight-wire integrated lead carries multiplexed data [9]. |
| Data path | Flexible lead to an implanted chest transceiver; optical through-skin data link [1] |
| Telemetry bandwidth |  |
| Sampling rate | 5.2 kHz per channel in the ovine benchmark [9] |
| Power | Inductive power to the implanted transceiver [1] |
| Thermal management |  |
| Packaging and hermeticity | Sealed titanium alloy case and a hermetic metal–ceramic feedthrough with 421 vias [9]. Internal dimensions remain unknown. |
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
| Preclinical cohort | SONIC used two sheep for the auditory benchmark [9]. The separate stability report covers six arrays [11]. |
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
9. [Perkins et al., SONIC preprint, §6.3 p. 11 and §6.7 p. 13](https://www.biorxiv.org/content/10.1101/2025.09.30.679683v1.full.pdf#page=13).
10. [BCI Society 2025 proceedings, A Novel Fully Implantable High Data Rate BCI for Speech Restoration, p. 178](https://bcisociety.org/wp-content/uploads/2025/05/11th_BCI_Meeting_DOI-Abstract-Book.pdf#page=178).
11. [Paradromics, SfN 2025 Part 1, Figures 1–3](https://paradromics.com/blog/paradromics-sfn-2025-1/).
