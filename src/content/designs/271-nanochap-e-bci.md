---
title: "Nanochap E-BCI retinal implant"
order: 271
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0271"
developer: "Nanochap Electronics (暖芯迦), Hangzhou"
developerKind: "Company"
interface_class: "retinal"
status: "human"
last_updated: 2026-12-27
description: "A 3 mm square module stimulates the macular retina through 320 projecting electrodes. A wearable camera and encoder supply the image stream."
modality: "Other"
website: "https://nanochap.com/product/1.html"
axis: ["retina"]
function: ["recording", "stimulation", "bidirectional"]
form: ["array", "microelectrode"]
regulatory: "investigational"
origin: "China"
tags: ["E-BCI retinal implant", "Vision"]
draft: false
---

# Nanochap E-BCI retinal implant

A 3 mm square module stimulates the macular retina through 320 projecting electrodes. A wearable camera and encoder supply the image stream.

[Nanochap](/companies/92-nanochap-company-brief/)

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Nanochap E-BCI retinal implant |
| Developer | Nanochap Electronics (暖芯迦), Hangzhou |
| Target tissue | Macular retinal surface over surviving ganglion cells. The visual signal travels through the patient’s optic nerve. |
| Function | Deliver image-derived stimulation to retinal ganglion cells. Nanochap also specifies signal acquisition capability. |
| Evidence date | 2026-05 · first trial implant. Geometry reported 2026-07-22. |
| Development stage | Human multicenter research in China. The first two reported procedures took place in May and July 2026. Reported visual tasks come from the developer. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | A hermetically packaged stimulation module carries a three-dimensional microelectrode array. A separate wireless communication module and coupling coil connect it to the wearable. |
| Physical contacts or emitters | 320 projecting electrode contacts, 50 µm in diameter. |
| Contact pitch | 100 µm center-to-center. |
| Dimensions | Stimulation module 3 × 3 × 0.5 mm. Total implant mass approximately 1 g. |
| Materials | The developer describes a glass enclosure around the electronics and receiving coil. Electrode composition is undisclosed. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 320-channel bidirectional chip. The company has not specified how many channels operate independently at once. |
| Power | Wireless energy transfer through the coupling coil. |
| Data link | The wearable sends encoded camera frames and configuration commands over the coil link. |

## Interpretation

The 3 × 3 mm footprint describes the stimulation module. The full implant also includes the link electronics and receiving coil.

## Sources

- [Nanochap hardware](https://nanochap.com/product/1.html)
- [Published geometry](https://www.wzeye.cn/xww/article/72030-1.html)
- [Developer trial update](https://www.nanochap.com/news_info/id-117.html)
- [First two cases](https://zjnews.zjol.com.cn/yc/qmt/202609/t20260902_31886465.shtml?mode=m2pc)

## Related interfaces

- [Science PRIMA subretinal photovoltaic implant](/devices/177-science-prima-subretinal-photovoltaic-implant/)
- [Nanochap V-BCI cortical implant](/devices/274-nanochap-v-bci/)
- [Near-infrared epiretinal array](/devices/267-near-infrared-epiretinal-array/)
- [Retinal implant laboratory](/simulations/retinal-implant/)
