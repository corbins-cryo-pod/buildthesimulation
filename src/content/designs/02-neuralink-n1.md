---
title: "Neuralink N1 (flexible-thread implant)"
order: 2
pubDate: 2026-02-03
updatedDate: 2026-12-27
device_id: "BTSD-0002"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "Neuralink N1 specifications, 3D assembly, electrode layouts, thin-film fabrication, R1 insertion and wireless recording."
modality: "Intracortical"
successRank: 4
website: "https://neuralink.com/"
axis: ["cortex"]
function: ["recording"]
form: ["film", "microelectrode"]
regulatory: "investigational"
origin: "US"
tags: ["intracortical", "Neuralink", "wireless"]
draft: false
---

## N1 reference specifications

The [downloadable model](#n1-model-files) follows the **2024 PRIME description**. Its 64 ribbons each carry 16 contacts at 200 µm pitch. The [UK comparison](#thread-atlas) is a separate layout. The earlier wired rat implant appears in the two historical gallery figures.

### Geometry and export conventions

| Parameter | Evidence for the 2024 version | Model convention |
| --- | --- | --- |
| Housing | Approximately the diameter of a US quarter and 9 mm thick [2] | Nominal 24 mm diameter × 9 mm thickness |
| Ribbon | Width of 16–84 µm [2] | Illustrative proximal transition and linear terminal taper |
| Thickness | Two 2 µm polymer layers around 400 nm of metal [2] | Nominal 4.4 µm through a trace |
| Exposed site | Contact shape and area unconfirmed | Paired edge marks for location only. Area unknown |
| Placement | Independently inserted [1] | Unfurled fan with illustrative length, bends, spacing and trim |

The [microscope](#device-microscope) opens on one isolated ribbon. The film edge shows the stack thickness. The bend is illustrative. In **Models and reference visualizations**, Thread detail and Contact detail move the camera. The JSON export uses millimeters with a geometric identifier for each site. Contact areas and acquisition assignments remain null. The GLB uses meters. Its geometry represents the housing envelope and array. The [exploded illustration](#implant-assembly) is separate. Neither view specifies a participant’s insertion trajectory.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | N1 implant, flexible-thread intracortical BCI |
| Manufacturer | Neuralink |
| Interface class | Intracortical, penetrating flexible threads |
| Origin | US. The company first reported a human implantation in 2024 [1]. |
| First demonstrated | The 2019 [wired platform](https://www.jmir.org/2019/10/e16194/) predates the 2024 human N1 configuration [1, 2]. |
| First human implant | January 2024, first PRIME participant [5] |
| Species studied | Humans in investigational studies [4, 7] and preclinical animals [6] |
| Regulatory status | The FDA authorized the LINK pivotal study [7]. The N1 remains investigational. |
| Function | Recording for device control. Seo also describes stimulation-capable electronics [2]. |
| Target tissue | Motor cortex in the reported human program |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Penetrating flexible polymer threads with a skull-mounted enclosure |
| Array layout | 64 threads × 16 sites in 2024 [1, 2]. UCLH describes 128 × 8 for GB-PRIME [3]. |
| Electrode count | 1,024 physical sites in both descriptions [1, 3]. Simultaneous sampling of 1,024 channels in the 2024 description [2] does not guarantee usable signals from every site. |
| Pitch | 200 µm along the thread, per the 2024 interview [2] |
| Electrode lengths | The active center-to-center span is 3.0 mm in the 2024 layout. Total reach and implanted depth are separate quantities. |
| Shank width and thickness | 16–84 µm wide. The described layer thicknesses total 4.4 µm [2]. |
| Tip and exposed site geometry | Contact shape and exposed area not reported; model markers are illustrative |
| Contact coating | Iridium oxide recording sites on a thin-film metal stack [2] |
| Insulation | Polyimide over a thin-film metal stack [2] |
| Insertion method | R1 robotic needle engagement and release [1]. The [technology page](https://neuralink.com/technology/) describes five camera systems and optical coherence tomography. |
| Anchoring and fixation | Skull-mounted enclosure [1, 4]. The company reported investigating mechanical retention features for the threads in 2026 [5]. |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | Exported as unknown |
| Electrode material | Iridium-oxide recording sites on a thin-film metal stack [2] |
| Impedance (with measurement frequency) | No N1 measurements with a stated frequency. The gallery graph covers the 2019 wired array. |
| Noise floor or SNR | No published value with a measurement bandwidth for this version. |
| Recording modality | Extracellular voltages with on-board event detection and counting [2, 8] |
| Sampling rate | Just under 20 kS/s per channel, 10-bit conversion [2, 02:05:00]. Analog passband unknown. |
| Stimulation capability | Discussed publicly [2]; parameters and limits not reported |
| Charge injection limit | No validated charge density limit identified for the modeled contact geometry. |
| Reference and ground | Clinical reference placement undisclosed. |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Cerebral cortex |
| Insertion trauma and BBB disruption | Neuralink published animal histology [6]. Human blood–brain barrier measurements are unavailable. |
| Vascular disruption risk | The [transdural demonstration](https://www.youtube.com/watch?v=F8p2MamNBgE&t=185s) shows vascular imaging for trajectory selection. The film gives no injury rate. |
| Micromotion sensitivity | Flexible threads can bend relative to the skull. Retraction affected the first participant’s signals [5]. |
| Gliosis and encapsulation |  |
| Neuron loss near sites |  |
| Foreign-body response mitigation | Flexible threads aim to limit tissue disturbance; the manufacturer provides separate preclinical histology, not human neuron-survival data. [preclinical tissue assessment, Figs. 4–6](https://neuralink.com/updates/building-safe-implantable-devices/) |
| Typical failure modes | Some threads retracted in the first participant [5]. |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Enclosure contains electronics for recording, processing and wireless telemetry; custom low-power chips per the company page [1] |
| Data path | Wireless to the Neuralink Application, which decodes the data stream into actions; no percutaneous connector [1] |
| Telemetry bandwidth | About 200 Mbit/s of internal raw data [2]. Clinical radio throughput is undisclosed. |
| Sampling rate | Just under 20 kS/s per channel, 10-bit conversion [2, 02:05:00]. Analog passband unknown. |
| Power | Rechargeable lithium-ion cell with inductive charging [2]. [Telepathy FAQ](https://neuralink.com/trials/device-control/) reports about four hours per charge, with operation possible during charging. |
| Thermal management | Ferrite shields the battery can from the charging field [2]. Neuralink gives no figure for tissue heating in that interview. |
| Packaging and hermeticity | Seo identifies PCTFE [2]. Neuralink describes a sealed enclosure. Leak rate and feedthrough dimensions undisclosed. |
| MRI compatibility | This review establishes no MRI safety classification or scan conditions. |
| Surgical complexity | R1 robot insertion with skull-mounted enclosure placement [1] |
| Output connectors | No percutaneous connector [1]; the 2024 engineering interview identifies Bluetooth for transmitting processed data. [N1 engineers, 05:21:07](https://lexfridman.com/elon-musk-and-neuralink-team-transcript/) |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield | The site count gives no per-participant proportion of channels with usable signals at first recording. |
| Chronic yield | The company reports improved signal quality in 18 of 20 subsequent participants [5]. It provides no corresponding percentage of channels retained. |
| Stability over time | Signal loss and recovered cursor performance can coexist. See the [first participant report](https://neuralink.com/updates/prime-study-progress-update-user-experience/). |
| Longevity | Battery and packaging lifetime not publicly specified |
| Revision and explant experience | No comprehensive revision or explant rate established in the sources below. |
| Adverse events | No independently audited rates |
| Notable demonstrations | Company-reported cursor control and computer use by study participants [1] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | Neuralink reported [over 30 feasibility participants in November 2026](https://neuralink.com/updates/neuralink-receives-fda-approval-to-launch-link-pivotal-study/). See the [clinical timeline](/companies/01-neuralink-company-brief/#clinical-progress). |
| Preclinical cohort | Neuralink published tissue sections taken six months after implantation [6]. |
| Follow-up duration | Initial study period with longer follow-up per UCLH [3] |
| Indications | Motor impairment from spinal cord injury or ALS in PRIME [4]. The LINK pivotal study focuses on ALS [7]. |
| Trials and registries | [PRIME](https://clinicaltrials.gov/study/NCT06429735), [GB-PRIME](https://clinicaltrials.gov/study/NCT07127172), [PRIME2](https://clinicaltrials.gov/study/NCT07929792) and [LINK](https://clinicaltrials.gov/study/NCT07990801) |
| Primary outcomes | PRIME tracks device and procedure safety [4]. LINK assesses digital task performance and serious adverse device effects through day 90 [7]. |
| Key limitations | Evidence is largely company statements and interviews; peer-reviewed human data remain sparse |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | High site count, fully implanted wireless operation, flexible threads, robotic insertion, no percutaneous connector |
| Limitations | Sparse peer-reviewed data, reported thread retraction, dependence on a novel surgical robot, unpublished longevity |
| Scaling constraints | Surgical throughput, hermetic packaging, telemetry bandwidth, power and heat, chronic tissue response |

## References

1. [Neuralink — PRIME Study Progress Update, April 12, 2024](https://neuralink.com/updates/prime-study-progress-update/). Includes the manufacturer’s [exploded N1 reference image](https://content.neuralink.com/images/updates/prime-study-progress-update/n1-implant-exploded.webp).
2. [DJ Seo — Neuralink engineering interview, Lex Fridman podcast #438 (2024)](https://lexfridman.com/elon-musk-and-neuralink-team-transcript/). See 02:03:33 for electrode layout, 02:07:03 for enclosure, 02:08:58 for width and 02:12:48 for the layer stack. These are public engineering descriptions, not released fabrication drawings.
3. [UCLH — GB-PRIME study description, July 31, 2025](https://www.uclh.nhs.uk/news/uclh-evaluate-safety-and-functionality-neuralinks-brain-computer-interface-bci-technology). Documents a separate 128 × 8 arrangement and investigational study status.
4. [ClinicalTrials.gov NCT06429735 — PRIME study](https://clinicaltrials.gov/study/NCT06429735). Describes the N1 Implant as skull-mounted, wireless and rechargeable.
5. [Neuralink, Two Years of Telepathy, January 28, 2026](https://neuralink.com/updates/two-years-of-telepathy/). Participant history, retraction and proposed retention changes.
6. [Neuralink, Building Safe Implantable Devices, May 2, 2025](https://neuralink.com/updates/building-safe-implantable-devices/). Figures 1, 2 and 4–6 show package scale, thread dimensions and the preclinical tissue response.
7. [LINK trial record](https://clinicaltrials.gov/study/NCT07990801) and [first pivotal surgery announcement](https://neuralink.com/updates/neuralink-completes-first-surgery-of-link-pivotal-study/), December 23, 2026.
8. [Neuralink Overview, Fall 2025](https://www.youtube.com/watch?v=QJdgHXyJh7M&t=760s). Package diagram, recording electronics and signal processing.
