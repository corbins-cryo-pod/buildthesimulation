# Spontaneous activity in rat whisker cortex

The reference slab spans 1.550 × 0.820 mm of the pial surface, with 1.973 mm from pia to white matter. It contains 203,666 simulated neurons. Each cell has a persistent index, position, effective soma diameter, class, spontaneous rate and spike history endpoint. Depth increases along y. The x and z axes are centered on the footprint.

## Anatomy

| Layer | Depth below pia (µm) | Neurons/mm³ | Neurons | Inhibitory probability |
| --- | ---: | ---: | ---: | ---: |
| I | 0–157 | 5,000 | 998 | 84.3% |
| II | 157–296 | 82,863 | 14,639 | 17.0% |
| III | 296–575 | 82,863 | 29,384 | 9.0% |
| IV | 575–900 | 122,931 | 50,780 | 8.1% |
| V | 900–1,411 | 79,092 | 51,369 | 19.9% upper half, 16.2% lower half |
| VI | 1,411–1,973 | 79,092 | 56,496 | 8.8% |

[Narayanan, Udvary and Oberlaender (2017)](https://doi.org/10.3389/fnana.2017.00091) report mean layer borders in rat vibrissal S1. The II–III boundary follows the distribution of inhibitory somata. Individual barrel columns differ in thickness. This slab uses flat average boundaries.

[Meyer et al. (2013)](https://doi.org/10.1073/pnas.1312691110) measured neuronal density in three groups of layers. The model assigns layer I a sparse 5,000 neurons/mm³ and solves for the common II–III density that preserves the pooled I–III mean of 61,603 neurons/mm³. Layer IV uses the reported granular density. Both V and VI use the pooled infragranular mean. Counts are rounded independently per layer. Tissue processing affects absolute dimensions and density. The slab omits the spatial organization of barrels and septa.

Inhibitory probabilities follow the complete-column estimates in [Meyer et al. (2011), Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC3189020/#t01). The two halves of V approximate VA and VB. Layer VI pools the counts of VIA and VIB. These estimates come from a different sample than the density measurements. Seed 731 yields 24,300 inhibitory neurons, or 11.93%.

Positions are drawn within each half-layer. A voxel index rejects positions where soma spheres would intersect, including across layer boundaries. Diameters are illustrative geometric assumptions. A normal draw with 10% relative standard deviation is clipped to 7–22 µm. Layer I cells are centered on 10 µm and other interneurons on 11 µm. The model places only somata. It omits glia, vessels, synapses and realistic arbor volumes.

## Spontaneous rates

[Oberlaender et al. (2012), Table 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC3432239/#T3) gives the following means and standard deviations across excitatory cells during spontaneous awake activity. The last column gives the model's assumed soma dimensions.

| Excitatory class | Rate (Hz) | Diameter center (µm) |
| --- | ---: | ---: |
| II pyramidal | 0.23 ± 0.19 | 12 |
| III pyramidal | 0.25 ± 0.20 | 13 |
| IV pooled | 1.16 ± 1.58 | 11 |
| V slender tuft | 1.64 ± 1.26 | 14 |
| V thick tuft | 3.77 ± 3.25 | 17 |
| VI corticocortical | 0.38 ± 0.19 | 13 |
| VI corticothalamic | 1.08 ± 1.91 | 12 |

The two excitatory classes in V use a modeled 20% thick-tufted share in the upper half and 60% in the lower half. VI uses an assumed equal mixture. The small layer I excitatory group borrows the II rate distribution. Interneuron rate priors are assumptions of 1.5 ± 1.5 Hz in I and 5 ± 4 Hz elsewhere. These choices affect the spike count and the extracellular background.

For a class with mean m and standard deviation s, the model draws a log-normal rate with log variance ln(1 + (s/m)²) and log mean ln(m) minus half that variance. It caps rare draws at 100 Hz. Across the default population the mean assigned rate is 1.595 Hz. Individual spike trains are independent. The model does not predict correlations, synaptic responses, bursts or changes in behavioral state.

## Event timing and checks

Each interval comprises an assumed 2 ms absolute refractory period plus an exponential wait with mean 1,000/rate − 2 ms. This preserves the assigned mean rate. The first wait uses the stationary residual distribution so all neurons need not finish a shared refractory interval at startup. The scheduler stores full-precision timestamps in a circular queue. Events are ordered by time within each bin. Rendering can group events into frames without changing the underlying times.

A successful evoked event cancels only the affected cell's pending event and starts its next refractory interval. Each cell has its own pseudorandom stream. A matched control using the same seed preserves every unaffected train. Direct injection of an event is an input to the population model. It provides no independent evidence of physiological recruitment.

Run `node --test tests/laminar-population.mjs` to check the reference counts, sampled rate distributions, hard-sphere exclusion, contact neighborhood queries, frame-independent replay, event order, refractory exclusion and control reproducibility. These are numerical checks of the implementation. No experimental recording has been used to validate its simulated traces.
