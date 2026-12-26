---
title: "Science biohybrid implant for Parkinson’s disease"
order: 220
pubDate: 2026-12-26
updatedDate: 2026-12-26
device_id: "BTSD-IMBCI-00SCBH-03"
interface_class: "other"
status: "preclinical"
last_updated: 2026-12-26
description: "Science Corporation proposes using a light-emitting mesh and grafted neurons to time dopamine release in the motor putamen. Could a well-executed reach teach the next one?"
modality: "Other"
successRank: 22
website: "https://science.xyz/news/biohybrid-parkinsons/"
axis: ["deep-brain"]
function: ["stimulation"]
form: ["array", "regenerative"]
regulatory: "investigational"
origin: "US"
tags: ["Science Corporation", "Parkinson's disease", "Parkinsons", "dopamine", "biohybrid", "putamen", "optogenetics", "microLED", "cell therapy", "closed loop", "motor learning"]
draft: false
---

# Science biohybrid implant for Parkinson’s disease

## The next reach

Imagine reaching for a cup ten times. On the seventh try, your hand travels quickly and directly to the handle. A sensor recognizes the reach, and a controller selects a group of grafted neurons in the part of the putamen associated with your arm. Light makes those neurons fire. Dopamine arrives while some of the synapses involved in that reach are still sensitive to it.

**The question is what happens on reach eight.** If the burst helps those recently active connections strengthen, the next attempt might be easier to execute with the same speed and accuracy. That prediction is specific enough to test by moving the burst a few seconds later and keeping the rest of the experiment unchanged.

[Science Corporation](/companies/06-science-corporation-company-brief/) named Parkinson’s disease as its first biohybrid indication on December 15, 2026. In the [company film at 0:40](https://www.youtube.com/watch?v=AvrhaJ78YH8&t=40s), the team describes more confidence in controlling time than in controlling location. The difference is built into the device. Electronics select which cells see light. Biology determines where their axons end up.

## What the implant contains

The [company illustration](https://www.massdevice.com/science-corp-targets-parkinsons-disease-with-biohybrid-brain-implants-bci/) shows a cylinder of open diamond mesh, with fine electrical traces following the struts. At some intersections sit tiny light sources. Others carry electrodes. Inside is a hydrogel containing dopamine-producing neurons. Their processes extend through the openings. The [announcement](https://science.xyz/news/biohybrid-parkinsons/) assigns the job of triggering release to the microLEDs. The drawing leaves the electrodes’ specific role open.

In [WIRED’s interview](https://www.wired.com/story/science-corp-living-brain-implant/), the reported outside diameter is about 0.5 mm and the possible length reaches 20 mm. That gives a 40 to 1 length-to-diameter ratio at the long end. The viewer enlarges a short section so the internal arrangement is legible. Its GLB download contains the scaffold, traces, leads, electrodes, emitters, hydrogel, cells and neurites as separate objects.

**A light pulse starts an electrical event in a living cell.** An opsin is a membrane protein that responds to light. In the proposed excitatory design, opening light-sensitive channels allows current to flow into the graft neuron. If the voltage reaches threshold, an action potential travels along its axon. At release sites, voltage-gated calcium channels open. Calcium entry promotes vesicle fusion and dopamine enters the extracellular space. Nearby receptors respond. Dopamine transporters remove transmitter, and presynaptic D2 autoreceptors help restrain further release.

That sequence puts a limit on what an engineer can command. Two identical light pulses can produce different amounts of dopamine because the available vesicles, firing history, feedback and local uptake differ. A recording electrode might confirm an electrical response while the chemical response at a distant terminal has changed. Measuring the first would leave the second unresolved.

**Why put light next to the cells?** An electric field strong enough to excite a graft can also recruit passing host axons. Those axons carry some of the very signals the experiment is trying to reinforce. Light offers a way to select graft cells by their sensitivity to it. The tradeoff moves to stable opsin expression, light distribution and heat. The [white paper, pp. 21–24](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=21), discusses fast opsins that can follow short pulses and slower, sensitive variants that could elicit bursts during longer illumination. Sustained depolarization can also stop a cell from firing. No final opsin, color or optical power is specified.

## Why the putamen matters

In the healthy brain, dopamine neurons in the substantia nigra project to the striatum. Parkinson’s disease progressively depletes that input, especially in the posterior putamen. This region receives signals from motor cortex and participates in selecting and learning actions. A graft placed directly there has a comparatively short distance to grow before it reaches its targets. It also receives a different set of inputs from the neurons it replaces.

A graft can receive host connections. The open question is whether those connections reproduce the timing that matters during a particular movement. Science proposes adding a second route into the graft, through the LEDs, so that a controller can deliberately change its firing during training.

Consider the alternatives in [the paper’s circuit comparison](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=28). Levodopa supplies a precursor the brain can turn into dopamine. Subthalamic deep brain stimulation changes activity in a connected part of the basal ganglia and can respond rapidly to a signal. A conventional graft can replenish local dopamine, but a therapist cannot tell it which reach to reinforce. Science’s proposal adds that command. Its value depends on whether it improves learning enough to justify keeping electronics next to living cells.

The [paper’s circuit model, pp. 7–13](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=7), gives dopamine two related jobs.

- **Background activity.** Regular firing maintains local dopamine between movements. In the proposed account, this helps set the excitability of direct-pathway projection neurons and limits strengthening of certain inputs to indirect-pathway neurons through D2 receptors.
- **Brief bursts.** A transient rise can favor strengthening of recently active cortical inputs to D1-expressing direct-pathway neurons. The inputs active during one reach differ from those active during another. This is one way a broadly distributed chemical signal could help reinforce a specific action.

A dendritic spine provides a clue to the timing. In [Yagishita and colleagues’ mouse experiments](https://doi.org/10.1126/science.1255514), activating dopamine fibers about 0.3 to 2 seconds after glutamatergic input promoted enlargement of the stimulated spine. Calcium-dependent processes briefly left it sensitive to a later dopamine signal. This work used neurons in the nucleus accumbens. Applying the interval to the human motor putamen is one of the paper’s major extrapolations. Local acetylcholine signaling may also have to coincide with the burst.

This distinction matters for the claim of recovery. Training could improve a practiced movement even as the underlying degeneration continues. The proposal addresses lost dopamine and motor learning. Whether it can protect surviving neurons is a separate biological question.

## How the controller would choose

A person can move a cup quickly by leaning forward, swinging the shoulder or overshooting the handle. A speed detector alone would reward some poor attempts. For a reach, a more useful rule would compare early speed with recent reaches to the same target, reject motion in the wrong direction and withhold the burst if confidence is low. The controller would still need to learn whether those early signs predict a successful finish.

The [proposed schedule in Table 1](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=20) uses the start of visible movement as zero. Times overlap because several signals can be processed at once.

| Time from onset | What happens | What it tells the controller |
| --- | --- | --- |
| −1.5 s to onset | Sensorimotor cortical rhythms change during preparation | An implanted cortical array could flag an intended movement and suggest the body part. |
| +30 to 80 ms | Motion or muscle signals confirm onset | An inertial sensor detects the moving limb. Muscle activity can begin before visible motion. |
| +100 to 250 ms | Early speed and trajectory are assessed | Rank this attempt against comparable movements under similar medication and fatigue conditions. |
| +150 to 300 ms | The controller addresses the chosen deposits | Withhold light on an uncertain or poorly executed attempt. |
| +155 to 310 ms | Graft cells begin firing | The paper allows a few milliseconds for optical activation. |
| +170 to 330 ms | Dopamine begins to rise at nearby synapses | Electrical firing and chemical arrival have different latencies. |
| +450 to 800 ms | The proposed firing bout ends | Uptake continues to shape the falling signal. |

The paper considers electrocorticography, local field potentials, muscle recordings and wearable motion sensors. These are candidate inputs. A controller using a wrist sensor could close a loop around movement without ever measuring dopamine. Closing a second loop around actual dopamine release would require a chemical measurement or a validated estimate of it.

**What might an hour of practice demand?** As an engineering example, assume 300 selected movements per hour, each commanding a 400 ms burst. That gives 120 seconds of burst time, or 3.3% of the hour. If three sites fire together each time, the system delivers 360 site-seconds. Those figures describe the burst envelopes. Actual LED on-time depends on the pulse pattern within each envelope, and peak heat depends on how many neighboring emitters operate together.

## How precisely could it target a limb?

The body map in the posterior putamen places leg, arm and face representations roughly from top to bottom, with overlap. [Figure 2 and Box 2](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=14) use three tracks and three deposits per track to ask whether a row could preferentially address one region. Earlier cell transplants inform the spacing. Science also discusses a continuous distribution of cells along a track, in which case a deposit would become a group of cells selected by nearby emitters.

Three distances determine what an optical address means.

| Distance | Physical meaning |
| --- | --- |
| Order of 10 µm | Local influence of dopamine around a release site in the paper’s estimate. Uptake and release history matter. |
| 4–6 mm across | Estimated region reached collectively by axons from a graft deposit. Each terminal releases dopamine locally within that territory. |
| Roughly 5–7 mm high | Illustrative height of one movement territory. The borders vary across people and neighboring representations overlap. |

In the viewer’s default geometry, adjacent rows are 4 mm apart. Two spherical fields of radius 2.5 mm share **5.6%** of the volume of either sphere. Increase the radius to 3 mm and decrease the separation to 3 mm and that becomes **31.25%**. A smaller LED would do little to correct this overlap if the same neurons still send axons to both regions.

A useful engineering measurement would be a map with one column per illuminated group and one row per territory. Each entry would be the change in dopamine in that territory when that group is driven. Two nearly identical columns would expose a pair of nominally independent channels with little independent biological control. Science proposes mapping release during sustained stimulation with PET. Such a map could estimate spatial preference, while subsecond timing would need a faster measurement.

## What the evidence shows

| Evidence | Result | Question it leaves open |
| --- | --- | --- |
| [Science’s cortical implant, 2024 preprint](https://science.xyz/papers/science-biohybrid-microwell-manuscript.pdf) | Five of nine grafted mice reached criterion in an optical detection task. An external light source drove cortical cells on a surface scaffold. | Can a penetrating mesh drive dopamine release reliably in the putamen? |
| [Science’s Parkinson’s program, reported by WIRED](https://www.wired.com/story/science-corp-living-brain-implant/) | The team described transplanted cells responding to light and changes in abnormal mouse behavior after dopamine loss. | The report gives no cohort size, effect distribution or comparison of contingent with mistimed bursts. |
| [Steinbeck et al., 2015](https://doi.org/10.1038/nbt.3124) | Optically silencing human-derived dopamine grafts in mice brought motor deficits back reversibly. | Does adding bursts improve on a functioning graft? |
| [Markowitz et al., 2023](https://doi.org/10.1038/s41586-022-05611-2) and [Liu et al., 2025](https://doi.org/10.1038/s41593-025-02102-1) | In mice, dopamine manipulation influenced later use of particular actions. In a separate lever task, rapid fluctuations did not specify the vigor of a press already underway. | How well does that distinction carry over to rehabilitation in people? |
| [Cavallo et al., 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12422180/) | In 24 people with Parkinson’s, 300 ms bursts of subthalamic electrical stimulation paired with faster reaches favored subsequent speed compared with bursts paired with slower reaches. | The intervention was electrical. Its result does not identify dopamine as the cause. |
| [Tabar et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40240592/) | In an open-label trial of 12 recipients, putaminal fluorodopa uptake increased at 18 months after cell transplantation. | Imaging supports graft function but cannot establish movement-locked release. |
| [Sawamoto et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40240591/) | Seven people received grafts. Four of six evaluated for efficacy improved on off-medication motor scores at 24 months. | This small open-label trial lacked an untreated comparison and used no optical controller. |

## The experiment that would settle the timing question

The strongest comparison would give the same graft the same number of light commands at the same sites, but shuffle the timing in one condition. A passive period would measure the graft’s contribution on its own. A fourth condition with evenly distributed stimulation could help distinguish a short burst from a more sustained increase.

The critical outcome is performance on **later, unstimulated attempts**. Measure speed alongside endpoint error, trajectory, compensatory movements, retention and involuntary movement. Test an untrained direction or limb as well. A benefit confined to the practiced action would tell a different story from a general increase in movement.

Matching light exposure alone cannot guarantee equal dopamine exposure. Release depends on the recent firing history of each cell. A convincing comparison would check the chemical response separately and account for learning carried from one training block to the next. Otherwise, an apparent advantage of timing could simply reflect more transmitter or more practice.

## Identity

| Field | Value and source scope |
| --- | --- |
| Device | Science biohybrid implant for Parkinson’s disease. Descriptive catalog name. |
| Canonical ID | BTSD-IMBCI-00SCBH-03 |
| Manufacturer | Science Corporation, Alameda, California |
| Origin | Science biohybrid program. Alan R. Mardinly authored the December 2026 white paper. |
| Interface class | Penetrating optical and cellular interface in the deep brain |
| First demonstrated | Program announced for Parkinson’s in 2026. Mouse work described in a December interview. Integrated movement-triggered performance remains unreported. |
| First human implant | No implant of the combined system reported in the reviewed material |
| Species studied | Mouse work reported for the program. Human evidence below concerns other interventions. |
| Regulatory status | Investigational. Science states that no regulator has approved the implant. |
| Function | Optical stimulation of grafted dopamine neurons under proposed movement feedback |
| Target tissue | Motor territory of the posterior putamen, part of the striatum |

## Geometry and architecture

| Field | Value and source scope |
| --- | --- |
| Interface type | Penetrating, cell-bearing cylindrical mesh with hydrogel, electrodes and integrated light sources |
| Array layout | Diamond openings and conductors along the struts in Science’s drawing. Three tracks with nine deposits per side illustrate one addressing scheme. |
| Footprint | A circular envelope 0.5 mm across occupies about 0.196 mm² in cross section, calculated as π times radius squared. The open mesh fills only part of that area. |
| Electrode count | Electrode symbols appear in the drawing. Count, active subset and number of electronic channels remain unspecified. |
| Pitch | The paper estimates 3–4 mm between tracks and 3–5 mm between deposits along a track. Actual electrode and emitter pitches are unpublished. |
| Electrode lengths | Individual contact lengths are unspecified. WIRED reports an overall implant length up to 20 mm. |
| Shank width and thickness | Approximately 0.5 mm outside diameter per WIRED. Mesh wall thickness and trace widths are unresolved. |
| Tip and exposed site geometry | Rounded contact symbols in the illustration. Distal tip profile and active aperture dimensions remain open. |
| Contact coating | No specific conductor finish disclosed for this configuration |
| Insulation | The illustration shows traces on a scaffold. Its dielectric stack and moisture barrier are unspecified. |
| Insertion method | The paper favors bringing cells and optical hardware through the same tract. It leaves delivery tooling and patient-specific insertion depth open. |
| Anchoring and fixation | The drawing shows leads exiting one end. No strain relief, fixation point or connector design is specified. |

## Electrode and channel physics

| Field | Value and source scope |
| --- | --- |
| Exposed site area | No contact area in µm² or emitter aperture disclosed |
| Electrode material | No metal or conducting polymer identified for the Parkinson’s implant |
| Impedance (with measurement frequency) | No 1 kHz measurement or impedance spectrum published |
| Noise floor or SNR | No electrode noise, optical artifact or recording signal-to-noise measurements reported |
| Recording modality | The proposal considers cortical and local field potentials alongside wearable movement and muscle signals. The role of on-mesh electrodes is unresolved. |
| Sampling rate | Sensor sampling rates are unspecified. A decoder window of 100–200 ms describes the amount of signal examined. |
| Stimulation capability | Optical excitation of dopamine neurons. The paper considers 20–40 Hz cellular firing for 300–500 ms, with several possible light waveforms. |
| Charge injection limit | Electrical charge per contact does not describe this optical stimulus. Irradiance, pulse energy and thermal limits would matter here. |
| Reference and ground | The published drawing does not identify a recording reference or electrical return. |

## Tissue interface and bioresponse

| Field | Value and source scope |
| --- | --- |
| Target tissue | Grafted cell bodies near the mesh, with axons growing into host striatum |
| Insertion trauma and BBB disruption | Deep placement crosses brain tissue and may disrupt the blood–brain barrier. No tract injury measurement reported. |
| Vascular disruption risk | Multiple tracks increase the number of vessel encounters to consider. No device-specific hemorrhage rate is available. |
| Micromotion sensitivity | Relative motion between leads, scaffold and ingrown processes could strain the interface. Compliance and chronic motion data are absent. |
| Gliosis and encapsulation | A tissue response could change optical coupling or axon outgrowth. No chronic histology series for this system has been presented here. |
| Neuron loss near sites | Local host cell loss and graft survival fractions remain unquantified for the proposed configuration. |
| Foreign-body response mitigation | The open scaffold permits outgrowth. The paper discusses immune compatibility but gives no validated long-term regimen for this implant. |
| Typical failure modes | Potential failures include loss of cells, declining light sensitivity, poorly directed outgrowth, conductor fatigue and reduced optical output. |

## System architecture

| Field | Value and source scope |
| --- | --- |
| Onboard electronics | MicroLEDs and conductors shown. Driver placement, sensing electronics and processor location remain open. |
| Data path | Candidate sensors feed a movement classifier. It selects a territory and commands an optical burst. A wired or wireless implementation has yet to be specified. |
| Telemetry bandwidth | No link rate disclosed. The proposed command transfer budget is under 10 ms. |
| Sampling rate | No clock or channel sampling specification. Proposed early motion assessment spans 100–200 ms. |
| Power | Source, peak drive current and total implant consumption unspecified |
| Thermal management | Emitter efficiency, simultaneous channel count and duty cycle determine heat. No measured temperature rise is given. |
| Packaging and hermeticity | Living cells need exchange with tissue while conductors need protection from fluid. The package location, seals and feedthroughs are unresolved. |
| MRI compatibility | No MR safety classification supplied |
| Surgical complexity | Multiple deep targets may be needed. A separate cortical sensing array would add another implant site. |
| Output connectors | Lead bundle visible in the concept drawing. No termination standard disclosed. |

## Performance envelope

| Field | Value and source scope |
| --- | --- |
| Acute yield | No fraction of delivered cells that survive and respond to light reported |
| Chronic yield | Number of independently responsive graft regions over time remains unknown |
| Stability over time | Cell survival, opsin expression, emitter output and terminal coverage could drift independently. |
| Longevity | Neither median nor maximum working life established. Surviving cells might continue basal release after an electronics failure. |
| Revision and explant experience | No clinical series. Removing an integrated scaffold may disturb processes that have grown into tissue. |
| Adverse events | Dyskinesia, graft overgrowth, inflammation and surgical injury warrant monitoring. No incidence estimates for the complete system. |
| Notable demonstrations | Light-responsive mouse grafts described in an interview. The separate cortical scaffold demonstrated a learned optical cue. |

## Clinical and preclinical evidence

| Field | Value and source scope |
| --- | --- |
| Human subjects | No human cohort of the combined Parkinson’s device reported |
| Preclinical cohort | Parkinson’s mouse count and group assignments absent from the interview |
| Follow-up duration | No observation period reported for the complete system |
| Indications | Parkinson’s disease, particularly movement slowness and the retention of practiced actions |
| Trials and registries | No trial identifier for this combination in the announcement or white paper |
| Primary outcomes | The proposed test is retained, accurate movement after timed stimulation. A clinical primary endpoint has yet to be announced. |
| Key limitations | Existing human studies separately test grafts and electrical stimulation. The additional effect of timing dopamine from an implanted mesh remains to be measured. |

## Engineering tradeoffs

| Field | Value and source scope |
| --- | --- |
| Strengths | The engineer can select a group of light-responsive cells while the graft distributes release through its axonal branches. |
| Limitations | Firing, terminal release and learned behavior each require a separate measurement. A classifier can reinforce the wrong action. |
| Scaling constraints | More emitters increase power and routing demands. More tracks increase surgical burden. Overlapping axonal fields limit the number of distinguishable outputs. |
| What a later design could improve | A stable map between each optical address and its chemical effect would let the controller compensate for uneven growth, aging and channel failures. |

## Model assumptions

**Geometry.** The downloadable model uses a nominal 0.5 mm diameter, with a 2.16 mm mesh segment, eight diamonds around the circumference and 22 half-steps along its length. Mesh thickness, leads, cell sizes, branch shapes, site counts and colors are illustrative. The cutaway removes part of the near wall. The GLB contains the intact segment in metres. The neuron view enlarges one cell independently of the mesh scale.

**Time.** Let *C* be the extra extracellular dopamine signal above a constant background. The model uses *dC/dt = k(u − C)*, with *k = ln(2) / half-life*. The input *u* equals one during an idealized bout of extra release and zero otherwise. The plotted unit is the level a sustained input would approach. The response rises exponentially and decays after the bout. The model assumes 5 ms from command to firing and a further 20 ms to the first rise. A rectangular light command represents the envelope of a burst.

At the default settings, light starts at 200 ms, the rise starts at 225 ms and the extra input ends at 625 ms. With a 150 ms half-life and cortical input at movement onset, **97.0%** of the added area lies between 300 and 2,000 ms. Shift the command to 2,200 ms and the overlap falls to zero with the same total area. The denominator includes the full exponential tail. The passive condition has zero added area, so the ratio is undefined.

**Space.** For equal spherical fields of radius *r* separated by *d*, the fraction of either volume shared is *(4r + d)(2r − d)² / (16r³)* when *d* is less than *2r*, and zero otherwise. The display compares a single vertical pair. It assumes spherical growth, ignores regional differences in terminal density and makes no estimate of cross-activation from scattered light.

**Scope.** The timing model tests coincidence. It omits transporter saturation, changing vesicle availability, receptor kinetics, neuronal feedback and the effect of repeated training. The [Optogenetics Laboratory](/simulations/optogenetics/) explores light-driven membrane currents. The [Biohybrid Laboratory](/simulations/biohybrid-interface/) covers the broader problem of coupling living cells to hardware.

## References

1. Alan R. Mardinly, Science Corporation, 2026. [The case for dynamically controlling dopamine with a biohybrid neural interface in Parkinson’s disease](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf). See [the circuit, p. 10](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=10), [territory estimates, pp. 14–15](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=14), [latency, pp. 20–21](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=20) and [failure modes, pp. 25–26](https://science.xyz/papers/science-biohybrid-for-parkinsons-white-paper.pdf#page=25).
2. Science Corporation, December 15, 2026. [Program announcement](https://science.xyz/news/biohybrid-parkinsons/) and [Biohybrid: Parkinson’s Disease](https://www.youtube.com/watch?v=AvrhaJ78YH8). [Timing and location at 0:40](https://www.youtube.com/watch?v=AvrhaJ78YH8&t=40s) and [components at 1:05](https://www.youtube.com/watch?v=AvrhaJ78YH8&t=65s).
3. Emily Mullin, [WIRED interview with Science](https://www.wired.com/story/science-corp-living-brain-implant/), December 15, 2026. Dimensions and preliminary mouse observations. Conor Hale, [MassDevice](https://www.massdevice.com/science-corp-targets-parkinsons-disease-with-biohybrid-brain-implants-bci/), December 17, 2026. Implant illustration credited to Science.
4. Yagishita et al., [timing of dopamine-dependent spine plasticity](https://doi.org/10.1126/science.1255514), 2014. Steinbeck et al., [optical control of transplanted neurons](https://pubmed.ncbi.nlm.nih.gov/25580598/), 2015.
5. Markowitz et al., [reinforcement of spontaneous behavior](https://doi.org/10.1038/s41586-022-05611-2), 2023. Liu et al., [dopamine during ongoing movement](https://doi.org/10.1038/s41593-025-02102-1), 2025. Cavallo et al., [speed-dependent deep brain stimulation](https://pmc.ncbi.nlm.nih.gov/articles/PMC12422180/), 2025.
6. Tabar et al., [phase I cell transplant trial](https://pubmed.ncbi.nlm.nih.gov/40240592/), and Sawamoto et al., [phase I/II cell transplant trial](https://pubmed.ncbi.nlm.nih.gov/40240591/), 2025.
7. Related Science records include the [mouse cortical microwell implant](/devices/20-science-biohybrid-cortical-engraftment-microwell/) and the [earlier embedded-neuron architecture](/devices/21-science-biohybrid-neuronal-embedded-penetrating-probe/). The Parkinson’s system has a different anatomical target, cell population and intended output.
