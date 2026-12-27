---
title: "Neuralink Blindsight"
order: 43
pubDate: 2026-10-06
updatedDate: 2026-12-27
device_id: "BTSD-ACAD-0022"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-12-27
description: "Neuralink Blindsight, from the camera in the glasses to the electrodes in visual cortex. Includes the S2 chip, thread micrographs, a 3D model and a phosphene simulator."
modality: "Intracortical"
successRank: 43
website: "https://neuralink.com/trials/visual-prosthesis/"
axis: ["cortex"]
function: ["stimulation"]
form: ["fiber", "film", "microelectrode"]
regulatory: "investigational"
origin: "US"
tags: ["Neuralink", "visual prosthesis", "visual cortex", "breakthrough device"]
draft: false
---

## The S2 stimulation chip

At [46:30 in Neuralink’s June 2025 presentation](https://www.youtube.com/watch?v=FASMejN_5gs&t=2790s), the speaker mentions more than 1,600 channels. The slide gives the precise figure, **1,680 stimulation channels on each S2 chip**.

| S2 specification | What Neuralink showed |
| --- | --- |
| Stimulation | **1,680 channels per chip.** Neuralink hasn’t disclosed the chip count per implant, the number of wired contacts or how many outputs can fire at once. |
| Recording | **16 high dynamic range channels per chip.** The slide gives no routing diagram or recovery time after a stimulus. |
| Control | An integrated Arm Cortex-M23. The talk does not assign the image processing, wireless decoding or pulse scheduling to particular processors. |
| Process | The slide reads 22 nm, a semiconductor process designation. Electrode pitch remains unknown. |
| Electrical labels | The small print appears to read 1 nA–250 µA and ±2.5 V. The slide gives no load curve, tolerance or conditions for combining these limits. |
| Timing | The slide says 20 ns. It doesn’t identify what that interval measures. |

The last three rows come from small print on the slide. The video gives too little detail to verify the chip’s operating limits or infer the settings Neuralink would use in a person.

### Identity

<details>
<summary>Program, intended use and regulatory status</summary>

| Field | Evidence and limits |
| --- | --- |
| Device | [Blindsight visual prosthesis](https://neuralink.com/trials/visual-prosthesis/) |
| Manufacturer | Neuralink |
| Interface class | Intracortical visual prosthesis |
| Origin | United States |
| First demonstrated | [November 2022](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6260s) for the macaque eye movement demonstration. The S2 presentation followed in June 2025. |
| First human implant | Awaiting authorization according to the [22 December 2026 statement](https://x.com/elonmusk/status/2135451845967634938). |
| Species studied | Rhesus macaque |
| Regulatory status | [FDA Breakthrough Device designation](https://neuralink.com/updates/neuralink-receives-breakthrough-device-designation-for-blindsight/), September 2024. Investigational. |
| Function | Bypass the eyes and optic nerves by evoking visual sensations electrically. |
| Target tissue | Occipital visual cortex, including the banks of the calcarine sulcus. |

</details>

### A channel budget

Suppose a camera runs at 30 frames per second and each frame updates all 1,680 outputs. That works out to **50,400 updates per second**. At eight bits per brightness value, the image alone would take 403,200 bits/s. Addresses, timing and error correction add overhead. Sending only the values that change could save bandwidth. Each output could deliver several pulses between updates.

S2 has only 16 recording channels. Reading 1,680 contacts in groups of 16 would take 105 passes, assuming a switch could connect every contact to a recording channel. Neuralink hasn’t published a switching diagram. Even with that flexibility, the first and last groups would record at different times.

## Geometry and architecture

The [paired electron micrographs at 47:00](https://www.youtube.com/watch?v=FASMejN_5gs&t=2820s) show a standard recording thread beside a stimulation thread. The pale contact openings occupy more of the stimulation thread. The presenter attributes the change to a need for lower impedance during charge delivery.

How much larger are the contacts? The scale markings in the video are too small to read reliably. The [N1 drawings](/devices/02-neuralink-n1/#implant-assembly) give dimensions for a recording implant, so using them here would give a misleading estimate.

<details>
<summary>Thread dimensions, contact surfaces and placement</summary>

| Field | Evidence and limits |
| --- | --- |
| Interface type | Flexible penetrating leads carrying multiple contacts. |
| Array layout | [Micrographs](https://www.youtube.com/watch?v=FASMejN_5gs&t=2820s) show contacts distributed along a thread. The three-dimensional layout across threads remains unknown. |
| Electrode count | The chip supports 1,680 stimulation channels. Neuralink has not specified contacts per thread or total contacts per implant. |
| Pitch | No verified distance between stimulation sites. The [patent example](#where-the-published-dimensions-belong) describes a separate design. |
| Electrode lengths | The talk describes reaching buried cortex without giving a lead length or an insertion depth. |
| Shank width and thickness | The leads resemble ribbons. A transverse section with calibrated dimensions would establish width and thickness. |
| Tip and exposed site geometry | Larger openings are visible on the stimulation thread. The distal loop in the 3D drawing is illustrative. |
| Contact coating | The patents describe several coatings. The video doesn’t identify which one Neuralink used. |
| Insulation | Insulation covers the traces between contacts. The video gives no film thickness or composition. |
| Insertion method | [Neuralink describes robotic placement](https://www.youtube.com/watch?v=YreDYmXTYi4&t=5901s). The talk gives no final clinical targeting plan. |
| Anchoring and fixation | No published drawing shows the skull attachment or strain relief for the leads. |

</details>

### Electrode and channel physics

For a rectangular current phase of amplitude *I* and duration *t*, the delivered charge is *Q = It*. Its average geometric charge density is *Q/A*, where *A* is the exposed area. Doubling that area halves the average at fixed charge. Current can still concentrate at the edges, and the microscopic surface area depends on the coating.

The driver must supply enough voltage to cover both the resistive drop through tissue and the changing voltage across the electrode interface. A larger contact can ease that constraint. To calculate the voltage margin, an engineer would need the return electrode layout, a reference potential and measurements of voltage transients and residual charge. [Cogan’s review](https://doi.org/10.1146/annurev.bioeng.10.061807.160518) describes how electrode materials and waveforms affect charge injection.

<details>
<summary>Electrical measurements and recording channels</summary>

| Field | Evidence and limits |
| --- | --- |
| Exposed site area | Larger than on the recording thread shown alongside it. The area in µm² is unknown. |
| Electrode material | The slides identify neither the conductor nor the surface finish. |
| Impedance (with measurement frequency) | Neuralink describes a reduction in impedance. It gives neither a value in ohms nor a test frequency for this thread. |
| Noise floor or SNR | The S2 slide gives no input noise spectrum or signal-to-noise measurement. |
| Recording modality | [S2](https://www.youtube.com/watch?v=FASMejN_5gs&t=2790s) provides 16 high dynamic range recording channels. Artifact recovery remains unreported. |
| Sampling rate | No per-channel recording rate appears on the S2 slide. |
| Stimulation capability | 1,680 stimulation channels per S2 chip. The simultaneous channel limit is unknown. |
| Charge injection limit | The slide lists output ranges. A reversible charge limit would also require the contact material, area and waveform. |
| Reference and ground | No published wiring diagram identifies the stimulation return or recording reference. |

</details>

## Tissue interface and bioresponse

The left visual cortex represents the right half of the field, and vice versa. In V1 the upper bank of the calcarine sulcus represents the lower visual quadrant. The lower bank represents the upper quadrant. [Human visual field mapping](https://pmc.ncbi.nlm.nih.gov/articles/PMC6870278/) shows how the representation continues forward into the fold.

A millimeter of cortex near the occipital pole can represent a much smaller visual angle than a millimeter farther forward. This difference, called **cortical magnification**, makes a uniform spacing in tissue look uneven in visual space. Two contacts can also sit close across a fold while lying far apart along the cortical sheet.

A surgeon can use an anatomical map to locate vessels and follow the gray matter around the fold. Finding where a flash appears requires a separate map for each person. Even if a contact stays in place, the current needed to evoke a flash may change. Neuralink hasn’t published long-term measurements of those thresholds, perceived locations, tissue reactions or coating wear.

<details>
<summary>What is known about the tissue response</summary>

| Field | Evidence and limits |
| --- | --- |
| Target tissue | Gray matter along the visual cortical sheet. The layer reached by each site remains unknown. |
| Insertion trauma and BBB disruption | The threads penetrate tissue. No Blindsight-specific measurement of blood–brain barrier leakage was found. |
| Vascular disruption risk | Vessels constrain the approach to a buried bank. The public films give no vessel injury rate. |
| Micromotion sensitivity | The leads can flex with the tissue. How far the contacts move relative to nearby neurons is unknown. |
| Gliosis and encapsulation | No published measurements tracking glial growth around the threads over time. |
| Neuron loss near sites | No published counts of neurons at different distances from the contacts. |
| Foreign-body response mitigation | The leads are thin and flexible. Evidence that either property reduces chronic inflammation in this device is still needed. |
| Typical failure modes | Changes in impedance, loss of contact and drift in phosphene location are potential problems to measure. Their incidence is unknown. |

</details>

## System architecture

| Stage | From camera to cortex |
| --- | --- |
| Scene | [Neuralink’s program description](https://neuralink.com/trials/visual-prosthesis/) places the camera outside the body. A camera fixed to glasses follows the head even when the eyes turn independently. |
| Encoding | A processor must choose which image features to preserve. Compare brightness with edges in the simulator. A dark door frame against a bright wall can survive edge extraction while the texture inside the doorway disappears. Neuralink has not released its encoding algorithm. |
| Registration | A calibration map relates each contact to the position, size and brightness of the light it evokes. Gaze can shift that position. A camera image therefore needs a coordinate system tied to the observer. |
| Transmission | The proposed wireless link carries visual information to the implant. Packet format, compression, buffering, refresh rate and total delay are unknown. |
| Output | Stimulation circuitry delivers current through the selected sites. The path back through a return electrode matters as much as the active contact. The 2025 slides leave the return layout and the scheduling of neighboring channels open. |
| Observation | The observer can report a spot by pointing, drawing or choosing a target. The result can be compared with the predicted location and used to revise the map. |

<details>
<summary>Power, telemetry, packaging and surgery</summary>

| Field | Evidence and limits |
| --- | --- |
| Onboard electronics | Custom S2 stimulator with recording circuitry and an Arm Cortex-M23. |
| Data path | Camera → image processor → wireless link → implant → cortical contacts. |
| Telemetry bandwidth | The [channel budget](#a-channel-budget) gives an illustrative payload. No measured radio throughput is available. |
| Sampling rate | The camera frame rate and the stimulation update rate remain unspecified. |
| Power | No public power budget separates the radio, digital processing and output drivers. |
| Thermal management | Average dissipation, peak temperature and duty-cycle limits remain unknown. |
| Packaging and hermeticity | Neuralink hasn’t released the seal design, feedthrough layout or leak-test results. |
| MRI compatibility | No verified MR conditions for an implanted Blindsight system. Preoperative imaging cannot establish compatibility. |
| Surgical complexity | The proposed approach reaches deep into a fold. Neuralink gives no procedure time or number of insertion paths. |
| Output connectors | Wireless external communication. The internal connection from each die to the flexible leads is undisclosed. |

</details>

### How do you calibrate a person who cannot see the target?

In the [2022 macaque work](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6080s), the animal could see a changing checkerboard. An infrared camera tracked fixation. Averaging the frames just before a recorded spike identified parts of the screen that drove the neuron. This technique is called reverse correlation. A person with no light perception cannot use that same visual stimulus to mark out receptive fields.

In [Neuralink’s 2025 example](https://www.youtube.com/watch?v=FASMejN_5gs&t=2855s), the observer would point toward electrically evoked lights while a system tracks the eyes and arm. The animation shows three sites. If two lights merge, which contact produced the light the person points to? Testing one site at a time would give a baseline for comparison.

[Caspi and colleagues](https://pubmed.ncbi.nlm.nih.gov/33991713/) measured how cortical phosphenes moved with gaze in blind participants. Neuralink has also [advertised work on smart glasses, eye tracking and vision encoding](https://job-boards.greenhouse.io/neuralink/jobs/7571489003). The listing doesn’t say which sensors the team chose or how calibration would work for someone who has lost both eyes.

Another team developed [NEUmap](https://doi.org/10.1016/j.brs.2025.103019). It estimates relative locations from correlations in spontaneous cortical activity, then uses a few reported positions to orient and scale the map. The team mapped 73 to 91 of 96 electrodes per person in three blind participants. Neuralink has not said it uses this method. Whether an S2 system can collect the simultaneous recordings such a method needs depends on its routing.

## Clinical and preclinical evidence

| Date | Public record |
| --- | --- |
| 30 November 2022 | Neuralink [reported experiments in two rhesus macaques](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6024s). The eye movement toward an electrically cued location supports spatial localization. An eye trace cannot establish the perceived color or shape of a light. |
| 17 September 2024 | Neuralink [announced FDA Breakthrough Device designation](https://neuralink.com/updates/neuralink-receives-breakthrough-device-designation-for-blindsight/). The [FDA program](https://www.fda.gov/medical-devices/how-study-and-market-your-device/breakthrough-devices-program) expedites development and review. Marketing authorization requires a separate decision. |
| 4 February 2025 | [A Penn seminar by Neuralink investigator Daniel Adams](https://cni.upenn.edu/node/528) described a wireless implant that could transmit recordings and receive stimulation commands. The abstract describes a general platform for preclinical work. |
| 27 June 2025 | The [summer presentation](#film-index) introduced S2, showed the thread comparison and illustrated a calibration procedure. Its dot patterns are simulated. |
| 22 December 2026 | [Elon Musk wrote](https://x.com/elonmusk/status/2135451845967634938) that the device was ready for a first human implant and still awaiting FDA authorization. He also described five years of work in monkeys. The statement supplies no individual follow-up records. |
| 27 December 2026 | Neuralink’s [registry](https://neuralink.com/trials/visual-prosthesis/) invites interest in future studies. Searches of ClinicalTrials.gov for [Blindsight](https://clinicaltrials.gov/search?term=Blindsight) and [Neuralink](https://clinicaltrials.gov/search?term=Neuralink) yielded no verifiable human Blindsight outcomes. The company’s motor implant trials address a different question. |

<details>
<summary>Participants, follow-up and trial records</summary>

| Field | Evidence and limits |
| --- | --- |
| Human subjects | No verified human outcome in the sources reviewed through 27 December 2026. |
| Preclinical cohort | Two rhesus macaques in the [2022 presentation](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6024s). The team shows one animal doing the gaze task. |
| Follow-up duration | The December statement refers to five years of work. Individual implant lifetimes cannot be inferred from elapsed program time. |
| Indications | Blindness where cortical stimulation might bypass damage to the eyes or optic nerves. Eligibility will depend on the study protocol. |
| Trials and registries | [Patient registry for future studies](https://neuralink.com/trials/visual-prosthesis/). A registry of interested volunteers gives no enrollment count. |
| Primary outcomes | The animal experiment measures eye movement toward a cued location. No human primary endpoint was verified. |
| Key limitations | The sighted animals could fixate a visible target. People without light perception would need a different calibration procedure. |

</details>

### Performance envelope

Detecting a flash is the first test. To measure **coverage**, plot every location where a person reliably sees one. To test **discrimination**, ask whether two flashes appeared in the same place and which came first. A **recognition** test might ask the person to read unfamiliar letters with the system switched on and off.

Time matters here. Someone who can scan a letter for ten seconds has a different task from someone who gets a single glance. To compare results across visits, record the viewing time, the number of usable contacts and how often each person answers correctly relative to chance. As of December 2026, there are no verified human Blindsight measurements of acuity, field width, reading speed or the fraction of contacts that produce distinct lights.

<details>
<summary>Yield, longevity and adverse events</summary>

| Field | Evidence and limits |
| --- | --- |
| Acute yield | No published count of contacts that reliably evoke a light on first testing. |
| Chronic yield | No published count of contacts still working at follow-up. |
| Stability over time | Repeated tests could show whether a light moves or gets harder to evoke. Neuralink hasn’t released those maps. |
| Longevity | No verified distribution of device service life or lead survival. |
| Revision and explant experience | No human Blindsight revision or removal series was available. |
| Adverse events | Without human follow-up data, there’s no basis for estimating complication rates. |
| Notable demonstrations | [Receptive field mapping](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6080s) and [gaze shifts after stimulation](https://www.youtube.com/watch?v=YreDYmXTYi4&t=6260s). The 2025 letters illustrate proposed calibration. |

</details>

### Engineering tradeoffs

<details>
<summary>Coverage, selectivity and scaling</summary>

| Field | Evidence and limits |
| --- | --- |
| Strengths | Intracortical leads could reach buried visual representations and bypass a damaged optic nerve. |
| Limitations | Each observer needs a map. Eye movements, missing sites and overlapping lights can change the apparent scene. |
| Scaling constraints | More outputs increase the burden on wiring, power, scheduling and calibration. Distinct percepts depend on where stimulation recruits neurons. |

</details>

## Patents

Neuralink’s patents describe several ways to make and place a thread. Only some features, such as the openings over the contacts, are visible in the [2025 micrographs](https://www.youtube.com/watch?v=FASMejN_5gs&t=2820s).

| US patent | Engineering detail and remaining question |
| --- | --- |
| [12,539,083](https://patents.google.com/patent/US12539083B2/en) · 2026 | Claim 1 describes contacts extending beyond a dielectric edge. Claims 10 and 11 describe coating options including PEDOT:PSS and iridium oxide on gold. The video does not identify the Blindsight coating. A recording reference in claim 2 does not locate a stimulation return. |
| [11,444,056](https://patents.google.com/patent/US11444056B2/en) · 2022 | A thin film fits between an integrated circuit and a board. Aligned openings allow connections to pass through the film. It illustrates how many fine traces might leave the array. S2 bond geometry and package dimensions remain unknown. |
| [11,712,306](https://patents.google.com/patent/US11712306B2/en) · 2023 | Optical coherence tomography provides local depth information for a surgical robot. Measuring a surface can help position a tool. It cannot identify which part of the visual field that point represents. |

### Where the published dimensions belong

[Claim 3 of the electrode patent](https://patents.google.com/patent/US12539083B2/en#claims) describes a version with 20 to 50 contacts, a center spacing of 45 to 55 µm and a contact area below 350 µm². Claim 5 describes a polyimide dielectric with metal traces and contacts. The patent family dates to 2018. Neuralink hasn’t identified the thread in the 2025 video as this particular design.

For example, 20 contacts at 50 µm pitch would span 950 µm from the first center to the last. That leaves the lead length above the array, the length of the tip and the angle through the cortical ribbon undetermined. The model therefore uses four enlarged contacts to show the wiring without assigning a physical scale.

See the [N1 thread drawings](/devices/02-neuralink-n1/#thread-atlas) for recording designs and the [Dobelle](/devices/34-dobelle-cortical-visual-prosthesis/) and [Orion](/devices/166-cortigent-orion-visual-cortical-prosthesis/) entries for other approaches to cortical vision. The [Vision Laboratory](/simulations/retinal-implant/#blindsight) runs the same camera frame through a retinal implant model and this cortical simulation.
