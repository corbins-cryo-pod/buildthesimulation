---
title: "Neuralink (company brief)"
order: 1
pubDate: 2026-02-02
updatedDate: 2026-12-17
lastVerified: 2026-12-11
description: "A grounded snapshot of Neuralink: what it is building, where it is, how big it is, and what is publicly known from primary sources."
region: "American"
kind: "Company"
sizeRank: 1
website: "https://neuralink.com/"
location: "Austin, TX, USA"
lat: 30.2672
lon: -97.7431
tags: ["BCI", "invasive", "intracortical", "Neuralink"]
draft: false
---
Neuralink is one of the highest-profile brain–computer interface companies. It is building an *implantable, wireless intracortical recording system* and a *surgical robot* intended to place fine electrode threads into cortex. The company’s early medical focus is helping people with severe paralysis control digital devices. <sup><a href="#source-01" aria-label="Source 01: Neuralink">01</a></sup>

## The platform

Neuralink’s system has three major pieces:

1. *Implant.* A brain implant records neural activity and transmits data wirelessly to external devices.
2. *Surgical robot.* A robotic system inserts electrode threads with high precision.
3. *Decoding/software layer.* Software maps recorded neural signals to a cursor and other device actions.

In plain terms: *record spikes in motor-related cortex → decode intent → move a cursor*.

For implant geometry, specifications, images and the 3D model, see the [Neuralink N1 device brief](/devices/02-neuralink-n1/).

### More stable decoding

On October 1, 2026, Neuralink described self-supervised encoders trained on *more than 50,000 hours* of neural recordings. It reported decoders working for weeks, reduced calibration for some users, and a cursor-control result of *11.32 bits per second*. These results address a central challenge: keeping the interface useful as neural signals drift. <sup><a href="#source-10" aria-label="Source 10: Neuralink decoder update">10</a></sup>

## Clinical progress

### First human implant

The first human implantation took place in January 2024, beginning the company’s human testing program. Early reporting described detection of neuron spikes. <sup><a href="#source-04" aria-label="Source 04: First human implant report">04</a></sup>

### Participants and trials

Neura Pod’s October 2026 patient table lists *27+ publicly documented implant recipients*. Neuralink’s January 2026 company update had announced 21 participants. <sup><a href="#source-11" aria-label="Source 11: October 2026 public participant count">11</a></sup> <sup><a href="#source-07" aria-label="Source 07: Neuralink January 2026 participant update">07</a></sup>

*PRIME* investigates computer and robotic-arm control; *VOICE* studies speech restoration. The N1 remains an investigational device. <sup><a href="#source-08" aria-label="Source 08: Neuralink clinical trials">08</a></sup>

### Surgery and production

Neuralink’s 2026 goals include higher-volume production and greater surgical automation. Reuters reported these plans in January; they describe the intended scaling path. <sup><a href="#source-06" aria-label="Source 06: Production and surgical automation goals">06</a></sup>

## Company and funding

Neuralink now lists its headquarters in *Austin, Texas*, with operations also in Fremont and South San Francisco. Its LinkedIn page lists *705 associated employee profiles*. <sup><a href="#source-02" aria-label="Source 02: Neuralink company profile">02</a></sup> <sup><a href="#source-03" aria-label="Source 03: Neuralink locations">03</a></sup>

The privately held company does not disclose audited revenue. In June 2025 it raised *$650 million* in a Series E round at a reported *$9 billion* valuation. <sup><a href="#source-05" aria-label="Source 05: Series E funding report">05</a></sup>

Business Insider reported *$29–42 billion* valuations for secondary trades in July 2026. By September, Neura Pod estimated an implied value of about *$47 billion* from Nasdaq Private Market share pricing. These are secondary-market figures, separate from a new company funding round. <sup><a href="#source-09" aria-label="Source 09: July secondary-market reporting">09</a></sup> <sup><a href="#source-12" aria-label="Source 12: September private-market estimate">12</a></sup>

## The BCI landscape

Neuralink pairs *high-channel-count intracortical recording* with a *hardware and surgical-automation strategy*. Wireless, at-home use is central to its usability goals.

## Key questions

1. *Long-term reliability.* Signal stability over months and years; electrode encapsulation; durability of threads; explant and replacement strategy.
2. *Surgical throughput and risk.* Whether automation reduces time, cost and complication rates at scale.
3. *True information throughput.* Channel count is not the same as usable degrees of freedom. The key is stable decoding performance over time.
4. *Clinical expansion.* Paralysis and cursor control are the first focus. Speech, vision and other neurological applications require their own clinical evidence.

## Late October 2026 updates (reviewed Nov 1, 2026)

- *Speech result (Oct 28, 2026, company-reported):* Neuralink said one ALS participant in its VOICE study reached 75 words per minute with a 5.8% word error rate on a 125,000-word vocabulary in their first week. Not peer-reviewed; the company did not say whether 75 words per minute is a peak or an average, and did not disclose the task design. Inside BCI's independent write-up benchmarks it against published BrainGate and UC Davis figures (faster than any published result on that vocabulary, less accurate than UC Davis sustained accuracy). Source: <https://insidebci.com/news/2026-10-29-neuralink-voice-speech-75-words-per-minute-word-error-rate-als/>
- *Engineering sprint (Oct 29, 2026, company blog):* Neuralink posted a 72-hour hackathon at a VOICE participant's home, prototyping speech features: iPhone call integration via the Bloom app, hands-free voice activity detection, iOS keyboard dictation and a "Hey Neuralink" Grok agent. These are software demos, not trial results; the post includes no performance data. Sources: <https://neuralink.com/updates/72-hour-voice-hackathon/> and <https://insidebci.com/news/2026-10-31-neuralink-voice-hackathon-bloom-app-iphone-calls-grok-agent-austin-vivarium/>

## November 2026 updates (reviewed Nov 15, 2026)

- *PRIME2 registered (ClinicalTrials.gov, verified Nov 15, 2026):* NCT07929792, "An Early Feasibility Study of a Robotically Implanted Brain-Computer Interface for Neural Control of External Devices in Spinal Cord Injury, Amyotrophic Lateral Sclerosis, and Chronic Ischemic Stroke"; status recruiting; start date November 2026; enrollment target 10; listed site University of Miami. Chronic ischemic stroke is new among the listed conditions. Source: <https://clinicaltrials.gov/study/NCT07929792>

## Late November 2026 updates (reviewed Nov 28, 2026)

- *FDA approval of the LINK Pivotal Study (Nov 25, 2026, company-announced):* Neuralink said the FDA approved its LINK Pivotal Study, which the company describes as the first pivotal trial for an implantable BCI in the United States. The study evaluates safety and effectiveness in people with severe paralysis due to ALS, across multiple clinical sites, and enrollment is open. The announcement says the study builds on early feasibility studies in the US, Canada and the UK with "over 30 implanted participants" - a newer company figure than the 21 participants Neuralink reported in January 2026 and the 27+ in Neura Pod's October 2026 table; the company did not break the new count down by study or country. The FDA does not itself announce trial approvals of this kind, so the approval remains company-reported; independent outlets confirmed the announcement, not the underlying FDA action. Sources: <https://neuralink.com/updates/neuralink-receives-fda-approval-to-launch-link-pivotal-study/> and <https://www.bloomberg.com/news/articles/2026-11-25/neuralink-gets-clearance-for-brain-implant-trial-in-als-patients> and <https://www.theverge.com/tech/1043118/neuralink-fda-approval-implantable-brain-computer-interface-amyotrophic-lateral-sclerosis>

## December 2026 updates

- *Robotic arm embodiment (Dec 8, 2026, company engineering update):* Neuralink reported that participants in its CONVOY study are controlling a seven-degree-of-freedom robotic arm (six for hand position and orientation, one for the gripper) with the N1 implant, and that it received what it describes as the first FDA approval to investigate independent robotic-arm use with an implantable BCI, allowing some participants to use the arm at home without Neuralink engineers present. Company-reported engineering figures from the update: compound (multi-axis) calibration reduced eating cycle times by over 40%; nonlinear velocity mapping plus dynamic speed attenuation raised usable speed dynamic range from 20x to 67x; continuous learning from unlabeled independent-use data raised peak output speed on a fast-move evaluation from about 20 cm/s to about 2 m/s. These are company engineering metrics from a blog post, not peer-reviewed results. Stated next steps: higher-DoF hand and finger decoding, stimulation feedback, foundation models and shared autonomy. Source: <https://neuralink.com/updates/robotic-arm-embodiment/>

- *LINK Pivotal Study registration (Dec 14, 2026; registry checked Dec 17):* ClinicalTrials.gov lists NCT07990801 as recruiting, with the University of Miami the only site listed at this check. The single-group, open-label study plans to enroll 20 people with ALS to evaluate the N1 implant for control of external devices. Its primary measures track serious adverse device effects and performance on digital tasks such as clicking, scrolling and typing through the 90-day visit. No results are posted. Source: <https://clinicaltrials.gov/study/NCT07990801>
