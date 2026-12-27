---
title: "Zhiran 128-channel flexible BCI (LEAP trial)"
order: 184
pubDate: 2026-10-08
updatedDate: 2026-12-27
device_id: "BTSD-STUP-0011"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "Zhiran’s wireless intracortical system uses flexible electrodes. The National Natural Science Foundation of China reports 128 channels for the LEAP study, registered by BCIFlex."
modality: "Intracortical"
website: "https://www.bjtth.cn/Html/News/Articles/214568.html"
axis: ["cortex"]
function: ["recording"]
form: ["film"]
regulatory: "investigational"
origin: "China"
tags: ["flexible", "intracortical", "wireless", "LEAP", "BCIFlex", "Zhiran"]
draft: false
---

# Zhiran 128-channel flexible BCI (LEAP trial)

Beijing Zhiran Medical pairs flexible intracortical electrodes with an implanted wireless recorder. Its October 2025 glioma case preceded LEAP, a study of computer control for people with tetraplegia. Tiantan Hospital hosted the launch on May 18, 2026. The [trial record](https://clinicaltrials.gov/study/NCT07784088) lists July 15 as the study start.

Company brief: [智冉医疗](/companies/72-zhiran-medical-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Zhiran (智冉医疗) flexible intracortical electrodes, placed with robotic assistance, and a fully implanted wireless recorder. LEAP trial system [1–3, 6]. |
| Manufacturer | 北京智冉医疗科技有限公司 (Beijing Zhiran Medical Technology). The trial lists its sponsor as BCIFlex Medical Technology Co., Ltd. [1–3, 5] |
| Interface class | Intracortical flexible electrodes with a fully implanted wireless unit [1, 3] |
| Origin | Beijing Zhiran Medical, with Tiantan Hospital as lead clinical site [1] |
| First demonstrated | First clinical implantation reported October 24, 2025 at China-Japan Union Hospital of Jilin University in a 52-year-old glioma patient, with electrode placement error under 0.5 mm under robot guidance and intraoperative MRI (hospital statement via China News Service) [4] |
| First human implant | October 2025 at China-Japan Union Hospital of Jilin University, described as the first domestic ultra-100-channel invasive flexible BCI implantation [4]. That patient had a brain tumor in a functional area, not paralysis |
| Species studied | Human |
| Regulatory status | Investigational. The multicenter LEAP study launched at Tiantan Hospital with 11 institutions in May 2026 [1, 2]. |
| Function | Records single-neuron action potentials at high throughput to decode movement intent for tetraplegia after spinal cord injury [1, 2] |
| Target tissue | Cerebral cortex, intracortical electrodes [1, 4] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Ultra-thin flexible intracortical electrodes, micrometre thickness, about one tenth of a hair in diameter, implanted with a robot [3, 4] |
| Array layout |  |
| Electrode count | The National Natural Science Foundation of China identifies 128 channels for the trial system [6]. The October 2025 case report also gives 128 channels [4]. Physical contact count and simultaneous channel capacity are undisclosed. |
| Pitch |  |
| Electrode lengths |  |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation |  |
| Insertion method | Robot-guided, with intraoperative MRI to find functional cortex and error under 0.5 mm, in the first implantation [4] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material |  |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality |  |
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
| Onboard electronics | Fully implanted acquisition unit supporting 30 kHz high-throughput signal acquisition [3] |
| Data path | Wireless; Bluetooth transmission per the CEO [3]. A coin-sized wireless module placed under the scalp per China News Service [4] |
| Telemetry bandwidth |  |
| Sampling rate | 30 kHz per the CEO's description of the acquisition unit [3] |
| Power | Built-in rechargeable medical-grade battery with wireless charging, per Tiantan and Xinhua [1, 2, 3] |
| Thermal management |  |
| Packaging and hermeticity |  |
| MRI compatibility |  |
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
| Notable demonstrations | Hospital statement that first implantation recorded high-throughput single-neuron action potentials [4]. Tiantan states earlier trials showed good safety and effectiveness (no data) [2] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | One October 2025 glioma case [4]. The May 2026 LEAP announcement proposed 32 participants [2]. The August registry lists a target of 34, with no actual enrollment count in that record [5]. |
| Preclinical cohort |  |
| Follow-up duration |  |
| Indications | Motor function improvement in tetraplegia from spinal cord injury, per Tiantan and Xinhua [1, 2] |
| Trials and registries | LEAP, [NCT07784088](https://clinicaltrials.gov/study/NCT07784088), protocol ZR202601. Start July 15, 2026. First posted August 25, 2026 [5]. |
| Primary outcomes |  |
| Key limitations | The 2025 case involved a glioma patient. The LEAP registry describes a different population and provides a protocol rather than clinical outcomes. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | Single-neuron recording, wireless fully implanted design with rechargeable battery, robot-assisted placement, per the company [1, 3] |
| Limitations | Intracortical penetration; no chronic human data published [1] |
| Scaling constraints |  |

## Version boundary

The company has described development of a system with up to 1,000 channels [3]. The trial record does not assign that count to LEAP. The stretchable electrode design discussed separately by the funder [6] has no confirmed channel count here.

## References

1. Beijing Tiantan Hospital (Chinese). [LEAP trial launch, 18 May 2026](https://www.bjtth.cn/Html/News/Articles/214568.html).
2. Xinhua (Chinese). [Over-100-channel fully invasive BCI enters clinical trial, 19 May 2026](https://www.news.cn/tech/20260519/e2872f22627d495fafc807320ce9dd93/c.html).
3. Guangzhou Daily (Chinese). [BCI conference report including Zhiran CEO Song Qi, December 2025](http://kjj.gz.gov.cn/xydt/content/post_10582974.html).
4. China News Service (Chinese). [First domestic over-100-channel flexible BCI implantation, 24 October 2025](https://www.chinanews.com.cn/jk/2025/10-24/10503863.shtml).
5. [ClinicalTrials.gov, NCT07784088](https://clinicaltrials.gov/study/NCT07784088).
6. [National Natural Science Foundation of China, trial hardware and electrode development](https://www.nsfc.gov.cn/p1/3381/2825/123691.html).
