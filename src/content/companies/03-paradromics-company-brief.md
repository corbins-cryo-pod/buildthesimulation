---
title: "Paradromics (company brief)"
order: 3
pubDate: 2026-02-02
updatedDate: 2026-12-11
lastVerified: 2026-12-11
description: "Paradromics’ Connexus BCI: high-channel-count intracortical recording aimed at restoring speech and computer control, plus what’s known publicly about the company."
region: "American"
kind: "Company"
sizeRank: 5
website: "https://www.paradromics.com/"
location: "Austin, TX, USA"
lat: 30.2672
lon: -97.7431
tags: ["BCI", "implant", "intracortical", "speech", "Paradromics", "Connexus"]
draft: false
---
Paradromics is building an *implantable, high data‑rate brain–computer interface (BCI)* designed to record activity at (or near) the *single‑neuron* level and translate it into *speech/text and computer control*. Their flagship clinical product is the *Connexus® BCI*, aimed first at restoring communication for people with severe motor impairment (e.g., ALS, spinal cord injury, stroke).

This brief covers the *technology*, *clinical path*, and *company facts* documented in public sources.

### At a glance

- *Website:* <https://www.paradromics.com/>
- *Headquarters:* Austin, Texas (company press release + multiple public sources).
  - Paradromics press release (Series A / FDA breakthrough designation): <https://www.paradromics.com/news/paradromics-raises-33-million-in-funding-achieves-breakthrough-medical-device-designation-from-fda>
- *Company type:* privately held.
- *Revenue:* not publicly disclosed (private company).

### Funding (publicly stated / reported)
- Paradromics announced a *$33M Series A* led by Prime Movers Lab (with additional named investors) and tied the raise to launching first‑in‑human clinical trials.
  - Company announcement: <https://www.paradromics.com/news/paradromics-raises-33-million-in-funding-achieves-breakthrough-medical-device-designation-from-fda>
  - Coverage: <https://www.massdevice.com/paradromics-fda-breakthrough-brain-computer-interface/>

### The technology (Connexus BCI)

Paradromics describes Connexus as a *fully implantable system* intended for long‑term use, using materials common in medical implants (e.g., titanium alloy housing, platinum‑iridium electrodes) and miniaturized microelectrodes.

- Connexus product page (materials, form factor, high‑level system description):
  - <https://www.paradromics.com/product>

### 1) Implant architecture (as publicly described)
Paradromics describes three main implanted components:

- *Cortical module* (implanted under the skin; microelectrodes extend just below the brain surface)
- *Internal transceiver* (implanted in the chest)
- *Extension lead* (connects cortical module to chest transceiver)

They describe the chest transceiver as handling *wireless optical data transmission* to an external transceiver worn by the user, and *inductive power transfer* (wireless charging style) to power the implant.

- Company description of “How it works” steps: <https://www.paradromics.com/product>

### 2) Channel counts + scaling strategy
Paradromics claims:
- *421 microelectrodes* per cortical module
- the ability to link *up to 4 implants* for *1600+ intracortical channels*

- Company platform description: <https://www.paradromics.com/>
- Product page details: <https://www.paradromics.com/product>

### 3) Decoding stack (software)
Paradromics describes sending data to a small computer running *AI / machine learning / language models* to translate neural signals into:
- text
- synthesized speech
- cursor control / device commands

- Product page: <https://www.paradromics.com/product>

### Clinical path (what they say is happening)

### IDE approval + early feasibility study (Connect‑One)
Paradromics states the U.S. FDA granted *Investigational Device Exemption (IDE)* approval to begin the *Connect‑One Early Feasibility Study (EFS)* with Connexus.

- Company announcement: <https://www.paradromics.com/news/paradromics-receives-fda-approval-for-the-connect-one-clinical-study-with-the-connexus-brain-computer-interface>

They state initial enrollment begins with *two participants* near three clinical sites:
- UC Davis
- Massachusetts General Hospital
- University of Michigan

(Details and eligibility criteria are on their clinical study page.)
- <https://www.paradromics.com/clinical-study>

### What they’re doing recently (publicly visible milestones)

From Paradromics’ own announcements:
- *IDE approval* to start the Connect‑One EFS (first human clinical study with Connexus):
  - <https://www.paradromics.com/news/paradromics-receives-fda-approval-for-the-connect-one-clinical-study-with-the-connexus-brain-computer-interface>
- Earlier: *Breakthrough Device Designation* for Connexus and a *$33M raise* to support first‑in‑human trials:
  - <https://www.paradromics.com/news/paradromics-raises-33-million-in-funding-achieves-breakthrough-medical-device-designation-from-fda>

### How Paradromics fits in the BCI landscape (framing)

Paradromics looks like a classic “high‑bandwidth intracortical” bet:
- maximize information throughput by recording as close to neurons as possible,
- keep the device fully implantable and durable,
- focus first on a clinically defensible indication: *assistive communication*.

### Key questions to watch

1) *Signal stability over time*
- Chronic single‑unit / high‑density interfaces face long‑term encapsulation and stability issues.

2) *Surgical workflow + explant/upgrade path*
- How invasive is implantation, and what happens when parts fail or need replacement?

3) *True communication performance*
- The meaningful metric is real‑world, daily use: words per minute, error rates, retraining burden, latency.

4) *System bottlenecks*
- Power budget, heat, data link reliability, and robust decoding under realistic conditions.

---

### 2026 update (reviewed Oct 4, 2026)

- *First human implant (Jun 17, 2026):* Paradromics and University of Michigan Health completed the first Connexus implant in the FDA-approved Connect-One early feasibility study. Source: <https://paradromics.com/news/paradromics-completes-first-human-brain-computer-interface-bci-implantation/>
- *Speech (Sep 14, 2026):* the company reports the first participant used Connexus for real-time speech. Source: <https://paradromics.com/news/paradromics-achieves-real-time-speech-connexus-brain-computer-interface/>
- *Durability (Oct 8, 2026, company press release):* Paradromics reports more than four years of stable neural recording and decoding in two sheep implanted with cortical modules described as representative of the electrode technology in the Connexus BCI. The release says spike signal-to-noise ratio stayed stable in both animals, no electrode-array migration was observed, and the animals remain healthy. A separate ongoing study of the full platform in six sheep shows stable spike SNR for nearly two years. This is preclinical, from two animals, and company-reported; no data tables were published in the release. Source: <https://paradromics.com/news/paradromics-demonstrates-four-years-of-stable-neural-recording-in-major-brain-computer-interface-durability-milestone/>
- *Imaging partnership (Oct 19, 2026):* Paradromics and Siemens Healthineers announced a strategic initiative to develop an end-to-end multimodal imaging workflow intended to support patient assessment, surgical planning, BCI implantation and long-term outcome monitoring. Specific imaging modalities were not disclosed in the announcement. Sources: <https://paradromics.com/news/paradromics-siemens-healthineers-launch-strategic-initiative-build-advanced-imaging-foundation-for-the-future-of-brain-computer-interfaces/> and <https://www.fiercebiotech.com/medtech/siemens-healthineers-partners-paradromics-build-out-new-imaging-system-support-bcis>
- *Recruitment expansion (Oct 26, 2026, company announcement):* the FDA approved a Connect-One protocol amendment removing the requirement that participants live within a four-hour drive of a study site, opening recruitment nationwide. Sites remain UC Davis, Mass General Brigham and University of Michigan. The FDA does not publish early-feasibility protocol amendments, so this is company-announced. Sources: <https://www.businesswire.com/news/home/20261026275192/en/Paradromics-Receives-FDA-Approval-to-Expand-Connexus-Brain-Computer-Interface-Clinical-Study-Recruitment-Nationwide> and <https://www.mobihealthnews.com/news/paradromics-gets-fda-nod-expand-brain-implant-study-recruitment>

### 2026 update (reviewed Nov 28, 2026)

- *NVIDIA technical collaboration (Nov 23, 2026, company-announced):* Paradromics announced a technical collaboration with NVIDIA to integrate NVIDIA Holoscan and NVIDIA edge computing into its BCI development stack, beginning with speech and communication applications. The company frames its latency figures as roadmap targets, not measured results: under 10 ms compute and data-transport latency for direct brain-to-speech, and under 100 ms for multi-stage brain-to-text-to-speech. Work starts this year with porting Paradromics' speech decoders and synthesis pipelines to Holoscan; the roadmap expands in 2027 to high-degree-of-freedom motor control and vision-language-action models. Through the APEX program, Paradromics plans to supply academic research partners with NVIDIA IGX and Holoscan-ready systems. Sources: <https://paradromics.com/news/paradromics-advances-high-performance-ai-computing-for-brain-computer-interfaces-with-nvidia/> and <https://www.mobihealthnews.com/news/paradromics-partners-nvidia-brain-interfaces>

### December 2026 update (reviewed Dec 11, 2026)

- *Free speech milestone (Dec 3, 2026, company announcement):* Paradromics reported that the first Connect-One participant, a Michigan woman in her 60s with a progressive motor neuron disease and severe dysarthria, moved beyond researcher-selected copy tasks to choosing her own words: she answered open-ended questions and spoke with her grandchildren on a live phone call, and the company says the decoded text and synthesized speech matched her intended words in the released examples. Paradromics also reports identifying distinct neural activity patterns associated with attempted speech and with imagined (inner) speech across hundreds of recording channels. Company-reported, not peer reviewed; no error-rate or words-per-minute figures were disclosed. Source (trade-press write-up of the company announcement): <https://www.mpo-mag.com/breaking-news/paradromics-achieves-real-time-speech-with-connexus-brain-computer-interface/>
