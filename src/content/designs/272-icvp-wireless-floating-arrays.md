---
title: "ICVP wireless floating microelectrode arrays"
order: 272
pubDate: 2026-12-27
updatedDate: 2026-12-27
device_id: "BTSD-ATLAS-0272"
developer: "Illinois Institute of Technology and Rush University Medical Center"
developerKind: "Lab"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-27
description: "An external coil addresses small, untethered microelectrode arrays in visual cortex. Each module has 16 stimulating tips and its own control chip."
modality: "Intracortical"
website: "https://www.iit.edu/news/third-successful-implantation-wireless-visual-prosthesis-brain-implant-advances-frontier-artificial"
axis: ["cortex"]
function: ["stimulation"]
form: ["array", "microelectrode"]
regulatory: "investigational"
origin: "US"
tags: ["ICVP · wireless floating microelectrode arrays", "Vision"]
draft: false
---

# ICVP wireless floating microelectrode arrays

An external coil addresses small, untethered microelectrode arrays in visual cortex. Each module has 16 stimulating tips and its own control chip.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | ICVP wireless floating microelectrode arrays |
| Developer | Illinois Institute of Technology and Rush University Medical Center |
| Target tissue | Penetrating microelectrodes distributed across the visual cortex. |
| Function | Patterned intracortical stimulation to elicit visual percepts in participants with blindness. |
| Evidence date | 2026-05-07 · third implantation announced. First case reported 2022-02-16. |
| Development stage | Phase I human feasibility research. The first participant received 25 modules with 400 stimulating electrodes. The third received 34 modules with 544. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Each wireless floating microelectrode array (WFMA) mounts a custom chip, coil and electrode shafts on a ceramic substrate. |
| Physical contacts or emitters | 18 shafts per module. Sixteen provide stimulation and two serve as counter and reference electrodes. |
| Contact pitch | Undisclosed |
| Dimensions | 5 mm module diameter. Each stimulation tip has an exposed geometric area of 3,000 µm². |
| Materials | Ceramic substrate, Parylene C insulated iridium microwires and activated iridium oxide stimulation tips. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | 16 stimulation channels per module. Simultaneous drive across the full implant is undisclosed. |
| Power | An external magnetic field powers the receiver coil on each module. |
| Data link | An external telemetry controller communicates with individual modules over the wireless link. |

## Interpretation

The larger electrode total in the third case comes from nine additional modules. Electrode count alone does not establish how many separate points of light a participant can perceive.

## Sources

- [Third case](https://www.iit.edu/news/third-successful-implantation-wireless-visual-prosthesis-brain-implant-advances-frontier-artificial)
- [First case](https://www.iit.edu/news/first-successful-implantation-revolutionary-wireless-visual-prosthesis-brain-implant)
- [Module paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC9393423/)
- [WFMA dimensions](https://www.braininitiative.org/toolmakers/resources/wireless-floating-microelectrode-array-wfma/)

## Related interfaces

- [Cortigent Orion visual cortical prosthesis](/devices/166-cortigent-orion-visual-cortical-prosthesis/)
- [Nanochap V-BCI cortical implant](/devices/274-nanochap-v-bci/)
