---
title: "Neuralink (company brief)"
order: 1
pubDate: 2026-02-02
updatedDate: 2026-12-27
lastVerified: 2026-12-27
description: "Neuralink’s N1 implant and R1 robot, from the first PRIME surgery to the LINK pivotal study, with accounts of robotic arm control, speech decoding and visual stimulation."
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
In the weeks after Noland Arbaugh received the first human [Neuralink N1](/devices/02-neuralink-n1/) in January 2024, several threads pulled back from the cortex. With fewer electrodes picking up useful signals, Arbaugh had trouble controlling the cursor. Neuralink adjusted the software to make better use of the remaining signals. Arbaugh then beat his previous score. <sup><a href="#source-01" aria-label="Source 01">01</a></sup>

How long the threads will keep recording useful signals remains an open question.

## The platform

### From a cable to a cranial implant

Neuralink’s 2019 paper described a research instrument that could stream recordings from 3,072 electrodes over a USB-C cable. Its largest array carried 96 threads with 32 sites apiece. Researchers could inspect the full electrical waveform on every channel. <sup><a href="#source-02" aria-label="Source 02">02</a></sup>

For the first human trial, PRIME, Neuralink moved the battery, radio and signal processing circuits into a sealed housing. Participants could use a laptop at home without a cable passing through the scalp. The R1 robot places the flexible ends of the [electrode array](/devices/02-neuralink-n1/#thread-atlas) in the cortex. The body of the implant sits in the skull. <sup><a href="#source-03" aria-label="Source 03">03</a></sup>

The early PRIME implant carried *1,024 electrodes on 64 independently placed threads*. Several electrodes can pick up activity from the same cell, and one electrode can pick up activity from several cells. A decoder uses patterns across those contacts to estimate the intended movement.

The [implant assembly](/devices/02-neuralink-n1/#implant-assembly) follows Neuralink’s April 2024 exploded drawing. For scale, the company photographed the assembled N1 beside a US quarter in May 2025. <sup><a href="#source-03" aria-label="Source 03">03</a></sup> <sup><a href="#source-04" aria-label="Source 04">04</a></sup>

### What a participant takes home

In the Telepathy program, a participant imagines moving a hand. Software on a supplied MacBook learns to translate patterns of activity into cursor movement and left, right and middle clicks. Participants can also use the computer to operate other devices. Neuralink reports about four hours of use per charge. Participants can keep working while a coil in a cap charges the implant through the scalp. <sup><a href="#source-05" aria-label="Source 05">05</a></sup>

## Clinical progress

### Early feasibility

The original US [PRIME study](https://clinicaltrials.gov/study/NCT06429735) tracks participants for several years. At 12 months, investigators report complications from surgery separately from problems with the device. Three additional protocols cover [Canada](https://clinicaltrials.gov/study/NCT06700304), [Great Britain](https://clinicaltrials.gov/study/NCT07127172) and the [United Arab Emirates](https://clinicaltrials.gov/study/NCT06992596).

Toronto Western Hospital performed the first two Canadian implantations on August 27 and September 3, 2025. University College London Hospitals reported seven GB-PRIME surgeries between October and December of that year. These hospital counts overlap with the company’s totals. <sup><a href="#source-06" aria-label="Source 06">06</a></sup> <sup><a href="#source-07" aria-label="Source 07">07</a></sup>

By November 25, 2026, Neuralink reported *more than 30 implanted participants* across its early feasibility studies in the US, Canada and UK. The separate US [PRIME2 protocol](https://clinicaltrials.gov/study/NCT07929792) includes chronic ischemic stroke alongside spinal cord injury and amyotrophic lateral sclerosis (ALS). It plans to enroll ten people and follows serious adverse device effects through 90 days. <sup><a href="#source-08" aria-label="Source 08">08</a></sup>

### What the pivotal study measures

On December 23, 2026, Neuralink announced the first implantation in its US *LINK pivotal study*. The University of Miami confirmed that its team performed the operation in December after ten earlier feasibility implantations there. The FDA authorized the study. The N1 remains investigational. <sup><a href="#source-08" aria-label="Source 08">08</a></sup> <sup><a href="#source-09" aria-label="Source 09">09</a></sup>

LINK plans to enroll up to 20 adults with ALS. Investigators compare each person’s ability to scroll, type and drag objects before and after implantation. They also record serious adverse device effects through day 90. The protocol calls for about two years of follow-up, with an optional third year. <sup><a href="#source-10" aria-label="Source 10">10</a></sup>

## Placing the threads

### Motion, spacing and retention

For the second participant, the surgical team reduced movement of the brain during the operation and narrowed the gap between implant and cortex. In August 2024 Neuralink reported that it had seen no retraction in this participant. In January 2026 it reported better signal quality in 18 of the next 20 participants after the changes. The company gave no count of threads that stayed at their original depth. <sup><a href="#source-11" aria-label="Source 11">11</a></sup> <sup><a href="#source-12" aria-label="Source 12">12</a></sup>

A thin thread bends as the brain moves relative to the skull. Its slack and curvature affect which neurons lie within recording range. Neuralink published tissue sections from a six-month animal study showing neurons and glial cells around the threads. <sup><a href="#source-04" aria-label="Source 04">04</a></sup>

### Seeing through the dura

Early PRIME operations exposed the cortical surface by removing a patch of the dura, the tough membrane under the skull. In May 2026 the Toronto team passed threads directly through the membrane. Neuralink released its account on June 30. The surgeons still needed an opening in the skull. <sup><a href="#source-03" aria-label="Source 03">03</a></sup> <sup><a href="#source-13" aria-label="Source 13">13</a></sup>

The intact dura hides the vessels underneath it. Near-infrared video angiography with indocyanine green reveals blood vessels. Optical coherence tomography measures the changing distance between the dural surface and cortex. The team also describes a slightly larger insertion needle and a synthetic test membrane chosen to mimic the thickness and puncture resistance of dura. <sup><a href="#source-13" aria-label="Source 13">13</a></sup>

The [R1 cross-section](/devices/02-neuralink-n1/#robot-insertion) shows both approaches. Comparing complication rates and long-term thread retention will take more cases.

## Decoding movement

### How a decoder handles drift

The same attempted reach can produce a different pattern of spikes a few days later. If the cursor starts to drift, the user can recalibrate the decoder by aiming at a series of targets.

In October 2026 Neuralink described more than 50,000 hours of recordings collected during ordinary use across participants. The team trained a separate encoder on each participant’s recordings. The model received spikes from half the channels and learned to predict activity on the remaining half. This step required no labels for intended movements. The team then trained a decoder to translate the patterns into cursor commands. <sup><a href="#source-14" aria-label="Source 14">14</a></sup>

Neuralink reported personal bests for six participants and *11.32 bits per second* for one. The score reflects how quickly a participant selects targets on a grid, with a penalty for wrong clicks. The [wireless data rate](/devices/02-neuralink-n1/#signal-path) measures how much information the implant sends to the computer. <sup><a href="#source-14" aria-label="Source 14">14</a></sup>

### From a cursor to a fork

[CONVOY](https://clinicaltrials.gov/study/NCT06710626) studies assistive devices in people who already have a PRIME implant. To bring food to the mouth, a user needs to move the robotic hand in three directions, rotate it about three axes and operate the gripper. These seven commands often overlap.

Participants could control individual movements yet struggled to combine them. Neuralink found that the activity during a combined movement differed from the sum of the patterns it saw during isolated movements. It began training with combinations such as reaching while rotating the wrist. Participants first imagined following a virtual hand, then steered it themselves and corrected errors as they watched it move. <sup><a href="#source-15" aria-label="Source 15">15</a></sup>

In December 2026 Neuralink reported that the new calibration cut the time per bite by more than 40%. Some participants also tested the arm without an engineer in the room. The report gave no figures for how often participants finished a meal independently. <sup><a href="#source-15" aria-label="Source 15">15</a></sup>

## Speech and vision

### VOICE and attempted speech

The [VOICE study](https://clinicaltrials.gov/study/NCT07224256) at UT Southwestern records from speech motor cortex while a participant attempts or imagines speaking. The decoder produces text. A separate synthesizer can speak the words using a voice reconstructed from earlier recordings of that person. <sup><a href="#source-16" aria-label="Source 16">16</a></sup>

Neuralink’s trial page reports a median speed of about 50 words per minute. A separate October announcement described one participant reaching 75 words per minute with a 5.8% word error rate in the first week, using a vocabulary of 125,000 words. The announcement did not specify whether the sentences were prompted or spontaneous. The registered secondary endpoint counts the monthly maximum of *correct* words per minute. <sup><a href="#source-16" aria-label="Source 16">16</a></sup> <sup><a href="#source-17" aria-label="Source 17">17</a></sup>

During a 72-hour visit to a participant’s home, engineers tested ways to detect when the user wanted to begin and end a sentence. They also tried dictation through the iOS keyboard and faster text correction in the Bloom app. <sup><a href="#source-18" aria-label="Source 18">18</a></sup>

### Blindsight and visual perception

[Blindsight](/devices/43-neuralink-blindsight/) would convert camera images into electrical stimulation of the visual cortex, bypassing damaged eyes or optic nerves. Neuralink announced FDA Breakthrough Device designation in September 2024. The company describes US human studies as future work. Its public material does not establish what a person could recognize or how many distinct points of light the implant could produce. <sup><a href="#source-19" aria-label="Source 19">19</a></sup>

The [S2 chip shown in June 2025](https://www.youtube.com/watch?v=FASMejN_5gs&t=2790s) has 1,680 stimulation channels and 16 recording channels. Neuralink also showed [larger contacts on the stimulation threads](https://www.youtube.com/watch?v=FASMejN_5gs&t=2820s). The [3D cutaway](/devices/43-neuralink-blindsight/#blindsight-model) follows the leads into a fold in visual cortex. The [phosphene simulator](/devices/43-neuralink-blindsight/#phosphene-simulator) shows how nearby lights can merge as the number of active sites increases.

## Company and funding

Founded in 2016, privately held Neuralink is headquartered in Austin, Texas, with operations in Fremont and South San Francisco, California. The company announced a $650 million Series E round in June 2025. Neura Pod puts the pre-money valuation at about $9 billion. Its much higher December 2026 estimate of $70 billion uses a private share price and an inferred share count. Neuralink has not confirmed that count. <sup><a href="#source-20" aria-label="Source 20">20</a></sup> <sup><a href="#source-21" aria-label="Source 21">21</a></sup>

### What Neuralink builds in house

The Fremont team makes polymer electrode arrays in a cleanroom. Its equipment descriptions cover photolithography, thin-film deposition, plasma etching, polyimide processing, electroplating, inspection and release. Assembly roles in Austin cover flip-chip bonding, potting, laser welding and electrical tests. The R1 team also makes microscopic insertion needles using laser machining. <sup><a href="#source-22" aria-label="Source 22">22</a></sup> <sup><a href="#source-23" aria-label="Source 23">23</a></sup>

The [manufacturing section](/devices/02-neuralink-n1/#fabrication) shows where these processes enter N1 production. The [patent record](/devices/02-neuralink-n1/#patent-record) illustrates alternative ways to carry many electrical connections through the sealed housing. Neuralink has yet to identify the seal used in each clinical version.

## Key questions

Neuralink outlined a move toward roughly 3,000 electrodes and new mechanical features for retaining threads in January 2026. Its earlier wired research array reached a similar electrode count. The [Fall 2025 slide](/devices/02-neuralink-n1/#scaling) suggests one possible layout. Neuralink has yet to confirm the number of sites per thread for that design. <sup><a href="#source-02" aria-label="Source 02">02</a></sup> <sup><a href="#source-12" aria-label="Source 12">12</a></sup>

- *Recording lifetime.* How many contacts still carry useful signals after one year, and what does imaging show about where their threads ended up?
- *Time spent using the system.* How much of each week goes toward charging, calibration and troubleshooting, and how much time can a participant use the device without assistance?
- *Everyday performance.* Can a person complete a familiar task more reliably with the implant than with their previous assistive technology, including on days when the signal is poor?
