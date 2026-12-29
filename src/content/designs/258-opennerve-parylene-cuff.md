---
title: "OpenNerve submillimeter Parylene cuff"
order: 258
pubDate: 2026-12-27
updatedDate: 2026-12-29
device_id: "BTSD-ATLAS-0258"
developer: "USC Biomedical Microsystems Laboratory and OpenNerve"
developerKind: "Lab"
interface_class: "pni"
status: "preclinical"
last_updated: 2026-12-29
description: "A thermoformed thin film curls around small peripheral branches. Perforations let the platinum sites and traces bend with the cuff."
modality: "Peripheral nerve"
website: "https://opennerve.org/components/parylene-cuff/"
axis: ["peripheral-nerve"]
function: ["stimulation"]
form: ["cuff", "film"]
origin: "US"
tags: ["OpenNerve submillimeter Parylene cuff", "Peripheral nerve"]
draft: false
---

# OpenNerve submillimeter Parylene cuff

A thermoformed thin film curls around small peripheral branches. Perforations let the platinum sites and traces bend with the cuff.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | OpenNerve submillimeter Parylene cuff |
| Developer | USC Biomedical Microsystems Laboratory and OpenNerve |
| Target tissue | Peripheral branches 0.5–1.0 mm in diameter. The in vivo study used rat sciatic nerve. |
| Function | Peripheral stimulation with evoked muscle responses as a readout. |
| Evidence date | 2026-11 · IEEE research article, prior design in 2025 |
| Development stage | Bench characterization followed by stimulation experiments in rats. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Array layout | Two microfabricated cuff configurations use a three-dimensional shape formed from a planar Parylene film. |
| Physical contacts or emitters | Two electrodes on the small Parylene C vagus cuff described by Patel et al. |
| Contact pitch | Undisclosed |
| Dimensions | Two configurations for nerves spanning 0.5–1.0 mm in diameter. |
| Materials | Parylene C film with platinum electrodes and contacts. |

## Signal path and power

| Field | Value and source scope |
| --- | --- |
| Channels and independent outputs | Undisclosed |
| Power | Wired connection to a separate pulse generator. |
| Data link | Undisclosed |

## Interpretation

This sheet describes the replaceable nerve interface. The OpenNerve pulse generator is a separate component and determines the available drive channels.

## Sources

- [Patel et al., Bioelectronic Medicine 12, 20, small VNS cuff description](https://doi.org/10.1186/s42234-026-00213-z)
- [OpenNerve component](https://opennerve.org/components/parylene-cuff/)
- [IEEE paper](https://doi.org/10.1109/TBME.2026.3751998)
- [Earlier design](https://ieeexplore.ieee.org/abstract/document/11111207)

## Related interfaces

- [UCL wireless selective vagus stimulator](/devices/252-ucl-selective-vagus-stimulator/)
