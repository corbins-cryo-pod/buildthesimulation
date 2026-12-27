---
title: "StairMed WRS02 256-channel wireless BCI"
order: 181
pubDate: 2026-10-08
updatedDate: 2026-12-27
device_id: "BTSD-STUP-0008"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "StairMed presented WRS02 as a 256-channel wireless implant in December 2025. Reports disagree on the model name for the 2026 registration study."
modality: "Intracortical"
website: "https://www.stairmed.com/"
axis: ["cortex"]
function: ["recording"]
form: ["film"]
regulatory: "investigational"
origin: "China"
tags: ["StairMed", "wireless", "WRS02", "WRS01"]
draft: false
---

# StairMed WRS02 256-channel wireless BCI

StairMed introduced WRS02 in December 2025 as a 256-channel successor to the [early 64-channel system](/devices/178-stairmed-wrs-ultraflexible-wireless-bci/). [Shanghai’s November 2026 report](https://www.shanghai.gov.cn/nw15343/20261126/729b11e5e6524b4d84d28e4eb5fcec20.html) uses WRS01 for a 256-channel registration system. The channel count alone cannot identify the model used in a particular patient.

Company brief: [StairMed](/companies/12-stairmed-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | StairMed WRS02, named in the December 2025 launch coverage as a second-generation wireless implant [1, 2, 5] |
| Manufacturer | Shanghai StairMed Technology Co., Ltd. (上海阶梯医疗科技有限公司) [1] |
| Interface class | Invasive wireless BCI; the Chinese reports call it an upgrade of the high-throughput wireless invasive WRS01 [2]. Electrode details for WRS02 are not restated in the sources read |
| Origin | StairMed, with Huashan Hospital as the clinical partner of the earlier WRS01 trials [2] |
| First demonstrated | Launched at the 2025 BCI Conference in Shanghai on December 4, 2025 [1]. A trade report of company disclosures says the 256-channel WRS02 was implanted in early 2026 and its brain-control function verified [3] |
| First human implant | Early 2026 per a secondary trade report of company disclosures [3]. As of December 18, 2025 a STAR Market Daily report said the first prospective WRS02 clinical trial was planned soon [2] |
| Species studied | Human |
| Regulatory status | Investigational. The WRS01 system is in NMPA's innovative-device special review since November 2025 [1, 3]; no source read states a separate regulatory status for WRS02. No market approval |
| Function | Records neural signals and decodes motor intent for cursor and device control; the company says it connects to more devices and offers smoother control than WRS01 [1] |
| Target tissue | Near the motor cortex per the trade report [3] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Ultra-flexible electrodes implanted through minimally invasive surgery near the motor cortex, with a wireless implant [3] |
| Array layout |  |
| Electrode count | 256 reported channels [1–3, 5]. The number of physical contacts and the number of simultaneous independent channels remain unverified. |
| Pitch |  |
| Electrode lengths |  |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation |  |
| Insertion method | Minimally invasive surgery [3]; steps not reported |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material |  |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality | Single-neuron signals collected with ultra-flexible electrodes, per the trade report [3] |
| Sampling rate |  |
| Stimulation capability |  |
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
| Onboard electronics |  |
| Data path | Wireless implant; the system connects to Windows and iOS as input devices [3] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power |  |
| Thermal management |  |
| Packaging and hermeticity | In May 2025 StairMed said the next-generation 256-channel system would be one third smaller than the then-current implant (26 mm diameter, under 6 mm thick); the sizes of the delivered WRS02 are not reported [4] |
| MRI compatibility |  |
| Surgical complexity |  |
| Output connectors |  |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | Company-disclosed information-transfer efficiency of 380 bits per minute, about 6.3 bits per second, and command latency under 50 ms [3] |
| Stability over time |  |
| Longevity | Patients operated a computer for 3 to 4 hours continuously, per the company [3] |
| Revision and explant experience |  |
| Adverse events |  |
| Notable demonstrations | Company disclosure reported in a trade article on July 30 to August 2, 2026: several patients with high spinal cord injury work full-time through the system, including e-commerce logistics coordination and data labeling [3] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | Number of WRS02 patients not stated in the sources read; the trade report says implanted in early 2026 and that several patients now use the system for work [3] |
| Preclinical cohort |  |
| Follow-up duration |  |
| Indications |  |
| Trials and registries | The [registration study](https://clinicaltrials.gov/study/NCT07603752) estimates 34 participants [7]. Assignment of those cases to WRS02 remains uncertain. See [earlier WRS studies](/devices/178-stairmed-wrs-ultraflexible-wireless-bci/). |
| Primary outcomes |  |
| Key limitations | Little published detail. Specifications and results are company disclosures relayed by a trade site, with no peer-reviewed or regulator-held data. WRS02 may or may not share the first generation's electrodes; that is not stated |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | The launch count of 256 channels is four times the 64 channels reported for the original system. The smaller enclosure was a design goal [1, 4]. |
| Limitations | No published hardware dimensions, no registry data and few patients reported |
| Scaling constraints |  |

## Version boundary

The [December 2025 account](https://www.ion.ac.cn/xwen/mtsm/2019n/202512/t20251219_8030522.html) and the November 2026 report [6] use different model names. Neither identifies the contact map in the registration cohort. The separate 256-channel intraoperative uFINE study cannot resolve this discrepancy.

## References

1. Science and Technology Daily (Chinese). [Seven BCI products launched in Shanghai, 5 December 2025](https://www.stdaily.com/web/gdxw/2025-12/05/content_443037.html).
2. STAR Market Daily via Tencent News (Chinese). [StairMed second patient and 3D control, 18 December 2025](https://news.qq.com/rain/a/20251218A008LL00).
3. Yixiu Qixie trade site (Chinese). [StairMed 256-channel BCI clinical progress, 2 August 2026](https://www.yixiuqixie.com/article/1141.html); a secondary report of company disclosures.
4. Shanghai Municipal Government, from Jiefang Daily (Chinese). [Ultra-flexible BCI trial, 11 May 2025](https://www.shanghai.gov.cn/nw4411/20250511/0f79d0d747174361bc3566946a4f7c57.html).
5. [Chinese Academy of Sciences, 2025 launch coverage](https://www.ion.ac.cn/xwen/mtsm/2019n/202512/t20251219_8030522.html).
6. [Shanghai Municipal Government, November 26, 2026](https://www.shanghai.gov.cn/nw15343/20261126/729b11e5e6524b4d84d28e4eb5fcec20.html).
7. [ClinicalTrials.gov, NCT07603752](https://clinicaltrials.gov/study/NCT07603752).
