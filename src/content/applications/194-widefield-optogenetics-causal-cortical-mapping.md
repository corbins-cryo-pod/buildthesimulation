---
title: "Cortex-wide optical read-write with Neuropixels to separate correlation from causal influence"
order: 194
pubDate: 2026-12-27
updatedDate: 2026-12-27
application_id: "BTSD-APP-0101"
interface_class: "other"
status: "preclinical"
last_updated: 2026-12-27
modality: "Other"
description: "Preprint: simultaneous widefield calcium imaging, targeted optogenetic silencing and Neuropixels recording in awake mice. Strongly correlated cortical areas often had little causal effect on each other."
website: "https://www.biorxiv.org/content/10.64898/2026.12.21.775867v1"
devices: []
orgs: []
tags: ["optogenetics", "widefield calcium imaging", "Neuropixels", "causal mapping", "cortical network", "mouse", "preprint"]
draft: false
---
Li, Matveev and colleagues in the Steinmetz lab built a microscope that images and optogenetically silences the dorsal cortex of head-fixed mice while Neuropixels probes record below it. [bioRxiv preprint, December 22, 2026](https://www.biorxiv.org/content/10.64898/2026.12.21.775867v1). Not peer reviewed.

## Method

| Channel | How it works |
| --- | --- |
| Read, cortex-wide | GCaMP calcium indicator in excitatory neurons, imaged with alternating 470 and 405 nm light. |
| Write | Galvanometer-steered red laser drives ChrimsonR in inhibitory neurons, which suppresses the surrounding cortex. |
| Read, single neurons | Neuropixels 2.0 probes in cortex, thalamus or striatum. |

## Findings

| Question | Result |
| --- | --- |
| Are matching areas in the two hemispheres correlated at rest? | Yes. Median r = 0.88 across 101 sessions. |
| Does the resting relationship predict the effect of silencing? | Mostly no. A model fit on spontaneous activity had a median R² of 0.78 on held-out spontaneous data and -0.11 on stimulation-evoked changes (8 sessions). |
| Single neurons | 50 of 381 units had a detectable causal footprint, limited to the recorded hemisphere and close to the recording site. Correlation maps were broad and bilateral. |
| Stability | Silencing did not decline in three mice tested repeatedly from 11 to 53 weeks after viral injection. |

## Evidence limits

- The homotopic prediction test used 8 sessions from 2 mice. The single-neuron comparison of 381 units came from one session in one mouse.
- Little effect on the other hemisphere after silencing does not show that the connections between hemispheres do nothing.
- Silencing spread millimetres from the laser spot through the network, so the manipulation is not confined to the illuminated point.
- One earlier mouse on a higher virus dose could no longer be driven at 52 weeks.
- Head-fixed mice only. This is a research method, not a human interface.

## Source

- [Li et al., Dissociation of correlative and causal brain-wide interactions with a multiscale read-write system, bioRxiv](https://www.biorxiv.org/content/10.64898/2026.12.21.775867v1), DOI `10.64898/2026.12.21.775867`.
