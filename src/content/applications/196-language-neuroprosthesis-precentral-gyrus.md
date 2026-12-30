---
title: "Decoding sentence meaning from precentral gyrus activity in ALS"
order: 196
pubDate: 2026-12-30
updatedDate: 2026-12-30
application_id: "BTSD-APP-0103"
interface_class: "intracortical"
status: "human"
last_updated: 2026-12-30
description: "Preprint: in one BrainGate2 participant, activity from speech motor cortex was mapped to sentence-meaning embeddings and turned into text that he rated as conveying all or most of his meaning on 39 of 45 trials."
modality: "Intracortical"
website: "https://arxiv.org/abs/2612.46087"
tags: ["language", "speech", "semantics", "intracortical", "ALS", "BrainGate2", "UC Davis", "human", "preprint"]
devices: ["01-utah-microelectrode-array"]
orgs: ["13-braingate-consortium-lab-brief", "78-uc-davis-brandman-stavisky-group"]
draft: false
---
Fogg, Card and colleagues at UC Davis decoded what a sentence means, in addition to its speech sounds, from 256 microelectrodes in the left precentral gyrus. [arXiv preprint, December 29, 2026](https://arxiv.org/abs/2612.46087). Not peer reviewed.

## Method

| Stage | What it does |
| --- | --- |
| Record | Four 64-electrode NeuroPort arrays in one BrainGate2 participant (T15), who has severe dysarthria from ALS and intact language. |
| Encode | A transformer maps a whole trial of neural activity to the embedding a language model gives the attempted sentence. |
| Decode | A second model turns that neural embedding into text that aims to keep the meaning, not the exact words. |

The training data came from the participant's own speech neuroprosthesis use and research sessions over three years: 308,373 labeled utterances, including pseudo-labeled trials used only for training.

## Findings

| Test | Result |
| --- | --- |
| Pick the attempted sentence from 4,126 prompted sentences (held out) | 74% correct. |
| Pick it from 122,074 sentences in daily use (held out) | 88% correct. |
| What explains the neural embeddings | Lexical features 65.8% of variance, semantic 40.5%, syntactic 14.4%, phonemic 11.5%. |
| Words left out of training | Still grouped by semantic category (76% nearest-centroid accuracy, chance 19%). |
| Timing (causal version of the model) | Sentence-specific information appeared before a phoneme-based speech decoder had output any words. |
| Closed-loop, self-composed replies to scenarios | The participant rated 39 of 45 outputs as conveying all or most of his meaning; 62% conveyed it fully. |

## Evidence limits

- One participant, with intact language. The system was not tested in anyone with aphasia or another language disorder.
- The retrieval tests choose among known sentences. They are not free-text decoding.
- The closed-loop result rests on 45 trials scored by the participant.
- The model was trained to predict a language model's embeddings, which mostly reflect meaning. The low share for phonemic features does not mean speech motor cortex carries little phoneme information.
- The recorded area is often damaged by the strokes that cause nonfluent aphasia, and the authors say it may not be a suitable target for many people with language disorders.

## Related

- [UC Davis speech neuroprosthesis, 2024](/applications/152-uc-davis-speech-neuroprosthesis-als-2024/), the same participant's phoneme-based system.

## Source

- [Fogg et al., A high-performance language neuroprosthesis using precentral gyrus activity, arXiv:2612.46087](https://arxiv.org/abs/2612.46087).
