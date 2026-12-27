---
title: "Neuropixels 1.0 NHP long-shank probe"
order: 85
pubDate: 2026-10-07
updatedDate: 2026-12-27
device_id: "BTSD-ACAD-0057"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "The 45 mm Neuropixels 1.0 NHP Long records on 384 of 4,416 sites at a time. Macaque and acute human studies report different shank thicknesses."
modality: "Intracortical"
website: "https://www.nature.com/articles/s41593-025-01976-5"
axis: ["cortex", "deep-brain"]
function: ["recording"]
form: ["probe"]
tags: ["Neuropixels", "intracortical", "silicon", "macaque", "imec", "NHP Long", "intraoperative"]
draft: false
---

# Neuropixels 1.0 NHP long-shank probe

Trautmann and colleagues described this 45 mm probe in macaques in 2025. A [January 2026 preprint](https://arxiv.org/abs/2601.09912) by Brown and colleagues reports intraoperative recordings in humans with the NHP Long. The macaque study provides the technical values below unless a row specifies the human study.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Neuropixels 1.0 NHP, 45 mm long-shank probe |
| Manufacturer | Designed and fabricated with imec (130 nm silicon-on-insulator CMOS); academic team from Columbia, Stanford, Berkeley, Caltech, Janelia and others. Not a commercial release specification |
| Interface class | Penetrating silicon CMOS recording probe |
| Origin | Trautmann and colleagues; Nature Neuroscience 2025 |
| First demonstrated | 2025 technical report |
| First human implant | The January 14, 2026 preprint reports acute use during surgery. The date of the first insertion is unverified. |
| Species studied | Rhesus macaques (Macaca mulatta) and humans |
| Regulatory status | Research use during neurosurgery. The human study establishes neither chronic implantation nor marketing authorization. |
| Function | Acute extracellular recording, programmable selection of 384 channels from 4,416 sites |
| Target tissue | Macaque visual and motor cortex, basal ganglia and temporal face patches to about 42 mm. Human targets included hippocampus, cingulate cortex and superior frontal sulcus. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Rigid silicon shank with CMOS base, flexible PCB and headstage |
| Array layout | Linear shank, two sites per 20 µm; twelve switchable banks (eleven of 384 sites plus a half-sized bank at the shank-base junction) |
| Electrode count | 4,416 recording sites; 384 simultaneously recorded channels |
| Pitch | 20 µm row spacing. Brown et al. specify 103 µm column spacing in Figure 1. |
| Electrode lengths | Shank 45 mm long. Monolithic silicon piece 54 mm long including base |
| Shank width and thickness | Macaque report, 125 × 90 µm. Human report, 125 × 122 µm ([Fig. 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC12869377/)). The papers do not establish whether a design change accounts for the difference. |
| Tip and exposed site geometry | 20 degree top-plane chisel taper, mechanically ground to a 25 degree side-plane bevel for reported data. Large tip reference electrode on the shank tip |
| Contact coating | Titanium nitride sites |
| Insulation | Insulation material and thickness not reported in the reviewed text |
| Insertion method | Inserted through dura, with a blunt guide tube under gentle compression for superficial recordings and a sharp penetrating guide tube for deeper ones. Mechanical sharpening with a modified pipette microgrinder |
| Anchoring and fixation | Acute recordings in a recording chamber; no chronic anchoring. Multi-probe sessions used one chamber with nonparallel trajectories |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | 12 × 12 µm (144 µm²) per site, geometric |
| Electrode material | Titanium nitride on a silicon CMOS shank |
| Impedance (with measurement frequency) | Approximately 150 kΩ at 1 kHz (the extracted text prints a plus-minus sign before 150 kΩ; read as approximate) |
| Noise floor or SNR | Mean input-referred AP noise 5.7 µV (Methods, “Probe design and recording system”). Bank-specific noise maps are separate measurements. |
| Recording modality | Extracellular spikes and local field potentials (10-bit resolution); raw 384-channel traces shown from macaque motor cortex |
| Sampling rate | AP 30 kS/s and LFP 2.5 kS/s; both 10-bit per Methods. |
| Stimulation capability | Recording only |
| Charge injection limit |  |
| Reference and ground | Tip electrode, external chamber wire or stainless-steel guide tube, depending on the experiment (Methods). |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Macaque brain; targets from superficial to about 42 mm deep |
| Insertion trauma and BBB disruption | Dura penetration and acute shank insertion with guide tubes. Insertion injury is not quantified in the reviewed text; tip bevel is meant to reduce dimpling and tissue damage |
| Vascular disruption risk |  |
| Micromotion sensitivity | Repeated penetrations in the same location showed no clear decline in neurons recorded over up to 23 sessions per probe. Rapid drift was uncommon with careful preparation. Unstable sessions typically came from not placing gentle pressure on the dura with a guide tube |
| Gliosis and encapsulation | Not assessed. Acute recordings |
| Neuron loss near sites | Not assessed |
| Foreign-body response mitigation | Bevelled tip, guide tube placement and stress-compensated thick shank |
| Typical failure modes | Shank bending from internal stress required stress compensation. Resistance when transiting dura is harder with many probes. Yields may scale less than linearly with many probes inserted in a small region |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | Same signal-conditioning circuits as Neuropixels 1.0: 384 low-noise channels with programmable gain and 10-bit resolution, 130 nm SOI CMOS, with wider shank wires and power wires and larger decoupling capacitors |
| Data path | Base on a 2 x 40 mm flexible PCB into a ZIF connector on a 15 x 16 mm2, 900 mg headstage, then PXIe controller; SpikeGLX |
| Telemetry bandwidth | Not applicable: wired |
| Sampling rate | AP 30 kS/s and LFP 2.5 kS/s; both 10-bit per Methods. |
| Power | Not given beyond the base electronics, headstage, cable and PXIe system being identical to Neuropixels 1.0 |
| Thermal management |  |
| Packaging and hermeticity | Acute use only. No hermetic chronic packaging described |
| MRI compatibility |  |
| Surgical complexity | Craniotomy and dura penetration through guide tubes in monkeys, reaching 42 mm for deep targets. The human team used sterilizable custom insertion tools and temporary intraoperative recordings. |
| Output connectors | Flex PCB to a ZIF headstage, twisted-wire cable to the PXIe controller (Methods). |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield | Single-probe sessions record thousands of neurons across multiple visual areas. Face-patch session: 1,127 units (622 single, 505 multi-unit). Six and seven probes together yielded 1,012 and 783 neurons |
| Chronic yield | Not applicable. Acute probe |
| Stability over time | No clear decline in neuron count over up to 23 successive sessions in the same location |
| Longevity | Each probe reused for up to 23 successive acute sessions |
| Revision and explant experience | Not applicable: acute use only |
| Adverse events | Reported failure modes are bending stress and dura resistance, with no tissue-damage rate stated in the reviewed text |
| Notable demonstrations | Multi-area macaque recording with programmable sites, motor-cortex sulcal and deep targets, IT face patches, and up to seven probes together |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | Nine patients enrolled during epilepsy surgery, tumor resection or deep brain stimulation surgery. The probe recorded only during surgery. |
| Preclinical cohort | Rhesus macaques; monkeys T and H (11 and 16 kg) named for part of the work. Other experiments are reported in the paper per study |
| Follow-up duration | Acute sessions of hours; probes reused over up to 23 sessions |
| Indications | Research recordings during clinically indicated surgery and in macaque experiments |
| Trials and registries | Macaque studies had local animal ethics approvals. The [human preprint](https://pubmed.ncbi.nlm.nih.gov/41647225/) describes intraoperative research. |
| Primary outcomes | The macaque study established high-yield recordings across multiple areas. Brown et al. reported acute human recordings from surface and deep structures without breakage or adverse events. |
| Key limitations | Acute only; shank length is a handling and insertion risk; yield per probe falls when many probes are packed |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | 4,416 sites on one shank with long reach; flexible site selection; multi-probe scaling |
| Limitations | Thick rigid shank; dura resistance; bending from stress; fabrication by stitched CMOS reticles |
| Scaling constraints | Many probes in one chamber may give less than linear yield; only 384 of 4,416 sites record at once |

## References

- Brown et al. [High-Density Multi-Depth Human Recordings Using 45 mm Long Neuropixels Probes](https://pmc.ncbi.nlm.nih.gov/articles/PMC12869377/). [Preprint, January 14, 2026](https://arxiv.org/abs/2601.09912).

- Trautmann EM et al. [Neuropixels 1.0 NHP](https://www.nature.com/articles/s41593-025-01976-5). Nature Neuroscience 2025. Full text: [PMC12229894](https://pmc.ncbi.nlm.nih.gov/articles/PMC12229894/).

Related: [macaque recording experiments](/applications/86-neuropixels-nhp-macaque-recordings-2025/).

Stitching note: reticle boundaries overlap to preserve electrical continuity, with locally narrower metal wires in stitching regions. The mask design has a 5 mm tip segment, two 20 mm middle segments and a base segment, which describe fabrication rather than extra length. These fabrication segments do not specify the interior geometry of the sealed package.
