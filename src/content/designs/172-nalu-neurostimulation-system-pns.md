---
title: "Nalu neurostimulation system PNS"
order: 172
pubDate: 2026-10-08
updatedDate: 2026-12-27
device_id: "BTSD-FDA-0023"
interface_class: "pni"
status: "human"
last_updated: 2026-12-27
description: "Battery-free Nalu peripheral nerve stimulation system with a wearable power disc and eight-contact lead. Postmarket COMFORT trial evidence is distinct from 510(k) clearance."
modality: "Peripheral nerve"
website: "https://www.accessdata.fda.gov/cdrh_docs/pdf18/K183579.pdf"
axis: ["peripheral-nerve"]
function: ["stimulation"]
regulatory: "fda-cleared"
origin: "US"
tags: ["peripheral nerve stimulation", "wireless", "Boston Scientific"]
draft: false
---

# Nalu neurostimulation system PNS

Nalu pairs a battery-free implanted stimulator and peripheral lead with a rechargeable external Therapy Disc. The FDA technical comparison describes the hardware; COMFORT separately tests PNS added to conventional medical management.

Company brief: [Nalu Medical, Inc.](/companies/67-nalu-medical-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Nalu Neurostimulation System for Peripheral Nerve Stimulation: miniature implanted pulse generator, leads, externally worn Therapy Disc, trial system, clinician programmer and patient remote [1] |
| Manufacturer | Nalu Medical, Inc., Carlsbad, California, as listed in the FDA record [1]. Boston Scientific confirmed its acquisition of Nalu Medical in a March 19, 2026 account [6]. |
| Interface class | Wirelessly powered implanted peripheral nerve stimulator with lead electrodes [1] |
| Origin | Commercial FDA-cleared device; 510(k) K183579 [1] |
| First demonstrated |  |
| First human implant |  |
| Species studied | Human [1] |
| Regulatory status | 510(k) K183579 cleared March 29, 2019; later 510(k) K232415 decision 08/21/2024, substantially equivalent. Class II, product code GZF [1][2] |
| Function | Peripheral nerve stimulation for severe intractable chronic pain of peripheral nerve origin, not for craniofacial pain [1] |
| Target tissue | Peripheral nerves [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Lead with eight cylindrical electrodes at the distal end, available integrated with the IPG or connected through ports [1] |
| Array layout |  |
| Electrode count | 8 per lead; single or dual lead configurations [1] |
| Pitch | 4.0 mm electrode spacing [3] |
| Electrode lengths | Individual electrode 3.0 mm; electrode array 52 mm; lead diameter 1.30 mm; lead length 40 cm or 60 cm [3] |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation | Pellethane 2363-55D insulation body (a polyurethane), multilumen tube cable [3] |
| Insertion method |  |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | 12.25 mm2 per electrode [3] |
| Electrode material | Pt/Ir electrodes, polyurethane insulation [1] |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality |  |
| Sampling rate |  |
| Stimulation capability | Subject device column of the FDA comparison table: pulse frequency 2 to 1500 Hz (footnoted as available in a predicate-family system, so read as a labeled capability range), pulse width 12 to 1000 µs, output current 0 to 10.2 mA into 300 ohms, output voltage 0 to 3.1 V (300 ohms), 0 to 5.1 V (500 ohms), 0 to 8.2 V (800 ohms) [3] |
| Charge injection limit |  |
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
| Onboard electronics | Ceramic hermetic IPG enclosure with feedthrough and printed circuit board, polyurethane-encapsulated wires and silicone overmold [1] |
| Data path | Therapy Disc powers and commands the implant by RF; the clinician programmer runs on an Android tablet over Bluetooth Low Energy [1] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power | Implant has no battery in the description read; the externally worn Therapy Disc holds a rechargeable lithium-ion battery and is held by an adhesive clip or belt [1] |
| Thermal management |  |
| Packaging and hermeticity | Implant housing silicone with Pellethane 2363-55D over a ceramic hermetic enclosure; IPG 28 x 11 x 4.9 mm [1, 3] |
| MRI compatibility | Manufacturer MRI safety sheet (MA-000105 Rev A): intro text says whole-body scans at 1.5 T; its conditions table lists 1.5 T or 3.0 T, cylindrical scanner, stimulation OFF, no external devices, 20 T/m maximum spatial gradient, 200 T/m/s slew rate, first level controlled SAR (10 W/kg partial body, 3.2 W/kg head), scans up to 15 minutes, with head and extremity transmit/receive coils only. Artifact about 10 mm from the implant (gradient echo, 3 T) in non-clinical testing [4] |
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
| Indications | Adults with severe intractable chronic pain of peripheral nerve origin, as sole agent or adjunct; trial devices for no more than 30 days [1] |
| Trials and registries |  |
| Primary outcomes |  |
| Key limitations | The 510(k) evaluates substantial equivalence [1]. COMFORT is separate postmarket clinical evidence: adjunctive PNS was compared with conventional medical management, not blinded sham stimulation [5]. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths |  |
| Limitations |  |
| Scaling constraints |  |

## Version boundary

Description is from K183579 (2019). K232415 (decision August 21, 2024) is the latest record cited. Its specifications remain unverified. A separate Nalu spinal cord stimulation clearance (K233801) is not covered.

## References

1. [FDA 510(k) clearance and summary, K183579](https://www.accessdata.fda.gov/cdrh_docs/pdf18/K183579.pdf).
2. [FDA 510(k) record, K232415](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=K232415).
3. FDA 510(k) summary within K183579 (Nalu Medical), substantial equivalence comparison table, subject device column. [FDA PDF](https://www.accessdata.fda.gov/cdrh_docs/pdf18/K183579.pdf)
4. [Nalu MRI Safety Information, MA-000105 Rev A](https://nalumed.com/wp-content/uploads/2024/11/MA-000105-Rev-A.pdf). Manufacturer document; the sheet's intro (1.5 T) and conditions table (1.5 T or 3.0 T) differ, both shown.
5. [COMFORT randomized study, three- and six-month results, Figure 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC12303579/).
6. [Boston Scientific, acquisition of Nalu Medical, March 19, 2026](https://news.bostonscientific.com/nalu-medical-acquisition-chronic-peripheral-nerve-pain).
