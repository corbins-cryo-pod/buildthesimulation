---
title: "Bioness StimRouter PNS"
order: 173
pubDate: 2026-10-08
updatedDate: 2026-11-30
device_id: "BTSD-FDA-0024"
interface_class: "pni"
status: "human"
last_updated: 2026-11-30
description: "Externally powered StimRouter lead with three tissue-facing stimulation contacts and a separate energy pickup. Includes lead geometry and randomized study outcomes."
modality: "Peripheral nerve"
website: "https://www.accessdata.fda.gov/cdrh_docs/pdf21/K211965.pdf"
axis: ["peripheral-nerve"]
function: ["stimulation"]
regulatory: "fda-cleared"
origin: "US"
tags: ["peripheral nerve stimulation"]
draft: false
---

# Bioness StimRouter PNS

StimRouter uses a skin-worn transmitter and a completely implanted passive lead. The proximal coil receives energy; the three short distal electrodes deliver it near the peripheral nerve. The 2016 study is separate from the later clearance for system modifications.

Company brief: [Bioness Inc.](/companies/68-bioness-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Bioness StimRouter Neuromodulation System: implantable multi-electrode lead with integrated receiver, external pulse transmitter on a hydrogel electrode patch, clinician programmer, stimulation tester and patient wireless control [1] |
| Manufacturer | Bioness Inc., Valencia, California [1] |
| Interface class | Implanted peripheral nerve lead powered and driven transcutaneously by an external transmitter [1] |
| Origin | Commercial FDA-cleared device; 510(k) K211965, predicate K200482 [1] |
| First demonstrated |  |
| First human implant |  |
| Species studied | Human [1] |
| Regulatory status | 510(k) K211965 cleared February 22, 2022 (dated January 21, 2022); predicate K200482 cleared 2020; Class II, 21 CFR 882.5870, product code GZF [1][2] |
| Function | Electrical stimulation of a target peripheral nerve for severe intractable chronic pain of peripheral nerve origin, as an adjunct to other therapies; not for craniofacial pain [1] |
| Target tissue | Peripheral nerve [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Implantable multi-electrode lead with an integrated receiver; supplied in a Lead Loader for intraoperative testing [1] |
| Array layout |  |
| Electrode count | 3 cylindrical stimulating electrodes on the lead's stimulating end, plus a 12 mm receiver electrode at the receiver end [3] |
| Pitch |  |
| Electrode lengths |  |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation |  |
| Insertion method |  |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | 6.3 mm2 per stimulating electrode [3] |
| Electrode material | Platinum iridium stimulating electrodes [3] |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality |  |
| Sampling rate |  |
| Stimulation capability | Modified StimRouter (K211965) external stimulator: current controlled, monopolar, amplitude at the lead 0 to 5 mA (20% maximum pick-up ratio), positive phase duration 100 to 500 µs in 100 µs steps with asymmetric negative phase at three times the positive, maximum compliance voltage raised to 130 V from 100 V, charge-balanced [3] |
| Charge injection limit | Per the lead description: maximum charge per pulse 3 µC and maximum charge density 15.9 µC/cm2 per stimulating electrode; the external stimulator limits charge per phase to 15 µC [3] |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue |  |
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
| Onboard electronics | The cleared predecessor transmitter uses a TI CC2510F32 (26 MHz) circuit board with encrypted 2.4 GHz wireless; the modified external device (E-EFC) uses Bluetooth Low Energy; both contain a rechargeable lithium battery and snap onto the skin electrode [3] |
| Data path | The external pulse transmitter on a skin electrode patch sends an electrical signal transcutaneously to the lead's receiver [1] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power | No implanted battery described; stimulation energy comes from the external transmitter [1] |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility | Manufacturer page: a patient with an implanted StimRouter lead can be scanned, including immediately after implantation, under stated conditions at 1.5 T and 3 T. If the entire lead is at least 50 cm from the bore center and transmit-RF body coil center, whole-body-averaged SAR must not exceed 2 W/kg (1.5 T/64 MHz or 3 T/128 MHz, normal operating mode); otherwise B1+rms and SAR limits in Table 3.1 of the MRI Guidelines apply. External components (electrode, External Electric Field Conductor, Patient Programmer) must be removed before entering the MRI environment [4] |
| Surgical complexity |  |
| Output connectors |  |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield |  |
| Stability over time |  |
| Longevity |  |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations |  |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects |  |
| Preclinical cohort |  |
| Follow-up duration |  |
| Indications | Adults with severe intractable chronic pain of peripheral nerve origin as an adjunct to other modes of therapy such as medications [1] |
| Trials and registries |  |
| Primary outcomes |  |
| Key limitations | The 94-participant randomized publication [5] concerns clinical efficacy of the platform. Clearance K211965 concerns a modification and is not a new 94-patient trial of that modification [1]. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths |  |
| Limitations |  |
| Scaling constraints |  |

## Version boundary

K211965 is the latest StimRouter clearance read. Earlier clearances K190047, K142432 and K200482 are not described.

## References

1. [FDA 510(k) clearance and summary, K211965](https://www.accessdata.fda.gov/cdrh_docs/pdf21/K211965.pdf).
2. [FDA 510(k) clearance letter, K200482](https://www.accessdata.fda.gov/cdrh_docs/pdf20/K200482.pdf).
3. FDA 510(k) summary within K211965 (Bioness StimRouter, modified), technological comparison with predicate K200482. [FDA PDF](https://www.accessdata.fda.gov/cdrh_docs/pdf21/K211965.pdf)
4. [StimRouter MRI Safety page, stimrouter.com](https://stimrouter.com/physicians/mri-safety-following-stimrouter-implant/). Manufacturer page; the full MRI Guidelines document was not read.
5. [Deer et al., randomized partial-crossover trial, Neuromodulation (2016)](https://pubmed.ncbi.nlm.nih.gov/26799373/).
