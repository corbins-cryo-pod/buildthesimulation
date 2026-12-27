---
title: "Nankai / Rongyuan interventional (stent-electrode) BCI"
order: 189
pubDate: 2026-10-09
updatedDate: 2026-12-27
device_id: "BTSD-ACAD-0091"
interface_class: "endovascular"
status: "human"
last_updated: 2026-12-27
description: "Nankai and Rongyuan’s stent-electrode interface for endovascular recording. The specifications of the 2025 case remain distinct from the later Type-A registry protocol."
modality: "Endovascular"
website: "https://en.nankai.edu.cn/2025/0911/c22796a577326/page.htm"
axis: ["vasculature"]
function: ["recording"]
form: ["stent"]
regulatory: "investigational"
origin: "China"
tags: ["endovascular", "wireless", "Type-A", "NCT07934914"]
draft: false
---

# Nankai / Rongyuan interventional (stent-electrode) BCI

Company brief: [Tianjin Rongyuan](/companies/73-tianjin-rongyuan-company-brief/).

This is a different system from the [Stentrode](/devices/03-stentrode-synchron/); the Chinese group describes its own "interventional BCI" sensors, stents, catheters and wireless unit as independently developed. Nearly everything below comes from Nankai University news pages and one peer-reviewed abstract. No paper describing the human device's electrode geometry, materials or channel count was found, so those cells are blank. The [first-in-human safety study](/applications/183-nankai-rongyuan-interventional-bci-first-in-human/) page covers the registry record.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Intravascular stent-electrode array, subcutaneous wireless transmission and power unit, with functional electrical stimulation in the human trial [1][2] |
| Origin | Duan Feng's team, Nankai University (School of Medicine, College of Artificial Intelligence); commercial vehicle Tianjin Rongyuan Intelligent Technology, founded April 2023 per the Nankai District government [1][4] |
| Interface class | Endovascular, placed by neck catheter on the intracranial vessel wall [1] |
| Species studied | Sheep, one non-human primate trial (macaque, jugular access), one human [1][2][3] |
| Regulatory status | Investigational; registry record ChiCTR2400093125 funded by Rongyuan, one subject, registered 2024-11-28 [5] |

## Milestones (institutional reporting)

| Date | Event |
| --- | --- |
| June 25, 2022 | First Chinese interventional BCI animal trial, in sheep: endovascular EEG electrodes and acquisition [2] |
| May 4, 2023 | Non-human primate trial; electrodes introduced through the jugular vein, no craniotomy; robotic-arm control by the animal [2][3] |
| August 2024 | Sensor and wireless module removed endovascularly from a sheep under DSA guidance, no rejection reported [2][3] |
| 2025 | First human: 67-year-old man, left-limb paralysis for six months after cerebral infarction, Fujian Sanbo Funeng Brain Hospital; stent-electrode array on the intracranial vessel wall plus a subcutaneous wireless unit; no infection or thrombosis reported; combined with FES in a closed loop; patient regained grasping [1] |

Dates: the English Nankai page is dated July 3, 2025 on the page and September 2025 in its URL; the Nankai District government page is dated August 2025. The paper trail disagrees, so no single date is asserted.

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Electrode count |  |
| Stent diameter and length |  |
| Electrode material |  |
| Implant location | Intracranial vessel wall; superior sagittal sinus over motor cortex in the sheep EEG study [1][6] |
| Wireless unit | Implanted subcutaneously; carries power and signal [1][2] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Sheep chronic study | Motor-cortex signals from the superior sagittal sinus for five months without a drop in main-band power; deep-learning classification of lying, standing and walking reached 86% on the fourth month held out (IEEE TNSRE, abstract only) [6] |
| Human | Stable signal collection and interactive control reported by the university; no decoding accuracy or channel figures published in the sources read [1] |

## Type-A venous sensor protocol

A separate record, [NCT07934914](https://clinicaltrials.gov/study/NCT07934914), first appeared November 13, 2026. It plans two participants. The [protocol](https://ichgcp.net/clinical-trials-registry/NCT07934914) describes a sensor for controlling functional electrical stimulation or a robotic arm.

| Feature | Type-A protocol |
| --- | --- |
| Placement | Superior sagittal sinus or a cortical vein above the hand area of motor cortex |
| Scaffold | Self-expanding nitinol stent, 6 mm diameter |
| Contacts | Pure platinum, 300 µm diameter and 50 µm thick |
| Contact count, pitch and independent channels | Undisclosed |
| Data path | Implanted chest-wall relay with wireless telemetry |

The protocol reports no participant outcomes. It does not identify this sensor as the unit used in the 2025 case under ChiCTR2400093125. The Type-A dimensions apply only to the protocol.

## Related intellectual property

Nankai University holds a granted Dutch patent, NL2038311B1, "Interventional electroencephalogram acquisition and electrical stimulation method and device" (filed July 24, 2024; inventors include Duan Feng) [7]. A separate Chinese application for a needle-type stent electrode, CN119970047A, belongs to the Yiwu Research Institute of Fudan University (inventors Wu Yong, Wang Shengzhang) and is not attributed to this system.

## Limits

The evidence for the earlier system comes from university press releases and an abstract. Electrode geometry, materials, impedance and details of the human results remain unverified against the full TNSRE paper and patent. Nankai's 2026 project page lists carbon-based electrode materials and flexible encapsulation as research goals, not a finished design [8].

## References

1. Nankai University, [Team achieves world's first motor function restoration in impaired limbs via interventional BCI](https://en.nankai.edu.cn/2025/0911/c22796a577326/page.htm).
2. Nankai University, [Global first trial of endovascular removal of an interventional BCI sensor](https://en.nankai.edu.cn/2024/0914/c22796a550919/page.htm).
3. Tianjin Daily via Nankai News (Chinese), [南开大学团队完成全球首例介入式脑机接口传感器血管内取出试验, 17 August 2024](https://news.nankai.edu.cn/mtnk/system/2024/08/17/030062936.shtml).
4. Nankai District government (Chinese), [全球首例！介入式脑机接口助偏瘫患者重获运动能力](https://www.tjnk.gov.cn/NKQZF/XXDT856/nkyw/202508/t20250824_7118437.html).
5. [ChiCTR2400093125](https://www.chictr.org.cn/showprojEN.html?proj=252273).
6. Li S, Liu G, Feng F, Chang Z, Li W, Duan F, An Interventional Brain-Computer Interface for Long-Term EEG Collection and Motion Classification of a Quadruped Mammal, IEEE Trans Neural Syst Rehabil Eng (2025), PMID 40257874, [IEEE Xplore](https://ieeexplore.ieee.org/document/10972026/).
7. Nankai University IP office, [NL2038311](https://ipis.nankai.edu.cn/achievement/1904/).
8. Nankai University (Chinese), [介入式脑机接口材料-器件-系统一体化研究项目简介, 27 May 2026](https://aais.nankai.edu.cn/2026/0527/c38409a596328/page.htm).
