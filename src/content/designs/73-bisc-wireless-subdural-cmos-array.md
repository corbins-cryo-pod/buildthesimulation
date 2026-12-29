---
title: "BISC wireless subdural CMOS array"
order: 73
pubDate: 2026-10-07
updatedDate: 2026-12-29
device_id: "BTSD-ACAD-0050"
interface_class: "ecog"
status: "preclinical"
last_updated: 2026-12-29
description: "A wireless cortical chip with 65,536 physical electrodes and a selectable subset of up to 1,024 simultaneous channels. Published pig and non-human-primate recordings, December 2025."
modality: "Cortical surface"
website: "https://www.nature.com/articles/s41928-025-01509-9"
axis: ["cortex"]
function: ["recording"]
form: ["film", "array"]
origin: "US"
tags: ["CMOS", "wireless", "subdural", "ECoG", "Columbia", "high density"]
draft: false
---

# BISC wireless subdural CMOS array

A mechanically flexible micro-ECoG chip that combines electrodes, signal processing, wireless data telemetry and wireless power on one CMOS substrate. Jung and colleagues' Nature Electronics paper was published on 8 December 2025. The primary affiliations include Columbia University's electrical engineering and computer science departments, with other US collaborators.

The [Columbia University, Shepard lab](/companies/45-columbia-shepard-optical-and-electrical-interfaces/) links BISC and the distinct SCOPe optical family. Wireless electrical recording here does not establish a wireless optical SCOPe configuration.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | BISC wireless subdural CMOS array [1] |
| Manufacturer | Academic research device; Columbia University electrical engineering and computer science with US collaborators [1] |
| Interface class | Subdural flexible CMOS micro-ECoG chip, wireless power and data |
| Origin | Jung, Zeng and colleagues, Nature Electronics [1] |
| First demonstrated | 8 December 2025 [1] |
| First human implant | None; no human implantation or clinical efficacy shown [1] |
| Species studied | Pig and behaving non-human primate [1] |
| Regulatory status | Research device; no clearance |
| Function | Recording and stimulation circuitry on chip; therapeutic stimulation not shown [1, 2] |
| Target tissue | Somatosensory, motor and visual cortex, below the dura [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Single CMOS substrate with electrodes, processing and wireless telemetry [1] |
| Array layout | 256 × 256 array [1] |
| Electrode count | 65,536 recording electrodes; up to 1,024 simultaneously selectable channels; 256 channels used in Figures 2 and 3 [1, 3, 4] |
| Pitch | 26.5 × 29 µm center to center; active array footprint 6.8 × 7.4 mm [1, Fig. 1d–e]. |
| Electrode lengths |  |
| Shank width and thickness | No penetrating shank; die envelope 12 × 12 mm and total passivated thickness less than 50 µm [1] |
| Tip and exposed site geometry | Square, 14 × 14 µm TiN surface electrodes; no penetrating tip [1, Fig. 1e]. |
| Contact coating | Titanium nitride [2] |
| Insulation | 2.5 µm front polyimide and 10 µm rear parylene C [1, Methods]. |
| Insertion method | Placed below the dura [1] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | \*196 µm²\* projected area (14 × 14 µm); does not measure microscopic TiN surface area [1, Fig. 1e]. |
| Electrode material | Titanium nitride (TiN) [2] |
| Impedance (with measurement frequency) | 205 kΩ magnitude at 1 kHz on a 14 × 14 µm TiN site, bench EIS [1, Extended Data Fig. 1a]. |
| Noise floor or SNR | Input-referred bench noise (10 Hz–4 kHz, mean ± SD): 7.68 ± 3.11 µV RMS in 256-channel mode; 16.51 ± 6.85 µV RMS in 1,024-channel mode [1, Extended Data Fig. 1f]. |
| Recording modality | Micro-ECoG; porcine somatosensory-evoked potentials and primate motor activity [3, 4] |
| Sampling rate | 33.9 kS/s per channel with 256 channels (Figs. 2–3); 8.475 kS/s per channel with 1,024 [1, 3, 4]. |
| Stimulation capability | The smallest stimulation group contains four contacts in a 2 × 2 square. Groups can combine into a single electrode spanning up to 65,536 contacts. [Stimulation architecture, p. 13](https://bioee.ee.columbia.edu/wp-content/uploads/2025/12/s41928-025-01509-9.pdf#page=13) |
| Charge injection limit |  |
| Reference and ground | The amplifier can use column references or the global counterelectrode. The experiments used the latter as chip ground [1, Methods]. |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Pial surface beneath the dura; porcine somatosensory and primate motor/visual cortex experiments [1]. |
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
| Onboard electronics | Analog front end for recording and stimulation, inductive power link, bidirectional transceiver and controller [2] |
| Data path | Wireless link to an external relay headstage, HDMI to a computer-controlled processor module [2] |
| Telemetry bandwidth | 108.48 Mbit/s uplink and 54.24 Mbit/s downlink (link data rates, not raw neural throughput) [1, Fig. 1b and Methods]. |
| Sampling rate | 33.9 kS/s per channel with 256 channels; 8.475 kS/s per channel with 1,024 [1]. |
| Power | Inductive wireless power from the external relay; reported implant consumption below 64 mW [1, 2]. |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors | No implant connector; HDMI cable connects the external relay headstage and processor [1, Fig. 1b]. |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield |  |
| Stability over time |  |
| Longevity | Up to two weeks in pigs and two months in behaving non-human primates [1] |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations | Decoding of stimulation location in pig; wrist-velocity prediction in a reaching primate [3, 4] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | None |
| Preclinical cohort | Pigs and non-human primates [1] |
| Follow-up duration | Two weeks (pig) and two months (primate) [1] |
| Indications |  |
| Trials and registries |  |
| Primary outcomes | Reliable chronic recordings across cortices [1] |
| Key limitations | Motor-feature prediction in a trained primate is not assistive-device control in a paralyzed person; electrode geometry is reported in the full paper; not an externally validated as-built layout [1] |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Very high site count on a wireless chip less than 50 µm thick [1] |
| Limitations | Only a subset of up to 1,024 channels recorded at once; external relay needed [1, 2] |
| Scaling constraints |  |

## Physical sites versus channels

The chip has 65,536 physical electrodes in a 256 × 256 array. Groups of four share a front end, giving 16,384 circuit pixels. The reported streaming modes are 256 channels at 33.9 kS/s per channel or 1,024 channels at 8.475 kS/s per channel. Neither mode streams all physical sites [1].

The full primary paper gives a 12 × 12 mm envelope less than 50 µm thick, placement below the dura, 14 × 14 µm titanium-nitride (TiN) electrode faces, and center pitches of 26.5 and 29 µm along the two axes [1, 2]. The pitch is not an average of the two directions.

## Wireless system

The implant includes an analog front-end for recording and stimulation, an inductive wireless-power link, a bidirectional wireless transceiver and a controller. An external relay headstage provides power and communication outside the body, with an HDMI connection to a processor module. The processor is computer-controlled.

"Wireless implant" describes the link across the body boundary, not the absence of external equipment or cables. Figure 1's stimulation circuitry does not, by itself, establish a therapeutic stimulation outcome.

## What was shown

The abstract reports reliable chronic recordings for up to two weeks in pigs and two months in behaving non-human primates, covering somatosensory, motor and visual cortices. Those are the durations demonstrated here, not years of implant survival.

Figure 2 shows porcine somatosensory-evoked potentials recorded from 256 channels at 33.9 kS/s and decoding of stimulation location. Figure 3 shows a behaving non-human primate reaching to grab a wand, with cortical activity used to predict wrist velocity. That example also uses 256 channels at 33.9 kS/s. The maximum 1,024-channel capability should not be substituted for the actual subset used in each result.

Motor-feature prediction during a trained reach is not the same as a paralyzed person controlling an assistive device. No human implantation or clinical efficacy is demonstrated in the abstract and figures used here.

## Limits and model status

This entry uses the peer-reviewed 2025 paper rather than treating the earlier preprint as a separate hardware device. It keeps physical electrode count, simultaneous channel capacity and example recording subset distinct.

The [shared viewer](#device-microscope) shows all 65,536 sites. A 32 × 32 window represents one dense recording selection. Each quartet shares a pixel amplifier. A 16 × 16 selection of amplifiers reads one or all four sites per pixel. The model uses a flat 48 µm section, with estimated lip depth and field placement. The reference strip and circuit regions follow Figure 1d. Individual reference openings, antenna routing, external relay hardware and cortical curvature remain unresolved. Recorded porcine sensory responses were triggered by external peripheral stimulation, not demonstrated therapeutic stimulation by the implanted chip. Chronic tissue and material reliability beyond the stated pig and primate durations are not established here.

## References

1. Jung T, Zeng N, et al. [A wireless subdural-contained brain-computer interface with 65,536 electrodes and 1,024 channels](https://www.nature.com/articles/s41928-025-01509-9). Primary paper, 8 December 2025. [Full primary PDF](https://sld.cs.columbia.edu/pubs/jung_nature25.pdf), implant form factor, ASIC design and Figure 1.
2. [Figure 1: implant and relay station](https://www.nature.com/articles/s41928-025-01509-9/figures/1). Circuit blocks, wireless link, TiN contacts and external equipment.
3. [Figure 2: porcine somatosensory recording](https://www.nature.com/articles/s41928-025-01509-9/figures/2).
4. [Figure 3: motor-cortex recording in a behaving non-human primate](https://www.nature.com/articles/s41928-025-01509-9/figures/3).

## Source notes

The full fabrication and implantation methods are not reproduced from the accessible abstract and captions.
