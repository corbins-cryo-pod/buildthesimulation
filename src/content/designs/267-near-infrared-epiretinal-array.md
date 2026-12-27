---
title: "Near-infrared epiretinal array"
order: 267
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0267"
developer: "Yonsei University, Institute for Basic Science and Kyung Hee University, South Korea"
developerKind: "Lab"
interface_class: "retinal"
status: "preclinical"
last_updated: 2026-12-27
description: "An epiretinal sheet converts near-infrared light into local electrical pulses. Soft liquid-metal pillars bring each contact close to the ganglion cell layer."
modality: "Other"
website: "https://www.nature.com/articles/s41928-026-01601-8"
axis: ["retina"]
function: ["stimulation"]
form: ["array", "film", "microelectrode"]
origin: "South Korea"
tags: ["Near-infrared epiretinal phototransistor array", "Vision"]
draft: false
---

# Near-infrared epiretinal array

An epiretinal sheet converts near-infrared light into local electrical pulses. Soft liquid-metal pillars bring each contact close to the ganglion cell layer.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Near-infrared epiretinal array |
| Developer | Yonsei University, Institute for Basic Science and Kyung Hee University, South Korea |
| Target tissue | Inner retinal surface facing the vitreous, adjacent to retinal ganglion cells. |
| Function | Convert near-infrared illumination into electrical stimulation of retinal ganglion cells. |
| Evidence date | 2026-04-13 · Nature Electronics publication |
| Development stage | Healthy and rd1 mice. The investigators measured visual cortical activity and tested behavioral responses to light. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | A patterned optical filter covers a 6 × 6 silicon phototransistor array. Protruding liquid-metal electrodes contact the retina. |
| Physical contacts or emitters | 36 phototransistor pixels in the mouse implant. The ex vivo test device had 36 stimulation and recording electrode pairs. |
| Contact pitch | 500 µm reported pixel pitch, inconsistent with the stated width. |
| Dimensions | Pillars 60 µm high and 20 µm in diameter. Optical filter 360 nm thick. |
| Materials | Silicon phototransistors, gallium–indium pillars and platinum nanoclusters at the tips. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Individual optical pixels. The number of independently driven electrical outputs is undisclosed. |
| Power | The mouse implant used external electrical connections with near-infrared illumination at 900 nm. |
| Data link | The incident light pattern addresses the phototransistors directly. |

## Interpretation

The paper gives a 500 µm pixel pitch and a 1 mm device width. Six pixels at that pitch would span 2.5 mm between the first and last centers. The footprint remains unresolved.

## Sources

- [Paper](https://www.nature.com/articles/s41928-026-01601-8)
- [Figures and methods](https://www.nature.com/articles/s41928-026-01601-8.pdf#page=1)

## Related interfaces

- [Nanochap E-BCI retinal implant](/devices/271-nanochap-e-bci/)
- [Argus II retinal prosthesis](/devices/165-argus-ii-retinal-prosthesis/)
- [Retinal implant laboratory](/simulations/retinal-implant/)
