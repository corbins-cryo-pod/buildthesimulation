---
title: "Network-wide effects of intracortical microstimulation in macaques"
order: 191
pubDate: 2026-12-23
updatedDate: 2026-12-23
application_id: "BTSD-APP-0098"
interface_class: "intracortical"
status: "preclinical"
last_updated: 2026-12-23
modality: "Intracortical"
description: "Two rhesus macaques with implanted arrays showed short-latency changes in spiking across the cortical reach-to-grasp network during intracortical microstimulation."
website: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13882711/"
orgs: []
devices: []
tags: ["ICMS", "cortical network", "premotor cortex", "parietal cortex", "macaque", "bidirectional BCI"]
draft: false
---
Ruszala and Schieber reanalyzed existing recordings from two rhesus macaques to see how pulses delivered in one cortical area changed spiking in other areas. This is a new analysis of how stimulation spreads through an implanted network, not a new electrode design.

## Study design and findings

| Field | What the study reports |
| --- | --- |
| Hardware | Implanted Microprobes for Life Sciences floating microelectrode arrays. |
| Stimulated regions | Primary somatosensory cortex, ventral and dorsal premotor cortex, anterior intraparietal area, and dorsal posterior parietal cortex. |
| Recording | Spikes from other implanted regions, including primary motor cortex (M1); no simultaneous recording from the region being stimulated. |
| Network response | Each stimulation site produced short-latency, pulse-locked changes in spiking in most of the other implanted regions. Effects were more common in frontal than parietal regions and were especially strong in M1. |
| Decoding | Decoders trained on M1 activity recorded during stimulation could still perform well in the study task. |

## Evidence limits

The authors interpreted most distant responses as likely transmitted through synapses. A pulse-locked response does not, by itself, establish which pathway carried it. The study does not establish the same effects in humans or show that stimulation leaves an existing decoder unaffected.

## Source

- [Ruszala and Schieber, Journal of Neural Engineering, December 18, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13882711/), DOI `10.1088/1741-2552/aec197`.
