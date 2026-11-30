---
title: "Tsinghua NeuroCam 4096-channel TFT ECoG array"
order: 192
pubDate: 2026-10-09
updatedDate: 2026-10-09
device_id: "BTSD-ACAD-0094"
interface_class: "ecog"
status: "preclinical"
last_updated: 2026-10-09
description: "Flexible, multiplexed cortical-surface array with 4096 metal-oxide thin-film-transistor channels at 44 sites per mm2, read through 128 lines. Sheng Xing's group at Tsinghua with Xuanwu Hospital; in vivo epilepsy-model recording."
modality: "Cortical surface"
website: "https://www.tsinghua.edu.cn/info/1175/123501.htm"
axis: ["cortex"]
function: ["recording"]
form: ["film", "array"]
origin: "China"
tags: ["Tsinghua", "epilepsy"]
draft: false
---

# Tsinghua NeuroCam 4096-channel TFT ECoG array

NeuroCam is an active-matrix ECoG array: a metal-oxide thin-film-transistor (TFT) layer multiplexes thousands of sites onto a small number of wires. It comes from Sheng Xing's group in the Department of Electronic Engineering, Tsinghua University, with Zhao Guoguang (Xuanwu Hospital, Capital Medical University) as co-corresponding author. Details are from Tsinghua's Chinese news release (2 December 2025) and the Science Bulletin paper record (DOI 10.1016/j.scib.2025.11.030, PMID 41309324). The published device drawing and PBS measurements document the dimensions and electrical response below [2].

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | NeuroCam flexible multiplexed high-density ECoG array [1] |
| Origin | Tsinghua Department of Electronic Engineering and the Tsinghua-IDG/McGovern Institute for Brain Research, with Xuanwu Hospital; first author Xie Yang (2024 PhD graduate) [1][2] |
| Interface class | Cortical-surface array [1] |
| Species studied | Rabbit epilepsy model; in vitro tests of biocompatibility, electrical stability and bending resistance [1] |
| Regulatory status | Research device; no human use reported in the sources read [1] |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Channel count | 4096 recording channels on one flexible substrate [1] |
| Density | 44 sites/mm2 [1] |
| Readout | Multiplexed; 128 input/output lines suffice [1] |
| Active element | Lanthanide-doped indium zinc oxide TFTs, molybdenum interconnects and gold sensing pads [2] |
| Site size and pitch | 70 × 135 µm rectangular gold pad on a square 150 µm sampling lattice; active field 9.6 × 9.6 mm [2, Fig. 1] |
| Thickness | Complete array less than 30 µm, including 25 µm polyimide substrate [2] |
| Fabrication | Described as an industrial-grade production process suitable for scale-up and consistent across channels [1] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Application demonstrated | Real-time, simultaneous 4096-channel capture of epileptiform potentials in an animal model, locating the lesion clearly [1] |
| Other tests | In vitro biocompatibility, electrical stability and bending resistance reported qualitatively [1] |
| Signal figures | In PBS the device impedance was approximately 100 kΩ across 1–100 kHz; the measured 3 dB attenuation frequency exceeded 1 kHz. Neither is a per-channel sample rate [2] |

## Limits

The demonstrated epileptiform field maps are from a rabbit preparation, not single-unit or human clinical recordings [2].

## References

1. Tsinghua University (Chinese), [电子系盛兴课题组合作开发4096通道植入式脑机接口电极阵列, 2 December 2025](https://www.tsinghua.edu.cn/info/1175/123501.htm).
2. Xie Y et al., High-resolution spatial mapping of electrocorticographic activities with NeuroCam: a 4096-channel, multiplexed flexible thin-film transistor array, Science Bulletin, DOI 10.1016/j.scib.2025.11.030, PMID 41309324. [Published paper and device drawings](https://files.sciengine.com/pdfs/2095-9273/CA0DD379C55D44BDAA4D595C3DCB86EE.pdf).
