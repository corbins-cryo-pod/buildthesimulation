---
title: "Regenerative Microchannel Interface"
order: 18
pubDate: 2026-02-06
updatedDate: 2026-11-30
device_id: "BTSD-PNI-0009-03"
interface_class: "pni"
status: "research"
last_updated: 2026-11-30
description: "A regenerative microchannel scaffold interface that guides axon regeneration into parallel channels and supports chronic recording/stimulation concepts (rat sciatic amputee model)."
modality: "Peripheral nerve"
successRank: 19
website: "https://pubmed.ncbi.nlm.nih.gov/25522974/"
axis: ["peripheral-nerve"]
function: ["recording"]
form: ["regenerative"]
tags: []
draft: false
---

# Microchannel-based regenerative scaffold interface (Srinivasan et al., 2015)

All rows follow the shared implant-device template. Measurements belong to the named study or configuration. A blank cell means the reviewed sources do not establish a value. Proposed use, terminal assays and continuously functioning implants are not treated as equivalent.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Srinivasan 2015 PDMS/SU-8 regenerative microchannel scaffold |
| Manufacturer | Academic fabrication in Srinivasan et al. |
| Interface class | Regenerative peripheral microchannel recording interface |
| Origin | Georgia Tech/Emory research team; design builds on prior microchannel work |
| First demonstrated | 2015 journal report, online December 2014; earliest family demonstration not established |
| First human implant | Reviewed study is rat preclinical work |
| Species studied | Rats; histological amputation model and a separate instrumented nerve-repair cohort. |
| Regulatory status | Preclinical research |
| Function | Scaffold-guided regeneration and terminal neural recording after chronic implantation |
| Target tissue | Regenerating sciatic axons. The recording cohort retained a distal path to reinnervation; the structural amputee model did not. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Regenerative microchannels with integrated microwires |
| Array layout | PDMS top/bottom layers with SU-8 channel walls; scaffold rolled before implantation |
| Electrode count | Eight individually wired sensing sites per device, plus separately constructed references. |
| Pitch | Instrumented recording lumens were 150 × 100 µm. This is lumen cross-section, not contact pitch; a different 100 × 100 µm group was central to histological analysis. |
| Electrode lengths | 0.5 mm active length; 100 mm lead, in a 3 mm channel. |
| Shank width and thickness | 40 µm base PDMS, 100 µm SU-8 layer, fabrication excerpt; total rolled scaffold dimensions not reported |
| Tip and exposed site geometry | 60 µm diameter insulated microwire; a 0.5 mm stripped segment sits near mid-lumen. Bare-core diameter was not separately specified. |
| Contact coating |  |
| Insulation | PDMS and SU-8 scaffold; microwire insulation not reported |
| Insertion method | Regenerating transected axons enter rolled microchannel scaffold in sciatic amputee model |
| Anchoring and fixation | The silicone sleeve also provided the attachment points for the nerve ends. |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | 304 stainless steel sensing microwires. |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR | Single-unit amplitudes ≈30–80 µV peak-to-peak; one illustrated unit had SNR 2, defined as peak-to-peak amplitude divided by three times electrode noise SD. |
| Recording modality | Spontaneous, sensory-evoked and electrically evoked single-/multi-unit action potentials at five-month terminal experiment |
| Sampling rate | 30 ksample/s, external Cerebus; terminal rat recording. |
| Stimulation capability | Bulk stimulation for evoked responses was applied by separate hook electrodes proximal to the scaffold. The implanted microchannel wires recorded those responses. |
| Charge injection limit |  |
| Reference and ground | Outside the scaffold: paired end exposures for tripolar reference and a side-wall wire for bipolar reference. The assay also used a distant subcutaneous reference. |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Regenerating peripheral axons, Schwann cells and fibroblasts inside microchannels |
| Insertion trauma and BBB disruption | BBB: not applicable; model intentionally transects/amputates nerve |
| Vascular disruption risk |  |
| Micromotion sensitivity |  |
| Gliosis and encapsulation | Publisher abstract reports organized axons, endoneurial tubes and myelination distal to scaffold, without disorganized growth characteristic of neuroma; not a zero-neuroma clinical rate |
| Neuron loss near sites |  |
| Foreign-body response mitigation | Biocompatible PDMS/SU-8 construction tested in vitro and in vivo; response not generalized to all packaging |
| Typical failure modes | Broken microwire leads: 9 of 40 sites across five interfaces at terminal assessment. |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Passive microwires integrated in scaffold; active onboard electronics not reported |
| Data path | Implanted wires were exposed at the terminal experiment and connected to an external Cerebus processor. Monitoring was not continuous. |
| Telemetry bandwidth | Not applicable to described terminal wired acquisition |
| Sampling rate | 30 ksample/s, external Cerebus; terminal rat recording. |
| Power | External electrophysiology equipment at terminal test |
| Thermal management |  |
| Packaging and hermeticity | PDMS/SU-8 scaffold, no validated hermetic implanted electronic package |
| MRI compatibility |  |
| Surgical complexity | Transection and placement between nerve segments. Only the separate structural amputation arm lacked distal targets. |
| Output connectors |  |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | After 20 weeks, 31 of 40 connected wires remained usable across five interfaces; eight of those 31 captured isolated activity. No continuous recordings were reported. |
| Stability over time | Five-month endpoint recording, not five months of continuous recordings |
| Longevity | Five months implanted before terminal recording; maximum lifetime not reported |
| Revision and explant experience | Terminal testing; clinical revision experience not applicable |
| Adverse events | Clinical safety not reported; morphology findings not proof of absence of all complications |
| Notable demonstrations | Terminal single-unit and multi-unit recordings in the five instrumented sciatic-nerve repairs after 20 weeks. |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | Not applicable to reviewed preclinical study |
| Preclinical cohort | Five electrode-bearing devices in the terminal recording study; separate animals in the histology arm. |
| Follow-up duration | Five-month terminal neural recording experiment |
| Indications | Preclinical prosthetic peripheral nerve interface after amputation |
| Trials and registries | Human registry not applicable |
| Primary outcomes | Cytocompatibility, organized regeneration and terminal electrophysiology |
| Key limitations | Five-month endpoint is not five months of continuous recording. Functional wire count is not single-unit yield. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Channels organize regeneration and permit terminal neural recordings after chronic implant |
| Limitations | Transection/amputee model and unresolved chronic wiring/packaging |
| Scaling constraints | Microchannel geometry, integrated wiring and rolling/assembly; large-electrode-count interface remains a stated goal |

## References

- Srinivasan et al. 2015. [Microchannel-based regenerative scaffold for chronic peripheral nerve interfacing in amputees](https://www.sciencedirect.com/science/article/abs/pii/S0142961214012046). Publisher record.
- [Full primary paper: instrumented scaffold in §§2.2, 2.7 and 3.7–3.9](https://pmc.ncbi.nlm.nih.gov/articles/PMC4324612/).
