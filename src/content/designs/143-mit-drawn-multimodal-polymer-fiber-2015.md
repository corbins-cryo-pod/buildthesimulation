---
title: "MIT thermally drawn multimodal polymer fiber, 2015"
order: 143
pubDate: 2026-10-07
updatedDate: 2026-11-30
device_id: "BTSD-ACAD-0084"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-11-30
description: "All-polymer fibers integrate optical waveguides, conductive-polymer electrodes and fluidic channels. Two published cross-section designs precede the distinct 2021 hydrogel-hybrid assembly."
modality: "Intracortical"
website: "https://www.nature.com/articles/nbt.3093"
axis: ["cortex"]
function: ["recording", "stimulation", "bidirectional"]
form: ["fiber"]
origin: "US"
tags: ["intracortical", "optogenetics", "microfluidic", "MIT"]
draft: false
---

# Thermally drawn multimodal polymer fiber

Canales, Jia and colleagues' 2015 paper reports flexible polymer probes made by drawing a macroscopic preform into a fiber that preserves its internal arrangement. The publisher supplement identifies the MIT Department of Materials Science and Engineering, Research Laboratory of Electronics and Simons Center for the Social Brain.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Thermally drawn multimodal polymer fiber (Designs I and II) [1] |
| Manufacturer | Academic research device; MIT Materials Science and Engineering, Research Laboratory of Electronics, Simons Center for the Social Brain [4] |
| Interface class | Intracortical polymer fiber with light, electrical and fluidic channels |
| Origin | Canales, Jia and colleagues, Nature Biotechnology 2015 [1] |
| First demonstrated | 2015 [1] |
| First human implant | None |
| Species studied | Mouse [1] |
| Regulatory status | Research device; no clearance |
| Function | Optical delivery, electrical recording and fluid injection [1] |
| Target tissue | Mouse brain (medial prefrontal cortex in the linked study) [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Design I: polycarbonate core, COC cladding, two conductive-polyethylene electrodes, two fluidic channels; Design II: four electrodes around a central channel with light in an outer ring [2] |
| Array layout |  |
| Electrode count | Two (Design I) or four (Design II) conductive-polyethylene electrode regions [2] |
| Pitch |  |
| Electrode lengths |  |
| Shank width and thickness | Scale bars only; no universal shaft diameter [2] |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation |  |
| Insertion method | Implanted in mouse; backend connected externally [4] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material | Conductive polyethylene composite (not the tin of fiber 144) [1] |
| Impedance (with measurement frequency) | Design I: 0.5–2.5 MΩ at 1 kHz; distinct Design II: 3–5 MΩ at 1 kHz. Do not replace either range with a nominal mean. [Source: Canales et al. · Nature Biotechnology (2015)](https://www.nature.com/articles/nbt.3093). |
| Noise floor or SNR |  |
| Recording modality | Optoelectrophysiology through two months after implantation (Figure 2) [3] |
| Sampling rate | Approximately 50 kS/s with 0.3–5 kHz signal filtering in the research electrophysiology system. [Source: Canales et al. · Nature Biotechnology (2015)](https://www.nature.com/articles/nbt.3093). |
| Stimulation capability |  |
| Charge injection limit |  |
| Reference and ground |  |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Rodent brain, including mouse medial prefrontal cortex. Electrical sensing, illumination and fluid delivery coexist at the fiber tip. [Source: Canales et al. · Nature Biotechnology (2015)](https://www.nature.com/articles/nbt.3093). |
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
| Onboard electronics |  |
| Data path | External: copper wires with silver paint to a PCB, fluidic tubing and an optical ferrule; not wireless [4] |
| Telemetry bandwidth |  |
| Sampling rate | Approximately 50 kS/s with 0.3–5 kHz signal filtering in the research electrophysiology system. [Source: Canales et al. · Nature Biotechnology (2015)](https://www.nature.com/articles/nbt.3093). |
| Power |  |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors | PCB, fluidic tubing and optical ferrule (Supplementary Figure 16) [4] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield |  |
| Stability over time |  |
| Longevity | Two months of optoelectrophysiology in design I [3] |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations | Optical loss 2.7 dB/cm (design I) and 1.6 dB/cm (design II); injections at 1-100 nl/s including 90° bending at 4 mm radius, n = 3 (Supplementary Figures 1 and 2) [4] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | None |
| Preclinical cohort | Mouse study with recording, optogenetic stimulation and drug delivery [1] |
| Follow-up duration | Two months [3] |
| Indications |  |
| Trials and registries |  |
| Primary outcomes | Integrated recording, stimulation and drug perturbation in one fiber [1] |
| Key limitations | Main article subscription-restricted; no stability beyond two months, human use or clinical decoder [1] |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Three functions in one drawn fiber [1] |
| Limitations | Wired external backend; composite electrodes [4] |
| Scaling constraints |  |

## Published architectures

Figure 1 shows two all-polymer cross-sections. Design I combines a central polycarbonate optical core, cyclic olefin copolymer cladding, two conductive-polyethylene electrode regions and two hollow fluidic channels. Design II places four conductive-polyethylene electrode regions around a central channel, with light guided in an outer ring. These are variants within one hardware family, not two independent cohorts.

The paper's images give scale bars, not a universal implanted shaft diameter. No exact cross-section reconstruction is supplied here. Conductive polyethylene is a polymer composite, not the tin-wire electrode material of the [separate multielectrode fiber](/devices/144-mit-drawn-tin-multielectrode-fiber-2015/).

## Functions and backend

- Light delivery, electrical recording and fluid injection are integrated within the same fiber.
- Supplementary Figure 1 reports optical losses of 2.7 dB/cm for design I and 1.6 dB/cm for design II. These are reported measurements for these designs, not a general value for every drawn fiber.
- Supplementary Figure 2 demonstrates injections at 1, 10, 20, 50, 80 and 100 nl/s, including 90-degree bending at a 4 mm curvature radius, with n = 3.
- Supplementary Figure 16 shows electrodes exposed through cladding removal, copper-wire connections made with silver paint, a PCB, fluidic tubing and an optical ferrule. The assembly is externally connected, not a wireless implant.

## Demonstrated use and limits

The [linked mouse study](/applications/145-mit-fiber-mouse-recording-optogenetics-2015/) reports recording, optogenetic stimulation and drug delivery. Published Figure 2 shows design I optoelectrophysiology through two months after implantation; it does not establish indefinite stability, human use or a clinical decoder.

The [2021 hydrogel-hybrid probe](/devices/79-hydrogel-hybrid-multifunctional-fiber-probe/) combines separate functional fibers in a hydrogel matrix. That later assembly is distinct from this 2015 drawn polymer cross-section. Neither the 2021 collective connectorization limit nor its six-month result is transferred to this hardware.

## References

1. [2015 paper and abstract](https://www.nature.com/articles/nbt.3093).
2. [Figure 1: both cross-sections and characterization](https://www.nature.com/articles/nbt.3093/figures/1).
3. [Figure 2: two-month optoelectrophysiology and drug perturbation](https://www.nature.com/articles/nbt.3093/figures/2).
4. [Publisher supplement: affiliations, fluidics and backend](https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fnbt.3093/MediaObjects/41587_2015_BFnbt3093_MOESM28_ESM.pdf).

The full main article is subscription-restricted in the inspected publisher page. This entry uses the accessible abstract, figure captions and complete supplement; no missing methods or dimensions are filled from an unofficial mirror.
