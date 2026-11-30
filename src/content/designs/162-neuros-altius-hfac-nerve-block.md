---
title: "Neuros Altius HFAC nerve block"
order: 162
pubDate: 2026-10-08
updatedDate: 2026-11-30
device_id: "BTSD-FDA-0013"
interface_class: "pni"
status: "human"
last_updated: 2026-11-30
description: "FDA-approved implanted nerve cuff system that blocks pain from an amputated limb with 5 or 10 kHz alternating current, approved August 2024. Values come from the FDA summary of safety and effectiveness."
modality: "Peripheral nerve"
website: "https://www.fda.gov/medical-devices/recently-approved-devices/altius-direct-electrical-nerve-stimulation-system-p230020"
axis: ["peripheral-nerve"]
function: ["stimulation"]
form: ["cuff"]
regulatory: "fda-approved"
origin: "US"
tags: []
draft: false
---

# Neuros Altius HFAC nerve block

Altius delivers high-frequency alternating current through a bipolar cuff proximal to the amputated nerve terminus. The hardware reference is the medium cuff, and the clinical result is the prespecified QUEST endpoint rather than an assumed conduction-block threshold.

Company brief: [Neuros Medical, Inc.](/companies/61-neuros-medical-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Neuros Medical Altius Direct Electrical Nerve Stimulation System: implanted pulse generator, one or two cuff electrodes with leads, battery charger, patient controller and programmer wand [1][2] |
| Manufacturer | Neuros Medical, Inc., Aliso Viejo, California [1][2] |
| Interface class | Implanted nerve cuff electrode delivering high-frequency alternating current to a peripheral nerve [1][2] |
| Origin | Commercial FDA-approved device, PMA P230020; pivotal QUEST IDE trial G130203 [2] |
| First demonstrated | QUEST subjects were treated between October 9, 2014 and September 13, 2021 [2] |
| First human implant |  |
| Species studied | Human [2] |
| Regulatory status | PMA P230020 approved August 26, 2024 [1] |
| Function | High-frequency alternating current (HFAC) nerve block to reduce chronic phantom and residual lower limb post-amputation pain [1][2] |
| Target tissue | Target peripheral nerve proximal to the amputation terminus in the amputated leg [1][2] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Self-sizing silicone nerve cuff wrapped around the nerve, with a lead tunneled to the IPG [2] |
| Array layout | Cuff sizes 4, 6 and 9 mm minimum diameter; the IPG has two independent channels, A and B [2] |
| Electrode count | Two bands per cuff; the system may connect one or two cuffs. [2] |
| Pitch | Electrode band spacing 5 mm (4 mm cuff), 7 mm (6 mm cuff), 11 mm (9 mm cuff) [2] |
| Electrode lengths | Cuff width 15, 20 and 28 mm for the 4, 6 and 9 mm cuffs, per the SSED table [2] |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation | Silicone rubber cuff [2] |
| Insertion method |  |
| Anchoring and fixation | Cuff wraps the nerve; lead retention force of 15 N with set screws engaged (acceptance criterion) [2] |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material |  |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality |  |
| Sampling rate |  |
| Stimulation capability | Voltage-controlled HFAC at 5 kHz or 10 kHz on two independent channels with IS-1 connector ports [2] |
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
| Onboard electronics | Implanted rechargeable IPG, about 68.5 mm high, 47.0 mm wide and 11.0 mm thick, typically placed in the abdomen [2] |
| Data path | Wireless links: programmer wand up to 3.5 cm, patient controller up to 5 cm, battery charger up to 2.5 cm (bench acceptance criteria) [2] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power | Rechargeable lithium-ion battery charged wirelessly by an external charger; bench testing demonstrated a 10-year life at typical settings [2] |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility | Manufacturer patient manual: safety of MRI with the Altius System has not been tested or evaluated. If an MRI is needed, the entire Altius System must be explanted first; scanning with the IPG in place may cause severe patient injury, death or device damage, with possible dislodgement or heating of the IPG or cuff electrodes [3] |
| Surgical complexity | Cuff placement on the target nerve, lead tunneling and an abdominal IPG pocket [1][2] |
| Output connectors | Standard IS-1 connector ports; a silicone port plug is used when only one electrode is implanted [2] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield |  |
| Stability over time |  |
| Longevity | 10-year battery life at typical use per bench testing [2] |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations |  |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | QUEST: 183 subjects underwent implant surgery (safety population); 180 in the full analysis set; the demographics table lists 85 Test and 85 Control (170), which does not match the 180 stated, so the figures are not reconciled here; 34 investigational sites [2] |
| Preclinical cohort |  |
| Follow-up duration |  |
| Indications | Aid in the management of chronic intractable phantom and residual lower limb post-amputation pain in adult amputees [2] |
| Trials and registries | QUEST, IDE G130203: multicenter, prospective, randomized, double-blinded, active-sham controlled [2] |
| Primary outcomes | QUEST primary analysis: 21/85 (24.7%) active versus 6/85 (7.1%) sham participants achieved ≥50% pain reduction at 30 minutes in ≥50% of sessions during months 1–3. Absolute difference 17.6 percentage points (95% CI 7.0–28.3); one-sided p=0.002 [2]. |
| Key limitations | The endpoint describes a threshold across repeated pain-treatment sessions, not a universal probability of blocking an axon. The indication concerns lower-limb post-amputation pain [1][2]. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Rechargeable IPG with three cuff sizes [2] |
| Limitations |  |
| Scaling constraints |  |

## Version boundary

One approved configuration is described: IPG with two channels and 4, 6 or 9 mm cuffs.

## References

1. [FDA overview, Altius Direct Electrical Nerve Stimulation System, P230020](https://www.fda.gov/medical-devices/recently-approved-devices/altius-direct-electrical-nerve-stimulation-system-p230020).
2. [FDA summary of safety and effectiveness data, P230020](https://www.accessdata.fda.gov/cdrh_docs/pdf23/P230020B.pdf).
3. [Altius Patient Manual LB-0196 Rev C](https://www.neurosmedical.com/instructions-for-use/). Manufacturer document, hosted on the manufacturer's instructions-for-use page.
