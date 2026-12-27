---
title: "NeuroXess Triple-F fully implanted subdural BCI"
order: 180
pubDate: 2026-10-08
updatedDate: 2026-12-27
device_id: "BTSD-STUP-0007"
interface_class: "ecog"
status: "human"
last_updated: 2026-12-27
description: "NeuroXess’s Triple-F subdural BCI uses flexible surface electrodes, a chest battery and wireless charging. Separate studies target hand movement and speech."
modality: "Cortical surface"
website: "https://clinicaltrials.gov/study/NCT07720882"
axis: ["cortex"]
function: ["recording"]
form: ["film", "array"]
regulatory: "registration-trial"
origin: "China"
tags: ["NeuroXess", "subdural", "wireless", "speech", "hand motor"]
draft: false
---

# NeuroXess Triple-F fully implanted subdural BCI

NeuroXess calls this fully implanted, wireless subdural system Triple-F (三全). Its [hand motor study](/applications/180-neuroxess-triple-f-registration-trial/) began in July 2026. In December, the company announced a separate study with electrodes over language-related cortex. The July study provides the trial information below unless a row specifies speech.

Company brief: [NeuroXess](/companies/10-neuroxess-company-brief/).

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | NeuroXess Triple-F BCI, 三全 (fully implanted, fully wireless, fully functional) system; filed under the generic name 植入式脑机接口手部运动功能代偿系统 (implantable BCI hand motor function compensation system). Components: flexible subdural electrode, skull-side unit, and a battery and processor unit in a chest pocket [1, 2, 3] |
| Manufacturer | NeuroXess Technology (Shanghai) Co., Ltd. (脑虎科技), sponsor on ClinicalTrials.gov, with Huashan Hospital as collaborator [1] |
| Interface class | Subdural cortical-surface flexible electrode (ECoG), wireless, with a rechargeable battery implanted under the chest skin [2, 3] |
| Origin | NeuroXess with Huashan Hospital, Fudan University; the first case was led by Mao Ying and Chen Liang's team [3, 4] |
| First demonstrated | October 30, 2025: first patient implanted at Huashan Hospital, a 28-year-old man paralysed for 8 years; first power-on 5 days after surgery; 5.2 bits per second on a 32 by 32 Webgrid test after 17 days of training, per the hospital director [4]. Reported at a Shanghai conference on December 13, 2025 [3, 5] |
| First human implant | October 30, 2025 at Huashan Hospital, per the hospital director's December 5, 2025 talk [4]. A December 13, 2025 report called it a recent first implant [3] |
| Species studied | Human |
| Regulatory status | Registration trial under way, not approved. Company announcement: GCP registration trial started July 7, 2026 at Huashan Hospital, principal investigator Mao Ying, with 15 tertiary hospitals planned; entered NMPA CMDE innovative-device special review, announced July 2026 [2, 6]. Registry: NCT07720882, recruiting, start July 7, 2026, estimated 32 participants [1]. NMPA published its BCI product classification guidance on June 30, 2026, treating implanted BCI as Class III, per the company [2] |
| Function | Subdural recording for hand control in the motor study [2, 3]. The speech study targets intended articulation for Mandarin communication [7]. |
| Target tissue | Flexible nonpenetrating electrodes under the dura over hand motor cortex [2] or language-related cortex [7]. |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Flexible electrode on the cortical surface under the dura, no brain penetration [2, 6] |
| Array layout |  |
| Electrode count | The motor system has 64 reported channels, with 100 percent of channels conducting at 6 months in the first patient and at 4 months in the second, per a Xinmin Evening News report of company figures [6]. The manufacturer directly specifies a 64-channel, 16-bit acquisition ASIC. Continuity is not equivalent to neural yield. [manufacturer clinical hardware specifications](https://en.neuroxess.com/clinical-medicine/) |
| Pitch |  |
| Electrode lengths |  |
| Shank width and thickness |  |
| Tip and exposed site geometry |  |
| Contact coating |  |
| Insulation |  |
| Insertion method | DBS-style surgery with no dedicated surgical robot, per the company [2]; the battery unit is placed in a subcutaneous chest pocket [3, 4] |
| Anchoring and fixation |  |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area |  |
| Electrode material |  |
| Impedance (with measurement frequency) |  |
| Noise floor or SNR |  |
| Recording modality | Subdural ECoG [2, 4] |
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
| Onboard electronics | Battery, processor and heat-producing units are in a separate chest-pocket module; the company also describes its own operating system, XessOS [2, 4] |
| Data path | Fully wireless: wireless data and wireless power, no external cable or connector through the skin [2, 3] |
| Telemetry bandwidth |  |
| Sampling rate |  |
| Power | Rechargeable internal battery in the chest; short wireless charging supports daily use, per the company [2, 3] |
| Thermal management | Heat-producing units are kept away from the brain by placing them in the chest, per the company [2, 3] |
| Packaging and hermeticity |  |
| MRI compatibility |  |
| Surgical complexity | First patient moved to a general ward 1 day after surgery [3, 4]. DBS-style procedure per the company [2] |
| Output connectors | None through the skin; no percutaneous connector [2, 3] |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield |  |
| Chronic yield | Company-reported decoding accuracy 96.1 percent at over 6 months in the first patient (28 years old, C3 spinal cord injury) and 91.2 percent at 4 months in the second (26 years old, C4, Nanchang) [2, 6] |
| Stability over time |  |
| Longevity | Longest reported follow-up is over 6 months in the first patient as of July 2026 [6] |
| Revision and explant experience |  |
| Adverse events | The company says safety was sufficiently verified; no adverse-event data published [2, 6] |
| Notable demonstrations | 5.2 bits per second Webgrid result at Huashan after 17 days of training, matched by a cursor decoding figure of 5.2 in the company's July 2026 account [2, 4]. Company claim of latency under 50 ms [2]. In June 2026 the Shanghai and Nanchang patients played chess against each other over 800 km, one by controlling a virtual board, the other an exoskeleton glove (company claim) [2] |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | At least two patients with this system per the company (Shanghai 28-year-old, Nanchang 26-year-old) [2, 6]. The registry estimates 32 participants [1]. The company also says it has completed 54 human implants across its BCI products as of December 2025 [3] and 60 clinical trials as of July 2026 [2]; these count all NeuroXess products, not this system alone |
| Preclinical cohort |  |
| Follow-up duration | Registry: follow-up at 1, 2, 3 and 6 months after implantation; primary completion January 30, 2027 [1] |
| Indications | Upper-limb functional replacement in tetraplegia caused by spinal cord injury [1] |
| Trials and registries | NCT07720882: prospective, multicenter, single-arm target-value trial, start 2026-07-07, completion 2027-04-30, enrolment 32 estimated [1] |
| Primary outcomes | Registry primary outcome: proportion of subjects whose BCI-assisted ARAT score at 3 months, minus baseline unassisted ARAT, reaches the minimal clinically important difference. Secondary outcomes include ARAT with and without BCI at 2, 3 and 6 months [1] |
| Key limitations | Motor study reports describe channel continuity. The 64-channel ASIC specification alone cannot establish the number of active contacts in each participant. No contact map for the separate speech configuration is available here. |

## Speech configuration

On [December 8, 2026](https://en.neuroxess.com/news/worlds-first-neuroxess-formally-initiates-gcp-registrational-clinical-trial-for-its-triple-f-speech-bci/), NeuroXess announced a separate speech registration study at Huashan Hospital. It shares the implanted chest battery, wireless charging and data link of the motor system. The electrode coverage changes to sample language-related regions [7, 8].

The company did not specify the speech contact count, pitch, exact coordinates or number of independent channels. The 64-channel report concerns motor control. The [256-channel array](/devices/179-neuroxess-flexible-ecog-256-channel-bci/) was a wired research configuration.

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | No transcutaneous connector or external unit, heat source kept away from the brain, subdural placement that avoids brain tissue, and a conventional DBS-style operation, per the company [2] |
| Limitations | Surface potentials have lower spatial resolution than penetrating arrays; a chest-pocket battery needs periodic wireless charging and a second implant site; evidence is early [1, 2] |
| Scaling constraints |  |

## Version boundary

This sheet covers the fully implanted system with a chest-pocket battery, first implanted October 30, 2025. The wired 256-channel research array from 2024 and 2025 is a different configuration. The Chinese company page and the registry do not give the same level of hardware detail; where they differ, both are noted.

## References

1. ClinicalTrials.gov. [NCT07720882, Triple-F BCI for upper-limb functional replacement](https://clinicaltrials.gov/study/NCT07720882).
2. NeuroXess (Chinese). [Triple-F system enters the special review channel, 27 July 2026](https://www.neuroxess.com/news/guoneishoukuannaohukejiziyanyingmoxiazhirushirouxingnaojijiekoujinrulusetongdao/).
3. First Financial via Sina Finance (Chinese). [Huashan and NeuroXess complete first battery-equipped fully implanted BCI, 13 December 2025](https://finance.sina.com.cn/roll/2025-12-13/doc-inhasfnc4410785.shtml).
4. Shanghai Observer / Jiefang Daily (Chinese). [Huashan director on BCI clinical progress, 5 December 2025](https://www.shobserver.cn/wx/detail.do?id=1030636).
5. Xinhua via China News Service (Chinese). [China's fully implanted BCI trial succeeds, 15 December 2025](http://www.news.cn/tech/20251215/7a28609b585041e5b21303add65da551/c.html).
6. Xinmin Evening News via Sina Finance (Chinese). [Triple-F enters the green channel, 21 July 2026](https://finance.sina.com.cn/tjhz/2026-07-21/doc-iniippik9343907.shtml).
7. [NeuroXess, speech registration trial announcement, December 8, 2026](https://en.neuroxess.com/news/worlds-first-neuroxess-formally-initiates-gcp-registrational-clinical-trial-for-its-triple-f-speech-bci/).
8. [NeuroXess, motor program and regulatory review](https://en.neuroxess.com/news/neuroxesss-triple-f-bci-system-enters-nmpa-special-review-procedure-for-innovative-medical-devices/).
